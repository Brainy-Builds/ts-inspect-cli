import {
	readFileSync,
} from "node:fs";

import {
	describe,
	expect,
	it,
} from "vitest";


import type {
	TsInspectTypeText,
} from "@types-internal/type-description-types";

import {
	TS_INSPECT_MAX_TYPE_TEXT_LENGTH,
} from "@config/TsInspect-config";

import {
	describeTypeKind,
	getTypeAliasName,
	renderTypeText,
} from "@helpers/type-classification";

import {
	createTestProject,
} from "../../helpers/create-test-project";
import {
	resolveFixturePath,
} from "../../helpers/fixture-paths";

import type {
	FunctionDeclaration,
	ParameterDeclaration,
	Project,
	SourceFile,
	Type,
	TypeAliasDeclaration,
	VariableDeclaration,
} from "ts-morph";

const PROJECT_ROOT: string = process.cwd();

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

/** Source text exercising every kind label produced by `describeTypeKind`. */
const ALL_KINDS_TEXT: string = `
export interface UserProfile {
	id: number;
	name: string;
}

export type Status =
	| "active"
	| "inactive"
	| "pending";

export type StringOrNumber =
	| string
	| number;

export type Intersection = {
	a: string;
} & {
	b: number;
};

export type Generic<T> = T;

export type TemplateLiteral = \`prefix-\${string}\`;

export enum Color {
	Red = "red",
	Green = "green",
	Blue = "blue",
}

export class UserAccount {
	value: string;
}

export type Pair = [string, number];

export type NameList = string[];

export type Name = string;

export type Sym = symbol;

export type LooseObject = object;

export function demo(
	flag: boolean,
	truthy: true,
	answer: 42,
	greeting: "hello",
	pair: Pair,
	list: NameList,
	inline: {
		a: string;
	},
	intersection: Intersection,
	named: Name,
	sym: Sym,
	loose: LooseObject,
	color: Color,
): void {
}
`;

/** Over-limit union of string literals whose rendered text exceeds the type-text limit. */
const LONG_UNION_TEXT: string = `
export type LongUnion =
	| "a000000000"
	| "b000000000"
	| "c000000000"
	| "d000000000"
	| "e000000000"
	| "f000000000"
	| "g000000000"
	| "h000000000"
	| "i000000000"
	| "j000000000"
	| "k000000000"
	| "l000000000"
	| "m000000000"
	| "n000000000"
	| "o000000000"
	| "p000000000"
	| "q000000000"
	| "r000000000"
	| "s000000000"
	| "t000000000"
	| "u000000000"
	| "v000000000"
	| "w000000000"
	| "x000000000"
	| "y000000000"
	| "z000000000"
	| "aa00000000"
	| "ab00000000"
	| "ac00000000"
	| "ad00000000"
	| "ae00000000"
	| "af00000000"
	| "ag00000000"
	| "ah00000000"
	| "ai00000000"
	| "aj00000000"
	| "ak00000000"
	| "al00000000"
	| "am00000000"
	| "an00000000"
	| "ao00000000"
	| "ap00000000"
	| "aq00000000"
	| "ar00000000"
	| "as00000000"
	| "at00000000"
	| "au00000000"
	| "av00000000"
	| "aw00000000"
	| "ax00000000"
	| "ay00000000"
	| "az00000000"
	| "ba00000000"
	| "bb00000000"
	| "bc00000000"
	| "bd00000000"
	| "be00000000"
	| "bf00000000"
	| "bg00000000"
	| "bh00000000"
	| "bi00000000"
	| "bj00000000"
	| "bk00000000"
	| "bl00000000"
	| "bm00000000"
	| "bn00000000"
	| "bo00000000"
	| "bp00000000"
	| "bq00000000"
	| "br00000000"
	| "bs00000000"
	| "bt00000000"
	| "bu00000000"
	| "bv00000000"
	| "bw00000000"
	| "bx00000000"
	| "by00000000"
	| "bz00000000"
	| "ca00000000"
	| "cb00000000"
	| "cc00000000"
	| "cd00000000"
	| "ce00000000"
	| "cf00000000"
	| "cg00000000"
	| "ch00000000"
	| "ci00000000"
	| "cj00000000"
	| "ck00000000"
	| "cl00000000"
	| "cm00000000"
	| "cn00000000"
	| "co00000000"
	| "cp00000000"
	| "cq00000000"
	| "cr00000000"
	| "cs00000000"
	| "ct00000000"
	| "cu00000000"
	| "cv00000000"
	| "cw00000000"
	| "cx00000000"
	| "cy00000000"
	| "cz00000000";
`;

