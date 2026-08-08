import {
	Node,
} from "ts-morph";

import type {
	TsInspectDeclarationInfo,
} from "@types-internal/definition-types.js";
import type {
	BuildLocationDefinitionsParams,
	BuildLocationSignaturesParams,
	BuildLocationSnapshotParams,
	FindEnclosingDeclarationParams,
	InspectLocationParams,
	TsInspectAtResult,
	TsInspectEnclosingDeclaration,
	TsInspectLocationSnapshot,
} from "@types-internal/location-types.js";
import type {
	TsInspectPropertyDescription,
} from "@types-internal/property-types.js";
import type {
	TsInspectLocation,
} from "@types-internal/query-types.js";
import type {
	TsInspectSignatureDescription,
} from "@types-internal/signature-types.js";
import type {
	BuildLocationTypeDescriptionParams,
	TsInspectTypeDescription,
	TsInspectTypeText,
} from "@types-internal/type-description-types.js";

import {
	getDeclarationInfo,
	getNodeLocation,
	getRepoRelativePath,
} from "@helpers/node-location.js";
import {
	boundNodeText,
} from "@helpers/text-bounding.js";
import {
	inspectProperties,
} from "@inspectors/inspect-properties.js";
import {
	inspectCallSignatures,
} from "@inspectors/inspect-signatures.js";

import type {
	SourceFile,
	Symbol as TsMorphSymbol,
	Type,
} from "ts-morph";

/**
 * Get the semantic symbol of a node, if any.
 *
 * @param {Node} node - The node to inspect.
 * @returns {TsMorphSymbol | undefined} The node's symbol, or undefined.
 */
function getNodeSymbol(
	node: Node,
): TsMorphSymbol | undefined {
	const symbol: TsMorphSymbol | undefined = node.getSymbol();

	return symbol;
}

/**
 * Get the resolved type of a node, if any.
 *
 * @param {Node} node - The node to inspect.
 * @returns {Type | undefined} The node's type, or undefined.
 */
function getNodeType(
	node: Node,
): Type | undefined {
	if (
		Node.isTyped(
			node,
		)
	) {
		const type: Type = node.getType();
		return type;
	}

	const noType: undefined = undefined;
	return noType;
}

/**
 * Whether a node kind is an enclosing declaration target.
 *
 * @param {string} kind - The node's kind name.
 * @returns {boolean} True when the kind is a function-like or class-like declaration.
 */
function isEnclosingDeclarationKind(
	kind: string,
): boolean {
	const isEnclosing: boolean = (
		kind === "FunctionDeclaration"
		|| kind === "MethodDeclaration"
		|| kind === "ClassDeclaration"
		|| kind === "ArrowFunction"
		|| kind === "FunctionExpression"
	);

	return isEnclosing;
}

/**
 * Find the nearest enclosing named declaration (function, method, or class).
 *
 * @param {FindEnclosingDeclarationParams} params - The node to walk upward from and the repository root.
 * @returns {TsInspectEnclosingDeclaration | undefined} The enclosing declaration, or undefined.
 */
function findEnclosingDeclaration(
	params: FindEnclosingDeclarationParams,
): TsInspectEnclosingDeclaration | undefined {
	const {
		node,
		rootDir,
	}: FindEnclosingDeclarationParams = params;

	const ancestor: Node | undefined = node.getFirstAncestor(
		(ancestorNode: Node): boolean => {
			const kind: string = ancestorNode.getKindName();
			const isEnclosing: boolean = isEnclosingDeclarationKind(
				kind,
			);

			return isEnclosing;
		},
	);

	if (
		ancestor === undefined
	) {
		const noAncestor: undefined = undefined;
		return noAncestor;
	}

	let name: string | undefined;
	if (
		Node.isNamed(
			ancestor,
		) === true
	) {
		const ancestorName: string = ancestor.getName();
		name = ancestorName;
	} else {
		name = undefined;
	}

	const enclosingDeclaration: TsInspectEnclosingDeclaration = {
		kind: ancestor.getKindName(),
		name,
		location: getNodeLocation(
			{
				node: ancestor,
				rootDir,
			},
		),
	};

	return enclosingDeclaration;
}

/**
 * Build a bounded type-description snapshot for a node's resolved type.
 *
 * @param {BuildLocationTypeDescriptionParams} params - The resolved type and its context node.
 * @returns {TsInspectTypeDescription} The bounded type description.
 */
function buildLocationTypeDescription(
	params: BuildLocationTypeDescriptionParams,
): TsInspectTypeDescription {
	const {
		type,
		node,
	}: BuildLocationTypeDescriptionParams = params;

	const typeText: string = type.getText(
		node,
	);

	const typeDescription: TsInspectTypeDescription = {
		display: typeText,
		resolved: typeText,
		kind: "type",
		union: type.isUnion(),
		intersection: type.isIntersection(),
		alias: undefined,
		truncated: false,
	};

	return typeDescription;
}

/**
 * Build the definitions list of a node's symbol.
 *
 * @param {BuildLocationDefinitionsParams} params - The symbol and the repository root.
 * @returns {TsInspectDeclarationInfo[]} The declaration descriptions.
 */
function buildLocationDefinitions(
	params: BuildLocationDefinitionsParams,
): TsInspectDeclarationInfo[] {
	const {
		symbol,
		rootDir,
	}: BuildLocationDefinitionsParams = params;

	const definitions: TsInspectDeclarationInfo[] = [];
	const declarations: Node[] = symbol.getDeclarations();

	for (
		let index: number = 0;
		index < declarations.length;
		index++
	) {
		const declaration: Node = declarations[index];
		const info: TsInspectDeclarationInfo = getDeclarationInfo(
			{
				declaration,
				rootDir,
			},
		);
		definitions.push(info);
	}

	return definitions;
}

