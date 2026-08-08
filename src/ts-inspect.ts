import type {
	FunctionDeclaration,
	Node,
	SourceFile,
	Symbol as TsMorphSymbol,
	Type,
} from "ts-morph";

import {
	TsInspectCommandError,
} from "@/types/tools/TsInspect/TsInspect-types";

import type {
	TsInspectAtResult,
	TsInspectCommandResult,
	TsInspectDefinitionResult,
	TsInspectErrorCode,
	TsInspectExportsResult,
	TsInspectImportsResult,
	TsInspectLocation,
	TsInspectParamsResult,
	TsInspectParsedArguments,
	TsInspectProjectContext,
	TsInspectPropertiesResult,
	TsInspectQuery,
	TsInspectResult,
	TsInspectReturnResult,
	TsInspectSignatureResult,
	TsInspectSymbolCandidate,
	TsInspectTypeResult,
	TsInspectTypeText,
} from "@/types/tools/TsInspect/TsInspect-types";

import {
	TS_INSPECT_EXIT_CODE_FAILURE,
	TS_INSPECT_EXIT_CODE_SUCCESS,
} from "@/config/tools/TsInspect/TsInspect-config";

import {
	createTsInspectProject,
} from "./create-ts-inspect-project";

import {
	parseTsInspectArguments,
} from "./parse-ts-inspect-arguments";

import {
	buildTypeDescription,
} from "./inspect-type";

import {
	inspectCallSignatures,
	inspectConstructSignatures,
} from "./inspect-signatures";

import {
	inspectDefinitions,
} from "./inspect-definition";

import {
	inspectExports,
} from "./inspect-exports";

import {
	inspectFunctionParameters,
} from "./inspect-parameters";

import {
	inspectImports,
} from "./inspect-imports";

import {
	inspectLocation,
} from "./inspect-location";

import {
	inspectProperties,
	inspectUnionMembers,
} from "./inspect-properties";

import {
	inspectReturnType,
} from "./inspect-return-type";

import {
	resolveFileSource,
	resolveLocation,
} from "./resolve-ts-inspect-location";

import {
	resolveTsInspectSymbol,
} from "./resolve-ts-inspect-symbol";

import {
	boundNodeText,
	boundTypeText,
	getNodeLocation,
	getRepoRelativePath,
} from "./ts-inspect-helpers";

import {
	serializeTsInspectResult,
} from "./serialize-ts-inspect-result";

/**
 * Convert the raw command argument into a typed query DTO.
 *
 * A bare name maps to `symbol`; a `file:line:column` string maps to
 * `location`; a plain file path maps to `file`.
 */
