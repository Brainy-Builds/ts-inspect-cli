import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectImportDescription, TsInspectNamedImportDescription,
} from "@types-internal/imports-types";

import {
	inspectImports,
} from "@inspectors/inspect-imports";

import {
	createTestProject,
} from "../../helpers/create-test-project";

import type {
	Project,
	SourceFile,
} from "ts-morph";

const PROJECT_ROOT: string = process.cwd();

/** Source text of a consumer module exercising every import binding form. */
const CONSUMER_TEXT: string = `
	import { getUserById, type UserProfile } from "./models";
	import defaultThing, { named as renamed } from "pkg";
	import * as namespace from "./models";
	import type { UserProfile as Profile } from "./models";
	import "side-effect";
	import mixed, * as mixedNs from "./models";
`;

/** Source text of a consumer module importing from a node_modules package. */
const NODE_MODULES_CONSUMER_TEXT: string = `
	import helper, { VERSION } from "pkg";
`;

/** Source text of a consumer module importing through a path alias. */
const ALIAS_CONSUMER_TEXT: string = `
	import { TS_INSPECT_TSCONFIG_PATH } from "@config/TsInspect-config";
`;

/**
 * Build an in-memory project with a local models module and a consumer that
 * imports from it.
 *
 * @param {string} consumerText - The source text of the consumer file.
 * @returns {Project} The in-memory project containing the models and consumer files.
 */
function createImportProject(
	consumerText: string,
): Project {
	const project: Project = createTestProject();
	project.createSourceFile(
		`${PROJECT_ROOT}/src/models.ts`,
		`
			export interface UserProfile {
				id: number;
			}
			export function getUserById(
				id: number,
			): UserProfile | null {
				return null;
			}
		`,
	);
	project.createSourceFile(
		`${PROJECT_ROOT}/src/consumer.ts`,
		consumerText,
	);
	return project;
}

/** Number of named imports in the `./models` import of the consumer. */
const NAMED_MODELS_IMPORT_COUNT: number = 2;

describe(
	"inspectImports on named and package imports",
	(): void => {
		it(
			"describes a named import with a type-only specifier",
			(): void => {
				const project: Project = createImportProject(
					CONSUMER_TEXT,
				);
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/consumer.ts`,
				);

				const imports: TsInspectImportDescription[] = inspectImports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				const firstImport: TsInspectImportDescription = imports[0];
				expect(firstImport.moduleSpecifier).toBe("./models");
				expect(firstImport.external).toBe(false);
				expect(firstImport.defaultImport).toBe(undefined);
				expect(firstImport.namespaceImport).toBe(undefined);
				expect(firstImport.typeOnly).toBe(false);
				expect(firstImport.resolvedPath).toBe("src/models.ts");
				expect(firstImport.usesAlias).toBe(false);
				expect(firstImport.inProject).toBe(true);
				expect(firstImport.namedImports.length).toBe(NAMED_MODELS_IMPORT_COUNT);
				const getUserByIdSpecifier: TsInspectNamedImportDescription = firstImport.namedImports[0];
				expect(getUserByIdSpecifier.name).toBe("getUserById");
				expect(getUserByIdSpecifier.alias).toBe(undefined);
				expect(getUserByIdSpecifier.typeOnly).toBe(false);
				const userProfileSpecifier: TsInspectNamedImportDescription = firstImport.namedImports[1];
				expect(userProfileSpecifier.name).toBe("UserProfile");
				expect(userProfileSpecifier.typeOnly).toBe(true);
			},
		);

		it(
			"describes an unresolvable package import as external",
			(): void => {
				const project: Project = createImportProject(
					CONSUMER_TEXT,
				);
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/consumer.ts`,
				);

				const imports: TsInspectImportDescription[] = inspectImports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				const pkgImport: TsInspectImportDescription = imports[1];
				expect(pkgImport.moduleSpecifier).toBe("pkg");
				expect(pkgImport.external).toBe(true);
				expect(pkgImport.defaultImport).toBe("defaultThing");
				expect(pkgImport.resolvedPath).toBe(undefined);
				expect(pkgImport.usesAlias).toBe(false);
				expect(pkgImport.inProject).toBe(false);
				expect(pkgImport.namedImports.length).toBe(1);
				const namedSpecifier: TsInspectNamedImportDescription = pkgImport.namedImports[0];
				expect(namedSpecifier.name).toBe("named");
				expect(namedSpecifier.alias).toBe("renamed");
				expect(namedSpecifier.typeOnly).toBe(false);
			},
		);
	},
);

