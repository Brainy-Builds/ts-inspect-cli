import {
	describe,
	expect,
	it,
} from "vitest";

import {
	TsInspectCommandError,
} from "@types-internal/commands-types";
import type {
	TsInspectCommandErrorParams,
} from "@types-internal/commands-types";
import type {
	TsInspectSymbolCandidate,
} from "@types-internal/symbol-types";

const ERROR_NAME: string = "TsInspectCommandError";

const AMBIGUOUS_CANDIDATE: TsInspectSymbolCandidate = {
	name: "sharedName",
	kind: "FunctionDeclaration",
	location: {
		file: "src/ambiguity-project.ts",
		line: 1,
		column: 1,
	},
	external: false,
};

describe(
	"TsInspectCommandError",
	(): void => {
		it(
			"is an instance of Error with the expected name",
			(): void => {
				const error: TsInspectCommandError = new TsInspectCommandError({
					code: "SYMBOL_NOT_FOUND",
					message: "Could not find symbol getUserById",
				});

				expect(error).toBeInstanceOf(Error);
				expect(error.name).toBe(ERROR_NAME);
				expect(error.message).toBe("Could not find symbol getUserById");
			},
		);

		it(
			"stores the error code on the instance",
			(): void => {
				const error: TsInspectCommandError = new TsInspectCommandError({
					code: "INVALID_COMMAND",
					message: "Unsupported command",
				});

				expect(error.code).toBe("INVALID_COMMAND");
			},
		);

		it(
			"stores the ambiguity candidates when provided",
			(): void => {
				const params: TsInspectCommandErrorParams = {
					code: "AMBIGUOUS_SYMBOL",
					message: "Ambiguous symbol sharedName",
					candidates: [
						AMBIGUOUS_CANDIDATE,
					],
				};

				const error: TsInspectCommandError = new TsInspectCommandError(params);

				expect(error.code).toBe("AMBIGUOUS_SYMBOL");
				expect(error.candidates).toEqual([
					AMBIGUOUS_CANDIDATE,
				]);
			},
		);

		it(
			"leaves candidates undefined when omitted",
			(): void => {
				const error: TsInspectCommandError = new TsInspectCommandError({
					code: "INSPECTION_FAILED",
					message: "Inspection failed",
				});

				expect(error.candidates).toBe(undefined);
			},
		);
	},
);
