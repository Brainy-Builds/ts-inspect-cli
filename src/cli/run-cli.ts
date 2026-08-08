import type {
	TsInspectResult,
} from "@types-internal/result-types.js";

import {
	TS_INSPECT_EXIT_CODE_FAILURE,
	TS_INSPECT_EXIT_CODE_SUCCESS,
	TS_INSPECT_PROCESS_ARGV_TOKEN_OFFSET,
} from "@config/TsInspect-config.js";

import {
	runTsInspect,
} from "./run-ts-inspect.js";
import {
	serializeTsInspectResult,
} from "./serialize-result.js";

/**
 * CLI entry: run the inspection, write the JSON envelope to stdout, and set
 * the process exit code. Stdout carries exclusively the machine-readable
 * result; diagnostics never mix in.
 *
 * @param {string[]} argv - The raw process argument vector.
 * @returns {Promise<void>}
 */
async function runCli(
	argv: string[],
): Promise<void> {
	const tokens: string[] = argv.slice(TS_INSPECT_PROCESS_ARGV_TOKEN_OFFSET);

	const envelope: TsInspectResult = await runTsInspect(
		tokens,
	);

	serializeTsInspectResult(
		envelope,
	);

	if (
		envelope.ok === true
	) {
		process.exitCode = TS_INSPECT_EXIT_CODE_SUCCESS;
	} else {
		process.exitCode = TS_INSPECT_EXIT_CODE_FAILURE;
	}
}

export {
	runCli,
};
