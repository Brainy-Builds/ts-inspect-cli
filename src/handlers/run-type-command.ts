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
	TsInspectTypeDescription,
	TsInspectTypeResult,
} from "@types-internal/type-description-types.js";

import {
	getSymbolOfDeclaration,
	getTypeOfDeclaration,
} from "@handlers/get-declaration-meta.js";
import {
	resolveSingleSymbol,
} from "@handlers/resolve-single-symbol.js";
import {
	getNodeLocation,
} from "@helpers/node-location.js";
import {
	boundNodeText,
} from "@helpers/text-bounding.js";
import {
	buildTypeDescription,
} from "@inspectors/inspect-type.js";
import {
	resolveLocation,
} from "@resolvers/resolve-location.js";

import type {
	Node,
	Symbol as TsMorphSymbol,
	Type,
} from "ts-morph";

/**
 * Run the `type` command in symbol mode.
 *
 * @param {RunSymbolCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The type result.
 */
function runTypeSymbolMode(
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
	const type: Type = getTypeOfDeclaration(
		declaration,
	);

	const result: TsInspectTypeResult = {
		symbol: symbol.getName(),
		nodeKind: declaration.getKindName(),
		nodeText: boundNodeText(
			declaration.getText(),
		),
		location: getNodeLocation(
			{
				node: declaration,
				rootDir,
			},
		),
		type: buildTypeDescription(
			{
				type,
				contextNode: declaration,
			},
		),
	};

	return result;
}

/**
 * Get the resolved type of a location-mode node, if any.
 *
 * @param {Node} node - The node to inspect.
 * @returns {Type | undefined} The node's resolved type, or undefined.
 */
function getNodeResolvedType(
	node: Node,
): Type | undefined {
	if (
		"getType" in node
		&& typeof node.getType === "function"
	) {
		const type: Type = node.getType();
		return type;
	}

	const noType: undefined = undefined;
	return noType;
}

/**
 * Run the `type` command in location mode.
 *
 * @param {RunLocationCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The type result.
 * @throws {TsInspectCommandError} When the location cannot be resolved.
 */
function runTypeLocationMode(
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
	const symbol: TsMorphSymbol | undefined = node.getSymbol();
	const nodeType: Type | undefined = getNodeResolvedType(
		node,
	);

	let typeDescription: TsInspectTypeDescription;
	if (
		nodeType !== undefined
	) {
		typeDescription = buildTypeDescription(
			{
				type: nodeType,
				contextNode: node,
			},
		);
	} else {
		typeDescription = {
			display: "unknown",
			resolved: "unknown",
			kind: "other",
			union: false,
			intersection: false,
			alias: undefined,
			truncated: false,
		};
	}

	const result: TsInspectTypeResult = {
		symbol: (
			symbol !== undefined
				? symbol.getName()
				: undefined
		),
		nodeKind: node.getKindName(),
		nodeText: boundNodeText(
			node.getText(),
		),
		location: getNodeLocation(
			{
				node,
				rootDir,
			},
		),
		type: typeDescription,
	};

	return result;
}

/**
 * Run the `type` command.
 *
 * @param {RunSymbolCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The type result.
 */
function runTypeCommand(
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
		const result: TsInspectCommandResult = runTypeLocationMode(
			{
				argument,
				projectContext,
			},
		);
		return result;
	}

	const result: TsInspectCommandResult = runTypeSymbolMode(
		{
			argument,
			projectContext,
		},
	);
	return result;
}

export {
	runTypeCommand,
	runTypeSymbolMode,
	runTypeLocationMode,
	getNodeResolvedType,
};
