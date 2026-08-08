import {
	existsSync,
} from "node:fs";
import {
	extname,
	isAbsolute,
	resolve,
} from "node:path";

import type {
	ResolvedFileSource,
	ResolvedLocation,
	TsInspectParsedLocation,
} from "@types-internal/query-types.js";
import type {
	ResolveFilePathParams,
	LoadSourceFileParams,
	PositionFromLineAndColumnParams,
	ResolveFileSourceParams,
	ResolveLocationParams,
} from "@types-internal/resolver-params-types.js";

import {
	TS_INSPECT_MAX_ANCESTOR_TRAVERSAL,
	TS_INSPECT_MEANINGFUL_NODE_KINDS,
	TS_INSPECT_SUPPORTED_EXTENSIONS,
	TS_INSPECT_TRIVIAL_NODE_KINDS,
} from "@config/TsInspect-config.js";

import type {
	Node,
	SourceFile,
} from "ts-morph";

const LOCATION_PATTERN: RegExp = /^(.+):(\d+):(\d+)$/;

/**
 * Split a `file:line:column` argument into its path and numeric parts.
 *
 * Line and column are 1-based in the user-facing syntax and are returned
 * as-is; conversion to 0-based positions happens later against the loaded
 * source text.
 *
 * @param {string} argument - The raw `file:line:column` argument.
 * @returns {TsInspectParsedLocation | undefined} The parsed location, or undefined when malformed.
 */
function parseLocationArgument(
	argument: string,
): TsInspectParsedLocation | undefined {
	const match: RegExpMatchArray | null = LOCATION_PATTERN.exec(
		argument,
	);

	if (
		match === null
	) {
		return undefined;
	}

	const filePath: string = match[1];
	const line: number = Number.parseInt(
		match[2],
		10,
	);
	const column: number = Number.parseInt(
		match[3],
		10,
	);

	const isValidLine: boolean = Number.isInteger(
		line,
	);
	const isValidColumn: boolean = Number.isInteger(
		column,
	);

	if (
		isValidLine === false
		|| isValidColumn === false
		|| line < 1
		|| column < 1
	) {
		return undefined;
	}

	const parsedLocation: TsInspectParsedLocation = {
		filePath,
		line,
		column,
	};

	return parsedLocation;
}

/**
 * Whether a file path carries a supported TypeScript source extension.
 *
 * @param {string} filePath - The path to test.
 * @returns {boolean} True when the extension is supported.
 */
function hasSupportedExtension(
	filePath: string,
): boolean {
	const extension: string = extname(
		filePath,
	);
	const supported: boolean = (
		TS_INSPECT_SUPPORTED_EXTENSIONS
	).includes(extension);

	return supported;
}

/**
 * Resolve a possibly-relative file path against the repository root.
 *
 * @param {ResolveFilePathParams} params - The file path and the repository root.
 * @returns {string} An absolute path to the file.
 */
function resolveFilePath(
	params: ResolveFilePathParams,
): string {
	const {
		filePath,
		rootDir,
	}: ResolveFilePathParams = params;

	let absolutePath: string;
	if (
		isAbsolute(
			filePath,
		) === true
	) {
		absolutePath = filePath;
	} else {
		absolutePath = resolve(
			rootDir,
			filePath,
		);
	}

	return absolutePath;
}

/**
 * Convert a 1-based line and column into a 0-based text position.
 *
 * Lines are located by splitting the full text on newlines; the column is
 * the character offset within the line, also converted from 1-based.
 *
 * @param {PositionFromLineAndColumnParams} params - The source file and the 1-based location.
 * @returns {number | undefined} The 0-based position, or undefined when out of range.
 */
function positionFromLineAndColumn(
	params: PositionFromLineAndColumnParams,
): number | undefined {
	const {
		sourceFile,
		location,
	}: PositionFromLineAndColumnParams = params;

	const fullText: string = sourceFile.getFullText();
	const lines: string[] = fullText.split("\n");

	if (
		location.line > lines.length
	) {
		return undefined;
	}

	const lineText: string = lines[location.line - 1];
	const columnOffset: number = location.column - 1;

	if (
		columnOffset > lineText.length
	) {
		return undefined;
	}

	let position: number = 0;
	for (
		let lineIndex: number = 0;
		lineIndex < location.line - 1;
		lineIndex++
	) {
		position += lines[lineIndex].length + 1;
	}

	position += columnOffset;

	return position;
}

/**
 * Whether a node kind is a meaningful semantic target for a location query.
 *
 * @param {string} kind - The node's kind name.
 * @returns {boolean} True when the kind is a preferred semantic target.
 */
function isMeaningfulNodeKind(
	kind: string,
): boolean {
	const meaningful: boolean = (
		TS_INSPECT_MEANINGFUL_NODE_KINDS
	).includes(kind);

	return meaningful;
}

/**
 * Whether a node kind is a trivial token/syntax-list node to skip.
 *
 * @param {string} kind - The node's kind name.
 * @returns {boolean} True when the kind is trivial.
 */
function isTrivialNodeKind(
	kind: string,
): boolean {
	const trivial: boolean = (
		TS_INSPECT_TRIVIAL_NODE_KINDS
	).includes(kind);

	return trivial;
}

