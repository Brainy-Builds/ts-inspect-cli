import type {
	TsInspectCommandResult,
} from "@types-internal/command-result-types.js";
import {
	TsInspectCommandError,
} from "@types-internal/commands-types.js";
import type {
	TsInspectExportsInfo,
	TsInspectExportsResult,
} from "@types-internal/exports-types.js";
import type {
	RunLocationCommandParams,
} from "@types-internal/handler-params-types.js";
import type {
	ResolvedFileSource,
	TsInspectProjectContext,
} from "@types-internal/query-types.js";

import {
	getRepoRelativePath,
} from "@helpers/node-location.js";
import {
	inspectExports,
} from "@inspectors/inspect-exports.js";
import {
	resolveFileSource,
} from "@resolvers/resolve-location.js";

/**
 * Run the `exports` command.
 *
 * @param {RunLocationCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The exports result.
 * @throws {TsInspectCommandError} When the file cannot be loaded.
 */
function runExportsCommand(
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
	const resolved: ResolvedFileSource | undefined = resolveFileSource(
		{
			project,
			argument,
			rootDir,
		},
	);

	if (
		resolved === undefined
	) {
		const fileNotFoundError: TsInspectCommandError = new TsInspectCommandError({
			code: "FILE_NOT_FOUND",
			message: `The file ${argument} could not be loaded.`,
		});
		throw fileNotFoundError;
	}

	const {
		sourceFile,
	}: ResolvedFileSource = resolved;
	const exportInfo: TsInspectExportsInfo = inspectExports(
		{
			sourceFile,
			rootDir,
		},
	);

	const result: TsInspectExportsResult = {
		file: getRepoRelativePath(
			{
				absolutePath: sourceFile.getFilePath(),
				rootDir,
			},
		),
		exports: exportInfo.exports,
		defaultExport: exportInfo.defaultExport,
	};

	return result;
}

export {
	runExportsCommand,
};
