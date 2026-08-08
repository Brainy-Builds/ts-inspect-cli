/**
 * A consumer module that imports from the sample project and from a Node
 * builtin in several binding forms, for the `imports` command tests.
 */

import {
	readFileSync,
} from "node:fs";

import {
	getUserById,
	UserAccount as RenamedAccount,
} from "./sample-project";
import * as sampleNamespace from "./sample-project";

import type {
	Status,
	UserProfile,
} from "./sample-project";

/** Re-export the read value so the builtin import is used. */
export const READ_SAMPLE: string = readFileSync(
	__filename,
	"utf8",
);

/** Re-export the imported function and the renamed class. */
export {
	getUserById,
	RenamedAccount,
};

/** Re-export the namespace binding. */
export {
	sampleNamespace,
};

/** Re-export the imported types. */
export type {
	Status,
	UserProfile,
};
