import type {
	TsInspectParsedArguments,
} from "@types-internal/commands-types.js";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types.js";

/**
 * Parameters for resolving a bare symbol to a single declaration.
 */
export interface ResolveSingleSymbolParams {
	projectContext: TsInspectProjectContext;
	name: string;
}

/**
 * Parameters for running a symbol-mode command.
 */
export interface RunSymbolCommandParams {
	argument: string;
	projectContext: TsInspectProjectContext;
}

/**
 * Parameters for running a location-mode command.
 */
export interface RunLocationCommandParams {
	argument: string;
	projectContext: TsInspectProjectContext;
}

/**
 * Parameters for dispatching a parsed command to its inspection function.
 */
export interface DispatchCommandParams {
	parsed: TsInspectParsedArguments;
	projectContext: TsInspectProjectContext;
}
