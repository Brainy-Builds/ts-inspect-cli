import {
	readFileSync,
} from "node:fs";

import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectSymbolCandidate,
	TsInspectSymbolResolution,
} from "@types-internal/symbol-types";

import {
	TS_INSPECT_MAX_AMBIGUITY_CANDIDATES,
} from "@config/TsInspect-config";

import {
	resolveTsInspectSymbol,
} from "@resolvers/resolve-symbol";


import {
	createTestProject,
} from "../../helpers/create-test-project";
import {
	resolveFixturePath,
} from "../../helpers/fixture-paths";

import type {
	Project,
} from "ts-morph";

const PROJECT_ROOT: string = process.cwd();

/** Fixture path of the sample project under `tests/fixtures/`. */
const SAMPLE_FIXTURE_PATH: string = resolveFixturePath("sample-project.ts");

/** Fixture path of the ambiguity project under `tests/fixtures/`. */
const AMBIGUITY_FIXTURE_PATH: string = resolveFixturePath("ambiguity-project.ts");

/** Expected 1-based line of the `SharedRecord` class declaration. */
const SHARED_RECORD_CLASS_LINE: number = 7;

/** Expected 1-based line of the `SharedRecord` interface declaration. */
const SHARED_RECORD_INTERFACE_LINE: number = 17;

/** Expected 1-based column of the fixture top-level declarations. */
const DECLARATION_COLUMN: number = 1;

/** Expected number of `SharedRecord` ambiguity candidates. */
const SHARED_RECORD_CANDIDATE_COUNT: number = 2;

/** Expected number of declarations of `UserProfile`. */
const USER_PROFILE_DECLARATION_COUNT: number = 1;

/** Number of duplicate files created for the candidate bound test. */
const DUPLICATE_FILE_COUNT: number = 25;

/** Expected number of `crossName` ambiguity candidates across two files. */
const CROSS_FILE_CANDIDATE_COUNT: number = 2;

/** Fixture text of `tests/fixtures/sample-project.ts`. */
const SAMPLE_PROJECT_TEXT: string = readFileSync(
	SAMPLE_FIXTURE_PATH,
	"utf8",
);

/** Fixture text of `tests/fixtures/ambiguity-project.ts`. */
const AMBIGUITY_PROJECT_TEXT: string = readFileSync(
	AMBIGUITY_FIXTURE_PATH,
	"utf8",
);

/**
 * Build an in-memory project with the sample-project fixture loaded.
 *
 * The in-memory project cannot read real files from disk, so the fixture
 * text is embedded via `createSourceFile` at the fixture's real path.
 *
 * @returns {Project} The in-memory project containing the sample fixture.
 */
function createSampleProject(): Project {
	const project: Project = createTestProject();
	project.createSourceFile(
		SAMPLE_FIXTURE_PATH,
		SAMPLE_PROJECT_TEXT,
	);
	return project;
}

/**
 * Build an in-memory project with the ambiguity-project fixture loaded.
 *
 * @returns {Project} The in-memory project containing the ambiguity fixture.
 */
function createAmbiguityProject(): Project {
	const project: Project = createTestProject();
	project.createSourceFile(
		AMBIGUITY_FIXTURE_PATH,
		AMBIGUITY_PROJECT_TEXT,
	);
	return project;
}

/**
 * Resolve a symbol name with the sample-project fixture loaded.
 *
 * @param {string} name - The symbol name to resolve.
 * @returns {TsInspectSymbolResolution} The resolution outcome.
 */
function resolveInSampleProject(
	name: string,
): TsInspectSymbolResolution {
	const project: Project = createSampleProject();
	const resolution: TsInspectSymbolResolution = resolveTsInspectSymbol({
		project,
		name,
		rootDir: PROJECT_ROOT,
	});
	return resolution;
}

