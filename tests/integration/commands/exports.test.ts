import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectExportDescription,
	TsInspectExportsResult,
} from "@types-internal/exports-types";
import type {
	TsInspectErrorResult,
	TsInspectResult,
	TsInspectSuccessResult,
} from "@types-internal/result-types";

import {
	runTsInspect,
} from "@cli/run-ts-inspect";

/** Repo-relative path of the commands-types source file. */
const COMMANDS_TYPES_FILE_PATH: string = "src/types/commands-types.ts";

/** Repo-relative path of the index source file. */
const INDEX_FILE_PATH: string = "src/index.ts";

describe(
	"exports command success envelope",
	(): void => {
		it(
			"returns a success envelope for a file with named exports",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"exports",
					COMMANDS_TYPES_FILE_PATH,
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("exports");
				expect((envelope as TsInspectSuccessResult).query).toEqual({
					symbol: undefined,
					location: undefined,
					file: COMMANDS_TYPES_FILE_PATH,
				});

				const result: TsInspectExportsResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectExportsResult;
				expect(result.file).toBe(COMMANDS_TYPES_FILE_PATH);
				expect(result.exports.length).toBeGreaterThan(0);
				expect(result.defaultExport).toBe(undefined);
			},
		);

		it(
			"reports the named exports of commands-types",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"exports",
					COMMANDS_TYPES_FILE_PATH,
				]);

				const result: TsInspectExportsResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectExportsResult;
				const exportNames: string[] = [];
				for (
					let exportIndex: number = 0;
					exportIndex < result.exports.length;
					exportIndex++
				) {
					const exportDescription: TsInspectExportsResult["exports"][number] = result.exports[exportIndex];
					exportNames.push(exportDescription.name);
				}
				expect(exportNames).toContain("TsInspectCommand");
				expect(exportNames).toContain("TsInspectCommandError");
				expect(exportNames).toContain("TsInspectParsedArguments");
			},
		);

		it(
			"classifies the TsInspectCommand type export as a type export",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"exports",
					COMMANDS_TYPES_FILE_PATH,
				]);

				const result: TsInspectExportsResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectExportsResult;
				const commandExport: TsInspectExportDescription | undefined = findExportByName(
					{
						exportList: result.exports,
						name: "TsInspectCommand",
					},
				);
				expect(commandExport).not.toBe(undefined);
				expect(commandExport?.valueOrType).toBe("type");
				expect(commandExport?.reexported).toBe(false);
			},
		);

		it(
			"reports the re-exported symbols of the index entry point",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"exports",
					INDEX_FILE_PATH,
				]);

				expect(envelope.ok).toBe(true);

				const result: TsInspectExportsResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectExportsResult;
				expect(result.file).toBe(INDEX_FILE_PATH);
				expect(result.exports.length).toBeGreaterThan(0);

				const runTsInspectExport: TsInspectExportDescription | undefined = findExportByName(
					{
						exportList: result.exports,
						name: "runTsInspect",
					},
				);
				expect(runTsInspectExport).not.toBe(undefined);
				expect(runTsInspectExport?.location?.file).toBe("src/cli/run-ts-inspect.ts");
			},
		);
	},
);

describe(
	"exports command failure envelopes",
	(): void => {
		it(
			"returns a failure envelope with code FILE_NOT_FOUND for a missing file",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"exports",
					"nonexistent.ts",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("exports");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("FILE_NOT_FOUND");
			},
		);
	},
);

/**
 * Find the export description with the given name, if any.
 *
 * @param {FindExportByNameParams} params - The export list and target name.
 * @returns {TsInspectExportDescription | undefined} The matching export, or undefined.
 */
function findExportByName(
	params: FindExportByNameParams,
): TsInspectExportDescription | undefined {
	const {
		exportList,
		name,
	}: FindExportByNameParams = params;
	let matchingExport: TsInspectExportDescription | undefined;
	for (
		let exportIndex: number = 0;
		exportIndex < exportList.length;
		exportIndex++
	) {
		const exportDescription: TsInspectExportDescription = exportList[exportIndex];
		if (
			exportDescription.name === name
		) {
			matchingExport = exportDescription;
			break;
		}
	}
	return matchingExport;
}

/** Parameters for the findExportByName helper. */
interface FindExportByNameParams {
	exportList: TsInspectExportDescription[];
	name: string;
}
