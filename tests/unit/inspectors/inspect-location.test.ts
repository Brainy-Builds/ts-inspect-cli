import {
	SyntaxKind,
} from "ts-morph";
import {
	describe,
	expect,
	it,
} from "vitest";


import type {
	TsInspectAtResult,
} from "@types-internal/location-types";
import type { TsInspectPropertyDescription } from "@types-internal/property-types";

import {
	inspectLocation,
} from "@inspectors/inspect-location";

import {
	createTestProject,
} from "../../helpers/create-test-project";

import type {
	Node,
	Project,
	SourceFile,
} from "ts-morph";

const PROJECT_ROOT: string = process.cwd();

/** Expected 1-based line of the `profile` parameter in the target file. */
const PROFILE_PARAMETER_LINE: number = 8;

/** Expected 1-based column of the `profile` parameter in the target file. */
const PROFILE_PARAMETER_COLUMN: number = 3;

/** Expected 1-based line of the `formatUser` function declaration. */
const FORMAT_USER_LINE: number = 7;

/** Expected 1-based column of the `formatUser` function declaration. */
const FORMAT_USER_COLUMN: number = 2;

/** Expected 1-based line of the `greeting` local variable declaration. */
const GREETING_LINE: number = 10;

/** Expected 1-based column of the `greeting` local variable declaration. */
const GREETING_COLUMN: number = 9;

/** Expected 1-based line of the `buildGreeting` function declaration. */
const BUILD_GREETING_LINE: number = 15;

/** Expected 1-based line of the `formatUser` call inside `buildGreeting`. */
const FORMAT_USER_CALL_LINE: number = 18;

/** Expected 1-based column of the `formatUser` call inside `buildGreeting`. */
const FORMAT_USER_CALL_COLUMN: number = 10;

/** Expected 1-based line of the `profile.name` property access. */
const PROFILE_NAME_LINE: number = 11;

/** Expected 1-based column of the `profile.name` property access. */
const PROFILE_NAME_COLUMN: number = 28;

/** Expected 1-based line of the `name` property signature of `UserProfile`. */
const NAME_PROPERTY_LINE: number = 4;

/** Expected 1-based column of the `name` property signature of `UserProfile`. */
const NAME_PROPERTY_COLUMN: number = 3;

/** Expected number of properties of the `UserProfile` interface. */
const USER_PROFILE_PROPERTY_COUNT: number = 2;

/** Expected 1-based line of the `DEFAULT_TIMEOUT` variable declaration. */
const TIMEOUT_DECLARATION_LINE: number = 21;

/** Expected 1-based column of the `DEFAULT_TIMEOUT` variable declaration. */
const TIMEOUT_DECLARATION_COLUMN: number = 15;

/** Source text of a module with known declarations for `at` snapshots. */
const AT_TARGET_TEXT: string = `
	export interface UserProfile {
		id: number;
		name: string;
	}

	export function formatUser(
		profile: UserProfile,
	): string {
		const greeting: string = "hello";
		const fullName: string = profile.name;
		return greeting;
	}

	export function buildGreeting(
		profile: UserProfile,
	): string {
		return formatUser(profile);
	}

	export const DEFAULT_TIMEOUT: number = 5000;
`;

/**
 * Parameters for finding a node within the `at` target source file.
 */
interface FindTargetNodeParams {
	sourceFile: SourceFile;
	nodeKind: SyntaxKind;
	nodeText?: string;
	nodeIndex?: number;
}

/**
 * Build an in-memory project with the `at` target source file.
 *
 * @returns {Project} The in-memory project containing the target file.
 */
function createAtTargetProject(): Project {
	const project: Project = createTestProject();
	project.createSourceFile(
		`${PROJECT_ROOT}/src/at-target.ts`,
		AT_TARGET_TEXT,
	);
	return project;
}

/**
 * Find a descendant node of the given kind, optionally matching text and index.
 *
 * @param {FindTargetNodeParams} params - The source file, kind, and optional filters.
 * @returns {Node} The matching descendant node.
 */
