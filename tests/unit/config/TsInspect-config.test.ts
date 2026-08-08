import {
	describe,
	expect,
	it,
} from "vitest";

import {
	TS_INSPECT_COMMANDS,
	TS_INSPECT_EXIT_CODE_FAILURE,
	TS_INSPECT_EXIT_CODE_SUCCESS,
	TS_INSPECT_JSON_INDENTATION,
	TS_INSPECT_MAX_AMBIGUITY_CANDIDATES,
	TS_INSPECT_MAX_ANCESTOR_TRAVERSAL,
	TS_INSPECT_MAX_PROPERTY_EXPANSION_DEPTH,
	TS_INSPECT_MAX_TEXT_LENGTH,
	TS_INSPECT_MAX_TYPE_TEXT_LENGTH,
	TS_INSPECT_MEANINGFUL_NODE_KINDS,
	TS_INSPECT_PROCESS_ARGV_TOKEN_OFFSET,
	TS_INSPECT_SUPPORTED_EXTENSIONS,
	TS_INSPECT_TRIVIAL_NODE_KINDS,
	TS_INSPECT_TSCONFIG_PATH,
} from "@config/TsInspect-config";

const EXPECTED_JSON_INDENTATION: number = 2;
const EXPECTED_ARGV_TOKEN_OFFSET: number = 2;
const EXPECTED_SUCCESS_EXIT_CODE: number = 0;
const EXPECTED_FAILURE_EXIT_CODE: number = 1;
const EXPECTED_MAX_TEXT_LENGTH: number = 500;
const EXPECTED_MAX_TYPE_TEXT_LENGTH: number = 1000;
const EXPECTED_MAX_PROPERTY_EXPANSION_DEPTH: number = 1;
const EXPECTED_MAX_ANCESTOR_TRAVERSAL: number = 5;
const EXPECTED_MAX_AMBIGUITY_CANDIDATES: number = 20;

const EXPECTED_COMMANDS: string[] = [
	"params",
	"return",
	"properties",
	"type",
	"signature",
	"definition",
	"at",
	"imports",
	"exports",
];

const EXPECTED_SUPPORTED_EXTENSIONS: string[] = [
	".ts",
	".tsx",
	".mts",
	".cts",
];

const EXPECTED_MEANINGFUL_NODE_KINDS: string[] = [
	"Identifier",
	"PropertyAccessExpression",
	"CallExpression",
	"Parameter",
	"VariableDeclaration",
	"FunctionDeclaration",
	"ClassDeclaration",
	"InterfaceDeclaration",
	"TypeAliasDeclaration",
	"TypeReference",
	"ImportSpecifier",
	"ExportSpecifier",
	"MethodDeclaration",
	"PropertySignature",
	"PropertyDeclaration",
	"NewExpression",
	"JsxElement",
	"JsxSelfClosingElement",
	"JsxOpeningElement",
	"JsxIdentifier",
	"SourceFile",
];

const EXPECTED_TRIVIAL_NODE_KINDS: string[] = [
	"SyntaxList",
	"Token",
];

describe(
	"string and process constants",
	(): void => {
		it(
			"exposes the tsconfig path constant as a string",
			(): void => {
				expect(TS_INSPECT_TSCONFIG_PATH).toBe("tsconfig.json");
				expect(typeof TS_INSPECT_TSCONFIG_PATH).toBe("string");
			},
		);

		it(
			"exposes the JSON indentation constant as the number 2",
			(): void => {
				expect(TS_INSPECT_JSON_INDENTATION).toBe(EXPECTED_JSON_INDENTATION);
				expect(typeof TS_INSPECT_JSON_INDENTATION).toBe("number");
			},
		);

		it(
			"exposes the process argv token offset as the number 2",
			(): void => {
				expect(TS_INSPECT_PROCESS_ARGV_TOKEN_OFFSET).toBe(EXPECTED_ARGV_TOKEN_OFFSET);
				expect(typeof TS_INSPECT_PROCESS_ARGV_TOKEN_OFFSET).toBe("number");
			},
		);

		it(
			"exposes the success exit code as 0",
			(): void => {
				expect(TS_INSPECT_EXIT_CODE_SUCCESS).toBe(EXPECTED_SUCCESS_EXIT_CODE);
				expect(typeof TS_INSPECT_EXIT_CODE_SUCCESS).toBe("number");
			},
		);

		it(
			"exposes the failure exit code as 1",
			(): void => {
				expect(TS_INSPECT_EXIT_CODE_FAILURE).toBe(EXPECTED_FAILURE_EXIT_CODE);
				expect(typeof TS_INSPECT_EXIT_CODE_FAILURE).toBe("number");
			},
		);
	},
);

