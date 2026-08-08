import {
	TS_INSPECT_JSON_INDENTATION,
} from "@/config/tools/TsInspect/TsInspect-config";

import type {
	TsInspectResult,
} from "@/types/tools/TsInspect/TsInspect-types";

/**
 * Serialize a ts-inspect result envelope to JSON and write it to stdout.
 *
 * The envelope is fully typed and contains no raw compiler objects, so a
 * plain `JSON.stringify` is safe. This is the only module that touches stdout.
 *
 * @param {TsInspectResult} result - The typed result envelope to write.
 * @returns {void}
 */
function serializeTsInspectResult(
	result: TsInspectResult,
): void {
	const json: string = JSON.stringify(
		result,
		null,
		TS_INSPECT_JSON_INDENTATION,
	);

	process.stdout.write(
		`${json}\n`,
	);
}

export {
	serializeTsInspectResult,
};
