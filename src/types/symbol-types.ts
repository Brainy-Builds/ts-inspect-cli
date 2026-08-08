import type {
	TsInspectDeclarationInfo,
} from "@types-internal/definition-types.js";

import type {
	Node,
	Project,
	SourceFile,
} from "ts-morph";


/**
 * A candidate declaration returned in an ambiguity error.
 */
export interface TsInspectSymbolCandidate extends TsInspectDeclarationInfo {
	name: string;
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