function findTargetNode(
	params: FindTargetNodeParams,
): Node {
	const {
		sourceFile,
		nodeKind,
		nodeText,
		nodeIndex = 0,
	}: FindTargetNodeParams = params;

	const candidates: Node[] = sourceFile.getDescendantsOfKind(nodeKind);
	let found: Node | undefined;
	let matchesSeen: number = 0;
	for (
		let index: number = 0;
		index < candidates.length;
		index++
	) {
		const candidate: Node = candidates[index];
		if (
			nodeText !== undefined
			&& candidate.getText() !== nodeText
		) {
			continue;
		}
		if (
			matchesSeen === nodeIndex
		) {
			found = candidate;
			break;
		}
		matchesSeen += 1;
	}

	const result: Node = found!;
	return result;
}

describe(
	"inspectLocation on the profile parameter identifier",
	(): void => {
		it(
			"matches the snapshot of the parameter identifier",
			(): void => {
				const project: Project = createAtTargetProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/at-target.ts`,
				);
				const profileIdentifier: Node = findTargetNode({
					sourceFile,
					nodeKind: SyntaxKind.Identifier,
					nodeText: "profile",
				});

				const result: TsInspectAtResult = inspectLocation({
					node: profileIdentifier,
					rootDir: PROJECT_ROOT,
				});

				expect(result).toMatchSnapshot();
			},
		);

		it(
			"reports the symbol, definitions, and enclosing declaration",
			(): void => {
				const project: Project = createAtTargetProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/at-target.ts`,
				);
				const profileIdentifier: Node = findTargetNode({
					sourceFile,
					nodeKind: SyntaxKind.Identifier,
					nodeText: "profile",
				});

				const result: TsInspectAtResult = inspectLocation({
					node: profileIdentifier,
					rootDir: PROJECT_ROOT,
				});

				expect(result.file).toBe("src/at-target.ts");
				expect(result.line).toBe(PROFILE_PARAMETER_LINE);
				expect(result.column).toBe(PROFILE_PARAMETER_COLUMN);
				expect(result.nodeKind).toBe("Identifier");
				expect(result.nodeText).toEqual({
					text: "profile",
					truncated: false,
				});
				expect(result.symbol).toBe("profile");
				expect(result.type).toBe(undefined);
				expect(result.definitions).toEqual([
					{
						kind: "Parameter",
						location: {
							file: "src/at-target.ts",
							line: PROFILE_PARAMETER_LINE,
							column: PROFILE_PARAMETER_COLUMN,
						},
						external: false,
					},
				]);
				expect(result.callSignatures).toBe(undefined);
				expect(result.properties).toBe(undefined);
				expect(result.enclosingDeclaration).toEqual({
					kind: "FunctionDeclaration",
					name: undefined,
					location: {
						file: "src/at-target.ts",
						line: FORMAT_USER_LINE,
						column: FORMAT_USER_COLUMN,
					},
				});
			},
		);
	},
);

