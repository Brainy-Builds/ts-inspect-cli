import {
	Node,
} from "ts-morph";

import type {
	BuildPropertyDescriptionParams,
	BuildPropertyLocationParams,
	InspectPropertiesParams,
	InspectUnionMembersParams,
	TsInspectPropertyDescription,
	TsInspectUnionMemberDescription,
} from "@types-internal/property-types.js";
import type {
	TsInspectLocation,
} from "@types-internal/query-types.js";
import type {
	TsInspectTypeText,
} from "@types-internal/type-description-types.js";

import {
	TS_INSPECT_MAX_PROPERTY_EXPANSION_DEPTH,
} from "@config/TsInspect-config.js";

import {
	getNodeLocation,
} from "@helpers/node-location.js";
import {
	renderTypeText,
} from "@helpers/type-classification.js";

import type {
	Symbol as TsMorphSymbol,
	Type,
} from "ts-morph";

/**
 * Whether a property symbol's declaration carries a `?` question token.
 *
 * @param {TsMorphSymbol} propertySymbol - The property symbol to test.
 * @returns {boolean} True when the property is syntactically optional.
 */
function isPropertyOptional(
	propertySymbol: TsMorphSymbol,
): boolean {
	const declarations: Node[] = propertySymbol.getDeclarations();

	for (
		let index: number = 0;
		index < declarations.length;
		index++
	) {
		const declaration: Node = declarations[index];

		if (
			Node.isQuestionTokenable(
				declaration,
			) === true
		) {
			const hasQuestion: boolean = declaration.hasQuestionToken();
			if (
				hasQuestion === true
			) {
				const isOptionalResult: boolean = true;
				return isOptionalResult;
			}
		}
	}

	const isOptionalResult: boolean = false;
	return isOptionalResult;
}

/**
 * Whether a property symbol's declaration carries a `readonly` modifier.
 *
 * @param {TsMorphSymbol} propertySymbol - The property symbol to test.
 * @returns {boolean} True when the property is readonly.
 */
function isPropertyReadonly(
	propertySymbol: TsMorphSymbol,
): boolean {
	const declarations: Node[] = propertySymbol.getDeclarations();

	for (
		let index: number = 0;
		index < declarations.length;
		index++
	) {
		const declaration: Node = declarations[index];

		if (
			Node.isReadonlyable(
				declaration,
			) === true
		) {
			const isReadonly: boolean = declaration.isReadonly();
			if (
				isReadonly === true
			) {
				const isReadonlyResult: boolean = true;
				return isReadonlyResult;
			}
		}
	}

	const isReadonlyResult: boolean = false;
	return isReadonlyResult;
}

/**
 * Get the declared type of a property symbol.
 *
 * Prefers the type of the first declaration node when the node exposes a
 * `getType` method (accurate for literal-typed members), falling back to the
 * symbol's declared type.
 *
 * @param {TsMorphSymbol} propertySymbol - The property symbol.
 * @returns {Type} The property's declared type.
 */
function getPropertyType(
	propertySymbol: TsMorphSymbol,
): Type {
	const declarations: Node[] = propertySymbol.getDeclarations();

	if (
		declarations.length > 0
		&& Node.isTyped(
			declarations[0],
		)
	) {
		const declarationType: Type = declarations[0].getType();
		return declarationType;
	}

	const declaredType: Type = propertySymbol.getDeclaredType();
	return declaredType;
}

/**
 * Build the repository-relative location of a property symbol, if any.
 *
 * @param {BuildPropertyLocationParams} params - The property symbol and the repository root.
 * @returns {TsInspectLocation | undefined} The property location, or undefined.
 */
function buildPropertyLocation(
	params: BuildPropertyLocationParams,
): TsInspectLocation | undefined {
	const {
		propertySymbol,
		rootDir,
	}: BuildPropertyLocationParams = params;

	const declarations: Node[] = propertySymbol.getDeclarations();

	let location: TsInspectLocation | undefined;
	if (
		declarations.length > 0
	) {
		location = getNodeLocation(
			{
				node: declarations[0],
				rootDir,
			},
		);
	} else {
		location = undefined;
	}

	return location;
}

