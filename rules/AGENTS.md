<!-- ts-inspect:start -->
## ts-inspect: Semantic Type Information

`ts-inspect` is a read-only CLI that answers compiler-derived TypeScript questions through ts-morph. It emits compact deterministic JSON to stdout and never modifies source files. Prefer it over opening many source files, guessing types from call sites, or plain-text grep for semantic questions.

### How to run

```bash
npx ts-inspect <command> <symbol|location|file>
```

### Command cheat-sheet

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

### When to prefer ts-inspect over grep

Before running a text search, ask whether the question is about a symbol and its type. Semantic questions belong to `ts-inspect` (resolved types and signatures) and SCIP (find-references, dependency graphs); plain text/string search belongs to `ripgrep`.

| Question | Tool |
|----------|------|
| What are this function's parameters? | `ts-inspect params` |
| What is the resolved return type? | `ts-inspect return` |
| What properties does this interface have? | `ts-inspect properties` |
| Where is this symbol defined? | `ts-inspect definition` |
| Find all references to a symbol? | SCIP |
| Plain text/string search? | `ripgrep` |
| Compiler validation? | `tsc --noEmit` |
| Lint/style? | ESLint |

### Read-only guarantee

`ts-inspect` inspects, resolves, navigates, and describes. It never rewrites, refactors, mutates, formats, or generates source. For bulk structural rewrites, use a codemod tool instead.
<!-- ts-inspect:end -->
