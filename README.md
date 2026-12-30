# widgentic

**Widgets for agents.** widgentic is the UI layer for MCP skills, plugins, and agent tools that need to show structured data — JSON, CSV, or anything an agent assembles — as friendly, generic widgets (cards, tables, trees, custom).

It is the only UI an agent needs to render data from external services and APIs.

Documentation: [docs.widgentic.dev](https://docs.widgentic.dev) — for people who design widgets and for developers who embed the packages or run a server; its Reference pages are generated from the same validators the packages enforce.

## Why

Agents call tools and APIs that return structured data. Each tool today reinvents how to present that data in chat or canvas surfaces. widgentic provides one consistent, agent-friendly contract and a small set of generic widgets, so any MCP-aware host can render rich tool output without bespoke UI per tool.

## Capabilities

All capabilities are specified under `openspec/specs/` and implemented with zero runtime dependencies:

| Capability | Package entry | What it does |
|--|--|--|
| `widget-contract` | `@widgentic/core/contract` | The normalized payload `{ kind, data, hints?, meta? }` + `validateWidgetPayload` |
| `data-adapters` | `@widgentic/core/adapters` | `parseJson` / `parseCsv` with structured errors and opt-in type inference |
| `widget-mapper` | `@widgentic/core/mapper` | `inferKind` / `mapToWidget`: default widget selection from data shape |
| `widget-catalog` | `@widgentic/core/catalog` | Built-ins (`card`, `table`, `tree` — branches are native `details.wg-tree-branch` disclosures a visitor can open and close, with an optional per-node `icon` — and `group`, several widgets in one render with layout hints), registration API, pure `WidgetNode` render tree, `renderToHtml` + `mountNode`, image-aware card fields and table cells (avatars/thumbs/heroes via `hints.images`), `hints.fields` card field selection and order (an array, like a table's `hints.columns`, since object key order does not survive every host), `meta` chrome on card/table/tree, `hints.fieldFormat` display formatting (card + table, payload keeps typed values), `hints.labels` field and column labels (agents steered to Title Case), opt-in `hints.links` anchors behind the URL scheme guard, descriptor data schemas incl. ReDoS-bounded `pattern` |
| `mcp-widget-output` | `@widgentic/mcp` | The MCP convention: emit/extract widget payloads, capability negotiation — no SDK dependency |
| `reactive-rendering` | `@widgentic/core/reactive` | `mountWidget` handles with in-place DOM patching (identity-preserving updates) |
| `template-widgets` | `@widgentic/core/templates` | Serializable JSON template DSL (`bind`/`each`/`when`) with the value transforms `map`, `prefix` and `format` (closed vocabulary — number, currency and date, plus count, join, truncate and pluralize; render-time only) and Markdown text binds (`{ bind, markdown: true }`: a fixed subset whose parser, not the value, chooses tags) — the widget-designer runtime, safe for untrusted authors |
| `widget-theming` | `@widgentic/core/theming` | `--wg-*` token registry (colors, status, scale steps), author-defined `x-*` custom variables, named-theme registry, shared theme `styles` (`.wg-` classes every widget under the theme can use), a default theme per host mode (light/dark), and a widget's own themes per mode ahead of those defaults (`descriptor.themes`), a generated base stylesheet that **defines every registry token at `:root`** so custom widget styles can use bare `var(--wg-*)` safely, themes as validated JSON |
| `mcp-server` | `@widgentic/mcp` | The Widgentic MCP server: nine tools — `list_widgets`, `list_schemas`, `list_actions`, `list_themes`, `list_theme_tokens` and `get_authoring_guide` (discovery) + `render_widget` (validate → render → HTML + payload), and the app-only `execute_action` and `preview_widget` — as SDK-free definitions/handlers, plus the full server assembly behind `@widgentic/mcp/sdk` (MCP SDK as optional peers) |
| `widget-store` | `@widgentic/mcp/store` | Per-principal widgets, themes, and shared data schemas: a persistence-agnostic port (`resolvePrincipal`/`widgets`/`themes`/`schemas`), memory + file reference implementations, hashed constant-time keys, structural limits, and request-scoped `composeCatalog`/`composeThemes` — widgets may reference a shared schema by name (`dataSchemaRef`), resolved at composition so one `person` schema serves every person widget — plus one settings record per principal (`settings`/`putSettings`): `defaultThemes` per host mode and the `resourceDomains` its frames may load images from, read once per request with `readPrincipalSettings` and applied by `composeThemes` and `composeResourceDomains` |
| `widget-designer` | `@widgentic/designer` | Five embeddable designers (factories + opt-in custom elements, zero deps): the **widget** designer (template tree/JSON, full descriptor, styles and hints as tree-or-JSON, dataSchema, theme selection — tokens and shared styles — with a token reference), the standalone **theme** designer (tokens, custom variables, shared styles, named entries, previewing host-supplied widgets), the **schema** designer (shared data-schema entries), the **action** designer and the **settings** designer (default themes per host mode, resource domains) — all with live validation and an optional read-only mode |
| `designer-webmcp` | `@widgentic/webmcp` (beta) | The mounted designers as **WebMCP** tools (`document.modelContext`): fourteen `widgentic_*` tools a browser-side agent (ChatGPT Desktop's browser, Chrome/Edge in the origin trial) uses to read and edit the drafts the person is looking at, plus the authoring guide and a dry-run definition check so it drafts by the designer's rules — agents edit, people save (a host agent that can operate the page may click Save; the draft is visible first); feature-detected, a reported no-op without an agent-capable browser |
| `claude-marketplace` | [`plugins/widgentic`](plugins/widgentic) | This repository as a Claude plugin marketplace (`widgentic/widgentic`) with one plugin: the hosted connector and nothing else, signed in through widgentic.dev |
| `dotnet-host` | `Widgentic.Mcp` (NuGet, beta) | widgentic for **.NET** MCP servers: runs the `@widgentic/mcp/host` bundle (one self-contained module, ECMAScript + `Intl` only) on ClearScript V8 — output byte-identical to the Node server, checked against a shared conformance corpus — and wires it onto the C# MCP SDK with `WithWidgentic(...)`: selectable tools carrying the bundle's tool annotations, the MCP Apps template, preview pages, and `IWidgenticRenderer` so a server's own tools render widgets; default themes through `UseSettings`, CSP `ResourceDomains` plus the settings' section, and per-caller catalogs from an `IWidgenticCatalogSource` composed with the startup entries (`Merge` or `Replace`). Render-only for now |

## Packages

| package | contents | runs in |
|---|---|---|
| [`@widgentic/core`](packages/core) | contract, adapters, mapper, catalog, theming, templates, actions, reactive rendering | browser + Node |
| [`@widgentic/designer`](packages/designer) | widget / theme / schema / action / settings designers, custom elements, browser bundle | browser |
| [`@widgentic/webmcp`](packages/webmcp) | **beta** — the designers as WebMCP tools: descriptor factory, feature-detected registration, one `dispose()`; depends on core + designer | browser |
| [`@widgentic/mcp`](packages/mcp) | tool-output convention, handlers, app template, action execution, official-SDK assembly (`/sdk`), authoring surface (`/authoring`), store (`/store`, `/store/sqlite`, `/store/cosmos`), secrets (`/secrets`, `/secrets/keyvault`), runtime-neutral host bundle (`/host`) | Node ≥ 22 (`/host`: any engine with ECMAScript + `Intl`) |
| [`Widgentic.Mcp`](dotnet) (NuGet) | **beta, render-only** — the `/host` bundle on ClearScript V8 + `WithWidgentic` for the C# MCP SDK, `IWidgenticRenderer`, designer-JSON widgets, per-caller catalogs; a sample server (Streamable HTTP on `:3002` by default, with `merge-demo`/`replace-demo` principals, or stdio) | .NET 10 |
| `widgentic/apps` (private repository) | our MCP server and the widgentic.dev app, Azure infrastructure, runbook — consumes the published packages | — |
| `examples/*` | sample hosts: a stdio MCP server with compiled-in widgets, a designer host page, a self-hosted docker deployment (authoring app + MCP endpoint over SQLite), and the shared wiring they import | — |

The repository is an npm workspace: typecheck, tests and the runnable apps
resolve `@widgentic/*` to package sources (root `tsconfig` `paths`); `npm run
build` emits each package's `dist`, and `npm run pack:check` verifies the
tarballs. Releases go through Changesets with npm provenance.

## Architecture

```
External API / Agent data
        │
        ▼
  Data adapter (JSON | CSV | passthrough)      @widgentic/core/adapters
        │
        ▼
  Widget mapper ──► { kind, data, hints?, meta? } ◄── @widgentic/core/contract
        │
        ▼
  MCP widget output (tool ⇄ host convention)   @widgentic/mcp
        │
        ▼
  Widget catalog → card · table · tree · custom · registered/template kinds
        │
        ▼
  Reactive renderer (WidgetNode diff → DOM patch) + theming (--wg-* tokens)
```

## End to end

```ts
import { parseCsv } from "@widgentic/core/adapters";
import { mapToWidget } from "@widgentic/core/mapper";
import { toWidgetResult, extractWidgetPayload, hostSupportsWidgets } from "@widgentic/mcp";
import { createCatalog } from "@widgentic/core/catalog";
import { mountWidget } from "@widgentic/core/reactive";
import { injectBaseStyles, applyTheme, darkTheme } from "@widgentic/core/theming";

// Tool side: parse data, pick a widget, emit an MCP result.
const parsed = parseCsv(csvText);
const payload = mapToWidget({ data: parsed.ok ? parsed.records : [], meta: { title: "People" } });
const result = hostSupportsWidgets(clientCapabilities) ? toWidgetResult(payload) : /* text */ undefined;

// Host side: extract, mount, theme, and keep updating in place.
const catalog = createCatalog();
const extraction = extractWidgetPayload(result, { knownKinds: new Set(catalog.kinds()) });
if (extraction.found && extraction.ok) {
  injectBaseStyles(document);
  applyTheme(container, darkTheme);
  const mount = mountWidget(extraction.payload, container, { catalog });
  // later: mount.update(nextPayload) patches the DOM without losing state
}
```

Custom widgets come in two flavors:

```ts
// Code (trusted developers): a pure renderer function
catalog.register("badge", (payload) => ({ tag: "span", attrs: { class: "badge" }, children: [String(payload.data)] }));

// Data (untrusted authors / widget designers): a serializable template
import { registerTemplate } from "@widgentic/core/templates";
registerTemplate(catalog, "invoice", {
  tag: "div",
  children: [
    { tag: "h2", children: [{ bind: "$meta.title" }] },
    { each: "lines", template: { tag: "li", children: [{ bind: "item" }, ": ", { bind: "amount" }] } }
  ]
});
```

## Run the Widgentic MCP server

widgentic is itself an MCP server: any MCP client can discover the available widgets and ask widgentic to validate and render for it.

```bash
npm run mcp        # stdio server
# tools: list_widgets, list_schemas, list_actions, list_themes, list_theme_tokens, render_widget, get_authoring_guide, execute_action, preview_widget
```

- `get_authoring_guide` — the complete authoring contract for agents drafting custom widget/theme JSON: entry shapes, template DSL forms and safety rules, identifier rules, style/schema constraints, tokens, and limits — derived from the live validators. Agents draft; users import, validate, and save in the designer at [widgentic.dev](https://widgentic.dev) (registration over MCP deliberately does not exist).
- `list_schemas` — the user's saved shared data schemas (name, label, and the schema object), served per API key. Asked for a widget built on a saved schema, agents read the shape here and reference it by name (`descriptor.dataSchemaRef`) instead of copying it inline — the copy forks the moment the user edits the shared one.
- `list_actions` — the user's saved shared actions as their CONTRACT (name, label, kind, and for http the method and input/output schemas; a prompt's `binds`). The URL, headers and query stay on the server: a binding is `action: { "ref": "<name>" }` and needs none of them.
- `list_theme_tokens` — the theming vocabulary: every token with its type, documented use and light default, plus ready-made presets and the value rules. Call it before building a theme.
- `execute_action` — called by the WIDGET, not by agents (registered with `_meta.ui.visibility: ["app"]`, so Apps hosts hide it from the model): runs a bound http action server-side — the stored definition, the caller's `execute` scope, SSRF-guarded fetch, secrets injected by name, response validated — and returns the re-rendered widget.
- `preview_widget` — called by the app TEMPLATE, not by agents (app-only like `execute_action`): while a render's input streams, the frame asks it to render the partial payload of a stored widget it cannot build itself — through the caller's catalog, with the data-schema check skipped because required fields may not have arrived yet — and shows the result as an in-progress preview. For a built-in kind the frame builds the preview itself and asks only for the themed CSS, since the caller's default themes live on the server. It never inlines images, and the server rate-limits it per principal.
- `list_themes` — the server's registered themes (`name`, `label`, `description`, `tokens`, `styles`) plus `defaults`, the theme each host mode gets when a render names none and the widget names no theme of its own; pass any name as `render_widget`'s `theme` instead of composing tokens.
- `list_widgets` — returns every registered kind's descriptor: purpose, expected `data` shape, an example to imitate, and supported hints.
- `render_widget` — input `{ widget, data, hints?, meta?, format?, theme? }`; validates the id and payload, then returns the rendered HTML **plus** an embedded widgentic payload block (aware hosts mount it natively). Invalid input comes back as a structured, correctable error (`UNKNOWN_KIND`, `MISSING_FIELD`, ...). Misaimed hints (misspelled keys, targets matching no field/column, unsafe image sources) never fail a render — they come back as a compact `Hint notes:` tail on the text output plus `structuredContent.diagnostics`, so agents can self-correct on the next call. `theme` takes either a registered theme **name** or an inline token map — when the user names a saved theme, pass the NAME: their saved themes are the server-side source of truth and a reconstructed map drifts the moment they edit it. To show several widgets in ONE response, render the built-in `group` kind — `data.items` holds sub-widgets of mixed kinds (stored customs included, groups don't nest, 20 max) and hints pick the layout (`layout: stack|row|grid`, `gap: none|sm|md|lg`, `columns` 1-4).
- **Model-context slimming**: when the host is an MCP Apps host, the default-format result replaces the full-HTML text block with a one-line confirmation telling the model the visual is already displayed. The client's own capabilities decide: those a 2025-era session negotiated, or those a 2026-07-28 request carries in its `_meta`. `WIDGENTIC_ASSUME_UI=1` covers calls that reveal neither (stateless 2025-era HTTP). Explicit `format` requests are never slimmed.

### Serving per-principal catalogs

Give the assembly a store from `@widgentic/mcp/store` and an API key stops
being a shared password and starts identifying a principal: each request
resolves the key, composes a **fresh** catalog and theme registry for that
principal, and serves it. `createFileStore(dir)` is the reference
implementation:

```
<dir>/principals.json                     [{ id, scopes, keyDigest }]  # sha256 digests, never raw keys
<dir>/<principalId>/widgets/<kind>.json   { kind, template, descriptor }
<dir>/<principalId>/themes/<name>.json    { name, label?, tokens, styles? }
<dir>/<principalId>/schemas/<name>.json   { name, label?, description?, schema }
<dir>/<principalId>/actions/<name>.json   { name, label?, description?, definition }
<dir>/<principalId>/settings.json         { defaultThemes?: { light?, dark? }, resourceDomains?: string[] }
```

Guarantees worth knowing: entries are validated on write **and** on read (a
store is editable out of band), an invalid entry is skipped with a
diagnostic rather than failing the session, stored kinds may never shadow
built-ins, per-principal limits bound how much one tenant can load, and an
unknown key resolves to nobody — never to an error and never to someone
else's catalog; whether nobody means the built-in kinds or a sign-in
challenge is the host's edge to decide. With no store configured the server serves one catalog for
every caller (the library default: built-ins; the stdio example shows
compiling in your own widgets).

Registration is deliberately **not** an MCP tool: the key travels into
third-party hosts and prompt-injectable contexts, so writes belong to an
authenticated app session, not to a pasted credential.

`@widgentic/mcp/store/cosmos` is the Azure Cosmos DB adapter (`@azure/cosmos`
and `@azure/identity` are optional peers installed only by hosts importing
that entry): two containers, `data` partitioned by `/principalId` (a
principal's whole catalog is one single-partition query) and `keys`
partitioned by `/digest` (key resolution is a 1-RU point read), managed
identity under Cosmos RBAC so the serving identity can be granted the
read-only role. Secrets for http actions use `@widgentic/mcp/secrets`
(envelope encryption; `./secrets/keyvault` wraps data keys in Azure Key
Vault). How a deployment wires these together is the host's concern — ours
is the private `widgentic/apps` repository.

To run the whole thing yourself, [`examples/docker`](examples/docker/) is a
complete self-hosted deployment: one image, an authoring app and an MCP
endpoint over one SQLite file (`@widgentic/mcp/store/sqlite` — the Node
runtime's own SQLite, zero dependencies), the authoring surface mounted from
`@widgentic/mcp/authoring`, single-principal by default with multi-user via
a trusted auth-proxy header. `docker compose up` and mint a key.

### Add to Claude as a plugin

This repository is a Claude plugin marketplace with one plugin, the hosted
connector: no program, no skill, no key. In claude.ai or the Claude desktop app,
open **Plugins → Add → Add marketplace** and enter `widgentic/widgentic`. In
Claude Code:

```text
/plugin install widgentic --marketplace widgentic/widgentic
```

Then connect it and sign in at widgentic.dev, or continue without an account
for the built-in widgets. Details: [Connect a
host](https://docs.widgentic.dev/get-started/connect-a-host#claude-plugin).

### Register the sample server with Claude Code

```bash
claude mcp add widgentic -- npx tsx /path/to/widgentic/examples/mcp-server/main.ts
```

Confirm with `/mcp`, then just ask — *"list the available widgets"*, *"render an invoice widget for ..."*.

For Claude Desktop, add to `claude_desktop_config.json` (absolute paths — Desktop has no working directory):

```json
"widgentic": {
  "command": "npx",
  "args": ["tsx", "/path/to/widgentic/examples/mcp-server/main.ts"]
}
```

### Inline widgets in Apps-capable hosts

Hosts that support MCP Apps (claude.ai, Claude Desktop, ChatGPT and VS Code Copilot Chat among them) can display widgets
**inline in the conversation**. The server implements the official convention
(spec 2026-01-26, via `@modelcontextprotocol/ext-apps`): `render_widget`
declares its app template (`_meta.ui.resourceUri` → `ui://widgentic/app.html`,
`text/html;profile=mcp-app`), the host mounts it in a sandboxed iframe, and
every render streams into it as `structuredContent` (render tree + fragment +
CSS + payload); the template mounts the tree natively — DOM built from data,
successive results patched in place — with the HTML fragment as fallback.
For legacy embedded-resource hosts (mcp-ui lineage), `format: "app"` also
carries the self-contained styled page inline. Widget content stays script-free,
and its images are inlined server-side as `data:` URIs; past the per-render
inlining caps an image keeps its `https` URL, which a sandboxed frame shows
only when its domain is a declared resource domain — so those images are
inlined last. The widgentic payload block is always included for natively mounting
hosts, and a text fallback covers everyone else.

Register the server in Claude Desktop (`claude_desktop_config.json`, absolute
paths) and ask for a widget render — Apps-capable versions mount the page in
chat. Non-aware hosts (including Claude Code's terminal chat) receive the same
result as text; there, use `format: "page"` and open the document in a browser
instead.

Inline mounting is verified in the official **basic-host** reference,
**VS Code Copilot Chat** (all four built-in kinds plus a custom template widget, live host re-theming),
**claude.ai** and **ChatGPT** (web, mobile web and desktop — it implements the MCP Apps standard; `load`/http actions run, `prompt` actions are sent rather than prefilled);
Claude Code degrades gracefully to text. Host registration snippets live in
[TESTING.md](TESTING.md).

### Design a widget

`npm run designer` serves a demo host on `:8082` with the widget and theme designers
([examples/designer/](examples/designer/)):

- **Widget designer** — template (flat node tree or JSON), descriptor,
  styles and hints (each editable as a tree *or* JSON), and dataSchema,
  with widgentic's validators running on every edit and a live preview
  mounted through the real pipeline. A read-only **token reference** lists
  the effective preview tokens with color swatches, so styles can reach for
  `var(--wg-…)` by sight. It previews the draft and nothing else — there is
  deliberately no kind selector here. Import and Export are two independent
  sections (import first); export produces the exact `CustomWidget`
  JSON/TypeScript the server registers
  ([examples/mcp-server/widgets/](examples/mcp-server/widgets/)).
- **Theme designer** — a named theme entry (`{ name, label?, description?,
  tokens, styles? }`): every registry token with color swatches, plus
  author-defined `x-*` custom variables and shared styles (the widget
  designer's Styles panel), previewed against any catalog kind.

The two cooperate without either owning the other: themes flow into the
widget designer via `{ themes }`, and widgets flow into the theme designer
via `{ widgets }`, so a theme is judged against the widgets it will
actually dress (invalid definitions are skipped, never fatal).

The package also ships the schema, action and settings designers (the
settings designer's Default themes subsection picks the theme light and dark
hosts get when a render names none and the widget names none of its own, and its Resource domains subsection lists
the domains a person's frames may load images from directly); the self-hosted example
([examples/docker/](examples/docker/)) mounts all five.

```ts
import { createDesigner, createSchemaDesigner, createThemeDesigner } from "@widgentic/designer";

const designer = createDesigner(el, {
  themes,             // named entries offered as preview themes
  readOnly: false,    // true mounts every editing surface inert
  appearance: "auto", // designer chrome: auto | light | dark
  // chrome defaults to the widgentic palette (contrast-checked, both schemes);
  // pass your own values to override; chromeCss() paints your page to match
  initialWidget, initialTheme
});
// → { getDraft, getDiagnostics, loadWidget, checkWidget, loadTheme, setReadOnly, subscribe, dispose }

const themeDesigner = createThemeDesigner(el, { widgets, readOnly });
// → { getTheme, loadTheme, setReadOnly, subscribe, dispose }

const schemaDesigner = createSchemaDesigner(el, { readOnly });
// → { getSchema, loadSchema, setReadOnly, subscribe, dispose }
```

Widgets can share one data schema instead of duplicating it: pass the
host's schema entries as `createDesigner(el, { schemas })` and the Data
schema section offers **define inline** or **use shared** — shared mode
stores `descriptor.dataSchemaRef` (shown read-only in the draft; edited
in its own designer), and the server resolves the ref at composition so
one `person` schema serves the person card and the person table alike.

`readOnly` (or `setReadOnly(true)`) makes every editing surface inert —
visible, inoperable, de-emphasized — while the preview, its selectors, and
Export stay live: the mode restricts editing, not looking.

No framework, no deps, no network. The factories notify through
`handle.subscribe(listener)`; the opt-in custom elements
(`defineDesignerElement()` / `defineThemeDesignerElement()`) wrap that and
re-emit it as `widgentic-change` CustomEvents for hosts that prefer
events. Persistence is always the host's.

### Actions: interactive widgets

Widgets can carry **actions** — declared as data, never code. Two kinds:

- `prompt` proposes a message: the host puts the resolved text into the user's composer (claude.ai and VS Code Copilot both do this) and the user decides to send it. ChatGPT instead sends it — after a send-or-cancel dialog on desktop, automatically on the web when the connector is set to "allow all" — so on ChatGPT the text IS the message.
- `http` calls an author-declared URL **server-side**: `method`, a fixed `https` `url`, an `input` schema (GET → query parameters, POST → JSON body) and an `output` schema the response must satisfy. Optional `headers`/`query` values may reference the user's secrets by name (`{ "secret": "weather-token" }`).

Bind an action to a button or link with `action` (mutually exclusive with `href`) — either a shared action by name (`{ "ref": "refresh" }`) or inline (`{ "definition": { … } }`) — plus an `input` mapping (field ← data path or `{ "const": … }`, resolved at render time in the element's scope with `$root`, `$parent`, `$index` available) and an `output` mode (`merge` default, `replace`, or `patch` at a path). A widget-level `load` (http GET only) runs once when the widget first renders. See `examples/mcp-server/widgets/weather.ts` for the reference pattern.

Bound widgets keep working inside a `group` render (each item's descriptors name their own kind and position, so a refresh re-renders the whole group with that item updated), and every render's text ends with an `Action notes:` tail so the agent knows what the buttons do and why any are disabled — the agent never calls `execute_action` itself.

Execution is gated three ways: the host must proxy app tool calls (`serverTools`), the key must carry the `execute` scope (opt-in at creation), and the definition must come from the principal's own store — a request can only name a binding, never supply a URL. After every http action the widget updates the model's context with its new payload, so the agent and the visual never disagree. Secrets are envelope-encrypted (per-secret AES-256-GCM data keys wrapped by a Key Vault key) and are written-only in the app.

### Testing without Claude

- **MCP Inspector** (interactive UI): `npx @modelcontextprotocol/inspector npx tsx examples/mcp-server/main.ts`
- **Raw stdio**: pipe newline-delimited JSON-RPC (`initialize` → `notifications/initialized` → `tools/list` → `tools/call`) into `npm run mcp`.
- **In-process**: the SDK interop suite (`packages/mcp/src/server/__tests__/sdk-interop.test.ts`) runs client and server over an in-memory transport on every `npm test`.

## Status

All specified capabilities are implemented and tested: `npm test` runs 1,800+
unit, type, DOM and MCP Apps interop tests across the four npm packages, the
boundary and export-snapshot checks, and the examples; the type suites run in
the default gate, and `dotnet test` runs 200+ tests over `Widgentic.Mcp`. The npm packages
have zero runtime dependencies — the MCP SDK and the Azure clients are optional
peers of `@widgentic/mcp`, installed only by hosts importing the entries that
need them — and are published to npm as `@widgentic/core`,
`@widgentic/designer`, `@widgentic/webmcp` and `@widgentic/mcp` with
provenance; `Widgentic.Mcp` is published to NuGet.

Development is spec-first via OpenSpec: `openspec/specs/` holds the current
behavior of every capability and `openspec/changes/archive/` the full change
history. Our own hosts — the MCP server behind `mcp.widgentic.dev` and the
widgentic.dev authoring app — live in the private `widgentic/apps` repository
and consume these packages like any other host. The documentation site
(`docs/`, served at `docs.widgentic.dev` by Mintlify) is part of this
repository: `npm run docs:generate` derives its Reference pages from the
packages and `npm run docs:check` gates it in CI.

