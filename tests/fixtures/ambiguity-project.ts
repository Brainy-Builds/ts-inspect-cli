/**
 * Multiple declarations sharing one name to exercise the AMBIGUOUS_SYMBOL
 * resolution path. A class and an interface with the same name legally
 * merge, so `collectMatchingDeclarations` finds two declaration nodes.
 */

export class SharedRecord {
	readonly value: string;

	constructor(
		value: string,
	) {
		this.value = value;
	}
}

export interface SharedRecord {
	label: string;
}
