# widgentic — public monorepo (`widgentic/widgentic`)

Widgets for agents: turn structured data into agent-friendly widgets (cards,
tables, trees, groups, custom templates) and expose them over MCP with an MCP
Apps UI. This repository is the PUBLIC half of the project: the four npm
packages and the sample hosts. Our own deployments live in the private
repository `widgentic/apps` (local checkout: `/data/source/widgentic-apps`).

## The two repositories and how they connect

| | `widgentic/widgentic` (this repo, public) | `widgentic/apps` (private) |
|---|---|---|
| contents | `packages/core`, `packages/designer`, `packages/webmcp`, `packages/mcp`, `dotnet/` (the `Widgentic.Mcp` NuGet package), `examples/*`, `tools/`, `openspec/` | `apps/mcp-server` (mcp.widgentic.dev), `apps/web` (widgentic.dev), `infra/` (Bicep), Dockerfile, `RUNBOOK.md`, own `openspec/` (`widgentic-app` spec) |
| consumes | nothing from apps — ever | the PUBLISHED `@widgentic/*` packages (`^x.y.z` from npm); never source paths |
| releases | Changesets → "Version Packages" PR → `release.yml` publishes with npm provenance; `release-dotnet.yml` publishes the NuGet package | `az acr build` + Bicep deploy from its own checkout (see its `RUNBOOK.md`) |
| specs | every capability except `widgentic-app` | `widgentic-app` |
| testing docs | `TESTING.md` (package-level) | `RUNBOOK.md` (deploys, production, rig, verification log) |

The protocol between them is deliberately boring: **a change that the apps
need is made HERE, released, then the version range is bumped THERE.** For
iterating before a release use `npm link` from a built checkout of this repo
(recipe in the apps README); `file:` or path dependencies are never committed.

### Working across both with an agent

- One PRIMARY repository per task — the one whose OpenSpec change the work
  belongs to. Start Claude there. Memory, transcripts and `/opsx:*` state are
  keyed to the primary.
- When a task spans both (a production finding that is really a package bug,
  a package change the app must adopt), attach the sibling instead of
  switching: `claude --add-dir /data/source/widgentic-apps` from here, or
  `claude --add-dir /data/source/widgentic` from the apps checkout (`/add-dir`
  mid-session works too). Never make an umbrella folder — it would re-key
  memory and sessions to a third path and both repos' OpenSpec roots stay
  separate anyway.
- Deploys, production checks and the verification log belong to the apps
  repo. Package gates (typecheck, tests, boundaries, pack:check, release)
  belong here. Do not add production facts to this repo's docs — keep only
  generic references.
- The archive routine (sync → archive → commit → push) runs per repository.

## Layout

```
packages/core       @widgentic/core   contract, adapters, mapper, catalog, theming, templates, actions, reactive, shared
packages/designer   @widgentic/designer   widget/theme/schema/action designers, custom elements, src/browser.ts → single-file bundle
packages/webmcp     @widgentic/webmcp   BETA: the designers as WebMCP tools (document.modelContext) — descriptor factory, feature-detected registration, dispose; outside the linked release group
packages/mcp        @widgentic/mcp    output/ (tool-output convention), server/ (handlers, app template, actions, guarded fetch,
                                      server.ts = createWidgenticServer behind ./sdk), authoring/ (./authoring — the hostable write surface and the designers' preview frame),
                                      oauth/ (./oauth — the protected endpoint's metadata and challenge, and the authorization surface hosts sign in through),
                                      store/ (./store, ./store/sqlite, ./store/cosmos), secrets/ (./secrets, ./secrets/keyvault),
                                      host/ (./host — the runtime-neutral bundle for embedded engines; scripts/bundle-host.mjs)
dotnet/              Widgentic.Mcp (NuGet, BETA, render-only): the ./host bundle on ClearScript V8 + WithWidgentic on the C# MCP SDK;
                     tests/ (conformance corpus, protocol, engine), samples/Widgentic.Sample.Stdio; outside Changesets
examples/mcp-server  stdio server with compiled-in widgets (`npm run mcp`); also the test-fixture package @widgentic-examples/mcp-server/widgets
examples/designer    designer demo host (`npm run designer`; /standalone.html uses the published browser bundle)
examples/docker      self-hosted deployment: authoring app (which also signs hosts in) + MCP endpoint (/mcp protected, /mcp/public open) over one SQLite volume (docker compose)
plugins/widgentic/   the Claude plugin: the hosted connector and nothing else (a closed file list); .claude-plugin/marketplace.json at the root lists it, so people add `widgentic/widgentic`
examples/shared      wiring the example hosts import (designer mount discipline, authoring client, preview-theme merge)
tools/               claude-marketplace.test.ts (any plugin edit needs a higher version), boundaries.test.ts, exports.test.ts (snapshots of all 21 entries), pack-check.mjs, docs-generate.ts,
                     conformance-generate.ts (the host corpus + the .NET sample's seed, from examples/docker/seed), verify-host-pin.mjs (NuGet release gate)
openspec/            specs/ (current behavior per capability), changes/ (active), changes/archive/ (full history)
```

