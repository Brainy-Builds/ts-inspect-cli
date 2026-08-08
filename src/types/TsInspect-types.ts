import type {
	Node,
	Project,
} from "ts-morph";

/**
 * The set of commands supported by the ts-inspect CLI.
 */
export type TsInspectCommand =
	| "params"
	| "return"
	| "properties"
	| "type"
	| "signature"
	| "definition"
	| "at"
	| "imports"
	| "exports";

/**
 * Bounded union of structured error codes emitted by the ts-inspect CLI.
 */
export type TsInspectErrorCode =
	| "INVALID_COMMAND"
	| "INVALID_ARGUMENT"
	| "INVALID_LOCATION"
	| "FILE_NOT_FOUND"
	| "SOURCE_FILE_NOT_FOUND"
	| "SYMBOL_NOT_FOUND"
	| "AMBIGUOUS_SYMBOL"
	| "TYPE_NOT_OBJECT_LIKE"
	| "SIGNATURE_NOT_FOUND"
	| "DECLARATION_NOT_FOUND"
	| "UNSUPPORTED_DECLARATION"
	| "PROJECT_INITIALIZATION_FAILED"
	| "INSPECTION_FAILED";

/**
 * The raw argument string as given by the agent on the CLI.
 * Either a bare symbol name, a `file:line:column` location, or a file path.
 */
export interface TsInspectQuery {
	symbol: string | undefined;
	location: string | undefined;
	file: string | undefined;
}

/**
 * Repository-relative source location. Line and column are 1-based.
 */
export interface TsInspectLocation {
	file: string;
	line: number;
	column: number;
}

/**
 * A parsed `file:line:column` query argument. Line and column are 1-based.
 */
export interface TsInspectParsedLocation {
	filePath: string;
	line: number;
	column: number;
}

/**
 * Metadata about a single declaration of a symbol.
 */
export interface TsInspectDeclarationInfo {
	kind: string;
	location: TsInspectLocation;
	external: boolean;
}

/**
 * A candidate declaration returned in an ambiguity error.
 */
export interface TsInspectSymbolCandidate extends TsInspectDeclarationInfo {
	name: string;
}

/**
 * Bounded text output. `truncated` is true when the text was cut at a config limit.
 */
export interface TsInspectTypeText {
	text: string;
	truncated: boolean;
}

/**
 * A property of an object-like type.
 */
export interface TsInspectPropertyDescription {
	name: string;
	type: TsInspectTypeText;
	optional: boolean;
	readonly: boolean;
	location: TsInspectLocation | undefined;
}

/**
 * A single function parameter, optionally expanded into object properties.
 */
export interface TsInspectParameterDescription {
	name: string;
	type: TsInspectTypeText;
	optional: boolean;
	rest: boolean;
	hasInitializer: boolean;
	properties: TsInspectPropertyDescription[];
}

/**
 * Semantic description of a resolved TypeScript type.
 */
export interface TsInspectTypeDescription {
	display: string;
	resolved: string;
	kind: string;
	union: boolean;
	intersection: boolean;
	alias: string | undefined;
	truncated: boolean;
}

/**
 * A parameter of a call or construct signature.
 */
export interface TsInspectSignatureParameterDescription {
	name: string;
	type: TsInspectTypeText;
	optional: boolean;
	rest: boolean;
}

/**
 * A single call or construct signature.
 */
export interface TsInspectSignatureDescription {
	typeParameters: string[];
	parameters: TsInspectSignatureParameterDescription[];
	returnType: TsInspectTypeText;
	location: TsInspectLocation | undefined;
}

/**
 * A named import specifier within an import declaration.
 */
export interface TsInspectNamedImportDescription {
	name: string;
	alias: string | undefined;
	typeOnly: boolean;
}

/**
 * A single import declaration of a source file.
 */
export interface TsInspectImportDescription {
	moduleSpecifier: string;
	external: boolean;
	defaultImport: string | undefined;
	namespaceImport: string | undefined;
	namedImports: TsInspectNamedImportDescription[];
	typeOnly: boolean;
	resolvedPath: string | undefined;
	usesAlias: boolean;
	inProject: boolean;
}

/**
 * Whether an exported symbol is a value, a type, or undeterminable.
 */
export type TsInspectExportValueOrType =
	| "value"
	| "type"
	| "unknown";

/**
 * A single exported symbol of a source file.
 */
export interface TsInspectExportDescription {
	name: string;
	kind: string;
	valueOrType: TsInspectExportValueOrType;
	location: TsInspectLocation | undefined;
	reexported: boolean;
	sourceModule: string | undefined;
}

/**
 * An enclosing function, method, or class for the `at` command.
 */
export interface TsInspectEnclosingDeclaration {
	kind: string;
	name: string | undefined;
	location: TsInspectLocation;
}

/**
 * A member of a union type, with its own distinct properties.
 */
export interface TsInspectUnionMemberDescription {
	display: string;
	properties: TsInspectPropertyDescription[];
}

/**
 * Result of the `params` command.
 */
export interface TsInspectParamsResult {
	symbol: string;
	kind: string;
	location: TsInspectLocation;
	parameters: TsInspectParameterDescription[];
}

/**
 * Result of the `return` command.
 */
export interface TsInspectReturnResult {
	symbol: string;
	kind: string;
	location: TsInspectLocation;
	returnType: TsInspectTypeText;
	async: boolean;
	promise: boolean;
	promisePayload: TsInspectTypeText | undefined;
}

/**
 * Result of the `properties` command.
 */