describe(
	"text length and expansion limit constants",
	(): void => {
		it(
			"exposes the node text limit as the number 500",
			(): void => {
				expect(TS_INSPECT_MAX_TEXT_LENGTH).toBe(EXPECTED_MAX_TEXT_LENGTH);
				expect(typeof TS_INSPECT_MAX_TEXT_LENGTH).toBe("number");
			},
		);

		it(
			"exposes the type text limit as the number 1000",
			(): void => {
				expect(TS_INSPECT_MAX_TYPE_TEXT_LENGTH).toBe(EXPECTED_MAX_TYPE_TEXT_LENGTH);
				expect(typeof TS_INSPECT_MAX_TYPE_TEXT_LENGTH).toBe("number");
			},
		);

		it(
			"exposes the property expansion depth as the number 1",
			(): void => {
				expect(TS_INSPECT_MAX_PROPERTY_EXPANSION_DEPTH).toBe(EXPECTED_MAX_PROPERTY_EXPANSION_DEPTH);
				expect(typeof TS_INSPECT_MAX_PROPERTY_EXPANSION_DEPTH).toBe("number");
			},
		);

		it(
			"exposes the ancestor traversal limit as the number 5",
			(): void => {
				expect(TS_INSPECT_MAX_ANCESTOR_TRAVERSAL).toBe(EXPECTED_MAX_ANCESTOR_TRAVERSAL);
				expect(typeof TS_INSPECT_MAX_ANCESTOR_TRAVERSAL).toBe("number");
			},
		);

		it(
			"exposes the ambiguity candidate limit as the number 20",
			(): void => {
				expect(TS_INSPECT_MAX_AMBIGUITY_CANDIDATES).toBe(EXPECTED_MAX_AMBIGUITY_CANDIDATES);
				expect(typeof TS_INSPECT_MAX_AMBIGUITY_CANDIDATES).toBe("number");
			},
		);
	},
);

describe(
	"list constants",
	(): void => {
		it(
			"lists the supported commands in display order",
			(): void => {
				expect(Array.isArray(TS_INSPECT_COMMANDS)).toBe(true);
				expect(TS_INSPECT_COMMANDS).toEqual(EXPECTED_COMMANDS);
			},
		);

		it(
			"lists the supported TypeScript extensions",
			(): void => {
				expect(Array.isArray(TS_INSPECT_SUPPORTED_EXTENSIONS)).toBe(true);
				expect(TS_INSPECT_SUPPORTED_EXTENSIONS).toEqual(EXPECTED_SUPPORTED_EXTENSIONS);
			},
		);

		it(
			"lists the meaningful node kinds that are at-location targets",
			(): void => {
				expect(Array.isArray(TS_INSPECT_MEANINGFUL_NODE_KINDS)).toBe(true);
				expect(TS_INSPECT_MEANINGFUL_NODE_KINDS).toEqual(EXPECTED_MEANINGFUL_NODE_KINDS);
			},
		);

		it(
			"lists the trivial node kinds that are never at-location targets",
			(): void => {
				expect(Array.isArray(TS_INSPECT_TRIVIAL_NODE_KINDS)).toBe(true);
				expect(TS_INSPECT_TRIVIAL_NODE_KINDS).toEqual(EXPECTED_TRIVIAL_NODE_KINDS);
			},
		);
	},
);
