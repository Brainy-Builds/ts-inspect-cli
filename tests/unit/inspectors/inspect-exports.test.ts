import {
	readFileSync,
} from "node:fs";

import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectExportsInfo, TsInspectExportDescription,
} from "@types-internal/exports-types";

import {
	inspectExports,
} from "@inspectors/inspect-exports";

import {
	createTestProject,
} from "../../helpers/create-test-project";
import {
	resolveFixturePath,
} from "../../helpers/fixture-paths";

import type {
	Project,
	SourceFile,
} from "ts-morph";

const PROJECT_ROOT: string = process.cwd();

/** Fixture text of `tests/fixtures/sample-project.ts`. */
const SAMPLE_PROJECT_TEXT: string = readFileSync(
	resolveFixturePath("sample-project.ts"),
	"utf8",
);

/** Source text of a module with a default function export and a default value export. */
const DEFAULT_EXPORTS_TEXT: string = `
	export default function greet(): string {
		return "hi";
	}
	export default 42;
`;

/** Source text of a module with an anonymous default class export. */
const ANONYMOUS_DEFAULT_CLASS_TEXT: string = `
	export default class {
		value: string = "x";
	}
`;

/** Source text of a module with a local type re-exported by name. */
const INLINE_TYPE_REEXPORT_TEXT: string = `
	interface Local {
		a: string;
	}
	export type { Local };
`;

/**
 * Build an in-memory project with a named target source file and an inline
 * barrel source file that re-exports from the target.
 *
 * @param {string} barrelText - The source text of the barrel file.
 * @returns {Project} The in-memory project containing both source files.
 */
function createBarrelProject(
	barrelText: string,
): Project {
	const project: Project = createTestProject();
	project.createSourceFile(
		`${PROJECT_ROOT}/src/target.ts`,
		`
			export interface Widget {
				label: string;
			}
			export const WIDGET_COUNT: number = 3;
			export function makeWidget(): Widget {
				return { label: "x" };
			}
		`,
	);
	project.createSourceFile(
		`${PROJECT_ROOT}/src/barrel.ts`,
		barrelText,
	);
	return project;
}

describe(
	"inspectExports on the sample fixture",
	(): void => {
		it(
			"reports the named exports with their value-or-type classification",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);

				const result: TsInspectExportsInfo = inspectExports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				const exportNames: string[] = [];
				for (
					let index: number = 0;
					index < result.exports.length;
					index++
				) {
					exportNames.push(result.exports[index].name);
				}
				expect(exportNames).toEqual([
					"getUserById",
					"overloadedFunc",
					"asyncFetchData",
					"UserProfile",
					"Status",
					"UserAccount",
					"Direction",
					"DEFAULT_TIMEOUT",
				]);
				expect(result.defaultExport).toBe(undefined);
			},
		);

		it(
			"classifies interface and type alias exports as type",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);

				const result: TsInspectExportsInfo = inspectExports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				const userProfileExport: TsInspectExportDescription = result.exports[3];
				expect(userProfileExport.name).toBe("UserProfile");
				expect(userProfileExport.kind).toBe("Export");
				expect(userProfileExport.valueOrType).toBe("type");
				expect(userProfileExport.reexported).toBe(false);
				expect(userProfileExport.sourceModule).toBe(undefined);
			},
		);

		it(
			"classifies function and class exports as value",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);

				const result: TsInspectExportsInfo = inspectExports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				const getUserByIdExport: TsInspectExportDescription = result.exports[0];
				expect(getUserByIdExport.name).toBe("getUserById");
				expect(getUserByIdExport.kind).toBe("Export");
				expect(getUserByIdExport.valueOrType).toBe("value");
				expect(getUserByIdExport.reexported).toBe(false);
				expect(getUserByIdExport.sourceModule).toBe(undefined);
			},
		);

		it(
			"reports no location for a direct named export",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);

				const result: TsInspectExportsInfo = inspectExports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				const getUserByIdExport: TsInspectExportDescription = result.exports[0];
				expect(getUserByIdExport.name).toBe("getUserById");
				expect(getUserByIdExport.location).toBe(undefined);
			},
		);
	},
);

describe(
	"inspectExports on default exports",
	(): void => {
		it(
			"reports the default export name when a default function is exported",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/default-exports.ts`,
					DEFAULT_EXPORTS_TEXT,
				);

				const result: TsInspectExportsInfo = inspectExports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				expect(result.exports.length).toBe(1);
				const defaultExport: TsInspectExportDescription = result.exports[0];
				expect(defaultExport.name).toBe("default");
				expect(defaultExport.valueOrType).toBe("value");
				expect(defaultExport.reexported).toBe(false);
				expect(result.defaultExport).toBe("default");
			},
		);

		it(
			"reports the default export name for an anonymous default class",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/anonymous-default.ts`,
					ANONYMOUS_DEFAULT_CLASS_TEXT,
				);

				const result: TsInspectExportsInfo = inspectExports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				expect(result.exports.length).toBe(1);
				expect(result.exports[0].name).toBe("default");
				expect(result.defaultExport).toBe("default");
			},
		);
	},
);