/**
 * Build the call-signature snapshot of a node's type, when function-like.
 *
 * @param {BuildLocationSignaturesParams} params - The type, its context node, and the repository root.
 * @returns {TsInspectSignatureDescription[] | undefined} The call signatures, or undefined when none.
 */
function buildLocationCallSignatures(
	params: BuildLocationSignaturesParams,
): TsInspectSignatureDescription[] | undefined {
	const {
		type,
		node,
		rootDir,
	}: BuildLocationSignaturesParams = params;

	let callSignatures: TsInspectSignatureDescription[] | undefined;

	if (
		type.getCallSignatures().length > 0
	) {
		callSignatures = inspectCallSignatures(
			{
				type,
				contextNode: node,
				rootDir,
			},
		);
	} else {
		callSignatures = undefined;
	}

	return callSignatures;
}

/**
 * Build the direct-properties snapshot of a node's type, when object-like.
 *
 * @param {BuildLocationSignaturesParams} params - The type, its context node, and the repository root.
 * @returns {TsInspectPropertyDescription[] | undefined} The direct properties, or undefined when not object-like.
 */
function buildLocationProperties(
	params: BuildLocationSignaturesParams,
): TsInspectPropertyDescription[] | undefined {
	const {
		type,
		node,
		rootDir,
	}: BuildLocationSignaturesParams = params;

	let properties: TsInspectPropertyDescription[] | undefined;

	if (
		type.isObject() === true
		&& type.isUnion() === false
		&& type.isIntersection() === false
	) {
		properties = inspectProperties(
			{
				type,
				contextNode: node,
				rootDir,
			},
		);
	} else {
		properties = undefined;
	}

	return properties;
}

/**
 * Build the type snapshot (description, call signatures, properties) of a node.
 *
 * @param {BuildLocationSnapshotParams} params - The node, its resolved type, and the repository root.
 * @returns {TsInspectLocationSnapshot} The type snapshot with call signatures and properties.
 */
function buildLocationTypeSnapshot(
	params: BuildLocationSnapshotParams,
): TsInspectLocationSnapshot {
	const {
		node,
		type,
		rootDir,
	}: BuildLocationSnapshotParams = params;

	const typeDescription: TsInspectTypeDescription = buildLocationTypeDescription(
		{
			type,
			node,
		},
	);
	const callSignatures: TsInspectSignatureDescription[] | undefined = buildLocationCallSignatures(
		{
			type,
			node,
			rootDir,
		},
	);
	const properties: TsInspectPropertyDescription[] | undefined = buildLocationProperties(
		{
			type,
			node,
			rootDir,
		},
	);

	const snapshot: TsInspectLocationSnapshot = {
		typeDescription,
		callSignatures,
		properties,
	};

	return snapshot;
}

/**
 * Produce a bounded semantic snapshot for a node at a source location.
 *
 * The snapshot includes the node kind, bounded node text, symbol, resolved
 * type, definitions, call signatures (when function-like), direct properties
 * (when object-like), and the enclosing declaration.
 *
 * @param {InspectLocationParams} params - The meaningful node and the repository root.
 * @returns {TsInspectAtResult} The bounded snapshot.
 */
function inspectLocation(
	params: InspectLocationParams,
): TsInspectAtResult {
	const {
		node,
		rootDir,
	}: InspectLocationParams = params;

	const sourceFile: SourceFile = node.getSourceFile();
	const nodeLocation: TsInspectLocation = getNodeLocation(
		{
			node,
			rootDir,
		},
	);
	const nodeText: TsInspectTypeText = boundNodeText(
		node.getText(),
	);

	const symbol: TsMorphSymbol | undefined = getNodeSymbol(
		node,
	);
	const symbolName: string | undefined = (
		symbol !== undefined
			? symbol.getName()
			: undefined
	);

	const type: Type | undefined = getNodeType(
		node,
	);

	let definitions: TsInspectDeclarationInfo[];
	if (
		symbol !== undefined
	) {
		definitions = buildLocationDefinitions(
			{
				symbol,
				rootDir,
			},
		);
	} else {
		definitions = [];
	}

	let typeDescription: TsInspectTypeDescription | undefined;
	let callSignatures: TsInspectSignatureDescription[] | undefined;
	let properties: TsInspectPropertyDescription[] | undefined;
	if (
		type !== undefined
	) {
		const snapshot: TsInspectLocationSnapshot = buildLocationTypeSnapshot(
			{
				node,
				type,
				rootDir,
			},
		);
		typeDescription = snapshot.typeDescription;
		callSignatures = snapshot.callSignatures;
		properties = snapshot.properties;
	} else {
		typeDescription = undefined;
		callSignatures = undefined;
		properties = undefined;
	}

	const enclosingDeclaration: TsInspectEnclosingDeclaration | undefined = findEnclosingDeclaration(
		{
			node,
			rootDir,
		},
	);

	const filePath: string = getRepoRelativePath(
		{
			absolutePath: sourceFile.getFilePath(),
			rootDir,
		},
	);

	const result: TsInspectAtResult = {
		file: filePath,
		line: nodeLocation.line,
		column: nodeLocation.column,
		nodeKind: node.getKindName(),
		nodeText,
		symbol: symbolName,
		type: typeDescription,
		definitions,
		callSignatures,
		properties,
		enclosingDeclaration,
	};

	return result;
}

export {
	inspectLocation,
};