/**
 * Build a property description DTO from a property symbol.
 *
 * @param {BuildPropertyDescriptionParams} params - The property symbol, its context node, and the repository root.
 * @returns {TsInspectPropertyDescription} The property description.
 */
function buildPropertyDescription(
	params: BuildPropertyDescriptionParams,
): TsInspectPropertyDescription {
	const {
		propertySymbol,
		contextNode,
		rootDir,
	}: BuildPropertyDescriptionParams = params;

	const name: string = propertySymbol.getName();
	const propertyType: Type = getPropertyType(
		propertySymbol,
	);
	const typeText: TsInspectTypeText = renderTypeText(
		{
			type: propertyType,
			contextNode,
		},
	);
	const optional: boolean = isPropertyOptional(
		propertySymbol,
	);
	const isReadonly: boolean = isPropertyReadonly(
		propertySymbol,
	);
	const location: TsInspectLocation | undefined = buildPropertyLocation(
		{
			propertySymbol,
			rootDir,
		},
	);

	const propertyDescription: TsInspectPropertyDescription = {
		name,
		type: typeText,
		optional,
		readonly: isReadonly,
		location,
	};

	return propertyDescription;
}

/**
 * Inspect the direct properties of an object-like type, up to the configured
 * expansion depth. Does not recursively expand nested properties.
 *
 * @param {InspectPropertiesParams} params - The object-like type, its context node, and the repository root.
 * @returns {TsInspectPropertyDescription[]} The type's direct properties.
 */
function inspectProperties(
	params: InspectPropertiesParams,
): TsInspectPropertyDescription[] {
	const {
		type,
		contextNode,
		rootDir,
	}: InspectPropertiesParams = params;

	const properties: TsInspectPropertyDescription[] = [];

	if (
		TS_INSPECT_MAX_PROPERTY_EXPANSION_DEPTH < 1
	) {
		return properties;
	}

	const propertySymbols: TsMorphSymbol[] = type.getProperties();

	for (
		let index: number = 0;
		index < propertySymbols.length;
		index++
	) {
		const propertySymbol: TsMorphSymbol = propertySymbols[index];
		const propertyDescription: TsInspectPropertyDescription = buildPropertyDescription(
			{
				propertySymbol,
				contextNode,
				rootDir,
			},
		);
		properties.push(propertyDescription);
	}

	return properties;
}

/**
 * Inspect a union type as distinct members, each with its own properties.
 * Never flattens a union into a misleading combined object contract.
 *
 * @param {InspectUnionMembersParams} params - The union type, its context node, and the repository root.
 * @returns {TsInspectUnionMemberDescription[]} The union member descriptions.
 */
function inspectUnionMembers(
	params: InspectUnionMembersParams,
): TsInspectUnionMemberDescription[] {
	const {
		type,
		contextNode,
		rootDir,
	}: InspectUnionMembersParams = params;

	const members: TsInspectUnionMemberDescription[] = [];
	const unionTypes: Type[] = type.getUnionTypes();

	for (
		let index: number = 0;
		index < unionTypes.length;
		index++
	) {
		const memberType: Type = unionTypes[index];
		const memberDisplay: TsInspectTypeText = renderTypeText(
			{
				type: memberType,
				contextNode,
			},
		);
		const properties: TsInspectPropertyDescription[] = inspectProperties(
			{
				type: memberType,
				contextNode,
				rootDir,
			},
		);

		const memberDescription: TsInspectUnionMemberDescription = {
			display: memberDisplay.text,
			properties,
		};

		members.push(memberDescription);
	}

	return members;
}

export {
	inspectProperties,
	inspectUnionMembers,
};
