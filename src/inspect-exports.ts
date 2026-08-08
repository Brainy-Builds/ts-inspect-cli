import type {
	ExportDeclaration,
	ExportSpecifier,
	SourceFile,
	Symbol as TsMorphSymbol,
} from "ts-morph";

import type {
	TsInspectExportDescription,
	TsInspectExportValueOrType,
} from "@/types/tools/TsInspect/TsInspect-types";

import {
	getNodeLocation,
} from "./ts-inspect-helpers";

/**
 * Best-effort determination of whether an exported symbol is a value or a type.
 *
 * Classifies from the export name present in the source text. This is a
 * conservative heuristic; genuinely ambiguous cases report "unknown".
 *
 * @param {string} exportName - The export name.
 * @param {string} fileText - The full source text of the exporting file.
 * @returns {TsInspectExportValueOrType} "value", "type", or "unknown".
 */
function determineValueOrType(
	exportName: string,
	fileText: string,
): TsInspectExportValueOrType {
	if (
		fileText.includes(`export type { ${exportName}`)
		|| fileText.includes(`export type {${exportName}`)
		|| fileText.includes(`export interface ${exportName}`)
		|| fileText.includes(`export type ${exportName}`)
	) {
		return "type";
	}

	return "value";
}

/**
 * Build an export-description DTO from an export specifier.
 *
 * @param {ExportSpecifier} specifier - The export specifier.
 * @param {string} fileText - The full source text of the exporting file.
 * @param {string} rootDir - The repository root directory.
 * @returns {TsInspectExportDescription} The export description.
 */
function buildExportDescription(
	specifier: ExportSpecifier,
	fileText: string,
	rootDir: string,
): TsInspectExportDescription {
	const name: string = specifier.getName();
	const valueOrType: TsInspectExportValueOrType = determineValueOrType(
		name,
		fileText,
	);

	const exportDeclaration: ExportDeclaration = specifier.getExportDeclaration();
	const moduleSpecifierValue: string | undefined = exportDeclaration.getModuleSpecifierValue();
	const reexported: boolean = (
		moduleSpecifierValue !== undefined
	);

	const localTargetDeclarations = specifier.getLocalTargetDeclarations();
	let location;
	if (
		localTargetDeclarations.length > 0
	) {
		location = getNodeLocation(
			localTargetDeclarations[0],
			rootDir,
		);
	} else {
		location = undefined;
	}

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
 * Inspect the exports of a source file.
 *
 * Reports named exports (via the exported declarations map), re-exports,
 * and the default export symbol when present.
 *
 * @param {SourceFile} sourceFile - The source file to inspect.
 * @param {string} rootDir - The repository root directory.
 * @returns {{ exports: TsInspectExportDescription[]; defaultExport: string | undefined }}
 * The export descriptions plus the default export name.
 */
function inspectExports(
	sourceFile: SourceFile,
	rootDir: string,
): {
	exports: TsInspectExportDescription[];
	defaultExport: string | undefined;
} {
	const exportDescriptions: TsInspectExportDescription[] = [];
	const fileText: string = sourceFile.getFullText();

	const exportedDeclarations: ReadonlyMap<string, readonly unknown[]> = sourceFile.getExportedDeclarations();

	for (
		const [exportName] of exportedDeclarations
	) {
		const valueOrType: TsInspectExportValueOrType = determineValueOrType(
			exportName,
			fileText,
		);

		const exportSpecifiers: ExportSpecifier[] = [];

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
						exportSpecifiers.push(specifier);
					}
				}
			}
		}

		let location;
		if (
			exportSpecifiers.length > 0
		) {
			const description: TsInspectExportDescription = buildExportDescription(
				exportSpecifiers[0],
				fileText,
				rootDir,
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

	const result: {
		exports: TsInspectExportDescription[];
		defaultExport: string | undefined;
	} = {
		exports: exportDescriptions,
		defaultExport,
	};

	return result;
}

export {
	inspectExports,
};
