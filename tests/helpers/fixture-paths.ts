import {
	resolve,
} from "node:path";

/**
 * Resolves the absolute path of a fixture file under `tests/fixtures/`.
 *
 * The path is computed relative to the current working directory, which is
 * the repository root when tests run through Vitest.
 *
 * @param {string} fixtureName - The file name of the fixture under `tests/fixtures/`.
 * @returns {string} The absolute path to the fixture file.
 */
export function resolveFixturePath(
	fixtureName: string,
): string {
	const fixturePath: string = resolve(
		process.cwd(),
		"tests",
		"fixtures",
		fixtureName,
	);
	return fixturePath;
}
