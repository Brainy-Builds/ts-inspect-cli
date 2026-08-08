import {
	existsSync,
} from "node:fs";

import {
	join,
	resolve,
} from "node:path";

import {
	Project,
} from "ts-morph";

import type {
	TsInspectProjectContext,
} from "@/types/tools/TsInspect/TsInspect-types";

import {
	TS_INSPECT_TSCONFIG_PATH,
} from "@/config/tools/TsInspect/TsInspect-config";

/**
 * Walk upward from the current working directory until a directory containing
 * `package.json` is found, treating that directory as the repository root.
 *
 * @returns {string} Absolute path of the repository root.
 * @throws {Error} When no directory containing `package.json` is found.
 */
function resolveRepositoryRoot(
	startDir: string,
): string {
	let currentDir: string = startDir;

	while (
		true
	) {
		const packageJsonPath: string = join(
			currentDir,
			"package.json",
		);
		const packageJsonExists: boolean = existsSync(
			packageJsonPath,
		);

		if (
			packageJsonExists === true
		) {
			return currentDir;
		}

		const parentDir: string = resolve(
			currentDir,
			"..",
		);

		if (
			parentDir === currentDir
		) {
			const rootNotFoundError: Error = new Error(
				"Could not locate the repository root (no package.json found in any parent directory).",
			);
			throw rootNotFoundError;
		}

		currentDir = parentDir;
	}
}

/**
 * Create and initialize the single ts-morph `Project` used by all commands.
 *
 * The project is loaded from the repository's tsconfig, which applies the
 * configured `compilerOptions.paths` aliases so imports resolve correctly.
 * This is a purely in-memory read-only load: no source files are written.
 *
 * @returns {TsInspectProjectContext} The loaded project plus the repository root.
 * @throws {Error} When the tsconfig file cannot be found or the project fails to initialize.
 */
function createTsInspectProject(
): TsInspectProjectContext {
	const rootDir: string = resolveRepositoryRoot(
		process.cwd(),
	);

	const tsConfigPath: string = join(
		rootDir,
		TS_INSPECT_TSCONFIG_PATH,
	);
	const tsConfigExists: boolean = existsSync(
		tsConfigPath,
	);

	if (
		tsConfigExists === false
	) {
		const missingTsConfigError: Error = new Error(
			`The tsconfig file ${TS_INSPECT_TSCONFIG_PATH} was not found at the repository root ${rootDir}.`,
		);
		throw missingTsConfigError;
	}

	const project: Project = new Project({
		tsConfigFilePath: tsConfigPath,
	});

	const projectContext: TsInspectProjectContext = {
		project,
		rootDir,
	};

	return projectContext;
}

export {
	createTsInspectProject,
};
