import type {
	TsInspectCommandResult,
} from "@types-internal/command-result-types.js";
import {
	TsInspectCommandError,
} from "@types-internal/commands-types.js";
import type {
	RunLocationCommandParams,
} from "@types-internal/handler-params-types.js";
import type {
	TsInspectAtResult,
} from "@types-internal/location-types.js";
import type {
	ResolvedLocation,
	TsInspectProjectContext,
} from "@types-internal/query-types.js";

import {
	inspectLocation,
} from "@inspectors/inspect-location.js";
import {
	resolveLocation,
} from "@resolvers/resolve-location.js";

/**
 * Run the `at` command.
 *
 * @param {RunLocationCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The at snapshot.
 * @throws {TsInspectCommandError} When the location cannot be resolved.
 */
function runAtCommand(
	params: RunLocationCommandParams,
): TsInspectCommandResult {
	const {
		argument,
		projectContext,
	}: RunLocationCommandParams = params;

	const {
		project,
		rootDir,
	}: TsInspectProjectContext = projectContext;
	const resolved: ResolvedLocation | undefined = resolveLocation(
		{
			project,
			argument,
			rootDir,
		},
	);

	if (
		resolved === undefined
	) {
		const invalidLocationError: TsInspectCommandError = new TsInspectCommandError({
			code: "INVALID_LOCATION",
			message: `The location ${argument} could not be resolved.`,
		});
		throw invalidLocationError;
	}

	const {
		node,
	}: ResolvedLocation = resolved;
	const result: TsInspectAtResult = inspectLocation(
		{
			node,
			rootDir,
		},
	);

	return result;
}

export {
	runAtCommand,
};
