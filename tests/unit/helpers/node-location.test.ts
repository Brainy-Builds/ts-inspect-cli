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
import type {
	TsInspectLocation,
} from "@types-internal/query-types";

import {
	getDeclarationInfo,
	getLocationFromPosition,
	getNodeLocation,
	getRepoRelativePath,
	getRepoRelativeSourcePath,
} from "@helpers/node-location";

import {
	createTestProject,
} from "../../helpers/create-test-project";
import {
	resolveFixturePath,
} from "../../helpers/fixture-paths";

import type {
	InterfaceDeclaration,
	Node,
	Project,
	SourceFile,
} from "ts-morph";

const PROJECT_ROOT: string = process.cwd();

/** Expected 1-based line of the `second` function declaration. */
const SECOND_FUNCTION_LINE: number = 2;

/** Expected 1-based column of the `second` function declaration. */
const DECLARATION_COLUMN: number = 1;

/** Expected 1-based line of the `UserProfile` interface in the sample fixture. */
const SAMPLE_INTERFACE_LINE: number = 8;

/** Multi-line source text with known 1-based line and column positions. */
const MULTI_LINE_TEXT: string = `const a = 1;
function second() {
	return 2;
}
`;

/** Fixture text of `tests/fixtures/sample-project.ts`. */
const SAMPLE_PROJECT_TEXT: string = readFileSync(
	resolveFixturePath("sample-project.ts"),
	"utf8",
);

describe(
	"getRepoRelativePath",
	(): void => {
		it(
			"converts an absolute path inside the repo to a POSIX relative path",
			(): void => {
				const repoRelative: string = getRepoRelativePath({
					absolutePath: `${PROJECT_ROOT}/src/app.ts`,
					rootDir: PROJECT_ROOT,
				});
				expect(repoRelative).toBe("src/app.ts");
			},
		);

		it(
			"preserves nested directory structure in the relative path",
			(): void => {
				const repoRelative: string = getRepoRelativePath({
					absolutePath: `${PROJECT_ROOT}/packages/core/src/index.ts`,
					rootDir: PROJECT_ROOT,
				});
				expect(repoRelative).toBe("packages/core/src/index.ts");
			},
		);

		it(
			"prefixes paths outside the repo with an ascending relative segment",
			(): void => {
				const repoRelative: string = getRepoRelativePath({
					absolutePath: `${PROJECT_ROOT}/../other-project/lib/types.d.ts`,
					rootDir: PROJECT_ROOT,
				});
				expect(repoRelative).toBe("../other-project/lib/types.d.ts");
			},
		);

		it(
			"returns an empty string when the absolute path equals the repo root",
			(): void => {
				const repoRelative: string = getRepoRelativePath({
					absolutePath: PROJECT_ROOT,
					rootDir: PROJECT_ROOT,
				});
				expect(repoRelative).toBe("");
			},
		);
	},
);

describe(
	"getLocationFromPosition",
	(): void => {
		it(
			"computes a 1-based location for the start of a source file",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/positions.ts`,
					MULTI_LINE_TEXT,
				);
				const location: TsInspectLocation = getLocationFromPosition({
					sourceFile,
					position: 0,
				});
				const expectedLocation: TsInspectLocation = {
					file: `${PROJECT_ROOT}/src/positions.ts`,
					line: 1,
					column: 1,
				};
				expect(location).toEqual(expectedLocation);
			},
		);

		it(
			"computes a 1-based location within the first line",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/positions.ts`,
					MULTI_LINE_TEXT,
				);
				const location: TsInspectLocation = getLocationFromPosition({
					sourceFile,
					position: 11,
				});
				const expectedLocation: TsInspectLocation = {
					file: `${PROJECT_ROOT}/src/positions.ts`,
					line: 1,
					column: 12,
				};
				expect(location).toEqual(expectedLocation);
			},
		);

		it(
			"computes a 1-based location on a later line",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/positions.ts`,
					MULTI_LINE_TEXT,
				);
				const location: TsInspectLocation = getLocationFromPosition({
					sourceFile,
					position: 13,
				});
				const expectedLocation: TsInspectLocation = {
					file: `${PROJECT_ROOT}/src/positions.ts`,
					line: SECOND_FUNCTION_LINE,
					column: DECLARATION_COLUMN,
				};
				expect(location).toEqual(expectedLocation);
			},
		);

		it(
			"computes a 1-based location for the final character of the file",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/positions.ts`,
					MULTI_LINE_TEXT,
				);
				const location: TsInspectLocation = getLocationFromPosition({
					sourceFile,
					position: sourceFile.getEnd() - 1,
				});
				const expectedLocation: TsInspectLocation = {
					file: `${PROJECT_ROOT}/src/positions.ts`,
					line: 4,
					column: 2,
				};
				expect(location).toEqual(expectedLocation);
			},
		);
	},
);

