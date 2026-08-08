import {
	Node,
} from "ts-morph";

import type {
	TsInspectLocation,
} from "@types-internal/query-types.js";
import type {
	BuildSignatureDescriptionParams,
	BuildSignatureParameterParams,
	InspectSignaturesParams,
	TsInspectSignatureDescription,
	TsInspectSignatureParameterDescription,
} from "@types-internal/signature-types.js";
import type {
	TsInspectTypeText,
} from "@types-internal/type-description-types.js";

import {
	getNodeLocation,
} from "@helpers/node-location.js";
import {
	renderTypeText,
} from "@helpers/type-classification.js";

import type {
	ParameterDeclaration,
	Signature,
	Symbol,
	Type,
	TypeParameter,
} from "ts-morph";

/**
 * Build a signature parameter description from a parameter declaration.
 *
 * @param {BuildSignatureParameterParams} params - The parameter and its type-rendering context.
 * @returns {TsInspectSignatureParameterDescription} The parameter description.
 */
function buildSignatureParameter(
	params: BuildSignatureParameterParams,
): TsInspectSignatureParameterDescription {
	const {
		parameter,
		contextNode,
	}: BuildSignatureParameterParams = params;

	const name: string = parameter.getName();
	const parameterType: Type = parameter.getType();
	const typeText: TsInspectTypeText = renderTypeText(
		{
			type: parameterType,
			contextNode,
		},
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
 * Build the type-parameter name list of a signature.
 *
 * @param {Signature} signature - The semantic signature.
 * @returns {string[]} The type-parameter names, in declaration order.
 */
function buildTypeParameterNames(
	signature: Signature,
): string[] {
	const typeParameterSymbols: TypeParameter[] = signature.getTypeParameters();
	const typeParameterNames: string[] = [];

	for (
		let index: number = 0;
		index < typeParameterSymbols.length;
		index++
	) {
		const typeParameter: TypeParameter = typeParameterSymbols[index];
		const typeParameterSymbol: Symbol | undefined = typeParameter.getSymbol();
		const typeParameterName: string = (
			typeParameterSymbol !== undefined
				? typeParameterSymbol.getName()
				: `T${index}`
		);
		typeParameterNames.push(typeParameterName);
	}

	return typeParameterNames;
}

/**
 * Build a signature description DTO from a semantic `Signature`.
 *
 * Parameters come from the signature's declaration because
 * `Signature.getParameters()` returns `Symbol[]`, not `ParameterDeclaration[]`.
 *
 * @param {BuildSignatureDescriptionParams} params - The signature, its context node, and the repository root.
 * @returns {TsInspectSignatureDescription} The signature description.
 */
function buildSignatureDescription(
	params: BuildSignatureDescriptionParams,
): TsInspectSignatureDescription {
	const {
		signature,
		contextNode,
		rootDir,
	}: BuildSignatureDescriptionParams = params;

	const typeParameters: string[] = buildTypeParameterNames(
		signature,
	);

	const returnType: Type = signature.getReturnType();
	const returnTypeText: TsInspectTypeText = renderTypeText(
		{
			type: returnType,
			contextNode,
		},
	);

	const parameters: TsInspectSignatureParameterDescription[] = [];
	const declaration: NonNullable<ReturnType<Signature["getDeclaration"]>> = signature.getDeclaration();

	if (
		Node.isFunctionLikeDeclaration(
			declaration,
		) === true
	) {
		const parameterDeclarations: ParameterDeclaration[] = declaration.getParameters();

		for (
			let paramIndex: number = 0;
			paramIndex < parameterDeclarations.length;
			paramIndex++
		) {
			const parameter: ParameterDeclaration = parameterDeclarations[paramIndex];
			const parameterDescription: TsInspectSignatureParameterDescription = buildSignatureParameter(
				{
					parameter,
					contextNode,
				},
			);
			parameters.push(parameterDescription);
		}
	}

	const location: TsInspectLocation | undefined = getNodeLocation(
		{
			node: declaration,
			rootDir,
		},
	);

	const signatureDescription: TsInspectSignatureDescription = {
		typeParameters,
		parameters,
		returnType: returnTypeText,
		location,
	};

	return signatureDescription;
}

/**
 * Inspect all signatures of a type, preserving overloads.
 *
 * Overloads are never collapsed into a single guessed signature:
 * `getCallSignatures()` / `getConstructSignatures()` return every signature.
 *
 * @param {InspectSignaturesParams} params - The function-like type, its context node, and the repository root.
 * @returns {TsInspectSignatureDescription[]} The signature descriptions.
 */
function inspectSignatures(
	params: InspectSignaturesParams,
): TsInspectSignatureDescription[] {
	const {
		type,
		contextNode,
		rootDir,
	}: InspectSignaturesParams = params;

	const signatureDescriptions: TsInspectSignatureDescription[] = [];

	const signatures: Signature[] = [
		...type.getCallSignatures(),
		...type.getConstructSignatures(),
	];

	for (
		let index: number = 0;
		index < signatures.length;
		index++
	) {
		const signature: Signature = signatures[index];
		const description: TsInspectSignatureDescription = buildSignatureDescription(
			{
				signature,
				contextNode,
				rootDir,
			},
		);
		signatureDescriptions.push(description);
	}

	return signatureDescriptions;
}

/**
 * Inspect all call signatures of a type.
 *
 * @param {InspectSignaturesParams} params - The function-like type, its context node, and the repository root.
 * @returns {TsInspectSignatureDescription[]} The call signature descriptions.
 */
function inspectCallSignatures(
	params: InspectSignaturesParams,
): TsInspectSignatureDescription[] {
	const {
		type,
		contextNode,
		rootDir,
	}: InspectSignaturesParams = params;

	const signatureDescriptions: TsInspectSignatureDescription[] = [];
	const signatures: Signature[] = type.getCallSignatures();

	for (
		let index: number = 0;
		index < signatures.length;
		index++
	) {
		const signature: Signature = signatures[index];
		const description: TsInspectSignatureDescription = buildSignatureDescription(
			{
				signature,
				contextNode,
				rootDir,
			},
		);
		signatureDescriptions.push(description);
	}

	return signatureDescriptions;
}

/**
 * Inspect all construct signatures of a class-like type.
 *
 * @param {InspectSignaturesParams} params - The class-like type, its context node, and the repository root.
 * @returns {TsInspectSignatureDescription[]} The construct signature descriptions.
 */
function inspectConstructSignatures(
	params: InspectSignaturesParams,
): TsInspectSignatureDescription[] {
	const {
		type,
		contextNode,
		rootDir,
	}: InspectSignaturesParams = params;

	const signatureDescriptions: TsInspectSignatureDescription[] = [];
	const signatures: Signature[] = type.getConstructSignatures();

	for (
		let index: number = 0;
		index < signatures.length;
		index++
	) {
		const signature: Signature = signatures[index];
		const description: TsInspectSignatureDescription = buildSignatureDescription(
			{
				signature,
				contextNode,
				rootDir,
			},
		);
		signatureDescriptions.push(description);
	}

	return signatureDescriptions;
}

export {
	inspectCallSignatures,
	inspectConstructSignatures,
	inspectSignatures,
};
