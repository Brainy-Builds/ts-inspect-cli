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
} from "@types-internal/query-types";

import {
	TS_INSPECT_TSCONFIG_PATH,
} from "@config/TsInspect-config";

/**
 * Walk upward from the current working directory until a directory containing
 * `packageon` is found, treating that directory as the repository root.
 *
 * @returns {string} Absolute path of the repository root.
 * @throws {Error} When no directory containing `packageon` is found.
 */
function resolveRepositoryRoot(
	startDir: string,
): string {
	let currentDir: string = startDir;
	let packageJsonExists: boolean = existsSync(
		join(
			currentDir,
			"packageon",
		),
	);

	while (
		packageJsonExists === false
	) {
		const parentDir: string = resolve(
			currentDir,
			"..",
		);

		if (
			parentDir === currentDir
		) {
			const rootNotFoundError: Error = new Error(
				"Could not locate the repository root (no packageon found in any parent directory).",
			);
			throw rootNotFoundError;
		}

		currentDir = parentDir;
		packageJsonExists = existsSync(
			join(
				currentDir,
				"packageon",
			),
		);
	}

	return currentDir;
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