Every package entry is a subpath in its `package.json` `exports` (types +
default → `dist`). Development never builds: the root `tsconfig` `paths` and
the vitest alias resolve `@widgentic/*` to package SOURCES; `tsx` honors the
same paths. Tests live next to their modules in `__tests__/`; `*.test-d.ts`
type suites run in the default gate.

## Commands

```sh
npm run typecheck      # tsc --noEmit --noUnusedLocals --noUnusedParameters (whole workspace)
npm test               # vitest: projects core / designer / mcp / examples / tools (run one: npx vitest run --project core)
./node_modules/.bin/vitest run <path>   # the rtk shell hook rewrites `npx`; call binaries directly
npm run build          # core → designer (+ browser bundle) → mcp, in that order (dist resolves siblings via workspace links)
npm run pack:check     # dist-only tarballs, publint --strict, are-the-types-wrong (esm-only)
npm run mcp            # stdio example server;  npm run designer → http://localhost:8082
npm run changeset      # every user-visible package change ships with one
npm run conformance:generate   # after any change to handler output: rewrites the host corpus (npm test fails while it is stale)
cd dotnet && dotnet test --solution Widgentic.slnx -c Release   # needs `npm run build` first (it embeds the built bundle)
openspec validate --strict <change> ; openspec validate --specs
```

Gate before any commit: typecheck, `npm test`, `npm run build`, `npm run
pack:check`, `openspec validate` — all green; plus `dotnet test` when `dotnet/`,
`packages/mcp/src/host` or anything the host bundle renders changed.

## Boundaries (enforced by `tools/boundaries.test.ts` — do not weaken it)

- Dependency direction: core → nothing; designer → core; webmcp → core, designer; mcp → core; examples →
  packages only. Cross-package imports use the package specifier (root or a
  DECLARED `exports` entry); intra-package imports are relative; no deep paths
  into another package.
- `@widgentic/core`, `@widgentic/designer` and `@widgentic/webmcp` are browser-safe: no `node:`,
  `Buffer`, `process`. `@widgentic/mcp` requires Node ≥ 22 — except its `./host` bundle, whose
  static import graph must stay free of `node:`, `Buffer`, `process` and `require` at ANY depth
  (it runs on bare ECMAScript + `Intl`; `URL` comes from an injected shim, never a global).
- `dotnet/` reaches into `packages/` only for the built `./host` bundle and the conformance corpus.
- Zero runtime dependencies. In mcp the MCP SDK and `@modelcontextprotocol/ext-apps`
  are OPTIONAL peers used only by `packages/mcp/src/server/server.ts`
  (the `./sdk` entry); the Azure clients are optional peers used only by
  `./store/cosmos` and `./secrets/keyvault`. The base `@widgentic/mcp` entry
  must stay importable with none of them installed.
- Package tests may import `@widgentic-examples/mcp-server/widgets` and the
  widgentic packages listed in their own manifest's devDependencies (mcp →
  designer for the authoring-guide test); package SOURCES may not.
- `tools/exports.test.ts` snapshots every entry's export names: surface changes
  are a reviewed diff, never accidental.

## Engineering conventions

- TypeScript strict with `exactOptionalPropertyTypes` and
  `noUncheckedIndexedAccess`; unused locals/params fail typecheck. Narrow once
  instead of `!`; no `as never`, no `includes(x as T)` (use `.some`); optional
  props written as `...(x === undefined ? {} : { x })`; `errorMessage(error)`
  rather than `(error as Error).message`; `isPlainObject` from
  `packages/core/src/shared/plain-object.ts` (public core export) — `clone` and
  `errorMessage` are copied per package on purpose.
- Comments are short "why" notes. No history, no "observed live…" anecdotes,
  no restating the code; module headers must describe current behavior.
- Every spec scenario has a test; tests assert rendered CONTENT, not just
  chrome classes; CSS guarantees need computed-value tests (text regexes over
  stylesheets have passed through regressions). Bridge behavior is tested
  through the `bootTemplate()` harness in `packages/mcp/src/server/__tests__`.
- Exact-pinned devDependencies; evaluate libraries for inspiration, build
  in-house, name the fallback.
