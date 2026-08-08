
import type {
	TsInspectDeclarationInfo,
} from "@types-internal/definition-types.js";
import type {
	TsInspectPropertyDescription,
} from "@types-internal/property-types.js";
import type {
	TsInspectLocation,
} from "@types-internal/query-types.js";
import type {
	TsInspectSignatureDescription,
} from "@types-internal/signature-types.js";
import type {
	TsInspectTypeDescription,
	TsInspectTypeText,
} from "@types-internal/type-description-types.js";

import type {
	Node,
	SourceFile,
	Symbol,
	Type,
} from "ts-morph";

/**
 * An enclosing function, method, or class for the `at` command.
 */
export interface TsInspectEnclosingDeclaration {
	kind: string;
	name: string | undefined;
	location: TsInspectLocation;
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
 * The type-derived portion of a location snapshot.
 */
export interface TsInspectLocationSnapshot {
	typeDescription: TsInspectTypeDescription;
	callSignatures: TsInspectSignatureDescription[] | undefined;
	properties: TsInspectPropertyDescription[] | undefined;
}

/**
 * Parameters for inspecting a location snapshot.
 */
export interface InspectLocationParams {
	node: Node;
	rootDir: string;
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
 * Parameters for finding the enclosing declaration of a node.
 */
export interface FindEnclosingDeclarationParams {
	node: Node;
	rootDir: string;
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
 * Parameters for converting an absolute path to a repo-relative path.
 */
export interface GetRepoRelativePathParams {
	absolutePath: string;
	rootDir: string;
}
