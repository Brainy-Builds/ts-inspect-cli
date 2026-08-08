import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectAtResult,
} from "@types-internal/location-types";
import type {
	TsInspectErrorResult,
	TsInspectResult,
	TsInspectSuccessResult,
} from "@types-internal/result-types";

import {
	runTsInspect,
} from "@cli/run-ts-inspect";

/** Location of the parseTsInspectArguments function declaration in src. */
const PARSE_ARGUMENTS_FUNCTION_LOCATION: string = "src/cli/parse-arguments.ts:28:1";

/** One-based line of the parseTsInspectArguments function declaration. */
const PARSE_ARGUMENTS_FUNCTION_LINE: number = 28;

/** One-based column of the parseTsInspectArguments function declaration. */
const PARSE_ARGUMENTS_FUNCTION_COLUMN: number = 1;

/** Location of the TS_INSPECT_COMMANDS identifier in src. */
const TS_INSPECT_COMMANDS_IDENTIFIER_LOCATION: string = "src/cli/parse-arguments.ts:15:2";

/** Location of the runParamsCommand function declaration in src. */
const RUN_PARAMS_COMMAND_FUNCTION_LOCATION: string = "src/handlers/run-params-command.ts:43:1";

describe(
	"at command integration",
	(): void => {
		it(
			"returns a success envelope for a function declaration location",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"at",
					PARSE_ARGUMENTS_FUNCTION_LOCATION,
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("at");
				expect((envelope as TsInspectSuccessResult).query).toEqual({
					symbol: undefined,
					location: PARSE_ARGUMENTS_FUNCTION_LOCATION,
					file: undefined,
				});

				const result: TsInspectAtResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectAtResult;
				expect(result.file).toBe("src/cli/parse-arguments.ts");
				expect(result.line).toBe(PARSE_ARGUMENTS_FUNCTION_LINE);
				expect(result.column).toBe(PARSE_ARGUMENTS_FUNCTION_COLUMN);
				expect(result.nodeKind).toBe("FunctionDeclaration");
				expect(result.symbol).toBe("parseTsInspectArguments");
				expect(result.definitions.length).toBe(1);
			},
		);

		it(
			"returns a success envelope for an identifier location",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"at",
					TS_INSPECT_COMMANDS_IDENTIFIER_LOCATION,
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("at");

				const result: TsInspectAtResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectAtResult;
				expect(result.nodeKind).toBe("Identifier");
				expect(result.nodeText.text).toBe("TS_INSPECT_COMMANDS");
				expect(result.nodeText.truncated).toBe(false);
				expect(result.symbol).toBe("TS_INSPECT_COMMANDS");
			},
		);

		it(
			"matches the full DTO snapshot for a function declaration location",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"at",
					RUN_PARAMS_COMMAND_FUNCTION_LOCATION,
				]);

				expect(envelope).toMatchSnapshot();
			},
		);

		it(
			"returns a failure envelope with code INVALID_LOCATION for a malformed location",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"at",
					"src/cli/parse-arguments.ts:abc:def",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("at");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("INVALID_LOCATION");
				expect(error.message).toBe("The location src/cli/parse-arguments.ts:abc:def could not be resolved.");
			},
		);

		it(
			"returns a failure envelope with code INVALID_LOCATION for an out-of-range column",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"at",
					"src/cli/parse-arguments.ts:5:999",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("at");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("INVALID_LOCATION");
			},
		);
	},
);
