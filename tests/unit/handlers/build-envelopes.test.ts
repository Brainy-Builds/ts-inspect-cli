import {
	describe,
	expect,
	it,
} from "vitest";


import {
	TsInspectCommandError,
} from "@types-internal/commands-types";
import type {
	TsInspectCommand,
	TsInspectParsedArguments,
} from "@types-internal/commands-types";
import type {
	TsInspectErrorResult,
	TsInspectResult,
	TsInspectSuccessResult,
} from "@types-internal/result-types";
import type {
	TsInspectSymbolCandidate,
} from "@types-internal/symbol-types";
import type {
	TsInspectTypeResult,
} from "@types-internal/type-description-types";

import {
	buildFailureEnvelope,
	buildFailureResult,
	buildFallbackParsedArguments,
	buildSuccessEnvelope,
} from "@handlers/build-envelopes";

const TYPE_COMMAND: TsInspectCommand = "type";
const AT_COMMAND: TsInspectCommand = "at";
const SYMBOL_ARGUMENT: string = "getUserById";
const LOCATION_ARGUMENT: string = "src/sample-project.ts:3:10";

const PARSED_TYPE_ARGUMENT: TsInspectParsedArguments = {
	command: TYPE_COMMAND,
	argument: SYMBOL_ARGUMENT,
};

const SYMBOL_NOT_FOUND_ERROR: TsInspectCommandError = new TsInspectCommandError({
	code: "SYMBOL_NOT_FOUND",
	message: "Could not find symbol getUserById",
});

const AMBIGUOUS_CANDIDATE: TsInspectSymbolCandidate = {
	name: "sharedName",
	kind: "FunctionDeclaration",
	location: {
		file: "src/ambiguity-project.ts",
		line: 1,
		column: 1,
	},
	external: false,
};

const TYPE_RESULT: TsInspectTypeResult = {
	symbol: SYMBOL_ARGUMENT,
	nodeKind: "FunctionDeclaration",
	nodeText: {
		text: "function getUserById(id: number): Promise<UserProfile | null>",
		truncated: false,
	},
	location: {
		file: "src/sample-project.ts",
		line: 3,
		column: 10,
	},
	type: {
		display: "Promise<UserProfile | null>",
		resolved: "Promise<UserProfile | null>",
		kind: "reference",
		union: false,
		intersection: false,
		alias: undefined,
		truncated: false,
	},
};

describe(
	"buildSuccessEnvelope",
	(): void => {
		it(
			"wraps the command result in a success envelope with a symbol query",
			(): void => {
				const envelope: TsInspectResult = buildSuccessEnvelope({
					parsed: PARSED_TYPE_ARGUMENT,
					result: TYPE_RESULT,
				});

				const expectedEnvelope: TsInspectSuccessResult = {
					ok: true,
					command: TYPE_COMMAND,
					query: {
						symbol: SYMBOL_ARGUMENT,
						location: undefined,
						file: undefined,
					},
					result: TYPE_RESULT,
				};

				expect(envelope).toEqual(expectedEnvelope);
			},
		);

		it(
			"builds a location query when the argument carries colons",
			(): void => {
				const parsedLocation: TsInspectParsedArguments = {
					command: AT_COMMAND,
					argument: LOCATION_ARGUMENT,
				};

				const envelope: TsInspectResult = buildSuccessEnvelope({
					parsed: parsedLocation,
					result: TYPE_RESULT,
				});

				const expectedEnvelope: TsInspectSuccessResult = {
					ok: true,
					command: AT_COMMAND,
					query: {
						symbol: undefined,
						location: LOCATION_ARGUMENT,
						file: undefined,
					},
					result: TYPE_RESULT,
				};

				expect(envelope).toEqual(expectedEnvelope);
			},
		);
	},
);

