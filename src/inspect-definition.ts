import type {
	Node,
	Symbol as TsMorphSymbol,
} from "ts-morph";

import type {
	TsInspectDeclarationInfo,
} from "@/types/tools/TsInspect/TsInspect-types";

import {
	getDeclarationInfo,
} from "./ts-inspect-helpers";

/**
 * Inspect the declarations of a symbol.
 *
 * Returns one declaration-info DTO per declaration; multiple declarations
 * (e.g. overloads, merged interfaces) are all preserved.
 *
 * @param {TsMorphSymbol} symbol - The symbol to inspect.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectDeclarationInfo[]} The declaration descriptions.
 */
function inspectDefinitions(
	symbol: TsMorphSymbol,
	rootDir: string,
): TsInspectDeclarationInfo[] {
	const declarationInfos: TsInspectDeclarationInfo[] = [];
	const declarations: Node[] = symbol.getDeclarations();

	for (
		let index: number = 0;
		index < declarations.length;
		index++
	) {
		const declaration: Node = declarations[index];
		const info: TsInspectDeclarationInfo = getDeclarationInfo(
			declaration,
			rootDir,
		);
		declarationInfos.push(info);
	}

	return declarationInfos;
}

export {
	inspectDefinitions,
};
