import type {
	TsInspectCommandResult,
} from "@types-internal/command-result-types";
import type {
	TsInspectDefinitionResult,
} from "@types-internal/definition-types";
import type {
	RunSymbolCommandParams,
} from "@types-internal/handler-params-types";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types";

import {
	getSymbolOfDeclaration,
} from "@handlers/get-declaration-meta";
import {
	resolveSingleSymbol,
} from "@handlers/resolve-single-symbol";
import {
	inspectDefinitions,
} from "@inspectors/inspect-definition";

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
