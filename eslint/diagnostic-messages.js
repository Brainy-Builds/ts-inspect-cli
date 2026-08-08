/**
 * eslint/diagnostic-messages.js
 *
 * Maps rule IDs to project-specific remediation guidance derived from the Code
 * Rules documents:
 *
 *   ./.cursor/rules/_code-rules-TypeScript.mdc
 *   ./.cursor/rules/_code-rules-TypeScript-summary.mdc
 *   ./.cursor/rules/_code-rules-TypeScript-React-Tailwind.mdc
 *   ./.cursor/rules/_code-rules-TypeScript-React-Tailwind-summary.mdc
 *
 * The native ESLint diagnostic (what the rule implementation detected) is
 * preserved verbatim; the value here is appended as an additional line of
 * explanation/remediation.
 *
 * -- Natively customized rules (excluded) -------------------
 *   no-restricted-syntax   - already reports selector-specific messages.
 *   no-restricted-imports  - already reports pattern/group-specific messages.
 * These two rules are intentionally absent from this map.
 *
 * The processor appends "\n<MESSAGE>" to the native diagnostic, so each entry
 * reads as a remediation instruction: "Do X / avoid Y" rather than repeating
 * what the rule already said.
 *
 * @see ./diagnostic-processor.js
 */

export const BASE_DIAGNOSTIC_MESSAGES = Object.freeze({

	// - FORMATTING ---------------------------
	// "Indent with 1 tab (\t) per level"
	"indent":
		"Code Rules: Indent with one tab (\t) per level - never spaces. Nested blocks increase indent by one level.",

	// "Double quotes for all string literals; template literals only for interpolation or multi-line bodies"
	"quotes":
		"Code Rules: Use double quotes for string literals. Use template literals only when you need interpolation or a multi-line string body.",

	// "Terminate every statement with a semicolon"
	"semi":
		"Code Rules: Terminate every statement with a semicolon (imports, exports, declarations, assignments, and returns alike).",

	// "Multiline array/object/arg-list: trailing comma after last item"
	"comma-dangle":
		"Code Rules: In any multiline array literal, object literal, or argument list, include a trailing comma after the last item. Single-line literals omit it.",

	// "1tbs brace style"
	"brace-style":
		"Code Rules: Use 1tbs brace style: the opening brace goes on the same line as its statement, and every else/else if stays on the same line as the closing brace.",

	// "JSX attribute quotes: double quotes"
	"jsx-quotes":
		"Code Rules: Use double quotes for JSX attribute values - never single quotes.",

	// "Multiline array/object literals: one element/property per physical line"
	"array-bracket-newline":
		"Code Rules: Keep array literal brackets consistent: when any element is multiline, every element gets its own physical line.",

	"array-element-newline":
		"Code Rules: Put one array element per physical line in any multiline array literal.",

	"object-curly-newline":
		"Code Rules: Put one property per physical line in any multiline object literal, with the braces on their own lines.",

	"object-property-newline":
		"Code Rules: Put one property per physical line in multiline object literals; identical single-line objects may stay compact.",

	// - COMPLEXITY & SIZE LIMITS --------------------
	// "Maximum 100 physical lines per named function; split responsibilities into smaller named functions"
	"complexity":
		"Code Rules: Reduce branching complexity (max 12). Split the routine into smaller named functions with one clear responsibility.",

	"max-lines-per-function":
		"Code Rules: A named function may contain at most 100 physical lines (blank lines count). Extract cohesive logic into module-scope helpers.",

	"max-depth":
		"Code Rules: Control-flow nesting is too deep (max 5). Prefer early-return guard clauses or extract nested logic into named helpers.",

	"max-params":
		"Code Rules: A function accepts one parameter only. Group related inputs into a single object annotated with an interface or type alias.",

	// - FUNCTION DECLARATIONS ----------------------
	// "Always named function or async function declarations at module scope; never const fn = () => …"
	"func-style":
		"Code Rules: Use named function declarations for primary routines, not variable-bound function expressions. Callbacks passed to APIs remain arrow functions.",

	"func-names":
		"Code Rules: Give every function expression a name for clearer stack traces; primary routines must be named function declarations.",

	// - VARIABLES ----------------------------
	// "Never var"
	"no-var":
		"Code Rules: Never use var. Use const by default and let only when a binding is reassigned.",

	// "const by default; let only when reassigned"
	"prefer-const":
		"Code Rules: This binding is never reassigned - declare it with const instead of let.",

	// "One declaration per statement"
	"one-var":
		"Code Rules: Declare one variable per statement - never combine multiple declarations in a single var/let/const.",

	// - CONDITIONALS --------------------------
	// "Always === and !=="
	"eqeqeq":
		"Code Rules: Use strict equality (=== and !==) - never loose equality (== or !=).",

	// "switch: always {} braces per case body; never fall-through"
	"no-fallthrough":
		"Code Rules: Never fall through from one switch case to the next. Each case body ends with return, throw, or break.",

	// "Every control-flow body must use braces"
	"curly":
		"Code Rules: Every control-flow body (if/else/for/while/do…while) must use braces - including single-statement bodies.",

	// - EXPRESSIONS ---------------------------
	// "Prefer template literals over string concatenation"
	"prefer-template":
		"Code Rules: Prefer a template literal over string concatenation with +.",

	"no-useless-concat":
		"Code Rules: Do not concatenate adjacent string literals - merge them into a single string or use a template literal.",

	// "Prefer shorthand object properties"
	"object-shorthand":
		"Code Rules: Use shorthand object properties ({a} instead of {a: a}).",

	"no-implicit-globals":
		"Code Rules: Never create implicit global variables - declare every binding with const/let in module scope.",

	// - IMPORT PLUGIN (import-x) -------------------
	"import/consistent-type-specifier-style":
		"Code Rules: Prefer top-level import type { … } declarations over inline type specifiers when importing only types from a module.",

	// "Imports precede any executable code"
	"import/first":
		"Code Rules: All import declarations must come first in the file - imports precede any function, class, or const implementation.",

	// "One blank line after the import block"
	"import/newline-after-import":
		"Code Rules: Leave exactly one blank line after the import block before the first executable statement.",

	// "No CommonJS (belt-and-suspenders)"
	"import/no-amd":
		"Code Rules: AMD imports are forbidden. Use ESM import syntax exclusively.",

	"import/no-commonjs":
		"Code Rules: CommonJS (require, module.exports) is forbidden. Use ESM import/export syntax exclusively.",

	// "Combine duplicate imports from the same module"
	"import/no-duplicates":
		"Code Rules: Combine duplicate import declarations from the same module into one statement.",

	// "Never export a mutable binding"
	"import/no-mutable-exports":
		"Code Rules: Never export a let binding - export const, or reassign explicitly before exporting.",

	// "Group imports separated by blank lines; alphabetical within groups; @-aliases in documented priority order"
	"import/order":
		"Code Rules: Imports must follow the project's ordering convention: groups (builtin, external, internal, parent, sibling, index, object, type) separated by blank lines, alphabetical within each group, and @-aliases ordered @types/** > @config/** > @content/** > @states/** > @classNames/** (React adds @types-components/** and @config-components/**). Do not reorder manually - run npx eslint --fix.",

	// - @TYPESCRIPT-ESLINT - TYPE & CONSISTENCY ----------
	// "Prefer T[] for simple element types, Array<T> for complex generics"
	"@typescript-eslint/array-type":
		"Code Rules: Use T[] for simple element types and Array<T> for complex generic element types.",

	// "Prevent await on non-Promise / non-Thenable values"
	"@typescript-eslint/await-thenable":
		"Code Rules: Do not await values that are not Promises or Thenables - await only actual asynchronous operations.",

	// "interface for reusable object shapes; type when interface cannot express the shape"
	"@typescript-eslint/consistent-type-definitions":
		"Code Rules: Use interface for reusable object shapes; reach for type only when interface cannot express the shape (unions, mapped types, tuples, conditional types).",

	// "Require all type-only exports to use export type { … }"
	"@typescript-eslint/consistent-type-exports":
		"Code Rules: Export compile-time-only types with export type { … } - never export types through a value export.",

	// "import type { … } for compile-time-only types"
	"@typescript-eslint/consistent-type-imports":
		"Code Rules: Import compile-time-only types with import type { … }, separated from value imports (prefer-top-level).",

	// "Every function requires an explicit return type"
	"@typescript-eslint/explicit-function-return-type":
		"Code Rules: Every function (including expressions and higher-order functions) requires an explicit return type annotation.",

	"@typescript-eslint/explicit-module-boundary-types":
		"Code Rules: Exported module boundaries require explicit type annotations - never rely on inference at the edge of a module.",

	// "Prefer property-style method signatures in interfaces"
	"@typescript-eslint/method-signature-style":
		"Code Rules: Prefer property-style method signatures in interfaces (foo: () => void) over method-style (foo(): void) for stronger type checking.",

	// - NAMING CONVENTIONS ------------------------
	// "camelCase variables/functions/parameters; UPPER_CASE hardcoded config literals; PascalCase classes/interfaces/type aliases; no I prefix; snake_case only for external schemas"
	"@typescript-eslint/naming-convention":
		"Code Rules: Rename this identifier to match the project's naming convention: camelCase for variables/functions/parameters, UPPER_CASE for hardcoded config literals, PascalCase for classes/interfaces/type aliases, no I prefix on interfaces, snake_case only when mirroring an external schema.",

	// - EMPTY FUNCTIONS -------------------------
	"@typescript-eslint/no-empty-function":
		"Code Rules: Empty function bodies are forbidden - implement meaningful behavior or restructure.",

	// - NO ANY ------------------------------
	// "Never use any; use unknown and narrow immediately"
	"@typescript-eslint/no-explicit-any":
		"Code Rules: Never use any. Use unknown for values not statically known, then narrow them immediately with a type guard or schema validator.",

	// - FLOATING PROMISES ------------------------
	// "All Promises must be awaited or explicitly handled"
	"@typescript-eslint/no-floating-promises":
		"Code Rules: Every Promise must be awaited or explicitly handled - never leave it floating unhandled.",

	// - NO MAGIC NUMBERS -------------------------
	// "Never use a bare numeric literal in an expression; assign to a named UPPER_CASE const first"
	"@typescript-eslint/no-magic-numbers":
		"Code Rules: Replace this numeric literal with a named UPPER_CASE const declared in ./src/config/** before using it in an expression. Exceptions: bookkeeping indices and obvious sentinels (-1, 0, 1).",

	// "Prevent Promises in boolean conditions/spreads"
	"@typescript-eslint/no-misused-promises":
		"Code Rules: Do not use Promises in boolean conditions, spreads, or void-return contexts - await them first.",

	// "Use the TypeScript-aware redeclare rule"
	"@typescript-eslint/no-redeclare":
		"Code Rules: Do not redeclare the same binding in the same scope - merge the declarations or use distinct names.",

	// "Use the TypeScript-aware shadow rule"
	"@typescript-eslint/no-shadow":
		"Code Rules: Do not shadow outer-scope bindings with same-named inner declarations - rename the inner binding.",

	// "Prevent conditions that TypeScript can prove are always true/false"
	"@typescript-eslint/no-unnecessary-condition":
		"Code Rules: Remove conditions TypeScript can statically prove are always true or always false - the check is dead logic.",

	// "Unsafe operations on unknown/any-typed values"
	"@typescript-eslint/no-unsafe-argument":
		"Code Rules: Do not pass unknown/any-typed values as arguments - narrow the value with a type guard or validate it first.",

	"@typescript-eslint/no-unsafe-assignment":
		"Code Rules: Do not assign unknown/any-typed values to typed bindings - narrow with a type guard or schema validator first.",

	"@typescript-eslint/no-unsafe-call":
		"Code Rules: Do not call unknown/any-typed values - narrow them to a concrete function type first.",

	"@typescript-eslint/no-unsafe-member-access":
		"Code Rules: Do not access members of unknown/any-typed values - narrow the value to its concrete shape first.",

	"@typescript-eslint/no-unsafe-return":
		"Code Rules: Do not return unknown/any-typed values from typed functions - narrow the value before returning.",

	// - UNUSED VARS ---------------------------
	// "Remove unused bindings; prefix intentionally unused ones with _"
	"@typescript-eslint/no-unused-vars":
		"Code Rules: Remove the unused binding, or prefix an intentionally unused parameter/variable with _ (leading underscore).",

	// "Declare variables, classes, and types before using them"
	"@typescript-eslint/no-use-before-define":
		"Code Rules: Declare variables, classes, and types before referencing them. Named function declarations may be hoisted per the file-ordering convention.",

	// "Ban wrapper object types - use primitives"
	"@typescript-eslint/no-wrapper-object-types":
		"Code Rules: Use the primitive types string, number, and boolean - never the wrapper objects String, Number, and Boolean.",

	// "All async functions must return Promises"
	"@typescript-eslint/promise-function-async":
		"Code Rules: Async functions must return Promises, not void or synchronous values - remove async or await real asynchronous work.",

	// "Async functions must contain at least one await"
	"@typescript-eslint/require-await":
		"Code Rules: Remove async when no asynchronous work occurs, or await the operation the routine is intended to coordinate.",

	// "Always return await inside async functions"
	"@typescript-eslint/return-await":
		"Code Rules: Always return await inside async functions so errors are caught by the same try/catch rather than escaping as unhandled rejections.",

	// - STRICT BOOLEAN EXPRESSIONS --------------------
	// "Never rely on implicit truthiness; compare nullable and primitive values explicitly"
	"@typescript-eslint/strict-boolean-expressions":
		"Code Rules: Do not rely on implicit truthiness. Compare nullable and primitive values explicitly (value !== null && value !== undefined) in conditions.",

	// "switch: always include a default branch that throws a named Error"
	"@typescript-eslint/switch-exhaustiveness-check":
		"Code Rules: The switch must be exhaustive over the union type - add a default branch that throws a named Error to surface any unhandled variant.",

	// - Preset stylistic rules (recommendedTypeChecked / stylisticTypeChecked) --
	"@typescript-eslint/adjacent-overload-signatures":
		"Code Rules: Group overload signatures for the same function/method together as adjacent declarations.",

	"@typescript-eslint/ban-ts-comment":
		"Code Rules: Do not use @ts-ignore / @ts-nocheck / @ts-expect-error comments - fix the underlying type issue instead.",

	"@typescript-eslint/ban-tslint-comment":
		"Code Rules: Do not use tslint:disable comments - this project uses ESLint, not TSLint.",

	"@typescript-eslint/class-literal-property-style":
		"Code Rules: Declare literal-valued class members as readonly class fields, not getters.",

	"@typescript-eslint/consistent-generic-constructors":
		"Code Rules: Keep generic constructor calls consistent - specify type arguments on the constructor call, not the type annotation.",

	"@typescript-eslint/consistent-indexed-object-style":
		"Code Rules: Use index signatures ({ [key: string]: T }) for indexable object shapes.",

	"@typescript-eslint/consistent-type-assertions":
		"Code Rules: Use consistent type assertion syntax - prefer as over angle-bracket assertions, and assert only where runtime validation narrowed the type.",

	"@typescript-eslint/dot-notation":
		"Code Rules: Prefer dot notation (obj.prop) over bracket notation (obj[\"prop\"]) for property access.",

	"@typescript-eslint/no-array-constructor":
		"Code Rules: Do not use the Array constructor with size/arguments - use array literals instead.",

	"@typescript-eslint/no-array-delete":
		"Code Rules: Do not use delete on array elements - it leaves holes; use splice/filter semantics or rebuild the array.",

	"@typescript-eslint/no-base-to-string":
		"Code Rules: Do not stringify values whose toString is Object.prototype.toString - convert to the concrete type first.",

	"@typescript-eslint/no-confusing-non-null-assertion":
		"Code Rules: Place non-null assertions in clearly non-confusing positions - never directly after a comparison operator.",

	"@typescript-eslint/no-duplicate-enum-values":
		"Code Rules: Enum members must have unique values - duplicate values hide real type distinctions.",

	"@typescript-eslint/no-duplicate-type-constituents":
		"Code Rules: Remove duplicate constituents from union and intersection types.",

	"@typescript-eslint/no-empty-object-type":
		"Code Rules: Replace empty object types with Record<string, never> / unknown or a concrete interface - empty {} accepts almost anything.",

	"@typescript-eslint/no-extra-non-null-assertion":
		"Code Rules: Remove the redundant extra non-null assertion (!) - one assertion already narrows the type.",

	"@typescript-eslint/no-for-in-array":
		"Code Rules: Never use for…in over arrays - use a classical counted for loop per the looping rules.",

	"@typescript-eslint/no-implied-eval":
		"Code Rules: Do not pass strings to setTimeout/setInterval/setImmediate or the Function constructor - they run implied eval and are an XSS vector.",

	"@typescript-eslint/no-misused-new":
		"Code Rules: Do not declare constructors in interfaces or new in classes - declare construction properly on the class.",

	"@typescript-eslint/no-namespace":
		"Code Rules: Do not use TypeScript namespaces - use ES modules with named exports instead.",

	"@typescript-eslint/no-non-null-asserted-optional-chain":
		"Code Rules: Do not combine optional chaining with a non-null assertion (?.)(!) - the assertion is contradictory.",

	"@typescript-eslint/no-redundant-type-constituents":
		"Code Rules: Remove redundant union/intersection constituents (e.g. a type already covered by unknown or never).",

	"@typescript-eslint/no-require-imports":
		"Code Rules: Never use require() - use ESM import syntax exclusively.",

	"@typescript-eslint/no-this-alias":
		"Code Rules: Do not alias this to a local variable - use arrow functions or bind explicitly.",

	"@typescript-eslint/no-unnecessary-type-assertion":
		"Code Rules: Remove type assertions the compiler can already prove - assertion here is redundant.",

	"@typescript-eslint/no-unnecessary-type-constraint":
		"Code Rules: Remove generic constraints that are the default (e.g. extends unknown) - they add no information.",

	"@typescript-eslint/no-unsafe-declaration-merging":
		"Code Rules: Do not merge declarations across interfaces/namespaces with different kinds - it is unsafe.",

	"@typescript-eslint/no-unsafe-enum-comparison":
		"Code Rules: Do not compare enum values with non-enum literals - the comparison is unsafe and error-prone.",

	"@typescript-eslint/no-unsafe-function-type":
		"Code Rules: Do not use the unsafe Function type - declare a concrete function signature.",

	"@typescript-eslint/no-unsafe-unary-minus":
		"Code Rules: Do not apply unary minus to unknown/any-typed values - narrow to number first.",

	"@typescript-eslint/no-unused-expressions":
		"Code Rules: Do not leave expressions with no effect as statements - use the value or remove the expression.",

	"@typescript-eslint/non-nullable-type-assertion-style":
		"Code Rules: Prefer nullable type assertions (T | null) over non-null assertions when the value may be null.",

	"@typescript-eslint/only-throw-error":
		"Code Rules: Throw only Error instances - never throw strings, numbers, or plain objects.",

	"@typescript-eslint/prefer-as-const":
		"Code Rules: Use as const instead of a literal type annotation for const bindings.",

	"@typescript-eslint/prefer-find":
		"Code Rules: Prefer Array.prototype.find over a filter()[0] / filter().length pattern.",

	"@typescript-eslint/prefer-function-type":
		"Code Rules: Prefer a function type alias over a call-signature interface for function shapes.",

	"@typescript-eslint/prefer-includes":
		"Code Rules: Prefer includes() over indexOf() !== -1 for membership checks.",

	"@typescript-eslint/prefer-namespace-keyword":
		"Code Rules: Use the namespace keyword instead of the deprecated module keyword.",

	"@typescript-eslint/prefer-nullish-coalescing":
		"Code Rules: Prefer the nullish coalescing operator (??) over || for default values when only null/undefined should trigger the fallback.",

	"@typescript-eslint/prefer-optional-chain":
		"Code Rules: Prefer optional chaining (?.) over long && chains of property access.",

	"@typescript-eslint/prefer-promise-reject-errors":
		"Code Rules: Reject promises with Error instances - never reject with strings, numbers, or plain objects.",

	"@typescript-eslint/prefer-regexp-exec":
		"Code Rules: Prefer RegExp.exec over String.match when you need capture groups.",

	"@typescript-eslint/prefer-string-starts-ends-with":
		"Code Rules: Prefer String.prototype.startsWith/endsWith over indexOf/indexOf-substring comparisons.",

	"@typescript-eslint/restrict-plus-operands":
		"Code Rules: Only add numbers and strings together - never add mixed/unknown types with +.",

	"@typescript-eslint/restrict-template-expressions":
		"Code Rules: Only interpolate strings and numbers in template literals - convert other values explicitly (String(value)).",

	"@typescript-eslint/triple-slash-reference":
		"Code Rules: Do not use /// reference directives - use ESM imports instead.",

	"@typescript-eslint/unbound-method":
		"Code Rules: Do not pass unbound methods as callbacks - bind the method or call it on the owning object.",

	// - Base ESLint rules from js.configs.recommended (active for TS files) --
	"constructor-super":
		"Code Rules: Derived classes must call super() before accessing this.",

	"getter-return":
		"Code Rules: Getters must always return a value.",

	"no-class-assign":
		"Code Rules: Never reassign a class name after it is declared.",

	"no-const-assign":
		"Code Rules: Never reassign a const binding - const means the binding cannot be reassigned.",

	"no-dupe-args":
		"Code Rules: A function may not declare duplicate parameter names.",

	"no-dupe-class-members":
		"Code Rules: A class may not declare duplicate members.",

	"no-dupe-keys":
		"Code Rules: An object literal may not contain duplicate keys.",

	"no-func-assign":
		"Code Rules: Never reassign a function declaration - reassigning the function name is invalid.",

	"no-import-assign":
		"Code Rules: Never reassign an imported binding - imports are read-only.",

	"no-new-native-nonconstructor":
		"Code Rules: Never call native constructors (Symbol, BigInt) with new - call them as functions.",

	"no-new-symbol":
		"Code Rules: Never call Symbol with new - call Symbol() as a function.",

	"no-obj-calls":
		"Code Rules: Never call Math, JSON, or Reflect as functions - they are objects.",

	"no-setter-return":
		"Code Rules: Setters must not return a value - assignments to the property use the setter's side effect.",

	"no-this-before-super":
		"Code Rules: Never access this before calling super() in a derived constructor.",

	"no-throw-literal":
		"Code Rules: Throw only Error objects - never throw string/number literals.",

	"no-undef":
		"Code Rules: Reference only declared variables - this identifier is not defined in the current scope or globals.",

	"no-unreachable":
		"Code Rules: Remove unreachable code after return/throw/break/continue.",

	"no-unsafe-negation":
		"Code Rules: Parenthesize negated expressions in comparisons (!(a in b)) - the intent is otherwise ambiguous.",

	"no-unused-expressions":
		"Code Rules: Do not leave expressions with no effect as statements - use the value or remove the expression.",

	"no-unused-vars":
		"Code Rules: Remove the unused variable or prefix an intentionally unused binding with _.",

	"prefer-rest-params":
		"Code Rules: Use rest parameters (...args) instead of the arguments object.",

	"prefer-spread":
		"Code Rules: Prefer the spread syntax (…arr) over Function.prototype.apply.",

	// - Repo's own plugin (eslint-plugin-auto-inferred-types) ----------
	// "@typescript-eslint/typedef is off; this plugin auto-inserts inferred annotations via --fix"
	"auto-inferred-types/typedef":
		"Code Rules: Add the explicit type annotation this plugin inferred for you (run npx eslint --fix to insert it): always write explicit : string / : number / : boolean and explicit element types on arrays.",
});

