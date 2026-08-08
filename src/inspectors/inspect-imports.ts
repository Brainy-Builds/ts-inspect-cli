import type {
	BuildImportDescriptionParams,
	BuildNamedImportDescriptionParams,
	InspectImportsParams,
	TsInspectImportDescription,
	TsInspectNamedImportDescription,
} from "@types-internal/TsInspect-types.js";

import {
	getRepoRelativeSourcePath,
} from "./ts-inspect-helpers.js";

import type {
	Identifier,
	ImportDeclaration,
	ImportSpecifier,
	SourceFile,
} from "ts-morph";

/**
 * Build a named-import description DTO from an import specifier.
 *
 * @param {BuildNamedImportDescriptionParams} params - The named import specifier.
 * @returns {TsInspectNamedImportDescription} The named-import description.
 */
function buildNamedImportDescription(
	params: BuildNamedImportDescriptionParams,
): TsInspectNamedImportDescription {
	const {
		specifier,
	}: BuildNamedImportDescriptionParams = params;

	const name: string = specifier.getName();
	const aliasNode: Identifier | undefined = specifier.getAliasNode();
	const alias: string | undefined = (
		aliasNode !== undefined
			? aliasNode.getText()
			: undefined
	);
	const typeOnly: boolean = specifier.isTypeOnly();

	const namedImportDescription: TsInspectNamedImportDescription = {
		name,
		alias,
		typeOnly,
	};

	return namedImportDescription;
}

/**
 * Build an import-description DTO from an import declaration.
 *
 * Determines external vs internal status from the resolved module specifier
 * source file (a semantic resolution, not string parsing). Also reports
 * whether the specifier uses a configured path alias.
 *
 * @param {BuildImportDescriptionParams} params - The import declaration and the repository root.
 * @returns {TsInspectImportDescription} The import description.
 */
function buildImportDescription(
	params: BuildImportDescriptionParams,
): TsInspectImportDescription {
	const {
		importDeclaration,
		rootDir,
	}: BuildImportDescriptionParams = params;

	const moduleSpecifier: string = importDeclaration.getModuleSpecifierValue();
	const resolvedSourceFile: SourceFile | undefined = importDeclaration.getModuleSpecifierSourceFile();

	let external: boolean;
	let resolvedPath: string | undefined;
	let inProject: boolean;

	if (
		resolvedSourceFile !== undefined
	) {
		resolvedPath = getRepoRelativeSourcePath(
			{
				sourceFile: resolvedSourceFile,
				rootDir,
			},
		);
		external = resolvedSourceFile.isInNodeModules();
		inProject = external === false;
	} else {
		resolvedPath = undefined;
		external = true;
		inProject = false;
	}

	const isRelative: boolean = importDeclaration.isModuleSpecifierRelative();
	const usesAlias: boolean = (
		isRelative === false
		&& inProject === true
	);

	const defaultImportNode: Identifier | undefined = importDeclaration.getDefaultImport();
	const defaultImport: string | undefined = (
		defaultImportNode !== undefined
			? defaultImportNode.getText()
			: undefined
	);

	const namespaceImportNode: Identifier | undefined = importDeclaration.getNamespaceImport();
	const namespaceImport: string | undefined = (
		namespaceImportNode !== undefined
			? namespaceImportNode.getText()
			: undefined
	);

	const namedImportNodes: ImportSpecifier[] = importDeclaration.getNamedImports();
	const namedImports: TsInspectNamedImportDescription[] = [];

	for (
		let index: number = 0;
		index < namedImportNodes.length;
		index++
	) {
		const specifier: ImportSpecifier = namedImportNodes[index];
		const description: TsInspectNamedImportDescription = buildNamedImportDescription(
			{
				specifier,
			},
		);
		namedImports.push(description);
	}

	const typeOnly: boolean = importDeclaration.isTypeOnly();

	const importDescription: TsInspectImportDescription = {
		moduleSpecifier,
		external,
		defaultImport,
		namespaceImport,
		namedImports,
		typeOnly,
		resolvedPath,
		usesAlias,
		inProject,
	};

	return importDescription;
}

/**
 * Inspect the direct import declarations of a source file.
 *
 * Only the file's own imports are reported; the dependency graph is not
 * traversed recursively.
 *
 * @param {InspectImportsParams} params - The source file to inspect and the repository root.
 * @returns {TsInspectImportDescription[]} The import descriptions.
 */
function inspectImports(
	params: InspectImportsParams,
): TsInspectImportDescription[] {
	const {
		sourceFile,
		rootDir,
	}: InspectImportsParams = params;

	const importDescriptions: TsInspectImportDescription[] = [];
	const importDeclarations: ImportDeclaration[] = sourceFile.getImportDeclarations();

	for (
		let index: number = 0;
		index < importDeclarations.length;
		index++
	) {
		const importDeclaration: ImportDeclaration = importDeclarations[index];
		const description: TsInspectImportDescription = buildImportDescription(
			{
				importDeclaration,
				rootDir,
			},
		);
		importDescriptions.push(description);
	}

	return importDescriptions;
}

export {
	inspectImports,
};
