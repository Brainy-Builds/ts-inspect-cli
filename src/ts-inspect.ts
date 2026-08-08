#!/usr/bin/env node

import {
	realpathSync,
} from "node:fs";
import {
	pathToFileURL,
} from "node:url";

import {
	TsInspectCommandError,
} from "@types-internal/TsInspect-types.js";
import type {
	BuildFailureEnvelopeParams,
	BuildFailureResultParams,
	BuildFallbackParsedArgumentsParams,
	BuildIntersectionMembersParams,
	BuildQueryParams,
	BuildSuccessEnvelopeParams,
	DispatchCommandParams,
	ResolveSingleSymbolParams,
	RunLocationCommandParams,
	RunSymbolCommandParams,
	TsInspectAtResult,
	TsInspectCommand,
	TsInspectCommandResult,
	TsInspectDefinitionResult,
	TsInspectErrorCode,
	TsInspectExportsInfo,
	TsInspectExportsResult,
	TsInspectImportDescription,
	TsInspectImportsResult,
	TsInspectParameterDescription,
	TsInspectParamsResult,
	TsInspectParsedArguments,
	TsInspectProjectContext,
	TsInspectPropertiesResult,
	TsInspectPropertyDescription,
	TsInspectQuery,
	TsInspectResult,
	TsInspectReturnInfo,
	TsInspectReturnResult,
	TsInspectSignatureDescription,
	TsInspectSignatureResult,
	TsInspectSymbolResolution,
	TsInspectTypeDescription,
	TsInspectTypeResult,
	TsInspectTypeText,
	TsInspectUnionMemberDescription,
	ResolvedFileSource,
	ResolvedLocation,
} from "@types-internal/TsInspect-types.js";

import {
	TS_INSPECT_EXIT_CODE_FAILURE,
	TS_INSPECT_EXIT_CODE_SUCCESS,
} from "@config/TsInspect-config.js";

import {
	createTsInspectProject,
} from "./create-ts-inspect-project.js";
import {
	inspectDefinitions,
} from "./inspect-definition.js";
import {
	inspectExports,
} from "./inspect-exports.js";
import {
	inspectImports,
} from "./inspect-imports.js";
import {
	inspectLocation,
} from "./inspect-location.js";
import {
	inspectFunctionParameters,
} from "./inspect-parameters.js";
import {
	inspectProperties,
	inspectUnionMembers,
} from "./inspect-properties.js";
import {
	inspectReturnType,
} from "./inspect-return-type.js";
import {
	inspectCallSignatures,
	inspectConstructSignatures,
} from "./inspect-signatures.js";
import {
	buildTypeDescription,
} from "./inspect-type.js";
import {
	parseTsInspectArguments,
} from "./parse-ts-inspect-arguments.js";
import {
	resolveFileSource,
	resolveLocation,
} from "./resolve-ts-inspect-location.js";
import {
	resolveTsInspectSymbol,
} from "./resolve-ts-inspect-symbol.js";
import {
	serializeTsInspectResult,
} from "./serialize-ts-inspect-result.js";
import {
	boundNodeText,
	boundTypeText,
	getNodeLocation,
	getRepoRelativePath,
} from "./ts-inspect-helpers.js";

import type {
	FunctionDeclaration,
	Node,
	Symbol as TsMorphSymbol,
	Type,
} from "ts-morph";

/** Index of the first user-supplied token in a raw Node argv array. */
const PROCESS_ARGV_TOKEN_OFFSET: number = 2;

/**
 * Convert the raw command argument into a typed query DTO.
 *
 * A bare name maps to `symbol`; a `file:line:column` string maps to
 * `location`; a plain file path maps to `file`.
 *
 * @param {BuildQueryParams} params - The validated command and its argument.
 * @returns {TsInspectQuery} The typed query DTO.
 */
