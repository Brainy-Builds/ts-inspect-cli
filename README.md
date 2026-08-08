# ts-inspect

A read-only TypeScript semantic inspection CLI built on [ts-morph](https://ts-morph.com). It answers compiler-derived questions about this repository (`params`, `return`, `properties`, `type`, `signature`, `definition`, `at`, `imports`, `exports`) with compact, deterministic JSON intended for consumption by AI coding agents in Cursor.

## Purpose

Agents often need exact type information but should not dump source files into context. `ts-inspect` returns small semantic summaries - parameter lists, resolved types, object property contracts, signatures, declaration locations - computed by the TypeScript compiler through ts-morph, not by grep or string parsing.

## Runtime

- NodeJS (ESM), executed with the repository's established TypeScript runner: `tsx` (via `cross-env`).
- No Bun. No new runtime. No new dependencies (ts-morph is already a devDependency).

```bash
npm run ts-inspect -- <command> <symbol|location|file>
```

## Read-only guarantee

`ts-inspect` never modifies source files. It only inspects, resolves, navigates, and describes. It never calls `save`, `emit`, `formatText`, `organizeImports`, `remove`, `rename`, or any mutation API. Files added to the in-memory project (for `at`/`imports`/`exports`) are loaded in memory only; nothing is written to disk.

## Commands

| Command | Argument | Purpose |
|---|---|---|
| `params` | symbol name | Parameters of a function-like symbol, with object-like parameters expanded to depth 1. |
| `return` | symbol name | Resolved return type, async status, Promise payload when applicable. |
| `properties` | symbol name | Properties of an object-like type (interface, type alias, class, intersection). Unions return structured members, never a flattened contract. |
| `type` | symbol name OR `file:line:column` | Resolved type of a symbol or of the node at a location. |
| `signature` | symbol name OR `file:line:column` | All call signatures (overloads preserved) plus construct signatures. |
| `definition` | symbol name | One or more declarations: kind, repo-relative path, 1-based line/column, external flag. |
| `at` | `file:line:column` | Bounded semantic snapshot at a precise location: node kind, bounded node text, symbol, type, definitions, call signatures, properties, enclosing declaration. |
| `imports` | file path | Direct import declarations: module specifier, external/internal, default/namespace/named, type-only, resolved path, alias usage. |
| `exports` | file path | Named exports, re-exports, and the default export. |

### Location syntax

`relative/path/to/file.ts:LINE:COLUMN` (also `.tsx` / `.mts` / `.cts`). Line and column are 1-based. Example:

```bash
npm run ts-inspect -- at src/hooks/notifyIndexNow.ts:10:15
```

Malformed locations, missing files, and out-of-range lines/columns produce a structured error.

## JSON output shape

Stdout is exclusively the machine-readable JSON envelope. Diagnostics never mix into stdout; there are no debug logs by default.

Success:

```json
{
	"ok": true,
	"command": "params",
	"query": { "symbol": "getButtonStyle" },
	"result": { "...": "..." }
}
```

Failure:

```json
{
	"ok": false,
	"command": "params",
	"query": { "symbol": "getButtonStyle" },
	"error": { "code": "SYMBOL_NOT_FOUND", "message": "...", "candidates": null }
}
```

Stable error codes: `INVALID_COMMAND`, `INVALID_ARGUMENT`, `INVALID_LOCATION`, `FILE_NOT_FOUND`, `SOURCE_FILE_NOT_FOUND`, `SYMBOL_NOT_FOUND`, `AMBIGUOUS_SYMBOL`, `TYPE_NOT_OBJECT_LIKE`, `SIGNATURE_NOT_FOUND`, `DECLARATION_NOT_FOUND`, `UNSUPPORTED_DECLARATION`, `PROJECT_INITIALIZATION_FAILED`, `INSPECTION_FAILED`.

Exit codes: `0` on success, `1` on any failure.

## Symbol ambiguity behavior

Bare-name lookup across a large repository is inherently ambiguous. `ts-inspect` never uses "first match wins". When more than one project declaration matches a name, it returns `AMBIGUOUS_SYMBOL` with a bounded candidate list (file, line, column, kind):

```json
{
	"ok": false,
	"command": "definition",
	"query": { "symbol": "handleSubmit" },
	"error": {
		"code": "AMBIGUOUS_SYMBOL",
		"message": "Multiple declarations named handleSubmit were found. Use \"at FILE:LINE:COLUMN\" for a precise lookup.",
		"candidates": [
			{ "name": "handleSubmit", "kind": "FunctionDeclaration", "location": { "file": "src/components/A/Form.tsx", "line": 42, "column": 1 }, "external": false },
			{ "name": "handleSubmit", "kind": "FunctionDeclaration", "location": { "file": "src/components/B/Form.tsx", "line": 57, "column": 1 }, "external": false }
		]
	}
}
```

For precise, unambiguous queries, prefer location-based forms (`at`, `type FILE:LINE:COLUMN`, `signature FILE:LINE:COLUMN`).

## Paths

All output paths are repository-relative POSIX paths (`src/hooks/notifyIndexNow.ts`). Absolute machine-specific paths are never emitted in normal output.

## Path aliases

The CLI loads the project from the repository `tsconfig.json`, so all configured `compilerOptions.paths` aliases (`@/...`, `@types/...`, `@config/...`, `@services/...`, etc.) resolve correctly through ts-morph. No manual alias parsing is performed.

## Overloads, unions, generics

- Overloaded functions: every call signature is returned; none are collapsed.
- Union types: `properties` returns structured members, each with its own properties. It never merges a union into a misleading required-property contract.
- Generics: type parameters are preserved; a generic parameter's type is reported as its declared type parameter, not `unknown`.
- Promise detection is semantic (`Promise` symbol + type arguments), never string parsing of type text.

## Known limitations

- `references`, `implementations`, `callers`, `callees` are NOT implemented. Accurate implementation/call-graph analysis in TypeScript is complicated by structural typing, aliases, higher-order functions, and overloads; a code-graph indexer such as SCIP (this repo has `index.scip` and `tools/scip`) is better suited to call-graph navigation.
- Name-only lookups can be ambiguous by design; the CLI reports ambiguity rather than guessing.
- External dependency declarations are reported as bounded metadata only; they are never recursively expanded.
- The tool inspects project source statically; it never executes application code, imports runtime modules, or touches Payload/NextJS runtime state.

## Performance considerations

Within a single invocation the project is initialized exactly once and reused across the command. Each command performs the narrowest lookup it can; no persistent caches are introduced.

## Intended Cursor-agent usage

| Need | Tool |
|---|---|
| Exact TypeScript type information | `ts-inspect` |
| Function object parameters | `ts-inspect params` |
| Resolved return type | `ts-inspect return` |
| Object/interface properties | `ts-inspect properties` |
| Known exact file location | `ts-inspect at FILE:LINE:COLUMN` |
| AST structural pattern | ast-grep (if installed) |
| Plain text/string search | ripgrep |
| Dead-code analysis | Knip (`npm run knip`) |
| Compiler validation | `tsc --noEmit` |
| Lint/style enforcement | ESLint |

`ts-inspect` does not compete with dependency-graph tools, dead-code analyzers, or bulk-refactor tooling.
