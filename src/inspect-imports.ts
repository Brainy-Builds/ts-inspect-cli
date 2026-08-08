import type {
	ImportDeclaration,
	ImportSpecifier,
	SourceFile,
} from "ts-morph";

import type {
	TsInspectImportDescription,
	TsInspectNamedImportDescription,
} from "@/types/tools/TsInspect/TsInspect-types";

import {
	getRepoRelativeSourcePath,
} from "./ts-inspect-helpers";

/**
 * Build a named-import description DTO from an import specifier.
 *
 * @param {ImportSpecifier} specifier - The named import specifier.
 * @returns {TsInspectNamedImportDescription} The named-import description.
 */
function buildNamedImportDescription(
	specifier: ImportSpecifier,
): TsInspectNamedImportDescription {
	const name: string = specifier.getName();
	const aliasNode = specifier.getAliasNode();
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
 * @param {ImportDeclaration} importDeclaration - The import declaration.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectImportDescription} The import description.
 */
function buildImportDescription(
	importDeclaration: ImportDeclaration,
	rootDir: string,
): TsInspectImportDescription {
	const moduleSpecifier: string = importDeclaration.getModuleSpecifierValue();
	const resolvedSourceFile: SourceFile | undefined = importDeclaration.getModuleSpecifierSourceFile();

	let external: boolean;
	let resolvedPath: string | undefined;
	let inProject: boolean;
	let usesAlias: boolean;

	if (
		resolvedSourceFile !== undefined
	) {
		resolvedPath = getRepoRelativeSourcePath(
			resolvedSourceFile,
			rootDir,
		);
		external = resolvedSourceFile.isInNodeModules();
		inProject = external === false;
	} else {
		resolvedPath = undefined;
		external = true;
		inProject = false;
	}

	const isRelative: boolean = importDeclaration.isModuleSpecifierRelative();
	usesAlias = (
		isRelative === false
		&& inProject === true
	);

	const defaultImportNode = importDeclaration.getDefaultImport();
	const defaultImport: string | undefined = (
		defaultImportNode !== undefined
			? defaultImportNode.getText()
			: undefined
	);

	const namespaceImportNode = importDeclaration.getNamespaceImport();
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
			specifier,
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
 * @param {SourceFile} sourceFile - The source file to inspect.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectImportDescription[]} The import descriptions.
 */
function inspectImports(
	sourceFile: SourceFile,
	rootDir: string,
): TsInspectImportDescription[] {
	const importDescriptions: TsInspectImportDescription[] = [];
	const importDeclarations: ImportDeclaration[] = sourceFile.getImportDeclarations();

	for (
		let index: number = 0;
		index < importDeclarations.length;
		index++
	) {
		const importDeclaration: ImportDeclaration = importDeclarations[index];
		const description: TsInspectImportDescription = buildImportDescription(
			importDeclaration,
			rootDir,
		);
		importDescriptions.push(description);
	}

	return importDescriptions;
}

export {
	inspectImports,
};
