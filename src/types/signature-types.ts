
import type {
	TsInspectLocation,
} from "@types-internal/query-types.js";
import type {
	TsInspectTypeText,
} from "@types-internal/type-description-types.js";

import type {
	Node,
	ParameterDeclaration,
	Signature,
	Type,
} from "ts-morph";

/**
 * A parameter of a call or construct signature.
 */
export interface TsInspectSignatureParameterDescription {
	name: string;
	type: TsInspectTypeText;
	optional: boolean;
	rest: boolean;
}

/**
 * A single call or construct signature.
 */
export interface TsInspectSignatureDescription {
	typeParameters: string[];
	parameters: TsInspectSignatureParameterDescription[];
	returnType: TsInspectTypeText;
	location: TsInspectLocation | undefined;
}

/**
 * Result of the `signature` command.
 */
export interface TsInspectSignatureResult {
	symbol: string | undefined;
	kind: string;
	location: TsInspectLocation | undefined;
	callSignatures: TsInspectSignatureDescription[];
	constructSignatures: TsInspectSignatureDescription[];
}

/**
 * Parameters for building a signature description.
 */
export interface BuildSignatureDescriptionParams {
	signature: Signature;
	contextNode: Node;
	rootDir: string;
}

/**
 * Parameters for building a signature parameter description.
 */
export interface BuildSignatureParameterParams {
	parameter: ParameterDeclaration;
	contextNode: Node;
}

/**
 * Parameters for inspecting call or construct signatures of a type.
 */
export interface InspectSignaturesParams {
	type: Type;
	contextNode: Node;
	rootDir: string;
}