function buildQuery(
	command: string,
	argument: string,
): TsInspectQuery {
	const hasColons: boolean = argument.includes(":");
	const isFileCommand: boolean = (
		command === "imports"
		|| command === "exports"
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
		argument.endsWith(".ts")
		|| argument.endsWith(".tsx")
		|| argument.endsWith(".mts")
		|| argument.endsWith(".cts")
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
 * @param {TsInspectProjectContext} projectContext - The loaded project.
 * @param {string} name - The bare symbol name.
 * @param {string} command - The invoking command (used in messages).
 * @returns {Node} The single matching declaration.
 * @throws {TsInspectCommandError} When zero or multiple matches exist.
 */
function resolveSingleSymbol(
	projectContext: TsInspectProjectContext,
	name: string,
	command: string,
): Node {
	const { project, rootDir }: TsInspectProjectContext = projectContext;
	const resolution = resolveTsInspectSymbol(
		project,
		name,
		rootDir,
	);

	if (
		resolution.status === "empty"
	) {
		const missingError = new TsInspectCommandError({
			code: "SYMBOL_NOT_FOUND",
			message: `No project symbol named ${name} was found.`,
		});
		throw missingError;
	}

	if (
		resolution.status === "ambiguous"
	) {
		const ambiguousError = new TsInspectCommandError({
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

	const missingSymbolError = new TsInspectCommandError({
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
 * Run the `params` command.
 */
function runParamsCommand(
	argument: string,
	projectContext: TsInspectProjectContext,
): TsInspectCommandResult {
	const { rootDir }: TsInspectProjectContext = projectContext;
	const declaration: Node = resolveSingleSymbol(
		projectContext,
		argument,
		"params",
	);

	if (
		declaration.getKindName() !== "FunctionDeclaration"
		&& !("getParameters" in declaration)
	) {
		const unsupportedError = new TsInspectCommandError({
			code: "UNSUPPORTED_DECLARATION",
			message: `The symbol ${argument} is not a function-like declaration.`,
		});
		throw unsupportedError;
	}

	const functionDeclaration: FunctionDeclaration = declaration as FunctionDeclaration;
	const parameters = inspectFunctionParameters(
		functionDeclaration,
		rootDir,
	);

	const result: TsInspectParamsResult = {
		symbol: argument,
		kind: declaration.getKindName(),
		location: getNodeLocation(
			declaration,
			rootDir,
		),
		parameters,
	};

	return result;
}

/**
 * Run the `return` command.
 */
function runReturnCommand(
	argument: string,
	projectContext: TsInspectProjectContext,
): TsInspectCommandResult {
	const { rootDir }: TsInspectProjectContext = projectContext;
	const declaration: Node = resolveSingleSymbol(
		projectContext,
		argument,
		"return",
	);

	if (
		declaration.getKindName() !== "FunctionDeclaration"
		&& !("getReturnType" in declaration)
	) {
		const unsupportedError = new TsInspectCommandError({
			code: "UNSUPPORTED_DECLARATION",
			message: `The symbol ${argument} is not a function-like declaration.`,
		});
		throw unsupportedError;
	}

	const functionDeclaration: FunctionDeclaration = declaration as FunctionDeclaration;
	const returnInfo = inspectReturnType(
		functionDeclaration,
	);

	const result: TsInspectReturnResult = {
		symbol: argument,
		kind: declaration.getKindName(),
		location: getNodeLocation(
			declaration,
			rootDir,
		),
		returnType: returnInfo.display,
		async: returnInfo.async,
		promise: returnInfo.promise,
		promisePayload: returnInfo.promisePayload,
	};

	return result;
}

/**
 * Run the `properties` command.
 */
function runPropertiesCommand(
	argument: string,
	projectContext: TsInspectProjectContext,
): TsInspectCommandResult {
	const { rootDir }: TsInspectProjectContext = projectContext;
	const declaration: Node = resolveSingleSymbol(
		projectContext,
		argument,
		"properties",
	);
	const symbol: TsMorphSymbol = getSymbolOfDeclaration(
		declaration,
	);
	const type: Type = getTypeOfDeclaration(
		declaration,
	);

	if (
		type.isUnion() === true
	) {
		const unionMembers = inspectUnionMembers(
			type,
			declaration,
			rootDir,
		);

		const result: TsInspectPropertiesResult = {
			symbol: symbol.getName(),
			kind: declaration.getKindName(),
			resolvedType: buildTypeDescription(
				type,
				declaration,
			),
			properties: [],
			unionMembers,
			intersectionMembers: undefined,
		};

		return result;
	}

	const properties = inspectProperties(
		type,
		declaration,
		rootDir,
	);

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
			const memberText = boundTypeText(
				memberType.getText(
					declaration,
				),
			);
			intersectionMembers.push(memberText);
		}
	}

	const result: TsInspectPropertiesResult = {
		symbol: symbol.getName(),
		kind: declaration.getKindName(),
		resolvedType: buildTypeDescription(
			type,
			declaration,
		),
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
 */
function runTypeSymbolMode(
	argument: string,
	projectContext: TsInspectProjectContext,
): TsInspectCommandResult {
	const { rootDir }: TsInspectProjectContext = projectContext;
	const declaration: Node = resolveSingleSymbol(
		projectContext,
		argument,
		"type",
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
			declaration,
			rootDir,
		),
		type: buildTypeDescription(
			type,
			declaration,
		),
	};

	return result;
}

/**
 * Run the `type` command in location mode.
 */
function runTypeLocationMode(
	argument: string,
	projectContext: TsInspectProjectContext,
): TsInspectCommandResult {
	const { project, rootDir }: TsInspectProjectContext = projectContext;
	const resolved = resolveLocation(
		project,
		argument,
		rootDir,
	);

	if (
		resolved === undefined
	) {
		const invalidLocationError = new TsInspectCommandError({
			code: "INVALID_LOCATION",
			message: `The location ${argument} could not be resolved.`,
		});
		throw invalidLocationError;
	}

	const { node }: {
		node: Node;
	} = resolved;
	const symbol: TsMorphSymbol | undefined = node.getSymbol();
	const nodeType: Type | undefined = (
		"getType" in node
			? node.getType()
			: undefined
	);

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
			node,
			rootDir,
		),
		type: (
			nodeType !== undefined
				? buildTypeDescription(
					nodeType,
					node,
				)
				: {
					display: "unknown",
					resolved: "unknown",
					kind: "other",
					union: false,
					intersection: false,
					alias: undefined,
					truncated: false,
				}
		),
	};

	return result;
}

/**
 * Run the `type` command.
 */
function runTypeCommand(
	argument: string,
	projectContext: TsInspectProjectContext,
): TsInspectCommandResult {
	const isLocationArgument: boolean = argument.includes(":");

	if (
		isLocationArgument === true
	) {
		const result: TsInspectCommandResult = runTypeLocationMode(
			argument,
			projectContext,
		);
		return result;
	}

	const result: TsInspectCommandResult = runTypeSymbolMode(
		argument,
		projectContext,
	);
	return result;
}

/**
 * Run the `signature` command in symbol mode.
 */
function runSignatureSymbolMode(
	argument: string,
	projectContext: TsInspectProjectContext,
): TsInspectCommandResult {
	const { rootDir }: TsInspectProjectContext = projectContext;
	const declaration: Node = resolveSingleSymbol(
		projectContext,
		argument,
		"signature",
	);
	const type: Type = getTypeOfDeclaration(
		declaration,
	);
	const callSignatures = inspectCallSignatures(
		type,
		declaration,
		rootDir,
	);
	const constructSignatures = inspectConstructSignatures(
		type,
		declaration,
		rootDir,
	);

	if (
		callSignatures.length === 0
		&& constructSignatures.length === 0
	) {
		const noSignatureError = new TsInspectCommandError({
			code: "SIGNATURE_NOT_FOUND",
			message: `No call or construct signatures were found for ${argument}.`,
		});
		throw noSignatureError;
	}

	const result: TsInspectSignatureResult = {
		symbol: argument,
		kind: declaration.getKindName(),
		location: getNodeLocation(
			declaration,
			rootDir,
		),
		callSignatures,
		constructSignatures,
	};

	return result;
}

/**
 * Run the `signature` command in location mode.
 */
function runSignatureLocationMode(
	argument: string,
	projectContext: TsInspectProjectContext,
): TsInspectCommandResult {
	const { project, rootDir }: TsInspectProjectContext = projectContext;
	const resolved = resolveLocation(
		project,
		argument,
		rootDir,
	);

	if (
		resolved === undefined
	) {
		const invalidLocationError = new TsInspectCommandError({
			code: "INVALID_LOCATION",
			message: `The location ${argument} could not be resolved.`,
		});
		throw invalidLocationError;
	}

	const { node }: {
		node: Node;
	} = resolved;
	const nodeType: Type | undefined = (
		"getType" in node
			? node.getType()
			: undefined
	);

	if (
		nodeType === undefined
	) {
		const noSignatureError = new TsInspectCommandError({
			code: "SIGNATURE_NOT_FOUND",
			message: `No type could be resolved at ${argument}.`,
		});
		throw noSignatureError;
	}

	const callSignatures = inspectCallSignatures(
		nodeType,
		node,
		rootDir,
	);
	const constructSignatures = inspectConstructSignatures(
		nodeType,
		node,
		rootDir,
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
			node,
			rootDir,
		),
		callSignatures,
		constructSignatures,
	};

	return result;
}

/**
 * Run the `signature` command.
 */
function runSignatureCommand(
	argument: string,
	projectContext: TsInspectProjectContext,
): TsInspectCommandResult {
	const isLocationArgument: boolean = argument.includes(":");

	if (
		isLocationArgument === true
	) {
		const result: TsInspectCommandResult = runSignatureLocationMode(
			argument,
			projectContext,
		);
		return result;
	}

	const result: TsInspectCommandResult = runSignatureSymbolMode(
		argument,
		projectContext,
	);
	return result;
}

/**
 * Run the `definition` command.
 */
function runDefinitionCommand(
	argument: string,
	projectContext: TsInspectProjectContext,
): TsInspectCommandResult {
	const { rootDir }: TsInspectProjectContext = projectContext;
	const declaration: Node = resolveSingleSymbol(
		projectContext,
		argument,
		"definition",
	);
	const symbol: TsMorphSymbol = getSymbolOfDeclaration(
		declaration,
	);
	const definitions = inspectDefinitions(
		symbol,
		rootDir,
	);

	const result: TsInspectDefinitionResult = {
		symbol: symbol.getName(),
		declarations: definitions,
	};

	return result;
}

/**
 * Run the `at` command.
 */
function runAtCommand(
	argument: string,
	projectContext: TsInspectProjectContext,
): TsInspectCommandResult {
	const { project, rootDir }: TsInspectProjectContext = projectContext;
	const resolved = resolveLocation(
		project,
		argument,
		rootDir,
	);

	if (
		resolved === undefined
	) {
		const invalidLocationError = new TsInspectCommandError({
			code: "INVALID_LOCATION",
			message: `The location ${argument} could not be resolved.`,
		});
		throw invalidLocationError;
	}

	const { node }: {
		node: Node;
	} = resolved;
	const result: TsInspectAtResult = inspectLocation(
		node,
		rootDir,
	);

	return result;
}

/**
 * Run the `imports` command.
 */
function runImportsCommand(
	argument: string,
	projectContext: TsInspectProjectContext,
): TsInspectCommandResult {
	const { project, rootDir }: TsInspectProjectContext = projectContext;
	const resolved = resolveFileSource(
		project,
		argument,
		rootDir,
	);

	if (
		resolved === undefined
	) {
		const fileNotFoundError = new TsInspectCommandError({
			code: "FILE_NOT_FOUND",
			message: `The file ${argument} could not be loaded.`,
		});
		throw fileNotFoundError;
	}

	const sourceFile: SourceFile = resolved.sourceFile;
	const imports = inspectImports(
		sourceFile,
		rootDir,
	);

	const result: TsInspectImportsResult = {
		file: getRepoRelativePath(
			sourceFile.getFilePath(),
			rootDir,
		),
		imports,
	};

	return result;
}

/**
 * Run the `exports` command.
 */
function runExportsCommand(
	argument: string,
	projectContext: TsInspectProjectContext,
): TsInspectCommandResult {
	const { project, rootDir }: TsInspectProjectContext = projectContext;
	const resolved = resolveFileSource(
		project,
		argument,
		rootDir,
	);

	if (
		resolved === undefined
	) {
		const fileNotFoundError = new TsInspectCommandError({
			code: "FILE_NOT_FOUND",
			message: `The file ${argument} could not be loaded.`,
		});
		throw fileNotFoundError;
	}

	const sourceFile: SourceFile = resolved.sourceFile;
	const exportInfo = inspectExports(
		sourceFile,
		rootDir,
	);

	const result: TsInspectExportsResult = {
		file: getRepoRelativePath(
			sourceFile.getFilePath(),
			rootDir,
		),
		exports: exportInfo.exports,
		defaultExport: exportInfo.defaultExport,
	};

	return result;
}

/**
 * Dispatch a command to its inspection function.
 *
 * @param {TsInspectParsedArguments} parsed - The validated command and argument.
 * @param {TsInspectProjectContext} projectContext - The loaded project.
 * @returns {TsInspectCommandResult} The command result.
 * @throws {TsInspectCommandError} When the query itself fails.
 */
function dispatchCommand(
	parsed: TsInspectParsedArguments,
	projectContext: TsInspectProjectContext,
): TsInspectCommandResult {
	const { command, argument }: TsInspectParsedArguments = parsed;

	switch (command) {
		case "params": {
			return runParamsCommand(
				argument,
				projectContext,
			);
		}
		case "return": {
			return runReturnCommand(
				argument,
				projectContext,
			);
		}
		case "properties": {
			return runPropertiesCommand(
				argument,
				projectContext,
			);
		}
		case "type": {
			return runTypeCommand(
				argument,
				projectContext,
			);
		}
		case "signature": {
			return runSignatureCommand(
				argument,
				projectContext,
			);
		}
		case "definition": {
			return runDefinitionCommand(
				argument,
				projectContext,
			);
		}
		case "at": {
			return runAtCommand(
				argument,
				projectContext,
			);
		}
		case "imports": {
			return runImportsCommand(
				argument,
				projectContext,
			);
		}
		case "exports": {
			return runExportsCommand(
				argument,
				projectContext,
			);
		}
		default: {
			const invalidCommandError = new TsInspectCommandError({
				code: "INVALID_COMMAND",
				message: `Unknown command ${command}.`,
			});
			throw invalidCommandError;
		}
	}
}

/**
 * Wrap a command result in the success envelope.
 *
 * @param {TsInspectParsedArguments} parsed - The validated command and argument.
 * @param {TsInspectCommandResult} result - The command result DTO.
 * @returns {TsInspectResult} The success envelope.
 */
function buildSuccessEnvelope(
	parsed: TsInspectParsedArguments,
	result: TsInspectCommandResult,
): TsInspectResult {
	const successResult: TsInspectResult = {
		ok: true,
		command: parsed.command,
		query: buildQuery(
			parsed.command,
			parsed.argument,
		),
		result,
	};

	return successResult;
}

/**
 * Wrap an error into the failure envelope.
 *
 * @param {TsInspectParsedArguments} parsed - The validated command and argument.
 * @param {TsInspectCommandError} error - The typed command error.
 * @param {TsInspectSymbolCandidate[] | undefined} candidates - Optional ambiguity candidates.
 * @returns {TsInspectResult} The failure envelope.
 */
function buildFailureEnvelope(
	parsed: TsInspectParsedArguments,
	error: TsInspectCommandError,
	candidates: TsInspectSymbolCandidate[] | undefined,
): TsInspectResult {
	const failureResult: TsInspectResult = {
		ok: false,
		command: parsed.command,
		query: buildQuery(
			parsed.command,
			parsed.argument,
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
 * Extract a best-effort parsed argument from the raw argv for error
 * envelopes that fire before argument parsing succeeds.
 *
 * @param {string[]} argv - The raw process argument vector.
 * @returns {TsInspectParsedArguments} A best-effort command and argument.
 */
function buildFallbackParsedArguments(
	argv: string[],
): TsInspectParsedArguments {
	const tokens: string[] = argv.slice(2);

	const rawCommand: string = (
		tokens.length > 0
			? tokens[0]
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

	const command: TsInspectCommand = (
		(knownCommands as string[]).includes(rawCommand)
			? rawCommand as TsInspectCommand
			: "at"
	);

	const argument: string = (
		tokens.length > 1
			? tokens[1]
			: ""
	);

	const fallbackParsed: TsInspectParsedArguments = {
		command,
		argument,
	};

	return fallbackParsed;
}

/**
 * CLI entry: parse arguments, initialize the project, dispatch the command,
 * serialize the result to stdout, and set the process exit code.
 *
 * @param {string[]} argv - The raw process argument vector.
 * @returns {Promise<void>}
 */
async function main(
	argv: string[],
): Promise<void> {
	let parsed: TsInspectParsedArguments;
	let projectContext: TsInspectProjectContext;
	let commandResult: TsInspectCommandResult;

	try {
		parsed = parseTsInspectArguments(
			argv,
		);
		projectContext = createTsInspectProject();
		commandResult = dispatchCommand(
			parsed,
			projectContext,
		);
	} catch (caughtError) {
		const cause: Error = (
			caughtError instanceof Error
				? caughtError
				: new Error(String(caughtError))
		);

		const parsedForError: TsInspectParsedArguments = (
			typeof parsed === "object"
				? parsed
				: buildFallbackParsedArguments(
					argv,
				)
		);

		const isCommandError: boolean = (
			cause instanceof TsInspectCommandError
		);

		const code: TsInspectErrorCode = (
			isCommandError === true
				? (cause as TsInspectCommandError).code
				: cause.message.includes("tsconfig")
					? "PROJECT_INITIALIZATION_FAILED"
					: cause.message.includes("repository root")
						? "PROJECT_INITIALIZATION_FAILED"
						: "INSPECTION_FAILED"
		);

		const error: TsInspectCommandError = (
			isCommandError === true
				? (cause as TsInspectCommandError)
				: new TsInspectCommandError({
					code,
					message: cause.message,
				})
		);

		const envelope: TsInspectResult = buildFailureEnvelope(
			parsedForError,
			error,
			error.candidates,
		);
		serializeTsInspectResult(
			envelope,
		);
		process.exitCode = TS_INSPECT_EXIT_CODE_FAILURE;

		return;
	}

	const envelope: TsInspectResult = buildSuccessEnvelope(
		parsed,
		commandResult,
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

void main(
	process.argv,
);
