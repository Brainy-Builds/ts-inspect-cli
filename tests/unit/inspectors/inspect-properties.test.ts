import {
	readFileSync,
} from "node:fs";

import {
	describe,
	expect,
	it,
} from "vitest";


import type {
	TsInspectPropertyDescription,
	TsInspectUnionMemberDescription,
} from "@types-internal/property-types";

import {
	inspectProperties,
	inspectUnionMembers,
} from "@inspectors/inspect-properties";

import {
	createTestProject,
} from "../../helpers/create-test-project";
import {
	resolveFixturePath,
} from "../../helpers/fixture-paths";

import type {
	ClassDeclaration,
	EnumDeclaration,
	InterfaceDeclaration,
	Project,
	SourceFile,
	Type,
	TypeAliasDeclaration,
} from "ts-morph";

const PROJECT_ROOT: string = process.cwd();

/** Expected 1-based line of the `id` property of `UserProfile` in the sample fixture. */
const USER_PROFILE_ID_LINE: number = 9;

/** Expected 1-based line of the `email` property of `UserProfile` in the sample fixture. */
const USER_PROFILE_EMAIL_LINE: number = 11;

/** Expected 1-based line of the `a` property of `Intersection` in the edge-cases fixture. */
const INTERSECTION_A_LINE: number = 12;

/** Expected number of properties of `UserProfile` in the sample fixture. */
const USER_PROFILE_PROPERTY_COUNT: number = 4;

/** Expected number of properties of the `UserAccount` instance type. */
const USER_ACCOUNT_PROPERTY_COUNT: number = 3;

/** Expected number of properties of the `Intersection` type. */
const INTERSECTION_PROPERTY_COUNT: number = 2;

/** Expected number of properties of the `Point` type alias. */
const POINT_PROPERTY_COUNT: number = 2;

/** Expected number of members of the `Status` union. */
const STATUS_MEMBER_COUNT: number = 3;

/** Expected number of members of the `Shape` union. */
const SHAPE_MEMBER_COUNT: number = 2;

/** Expected number of properties of each `Shape` union member. */
const SHAPE_MEMBER_PROPERTY_COUNT: number = 2;

/** Expected number of common properties of the `Shape` union type. */
const SHAPE_COMMON_PROPERTY_COUNT: number = 1;

/** Source text of an empty interface. */
const EMPTY_INTERFACE_TEXT: string = `
	export interface Empty {
	}
`;

/** Source text of a type alias with an object shape. */
const POINT_TEXT: string = `
	export type Point = {
		x: number;
		y: number;
	};
`;

/** Source text of a discriminated union of object shapes. */
const SHAPE_UNION_TEXT: string = `
	export type Shape =
		| {
			kind: "circle";
			radius: number;
		}
		| {
			kind: "square";
			side: number;
		};
`;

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

describe(
	"inspectProperties on the UserProfile interface",
	(): void => {
		it(
			"describes the id property of UserProfile",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const userProfile: InterfaceDeclaration = sourceFile.getInterface("UserProfile")!;

				const properties: TsInspectPropertyDescription[] = inspectProperties({
					type: userProfile.getType(),
					contextNode: userProfile,
					rootDir: PROJECT_ROOT,
				});

				expect(properties.length).toBe(USER_PROFILE_PROPERTY_COUNT);
				const idProperty: TsInspectPropertyDescription = properties[0];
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
			"describes the optional email property of UserProfile",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const userProfile: InterfaceDeclaration = sourceFile.getInterface("UserProfile")!;

				const properties: TsInspectPropertyDescription[] = inspectProperties({
					type: userProfile.getType(),
					contextNode: userProfile,
					rootDir: PROJECT_ROOT,
				});

				const emailProperty: TsInspectPropertyDescription = properties[2];
				expect(emailProperty.name).toBe("email");
				expect(emailProperty.type).toEqual({
					text: "string | undefined",
					truncated: false,
				});
				expect(emailProperty.optional).toBe(true);
				expect(emailProperty.readonly).toBe(false);
				expect(emailProperty.location).toEqual({
					file: "tests/fixtures/sample-project.ts",
					line: USER_PROFILE_EMAIL_LINE,
					column: 2,
				});
			},
		);

		it(
			"describes the readonly createdAt property of UserProfile",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const userProfile: InterfaceDeclaration = sourceFile.getInterface("UserProfile")!;

				const properties: TsInspectPropertyDescription[] = inspectProperties({
					type: userProfile.getType(),
					contextNode: userProfile,
					rootDir: PROJECT_ROOT,
				});

				const createdAtProperty: TsInspectPropertyDescription = properties[3];
				expect(createdAtProperty.name).toBe("createdAt");
				expect(createdAtProperty.type).toEqual({
					text: "Date",
					truncated: false,
				});
				expect(createdAtProperty.optional).toBe(false);
				expect(createdAtProperty.readonly).toBe(true);
			},
		);
	},
);

