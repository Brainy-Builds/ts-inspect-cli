#!/usr/bin/env node

import {
	realpathSync,
} from "node:fs";
import {
	pathToFileURL,
} from "node:url";

import {
	TS_INSPECT_EXIT_CODE_FAILURE,
	TS_INSPECT_PROCESS_ARGV_TOKEN_OFFSET,
} from "@config/TsInspect-config.js";

import {
	runCli,
} from "@cli/run-cli.js";

/**
 * Whether this module is the direct process entry point.
 *
 * Guards the CLI invocation so importing the module as a library (via the
 * `runTsInspect` API) does not execute the CLI as a side effect. The
 * argument path is realpath-resolved because npm bin shims invoke the
 * target through a symlink, while `import.meta.url` is already the real
 * file URL.
 */
const isMainEntry: boolean = (
	process.argv.length > TS_INSPECT_PROCESS_ARGV_TOKEN_OFFSET
	&& import.meta.url === pathToFileURL(
		realpathSync(process.argv[1]),
	).href
);
if (
	isMainEntry === true
) {
	try {
		await runCli(
			process.argv,
		);
	} catch (caughtError) {
		const errorMessage: string = String(caughtError);
		process.stderr.write(`${errorMessage}\n`);
		process.exitCode = TS_INSPECT_EXIT_CODE_FAILURE;
	}
}