/** Number of named exports re-exported by the barrel test project. */
const BARREL_REEXPORT_COUNT: number = 3;

describe(
	"inspectExports on named re-exports",
	(): void => {
		it(
			"reports named re-exports with the target's location when the target is in the project",
			(): void => {
				const project: Project = createBarrelProject(
					`
						export { Widget, WIDGET_COUNT, makeWidget } from "./target";
					`,
				);
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/barrel.ts`,
				);

				const result: TsInspectExportsInfo = inspectExports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				expect(result.exports.length).toBe(BARREL_REEXPORT_COUNT);
				const widgetExport: TsInspectExportDescription = result.exports[0];
				expect(widgetExport.name).toBe("Widget");
				expect(widgetExport.location).toEqual({
					file: "src/target.ts",
					line: 2,
					column: 4,
				});
				const widgetCountExport: TsInspectExportDescription = result.exports[1];
				expect(widgetCountExport.name).toBe("WIDGET_COUNT");
				expect(widgetCountExport.location).toEqual({
					file: "src/target.ts",
					line: 5,
					column: 17,
				});
				expect(result.defaultExport).toBe(undefined);
			},
		);
	},
);

describe(
	"inspectExports on unresolved and star re-exports",
	(): void => {
		it(
			"reports star re-exports without a location when the target is not in the project",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/star-barrel.ts`,
					`
						export { Widget } from "./not-in-project";
						export * from "./also-not-in-project";
					`,
				);

				const result: TsInspectExportsInfo = inspectExports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				expect(result.exports.length).toBe(1);
				const widgetExport: TsInspectExportDescription = result.exports[0];
				expect(widgetExport.name).toBe("Widget");
				expect(widgetExport.location).toBe(undefined);
				expect(widgetExport.reexported).toBe(false);
				expect(widgetExport.sourceModule).toBe(undefined);
			},
		);

		it(
			"reports star re-exports without a location",
			(): void => {
				const project: Project = createBarrelProject(
					`
						export * from "./target";
					`,
				);
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/barrel.ts`,
				);

				const result: TsInspectExportsInfo = inspectExports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				const exportNames: string[] = [];
				for (
					let index: number = 0;
					index < result.exports.length;
					index++
				) {
					exportNames.push(result.exports[index].name);
				}
				expect(exportNames).toEqual([
					"makeWidget",
					"Widget",
					"WIDGET_COUNT",
				]);
				const makeWidgetExport: TsInspectExportDescription = result.exports[0];
				expect(makeWidgetExport.location).toBe(undefined);
				expect(makeWidgetExport.reexported).toBe(false);
				expect(makeWidgetExport.sourceModule).toBe(undefined);
				const widgetExport: TsInspectExportDescription = result.exports[1];
				expect(widgetExport.location).toBe(undefined);
			},
		);
	},
);

describe(
	"inspectExports on type re-exports",
	(): void => {
		it(
			"classifies a type-only re-export as type by the file-text heuristic",
			(): void => {
				const project: Project = createTestProject();
				project.createSourceFile(
					`${PROJECT_ROOT}/src/shapes.ts`,
					`
						export interface Shape {
							area: number;
						}
					`,
				);
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/type-barrel.ts`,
					`
						export type { Shape } from "./shapes";
					`,
				);

				const result: TsInspectExportsInfo = inspectExports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				expect(result.exports.length).toBe(1);
				const shapeExport: TsInspectExportDescription = result.exports[0];
				expect(shapeExport.name).toBe("Shape");
				expect(shapeExport.valueOrType).toBe("type");
				expect(shapeExport.location).toEqual({
					file: "src/shapes.ts",
					line: 2,
					column: 7,
				});
			},
		);

		it(
			"classifies an inline local type re-export as type",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/inline-type-barrel.ts`,
					INLINE_TYPE_REEXPORT_TEXT,
				);

				const result: TsInspectExportsInfo = inspectExports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				expect(result.exports.length).toBe(1);
				const localExport: TsInspectExportDescription = result.exports[0];
				expect(localExport.name).toBe("Local");
				expect(localExport.valueOrType).toBe("type");
				expect(localExport.location).toEqual({
					file: "src/inline-type-barrel.ts",
					line: 2,
					column: 2,
				});
			},
		);
	},
);

describe(
	"inspectExports on a file with no exports",
	(): void => {
		it(
			"returns an empty export list and no default export",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/no-exports.ts`,
					`
						function internal(): void {
						}
					`,
				);

				const result: TsInspectExportsInfo = inspectExports({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});

				expect(result.exports).toEqual([]);
				expect(result.defaultExport).toBe(undefined);
			},
		);
	},
);
