import {
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from "vitest";


import {
	TsInspectCommandError,
} from "@types-internal/commands-types";
import type {
	TsInspectParsedArguments,
} from "@types-internal/commands-types";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types";
import type {
	TsInspectErrorResult,
	TsInspectResult,
	TsInspectSuccessResult,
} from "@types-internal/result-types";
import type {
	TsInspectTypeResult,
} from "@types-internal/type-description-types";

import {
	parseTsInspectArguments,
} from "@cli/parse-arguments";
import {
	runTsInspect,
} from "@cli/run-ts-inspect";
import {
	buildFailureResult,
	buildSuccessEnvelope,
} from "@handlers/build-envelopes";
import {
	dispatchCommand,
} from "@handlers/dispatch-command";
import {
	createTsInspectProject,
} from "@project/create-project";

import type {
	Mock,
} from "vitest";

vi.mock(
	"@cli/parse-arguments",
	(): Record<string, Mock> => ({
		parseTsInspectArguments: vi.fn(),
	}),
);
vi.mock(
	"@handlers/build-envelopes",
	(): Record<string, Mock> => ({
		buildSuccessEnvelope: vi.fn(),
		buildFailureResult: vi.fn(),
	}),
);
vi.mock(
	"@handlers/dispatch-command",
	(): Record<string, Mock> => ({
		dispatchCommand: vi.fn(),
	}),
);
vi.mock(
	"@project/create-project",
	(): Record<string, Mock> => ({
		createTsInspectProject: vi.fn(),
	}),
);

const TYPE_TOKENS: string[] = [
	"type",
	"getUserById",
];

const PARSED_ARGUMENTS: TsInspectParsedArguments = {
	command: "type",
	argument: "getUserById",
};

const PROJECT_CONTEXT: TsInspectProjectContext = {
	project: {} as TsInspectProjectContext["project"],
	rootDir: process.cwd(),
};

const TYPE_RESULT: TsInspectTypeResult = {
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
};

const SUCCESS_ENVELOPE: TsInspectSuccessResult = {
	ok: true,
	command: "type",
	query: {
		symbol: "getUserById",
		location: undefined,
		file: undefined,
	},
	result: TYPE_RESULT,
};

const COMMAND_ERROR: TsInspectCommandError = new TsInspectCommandError({
	code: "SYMBOL_NOT_FOUND",
	message: "No project symbol named NoSuchSymbol was found.",
});

const FAILURE_ENVELOPE: TsInspectErrorResult = {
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

describe(
	"runTsInspect success path",
	(): void => {
		beforeEach(
			(): void => {
				vi.mocked(parseTsInspectArguments).mockReset();
				vi.mocked(createTsInspectProject).mockReset();
				vi.mocked(dispatchCommand).mockReset();
				vi.mocked(buildSuccessEnvelope).mockReset();
				vi.mocked(buildFailureResult).mockReset();
			},
		);

		it(
			"resolves to the success envelope built from the dispatched command result",
			async (): Promise<void> => {
				vi.mocked(parseTsInspectArguments).mockReturnValue(PARSED_ARGUMENTS);
				vi.mocked(createTsInspectProject).mockReturnValue(PROJECT_CONTEXT);
				vi.mocked(dispatchCommand).mockReturnValue(TYPE_RESULT);
				vi.mocked(buildSuccessEnvelope).mockReturnValue(SUCCESS_ENVELOPE);

				const envelope: TsInspectResult = await runTsInspect(
					TYPE_TOKENS,
				);

				expect(envelope).toEqual(SUCCESS_ENVELOPE);
				expect(parseTsInspectArguments).toHaveBeenCalledTimes(1);
				expect(parseTsInspectArguments).toHaveBeenCalledWith(TYPE_TOKENS);
				expect(createTsInspectProject).toHaveBeenCalledTimes(1);
				expect(dispatchCommand).toHaveBeenCalledWith({
					parsed: PARSED_ARGUMENTS,
					projectContext: PROJECT_CONTEXT,
				});
				expect(buildSuccessEnvelope).toHaveBeenCalledWith({
					parsed: PARSED_ARGUMENTS,
					result: TYPE_RESULT,
				});
				expect(buildFailureResult).not.toHaveBeenCalled();
			},
		);
	},
);

describe(
	"runTsInspect failure path",
	(): void => {
		beforeEach(
			(): void => {
				vi.mocked(parseTsInspectArguments).mockReset();
				vi.mocked(createTsInspectProject).mockReset();
				vi.mocked(dispatchCommand).mockReset();
				vi.mocked(buildSuccessEnvelope).mockReset();
				vi.mocked(buildFailureResult).mockReset();
			},
		);

		it(
			"resolves to the failure envelope when dispatchCommand throws a command error",
			async (): Promise<void> => {
				vi.mocked(parseTsInspectArguments).mockReturnValue(PARSED_ARGUMENTS);
				vi.mocked(createTsInspectProject).mockReturnValue(PROJECT_CONTEXT);
				vi.mocked(dispatchCommand).mockImplementation(
					(): never => {
						throw COMMAND_ERROR;
					},
				);
				vi.mocked(buildFailureResult).mockReturnValue(FAILURE_ENVELOPE);

				const envelope: TsInspectResult = await runTsInspect(
					TYPE_TOKENS,
				);

				expect(envelope).toEqual(FAILURE_ENVELOPE);
				expect(buildSuccessEnvelope).not.toHaveBeenCalled();
				expect(buildFailureResult).toHaveBeenCalledWith({
					caughtError: COMMAND_ERROR,
					argv: TYPE_TOKENS,
					parsed: PARSED_ARGUMENTS,
				});
			},
		);

		it(
			"resolves to the failure envelope when argument parsing fails before a parsed result exists",
			async (): Promise<void> => {
				vi.mocked(parseTsInspectArguments).mockImplementation(
					(): never => {
						throw COMMAND_ERROR;
					},
				);
				vi.mocked(buildFailureResult).mockReturnValue(FAILURE_ENVELOPE);

				const envelope: TsInspectResult = await runTsInspect(
					TYPE_TOKENS,
				);

				expect(envelope).toEqual(FAILURE_ENVELOPE);
				expect(createTsInspectProject).not.toHaveBeenCalled();
				expect(dispatchCommand).not.toHaveBeenCalled();
				expect(buildFailureResult).toHaveBeenCalledWith({
					caughtError: COMMAND_ERROR,
					argv: TYPE_TOKENS,
					parsed: undefined,
				});
			},
		);
	},
);
