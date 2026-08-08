import type {
	TsInspectParsedLocation,
} from "@types-internal/query-types.js";

import type {
	Project,
	SourceFile,
} from "ts-morph";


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
