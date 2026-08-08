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
	TsInspectProjectContext,
} from "@types-internal/query-types";
import type {
	TsInspectTypeResult,
} from "@types-internal/type-description-types";

import {
	runTypeCommand,
} from "@handlers/run-type-command";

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

/** Expected 1-based line of `getUserById` in the sample fixture. */
const GET_USER_BY_ID_LINE: number = 40;

/** Expected 1-based line of `UserProfile` in the sample fixture. */
const USER_PROFILE_LINE: number = 8;

/** Expected 1-based line of `Status` in the sample fixture. */
const STATUS_LINE: number = 15;

/** Expected 1-based line of `DEFAULT_TIMEOUT` in the sample fixture. */
const DEFAULT_TIMEOUT_LINE: number = 110;

/** Expected 1-based column of the `DEFAULT_TIMEOUT` variable declaration. */
const DEFAULT_TIMEOUT_COLUMN: number = 14;

/** Expected number of ambiguity candidates for `SharedRecord`. */
const AMBIGUOUS_CANDIDATE_COUNT: number = 2;

/** Fixture text of `tests/fixtures/sample-project.ts`. */
const SAMPLE_PROJECT_TEXT: string = readFileSync(
	resolveFixturePath("sample-project.ts"),
	"utf8",
);

/** Fixture text of `tests/fixtures/ambiguity-project.ts`. */
const AMBIGUITY_PROJECT_TEXT: string = readFileSync(
	resolveFixturePath("ambiguity-project.ts"),
	"utf8",
);

/** Parameters for loading a fixture into an in-memory project. */
interface LoadFixtureParams {
	fixtureName: string;
	fixtureText: string;
}

/** Parameters for catching a type command error. */
interface CatchTypeErrorParams {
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
 * Run runTypeCommand and return the caught command error, if any.
 *
 * @param {CatchTypeErrorParams} params - The symbol name and project context.
 * @returns {TsInspectCommandError | undefined} The caught error, or undefined on success.
 */
function catchTypeError(
	params: CatchTypeErrorParams,
): TsInspectCommandError | undefined {
	const {
		argument,
		projectContext,
	}: CatchTypeErrorParams = params;
	let caughtError: TsInspectCommandError | undefined;
	try {
		runTypeCommand({
			argument,
			projectContext,
		});
	} catch (error) {
		caughtError = error as TsInspectCommandError;
	}
	return caughtError;
}

describe(
	"runTypeCommand in symbol mode for declarations",
	(): void => {
		it(
			"describes the type of the getUserById function declaration",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectTypeResult = runTypeCommand({
					argument: "getUserById",
					projectContext: context,
				}) as TsInspectTypeResult;

				expect(result.symbol).toBe("getUserById");
				expect(result.nodeKind).toBe("FunctionDeclaration");
				expect(result.nodeText?.truncated).toBe(true);
				expect(result.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: GET_USER_BY_ID_LINE,
					column: 1,
				});
				expect(result.type).toEqual({
					display: "typeof getUserById",
					resolved: "typeof getUserById",
					kind: "object",
					union: false,
					intersection: false,
					alias: undefined,
					truncated: false,
				});
			},
		);

		it(
			"describes the type of the UserProfile interface",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectTypeResult = runTypeCommand({
					argument: "UserProfile",
					projectContext: context,
				}) as TsInspectTypeResult;

				expect(result.symbol).toBe("UserProfile");
				expect(result.nodeKind).toBe("InterfaceDeclaration");
				expect(result.nodeText?.truncated).toBe(false);
				expect(result.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: USER_PROFILE_LINE,
					column: 1,
				});
				expect(result.type).toEqual({
					display: "UserProfile",
					resolved: "UserProfile",
					kind: "object",
					union: false,
					intersection: false,
					alias: undefined,
					truncated: false,
				});
			},
		);
	},
);

