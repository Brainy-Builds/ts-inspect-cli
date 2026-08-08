import type {
	TsInspectCommandResult,
} from "@types-internal/command-result-types.js";
import {
	TsInspectCommandError,
} from "@types-internal/commands-types.js";
import type {
	RunSymbolCommandParams,
} from "@types-internal/handler-params-types.js";
import type {
	TsInspectParameterDescription,
	TsInspectParamsResult,
} from "@types-internal/parameter-types.js";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types.js";

import {
	isFunctionLikeDeclaration,
} from "@handlers/get-declaration-meta.js";
import {
	resolveSingleSymbol,
} from "@handlers/resolve-single-symbol.js";
import {
	getNodeLocation,
} from "@helpers/node-location.js";
import {
	inspectFunctionParameters,
} from "@inspectors/inspect-parameters.js";

import type {
	FunctionDeclaration,
	Node,
} from "ts-morph";

/**
 * Run the `params` command.
 *
 * @param {RunSymbolCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The params result.
 * @throws {TsInspectCommandError} When the symbol is not function-like.
 */
function runParamsCommand(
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

	if (
		isFunctionLikeDeclaration(
			declaration,
		) === false
	) {
		const unsupportedError: TsInspectCommandError = new TsInspectCommandError({
			code: "UNSUPPORTED_DECLARATION",
			message: `The symbol ${argument} is not a function-like declaration.`,
		});
		throw unsupportedError;
	}

	const functionDeclaration: FunctionDeclaration = declaration as FunctionDeclaration;
	const parameters: TsInspectParameterDescription[] = inspectFunctionParameters(
		{
			functionDeclaration,
			rootDir,
		},
	);

	const result: TsInspectParamsResult = {
		symbol: argument,
		kind: declaration.getKindName(),
		location: getNodeLocation(
			{
				node: declaration,
				rootDir,
			},
		),
		parameters,
	};

	return result;
}

export {
	runParamsCommand,
};