- "Derived, never restated": the authoring guide, tool descriptions and
  designer texts derive from the exported constants (`definitions.ts`,
  `TOKEN_SPECS`, validators); steering lives where agents read it — in tool
  descriptions and descriptors, not in docs.
- Refuse at the door: invalid entries are rejected on write with a structured
  code, re-validated on read and skipped with a diagnostic; built-in kinds and
  `light`/`dark` are reserved; nothing is ever "saved but vanished".
- Forward compatibility: renderers ignore unknown fields; unknown top-level
  payload fields are preserved.
- Any persisted-shape change ships with a normalization seam AND an old-shape
  regression test before it deploys — live Cosmos documents never migrate
  themselves.
- Docs travel with the change: README capability rows/tool lists and a dated
  `TESTING.md` verification-log entry per milestone; design docs are revised
  when reality contradicts them.

## Product invariants (decided; do not undo without a spec change)

- Payload contract `{ kind, data, hints?, meta? }`; `wg-*` classes; `--wg-*`
  tokens (32, each typed and documented in `TOKEN_SPECS`; `x-*` customs);
  `format` selects transport, never content.
- Templates are DATA: no expressions; data SELECTS, the author supplies every
  literal (attr `map`/`prefix`, `fieldFormat`, link prefixes). Denylist tag
  policy (`FORBIDDEN_TAGS`), `on*`/`srcdoc` attributes rejected, URL schemes
  allowlisted, `data:` only on `img src`, node budget bounds interpretation.
- There is NO agent write path: agents learn through tools and draft import
  JSON; people import/save through the designer. API keys are read-only by
  default because they travel into prompt-injectable hosts; `execute` is an
  opt-in scope fixed at key creation.
- Actions: `prompt` proposes (composer prefill, never triggers), `http` runs
  server-side through the guarded fetch (public https, no redirects, 8 s,
  256 KiB, JSON only, declared args only, author-fixed query/headers win);
  the iframe makes no requests of its own (the browser loads only images, the
  person's stylesheets and their fonts on declared domains); bindings resolve from the store,
  never from the request; secrets are referenced by name, injected only at
  execution, never displayed, always redacted.
- Per-request composition, no caches (cross-tenant leaks); stores validate on
  write and read. A credential that resolves to nobody never reaches a
  principal's catalog: a PROTECTED endpoint answers `401` with a sign-in
  challenge, and the PUBLIC endpoint (`/mcp/public` in our hosts) reads no
  credential and serves the built-in catalog, never an error.
- Hosts sign in through `@widgentic/mcp/oauth`: the host says who is signed
  in, the person selects or creates the API key the application is bound to,
  and the grant lives exactly as long as that key. Tokens are digests, token
  resolution is one read (the MCP service stays read-only), and nothing an
  unauthenticated visitor does is stored (client ids, the consent form and
  anonymous codes are sealed, not saved). Anyone can register a client, so
  the surface never sends a browser to a client's address before a person
  has acted on a page: a refused authorize request is an error page with a
  link, not a redirect.
- Server assembly lives behind `@widgentic/mcp/sdk`; store and secrets are
  subpaths of `@widgentic/mcp`.
- Exactly two repositories: this public one holds every package, every
  language host (`dotnet/`), the Claude plugin and the examples; the private `widgentic/apps`
  holds our deployments. Never a repository per package or per language.
- Other languages EMBED the `./host` bundle; they never port the engine. Behavior
  a host needs is specified in `mcp-server`, released in `@widgentic/mcp`, and
  adopted by bumping the host's pin.

## Development loop

1. Spec-first with OpenSpec, driven by the slash commands: `/opsx:propose`
   (planning only) → `/opsx:apply` → `/opsx:verify` → `/opsx:archive`. Each
   iteration is deployed (from the apps repo) as a new `vNN` for live testing.
2. Live findings — from a second agent session, claude.ai, VS Code Copilot,
   Claude Desktop, or the user's screenshots — are routed INTO the in-flight
   change first (delta requirement + regression test), then implemented; a
   deliberate behavior gets a descriptor/doc update; bigger items are queued
   in the change's design risks with rationale and added to `BACKLOG.md`. Deviations discovered during
   apply are recorded as design decisions, never absorbed silently.
3. Verification standard: read SERVED bytes (download to a file, then grep —
   piped `curl | grep` is unreliable here), confirm the new revision carries
   traffic, and retest MCP Apps templates in a FRESH conversation (hosts cache
   `ui://` per chat). Reproduce every CRITICAL before reporting it.
4. Work on a branch from an up-to-date `main` named `feature/<change>`,
   `bug/<name>` or `hotfix/<name>`; `main` is protected and changes land
   through a PR with green `verify` and `docs`. Commit/push at archive (one
   commit per change) or when the user says "commit and push for now";
   short imperative subject, a paragraph of what and why. Production must
   match `main` after every deploy.
5. Closing routine the user expects: everything green → review README /
   TESTING.md for scope → `/opsx:verify` → `/opsx:archive`.

## Release

Changesets with a LINKED group (core, designer, mcp): packages released in
the same run take the same version, but a package with no changeset is NOT
bumped — linked is not `fixed`. `@widgentic/webmcp` (beta) is OUTSIDE the
group: it versions alone from 0.1.0 and rides on its declared ranges. The 0.2.0 release of `designer` left core
and mcp at 0.1.0. Compatibility rides on the DECLARED RANGES, not on matching
numbers: designer and mcp both depend on core, so core can never ship alone;
only the leaves drift. A version-packages commit may touch a manifest without
releasing it (a devDependency range is rewritten in place) — that diff is not
a pending release. Private workspaces are never versioned. `release.yml` on `main`: opens/updates the
"Version Packages" PR; on merge publishes when the repository VARIABLE
`NPM_PUBLISH` is `true` (npm ≥ 11.5, OIDC trusted publishing, provenance);
otherwise it runs `pack:check`. After a publish, bump the range in
`widgentic/apps` and deploy from there.

`Widgentic.Mcp` (NuGet) is outside Changesets: its version is in
`dotnet/src/Widgentic.Mcp/Widgentic.Mcp.csproj`, its `CHANGELOG.md` is
hand-written, and `WidgenticMcpVersion` in `dotnet/Directory.Build.props` pins
the `@widgentic/mcp` release whose bundle it embeds. Its major.minor ALWAYS
equals the pin's (`Widgentic.Mcp` X.Y.* runs `@widgentic/mcp` X.Y.*; the build
fails otherwise); the patch is free for .NET-only fixes. `release-dotnet.yml`
packs on every run but publishes only from `main`, in the GitHub environment
`nuget` (which the nuget.org trusted-publishing policy names), when
`NUGET_PUBLISH` is `true` and the version is new, and only if
`tools/verify-host-pin.mjs` finds the embedded bundle byte-identical to the
pinned registry tarball's. So: release `@widgentic/mcp` first, then bump the pin
and the NuGet version in one commit.

