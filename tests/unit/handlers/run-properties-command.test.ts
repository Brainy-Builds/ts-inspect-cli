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
	TsInspectPropertyDescription,
	TsInspectPropertiesResult, TsInspectUnionMemberDescription,
} from "@types-internal/property-types";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types";
import type {
	TsInspectTypeDescription,
	TsInspectTypeText,
} from "@types-internal/type-description-types";

import {
	buildIntersectionMembers,
	runPropertiesCommand,
} from "@handlers/run-properties-command";

import {
	createTestProject,
} from "../../helpers/create-test-project";
import {
	resolveFixturePath,
} from "../../helpers/fixture-paths";

import type {
	Project,
	Type,
	TypeAliasDeclaration, SourceFile, InterfaceDeclaration,
} from "ts-morph";

const PROJECT_ROOT: string = process.cwd();

/** Expected 1-based line of the `id` property of `UserProfile` in the sample fixture. */
const USER_PROFILE_ID_LINE: number = 9;

/** Expected 1-based line of the `createdAt` property of `UserProfile` in the sample fixture. */
const USER_PROFILE_CREATED_AT_LINE: number = 12;

/** Expected number of properties of `UserProfile` in the sample fixture. */
const USER_PROFILE_PROPERTY_COUNT: number = 4;

/** Expected number of properties of the `UserAccount` instance type. */
const USER_ACCOUNT_PROPERTY_COUNT: number = 3;

/** Expected number of properties of the `Intersection` type. */
const INTERSECTION_PROPERTY_COUNT: number = 2;

/** Expected number of intersection members of the `Intersection` type. */
const INTERSECTION_MEMBER_COUNT: number = 2;

/** Expected number of members of the `Status` union. */
const STATUS_MEMBER_COUNT: number = 3;

/** Expected number of properties of each `Status` union member. */
const STATUS_MEMBER_PROPERTY_COUNT: number = 52;

/** Expected number of members of the `Color` enum. */
const COLOR_MEMBER_COUNT: number = 3;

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

/** Parameters for catching a properties command error. */
interface CatchPropertiesErrorParams {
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
 * Run runPropertiesCommand and return the caught command error, if any.
 *
 * @param {CatchPropertiesErrorParams} params - The symbol name and project context.
 * @returns {TsInspectCommandError | undefined} The caught error, or undefined on success.
 */
function catchPropertiesError(
	params: CatchPropertiesErrorParams,
): TsInspectCommandError | undefined {
	const {
		argument,
		projectContext,
	}: CatchPropertiesErrorParams = params;
	let caughtError: TsInspectCommandError | undefined;
	try {
		runPropertiesCommand({
			argument,
			projectContext,
		});
	} catch (error) {
		caughtError = error as TsInspectCommandError;
	}
	return caughtError;
}

describe(
	"runPropertiesCommand on object types",
	(): void => {
		it(
			"returns the properties result for UserProfile with the expected DTO shape",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectPropertiesResult = runPropertiesCommand({
					argument: "UserProfile",
					projectContext: context,
				}) as TsInspectPropertiesResult;

				expect(result.symbol).toBe("UserProfile");
				expect(result.kind).toBe("InterfaceDeclaration");
				expect(result.resolvedType).toEqual({
					display: "UserProfile",
					resolved: "UserProfile",
					kind: "object",
					union: false,
					intersection: false,
					truncated: false,
				});
				expect(result.properties.length).toBe(USER_PROFILE_PROPERTY_COUNT);
				expect(result.unionMembers).toBe(undefined);
				expect(result.intersectionMembers).toBe(undefined);
				expect(result).toMatchSnapshot();
			},
		);

		it(
			"describes the id property of UserProfile",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectPropertiesResult = runPropertiesCommand({
					argument: "UserProfile",
					projectContext: context,
				}) as TsInspectPropertiesResult;

				const idProperty: TsInspectPropertyDescription = result.properties[0];
				expect(idProperty.name).toBe("id");
				expect(idProperty.type).toEqual({
					text: "number",
					truncated: false,
				});
				expect(idProperty.optional).toBe(false);
				expect(idProperty.readonly).toBe(false);
				expect(idProperty.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: USER_PROFILE_ID_LINE,
					column: 2,
				});
			},
		);

		it(
			"describes the readonly createdAt property of UserProfile",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectPropertiesResult = runPropertiesCommand({
					argument: "UserProfile",
					projectContext: context,
				}) as TsInspectPropertiesResult;

				const createdAtProperty: TsInspectPropertyDescription = result.properties[3];
				expect(createdAtProperty.name).toBe("createdAt");
				expect(createdAtProperty.type).toEqual({
					text: "Date",
					truncated: false,
				});
				expect(createdAtProperty.optional).toBe(false);
				expect(createdAtProperty.readonly).toBe(true);
				expect(createdAtProperty.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: USER_PROFILE_CREATED_AT_LINE,
					column: 2,
				});
			},
		);
	},
);

