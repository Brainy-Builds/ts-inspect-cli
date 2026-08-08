import type {
	TsInspectErrorCode,
} from "@types-internal/error-code-types.js";
import type {
	TsInspectSymbolCandidate,
} from "@types-internal/symbol-types.js";


/**
 * The set of commands supported by the ts-inspect CLI.
 */
export type TsInspectCommand =
	| "params"
	| "return"
	| "properties"
	| "type"
	| "signature"
	| "definition"
	| "at"
	| "imports"
	| "exports";

/**
 * Parsed CLI arguments: a validated command plus its single positional argument.
 */
export interface TsInspectParsedArguments {
	command: TsInspectCommand;
	argument: string;
}

/**
 * Parameters for building the query DTO from a command argument.
 */
export interface BuildQueryParams {
	command: TsInspectCommand;
	argument: string;
}

/**
 * Error raised by command modules to signal a query-level failure.
 * Carries the stable error code, a human-readable message, and optional
 * ambiguity candidates when the failure is an ambiguous symbol lookup.
 */
export class TsInspectCommandError extends Error {
	readonly code: TsInspectErrorCode;
	readonly candidates: TsInspectSymbolCandidate[] | undefined;

	constructor(
		params: TsInspectCommandErrorParams,
	) {
		const {
			code,
			message,
			candidates,
		}: TsInspectCommandErrorParams = params;
		super(message);
		this.name = "TsInspectCommandError";
		this.code = code;
		this.candidates = candidates;
	}
}

/**
 * Parameters for constructing a {@link TsInspectCommandError}.
 */
export interface TsInspectCommandErrorParams {
	code: TsInspectErrorCode;
	message: string;
	candidates?: TsInspectSymbolCandidate[];
}
