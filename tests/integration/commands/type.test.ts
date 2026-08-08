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
	TsInspectTypeResult,
} from "@types-internal/type-description-types";

import {
	runTsInspect,
} from "@cli/run-ts-inspect";

/** The number of error code variants in the TsInspectErrorCode union. */
const ERROR_CODE_VARIANT_COUNT: number = 13;

describe(
	"type command success envelope",
	(): void => {
		it(
			"returns a success envelope for a real function symbol",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"type",
					"runTsInspect",
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("type");
				expect((envelope as TsInspectSuccessResult).query).toEqual({
					symbol: "runTsInspect",
					location: undefined,
					file: undefined,
				});

				const result: TsInspectTypeResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectTypeResult;
				expect(result.symbol).toBe("runTsInspect");
				expect(result.nodeKind).toBe("FunctionDeclaration");
				expect(result.location).toEqual({
					file: "src/cli/run-ts-inspect.ts",
					line: 88,
					column: 1,
				});
				expect(result.type.display).toBe("typeof runTsInspect");
				expect(result.type.kind).toBe("object");
			},
		);

		it(
			"describes the resolved type of the TsInspectErrorCode union alias",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"type",
					"TsInspectErrorCode",
				]);

				expect(envelope.ok).toBe(true);

				const result: TsInspectTypeResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectTypeResult;
				expect(result.symbol).toBe("TsInspectErrorCode");
				expect(result.nodeKind).toBe("TypeAliasDeclaration");
				expect(result.type.union).toBe(true);
				expect(result.type.kind).toBe("union");
				expect(result.type.alias).toBe("TsInspectErrorCode");
				expect(result.type.resolved.split(" | ").length).toBe(ERROR_CODE_VARIANT_COUNT);
			},
		);

		it(
			"resolves the type of a node at a file:line:column location",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"type",
					"src/cli/parse-arguments.ts:28:1",
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("type");

				const result: TsInspectTypeResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectTypeResult;
				expect(result.symbol).toBe("parseTsInspectArguments");
				expect(result.nodeKind).toBe("FunctionDeclaration");
				expect(result.type.display).toBe("typeof parseTsInspectArguments");
			},
		);
	},
);

describe(
	"type command failure envelopes",
	(): void => {
		it(
			"returns a failure envelope with code SYMBOL_NOT_FOUND for a missing symbol",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"type",
					"doesNotExistXYZ",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("type");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("SYMBOL_NOT_FOUND");
			},
		);

		it(
			"returns a failure envelope with code INVALID_LOCATION for a malformed location",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"type",
					"src/cli/parse-arguments.ts:abc:def",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("type");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("INVALID_LOCATION");
			},
		);

		it(
			"returns a failure envelope with code INSPECTION_FAILED for a location without a resolvable type",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"type",
					"src/ts-inspect.ts:5:1",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("type");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("INSPECTION_FAILED");
			},
		);
	},
);
