import type {
	BoundTextParams,
	TsInspectTypeText,
} from "@types-internal/type-description-types.js";

import {
	TS_INSPECT_MAX_TEXT_LENGTH,
	TS_INSPECT_MAX_TYPE_TEXT_LENGTH,
} from "@config/TsInspect-config.js";

/**
 * Bound a text value using the default node-text limit.
 *
 * @param {string} text - The text to bound.
 * @returns {TsInspectTypeText} The bounded text plus a truncation flag.
 */
function boundNodeText(
	text: string,
): TsInspectTypeText {
	const bounded: TsInspectTypeText = boundText(
		{
			text,
			maxLength: TS_INSPECT_MAX_TEXT_LENGTH,
		},
	);

	return bounded;
}

/**
 * Bound a type-text value using the default type-text limit.
 *
 * @param {string} text - The type text to bound.
 * @returns {TsInspectTypeText} The bounded type text plus a truncation flag.
 */
function boundTypeText(
	text: string,
): TsInspectTypeText {
	const bounded: TsInspectTypeText = boundText(
		{
			text,
			maxLength: TS_INSPECT_MAX_TYPE_TEXT_LENGTH,
		},
	);

	return bounded;
}

/**
 * Bound a text value to a maximum length, reporting whether truncation occurred.
 *
 * @param {BoundTextParams} params - The text and the maximum length to keep.
 * @returns {TsInspectTypeText} The bounded text plus a truncation flag.
 */
function boundText(
	params: BoundTextParams,
): TsInspectTypeText {
	const {
		text,
		maxLength,
	}: BoundTextParams = params;

	const isTooLong: boolean = text.length > maxLength;

	let bounded: string = text;
	if (
		isTooLong === true
	) {
		bounded = `${text.slice(0, maxLength)}…`;
	}

	const result: TsInspectTypeText = {
		text: bounded,
		truncated: isTooLong,
	};

	return result;
}

export {
	boundNodeText,
	boundTypeText,
};