describe(
	"runPropertiesCommand on the UserAccount class",
	(): void => {
		it(
			"returns the instance properties of the UserAccount class",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectPropertiesResult = runPropertiesCommand({
					argument: "UserAccount",
					projectContext: context,
				}) as TsInspectPropertiesResult;

				expect(result.kind).toBe("ClassDeclaration");
				expect(result.properties.length).toBe(USER_ACCOUNT_PROPERTY_COUNT);
				const idProperty: TsInspectPropertyDescription = result.properties[0];
				expect(idProperty.name).toBe("id");
				expect(idProperty.readonly).toBe(true);
				const roleProperty: TsInspectPropertyDescription = result.properties[1];
				expect(roleProperty.name).toBe("role");
				expect(roleProperty.readonly).toBe(true);
				const methodProperty: TsInspectPropertyDescription = result.properties[2];
				expect(methodProperty.name).toBe("getDisplayName");
				expect(methodProperty.type.text).toBe("any");
			},
		);
	},
);

describe(
	"runPropertiesCommand on union types",
	(): void => {
		it(
			"returns the union members of the Status union with the expected DTO shape",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectPropertiesResult = runPropertiesCommand({
					argument: "Status",
					projectContext: context,
				}) as TsInspectPropertiesResult;

				expect(result.symbol).toBe("Status");
				expect(result.kind).toBe("TypeAliasDeclaration");
				const resolvedType: TsInspectTypeDescription = result.resolvedType;
				expect(resolvedType.display).toBe("\"active\" | \"inactive\" | \"pending\"");
				expect(resolvedType.kind).toBe("union");
				expect(resolvedType.union).toBe(true);
				expect(resolvedType.alias).toBe("Status");
				expect(result.properties).toEqual([]);
				expect(result.unionMembers?.length).toBe(STATUS_MEMBER_COUNT);
				expect(result.intersectionMembers).toBe(undefined);
			},
		);

		it(
			"reports the string prototype properties of each Status union member",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectPropertiesResult = runPropertiesCommand({
					argument: "Status",
					projectContext: context,
				}) as TsInspectPropertiesResult;

				const firstMember: TsInspectUnionMemberDescription | undefined = result.unionMembers?.[0];
				expect(firstMember?.display).toBe("\"active\"");
				expect(firstMember?.properties.length).toBe(STATUS_MEMBER_PROPERTY_COUNT);
				const firstProperty: TsInspectPropertyDescription | undefined = firstMember?.properties[0];
				expect(firstProperty?.name).toBe("toString");
				expect(firstProperty?.type).toEqual({
					text: "any",
					truncated: false,
				});
			},
		);

		it(
			"reports the enum member names as the union members of the Color enum",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "edge-cases.ts",
					fixtureText: EDGE_CASES_TEXT,
				});

				const result: TsInspectPropertiesResult = runPropertiesCommand({
					argument: "Color",
					projectContext: context,
				}) as TsInspectPropertiesResult;

				expect(result.kind).toBe("EnumDeclaration");
				expect(result.properties).toEqual([]);
				expect(result.unionMembers?.length).toBe(COLOR_MEMBER_COUNT);
				const displays: string[] = [];
				const unionMembers: TsInspectUnionMemberDescription[] = result.unionMembers ?? [];
				for (
					let memberIndex: number = 0;
					memberIndex < unionMembers.length;
					memberIndex++
				) {
					const member: TsInspectUnionMemberDescription = unionMembers[memberIndex];
					displays.push(member.display);
				}
				expect(displays).toEqual([
					"Color.Red",
					"Color.Green",
					"Color.Blue",
				]);
			},
		);
	},
);