## Working with the user

- Give the conclusion first; ask only for owner decisions (licensing, names,
  scope cuts, account/settings actions) and mark them `[USER]` with exact
  click paths or commands; make routine calls yourself and record assumptions
  in the artifacts.
- The user reports findings as numbered lists, pasted panel text and
  screenshots and expects each item answered or routed; "the list is only a
  reference" — reorder by value and say why.
- Report honestly what is VISIBLE and verified; never claim "rendered" for a
  text result; never guess host behavior — probe it (a 5-line instrumented
  deploy is cheap and decisive).
- Never print secrets (values, tokens, connection strings, raw keys) in any
  output, log, commit or transcript; values move by file or Key Vault
  reference only.

## Gotchas that cost real time

- Tooling on this VM: the rtk hook rewrites `npx` (use `./node_modules/.bin/…`),
  garbles `grep` output (use `sed -n`/python) and mangles `case … ;;`; quote
  heredocs; `pkill -f` matches the shell's own line — kill explicit PIDs;
  chained `sleep` is blocked (use `until` loops or background jobs); scratch
  files vanish between days — durable recipes live in the repo.
- TypeScript: function declarations lose closure narrowing (arrow consts keep
  it); a type LITERAL stays comparable with `Record<string, unknown>` where an
  interface does not; TS 7 needs explicit `rootDir`; an index signature on an
  all-optional type disables weak-type detection.
- Bridge/template: it is an inline JS string — backticks inside it terminate
  the TS template, and `\uXXXX` needs a double backslash or the served HTML
  carries a raw control byte that kills the script (jsdom won't notice; only a
  real browser rig does). Anchors must never navigate the sandboxed frame
  (capture-phase `ui/open-link`).
- MCP Apps hosts: claude.ai advertises `message` but all three hosts honor
  `ui/message`, so never gate prompt actions on the flag; `serverTools` is the
  reliable gate; app-side `tools/list` is -32601 everywhere; partial tool
  input is size-gated by the host; claude.ai mounts a fresh iframe per render;
  the sandbox CSP blocks external images (hence server-side inlining).
