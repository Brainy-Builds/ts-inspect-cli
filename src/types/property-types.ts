
import type {
	TsInspectLocation,
} from "@types-internal/query-types.js";
import type {
	TsInspectTypeDescription,
	TsInspectTypeText,
} from "@types-internal/type-description-types.js";

import type {
	Node,
	Symbol,
	Type,
} from "ts-morph";

/**
 * A property of an object-like type.
 */
export interface TsInspectPropertyDescription {
	name: string;
	type: TsInspectTypeText;
	optional: boolean;
	readonly: boolean;
	location: TsInspectLocation | undefined;
}

/**
 * A member of a union type, with its own distinct properties.
 */
export interface TsInspectUnionMemberDescription {
	display: string;
	properties: TsInspectPropertyDescription[];
}

/**
 * Result of the `properties` command.
 */
export interface TsInspectPropertiesResult {
	symbol: string;
	kind: string;
	resolvedType: TsInspectTypeDescription;
	properties: TsInspectPropertyDescription[];
	unionMembers: TsInspectUnionMemberDescription[] | undefined;
	intersectionMembers: TsInspectTypeText[] | undefined;
}

/**
 * Parameters for building a property description.
 */
export interface BuildPropertyDescriptionParams {
	propertySymbol: Symbol;
	contextNode: Node;
	rootDir: string;
}

/**
 * Parameters for building the location of a property symbol.
 */
export interface BuildPropertyLocationParams {
	propertySymbol: Symbol;
	rootDir: string;
}

/**
 * Parameters for inspecting the properties of a type.
 */
export interface InspectPropertiesParams {
	type: Type;
	contextNode: Node;
	rootDir: string;
}

/**
 * Parameters for inspecting union members of a type.
 */
export interface InspectUnionMembersParams {
	type: Type;
	contextNode: Node;
	rootDir: string;
}
