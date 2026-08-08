import {
	relative,
	sep,
} from "node:path";

import type {
	Node,
	SourceFile,
	Type,
} from "ts-morph";

import type {
	TsInspectDeclarationInfo,
	TsInspectLocation,
	TsInspectTypeText,
} from "@/types/tools/TsInspect/TsInspect-types";

import {
	TS_INSPECT_MAX_TEXT_LENGTH,
	TS_INSPECT_MAX_TYPE_TEXT_LENGTH,
} from "@/config/tools/TsInspect/TsInspect-config";

/**
 * Convert an absolute path into a repository-relative POSIX-style path.
 *
 * @param {string} absolutePath - The absolute file path to normalize.
 * @param {string} rootDir - The repository root directory (absolute).
 * @returns {string} The repository-relative path with POSIX separators.
 */
function getRepoRelativePath(
	absolutePath: string,
	rootDir: string,
): string {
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
 * @param {SourceFile} sourceFile - The source file containing the position.
 * @param {number} position - The 0-based character position.
 * @returns {TsInspectLocation} The 1-based line and column location.
 */
function getLocationFromPosition(
	sourceFile: SourceFile,
	position: number,
): TsInspectLocation {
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
 * @param {Node} node - The node whose start location is captured.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectLocation} The repository-relative 1-based location.
 */
function getNodeLocation(
	node: Node,
	rootDir: string,
): TsInspectLocation {
	const sourceFile: SourceFile = node.getSourceFile();
	const startPosition: number = node.getStart();
	const location: TsInspectLocation = getLocationFromPosition(
		sourceFile,
		startPosition,
	);
	location.file = getRepoRelativePath(
		location.file,
		rootDir,
	);

	return location;
}

/**
 * Build a declaration-info DTO for a declaration node.
 *
 * @param {Node} declaration - The declaration node.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectDeclarationInfo} Kind, repository-relative location, and external flag.
 */
function getDeclarationInfo(
	declaration: Node,
	rootDir: string,
): TsInspectDeclarationInfo {
	const sourceFile: SourceFile = declaration.getSourceFile();
	const external: boolean = sourceFile.isInNodeModules();
	const location: TsInspectLocation = getNodeLocation(
		declaration,
		rootDir,
	);

	const declarationInfo: TsInspectDeclarationInfo = {
		kind: declaration.getKindName(),
		location,
		external,
	};

	return declarationInfo;
}

/**
 * Bound a text value to a maximum length, reporting whether truncation occurred.
 *
 * @param {string} text - The text to bound.
 * @param {number} maxLength - The maximum number of characters to keep.
 * @returns {TsInspectTypeText} The bounded text plus a truncation flag.
 */
function boundText(
	text: string,
	maxLength: number,
): TsInspectTypeText {
	const isTooLong: boolean = text.length > maxLength;

	let bounded: string = text;
	if (
		isTooLong === true
	) {
		bounded = `${text.slice(0, maxLength)}…`;
	}

	const result: TsInspectTypeText = {
		text: bounded,
		truncated: isTooLong,
	};

	return result;
}

/**
 * Bound a text value using the default node-text limit.
 *
 * @param {string} text - The text to bound.
 * @returns {TsInspectTypeText} The bounded text plus a truncation flag.
 */
function boundNodeText(
	text: string,
): TsInspectTypeText {
	return boundText(
		text,
		TS_INSPECT_MAX_TEXT_LENGTH,
	);
}

/**
 * Bound a type-text value using the default type-text limit.
 *
 * @param {string} text - The type text to bound.
 * @returns {TsInspectTypeText} The bounded type text plus a truncation flag.
 */
function boundTypeText(
	text: string,
): TsInspectTypeText {
	return boundText(
		text,
		TS_INSPECT_MAX_TYPE_TEXT_LENGTH,
	);
}

/**
 * Render a semantic `Type` as bounded text using the node's own context so
 * names resolve correctly.
 *
 * @param {Type} type - The semantic type to render.
 * @param {Node} contextNode - The node that owns the type (qualification context).
 * @returns {TsInspectTypeText} The bounded type text plus a truncation flag.
 */
function renderTypeText(
	type: Type,
	contextNode: Node,
): TsInspectTypeText {
	const text: string = type.getText(
		contextNode,
	);
	const bounded: TsInspectTypeText = boundTypeText(
		text,
	);

	return bounded;
}

/**
 * Describe the semantic kind of a type using its `is*` predicate flags.
 *
 * @param {Type} type - The type to classify.
 * @returns {string} A stable kind label such as "object", "union", "string".
 */
function describeTypeKind(
	type: Type,
): string {
	if (
		type.isUnion() === true
	) {
		return "union";
	}

	if (
		type.isIntersection() === true
	) {
		return "intersection";
	}

	if (
		type.isObject() === true
	) {
		return "object";
	}

	if (
		type.isInterface() === true
	) {
		return "interface";
	}

	if (
		type.isClass() === true
	) {
		return "class";
	}

	if (
		type.isEnum() === true
	) {
		return "enum";
	}

	if (
		type.isTuple() === true
	) {
		return "tuple";
	}

	if (
		type.isArray() === true
	) {
		return "array";
	}

	if (
		type.isLiteral() === true
	) {
		return "literal";
	}

	if (
		type.isBoolean() === true
	) {
		return "boolean";
	}

	if (
		type.isString() === true
	) {
		return "string";
	}

	if (
		type.isNumber() === true
	) {
		return "number";
	}

	if (
		type.isBigInt() === true
	) {
		return "bigint";
	}

	if (
		type.isUndefined() === true
	) {
		return "undefined";
	}

	if (
		type.isNull() === true
	) {
		return "null";
	}

	if (
		type.isVoid() === true
	) {
		return "void";
	}

	if (
		type.isNever() === true
	) {
		return "never";
	}

	if (
		type.isUnknown() === true
	) {
		return "unknown";
	}

	if (
		type.isAny() === true
	) {
		return "any";
	}

	if (
		type.isTypeParameter() === true
	) {
		return "typeParameter";
	}

	if (
		type.isTemplateLiteral() === true
	) {
		return "templateLiteral";
	}

	if (
		type.isAnonymous() === true
	) {
		return "anonymous";
	}

	return "other";
}

/**
 * Get the alias name of a type if it resolves through a type alias.
 *
 * @param {Type} type - The type to inspect.
 * @returns {string | undefined} The alias symbol name, or undefined when not aliased.
 */
function getTypeAliasName(
	type: Type,
): string | undefined {
	const aliasSymbol = type.getAliasSymbol();

	if (
		aliasSymbol === undefined
	) {
		return undefined;
	}

	const aliasName: string = aliasSymbol.getName();
	return aliasName;
}

/**
 * Bound a source file's path to a repository-relative POSIX path.
 *
 * @param {SourceFile} sourceFile - The source file whose path is normalized.
 * @param {string} rootDir - The repository root directory.
 * @returns {string} The repository-relative POSIX path.
 */
function getRepoRelativeSourcePath(
	sourceFile: SourceFile,
	rootDir: string,
): string {
	const filePath: string = sourceFile.getFilePath();
	const repoRelative: string = getRepoRelativePath(
		filePath,
		rootDir,
	);

	return repoRelative;
}

export {
	boundNodeText,
	boundTypeText,
	describeTypeKind,
	getDeclarationInfo,
	getNodeLocation,
	getRepoRelativePath,
	getRepoRelativeSourcePath,
	getTypeAliasName,
	renderTypeText,
};
