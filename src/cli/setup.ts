import {
	existsSync,
	mkdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import {
	dirname,
	join,
	parse as parsePath,
	resolve,
} from "node:path";
import {
	fileURLToPath,
} from "node:url";

import type {
	BuildAgentsContentParams,
	CopyFileTargetParams,
	DecideCopyOutcomeParams,
	DispatchTargetParams,
	ResolveConsumerRootParams,
	ResolvePackageRootParams,
	SetupFileResult,
	SetupOptions,
	SetupPaths,
	SetupTarget,
	SetupTargetOperationParams,
	WriteFileTextParams,
} from "@types-internal/setup-types";

import {
	SETUP_AGENTS_FILENAME,
	SETUP_AGENTS_SENTINEL_END,
	SETUP_AGENTS_SENTINEL_START,
	SETUP_AGENTS_SOURCE_PATH,
	SETUP_CLAUDE_SKILL_DIR_NAME,
	SETUP_CLAUDE_SKILL_FILENAME,
	SETUP_CLAUDE_SKILLS_DIR,
	SETUP_CLAUDE_SOURCE_DIR,
	SETUP_CURSOR_RULES_DIR,
	SETUP_CURSOR_RULE_FILENAME,
	SETUP_CURSOR_SOURCE_PATH,
	SETUP_EXIT_CODE_FAILURE,
	SETUP_EXIT_CODE_SUCCESS,
	SETUP_FLAG_AGENTS,
	SETUP_FLAG_CLAUDE,
	SETUP_FLAG_CURSOR,
	SETUP_FLAG_DRY_RUN,
	SETUP_FLAG_FORCE,
	SETUP_FLAG_SILENT,
	SETUP_FLAG_YES,
	SETUP_INIT_CWD_ENV_VAR,
	SETUP_PACKAGE_JSON_FILENAME,
	SETUP_PACKAGE_NAME,
	SETUP_RULES_SOURCE_DIR,
} from "@config/setup-config";

/**
 * Run the `ts-inspect setup` meta-command.
 *
 * Copies the shipped rule files into the consumer project for the selected
 * targets (Cursor, Claude Code, AGENTS.md). Designed to be safe as an npm
 * `postinstall` hook: it never throws, never prompts in silent mode, no-ops
 * when no consumer `package.json` is found, and writes a short plain-text
 * summary to stdout (never JSON).
 *
 * The work itself is synchronous; the promise wrapper keeps the API
 * await-friendly for downstream async orchestrators (mirrors `runTsInspect`).
 *
 * @param {string[]} tokens - The raw command tokens following any process argv prefix; the first token is the `setup` meta-command name.
 * @returns {Promise<void>} Resolves after reporting; sets `process.exitCode` on the failure path.
 */
export async function runSetup(
	tokens: string[],
): Promise<void> {
	const outcome: void = executeSetup(
		tokens,
	);
	const awaitedOutcome: Promise<void> = Promise.resolve(
		outcome,
	);
	const resolvedOutcome: void = await awaitedOutcome;

	return resolvedOutcome;
}

/**
 * Synchronous core of `runSetup`. Resolves paths, installs each selected
 * target, reports the summary, and sets `process.exitCode`. Never throws;
 * any unrecoverable error is caught and reported to stderr.
 *
 * @param {string[]} tokens - The raw command tokens (first token is the meta-command name).
 * @returns {void}
 */
function executeSetup(
	tokens: string[],
): void {
	try {
		const options: SetupOptions = parseSetupOptions(
			tokens,
		);

		const consumerRoot: string | undefined = resolveConsumerRoot(
			{
				startDir: process.cwd(),
			} satisfies ResolveConsumerRootParams,
		);

		if (
			consumerRoot === undefined
		) {
			process.stderr.write(
				"ts-inspect setup: no package.json found; skipping.\n",
			);
			process.exitCode = SETUP_EXIT_CODE_SUCCESS;
			return;
		}

		const packageRoot: string | undefined = resolvePackageRoot(
			{
				moduleUrl: import.meta.url,
			} satisfies ResolvePackageRootParams,
		);

		if (
			packageRoot === undefined
		) {
			process.stderr.write(
				"ts-inspect setup: could not locate the installed package rules directory; skipping.\n",
			);
			process.exitCode = SETUP_EXIT_CODE_SUCCESS;
			return;
		}

		const paths: SetupPaths = {
			consumerRoot,
			packageRoot,
			rulesSourceDir: join(
				packageRoot,
				SETUP_RULES_SOURCE_DIR,
			),
		};

		const targets: SetupTarget[] = collectTargets(
			options,
		);

		const operationParams: SetupTargetOperationParams = {
			paths,
			options,
		};

		const results: SetupFileResult[] = [];

		for (
			let targetIndex: number = 0;
			targetIndex < targets.length;
			targetIndex++
		) {
			const target: SetupTarget = targets[targetIndex];
			const result: SetupFileResult = dispatchTarget(
				{
					target,
					params: operationParams,
				},
			);
			results.push(result);
		}

		reportResults(
			results,
		);

		process.exitCode = SETUP_EXIT_CODE_SUCCESS;
	} catch (caughtError) {
		const errorMessage: string = (
			caughtError instanceof Error
				? caughtError.message
				: String(caughtError)
		);
		process.stderr.write(
			`ts-inspect setup: ${errorMessage}\n`,
		);
		process.exitCode = SETUP_EXIT_CODE_FAILURE;
	}
}

/**
 * Dispatch a single target install to its specialized installer.
 *
 * @param {DispatchTargetParams} params - The target plus the shared operation params.
 * @returns {SetupFileResult} The outcome reported by the target installer.
 */
function dispatchTarget(
	params: DispatchTargetParams,
): SetupFileResult {
	const {
		target,
		params: operationParams,
	}: DispatchTargetParams = params;

	let result: SetupFileResult;

	switch (target) {
		case "cursor": {
			result = installCursorTarget(
				operationParams,
			);
			break;
		}
		case "claude": {
			result = installClaudeTarget(
				operationParams,
			);
			break;
		}
		case "agents": {
			result = installAgentsTarget(
				operationParams,
			);
			break;
		}
		default: {
			const unknownTargetError: Error = new Error(
				`Unknown setup target "${String(target)}"`,
			);
			throw unknownTargetError;
		}
	}

	return result;
}

/**
 * Install the Cursor rule flat into `.cursor/rules/`.
 *
 * @param {SetupTargetOperationParams} params - Resolved paths and parsed flags.
 * @returns {SetupFileResult} The outcome of the Cursor target install.
 */
function installCursorTarget(
	params: SetupTargetOperationParams,
): SetupFileResult {
	const sourcePath: string = join(
		params.paths.packageRoot,
		SETUP_CURSOR_SOURCE_PATH,
	);
	const targetDir: string = join(
		params.paths.consumerRoot,
		SETUP_CURSOR_RULES_DIR,
	);
	const targetPath: string = join(
		targetDir,
		SETUP_CURSOR_RULE_FILENAME,
	);
	const label: string = `${SETUP_CURSOR_RULES_DIR}/${SETUP_CURSOR_RULE_FILENAME}`;

	const result: SetupFileResult = copyFileTarget({
		sourcePath,
		targetPath,
		targetDir,
		label,
		target: "cursor",
		options: params.options,
	});

	return result;
}

/**
 * Install the Claude Code skill into `.claude/skills/ts-inspect/`.
 *
 * @param {SetupTargetOperationParams} params - Resolved paths and parsed flags.
 * @returns {SetupFileResult} The outcome of the Claude target install.
 */
function installClaudeTarget(
	params: SetupTargetOperationParams,
): SetupFileResult {
	const sourceDir: string = join(
		params.paths.packageRoot,
		SETUP_CLAUDE_SOURCE_DIR,
	);
	const sourcePath: string = join(
		sourceDir,
		SETUP_CLAUDE_SKILL_FILENAME,
	);
	const targetDir: string = join(
		params.paths.consumerRoot,
		SETUP_CLAUDE_SKILLS_DIR,
		SETUP_CLAUDE_SKILL_DIR_NAME,
	);
	const targetPath: string = join(
		targetDir,
		SETUP_CLAUDE_SKILL_FILENAME,
	);
	const label: string = `${SETUP_CLAUDE_SKILLS_DIR}/${SETUP_CLAUDE_SKILL_DIR_NAME}/${SETUP_CLAUDE_SKILL_FILENAME}`;

	const result: SetupFileResult = copyFileTarget({
		sourcePath,
		targetPath,
		targetDir,
		label,
		target: "claude",
		options: params.options,
	});

	return result;
}

/**
 * Update the consumer `AGENTS.md`, replacing the managed sentinel block (or
 * appending a fresh block) with the shipped guidance.
 *
 * @param {SetupTargetOperationParams} params - Resolved paths and parsed flags.
 * @returns {SetupFileResult} The outcome of the AGENTS.md target install.
 */
function installAgentsTarget(
	params: SetupTargetOperationParams,
): SetupFileResult {
	const sourcePath: string = join(
		params.paths.packageRoot,
		SETUP_AGENTS_SOURCE_PATH,
	);
	const targetPath: string = join(
		params.paths.consumerRoot,
		SETUP_AGENTS_FILENAME,
	);
	const label: string = SETUP_AGENTS_FILENAME;
	const options: SetupOptions = params.options;

	try {
		const sourceContent: string | undefined = readFileText(
			sourcePath,
		);

		if (
			sourceContent === undefined
		) {
			const missingSourceResult: SetupFileResult = {
				target: "agents",
				outcome: "error",
				message: `ts-inspect setup: missing source ${label}`,
			};
			return missingSourceResult;
		}

		const existingContent: string | undefined = readFileText(
			targetPath,
		);
		const injectedBlock: string = extractAgentsBlock(
			sourceContent,
		);
		const nextContent: string = buildAgentsContent({
			existingContent,
			injectedBlock,
		});

		if (
			existingContent !== undefined
			&& existingContent === nextContent
		) {
			const skippedResult: SetupFileResult = {
				target: "agents",
				outcome: "skipped",
				message: `ts-inspect setup: ${label} already up to date`,
			};
			return skippedResult;
		}

		if (
			options.dryRun === true
		) {
			const wouldUpdateResult: SetupFileResult = {
				target: "agents",
				outcome: "would-update",
				message: `ts-inspect setup (dry-run): would update ${label}`,
			};
			return wouldUpdateResult;
		}

		writeFileText({
			filePath: targetPath,
			contents: nextContent,
		});
		const writtenResult: SetupFileResult = {
			target: "agents",
			outcome: "updated",
			message: `ts-inspect setup: updated ${label}`,
		};
		return writtenResult;
	} catch (caughtError) {
		const errorMessage: string = (
			caughtError instanceof Error
				? caughtError.message
				: String(caughtError)
		);
		const errorResult: SetupFileResult = {
			target: "agents",
			outcome: "error",
			message: `ts-inspect setup: ${label} failed (${errorMessage})`,
		};
		return errorResult;
	}
}

/**
 * Copy a single shipped source file to a consumer target path, creating the
 * target directory if needed. Shared by the Cursor and Claude installers.
 *
 * @param {CopyFileTargetParams} args - The copy operation inputs.
 * @returns {SetupFileResult} The outcome of the copy.
 */
function copyFileTarget(
	args: CopyFileTargetParams,
): SetupFileResult {
	const {
		sourcePath,
		targetPath,
		targetDir,
		label,
		target,
		options,
	}: CopyFileTargetParams = args;

	try {
		const sourceContent: string | undefined = readFileText(
			sourcePath,
		);

		if (
			sourceContent === undefined
		) {
			const missingSourceResult: SetupFileResult = {
				target,
				outcome: "error",
				message: `ts-inspect setup: missing source ${label}`,
			};
			return missingSourceResult;
		}

		const existingContent: string | undefined = readFileText(
			targetPath,
		);
		const decision: SetupFileResult | undefined = decideCopyOutcome({
			target,
			label,
			sourceContent,
			existingContent,
			options,
		});

		if (
			decision !== undefined
		) {
			return decision;
		}

		ensureParentDir(
			targetDir,
		);
		writeFileText({
			filePath: targetPath,
			contents: sourceContent,
		});
		const writtenResult: SetupFileResult = {
			target,
			outcome: "written",
			message: `ts-inspect setup: wrote ${label}`,
		};
		return writtenResult;
	} catch (caughtError) {
		const errorMessage: string = (
			caughtError instanceof Error
				? caughtError.message
				: String(caughtError)
		);
		const errorResult: SetupFileResult = {
			target,
			outcome: "error",
			message: `ts-inspect setup: ${label} failed (${errorMessage})`,
		};
		return errorResult;
	}
}

/**
 * Decide the outcome of a copy when the source has been read and the existing
 * target (if any) is known. Returns a terminal {@link SetupFileResult} for
 * skip, prompt-needed, dry-run, or error cases; returns `undefined` when the
 * caller should proceed to write the file.
 *
 * @param {DecideCopyOutcomeParams} params - The source, existing content, flags, and label.
 * @returns {SetupFileResult | undefined} A terminal result, or `undefined` to proceed with the write.
 */
function decideCopyOutcome(
	params: DecideCopyOutcomeParams,
): SetupFileResult | undefined {
	const {
		target,
		label,
		sourceContent,
		existingContent,
		options,
	}: DecideCopyOutcomeParams = params;

	if (
		existingContent !== undefined
		&& existingContent === sourceContent
	) {
		const skippedResult: SetupFileResult = {
			target,
			outcome: "skipped",
			message: `ts-inspect setup: ${label} already up to date`,
		};
		return skippedResult;
	}

	const needsPrompt: boolean = (
		existingContent !== undefined
		&& options.force === false
		&& options.silent === false
		&& options.yes === false
	);

	if (
		needsPrompt === true
	) {
		const promptResult: SetupFileResult = {
			target,
			outcome: "skipped",
			message: `ts-inspect setup: ${label} differs; re-run with --force to overwrite`,
		};
		return promptResult;
	}

	if (
		options.dryRun === true
	) {
		const wouldWriteResult: SetupFileResult = {
			target,
			outcome: "would-write",
			message: `ts-inspect setup (dry-run): would write ${label}`,
		};
		return wouldWriteResult;
	}

	return undefined;
}

/**
 * Parse the `setup` command tokens into a validated {@link SetupOptions}.
 *
 * Flags are presence-based booleans; a flag is `true` when its token appears
 * among the arguments. When all three target flags are `false`, the
 * orchestrator treats that as "install all targets".
 *
 * @param {string[]} tokens - The raw command tokens (first token is the meta-command name).
 * @returns {SetupOptions} The parsed and normalized flags.
 */
function parseSetupOptions(
	tokens: string[],
): SetupOptions {
	const args: string[] = tokens.slice(1);
	const flagSet: Set<string> = new Set<string>(
		args,
	);

	const options: SetupOptions = {
		cursor: flagSet.has(SETUP_FLAG_CURSOR),
		claude: flagSet.has(SETUP_FLAG_CLAUDE),
		agents: flagSet.has(SETUP_FLAG_AGENTS),
		force: flagSet.has(SETUP_FLAG_FORCE),
		silent: flagSet.has(SETUP_FLAG_SILENT),
		yes: flagSet.has(SETUP_FLAG_YES),
		dryRun: flagSet.has(SETUP_FLAG_DRY_RUN),
	};

	return options;
}

/**
 * Walk up from a starting directory looking for the nearest `package.json`.
 *
 * @param {ResolveConsumerRootParams} params - The directory to start walking from.
 * @returns {string | undefined} The directory containing the first `package.json`, or `undefined` up to the filesystem root.
 */
function resolveConsumerRoot(
	params: ResolveConsumerRootParams,
): string | undefined {
	const startDir: string = params.startDir;

	// During `npm install`, npm sets INIT_CWD to the directory where the user
	// ran the command. process.cwd() inside a postinstall script points at the
	// package's own directory inside node_modules, so INIT_CWD is the only
	// reliable way to reach the actual consumer project root.
	const initCwd: string | undefined = process.env[SETUP_INIT_CWD_ENV_VAR];
	if (
		initCwd !== undefined
		&& initCwd.length > 0
	) {
		const initCwdPackageJson: string = join(
			initCwd,
			SETUP_PACKAGE_JSON_FILENAME,
		);
		if (
			existsSync(initCwdPackageJson) === true
		) {
			return initCwd;
		}
	}

	let currentDir: string = resolve(startDir);
	const root: string = parsePath(currentDir).root;

	while (
		currentDir !== root
		&& currentDir.length > 0
	) {
		const candidatePath: string = join(
			currentDir,
			SETUP_PACKAGE_JSON_FILENAME,
		);

		if (
			existsSync(candidatePath) === true
		) {
			// Skip this package's own root (inside node_modules) and keep
			// walking up to the real consumer project.
			const isOwnRoot: boolean = isThisPackageJson(
				candidatePath,
			);

			if (
				isOwnRoot === false
			) {
				return currentDir;
			}
		}

		const parentDir: string = dirname(currentDir);

		if (
			parentDir === currentDir
		) {
			break;
		}

		currentDir = parentDir;
	}

	return undefined;
}

/**
 * Walk up from a module URL looking for this package's own root (the
 * directory whose `package.json` has `name` equal to `"ts-inspect-cli"`).
 *
 * Works both under `tsx` (where `import.meta.url` points at `src/cli/setup.ts`)
 * and under the bundled `dist/` output (where `import.meta.url` points at the
 * `dist` chunk): in both cases the package `package.json` sits an ancestor or
 * sibling directory of the module file.
 *
 * @param {ResolvePackageRootParams} params - The module URL to resolve from.
 * @returns {string | undefined} The package root directory, or `undefined` if not found.
 */
function resolvePackageRoot(
	params: ResolvePackageRootParams,
): string | undefined {
	const modulePath: string = fileURLToPath(
		params.moduleUrl,
	);
	let currentDir: string = dirname(modulePath);
	const root: string = parsePath(currentDir).root;

	while (
		currentDir !== root
		&& currentDir.length > 0
	) {
		const candidatePath: string = join(
			currentDir,
			SETUP_PACKAGE_JSON_FILENAME,
		);

		if (
			existsSync(candidatePath) === true
		) {
			const isPackageRoot: boolean = isThisPackageJson(
				candidatePath,
			);

			if (
				isPackageRoot === true
			) {
				return currentDir;
			}
		}

		const parentDir: string = dirname(currentDir);

		if (
			parentDir === currentDir
		) {
			break;
		}

		currentDir = parentDir;
	}

	return undefined;
}

/**
 * Resolve the enabled target list. When all three target flags are `false`,
 * default to all targets (install everything).
 *
 * @param {SetupOptions} options - The parsed flags.
 * @returns {SetupTarget[]} The ordered list of targets to install.
 */
function collectTargets(
	options: SetupOptions,
): SetupTarget[] {
	const allDefault: boolean = (
		options.cursor === false
		&& options.claude === false
		&& options.agents === false
	);

	if (
		allDefault === true
	) {
		const allTargets: SetupTarget[] = [
			"cursor",
			"claude",
			"agents",
		];
		return allTargets;
	}

	const targets: SetupTarget[] = [];

	if (
		options.cursor === true
	) {
		targets.push("cursor");
	}

	if (
		options.claude === true
	) {
		targets.push("claude");
	}

	if (
		options.agents === true
	) {
		targets.push("agents");
	}

	return targets;
}

/**
 * Print the per-target outcome summary to stdout.
 *
 * @param {SetupFileResult[]} results - The outcomes of each target install.
 * @returns {void}
 */
function reportResults(
	results: SetupFileResult[],
): void {
	for (
		let resultIndex: number = 0;
		resultIndex < results.length;
		resultIndex++
	) {
		const result: SetupFileResult = results[resultIndex];
		process.stdout.write(
			`${result.message}\n`,
		);
	}
}

/**
 * Read a UTF-8 text file, returning `undefined` when the file is absent.
 *
 * @param {string} filePath - Absolute path to the file.
 * @returns {string | undefined} The file contents, or `undefined` if it does not exist.
 */
function readFileText(
	filePath: string,
): string | undefined {
	if (
		existsSync(filePath) === false
	) {
		return undefined;
	}

	const contents: string = readFileSync(
		filePath,
		"utf8",
	);

	return contents;
}

/**
 * Write UTF-8 text to a file, creating or overwriting it.
 *
 * @param {WriteFileTextParams} params - The file path and contents.
 * @returns {void}
 */
function writeFileText(
	params: WriteFileTextParams,
): void {
	writeFileSync(
		params.filePath,
		params.contents,
		"utf8",
	);
}

/**
 * Ensure a directory exists, creating it (and any missing parents) if needed.
 *
 * @param {string} dirPath - Absolute path to the directory.
 * @returns {void}
 */
function ensureParentDir(
	dirPath: string,
): void {
	if (
		existsSync(dirPath) === false
	) {
		mkdirSync(
			dirPath,
			{
				recursive: true,
			},
		);
	}
}

/**
 * Test whether a `package.json` belongs to this package by reading its
 * `name` field. Returns `false` on read or parse failure so the caller keeps
 * walking up rather than throwing during postinstall.
 *
 * @param {string} packageJsonPath - Absolute path to a `package.json` file.
 * @returns {boolean} `true` when the `name` field equals `"ts-inspect-cli"`.
 */
function isThisPackageJson(
	packageJsonPath: string,
): boolean {
	try {
		const contents: string = readFileSync(
			packageJsonPath,
			"utf8",
		);
		const parsed: unknown = JSON.parse(
			contents,
		) as unknown;

		if (
			parsed === null
			|| typeof parsed !== "object"
		) {
			const notObjectResult: boolean = false;
			return notObjectResult;
		}

		const parsedRecord: Record<string, unknown> = (
			parsed as Record<string, unknown>
		);
		const nameValue: unknown = parsedRecord.name;
		const isMatch: boolean = nameValue === SETUP_PACKAGE_NAME;

		return isMatch;
	} catch {
		const catchResult: boolean = false;
		return catchResult;
	}
}

/**
 * Extract the shipped AGENTS.md managed block (everything between the start
 * and end sentinels, inclusive) from the source file content.
 *
 * @param {string} sourceContent - The full shipped `rules/AGENTS.md` content.
 * @returns {string} The sentinel-delimited block to inject into the consumer file.
 */
function extractAgentsBlock(
	sourceContent: string,
): string {
	const startIndex: number = sourceContent.indexOf(
		SETUP_AGENTS_SENTINEL_START,
	);
	const endIndex: number = sourceContent.indexOf(
		SETUP_AGENTS_SENTINEL_END,
	);

	if (
		startIndex === -1
		|| endIndex === -1
		|| endIndex < startIndex
	) {
		return sourceContent;
	}

	const blockEnd: number = endIndex + SETUP_AGENTS_SENTINEL_END.length;
	const block: string = sourceContent.slice(
		0,
		blockEnd,
	);

	return block;
}

/**
 * Compose the next AGENTS.md content by replacing any existing managed block
 * with the injected block, or appending the block when no sentinel exists.
 *
 * @param {BuildAgentsContentParams} params - The existing content and the injected block.
 * @returns {string} The full AGENTS.md content to write.
 */
function buildAgentsContent(
	params: BuildAgentsContentParams,
): string {
	const {
		existingContent,
		injectedBlock,
	}: BuildAgentsContentParams = params;

	if (
		existingContent === undefined
	) {
		const fresh: string = `${injectedBlock}\n`;
		return fresh;
	}

	const startIndex: number = existingContent.indexOf(
		SETUP_AGENTS_SENTINEL_START,
	);
	const endIndex: number = existingContent.indexOf(
		SETUP_AGENTS_SENTINEL_END,
	);

	if (
		startIndex === -1
		|| endIndex === -1
		|| endIndex < startIndex
	) {
		const separator: string = (
			existingContent.endsWith("\n")
				? ""
				: "\n"
		);
		const appended: string = (
			existingContent.endsWith("\n\n")
				? `${existingContent}${injectedBlock}\n`
				: `${existingContent}${separator}\n${injectedBlock}\n`
		);
		return appended;
	}

	const blockEnd: number = endIndex + SETUP_AGENTS_SENTINEL_END.length;
	const before: string = existingContent.slice(
		0,
		startIndex,
	);
	const after: string = existingContent.slice(
		blockEnd,
	);
	const replaced: string = `${before}${injectedBlock}${after}`;

	return replaced;
}
