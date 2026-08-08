import {
	readFileSync,
} from "node:fs";

import {
	describe,
	expect,
	it,
} from "vitest";


import type {
	TsInspectParameterDescription,
} from "@types-internal/parameter-types";
import type {
	TsInspectPropertyDescription,
} from "@types-internal/property-types";

import {
	inspectFunctionParameters,
} from "@inspectors/inspect-parameters";

import {
	createTestProject,
} from "../../helpers/create-test-project";
import {
	resolveFixturePath,
} from "../../helpers/fixture-paths";

import type {
	FunctionDeclaration,
	Project,
	SourceFile,
} from "ts-morph";

const PROJECT_ROOT: string = process.cwd();

/** Expected 1-based line of the `host` property of the expanded `config` parameter. */
const CONFIGURE_HOST_LINE: number = 4;

/** Expected 1-based line of the `mode` property of the first `applyConfig` union member. */
const APPLY_CONFIG_MODE_LINE: number = 3;

/** Expected number of parameters of `getUserById` in the sample fixture. */
const GET_USER_BY_ID_PARAMETER_COUNT: number = 2;

/** Expected number of parameters of `asyncFetchData` in the sample fixture. */
const ASYNC_FETCH_DATA_PARAMETER_COUNT: number = 2;

/** Expected number of parameters of `optionalAndDefault` in the edge-cases fixture. */
const OPTIONAL_AND_DEFAULT_PARAMETER_COUNT: number = 3;

/** Expected number of direct properties of the expanded `config` parameter. */
const CONFIG_PROPERTY_COUNT: number = 3;

/** Expected number of properties of the union-of-objects `config` parameter. */
const UNION_CONFIG_PROPERTY_COUNT: number = 1;

/** Expected number of properties of the expanded `x` parameter of `overloadedFunc`. */
const OVERLOADED_X_PROPERTY_COUNT: number = 3;

/** Source text of a function with no parameters. */
const NO_PARAMS_TEXT: string = `
	export function noParams(): void {
	}
`;

/** Source text of a function with an object-like parameter expanded to depth one. */
const CONFIGURE_TEXT: string = `
	export function configure(
		config: {
			host: string;
			port: number;
			nested: {
				deep: boolean;
			};
		},
	): void {
	}
`;

/** Source text of a function with a union-of-objects parameter. */
const APPLY_CONFIG_TEXT: string = `
	export function applyConfig(config: {
		mode: "a";
		a: number;
	} | {
		mode: "b";
		b: string;
	}): void {
	}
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

/**
 * Parameters for creating an in-memory project with one inline source file.
 */
interface CreateInlineProjectParams {
	filePath: string;
	sourceText: string;
}

/**
 * Build an in-memory project with a single source file at the given path.
 *
 * @param {CreateInlineProjectParams} params - The file path and source text.
 * @returns {Project} The in-memory project containing the source file.
 */
function createInlineProject(
	params: CreateInlineProjectParams,
): Project {
	const {
		filePath,
		sourceText,
	}: CreateInlineProjectParams = params;
	const project: Project = createTestProject();
	project.createSourceFile(
		filePath,
		sourceText,
	);
	return project;
}

describe(
	"inspectFunctionParameters on functions without parameters",
	(): void => {
		it(
			"returns an empty array for a function with no parameters",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/no-params.ts`,
					NO_PARAMS_TEXT,
				);
				const noParams: FunctionDeclaration = sourceFile.getFunction("noParams")!;

				const parameters: TsInspectParameterDescription[] = inspectFunctionParameters({
					functionDeclaration: noParams,
					rootDir: PROJECT_ROOT,
				});

				expect(parameters).toEqual([]);
			},
		);
	},
);

