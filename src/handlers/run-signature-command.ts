import type {
	TsInspectCommandResult,
} from "@types-internal/command-result-types.js";
import {
	TsInspectCommandError,
} from "@types-internal/commands-types.js";
import type {
	RunLocationCommandParams,
	RunSymbolCommandParams,
} from "@types-internal/handler-params-types.js";
import type {
	ResolvedLocation,
	TsInspectProjectContext,
} from "@types-internal/query-types.js";
import type {
	TsInspectSignatureDescription,
	TsInspectSignatureResult,
} from "@types-internal/signature-types.js";

import {
	getTypeOfDeclaration,
} from "@handlers/get-declaration-meta.js";
import {
	resolveSingleSymbol,
} from "@handlers/resolve-single-symbol.js";
import {
	getNodeResolvedType,
} from "@handlers/run-type-command.js";
import {
	getNodeLocation,
} from "@helpers/node-location.js";
import {
	inspectCallSignatures,
	inspectConstructSignatures,
} from "@inspectors/inspect-signatures.js";
import {
	resolveLocation,
} from "@resolvers/resolve-location.js";

import type {
	Node,
	Symbol as TsMorphSymbol,
	Type,
} from "ts-morph";

/**
 * Run the `signature` command in symbol mode.
 *
 * @param {RunSymbolCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The signature result.
 * @throws {TsInspectCommandError} When no signatures exist.
 */
function runSignatureSymbolMode(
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
	const type: Type = getTypeOfDeclaration(
		declaration,
	);
	const callSignatures: TsInspectSignatureDescription[] = inspectCallSignatures(
		{
			type,
			contextNode: declaration,
			rootDir,
		},
	);
	const constructSignatures: TsInspectSignatureDescription[] = inspectConstructSignatures(
		{
			type,
			contextNode: declaration,
			rootDir,
		},
	);

	if (
		callSignatures.length === 0
		&& constructSignatures.length === 0
	) {
		const noSignatureError: TsInspectCommandError = new TsInspectCommandError({
			code: "SIGNATURE_NOT_FOUND",
			message: `No call or construct signatures were found for ${argument}.`,
		});
		throw noSignatureError;
	}

	const result: TsInspectSignatureResult = {
		symbol: argument,
		kind: declaration.getKindName(),
		location: getNodeLocation(
			{
				node: declaration,
				rootDir,
			},
		),
		callSignatures,
		constructSignatures,
	};

	return result;
}

/**
 * Run the `signature` command in location mode.
 *
 * @param {RunLocationCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The signature result.
 * @throws {TsInspectCommandError} When the location cannot be resolved or has no type.
 */
function runSignatureLocationMode(
	params: RunLocationCommandParams,
): TsInspectCommandResult {
	const {
		argument,
		projectContext,
	}: RunLocationCommandParams = params;

	const {
		project,
		rootDir,
	}: TsInspectProjectContext = projectContext;
	const resolved: ResolvedLocation | undefined = resolveLocation(
		{
			project,
			argument,
			rootDir,
		},
	);

	if (
		resolved === undefined
	) {
		const invalidLocationError: TsInspectCommandError = new TsInspectCommandError({
			code: "INVALID_LOCATION",
			message: `The location ${argument} could not be resolved.`,
		});
		throw invalidLocationError;
	}

	const {
		node,
	}: ResolvedLocation = resolved;
	const nodeType: Type | undefined = getNodeResolvedType(
		node,
	);

	if (
		nodeType === undefined
	) {
		const noSignatureError: TsInspectCommandError = new TsInspectCommandError({
			code: "SIGNATURE_NOT_FOUND",
			message: `No type could be resolved at ${argument}.`,
		});
		throw noSignatureError;
	}

	const callSignatures: TsInspectSignatureDescription[] = inspectCallSignatures(
		{
			type: nodeType,
			contextNode: node,
			rootDir,
		},
	);
	const constructSignatures: TsInspectSignatureDescription[] = inspectConstructSignatures(
		{
			type: nodeType,
			contextNode: node,
			rootDir,
		},
	);
	const symbol: TsMorphSymbol | undefined = node.getSymbol();

	const result: TsInspectSignatureResult = {
		symbol: (
			symbol !== undefined
				? symbol.getName()
				: undefined
		),
		kind: node.getKindName(),
		location: getNodeLocation(
			{
				node,
				rootDir,
			},
		),
		callSignatures,
		constructSignatures,
	};

	return result;
}

/**
 * Run the `signature` command.
 *
 * @param {RunSymbolCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The signature result.
 */
function runSignatureCommand(
	params: RunSymbolCommandParams,
): TsInspectCommandResult {
	const {
		argument,
		projectContext,
	}: RunSymbolCommandParams = params;

	const isLocationArgument: boolean = argument.includes(":");

	if (
		isLocationArgument === true
	) {
		const result: TsInspectCommandResult = runSignatureLocationMode(
			{
				argument,
				projectContext,
			},
		);
		return result;
	}

	const result: TsInspectCommandResult = runSignatureSymbolMode(
		{
			argument,
			projectContext,
		},
	);
	return result;
}

export {
	runSignatureCommand,
	runSignatureSymbolMode,
	runSignatureLocationMode,
};
