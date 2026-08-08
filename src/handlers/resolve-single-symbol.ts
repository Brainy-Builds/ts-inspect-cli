import {
	TsInspectCommandError,
} from "@types-internal/commands-types.js";
import type {
	ResolveSingleSymbolParams,
} from "@types-internal/handler-params-types.js";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types.js";
import type {
	TsInspectSymbolResolution,
} from "@types-internal/symbol-types.js";

import {
	resolveTsInspectSymbol,
} from "@resolvers/resolve-symbol.js";

import type {
	Node,
} from "ts-morph";

/**
 * Resolve a bare-name symbol to exactly one project declaration.
 *
 * Throws a `TsInspectCommandError` when the symbol is missing or ambiguous.
 * On success returns the single declaration.
 *
 * @param {ResolveSingleSymbolParams} params - The loaded project context and the bare symbol name.
 * @returns {Node} The single matching declaration.
 * @throws {TsInspectCommandError} When zero or multiple matches exist.
 */
function resolveSingleSymbol(
	params: ResolveSingleSymbolParams,
): Node {
	const {
		projectContext,
		name,
	}: ResolveSingleSymbolParams = params;

	const {
		project,
		rootDir,
	}: TsInspectProjectContext = projectContext;
	const resolution: TsInspectSymbolResolution = resolveTsInspectSymbol(
		{
			project,
			name,
			rootDir,
		},
	);

	if (
		resolution.status === "empty"
	) {
		const missingError: TsInspectCommandError = new TsInspectCommandError({
			code: "SYMBOL_NOT_FOUND",
			message: `No project symbol named ${name} was found.`,
		});
		throw missingError;
	}

	if (
		resolution.status === "ambiguous"
	) {
		const ambiguousError: TsInspectCommandError = new TsInspectCommandError({
			code: "AMBIGUOUS_SYMBOL",
			message: `Multiple declarations named ${name} were found. Use "at FILE:LINE:COLUMN" for a precise lookup.`,
			candidates: resolution.candidates,
		});
		throw ambiguousError;
	}

	const declaration: Node = resolution.declarations[0];
	return declaration;
}

export {
	resolveSingleSymbol,
};
