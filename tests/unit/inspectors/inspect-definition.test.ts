import {
	readFileSync,
} from "node:fs";

import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectDeclarationInfo,
} from "@types-internal/definition-types";

import {
	inspectDefinitions,
} from "@inspectors/inspect-definition";

import {
	createTestProject,
} from "../../helpers/create-test-project";
import {
	resolveFixturePath,
} from "../../helpers/fixture-paths";

import type {
	Project,
	SourceFile,
	Symbol as TsMorphSymbol,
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

/** Fixture text of `tests/fixtures/ambiguity-project.ts`. */
const AMBIGUITY_PROJECT_TEXT: string = readFileSync(
	resolveFixturePath("ambiguity-project.ts"),
	"utf8",
);

/** Number of declarations of the overloaded `overloadedFunc` symbol. */
const OVERLOADED_DECLARATION_COUNT: number = 3;

/** Number of declarations of the merged `SharedRecord` symbol. */
const MERGED_DECLARATION_COUNT: number = 2;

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
	"inspectDefinitions on function, class, and interface declarations",
	(): void => {
		it(
			"describes the getUserById function declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const getUserByIdSymbol: TsMorphSymbol = sourceFile.getFunction("getUserById")!.getSymbol()!;

				const declarations: TsInspectDeclarationInfo[] = inspectDefinitions({
					symbol: getUserByIdSymbol,
					rootDir: PROJECT_ROOT,
				});

				expect(declarations).toEqual([
					{
						kind: "FunctionDeclaration",
						location: {
							file: "tests/fixtures/sample-project.ts",
							line: 40,
							column: 1,
						},
						external: false,
					},
				]);
			},
		);

		it(
			"describes the UserAccount class declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const userAccountSymbol: TsMorphSymbol = sourceFile.getClass("UserAccount")!.getSymbol()!;

				const declarations: TsInspectDeclarationInfo[] = inspectDefinitions({
					symbol: userAccountSymbol,
					rootDir: PROJECT_ROOT,
				});

				expect(declarations).toEqual([
					{
						kind: "ClassDeclaration",
						location: {
							file: "tests/fixtures/sample-project.ts",
							line: 20,
							column: 1,
						},
						external: false,
					},
				]);
			},
		);

		it(
			"describes the UserProfile interface declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const userProfileSymbol: TsMorphSymbol = sourceFile.getInterface("UserProfile")!.getSymbol()!;

				const declarations: TsInspectDeclarationInfo[] = inspectDefinitions({
					symbol: userProfileSymbol,
					rootDir: PROJECT_ROOT,
				});

				expect(declarations).toEqual([
					{
						kind: "InterfaceDeclaration",
						location: {
							file: "tests/fixtures/sample-project.ts",
							line: 8,
							column: 1,
						},
						external: false,
					},
				]);
			},
		);
	},
);

describe(
	"inspectDefinitions on type alias and variable declarations",
	(): void => {
		it(
			"describes the Status type alias declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const statusSymbol: TsMorphSymbol = sourceFile.getTypeAlias("Status")!.getSymbol()!;

				const declarations: TsInspectDeclarationInfo[] = inspectDefinitions({
					symbol: statusSymbol,
					rootDir: PROJECT_ROOT,
				});

				expect(declarations).toEqual([
					{
						kind: "TypeAliasDeclaration",
						location: {
							file: "tests/fixtures/sample-project.ts",
							line: 15,
							column: 1,
						},
						external: false,
					},
				]);
			},
		);

		it(
			"describes the DEFAULT_TIMEOUT variable declaration",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const timeoutSymbol: TsMorphSymbol = sourceFile.getVariableDeclaration("DEFAULT_TIMEOUT")!.getSymbol()!;

				const declarations: TsInspectDeclarationInfo[] = inspectDefinitions({
					symbol: timeoutSymbol,
					rootDir: PROJECT_ROOT,
				});

				expect(declarations).toEqual([
					{
						kind: "VariableDeclaration",
						location: {
							file: "tests/fixtures/sample-project.ts",
							line: 110,
							column: 14,
						},
						external: false,
					},
				]);
			},
		);
	},
);

describe(
	"inspectDefinitions on the edge-cases fixture",
	(): void => {
		it(
			"describes the Color enum declaration",
			(): void => {
				const project: Project = createEdgeCasesProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("edge-cases.ts"),
				);
				const colorSymbol: TsMorphSymbol = sourceFile.getEnum("Color")!.getSymbol()!;

				const declarations: TsInspectDeclarationInfo[] = inspectDefinitions({
					symbol: colorSymbol,
					rootDir: PROJECT_ROOT,
				});

				expect(declarations).toEqual([
					{
						kind: "EnumDeclaration",
						location: {
							file: "tests/fixtures/edge-cases.ts",
							line: 21,
							column: 1,
						},
						external: false,
					},
				]);
			},
		);

		it(
			"preserves all three overload declarations of overloadedFunc",
			(): void => {
				const project: Project = createSampleProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					resolveFixturePath("sample-project.ts"),
				);
				const overloadedSymbol: TsMorphSymbol = sourceFile.getFunction("overloadedFunc")!.getSymbol()!;

				const declarations: TsInspectDeclarationInfo[] = inspectDefinitions({
					symbol: overloadedSymbol,
					rootDir: PROJECT_ROOT,
				});

				expect(declarations.length).toBe(OVERLOADED_DECLARATION_COUNT);
				expect(declarations[0].location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: 68,
					column: 1,
				});
				expect(declarations[1].location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: 69,
					column: 1,
				});
				expect(declarations[2].location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: 70,
					column: 1,
				});
				expect(declarations[0].kind).toBe("FunctionDeclaration");
				expect(declarations[0].external).toBe(false);
			},
		);

		it(
			"preserves both declarations of the merged SharedRecord class and interface",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("ambiguity-project.ts"),
					AMBIGUITY_PROJECT_TEXT,
				);
				const sharedRecordSymbol: TsMorphSymbol = sourceFile.getClass("SharedRecord")!.getSymbol()!;

				const declarations: TsInspectDeclarationInfo[] = inspectDefinitions({
					symbol: sharedRecordSymbol,
					rootDir: PROJECT_ROOT,
				});

				expect(declarations.length).toBe(MERGED_DECLARATION_COUNT);
				expect(declarations[0]).toEqual({
					kind: "ClassDeclaration",
					location: {
						file: "tests/fixtures/ambiguity-project.ts",
						line: 7,
						column: 1,
					},
					external: false,
				});
				expect(declarations[1]).toEqual({
					kind: "InterfaceDeclaration",
					location: {
						file: "tests/fixtures/ambiguity-project.ts",
						line: 17,
						column: 1,
					},
					external: false,
				});
			},
		);
	},
);

describe(
	"inspectDefinitions external declarations",
	(): void => {
		it(
			"marks a declaration under node_modules as external",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/node_modules/example-dep/index.d.ts`,
					"export declare function externalFn(): void;\n",
				);
				const externalFnSymbol: TsMorphSymbol = sourceFile.getFunction("externalFn")!.getSymbol()!;

				const declarations: TsInspectDeclarationInfo[] = inspectDefinitions({
					symbol: externalFnSymbol,
					rootDir: PROJECT_ROOT,
				});

				expect(declarations).toEqual([
					{
						kind: "FunctionDeclaration",
						location: {
							file: "node_modules/example-dep/index.d.ts",
							line: 1,
							column: 1,
						},
						external: true,
					},
				]);
			},
		);
	},
);