describe(
	"buildFailureEnvelope",
	(): void => {
		it(
			"wraps the error code and message in a failure envelope",
			(): void => {
				const envelope: TsInspectResult = buildFailureEnvelope({
					parsed: PARSED_TYPE_ARGUMENT,
					error: SYMBOL_NOT_FOUND_ERROR,
					candidates: undefined,
				});

				const expectedEnvelope: TsInspectErrorResult = {
					ok: false,
					command: TYPE_COMMAND,
					query: {
						symbol: SYMBOL_ARGUMENT,
						location: undefined,
						file: undefined,
					},
					error: {
						code: "SYMBOL_NOT_FOUND",
						message: "Could not find symbol getUserById",
						candidates: undefined,
					},
				};

				expect(envelope).toEqual(expectedEnvelope);
			},
		);

		it(
			"carries the ambiguity candidates into the failure envelope",
			(): void => {
				const envelope: TsInspectResult = buildFailureEnvelope({
					parsed: PARSED_TYPE_ARGUMENT,
					error: SYMBOL_NOT_FOUND_ERROR,
					candidates: [
						AMBIGUOUS_CANDIDATE,
					],
				});

				const expectedEnvelope: TsInspectErrorResult = {
					ok: false,
					command: TYPE_COMMAND,
					query: {
						symbol: SYMBOL_ARGUMENT,
						location: undefined,
						file: undefined,
					},
					error: {
						code: "SYMBOL_NOT_FOUND",
						message: "Could not find symbol getUserById",
						candidates: [
							AMBIGUOUS_CANDIDATE,
						],
					},
				};

				expect(envelope).toEqual(expectedEnvelope);
			},
		);
	},
);

describe(
	"buildFallbackParsedArguments",
	(): void => {
		it(
			"extracts a recognized command and its argument from the raw tokens",
			(): void => {
				const fallbackParsed: TsInspectParsedArguments = buildFallbackParsedArguments({
					argv: [
						"type",
						"getUserById",
					],
				});

				const expectedFallbackParsed: TsInspectParsedArguments = {
					command: TYPE_COMMAND,
					argument: SYMBOL_ARGUMENT,
				};

				expect(fallbackParsed).toEqual(expectedFallbackParsed);
			},
		);

		it(
			"falls back to the at command for an unrecognized command token",
			(): void => {
				const fallbackParsed: TsInspectParsedArguments = buildFallbackParsedArguments({
					argv: [
						"not-a-command",
						"src/file.ts",
					],
				});

				const expectedFallbackParsed: TsInspectParsedArguments = {
					command: AT_COMMAND,
					argument: "src/file.ts",
				};

				expect(fallbackParsed).toEqual(expectedFallbackParsed);
			},
		);

		it(
			"returns the at command with an empty argument for empty tokens",
			(): void => {
				const fallbackParsed: TsInspectParsedArguments = buildFallbackParsedArguments({
					argv: [],
				});

				const expectedFallbackParsed: TsInspectParsedArguments = {
					command: AT_COMMAND,
					argument: "",
				};

				expect(fallbackParsed).toEqual(expectedFallbackParsed);
			},
		);

		it(
			"returns an empty argument when only a command token is present",
			(): void => {
				const fallbackParsed: TsInspectParsedArguments = buildFallbackParsedArguments({
					argv: [
						"params",
					],
				});

				const expectedFallbackParsed: TsInspectParsedArguments = {
					command: "params",
					argument: "",
				};

				expect(fallbackParsed).toEqual(expectedFallbackParsed);
			},
		);
	},
);

describe(
	"buildFailureResult with a typed command error",
	(): void => {
		it(
			"passes a typed command error through with its code, message, and candidates",
			(): void => {
				const commandError: TsInspectCommandError = new TsInspectCommandError({
					code: "SYMBOL_NOT_FOUND",
					message: "Could not find symbol getUserById",
					candidates: [
						AMBIGUOUS_CANDIDATE,
					],
				});

				const envelope: TsInspectResult = buildFailureResult({
					caughtError: commandError,
					argv: [],
					parsed: PARSED_TYPE_ARGUMENT,
				});

				const expectedEnvelope: TsInspectErrorResult = {
					ok: false,
					command: TYPE_COMMAND,
					query: {
						symbol: SYMBOL_ARGUMENT,
						location: undefined,
						file: undefined,
					},
					error: {
						code: "SYMBOL_NOT_FOUND",
						message: "Could not find symbol getUserById",
						candidates: [
							AMBIGUOUS_CANDIDATE,
						],
					},
				};

				expect(envelope).toEqual(expectedEnvelope);
			},
		);

		it(
			"builds fallback parsed arguments from argv when parsed is unavailable",
			(): void => {
				const commandError: TsInspectCommandError = new TsInspectCommandError({
					code: "INVALID_ARGUMENT",
					message: "Missing required argument",
				});

				const envelope: TsInspectResult = buildFailureResult({
					caughtError: commandError,
					argv: [
						"type",
						"getUserById",
					],
					parsed: undefined,
				});

				const expectedEnvelope: TsInspectErrorResult = {
					ok: false,
					command: TYPE_COMMAND,
					query: {
						symbol: SYMBOL_ARGUMENT,
						location: undefined,
						file: undefined,
					},
					error: {
						code: "INVALID_ARGUMENT",
						message: "Missing required argument",
						candidates: undefined,
					},
				};

				expect(envelope).toEqual(expectedEnvelope);
			},
		);
	},
);