function buildQuery(
	params: BuildQueryParams,
): TsInspectQuery {
	const {
		command,
		argument,
	}: BuildQueryParams = params;

	const hasColons: boolean = argument.includes(":");
	const isFileCommand: boolean = (
		command === "imports"
		|| command === "exports"
	);
	const isTypeScriptFile: boolean = (
		argument.endsWith(".ts")
		|| argument.endsWith(".tsx")
		|| argument.endsWith(".mts")
		|| argument.endsWith(".cts")
	);

	let query: TsInspectQuery;

	if (
		isFileCommand === true
	) {
		query = {
			symbol: undefined,
			location: undefined,
			file: argument,
		};
	} else if (
		hasColons === true
	) {
		query = {
			symbol: undefined,
			location: argument,
			file: undefined,
		};
	} else if (
		isTypeScriptFile === true
	) {
		query = {
			symbol: undefined,
			location: undefined,
			file: argument,
		};
	} else {
		query = {
			symbol: argument,
			location: undefined,
			file: undefined,
		};
	}

	return query;
}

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

/**
 * Build the intersection member texts of a type, when it is an intersection.
 *
 * @param {BuildIntersectionMembersParams} params - The type and the rendering context node.
 * @returns {TsInspectTypeText[]} The intersection member texts.
 */
function buildIntersectionMembers(
	params: BuildIntersectionMembersParams,
): TsInspectTypeText[] {
	const {
		type,
		declaration,
	}: BuildIntersectionMembersParams = params;

	const intersectionMembers: TsInspectTypeText[] = [];

	if (
		type.isIntersection() === true
	) {
		const intersectionTypes: Type[] = type.getIntersectionTypes();

		for (
			let index: number = 0;
			index < intersectionTypes.length;
			index++
		) {
			const memberType: Type = intersectionTypes[index];
			const memberText: TsInspectTypeText = boundTypeText(
				memberType.getText(
					declaration,
				),
			);
			intersectionMembers.push(memberText);
		}
	}

	return intersectionMembers;
}

/**
 * Run the `properties` command.
 *
 * @param {RunSymbolCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The properties result.
 */
function runPropertiesCommand(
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
	const resolvedType: TsInspectTypeDescription = buildTypeDescription(
		{
			type,
			contextNode: declaration,
		},
	);

	if (
		type.isUnion() === true
	) {
		const unionMembers: TsInspectUnionMemberDescription[] = inspectUnionMembers(
			{
				type,
				contextNode: declaration,
				rootDir,
			},
		);

		const unionResult: TsInspectPropertiesResult = {
			symbol: symbol.getName(),
			kind: declaration.getKindName(),
			resolvedType,
			properties: [],
			unionMembers,
			intersectionMembers: undefined,
		};

		return unionResult;
	}

	const properties: TsInspectPropertyDescription[] = inspectProperties(
		{
			type,
			contextNode: declaration,
			rootDir,
		},
	);
	const intersectionMembers: TsInspectTypeText[] = buildIntersectionMembers(
		{
			type,
			declaration,
		},
	);

	const result: TsInspectPropertiesResult = {
		symbol: symbol.getName(),
		kind: declaration.getKindName(),
		resolvedType,
		properties,
		unionMembers: undefined,
		intersectionMembers: (
			intersectionMembers.length > 0
				? intersectionMembers
				: undefined
		),
	};

	return result;
}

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

/**
 * Run the `at` command.
 *
 * @param {RunLocationCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The at snapshot.
 * @throws {TsInspectCommandError} When the location cannot be resolved.
 */
function runAtCommand(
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
	const result: TsInspectAtResult = inspectLocation(
		{
			node,
			rootDir,
		},
	);

	return result;
}

/**
 * Run the `imports` command.
 *
 * @param {RunLocationCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The imports result.
 * @throws {TsInspectCommandError} When the file cannot be loaded.
 */
