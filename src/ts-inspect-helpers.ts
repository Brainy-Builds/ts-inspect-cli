import {
	relative,
	sep,
} from "node:path";

import type {
	BoundTextParams,
	GetDeclarationInfoParams,
	GetLocationFromPositionParams,
	GetNodeLocationParams,
	GetRepoRelativePathParams,
	GetRepoRelativeSourcePathParams,
	RenderTypeTextParams,
	TsInspectDeclarationInfo,
	TsInspectLocation,
	TsInspectTypeText,
} from "@types-internal/TsInspect-types.js";

import {
	TS_INSPECT_MAX_TEXT_LENGTH,
	TS_INSPECT_MAX_TYPE_TEXT_LENGTH,
} from "@config/TsInspect-config.js";

import type {
	SourceFile,
	Symbol,
	Type,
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
 * Bound a text value to a maximum length, reporting whether truncation occurred.
 *
 * @param {BoundTextParams} params - The text and the maximum length to keep.
 * @returns {TsInspectTypeText} The bounded text plus a truncation flag.
 */
function boundText(
	params: BoundTextParams,
): TsInspectTypeText {
	const {
		text,
		maxLength,
	}: BoundTextParams = params;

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
	const bounded: TsInspectTypeText = boundText(
		{
			text,
			maxLength: TS_INSPECT_MAX_TEXT_LENGTH,
		},
	);

	return bounded;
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
	const bounded: TsInspectTypeText = boundText(
		{
			text,
			maxLength: TS_INSPECT_MAX_TYPE_TEXT_LENGTH,
		},
	);

	return bounded;
}

/**
 * Render a semantic `Type` as bounded text using the node's own context so
 * names resolve correctly.
 *
 * @param {RenderTypeTextParams} params - The semantic type and its owning context node.
 * @returns {TsInspectTypeText} The bounded type text plus a truncation flag.
 */
function renderTypeText(
	params: RenderTypeTextParams,
): TsInspectTypeText {
	const {
		type,
		contextNode,
	}: RenderTypeTextParams = params;

	const text: string = type.getText(
		contextNode,
	);
	const bounded: TsInspectTypeText = boundTypeText(
		text,
	);

	return bounded;
}

/**
 * Classify a type as a primitive kind using its `is*` predicate flags.
 *
 * @param {Type} type - The type to classify.
 * @returns {string | undefined} The primitive kind label, or undefined when not a primitive.
 */
function describePrimitiveKind(
	type: Type,
): string | undefined {
	let kind: string | undefined;

	if (
		type.isBoolean() === true
	) {
		kind = "boolean";
	} else if (
		type.isString() === true
	) {
		kind = "string";
	} else if (
		type.isNumber() === true
	) {
		kind = "number";
	} else if (
		type.isBigInt() === true
	) {
		kind = "bigint";
	} else if (
		type.isUndefined() === true
	) {
		kind = "undefined";
	} else if (
		type.isNull() === true
	) {
		kind = "null";
	} else if (
		type.isVoid() === true
	) {
		kind = "void";
	} else if (
		type.isNever() === true
	) {
		kind = "never";
	} else if (
		type.isUnknown() === true
	) {
		kind = "unknown";
	} else if (
		type.isAny() === true
	) {
		kind = "any";
	} else {
		kind = undefined;
	}

	return kind;
}

/**
 * Classify a type as a composite or reference kind.
 *
 * @param {Type} type - The type to classify.
 * @returns {string | undefined} The composite kind label, or undefined when not composite.
 */
function describeCompositeKind(
	type: Type,
): string | undefined {
	let kind: string | undefined;

	if (
		type.isUnion() === true
	) {
		kind = "union";
	} else if (
		type.isIntersection() === true
	) {
		kind = "intersection";
	} else if (
		type.isObject() === true
	) {
		kind = "object";
	} else if (
		type.isInterface() === true
	) {
		kind = "interface";
	} else if (
		type.isClass() === true
	) {
		kind = "class";
	} else if (
		type.isEnum() === true
	) {
		kind = "enum";
	} else if (
		type.isTuple() === true
	) {
		kind = "tuple";
	} else if (
		type.isArray() === true
	) {
		kind = "array";
	} else if (
		type.isLiteral() === true
	) {
		kind = "literal";
	} else {
		kind = undefined;
	}

	return kind;
}

/**
 * Classify a type as a structural kind using its `is*` predicate flags.
 *
 * @param {Type} type - The type to classify.
 * @returns {string | undefined} The structural kind label, or undefined when not structural.
 */
function describeStructuralKind(
	type: Type,
): string | undefined {
	const compositeKind: string | undefined = describeCompositeKind(
		type,
	);

	if (
		compositeKind !== undefined
	) {
		return compositeKind;
	}

	let kind: string | undefined;

	if (
		type.isTypeParameter() === true
	) {
		kind = "typeParameter";
	} else if (
		type.isTemplateLiteral() === true
	) {
		kind = "templateLiteral";
	} else if (
		type.isAnonymous() === true
	) {
		kind = "anonymous";
	} else {
		kind = undefined;
	}

	return kind;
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
	const structuralKind: string | undefined = describeStructuralKind(
		type,
	);

	if (
		structuralKind !== undefined
	) {
		return structuralKind;
	}

	const primitiveKind: string | undefined = describePrimitiveKind(
		type,
	);

	if (
		primitiveKind !== undefined
	) {
		return primitiveKind;
	}

	const fallbackKind: string = "other";

	return fallbackKind;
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
	const aliasSymbol: Symbol | undefined = type.getAliasSymbol();

	if (
		aliasSymbol === undefined
	) {
		const noAlias: undefined = undefined;
		return noAlias;
	}

	const aliasName: string = aliasSymbol.getName();
	return aliasName;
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
