/**
 * Static behavioral configuration for the `ts-inspect setup` meta-command.
 *
 * `setup` copies rule files shipped inside this package into a consumer
 * project. Every fixed string - flag names, target directory names, sentinel
 * markers, file names - lives here so the orchestrator and per-target helpers
 * reference them by binding rather than by inline literal.
 */

/** Name of the `setup` meta-command, matched against the first positional token. */
export const SETUP_META_COMMAND: string = "setup";

/** Flag: install the Cursor rule. */
export const SETUP_FLAG_CURSOR: string = "--cursor";

/** Flag: install the Claude Code skill. */
export const SETUP_FLAG_CLAUDE: string = "--claude";

/** Flag: update the AGENTS.md managed block. */
export const SETUP_FLAG_AGENTS: string = "--agents";

/** Flag: overwrite a target even when its content already differs. */
export const SETUP_FLAG_FORCE: string = "--force";

/** Flag: never prompt; overwrite on diff (CI / postinstall). */
export const SETUP_FLAG_SILENT: string = "--silent";

/** Flag: alias of `--silent`; never prompt, overwrite on diff. */
export const SETUP_FLAG_YES: string = "--yes";

/** Flag: print what would be written and write nothing. */
export const SETUP_FLAG_DRY_RUN: string = "--dry-run";

/** Consumer-side directory Cursor loads `.mdc` rules from (flat, no subdirs). */
export const SETUP_CURSOR_RULES_DIR: string = ".cursor/rules";

/** File name of the Cursor rule, installed flat inside `SETUP_CURSOR_RULES_DIR`. */
export const SETUP_CURSOR_RULE_FILENAME: string = "ts-inspect.mdc";

/** Consumer-side directory Claude Code loads project skills from. */
export const SETUP_CLAUDE_SKILLS_DIR: string = ".claude/skills";

/** Directory name of the Claude Code skill (becomes the `/ts-inspect` command). */
export const SETUP_CLAUDE_SKILL_DIR_NAME: string = "ts-inspect";

/** File name of the Claude Code skill descriptor. */
export const SETUP_CLAUDE_SKILL_FILENAME: string = "SKILL.md";

/** Consumer-side file Codex / Gemini CLI / others read for agent guidance. */
export const SETUP_AGENTS_FILENAME: string = "AGENTS.md";

/** Sentinel marking the start of the managed block injected into AGENTS.md. */
export const SETUP_AGENTS_SENTINEL_START: string = "<!-- ts-inspect:start -->";

/** Sentinel marking the end of the managed block injected into AGENTS.md. */
export const SETUP_AGENTS_SENTINEL_END: string = "<!-- ts-inspect:end -->";

/** Shipped rules directory (relative to the installed package root). */
export const SETUP_RULES_SOURCE_DIR: string = "rules";

/** Shipped Cursor rule source path, relative to the package root. */
export const SETUP_CURSOR_SOURCE_PATH: string = "rules/cursor/ts-inspect.mdc";

/** Shipped Claude skill source directory, relative to the package root. */
export const SETUP_CLAUDE_SOURCE_DIR: string = "rules/claude/ts-inspect";

/** Shipped AGENTS.md source path, relative to the package root. */
export const SETUP_AGENTS_SOURCE_PATH: string = "rules/AGENTS.md";

/** File name used to detect a project root while walking up the filesystem. */
export const SETUP_PACKAGE_JSON_FILENAME: string = "package.json";

/** Package `name` field used to identify this package's own root (not the consumer's). */
export const SETUP_PACKAGE_NAME: string = "ts-inspect-cli";

/** Environment variable npm sets to the real project root during lifecycle scripts. */
export const SETUP_INIT_CWD_ENV_VAR: string = "INIT_CWD";

/** Exit code emitted when `setup` completes without an unrecoverable error. */
export const SETUP_EXIT_CODE_SUCCESS: number = 0;

/** Exit code emitted when `setup` hits an unrecoverable error (not used for per-target failures). */
export const SETUP_EXIT_CODE_FAILURE: number = 1;
