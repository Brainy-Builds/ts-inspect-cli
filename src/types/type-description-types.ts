import type {
	TsInspectLocation,
} from "@types-internal/query-types.js";

import type {
	Node,
	Type,
} from "ts-morph";


/**
 * Bounded text output. `truncated` is true when the text was cut at a config limit.
 */
export interface TsInspectTypeText {
	text: string;
	truncated: boolean;
}

/**
 * Semantic description of a resolved TypeScript type.
 */
export interface TsInspectTypeDescription {
	display: string;
	resolved: string;
	kind: string;
	union: boolean;
	intersection: boolean;
	alias: string | undefined;
	truncated: boolean;
}

/**
 * Result of the `type` command.
 */
export interface TsInspectTypeResult {
	symbol: string | undefined;
	nodeKind: string | undefined;
	nodeText: TsInspectTypeText | undefined;
	location: TsInspectLocation | undefined;
	type: TsInspectTypeDescription;
}

/**
 * Parameters for rendering a type as bounded text.
 */
export interface RenderTypeTextParams {
	type: Type;
	contextNode: Node;
}

/**
 * Parameters for bounding a text value.
 */
export interface BoundTextParams {
	text: string;
	maxLength: number;
}

/**
 * Parameters for building a type description.
 */
export interface BuildTypeDescriptionParams {
	type: Type;
	contextNode: Node;
}

/**
 * Parameters for building a location snapshot type description.
 */
export interface BuildLocationTypeDescriptionParams {
	type: Type;
	node: Node;
}

/**
 * Parameters for building the intersection member texts of a type.
 */
export interface BuildIntersectionMembersParams {
	type: Type;
	declaration: Node;
}
