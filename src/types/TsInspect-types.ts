import type {
	ExportSpecifier,
	FunctionDeclaration,
	ImportDeclaration,
	ImportSpecifier,
	Node,
	ParameterDeclaration,
	Project,
	Signature,
	SourceFile,
	Symbol,
	Type,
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
 * Intermediate DTO describing a function's resolved return type.
 */
export interface TsInspectReturnInfo {
	display: TsInspectTypeText;
	resolved: TsInspectTypeText;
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
	symbol: string | undefined;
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
 * Intermediate DTO of the exports inspection, without the file field.
 */
export interface TsInspectExportsInfo {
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
 * Parameters for building a signature description.
 */
export interface BuildSignatureDescriptionParams {
	signature: Signature;
	contextNode: Node;
	rootDir: string;
}

/**
 * Parameters for inspecting call or construct signatures of a type.
 */
export interface InspectSignaturesParams {
	type: Type;
	contextNode: Node;
	rootDir: string;
}

/**
 * Parameters for building a property description.
 */
export interface BuildPropertyDescriptionParams {
	propertySymbol: Symbol;
	contextNode: Node;
	rootDir: string;
}

/**
 * Parameters for building the location of a property symbol.
 */
export interface BuildPropertyLocationParams {
	propertySymbol: Symbol;
	rootDir: string;
}

/**
 * Parameters for inspecting the properties of a type.
 */
export interface InspectPropertiesParams {
	type: Type;
	contextNode: Node;
	rootDir: string;
}

/**
 * Parameters for inspecting union members of a type.
 */
export interface InspectUnionMembersParams {
	type: Type;
	contextNode: Node;
	rootDir: string;
}

/**
 * Parameters for rendering a type as bounded text.
 */
export interface RenderTypeTextParams {
	type: Type;
	contextNode: Node;
}

/**
 * Parameters for getting a node's repository-relative location.
 */
export interface GetNodeLocationParams {
	node: Node;
	rootDir: string;
}

/**
 * Parameters for converting a position to a line and column location.
 */
export interface GetLocationFromPositionParams {
	sourceFile: SourceFile;
	position: number;
}

/**
 * Parameters for converting a source file's path to a repo-relative path.
 */
export interface GetRepoRelativeSourcePathParams {
	sourceFile: SourceFile;
	rootDir: string;
}

/**
 * Parameters for getting declaration info for a node.
 */
export interface GetDeclarationInfoParams {
	declaration: Node;
	rootDir: string;
}

/**
 * Parameters for converting an absolute path to a repo-relative path.
 */
export interface GetRepoRelativePathParams {
	absolutePath: string;
	rootDir: string;
}

/**
 * Parameters for bounding a text value.
 */
export interface BoundTextParams {
	text: string;
	maxLength: number;
}

/**
 * Parameters for getting the type text of a parameter declaration.
 */
export interface GetParameterTypeTextParams {
	parameter: ParameterDeclaration;
	contextNode: Node;
}

/**
 * Parameters for building a signature parameter description.
 */
export interface BuildSignatureParameterParams {
	parameter: ParameterDeclaration;
	contextNode: Node;
}

/**
 * Parameters for inspecting a function's parameters.
 */
export interface InspectFunctionParametersParams {
	functionDeclaration: FunctionDeclaration;
	rootDir: string;
}

/**
 * Parameters for building a parameter description.
 */
export interface BuildParameterDescriptionParams {
	parameter: ParameterDeclaration;
	rootDir: string;
}

/**
 * Parameters for inspecting the return type of a function.
 */
export interface InspectReturnTypeParams {
	functionDeclaration: FunctionDeclaration;
}

/**
 * Parameters for getting a promise payload type.
 */
export interface GetPromisePayloadParams {
	type: Type;
	functionDeclaration: FunctionDeclaration;
}

/**
 * Parameters for resolving a source file path.
 */
export interface ResolveFilePathParams {
	filePath: string;
	rootDir: string;
}

/**
 * Parameters for converting a 1-based location to a 0-based position.
 */
export interface PositionFromLineAndColumnParams {
	sourceFile: SourceFile;
	location: TsInspectParsedLocation;
}

/**
 * Parameters for loading a source file into the project.
 */
export interface LoadSourceFileParams {
	project: Project;
	absolutePath: string;
}

/**
 * Parameters for resolving a `file:line:column` argument to a node.
 */
export interface ResolveLocationParams {
	project: Project;
	argument: string;
	rootDir: string;
}

/**
 * Parameters for resolving a file path argument to a source file.
 */
export interface ResolveFileSourceParams {
	project: Project;
	argument: string;
	rootDir: string;
}

/**
 * Parameters for collecting matching declarations in a source file.
 */
export interface CollectMatchingDeclarationsParams {
	sourceFile: SourceFile;
	name: string;
}

/**
 * Parameters for building ambiguity candidates.
 */
export interface BuildCandidatesParams {
	declarations: Node[];
	name: string;
	rootDir: string;
}

/**
 * Parameters for resolving a bare symbol name.
 */
export interface ResolveTsInspectSymbolParams {
	project: Project;
	name: string;
	rootDir: string;
}

/**
 * Parameters for inspecting a location snapshot.
 */
export interface InspectLocationParams {
	node: Node;
	rootDir: string;
}

/**
 * Parameters for building a location snapshot type description.
 */
export interface BuildLocationTypeDescriptionParams {
	type: Type;
	node: Node;
}

/**
 * Parameters for building the definitions list of a node's symbol.
 */
export interface BuildLocationDefinitionsParams {
	symbol: Symbol;
	rootDir: string;
}

/**
 * Parameters for building the call-signature or properties snapshot.
 */
export interface BuildLocationSignaturesParams {
	type: Type;
	node: Node;
	rootDir: string;
}

/**
 * Parameters for building the full type snapshot of a location node.
 */
export interface BuildLocationSnapshotParams {
	node: Node;
	type: Type;
	rootDir: string;
}

/**
 * The type-derived portion of a location snapshot.
 */
export interface TsInspectLocationSnapshot {
	typeDescription: TsInspectTypeDescription;
	callSignatures: TsInspectSignatureDescription[] | undefined;
	properties: TsInspectPropertyDescription[] | undefined;
}

/**
 * Parameters for finding the enclosing declaration of a node.
 */
export interface FindEnclosingDeclarationParams {
	node: Node;
	rootDir: string;
}

/**
 * Parameters for building a type description.
 */
export interface BuildTypeDescriptionParams {
	type: Type;
	contextNode: Node;
}

/**
 * Parameters for building an export description.
 */
export interface BuildExportDescriptionParams {
	specifier: ExportSpecifier;
	fileText: string;
	rootDir: string;
}

/**
 * Parameters for building the location of an export specifier's target.
 */
export interface BuildSpecifierLocationParams {
	specifier: ExportSpecifier;
	rootDir: string;
}

/**
 * Parameters for collecting export specifiers matching a name.
 */
export interface CollectMatchingExportSpecifiersParams {
	sourceFile: SourceFile;
	exportName: string;
}

/**
 * Parameters for determining whether an export is a value or type.
 */
export interface DetermineValueOrTypeParams {
	exportName: string;
	fileText: string;
}

/**
 * Parameters for inspecting a source file's exports.
 */
export interface InspectExportsParams {
	sourceFile: SourceFile;
	rootDir: string;
}

/**
 * Parameters for building a named-import description.
 */
export interface BuildNamedImportDescriptionParams {
	specifier: ImportSpecifier;
}

/**
 * Parameters for building an import description.
 */
export interface BuildImportDescriptionParams {
	importDeclaration: ImportDeclaration;
	rootDir: string;
}

/**
 * Parameters for inspecting a source file's imports.
 */
export interface InspectImportsParams {
	sourceFile: SourceFile;
	rootDir: string;
}

/**
 * Parameters for inspecting a symbol's declarations.
 */
export interface InspectDefinitionsParams {
	symbol: Symbol;
	rootDir: string;
}

/**
 * Parameters for building the query DTO from a command argument.
 */
export interface BuildQueryParams {
	command: TsInspectCommand;
	argument: string;
}

/**
 * Parameters for resolving a bare symbol to a single declaration.
 */
export interface ResolveSingleSymbolParams {
	projectContext: TsInspectProjectContext;
	name: string;
}

/**
 * Parameters for running a symbol-mode command.
 */
export interface RunSymbolCommandParams {
	argument: string;
	projectContext: TsInspectProjectContext;
}

/**
 * Parameters for running a location-mode command.
 */
export interface RunLocationCommandParams {
	argument: string;
	projectContext: TsInspectProjectContext;
}

/**
 * Parameters for dispatching a parsed command to its inspection function.
 */
export interface DispatchCommandParams {
	parsed: TsInspectParsedArguments;
	projectContext: TsInspectProjectContext;
}

/**
 * Parameters for building the intersection member texts of a type.
 */
export interface BuildIntersectionMembersParams {
	type: Type;
	declaration: Node;
}

/**
 * Parameters for building the success envelope.
 */
export interface BuildSuccessEnvelopeParams {
	parsed: TsInspectParsedArguments;
	result: TsInspectCommandResult;
}

/**
 * Parameters for building the failure envelope.
 */
export interface BuildFailureEnvelopeParams {
	parsed: TsInspectParsedArguments;
	error: TsInspectCommandError;
	candidates: TsInspectSymbolCandidate[] | undefined;
}

/**
 * Parameters for building the fallback parsed arguments.
 */
export interface BuildFallbackParsedArgumentsParams {
	argv: string[];
}

/**
 * Parameters for building the failure result at the CLI boundary.
 */
export interface BuildFailureResultParams {
	caughtError: unknown;
	argv: string[];
	parsed: TsInspectParsedArguments | undefined;
}
/**
 * A node resolved from a `file:line:column` argument.
 */
export interface ResolvedLocation {
	node: Node;
	sourceFile: SourceFile;
	location: TsInspectParsedLocation;
}

/**
 * A source file resolved from a file-path argument.
 */
export interface ResolvedFileSource {
	sourceFile: SourceFile;
}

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
