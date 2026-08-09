/**
 * Compile-time shapes for the `ts-inspect setup` meta-command.
 *
 * `setup` is not one of the 9 inspection commands; it copies rule files into a
 * consumer project and prints plain-text status (no JSON envelope). These
 * types model the parsed flags, the selected install targets, and the
 * per-target outcome the orchestrator reports.
 */

/**
 * The install targets `setup` knows how to populate.
 *
 * - `"cursor"` - `.cursor/rules/ts-inspect.mdc` (Cursor rule).
 * - `"claude"` - `.claude/skills/ts-inspect/SKILL.md` (Claude Code skill).
 * - `"agents"` - `AGENTS.md` between sentinel markers (Codex, Gemini CLI, etc.).
 */
export type SetupTarget =
	| "cursor"
	| "claude"
	| "agents";

/**
 * Parsed boolean flags from the `setup` command line.
 *
 * When `cursor`, `claude`, and `agents` are all `false`, the orchestrator
 * defaults to all three `true` (install everything). `silent` and `yes` are
 * treated equivalently: never prompt, overwrite on diff (CI / postinstall).
 */
export interface SetupOptions {
	cursor: boolean;
	claude: boolean;
	agents: boolean;
	force: boolean;
	silent: boolean;
	yes: boolean;
	dryRun: boolean;
}

/**
 * Parameters for resolving the consumer project root by walking up from a
 * starting directory looking for a `package.json`.
 */
export interface ResolveConsumerRootParams {
	startDir: string;
}

/**
 * Parameters for resolving the installed package root from a module URL.
 *
 * The package root is the directory containing the package's own
 * `package.json`; the shipped `rules/` directory lives next to it.
 */
export interface ResolvePackageRootParams {
	moduleUrl: string;
}

/**
 * Resolved paths the setup orchestrator passes to each target operation.
 */
export interface SetupPaths {
	consumerRoot: string;
	packageRoot: string;
	rulesSourceDir: string;
}

/**
 * Parameters shared by each per-target install operation.
 */
export interface SetupTargetOperationParams {
	paths: SetupPaths;
	options: SetupOptions;
}

/**
 * The outcome of a single target install operation.
 *
 * - `"written"` - a file was created or overwritten.
 * - `"updated"` - an existing file had its managed block replaced (AGENTS.md).
 * - `"skipped"` - the target already matched the source; no write needed.
 * - `"would-write"` - dry-run reported a planned create/overwrite.
 * - `"would-update"` - dry-run reported a planned AGENTS.md block replace.
 * - `"error"` - the operation failed; the error was logged and swallowed.
 */
export type SetupTargetOutcome =
	| "written"
	| "updated"
	| "skipped"
	| "would-write"
	| "would-update"
	| "error";

/**
 * Result of a single target install operation.
 */
export interface SetupFileResult {
	target: SetupTarget;
	outcome: SetupTargetOutcome;
	message: string;
}

/**
 * Parameters for dispatching a single target to its specialized installer.
 */
export interface DispatchTargetParams {
	target: SetupTarget;
	params: SetupTargetOperationParams;
}

/**
 * Parameters for copying a single shipped source file to a consumer target.
 */
export interface CopyFileTargetParams {
	sourcePath: string;
	targetPath: string;
	targetDir: string;
	label: string;
	target: SetupTarget;
	options: SetupOptions;
}

/**
 * Parameters for deciding the outcome of a copy when a target already exists.
 */
export interface DecideCopyOutcomeParams {
	target: SetupTarget;
	label: string;
	sourceContent: string;
	existingContent: string | undefined;
	options: SetupOptions;
}

/**
 * Parameters for writing UTF-8 text to a file.
 */
export interface WriteFileTextParams {
	filePath: string;
	contents: string;
}

/**
 * Parameters for composing the next AGENTS.md content.
 */
export interface BuildAgentsContentParams {
	existingContent: string | undefined;
	injectedBlock: string;
}