/**
 * Parameters for looking up the type of a `demo` function parameter.
 */
interface GetDemoParamTypeParams {
	project: Project;
	paramName: string;
}

/**
 * Build the type of a `demo` function parameter.
 *
 * @param {GetDemoParamTypeParams} params - The lookup parameters.
 * @returns {Type} The semantic type of the parameter.
 */
function getDemoParamType(
	params: GetDemoParamTypeParams,
): Type {
	const {
		project,
		paramName,
	}: GetDemoParamTypeParams = params;
	const sourceFile: SourceFile = project.getSourceFileOrThrow(
		`${PROJECT_ROOT}/src/all-kinds.ts`,
	);
	const demoFunction: FunctionDeclaration = sourceFile.getFunction("demo")!;
	const demoParameters: ParameterDeclaration[] = demoFunction.getParameters();
	let paramType: Type | undefined;

	for (
		let paramIndex: number = 0;
		paramIndex < demoParameters.length;
		paramIndex++
	) {
		const parameter: ParameterDeclaration = demoParameters[paramIndex];
		if (
			parameter.getName() === paramName
		) {
			paramType = parameter.getType();
			break;
		}
	}

	const resolvedType: Type = paramType!;
	return resolvedType;
}

describe(
	"describeTypeKind composite unions",
	(): void => {
		it(
			"classifies a union of string literals as union",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/union.ts`,
					`
						type Status =
							| "active"
							| "inactive";
					`,
				);
				const statusType: Type = sourceFile.getTypeAlias("Status")!.getType();
				const kind: string = describeTypeKind(statusType);
				expect(kind).toBe("union");
			},
		);

		it(
			"classifies a string-or-number union as union",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/union.ts`,
					`
						type StringOrNumber =
							| string
							| number;
					`,
				);
				const unionType: Type = sourceFile.getTypeAlias("StringOrNumber")!.getType();
				const kind: string = describeTypeKind(unionType);
				expect(kind).toBe("union");
			},
		);

		it(
			"classifies a boolean type as union because it is an alias for true-or-false",
			(): void => {
				const kind: string = describeTypeKind(
					getDemoParamType({
						project: createAllKindsProject(),
						paramName: "flag",
					}),
				);
				expect(kind).toBe("union");
			},
		);
	},
);

describe(
	"describeTypeKind composite intersections and object-like kinds",
	(): void => {
		it(
			"classifies an intersection of object types as intersection",
			(): void => {
				const kind: string = describeTypeKind(
					getDemoParamType({
						project: createAllKindsProject(),
						paramName: "intersection",
					}),
				);
				expect(kind).toBe("intersection");
			},
		);

		it(
			"classifies an interface type as object because it is object-like",
			(): void => {
				const kind: string = describeTypeKind(
					createAllKindsProject().getSourceFileOrThrow(
						`${PROJECT_ROOT}/src/all-kinds.ts`,
					).getInterface("UserProfile")!.getType(),
				);
				expect(kind).toBe("object");
			},
		);

		it(
			"classifies a class type as object because it is object-like",
			(): void => {
				const kind: string = describeTypeKind(
					createAllKindsProject().getSourceFileOrThrow(
						`${PROJECT_ROOT}/src/all-kinds.ts`,
					).getClass("UserAccount")!.getType(),
				);
				expect(kind).toBe("object");
			},
		);

		it(
			"classifies an enum reference as union",
			(): void => {
				const kind: string = describeTypeKind(
					createAllKindsProject().getSourceFileOrThrow(
						`${PROJECT_ROOT}/src/all-kinds.ts`,
					).getEnum("Color")!.getType(),
				);
				expect(kind).toBe("union");
			},
		);

		it(
			"classifies an enum member as literal",
			(): void => {
				const kind: string = describeTypeKind(
					createAllKindsProject().getSourceFileOrThrow(
						`${PROJECT_ROOT}/src/all-kinds.ts`,
					).getEnum("Color")!.getMember("Red")!.getType(),
				);
				expect(kind).toBe("literal");
			},
		);
	},
);

