/**
 * A representative TypeScript module covering the declaration kinds that the
 * ts-inspect inspectors handle: interfaces, classes, type aliases, unions,
 * generics, overloads, async functions, rest parameters, readonly properties,
 * and default values.
 */

export interface UserProfile {
	id: number;
	name: string;
	email?: string;
	readonly createdAt: Date;
}

export type Status =
	| "active"
	| "inactive"
	| "pending";

export class UserAccount {
	readonly id: number;
	readonly role: string;

	constructor(
		config: {
			id: number;
			role: string;
		},
	) {
		this.id = config.id;
		this.role = config.role;
	}

	getDisplayName(): string {
		const displayName: string = `User ${this.id}`;
		return displayName;
	}
}

export async function getUserById(
	id: number,
	options?: {
		includeProfile: boolean;
	},
): Promise<UserProfile | null> {
	const includeProfile: boolean = (
		options === undefined
			? false
			: options.includeProfile
	);
	const userProfile: UserProfile | null = (
		includeProfile === true
			? {
				id,
				name: `User ${id}`,
				createdAt: new Date(),
			}
			: null
	);
	const resultPromise: Promise<UserProfile | null> = Promise.resolve(
		userProfile,
	);
	const result: UserProfile | null = await resultPromise;

	return result;
}

export function overloadedFunc(x: string): string;
export function overloadedFunc(x: number): number;
export function overloadedFunc(
	x: string | number,
): string | number {
	return x;
}

export async function asyncFetchData(
	url: string,
	...rest: string[]
): Promise<{
	data: unknown;
}> {
	const queryString: string = rest.join("&");
	const data: unknown = {
		url,
		queryString,
	};
	const payload: {
		data: unknown;
	} = {
		data,
	};
	const resultPromise: Promise<{
		data: unknown;
	}> = Promise.resolve(
		payload,
	);
	const result: {
		data: unknown;
	} = await resultPromise;

	return result;
}

export type Direction =
	| "up"
	| "down"
	| "left"
	| "right";

export const DEFAULT_TIMEOUT: number = 5000;
