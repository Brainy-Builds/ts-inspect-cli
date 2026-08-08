import {
	readFileSync,
} from "node:fs";

import {
	describe,
	expect,
	it,
} from "vitest";


import {
	TsInspectCommandError,
} from "@types-internal/commands-types";
import type {
	TsInspectExportDescription,
	TsInspectExportsResult,
} from "@types-internal/exports-types";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types";

import {
	runExportsCommand,
} from "@handlers/run-exports-command";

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

/** Repo-relative path of the default-exports fixture. */
const DEFAULT_EXPORTS_PATH: string = "tests/fixtures/default-exports.ts";

/** Repo-relative path of the sample-project fixture. */
const SAMPLE_PROJECT_PATH: string = "tests/fixtures/sample-project.ts";

/** Repo-relative path of a file that does not exist. */
const MISSING_FILE_PATH: string = "tests/fixtures/does-not-exist.ts";

/** Repo-relative path of a file with an unsupported extension. */
const UNSUPPORTED_EXTENSION_PATH: string = "tests/fixtures/sample-project.ts.txt";

/** Expected number of exports of the sample-project fixture. */
const SAMPLE_PROJECT_EXPORT_COUNT: number = 8;

/** Expected number of exports of the default-exports fixture. */
const DEFAULT_EXPORTS_EXPORT_COUNT: number = 2;

/** Expected 1-based line of the `LocalWidget` interface declaration. */
const LOCAL_WIDGET_LINE: number = 6;

/** Fixture text of `tests/fixtures/sample-project.ts`. */
const SAMPLE_PROJECT_TEXT: string = readFileSync(
	resolveFixturePath("sample-project.ts"),
	"utf8",
);

/** Fixture text of `tests/fixtures/default-exports.ts`. */
const DEFAULT_EXPORTS_TEXT: string = readFileSync(
	resolveFixturePath("default-exports.ts"),
	"utf8",
);

/** Parameters for loading a fixture into an in-memory project. */
interface LoadFixtureParams {
	fixtureName: string;
	fixtureText: string;
}

/** Parameters for catching an exports command error. */
interface CatchExportsErrorParams {
	argument: string;
	projectContext: TsInspectProjectContext;
}

/**
 * Load a fixture into an in-memory project and return its context.
 *
 * @param {LoadFixtureParams} params - The fixture file name and source text.
 * @returns {TsInspectProjectContext} The project context.
 */
function loadFixture(
	params: LoadFixtureParams,
): TsInspectProjectContext {
	const {
		fixtureName,
		fixtureText,
	}: LoadFixtureParams = params;
	const project: Project = createTestProject();
	project.createSourceFile(
		resolveFixturePath(fixtureName),
		fixtureText,
	);
	const context: TsInspectProjectContext = {
		project,
		rootDir: PROJECT_ROOT,
	};
	return context;
}

/**
 * Run runExportsCommand and return the caught command error, if any.
 *
 * @param {CatchExportsErrorParams} params - The file path and project context.
 * @returns {TsInspectCommandError | undefined} The caught error, or undefined on success.
 */
function catchExportsError(
	params: CatchExportsErrorParams,
): TsInspectCommandError | undefined {
	const {
		argument,
		projectContext,
	}: CatchExportsErrorParams = params;
	let caughtError: TsInspectCommandError | undefined;
	try {
		runExportsCommand({
			argument,
			projectContext,
		});
	} catch (error) {
		caughtError = error as TsInspectCommandError;
	}
	return caughtError;
}

