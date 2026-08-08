
import type {
	TsInspectPropertyDescription,
} from "@types-internal/property-types.js";
import type {
	TsInspectLocation,
} from "@types-internal/query-types.js";
import type {
	TsInspectTypeText,
} from "@types-internal/type-description-types.js";

import type {
	FunctionDeclaration,
	Node,
	ParameterDeclaration,
} from "ts-morph";

/**
 * A single function parameter, optionally expanded into object properties.
 */
export interface TsInspectParameterDescription {
	name: string;
	type: TsInspectTypeText;
	optional: boolean;
	rest: boolean;
	hasInitializer: boolean;
	properties: TsInspectPropertyDescription[];
}

/**
 * Result of the `params` command.
 */
export interface TsInspectParamsResult {
	symbol: string;
	kind: string;
	location: TsInspectLocation;
	parameters: TsInspectParameterDescription[];
}

/**
 * Parameters for getting the type text of a parameter declaration.
 */
export interface GetParameterTypeTextParams {
	parameter: ParameterDeclaration;
	contextNode: Node;
}

/**
 * Parameters for inspecting a function's parameters.
 */
export interface InspectFunctionParametersParams {
	functionDeclaration: FunctionDeclaration;
	rootDir: string;
}

/**
 * Parameters for building a parameter description.
 */
export interface BuildParameterDescriptionParams {
	parameter: ParameterDeclaration;
	rootDir: string;
}
