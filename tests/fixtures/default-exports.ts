/**
 * A module with a default function export and a type-only re-export of a
 * local interface, for the `exports` command tests.
 */

interface LocalWidget {
	label: string;
}

export default function greet(
	name: string,
): string {
	const greeting: string = `Hello ${name}`;
	return greeting;
}

export type {
	LocalWidget,
};
