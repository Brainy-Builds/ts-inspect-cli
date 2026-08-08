import type {
	Node,
	ParameterDeclaration,
	Signature,
	Type,
} from "ts-morph";

import type {
	TsInspectSignatureDescription,
	TsInspectSignatureParameterDescription,
} from "@/types/tools/TsInspect/TsInspect-types";

import {
	getNodeLocation,
	renderTypeText,
} from "./ts-inspect-helpers";

/**
 * Build a signature parameter description from a parameter declaration.
 *
 * @param {ParameterDeclaration} parameter - The parameter declaration.
 * @param {Node} contextNode - The node used as the type-rendering context.
 * @returns {TsInspectSignatureParameterDescription} The parameter description.
 */
function buildSignatureParameter(
	parameter: ParameterDeclaration,
	contextNode: Node,
): TsInspectSignatureParameterDescription {
	const name: string = parameter.getName();
	const parameterType: Type = parameter.getType();
	const typeText = renderTypeText(
		parameterType,
		contextNode,
	);
	const optional: boolean = parameter.isOptional();
	const rest: boolean = parameter.isRestParameter();

	const parameterDescription: TsInspectSignatureParameterDescription = {
		name,
		type: typeText,
		optional,
		rest,
	};

	return parameterDescription;
}

/**
 * Build a signature description DTO from a semantic `Signature`.
 *
 * Parameters come from the signature's declaration because
 * `Signature.getParameters()` returns `Symbol[]`, not `ParameterDeclaration[]`.
 *
 * @param {Signature} signature - The semantic signature.
 * @param {Node} contextNode - The node used as the type-rendering context.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectSignatureDescription} The signature description.
 */
function buildSignatureDescription(
	signature: Signature,
	contextNode: Node,
	rootDir: string,
): TsInspectSignatureDescription {
	const typeParameterSymbols = signature.getTypeParameters();
	const typeParameters: string[] = [];

	for (
		let index: number = 0;
		index < typeParameterSymbols.length;
		index++
	) {
		typeParameters.push(
			typeParameterSymbols[index].getName(),
		);
	}

	const returnType: Type = signature.getReturnType();
	const returnTypeText = renderTypeText(
		returnType,
		contextNode,
	);

	const parameters: TsInspectSignatureParameterDescription[] = [];
	const declaration = signature.getDeclaration();

	if (
		declaration !== undefined
		&& "getParameters" in declaration
		&& typeof declaration.getParameters === "function"
	) {
		const parameterDeclarations: ParameterDeclaration[] = declaration.getParameters();

		for (
			let paramIndex: number = 0;
			paramIndex < parameterDeclarations.length;
			paramIndex++
		) {
			const parameter: ParameterDeclaration = parameterDeclarations[paramIndex];
			const parameterDescription: TsInspectSignatureParameterDescription = buildSignatureParameter(
				parameter,
				contextNode,
			);
			parameters.push(parameterDescription);
		}
	}

	let location;
	if (
		declaration !== undefined
	) {
		location = getNodeLocation(
			declaration,
			rootDir,
		);
	} else {
		location = undefined;
	}

	const signatureDescription: TsInspectSignatureDescription = {
		typeParameters,
		parameters,
		returnType: returnTypeText,
		location,
	};

	return signatureDescription;
}

/**
 * Inspect all call signatures of a type.
 *
 * Overloads are preserved: `getCallSignatures()` returns every signature,
 * and they are never collapsed into a single guessed signature.
 *
 * @param {Type} type - The function-like type.
 * @param {Node} contextNode - The node used as the type-rendering context.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectSignatureDescription[]} The call signature descriptions.
 */
function inspectCallSignatures(
	type: Type,
	contextNode: Node,
	rootDir: string,
): TsInspectSignatureDescription[] {
	const signatureDescriptions: TsInspectSignatureDescription[] = [];
	const signatures: Signature[] = type.getCallSignatures();

	for (
		let index: number = 0;
		index < signatures.length;
		index++
	) {
		const signature: Signature = signatures[index];
		const description: TsInspectSignatureDescription = buildSignatureDescription(
			signature,
			contextNode,
			rootDir,
		);
		signatureDescriptions.push(description);
	}

	return signatureDescriptions;
}

/**
 * Inspect all construct signatures of a class-like type.
 *
 * @param {Type} type - The class-like type.
 * @param {Node} contextNode - The node used as the type-rendering context.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectSignatureDescription[]} The construct signature descriptions.
 */
function inspectConstructSignatures(
	type: Type,
	contextNode: Node,
	rootDir: string,
): TsInspectSignatureDescription[] {
	const signatureDescriptions: TsInspectSignatureDescription[] = [];
	const signatures: Signature[] = type.getConstructSignatures();

	for (
		let index: number = 0;
		index < signatures.length;
		index++
	) {
		const signature: Signature = signatures[index];
		const description: TsInspectSignatureDescription = buildSignatureDescription(
			signature,
			contextNode,
			rootDir,
		);
		signatureDescriptions.push(description);
	}

	return signatureDescriptions;
}

export {
	inspectCallSignatures,
	inspectConstructSignatures,
};