describe(
	"inspectFunctionParameters on the getUserById parameters",
	(): void => {
		it(
			"describes the primitive id parameter without expansion",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const getUserById: FunctionDeclaration = sourceFile.getFunction("getUserById")!;

				const parameters: TsInspectParameterDescription[] = inspectFunctionParameters({
					functionDeclaration: getUserById,
					rootDir: PROJECT_ROOT,
				});

				expect(parameters.length).toBe(GET_USER_BY_ID_PARAMETER_COUNT);
				const idParameter: TsInspectParameterDescription = parameters[0];
				expect(idParameter.name).toBe("id");
				expect(idParameter.type).toEqual({
					text: "number",
					truncated: false,
				});
				expect(idParameter.optional).toBe(false);
				expect(idParameter.rest).toBe(false);
				expect(idParameter.hasInitializer).toBe(false);
				expect(idParameter.properties).toEqual([]);
			},
		);

		it(
			"describes the optional options parameter as a union without expansion",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const getUserById: FunctionDeclaration = sourceFile.getFunction("getUserById")!;

				const parameters: TsInspectParameterDescription[] = inspectFunctionParameters({
					functionDeclaration: getUserById,
					rootDir: PROJECT_ROOT,
				});

				const optionsParameter: TsInspectParameterDescription = parameters[1];
				expect(optionsParameter.name).toBe("options");
				expect(optionsParameter.type).toEqual({
					text: "{ includeProfile: boolean; } | undefined",
					truncated: false,
				});
				expect(optionsParameter.optional).toBe(true);
				expect(optionsParameter.rest).toBe(false);
				expect(optionsParameter.hasInitializer).toBe(false);
				expect(optionsParameter.properties).toEqual([]);
			},
		);
	},
);

describe(
	"inspectFunctionParameters on the asyncFetchData parameters",
	(): void => {
		it(
			"describes the url parameter without expansion",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const asyncFetchData: FunctionDeclaration = sourceFile.getFunction("asyncFetchData")!;

				const parameters: TsInspectParameterDescription[] = inspectFunctionParameters({
					functionDeclaration: asyncFetchData,
					rootDir: PROJECT_ROOT,
				});

				expect(parameters.length).toBe(ASYNC_FETCH_DATA_PARAMETER_COUNT);
				const urlParameter: TsInspectParameterDescription = parameters[0];
				expect(urlParameter.name).toBe("url");
				expect(urlParameter.type).toEqual({
					text: "string",
					truncated: false,
				});
				expect(urlParameter.optional).toBe(false);
				expect(urlParameter.rest).toBe(false);
				expect(urlParameter.properties).toEqual([]);
			},
		);

		it(
			"marks the rest parameter with rest and expanded array properties",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const asyncFetchData: FunctionDeclaration = sourceFile.getFunction("asyncFetchData")!;

				const parameters: TsInspectParameterDescription[] = inspectFunctionParameters({
					functionDeclaration: asyncFetchData,
					rootDir: PROJECT_ROOT,
				});

				const restParameter: TsInspectParameterDescription = parameters[1];
				expect(restParameter.name).toBe("rest");
				expect(restParameter.type).toEqual({
					text: "string[]",
					truncated: false,
				});
				expect(restParameter.optional).toBe(true);
				expect(restParameter.rest).toBe(true);
				expect(restParameter.hasInitializer).toBe(false);
				expect(restParameter.properties.length).toBeGreaterThan(0);
				const lengthProperty: TsInspectPropertyDescription = restParameter.properties[0];
				expect(lengthProperty.name).toBe("length");
				expect(lengthProperty.type).toEqual({
					text: "number",
					truncated: false,
				});
			},
		);
	},
);

describe(
	"inspectFunctionParameters on the restFunction parameter",
	(): void => {
		it(
			"marks the rest parameter and expands the array type",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const restFunction: FunctionDeclaration = sourceFile.getFunction("restFunction")!;

				const parameters: TsInspectParameterDescription[] = inspectFunctionParameters({
					functionDeclaration: restFunction,
					rootDir: PROJECT_ROOT,
				});

				expect(parameters.length).toBe(1);
				const argsParameter: TsInspectParameterDescription = parameters[0];
				expect(argsParameter.name).toBe("args");
				expect(argsParameter.type).toEqual({
					text: "number[]",
					truncated: false,
				});
				expect(argsParameter.optional).toBe(true);
				expect(argsParameter.rest).toBe(true);
				expect(argsParameter.hasInitializer).toBe(false);
				expect(argsParameter.properties.length).toBeGreaterThan(0);
				const lengthProperty: TsInspectPropertyDescription = argsParameter.properties[0];
				expect(lengthProperty.name).toBe("length");
				expect(lengthProperty.type).toEqual({
					text: "number",
					truncated: false,
				});
			},
		);
	},
);

