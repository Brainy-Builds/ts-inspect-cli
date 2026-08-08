import type {
	FunctionDeclaration,
	ParameterDeclaration,
	Type,
} from "ts-morph";

import type {
	TsInspectParameterDescription,
} from "@/types/tools/TsInspect/TsInspect-types";

import {
	inspectProperties,
} from "./inspect-properties";

import {
	getNodeLocation,
	renderTypeText,
} from "./ts-inspect-helpers";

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
		return true;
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
 * @param {ParameterDeclaration} parameter - The parameter declaration.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectParameterDescription} The parameter description.
 */
function buildParameterDescription(
	parameter: ParameterDeclaration,
	rootDir: string,
): TsInspectParameterDescription {
	const name: string = parameter.getName();
	const parameterType: Type = parameter.getType();
	const typeText = renderTypeText(
		parameterType,
		parameter,
	);
	const optional: boolean = parameter.isOptional();
	const rest: boolean = parameter.isRestParameter();
	const hasInitializer: boolean = (
		parameter.getInitializer() !== undefined
	);

	let properties;
	if (
		isObjectLikeParameterType(
			parameterType,
		) === true
	) {
		properties = inspectProperties(
			parameterType,
			parameter,
			rootDir,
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
 * @param {FunctionDeclaration} functionDeclaration - The function to inspect.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectParameterDescription[]} The parameter descriptions.
 */
function inspectFunctionParameters(
	functionDeclaration: FunctionDeclaration,
	rootDir: string,
): TsInspectParameterDescription[] {
	const parameterDescriptions: TsInspectParameterDescription[] = [];
	const parameters: ParameterDeclaration[] = functionDeclaration.getParameters();

	for (
		let index: number = 0;
		index < parameters.length;
		index++
	) {
		const parameter: ParameterDeclaration = parameters[index];
		const description: TsInspectParameterDescription = buildParameterDescription(
			parameter,
			rootDir,
		);
		parameterDescriptions.push(description);
	}

	return parameterDescriptions;
}

export {
	inspectFunctionParameters,
};
