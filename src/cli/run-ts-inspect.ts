import type {
	TsInspectCommandResult,
} from "@types-internal/command-result-types.js";
import type {
	TsInspectParsedArguments,
} from "@types-internal/commands-types.js";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types.js";
import type {
	TsInspectResult,
} from "@types-internal/result-types.js";

import {
	buildSuccessEnvelope,
	buildFailureResult,
} from "@handlers/build-envelopes.js";
import {
	dispatchCommand,
} from "@handlers/dispatch-command.js";
import {
	createTsInspectProject,
} from "@project/create-project.js";

import {
	parseTsInspectArguments,
} from "./parse-arguments.js";

/**
 * Run the synchronous inspection pipeline and return the typed envelope.
 *
 * Parses arguments, initializes the project, dispatches the command, and
 * wraps the outcome in the success or structured-failure envelope.
 *
 * @param {string[]} tokens - The command tokens following any process prefix.
 * @returns {TsInspectResult} The typed result envelope.
 */
function runInspectionPipeline(
	tokens: string[],
): TsInspectResult {
	let parsed: TsInspectParsedArguments | undefined;

	try {
		const parsedArguments: TsInspectParsedArguments = parseTsInspectArguments(
			tokens,
		);
		parsed = parsedArguments;

		const projectContext: TsInspectProjectContext = createTsInspectProject();
		const commandResult: TsInspectCommandResult = dispatchCommand(
			{
				parsed: parsedArguments,
				projectContext,
			},
		);

		const successEnvelope: TsInspectResult = buildSuccessEnvelope(
			{
				parsed: parsedArguments,
				result: commandResult,
			},
		);

		return successEnvelope;
	} catch (caughtError) {
		const failureEnvelope: TsInspectResult = buildFailureResult(
			{
				caughtError,
				argv: tokens,
				parsed,
			},
		);

		return failureEnvelope;
	}
}

/**
 * Run a single ts-inspect inspection and return the typed result envelope.
 *
 * This is the programmatic API: it performs no stdout writes and sets no
 * exit code. The pipeline itself is synchronous; the promise wrapper keeps
 * the API await-friendly for downstream async orchestrators.
 *
 * @param {string[]} tokens - The command tokens, e.g. `["params", "foo"]`.
 * @returns {Promise<TsInspectResult>} The typed result envelope.
 */
export async function runTsInspect(
	tokens: string[],
): Promise<TsInspectResult> {
	const envelope: TsInspectResult = runInspectionPipeline(
		tokens,
	);
	const awaitedEnvelope: Promise<TsInspectResult> = Promise.resolve(
		envelope,
	);
	const resolvedEnvelope: TsInspectResult = await awaitedEnvelope;

	return resolvedEnvelope;
}