describe(
	"describeTypeKind tuple, array, and literal kinds",
	(): void => {
		it(
			"classifies a tuple type as object because it is object-like",
			(): void => {
				const kind: string = describeTypeKind(
					getDemoParamType({
						project: createAllKindsProject(),
						paramName: "pair",
					}),
				);
				expect(kind).toBe("object");
			},
		);

		it(
			"classifies an array type as object because it is object-like",
			(): void => {
				const kind: string = describeTypeKind(
					getDemoParamType({
						project: createAllKindsProject(),
						paramName: "list",
					}),
				);
				expect(kind).toBe("object");
			},
		);

		it(
			"classifies a boolean literal as literal",
			(): void => {
				const kind: string = describeTypeKind(
					getDemoParamType({
						project: createAllKindsProject(),
						paramName: "truthy",
					}),
				);
				expect(kind).toBe("literal");
			},
		);

		it(
			"classifies a numeric literal as literal",
			(): void => {
				const kind: string = describeTypeKind(
					getDemoParamType({
						project: createAllKindsProject(),
						paramName: "answer",
					}),
				);
				expect(kind).toBe("literal");
			},
		);

		it(
			"classifies a string literal as literal",
			(): void => {
				const kind: string = describeTypeKind(
					getDemoParamType({
						project: createAllKindsProject(),
						paramName: "greeting",
					}),
				);
				expect(kind).toBe("literal");
			},
		);
	},
);

