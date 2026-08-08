import {
	readFileSync,
} from "node:fs";

import {
	describe,
	expect,
	it,
} from "vitest";


import {
	TsInspectCommandError,
} from "@types-internal/commands-types";
import type {
	TsInspectImportDescription,
	TsInspectImportsResult,
	TsInspectNamedImportDescription,
} from "@types-internal/imports-types";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types";

import {
	runImportsCommand,
} from "@handlers/run-imports-command";

import {
	createTestProject,
} from "../../helpers/create-test-project";
import {
	resolveFixturePath,
} from "../../helpers/fixture-paths";

import type {
	Project,
} from "ts-morph";

const PROJECT_ROOT: string = process.cwd();

/** Repo-relative path of the imports-consumer fixture. */
const IMPORTS_CONSUMER_PATH: string = "tests/fixtures/imports-consumer.ts";

/** Repo-relative path of the sample-project fixture. */
const SAMPLE_PROJECT_PATH: string = "tests/fixtures/sample-project.ts";

/** Repo-relative path of a file that does not exist. */
const MISSING_FILE_PATH: string = "tests/fixtures/does-not-exist.ts";

/** Repo-relative path of a file with an unsupported extension. */
const UNSUPPORTED_EXTENSION_PATH: string = "tests/fixtures/sample-project.ts.txt";

/** Expected number of import declarations in the imports-consumer fixture. */
const IMPORTS_CONSUMER_IMPORT_COUNT: number = 4;

/** Expected number of named imports in the combined sample-project import. */
const NAMED_IMPORT_COUNT: number = 2;

/** Fixture text of `tests/fixtures/sample-project.ts`. */
const SAMPLE_PROJECT_TEXT: string = readFileSync(
	resolveFixturePath("sample-project.ts"),
	"utf8",
);

/** Fixture text of `tests/fixtures/imports-consumer.ts`. */
const IMPORTS_CONSUMER_TEXT: string = readFileSync(
	resolveFixturePath("imports-consumer.ts"),
	"utf8",
);

/** Parameters for loading a fixture into an in-memory project. */
interface LoadFixtureParams {
	fixtureName: string;
	fixtureText: string;
}

/** Parameters for catching an imports command error. */
interface CatchImportsErrorParams {
	argument: string;
	projectContext: TsInspectProjectContext;
}

/**
 * Load a fixture into an in-memory project and return its context.
 *
 * @param {LoadFixtureParams} params - The fixture file name and source text.
 * @returns {TsInspectProjectContext} The project context.
 */
function loadFixture(
	params: LoadFixtureParams,
): TsInspectProjectContext {
	const {
		fixtureName,
		fixtureText,
	}: LoadFixtureParams = params;
	const project: Project = createTestProject();
	project.createSourceFile(
		resolveFixturePath(fixtureName),
		fixtureText,
	);
	const context: TsInspectProjectContext = {
		project,
		rootDir: PROJECT_ROOT,
	};
	return context;
}

/**
 * Build a project with both the consumer and the sample fixtures loaded.
 *
 * The consumer imports from `./sample-project`, so both files must exist in
 * the in-memory project for the import resolution to link them.
 *
 * @returns {TsInspectProjectContext} The project context.
 */
function loadImportsConsumerProject(): TsInspectProjectContext {
	const project: Project = createTestProject();
	project.createSourceFile(
		resolveFixturePath("sample-project.ts"),
		SAMPLE_PROJECT_TEXT,
	);
	project.createSourceFile(
		resolveFixturePath("imports-consumer.ts"),
		IMPORTS_CONSUMER_TEXT,
	);
	const context: TsInspectProjectContext = {
		project,
		rootDir: PROJECT_ROOT,
	};
	return context;
}

/**
 * Run runImportsCommand and return the caught command error, if any.
 *
 * @param {CatchImportsErrorParams} params - The file path and project context.
 * @returns {TsInspectCommandError | undefined} The caught error, or undefined on success.
 */
function catchImportsError(
	params: CatchImportsErrorParams,
): TsInspectCommandError | undefined {
	const {
		argument,
		projectContext,
	}: CatchImportsErrorParams = params;
	let caughtError: TsInspectCommandError | undefined;
	try {
		runImportsCommand({
			argument,
			projectContext,
		});
	} catch (error) {
		caughtError = error as TsInspectCommandError;
	}
	return caughtError;
}

