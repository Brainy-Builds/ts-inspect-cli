import type {
	TsInspectCommandResult,
} from "@types-internal/command-result-types";
import {
	TsInspectCommandError,
} from "@types-internal/commands-types";
import type {
	TsInspectParsedArguments,
} from "@types-internal/commands-types";
import type {
	DispatchCommandParams,
	RunLocationCommandParams,
	RunSymbolCommandParams,
} from "@types-internal/handler-params-types";

import {
	runAtCommand,
} from "@handlers/run-at-command";
import {
	runDefinitionCommand,
} from "@handlers/run-definition-command";
import {
	runExportsCommand,
} from "@handlers/run-exports-command";
import {
	runImportsCommand,
} from "@handlers/run-imports-command";
import {
	runParamsCommand,
} from "@handlers/run-params-command";
import {
	runPropertiesCommand,
} from "@handlers/run-properties-command";
import {
	runReturnCommand,
} from "@handlers/run-return-command";
import {
	runSignatureCommand,
} from "@handlers/run-signature-command";
import {
	runTypeCommand,
} from "@handlers/run-type-command";

/**
 * Dispatch a command to its inspection function.
 *
 * @param {DispatchCommandParams} params - The validated command and argument plus the loaded project.
 * @returns {TsInspectCommandResult} The command result.
 * @throws {TsInspectCommandError} When the query itself fails.
 */
function dispatchCommand(
	params: DispatchCommandParams,
): TsInspectCommandResult {
	const {
		parsed,
		projectContext,
	}: DispatchCommandParams = params;

	const {
		command,
		argument,
	}: TsInspectParsedArguments = parsed;

	const commandParams: RunSymbolCommandParams = {
		argument,
		projectContext,
	};
	const locationParams: RunLocationCommandParams = {
		argument,
		projectContext,
	};

	let result: TsInspectCommandResult;

	switch (command) {
		case "params": {
			result = runParamsCommand(
				commandParams,
			);
			break;
		}
		case "return": {
			result = runReturnCommand(
				commandParams,
			);
			break;
		}
		case "properties": {
			result = runPropertiesCommand(
				commandParams,
			);
			break;
		}
		case "type": {
			result = runTypeCommand(
				commandParams,
			);
			break;
		}
		case "signature": {
			result = runSignatureCommand(
				commandParams,
			);
			break;
		}
		case "definition": {
			result = runDefinitionCommand(
				commandParams,
			);
			break;
		}
		case "at": {
			result = runAtCommand(
				locationParams,
			);
			break;
		}
		case "imports": {
			result = runImportsCommand(
				locationParams,
			);
			break;
		}
		case "exports": {
			result = runExportsCommand(
				locationParams,
			);
			break;
		}
		default: {
			const commandLabel: string = String(command);
			const invalidCommandError: TsInspectCommandError = new TsInspectCommandError({
				code: "INVALID_COMMAND",
				message: `Unknown command ${commandLabel}.`,
			});
			throw invalidCommandError;
		}
	}

	return result;
}

export {
	dispatchCommand,
};
