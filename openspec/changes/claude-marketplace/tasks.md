## 1. The marketplace and the plugin

- [x] 1.1 `.claude-plugin/marketplace.json`: name, description, owner, one entry with the relative source (D1, D2); no version in the entry.
- [x] 1.2 `plugins/widgentic/.claude-plugin/plugin.json`: name, display name, version `1.0.0`, description, author, homepage, repository, license, documentation and support addresses, icon.
- [x] 1.3 `plugins/widgentic/.mcp.json`: the one HTTP server at `https://mcp.widgentic.dev/mcp` (D3, D4).
- [x] 1.4 `plugins/widgentic/README.md` and `LICENSE`. The data section states only what the server's code does: check what a render, a preview and an action send, and what is stored or logged, before writing it.
- [x] 1.5 The 512×512 icon (D7).

## 2. The gate

- [x] 2.1 `tools/claude-marketplace.test.ts`: every scenario that files can prove (D6), including the version table (D5). Confirm each check fails when its rule is broken: a second server, a query on the address, an extra file, an edit without a bump, a name in the docs that is not the plugin's.
- [x] 2.2 `claude plugin validate --strict` on the repository root and on the plugin folder; install from the branch in an isolated configuration; the connector reports that it needs authentication.

## 3. Docs

- [x] 3.1 `docs/get-started/connect-a-host.mdx`: adding the marketplace in Claude's apps and in Claude Code, the Owner step on Team and Enterprise, text results in Claude Code, that Claude Code updates a third-party marketplace only when asked or when auto-update is turned on, and what to do with an existing custom connector.
- [x] 3.2 `README.md` ("Register with Claude Code" and the capability table), `CLAUDE.md` (layout, and the plugin in the two-repository rule), a `TESTING.md` verification-log entry.
- [x] 3.3 `BACKLOG.md`: the directory listing, with what it needs (a `title` on each tool, a privacy policy page in the apps repository, 3–5 screenshots, a submission from a paid plan).
- [x] 3.4 `npm run docs:check` green.

## 4. Ship

- [x] 4.1 Gates: typecheck, `npm test`, build, `pack:check`, `openspec validate --strict claude-marketplace`. No changeset.
- [x] 4.2 `[USER]` Before the merge: in claude.ai, **Plugins > Add > Upload plugin** with the zip of the plugin folder; connect it and render a widget. Note whether an existing custom connector for the same address shows twice.
- [ ] 4.3 PR to `staging`; then promote `staging` to `main`.
- [ ] 4.4 `[USER]` After the promotion: **Add > Add marketplace** with `widgentic/widgentic`, add the plugin, connect by signing in, render a widget; once more signed out of widgentic.dev, continuing without an account.
- [ ] 4.5 Record the results in `TESTING.md`, correct the docs if 4.2 or 4.4 showed something else, then archive.