describe(
	"runImportsCommand success",
	(): void => {
		it(
			"reports the imports of the imports-consumer fixture",
			(): void => {
				const context: TsInspectProjectContext = loadImportsConsumerProject();

				const result: TsInspectImportsResult = runImportsCommand({
					argument: IMPORTS_CONSUMER_PATH,
					projectContext: context,
				}) as TsInspectImportsResult;

				expect(result.file).toBe(IMPORTS_CONSUMER_PATH);
				expect(result.imports.length).toBe(IMPORTS_CONSUMER_IMPORT_COUNT);

				const nodeImport: TsInspectImportDescription = result.imports[0];
				expect(nodeImport.moduleSpecifier).toBe("node:fs");
				expect(nodeImport.external).toBe(true);
				expect(nodeImport.typeOnly).toBe(false);
				expect(nodeImport.usesAlias).toBe(false);
				expect(nodeImport.inProject).toBe(false);
				expect(nodeImport.namedImports.length).toBe(1);
				expect(nodeImport.namedImports[0].name).toBe("readFileSync");
			},
		);

		it(
			"reports the aliased named import from the sample project",
			(): void => {
				const context: TsInspectProjectContext = loadImportsConsumerProject();

				const result: TsInspectImportsResult = runImportsCommand({
					argument: IMPORTS_CONSUMER_PATH,
					projectContext: context,
				}) as TsInspectImportsResult;

				const sampleImport: TsInspectImportDescription = result.imports[1];
				expect(sampleImport.moduleSpecifier).toBe("./sample-project");
				expect(sampleImport.external).toBe(false);
				expect(sampleImport.inProject).toBe(true);
				expect(sampleImport.resolvedPath).toBe(SAMPLE_PROJECT_PATH);
				expect(sampleImport.namedImports.length).toBe(NAMED_IMPORT_COUNT);

				const renamedImport: TsInspectNamedImportDescription = sampleImport.namedImports[1];
				expect(renamedImport.name).toBe("UserAccount");
				expect(renamedImport.alias).toBe("RenamedAccount");
				expect(renamedImport.typeOnly).toBe(false);
			},
		);

		it(
			"reports the namespace import from the sample project",
			(): void => {
				const context: TsInspectProjectContext = loadImportsConsumerProject();

				const result: TsInspectImportsResult = runImportsCommand({
					argument: IMPORTS_CONSUMER_PATH,
					projectContext: context,
				}) as TsInspectImportsResult;

				const namespaceImport: TsInspectImportDescription = result.imports[2];
				expect(namespaceImport.moduleSpecifier).toBe("./sample-project");
				expect(namespaceImport.namespaceImport).toBe("sampleNamespace");
				expect(namespaceImport.external).toBe(false);
				expect(namespaceImport.namedImports).toEqual([]);
			},
		);

		it(
			"reports the type-only import from the sample project",
			(): void => {
				const context: TsInspectProjectContext = loadImportsConsumerProject();

				const result: TsInspectImportsResult = runImportsCommand({
					argument: IMPORTS_CONSUMER_PATH,
					projectContext: context,
				}) as TsInspectImportsResult;

				const typeImport: TsInspectImportDescription = result.imports[3];
				expect(typeImport.moduleSpecifier).toBe("./sample-project");
				expect(typeImport.typeOnly).toBe(true);
				expect(typeImport.namedImports.length).toBe(NAMED_IMPORT_COUNT);
				expect(typeImport.namedImports[0].name).toBe("Status");
				expect(typeImport.namedImports[0].typeOnly).toBe(false);
				expect(typeImport.namedImports[1].name).toBe("UserProfile");
			},
		);

		it(
			"matches the full DTO snapshot for the imports-consumer fixture",
			(): void => {
				const context: TsInspectProjectContext = loadImportsConsumerProject();

				const result: TsInspectImportsResult = runImportsCommand({
					argument: IMPORTS_CONSUMER_PATH,
					projectContext: context,
				}) as TsInspectImportsResult;

				expect(result).toMatchSnapshot();
			},
		);
	},
);

describe(
	"runImportsCommand error paths",
	(): void => {
		it(
			"throws a TsInspectCommandError with code FILE_NOT_FOUND for a missing file",
			(): void => {
				const context: TsInspectProjectContext = loadImportsConsumerProject();

				const caughtError: TsInspectCommandError | undefined = catchImportsError({
					argument: MISSING_FILE_PATH,
					projectContext: context,
				});

				expect(caughtError).toBeInstanceOf(TsInspectCommandError);
				expect(caughtError?.code).toBe("FILE_NOT_FOUND");
				expect(caughtError?.message).toBe("The file tests/fixtures/does-not-exist.ts could not be loaded.");
			},
		);

		it(
			"throws a TsInspectCommandError with code FILE_NOT_FOUND for an unsupported extension",
			(): void => {
				const context: TsInspectProjectContext = loadImportsConsumerProject();

				const caughtError: TsInspectCommandError | undefined = catchImportsError({
					argument: UNSUPPORTED_EXTENSION_PATH,
					projectContext: context,
				});

				expect(caughtError?.code).toBe("FILE_NOT_FOUND");
			},
		);

		it(
			"throws a TsInspectCommandError with code FILE_NOT_FOUND when the file is not loaded into the project",
			(): void => {
				const context: TsInspectProjectContext = loadFixture({
					fixtureName: "sample-project.ts",
					fixtureText: SAMPLE_PROJECT_TEXT,
				});

				const caughtError: TsInspectCommandError | undefined = catchImportsError({
					argument: IMPORTS_CONSUMER_PATH,
					projectContext: context,
				});

				expect(caughtError?.code).toBe("FILE_NOT_FOUND");
			},
		);
	},
);
