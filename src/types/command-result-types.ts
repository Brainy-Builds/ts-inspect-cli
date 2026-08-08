import type {
	TsInspectDefinitionResult,
} from "@types-internal/definition-types.js";
import type {
	TsInspectExportsResult,
} from "@types-internal/exports-types.js";
import type {
	TsInspectImportsResult,
} from "@types-internal/imports-types.js";
import type {
	TsInspectAtResult,
} from "@types-internal/location-types.js";
import type {
	TsInspectParamsResult,
} from "@types-internal/parameter-types.js";
import type {
	TsInspectPropertiesResult,
} from "@types-internal/property-types.js";
import type {
	TsInspectReturnResult,
} from "@types-internal/return-types.js";
import type {
	TsInspectSignatureResult,
} from "@types-internal/signature-types.js";
import type {
	TsInspectTypeResult,
} from "@types-internal/type-description-types.js";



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
