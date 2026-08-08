import type {
	BuildQueryParams,
} from "@types-internal/commands-types.js";
import type {
	TsInspectQuery,
} from "@types-internal/query-types.js";

/**
 * Convert the raw command argument into a typed query DTO.
 *
 * A bare name maps to `symbol`; a `file:line:column` string maps to
 * `location`; a plain file path maps to `file`.
 *
 * @param {BuildQueryParams} params - The validated command and its argument.
 * @returns {TsInspectQuery} The typed query DTO.
 */
function buildQuery(
	params: BuildQueryParams,
): TsInspectQuery {
	const {
		command,
		argument,
	}: BuildQueryParams = params;

	const hasColons: boolean = argument.includes(":");
	const isFileCommand: boolean = (
		command === "imports"
		|| command === "exports"
	);
	const isTypeScriptFile: boolean = (
		argument.endsWith(".ts")
		|| argument.endsWith(".tsx")
		|| argument.endsWith(".mts")
		|| argument.endsWith(".cts")
	);

	let query: TsInspectQuery;

	if (
		isFileCommand === true
	) {
		query = {
			symbol: undefined,
			location: undefined,
			file: argument,
		};
	} else if (
		hasColons === true
	) {
		query = {
			symbol: undefined,
			location: argument,
			file: undefined,
		};
	} else if (
		isTypeScriptFile === true
	) {
		query = {
			symbol: undefined,
			location: undefined,
			file: argument,
		};
	} else {
		query = {
			symbol: argument,
			location: undefined,
			file: undefined,
		};
	}

	return query;
}

export {
	buildQuery,
};