function runImportsCommand(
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
	const resolved: ResolvedFileSource | undefined = resolveFileSource(
		{
			project,
			argument,
			rootDir,
		},
	);

	if (
		resolved === undefined
	) {
		const fileNotFoundError: TsInspectCommandError = new TsInspectCommandError({
			code: "FILE_NOT_FOUND",
			message: `The file ${argument} could not be loaded.`,
		});
		throw fileNotFoundError;
	}

	const {
		sourceFile,
	}: ResolvedFileSource = resolved;
	const imports: TsInspectImportDescription[] = inspectImports(
		{
			sourceFile,
			rootDir,
		},
	);

	const result: TsInspectImportsResult = {
		file: getRepoRelativePath(
			{
				absolutePath: sourceFile.getFilePath(),
				rootDir,
			},
		),
		imports,
	};

	return result;
}

/**
 * Run the `exports` command.
 *
 * @param {RunLocationCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The exports result.
 * @throws {TsInspectCommandError} When the file cannot be loaded.
 */
function runExportsCommand(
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
	const resolved: ResolvedFileSource | undefined = resolveFileSource(
		{
			project,
			argument,
			rootDir,
		},
	);

	if (
		resolved === undefined
	) {
		const fileNotFoundError: TsInspectCommandError = new TsInspectCommandError({
			code: "FILE_NOT_FOUND",
			message: `The file ${argument} could not be loaded.`,
		});
		throw fileNotFoundError;
	}

	const {
		sourceFile,
	}: ResolvedFileSource = resolved;
	const exportInfo: TsInspectExportsInfo = inspectExports(
		{
			sourceFile,
			rootDir,
		},
	);

	const result: TsInspectExportsResult = {
		file: getRepoRelativePath(
			{
				absolutePath: sourceFile.getFilePath(),
				rootDir,
			},
		),
		exports: exportInfo.exports,
		defaultExport: exportInfo.defaultExport,
	};

	return result;
}

/**
 * Dispatch a command to its inspection function.
 *
 * @param {DispatchCommandParams} params - The validated command and argument plus the loaded project.
 * @returns {TsInspectCommandResult} The command result.
 * @throws {TsInspectCommandError} When the query itself fails.
 */
function dispatchCommand(
	params: DispatchCommandParams,
): TsInspectCommandResult {
	const {
		parsed,
		projectContext,
	}: DispatchCommandParams = params;

	const {
		command,
		argument,
	}: TsInspectParsedArguments = parsed;

	const commandParams: RunSymbolCommandParams = {
		argument,
		projectContext,
	};
	const locationParams: RunLocationCommandParams = {
		argument,
		projectContext,
	};

	let result: TsInspectCommandResult;

	switch (command) {
		case "params": {
			result = runParamsCommand(
				commandParams,
			);
			break;
		}
		case "return": {
			result = runReturnCommand(
				commandParams,
			);
			break;
		}
		case "properties": {
			result = runPropertiesCommand(
				commandParams,
			);
			break;
		}
		case "type": {
			result = runTypeCommand(
				commandParams,
			);
			break;
		}
		case "signature": {
			result = runSignatureCommand(
				commandParams,
			);
			break;
		}
		case "definition": {
			result = runDefinitionCommand(
				commandParams,
			);
			break;
		}
		case "at": {
			result = runAtCommand(
				locationParams,
			);
			break;
		}
		case "imports": {
			result = runImportsCommand(
				locationParams,
			);
			break;
		}
		case "exports": {
			result = runExportsCommand(
				locationParams,
			);
			break;
		}
		default: {
			const commandLabel: string = String(command);
			const invalidCommandError: TsInspectCommandError = new TsInspectCommandError({
				code: "INVALID_COMMAND",
				message: `Unknown command ${commandLabel}.`,
			});
			throw invalidCommandError;
		}
	}

	return result;
}

/**
 * Wrap a command result in the success envelope.
 *
 * @param {BuildSuccessEnvelopeParams} params - The parsed arguments and the command result DTO.
 * @returns {TsInspectResult} The success envelope.
 */
