import {
	readFileSync,
} from "node:fs";

import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	ResolvedFileSource,
	ResolvedLocation,
} from "@types-internal/query-types";

import {
	resolveFileSource,
	resolveLocation,
} from "@resolvers/resolve-location";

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

/** Fixture path of the sample project under `tests/fixtures/`. */
const SAMPLE_FIXTURE_PATH: string = resolveFixturePath("sample-project.ts");

/** Repo-relative location argument of the `email` identifier. */
const EMAIL_IDENTIFIER_ARGUMENT: string = "tests/fixtures/sample-project.ts:11:4";

/** Repo-relative location argument of the `UserProfile` interface declaration. */
const USER_PROFILE_ARGUMENT: string = "tests/fixtures/sample-project.ts:8:1";

/** Repo-relative location argument of the `Status` type alias declaration. */
const STATUS_TYPE_ALIAS_ARGUMENT: string = "tests/fixtures/sample-project.ts:16:5";

/** Expected 1-based line of the `UserProfile` interface declaration. */
const USER_PROFILE_LINE: number = 8;

/** Expected 1-based column of the `UserProfile` interface declaration. */
const DECLARATION_COLUMN: number = 1;

/** A location argument with a missing line and column suffix. */
const LOCATION_WITHOUT_SUFFIX: string = "tests/fixtures/sample-project.ts";

/** A location argument with non-numeric line and column. */
const NON_NUMERIC_LOCATION: string = "tests/fixtures/sample-project.ts:abc:def";

/** A location argument with line zero. */
const ZERO_LINE_LOCATION: string = "tests/fixtures/sample-project.ts:0:5";

/** A location argument with column zero. */
const ZERO_COLUMN_LOCATION: string = "tests/fixtures/sample-project.ts:5:0";

/** A location argument far beyond the last line of the fixture. */
const OUT_OF_RANGE_LINE_LOCATION: string = "tests/fixtures/sample-project.ts:100000:5";

/** A location argument beyond the last column of a fixture line. */
const OUT_OF_RANGE_COLUMN_LOCATION: string = "tests/fixtures/sample-project.ts:11:999";

/** A location argument pointing at a file with an unsupported extension. */
const UNSUPPORTED_EXTENSION_LOCATION: string = "tests/fixtures/sample-project.ts.txt:1:1";

/** A location argument pointing at a file that does not exist. */
const MISSING_FILE_LOCATION: string = "tests/fixtures/does-not-exist.ts:1:1";

/** A location argument pointing at a fixture file not loaded into the project. */
const NOT_LOADED_LOCATION: string = "tests/fixtures/edge-cases.ts:1:1";

/** A file-path argument with an unsupported extension. */
const UNSUPPORTED_EXTENSION_PATH: string = "tests/fixtures/sample-project.ts.txt";

/** A file-path argument pointing at a file that does not exist. */
const MISSING_FILE_PATH: string = "tests/fixtures/does-not-exist.ts";

/** A file-path argument pointing at a fixture file not loaded into the project. */
const NOT_LOADED_PATH: string = "tests/fixtures/edge-cases.ts";

