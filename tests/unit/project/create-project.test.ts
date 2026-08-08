import {
	mkdtempSync,
	mkdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import {
	tmpdir,
} from "node:os";
import {
	join,
} from "node:path";

import {
	Project,
} from "ts-morph";
import {
	afterEach,
	describe,
	expect,
	it,
} from "vitest";


import type {
	TsInspectProjectContext,
} from "@types-internal/query-types";

import {
	createTsInspectProject,
} from "@project/create-project";

const ORIGINAL_CWD: string = process.cwd();

/** Tracked temporary root directories created during tests. */
const TEMP_ROOTS: string[] = [];

/** Expected message prefix when the tsconfig file is missing. */
const MISSING_TSCONFIG_MESSAGE_PREFIX: string = "The tsconfig file tsconfig.json was not found at the repository root ";

/** Parameters for creating a temporary fake repository root. */
interface CreateTempRootParams {
	startInNestedDir: boolean;
}

/**
 * Create a temporary directory with a package.json and change into it.
 *
 * When `startInNestedDir` is true the process changes into a nested child
 * directory so the repository-root walk must climb one level to find the
 * package.json.
 *
 * @param {CreateTempRootParams} params - Whether to start in a nested directory.
 * @returns {string} The path of the temporary root directory.
 */
function createTempRoot(
	params: CreateTempRootParams,
): string {
	const {
		startInNestedDir,
	}: CreateTempRootParams = params;
	const rootDir: string = mkdtempSync(
		join(
			tmpdir(),
			"ts-inspect-test-",
		),
	);
	writeFileSync(
		join(
			rootDir,
			"package.json",
		),
		"{}",
	);
	TEMP_ROOTS.push(rootDir);

	if (
		startInNestedDir === true
	) {
		const nestedDir: string = join(
			rootDir,
			"nested",
		);
		mkdirSync(
			nestedDir,
		);
		process.chdir(
			nestedDir,
		);
	} else {
		process.chdir(
			rootDir,
		);
	}

	return rootDir;
}

/**
 * Restore the original working directory and remove temporary roots.
 *
 * @returns {void}
 */
function restoreEnvironment(): void {
	process.chdir(
		ORIGINAL_CWD,
	);
	for (
		let index: number = 0;
		index < TEMP_ROOTS.length;
		index++
	) {
		const rootDir: string = TEMP_ROOTS[index];
		rmSync(
			rootDir,
			{
				recursive: true,
				force: true,
			},
		);
	}
	TEMP_ROOTS.length = 0;
}

/**
 * Capture the error thrown by createTsInspectProject.
 *
 * @returns {Error | undefined} The caught error, or undefined on success.
 */
function catchProjectError(): Error | undefined {
	let caughtError: Error | undefined;
	try {
		createTsInspectProject();
	} catch (error) {
		caughtError = error as Error;
	}
	return caughtError;
}

afterEach(
	(): void => {
		restoreEnvironment();
	},
);

describe(
	"createTsInspectProject from the repository root",
	(): void => {
		it(
			"loads the real project from the repository tsconfig",
			(): void => {
				const context: TsInspectProjectContext = createTsInspectProject();

				expect(context.rootDir).toBe(ORIGINAL_CWD);
				expect(context.project).toBeInstanceOf(Project);
				expect(context.project.getSourceFiles().length).toBeGreaterThan(0);

				const sourceFile: unknown = context.project.getSourceFile(
					join(
						ORIGINAL_CWD,
						"src",
						"handlers",
						"run-type-command.ts",
					),
				);
				expect(sourceFile).not.toBe(undefined);
			},
		);
	},
);

describe(
	"createTsInspectProject root resolution",
	(): void => {
		it(
			"walks up from a nested directory to the directory containing package.json",
			(): void => {
				const rootDir: string = createTempRoot({
					startInNestedDir: true,
				});

				const caughtError: Error | undefined = catchProjectError();

				expect(caughtError).toBeInstanceOf(Error);
				expect(caughtError?.message).toBe(`${MISSING_TSCONFIG_MESSAGE_PREFIX}${rootDir}.`);
			},
		);

		it(
			"finds the package.json at the current working directory without walking",
			(): void => {
				const rootDir: string = createTempRoot({
					startInNestedDir: false,
				});

				const caughtError: Error | undefined = catchProjectError();

				expect(caughtError).toBeInstanceOf(Error);
				expect(caughtError?.message).toBe(`${MISSING_TSCONFIG_MESSAGE_PREFIX}${rootDir}.`);
			},
		);
	},
);

describe(
	"createTsInspectProject failure paths",
	(): void => {
		it(
			"throws when the tsconfig file is missing from the repository root",
			(): void => {
				createTempRoot({
					startInNestedDir: false,
				});

				const caughtError: Error | undefined = catchProjectError();

				expect(caughtError).toBeInstanceOf(Error);
				expect(caughtError?.message).toContain("tsconfig.json");
			},
		);
	},
);