describe(
	"describeTypeKind structural kinds",
	(): void => {
		it(
			"classifies an unresolved generic type parameter as typeParameter",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/generic.ts`,
					`
						type Generic<T> = T;
					`,
				);
				const genericType: Type = sourceFile.getTypeAlias("Generic")!.getType();
				const kind: string = describeTypeKind(genericType);
				expect(kind).toBe("typeParameter");
			},
		);

		it(
			"classifies a template literal type as templateLiteral",
			(): void => {
				const kind: string = describeTypeKind(
					createAllKindsProject().getSourceFileOrThrow(
						`${PROJECT_ROOT}/src/all-kinds.ts`,
					).getTypeAlias("TemplateLiteral")!.getType(),
				);
				expect(kind).toBe("templateLiteral");
			},
		);

		it(
			"classifies an inline object type as object",
			(): void => {
				const kind: string = describeTypeKind(
					getDemoParamType({
						project: createAllKindsProject(),
						paramName: "inline",
					}),
				);
				expect(kind).toBe("object");
			},
		);
	},
);

describe(
	"describeTypeKind primitive kinds",
	(): void => {
		it(
			"classifies a string alias reference as string",
			(): void => {
				const kind: string = describeTypeKind(
					getDemoParamType({
						project: createAllKindsProject(),
						paramName: "named",
					}),
				);
				expect(kind).toBe("string");
			},
		);

		it(
			"classifies an unknown type as unknown",
			(): void => {
				const kind: string = describeTypeKind(
					getDemoParamType({
						project: createAllKindsProject(),
						paramName: "sym",
					}),
				);
				expect(kind).toBe("other");
			},
		);

		it(
			"classifies the object keyword type as other",
			(): void => {
				const kind: string = describeTypeKind(
					getDemoParamType({
						project: createAllKindsProject(),
						paramName: "loose",
					}),
				);
				expect(kind).toBe("other");
			},
		);

		it(
			"classifies an enum reference as union",
			(): void => {
				const kind: string = describeTypeKind(
					getDemoParamType({
						project: createAllKindsProject(),
						paramName: "color",
					}),
				);
				expect(kind).toBe("union");
			},
		);
	},
);

describe(
	"describeTypeKind over the sample-project fixture",
	(): void => {
		it(
			"classifies the Status union as union",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const statusType: Type = sourceFile.getTypeAlias("Status")!.getType();
				const kind: string = describeTypeKind(statusType);
				expect(kind).toBe("union");
			},
		);

		it(
			"classifies the Direction union as union",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const directionType: Type = sourceFile.getTypeAlias("Direction")!.getType();
				const kind: string = describeTypeKind(directionType);
				expect(kind).toBe("union");
			},
		);

		it(
			"classifies the UserProfile interface as object",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const userProfileType: Type = sourceFile.getInterface("UserProfile")!.getType();
				const kind: string = describeTypeKind(userProfileType);
				expect(kind).toBe("object");
			},
		);

		it(
			"classifies the UserAccount class as object",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const userAccountType: Type = sourceFile.getClass("UserAccount")!.getType();
				const kind: string = describeTypeKind(userAccountType);
				expect(kind).toBe("object");
			},
		);
	},
);

describe(
	"describeTypeKind over the edge-cases fixture",
	(): void => {
		it(
			"classifies the StringOrNumber union as union",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const unionType: Type = sourceFile.getTypeAlias("StringOrNumber")!.getType();
				const kind: string = describeTypeKind(unionType);
				expect(kind).toBe("union");
			},
		);

		it(
			"classifies the Intersection alias as intersection",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const intersectionType: Type = sourceFile.getTypeAlias("Intersection")!.getType();
				const kind: string = describeTypeKind(intersectionType);
				expect(kind).toBe("intersection");
			},
		);

		it(
			"classifies the Generic type alias as typeParameter",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const genericType: Type = sourceFile.getTypeAlias("Generic")!.getType();
				const kind: string = describeTypeKind(genericType);
				expect(kind).toBe("typeParameter");
			},
		);
	},
);

describe(
	"describeTypeKind template and enum kinds over the edge-cases fixture",
	(): void => {
		it(
			"classifies the TemplateLiteral alias as templateLiteral",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const templateLiteralType: Type = sourceFile.getTypeAlias("TemplateLiteral")!.getType();
				const kind: string = describeTypeKind(templateLiteralType);
				expect(kind).toBe("templateLiteral");
			},
		);

		it(
			"classifies the Color enum reference as union",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const colorType: Type = sourceFile.getEnum("Color")!.getType();
				const kind: string = describeTypeKind(colorType);
				expect(kind).toBe("union");
			},
		);

		it(
			"classifies the Color enum member as literal",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const redType: Type = sourceFile.getEnum("Color")!.getMember("Red")!.getType();
				const kind: string = describeTypeKind(redType);
				expect(kind).toBe("literal");
			},
		);
	},
);

describe(
	"getTypeAliasName",
	(): void => {
		it(
			"returns the alias name for a union resolved through a type alias",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/alias.ts`,
					`
						type Status =
							| "active"
							| "inactive";
					`,
				);
				const statusType: Type = sourceFile.getTypeAlias("Status")!.getType();
				const aliasName: string | undefined = getTypeAliasName(statusType);
				expect(aliasName).toBe("Status");
			},
		);

		it(
			"returns the alias name for a string alias reference",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/alias.ts`,
					`
						type Name =
							| "hello"
							| "world";
						export const value: Name = "hello";
					`,
				);
				const valueType: Type = sourceFile.getVariableDeclaration("value")!.getType();
				const aliasName: string | undefined = getTypeAliasName(valueType);
				expect(aliasName).toBe("Name");
			},
		);

		it(
			"returns undefined for an interface type",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/alias.ts`,
					`
						interface UserProfile {
							id: number;
						}
					`,
				);
				const interfaceType: Type = sourceFile.getInterface("UserProfile")!.getType();
				const aliasName: string | undefined = getTypeAliasName(interfaceType);
				expect(aliasName).toBe(undefined);
			},
		);

		it(
			"returns undefined for a primitive parameter type",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/alias.ts`,
					`
						function demo(
							count: number,
						): void {
						}
					`,
				);
				const countType: Type = sourceFile.getFunction("demo")!.getParameters()[0].getType();
				const aliasName: string | undefined = getTypeAliasName(countType);
				expect(aliasName).toBe(undefined);
			},
		);
	},
);

describe(
	"getTypeAliasName over the sample-project fixture",
	(): void => {
		it(
			"returns the alias name for the sample-project Status union",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const statusType: Type = sourceFile.getTypeAlias("Status")!.getType();
				const aliasName: string | undefined = getTypeAliasName(statusType);
				expect(aliasName).toBe("Status");
			},
		);
	},
);

describe(
	"getTypeAliasName over the edge-cases fixture",
	(): void => {
		it(
			"returns the alias name for the edge-cases StringOrNumber union",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const unionType: Type = sourceFile.getTypeAlias("StringOrNumber")!.getType();
				const aliasName: string | undefined = getTypeAliasName(unionType);
				expect(aliasName).toBe("StringOrNumber");
			},
		);

		it(
			"returns undefined for the unresolved Generic alias type",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const genericType: Type = sourceFile.getTypeAlias("Generic")!.getType();
				const aliasName: string | undefined = getTypeAliasName(genericType);
				expect(aliasName).toBe(undefined);
			},
		);

		it(
			"returns the alias name for the edge-cases Color enum reference",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const colorType: Type = sourceFile.getEnum("Color")!.getType();
				const aliasName: string | undefined = getTypeAliasName(colorType);
				expect(aliasName).toBe("Color");
			},
		);
	},
);

describe(
	"renderTypeText",
	(): void => {
		it(
			"renders a resolved union type as its expanded member text",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/render.ts`,
					`
						type Status =
							| "active"
							| "inactive";
					`,
				);
				const statusAlias: TypeAliasDeclaration = sourceFile.getTypeAlias("Status")!;
				const statusType: Type = statusAlias.getType();
				const rendered: TsInspectTypeText = renderTypeText({
					type: statusType,
					contextNode: statusAlias,
				});
				expect(rendered).toEqual({
					text: "\"active\" | \"inactive\"",
					truncated: false,
				});
			},
		);

		it(
			"renders an alias reference using the context node so the alias name is preserved",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/render.ts`,
					`
						type Status =
							| "active"
							| "inactive";
						export const current: Status = "active";
					`,
				);
				const currentDecl: VariableDeclaration = sourceFile.getVariableDeclaration("current")!;
				const rendered: TsInspectTypeText = renderTypeText({
					type: currentDecl.getType(),
					contextNode: currentDecl,
				});
				expect(rendered).toEqual({
					text: "Status",
					truncated: false,
				});
			},
		);

		it(
			"truncates a rendered type at the configured type-text limit",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/long-union.ts`,
					LONG_UNION_TEXT,
				);
				const longUnionAlias: TypeAliasDeclaration = sourceFile.getTypeAlias("LongUnion")!;
				const longUnionType: Type = longUnionAlias.getType();
				const rendered: TsInspectTypeText = renderTypeText({
					type: longUnionType,
					contextNode: longUnionAlias,
				});
				expect(rendered.truncated).toBe(true);
				expect(rendered.text.length).toBe(
					TS_INSPECT_MAX_TYPE_TEXT_LENGTH + 1,
				);
				expect(rendered.text.endsWith("…")).toBe(true);
			},
		);

		it(
			"renders a short type text without truncation",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/render.ts`,
					`
						type Name = string;
					`,
				);
				const nameAlias: TypeAliasDeclaration = sourceFile.getTypeAlias("Name")!;
				const rendered: TsInspectTypeText = renderTypeText({
					type: nameAlias.getType(),
					contextNode: nameAlias,
				});
				expect(rendered).toEqual({
					text: "string",
					truncated: false,
				});
			},
		);
	},
);

/**
 * Create an in-memory project whose `src/all-kinds.ts` exercises every kind
 * label that `describeTypeKind` can produce.
 *
 * @returns {Project} The in-memory project with the all-kinds source file.
 */
function createAllKindsProject(): Project {
	const project: Project = createTestProject();
	project.createSourceFile(
		`${PROJECT_ROOT}/src/all-kinds.ts`,
		ALL_KINDS_TEXT,
	);
	return project;
}
