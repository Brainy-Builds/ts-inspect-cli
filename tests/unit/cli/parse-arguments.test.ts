import {
	describe,
	expect,
	it,
} from "vitest";


import {
	TsInspectCommandError,
} from "@types-internal/commands-types";
import type {
	TsInspectParsedArguments,
} from "@types-internal/commands-types";

import {
	parseTsInspectArguments,
} from "@cli/parse-arguments";

/** Parameters for catching a parse error. */
interface CatchParseErrorParams {
	tokens: string[];
}

/**
 * Run parseTsInspectArguments and return the caught command error, if any.
 *
 * @param {CatchParseErrorParams} params - The raw command tokens.
 * @returns {TsInspectCommandError | undefined} The caught error, or undefined on success.
 */
function catchParseError(
	params: CatchParseErrorParams,
): TsInspectCommandError | undefined {
	const {
		tokens,
	}: CatchParseErrorParams = params;
	let caughtError: TsInspectCommandError | undefined;
	try {
		parseTsInspectArguments(
			tokens,
		);
	} catch (error) {
		caughtError = error as TsInspectCommandError;
	}
	return caughtError;
}

describe(
	"parseTsInspectArguments with valid tokens",
	(): void => {
		it(
			"parses a command and its argument",
			(): void => {
				const parsed: TsInspectParsedArguments = parseTsInspectArguments([
					"type",
					"getUserById",
				]);

				expect(parsed).toEqual({
					command: "type",
					argument: "getUserById",
				});
			},
		);

		it(
			"parses a file-path argument for the imports command",
			(): void => {
				const parsed: TsInspectParsedArguments = parseTsInspectArguments([
					"imports",
					"tests/fixtures/sample-project.ts",
				]);

				expect(parsed).toEqual({
					command: "imports",
					argument: "tests/fixtures/sample-project.ts",
				});
			},
		);

		it(
			"accepts a command without an argument and defaults it to an empty string",
			(): void => {
				const parsed: TsInspectParsedArguments = parseTsInspectArguments([
					"type",
				]);

				expect(parsed.command).toBe("type");
				expect(parsed.argument).toBe("");
			},
		);

		it(
			"uses only the first two positional tokens and ignores the rest",
			(): void => {
				const parsed: TsInspectParsedArguments = parseTsInspectArguments([
					"type",
					"getUserById",
					"extra",
				]);

				expect(parsed).toEqual({
					command: "type",
					argument: "getUserById",
				});
			},
		);
	},
);

describe(
	"parseTsInspectArguments with invalid tokens",
	(): void => {
		it(
			"throws a TsInspectCommandError with code INVALID_COMMAND when no command is provided",
			(): void => {
				const caughtError: TsInspectCommandError | undefined = catchParseError({
					tokens: [],
				});

				expect(caughtError).toBeInstanceOf(TsInspectCommandError);
				expect(caughtError?.code).toBe("INVALID_COMMAND");
				expect(caughtError?.message).toBe("No command provided. Expected one of: params, return, properties, type, signature, definition, at, imports, exports. Or run \"ts-inspect setup\" to install AI agent rules.");
			},
		);

		it(
			"throws a TsInspectCommandError with code INVALID_COMMAND for an unknown command",
			(): void => {
				const caughtError: TsInspectCommandError | undefined = catchParseError({
					tokens: [
						"bogus",
					],
				});

				expect(caughtError?.code).toBe("INVALID_COMMAND");
				expect(caughtError?.message).toBe("Unknown command \"bogus\". Expected one of: params, return, properties, type, signature, definition, at, imports, exports. Or run \"ts-inspect setup\" to install AI agent rules.");
			},
		);
	},
);
