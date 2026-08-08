import type {
	TsInspectDeclarationInfo,
} from "@types-internal/definition-types.js";
import type {
	BuildCandidatesParams,
	CollectMatchingDeclarationsParams,
	ResolveTsInspectSymbolParams,
	TsInspectSymbolCandidate,
	TsInspectSymbolResolution,
} from "@types-internal/symbol-types.js";

import {
	TS_INSPECT_MAX_AMBIGUITY_CANDIDATES,
} from "@config/TsInspect-config.js";

import {
	getDeclarationInfo,
	getRepoRelativeSourcePath,
} from "@helpers/node-location.js";

import type {
	ClassDeclaration,
	EnumDeclaration,
	FunctionDeclaration,
	InterfaceDeclaration,
	Node,
	SourceFile,
	TypeAliasDeclaration,
	VariableDeclaration,
} from "ts-morph";

/**
 * Collect every declaration node in a source file whose name matches.
 *
 * Covers functions, classes, interfaces, type aliases, variables, enums,
 * and exported declarations regardless of how they were declared.
 *
 * @param {CollectMatchingDeclarationsParams} params - The source file to search and the name to match.
 * @returns {Node[]} All matching declarations in the file.
 */
function collectMatchingDeclarations(
	params: CollectMatchingDeclarationsParams,
): Node[] {
	const {
		sourceFile,
		name,
	}: CollectMatchingDeclarationsParams = params;

	const matches: Node[] = [];

	const functionDecl: FunctionDeclaration | undefined = sourceFile.getFunction(
		name,
	);
	if (
		functionDecl !== undefined
	) {
		matches.push(functionDecl);
	}

	const classDecl: ClassDeclaration | undefined = sourceFile.getClass(
		name,
	);
	if (
		classDecl !== undefined
	) {
		matches.push(classDecl);
	}

	const interfaceDecl: InterfaceDeclaration | undefined = sourceFile.getInterface(
		name,
	);
	if (
		interfaceDecl !== undefined
	) {
		matches.push(interfaceDecl);
	}

	const typeAliasDecl: TypeAliasDeclaration | undefined = sourceFile.getTypeAlias(
		name,
	);
	if (
		typeAliasDecl !== undefined
	) {
		matches.push(typeAliasDecl);
	}

	const variableDecl: VariableDeclaration | undefined = sourceFile.getVariableDeclaration(
		name,
	);
	if (
		variableDecl !== undefined
	) {
		matches.push(variableDecl);
	}

	const enumDecl: EnumDeclaration | undefined = sourceFile.getEnum(
		name,
	);
	if (
		enumDecl !== undefined
	) {
		matches.push(enumDecl);
	}

	return matches;
}

/**
 * Build a bounded list of candidate declarations for an ambiguity error.
 *
 * @param {BuildCandidatesParams} params - The ambiguous declaration nodes, the queried name, and the repository root.
 * @returns {TsInspectSymbolCandidate[]} The bounded candidate list.
 */
function buildCandidates(
	params: BuildCandidatesParams,
): TsInspectSymbolCandidate[] {
	const {
		declarations,
		name,
		rootDir,
	}: BuildCandidatesParams = params;

	const candidates: TsInspectSymbolCandidate[] = [];

	const maxCount: number = Math.min(
		declarations.length,
		TS_INSPECT_MAX_AMBIGUITY_CANDIDATES,
	);

	for (
		let index: number = 0;
		index < maxCount;
		index++
	) {
		const declaration: Node = declarations[index];
		const info: TsInspectDeclarationInfo = getDeclarationInfo(
			{
				declaration,
				rootDir,
			},
		);

		const candidate: TsInspectSymbolCandidate = {
			name,
			kind: info.kind,
			location: info.location,
			external: info.external,
		};

		candidates.push(candidate);
	}

	return candidates;
}

/**
 * Whether a declaration node belongs to project source rather than
 * `node_modules` or a library type.
 *
 * @param {Node} declaration - The declaration node to test.
 * @returns {boolean} True when the declaration lives outside `node_modules`.
 */
function isProjectDeclaration(
	declaration: Node,
): boolean {
	const sourceFile: SourceFile = declaration.getSourceFile();
	const inNodeModules: boolean = sourceFile.isInNodeModules();

	if (
		inNodeModules === true
	) {
		const isNotProjectDeclaration: boolean = false;
		return isNotProjectDeclaration;
	}

	const isProjectDeclarationResult: boolean = true;
	return isProjectDeclarationResult;
}

/**
 * Collect every project declaration matching a name across all source files.
 *
 * @param {ResolveTsInspectSymbolParams} params - The project, the bare name, and the repository root.
 * @returns {Node[]} All project declarations matching the name.
 */
function collectProjectDeclarations(
	params: ResolveTsInspectSymbolParams,
): Node[] {
	const {
		project,
		name,
		rootDir,
	}: ResolveTsInspectSymbolParams = params;

	const allDeclarations: Node[] = [];
	const sourceFiles: SourceFile[] = project.getSourceFiles();

	for (
		let fileIndex: number = 0;
		fileIndex < sourceFiles.length;
		fileIndex++
	) {
		const sourceFile: SourceFile = sourceFiles[fileIndex];
		const filePath: string = getRepoRelativeSourcePath(
			{
				sourceFile,
				rootDir,
			},
		);

		const isInNodeModules: boolean = filePath.includes("node_modules");

		if (
			isInNodeModules === true
		) {
			continue;
		}

		const matches: Node[] = collectMatchingDeclarations(
			{
				sourceFile,
				name,
			},
		);

		for (
			let matchIndex: number = 0;
			matchIndex < matches.length;
			matchIndex++
		) {
			const match: Node = matches[matchIndex];

			if (
				isProjectDeclaration(
					match,
				) === true
			) {
				allDeclarations.push(match);
			}
		}
	}

	return allDeclarations;
}

/**
 * Resolve a bare symbol name across all project source files.
 *
 * Deterministic resolution strategy: gather every matching project
 * declaration, then return a single result only when exactly one exists.
 * Multiple matches produce an explicit ambiguity result with candidates;
 * zero matches produce an empty result. Never "first match wins".
 *
 * @param {ResolveTsInspectSymbolParams} params - The project, the bare name, and the repository root.
 * @returns {TsInspectSymbolResolution} Single, empty, or ambiguous resolution.
 */
function resolveTsInspectSymbol(
	params: ResolveTsInspectSymbolParams,
): TsInspectSymbolResolution {
	const {
		name,
		rootDir,
	}: ResolveTsInspectSymbolParams = params;

	const allDeclarations: Node[] = collectProjectDeclarations(
		params,
	);

	if (
		allDeclarations.length === 0
	) {
		const emptyResolution: TsInspectSymbolResolution = {
			status: "empty",
		};

		return emptyResolution;
	}

	if (
		allDeclarations.length === 1
	) {
		const singleResolution: TsInspectSymbolResolution = {
			status: "single",
			declarations: allDeclarations,
		};

		return singleResolution;
	}

	const candidates: TsInspectSymbolCandidate[] = buildCandidates(
		{
			declarations: allDeclarations,
			name,
			rootDir,
		},
	);

	const ambiguousResolution: TsInspectSymbolResolution = {
		status: "ambiguous",
		candidates,
	};

	return ambiguousResolution;
}

export {
	resolveTsInspectSymbol,
};
