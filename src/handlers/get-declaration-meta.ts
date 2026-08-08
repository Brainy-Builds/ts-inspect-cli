import {
	TsInspectCommandError,
} from "@types-internal/commands-types.js";

import type {
	Node,
	Symbol as TsMorphSymbol,
	Type,
} from "ts-morph";

/**
 * Get the symbol of a declaration, using the declaration's type symbol as a
 * fallback when the declaration node itself has no symbol.
 *
 * @param {Node} declaration - The declaration node.
 * @returns {TsMorphSymbol} The resolved symbol.
 * @throws {TsInspectCommandError} When no symbol can be resolved.
 */
function getSymbolOfDeclaration(
	declaration: Node,
): TsMorphSymbol {
	const symbol: TsMorphSymbol | undefined = declaration.getSymbol();
	const type: Type = declaration.getType();
	const typeSymbol: TsMorphSymbol | undefined = type.getSymbol();

	if (
		symbol !== undefined
	) {
		return symbol;
	}

	if (
		typeSymbol !== undefined
	) {
		return typeSymbol;
	}

	const missingSymbolError: TsInspectCommandError = new TsInspectCommandError({
		code: "DECLARATION_NOT_FOUND",
		message: `No symbol could be resolved for declaration ${declaration.getKindName()}.`,
	});
	throw missingSymbolError;
}

/**
 * Get the resolved type of a declaration.
 *
 * @param {Node} declaration - The declaration node.
 * @returns {Type} The resolved type.
 */
function getTypeOfDeclaration(
	declaration: Node,
): Type {
	const type: Type = declaration.getType();
	return type;
}

/**
 * Whether a declaration is function-like for parameter inspection.
 *
 * @param {Node} declaration - The declaration node to test.
 * @returns {boolean} True when the declaration exposes `getParameters`.
 */
function isFunctionLikeDeclaration(
	declaration: Node,
): boolean {
	const isFunctionLike: boolean = (
		"getParameters" in declaration
		&& typeof declaration.getParameters === "function"
	);

	return isFunctionLike;
}

/**
 * Whether a declaration is function-like for return-type inspection.
 *
 * @param {Node} declaration - The declaration node to test.
 * @returns {boolean} True when the declaration exposes `getReturnType`.
 */
function isReturnTypeLikeDeclaration(
	declaration: Node,
): boolean {
	const isReturnTypeLike: boolean = (
		"getReturnType" in declaration
		&& typeof declaration.getReturnType === "function"
	);

	return isReturnTypeLike;
}

export {
	getSymbolOfDeclaration,
	getTypeOfDeclaration,
	isFunctionLikeDeclaration,
	isReturnTypeLikeDeclaration,
};
