# opencode-proofgate

OpenCode v2 server plugin: semantic shell policy and evidence-gated turn completion.

## The problem

Agent harnesses that rely on instructions alone fail in three places:

1. **Premature stops.** The agent edits code, skips the test, and ends the turn with a "verified / not verified" summary.
2. **Allowlist theatre.** A command allowlist covers `npm test` and breaks on `pytest`, `cargo`, or the repository's own script; it stops protecting anything once it is loosened.
3. **Mutations through the shell.** `Set-Content`, `Out-File`, `sed -i`, and redirections write files without going through `edit`/`write`, outside diff review and read-before-edit guards.

## How it works

One judge, three gates. Each gate asks atomic questions to a decision model and turns probabilities into actions in code:

| Hook | Decides | Effect |
| --- | --- | --- |
| `ctx.permission.hook("evaluate")` | Does the command write file contents? Does it mutate state for a read-only agent? Is it destructive? | `deny` / `ask` / `allow` |
| `ctx.tool.hook("execute.after")` | Did the edit change executable code? Did the command exercise and pass the pending targets? | Opens or clears a per-session verification debt |
| `ctx.session.hook("context")` | Is a debt open right now? | Injects a transient reminder into `system` (not persisted) |
| `ctx.session.hook("experimental.idle")` | Is the agent stopping with locally verifiable work still pending? | Injects one synthetic continuation, bounded per turn |

The judgment is not keyword matching: the model reads the command or the edit and answers atomic predicates; code applies the thresholds. That is why `git status`, `ls`, and `git diff` never count as verification, a failing test does not clear the debt, and editing `README.md` opens nothing.

## Requirements

- OpenCode v2 with `ctx.experimental.generate.decisions`.
- Node.js on the latest LTS (`>=26.14.0`).
- A decision model. The default is `typesafe/jev-latest` through the native TypeSafe AI integration:
  - `/connect` → **TypeSafe** with an API key, or
  - `TYPESAFE_API_KEY` in the server environment, or
  - `/connect` → **OpenCode** and `opencode/jev-1.14`.

Each call sends a handful of yes/no questions; the cost per session is a fraction of a cent. A decision takes a few hundred milliseconds on an uncached command (measured on a local Windows machine); shell verdicts are cached.

## Install

```jsonc
{
  "plugins": [
    {
      "package": "opencode-proofgate",
      "options": {}
    }
  ]
}
```

For a local checkout, copy or point to the directory:

```jsonc
{
  "plugins": [{ "package": "D:/Projects/opencode-proofgate", "options": {} }]
}
```

## Configuration

Every option is optional. An invalid value falls back to the default instead of failing plugin load.

| Option | Default | Meaning |
| --- | --- | --- |
| `model` | `typesafe/jev-latest` | Decision model reference. |
| `language` | `pt-BR` | Language of the notices (`pt-BR`, `en`). Questions stay in English. |
| `readOnlyAgents` | `plan`, `reviewer`, `verifier`, `debugger`, `explore`, `spec-mapper` | Agents that may run tests/builds but not mutate files, packages, or git. |
| `thresholds` | see `examples/opencode.jsonc` | Probability cutoff per judgment. |
| `maxGateContinuations` | `2` | Maximum synthetic continuations per turn. `0` disables the turn-end gate. |
| `decisionTimeoutMs` | `6000` | Timeout per decision. |
| `shellCacheSize` | `256` | Cached shell verdicts. |

The thresholds were calibrated on a small set of representative commands, not on your repository. Re-measure with your own cases before tightening; TypeSafe's confidence documentation explains why.

## Failure behavior

Full matrix in [docs/FAILURE-MODES.md](docs/FAILURE-MODES.md). Summary:

- Read-only agent with the judge unavailable → shell **denied** (fails closed).
- Normal agent with the judge unavailable → permissions unchanged (fails open).
- Judge unavailable during tracking → existing debt kept, nothing new recorded.
- Judge unavailable at turn end → no continuation injected.
- Subagent/shell/codemode running in the background → the turn-end gate stays quiet (operational pause).
- Continuation limit reached → debt cleared and the turn ends.

## What this plugin is not

- **It is not a sandbox.** It is a probabilistic guardrail on top of OpenCode's deterministic `permissions`. Keep `permissions` as the security boundary.
- It does not review code quality, run the whole suite for you, or decide architecture.
- It does not persist state across restarts and does not see mutations made inside a shell script it cannot read.
- It does not run on OpenCode v1.

## Development

```bash
npm run test       # Vitest, offline
npm run lint       # Biome with the project rules
npm run typecheck  # tsc --noEmit
npm run validate   # lint + typecheck + test
```

The tests do not call the network: they exercise real configuration, classification, policy, and state functions. Acceptance runs the installed package on a private server.

## License

MIT. Not affiliated with TypeSafe AI, OpenCode, or Anomaly.
