import type {
	InspectDefinitionsParams,
	TsInspectDeclarationInfo,
} from "@types-internal/definition-types.js";

import {
	getDeclarationInfo,
} from "@helpers/node-location.js";

import type {
	Node,
} from "ts-morph";

/**
 * Inspect the declarations of a symbol.
 *
 * Returns one declaration-info DTO per declaration; multiple declarations
 * (e.g. overloads, merged interfaces) are all preserved.
 *
 * @param {InspectDefinitionsParams} params - The symbol to inspect and the repository root.
 * @returns {TsInspectDeclarationInfo[]} The declaration descriptions.
 */
function inspectDefinitions(
	params: InspectDefinitionsParams,
): TsInspectDeclarationInfo[] {
	const {
		symbol,
		rootDir,
	}: InspectDefinitionsParams = params;

	const declarationInfos: TsInspectDeclarationInfo[] = [];
	const declarations: Node[] = symbol.getDeclarations();

	for (
		let index: number = 0;
		index < declarations.length;
		index++
	) {
		const declaration: Node = declarations[index];
		const info: TsInspectDeclarationInfo = getDeclarationInfo(
			{
				declaration,
				rootDir,
			},
		);
		declarationInfos.push(info);
	}

	return declarationInfos;
}

export {
	inspectDefinitions,
};
