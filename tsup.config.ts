import {
	defineConfig,
} from "tsup";

export default defineConfig({
	entry: [
		"src/index.ts",
		"src/ts-inspect.ts",
	],
	format: [
		"esm",
	],
	dts: true,
	clean: true,
	tsconfig: "./tsconfig.build.json",
	external: [
		"ts-morph",
	],
});
