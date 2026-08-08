import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectErrorResult,
	TsInspectResult,
	TsInspectSuccessResult,
} from "@types-internal/result-types";
import type {
	TsInspectReturnResult,
} from "@types-internal/return-types";

import {
	runTsInspect,
} from "@cli/run-ts-inspect";

/** Location of the runTsInspect declaration in src. */
const RUN_TS_INSPECT_LOCATION: {
	file: string;
	line: number;
	column: number;
} = {
	file: "src/cli/run-ts-inspect.ts",
	line: 88,
	column: 1,
};

describe(
	"return command integration",
	(): void => {
		it(
			"returns a success envelope for a synchronous function symbol",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"return",
					"runReturnCommand",
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("return");
				expect((envelope as TsInspectSuccessResult).query).toEqual({
					symbol: "runReturnCommand",
					location: undefined,
					file: undefined,
				});

				const result: TsInspectReturnResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectReturnResult;
				expect(result.symbol).toBe("runReturnCommand");
				expect(result.kind).toBe("FunctionDeclaration");
				expect(result.returnType).toEqual({
					text: "TsInspectCommandResult",
					truncated: false,
				});
				expect(result.async).toBe(false);
				expect(result.promise).toBe(false);
				expect(result.promisePayload).toBe(undefined);
			},
		);

		it(
			"reports an async Promise return type for the runTsInspect function",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"return",
					"runTsInspect",
				]);

				expect(envelope.ok).toBe(true);

				const result: TsInspectReturnResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectReturnResult;
				expect(result.symbol).toBe("runTsInspect");
				expect(result.location).toEqual(RUN_TS_INSPECT_LOCATION);
				expect(result.returnType).toEqual({
					text: "Promise<TsInspectResult>",
					truncated: false,
				});
				expect(result.async).toBe(true);
				expect(result.promise).toBe(true);
				expect(result.promisePayload).toEqual({
					text: "TsInspectResult",
					truncated: false,
				});
			},
		);

		it(
			"returns a failure envelope with code UNSUPPORTED_DECLARATION for a variable symbol",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"return",
					"TS_INSPECT_COMMANDS",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("return");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("UNSUPPORTED_DECLARATION");
				expect(error.message).toBe("The symbol TS_INSPECT_COMMANDS is not a function-like declaration.");
			},
		);

		it(
			"returns a failure envelope with code SYMBOL_NOT_FOUND for a missing symbol",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"return",
					"doesNotExistXYZ",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("return");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("SYMBOL_NOT_FOUND");
			},
		);
	},
);
