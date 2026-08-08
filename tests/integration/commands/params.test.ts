import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectParameterDescription,
	TsInspectParamsResult,
} from "@types-internal/parameter-types";
import type {
	TsInspectErrorResult,
	TsInspectResult,
	TsInspectSuccessResult,
} from "@types-internal/result-types";

import {
	runTsInspect,
} from "@cli/run-ts-inspect";

/** Location of the runParamsCommand declaration in src. */
const RUN_PARAMS_COMMAND_LOCATION: {
	file: string;
	line: number;
	column: number;
} = {
	file: "src/handlers/run-params-command.ts",
	line: 43,
	column: 1,
};

/** Location of the runTypeCommand declaration in src. */
const RUN_TYPE_COMMAND_LOCATION: {
	file: string;
	line: number;
	column: number;
} = {
	file: "src/handlers/run-type-command.ts",
	line: 215,
	column: 1,
};

/** Number of candidate declarations for the SharedRecord merged symbol. */
const SHARED_RECORD_CANDIDATE_COUNT: number = 2;

describe(
	"params command success envelope",
	(): void => {
		it(
			"returns a success envelope for a real function symbol",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"params",
					"runParamsCommand",
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("params");
				expect((envelope as TsInspectSuccessResult).query).toEqual({
					symbol: "runParamsCommand",
					location: undefined,
					file: undefined,
				});

				const result: TsInspectParamsResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectParamsResult;
				expect(result.symbol).toBe("runParamsCommand");
				expect(result.kind).toBe("FunctionDeclaration");
				expect(result.location).toEqual(RUN_PARAMS_COMMAND_LOCATION);
				expect(result.parameters.length).toBeGreaterThan(0);
			},
		);

		it(
			"describes the object params argument of runParamsCommand",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"params",
					"runParamsCommand",
				]);

				const result: TsInspectParamsResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectParamsResult;
				const paramsParameter: TsInspectParameterDescription = result.parameters[0];
				expect(paramsParameter.name).toBe("params");
				expect(paramsParameter.type).toEqual({
					text: "RunSymbolCommandParams",
					truncated: false,
				});
				expect(paramsParameter.optional).toBe(false);
				expect(paramsParameter.rest).toBe(false);
				expect(paramsParameter.properties.length).toBeGreaterThan(0);
			},
		);

		it(
			"matches the full DTO snapshot for runParamsCommand",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"params",
					"runParamsCommand",
				]);

				expect(envelope).toMatchSnapshot();
			},
		);

		it(
			"returns a success envelope for the runTypeCommand function symbol",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"params",
					"runTypeCommand",
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("params");

				const result: TsInspectParamsResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectParamsResult;
				expect(result.symbol).toBe("runTypeCommand");
				expect(result.kind).toBe("FunctionDeclaration");
				expect(result.location).toEqual(RUN_TYPE_COMMAND_LOCATION);
				expect(result.parameters.length).toBe(1);
			},
		);
	},
);

describe(
	"params command failure envelopes",
	(): void => {
		it(
			"returns a failure envelope with code SYMBOL_NOT_FOUND for a missing symbol",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"params",
					"doesNotExistXYZ",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("params");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("SYMBOL_NOT_FOUND");
				expect(error.message).toBe("No project symbol named doesNotExistXYZ was found.");
				expect(error.candidates).toBe(undefined);
			},
		);

		it(
			"returns a failure envelope with code UNSUPPORTED_DECLARATION for a variable symbol",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"params",
					"TS_INSPECT_COMMANDS",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("params");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("UNSUPPORTED_DECLARATION");
				expect(error.message).toBe("The symbol TS_INSPECT_COMMANDS is not a function-like declaration.");
			},
		);

		it(
			"returns a failure envelope with code AMBIGUOUS_SYMBOL for the SharedRecord merged declaration",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"params",
					"SharedRecord",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("params");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("AMBIGUOUS_SYMBOL");
				expect(error.candidates?.length).toBe(SHARED_RECORD_CANDIDATE_COUNT);
			},
		);
	},
);