describe(
	"inspectImports on namespace, type-only, side-effect, and mixed imports",
	(): void => {
		it(
			"describes a namespace import",
			(): void => {
				const project: Project = createImportProject(
					CONSUMER_TEXT,
				);
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/consumer.ts`,
				);

				const imports: TsInspectImportDescription[] = inspectImports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				const namespaceImport: TsInspectImportDescription = imports[2];
				expect(namespaceImport.moduleSpecifier).toBe("./models");
				expect(namespaceImport.namespaceImport).toBe("namespace");
				expect(namespaceImport.defaultImport).toBe(undefined);
				expect(namespaceImport.namedImports).toEqual([]);
				expect(namespaceImport.resolvedPath).toBe("src/models.ts");
				expect(namespaceImport.inProject).toBe(true);
			},
		);

		it(
			"describes a type-only import with an aliased specifier",
			(): void => {
				const project: Project = createImportProject(
					CONSUMER_TEXT,
				);
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/consumer.ts`,
				);

				const imports: TsInspectImportDescription[] = inspectImports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				const typeOnlyImport: TsInspectImportDescription = imports[3];
				expect(typeOnlyImport.moduleSpecifier).toBe("./models");
				expect(typeOnlyImport.typeOnly).toBe(true);
				expect(typeOnlyImport.resolvedPath).toBe("src/models.ts");
				expect(typeOnlyImport.namedImports.length).toBe(1);
				const profileSpecifier: TsInspectNamedImportDescription = typeOnlyImport.namedImports[0];
				expect(profileSpecifier.name).toBe("UserProfile");
				expect(profileSpecifier.alias).toBe("Profile");
			},
		);

		it(
			"describes a side-effect import as external with no bindings",
			(): void => {
				const project: Project = createImportProject(
					CONSUMER_TEXT,
				);
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/consumer.ts`,
				);

				const imports: TsInspectImportDescription[] = inspectImports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				const sideEffectImport: TsInspectImportDescription = imports[4];
				expect(sideEffectImport.moduleSpecifier).toBe("side-effect");
				expect(sideEffectImport.external).toBe(true);
				expect(sideEffectImport.defaultImport).toBe(undefined);
				expect(sideEffectImport.namespaceImport).toBe(undefined);
				expect(sideEffectImport.namedImports).toEqual([]);
				expect(sideEffectImport.typeOnly).toBe(false);
				expect(sideEffectImport.resolvedPath).toBe(undefined);
				expect(sideEffectImport.inProject).toBe(false);
			},
		);

		it(
			"describes a mixed default and namespace import",
			(): void => {
				const project: Project = createImportProject(
					CONSUMER_TEXT,
				);
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/consumer.ts`,
				);

				const imports: TsInspectImportDescription[] = inspectImports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				const mixedImport: TsInspectImportDescription = imports[5];
				expect(mixedImport.moduleSpecifier).toBe("./models");
				expect(mixedImport.defaultImport).toBe("mixed");
				expect(mixedImport.namespaceImport).toBe("mixedNs");
				expect(mixedImport.namedImports).toEqual([]);
				expect(mixedImport.resolvedPath).toBe("src/models.ts");
				expect(mixedImport.inProject).toBe(true);
			},
		);
	},
);

describe(
	"inspectImports on a node_modules package import",
	(): void => {
		it(
			"marks a resolvable node_modules package import as external with its resolved path",
			(): void => {
				const project: Project = createTestProject();
				project.createSourceFile(
					`${PROJECT_ROOT}/node_modules/pkg/index.d.ts`,
					"export declare const VERSION: string;\nexport default function helper(): void;\n",
				);
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/node-modules-consumer.ts`,
					NODE_MODULES_CONSUMER_TEXT,
				);

				const imports: TsInspectImportDescription[] = inspectImports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				expect(imports.length).toBe(1);
				const pkgImport: TsInspectImportDescription = imports[0];
				expect(pkgImport.moduleSpecifier).toBe("pkg");
				expect(pkgImport.external).toBe(true);
				expect(pkgImport.defaultImport).toBe("helper");
				expect(pkgImport.namedImports.length).toBe(1);
				expect(pkgImport.namedImports[0].name).toBe("VERSION");
				expect(pkgImport.resolvedPath).toBe("node_modules/pkg/index.d.ts");
				expect(pkgImport.usesAlias).toBe(false);
				expect(pkgImport.inProject).toBe(false);
			},
		);
	},
);

describe(
	"inspectImports on a path-alias import",
	(): void => {
		it(
			"reports an alias import as external when it cannot resolve in-memory",
			(): void => {
				const project: Project = createTestProject();
				project.createSourceFile(
					`${PROJECT_ROOT}/src/config/TsInspect-config.ts`,
					"export const TS_INSPECT_TSCONFIG_PATH: string = \"tsconfig.json\";\n",
				);
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/alias-consumer.ts`,
					ALIAS_CONSUMER_TEXT,
				);

				const imports: TsInspectImportDescription[] = inspectImports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				expect(imports.length).toBe(1);
				const aliasImport: TsInspectImportDescription = imports[0];
				expect(aliasImport.moduleSpecifier).toBe("@config/TsInspect-config");
				expect(aliasImport.external).toBe(true);
				expect(aliasImport.namedImports.length).toBe(1);
				expect(aliasImport.namedImports[0].name).toBe("TS_INSPECT_TSCONFIG_PATH");
				expect(aliasImport.resolvedPath).toBe(undefined);
				expect(aliasImport.usesAlias).toBe(false);
				expect(aliasImport.inProject).toBe(false);
			},
		);
	},
);

describe(
	"inspectImports on a file with no imports",
	(): void => {
		it(
			"returns an empty import list",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/no-imports.ts`,
					`
						export function internal(): void {
						}
					`,
				);

				const imports: TsInspectImportDescription[] = inspectImports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				expect(imports).toEqual([]);
			},
		);
	},
);