describe(
	"runTypeCommand in symbol mode for aliases and variables",
	(): void => {
		it(
			"describes the Status union type alias with its alias name",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectTypeResult = runTypeCommand({
					argument: "Status",
					projectContext: context,
				}) as TsInspectTypeResult;

				expect(result.symbol).toBe("Status");
				expect(result.nodeKind).toBe("TypeAliasDeclaration");
				expect(result.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: STATUS_LINE,
					column: 1,
				});
				expect(result.type).toEqual({
					display: "\"active\" | \"inactive\" | \"pending\"",
					resolved: "\"active\" | \"inactive\" | \"pending\"",
					kind: "union",
					union: true,
					intersection: false,
					alias: "Status",
					truncated: false,
				});
			},
		);

		it(
			"describes the number type of the DEFAULT_TIMEOUT variable",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectTypeResult = runTypeCommand({
					argument: "DEFAULT_TIMEOUT",
					projectContext: context,
				}) as TsInspectTypeResult;

				expect(result.symbol).toBe("DEFAULT_TIMEOUT");
				expect(result.nodeKind).toBe("VariableDeclaration");
				expect(result.nodeText).toEqual({
					text: "DEFAULT_TIMEOUT: number = 5000",
					truncated: false,
				});
				expect(result.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: DEFAULT_TIMEOUT_LINE,
					column: DEFAULT_TIMEOUT_COLUMN,
				});
				expect(result.type).toEqual({
					display: "number",
					resolved: "number",
					kind: "number",
					union: false,
					intersection: false,
					alias: undefined,
					truncated: false,
				});
			},
		);

		it(
			"matches the full DTO snapshot for the getUserById type result",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectTypeResult = runTypeCommand({
					argument: "getUserById",
					projectContext: context,
				}) as TsInspectTypeResult;

				expect(result).toMatchSnapshot();
			},
		);
	},
);

describe(
	"runTypeCommand in location mode",
	(): void => {
		it(
			"resolves the type of a node at a property signature location",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectTypeResult = runTypeCommand({
					argument: "tests/fixtures/sample-project.ts:12:2",
					projectContext: context,
				}) as TsInspectTypeResult;

				expect(result.symbol).toBe("createdAt");
				expect(result.nodeKind).toBe("PropertySignature");
				expect(result.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: 12,
					column: 2,
				});
				expect(result.type).toEqual({
					display: "Date",
					resolved: "Date",
					kind: "object",
					union: false,
					intersection: false,
					alias: undefined,
					truncated: false,
				});
			},
		);

		it(
			"resolves the type of an identifier at a property name location",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectTypeResult = runTypeCommand({
					argument: "tests/fixtures/sample-project.ts:11:2",
					projectContext: context,
				}) as TsInspectTypeResult;

				expect(result.symbol).toBe("email");
				expect(result.nodeKind).toBe("Identifier");
				expect(result.type).toEqual({
					display: "string | undefined",
					resolved: "string | undefined",
					kind: "union",
					union: true,
					intersection: false,
					alias: undefined,
					truncated: false,
				});
			},
		);

		it(
			"throws INVALID_LOCATION when the location cannot be resolved",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchTypeError({
					argument: "tests/fixtures/does-not-exist.ts:1:1",
					projectContext: context,
				});

				expect(caughtError).toBeInstanceOf(TsInspectCommandError);
				expect(caughtError?.code).toBe("INVALID_LOCATION");
				expect(caughtError?.message).toBe("The location tests/fixtures/does-not-exist.ts:1:1 could not be resolved.");
			},
		);

		it(
			"throws INVALID_LOCATION for an out-of-range column",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchTypeError({
					argument: "tests/fixtures/sample-project.ts:5:999",
					projectContext: context,
				});

				expect(caughtError?.code).toBe("INVALID_LOCATION");
			},
		);

		it(
			"throws INVALID_LOCATION for a non-numeric location suffix",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchTypeError({
					argument: "tests/fixtures/sample-project.ts:abc:def",
					projectContext: context,
				});

				expect(caughtError?.code).toBe("INVALID_LOCATION");
			},
		);
	},
);

describe(
	"runTypeCommand errors",
	(): void => {
		it(
			"throws a TsInspectCommandError with code SYMBOL_NOT_FOUND for a missing symbol",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchTypeError({
					argument: "NoSuchSymbol",
					projectContext: context,
				});

				expect(caughtError).toBeInstanceOf(TsInspectCommandError);
				expect(caughtError?.code).toBe("SYMBOL_NOT_FOUND");
				expect(caughtError?.message).toBe("No project symbol named NoSuchSymbol was found.");
			},
		);

		it(
			"throws a TsInspectCommandError with code AMBIGUOUS_SYMBOL for a merged symbol",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "ambiguity-project.ts",
					fixtureText: AMBIGUITY_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchTypeError({
					argument: "SharedRecord",
					projectContext: context,
				});

				expect(caughtError?.code).toBe("AMBIGUOUS_SYMBOL");
				expect(caughtError?.candidates?.length).toBe(AMBIGUOUS_CANDIDATE_COUNT);
			},
		);
	},
);