/** Fixture text of `tests/fixtures/sample-project.ts`. */
const SAMPLE_PROJECT_TEXT: string = readFileSync(
	SAMPLE_FIXTURE_PATH,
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

describe(
	"resolveLocation with valid locations",
	(): void => {
		it(
			"resolves a location pointing at the email identifier",
			(): void => {
				const project: Project = createSampleProject();

				const resolved: ResolvedLocation | undefined = resolveLocation({
					project,
					argument: EMAIL_IDENTIFIER_ARGUMENT,
					rootDir: PROJECT_ROOT,
				});

				expect(resolved).not.toBe(undefined);
				expect(resolved!.node.getKindName()).toBe("Identifier");
				expect(resolved!.node.getText()).toBe("email");
			},
		);

		it(
			"resolves a location pointing at an interface declaration",
			(): void => {
				const project: Project = createSampleProject();

				const resolved: ResolvedLocation | undefined = resolveLocation({
					project,
					argument: USER_PROFILE_ARGUMENT,
					rootDir: PROJECT_ROOT,
				});

				expect(resolved).not.toBe(undefined);
				expect(resolved!.node.getKindName()).toBe("InterfaceDeclaration");
				expect(resolved!.sourceFile.getFilePath()).toBe(SAMPLE_FIXTURE_PATH);
				expect(resolved!.location).toEqual({
					filePath: "tests/fixtures/sample-project.ts",
					line: USER_PROFILE_LINE,
					column: DECLARATION_COLUMN,
				});
			},
		);

		it(
			"resolves a location pointing at a type alias declaration",
			(): void => {
				const project: Project = createSampleProject();

				const resolved: ResolvedLocation | undefined = resolveLocation({
					project,
					argument: STATUS_TYPE_ALIAS_ARGUMENT,
					rootDir: PROJECT_ROOT,
				});

				expect(resolved).not.toBe(undefined);
				expect(resolved!.node.getKindName()).toBe("TypeAliasDeclaration");
			},
		);
	},
);

describe(
	"resolveLocation with malformed arguments",
	(): void => {
		it(
			"returns undefined when the argument has no line and column suffix",
			(): void => {
				const project: Project = createSampleProject();

				const resolved: ResolvedLocation | undefined = resolveLocation({
					project,
					argument: LOCATION_WITHOUT_SUFFIX,
					rootDir: PROJECT_ROOT,
				});

				expect(resolved).toBe(undefined);
			},
		);

		it(
			"returns undefined when the line or column is not numeric",
			(): void => {
				const project: Project = createSampleProject();

				const resolved: ResolvedLocation | undefined = resolveLocation({
					project,
					argument: NON_NUMERIC_LOCATION,
					rootDir: PROJECT_ROOT,
				});

				expect(resolved).toBe(undefined);
			},
		);

		it(
			"returns undefined when the line or column is below one",
			(): void => {
				const project: Project = createSampleProject();

				const zeroLine: ResolvedLocation | undefined = resolveLocation({
					project,
					argument: ZERO_LINE_LOCATION,
					rootDir: PROJECT_ROOT,
				});
				const zeroColumn: ResolvedLocation | undefined = resolveLocation({
					project,
					argument: ZERO_COLUMN_LOCATION,
					rootDir: PROJECT_ROOT,
				});

				expect(zeroLine).toBe(undefined);
				expect(zeroColumn).toBe(undefined);
			},
		);
	},
);

describe(
	"resolveLocation with out-of-range or unloadable targets",
	(): void => {
		it(
			"returns undefined when the line is out of range",
			(): void => {
				const project: Project = createSampleProject();

				const resolved: ResolvedLocation | undefined = resolveLocation({
					project,
					argument: OUT_OF_RANGE_LINE_LOCATION,
					rootDir: PROJECT_ROOT,
				});

				expect(resolved).toBe(undefined);
			},
		);

		it(
			"returns undefined when the column is out of range",
			(): void => {
				const project: Project = createSampleProject();

				const resolved: ResolvedLocation | undefined = resolveLocation({
					project,
					argument: OUT_OF_RANGE_COLUMN_LOCATION,
					rootDir: PROJECT_ROOT,
				});

				expect(resolved).toBe(undefined);
			},
		);

		it(
			"returns undefined for a file with an unsupported extension",
			(): void => {
				const project: Project = createSampleProject();

				const resolved: ResolvedLocation | undefined = resolveLocation({
					project,
					argument: UNSUPPORTED_EXTENSION_LOCATION,
					rootDir: PROJECT_ROOT,
				});

				expect(resolved).toBe(undefined);
			},
		);

		it(
			"returns undefined when the file does not exist",
			(): void => {
				const project: Project = createSampleProject();

				const resolved: ResolvedLocation | undefined = resolveLocation({
					project,
					argument: MISSING_FILE_LOCATION,
					rootDir: PROJECT_ROOT,
				});

				expect(resolved).toBe(undefined);
			},
		);

		it(
			"returns undefined when the file cannot be loaded into the project",
			(): void => {
				const project: Project = createSampleProject();

				const resolved: ResolvedLocation | undefined = resolveLocation({
					project,
					argument: NOT_LOADED_LOCATION,
					rootDir: PROJECT_ROOT,
				});

				expect(resolved).toBe(undefined);
			},
		);
	},
);

describe(
	"resolveFileSource",
	(): void => {
		it(
			"resolves a valid file path to its source file",
			(): void => {
				const project: Project = createSampleProject();

				const resolved: ResolvedFileSource | undefined = resolveFileSource({
					project,
					argument: "tests/fixtures/sample-project.ts",
					rootDir: PROJECT_ROOT,
				});

				expect(resolved).not.toBe(undefined);
				const sourceFile: SourceFile = resolved!.sourceFile;
				expect(sourceFile.getFilePath()).toBe(SAMPLE_FIXTURE_PATH);
				expect(sourceFile.getInterface("UserProfile")).not.toBe(undefined);
			},
		);

		it(
			"returns undefined for a file with an unsupported extension",
			(): void => {
				const project: Project = createSampleProject();

				const resolved: ResolvedFileSource | undefined = resolveFileSource({
					project,
					argument: UNSUPPORTED_EXTENSION_PATH,
					rootDir: PROJECT_ROOT,
				});

				expect(resolved).toBe(undefined);
			},
		);

		it(
			"returns undefined when the file does not exist",
			(): void => {
				const project: Project = createSampleProject();

				const resolved: ResolvedFileSource | undefined = resolveFileSource({
					project,
					argument: MISSING_FILE_PATH,
					rootDir: PROJECT_ROOT,
				});

				expect(resolved).toBe(undefined);
			},
		);

		it(
			"returns undefined when the file cannot be loaded into the project",
			(): void => {
				const project: Project = createSampleProject();

				const resolved: ResolvedFileSource | undefined = resolveFileSource({
					project,
					argument: NOT_LOADED_PATH,
					rootDir: PROJECT_ROOT,
				});

				expect(resolved).toBe(undefined);
			},
		);

		it(
			"returns the previously loaded source file when asked twice",
			(): void => {
				const project: Project = createSampleProject();

				const first: ResolvedFileSource | undefined = resolveFileSource({
					project,
					argument: "tests/fixtures/sample-project.ts",
					rootDir: PROJECT_ROOT,
				});
				const second: ResolvedFileSource | undefined = resolveFileSource({
					project,
					argument: "tests/fixtures/sample-project.ts",
					rootDir: PROJECT_ROOT,
				});

				expect(first).not.toBe(undefined);
				expect(second).not.toBe(undefined);
				expect(second!.sourceFile).toBe(first!.sourceFile);
			},
		);
	},
);