- MCP hosts signing in: claude.ai probes the URL when a connector is added
  and preselects the sign-in mode from the `401`; by default it presents a
  client metadata document (`https://claude.ai/oauth/mcp-oauth-client-metadata`,
  redirect `https://claude.ai/api/mcp/auth_callback`) and never calls
  registration; it sends `resource` on authorize and token requests and asks
  for every scope in `scopes_supported`. A revoked grant shows "Reconnect" and
  widgets in existing chats stop rendering until then. ChatGPT desktop
  (`codex-mcp-client`) also presents a metadata document
  (`https://chatgpt.com/oauth/codex/client.json`) with a loopback redirect on
  a fresh port; after a revoked grant it gets `401` but does NOT prompt — the
  model answers from other knowledge, which can read like the built-in
  catalog. Check the server log before believing a host "fell back". VS Code
  (`https://vscode.dev/oauth/client-metadata.json`, redirect
  `http://127.0.0.1:33418/`) signs in on first use and prompts again after a
  revoked grant. No host of the three calls dynamic registration.
- CSS: an author `display` rule defeats `[hidden]`; `var()` fallbacks fire
  only when the property is UNSET (defining `:root` defaults severed
  `surface → bg`; fallbacks resolve at theme-application time); headless
  Chrome at scale 2 paints `var()` backgrounds wrong — sample pixels at scale 1.
- npm/Node: `net.BlockList` checks IPv4 against mapped-IPv6 rules (a
  `::ffff:0:0/96` rule blocks every IPv4 — embedded addresses are re-checked
  instead); a per-request limiter limits nothing — build it once; `npm pack
  --json -w` returns an object keyed by package; a fresh publish can 404 on the
  registry document for minutes while search lists it; provenance binds
  `repository.url` to the publishing repo.
- MCP TS SDK 2.x:
  - A server connected directly to a transport, and `InMemoryTransport`, speak the 2025 era only. Serve through `createMcpHandler`/`serveStdio`, and test 2026-07-28 in process by giving `StreamableHTTPClientTransport` a `fetch` that calls `handler.fetch`, with a client pinned via `versionNegotiation: { mode: { pin: "2026-07-28" } }`.
  - On 2026-07-28 `getClientCapabilities()` is undefined. The request's envelope is `ctx.mcpReq.envelope`, but the declaration bundle types `RequestMetaEnvelope` as `{}`, so read `CLIENT_CAPABILITIES_META_KEY` through `isPlainObject`.
  - The stateless legacy fallback answers 2025-era requests with SSE, and has no JSON option.
  - `mint` keeps `@modelcontextprotocol/sdk` 1.x installed, so a stale 1.x import still typechecks. The boundary check refuses it.
- .NET: xunit.v3 4.x on the .NET 10 SDK only runs under Microsoft.Testing.Platform,
  opted in by `dotnet/global.json` — so `dotnet test` must run from `dotnet/`
  (`--solution Widgentic.slnx`), or the SDK falls back to VSTest and errors. The C#
  SDK's MCP Apps API is experimental (`MCPEXP003`, suppressed per project);
  `McpApps.SetResourceUi` writes only the resource-TEMPLATE view (pass `Meta`
  through the create options instead) and `SetAppUi` omits the legacy
  `ui/resourceUri` key the TS helper writes. C# SDK 2.2 serves HTTP STATELESS by
  default (MCP 2026-07-28): clients send their capabilities in every request's
  `_meta["io.modelcontextprotocol/clientCapabilities"]` and `McpServer.ClientCapabilities`
  stays null. Read the request's capabilities (`MetaKeys.ClientCapabilities`), and use
  `SessionMode = StatefulForInitializeClients` so initialize-based clients keep a session. Python `write_text` on Windows writes
  CRLF — edit with bytes or the editor tools.
- OAuth pages: a `form-action` CSP directive is applied by browsers to the
  redirect a form post answers with, so the consent page must not carry one —
  the flow returns to the host by exactly that redirect. happy-dom's `fetch`
  enforces CORS: tests that call a local server belong in a `node` environment.
  Token and code records share the Cosmos `keys` container, so every key
  query excludes documents with a `type`.
- OpenSpec: a MODIFIED delta carries ALL original scenarios with their
  ORIGINAL titles (renames read as omissions); after big refactors cross-check
  other requirements in the same spec for stale passages.

## Where to look

- `openspec/specs/<capability>/spec.md` — current behavior; `openspec/changes/archive/` — every change with proposal, design decisions and tasks.
- `TESTING.md` — package testing, protocol smokes, host registration snippets, package-level verification log.
- `packages/*/README.md` — per-package install/usage.
- `BACKLOG.md` — unscheduled work in two parts, widgentic itself and pairing with other technologies, each entry with an ID, priority and origin. New items go there, not here.
