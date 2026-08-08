import type {
	Node,
	Project,
	SourceFile,
} from "ts-morph";

import type {
	TsInspectSymbolCandidate,
	TsInspectSymbolResolution,
} from "@/types/tools/TsInspect/TsInspect-types";

import {
	TS_INSPECT_MAX_AMBIGUITY_CANDIDATES,
} from "@/config/tools/TsInspect/TsInspect-config";

import {
	getDeclarationInfo,
	getRepoRelativeSourcePath,
} from "./ts-inspect-helpers";

/**
 * Collect every declaration node in a source file whose name matches.
 *
 * Covers functions, classes, interfaces, type aliases, variables, enums,
 * and exported declarations regardless of how they were declared.
 *
 * @param {SourceFile} sourceFile - The source file to search.
 * @param {string} name - The bare symbol name to match.
 * @returns {Node[]} All matching declarations in the file.
 */
function collectMatchingDeclarations(
	sourceFile: SourceFile,
	name: string,
): Node[] {
	const matches: Node[] = [];

	const functionDecl = sourceFile.getFunction(
		name,
	);
	if (
		functionDecl !== undefined
	) {
		matches.push(functionDecl);
	}

	const classDecl = sourceFile.getClass(
		name,
	);
	if (
		classDecl !== undefined
	) {
		matches.push(classDecl);
	}

	const interfaceDecl = sourceFile.getInterface(
		name,
	);
	if (
		interfaceDecl !== undefined
	) {
		matches.push(interfaceDecl);
	}

	const typeAliasDecl = sourceFile.getTypeAlias(
		name,
	);
	if (
		typeAliasDecl !== undefined
	) {
		matches.push(typeAliasDecl);
	}

	const variableDecl = sourceFile.getVariableDeclaration(
		name,
	);
	if (
		variableDecl !== undefined
	) {
		matches.push(variableDecl);
	}

	const enumDecl = sourceFile.getEnum(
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
 * @param {Node[]} declarations - The ambiguous declaration nodes.
 * @param {string} name - The queried symbol name.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectSymbolCandidate[]} The bounded candidate list.
 */
function buildCandidates(
	declarations: Node[],
	name: string,
	rootDir: string,
): TsInspectSymbolCandidate[] {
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
		const info = getDeclarationInfo(
			declaration,
			rootDir,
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
		return false;
	}

	return true;
}

/**
 * Resolve a bare symbol name across all project source files.
 *
 * Deterministic resolution strategy: gather every matching project
 * declaration, then return a single result only when exactly one exists.
 * Multiple matches produce an explicit ambiguity result with candidates;
 * zero matches produce an empty result. Never "first match wins".
 *
 * @param {Project} project - The loaded ts-morph project.
 * @param {string} name - The bare symbol name to resolve.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectSymbolResolution} Single, empty, or ambiguous resolution.
 */
function resolveTsInspectSymbol(
	project: Project,
	name: string,
	rootDir: string,
): TsInspectSymbolResolution {
	const allDeclarations: Node[] = [];

	const sourceFiles: SourceFile[] = project.getSourceFiles();

	for (
		let fileIndex: number = 0;
		fileIndex < sourceFiles.length;
		fileIndex++
	) {
		const sourceFile: SourceFile = sourceFiles[fileIndex];
		const filePath: string = getRepoRelativeSourcePath(
			sourceFile,
			rootDir,
		);

		const isInNodeModules: boolean = filePath.includes("node_modules");

		if (
			isInNodeModules === true
		) {
			continue;
		}

		const matches: Node[] = collectMatchingDeclarations(
			sourceFile,
			name,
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
		allDeclarations,
		name,
		rootDir,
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
