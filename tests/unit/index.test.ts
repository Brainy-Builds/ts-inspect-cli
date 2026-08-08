import {
	describe,
	expect,
	it,
} from "vitest";

import type {
	TsInspectCommandError,
	TsInspectCommandErrorParams,
} from "@types-internal/commands-types";
import type {
	TsInspectQuery,
} from "@types-internal/query-types";

import {
	runTsInspect,
} from "@cli/run-ts-inspect";


describe(
	"public API barrel",
	(): void => {
		it(
			"re-exports runTsInspect as a function",
			async (): Promise<void> => {
				const barrel: typeof import("../../src/index") = await import("../../src/index");
				const exported: unknown = barrel.runTsInspect;
				const isFunction: boolean = (
					typeof exported === "function"
				);
				expect(isFunction).toBe(true);
			},
		);

		it(
			"re-exports the same runTsInspect instance as @cli/run-ts-inspect",
			async (): Promise<void> => {
				const barrel: typeof import("../../src/index") = await import("../../src/index");
				expect(barrel.runTsInspect).toBe(runTsInspect);
			},
		);

		it(
			"re-exports TsInspectCommandError as a constructible Error subclass",
			async (): Promise<void> => {
				const barrel: typeof import("../../src/index") = await import("../../src/index");
				const exported: unknown = barrel.TsInspectCommandError;
				const isFunction: boolean = (
					typeof exported === "function"
				);
				expect(isFunction).toBe(true);

				const errorParams: TsInspectCommandErrorParams = {
					code: "INVALID_COMMAND",
					message: "No command provided.",
				};
				const error: unknown = new (exported as new (
					params: TsInspectCommandErrorParams,
				) => TsInspectCommandError)(errorParams);
				const isErrorInstance: boolean = (
					error instanceof Error
				);
				expect(isErrorInstance).toBe(true);
				expect((error as Error).name).toBe("TsInspectCommandError");
			},
		);

		it(
			"re-exports the TsInspectQuery type that consumers use from @types-internal/query-types",
			(): void => {
				const query: TsInspectQuery = {
					symbol: "getUserById",
					location: undefined,
					file: undefined,
				};
				expect(query.symbol).toBe("getUserById");
			},
		);
	},
);
