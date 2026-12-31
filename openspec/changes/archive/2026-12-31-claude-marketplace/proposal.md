## Why

Connecting Claude to widgentic today means knowing the endpoint and typing it into a custom-connector form. Claude's apps have an "Add marketplace" dialog that takes a GitHub `owner/repo`, and since hosts sign in through widgentic.dev the endpoint needs no key in its configuration. So this repository can offer widgentic as something a person adds by name.

## What Changes

- This repository becomes a Claude plugin marketplace: `.claude-plugin/marketplace.json` at the root, named `widgentic`. A person adds it as `widgentic/widgentic` in claude.ai, the Claude desktop app or Claude Code.
- It lists one plugin, `widgentic`, in `plugins/widgentic/`. The plugin is the hosted connector (`https://mcp.widgentic.dev/mcp`) and nothing else: no key, no skill, no hook, no local program.
- The plugin has a README that says what it does, how to connect and what data it sends, plus an icon and a license.
- A test in `tools/` holds the files to the spec and refuses a changed plugin under an unchanged version.
- Docs: "Connect a host" and the README show how to add the marketplace in Claude's apps and in Claude Code.
- `BACKLOG.md` gains the follow-up this change leaves out: a listing in Anthropic's own directory.

## Capabilities

### New Capabilities

- `claude-marketplace`: this repository as a Claude plugin marketplace, what its one plugin contains and must never contain, how its versions move, and what a person is told before connecting.

### Modified Capabilities

- `package-distribution`: "Capabilities map to packages" names `claude-marketplace` among the capabilities that map to no published package.

## Impact

- **Files**: `.claude-plugin/marketplace.json`, `plugins/widgentic/`, `tools/claude-marketplace.test.ts`, `docs/get-started/connect-a-host.mdx`, `README.md`, `CLAUDE.md` (layout), `BACKLOG.md`, `TESTING.md`.
- **Packages**: none. No changeset, no npm or NuGet release.
- **Server and apps repository**: none. The plugin uses the sign-in that is already in production.
- **Going live**: when the files reach `main`, because the apps read the default branch.
- **Out of scope**: Anthropic's directory. It needs a `title` on every tool, a privacy policy page, screenshots and a submission from a paid Claude plan.
