import type {
	TsInspectDefinitionResult,
} from "@types-internal/definition-types";
import type {
	TsInspectExportsResult,
} from "@types-internal/exports-types";
import type {
	TsInspectImportsResult,
} from "@types-internal/imports-types";
import type {
	TsInspectAtResult,
} from "@types-internal/location-types";
import type {
	TsInspectParamsResult,
} from "@types-internal/parameter-types";
import type {
	TsInspectPropertiesResult,
} from "@types-internal/property-types";
import type {
	TsInspectReturnResult,
} from "@types-internal/return-types";
import type {
	TsInspectSignatureResult,
} from "@types-internal/signature-types";
import type {
	TsInspectTypeResult,
} from "@types-internal/type-description-types";



/**
 * Discriminated union of all command results.
 */
export type TsInspectCommandResult =
	| TsInspectParamsResult
	| TsInspectReturnResult
	| TsInspectPropertiesResult
	| TsInspectTypeResult
	| TsInspectSignatureResult
	| TsInspectDefinitionResult
	| TsInspectAtResult
	| TsInspectImportsResult
	| TsInspectExportsResult;