describe(
	"inspectProperties on the UserAccount class",
	(): void => {
		it(
			"describes the readonly fields of the UserAccount class instance type",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const userAccount: ClassDeclaration = sourceFile.getClass("UserAccount")!;

				const properties: TsInspectPropertyDescription[] = inspectProperties({
					type: userAccount.getType(),
					contextNode: userAccount,
					rootDir: PROJECT_ROOT,
				});

				expect(properties.length).toBe(USER_ACCOUNT_PROPERTY_COUNT);

				const idProperty: TsInspectPropertyDescription = properties[0];
				expect(idProperty.name).toBe("id");
				expect(idProperty.type).toEqual({
					text: "number",
					truncated: false,
				});
				expect(idProperty.optional).toBe(false);
				expect(idProperty.readonly).toBe(true);

				const roleProperty: TsInspectPropertyDescription = properties[1];
				expect(roleProperty.name).toBe("role");
				expect(roleProperty.type).toEqual({
					text: "string",
					truncated: false,
				});
				expect(roleProperty.readonly).toBe(true);

				const displayNameProperty: TsInspectPropertyDescription = properties[2];
				expect(displayNameProperty.name).toBe("getDisplayName");
				expect(displayNameProperty.type).toEqual({
					text: "any",
					truncated: false,
				});
				expect(displayNameProperty.optional).toBe(false);
				expect(displayNameProperty.readonly).toBe(false);
			},
		);
	},
);

describe(
	"inspectProperties over the edge-cases fixture",
	(): void => {
		it(
			"flattens an intersection type into its combined properties",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const intersection: TypeAliasDeclaration = sourceFile.getTypeAlias("Intersection")!;

				const properties: TsInspectPropertyDescription[] = inspectProperties({
					type: intersection.getType(),
					contextNode: intersection,
					rootDir: PROJECT_ROOT,
				});

				expect(properties.length).toBe(INTERSECTION_PROPERTY_COUNT);

				const aProperty: TsInspectPropertyDescription = properties[0];
				expect(aProperty.name).toBe("a");
				expect(aProperty.type).toEqual({
					text: "string",
					truncated: false,
				});
				expect(aProperty.location).toEqual({
					file: "tests/fixtures/edge-cases.ts",
					line: INTERSECTION_A_LINE,
					column: 2,
				});

				const bProperty: TsInspectPropertyDescription = properties[1];
				expect(bProperty.name).toBe("b");
				expect(bProperty.type).toEqual({
					text: "number",
					truncated: false,
				});
			},
		);

		it(
			"expands a primitive union into its common methods only",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const stringOrNumber: TypeAliasDeclaration = sourceFile.getTypeAlias("StringOrNumber")!;

				const properties: TsInspectPropertyDescription[] = inspectProperties({
					type: stringOrNumber.getType(),
					contextNode: stringOrNumber,
					rootDir: PROJECT_ROOT,
				});

				expect(properties.length).toBeGreaterThan(0);
				expect(properties[0].name).toBe("toString");
				expect(properties[1].name).toBe("valueOf");
				expect(properties[2].name).toBe("toLocaleString");
			},
		);

		it(
			"expands an enum reference type into its underlying string members",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const color: EnumDeclaration = sourceFile.getEnum("Color")!;

				const properties: TsInspectPropertyDescription[] = inspectProperties({
					type: color.getType(),
					contextNode: color,
					rootDir: PROJECT_ROOT,
				});

				expect(properties.length).toBeGreaterThan(0);
				expect(properties[0].name).toBe("toString");
				expect(properties[0].type).toEqual({
					text: "any",
					truncated: false,
				});
			},
		);
	},
);