function buildSuccessEnvelope(
	params: BuildSuccessEnvelopeParams,
): TsInspectResult {
	const {
		parsed,
		result,
	}: BuildSuccessEnvelopeParams = params;

	const successResult: TsInspectResult = {
		ok: true,
		command: parsed.command,
		query: buildQuery(
			{
				command: parsed.command,
				argument: parsed.argument,
			},
		),
		result,
	};

	return successResult;
}

/**
 * Wrap an error into the failure envelope.
 *
 * @param {BuildFailureEnvelopeParams} params - The parsed arguments, the typed error, and optional candidates.
 * @returns {TsInspectResult} The failure envelope.
 */
function buildFailureEnvelope(
	params: BuildFailureEnvelopeParams,
): TsInspectResult {
	const {
		parsed,
		error,
		candidates,
	}: BuildFailureEnvelopeParams = params;

	const failureResult: TsInspectResult = {
		ok: false,
		command: parsed.command,
		query: buildQuery(
			{
				command: parsed.command,
				argument: parsed.argument,
			},
		),
		error: {
			code: error.code,
			message: error.message,
			candidates,
		},
	};

	return failureResult;
}

/**
 * Extract a best-effort parsed argument from the raw tokens for error
 * envelopes that fire before argument parsing succeeds.
 *
 * @param {BuildFallbackParsedArgumentsParams} params - The raw command tokens.
 * @returns {TsInspectParsedArguments} A best-effort command and argument.
 */
function buildFallbackParsedArguments(
	params: BuildFallbackParsedArgumentsParams,
): TsInspectParsedArguments {
	const {
		argv,
	}: BuildFallbackParsedArgumentsParams = params;

	const rawCommand: string = (
		argv.length > 0
			? argv[0]
			: ""
	);

	const knownCommands: TsInspectCommand[] = [
		"params",
		"return",
		"properties",
		"type",
		"signature",
		"definition",
		"at",
		"imports",
		"exports",
	];

	let command: TsInspectCommand;
	if (
		(knownCommands as string[]).includes(rawCommand)
	) {
		command = rawCommand as TsInspectCommand;
	} else {
		command = "at";
	}

	const argument: string = (
		argv.length > 1
			? argv[1]
			: ""
	);

	const fallbackParsed: TsInspectParsedArguments = {
		command,
		argument,
	};

	return fallbackParsed;
}

/**
 * Convert a caught error at the CLI boundary into the failure envelope.
 *
 * Distinguishes typed `TsInspectCommandError` failures from unexpected
 * errors, classifying the latter as project-initialization or inspection
 * failures based on the message.
 *
 * @param {BuildFailureResultParams} params - The caught error, the raw tokens, and parsed arguments when available.
 * @returns {TsInspectResult} The failure envelope.
 */
function buildFailureResult(
	params: BuildFailureResultParams,
): TsInspectResult {
	const {
		caughtError,
		argv,
		parsed,
	}: BuildFailureResultParams = params;

	const cause: Error = (
		caughtError instanceof Error
			? caughtError
			: new Error(String(caughtError))
	);

	const parsedForError: TsInspectParsedArguments = (
		parsed ?? buildFallbackParsedArguments(
			{
				argv,
			},
		)
	);

	const isCommandError: boolean = (
		cause instanceof TsInspectCommandError
	);

	let code: TsInspectErrorCode;
	if (
		isCommandError === true
	) {
		code = (cause as TsInspectCommandError).code;
	} else if (
		cause.message.includes("tsconfig")
	) {
		code = "PROJECT_INITIALIZATION_FAILED";
	} else if (
		cause.message.includes("repository root")
	) {
		code = "PROJECT_INITIALIZATION_FAILED";
	} else {
		code = "INSPECTION_FAILED";
	}

	const error: TsInspectCommandError = (
		isCommandError === true
			? (cause as TsInspectCommandError)
			: new TsInspectCommandError({
				code,
				message: cause.message,
			})
	);

	const envelope: TsInspectResult = buildFailureEnvelope(
		{
			parsed: parsedForError,
			error,
			candidates: error.candidates,
		},
	);

	return envelope;
}

