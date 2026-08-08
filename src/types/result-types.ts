import type {
	TsInspectCommandResult,
} from "@types-internal/command-result-types.js";
import type {
	TsInspectCommand,
	TsInspectCommandError,
	TsInspectParsedArguments,
} from "@types-internal/commands-types.js";
import type {
	TsInspectErrorCode,
} from "@types-internal/error-code-types.js";
import type {
	TsInspectQuery,
} from "@types-internal/query-types.js";
import type {
	TsInspectSymbolCandidate,
} from "@types-internal/symbol-types.js";

/**
 * Structured error payload of a failed inspection.
 */
export interface TsInspectError {
	code: TsInspectErrorCode;
	message: string;
	candidates: TsInspectSymbolCandidate[] | undefined;
}

/**
 * Successful CLI envelope. `result` holds the per-command DTO.
 */
export interface TsInspectSuccessResult {
	ok: true;
	command: TsInspectCommand;
	query: TsInspectQuery;
	result: TsInspectCommandResult;
}

/**
 * Failed CLI envelope. `error` carries a stable code, a message, and optional candidates.
 */
export interface TsInspectErrorResult {
	ok: false;
	command: TsInspectCommand;
	query: TsInspectQuery;
	error: TsInspectError;
}

/**
 * Top-level CLI envelope emitted to stdout.
 */
export type TsInspectResult =
	| TsInspectSuccessResult
	| TsInspectErrorResult;

/**
 * Parameters for building the success envelope.
 */
export interface BuildSuccessEnvelopeParams {
	parsed: TsInspectParsedArguments;
	result: TsInspectCommandResult;
}

/**
 * Parameters for building the failure envelope.
 */
export interface BuildFailureEnvelopeParams {
	parsed: TsInspectParsedArguments;
	error: TsInspectCommandError;
	candidates: TsInspectSymbolCandidate[] | undefined;
}

/**
 * Parameters for building the fallback parsed arguments.
 */
export interface BuildFallbackParsedArgumentsParams {
	argv: string[];
}

/**
 * Parameters for building the failure result at the CLI boundary.
 */
export interface BuildFailureResultParams {
	caughtError: unknown;
	argv: string[];
	parsed: TsInspectParsedArguments | undefined;
}
