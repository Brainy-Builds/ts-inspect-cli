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
	TsInspectImportDescription,
	TsInspectImportsResult,
} from "@types-internal/imports-types.js";
import type {
	ResolvedFileSource,
	TsInspectProjectContext,
} from "@types-internal/query-types.js";

import {
	getRepoRelativePath,
} from "@helpers/node-location.js";
import {
	inspectImports,
} from "@inspectors/inspect-imports.js";
import {
	resolveFileSource,
} from "@resolvers/resolve-location.js";

/**
 * Run the `imports` command.
 *
 * @param {RunLocationCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The imports result.
 * @throws {TsInspectCommandError} When the file cannot be loaded.
 */
function runImportsCommand(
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
	const imports: TsInspectImportDescription[] = inspectImports(
		{
			sourceFile,
			rootDir,
		},
	);

	const result: TsInspectImportsResult = {
		file: getRepoRelativePath(
			{
				absolutePath: sourceFile.getFilePath(),
				rootDir,
			},
		),
		imports,
	};

	return result;
}

export {
	runImportsCommand,
};
