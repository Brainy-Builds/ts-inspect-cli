import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectImportDescription,
	TsInspectImportsResult,
} from "@types-internal/imports-types";
import type {
	TsInspectErrorResult,
	TsInspectResult,
	TsInspectSuccessResult,
} from "@types-internal/result-types";

import {
	runTsInspect,
} from "@cli/run-ts-inspect";

/** Repo-relative path of the parse-arguments source file. */
const PARSE_ARGUMENTS_FILE_PATH: string = "src/cli/parse-arguments.ts";

/** Repo-relative path of the error-code-types source file. */
const ERROR_CODE_TYPES_FILE_PATH: string = "src/types/error-code-types.ts";

describe(
	"imports command success envelope",
	(): void => {
		it(
			"returns a success envelope for a real file with imports",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"imports",
					PARSE_ARGUMENTS_FILE_PATH,
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("imports");
				expect((envelope as TsInspectSuccessResult).query).toEqual({
					symbol: undefined,
					location: undefined,
					file: PARSE_ARGUMENTS_FILE_PATH,
				});

				const result: TsInspectImportsResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectImportsResult;
				expect(result.file).toBe(PARSE_ARGUMENTS_FILE_PATH);
				expect(result.imports.length).toBeGreaterThan(0);
			},
		);

		it(
			"describes the external node:util import of parse-arguments",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"imports",
					PARSE_ARGUMENTS_FILE_PATH,
				]);

				const result: TsInspectImportsResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectImportsResult;
				const nodeUtilImport: TsInspectImportDescription | undefined = findImportByModuleSpecifier(
					{
						imports: result.imports,
						moduleSpecifier: "node:util",
					},
				);
				expect(nodeUtilImport).not.toBe(undefined);
				expect(nodeUtilImport?.external).toBe(true);
				expect(nodeUtilImport?.inProject).toBe(false);
				expect(nodeUtilImport?.usesAlias).toBe(false);
				expect(nodeUtilImport?.namedImports).toContainEqual({
					name: "parseArgs",
					alias: undefined,
					typeOnly: false,
				});
			},
		);

		it(
			"describes the alias import of parse-arguments",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"imports",
					PARSE_ARGUMENTS_FILE_PATH,
				]);

				const result: TsInspectImportsResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectImportsResult;
				const aliasImport: TsInspectImportDescription | undefined = findImportByModuleSpecifier(
					{
						imports: result.imports,
						moduleSpecifier: "@config/TsInspect-config",
					},
				);
				expect(aliasImport).not.toBe(undefined);
				expect(aliasImport?.external).toBe(false);
				expect(aliasImport?.inProject).toBe(true);
				expect(aliasImport?.usesAlias).toBe(true);
				expect(aliasImport?.resolvedPath).toBe("src/config/TsInspect-config.ts");
			},
		);

		it(
			"returns an empty imports list for a file without imports",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"imports",
					ERROR_CODE_TYPES_FILE_PATH,
				]);

				expect(envelope.ok).toBe(true);
				expect(envelope.command).toBe("imports");

				const result: TsInspectImportsResult = (
					envelope as TsInspectSuccessResult
				).result as TsInspectImportsResult;
				expect(result.file).toBe(ERROR_CODE_TYPES_FILE_PATH);
				expect(result.imports).toEqual([]);
			},
		);
	},
);

describe(
	"imports command failure envelopes",
	(): void => {
		it(
			"returns a failure envelope with code FILE_NOT_FOUND for a missing file",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"imports",
					"nonexistent.ts",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("imports");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("FILE_NOT_FOUND");
				expect(error.message).toBe("The file nonexistent.ts could not be loaded.");
			},
		);
	},
);

/**
 * Find the import description with the given module specifier, if any.
 *
 * @param {FindImportByModuleSpecifierParams} params - The import list and target specifier.
 * @returns {TsInspectImportDescription | undefined} The matching import, or undefined.
 */
function findImportByModuleSpecifier(
	params: FindImportByModuleSpecifierParams,
): TsInspectImportDescription | undefined {
	const {
		imports,
		moduleSpecifier,
	}: FindImportByModuleSpecifierParams = params;
	let matchingImport: TsInspectImportDescription | undefined;
	for (
		let importIndex: number = 0;
		importIndex < imports.length;
		importIndex++
	) {
		const importDescription: TsInspectImportDescription = imports[importIndex];
		if (
			importDescription.moduleSpecifier === moduleSpecifier
		) {
			matchingImport = importDescription;
			break;
		}
	}
	return matchingImport;
}

/** Parameters for the findImportByModuleSpecifier helper. */
interface FindImportByModuleSpecifierParams {
	imports: TsInspectImportDescription[];
	moduleSpecifier: string;
}
