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
	TsInspectAtResult,
} from "@types-internal/location-types";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types";

import {
	runAtCommand,
} from "@handlers/run-at-command";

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

/** Repo-relative location argument of the `email` identifier. */
const EMAIL_IDENTIFIER_ARGUMENT: string = "tests/fixtures/sample-project.ts:11:4";

/** Expected 1-based line of the `email` identifier in the sample fixture. */
const EMAIL_IDENTIFIER_LINE: number = 11;

/** Expected 1-based column of the `email` identifier in the sample fixture. */
const EMAIL_IDENTIFIER_COLUMN: number = 2;

/** Repo-relative location argument of the `UserProfile` interface declaration. */
const USER_PROFILE_ARGUMENT: string = "tests/fixtures/sample-project.ts:8:1";

/** Repo-relative location argument of the `getUserById` function declaration. */
const GET_USER_BY_ID_ARGUMENT: string = "tests/fixtures/sample-project.ts:40:1";

/** Repo-relative location argument of the `createdAt` property signature. */
const CREATED_AT_ARGUMENT: string = "tests/fixtures/sample-project.ts:12:2";

/** A location argument with a column beyond the line's end. */
const OUT_OF_RANGE_COLUMN_ARGUMENT: string = "tests/fixtures/sample-project.ts:5:999";

/** A location argument with a line far beyond the fixture. */
const OUT_OF_RANGE_LINE_ARGUMENT: string = "tests/fixtures/sample-project.ts:100000:5";

/** A location argument pointing at a file that does not exist. */
const MISSING_FILE_ARGUMENT: string = "tests/fixtures/does-not-exist.ts:1:1";

/** A location argument with a non-numeric line and column. */
const NON_NUMERIC_ARGUMENT: string = "tests/fixtures/sample-project.ts:abc:def";

/** A location argument with line zero. */
const ZERO_LINE_ARGUMENT: string = "tests/fixtures/sample-project.ts:0:5";

/** A location argument with column zero. */
const ZERO_COLUMN_ARGUMENT: string = "tests/fixtures/sample-project.ts:5:0";

/** Fixture text of `tests/fixtures/sample-project.ts`. */
const SAMPLE_PROJECT_TEXT: string = readFileSync(
	resolveFixturePath("sample-project.ts"),
	"utf8",
);

/** Parameters for loading a fixture into an in-memory project. */
interface LoadFixtureParams {
	fixtureName: string;
	fixtureText: string;
}

/** Parameters for catching an at command error. */
interface CatchAtErrorParams {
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
 * Run runAtCommand and return the caught command error, if any.
 *
 * @param {CatchAtErrorParams} params - The location argument and project context.
 * @returns {TsInspectCommandError | undefined} The caught error, or undefined on success.
 */
function catchAtError(
	params: CatchAtErrorParams,
): TsInspectCommandError | undefined {
	const {
		argument,
		projectContext,
	}: CatchAtErrorParams = params;
	let caughtError: TsInspectCommandError | undefined;
	try {
		runAtCommand({
			argument,
			projectContext,
		});
	} catch (error) {
		caughtError = error as TsInspectCommandError;
	}
	return caughtError;
}

describe(
	"runAtCommand with valid locations",
	(): void => {
		it(
			"snapshots the email identifier at its declaration location",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectAtResult = runAtCommand({
					argument: EMAIL_IDENTIFIER_ARGUMENT,
					projectContext: context,
				}) as TsInspectAtResult;

				expect(result.file).toBe("tests/fixtures/sample-project.ts");
				expect(result.line).toBe(EMAIL_IDENTIFIER_LINE);
				expect(result.column).toBe(EMAIL_IDENTIFIER_COLUMN);
				expect(result.nodeKind).toBe("Identifier");
				expect(result.nodeText).toEqual({
					text: "email",
					truncated: false,
				});
				expect(result.symbol).toBe("email");
				expect(result.definitions).toEqual([
					{
						kind: "PropertySignature",
						location: {
							file: "tests/fixtures/sample-project.ts",
							line: 11,
							column: 2,
						},
						external: false,
					},
				]);
			},
		);

		it(
			"snapshots the UserProfile interface declaration",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectAtResult = runAtCommand({
					argument: USER_PROFILE_ARGUMENT,
					projectContext: context,
				}) as TsInspectAtResult;

				expect(result.nodeKind).toBe("InterfaceDeclaration");
				expect(result.nodeText).toEqual({
					text: "export interface UserProfile {\n\tid: number;\n\tname: string;\n\temail?: string;\n\treadonly createdAt: Date;\n}",
					truncated: false,
				});
				expect(result.symbol).toBe("UserProfile");
				expect(result.type).toBe(undefined);
			},
		);

		it(
			"snapshots the getUserById function declaration with truncated node text",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectAtResult = runAtCommand({
					argument: GET_USER_BY_ID_ARGUMENT,
					projectContext: context,
				}) as TsInspectAtResult;

				expect(result.nodeKind).toBe("FunctionDeclaration");
				expect(result.nodeText.truncated).toBe(true);
				expect(result.symbol).toBe("getUserById");
				expect(result.definitions[0].kind).toBe("FunctionDeclaration");
			},
		);

		it(
			"matches the full DTO snapshot for the createdAt property signature",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectAtResult = runAtCommand({
					argument: CREATED_AT_ARGUMENT,
					projectContext: context,
				}) as TsInspectAtResult;

				expect(result).toMatchSnapshot();
			},
		);
	},
);

describe(
	"runAtCommand error paths",
	(): void => {
		it(
			"throws a TsInspectCommandError with code INVALID_LOCATION for an out-of-range column",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchAtError({
					argument: OUT_OF_RANGE_COLUMN_ARGUMENT,
					projectContext: context,
				});

				expect(caughtError).toBeInstanceOf(TsInspectCommandError);
				expect(caughtError?.code).toBe("INVALID_LOCATION");
				expect(caughtError?.message).toBe("The location tests/fixtures/sample-project.ts:5:999 could not be resolved.");
			},
		);

		it(
			"throws a TsInspectCommandError with code INVALID_LOCATION for an out-of-range line",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchAtError({
					argument: OUT_OF_RANGE_LINE_ARGUMENT,
					projectContext: context,
				});

				expect(caughtError?.code).toBe("INVALID_LOCATION");
			},
		);

		it(
			"throws a TsInspectCommandError with code INVALID_LOCATION for a missing file",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchAtError({
					argument: MISSING_FILE_ARGUMENT,
					projectContext: context,
				});

				expect(caughtError?.code).toBe("INVALID_LOCATION");
				expect(caughtError?.message).toBe("The location tests/fixtures/does-not-exist.ts:1:1 could not be resolved.");
			},
		);

		it(
			"throws a TsInspectCommandError with code INVALID_LOCATION for a non-numeric suffix",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchAtError({
					argument: NON_NUMERIC_ARGUMENT,
					projectContext: context,
				});

				expect(caughtError?.code).toBe("INVALID_LOCATION");
			},
		);

		it(
			"throws a TsInspectCommandError with code INVALID_LOCATION for a zero line or column",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const zeroLineError: TsInspectCommandError | undefined = catchAtError({
					argument: ZERO_LINE_ARGUMENT,
					projectContext: context,
				});
				const zeroColumnError: TsInspectCommandError | undefined = catchAtError({
					argument: ZERO_COLUMN_ARGUMENT,
					projectContext: context,
				});

				expect(zeroLineError?.code).toBe("INVALID_LOCATION");
				expect(zeroColumnError?.code).toBe("INVALID_LOCATION");
			},
		);
	},
);
