
import {
	TsInspectCommandError,
} from "@types-internal/commands-types.js";
import type {
	TsInspectCommand,
	TsInspectParsedArguments,
} from "@types-internal/commands-types.js";
import type {
	TsInspectErrorCode,
} from "@types-internal/error-code-types.js";
import type {
	BuildFailureEnvelopeParams,
	BuildFailureResultParams,
	BuildFallbackParsedArgumentsParams,
	BuildSuccessEnvelopeParams,
	TsInspectResult,
} from "@types-internal/result-types.js";

import {
	TS_INSPECT_COMMANDS,
} from "@config/TsInspect-config.js";

import {
	buildQuery,
} from "@handlers/build-query.js";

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

	let command: TsInspectCommand;
	if (
		TS_INSPECT_COMMANDS.includes(rawCommand)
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

export {
	buildSuccessEnvelope,
	buildFailureEnvelope,
	buildFallbackParsedArguments,
	buildFailureResult,
};
