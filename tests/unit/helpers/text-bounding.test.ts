import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectTypeText,
} from "@types-internal/type-description-types";

import {
	TS_INSPECT_MAX_TEXT_LENGTH,
	TS_INSPECT_MAX_TYPE_TEXT_LENGTH,
} from "@config/TsInspect-config";

import {
	boundNodeText,
	boundTypeText,
} from "@helpers/text-bounding";


/** Number of characters by which over-limit test texts exceed the bound. */
const EXCESS_CHARACTER_COUNT: number = 1;

describe(
	"boundNodeText",
	(): void => {
		it(
			"returns the full text unchanged when under the limit",
			(): void => {
				const SHORT_TEXT: string = "hello";
				const bounded: TsInspectTypeText = boundNodeText(SHORT_TEXT);
				expect(bounded.text).toBe(SHORT_TEXT);
				expect(bounded.truncated).toBe(false);
			},
		);

		it(
			"returns the full text unchanged when exactly at the limit",
			(): void => {
				const EXACT_TEXT: string = "x".repeat(TS_INSPECT_MAX_TEXT_LENGTH);
				const bounded: TsInspectTypeText = boundNodeText(EXACT_TEXT);
				expect(bounded.text).toBe(EXACT_TEXT);
				expect(bounded.truncated).toBe(false);
			},
		);

		it(
			"truncates text exceeding the limit and appends the ellipsis",
			(): void => {
				const LONG_TEXT: string = "x".repeat(
					TS_INSPECT_MAX_TEXT_LENGTH + EXCESS_CHARACTER_COUNT,
				);
				const bounded: TsInspectTypeText = boundNodeText(LONG_TEXT);
				expect(bounded.truncated).toBe(true);
				expect(bounded.text).toBe(
					`${LONG_TEXT.slice(0, TS_INSPECT_MAX_TEXT_LENGTH)}…`,
				);
				expect(bounded.text.length).toBe(
					TS_INSPECT_MAX_TEXT_LENGTH + EXCESS_CHARACTER_COUNT,
				);
			},
		);

		it(
			"returns an empty text without truncation for an empty input",
			(): void => {
				const bounded: TsInspectTypeText = boundNodeText("");
				expect(bounded.text).toBe("");
				expect(bounded.truncated).toBe(false);
			},
		);
	},
);

describe(
	"boundTypeText",
	(): void => {
		it(
			"returns the full type text unchanged when under the type limit",
			(): void => {
				const SHORT_TYPE_TEXT: string = "string";
				const bounded: TsInspectTypeText = boundTypeText(SHORT_TYPE_TEXT);
				expect(bounded.text).toBe(SHORT_TYPE_TEXT);
				expect(bounded.truncated).toBe(false);
			},
		);

		it(
			"returns the full type text unchanged when exactly at the type limit",
			(): void => {
				const EXACT_TYPE_TEXT: string = "x".repeat(TS_INSPECT_MAX_TYPE_TEXT_LENGTH);
				const bounded: TsInspectTypeText = boundTypeText(EXACT_TYPE_TEXT);
				expect(bounded.text).toBe(EXACT_TYPE_TEXT);
				expect(bounded.truncated).toBe(false);
			},
		);

		it(
			"truncates type text exceeding the type limit and appends the ellipsis",
			(): void => {
				const LONG_TYPE_TEXT: string = "x".repeat(
					TS_INSPECT_MAX_TYPE_TEXT_LENGTH + EXCESS_CHARACTER_COUNT,
				);
				const bounded: TsInspectTypeText = boundTypeText(LONG_TYPE_TEXT);
				expect(bounded.truncated).toBe(true);
				expect(bounded.text).toBe(
					`${LONG_TYPE_TEXT.slice(0, TS_INSPECT_MAX_TYPE_TEXT_LENGTH)}…`,
				);
				expect(bounded.text.length).toBe(
					TS_INSPECT_MAX_TYPE_TEXT_LENGTH + EXCESS_CHARACTER_COUNT,
				);
			},
		);

		it(
			"returns an empty type text without truncation for an empty input",
			(): void => {
				const bounded: TsInspectTypeText = boundTypeText("");
				expect(bounded.text).toBe("");
				expect(bounded.truncated).toBe(false);
			},
		);
	},
);
