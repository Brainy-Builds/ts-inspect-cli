import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectDefinitionResult,
} from "@types-internal/definition-types";
import type {
	TsInspectErrorResult,
	TsInspectResult,
	TsInspectSuccessResult,
} from "@types-internal/result-types";

import {
	runTsInspect,
} from "@cli/run-ts-inspect";

/** Number of candidate declarations for the SharedRecord merged symbol. */
const SHARED_RECORD_CANDIDATE_COUNT: number = 2;

describe(
	"definition command integration",
	(): void => {
		it(
			"returns a success envelope for a real function symbol",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"definition",
					"runTsInspect",
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("definition");
				expect((envelope as TsInspectSuccessResult).query).toEqual({
					symbol: "runTsInspect",
					location: undefined,
					file: undefined,
				});

				const result: TsInspectDefinitionResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectDefinitionResult;
				expect(result.symbol).toBe("runTsInspect");
				expect(result.declarations.length).toBe(1);
				expect(result.declarations[0]).toEqual({
					kind: "FunctionDeclaration",
					location: {
						file: "src/cli/run-ts-inspect.ts",
						line: 88,
						column: 1,
					},
					external: false,
				});
			},
		);

		it(
			"reports the class declaration of TsInspectCommandError",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"definition",
					"TsInspectCommandError",
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("definition");

				const result: TsInspectDefinitionResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectDefinitionResult;
				expect(result.symbol).toBe("TsInspectCommandError");
				expect(result.declarations.length).toBe(1);
				expect(result.declarations[0].kind).toBe("ClassDeclaration");
				expect(result.declarations[0].location.file).toBe("src/types/commands-types.ts");
			},
		);

		it(
			"returns a failure envelope with code SYMBOL_NOT_FOUND for a missing symbol",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"definition",
					"doesNotExistXYZ",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("definition");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("SYMBOL_NOT_FOUND");
			},
		);

		it(
			"returns a failure envelope with code AMBIGUOUS_SYMBOL for the SharedRecord merged declaration",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"definition",
					"SharedRecord",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("definition");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("AMBIGUOUS_SYMBOL");
				expect(error.candidates?.length).toBe(SHARED_RECORD_CANDIDATE_COUNT);
			},
		);
	},
);
