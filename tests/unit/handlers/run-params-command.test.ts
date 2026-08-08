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
	TsInspectParameterDescription,
	TsInspectParamsResult,
} from "@types-internal/parameter-types";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types";

import {
	runParamsCommand,
} from "@handlers/run-params-command";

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

/** Expected number of parameters of `getUserById`. */
const GET_USER_BY_ID_PARAMETER_COUNT: number = 2;

/** Expected number of parameters of `overloadedFunc`. */
const OVERLOADED_FUNC_PARAMETER_COUNT: number = 1;

/** Expected 1-based line of `asyncFetchData` in the sample fixture. */
const ASYNC_FETCH_DATA_LINE: number = 76;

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

/** Parameters for catching a params command error. */
interface CatchParamsErrorParams {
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
 * Run runParamsCommand and return the caught command error, if any.
 *
 * @param {CatchParamsErrorParams} params - The symbol name and project context.
 * @returns {TsInspectCommandError | undefined} The caught error, or undefined on success.
 */
function catchParamsError(
	params: CatchParamsErrorParams,
): TsInspectCommandError | undefined {
	const {
		argument,
		projectContext,
	}: CatchParamsErrorParams = params;
	let caughtError: TsInspectCommandError | undefined;
	try {
		runParamsCommand({
			argument,
			projectContext,
		});
	} catch (error) {
		caughtError = error as TsInspectCommandError;
	}
	return caughtError;
}

describe(
	"runParamsCommand success",
	(): void => {
		it(
			"returns the params result for getUserById with the expected DTO shape",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectParamsResult = runParamsCommand({
					argument: "getUserById",
					projectContext: context,
				}) as TsInspectParamsResult;

				expect(result.symbol).toBe("getUserById");
				expect(result.kind).toBe("FunctionDeclaration");
				expect(result.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: GET_USER_BY_ID_LINE,
					column: 1,
				});
				expect(result.parameters.length).toBe(GET_USER_BY_ID_PARAMETER_COUNT);
				expect(result).toMatchSnapshot();
			},
		);

		it(
			"describes the id parameter of getUserById",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectParamsResult = runParamsCommand({
					argument: "getUserById",
					projectContext: context,
				}) as TsInspectParamsResult;

				const idParameter: TsInspectParameterDescription = result.parameters[0];
				expect(idParameter.name).toBe("id");
				expect(idParameter.type).toEqual({
					text: "number",
					truncated: false,
				});
				expect(idParameter.optional).toBe(false);
				expect(idParameter.rest).toBe(false);
				expect(idParameter.hasInitializer).toBe(false);
				expect(idParameter.properties).toEqual([]);
			},
		);

		it(
			"describes the optional options parameter of getUserById",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectParamsResult = runParamsCommand({
					argument: "getUserById",
					projectContext: context,
				}) as TsInspectParamsResult;

				const optionsParameter: TsInspectParameterDescription = result.parameters[1];
				expect(optionsParameter.name).toBe("options");
				expect(optionsParameter.type).toEqual({
					text: "{ includeProfile: boolean; } | undefined",
					truncated: false,
				});
				expect(optionsParameter.optional).toBe(true);
				expect(optionsParameter.rest).toBe(false);
				expect(optionsParameter.hasInitializer).toBe(false);
			},
		);
	},
);

describe(
	"runParamsCommand on overloads and rest parameters",
	(): void => {
		it(
			"merges the overload signatures of overloadedFunc into one parameter list",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectParamsResult = runParamsCommand({
					argument: "overloadedFunc",
					projectContext: context,
				}) as TsInspectParamsResult;

				expect(result.kind).toBe("FunctionDeclaration");
				expect(result.parameters.length).toBe(OVERLOADED_FUNC_PARAMETER_COUNT);
				const xParameter: TsInspectParameterDescription = result.parameters[0];
				expect(xParameter.name).toBe("x");
				expect(xParameter.type).toEqual({
					text: "string | number",
					truncated: false,
				});
				expect(xParameter.optional).toBe(false);
				expect(xParameter.rest).toBe(false);
				expect(xParameter.hasInitializer).toBe(false);
			},
		);

		it(
			"describes the rest parameter of asyncFetchData",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectParamsResult = runParamsCommand({
					argument: "asyncFetchData",
					projectContext: context,
				}) as TsInspectParamsResult;

				expect(result.symbol).toBe("asyncFetchData");
				expect(result.location.line).toBe(ASYNC_FETCH_DATA_LINE);
				const restParameter: TsInspectParameterDescription = result.parameters[1];
				expect(restParameter.name).toBe("rest");
				expect(restParameter.type).toEqual({
					text: "string[]",
					truncated: false,
				});
				expect(restParameter.optional).toBe(true);
				expect(restParameter.rest).toBe(true);
				expect(restParameter.hasInitializer).toBe(false);
				expect(restParameter.properties.length).toBeGreaterThan(0);
			},
		);
	},
);

describe(
	"runParamsCommand errors",
	(): void => {
		it(
			"throws a TsInspectCommandError with code UNSUPPORTED_DECLARATION for an interface symbol",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchParamsError({
					argument: "UserProfile",
					projectContext: context,
				});

				expect(caughtError).toBeInstanceOf(TsInspectCommandError);
				expect(caughtError?.code).toBe("UNSUPPORTED_DECLARATION");
				expect(caughtError?.message).toBe("The symbol UserProfile is not a function-like declaration.");
			},
		);

		it(
			"throws a TsInspectCommandError with code UNSUPPORTED_DECLARATION for a variable symbol",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchParamsError({
					argument: "DEFAULT_TIMEOUT",
					projectContext: context,
				});

				expect(caughtError?.code).toBe("UNSUPPORTED_DECLARATION");
				expect(caughtError?.message).toBe("The symbol DEFAULT_TIMEOUT is not a function-like declaration.");
			},
		);

		it(
			"throws a TsInspectCommandError with code SYMBOL_NOT_FOUND for a missing symbol",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchParamsError({
					argument: "NoSuchFunction",
					projectContext: context,
				});

				expect(caughtError?.code).toBe("SYMBOL_NOT_FOUND");
				expect(caughtError?.message).toBe("No project symbol named NoSuchFunction was found.");
			},
		);

		it(
			"throws a TsInspectCommandError with code AMBIGUOUS_SYMBOL for a merged symbol",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "ambiguity-project.ts",
					fixtureText: AMBIGUITY_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchParamsError({
					argument: "SharedRecord",
					projectContext: context,
				});

				expect(caughtError?.code).toBe("AMBIGUOUS_SYMBOL");
				expect(caughtError?.candidates?.length).toBe(AMBIGUOUS_CANDIDATE_COUNT);
			},
		);
	},
);
