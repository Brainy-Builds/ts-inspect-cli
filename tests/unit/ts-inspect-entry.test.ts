
import {
	realpathSync,
} from "node:fs";
import {
	resolve,
} from "node:path";

import {
	afterEach,
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from "vitest";

import {
	TS_INSPECT_EXIT_CODE_FAILURE,
} from "@config/TsInspect-config";

import {
	runCli,
} from "@cli/run-cli";

import type {
	Mock,
} from "vitest";

vi.mock(
	"@cli/run-cli",
	(): Record<string, Mock> => ({
		runCli: vi.fn(),
	}),
);

const ENTRY_MODULE_PATH: string = resolve(
	"src",
	"ts-inspect.ts",
);

const EXTRA_ARGV_TOKEN: string = "extra-token";

const FOREIGN_SCRIPT_PATH: string = resolve(
	"package.json",
);

const RUNTIME_ERROR_MESSAGE: string = "probe runtime failure";

const RUNTIME_ERROR_STDERR_TEXT: string = `Error: ${RUNTIME_ERROR_MESSAGE}\n`;

beforeEach(
	(): void => {
		vi.mocked(runCli).mockReset();
		process.exitCode = TS_INSPECT_EXIT_CODE_FAILURE;
	},
);

afterEach(
	(): void => {
		process.exitCode = TS_INSPECT_EXIT_CODE_FAILURE;
	},
);

describe(
	"ts-inspect CLI bin entry",
	(): void => {
		it(
			"does not invoke runCli when the module is not the main entry",
			async (): Promise<void> => {
				vi.resetModules();
				process.argv = [
					process.execPath,
					FOREIGN_SCRIPT_PATH,
					EXTRA_ARGV_TOKEN,
				];

				await import("../../src/ts-inspect");

				expect(vi.mocked(runCli)).not.toHaveBeenCalled();
			},
		);

		it(
			"invokes runCli with process.argv when this module is the main entry",
			async (): Promise<void> => {
				vi.resetModules();
				const entryRealPath: string = realpathSync(ENTRY_MODULE_PATH);
				process.argv = [
					process.execPath,
					entryRealPath,
					EXTRA_ARGV_TOKEN,
				];

				await import("../../src/ts-inspect");

				expect(vi.mocked(runCli)).toHaveBeenCalledTimes(1);
				expect(vi.mocked(runCli)).toHaveBeenCalledWith([
					process.execPath,
					entryRealPath,
					EXTRA_ARGV_TOKEN,
				]);
			},
		);

		it(
			"writes the error to stderr and sets the failure exit code when runCli throws",
			async (): Promise<void> => {
				vi.resetModules();
				const entryRealPath: string = realpathSync(ENTRY_MODULE_PATH);
				process.argv = [
					process.execPath,
					entryRealPath,
					EXTRA_ARGV_TOKEN,
				];
				const stderrWrite: Mock = vi.spyOn(
					process.stderr,
					"write",
				).mockImplementation(
					(): boolean => true,
				);
				vi.mocked(runCli).mockRejectedValue(
					new Error(RUNTIME_ERROR_MESSAGE),
				);

				await import("../../src/ts-inspect");

				expect(vi.mocked(runCli)).toHaveBeenCalledTimes(1);
				expect(stderrWrite).toHaveBeenCalledWith(RUNTIME_ERROR_STDERR_TEXT);
				expect(process.exitCode).toBe(TS_INSPECT_EXIT_CODE_FAILURE);
			},
		);

		it(
			"exports nothing when the module is not the main entry",
			async (): Promise<void> => {
				vi.resetModules();
				process.argv = [
					process.execPath,
					FOREIGN_SCRIPT_PATH,
					EXTRA_ARGV_TOKEN,
				];
				const entryModule: typeof import("../../src/ts-inspect") = await import("../../src/ts-inspect");

				const hasExports: boolean = (
					Object.keys(entryModule).length === 0
				);
				expect(hasExports).toBe(true);
			},
		);
	},
);
