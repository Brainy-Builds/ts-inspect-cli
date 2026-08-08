import type {
	TsInspectLocation,
} from "@types-internal/query-types.js";

import type {
	Node,
	Symbol,
} from "ts-morph";


/**
 * Metadata about a single declaration of a symbol.
 */
export interface TsInspectDeclarationInfo {
	kind: string;
	location: TsInspectLocation;
	external: boolean;
}

/**
 * Result of the `definition` command.
 */
export interface TsInspectDefinitionResult {
	symbol: string;
	declarations: TsInspectDeclarationInfo[];
}

/**
 * Parameters for getting declaration info for a node.
 */
export interface GetDeclarationInfoParams {
	declaration: Node;
	rootDir: string;
}

/**
 * Parameters for inspecting a symbol's declarations.
 */
export interface InspectDefinitionsParams {
	symbol: Symbol;
	rootDir: string;
}
