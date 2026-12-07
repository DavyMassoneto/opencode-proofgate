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
| `ctx.tool.hook("execute.after")` | Did the edit change executable code? Did the command exercise and pass the pending targets? | Opens edit debt; clears it only on successful execution evidence |
| `ctx.session.hook("context")` | Is a debt open right now? | Injects a transient reminder into `system` (not persisted) |
| `ctx.session.hook("experimental.idle")` | Is the agent stopping with locally verifiable work still pending? | Registers admitted textual obligation; injects one synthetic continuation, bounded per turn |

The judgment is not keyword matching: the model reads the command or the edit and answers atomic predicates; code applies the thresholds. That is why `git status`, `ls`, and `git diff` never count as verification, a failing test does not clear the debt, and editing `README.md` opens nothing.

A debt belongs to the session: a new user prompt and an assistant question neither clear it nor authorize a stop. A conceptual answer or a recommendation about the project opens nothing, but if the assistant admits requested or assumed in-scope work is unfinished — even without an edit — that admission becomes a textual obligation. Only a successful execution that exercises the pending target or admitted work clears it; a statement in the answer that the work is done is not evidence.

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

The registry entry installs the published package. To load the local checkout natively, configure its directory path in the global `opencode.jsonc` and do not copy the plugin into `~/.config/opencode/plugins`:

```jsonc
{
  "plugins": [{ "package": "D:/Projects/opencode-proofgate" }]
}
```

Configured local paths are directories; OpenCode loads the entry from the checkout itself. Do not run the legacy `typesafe-guard` alongside it.

## Configuration

Every option is optional. An invalid value falls back to the default instead of failing plugin load.

| Option | Default | Meaning |
| --- | --- | --- |
| `model` | `typesafe/jev-latest` | Decision model reference. |
| `language` | `pt-BR` | Language of the notices (`pt-BR`, `en`). Questions stay in English. |
| `readOnlyAgents` | `plan`, `reviewer`, `verifier`, `debugger`, `explore`, `spec-mapper` | Agents that may run tests/builds but not mutate files, packages, or git. |
| `thresholds` | see `examples/opencode.jsonc` | Probability cutoff per judgment. |
| `maxGateContinuations` | `2` | Maximum synthetic continuations per turn. `0` disables the turn-end gate. Reaching the limit pauses the gate; the debt is kept. |
| `decisionTimeoutMs` | `6000` | Timeout per decision. |
| `shellCacheSize` | `256` | Cached shell verdicts. |

The thresholds were calibrated on a small set of representative commands, not on your repository. Re-measure with your own cases before tightening; TypeSafe's confidence documentation explains why. `npm run calibrate` replays the `rewrites_file_content` cases against a real decisions endpoint; it is optional and stays outside `npm run validate` and CI.

## Failure behavior

Full matrix in [docs/FAILURE-MODES.md](docs/FAILURE-MODES.md). Summary:

- Read-only agent with the judge unavailable → shell **denied** (fails closed).
- Normal agent with the judge unavailable → permissions unchanged (fails open).
- Judge unavailable during tracking → existing debt kept, nothing new recorded.
- Judge unavailable at turn end → no continuation injected; debt kept.
- Subagent/shell/codemode running in the background → the turn-end gate stays quiet (operational pause); debt kept.
- User prompt or assistant question → nothing is cleared and no stop is authorized.
- Exclusive block (secret, login, 2FA, external resource, material decision) → stop allowed; debt kept.
- Continuation limit reached → the gate pauses and the turn ends; debt kept.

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
npm run calibrate  # shell verdicts against a real decisions endpoint (optional)
```

The default tests do not call the network: they exercise real configuration, classification, policy, and state functions. Acceptance runs the installed package on a private server. The calibration suite in `src/questions/tests/rewrites-file-content.calibration.ts` is the exception: it calls `<cli> api POST /api/experimental/generate/decisions`, requires `PROOFGATE_CALIBRATION_CLI` (path to the OpenCode CLI executable), `PROOFGATE_CALIBRATION_PROVIDER`, and `PROOFGATE_CALIBRATION_MODEL`, and is not part of `npm run validate` or CI.

For isolated acceptance, use the artifact produced by `npm pack`; this is separate from loading the checkout by directory path, and the legacy `typesafe-guard` plugin must be absent.

## License

MIT. Not affiliated with TypeSafe AI, OpenCode, or Anomaly.