/**
 * Run the synchronous inspection pipeline and return the typed envelope.
 *
 * Parses arguments, initializes the project, dispatches the command, and
 * wraps the outcome in the success or structured-failure envelope.
 *
 * @param {string[]} tokens - The command tokens following any process prefix.
 * @returns {TsInspectResult} The typed result envelope.
 */
function runInspectionPipeline(
	tokens: string[],
): TsInspectResult {
	let parsed: TsInspectParsedArguments | undefined;

	try {
		const parsedArguments: TsInspectParsedArguments = parseTsInspectArguments(
			tokens,
		);
		parsed = parsedArguments;

		const projectContext: TsInspectProjectContext = createTsInspectProject();
		const commandResult: TsInspectCommandResult = dispatchCommand(
			{
				parsed: parsedArguments,
				projectContext,
			},
		);

		const successEnvelope: TsInspectResult = buildSuccessEnvelope(
			{
				parsed: parsedArguments,
				result: commandResult,
			},
		);

		return successEnvelope;
	} catch (caughtError) {
		const failureEnvelope: TsInspectResult = buildFailureResult(
			{
				caughtError,
				argv: tokens,
				parsed,
			},
		);

		return failureEnvelope;
	}
}

/**
 * Run a single ts-inspect inspection and return the typed result envelope.
 *
 * This is the programmatic API: it performs no stdout writes and sets no
 * exit code. The pipeline itself is synchronous; the promise wrapper keeps
 * the API await-friendly for downstream async orchestrators.
 *
 * @param {string[]} tokens - The command tokens, e.g. `["params", "foo"]`.
 * @returns {Promise<TsInspectResult>} The typed result envelope.
 */
export async function runTsInspect(
	tokens: string[],
): Promise<TsInspectResult> {
	const envelope: TsInspectResult = runInspectionPipeline(
		tokens,
	);
	const awaitedEnvelope: Promise<TsInspectResult> = Promise.resolve(
		envelope,
	);
	const resolvedEnvelope: TsInspectResult = await awaitedEnvelope;

	return resolvedEnvelope;
}

/**
 * CLI entry: run the inspection, write the JSON envelope to stdout, and set
 * the process exit code. Stdout carries exclusively the machine-readable
 * result; diagnostics never mix in.
 *
 * @param {string[]} argv - The raw process argument vector.
 * @returns {Promise<void>}
 */
async function runCli(
	argv: string[],
): Promise<void> {
	const tokens: string[] = argv.slice(PROCESS_ARGV_TOKEN_OFFSET);

	const envelope: TsInspectResult = await runTsInspect(
		tokens,
	);

	serializeTsInspectResult(
		envelope,
	);

	if (
		envelope.ok === true
	) {
		process.exitCode = TS_INSPECT_EXIT_CODE_SUCCESS;
	} else {
		process.exitCode = TS_INSPECT_EXIT_CODE_FAILURE;
	}
}

/**
 * Whether this module is the direct process entry point.
 *
 * Guards the CLI invocation so importing the module as a library (via the
 * `runTsInspect` API) does not execute the CLI as a side effect. The
 * argument path is realpath-resolved because npm bin shims invoke the
 * target through a symlink, while `import.meta.url` is already the real
 * file URL.
 */
const isMainEntry: boolean = (
	process.argv.length > PROCESS_ARGV_TOKEN_OFFSET
	&& import.meta.url === pathToFileURL(
		realpathSync(process.argv[1]),
	).href
);
if (
	isMainEntry === true
) {
	try {
		await runCli(
			process.argv,
		);
	} catch (caughtError) {
		const errorMessage: string = String(caughtError);
		process.stderr.write(`${errorMessage}\n`);
		process.exitCode = TS_INSPECT_EXIT_CODE_FAILURE;
	}
}
