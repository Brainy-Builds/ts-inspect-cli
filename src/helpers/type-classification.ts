import type {
	RenderTypeTextParams,
	TsInspectTypeText,
} from "@types-internal/type-description-types.js";

import {
	boundTypeText,
} from "@helpers/text-bounding.js";

import type {
	Symbol,
	Type,
} from "ts-morph";

/**
 * Render a semantic `Type` as bounded text using the node's own context so
 * names resolve correctly.
 *
 * @param {RenderTypeTextParams} params - The semantic type and its owning context node.
 * @returns {TsInspectTypeText} The bounded type text plus a truncation flag.
 */
function renderTypeText(
	params: RenderTypeTextParams,
): TsInspectTypeText {
	const {
		type,
		contextNode,
	}: RenderTypeTextParams = params;

	const text: string = type.getText(
		contextNode,
	);
	const bounded: TsInspectTypeText = boundTypeText(
		text,
	);

	return bounded;
}

/**
 * Describe the semantic kind of a type using its `is*` predicate flags.
 *
 * @param {Type} type - The type to classify.
 * @returns {string} A stable kind label such as "object", "union", "string".
 */
function describeTypeKind(
	type: Type,
): string {
	const structuralKind: string | undefined = describeStructuralKind(
		type,
	);

	if (
		structuralKind !== undefined
	) {
		return structuralKind;
	}

	const primitiveKind: string | undefined = describePrimitiveKind(
		type,
	);

	if (
		primitiveKind !== undefined
	) {
		return primitiveKind;
	}

	const fallbackKind: string = "other";

	return fallbackKind;
}

/**
 * Get the alias name of a type if it resolves through a type alias.
 *
 * @param {Type} type - The type to inspect.
 * @returns {string | undefined} The alias symbol name, or undefined when not aliased.
 */
function getTypeAliasName(
	type: Type,
): string | undefined {
	const aliasSymbol: Symbol | undefined = type.getAliasSymbol();

	if (
		aliasSymbol === undefined
	) {
		const noAlias: undefined = undefined;
		return noAlias;
	}

	const aliasName: string = aliasSymbol.getName();
	return aliasName;
}

/**
 * Classify a type as a structural kind using its `is*` predicate flags.
 *
 * @param {Type} type - The type to classify.
 * @returns {string | undefined} The structural kind label, or undefined when not structural.
 */
function describeStructuralKind(
	type: Type,
): string | undefined {
	const compositeKind: string | undefined = describeCompositeKind(
		type,
	);

	if (
		compositeKind !== undefined
	) {
		return compositeKind;
	}

	let kind: string | undefined;

	if (
		type.isTypeParameter() === true
	) {
		kind = "typeParameter";
	} else if (
		type.isTemplateLiteral() === true
	) {
		kind = "templateLiteral";
	} else if (
		type.isAnonymous() === true
	) {
		kind = "anonymous";
	} else {
		kind = undefined;
	}

	return kind;
}

/**
 * Classify a type as a primitive kind using its `is*` predicate flags.
 *
 * @param {Type} type - The type to classify.
 * @returns {string | undefined} The primitive kind label, or undefined when not a primitive.
 */
function describePrimitiveKind(
	type: Type,
): string | undefined {
	let kind: string | undefined;

	if (
		type.isBoolean() === true
	) {
		kind = "boolean";
	} else if (
		type.isString() === true
	) {
		kind = "string";
	} else if (
		type.isNumber() === true
	) {
		kind = "number";
	} else if (
		type.isBigInt() === true
	) {
		kind = "bigint";
	} else if (
		type.isUndefined() === true
	) {
		kind = "undefined";
	} else if (
		type.isNull() === true
	) {
		kind = "null";
	} else if (
		type.isVoid() === true
	) {
		kind = "void";
	} else if (
		type.isNever() === true
	) {
		kind = "never";
	} else if (
		type.isUnknown() === true
	) {
		kind = "unknown";
	} else if (
		type.isAny() === true
	) {
		kind = "any";
	} else {
		kind = undefined;
	}

	return kind;
}

/**
 * Classify a type as a composite or reference kind.
 *
 * @param {Type} type - The type to classify.
 * @returns {string | undefined} The composite kind label, or undefined when not composite.
 */
function describeCompositeKind(
	type: Type,
): string | undefined {
	let kind: string | undefined;

	if (
		type.isUnion() === true
	) {
		kind = "union";
	} else if (
		type.isIntersection() === true
	) {
		kind = "intersection";
	} else if (
		type.isObject() === true
	) {
		kind = "object";
	} else if (
		type.isInterface() === true
	) {
		kind = "interface";
	} else if (
		type.isClass() === true
	) {
		kind = "class";
	} else if (
		type.isEnum() === true
	) {
		kind = "enum";
	} else if (
		type.isTuple() === true
	) {
		kind = "tuple";
	} else if (
		type.isArray() === true
	) {
		kind = "array";
	} else if (
		type.isLiteral() === true
	) {
		kind = "literal";
	} else {
		kind = undefined;
	}

	return kind;
}

export {
	renderTypeText,
	describeTypeKind,
	getTypeAliasName,
};
