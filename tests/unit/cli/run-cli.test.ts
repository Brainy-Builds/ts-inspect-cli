import {
	afterEach,
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from "vitest";


import type {
	TsInspectResult,
	TsInspectSuccessResult,
} from "@types-internal/result-types";

import {
	TS_INSPECT_EXIT_CODE_FAILURE,
	TS_INSPECT_EXIT_CODE_SUCCESS,
	TS_INSPECT_PROCESS_ARGV_TOKEN_OFFSET,
} from "@config/TsInspect-config";

import {
	runCli,
} from "@cli/run-cli";
import {
	runTsInspect,
} from "@cli/run-ts-inspect";
import {
	serializeTsInspectResult,
} from "@cli/serialize-result";

import type {
	Mock,
} from "vitest";

vi.mock(
	"@cli/run-ts-inspect",
	(): Record<string, Mock> => ({
		runTsInspect: vi.fn(),
	}),
);
vi.mock(
	"@cli/serialize-result",
	(): Record<string, Mock> => ({
		serializeTsInspectResult: vi.fn(),
	}),
);

const PROCESS_ARGV: string[] = [
	"node",
	"ts-inspect",
	"type",
	"getUserById",
];

const TOKENS: string[] = PROCESS_ARGV.slice(TS_INSPECT_PROCESS_ARGV_TOKEN_OFFSET);

const SUCCESS_ENVELOPE: TsInspectSuccessResult = {
	ok: true,
	command: "type",
	query: {
		symbol: "getUserById",
		location: undefined,
		file: undefined,
	},
	result: {
		symbol: "getUserById",
		nodeKind: "FunctionDeclaration",
		nodeText: {
			text: "export function getUserById(id: number): Promise<UserProfile | null>",
			truncated: false,
		},
		location: {
			file: "tests/fixtures/sample-project.ts",
			line: 40,
			column: 1,
		},
		type: {
			display: "typeof getUserById",
			resolved: "typeof getUserById",
			kind: "object",
			union: false,
			intersection: false,
			alias: undefined,
			truncated: false,
		},
	},
};

const FAILURE_ENVELOPE: TsInspectResult = {
	ok: false,
	command: "type",
	query: {
		symbol: "getUserById",
		location: undefined,
		file: undefined,
	},
	error: {
		code: "SYMBOL_NOT_FOUND",
		message: "No project symbol named NoSuchSymbol was found.",
		candidates: undefined,
	},
};

beforeEach(
	(): void => {
		vi.mocked(runTsInspect).mockReset();
		vi.mocked(serializeTsInspectResult).mockReset();
		process.exitCode = TS_INSPECT_EXIT_CODE_SUCCESS;
	},
);

afterEach(
	(): void => {
		process.exitCode = TS_INSPECT_EXIT_CODE_SUCCESS;
	},
);

describe(
	"runCli",
	(): void => {
		it(
			"slices the process prefix, runs the inspection, and sets exit code 0 on success",
			async (): Promise<void> => {
				vi.mocked(runTsInspect).mockResolvedValue(SUCCESS_ENVELOPE);

				await runCli(
					PROCESS_ARGV,
				);

				expect(runTsInspect).toHaveBeenCalledTimes(1);
				expect(runTsInspect).toHaveBeenCalledWith(TOKENS);
				expect(serializeTsInspectResult).toHaveBeenCalledWith(SUCCESS_ENVELOPE);
				expect(process.exitCode).toBe(TS_INSPECT_EXIT_CODE_SUCCESS);
			},
		);

		it(
			"serializes the failure envelope and sets exit code 1 on failure",
			async (): Promise<void> => {
				vi.mocked(runTsInspect).mockResolvedValue(FAILURE_ENVELOPE);

				await runCli(
					PROCESS_ARGV,
				);

				expect(runTsInspect).toHaveBeenCalledWith(TOKENS);
				expect(serializeTsInspectResult).toHaveBeenCalledWith(FAILURE_ENVELOPE);
				expect(process.exitCode).toBe(TS_INSPECT_EXIT_CODE_FAILURE);
			},
		);
	},
);
