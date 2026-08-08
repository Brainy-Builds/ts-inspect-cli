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
	TsInspectReturnResult,
} from "@types-internal/return-types";

import {
	runReturnCommand,
} from "@handlers/run-return-command";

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

/** Expected 1-based line of `overloadedFunc` in the sample fixture. */
const OVERLOADED_FUNC_LINE: number = 70;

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

/** Inline source text of a sync function returning a promise. */
const SYNC_PROMISE_TEXT: string = `
	export function syncPromise(): Promise<string> {
		return Promise.resolve("x");
	}
`;

/** Parameters for creating an inline project context. */
interface CreateInlineContextParams {
	filePath: string;
	fileText: string;
}

/** Parameters for catching a return command error. */
interface CatchReturnErrorParams {
	argument: string;
	projectContext: TsInspectProjectContext;
}

/**
 * Create an in-memory project context with the given source file loaded.
 *
 * @param {CreateInlineContextParams} params - The in-memory file path and source text.
 * @returns {TsInspectProjectContext} The project context.
 */
function createInlineContext(
	params: CreateInlineContextParams,
): TsInspectProjectContext {
	const {
		filePath,
		fileText,
	}: CreateInlineContextParams = params;
	const project: Project = createTestProject();
	project.createSourceFile(
		filePath,
		fileText,
	);
	const context: TsInspectProjectContext = {
		project,
		rootDir: PROJECT_ROOT,
	};
	return context;
}

/**
 * Run runReturnCommand and return the caught command error, if any.
 *
 * @param {CatchReturnErrorParams} params - The symbol name and project context.
 * @returns {TsInspectCommandError | undefined} The caught error, or undefined on success.
 */
function catchReturnError(
	params: CatchReturnErrorParams,
): TsInspectCommandError | undefined {
	const {
		argument,
		projectContext,
	}: CatchReturnErrorParams = params;
	let caughtError: TsInspectCommandError | undefined;
	try {
		runReturnCommand({
			argument,
			projectContext,
		});
	} catch (error) {
		caughtError = error as TsInspectCommandError;
	}
	return caughtError;
}

describe(
	"runReturnCommand success",
	(): void => {
		it(
			"returns the return result for getUserById with the expected DTO shape",
			(): void => {
				const context: TsInspectProjectContext = createInlineContext({
					filePath: resolveFixturePath("sample-project.ts"),
					fileText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectReturnResult = runReturnCommand({
					argument: "getUserById",
					projectContext: context,
				}) as TsInspectReturnResult;

				expect(result.symbol).toBe("getUserById");
				expect(result.kind).toBe("FunctionDeclaration");
				expect(result.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: GET_USER_BY_ID_LINE,
					column: 1,
				});
				expect(result.returnType).toEqual({
					text: "Promise<UserProfile | null>",
					truncated: false,
				});
				expect(result.async).toBe(true);
				expect(result.promise).toBe(true);
				expect(result.promisePayload).toEqual({
					text: "UserProfile | null",
					truncated: false,
				});
				expect(result).toMatchSnapshot();
			},
		);

		it(
			"returns the union return type of the overloaded function implementation",
			(): void => {
				const context: TsInspectProjectContext = createInlineContext({
					filePath: resolveFixturePath("sample-project.ts"),
					fileText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectReturnResult = runReturnCommand({
					argument: "overloadedFunc",
					projectContext: context,
				}) as TsInspectReturnResult;

				expect(result.location.line).toBe(OVERLOADED_FUNC_LINE);
				expect(result.returnType).toEqual({
					text: "string | number",
					truncated: false,
				});
				expect(result.async).toBe(false);
				expect(result.promise).toBe(false);
				expect(result.promisePayload).toBe(undefined);
			},
		);
	},
);

describe(
	"runReturnCommand promise unwrapping",
	(): void => {
		it(
			"unwraps the promise payload of an async function with an inline object type",
			(): void => {
				const context: TsInspectProjectContext = createInlineContext({
					filePath: resolveFixturePath("sample-project.ts"),
					fileText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectReturnResult = runReturnCommand({
					argument: "asyncFetchData",
					projectContext: context,
				}) as TsInspectReturnResult;

				expect(result.symbol).toBe("asyncFetchData");
				expect(result.location.line).toBe(ASYNC_FETCH_DATA_LINE);
				expect(result.returnType).toEqual({
					text: "Promise<{ data: unknown; }>",
					truncated: false,
				});
				expect(result.async).toBe(true);
				expect(result.promise).toBe(true);
				expect(result.promisePayload).toEqual({
					text: "{ data: unknown; }",
					truncated: false,
				});
			},
		);

		it(
			"marks a sync function returning a promise as promise without async",
			(): void => {
				const context: TsInspectProjectContext = createInlineContext({
					filePath: "src/sync-promise.ts",
					fileText: SYNC_PROMISE_TEXT,
				});

				const result: TsInspectReturnResult = runReturnCommand({
					argument: "syncPromise",
					projectContext: context,
				}) as TsInspectReturnResult;

				expect(result.returnType).toEqual({
					text: "Promise<string>",
					truncated: false,
				});
				expect(result.async).toBe(false);
				expect(result.promise).toBe(true);
				expect(result.promisePayload).toEqual({
					text: "string",
					truncated: false,
				});
			},
		);
	},
);

describe(
	"runReturnCommand errors",
	(): void => {
		it(
			"throws a TsInspectCommandError with code UNSUPPORTED_DECLARATION for an interface symbol",
			(): void => {
				const context: TsInspectProjectContext = createInlineContext({
					filePath: resolveFixturePath("sample-project.ts"),
					fileText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchReturnError({
					argument: "UserProfile",
					projectContext: context,
				});

				expect(caughtError).toBeInstanceOf(TsInspectCommandError);
				expect(caughtError?.code).toBe("UNSUPPORTED_DECLARATION");
				expect(caughtError?.message).toBe("The symbol UserProfile is not a function-like declaration.");
			},
		);

		it(
			"throws a TsInspectCommandError with code SYMBOL_NOT_FOUND for a missing symbol",
			(): void => {
				const context: TsInspectProjectContext = createInlineContext({
					filePath: resolveFixturePath("sample-project.ts"),
					fileText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchReturnError({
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
				const context: TsInspectProjectContext = createInlineContext({
					filePath: resolveFixturePath("ambiguity-project.ts"),
					fileText: AMBIGUITY_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchReturnError({
					argument: "SharedRecord",
					projectContext: context,
				});

				expect(caughtError?.code).toBe("AMBIGUOUS_SYMBOL");
				expect(caughtError?.candidates?.length).toBe(AMBIGUOUS_CANDIDATE_COUNT);
			},
		);
	},
);