describe(
	"resolveTsInspectSymbol with a single declaration",
	(): void => {
		it(
			"returns a single resolution for an interface",
			(): void => {
				const resolution: TsInspectSymbolResolution = resolveInSampleProject("UserProfile");

				expect(resolution.status).toBe("single");
				if (
					resolution.status === "single"
				) {
					expect(resolution.declarations.length).toBe(USER_PROFILE_DECLARATION_COUNT);
					expect(resolution.declarations[0].getKindName()).toBe("InterfaceDeclaration");
				}
			},
		);

		it(
			"returns a single resolution for a function",
			(): void => {
				const resolution: TsInspectSymbolResolution = resolveInSampleProject("getUserById");

				expect(resolution.status).toBe("single");
				if (
					resolution.status === "single"
				) {
					expect(resolution.declarations[0].getKindName()).toBe("FunctionDeclaration");
				}
			},
		);

		it(
			"returns a single resolution for a variable declaration",
			(): void => {
				const resolution: TsInspectSymbolResolution = resolveInSampleProject("DEFAULT_TIMEOUT");

				expect(resolution.status).toBe("single");
				if (
					resolution.status === "single"
				) {
					expect(resolution.declarations[0].getKindName()).toBe("VariableDeclaration");
					expect(resolution.declarations[0].getSourceFile().getFilePath()).toBe(SAMPLE_FIXTURE_PATH);
				}
			},
		);

		it(
			"returns a single resolution for a class",
			(): void => {
				const resolution: TsInspectSymbolResolution = resolveInSampleProject("UserAccount");

				expect(resolution.status).toBe("single");
				if (
					resolution.status === "single"
				) {
					expect(resolution.declarations[0].getKindName()).toBe("ClassDeclaration");
				}
			},
		);
	},
);

describe(
	"resolveTsInspectSymbol with no matches",
	(): void => {
		it(
			"returns an empty resolution for an unknown name",
			(): void => {
				const resolution: TsInspectSymbolResolution = resolveInSampleProject("MissingSymbol");

				expect(resolution.status).toBe("empty");
			},
		);

		it(
			"returns an empty resolution for an empty project",
			(): void => {
				const project: Project = createTestProject();

				const resolution: TsInspectSymbolResolution = resolveTsInspectSymbol({
					project,
					name: "Anything",
					rootDir: PROJECT_ROOT,
				});

				expect(resolution.status).toBe("empty");
			},
		);
	},
);

describe(
	"resolveTsInspectSymbol with multiple matches",
	(): void => {
		it(
			"returns an ambiguous resolution for a merged class and interface",
			(): void => {
				const project: Project = createAmbiguityProject();

				const resolution: TsInspectSymbolResolution = resolveTsInspectSymbol({
					project,
					name: "SharedRecord",
					rootDir: PROJECT_ROOT,
				});

				expect(resolution.status).toBe("ambiguous");
				if (
					resolution.status === "ambiguous"
				) {
					expect(resolution.candidates.length).toBe(SHARED_RECORD_CANDIDATE_COUNT);
					const classCandidate: TsInspectSymbolCandidate = resolution.candidates[0];
					expect(classCandidate.name).toBe("SharedRecord");
					expect(classCandidate.kind).toBe("ClassDeclaration");
					expect(classCandidate.location).toEqual({
						file: "tests/fixtures/ambiguity-project.ts",
						line: SHARED_RECORD_CLASS_LINE,
						column: DECLARATION_COLUMN,
					});
					expect(classCandidate.external).toBe(false);
					const interfaceCandidate: TsInspectSymbolCandidate = resolution.candidates[1];
					expect(interfaceCandidate.name).toBe("SharedRecord");
					expect(interfaceCandidate.kind).toBe("InterfaceDeclaration");
					expect(interfaceCandidate.location).toEqual({
						file: "tests/fixtures/ambiguity-project.ts",
						line: SHARED_RECORD_INTERFACE_LINE,
						column: DECLARATION_COLUMN,
					});
				}
			},
		);

		it(
			"returns an ambiguous resolution when the name exists in multiple files",
			(): void => {
				const project: Project = createTestProject();
				project.createSourceFile(
					`${PROJECT_ROOT}/src/shared-a.ts`,
					"export function crossName(): void {}\n",
				);
				project.createSourceFile(
					`${PROJECT_ROOT}/src/shared-b.ts`,
					"export function crossName(): void {}\n",
				);

				const resolution: TsInspectSymbolResolution = resolveTsInspectSymbol({
					project,
					name: "crossName",
					rootDir: PROJECT_ROOT,
				});

				expect(resolution.status).toBe("ambiguous");
				if (
					resolution.status === "ambiguous"
				) {
					expect(resolution.candidates.length).toBe(CROSS_FILE_CANDIDATE_COUNT);
					const firstCandidate: TsInspectSymbolCandidate = resolution.candidates[0];
					expect(firstCandidate.name).toBe("crossName");
					expect(firstCandidate.kind).toBe("FunctionDeclaration");
					expect(firstCandidate.location.file).toBe("src/shared-a.ts");
					const secondCandidate: TsInspectSymbolCandidate = resolution.candidates[1];
					expect(secondCandidate.kind).toBe("FunctionDeclaration");
					expect(secondCandidate.location.file).toBe("src/shared-b.ts");
				}
			},
		);

		it(
			"returns an ambiguous resolution rather than picking the first match",
			(): void => {
				const project: Project = createTestProject();
				project.createSourceFile(
					`${PROJECT_ROOT}/src/shared-a.ts`,
					"export function crossName(): void {}\n",
				);
				project.createSourceFile(
					`${PROJECT_ROOT}/src/shared-b.ts`,
					"export function crossName(): void {}\n",
				);

				const resolution: TsInspectSymbolResolution = resolveTsInspectSymbol({
					project,
					name: "crossName",
					rootDir: PROJECT_ROOT,
				});

				expect(resolution.status).toBe("ambiguous");
				if (
					resolution.status === "ambiguous"
				) {
					expect(resolution.candidates.length).toBe(CROSS_FILE_CANDIDATE_COUNT);
					const firstFile: string = resolution.candidates[0].location.file;
					const secondFile: string = resolution.candidates[1].location.file;
					expect(firstFile).not.toBe(secondFile);
				}
			},
		);
	},
);

