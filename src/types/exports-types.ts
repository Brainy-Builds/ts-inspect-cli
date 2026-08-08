import type {
	TsInspectLocation,
} from "@types-internal/query-types.js";

import type {
	ExportSpecifier,
	SourceFile,
} from "ts-morph";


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
