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
	TsInspectSignatureResult,
} from "@types-internal/signature-types";

import {
	runTsInspect,
} from "@cli/run-ts-inspect";

describe(
	"signature command success envelope",
	(): void => {
		it(
			"returns a success envelope for a real function symbol",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"signature",
					"runTsInspect",
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("signature");
				expect((envelope as TsInspectSuccessResult).query).toEqual({
					symbol: "runTsInspect",
					location: undefined,
					file: undefined,
				});

				const result: TsInspectSignatureResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectSignatureResult;
				expect(result.symbol).toBe("runTsInspect");
				expect(result.kind).toBe("FunctionDeclaration");
				expect(result.location).toEqual({
					file: "src/cli/run-ts-inspect.ts",
					line: 88,
					column: 1,
				});
				expect(result.constructSignatures).toEqual([]);
			},
		);

		it(
			"describes the call signature of runTsInspect",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"signature",
					"runTsInspect",
				]);

				const result: TsInspectSignatureResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectSignatureResult;
				expect(result.callSignatures.length).toBe(1);

				const signature: TsInspectSignatureResult["callSignatures"][number] = result.callSignatures[0];
				expect(signature.typeParameters).toEqual([]);
				expect(signature.parameters).toEqual([
					{
						name: "tokens",
						type: {
							text: "string[]",
							truncated: false,
						},
						optional: false,
						rest: false,
					},
				]);
				expect(signature.returnType).toEqual({
					text: "Promise<TsInspectResult>",
					truncated: false,
				});
			},
		);

		it(
			"resolves signatures from a file:line:column location",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"signature",
					"src/cli/run-ts-inspect.ts:88:1",
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("signature");

				const result: TsInspectSignatureResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectSignatureResult;
				expect(result.symbol).toBe("runTsInspect");
				expect(result.kind).toBe("FunctionDeclaration");
				expect(result.callSignatures.length).toBe(1);
			},
		);

		it(
			"matches the full DTO snapshot for the runTsInspect signatures",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"signature",
					"runTsInspect",
				]);

				expect(envelope).toMatchSnapshot();
			},
		);
	},
);

describe(
	"signature command failure envelopes",
	(): void => {
		it(
			"returns a failure envelope with code SIGNATURE_NOT_FOUND for a symbol without signatures",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"signature",
					"TsInspectSuccessResult",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("signature");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("SIGNATURE_NOT_FOUND");
				expect(error.message).toBe("No call or construct signatures were found for TsInspectSuccessResult.");
			},
		);

		it(
			"returns a failure envelope with code SIGNATURE_NOT_FOUND for a variable symbol",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"signature",
					"TS_INSPECT_COMMANDS",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("signature");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("SIGNATURE_NOT_FOUND");
			},
		);

		it(
			"returns a failure envelope with code INVALID_LOCATION for a malformed location",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"signature",
					"src/cli/parse-arguments.ts:abc:def",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("signature");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("INVALID_LOCATION");
			},
		);
	},
);
