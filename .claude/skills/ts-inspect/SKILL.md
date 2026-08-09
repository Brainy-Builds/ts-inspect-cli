---
name: ts-inspect
description: Use ts-inspect for exact TypeScript semantic type information (parameters, return types, properties, signatures, definitions, type at a location) instead of reading many source files or guessing from call sites.
allowed-tools: Bash
license: MIT
---

# ts-inspect: Semantic Type Information

When an agent needs compiler-derived TypeScript information, prefer the local read-only `ts-inspect` CLI over opening many source files, guessing types from call sites, or plain-text grep for semantic questions. It answers compiler-resolved questions through ts-morph and emits compact deterministic JSON to stdout. It never modifies source files.

## How to run

```bash
npx ts-inspect <command> <symbol|location|file>
```

The `ts-inspect` bin also works directly when it is on `PATH`:

```bash
ts-inspect <command> <symbol|location|file>
```

Prefer `npx ts-inspect` for portability, since the bin may not be on `PATH` in every project.

The CLI loads the project from the repository's `tsconfig.json` (discovered by walking up from the current working directory), so all configured `compilerOptions.paths` aliases resolve correctly through ts-morph. No manual alias parsing is performed.

## Command cheat-sheet

- Function parameters: `npx ts-inspect params handleSubmit`
- Resolved return type: `npx ts-inspect return fetchUser`
- Object/interface properties: `npx ts-inspect properties UserConfig`
- Type of a symbol: `npx ts-inspect type getButtonStyle`
- Type at a location: `npx ts-inspect type src/path/to/file.ts:4:17`
- Signatures (overloads preserved): `npx ts-inspect signature getButtonStyle`
- Declarations: `npx ts-inspect definition generateSlug`
- Precise snapshot at a location: `npx ts-inspect at src/hooks/useAuth.ts:10:15`
- Module imports: `npx ts-inspect imports src/hooks/useAuth.ts`
- Module exports: `npx ts-inspect exports src/utils/format.ts`

### Location syntax

`relative/path/to/file.ts:LINE:COLUMN` (also `.tsx` / `.mts` / `.cts`). Line and column are 1-based. Example:

```bash
npx ts-inspect at src/hooks/useAuth.ts:10:15
```

## Usage hierarchy

```text
Need exact TypeScript type information?
	-> ts-inspect

Need function object parameters?
	-> ts-inspect params

Need the resolved return type?
	-> ts-inspect return

Need object/interface properties?
	-> ts-inspect properties

Need the type of a symbol or at a location?
	-> ts-inspect type

Need call signatures (overloads preserved)?
	-> ts-inspect signature

Need where a symbol is declared?
	-> ts-inspect definition

Know an exact file location?
	-> ts-inspect at FILE:LINE:COLUMN

Need the imports of a file?
	-> ts-inspect imports FILE

Need the exports of a file?
	-> ts-inspect exports FILE

Need an AST structural pattern?
	-> ast-grep, if installed

Need plain text/string search?
	-> ripgrep

Need compiler validation?
	-> tsc --noEmit

Need lint/style enforcement?
	-> ESLint
```

## Prefer location queries

Bare-name lookup is a convenience; large codebases contain many repeated names (`Params`, `Config`, `State`, `handleSubmit`, `Provider`, `User`, `Item`). When the agent already knows the file location, prefer:

```bash
npx ts-inspect at src/path/to/file.ts:LINE:COLUMN
```

Ambiguous bare-name lookups return an `AMBIGUOUS_SYMBOL` error with candidate declarations (file, line, column, kind) - never a silent first match. When that happens, switch to a location-based query using one of the candidates.

## When to prefer ts-inspect over grep

Semantic questions (symbol definition, signatures, type at a location, resolved return types, object properties) belong to `ts-inspect`; plain text/string search belongs to `ripgrep`. Before running a text search, ask whether the question is about a symbol and its type - if so, use `ts-inspect`, not `grep`. Text search finds the string, not the symbol - it misses aliases, re-exports, shadowing, imports, and type-only usages, and it returns every comment and string literal that happens to contain the name.

| Question | Tool |
|----------|------|
| What are this function's parameters? | `ts-inspect params` |
| What is the resolved return type? | `ts-inspect return` |
| What properties does this interface have? | `ts-inspect properties` |
| What is the type at this location? | `ts-inspect type FILE:LINE:COLUMN` |
| What are the call signatures of this symbol? | `ts-inspect signature` |
| Where is this symbol defined? | `ts-inspect definition` |
| What does this file import? | `ts-inspect imports FILE` |
| What does this file export? | `ts-inspect exports FILE` |
| Plain text/string search? | `ripgrep` |
| Compiler validation? | `tsc --noEmit` |
| Lint/style? | ESLint |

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

Exit codes: `0` on success, `1` on any failure.

## Overloads, unions, generics

- Overloaded functions: every call signature is returned; none are collapsed.
- Union types: `properties` returns structured members, each with its own properties. It never merges a union into a misleading required-property contract.
- Generics: type parameters are preserved; a generic parameter's type is reported as its declared type parameter, not `unknown`.
- Promise detection is semantic (`Promise` symbol + type arguments), never string parsing of type text.

## Paths

All output paths are repository-relative POSIX paths (`src/hooks/useAuth.ts`). Absolute machine-specific paths are never emitted in normal output.

## Read-only guarantee

`ts-inspect` inspects, resolves, navigates, and describes. It never rewrites, refactors, mutates, formats, or generates source. For bulk structural rewrites, use a codemod tool instead.

## Complementary tools

`ts-inspect` is for resolved types and signatures; `tsc --noEmit` is for compiler validation; ESLint is for lint. They are complementary, not competing. Prefer `ts-inspect` for "what is the resolved type here?" and "what are this function's parameters?".
