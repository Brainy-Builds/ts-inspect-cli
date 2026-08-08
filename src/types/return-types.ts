
import type {
	TsInspectLocation,
} from "@types-internal/query-types.js";
import type {
	TsInspectTypeText,
} from "@types-internal/type-description-types.js";

import type {
	FunctionDeclaration,
	Type,
} from "ts-morph";

/**
 * Result of the `return` command.
 */
export interface TsInspectReturnResult {
	symbol: string;
	kind: string;
	location: TsInspectLocation;
	returnType: TsInspectTypeText;
	async: boolean;
	promise: boolean;
	promisePayload: TsInspectTypeText | undefined;
}

/**
 * Intermediate DTO describing a function's resolved return type.
 */
export interface TsInspectReturnInfo {
	display: TsInspectTypeText;
	resolved: TsInspectTypeText;
	async: boolean;
	promise: boolean;
	promisePayload: TsInspectTypeText | undefined;
}

/**
 * Parameters for inspecting the return type of a function.
 */
export interface InspectReturnTypeParams {
	functionDeclaration: FunctionDeclaration;
}

/**
 * Parameters for getting a promise payload type.
 */
export interface GetPromisePayloadParams {
	type: Type;
	functionDeclaration: FunctionDeclaration;
}
