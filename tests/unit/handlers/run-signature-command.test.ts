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
	TsInspectSignatureDescription,
	TsInspectSignatureParameterDescription,
	TsInspectSignatureResult,
} from "@types-internal/signature-types";

import {
	runSignatureCommand,
} from "@handlers/run-signature-command";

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

/** Expected 1-based line of the first overload declaration in the sample fixture. */
const FIRST_OVERLOAD_LINE: number = 68;

/** Expected 1-based line of the second overload declaration in the sample fixture. */
const SECOND_OVERLOAD_LINE: number = 69;

/** Expected number of overloads of `overloadedFunc`. */
const OVERLOAD_COUNT: number = 2;

/** Expected number of parameters of `getUserById`. */
const GET_USER_BY_ID_PARAMETER_COUNT: number = 2;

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

/** Parameters for catching a signature command error. */
interface CatchSignatureErrorParams {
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
 * Run runSignatureCommand and return the caught command error, if any.
 *
 * @param {CatchSignatureErrorParams} params - The symbol name and project context.
 * @returns {TsInspectCommandError | undefined} The caught error, or undefined on success.
 */
function catchSignatureError(
	params: CatchSignatureErrorParams,
): TsInspectCommandError | undefined {
	const {
		argument,
		projectContext,
	}: CatchSignatureErrorParams = params;
	let caughtError: TsInspectCommandError | undefined;
	try {
		runSignatureCommand({
			argument,
			projectContext,
		});
	} catch (error) {
		caughtError = error as TsInspectCommandError;
	}
	return caughtError;
}

describe(
	"runSignatureCommand in symbol mode for overloads",
	(): void => {
		it(
			"preserves both overloads of overloadedFunc as distinct call signatures",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectSignatureResult = runSignatureCommand({
					argument: "overloadedFunc",
					projectContext: context,
				}) as TsInspectSignatureResult;

				expect(result.symbol).toBe("overloadedFunc");
				expect(result.kind).toBe("FunctionDeclaration");
				expect(result.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: 70,
					column: 1,
				});
				expect(result.callSignatures.length).toBe(OVERLOAD_COUNT);
				expect(result.constructSignatures).toEqual([]);

				const firstSignature: TsInspectSignatureDescription = result.callSignatures[0];
				expect(firstSignature.typeParameters).toEqual([]);
				expect(firstSignature.parameters[0].name).toBe("x");
				expect(firstSignature.parameters[0].type).toEqual({
					text: "string",
					truncated: false,
				});
				expect(firstSignature.returnType).toEqual({
					text: "string",
					truncated: false,
				});
				expect(firstSignature.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: FIRST_OVERLOAD_LINE,
					column: 1,
				});

				const secondSignature: TsInspectSignatureDescription = result.callSignatures[1];
				expect(secondSignature.parameters[0].type).toEqual({
					text: "number",
					truncated: false,
				});
				expect(secondSignature.returnType).toEqual({
					text: "number",
					truncated: false,
				});
				expect(secondSignature.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: SECOND_OVERLOAD_LINE,
					column: 1,
				});
			},
		);
	},
);

describe(
	"runSignatureCommand in symbol mode for functions",
	(): void => {
		it(
			"describes the call signatures of getUserById",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectSignatureResult = runSignatureCommand({
					argument: "getUserById",
					projectContext: context,
				}) as TsInspectSignatureResult;

				expect(result.symbol).toBe("getUserById");
				expect(result.kind).toBe("FunctionDeclaration");
				expect(result.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: GET_USER_BY_ID_LINE,
					column: 1,
				});
				expect(result.callSignatures.length).toBe(1);
				expect(result.constructSignatures).toEqual([]);

				const signature: TsInspectSignatureDescription = result.callSignatures[0];
				expect(signature.parameters.length).toBe(GET_USER_BY_ID_PARAMETER_COUNT);
				const idParameter: TsInspectSignatureParameterDescription = signature.parameters[0];
				expect(idParameter.name).toBe("id");
				expect(idParameter.type).toEqual({
					text: "number",
					truncated: false,
				});
				expect(idParameter.optional).toBe(false);
				expect(idParameter.rest).toBe(false);
				const optionsParameter: TsInspectSignatureParameterDescription = signature.parameters[1];
				expect(optionsParameter.name).toBe("options");
				expect(optionsParameter.type).toEqual({
					text: "{ includeProfile: boolean; } | undefined",
					truncated: false,
				});
				expect(optionsParameter.optional).toBe(true);
				expect(signature.returnType).toEqual({
					text: "Promise<UserProfile | null>",
					truncated: false,
				});
				expect(signature.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: GET_USER_BY_ID_LINE,
					column: 1,
				});
			},
		);

		it(
			"matches the full DTO snapshot for the getUserById signatures",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectSignatureResult = runSignatureCommand({
					argument: "getUserById",
					projectContext: context,
				}) as TsInspectSignatureResult;

				expect(result).toMatchSnapshot();
			},
		);
	},
);

