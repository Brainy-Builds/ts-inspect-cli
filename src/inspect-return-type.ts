import type {
	FunctionDeclaration,
	Type,
} from "ts-morph";

import type {
	TsInspectTypeText,
} from "@/types/tools/TsInspect/TsInspect-types";

import {
	renderTypeText,
} from "./ts-inspect-helpers";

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
	const symbol = type.getSymbol();

	if (
		symbol !== undefined
		&& symbol.getName() === "Promise"
	) {
		return true;
	}

	const targetType = type.getTargetType();
	const targetSymbol = targetType?.getSymbol();

	const isPromise: boolean = (
		targetSymbol !== undefined
		&& targetSymbol.getName() === "Promise"
	);

	return isPromise;
}

/**
 * Get the Promise payload type of a Promise-like type, if any.
 *
 * @param {Type} type - The Promise-like type.
 * @param {FunctionDeclaration} functionDeclaration - The declaration used as context.
 * @returns {TsInspectTypeText | undefined} The bounded payload type text, or undefined.
 */
function getPromisePayload(
	type: Type,
	functionDeclaration: FunctionDeclaration,
): TsInspectTypeText | undefined {
	const typeArguments: Type[] = type.getTypeArguments();

	if (
		typeArguments.length === 0
	) {
		return undefined;
	}

	const payloadType: Type = typeArguments[0];
	const payloadText: TsInspectTypeText = renderTypeText(
		payloadType,
		functionDeclaration,
	);

	return payloadText;
}

/**
 * Inspect the resolved return type of a function declaration.
 *
 * Reports the display type, the resolved type, whether the declaration is
 * async, whether the type is Promise-like, and the bounded payload type.
 *
 * @param {FunctionDeclaration} functionDeclaration - The function to inspect.
 * @returns {{ display: TsInspectTypeText; resolved: TsInspectTypeText; async: boolean; promise: boolean; promisePayload: TsInspectTypeText | undefined }}
 * The return-type inspection result.
 */
function inspectReturnType(
	functionDeclaration: FunctionDeclaration,
): {
	display: TsInspectTypeText;
	resolved: TsInspectTypeText;
	async: boolean;
	promise: boolean;
	promisePayload: TsInspectTypeText | undefined;
} {
	const returnType: Type = functionDeclaration.getReturnType();
	const display: TsInspectTypeText = renderTypeText(
		returnType,
		functionDeclaration,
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
			returnType,
			functionDeclaration,
		);
	} else {
		promisePayload = undefined;
	}

	const result: {
		display: TsInspectTypeText;
		resolved: TsInspectTypeText;
		async: boolean;
		promise: boolean;
		promisePayload: TsInspectTypeText | undefined;
	} = {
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