describe(
	"resolveTsInspectSymbol candidate bound",
	(): void => {
		it(
			"limits the candidate list to the configured maximum",
			(): void => {
				const project: Project = createTestProject();
				for (
					let fileIndex: number = 0;
					fileIndex < DUPLICATE_FILE_COUNT;
					fileIndex++
				) {
					project.createSourceFile(
						`${PROJECT_ROOT}/src/bounded/dup-${fileIndex}.ts`,
						"export function boundedName(): void {}\n",
					);
				}

				const resolution: TsInspectSymbolResolution = resolveTsInspectSymbol({
					project,
					name: "boundedName",
					rootDir: PROJECT_ROOT,
				});

				expect(resolution.status).toBe("ambiguous");
				if (
					resolution.status === "ambiguous"
				) {
					expect(resolution.candidates.length).toBe(TS_INSPECT_MAX_AMBIGUITY_CANDIDATES);
				}
			},
		);
	},
);

describe(
	"resolveTsInspectSymbol with node_modules sources",
	(): void => {
		it(
			"ignores a declaration that only exists in node_modules",
			(): void => {
				const project: Project = createTestProject();
				project.createSourceFile(
					`${PROJECT_ROOT}/node_modules/external-pkg/index.d.ts`,
					"export declare const externalValue: number;\n",
				);

				const resolution: TsInspectSymbolResolution = resolveTsInspectSymbol({
					project,
					name: "externalValue",
					rootDir: PROJECT_ROOT,
				});

				expect(resolution.status).toBe("empty");
			},
		);

		it(
			"resolves a single project declaration even when node_modules has the same name",
			(): void => {
				const project: Project = createTestProject();
				project.createSourceFile(
					`${PROJECT_ROOT}/node_modules/external-pkg/index.d.ts`,
					"export declare const externalValue: number;\n",
				);
				project.createSourceFile(
					`${PROJECT_ROOT}/src/app.ts`,
					"export const externalValue: number = 1;\n",
				);

				const resolution: TsInspectSymbolResolution = resolveTsInspectSymbol({
					project,
					name: "externalValue",
					rootDir: PROJECT_ROOT,
				});

				expect(resolution.status).toBe("single");
				if (
					resolution.status === "single"
				) {
					expect(resolution.declarations[0].getSourceFile().getFilePath()).toBe(
						`${PROJECT_ROOT}/src/app.ts`,
					);
				}
			},
		);
	},
);