describe(
	"inspectFunctionParameters on the required and optional parameters",
	(): void => {
		it(
			"describes the required parameter of optionalAndDefault",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const optionalAndDefault: FunctionDeclaration = sourceFile.getFunction("optionalAndDefault")!;

				const parameters: TsInspectParameterDescription[] = inspectFunctionParameters({
					functionDeclaration: optionalAndDefault,
					rootDir: PROJECT_ROOT,
				});

				expect(parameters.length).toBe(OPTIONAL_AND_DEFAULT_PARAMETER_COUNT);
				const requiredParameter: TsInspectParameterDescription = parameters[0];
				expect(requiredParameter.name).toBe("required");
				expect(requiredParameter.optional).toBe(false);
				expect(requiredParameter.hasInitializer).toBe(false);
				expect(requiredParameter.properties).toEqual([]);
			},
		);

		it(
			"describes the optional parameter of optionalAndDefault",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const optionalAndDefault: FunctionDeclaration = sourceFile.getFunction("optionalAndDefault")!;

				const parameters: TsInspectParameterDescription[] = inspectFunctionParameters({
					functionDeclaration: optionalAndDefault,
					rootDir: PROJECT_ROOT,
				});

				const optionalParameter: TsInspectParameterDescription = parameters[1];
				expect(optionalParameter.name).toBe("optional");
				expect(optionalParameter.type).toEqual({
					text: "number | undefined",
					truncated: false,
				});
				expect(optionalParameter.optional).toBe(true);
				expect(optionalParameter.hasInitializer).toBe(false);
				expect(optionalParameter.properties).toEqual([]);
			},
		);
	},
);

describe(
	"inspectFunctionParameters on the defaulted parameter",
	(): void => {
		it(
			"describes the defaulted parameter of optionalAndDefault with its initializer",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("edge-cases.ts"),
					EDGE_CASES_TEXT,
				);
				const optionalAndDefault: FunctionDeclaration = sourceFile.getFunction("optionalAndDefault")!;

				const parameters: TsInspectParameterDescription[] = inspectFunctionParameters({
					functionDeclaration: optionalAndDefault,
					rootDir: PROJECT_ROOT,
				});

				const defaultedParameter: TsInspectParameterDescription = parameters[2];
				expect(defaultedParameter.name).toBe("defaulted");
				expect(defaultedParameter.type).toEqual({
					text: "boolean",
					truncated: false,
				});
				expect(defaultedParameter.optional).toBe(true);
				expect(defaultedParameter.hasInitializer).toBe(true);
				expect(defaultedParameter.properties.length).toBeGreaterThan(0);
				const valueOfProperty: TsInspectPropertyDescription = defaultedParameter.properties[0];
				expect(valueOfProperty.name).toBe("valueOf");
			},
		);
	},
);

describe(
	"inspectFunctionParameters on an object-like parameter",
	(): void => {
		it(
			"expands the parameter to its direct properties only",
			(): void => {
				const project: Project = createInlineProject({
					filePath: `${PROJECT_ROOT}/src/configure.ts`,
					sourceText: CONFIGURE_TEXT,
				});
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/configure.ts`,
				);
				const configure: FunctionDeclaration = sourceFile.getFunction("configure")!;

				const parameters: TsInspectParameterDescription[] = inspectFunctionParameters({
					functionDeclaration: configure,
					rootDir: PROJECT_ROOT,
				});

				expect(parameters.length).toBe(1);
				const configParameter: TsInspectParameterDescription = parameters[0];
				expect(configParameter.name).toBe("config");
				expect(configParameter.type).toEqual({
					text: "{ host: string; port: number; nested: { deep: boolean; }; }",
					truncated: false,
				});
				expect(configParameter.optional).toBe(false);
				expect(configParameter.rest).toBe(false);
				expect(configParameter.hasInitializer).toBe(false);
				expect(configParameter.properties.length).toBe(CONFIG_PROPERTY_COUNT);

				const propertyNames: string[] = [];
				for (
					let propertyIndex: number = 0;
					propertyIndex < configParameter.properties.length;
					propertyIndex++
				) {
					const property: TsInspectPropertyDescription = configParameter.properties[propertyIndex];
					propertyNames.push(property.name);
				}
				expect(propertyNames).toEqual([
					"host",
					"port",
					"nested",
				]);

				const nestedProperty: TsInspectPropertyDescription = configParameter.properties[2];
				expect(nestedProperty.type).toEqual({
					text: "{ deep: boolean; }",
					truncated: false,
				});
			},
		);

		it(
			"reports the repository-relative location of an expanded property",
			(): void => {
				const project: Project = createInlineProject({
					filePath: `${PROJECT_ROOT}/src/configure.ts`,
					sourceText: CONFIGURE_TEXT,
				});
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/configure.ts`,
				);
				const configure: FunctionDeclaration = sourceFile.getFunction("configure")!;

				const parameters: TsInspectParameterDescription[] = inspectFunctionParameters({
					functionDeclaration: configure,
					rootDir: PROJECT_ROOT,
				});

				const hostProperty: TsInspectPropertyDescription = parameters[0].properties[0];
				expect(hostProperty.location).toEqual({
					file: "src/configure.ts",
					line: CONFIGURE_HOST_LINE,
					column: 4,
				});
			},
		);
	},
);