describe(
	"inspectLocation on the greeting identifier",
	(): void => {
		it(
			"reports the local variable declaration of the identifier",
			(): void => {
				const project: Project = createAtTargetProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/at-target.ts`,
				);
				const greetingIdentifier: Node = findTargetNode({
					sourceFile,
					nodeKind: SyntaxKind.Identifier,
					nodeText: "greeting",
				});

				const result: TsInspectAtResult = inspectLocation({
					node: greetingIdentifier,
					rootDir: PROJECT_ROOT,
				});

				expect(result.nodeKind).toBe("Identifier");
				expect(result.nodeText).toEqual({
					text: "greeting",
					truncated: false,
				});
				expect(result.symbol).toBe("greeting");
				expect(result.definitions).toEqual([
					{
						kind: "VariableDeclaration",
						location: {
							file: "src/at-target.ts",
							line: GREETING_LINE,
							column: GREETING_COLUMN,
						},
						external: false,
					},
				]);
				expect(result.enclosingDeclaration?.kind).toBe("FunctionDeclaration");
				expect(result.enclosingDeclaration?.name).toBe(undefined);
			},
		);
	},
);

describe(
	"inspectLocation on the formatUser call expression",
	(): void => {
		it(
			"matches the snapshot of the call expression",
			(): void => {
				const project: Project = createAtTargetProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/at-target.ts`,
				);
				const callExpression: Node = findTargetNode({
					sourceFile,
					nodeKind: SyntaxKind.CallExpression,
				});

				const result: TsInspectAtResult = inspectLocation({
					node: callExpression,
					rootDir: PROJECT_ROOT,
				});

				expect(result).toMatchSnapshot();
			},
		);

		it(
			"reports the call text, empty definitions, and the enclosing declaration",
			(): void => {
				const project: Project = createAtTargetProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/at-target.ts`,
				);
				const callExpression: Node = findTargetNode({
					sourceFile,
					nodeKind: SyntaxKind.CallExpression,
				});

				const result: TsInspectAtResult = inspectLocation({
					node: callExpression,
					rootDir: PROJECT_ROOT,
				});

				expect(result.file).toBe("src/at-target.ts");
				expect(result.line).toBe(FORMAT_USER_CALL_LINE);
				expect(result.column).toBe(FORMAT_USER_CALL_COLUMN);
				expect(result.nodeKind).toBe("CallExpression");
				expect(result.nodeText).toEqual({
					text: "formatUser(profile)",
					truncated: false,
				});
				expect(result.symbol).toBe(undefined);
				expect(result.type).toBe(undefined);
				expect(result.definitions).toEqual([]);
				expect(result.callSignatures).toBe(undefined);
				expect(result.properties).toBe(undefined);
				expect(result.enclosingDeclaration).toEqual({
					kind: "FunctionDeclaration",
					name: undefined,
					location: {
						file: "src/at-target.ts",
						line: BUILD_GREETING_LINE,
						column: FORMAT_USER_COLUMN,
					},
				});
			},
		);
	},
);

describe(
	"inspectLocation on the profile.name property access",
	(): void => {
		it(
			"matches the snapshot of the property access",
			(): void => {
				const project: Project = createAtTargetProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/at-target.ts`,
				);
				const profileNameAccess: Node = findTargetNode({
					sourceFile,
					nodeKind: SyntaxKind.PropertyAccessExpression,
				});

				const result: TsInspectAtResult = inspectLocation({
					node: profileNameAccess,
					rootDir: PROJECT_ROOT,
				});

				expect(result).toMatchSnapshot();
			},
		);

		it(
			"reports the accessed property symbol and its declaration",
			(): void => {
				const project: Project = createAtTargetProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/at-target.ts`,
				);
				const profileNameAccess: Node = findTargetNode({
					sourceFile,
					nodeKind: SyntaxKind.PropertyAccessExpression,
				});

				const result: TsInspectAtResult = inspectLocation({
					node: profileNameAccess,
					rootDir: PROJECT_ROOT,
				});

				expect(result.file).toBe("src/at-target.ts");
				expect(result.line).toBe(PROFILE_NAME_LINE);
				expect(result.column).toBe(PROFILE_NAME_COLUMN);
				expect(result.nodeKind).toBe("PropertyAccessExpression");
				expect(result.nodeText).toEqual({
					text: "profile.name",
					truncated: false,
				});
				expect(result.symbol).toBe("name");
				expect(result.definitions).toEqual([
					{
						kind: "PropertySignature",
						location: {
							file: "src/at-target.ts",
							line: NAME_PROPERTY_LINE,
							column: NAME_PROPERTY_COLUMN,
						},
						external: false,
					},
				]);
				expect(result.enclosingDeclaration?.kind).toBe("FunctionDeclaration");
			},
		);
	},
);

describe(
	"inspectLocation on the profile parameter node",
	(): void => {
		it(
			"matches the snapshot of the parameter node",
			(): void => {
				const project: Project = createAtTargetProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/at-target.ts`,
				);
				const profileParameter: Node = findTargetNode({
					sourceFile,
					nodeKind: SyntaxKind.Parameter,
				});

				const result: TsInspectAtResult = inspectLocation({
					node: profileParameter,
					rootDir: PROJECT_ROOT,
				});

				expect(result).toMatchSnapshot();
			},
		);

		it(
			"reports the parameter type description and object properties",
			(): void => {
				const project: Project = createAtTargetProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/at-target.ts`,
				);
				const profileParameter: Node = findTargetNode({
					sourceFile,
					nodeKind: SyntaxKind.Parameter,
				});

				const result: TsInspectAtResult = inspectLocation({
					node: profileParameter,
					rootDir: PROJECT_ROOT,
				});

				expect(result.nodeKind).toBe("Parameter");
				expect(result.nodeText).toEqual({
					text: "profile: UserProfile",
					truncated: false,
				});
				expect(result.symbol).toBe("profile");
				expect(result.type).toEqual({
					display: "UserProfile",
					resolved: "UserProfile",
					kind: "type",
					union: false,
					intersection: false,
					alias: undefined,
					truncated: false,
				});
				expect(result.callSignatures).toBe(undefined);
				expect(result.properties?.length).toBe(USER_PROFILE_PROPERTY_COUNT);
				const idProperty: TsInspectPropertyDescription | undefined = result.properties?.[0];
				expect(idProperty?.name).toBe("id");
				expect(idProperty?.type).toEqual({
					text: "number",
					truncated: false,
				});
				const nameProperty: TsInspectPropertyDescription | undefined = result.properties?.[1];
				expect(nameProperty?.name).toBe("name");
				expect(nameProperty?.type).toEqual({
					text: "string",
					truncated: false,
				});
				expect(result.enclosingDeclaration?.kind).toBe("FunctionDeclaration");
			},
		);
	},
);

describe(
	"inspectLocation on the DEFAULT_TIMEOUT variable declaration",
	(): void => {
		it(
			"matches the snapshot of the variable declaration",
			(): void => {
				const project: Project = createAtTargetProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/at-target.ts`,
				);
				const timeoutDeclaration: Node = sourceFile.getVariableDeclaration("DEFAULT_TIMEOUT")!;

				const result: TsInspectAtResult = inspectLocation({
					node: timeoutDeclaration,
					rootDir: PROJECT_ROOT,
				});

				expect(result).toMatchSnapshot();
			},
		);

		it(
			"reports the variable type description without properties",
			(): void => {
				const project: Project = createAtTargetProject();
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/at-target.ts`,
				);
				const timeoutDeclaration: Node = sourceFile.getVariableDeclaration("DEFAULT_TIMEOUT")!;

				const result: TsInspectAtResult = inspectLocation({
					node: timeoutDeclaration,
					rootDir: PROJECT_ROOT,
				});

				expect(result.nodeKind).toBe("VariableDeclaration");
				expect(result.nodeText).toEqual({
					text: "DEFAULT_TIMEOUT: number = 5000",
					truncated: false,
				});
				expect(result.symbol).toBe("DEFAULT_TIMEOUT");
				expect(result.type).toEqual({
					display: "number",
					resolved: "number",
					kind: "type",
					union: false,
					intersection: false,
					alias: undefined,
					truncated: false,
				});
				expect(result.definitions).toEqual([
					{
						kind: "VariableDeclaration",
						location: {
							file: "src/at-target.ts",
							line: TIMEOUT_DECLARATION_LINE,
							column: TIMEOUT_DECLARATION_COLUMN,
						},
						external: false,
					},
				]);
				expect(result.callSignatures).toBe(undefined);
				expect(result.properties).toBe(undefined);
				expect(result.enclosingDeclaration).toBe(undefined);
			},
		);
	},
);
