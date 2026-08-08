import {
	parseArgs,
} from "node:util";

import {
	TsInspectCommandError,
} from "@/types/tools/TsInspect/TsInspect-types";

import type {
	TsInspectCommand,
	TsInspectParsedArguments,
} from "@/types/tools/TsInspect/TsInspect-types";

const TS_INSPECT_COMMANDS: TsInspectCommand[] = [
	"params",
	"return",
	"properties",
	"type",
	"signature",
	"definition",
	"at",
	"imports",
	"exports",
];

/**
 * Normalize the raw process argument vector into a parseable token list.
 * Drops the executable name and the script name, then returns the rest.
 *
 * @param {string[]} argv - The raw `process.argv` array.
 * @returns {string[]} The positional and flag tokens following the script name.
 */
function extractArgTokens(
	argv: string[],
): string[] {
	const tokens: string[] = argv.slice(2);
	return tokens;
}

/**
 * Parse the CLI arguments into a validated command plus a single argument.
 *
 * Uses Node's built-in `node:util` `parseArgs`; no third-party CLI framework.
 * The first positional token is the command, the second is its argument.
 *
 * @param {string[]} argv - The raw `process.argv` array.
 * @returns {TsInspectParsedArguments} The validated command and its argument.
 * @throws {TsInspectCommandError} When the command is missing or not one of the supported commands.
 */
function parseTsInspectArguments(
	argv: string[],
): TsInspectParsedArguments {
	const tokens: string[] = extractArgTokens(
		argv,
	);

	const parsed: {
		values: Record<string, unknown>;
		positionals: string[];
	} = parseArgs({
		args: tokens,
		allowPositionals: true,
		strict: false,
	});

	const positionals: string[] = parsed.positionals;

	if (
		positionals.length === 0
	) {
		const missingCommandError = new TsInspectCommandError({
			code: "INVALID_COMMAND",
			message: "No command provided. Expected one of: params, return, properties, type, signature, definition, at, imports, exports.",
		});
		throw missingCommandError;
	}

	const commandToken: string = positionals[0];
	const isCommandValid: boolean = (
		TS_INSPECT_COMMANDS as string[]
	).includes(commandToken);

	if (
		isCommandValid === false
	) {
		const invalidCommandError = new TsInspectCommandError({
			code: "INVALID_COMMAND",
			message: `Unknown command "${commandToken}". Expected one of: params, return, properties, type, signature, definition, at, imports, exports.`,
		});
		throw invalidCommandError;
	}

	const command: TsInspectCommand = commandToken as TsInspectCommand;

	const argument: string = (
		positionals.length > 1
			? positionals[1]
			: ""
	);

	const parsedArguments: TsInspectParsedArguments = {
		command,
		argument,
	};

	return parsedArguments;
}

export {
	parseTsInspectArguments,
};