describe(
	"inspectProperties over inline source text",
	(): void => {
		it(
			"returns an empty array for an empty interface",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/empty.ts`,
					EMPTY_INTERFACE_TEXT,
				);
				const empty: InterfaceDeclaration = sourceFile.getInterface("Empty")!;

				const properties: TsInspectPropertyDescription[] = inspectProperties({
					type: empty.getType(),
					contextNode: empty,
					rootDir: PROJECT_ROOT,
				});

				expect(properties).toEqual([]);
			},
		);

		it(
			"describes the properties of a type alias with an object shape",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/point.ts`,
					POINT_TEXT,
				);
				const point: TypeAliasDeclaration = sourceFile.getTypeAlias("Point")!;

				const properties: TsInspectPropertyDescription[] = inspectProperties({
					type: point.getType(),
					contextNode: point,
					rootDir: PROJECT_ROOT,
				});

				expect(properties.length).toBe(POINT_PROPERTY_COUNT);

				const xProperty: TsInspectPropertyDescription = properties[0];
				expect(xProperty.name).toBe("x");
				expect(xProperty.type).toEqual({
					text: "number",
					truncated: false,
				});
				expect(xProperty.optional).toBe(false);
				expect(xProperty.readonly).toBe(false);

				const yProperty: TsInspectPropertyDescription = properties[1];
				expect(yProperty.name).toBe("y");
				expect(yProperty.type).toEqual({
					text: "number",
					truncated: false,
				});
			},
		);

		it(
			"matches the full DTO snapshot for the Shape common properties",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/shape-union.ts`,
					SHAPE_UNION_TEXT,
				);
				const shape: TypeAliasDeclaration = sourceFile.getTypeAlias("Shape")!;

				const properties: TsInspectPropertyDescription[] = inspectProperties({
					type: shape.getType(),
					contextNode: shape,
					rootDir: PROJECT_ROOT,
				});

				expect(properties).toMatchSnapshot();
			},
		);
	},
);

describe(
	"inspectUnionMembers",
	(): void => {
		it(
			"keeps every Status union member distinct without flattening",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const status: TypeAliasDeclaration = sourceFile.getTypeAlias("Status")!;

				const members: TsInspectUnionMemberDescription[] = inspectUnionMembers({
					type: status.getType(),
					contextNode: status,
					rootDir: PROJECT_ROOT,
				});

				expect(members.length).toBe(STATUS_MEMBER_COUNT);
				expect(members[0].display).toBe("\"active\"");
				expect(members[1].display).toBe("\"inactive\"");
				expect(members[2].display).toBe("\"pending\"");
				expect(members[0].properties.length).toBeGreaterThan(0);
			},
		);

		it(
			"expands each Shape union member with its own properties",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/shape-union.ts`,
					SHAPE_UNION_TEXT,
				);
				const shape: TypeAliasDeclaration = sourceFile.getTypeAlias("Shape")!;

				const members: TsInspectUnionMemberDescription[] = inspectUnionMembers({
					type: shape.getType(),
					contextNode: shape,
					rootDir: PROJECT_ROOT,
				});

				expect(members.length).toBe(SHAPE_MEMBER_COUNT);

				const circleMember: TsInspectUnionMemberDescription = members[0];
				expect(circleMember.display).toBe("{ kind: \"circle\"; radius: number; }");
				expect(circleMember.properties.length).toBe(SHAPE_MEMBER_PROPERTY_COUNT);
				expect(circleMember.properties[0].name).toBe("kind");
				expect(circleMember.properties[0].type).toEqual({
					text: "\"circle\"",
					truncated: false,
				});
				expect(circleMember.properties[1].name).toBe("radius");

				const squareMember: TsInspectUnionMemberDescription = members[1];
				expect(squareMember.display).toBe("{ kind: \"square\"; side: number; }");
				expect(squareMember.properties.length).toBe(SHAPE_MEMBER_PROPERTY_COUNT);
				expect(squareMember.properties[0].name).toBe("kind");
				expect(squareMember.properties[0].type).toEqual({
					text: "\"square\"",
					truncated: false,
				});
				expect(squareMember.properties[1].name).toBe("side");
			},
		);

		it(
			"matches the full DTO snapshot for the Shape union members",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/shape-union.ts`,
					SHAPE_UNION_TEXT,
				);
				const shape: TypeAliasDeclaration = sourceFile.getTypeAlias("Shape")!;

				const members: TsInspectUnionMemberDescription[] = inspectUnionMembers({
					type: shape.getType(),
					contextNode: shape,
					rootDir: PROJECT_ROOT,
				});

				expect(members).toMatchSnapshot();
			},
		);
	},
);

describe(
	"inspectProperties and inspectUnionMembers accept a shared type",
	(): void => {
		it(
			"inspects the same type with both inspectors",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/shape-union.ts`,
					SHAPE_UNION_TEXT,
				);
				const shape: TypeAliasDeclaration = sourceFile.getTypeAlias("Shape")!;
				const shapeType: Type = shape.getType();
				const shapeContext: TypeAliasDeclaration = shape;

				const properties: TsInspectPropertyDescription[] = inspectProperties({
					type: shapeType,
					contextNode: shapeContext,
					rootDir: PROJECT_ROOT,
				});

				const members: TsInspectUnionMemberDescription[] = inspectUnionMembers({
					type: shapeType,
					contextNode: shapeContext,
					rootDir: PROJECT_ROOT,
				});

				expect(properties.length).toBe(SHAPE_COMMON_PROPERTY_COUNT);
				expect(members.length).toBe(SHAPE_MEMBER_COUNT);
			},
		);
	},
);
