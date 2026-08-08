import type {
	BuildExportDescriptionParams,
	BuildSpecifierLocationParams,
	CollectMatchingExportSpecifiersParams,
	DetermineValueOrTypeParams,
	InspectExportsParams,
	TsInspectExportDescription,
	TsInspectExportValueOrType,
	TsInspectExportsInfo,
} from "@types-internal/exports-types.js";
import type {
	TsInspectLocation,
} from "@types-internal/query-types.js";

import {
	getNodeLocation,
} from "@helpers/node-location.js";

import type {
	ExportDeclaration,
	ExportSpecifier,
	LocalTargetDeclarations,
	Symbol as TsMorphSymbol,
} from "ts-morph";

/**
 * Best-effort determination of whether an exported symbol is a value or a type.
 *
 * Classifies from the export name present in the source text. This is a
 * conservative heuristic; genuinely ambiguous cases report "value".
 *
 * @param {DetermineValueOrTypeParams} params - The export name and the exporting file's text.
 * @returns {TsInspectExportValueOrType} "value", "type", or "unknown".
 */
function determineValueOrType(
	params: DetermineValueOrTypeParams,
): TsInspectExportValueOrType {
	const {
		exportName,
		fileText,
	}: DetermineValueOrTypeParams = params;

	if (
		fileText.includes(`export type { ${exportName}`)
		|| fileText.includes(`export type {${exportName}`)
		|| fileText.includes(`export interface ${exportName}`)
		|| fileText.includes(`export type ${exportName}`)
	) {
		const typeResult: TsInspectExportValueOrType = "type";
		return typeResult;
	}

	const valueResult: TsInspectExportValueOrType = "value";
	return valueResult;
}

/**
 * Build the repository-relative location of an export specifier's target.
 *
 * @param {BuildSpecifierLocationParams} params - The export specifier and the repository root.
 * @returns {TsInspectLocation | undefined} The target location, or undefined.
 */
function buildSpecifierLocation(
	params: BuildSpecifierLocationParams,
): TsInspectLocation | undefined {
	const {
		specifier,
		rootDir,
	}: BuildSpecifierLocationParams = params;

	const localTargetDeclarations: LocalTargetDeclarations[] = specifier.getLocalTargetDeclarations();

	let location: TsInspectLocation | undefined;
	if (
		localTargetDeclarations.length > 0
	) {
		location = getNodeLocation(
			{
				node: localTargetDeclarations[0],
				rootDir,
			},
		);
	} else {
		location = undefined;
	}

	return location;
}

/**
 * Build an export-description DTO from an export specifier.
 *
 * @param {BuildExportDescriptionParams} params - The export specifier, the exporting file's text, and the repository root.
 * @returns {TsInspectExportDescription} The export description.
 */
function buildExportDescription(
	params: BuildExportDescriptionParams,
): TsInspectExportDescription {
	const {
		specifier,
		fileText,
		rootDir,
	}: BuildExportDescriptionParams = params;

	const name: string = specifier.getName();
	const valueOrType: TsInspectExportValueOrType = determineValueOrType(
		{
			exportName: name,
			fileText,
		},
	);

	const exportDeclaration: ExportDeclaration = specifier.getExportDeclaration();
	const moduleSpecifierValue: string | undefined = exportDeclaration.getModuleSpecifierValue();
	const reexported: boolean = (
		moduleSpecifierValue !== undefined
	);
	const location: TsInspectLocation | undefined = buildSpecifierLocation(
		{
			specifier,
			rootDir,
		},
	);

	const exportDescription: TsInspectExportDescription = {
		name,
		kind: specifier.getKindName(),
		valueOrType,
		location,
		reexported,
		sourceModule: moduleSpecifierValue,
	};

	return exportDescription;
}

/**
 * Collect the export specifiers of a file that match a given export name.
 *
 * @param {CollectMatchingExportSpecifiersParams} params - The source file to scan and the export name to match.
 * @returns {ExportSpecifier[]} The matching specifiers.
 */
function collectMatchingExportSpecifiers(
	params: CollectMatchingExportSpecifiersParams,
): ExportSpecifier[] {
	const {
		sourceFile,
		exportName,
	}: CollectMatchingExportSpecifiersParams = params;

	const matchingSpecifiers: ExportSpecifier[] = [];
	const exportDeclarations: ExportDeclaration[] = sourceFile.getExportDeclarations();

	for (
		let exportDeclIndex: number = 0;
		exportDeclIndex < exportDeclarations.length;
		exportDeclIndex++
	) {
		const exportDeclaration: ExportDeclaration = exportDeclarations[exportDeclIndex];

		if (
			exportDeclaration.hasNamedExports() === true
		) {
			const namedExports: ExportSpecifier[] = exportDeclaration.getNamedExports();

			for (
				let specifierIndex: number = 0;
				specifierIndex < namedExports.length;
				specifierIndex++
			) {
				const specifier: ExportSpecifier = namedExports[specifierIndex];

				if (
					specifier.getName() === exportName
				) {
					matchingSpecifiers.push(specifier);
				}
			}
		}
	}

	return matchingSpecifiers;
}

/**
 * Inspect the exports of a source file.
 *
 * Reports named exports (via the exported declarations map), re-exports,
 * and the default export symbol when present.
 *
 * @param {InspectExportsParams} params - The source file to inspect and the repository root.
 * @returns {TsInspectExportsInfo} The export descriptions plus the default export name.
 */
function inspectExports(
	params: InspectExportsParams,
): TsInspectExportsInfo {
	const {
		sourceFile,
		rootDir,
	}: InspectExportsParams = params;

	const exportDescriptions: TsInspectExportDescription[] = [];
	const fileText: string = sourceFile.getFullText();

	const exportedDeclarations: ReadonlyMap<string, readonly unknown[]> = sourceFile.getExportedDeclarations();
	const exportNames: string[] = Array.from(
		exportedDeclarations.keys(),
	);

	for (
		let nameIndex: number = 0;
		nameIndex < exportNames.length;
		nameIndex++
	) {
		const exportName: string = exportNames[nameIndex];
		const valueOrType: TsInspectExportValueOrType = determineValueOrType(
			{
				exportName,
				fileText,
			},
		);

		const exportSpecifiers: ExportSpecifier[] = collectMatchingExportSpecifiers(
			{
				sourceFile,
				exportName,
			},
		);

		let location: TsInspectLocation | undefined;
		if (
			exportSpecifiers.length > 0
		) {
			const description: TsInspectExportDescription = buildExportDescription(
				{
					specifier: exportSpecifiers[0],
					fileText,
					rootDir,
				},
			);
			location = description.location;
		} else {
			location = undefined;
		}

		const exportDescription: TsInspectExportDescription = {
			name: exportName,
			kind: "Export",
			valueOrType,
			location,
			reexported: false,
			sourceModule: undefined,
		};

		exportDescriptions.push(exportDescription);
	}

	const defaultExportSymbol: TsMorphSymbol | undefined = sourceFile.getDefaultExportSymbol();
	const defaultExport: string | undefined = (
		defaultExportSymbol !== undefined
			? defaultExportSymbol.getName()
			: undefined
	);

	const result: TsInspectExportsInfo = {
		exports: exportDescriptions,
		defaultExport,
	};

	return result;
}

export {
	inspectExports,
};
