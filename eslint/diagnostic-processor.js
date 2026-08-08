/**
 * eslint/diagnostic-processor.js
 *
 * Transparent ESLint v10 flat-config processor that appends project-specific
 * remediation guidance (from ./diagnostic-messages.js) to every diagnostic
 * emitted by standard ESLint, typescript-eslint, import-x, and @eslint-react
 * rules.
 *
 * Design decisions:
 *   - Detection stays entirely with the original rule implementations; this
 *     processor only augments the message text after the fact.
 *   - no-restricted-syntax and no-restricted-imports already report
 *     selector/pattern-specific messages and are therefore NOT mapped.
 *   - preprocess() returns the source text unchanged, so diagnostic locations
 *     and fix ranges remain valid and autofixing keeps working (supportsAutofix).
 *   - If a rule ID has no mapping, the diagnostic passes through untouched.
 *
 * @see ./diagnostic-messages.js
 */

import {
	ESLINT_DIAGNOSTIC_MESSAGES,
} from "./diagnostic-messages.js";

/**
 * Appends the mapped remediation line to a single diagnostic.
 *
 * @param {import("eslint").Linter.LintMessage} diagnostic - The original lint message.
 * @returns {import("eslint").Linter.LintMessage} The same message with the project guidance appended.
 */
function appendProjectGuidance(diagnostic) {
	const ruleId = diagnostic.ruleId;

	if (
		ruleId === null
	) {
		return diagnostic;
	}

	const projectMessage = ESLINT_DIAGNOSTIC_MESSAGES[ruleId];

	if (
		projectMessage === undefined
	) {
		return diagnostic;
	}

	const enhancedMessage = `${diagnostic.message}\n${projectMessage}`;

	const enhancedDiagnostic = {
		...diagnostic,
		message: enhancedMessage,
	};

	return enhancedDiagnostic;
}

/**
 * Passes the source text through unchanged (one block to lint).
 *
 * @param {string} text - The full source text of the linted file.
 * @returns {string[]} A single-element array containing the unchanged text.
 */
function preprocess(text) {
	const blocks = [
		text,
	];

	return blocks;
}

/**
 * Flattens per-block message groups and appends project guidance to each one.
 *
 * @param {import("eslint").Linter.LintMessage[][]} messageGroups - Messages grouped per preprocessed block.
 * @returns {import("eslint").Linter.LintMessage[]} A single flat array of enhanced messages.
 */
function postprocess(messageGroups) {
	const messages = messageGroups.flat();
	const result = [];

	for (
		let index = 0;
		index < messages.length;
		index += 1
	) {
		const message = messages[index];
		const enhancedMessage = appendProjectGuidance(message);

		result.push(enhancedMessage);
	}

	return result;
}

/**
 * ESLint processor object usable directly in a flat config:
 *   { files: [...], processor: diagnosticProcessor }
 */
export const diagnosticProcessor = Object.freeze({
	meta: {
		name: "brainy-builds/diagnostic-messages",
		version: "1.0.0",
	},

	preprocess,
	postprocess,

	// Text is returned unchanged, so fix ranges stay aligned with the source.
	supportsAutofix: true,
});
