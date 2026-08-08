import type {
	BuildParameterDescriptionParams,
	InspectFunctionParametersParams,
	TsInspectParameterDescription,
} from "@types-internal/parameter-types.js";
import type {
	TsInspectPropertyDescription,
} from "@types-internal/property-types.js";
import type {
	TsInspectTypeText,
} from "@types-internal/type-description-types.js";

import {
	renderTypeText,
} from "@helpers/type-classification.js";
import {
	inspectProperties,
} from "@inspectors/inspect-properties.js";

import type {
	ParameterDeclaration,
	Type,
} from "ts-morph";

/**
 * Whether a parameter type is an object-like type worth expanding.
 *
 * @param {Type} parameterType - The parameter's resolved type.
 * @returns {boolean} True when the type is object-like (not a primitive).
 */
function isObjectLikeParameterType(
	parameterType: Type,
): boolean {
	if (
		parameterType.isUnion() === true
		|| parameterType.isIntersection() === true
	) {
		const isUnionOrIntersection: boolean = true;
		return isUnionOrIntersection;
	}

	const isObjectLike: boolean = (
		parameterType.isObject() === true
		|| parameterType.isClass() === true
		|| parameterType.isInterface() === true
		|| parameterType.isTuple() === true
		|| parameterType.isArray() === true
	);

	return isObjectLike;
}

/**
 * Build a parameter description DTO from a parameter declaration.
 *
 * Object-like parameters are expanded into their direct properties; primitive
 * parameters yield an empty properties array.
 *
 * @param {BuildParameterDescriptionParams} params - The parameter and the repository root.
 * @returns {TsInspectParameterDescription} The parameter description.
 */
function buildParameterDescription(
	params: BuildParameterDescriptionParams,
): TsInspectParameterDescription {
	const {
		parameter,
		rootDir,
	}: BuildParameterDescriptionParams = params;

	const name: string = parameter.getName();
	const parameterType: Type = parameter.getType();
	const typeText: TsInspectTypeText = renderTypeText(
		{
			type: parameterType,
			contextNode: parameter,
		},
	);
	const optional: boolean = parameter.isOptional();
	const rest: boolean = parameter.isRestParameter();
	const hasInitializer: boolean = (
		parameter.getInitializer() !== undefined
	);

	let properties: TsInspectPropertyDescription[];
	if (
		isObjectLikeParameterType(
			parameterType,
		) === true
	) {
		properties = inspectProperties(
			{
				type: parameterType,
				contextNode: parameter,
				rootDir,
			},
		);
	} else {
		properties = [];
	}

	const parameterDescription: TsInspectParameterDescription = {
		name,
		type: typeText,
		optional,
		rest,
		hasInitializer,
		properties,
	};

	return parameterDescription;
}

/**
 * Inspect all parameters of a function declaration.
 *
 * @param {InspectFunctionParametersParams} params - The function to inspect and the repository root.
 * @returns {TsInspectParameterDescription[]} The parameter descriptions.
 */
function inspectFunctionParameters(
	params: InspectFunctionParametersParams,
): TsInspectParameterDescription[] {
	const {
		functionDeclaration,
		rootDir,
	}: InspectFunctionParametersParams = params;

	const parameterDescriptions: TsInspectParameterDescription[] = [];
	const parameters: ParameterDeclaration[] = functionDeclaration.getParameters();

	for (
		let index: number = 0;
		index < parameters.length;
		index++
	) {
		const parameter: ParameterDeclaration = parameters[index];
		const description: TsInspectParameterDescription = buildParameterDescription(
			{
				parameter,
				rootDir,
			},
		);
		parameterDescriptions.push(description);
	}

	return parameterDescriptions;
}

export {
	inspectFunctionParameters,
};
