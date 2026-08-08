import {
	relative,
	sep,
} from "node:path";

import type {
	GetDeclarationInfoParams,
	TsInspectDeclarationInfo,
} from "@types-internal/definition-types.js";
import type {
	GetLocationFromPositionParams,
	GetNodeLocationParams,
	GetRepoRelativePathParams,
	GetRepoRelativeSourcePathParams,
} from "@types-internal/location-types.js";
import type {
	TsInspectLocation,
} from "@types-internal/query-types.js";

import type {
	SourceFile,
} from "ts-morph";

/**
 * Convert an absolute path into a repository-relative POSIX-style path.
 *
 * @param {GetRepoRelativePathParams} params - The absolute path and repository root.
 * @returns {string} The repository-relative path with POSIX separators.
 */
function getRepoRelativePath(
	params: GetRepoRelativePathParams,
): string {
	const {
		absolutePath,
		rootDir,
	}: GetRepoRelativePathParams = params;

	const relativePath: string = relative(
		rootDir,
		absolutePath,
	);

	const posixPath: string = relativePath.split(sep).join("/");

	return posixPath;
}

/**
 * Get the 1-based line and column of a position within a source file.
 *
 * @param {GetLocationFromPositionParams} params - The source file and the 0-based character position.
 * @returns {TsInspectLocation} The 1-based line and column location.
 */
function getLocationFromPosition(
	params: GetLocationFromPositionParams,
): TsInspectLocation {
	const {
		sourceFile,
		position,
	}: GetLocationFromPositionParams = params;

	const lineAndColumn: {
		line: number;
		column: number;
	} = sourceFile.getLineAndColumnAtPos(
		position,
	);

	const location: TsInspectLocation = {
		file: sourceFile.getFilePath(),
		line: lineAndColumn.line,
		column: lineAndColumn.column,
	};

	return location;
}

/**
 * Build a repository-relative location DTO for a node.
 *
 * @param {GetNodeLocationParams} params - The node and the repository root.
 * @returns {TsInspectLocation} The repository-relative 1-based location.
 */
function getNodeLocation(
	params: GetNodeLocationParams,
): TsInspectLocation {
	const {
		node,
		rootDir,
	}: GetNodeLocationParams = params;

	const sourceFile: SourceFile = node.getSourceFile();
	const startPosition: number = node.getStart();
	const location: TsInspectLocation = getLocationFromPosition(
		{
			sourceFile,
			position: startPosition,
		},
	);
	location.file = getRepoRelativePath(
		{
			absolutePath: location.file,
			rootDir,
		},
	);

	return location;
}

/**
 * Build a declaration-info DTO for a declaration node.
 *
 * @param {GetDeclarationInfoParams} params - The declaration node and the repository root.
 * @returns {TsInspectDeclarationInfo} Kind, repository-relative location, and external flag.
 */
function getDeclarationInfo(
	params: GetDeclarationInfoParams,
): TsInspectDeclarationInfo {
	const {
		declaration,
		rootDir,
	}: GetDeclarationInfoParams = params;

	const sourceFile: SourceFile = declaration.getSourceFile();
	const external: boolean = sourceFile.isInNodeModules();
	const location: TsInspectLocation = getNodeLocation(
		{
			node: declaration,
			rootDir,
		},
	);

	const declarationInfo: TsInspectDeclarationInfo = {
		kind: declaration.getKindName(),
		location,
		external,
	};

	return declarationInfo;
}

/**
 * Bound a source file's path to a repository-relative POSIX path.
 *
 * @param {GetRepoRelativeSourcePathParams} params - The source file and the repository root.
 * @returns {string} The repository-relative POSIX path.
 */
function getRepoRelativeSourcePath(
	params: GetRepoRelativeSourcePathParams,
): string {
	const {
		sourceFile,
		rootDir,
	}: GetRepoRelativeSourcePathParams = params;

	const filePath: string = sourceFile.getFilePath();
	const repoRelative: string = getRepoRelativePath(
		{
			absolutePath: filePath,
			rootDir,
		},
	);

	return repoRelative;
}

export {
	getRepoRelativePath,
	getLocationFromPosition,
	getNodeLocation,
	getDeclarationInfo,
	getRepoRelativeSourcePath,
};
