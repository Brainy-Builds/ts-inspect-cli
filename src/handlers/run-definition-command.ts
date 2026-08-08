import type {
	TsInspectCommandResult,
} from "@types-internal/command-result-types.js";
import type {
	TsInspectDefinitionResult,
} from "@types-internal/definition-types.js";
import type {
	RunSymbolCommandParams,
} from "@types-internal/handler-params-types.js";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types.js";

import {
	getSymbolOfDeclaration,
} from "@handlers/get-declaration-meta.js";
import {
	resolveSingleSymbol,
} from "@handlers/resolve-single-symbol.js";
import {
	inspectDefinitions,
} from "@inspectors/inspect-definition.js";

import type {
	Node,
	Symbol as TsMorphSymbol,
} from "ts-morph";

/**
 * Run the `definition` command.
 *
 * @param {RunSymbolCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The definition result.
 */
function runDefinitionCommand(
	params: RunSymbolCommandParams,
): TsInspectCommandResult {
	const {
		argument,
		projectContext,
	}: RunSymbolCommandParams = params;

	const {
		rootDir,
	}: TsInspectProjectContext = projectContext;
	const declaration: Node = resolveSingleSymbol(
		{
			projectContext,
			name: argument,
		},
	);
	const symbol: TsMorphSymbol = getSymbolOfDeclaration(
		declaration,
	);
	const definitions: TsInspectDefinitionResult["declarations"] = inspectDefinitions(
		{
			symbol,
			rootDir,
		},
	);

	const result: TsInspectDefinitionResult = {
		symbol: symbol.getName(),
		declarations: definitions,
	};

	return result;
}

export {
	runDefinitionCommand,
};