describe(
	"getNodeLocation",
	(): void => {
		it(
			"builds a repo-relative location from a node's start position",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/positions.ts`,
					MULTI_LINE_TEXT,
				);
				const secondFunction: Node = sourceFile.getFunction("second")!;
				const location: TsInspectLocation = getNodeLocation({
					node: secondFunction,
					rootDir: PROJECT_ROOT,
				});
				const expectedLocation: TsInspectLocation = {
					file: "src/positions.ts",
					line: SECOND_FUNCTION_LINE,
					column: DECLARATION_COLUMN,
				};
				expect(location).toEqual(expectedLocation);
			},
		);

		it(
			"keeps an absolute file path when the node is outside the repo root",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/positions.ts`,
					MULTI_LINE_TEXT,
				);
				const secondFunction: Node = sourceFile.getFunction("second")!;
				const location: TsInspectLocation = getNodeLocation({
					node: secondFunction,
					rootDir: `${PROJECT_ROOT}/src`,
				});
				expect(location.line).toBe(SECOND_FUNCTION_LINE);
				expect(location.column).toBe(DECLARATION_COLUMN);
				expect(location.file).toBe("positions.ts");
			},
		);
	},
);

describe(
	"getDeclarationInfo",
	(): void => {
		it(
			"reports an in-repo declaration with its kind and repo-relative location",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/positions.ts`,
					MULTI_LINE_TEXT,
				);
				const secondFunction: Node = sourceFile.getFunction("second")!;
				const declarationInfo: TsInspectDeclarationInfo = getDeclarationInfo({
					declaration: secondFunction,
					rootDir: PROJECT_ROOT,
				});
				const expectedDeclarationInfo: TsInspectDeclarationInfo = {
					kind: "FunctionDeclaration",
					location: {
						file: "src/positions.ts",
						line: SECOND_FUNCTION_LINE,
						column: DECLARATION_COLUMN,
					},
					external: false,
				};
				expect(declarationInfo).toEqual(expectedDeclarationInfo);
			},
		);

		it(
			"marks a declaration inside node_modules as external",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/node_modules/external-pkg/index.d.ts`,
					"export declare const externalValue: number;\n",
				);
				const externalDecl: Node = sourceFile.getVariableDeclaration("externalValue")!;
				const declarationInfo: TsInspectDeclarationInfo = getDeclarationInfo({
					declaration: externalDecl,
					rootDir: PROJECT_ROOT,
				});
				const expectedDeclarationInfo: TsInspectDeclarationInfo = {
					kind: "VariableDeclaration",
					location: {
						file: "node_modules/external-pkg/index.d.ts",
						line: 1,
						column: 22,
					},
					external: true,
				};
				expect(declarationInfo).toEqual(expectedDeclarationInfo);
			},
		);

		it(
			"marks a declaration from a node_modules-relative path as external",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					"node_modules/external-pkg/index.d.ts",
					"export declare const externalValue: number;\n",
				);
				const externalDecl: Node = sourceFile.getVariableDeclaration("externalValue")!;
				const declarationInfo: TsInspectDeclarationInfo = getDeclarationInfo({
					declaration: externalDecl,
					rootDir: PROJECT_ROOT,
				});
				expect(declarationInfo.external).toBe(true);
			},
		);

		it(
			"reports the interface kind for a fixture interface declaration",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const userProfile: InterfaceDeclaration = sourceFile.getInterface("UserProfile")!;
				const declarationInfo: TsInspectDeclarationInfo = getDeclarationInfo({
					declaration: userProfile,
					rootDir: PROJECT_ROOT,
				});
				expect(declarationInfo.kind).toBe("InterfaceDeclaration");
				expect(declarationInfo.external).toBe(false);
				expect(declarationInfo.location.file).toBe(
					"tests/fixtures/sample-project.ts",
				);
				expect(declarationInfo.location.line).toBe(SAMPLE_INTERFACE_LINE);
				expect(declarationInfo.location.column).toBe(DECLARATION_COLUMN);
			},
		);
	},
);

describe(
	"getRepoRelativeSourcePath",
	(): void => {
		it(
			"converts a source file's absolute path to a repo-relative POSIX path",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/positions.ts`,
					MULTI_LINE_TEXT,
				);
				const repoRelative: string = getRepoRelativeSourcePath({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});
				expect(repoRelative).toBe("src/positions.ts");
			},
		);

		it(
			"keeps a node_modules source file path repo-relative",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/node_modules/external-pkg/index.d.ts`,
					"export declare const externalValue: number;\n",
				);
				const repoRelative: string = getRepoRelativeSourcePath({
					sourceFile,
					rootDir: PROJECT_ROOT,
				});
				expect(repoRelative).toBe("node_modules/external-pkg/index.d.ts");
			},
		);
	},
);