export interface TsInspectPropertiesResult {
	symbol: string;
	kind: string;
	resolvedType: TsInspectTypeDescription;
	properties: TsInspectPropertyDescription[];
	unionMembers: TsInspectUnionMemberDescription[] | undefined;
	intersectionMembers: TsInspectTypeText[] | undefined;
}

/**
 * Result of the `type` command.
 */
export interface TsInspectTypeResult {
	symbol: string | undefined;
	nodeKind: string | undefined;
	nodeText: TsInspectTypeText | undefined;
	location: TsInspectLocation | undefined;
	type: TsInspectTypeDescription;
}

/**
 * Result of the `signature` command.
 */
export interface TsInspectSignatureResult {
	symbol: string;
	kind: string;
	location: TsInspectLocation | undefined;
	callSignatures: TsInspectSignatureDescription[];
	constructSignatures: TsInspectSignatureDescription[];
}

/**
 * Result of the `definition` command.
 */
export interface TsInspectDefinitionResult {
	symbol: string;
	declarations: TsInspectDeclarationInfo[];
}

/**
 * Result of the `at` command - a bounded semantic snapshot of a source location.
 */
export interface TsInspectAtResult {
	file: string;
	line: number;
	column: number;
	nodeKind: string;
	nodeText: TsInspectTypeText;
	symbol: string | undefined;
	type: TsInspectTypeDescription | undefined;
	definitions: TsInspectDeclarationInfo[];
	callSignatures: TsInspectSignatureDescription[] | undefined;
	properties: TsInspectPropertyDescription[] | undefined;
	enclosingDeclaration: TsInspectEnclosingDeclaration | undefined;
}

/**
 * Result of the `imports` command.
 */
export interface TsInspectImportsResult {
	file: string;
	imports: TsInspectImportDescription[];
}

/**
 * Result of the `exports` command.
 */
export interface TsInspectExportsResult {
	file: string;
	exports: TsInspectExportDescription[];
	defaultExport: string | undefined;
}

/**
 * Discriminated union of all command results.
 */
export type TsInspectCommandResult =
	| TsInspectParamsResult
	| TsInspectReturnResult
	| TsInspectPropertiesResult
	| TsInspectTypeResult
	| TsInspectSignatureResult
	| TsInspectDefinitionResult
	| TsInspectAtResult
	| TsInspectImportsResult
	| TsInspectExportsResult;

/**
 * Structured error payload of a failed inspection.
 */
export interface TsInspectError {
	code: TsInspectErrorCode;
	message: string;
	candidates: TsInspectSymbolCandidate[] | undefined;
}

/**
 * Successful CLI envelope. `result` holds the per-command DTO.
 */
export interface TsInspectSuccessResult {
	ok: true;
	command: TsInspectCommand;
	query: TsInspectQuery;
	result: TsInspectCommandResult;
}

/**
 * Failed CLI envelope. `error` carries a stable code, a message, and optional candidates.
 */
export interface TsInspectErrorResult {
	ok: false;
	command: TsInspectCommand;
	query: TsInspectQuery;
	error: TsInspectError;
}

/**
 * Top-level CLI envelope emitted to stdout.
 */
export type TsInspectResult =
	| TsInspectSuccessResult
	| TsInspectErrorResult;

/**
 * Bounded options that parameterize inspection behavior.
 */
export interface TsInspectInspectionOptions {
	maxPropertyExpansionDepth: number;
	maxAncestorTraversalDepth: number;
	maxTextLength: number;
	maxTypeTextLength: number;
	maxAmbiguityCandidates: number;
}

/**
 * Parsed CLI arguments: a validated command plus its single positional argument.
 */
export interface TsInspectParsedArguments {
	command: TsInspectCommand;
	argument: string;
}

/**
 * Single-symbol resolution outcome.
 */
export interface TsInspectSymbolResolutionSingle {
	status: "single";
	declarations: Node[];
}

/**
 * No-symbol resolution outcome.
 */
export interface TsInspectSymbolResolutionEmpty {
	status: "empty";
}

/**
 * Ambiguous resolution outcome with candidate declarations.
 */
export interface TsInspectSymbolResolutionAmbiguous {
	status: "ambiguous";
	candidates: TsInspectSymbolCandidate[];
}

/**
 * Discriminated union of bare-name symbol resolution outcomes.
 */
export type TsInspectSymbolResolution =
	| TsInspectSymbolResolutionSingle
	| TsInspectSymbolResolutionEmpty
	| TsInspectSymbolResolutionAmbiguous;

/**
 * A loaded ts-morph project plus the repository root it was resolved from.
 */
export interface TsInspectProjectContext {
	project: Project;
	rootDir: string;
}

/**
 * Error raised by command modules to signal a query-level failure.
 * Carries the stable error code, a human-readable message, and optional
 * ambiguity candidates when the failure is an ambiguous symbol lookup.
 */
export class TsInspectCommandError extends Error {
	readonly code: TsInspectErrorCode;
	readonly candidates: TsInspectSymbolCandidate[] | undefined;

	constructor(
		params: TsInspectCommandErrorParams,
	) {
		const {
			code,
			message,
			candidates,
		}: TsInspectCommandErrorParams = params;
		super(message);
		this.name = "TsInspectCommandError";
		this.code = code;
		this.candidates = candidates;
	}
}

/**
 * Parameters for constructing a {@link TsInspectCommandError}.
 */
export interface TsInspectCommandErrorParams {
	code: TsInspectErrorCode;
	message: string;
	candidates?: TsInspectSymbolCandidate[];
}