describe(
	"runPropertiesCommand on primitive types",
	(): void => {
		it(
			"returns the number prototype methods for a number-typed const without an error",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const result: TsInspectPropertiesResult = runPropertiesCommand({
					argument: "DEFAULT_TIMEOUT",
					projectContext: context,
				}) as TsInspectPropertiesResult;

				expect(result.symbol).toBe("DEFAULT_TIMEOUT");
				expect(result.kind).toBe("VariableDeclaration");
				expect(result.resolvedType).toEqual({
					display: "number",
					resolved: "number",
					kind: "number",
					union: false,
					intersection: false,
					truncated: false,
				});
				expect(result.properties.length).toBeGreaterThan(0);
				const firstProperty: TsInspectPropertyDescription = result.properties[0];
				expect(firstProperty.name).toBe("toString");
				expect(firstProperty.location?.file).toContain("node_modules");
				expect(result.unionMembers).toBe(undefined);
				expect(result.intersectionMembers).toBe(undefined);
			},
		);
	},
);

describe(
	"runPropertiesCommand on intersection types",
	(): void => {
		it(
			"returns the merged properties of the Intersection type",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "edge-cases.ts",
					fixtureText: EDGE_CASES_TEXT,
				});

				const result: TsInspectPropertiesResult = runPropertiesCommand({
					argument: "Intersection",
					projectContext: context,
				}) as TsInspectPropertiesResult;

				expect(result.kind).toBe("TypeAliasDeclaration");
				const resolvedType: TsInspectTypeDescription = result.resolvedType;
				expect(resolvedType.display).toBe("{ a: string; } & { b: number; }");
				expect(resolvedType.kind).toBe("intersection");
				expect(resolvedType.intersection).toBe(true);
				expect(result.properties.length).toBe(INTERSECTION_PROPERTY_COUNT);
				expect(result.properties[0].name).toBe("a");
				expect(result.properties[0].type).toEqual({
					text: "string",
					truncated: false,
				});
				expect(result.properties[1].name).toBe("b");
				expect(result.properties[1].type).toEqual({
					text: "number",
					truncated: false,
				});
				expect(result.unionMembers).toBe(undefined);
				expect(result.intersectionMembers?.length).toBe(INTERSECTION_MEMBER_COUNT);
			},
		);
	},
);

describe(
	"buildIntersectionMembers",
	(): void => {
		it(
			"returns the member texts of an intersection type",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const intersectionAlias: TypeAliasDeclaration = sourceFile.getTypeAlias("Intersection")!;
				const intersectionType: Type = intersectionAlias.getType();

				const members: TsInspectTypeText[] = buildIntersectionMembers({
					type: intersectionType,
					declaration: intersectionAlias,
				});

				expect(members.length).toBe(INTERSECTION_MEMBER_COUNT);
				expect(members[0]).toEqual({
					text: "{ a: string; }",
					truncated: false,
				});
				expect(members[1]).toEqual({
					text: "{ b: number; }",
					truncated: false,
				});
			},
		);

		it(
			"returns an empty list for a non-intersection type",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const userProfile: InterfaceDeclaration = sourceFile.getInterface("UserProfile")!;
				const userProfileType: Type = userProfile.getType();

				const members: TsInspectTypeText[] = buildIntersectionMembers({
					type: userProfileType,
					declaration: userProfile,
				});

				expect(members).toEqual([]);
			},
		);
	},
);

describe(
	"runPropertiesCommand errors",
	(): void => {
		it(
			"throws a TsInspectCommandError with code SYMBOL_NOT_FOUND for a missing symbol",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchPropertiesError({
					argument: "NoSuchType",
					projectContext: context,
				});

				expect(caughtError).toBeInstanceOf(TsInspectCommandError);
				expect(caughtError?.code).toBe("SYMBOL_NOT_FOUND");
				expect(caughtError?.message).toBe("No project symbol named NoSuchType was found.");
			},
		);

		it(
			"throws a TsInspectCommandError with code AMBIGUOUS_SYMBOL for a merged symbol",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "ambiguity-project.ts",
					fixtureText: AMBIGUITY_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchPropertiesError({
					argument: "SharedRecord",
					projectContext: context,
				});

				expect(caughtError?.code).toBe("AMBIGUOUS_SYMBOL");
				expect(caughtError?.candidates?.length).toBe(AMBIGUOUS_CANDIDATE_COUNT);
			},
		);
	},
);
