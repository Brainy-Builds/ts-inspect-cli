import {
	readFileSync,
} from "node:fs";

import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectTypeDescription,
} from "@types-internal/type-description-types";

import {
	TS_INSPECT_MAX_TYPE_TEXT_LENGTH,
} from "@config/TsInspect-config";


import {
	buildTypeDescription,
} from "@inspectors/inspect-type";

import {
	createTestProject,
} from "../../helpers/create-test-project";
import {
	resolveFixturePath,
} from "../../helpers/fixture-paths";

import type {
	Project,
	SourceFile,
	Type,
	TypeAliasDeclaration, VariableDeclaration,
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

/** Characters by which the over-limit string literal exceeds the type-text limit. */
const OVER_LIMIT_EXTRA_CHARS: number = 20;

/** Over-limit string literal type whose rendered text exceeds the type-text limit. */
const LONG_STRING_TYPE_TEXT: string = `
	export type LongString = "${"x".repeat(TS_INSPECT_MAX_TYPE_TEXT_LENGTH + OVER_LIMIT_EXTRA_CHARS)}";
`;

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

/**
 * Create an in-memory project with the edge-cases fixture loaded.
 *
 * @returns {Project} The in-memory project containing the edge-cases fixture.
 */
function createEdgeCasesProject(): Project {
	const project: Project = createTestProject();
	project.createSourceFile(
		resolveFixturePath("edge-cases.ts"),
		EDGE_CASES_TEXT,
	);
	return project;
}

describe(
	"buildTypeDescription on primitive parameter types",
	(): void => {
		it(
			"describes a number parameter type",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const getUserById: Type = sourceFile.getFunction("getUserById")!.getParameters()[0].getType();

				const description: TsInspectTypeDescription = buildTypeDescription({
					type: getUserById,
					contextNode: sourceFile.getFunction("getUserById")!,
				});

				expect(description).toEqual({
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
			"describes a string parameter type of asyncFetchData",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const asyncFetchData: Type = sourceFile.getFunction("asyncFetchData")!.getParameters()[0].getType();

				const description: TsInspectTypeDescription = buildTypeDescription({
					type: asyncFetchData,
					contextNode: sourceFile.getFunction("asyncFetchData")!,
				});

				expect(description.display).toBe("string");
				expect(description.resolved).toBe("string");
				expect(description.kind).toBe("string");
				expect(description.union).toBe(false);
				expect(description.intersection).toBe(false);
				expect(description.alias).toBe(undefined);
				expect(description.truncated).toBe(false);
			},
		);

		it(
			"describes a boolean parameter type as a union of true and false",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/boolean-demo.ts`,
					`
						export function demo(
							flag: boolean,
						): void {
						}
					`,
				);

				const description: TsInspectTypeDescription = buildTypeDescription({
					type: sourceFile.getFunction("demo")!.getParameters()[0].getType(),
					contextNode: sourceFile.getFunction("demo")!,
				});

				expect(description.display).toBe("boolean");
				expect(description.resolved).toBe("boolean");
				expect(description.kind).toBe("union");
				expect(description.union).toBe(true);
				expect(description.intersection).toBe(false);
				expect(description.alias).toBe(undefined);
				expect(description.truncated).toBe(false);
			},
		);
	},
);

describe(
	"buildTypeDescription on object and class types",
	(): void => {
		it(
			"describes the UserProfile interface type",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const userProfile: Type = sourceFile.getInterface("UserProfile")!.getType();

				const description: TsInspectTypeDescription = buildTypeDescription({
					type: userProfile,
					contextNode: sourceFile.getInterface("UserProfile")!,
				});

				expect(description.display).toBe("UserProfile");
				expect(description.resolved).toBe("UserProfile");
				expect(description.kind).toBe("object");
				expect(description.union).toBe(false);
				expect(description.intersection).toBe(false);
				expect(description.alias).toBe(undefined);
				expect(description.truncated).toBe(false);
			},
		);

		it(
			"describes the UserAccount class type",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const userAccount: Type = sourceFile.getClass("UserAccount")!.getType();

				const description: TsInspectTypeDescription = buildTypeDescription({
					type: userAccount,
					contextNode: sourceFile.getClass("UserAccount")!,
				});

				expect(description.display).toBe("UserAccount");
				expect(description.resolved).toBe("UserAccount");
				expect(description.kind).toBe("object");
				expect(description.union).toBe(false);
				expect(description.intersection).toBe(false);
				expect(description.alias).toBe(undefined);
				expect(description.truncated).toBe(false);
			},
		);

		it(
			"describes the DEFAULT_TIMEOUT variable type as number",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const timeoutDeclaration: VariableDeclaration = sourceFile.getVariableDeclaration("DEFAULT_TIMEOUT")!;

				const description: TsInspectTypeDescription = buildTypeDescription({
					type: timeoutDeclaration.getType(),
					contextNode: timeoutDeclaration,
				});

				expect(description).toEqual({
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
	},
);

describe(
	"buildTypeDescription on unions and intersections",
	(): void => {
		it(
			"describes the Status literal union with its alias name",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const statusAlias: TypeAliasDeclaration = sourceFile.getTypeAlias("Status")!;

				const description: TsInspectTypeDescription = buildTypeDescription({
					type: statusAlias.getType(),
					contextNode: statusAlias,
				});

				expect(description.display).toBe("\"active\" | \"inactive\" | \"pending\"");
				expect(description.resolved).toBe("\"active\" | \"inactive\" | \"pending\"");
				expect(description.kind).toBe("union");
				expect(description.union).toBe(true);
				expect(description.intersection).toBe(false);
				expect(description.alias).toBe("Status");
				expect(description.truncated).toBe(false);
			},
		);

		it(
			"describes the StringOrNumber union with its alias name",
			(): void => {
				const project: Project = createEdgeCasesProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("edge-cases.ts"),
				);
				const stringOrNumberAlias: TypeAliasDeclaration = sourceFile.getTypeAlias("StringOrNumber")!;

				const description: TsInspectTypeDescription = buildTypeDescription({
					type: stringOrNumberAlias.getType(),
					contextNode: stringOrNumberAlias,
				});

				expect(description.display).toBe("string | number");
				expect(description.resolved).toBe("string | number");
				expect(description.kind).toBe("union");
				expect(description.union).toBe(true);
				expect(description.intersection).toBe(false);
				expect(description.alias).toBe("StringOrNumber");
				expect(description.truncated).toBe(false);
			},
		);

		it(
			"describes the union parameter of overloadedFunc",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const overloadedFunc: Type = sourceFile.getFunction("overloadedFunc")!.getParameters()[0].getType();

				const description: TsInspectTypeDescription = buildTypeDescription({
					type: overloadedFunc,
					contextNode: sourceFile.getFunction("overloadedFunc")!,
				});

				expect(description.display).toBe("string | number");
				expect(description.resolved).toBe("string | number");
				expect(description.kind).toBe("union");
				expect(description.union).toBe(true);
				expect(description.intersection).toBe(false);
				expect(description.alias).toBe(undefined);
				expect(description.truncated).toBe(false);
			},
		);

		it(
			"describes the Intersection alias",
			(): void => {
				const project: Project = createEdgeCasesProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("edge-cases.ts"),
				);
				const intersectionAlias: TypeAliasDeclaration = sourceFile.getTypeAlias("Intersection")!;

				const description: TsInspectTypeDescription = buildTypeDescription({
					type: intersectionAlias.getType(),
					contextNode: intersectionAlias,
				});

				expect(description.display).toBe("{ a: string; } & { b: number; }");
				expect(description.resolved).toBe("{ a: string; } & { b: number; }");
				expect(description.kind).toBe("intersection");
				expect(description.union).toBe(false);
				expect(description.intersection).toBe(true);
				expect(description.alias).toBe("Intersection");
				expect(description.truncated).toBe(false);
			},
		);
	},
);

describe(
	"buildTypeDescription on alias and generic types",
	(): void => {
		it(
			"describes the unresolved Generic type parameter",
			(): void => {
				const project: Project = createEdgeCasesProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("edge-cases.ts"),
				);
				const genericAlias: TypeAliasDeclaration = sourceFile.getTypeAlias("Generic")!;

				const description: TsInspectTypeDescription = buildTypeDescription({
					type: genericAlias.getType(),
					contextNode: genericAlias,
				});

				expect(description.display).toBe("T");
				expect(description.resolved).toBe("T");
				expect(description.kind).toBe("typeParameter");
				expect(description.union).toBe(false);
				expect(description.intersection).toBe(false);
				expect(description.alias).toBe(undefined);
				expect(description.truncated).toBe(false);
			},
		);

		it(
			"describes the Color enum reference with its alias name",
			(): void => {
				const project: Project = createEdgeCasesProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("edge-cases.ts"),
				);
				const colorEnum: Type = sourceFile.getEnum("Color")!.getType();

				const description: TsInspectTypeDescription = buildTypeDescription({
					type: colorEnum,
					contextNode: sourceFile.getEnum("Color")!,
				});

				expect(description.display).toBe("Color");
				expect(description.resolved).toBe("Color");
				expect(description.kind).toBe("union");
				expect(description.union).toBe(true);
				expect(description.intersection).toBe(false);
				expect(description.alias).toBe("Color");
				expect(description.truncated).toBe(false);
			},
		);

		it(
			"describes the TemplateLiteral alias",
			(): void => {
				const project: Project = createEdgeCasesProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("edge-cases.ts"),
				);
				const templateLiteralAlias: TypeAliasDeclaration = sourceFile.getTypeAlias("TemplateLiteral")!;

				const description: TsInspectTypeDescription = buildTypeDescription({
					type: templateLiteralAlias.getType(),
					contextNode: templateLiteralAlias,
				});

				expect(description.display).toBe("`prefix-${string}`");
				expect(description.resolved).toBe("`prefix-${string}`");
				expect(description.kind).toBe("templateLiteral");
				expect(description.union).toBe(false);
				expect(description.intersection).toBe(false);
				expect(description.alias).toBe(undefined);
				expect(description.truncated).toBe(false);
			},
		);
	},
);

describe(
	"buildTypeDescription truncation",
	(): void => {
		it(
			"truncates an over-limit string literal type and marks it truncated",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/long-string.ts`,
					LONG_STRING_TYPE_TEXT,
				);
				const longStringAlias: TypeAliasDeclaration = sourceFile.getTypeAlias("LongString")!;

				const description: TsInspectTypeDescription = buildTypeDescription({
					type: longStringAlias.getType(),
					contextNode: longStringAlias,
				});

				expect(description.display.length).toBe(TS_INSPECT_MAX_TYPE_TEXT_LENGTH + 1);
				expect(description.resolved.length).toBe(TS_INSPECT_MAX_TYPE_TEXT_LENGTH + 1);
				expect(description.display.endsWith("…")).toBe(true);
				expect(description.truncated).toBe(true);
			},
		);
	},
);