describe(
	"runExportsCommand on the sample-project fixture",
	(): void => {
		it(
			"reports all named exports with their value-or-type classification",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectExportsResult = runExportsCommand({
					argument: SAMPLE_PROJECT_PATH,
					projectContext: context,
				}) as TsInspectExportsResult;

				expect(result.file).toBe(SAMPLE_PROJECT_PATH);
				expect(result.exports.length).toBe(SAMPLE_PROJECT_EXPORT_COUNT);
				expect(result.defaultExport).toBe(undefined);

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
			},
		);

		it(
			"classifies the function, class, and variable exports as values",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectExportsResult = runExportsCommand({
					argument: SAMPLE_PROJECT_PATH,
					projectContext: context,
				}) as TsInspectExportsResult;

				const getUserByIdExport: TsInspectExportDescription = result.exports[0];
				expect(getUserByIdExport.name).toBe("getUserById");
				expect(getUserByIdExport.kind).toBe("Export");
				expect(getUserByIdExport.valueOrType).toBe("value");
				expect(getUserByIdExport.reexported).toBe(false);
				expect(getUserByIdExport.sourceModule).toBe(undefined);

				const userAccountExport: TsInspectExportDescription = result.exports[5];
				expect(userAccountExport.valueOrType).toBe("value");

				const timeoutExport: TsInspectExportDescription = result.exports[7];
				expect(timeoutExport.valueOrType).toBe("value");
			},
		);

		it(
			"classifies the interface and type alias exports as types",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectExportsResult = runExportsCommand({
					argument: SAMPLE_PROJECT_PATH,
					projectContext: context,
				}) as TsInspectExportsResult;

				const userProfileExport: TsInspectExportDescription = result.exports[3];
				expect(userProfileExport.valueOrType).toBe("type");

				const statusExport: TsInspectExportDescription = result.exports[4];
				expect(statusExport.valueOrType).toBe("type");

				const directionExport: TsInspectExportDescription = result.exports[6];
				expect(directionExport.valueOrType).toBe("type");
			},
		);

		it(
			"matches the full DTO snapshot for the sample-project exports",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectExportsResult = runExportsCommand({
					argument: SAMPLE_PROJECT_PATH,
					projectContext: context,
				}) as TsInspectExportsResult;

				expect(result).toMatchSnapshot();
			},
		);
	},
);

describe(
	"runExportsCommand on the default-exports fixture",
	(): void => {
		it(
			"reports the default export and the re-exported interface",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "default-exports.ts",
					fixtureText: DEFAULT_EXPORTS_TEXT,
				});

				const result: TsInspectExportsResult = runExportsCommand({
					argument: DEFAULT_EXPORTS_PATH,
					projectContext: context,
				}) as TsInspectExportsResult;

				expect(result.file).toBe(DEFAULT_EXPORTS_PATH);
				expect(result.defaultExport).toBe("default");
				expect(result.exports.length).toBe(DEFAULT_EXPORTS_EXPORT_COUNT);

				const defaultExport: TsInspectExportDescription = result.exports[0];
				expect(defaultExport.name).toBe("default");
				expect(defaultExport.valueOrType).toBe("value");
				expect(defaultExport.location).toBe(undefined);
				expect(defaultExport.reexported).toBe(false);

				const widgetExport: TsInspectExportDescription = result.exports[1];
				expect(widgetExport.name).toBe("LocalWidget");
				expect(widgetExport.reexported).toBe(false);
				expect(widgetExport.location).toEqual({
					file: DEFAULT_EXPORTS_PATH,
					line: LOCAL_WIDGET_LINE,
					column: 1,
				});
			},
		);

		it(
			"matches the full DTO snapshot for the default-exports fixture",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "default-exports.ts",
					fixtureText: DEFAULT_EXPORTS_TEXT,
				});

				const result: TsInspectExportsResult = runExportsCommand({
					argument: DEFAULT_EXPORTS_PATH,
					projectContext: context,
				}) as TsInspectExportsResult;

				expect(result).toMatchSnapshot();
			},
		);
	},
);

describe(
	"runExportsCommand error paths",
	(): void => {
		it(
			"throws a TsInspectCommandError with code FILE_NOT_FOUND for a missing file",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchExportsError({
					argument: MISSING_FILE_PATH,
					projectContext: context,
				});

				expect(caughtError).toBeInstanceOf(TsInspectCommandError);
				expect(caughtError?.code).toBe("FILE_NOT_FOUND");
				expect(caughtError?.message).toBe("The file tests/fixtures/does-not-exist.ts could not be loaded.");
			},
		);

		it(
			"throws a TsInspectCommandError with code FILE_NOT_FOUND for an unsupported extension",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchExportsError({
					argument: UNSUPPORTED_EXTENSION_PATH,
					projectContext: context,
				});

				expect(caughtError?.code).toBe("FILE_NOT_FOUND");
			},
		);

		it(
			"throws a TsInspectCommandError with code FILE_NOT_FOUND when the file is not loaded into the project",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchExportsError({
					argument: DEFAULT_EXPORTS_PATH,
					projectContext: context,
				});

				expect(caughtError?.code).toBe("FILE_NOT_FOUND");
			},
		);
	},
);
