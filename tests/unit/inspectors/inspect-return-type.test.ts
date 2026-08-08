import {
	readFileSync,
} from "node:fs";

import {
	describe,
	expect,
	it,
} from "vitest";


import type {
	TsInspectReturnInfo,
} from "@types-internal/return-types";
import type {
	TsInspectTypeText,
} from "@types-internal/type-description-types";

import {
	inspectReturnType,
} from "@inspectors/inspect-return-type";

import {
	createTestProject,
} from "../../helpers/create-test-project";
import {
	resolveFixturePath,
} from "../../helpers/fixture-paths";

import type {
	FunctionDeclaration,
	Project,
	SourceFile,
} from "ts-morph";

const PROJECT_ROOT: string = process.cwd();

/** Source text of a synchronous function returning a primitive. */
const SYNC_PRIMITIVE_TEXT: string = `
	export function add(a: number, b: number): number {
		return a + b;
	}
`;

/** Source text of a function returning `Promise<unknown>`. */
const PROMISE_UNKNOWN_TEXT: string = `
	export function fetchUnknown(): Promise<unknown> {
		return Promise.resolve(undefined);
	}
`;

/** Source text of a non-async function returning `Promise<string>`. */
const SYNC_PROMISE_TEXT: string = `
	export function fetchData(): Promise<string> {
		return Promise.resolve("data");
	}
`;

/** Source text of a function returning a named object type. */
const OBJECT_RESULT_TEXT: string = `
	export interface Result {
		ok: boolean;
	}

	export function buildResult(): Result {
		return { ok: true };
	}
`;

/** Source text of a function returning an inline object type. */
const INLINE_OBJECT_TEXT: string = `
	export function buildPayload(): {
		data: unknown;
	} {
		return { data: null };
	}
`;

/** Source text of a function with no parameters and a void return. */
const NO_PARAMS_TEXT: string = `
	export function noParams(): void {
	}
`;

/** Fixture text of `tests/fixtures/sample-project.ts`. */
const SAMPLE_PROJECT_TEXT: string = readFileSync(
	resolveFixturePath("sample-project.ts"),
	"utf8",
);

describe(
	"inspectReturnType over the sample-project fixture",
	(): void => {
		it(
			"reports a Promise payload for the async getUserById function",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const getUserById: FunctionDeclaration = sourceFile.getFunction("getUserById")!;

				const result: TsInspectReturnInfo = inspectReturnType({
					functionDeclaration: getUserById,
				});

				const expectedDisplay: TsInspectTypeText = {
					text: "Promise<UserProfile | null>",
					truncated: false,
				};
				expect(result.display).toEqual(expectedDisplay);
				expect(result.resolved).toEqual(expectedDisplay);
				expect(result.async).toBe(true);
				expect(result.promise).toBe(true);
				expect(result.promisePayload).toEqual({
					text: "UserProfile | null",
					truncated: false,
				});
			},
		);

		it(
			"reports the inline object payload of the async asyncFetchData function",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const asyncFetchData: FunctionDeclaration = sourceFile.getFunction("asyncFetchData")!;

				const result: TsInspectReturnInfo = inspectReturnType({
					functionDeclaration: asyncFetchData,
				});

				expect(result.display).toEqual({
					text: "Promise<{ data: unknown; }>",
					truncated: false,
				});
				expect(result.async).toBe(true);
				expect(result.promise).toBe(true);
				expect(result.promisePayload).toEqual({
					text: "{ data: unknown; }",
					truncated: false,
				});
			},
		);

		it(
			"reports a non-promise union return for the overloadedFunc implementation",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					resolveFixturePath("sample-project.ts"),
					SAMPLE_PROJECT_TEXT,
				);
				const overloadedFunc: FunctionDeclaration = sourceFile.getFunction("overloadedFunc")!;

				const result: TsInspectReturnInfo = inspectReturnType({
					functionDeclaration: overloadedFunc,
				});

				expect(result.display.text).toBe("string | number");
				expect(result.async).toBe(false);
				expect(result.promise).toBe(false);
				expect(result.promisePayload).toBe(undefined);
			},
		);
	},
);

