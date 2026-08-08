import {
	parseArgs,
} from "node:util";

import {
	TsInspectCommandError,
} from "@types-internal/TsInspect-types.js";
import type {
	TsInspectCommand,
	TsInspectParsedArguments,
} from "@types-internal/TsInspect-types.js";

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
 * Parse the CLI arguments into a validated command plus a single argument.
 *
 * Uses Node's built-in `node:util` `parseArgs`; no third-party CLI framework.
 * The first positional token is the command, the second is its argument.
 *
 * @param {string[]} tokens - The command tokens following any process prefix.
 * @returns {TsInspectParsedArguments} The validated command and its argument.
 * @throws {TsInspectCommandError} When the command is missing or not one of the supported commands.
 */
function parseTsInspectArguments(
	tokens: string[],
): TsInspectParsedArguments {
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
		const missingCommandError: TsInspectCommandError = new TsInspectCommandError({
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
		const invalidCommandError: TsInspectCommandError = new TsInspectCommandError({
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
