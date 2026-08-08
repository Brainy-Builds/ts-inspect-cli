import {
	readFileSync,
} from "node:fs";

import {
	describe,
	expect,
	it,
} from "vitest";


import type {
	TsInspectSignatureDescription,
	TsInspectSignatureParameterDescription,
} from "@types-internal/signature-types";

import {
	inspectCallSignatures,
	inspectConstructSignatures,
	inspectSignatures,
} from "@inspectors/inspect-signatures";

import {
	createTestProject,
} from "../../helpers/create-test-project";
import {
	resolveFixturePath,
} from "../../helpers/fixture-paths";

import type {
	ClassDeclaration,
	FunctionDeclaration,
	Project,
	SourceFile,
	Type,
	VariableDeclaration,
} from "ts-morph";

const PROJECT_ROOT: string = process.cwd();

/** Expected 1-based line of the first overload declaration in the sample fixture. */
const FIRST_OVERLOAD_LINE: number = 68;

/** Expected 1-based line of the constructor of `UserAccount` in the sample fixture. */
const USER_ACCOUNT_CONSTRUCTOR_LINE: number = 24;

/** Expected number of overloads of `overloadedFunc` in the sample fixture. */
const OVERLOAD_COUNT: number = 2;

/** Expected number of type parameters of the `identity` function. */
const IDENTITY_TYPE_PARAMETER_COUNT: number = 2;

/** Expected number of parameters of the `identity` function signature. */
const IDENTITY_PARAMETER_COUNT: number = 2;

/** Source text of a generic function with two type parameters. */
const IDENTITY_TEXT: string = `
	export function identity<T, U>(value: T, other: U): T {
		return value;
	}
`;

/** Source text of a constant with a primitive type and no signatures. */
const NO_SIGNATURE_TEXT: string = `
	export const count: number = 42;
`;

/** Fixture text of `tests/fixtures/sample-project.ts`. */
const SAMPLE_PROJECT_TEXT: string = readFileSync(
	resolveFixturePath("sample-project.ts"),
	"utf8",
);

describe(
	"inspectSignatures over an overloaded function",
	(): void => {
		it(
			"preserves every overload as a distinct signature description",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const overloadedFunc: FunctionDeclaration = sourceFile.getFunction("overloadedFunc")!;

				const signatures: TsInspectSignatureDescription[] = inspectSignatures({
					type: overloadedFunc.getType(),
					contextNode: overloadedFunc,
					rootDir: PROJECT_ROOT,
				});

				expect(signatures.length).toBe(OVERLOAD_COUNT);

				const firstSignature: TsInspectSignatureDescription = signatures[0];
				expect(firstSignature.typeParameters).toEqual([]);
				expect(firstSignature.parameters.length).toBe(1);
				const firstParameter: TsInspectSignatureParameterDescription = firstSignature.parameters[0];
				expect(firstParameter.name).toBe("x");
				expect(firstParameter.type).toEqual({
					text: "string",
					truncated: false,
				});
				expect(firstParameter.optional).toBe(false);
				expect(firstParameter.rest).toBe(false);
				expect(firstSignature.returnType).toEqual({
					text: "string",
					truncated: false,
				});
				expect(firstSignature.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: FIRST_OVERLOAD_LINE,
					column: 1,
				});

				const secondSignature: TsInspectSignatureDescription = signatures[1];
				expect(secondSignature.parameters.length).toBe(1);
				expect(secondSignature.parameters[0].type).toEqual({
					text: "number",
					truncated: false,
				});
				expect(secondSignature.returnType).toEqual({
					text: "number",
					truncated: false,
				});
			},
		);

		it(
			"matches the full DTO snapshot for all overloads",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const overloadedFunc: FunctionDeclaration = sourceFile.getFunction("overloadedFunc")!;

				const signatures: TsInspectSignatureDescription[] = inspectSignatures({
					type: overloadedFunc.getType(),
					contextNode: overloadedFunc,
					rootDir: PROJECT_ROOT,
				});

				expect(signatures).toMatchSnapshot();
			},
		);
	},
);