export const REACT_DIAGNOSTIC_MESSAGES = Object.freeze({

	// - REACT COMPONENT RULES (@eslint-react) -------------
	"@eslint-react/no-missing-component-display-name":
		"React Code Rules: Give every component an explicit displayName, or rely on the function name - display names are required for debugging and devtools.",

	"@eslint-react/no-leaked-conditional-rendering":
		"React Code Rules: Conditional rendering must use an explicit boolean expression (flag === true) - never render {count && <Comp/>} where a falsy number leaks as text.",

	"@eslint-react/jsx-no-useless-fragment":
		"React Code Rules: Do not wrap single children or plain strings in fragment wrappers - use them only to group multiple children.",

	"@eslint-react/no-array-index-key":
		"React Code Rules: Do not use an array index as a React key - use a stable domain identifier (e.g. item.id).",

	"@eslint-react/jsx-no-children-prop":
		"React Code Rules: Pass children as JSX children - never via a children prop.",

	"@eslint-react/dom-no-dangerously-set-innerhtml":
		"React Code Rules: Do not use dangerouslySetInnerHTML - it is an XSS vector. Render structured content instead.",

	"@eslint-react/no-nested-component-definitions":
		"React Code Rules: Never declare a component inside another component - move it to module scope to avoid unmount/remount churn on every render.",

	// - REACT HOOKS ---------------------------
	"@eslint-react/rules-of-hooks":
		"React Code Rules: Hooks must be called at the top level of the component body or custom hooks - never inside loops, conditions, or nested functions.",

	"@eslint-react/exhaustive-deps":
		"React Code Rules: Keep the dependency list accurate - it must describe every value captured by the effect/memo/callback.",

	// - Preset rules from @eslint-react recommended-typescript (may fire) --
	"@eslint-react/error-boundaries":
		"React Code Rules: Handle errors with proper error boundaries - do not swallow errors silently.",

	"@eslint-react/no-access-state-in-setstate":
		"React Code Rules: Do not read this.state inside setState/updater callbacks - compute the next state from the updater argument.",

	"@eslint-react/no-children-count":
		"React Code Rules: Do not use Children.count - derive counts from the props/state data instead.",

	"@eslint-react/no-children-for-each":
		"React Code Rules: Do not use Children.forEach - iterate with a classical for loop over the data array.",

	"@eslint-react/no-children-map":
		"React Code Rules: Do not use Children.map - build JSX.Element[] with a classical for loop before the return block.",

	"@eslint-react/no-children-only":
		"React Code Rules: Do not use Children.only - the children prop may legitimately hold any node type.",

	"@eslint-react/no-children-to-array":
		"React Code Rules: Do not use Children.toArray - keep children as plain data and render explicitly.",

	"@eslint-react/no-clone-element":
		"React Code Rules: Do not use cloneElement - pass props explicitly or restructure the component composition.",

	"@eslint-react/no-component-will-mount":
		"React Code Rules: Legacy lifecycle methods are forbidden - use componentDidMount or modern hooks instead.",

	"@eslint-react/no-component-will-receive-props":
		"React Code Rules: Legacy lifecycle methods are forbidden - derive state from props during render instead.",

	"@eslint-react/no-component-will-update":
		"React Code Rules: Legacy lifecycle methods are forbidden - use componentDidUpdate or modern hooks instead.",

	"@eslint-react/no-context-provider":
		"React Code Rules: Use the React 19 provider shorthand <SomeContext value={…}> - no .Provider suffix.",

	"@eslint-react/no-create-ref":
		"React Code Rules: Do not use React.createRef in function components - use the useRef hook.",

	"@eslint-react/no-direct-mutation-state":
		"React Code Rules: Never mutate this.state directly - use setState or dispatch an action.",

	"@eslint-react/no-forward-ref":
		"React Code Rules: Do not use forwardRef - React 19 passes ref as a regular prop.",

	"@eslint-react/no-missing-key":
		"React Code Rules: Give every element in a rendered list a stable key (a domain identifier, never an array index).",

	"@eslint-react/no-nested-lazy-component-declarations":
		"React Code Rules: Do not declare lazy components inside another component - declare them at module scope.",

	"@eslint-react/no-set-state-in-component-did-mount":
		"React Code Rules: Do not call setState synchronously in componentDidMount - initialize state directly or restructure.",

	"@eslint-react/no-set-state-in-component-did-update":
		"React Code Rules: Do not call setState in componentDidUpdate without a guard - it causes an infinite update loop.",

	"@eslint-react/no-set-state-in-component-will-update":
		"React Code Rules: Do not call setState in componentWillUpdate - legacy lifecycle methods are forbidden.",

	"@eslint-react/no-unnecessary-use-prefix":
		"React Code Rules: Do not prefix non-hook functions with use - the use prefix is reserved for hooks.",

	"@eslint-react/no-unsafe-component-will-mount":
		"React Code Rules: Legacy lifecycle methods are forbidden - migrate to modern hooks.",

	"@eslint-react/no-unsafe-component-will-receive-props":
		"React Code Rules: Legacy lifecycle methods are forbidden - migrate to modern hooks.",

	"@eslint-react/no-unsafe-component-will-update":
		"React Code Rules: Legacy lifecycle methods are forbidden - migrate to modern hooks.",

	"@eslint-react/no-unused-class-component-members":
		"React Code Rules: Remove unused class component members - dead members hide intent.",

	"@eslint-react/no-use-context":
		"React Code Rules: Do not call useContext directly in components - consume context via the custom hook exported from the Provider file.",

	"@eslint-react/purity":
		"React Code Rules: Keep components pure - do not perform side effects during render.",

	"@eslint-react/set-state-in-effect":
		"React Code Rules: Do not call setState directly inside useEffect - restructure or guard the update.",

	"@eslint-react/set-state-in-render":
		"React Code Rules: Do not call setState during render - it forces an immediate re-render.",

	"@eslint-react/static-components":
		"React Code Rules: Prefer static components where props/state are unnecessary - mark them explicitly static when possible.",

	"@eslint-react/unsupported-syntax":
		"React Code Rules: This syntax is not supported by the react compiler / @eslint-react analysis - restructure the component.",

	"@eslint-react/use-memo":
		"React Code Rules: Prefer useMemo only for expensive computations - memoize with explicit dependency arrays.",

	"@eslint-react/use-state":
		"React Code Rules: Use the useState hook correctly - call it at the top level with an explicit initial value.",

	"@eslint-react/jsx-no-children-prop-with-children":
		"React Code Rules: Do not pass children via the children prop when JSX children are also present - pick one mechanism.",

	"@eslint-react/jsx-no-comment-textnodes":
		"React Code Rules: Do not render comment text as text nodes in JSX - use {/* … */} for comments.",

	"@eslint-react/jsx-no-key-after-spread":
		"React Code Rules: Put the key prop before any spread props in a JSX element.",

	"@eslint-react/jsx-no-leaked-dollar":
		"React Code Rules: Escape dollar signs in JSX text - an unescaped $ is ambiguous with template interpolation.",

	"@eslint-react/jsx-no-leaked-semicolon":
		"React Code Rules: Escape semicolons in JSX text - an unescaped ; is ambiguous with expression syntax.",

	"@eslint-react/jsx-no-namespace":
		"React Code Rules: Do not use JSX namespaces like <foo:bar /> - they are invalid in React JSX.",

	"@eslint-react/rsc-function-definition":
		"React Code Rules: Define server/client component boundaries explicitly per the React Server Components rules.",

	"@eslint-react/dom-no-dangerously-set-innerhtml-with-children":
		"React Code Rules: Never combine dangerouslySetInnerHTML with children - it is ambiguous and unsafe.",

	"@eslint-react/dom-no-find-dom-node":
		"React Code Rules: Do not use findDOMNode - use refs instead.",

	"@eslint-react/dom-no-flush-sync":
		"React Code Rules: Do not use flushSync - it forces synchronous rendering; restructure the state update.",

	"@eslint-react/dom-no-hydrate":
		"React Code Rules: Do not use ReactDOM.hydrate - use the modern createRoot/hydrateRoot APIs.",

	"@eslint-react/dom-no-render":
		"React Code Rules: Do not use ReactDOM.render - use the modern createRoot API.",

	"@eslint-react/dom-no-render-return-value":
		"React Code Rules: Do not use the return value of render - the API is legacy and returns nothing meaningful.",

	"@eslint-react/dom-no-script-url":
		"React Code Rules: Never use javascript: URLs - they are an XSS vector.",

	"@eslint-react/dom-no-unsafe-iframe-sandbox":
		"React Code Rules: Always sandbox iframes explicitly - a missing sandbox attribute is unsafe.",

	"@eslint-react/dom-no-use-form-state":
		"React Code Rules: Do not use useFormState in this context - use the documented form state API correctly.",

	"@eslint-react/dom-no-void-elements-with-children":
		"React Code Rules: Void elements (img, br, input) cannot have children - remove the children.",

	"@eslint-react/web-api-no-leaked-event-listener":
		"React Code Rules: Remove event listeners on unmount to prevent leaks - use the useEffect cleanup function.",

	"@eslint-react/web-api-no-leaked-fetch":
		"React Code Rules: Abort in-flight fetches on unmount to prevent leaks - use an AbortController in the effect cleanup.",

	"@eslint-react/web-api-no-leaked-intersection-observer":
		"React Code Rules: Disconnect IntersectionObservers on unmount to prevent leaks.",

	"@eslint-react/web-api-no-leaked-interval":
		"React Code Rules: Clear intervals on unmount to prevent leaks - return clearInterval from the effect cleanup.",

	"@eslint-react/web-api-no-leaked-resize-observer":
		"React Code Rules: Disconnect ResizeObservers on unmount to prevent leaks.",

	"@eslint-react/web-api-no-leaked-timeout":
		"React Code Rules: Clear timeouts on unmount to prevent leaks - return clearTimeout from the effect cleanup.",

	"@eslint-react/naming-convention-context-name":
		"React Code Rules: Name the context object with the XxxContext convention for clarity.",

	"@eslint-react/naming-convention-id-name":
		"React Code Rules: Name the id prop with the id convention for clarity.",

	"@eslint-react/naming-convention-ref-name":
		"React Code Rules: Name the ref prop with the ref convention for clarity.",
});

/**
 * Combined lookup used by the diagnostic processor.
 * Spread order matters: REACT entries win for React configs when keys overlap.
 */
export const ESLINT_DIAGNOSTIC_MESSAGES = Object.freeze({
	...BASE_DIAGNOSTIC_MESSAGES,
	...REACT_DIAGNOSTIC_MESSAGES,
});
