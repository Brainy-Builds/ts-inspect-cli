import type {
	TsInspectCommandResult,
} from "@types-internal/command-result-types.js";
import type {
	RunSymbolCommandParams,
} from "@types-internal/handler-params-types.js";
import type {
	TsInspectPropertiesResult,
	TsInspectPropertyDescription,
	TsInspectUnionMemberDescription,
} from "@types-internal/property-types.js";
import type {
	TsInspectProjectContext,
} from "@types-internal/query-types.js";
import type {
	BuildIntersectionMembersParams,
	TsInspectTypeDescription,
	TsInspectTypeText,
} from "@types-internal/type-description-types.js";

import {
	getSymbolOfDeclaration,
	getTypeOfDeclaration,
} from "@handlers/get-declaration-meta.js";
import {
	resolveSingleSymbol,
} from "@handlers/resolve-single-symbol.js";
import {
	boundTypeText,
} from "@helpers/text-bounding.js";
import {
	inspectProperties,
	inspectUnionMembers,
} from "@inspectors/inspect-properties.js";
import {
	buildTypeDescription,
} from "@inspectors/inspect-type.js";

import type {
	Node,
	Symbol as TsMorphSymbol,
	Type,
} from "ts-morph";

/**
 * Build the intersection member texts of a type, when it is an intersection.
 *
 * @param {BuildIntersectionMembersParams} params - The type and the rendering context node.
 * @returns {TsInspectTypeText[]} The intersection member texts.
 */
function buildIntersectionMembers(
	params: BuildIntersectionMembersParams,
): TsInspectTypeText[] {
	const {
		type,
		declaration,
	}: BuildIntersectionMembersParams = params;

	const intersectionMembers: TsInspectTypeText[] = [];

	if (
		type.isIntersection() === true
	) {
		const intersectionTypes: Type[] = type.getIntersectionTypes();

		for (
			let index: number = 0;
			index < intersectionTypes.length;
			index++
		) {
			const memberType: Type = intersectionTypes[index];
			const memberText: TsInspectTypeText = boundTypeText(
				memberType.getText(
					declaration,
				),
			);
			intersectionMembers.push(memberText);
		}
	}

	return intersectionMembers;
}

/**
 * Run the `properties` command.
 *
 * @param {RunSymbolCommandParams} params - The argument and the loaded project context.
 * @returns {TsInspectCommandResult} The properties result.
 */
function runPropertiesCommand(
	params: RunSymbolCommandParams,
): TsInspectCommandResult {
	const {
		argument,
		projectContext,
	}: RunSymbolCommandParams = params;

	const {
		rootDir,
	}: TsInspectProjectContext = projectContext;
	const declaration: Node = resolveSingleSymbol(
		{
			projectContext,
			name: argument,
		},
	);
	const symbol: TsMorphSymbol = getSymbolOfDeclaration(
		declaration,
	);
	const type: Type = getTypeOfDeclaration(
		declaration,
	);
	const resolvedType: TsInspectTypeDescription = buildTypeDescription(
		{
			type,
			contextNode: declaration,
		},
	);

	if (
		type.isUnion() === true
	) {
		const unionMembers: TsInspectUnionMemberDescription[] = inspectUnionMembers(
			{
				type,
				contextNode: declaration,
				rootDir,
			},
		);

		const unionResult: TsInspectPropertiesResult = {
			symbol: symbol.getName(),
			kind: declaration.getKindName(),
			resolvedType,
			properties: [],
			unionMembers,
			intersectionMembers: undefined,
		};

		return unionResult;
	}

	const properties: TsInspectPropertyDescription[] = inspectProperties(
		{
			type,
			contextNode: declaration,
			rootDir,
		},
	);
	const intersectionMembers: TsInspectTypeText[] = buildIntersectionMembers(
		{
			type,
			declaration,
		},
	);

	const result: TsInspectPropertiesResult = {
		symbol: symbol.getName(),
		kind: declaration.getKindName(),
		resolvedType,
		properties,
		unionMembers: undefined,
		intersectionMembers: (
			intersectionMembers.length > 0
				? intersectionMembers
				: undefined
		),
	};

	return result;
}

export {
	buildIntersectionMembers,
	runPropertiesCommand,
};
