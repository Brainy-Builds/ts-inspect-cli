import type {
	TsInspectCommandResult,
} from "@types-internal/command-result-types";
import {
	TsInspectCommandError,
} from "@types-internal/commands-types";
import type {
	TsInspectExportsInfo,
	TsInspectExportsResult,
} from "@types-internal/exports-types";
import type {
	RunLocationCommandParams,
} from "@types-internal/handler-params-types";
import type {
	ResolvedFileSource,
	TsInspectProjectContext,
} from "@types-internal/query-types";

import {
	getRepoRelativePath,
} from "@helpers/node-location";
import {
	inspectExports,
} from "@inspectors/inspect-exports";
import {
	resolveFileSource,
} from "@resolvers/resolve-location";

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
