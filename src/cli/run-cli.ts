import type {
	TsInspectResult,
} from "@types-internal/result-types";

import {
	SETUP_META_COMMAND,
} from "@config/setup-config";
import {
	TS_INSPECT_EXIT_CODE_FAILURE,
	TS_INSPECT_EXIT_CODE_SUCCESS,
	TS_INSPECT_PROCESS_ARGV_TOKEN_OFFSET,
} from "@config/TsInspect-config";

import {
	runTsInspect,
} from "./run-ts-inspect";
import {
	serializeTsInspectResult,
} from "./serialize-result";
import {
	runSetup,
} from "./setup";

/**
 * CLI entry: run the inspection, write the JSON envelope to stdout, and set
 * the process exit code. Stdout carries exclusively the machine-readable
 * result; diagnostics never mix in.
 *
 * The `setup` meta-command is routed before project initialization because it
 * does not require a `tsconfig.json` project and prints plain text, not JSON.
 *
 * @param {string[]} argv - The raw process argument vector.
 * @returns {Promise<void>}
 */
async function runCli(
	argv: string[],
): Promise<void> {
	const tokens: string[] = argv.slice(TS_INSPECT_PROCESS_ARGV_TOKEN_OFFSET);

	if (
		tokens.length > 0
		&& tokens[0] === SETUP_META_COMMAND
	) {
		await runSetup(
			tokens,
		);
		return;
	}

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
