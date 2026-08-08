export {
	runTsInspect,
} from "@cli/run-ts-inspect";

export type {
	TsInspectCommand,
	TsInspectParsedArguments,
} from "@types-internal/commands-types";

export type {
	TsInspectErrorCode,
} from "@types-internal/error-code-types";

export type {
	TsInspectInspectionOptions,
	TsInspectLocation,
	TsInspectParsedLocation,
	TsInspectProjectContext,
	TsInspectQuery,
} from "@types-internal/query-types";

export type {
	TsInspectError,
	TsInspectErrorResult,
	TsInspectResult,
	TsInspectSuccessResult,
} from "@types-internal/result-types";

export type {
	TsInspectCommandResult,
} from "@types-internal/command-result-types";

export type {
	TsInspectTypeDescription,
	TsInspectTypeResult,
	TsInspectTypeText,
} from "@types-internal/type-description-types";

export type {
	TsInspectPropertiesResult,
	TsInspectPropertyDescription,
	TsInspectUnionMemberDescription,
} from "@types-internal/property-types";

export type {
	TsInspectParameterDescription,
	TsInspectParamsResult,
} from "@types-internal/parameter-types";

export type {
	TsInspectSignatureDescription,
	TsInspectSignatureParameterDescription,
	TsInspectSignatureResult,
} from "@types-internal/signature-types";

export type {
	TsInspectReturnResult,
} from "@types-internal/return-types";

export type {
	TsInspectDeclarationInfo,
	TsInspectDefinitionResult,
} from "@types-internal/definition-types";

export type {
	TsInspectSymbolCandidate,
	TsInspectSymbolResolution,
	TsInspectSymbolResolutionAmbiguous,
	TsInspectSymbolResolutionEmpty,
	TsInspectSymbolResolutionSingle,
} from "@types-internal/symbol-types";

export type {
	TsInspectImportDescription,
	TsInspectImportsResult,
	TsInspectNamedImportDescription,
} from "@types-internal/imports-types";

export type {
	TsInspectExportDescription,
	TsInspectExportsResult,
	TsInspectExportValueOrType,
} from "@types-internal/exports-types";

export type {
	TsInspectAtResult,
	TsInspectEnclosingDeclaration,
} from "@types-internal/location-types";

export {
	TsInspectCommandError,
} from "@types-internal/commands-types";
