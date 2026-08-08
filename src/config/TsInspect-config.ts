/**
 * Static behavioral configuration for the ts-inspect CLI.
 */

/** Name of the TypeScript config the CLI loads through ts-morph. */
export const TS_INSPECT_TSCONFIG_PATH: string = "tsconfig.json";

/** JSON indentation applied to the CLI's stdout envelope. */
export const TS_INSPECT_JSON_INDENTATION: number = 2;

/** Number of leading tokens in a raw Node argv array before the user-supplied ones. */
export const TS_INSPECT_PROCESS_ARGV_TOKEN_OFFSET: number = 2;

/** The supported CLI commands, in display order. */
export const TS_INSPECT_COMMANDS: string[] = [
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

/** Exit code emitted when a query succeeds. */
export const TS_INSPECT_EXIT_CODE_SUCCESS: number = 0;

/** Exit code emitted when a query fails (user error or internal error). */
export const TS_INSPECT_EXIT_CODE_FAILURE: number = 1;

/** Maximum characters of node text included in output before truncation. */
export const TS_INSPECT_MAX_TEXT_LENGTH: number = 500;

/** Maximum characters of resolved type text included in output before truncation. */
export const TS_INSPECT_MAX_TYPE_TEXT_LENGTH: number = 1000;

/** Maximum depth to expand object-like properties of a parameter. */
export const TS_INSPECT_MAX_PROPERTY_EXPANSION_DEPTH: number = 1;

/** Maximum number of ancestors to walk when selecting a meaningful node at a location. */
export const TS_INSPECT_MAX_ANCESTOR_TRAVERSAL: number = 5;

/** Maximum number of candidate declarations listed in an ambiguity error. */
export const TS_INSPECT_MAX_AMBIGUITY_CANDIDATES: number = 20;

/** Source extensions the CLI treats as loadable TypeScript files. */
export const TS_INSPECT_SUPPORTED_EXTENSIONS: string[] = [
	".ts",
	".tsx",
	".mts",
	".cts",
];

/** Node kinds that carry a name and are reasonable `at`-location targets. */
export const TS_INSPECT_MEANINGFUL_NODE_KINDS: string[] = [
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

/** Node kind that is never a useful `at` target. */
export const TS_INSPECT_TRIVIAL_NODE_KINDS: string[] = [
	"SyntaxList",
	"Token",
];
