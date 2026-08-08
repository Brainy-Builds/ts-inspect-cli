import type {
	Node,
	Symbol as TsMorphSymbol,
	Type,
} from "ts-morph";

import type {
	TsInspectPropertyDescription,
	TsInspectUnionMemberDescription,
} from "@/types/tools/TsInspect/TsInspect-types";

import {
	TS_INSPECT_MAX_PROPERTY_EXPANSION_DEPTH,
} from "@/config/tools/TsInspect/TsInspect-config";

import {
	getDeclarationInfo,
	getNodeLocation,
	renderTypeText,
} from "./ts-inspect-helpers";

/**
 * Whether a property symbol's declaration carries a `?` question token.
 *
 * @param {TsMorphSymbol} propertySymbol - The property symbol to test.
 * @returns {boolean} True when the property is syntactically optional.
 */
function isPropertyOptional(
	propertySymbol: TsMorphSymbol,
): boolean {
	const declarations = propertySymbol.getDeclarations();

	for (
		let index: number = 0;
		index < declarations.length;
		index++
	) {
		const declaration = declarations[index];

		if (
			"hasQuestionToken" in declaration
			&& typeof declaration.hasQuestionToken === "function"
		) {
			const hasQuestion: boolean = declaration.hasQuestionToken();
			if (
				hasQuestion === true
			) {
				return true;
			}
		}
	}

	return false;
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
	const declarations = propertySymbol.getDeclarations();

	for (
		let index: number = 0;
		index < declarations.length;
		index++
	) {
		const declaration = declarations[index];

		if (
			"isReadonly" in declaration
			&& typeof declaration.isReadonly === "function"
		) {
			const isReadonly: boolean = declaration.isReadonly();
			if (
				isReadonly === true
			) {
				return true;
			}
		}
	}

	return false;
}

/**
 * Get the declared type of a property symbol.
 *
 * Prefers the type of the first declaration node when the node exposes a
 * `getType` method (accurate for literal-typed members), falling back to the
 * symbol's declared type and finally the context node's type.
 *
 * @param {TsMorphSymbol} propertySymbol - The property symbol.
 * @param {Node} contextNode - The node used as the type-rendering context.
 * @returns {Type} The property's declared type.
 */
function getPropertyType(
	propertySymbol: TsMorphSymbol,
	contextNode: Node,
): Type {
	const declarations = propertySymbol.getDeclarations();

	if (
		declarations.length > 0
		&& "getType" in declarations[0]
		&& typeof declarations[0].getType === "function"
	) {
		return declarations[0].getType();
	}

	const declaredType: Type = propertySymbol.getDeclaredType();

	if (
		declaredType !== undefined
	) {
		return declaredType;
	}

	return contextNode.getType();
}

/**
 * Build a property description DTO from a property symbol.
 *
 * @param {TsMorphSymbol} propertySymbol - The property symbol.
 * @param {Node} contextNode - The node used as the type-rendering context.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectPropertyDescription} The property description.
 */
function buildPropertyDescription(
	propertySymbol: TsMorphSymbol,
	contextNode: Node,
	rootDir: string,
): TsInspectPropertyDescription {
	const name: string = propertySymbol.getName();
	const propertyType: Type = getPropertyType(
		propertySymbol,
		contextNode,
	);
	const typeText = renderTypeText(
		propertyType,
		contextNode,
	);
	const optional: boolean = isPropertyOptional(
		propertySymbol,
	);
	const isReadonly: boolean = isPropertyReadonly(
		propertySymbol,
	);

	const declarations = propertySymbol.getDeclarations();
	let location;
	if (
		declarations.length > 0
	) {
		location = getNodeLocation(
			declarations[0],
			rootDir,
		);
	} else {
		location = undefined;
	}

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
 * @param {Type} type - The object-like type to inspect.
 * @param {Node} contextNode - The node used as the type-rendering context.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectPropertyDescription[]} The type's direct properties.
 */
function inspectProperties(
	type: Type,
	contextNode: Node,
	rootDir: string,
): TsInspectPropertyDescription[] {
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
			propertySymbol,
			contextNode,
			rootDir,
		);
		properties.push(propertyDescription);
	}

	return properties;
}

/**
 * Inspect a union type as distinct members, each with its own properties.
 * Never flattens a union into a misleading combined object contract.
 *
 * @param {Type} type - The union type to inspect.
 * @param {Node} contextNode - The node used as the type-rendering context.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectUnionMemberDescription[]} The union member descriptions.
 */
function inspectUnionMembers(
	type: Type,
	contextNode: Node,
	rootDir: string,
): TsInspectUnionMemberDescription[] {
	const members: TsInspectUnionMemberDescription[] = [];
	const unionTypes: Type[] = type.getUnionTypes();

	for (
		let index: number = 0;
		index < unionTypes.length;
		index++
	) {
		const memberType: Type = unionTypes[index];
		const display: string = memberType.getText(
			contextNode,
		);
		const properties: TsInspectPropertyDescription[] = inspectProperties(
			memberType,
			contextNode,
			rootDir,
		);

		const memberDescription: TsInspectUnionMemberDescription = {
			display,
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
