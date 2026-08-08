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
	TsInspectDeclarationInfo,
	TsInspectDefinitionResult,
} from "@types-internal/definition-types";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types";

import {
	runDefinitionCommand,
} from "@handlers/run-definition-command";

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

/** Expected 1-based line of `UserAccount` in the sample fixture. */
const USER_ACCOUNT_LINE: number = 20;

/** Expected 1-based line of the first overload of `overloadedFunc`. */
const FIRST_OVERLOAD_LINE: number = 68;

/** Expected number of declarations of `overloadedFunc`. */
const OVERLOAD_DECLARATION_COUNT: number = 3;

/** Expected 1-based line of the `Color` enum in the edge-cases fixture. */
const COLOR_LINE: number = 21;

/** Expected number of ambiguity candidates for `SharedRecord`. */
const AMBIGUOUS_CANDIDATE_COUNT: number = 2;

/** Fixture text of `tests/fixtures/sample-project.ts`. */
const SAMPLE_PROJECT_TEXT: string = readFileSync(
	resolveFixturePath("sample-project.ts"),
	"utf8",
);

/** Fixture text of `tests/fixtures/edge-cases.ts`. */
const EDGE_CASES_TEXT: string = readFileSync(
	resolveFixturePath("edge-cases.ts"),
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

/** Parameters for catching a definition command error. */
interface CatchDefinitionErrorParams {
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
 * Run runDefinitionCommand and return the caught command error, if any.
 *
 * @param {CatchDefinitionErrorParams} params - The symbol name and project context.
 * @returns {TsInspectCommandError | undefined} The caught error, or undefined on success.
 */
function catchDefinitionError(
	params: CatchDefinitionErrorParams,
): TsInspectCommandError | undefined {
	const {
		argument,
		projectContext,
	}: CatchDefinitionErrorParams = params;
	let caughtError: TsInspectCommandError | undefined;
	try {
		runDefinitionCommand({
			argument,
			projectContext,
		});
	} catch (error) {
		caughtError = error as TsInspectCommandError;
	}
	return caughtError;
}

describe(
	"runDefinitionCommand success for declarations",
	(): void => {
		it(
			"reports the single function declaration of getUserById",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectDefinitionResult = runDefinitionCommand({
					argument: "getUserById",
					projectContext: context,
				}) as TsInspectDefinitionResult;

				expect(result.symbol).toBe("getUserById");
				expect(result.declarations).toEqual([
					{
						kind: "FunctionDeclaration",
						location: {
							file: "tests/fixtures/sample-project.ts",
							line: GET_USER_BY_ID_LINE,
							column: 1,
						},
						external: false,
					},
				]);
			},
		);

		it(
			"reports the interface declaration of UserProfile",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectDefinitionResult = runDefinitionCommand({
					argument: "UserProfile",
					projectContext: context,
				}) as TsInspectDefinitionResult;

				expect(result.symbol).toBe("UserProfile");
				expect(result.declarations.length).toBe(1);
				const declaration: TsInspectDeclarationInfo = result.declarations[0];
				expect(declaration.kind).toBe("InterfaceDeclaration");
				expect(declaration.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: USER_PROFILE_LINE,
					column: 1,
				});
				expect(declaration.external).toBe(false);
			},
		);

		it(
			"reports the class declaration of UserAccount",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectDefinitionResult = runDefinitionCommand({
					argument: "UserAccount",
					projectContext: context,
				}) as TsInspectDefinitionResult;

				expect(result.symbol).toBe("UserAccount");
				const declaration: TsInspectDeclarationInfo = result.declarations[0];
				expect(declaration.kind).toBe("ClassDeclaration");
				expect(declaration.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: USER_ACCOUNT_LINE,
					column: 1,
				});
			},
		);
	},
);

describe(
	"runDefinitionCommand success for other declarations",
	(): void => {
		it(
			"reports every overload declaration of overloadedFunc",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectDefinitionResult = runDefinitionCommand({
					argument: "overloadedFunc",
					projectContext: context,
				}) as TsInspectDefinitionResult;

				expect(result.symbol).toBe("overloadedFunc");
				expect(result.declarations.length).toBe(OVERLOAD_DECLARATION_COUNT);
				expect(result.declarations[0].location.line).toBe(FIRST_OVERLOAD_LINE);
			},
		);

		it(
			"reports the enum declaration of Color from the edge-cases fixture",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "edge-cases.ts",
					fixtureText: EDGE_CASES_TEXT,
				});

				const result: TsInspectDefinitionResult = runDefinitionCommand({
					argument: "Color",
					projectContext: context,
				}) as TsInspectDefinitionResult;

				expect(result.symbol).toBe("Color");
				const declaration: TsInspectDeclarationInfo = result.declarations[0];
				expect(declaration.kind).toBe("EnumDeclaration");
				expect(declaration.location).toEqual({
					file: "tests/fixtures/edge-cases.ts",
					line: COLOR_LINE,
					column: 1,
				});
			},
		);

		it(
			"matches the full DTO snapshot for the getUserById definition",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectDefinitionResult = runDefinitionCommand({
					argument: "getUserById",
					projectContext: context,
				}) as TsInspectDefinitionResult;

				expect(result).toMatchSnapshot();
			},
		);
	},
);

describe(
	"runDefinitionCommand errors",
	(): void => {
		it(
			"throws a TsInspectCommandError with code SYMBOL_NOT_FOUND for a missing symbol",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchDefinitionError({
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

				const caughtError: TsInspectCommandError | undefined = catchDefinitionError({
					argument: "SharedRecord",
					projectContext: context,
				});

				expect(caughtError?.code).toBe("AMBIGUOUS_SYMBOL");
				expect(caughtError?.candidates?.length).toBe(AMBIGUOUS_CANDIDATE_COUNT);
			},
		);
	},
);
