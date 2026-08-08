import type {
	ImportDeclaration,
	ImportSpecifier,
	SourceFile,
} from "ts-morph";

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
 * Result of the `imports` command.
 */
export interface TsInspectImportsResult {
	file: string;
	imports: TsInspectImportDescription[];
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