describe(
	"inspectFunctionParameters on a union-of-objects parameter",
	(): void => {
		it(
			"expands the parameter into the common properties only",
			(): void => {
				const project: Project = createInlineProject({
					filePath: `${PROJECT_ROOT}/src/apply-config.ts`,
					sourceText: APPLY_CONFIG_TEXT,
				});
				const sourceFile: SourceFile = project.getSourceFileOrThrow(
					`${PROJECT_ROOT}/src/apply-config.ts`,
				);
				const applyConfig: FunctionDeclaration = sourceFile.getFunction("applyConfig")!;

				const parameters: TsInspectParameterDescription[] = inspectFunctionParameters({
					functionDeclaration: applyConfig,
					rootDir: PROJECT_ROOT,
				});

				expect(parameters.length).toBe(1);
				const configParameter: TsInspectParameterDescription = parameters[0];
				expect(configParameter.name).toBe("config");
				expect(configParameter.type).toEqual({
					text: "{ mode: \"a\"; a: number; } | { mode: \"b\"; b: string; }",
					truncated: false,
				});
				expect(configParameter.properties.length).toBe(UNION_CONFIG_PROPERTY_COUNT);
				const modeProperty: TsInspectPropertyDescription = configParameter.properties[0];
				expect(modeProperty.name).toBe("mode");
				expect(modeProperty.type).toEqual({
					text: "\"a\"",
					truncated: false,
				});
				expect(modeProperty.location).toEqual({
					file: "src/apply-config.ts",
					line: APPLY_CONFIG_MODE_LINE,
					column: 3,
				});
			},
		);
	},
);

describe(
	"inspectFunctionParameters on the overloadedFunc implementation signature",
	(): void => {
		it(
			"expands the implementation union parameter into its common methods",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const overloadedFunc: FunctionDeclaration = sourceFile.getFunction("overloadedFunc")!;

				const parameters: TsInspectParameterDescription[] = inspectFunctionParameters({
					functionDeclaration: overloadedFunc,
					rootDir: PROJECT_ROOT,
				});

				expect(parameters.length).toBe(1);
				const xParameter: TsInspectParameterDescription = parameters[0];
				expect(xParameter.name).toBe("x");
				expect(xParameter.type).toEqual({
					text: "string | number",
					truncated: false,
				});
				expect(xParameter.optional).toBe(false);
				expect(xParameter.rest).toBe(false);
				expect(xParameter.hasInitializer).toBe(false);
				expect(xParameter.properties.length).toBe(OVERLOADED_X_PROPERTY_COUNT);

				const propertyNames: string[] = [];
				for (
					let propertyIndex: number = 0;
					propertyIndex < xParameter.properties.length;
					propertyIndex++
				) {
					const property: TsInspectPropertyDescription = xParameter.properties[propertyIndex];
					propertyNames.push(property.name);
				}
				expect(propertyNames).toEqual([
					"toString",
					"valueOf",
					"toLocaleString",
				]);
			},
		);
	},
);
