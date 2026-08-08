import type {
	GetPromisePayloadParams,
	InspectReturnTypeParams,
	TsInspectReturnInfo,
} from "@types-internal/return-types.js";
import type {
	TsInspectTypeText,
} from "@types-internal/type-description-types.js";

import {
	renderTypeText,
} from "@helpers/type-classification.js";

import type {
	Symbol,
	Type,
} from "ts-morph";

/**
 * Whether a type is Promise-like, determined semantically via its symbol.
 *
 * A type is Promise-like when its (target) symbol is named "Promise".
 * This avoids any string parsing of rendered type text.
 *
 * @param {Type} type - The type to test.
 * @returns {boolean} True when the type resolves to `Promise`.
 */
function isPromiseLike(
	type: Type,
): boolean {
	const symbol: Symbol | undefined = type.getSymbol();
	const symbolIsPromise: boolean = (
		symbol?.getName() === "Promise"
	);

	if (
		symbolIsPromise === true
	) {
		const isPromiseLikeResult: boolean = true;
		return isPromiseLikeResult;
	}

	const targetType: Type | undefined = type.getTargetType();
	const targetSymbol: Symbol | undefined = (
		targetType !== undefined
			? targetType.getSymbol()
			: undefined
	);
	const targetSymbolIsPromise: boolean = (
		targetSymbol?.getName() === "Promise"
	);

	return targetSymbolIsPromise;
}

/**
 * Get the Promise payload type of a Promise-like type, if any.
 *
 * @param {GetPromisePayloadParams} params - The Promise-like type and its rendering context.
 * @returns {TsInspectTypeText | undefined} The bounded payload type text, or undefined.
 */
function getPromisePayload(
	params: GetPromisePayloadParams,
): TsInspectTypeText | undefined {
	const {
		type,
		functionDeclaration,
	}: GetPromisePayloadParams = params;

	const typeArguments: Type[] = type.getTypeArguments();

	if (
		typeArguments.length === 0
	) {
		const noPayload: undefined = undefined;
		return noPayload;
	}

	const payloadType: Type = typeArguments[0];
	const payloadText: TsInspectTypeText = renderTypeText(
		{
			type: payloadType,
			contextNode: functionDeclaration,
		},
	);

	return payloadText;
}

/**
 * Inspect the resolved return type of a function declaration.
 *
 * Reports the display type, the resolved type, whether the declaration is
 * async, whether the type is Promise-like, and the bounded payload type.
 *
 * @param {InspectReturnTypeParams} params - The function declaration to inspect.
 * @returns {TsInspectReturnInfo} The return-type inspection result.
 */
function inspectReturnType(
	params: InspectReturnTypeParams,
): TsInspectReturnInfo {
	const {
		functionDeclaration,
	}: InspectReturnTypeParams = params;

	const returnType: Type = functionDeclaration.getReturnType();
	const display: TsInspectTypeText = renderTypeText(
		{
			type: returnType,
			contextNode: functionDeclaration,
		},
	);
	const isAsync: boolean = functionDeclaration.isAsync();
	const isPromise: boolean = isPromiseLike(
		returnType,
	);

	let promisePayload: TsInspectTypeText | undefined;
	if (
		isPromise === true
	) {
		promisePayload = getPromisePayload(
			{
				type: returnType,
				functionDeclaration,
			},
		);
	} else {
		promisePayload = undefined;
	}

	const result: TsInspectReturnInfo = {
		display,
		resolved: display,
		async: isAsync,
		promise: isPromise,
		promisePayload,
	};

	return result;
}

export {
	inspectReturnType,
};
