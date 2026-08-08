/**
 * Edge cases for type classification and signature inspection: unions,
 * intersections, generics, template literal types, enums, rest parameters,
 * and optional plus default parameters.
 */

export type StringOrNumber =
	| string
	| number;

export type Intersection = {
	a: string;
} & {
	b: number;
};

export type Generic<T> = T;

export type TemplateLiteral = `prefix-${string}`;

export enum Color {
	Red = "red",
	Green = "green",
	Blue = "blue",
}

export function restFunction(
	...args: number[]
): number[] {
	const argsCopy: number[] = args;
	return argsCopy;
}

export function optionalAndDefault(
	required: string,
	optional?: number,
	defaulted: boolean = true,
): string {
	const optionalValue: number | undefined = optional;
	const defaultedValue: boolean = defaulted;
	const summary: string = [
		required,
		optionalValue === undefined ? "" : String(optionalValue),
		defaultedValue ? "true" : "false",
	].join("|");
	return summary;
}
