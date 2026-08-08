import type {
	Node,
	Type,
} from "ts-morph";

import type {
	TsInspectTypeDescription,
} from "@/types/tools/TsInspect/TsInspect-types";

import {
	TS_INSPECT_MAX_TYPE_TEXT_LENGTH,
} from "@/config/tools/TsInspect/TsInspect-config";

import {
	describeTypeKind,
	getTypeAliasName,
} from "./ts-inspect-helpers";

/**
 * Build a semantic type description DTO from a resolved type.
 *
 * Exposes both the declared/display form and the resolved semantic form,
 * preserving named domain information (e.g. aliases) rather than erasing it.
 *
 * @param {Type} type - The resolved type.
 * @param {Node} contextNode - The node used as the type-rendering context.
 * @returns {TsInspectTypeDescription} The bounded type description.
 */
function buildTypeDescription(
	type: Type,
	contextNode: Node,
): TsInspectTypeDescription {
	const display: string = type.getText(
		contextNode,
	);
	const aliasName: string | undefined = getTypeAliasName(
		type,
	);
	const kind: string = describeTypeKind(
		type,
	);
	const isUnion: boolean = type.isUnion();
	const isIntersection: boolean = type.isIntersection();

	const isTooLong: boolean = display.length > TS_INSPECT_MAX_TYPE_TEXT_LENGTH;
	const resolved: string = (
		isTooLong === true
			? `${display.slice(0, TS_INSPECT_MAX_TYPE_TEXT_LENGTH)}…`
			: display
	);

	const typeDescription: TsInspectTypeDescription = {
		display,
		resolved,
		kind,
		union: isUnion,
		intersection: isIntersection,
		alias: aliasName,
		truncated: isTooLong,
	};

	return typeDescription;
}

export {
	buildTypeDescription,
};
