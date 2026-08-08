import type {
	Node,
	Symbol as TsMorphSymbol,
	Type,
} from "ts-morph";

import type {
	TsInspectAtResult,
	TsInspectDeclarationInfo,
	TsInspectEnclosingDeclaration,
	TsInspectLocation,
	TsInspectPropertyDescription,
	TsInspectSignatureDescription,
	TsInspectTypeDescription,
} from "@/types/tools/TsInspect/TsInspect-types";

import {
	inspectProperties,
} from "./inspect-properties";

import {
	inspectCallSignatures,
} from "./inspect-signatures";

import {
	boundNodeText,
	getDeclarationInfo,
	getNodeLocation,
	getRepoRelativePath,
} from "./ts-inspect-helpers";

/**
 * Get the semantic symbol of a node, if any.
 *
 * @param {Node} node - The node to inspect.
 * @returns {TsMorphSymbol | undefined} The node's symbol, or undefined.
 */
function getNodeSymbol(
	node: Node,
): TsMorphSymbol | undefined {
	const symbol = node.getSymbol();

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
		"getType" in node
		&& typeof node.getType === "function"
	) {
		const type: Type = node.getType();
		return type;
	}

	return undefined;
}

/**
 * Find the nearest enclosing named declaration (function, method, or class).
 *
 * @param {Node} node - The node to walk upward from.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectEnclosingDeclaration | undefined} The enclosing declaration, or undefined.
 */
function findEnclosingDeclaration(
	node: Node,
	rootDir: string,
): TsInspectEnclosingDeclaration | undefined {
	const ancestor = node.getFirstAncestor(
		(ancestorNode: Node): boolean => {
			const kind: string = ancestorNode.getKindName();
			const isEnclosing: boolean = (
				kind === "FunctionDeclaration"
				|| kind === "MethodDeclaration"
				|| kind === "ClassDeclaration"
				|| kind === "ArrowFunction"
				|| kind === "FunctionExpression"
			);

			return isEnclosing;
		},
	);

	if (
		ancestor === undefined
	) {
		return undefined;
	}

	let name: string | undefined;
	if (
		"getName" in ancestor
		&& typeof ancestor.getName === "function"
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
			ancestor,
			rootDir,
		),
	};

	return enclosingDeclaration;
}

/**
 * Produce a bounded semantic snapshot for a node at a source location.
 *
 * The snapshot includes the node kind, bounded node text, symbol, resolved
 * type, definitions, call signatures (when function-like), direct properties
 * (when object-like), and the enclosing declaration.
 *
 * @param {Node} node - The meaningful node at the location.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectAtResult} The bounded snapshot.
 */
function inspectLocation(
	node: Node,
	rootDir: string,
): TsInspectAtResult {
	const sourceFile = node.getSourceFile();
	const nodeLocation: TsInspectLocation = getNodeLocation(
		node,
		rootDir,
	);
	const nodeText = boundNodeText(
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

	let typeDescription: TsInspectTypeDescription | undefined;
	if (
		type !== undefined
	) {
		typeDescription = {
			display: type.getText(
				node,
			),
			resolved: type.getText(
				node,
			),
			kind: "type",
			union: type.isUnion(),
			intersection: type.isIntersection(),
			alias: undefined,
			truncated: false,
		};
	} else {
		typeDescription = undefined;
	}

	const definitions: TsInspectDeclarationInfo[] = [];
	if (
		symbol !== undefined
	) {
		const declarations: Declaration[] = symbol.getDeclarations();

		for (
			let index: number = 0;
			index < declarations.length;
			index++
		) {
			const info: TsInspectDeclarationInfo = getDeclarationInfo(
				declarations[index],
				rootDir,
			);
			definitions.push(info);
		}
	}

	let callSignatures: TsInspectSignatureDescription[] | undefined;
	if (
		type !== undefined
		&& type.getCallSignatures().length > 0
	) {
		callSignatures = inspectCallSignatures(
			type,
			node,
			rootDir,
		);
	} else {
		callSignatures = undefined;
	}

	let properties: TsInspectPropertyDescription[] | undefined;
	if (
		type !== undefined
		&& type.isObject() === true
		&& type.isUnion() === false
		&& type.isIntersection() === false
	) {
		properties = inspectProperties(
			type,
			node,
			rootDir,
		);
	} else {
		properties = undefined;
	}

	const enclosingDeclaration: TsInspectEnclosingDeclaration | undefined = findEnclosingDeclaration(
		node,
		rootDir,
	);

	const filePath: string = getRepoRelativePath(
		sourceFile.getFilePath(),
		rootDir,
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