describe(
	"inspectCallSignatures",
	(): void => {
		it(
			"returns the call signatures of an overloaded function without the implementation",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const overloadedFunc: FunctionDeclaration = sourceFile.getFunction("overloadedFunc")!;

				const signatures: TsInspectSignatureDescription[] = inspectCallSignatures({
					type: overloadedFunc.getType(),
					contextNode: overloadedFunc,
					rootDir: PROJECT_ROOT,
				});

				expect(signatures.length).toBe(OVERLOAD_COUNT);
				expect(signatures[0].parameters[0].type.text).toBe("string");
				expect(signatures[1].parameters[0].type.text).toBe("number");
			},
		);

		it(
			"returns an empty array for a type without call signatures",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/no-signature.ts`,
					NO_SIGNATURE_TEXT,
				);
				const count: VariableDeclaration = sourceFile.getVariableDeclaration("count")!;

				const signatures: TsInspectSignatureDescription[] = inspectCallSignatures({
					type: count.getType(),
					contextNode: count,
					rootDir: PROJECT_ROOT,
				});

				expect(signatures).toEqual([]);
			},
		);
	},
);

describe(
	"inspectConstructSignatures",
	(): void => {
		it(
			"describes the constructor of the UserAccount class",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const userAccount: ClassDeclaration = sourceFile.getClass("UserAccount")!;
				const classType: Type = userAccount.getSymbol()!.getTypeAtLocation(
					userAccount,
				);

				const signatures: TsInspectSignatureDescription[] = inspectConstructSignatures({
					type: classType,
					contextNode: userAccount,
					rootDir: PROJECT_ROOT,
				});

				expect(signatures.length).toBe(1);
				const constructorSignature: TsInspectSignatureDescription = signatures[0];
				expect(constructorSignature.typeParameters).toEqual([]);
				expect(constructorSignature.parameters.length).toBe(1);
				const configParameter: TsInspectSignatureParameterDescription = constructorSignature.parameters[0];
				expect(configParameter.name).toBe("config");
				expect(configParameter.type).toEqual({
					text: "{ id: number; role: string; }",
					truncated: false,
				});
				expect(configParameter.optional).toBe(false);
				expect(configParameter.rest).toBe(false);
				expect(constructorSignature.returnType).toEqual({
					text: "UserAccount",
					truncated: false,
				});
				expect(constructorSignature.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: USER_ACCOUNT_CONSTRUCTOR_LINE,
					column: 2,
				});
			},
		);

		it(
			"returns no construct signatures for a class instance type",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const userAccount: ClassDeclaration = sourceFile.getClass("UserAccount")!;

				const signatures: TsInspectSignatureDescription[] = inspectConstructSignatures({
					type: userAccount.getType(),
					contextNode: userAccount,
					rootDir: PROJECT_ROOT,
				});

				expect(signatures).toEqual([]);
			},
		);

		it(
			"matches the full DTO snapshot for the UserAccount constructor",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const userAccount: ClassDeclaration = sourceFile.getClass("UserAccount")!;
				const classType: Type = userAccount.getSymbol()!.getTypeAtLocation(
					userAccount,
				);

				const signatures: TsInspectSignatureDescription[] = inspectConstructSignatures({
					type: classType,
					contextNode: userAccount,
					rootDir: PROJECT_ROOT,
				});

				expect(signatures).toMatchSnapshot();
			},
		);
	},
);

describe(
	"inspectSignatures over generic declarations",
	(): void => {
		it(
			"reports the type parameter names and types of a generic function",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/identity.ts`,
					IDENTITY_TEXT,
				);
				const identity: FunctionDeclaration = sourceFile.getFunction("identity")!;

				const signatures: TsInspectSignatureDescription[] = inspectSignatures({
					type: identity.getType(),
					contextNode: identity,
					rootDir: PROJECT_ROOT,
				});

				expect(signatures.length).toBe(1);
				const signature: TsInspectSignatureDescription = signatures[0];
				expect(signature.typeParameters.length).toBe(IDENTITY_TYPE_PARAMETER_COUNT);
				expect(signature.typeParameters[0]).toBe("T");
				expect(signature.typeParameters[1]).toBe("U");
				expect(signature.parameters.length).toBe(IDENTITY_PARAMETER_COUNT);
				expect(signature.parameters[0].name).toBe("value");
				expect(signature.parameters[0].type).toEqual({
					text: "T",
					truncated: false,
				});
				expect(signature.parameters[1].name).toBe("other");
				expect(signature.parameters[1].type).toEqual({
					text: "U",
					truncated: false,
				});
				expect(signature.returnType).toEqual({
					text: "T",
					truncated: false,
				});
			},
		);

		it(
			"matches the full DTO snapshot for the generic function signature",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/identity.ts`,
					IDENTITY_TEXT,
				);
				const identity: FunctionDeclaration = sourceFile.getFunction("identity")!;

				const signatures: TsInspectSignatureDescription[] = inspectSignatures({
					type: identity.getType(),
					contextNode: identity,
					rootDir: PROJECT_ROOT,
				});

				expect(signatures).toMatchSnapshot();
			},
		);
	},
);

describe(
	"inspectSignatures over a signature-less declaration",
	(): void => {
		it(
			"returns an empty array for a primitive constant",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/no-signature.ts`,
					NO_SIGNATURE_TEXT,
				);
				const count: VariableDeclaration = sourceFile.getVariableDeclaration("count")!;

				const signatures: TsInspectSignatureDescription[] = inspectSignatures({
					type: count.getType(),
					contextNode: count,
					rootDir: PROJECT_ROOT,
				});

				expect(signatures).toEqual([]);
			},
		);
	},
);
