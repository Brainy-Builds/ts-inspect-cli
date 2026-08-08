import {
	mkdtempSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import {
	tmpdir,
} from "node:os";
import {
	join,
} from "node:path";

import {
	afterEach,
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectErrorResult,
	TsInspectResult,
} from "@types-internal/result-types";

import {
	runTsInspect,
} from "@cli/run-ts-inspect";

const ORIGINAL_CWD: string = process.cwd();

/** Tracked temporary directories created by the project-failure test. */
const TEMP_ROOTS: string[] = [];

/** Number of candidate declarations for the SharedRecord merged symbol. */
const SHARED_RECORD_CANDIDATE_COUNT: number = 2;

/**
 * Restore the original working directory after a temporary-chdir test.
 *
 * @returns {void}
 */
function restoreEnvironment(): void {
	process.chdir(
		ORIGINAL_CWD,
	);
	for (
		let index: number = 0;
		index < TEMP_ROOTS.length;
		index++
	) {
		const rootDir: string = TEMP_ROOTS[index];
		rmSync(
			rootDir,
			{
				recursive: true,
				force: true,
			},
		);
	}
	TEMP_ROOTS.length = 0;
}

afterEach(
	(): void => {
		restoreEnvironment();
	},
);

describe(
	"cli integration command and argument errors",
	(): void => {
		it(
			"returns a failure envelope with code INVALID_COMMAND for an unknown command",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([
					"nonexistent",
				]);

				expect(envelope.ok).toBe(false);
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("INVALID_COMMAND");
				expect(error.message).toContain("Unknown command");
				expect(envelope.command).toBe("at");
			},
		);

		it(
			"returns a failure envelope with code INVALID_COMMAND for a missing command",
			async (): Promise<void> => {
				const envelope: TsInspectResult = await runTsInspect([]);

				expect(envelope.ok).toBe(false);
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("INVALID_COMMAND");
				expect(error.message).toContain("No command provided");
			},
		);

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
			},
		);

		it(
			"returns a failure envelope with code AMBIGUOUS_SYMBOL for a merged declaration",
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

		it(
			"returns a failure envelope with code UNSUPPORTED_DECLARATION for a const symbol",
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
			},
		);
	},
);

describe(
	"cli integration location and inspection errors",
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
			},
		);

		it(
			"returns a failure envelope with code SIGNATURE_NOT_FOUND for a type without signatures",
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
			},
		);

		it(
			"returns a failure envelope with code INSPECTION_FAILED for an unresolvable type location",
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

		it(
			"returns a failure envelope with code PROJECT_INITIALIZATION_FAILED without a tsconfig",
			async (): Promise<void> => {
				const rootDir: string = mkdtempSync(
					join(
						tmpdir(),
						"ts-inspect-cli-",
					),
				);
				TEMP_ROOTS.push(rootDir);
				writeFileSync(
					join(
						rootDir,
						"package.json",
					),
					"{}",
				);
				process.chdir(
					rootDir,
				);

				const envelope: TsInspectResult = await runTsInspect([
					"params",
					"runParamsCommand",
				]);

				expect(envelope.ok).toBe(false);
				expect(envelope.command).toBe("params");
				const error: TsInspectErrorResult["error"] = (
					envelope as TsInspectErrorResult
				).error;
				expect(error.code).toBe("PROJECT_INITIALIZATION_FAILED");
				expect(error.message).toContain("tsconfig.json");
			},
		);
	},
);
