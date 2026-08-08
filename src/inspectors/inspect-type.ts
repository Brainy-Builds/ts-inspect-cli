
import type {
	BuildTypeDescriptionParams,
	TsInspectTypeDescription,
	TsInspectTypeText,
} from "@types-internal/type-description-types.js";

import {
	TS_INSPECT_MAX_TYPE_TEXT_LENGTH,
} from "@config/TsInspect-config.js";

import {
	describeTypeKind,
	getTypeAliasName,
	renderTypeText,
} from "@helpers/type-classification.js";

/**
 * Build a semantic type description DTO from a resolved type.
 *
 * Exposes both the declared/display form and the resolved semantic form,
 * preserving named domain information (e.g. aliases) rather than erasing it.
 *
 * @param {BuildTypeDescriptionParams} params - The resolved type and its context node.
 * @returns {TsInspectTypeDescription} The bounded type description.
 */
function buildTypeDescription(
	params: BuildTypeDescriptionParams,
): TsInspectTypeDescription {
	const {
		type,
		contextNode,
	}: BuildTypeDescriptionParams = params;

	const displayText: TsInspectTypeText = renderTypeText(
		{
			type,
			contextNode,
		},
	);
	const display: string = displayText.text;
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
