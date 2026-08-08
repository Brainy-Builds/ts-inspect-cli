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
	TsInspectProjectContext,
} from "@types-internal/query-types.js";
import type {
	TsInspectReturnInfo,
	TsInspectReturnResult,
} from "@types-internal/return-types.js";

import {
	isReturnTypeLikeDeclaration,
} from "@handlers/get-declaration-meta.js";
import {
	resolveSingleSymbol,
} from "@handlers/resolve-single-symbol.js";
import {
	getNodeLocation,
} from "@helpers/node-location.js";
import {
	inspectReturnType,
} from "@inspectors/inspect-return-type.js";

import type {
	FunctionDeclaration,
	Node,
} from "ts-morph";

/**
 * Run the `return` command.
 *
 * @param {RunSymbolCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The return result.
 * @throws {TsInspectCommandError} When the symbol is not function-like.
 */
function runReturnCommand(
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
		isReturnTypeLikeDeclaration(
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
	const returnInfo: TsInspectReturnInfo = inspectReturnType(
		{
			functionDeclaration,
		},
	);

	const result: TsInspectReturnResult = {
		symbol: argument,
		kind: declaration.getKindName(),
		location: getNodeLocation(
			{
				node: declaration,
				rootDir,
			},
		),
		returnType: returnInfo.display,
		async: returnInfo.async,
		promise: returnInfo.promise,
		promisePayload: returnInfo.promisePayload,
	};

	return result;
}

export {
	runReturnCommand,
};
