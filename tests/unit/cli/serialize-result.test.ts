import {
	afterEach,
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
	TS_INSPECT_JSON_INDENTATION,
} from "@config/TsInspect-config";

import {
	serializeTsInspectResult,
} from "@cli/serialize-result";

import type {
	MockInstance,
} from "vitest";


/** Captured stdout writes during a test. */
let capturedWrites: unknown[] = [];

/** The mocked stdout write spy. */
let stdoutWriteSpy: MockInstance;

afterEach(
	(): void => {
		stdoutWriteSpy.mockRestore();
		capturedWrites = [];
	},
);

/**
 * Push a written chunk into the captured writes bucket.
 *
 * @param {unknown} chunk - The chunk passed to process.stdout.write.
 * @returns {boolean} True to signal the write succeeded.
 */
function captureWrite(
	chunk: unknown,
): boolean {
	capturedWrites.push(chunk);
	const result: boolean = true;
	return result;
}

/**
 * Capture process.stdout.write calls into the captured writes bucket.
 *
 * @returns {void}
 */
function captureStdout(): void {
	stdoutWriteSpy = vi.spyOn(
		process.stdout,
		"write",
	);
	stdoutWriteSpy.mockImplementation(
		captureWrite,
	);
}

/**
 * Build a minimal success envelope for serialization.
 *
 * @returns {TsInspectSuccessResult} The success envelope.
 */
function buildSuccessEnvelope(): TsInspectSuccessResult {
	const envelope: TsInspectSuccessResult = {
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
				text: "function getUserById(id: number): Promise<UserProfile | null>",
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
	return envelope;
}

describe(
	"serializeTsInspectResult",
	(): void => {
		it(
			"writes the JSON serialization of the envelope to stdout",
			(): void => {
				captureStdout();
				const envelope: TsInspectResult = buildSuccessEnvelope();

				serializeTsInspectResult(
					envelope,
				);

				expect(stdoutWriteSpy).toHaveBeenCalledTimes(1);
				const writtenChunk: unknown = capturedWrites[0];
				expect(typeof writtenChunk).toBe("string");
				const written: string = writtenChunk as string;
				expect(written.endsWith("\n")).toBe(true);
				expect(written).toBe(`${JSON.stringify(
					envelope,
					null,
					TS_INSPECT_JSON_INDENTATION,
				)}\n`);
			},
		);

		it(
			"writes indented JSON with the configured indentation width",
			(): void => {
				captureStdout();
				const envelope: TsInspectResult = buildSuccessEnvelope();

				serializeTsInspectResult(
					envelope,
				);

				const written: string = capturedWrites[0] as string;
				expect(written).toContain("\n  \"ok\": true");
				expect(written).toContain("\n  \"command\": \"type\"");
				expect(written).toContain("\n    \"symbol\": \"getUserById\"");
				expect(written).toContain("\n    \"nodeKind\": \"FunctionDeclaration\"");
			},
		);

		it(
			"writes a failure envelope without any diagnostics mixed in",
			(): void => {
				captureStdout();
				const failureEnvelope: TsInspectResult = {
					ok: false,
					command: "at",
					query: {
						symbol: undefined,
						location: "src/file.ts:1:1",
						file: undefined,
					},
					error: {
						code: "INVALID_LOCATION",
						message: "The location src/file.ts:1:1 could not be resolved.",
						candidates: undefined,
					},
				};

				serializeTsInspectResult(
					failureEnvelope,
				);

				expect(stdoutWriteSpy).toHaveBeenCalledTimes(1);
				const written: string = capturedWrites[0] as string;
				const parsed: unknown = JSON.parse(
					written,
				);
				expect(parsed).toEqual(failureEnvelope);
			},
		);
	},
);
