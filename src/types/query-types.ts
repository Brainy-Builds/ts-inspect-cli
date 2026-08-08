import type {
	Node,
	Project,
	SourceFile,
} from "ts-morph";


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
 * Bounded options that parameterize inspection behavior.
 */
export interface TsInspectInspectionOptions {
	maxPropertyExpansionDepth: number;
	maxAncestorTraversalDepth: number;
	maxTextLength: number;
	maxTypeTextLength: number;
	maxAmbiguityCandidates: number;
}
