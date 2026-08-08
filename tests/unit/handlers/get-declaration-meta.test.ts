import {
	readFileSync,
} from "node:fs";

import {
	Node,
} from "ts-morph";
import {
	describe,
	expect,
	it,
} from "vitest";

import {
	TsInspectCommandError,
} from "@types-internal/commands-types";

import {
	getSymbolOfDeclaration,
	getTypeOfDeclaration,
	isFunctionLikeDeclaration,
	isReturnTypeLikeDeclaration,
} from "@handlers/get-declaration-meta";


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
	SourceFile,
	Type,
	TypeAliasDeclaration,
	VariableDeclaration,
	Symbol as TsMorphSymbol,
} from "ts-morph";

const GET_USER_BY_ID_LINE: number = 40;
/** Expected 1-based line of the `UserProfile` interface in the sample fixture. */
const USER_PROFILE_LINE: number = 8;

/** Fixture text of `tests/fixtures/sample-project.ts`. */
const SAMPLE_PROJECT_TEXT: string = readFileSync(
	resolveFixturePath("sample-project.ts"),
	"utf8",
);

/**
 * Create an in-memory project with the sample fixture loaded.
 *
 * @returns {Project} The in-memory project containing the sample fixture.
 */
function createSampleProject(): Project {
	const project: Project = createTestProject();
	project.createSourceFile(
		resolveFixturePath("sample-project.ts"),
		SAMPLE_PROJECT_TEXT,
	);
	return project;
}

describe(
	"getSymbolOfDeclaration",
	(): void => {
		it(
			"resolves the symbol of a function declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const getUserById: FunctionDeclaration = sourceFile.getFunction("getUserById")!;

				const symbol: TsMorphSymbol = getSymbolOfDeclaration(
					getUserById,
				);

				expect(symbol.getName()).toBe("getUserById");
			},
		);

		it(
			"resolves the symbol of an interface declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const userProfile: InterfaceDeclaration = sourceFile.getInterface("UserProfile")!;

				const symbol: TsMorphSymbol = getSymbolOfDeclaration(
					userProfile,
				);

				expect(symbol.getName()).toBe("UserProfile");
			},
		);

		it(
			"resolves the symbol of a variable declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const defaultTimeout: VariableDeclaration = sourceFile.getVariableDeclaration("DEFAULT_TIMEOUT")!;

				const symbol: TsMorphSymbol = getSymbolOfDeclaration(
					defaultTimeout,
				);

				expect(symbol.getName()).toBe("DEFAULT_TIMEOUT");
			},
		);

		it(
			"falls back to the type symbol when the declaration node has no symbol",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const getUserById: FunctionDeclaration = sourceFile.getFunction("getUserById")!;
				const returnTypeNode: Node = getUserById.getReturnTypeNode()!;
				expect(returnTypeNode.getSymbol()).toBe(undefined);

				const symbol: TsMorphSymbol = getSymbolOfDeclaration(
					returnTypeNode,
				);

				expect(symbol.getName()).toBe("Promise");
			},
		);

		it(
			"throws a TsInspectCommandError with code DECLARATION_NOT_FOUND when no symbol can be resolved",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const defaultTimeout: VariableDeclaration = sourceFile.getVariableDeclaration("DEFAULT_TIMEOUT")!;
				const numberLiteral: Node = defaultTimeout.getInitializer()!;
				expect(numberLiteral.getSymbol()).toBe(undefined);
				expect(numberLiteral.getType().getSymbol()).toBe(undefined);

				let caughtError: TsInspectCommandError | undefined;
				try {
					getSymbolOfDeclaration(
						numberLiteral,
					);
				} catch (error) {
					caughtError = error as TsInspectCommandError;
				}

				expect(caughtError).toBeInstanceOf(TsInspectCommandError);
				expect(caughtError?.code).toBe("DECLARATION_NOT_FOUND");
				expect(caughtError?.message).toBe("No symbol could be resolved for declaration NumericLiteral.");
			},
		);
	},
);

describe(
	"getTypeOfDeclaration",
	(): void => {
		it(
			"returns the resolved type of a function declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const getUserById: FunctionDeclaration = sourceFile.getFunction("getUserById")!;

				const type: Type = getTypeOfDeclaration(
					getUserById,
				);

				expect(type.getText()).toBe(`typeof import("${resolveFixturePath("sample-project")}").getUserById`);
			},
		);

		it(
			"returns the resolved type of an interface declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const userProfile: InterfaceDeclaration = sourceFile.getInterface("UserProfile")!;

				const type: Type = getTypeOfDeclaration(
					userProfile,
				);

				expect(type.getText()).toBe(`import("${resolveFixturePath("sample-project")}").UserProfile`);
			},
		);

		it(
			"returns the number type of a variable declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const defaultTimeout: VariableDeclaration = sourceFile.getVariableDeclaration("DEFAULT_TIMEOUT")!;

				const type: Type = getTypeOfDeclaration(
					defaultTimeout,
				);

				expect(type.getText()).toBe("number");
			},
		);
	},
);

