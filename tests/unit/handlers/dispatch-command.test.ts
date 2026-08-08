import {
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from "vitest";

import type {
	TsInspectCommand,
	TsInspectParsedArguments,
} from "@types-internal/commands-types";
import type {
	RunLocationCommandParams,
	RunSymbolCommandParams,
} from "@types-internal/handler-params-types";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types";

import {
	dispatchCommand,
} from "@handlers/dispatch-command";
import {
	runAtCommand,
} from "@handlers/run-at-command";
import {
	runDefinitionCommand,
} from "@handlers/run-definition-command";
import {
	runExportsCommand,
} from "@handlers/run-exports-command";
import {
	runImportsCommand,
} from "@handlers/run-imports-command";
import {
	runParamsCommand,
} from "@handlers/run-params-command";
import {
	runPropertiesCommand,
} from "@handlers/run-properties-command";
import {
	runReturnCommand,
} from "@handlers/run-return-command";
import {
	runSignatureCommand,
} from "@handlers/run-signature-command";
import {
	runTypeCommand,
} from "@handlers/run-type-command";


import {
	createTestProject,
} from "../../helpers/create-test-project";

import type {
	Project,
} from "ts-morph";
import type {
	Mock,
} from "vitest";

vi.mock(
	"@handlers/run-at-command",
	(): Record<string, Mock> => ({
		runAtCommand: vi.fn(),
	}),
);
vi.mock(
	"@handlers/run-definition-command",
	(): Record<string, Mock> => ({
		runDefinitionCommand: vi.fn(),
	}),
);
vi.mock(
	"@handlers/run-exports-command",
	(): Record<string, Mock> => ({
		runExportsCommand: vi.fn(),
	}),
);
vi.mock(
	"@handlers/run-imports-command",
	(): Record<string, Mock> => ({
		runImportsCommand: vi.fn(),
	}),
);
vi.mock(
	"@handlers/run-params-command",
	(): Record<string, Mock> => ({
		runParamsCommand: vi.fn(),
	}),
);
vi.mock(
	"@handlers/run-properties-command",
	(): Record<string, Mock> => ({
		runPropertiesCommand: vi.fn(),
	}),
);
vi.mock(
	"@handlers/run-return-command",
	(): Record<string, Mock> => ({
		runReturnCommand: vi.fn(),
	}),
);
vi.mock(
	"@handlers/run-signature-command",
	(): Record<string, Mock> => ({
		runSignatureCommand: vi.fn(),
	}),
);
vi.mock(
	"@handlers/run-type-command",
	(): Record<string, Mock> => ({
		runTypeCommand: vi.fn(),
	}),
);

const SYMBOL_ARGUMENT: string = "getUserById";
const LOCATION_ARGUMENT: string = "src/sample-project.ts:3:10";

const COMMANDS: TsInspectCommand[] = [
	"params",
	"return",
	"properties",
	"type",
	"signature",
	"definition",
	"at",
	"imports",
	"exports",
];

/**
 * Build the parsed arguments of a command with the shared symbol argument.
 *
 * @param {TsInspectCommand} command - The command to dispatch.
 * @returns {TsInspectParsedArguments} The parsed command arguments.
 */
function buildParsed(
	command: TsInspectCommand,
): TsInspectParsedArguments {
	const parsed: TsInspectParsedArguments = {
		command,
		argument: SYMBOL_ARGUMENT,
	};
	return parsed;
}

/**
 * Reset every mocked symbol-mode runner between tests.
 *
 * @returns {void}
 */
function resetSymbolRunners(): void {
	vi.mocked(runParamsCommand).mockReset();
	vi.mocked(runReturnCommand).mockReset();
	vi.mocked(runPropertiesCommand).mockReset();
	vi.mocked(runTypeCommand).mockReset();
	vi.mocked(runSignatureCommand).mockReset();
	vi.mocked(runDefinitionCommand).mockReset();
}

describe(
	"dispatchCommand symbol-mode routing",
	(): void => {
		let projectContext: TsInspectProjectContext;
		let commandParams: RunSymbolCommandParams;

		beforeEach(
			(): void => {
				const project: Project = createTestProject();
				projectContext = {
					project,
					rootDir: process.cwd(),
				};
				commandParams = {
					argument: SYMBOL_ARGUMENT,
					projectContext,
				};
				resetSymbolRunners();
			},
		);

		it(
			"routes params to runParamsCommand with the symbol params",
			(): void => {
				vi.mocked(runParamsCommand).mockReturnValue(undefined as never);

				const result: unknown = dispatchCommand({
					parsed: buildParsed("params"),
					projectContext,
				});

				expect(runParamsCommand).toHaveBeenCalledTimes(1);
				expect(runParamsCommand).toHaveBeenCalledWith(commandParams);
				expect(result).toBe(undefined);
			},
		);

		it(
			"routes return to runReturnCommand with the symbol params",
			(): void => {
				vi.mocked(runReturnCommand).mockReturnValue(undefined as never);

				const result: unknown = dispatchCommand({
					parsed: buildParsed("return"),
					projectContext,
				});

				expect(runReturnCommand).toHaveBeenCalledTimes(1);
				expect(runReturnCommand).toHaveBeenCalledWith(commandParams);
				expect(result).toBe(undefined);
			},
		);

		it(
			"routes properties to runPropertiesCommand with the symbol params",
			(): void => {
				vi.mocked(runPropertiesCommand).mockReturnValue(undefined as never);

				const result: unknown = dispatchCommand({
					parsed: buildParsed("properties"),
					projectContext,
				});

				expect(runPropertiesCommand).toHaveBeenCalledTimes(1);
				expect(runPropertiesCommand).toHaveBeenCalledWith(commandParams);
				expect(result).toBe(undefined);
			},
		);

		it(
			"routes type to runTypeCommand with the symbol params",
			(): void => {
				vi.mocked(runTypeCommand).mockReturnValue(undefined as never);

				const result: unknown = dispatchCommand({
					parsed: buildParsed("type"),
					projectContext,
				});

				expect(runTypeCommand).toHaveBeenCalledTimes(1);
				expect(runTypeCommand).toHaveBeenCalledWith(commandParams);
				expect(result).toBe(undefined);
			},
		);

		it(
			"routes signature to runSignatureCommand with the symbol params",
			(): void => {
				vi.mocked(runSignatureCommand).mockReturnValue(undefined as never);

				const result: unknown = dispatchCommand({
					parsed: buildParsed("signature"),
					projectContext,
				});

				expect(runSignatureCommand).toHaveBeenCalledTimes(1);
				expect(runSignatureCommand).toHaveBeenCalledWith(commandParams);
				expect(result).toBe(undefined);
			},
		);

		it(
			"routes definition to runDefinitionCommand with the symbol params",
			(): void => {
				vi.mocked(runDefinitionCommand).mockReturnValue(undefined as never);

				const result: unknown = dispatchCommand({
					parsed: buildParsed("definition"),
					projectContext,
				});

				expect(runDefinitionCommand).toHaveBeenCalledTimes(1);
				expect(runDefinitionCommand).toHaveBeenCalledWith(commandParams);
				expect(result).toBe(undefined);
			},
		);
	},
);

describe(
	"dispatchCommand result pass-through",
	(): void => {
		let projectContext: TsInspectProjectContext;

		beforeEach(
			(): void => {
				const project: Project = createTestProject();
				projectContext = {
					project,
					rootDir: process.cwd(),
				};
				vi.mocked(runParamsCommand).mockReset();
			},
		);

		it(
			"passes the runner result through as the dispatch result",
			(): void => {
				const runnerResult: object = {
					symbol: SYMBOL_ARGUMENT,
				};
				vi.mocked(runParamsCommand).mockReturnValue(runnerResult as never);

				const result: unknown = dispatchCommand({
					parsed: buildParsed("params"),
					projectContext,
				});

				expect(result).toBe(runnerResult);
			},
		);
	},
);

describe(
	"dispatchCommand location-mode routing",
	(): void => {
		let projectContext: TsInspectProjectContext;
		let locationParams: RunLocationCommandParams;

		beforeEach(
			(): void => {
				const project: Project = createTestProject();
				projectContext = {
					project,
					rootDir: process.cwd(),
				};
				locationParams = {
					argument: LOCATION_ARGUMENT,
					projectContext,
				};
				vi.mocked(runAtCommand).mockReset();
				vi.mocked(runImportsCommand).mockReset();
				vi.mocked(runExportsCommand).mockReset();
			},
		);

		it(
			"routes at to runAtCommand with the location params",
			(): void => {
				vi.mocked(runAtCommand).mockReturnValue(undefined as never);

				const result: unknown = dispatchCommand({
					parsed: {
						command: "at",
						argument: LOCATION_ARGUMENT,
					},
					projectContext,
				});

				expect(runAtCommand).toHaveBeenCalledTimes(1);
				expect(runAtCommand).toHaveBeenCalledWith(locationParams);
				expect(result).toBe(undefined);
			},
		);

		it(
			"routes imports to runImportsCommand with the location params",
			(): void => {
				vi.mocked(runImportsCommand).mockReturnValue(undefined as never);

				const result: unknown = dispatchCommand({
					parsed: {
						command: "imports",
						argument: LOCATION_ARGUMENT,
					},
					projectContext,
				});

				expect(runImportsCommand).toHaveBeenCalledTimes(1);
				expect(runImportsCommand).toHaveBeenCalledWith(locationParams);
				expect(result).toBe(undefined);
			},
		);

		it(
			"routes exports to runExportsCommand with the location params",
			(): void => {
				vi.mocked(runExportsCommand).mockReturnValue(undefined as never);

				const result: unknown = dispatchCommand({
					parsed: {
						command: "exports",
						argument: LOCATION_ARGUMENT,
					},
					projectContext,
				});

				expect(runExportsCommand).toHaveBeenCalledTimes(1);
				expect(runExportsCommand).toHaveBeenCalledWith(locationParams);
				expect(result).toBe(undefined);
			},
		);
	},
);

describe(
	"dispatchCommand default branch",
	(): void => {
		it(
			"throws a TsInspectCommandError with code INVALID_COMMAND for an unknown command",
			(): void => {
				const project: Project = createTestProject();
				const projectContext: TsInspectProjectContext = {
					project,
					rootDir: process.cwd(),
				};
				const unknownCommand: string = "bogus";

				expect(
					(): void => {
						dispatchCommand({
							parsed: {
								command: unknownCommand as TsInspectCommand,
								argument: SYMBOL_ARGUMENT,
							},
							projectContext,
						});
					},
				).toThrow(
					expect.objectContaining({
						name: "TsInspectCommandError",
						code: "INVALID_COMMAND",
						message: `Unknown command ${unknownCommand}.`,
					}),
				);

				expect(COMMANDS.length).toBeGreaterThan(0);
			},
		);
	},
);
