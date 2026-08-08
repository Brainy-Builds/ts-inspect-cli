import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectPropertiesResult,
} from "@types-internal/property-types";
import type {
	TsInspectErrorResult,
	TsInspectResult,
	TsInspectSuccessResult,
} from "@types-internal/result-types";

import {
	runTsInspect,
} from "@cli/run-ts-inspect";

/** The number of error code variants in the TsInspectErrorCode union. */
const ERROR_CODE_VARIANT_COUNT: number = 13;

/** Number of fields declared on the TsInspectSuccessResult interface. */
const SUCCESS_RESULT_FIELD_COUNT: number = 4;

/** Minimum number of properties expected on the TsInspectCommandError class. */
const COMMAND_ERROR_PROPERTY_MIN_COUNT: number = 2;

describe(
	"properties command success envelope",
	(): void => {
		it(
			"returns a success envelope for the TsInspectSuccessResult interface",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"properties",
					"TsInspectSuccessResult",
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("properties");
				expect((envelope as TsInspectSuccessResult).query).toEqual({
					symbol: "TsInspectSuccessResult",
					location: undefined,
					file: undefined,
				});

				const result: TsInspectPropertiesResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectPropertiesResult;
				expect(result.symbol).toBe("TsInspectSuccessResult");
				expect(result.kind).toBe("InterfaceDeclaration");
				expect(result.resolvedType).toEqual({
					display: "TsInspectSuccessResult",
					resolved: "TsInspectSuccessResult",
					kind: "object",
					union: false,
					intersection: false,
					alias: undefined,
					truncated: false,
				});
				expect(result.unionMembers).toBe(undefined);
				expect(result.intersectionMembers).toBe(undefined);
			},
		);

		it(
			"lists the four fields of TsInspectSuccessResult",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"properties",
					"TsInspectSuccessResult",
				]);

				const result: TsInspectPropertiesResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectPropertiesResult;
				expect(result.properties.length).toBe(SUCCESS_RESULT_FIELD_COUNT);
				const propertyNames: string[] = [];
				for (
					let propertyIndex: number = 0;
					propertyIndex < result.properties.length;
					propertyIndex++
				) {
					const property: TsInspectPropertiesResult["properties"][number] = result.properties[propertyIndex];
					propertyNames.push(property.name);
				}
				expect(propertyNames).toEqual([
					"ok",
					"command",
					"query",
					"result",
				]);
			},
		);

		it(
			"returns a success envelope for the TsInspectCommandError class",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"properties",
					"TsInspectCommandError",
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("properties");

				const result: TsInspectPropertiesResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectPropertiesResult;
				expect(result.symbol).toBe("TsInspectCommandError");
				expect(result.kind).toBe("ClassDeclaration");
				expect(result.properties.length).toBeGreaterThanOrEqual(COMMAND_ERROR_PROPERTY_MIN_COUNT);
			},
		);

		it(
			"returns union members for the TsInspectErrorCode union type",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"properties",
					"TsInspectErrorCode",
				]);

				expect(envelope.ok).toBe(true);

				const result: TsInspectPropertiesResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectPropertiesResult;
				expect(result.symbol).toBe("TsInspectErrorCode");
				expect(result.kind).toBe("TypeAliasDeclaration");
				expect(result.resolvedType.union).toBe(true);
				expect(result.resolvedType.kind).toBe("union");
				expect(result.resolvedType.alias).toBe("TsInspectErrorCode");
				expect(result.properties).toEqual([]);
				expect(result.unionMembers?.length).toBe(ERROR_CODE_VARIANT_COUNT);
				expect(result.unionMembers?.[0].display).toBe("\"INVALID_COMMAND\"");
			},
		);
	},
);

describe(
	"properties command failure envelopes",
	(): void => {
		it(
			"returns a failure envelope with code SYMBOL_NOT_FOUND for a missing symbol",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"properties",
					"doesNotExistXYZ",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("properties");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("SYMBOL_NOT_FOUND");
			},
		);
	},
);