describe(
	"runSignatureCommand errors",
	(): void => {
		it(
			"throws a TsInspectCommandError with code SIGNATURE_NOT_FOUND for the UserAccount class instance type",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchSignatureError({
					argument: "UserAccount",
					projectContext: context,
				});

				expect(caughtError).toBeInstanceOf(TsInspectCommandError);
				expect(caughtError?.code).toBe("SIGNATURE_NOT_FOUND");
				expect(caughtError?.message).toBe("No call or construct signatures were found for UserAccount.");
			},
		);

		it(
			"throws a TsInspectCommandError with code SIGNATURE_NOT_FOUND for a type alias",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchSignatureError({
					argument: "Status",
					projectContext: context,
				});

				expect(caughtError?.code).toBe("SIGNATURE_NOT_FOUND");
				expect(caughtError?.message).toBe("No call or construct signatures were found for Status.");
			},
		);

		it(
			"throws a TsInspectCommandError with code SIGNATURE_NOT_FOUND for a primitive variable",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchSignatureError({
					argument: "DEFAULT_TIMEOUT",
					projectContext: context,
				});

				expect(caughtError?.code).toBe("SIGNATURE_NOT_FOUND");
			},
		);

		it(
			"throws a TsInspectCommandError with code SYMBOL_NOT_FOUND for a missing symbol",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchSignatureError({
					argument: "NoSuchSymbol",
					projectContext: context,
				});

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

				const caughtError: TsInspectCommandError | undefined = catchSignatureError({
					argument: "SharedRecord",
					projectContext: context,
				});

				expect(caughtError?.code).toBe("AMBIGUOUS_SYMBOL");
			},
		);
	},
);

describe(
	"runSignatureCommand in location mode",
	(): void => {
		it(
			"resolves the signatures of a function at its declaration location",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectSignatureResult = runSignatureCommand({
					argument: "tests/fixtures/sample-project.ts:40:1",
					projectContext: context,
				}) as TsInspectSignatureResult;

				expect(result.symbol).toBe("getUserById");
				expect(result.kind).toBe("FunctionDeclaration");
				expect(result.callSignatures.length).toBe(1);
				expect(result.callSignatures[0].returnType).toEqual({
					text: "Promise<UserProfile | null>",
					truncated: false,
				});
			},
		);

		it(
			"returns empty signature lists for a node without signatures",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectSignatureResult = runSignatureCommand({
					argument: "tests/fixtures/sample-project.ts:12:2",
					projectContext: context,
				}) as TsInspectSignatureResult;

				expect(result.symbol).toBe("createdAt");
				expect(result.kind).toBe("PropertySignature");
				expect(result.callSignatures).toEqual([]);
				expect(result.constructSignatures).toEqual([]);
			},
		);

		it(
			"throws INVALID_LOCATION when the location cannot be resolved",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchSignatureError({
					argument: "tests/fixtures/does-not-exist.ts:1:1",
					projectContext: context,
				});

				expect(caughtError?.code).toBe("INVALID_LOCATION");
				expect(caughtError?.message).toBe("The location tests/fixtures/does-not-exist.ts:1:1 could not be resolved.");
			},
		);

		it(
			"throws INVALID_LOCATION for a non-numeric location suffix",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchSignatureError({
					argument: "tests/fixtures/sample-project.ts:abc:def",
					projectContext: context,
				});

				expect(caughtError?.code).toBe("INVALID_LOCATION");
			},
		);
	},
);
