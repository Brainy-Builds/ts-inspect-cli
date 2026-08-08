import {
	describe,
	expect,
	it,
} from "vitest";


import type {
	TsInspectCommand,
} from "@types-internal/commands-types";
import type {
	TsInspectQuery,
} from "@types-internal/query-types";

import {
	buildQuery,
} from "@handlers/build-query";

const SYMBOL_ARGUMENT: string = "getUserById";
const LOCATION_ARGUMENT: string = "src/sample-project.ts:3:10";
const FILE_PATH_ARGUMENT: string = "src/sample-project.ts";
const EXTENSIONLESS_FILE_PATH: string = "src/index";

const NON_FILE_COMMANDS: TsInspectCommand[] = [
	"params",
	"return",
	"properties",
	"type",
	"signature",
	"definition",
	"at",
];

const FILE_COMMANDS: TsInspectCommand[] = [
	"imports",
	"exports",
];

const FILE_COMMAND_ARGUMENT_FORMS: string[] = [
	SYMBOL_ARGUMENT,
	LOCATION_ARGUMENT,
	FILE_PATH_ARGUMENT,
];

describe(
	"buildQuery with a bare symbol argument",
	(): void => {
		it(
			"maps the argument to the symbol field for every non-file command",
			(): void => {
				for (
					let commandIndex: number = 0;
					commandIndex < NON_FILE_COMMANDS.length;
					commandIndex++
				) {
					const command: TsInspectCommand = NON_FILE_COMMANDS[commandIndex];

					const query: TsInspectQuery = buildQuery({
						command,
						argument: SYMBOL_ARGUMENT,
					});

					expect(query.symbol).toBe(SYMBOL_ARGUMENT);
					expect(query.location).toBe(undefined);
					expect(query.file).toBe(undefined);
				}
			},
		);
	},
);

describe(
	"buildQuery with a file:line:column argument",
	(): void => {
		it(
			"maps the argument to the location field for every non-file command",
			(): void => {
				for (
					let commandIndex: number = 0;
					commandIndex < NON_FILE_COMMANDS.length;
					commandIndex++
				) {
					const command: TsInspectCommand = NON_FILE_COMMANDS[commandIndex];

					const query: TsInspectQuery = buildQuery({
						command,
						argument: LOCATION_ARGUMENT,
					});

					expect(query.symbol).toBe(undefined);
					expect(query.location).toBe(LOCATION_ARGUMENT);
					expect(query.file).toBe(undefined);
				}
			},
		);
	},
);

describe(
	"buildQuery with a TypeScript file path",
	(): void => {
		it(
			"maps the argument to the file field for every non-file command",
			(): void => {
				for (
					let commandIndex: number = 0;
					commandIndex < NON_FILE_COMMANDS.length;
					commandIndex++
				) {
					const command: TsInspectCommand = NON_FILE_COMMANDS[commandIndex];

					const query: TsInspectQuery = buildQuery({
						command,
						argument: FILE_PATH_ARGUMENT,
					});

					expect(query.symbol).toBe(undefined);
					expect(query.location).toBe(undefined);
					expect(query.file).toBe(FILE_PATH_ARGUMENT);
				}
			},
		);
	},
);

describe(
	"buildQuery with file commands",
	(): void => {
		it(
			"treats imports and exports arguments as file paths regardless of their shape",
			(): void => {
				for (
					let commandIndex: number = 0;
					commandIndex < FILE_COMMANDS.length;
					commandIndex++
				) {
					const command: TsInspectCommand = FILE_COMMANDS[commandIndex];

					for (
						let argumentIndex: number = 0;
						argumentIndex < FILE_COMMAND_ARGUMENT_FORMS.length;
						argumentIndex++
					) {
						const argument: string = FILE_COMMAND_ARGUMENT_FORMS[argumentIndex];

						const query: TsInspectQuery = buildQuery({
							command,
							argument,
						});

						expect(query.symbol).toBe(undefined);
						expect(query.location).toBe(undefined);
						expect(query.file).toBe(argument);
					}
				}
			},
		);
	},
);

describe(
	"buildQuery fallback cases",
	(): void => {
		it(
			"falls back to the symbol field for a file path without a supported extension",
			(): void => {
				const query: TsInspectQuery = buildQuery({
					command: "at",
					argument: EXTENSIONLESS_FILE_PATH,
				});

				expect(query.symbol).toBe(EXTENSIONLESS_FILE_PATH);
				expect(query.location).toBe(undefined);
				expect(query.file).toBe(undefined);
			},
		);

		it(
			"maps an empty argument to the symbol field",
			(): void => {
				const query: TsInspectQuery = buildQuery({
					command: "params",
					argument: "",
				});

				expect(query.symbol).toBe("");
				expect(query.location).toBe(undefined);
				expect(query.file).toBe(undefined);
			},
		);
	},
);