/**
 * Walk upward from the deepest node at a position until a meaningful
 * semantic node is found, up to a bounded number of ancestors.
 *
 * @param {Node} startNode - The deepest descendant at the position.
 * @returns {Node | undefined} The meaningful node, or undefined when none found.
 */
function findMeaningfulNode(
	startNode: Node,
): Node | undefined {
	let currentNode: Node | undefined = startNode;
	let steps: number = 0;

	while (
		currentNode !== undefined
		&& steps <= TS_INSPECT_MAX_ANCESTOR_TRAVERSAL
	) {
		const kind: string = currentNode.getKindName();

		if (
			isTrivialNodeKind(
				kind,
			) === false
			&& isMeaningfulNodeKind(
				kind,
			) === true
		) {
			return currentNode;
		}

		if (
			kind === "SourceFile"
		) {
			return currentNode;
		}

		currentNode = currentNode.getParent();
		steps += 1;
	}

	return currentNode;
}

/**
 * Load a source file into the project from an absolute path, in memory only.
 *
 * No filesystem writes occur; the file is added to the in-memory project so
 * semantic resolution can proceed.
 *
 * @param {LoadSourceFileParams} params - The loaded project and the absolute file path.
 * @returns {SourceFile | undefined} The loaded source file, or undefined when not loadable.
 */
function loadSourceFile(
	params: LoadSourceFileParams,
): SourceFile | undefined {
	const {
		project,
		absolutePath,
	}: LoadSourceFileParams = params;

	const existing: SourceFile | undefined = project.getSourceFile(
		absolutePath,
	);

	if (
		existing !== undefined
	) {
		return existing;
	}

	try {
		const sourceFile: SourceFile = project.addSourceFileAtPath(
			absolutePath,
		);
		return sourceFile;
	} catch {
		const notLoadable: undefined = undefined;
		return notLoadable;
	}
}

/**
 * Resolve a `file:line:column` argument to a meaningful semantic node.
 *
 * Validates the file exists, carries a supported extension, is loadable by
 * the project, and that the line and column are within bounds.
 *
 * @param {ResolveLocationParams} params - The project, the raw location argument, and the repository root.
 * @returns {ResolvedLocation} The resolved node, its source file, and the parsed location; undefined on any failure.
 */
function resolveLocation(
	params: ResolveLocationParams,
): ResolvedLocation | undefined {
	const {
		project,
		argument,
		rootDir,
	}: ResolveLocationParams = params;

	const parsedLocation: TsInspectParsedLocation | undefined = parseLocationArgument(
		argument,
	);

	if (
		parsedLocation === undefined
	) {
		return undefined;
	}

	const supported: boolean = hasSupportedExtension(
		parsedLocation.filePath,
	);

	if (
		supported === false
	) {
		return undefined;
	}

	const absolutePath: string = resolveFilePath(
		{
			filePath: parsedLocation.filePath,
			rootDir,
		},
	);
	const fileExists: boolean = existsSync(
		absolutePath,
	);

	if (
		fileExists === false
	) {
		return undefined;
	}

	const sourceFile: SourceFile | undefined = loadSourceFile(
		{
			project,
			absolutePath,
		},
	);

	if (
		sourceFile === undefined
	) {
		return undefined;
	}

	const position: number | undefined = positionFromLineAndColumn(
		{
			sourceFile,
			location: parsedLocation,
		},
	);

	if (
		position === undefined
	) {
		return undefined;
	}

	const deepestNode: Node | undefined = sourceFile.getDescendantAtPos(
		position,
	);

	if (
		deepestNode === undefined
	) {
		return undefined;
	}

	const meaningfulNode: Node = (
		findMeaningfulNode(
			deepestNode,
		) ?? deepestNode
	);

	const result: ResolvedLocation = {
		node: meaningfulNode,
		sourceFile,
		location: parsedLocation,
	};

	return result;
}

/**
 * Resolve a source file path (with optional `:line:column` suffix) into a
 * loaded project source file.
 *
 * Validates the file exists and carries a supported extension, then loads it
 * into the in-memory project. Used by the `imports` and `exports` commands
 * which operate on whole files rather than a specific position.
 *
 * @param {ResolveFileSourceParams} params - The project, the raw file path argument, and the repository root.
 * @returns {ResolvedFileSource | undefined} The loaded source file, or undefined on failure.
 */
function resolveFileSource(
	params: ResolveFileSourceParams,
): ResolvedFileSource | undefined {
	const {
		project,
		argument,
		rootDir,
	}: ResolveFileSourceParams = params;

	const supported: boolean = hasSupportedExtension(
		argument,
	);

	if (
		supported === false
	) {
		return undefined;
	}

	const absolutePath: string = resolveFilePath(
		{
			filePath: argument,
			rootDir,
		},
	);
	const fileExists: boolean = existsSync(
		absolutePath,
	);

	if (
		fileExists === false
	) {
		return undefined;
	}

	const sourceFile: SourceFile | undefined = loadSourceFile(
		{
			project,
			absolutePath,
		},
	);

	if (
		sourceFile === undefined
	) {
		return undefined;
	}

	const result: ResolvedFileSource = {
		sourceFile,
	};

	return result;
}

export {
	resolveFileSource,
	resolveLocation,
};