describe(
	"buildFailureResult project initialization classification",
	(): void => {
		it(
			"classifies an error message mentioning tsconfig as a project initialization failure",
			(): void => {
				const caughtError: Error = new Error(
					"Unable to load tsconfig.json",
				);

				const envelope: TsInspectResult = buildFailureResult({
					caughtError,
					argv: [],
					parsed: PARSED_TYPE_ARGUMENT,
				});

				const expectedEnvelope: TsInspectErrorResult = {
					ok: false,
					command: TYPE_COMMAND,
					query: {
						symbol: SYMBOL_ARGUMENT,
						location: undefined,
						file: undefined,
					},
					error: {
						code: "PROJECT_INITIALIZATION_FAILED",
						message: "Unable to load tsconfig.json",
						candidates: undefined,
					},
				};

				expect(envelope).toEqual(expectedEnvelope);
			},
		);

		it(
			"classifies an error message mentioning the repository root as a project initialization failure",
			(): void => {
				const caughtError: Error = new Error(
					"Could not resolve repository root",
				);

				const envelope: TsInspectResult = buildFailureResult({
					caughtError,
					argv: [],
					parsed: PARSED_TYPE_ARGUMENT,
				});

				const expectedEnvelope: TsInspectErrorResult = {
					ok: false,
					command: TYPE_COMMAND,
					query: {
						symbol: SYMBOL_ARGUMENT,
						location: undefined,
						file: undefined,
					},
					error: {
						code: "PROJECT_INITIALIZATION_FAILED",
						message: "Could not resolve repository root",
						candidates: undefined,
					},
				};

				expect(envelope).toEqual(expectedEnvelope);
			},
		);
	},
);

describe(
	"buildFailureResult inspection failure classification",
	(): void => {
		it(
			"classifies an unrelated error message as an inspection failure",
			(): void => {
				const caughtError: Error = new Error(
					"Something unexpected went wrong",
				);

				const envelope: TsInspectResult = buildFailureResult({
					caughtError,
					argv: [],
					parsed: PARSED_TYPE_ARGUMENT,
				});

				const expectedEnvelope: TsInspectErrorResult = {
					ok: false,
					command: TYPE_COMMAND,
					query: {
						symbol: SYMBOL_ARGUMENT,
						location: undefined,
						file: undefined,
					},
					error: {
						code: "INSPECTION_FAILED",
						message: "Something unexpected went wrong",
						candidates: undefined,
					},
				};

				expect(envelope).toEqual(expectedEnvelope);
			},
		);

		it(
			"classifies a non-Error caught value as an inspection failure",
			(): void => {
				const envelope: TsInspectResult = buildFailureResult({
					caughtError: "boom",
					argv: [],
					parsed: PARSED_TYPE_ARGUMENT,
				});

				const expectedEnvelope: TsInspectErrorResult = {
					ok: false,
					command: TYPE_COMMAND,
					query: {
						symbol: SYMBOL_ARGUMENT,
						location: undefined,
						file: undefined,
					},
					error: {
						code: "INSPECTION_FAILED",
						message: "boom",
						candidates: undefined,
					},
				};

				expect(envelope).toEqual(expectedEnvelope);
			},
		);
	},
);
