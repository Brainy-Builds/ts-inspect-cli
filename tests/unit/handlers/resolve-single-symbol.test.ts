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
	ResolveSingleSymbolParams,
} from "@types-internal/handler-params-types";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types";
import type {
	TsInspectSymbolCandidate,
} from "@types-internal/symbol-types";

import {
	resolveSingleSymbol,
} from "@handlers/resolve-single-symbol";

import {
	createTestProject,
} from "../../helpers/create-test-project";
import {
	resolveFixturePath,
} from "../../helpers/fixture-paths";

import type {
	FunctionDeclaration,
	InterfaceDeclaration,
	Project,
	VariableDeclaration,
} from "ts-morph";

const PROJECT_ROOT: string = process.cwd();

/** Expected 1-based line of the `SharedRecord` class in the ambiguity fixture. */
const SHARED_RECORD_CLASS_LINE: number = 7;

/** Expected 1-based line of the `SharedRecord` interface in the ambiguity fixture. */
const SHARED_RECORD_INTERFACE_LINE: number = 17;

/** Expected number of ambiguity candidates for `SharedRecord`. */
const SHARED_RECORD_CANDIDATE_COUNT: number = 2;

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

/** Parameters for catching a resolution error. */
interface CatchResolutionErrorParams {
	resolveParams: ResolveSingleSymbolParams;
}

/**
 * Load a fixture into an in-memory project and return its context.
 *
 * @param {LoadFixtureParams} params - The fixture file name and source text.
 * @returns {TsInspectProjectContext} The project context for the loaded fixture.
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
 * Call resolveSingleSymbol and return the caught command error, if any.
 *
 * @param {CatchResolutionErrorParams} params - The resolution parameters.
 * @returns {TsInspectCommandError | undefined} The caught error, or undefined on success.
 */
function catchResolutionError(
	params: CatchResolutionErrorParams,
): TsInspectCommandError | undefined {
	const {
		resolveParams,
	}: CatchResolutionErrorParams = params;
	let caughtError: TsInspectCommandError | undefined;
	try {
		resolveSingleSymbol(
			resolveParams,
		);
	} catch (error) {
		caughtError = error as TsInspectCommandError;
	}
	return caughtError;
}

describe(
	"resolveSingleSymbol single match",
	(): void => {
		it(
			"returns the single function declaration for a unique symbol",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const declaration: FunctionDeclaration = resolveSingleSymbol({
					projectContext: context,
					name: "getUserById",
				}) as FunctionDeclaration;

				expect(declaration.getKindName()).toBe("FunctionDeclaration");
				expect(declaration.getName()).toBe("getUserById");
			},
		);

		it(
			"returns the single interface declaration for a unique symbol",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const declaration: InterfaceDeclaration = resolveSingleSymbol({
					projectContext: context,
					name: "UserProfile",
				}) as InterfaceDeclaration;

				expect(declaration.getKindName()).toBe("InterfaceDeclaration");
				expect(declaration.getName()).toBe("UserProfile");
			},
		);

		it(
			"returns the single variable declaration for a unique symbol",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const declaration: VariableDeclaration = resolveSingleSymbol({
					projectContext: context,
					name: "DEFAULT_TIMEOUT",
				}) as VariableDeclaration;

				expect(declaration.getKindName()).toBe("VariableDeclaration");
				expect(declaration.getName()).toBe("DEFAULT_TIMEOUT");
			},
		);
	},
);

describe(
	"resolveSingleSymbol empty match",
	(): void => {
		it(
			"throws a TsInspectCommandError with code SYMBOL_NOT_FOUND when no declaration matches",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchResolutionError({
					resolveParams: {
						projectContext: context,
						name: "NoSuchSymbol",
					},
				});

				expect(caughtError).toBeInstanceOf(TsInspectCommandError);
				expect(caughtError?.code).toBe("SYMBOL_NOT_FOUND");
				expect(caughtError?.message).toBe("No project symbol named NoSuchSymbol was found.");
				expect(caughtError?.candidates).toBe(undefined);
			},
		);
	},
);

describe(
	"resolveSingleSymbol ambiguous match",
	(): void => {
		it(
			"throws a TsInspectCommandError with code AMBIGUOUS_SYMBOL for a merged class and interface",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "ambiguity-project.ts",
					fixtureText: AMBIGUITY_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchResolutionError({
					resolveParams: {
						projectContext: context,
						name: "SharedRecord",
					},
				});

				expect(caughtError).toBeInstanceOf(TsInspectCommandError);
				expect(caughtError?.code).toBe("AMBIGUOUS_SYMBOL");
				expect(caughtError?.message).toBe(
					"Multiple declarations named SharedRecord were found. Use \"at FILE:LINE:COLUMN\" for a precise lookup.",
				);
			},
		);

		it(
			"carries one candidate per declaration in file order",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "ambiguity-project.ts",
					fixtureText: AMBIGUITY_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchResolutionError({
					resolveParams: {
						projectContext: context,
						name: "SharedRecord",
					},
				});

				const candidates: TsInspectSymbolCandidate[] | undefined = caughtError?.candidates;
				expect(candidates?.length).toBe(SHARED_RECORD_CANDIDATE_COUNT);

				const classCandidate: TsInspectSymbolCandidate | undefined = candidates?.[0];
				expect(classCandidate).toEqual({
					name: "SharedRecord",
					kind: "ClassDeclaration",
					location: {
						file: "tests/fixtures/ambiguity-project.ts",
						line: SHARED_RECORD_CLASS_LINE,
						column: 1,
					},
					external: false,
				});

				const interfaceCandidate: TsInspectSymbolCandidate | undefined = candidates?.[1];
				expect(interfaceCandidate).toEqual({
					name: "SharedRecord",
					kind: "InterfaceDeclaration",
					location: {
						file: "tests/fixtures/ambiguity-project.ts",
						line: SHARED_RECORD_INTERFACE_LINE,
						column: 1,
					},
					external: false,
				});
			},
		);
	},
);