describe(
	"inspectReturnType over inline source text",
	(): void => {
		it(
			"reports a primitive return type for a synchronous function",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/sync-primitive.ts`,
					SYNC_PRIMITIVE_TEXT,
				);
				const add: FunctionDeclaration = sourceFile.getFunction("add")!;

				const result: TsInspectReturnInfo = inspectReturnType({
					functionDeclaration: add,
				});

				const expectedText: TsInspectTypeText = {
					text: "number",
					truncated: false,
				};
				expect(result.display).toEqual(expectedText);
				expect(result.resolved).toEqual(expectedText);
				expect(result.async).toBe(false);
				expect(result.promise).toBe(false);
				expect(result.promisePayload).toBe(undefined);
			},
		);

		it(
			"extracts an unknown payload from a Promise<unknown> return type",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/promise-unknown.ts`,
					PROMISE_UNKNOWN_TEXT,
				);
				const fetchUnknown: FunctionDeclaration = sourceFile.getFunction("fetchUnknown")!;

				const result: TsInspectReturnInfo = inspectReturnType({
					functionDeclaration: fetchUnknown,
				});

				expect(result.display).toEqual({
					text: "Promise<unknown>",
					truncated: false,
				});
				expect(result.async).toBe(false);
				expect(result.promise).toBe(true);
				expect(result.promisePayload).toEqual({
					text: "unknown",
					truncated: false,
				});
			},
		);

		it(
			"extracts a string payload from a non-async Promise<string> function",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/sync-promise.ts`,
					SYNC_PROMISE_TEXT,
				);
				const fetchData: FunctionDeclaration = sourceFile.getFunction("fetchData")!;

				const result: TsInspectReturnInfo = inspectReturnType({
					functionDeclaration: fetchData,
				});

				expect(result.display).toEqual({
					text: "Promise<string>",
					truncated: false,
				});
				expect(result.async).toBe(false);
				expect(result.promise).toBe(true);
				expect(result.promisePayload).toEqual({
					text: "string",
					truncated: false,
				});
			},
		);
	},
);

describe(
	"inspectReturnType on non-promise object and void returns",
	(): void => {
		it(
			"reports a named object return type without promise flags",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/object-result.ts`,
					OBJECT_RESULT_TEXT,
				);
				const buildResult: FunctionDeclaration = sourceFile.getFunction("buildResult")!;

				const result: TsInspectReturnInfo = inspectReturnType({
					functionDeclaration: buildResult,
				});

				expect(result.display).toEqual({
					text: "Result",
					truncated: false,
				});
				expect(result.async).toBe(false);
				expect(result.promise).toBe(false);
				expect(result.promisePayload).toBe(undefined);
			},
		);

		it(
			"reports an inline object return type without promise flags",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/inline-object.ts`,
					INLINE_OBJECT_TEXT,
				);
				const buildPayload: FunctionDeclaration = sourceFile.getFunction("buildPayload")!;

				const result: TsInspectReturnInfo = inspectReturnType({
					functionDeclaration: buildPayload,
				});

				expect(result.display).toEqual({
					text: "{ data: unknown; }",
					truncated: false,
				});
				expect(result.async).toBe(false);
				expect(result.promise).toBe(false);
				expect(result.promisePayload).toBe(undefined);
			},
		);

		it(
			"reports a void return for a function with no parameters",
			(): void => {
				const project: Project = createTestProject();
				const sourceFile: SourceFile = project.createSourceFile(
					`${PROJECT_ROOT}/src/no-params.ts`,
					NO_PARAMS_TEXT,
				);
				const noParams: FunctionDeclaration = sourceFile.getFunction("noParams")!;

				const result: TsInspectReturnInfo = inspectReturnType({
					functionDeclaration: noParams,
				});

				expect(result.display).toEqual({
					text: "void",
					truncated: false,
				});
				expect(result.async).toBe(false);
				expect(result.promise).toBe(false);
				expect(result.promisePayload).toBe(undefined);
			},
		);
	},
);