describe(
	"isFunctionLikeDeclaration",
	(): void => {
		it(
			"returns true for a function declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const getUserById: FunctionDeclaration = sourceFile.getFunction("getUserById")!;

				const isFunctionLike: boolean = isFunctionLikeDeclaration(
					getUserById,
				);

				expect(isFunctionLike).toBe(true);
			},
		);

		it(
			"returns false for an interface declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const userProfile: InterfaceDeclaration = sourceFile.getInterface("UserProfile")!;

				const isFunctionLike: boolean = isFunctionLikeDeclaration(
					userProfile,
				);

				expect(isFunctionLike).toBe(false);
			},
		);

		it(
			"returns false for a type alias declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const status: TypeAliasDeclaration = sourceFile.getTypeAlias("Status")!;

				const isFunctionLike: boolean = isFunctionLikeDeclaration(
					status,
				);

				expect(isFunctionLike).toBe(false);
			},
		);

		it(
			"returns false for a variable declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const defaultTimeout: VariableDeclaration = sourceFile.getVariableDeclaration("DEFAULT_TIMEOUT")!;

				const isFunctionLike: boolean = isFunctionLikeDeclaration(
					defaultTimeout,
				);

				expect(isFunctionLike).toBe(false);
			},
		);

		it(
			"returns false for a non-declaration node",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const numberTypeNode: Node = sourceFile.getFunction("getUserById")!.getParameters()[0].getTypeNode()!;

				const isFunctionLike: boolean = isFunctionLikeDeclaration(
					numberTypeNode,
				);

				expect(isFunctionLike).toBe(false);
			},
		);
	},
);

describe(
	"isReturnTypeLikeDeclaration",
	(): void => {
		it(
			"returns true for a function declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const getUserById: FunctionDeclaration = sourceFile.getFunction("getUserById")!;

				const isReturnTypeLike: boolean = isReturnTypeLikeDeclaration(
					getUserById,
				);

				expect(isReturnTypeLike).toBe(true);
			},
		);

		it(
			"returns false for an interface declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const userProfile: InterfaceDeclaration = sourceFile.getInterface("UserProfile")!;

				const isReturnTypeLike: boolean = isReturnTypeLikeDeclaration(
					userProfile,
				);

				expect(isReturnTypeLike).toBe(false);
			},
		);

		it(
			"returns false for a type alias declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const status: TypeAliasDeclaration = sourceFile.getTypeAlias("Status")!;

				const isReturnTypeLike: boolean = isReturnTypeLikeDeclaration(
					status,
				);

				expect(isReturnTypeLike).toBe(false);
			},
		);

		it(
			"returns false for a variable declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const defaultTimeout: VariableDeclaration = sourceFile.getVariableDeclaration("DEFAULT_TIMEOUT")!;

				const isReturnTypeLike: boolean = isReturnTypeLikeDeclaration(
					defaultTimeout,
				);

				expect(isReturnTypeLike).toBe(false);
			},
		);

		it(
			"returns false for a class declaration even when it declares methods",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const userAccount: Node = sourceFile.getClass("UserAccount")!;

				const isReturnTypeLike: boolean = isReturnTypeLikeDeclaration(
					userAccount,
				);

				expect(isReturnTypeLike).toBe(false);
			},
		);

		it(
			"returns false for a non-declaration node",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const getUserById: FunctionDeclaration = sourceFile.getFunction("getUserById")!;
				const numberTypeNode: Node = getUserById.getParameters()[0].getTypeNode()!;

				const isReturnTypeLike: boolean = isReturnTypeLikeDeclaration(
					numberTypeNode,
				);

				expect(isReturnTypeLike).toBe(false);
			},
		);
	},
);

describe(
	"isFunctionLikeDeclaration against node-kind helpers",
	(): void => {
		it(
			"agrees with Node.isFunctionDeclaration for the fixture function",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const getUserById: FunctionDeclaration = sourceFile.getFunction("getUserById")!;

				const isFunctionLike: boolean = isFunctionLikeDeclaration(
					getUserById,
				);

				expect(isFunctionLike).toBe(true);
				expect(Node.isFunctionDeclaration(getUserById)).toBe(true);
			},
		);

		it(
			"reports the expected 1-based line of the fixture function",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const getUserById: FunctionDeclaration = sourceFile.getFunction("getUserById")!;

				expect(getUserById.getStartLineNumber()).toBe(GET_USER_BY_ID_LINE);
			},
		);

		it(
			"reports the expected 1-based line of the fixture interface",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const userProfile: InterfaceDeclaration = sourceFile.getInterface("UserProfile")!;

				expect(userProfile.getStartLineNumber()).toBe(USER_PROFILE_LINE);
			},
		);
	},
);
