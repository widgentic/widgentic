## Context

See `proposal.md` for why. What shapes the approach:

- A marketplace lists plugins, not connectors. A connector reaches the "Add marketplace" dialog only inside a plugin, as an entry in the plugin's `.mcp.json`.
- The apps load different parts of a plugin. A remote MCP server with a fixed URL works in chat, Cowork and Claude Code. In chat, one whose URL refers to a user setting is ignored, so a key cannot be a prompt.
- The hosted endpoint answers `401` with a sign-in challenge, and widgentic.dev lets a person choose a key or continue without an account.
- A prototype with this layout was tried on 2026-12-30 with Claude Code 2.1.358 in an isolated configuration: both manifests pass `claude plugin validate --strict`, the plugin installs, and the connector reports "Needs authentication". The claude.ai dialog has not been tried.

## Goals / Non-Goals

**Goals:** adding widgentic by name; one source for the listing and the plugin; a plugin whose safety can be seen by listing its files.

**Non-Goals:** Anthropic's directory; a skill; marketplaces of other vendors (Codex, Copilot, Cursor); a plugin for the self-hosted example or the staging demo.

## Decisions

### D1 — The marketplace is this repository

`.claude-plugin/marketplace.json` sits at the root and the plugin in `plugins/widgentic/`. The repository is public, its name is what people type, and the two-repository rule holds. Claude Code's clone takes about 16 MB, once.

Alternative: a small `widgentic/claude-plugins` repository. A lighter clone, but a third repository for five files, and docs, listing and plugin would stop moving in one commit.

### D2 — A relative source

The entry's source is `./plugins/widgentic`. The listing and the plugin are then always the same commit, and the display name and description come from the plugin's manifest, so the entry repeats neither. Organization-synced marketplaces accept this form too.

Alternative: a `git-subdir` or `github` source with a pinned commit. It pins what a relative path already fixes, and every release would need a second commit.

### D3 — A connector only

The tool descriptions already carry the steering ("call this first", field order, themes), and every host reads them. A skill would restate them in a second place that updates only by plugin release. If evals show that Claude misses widgentic when it should use it, a skill is a later change with that evidence.

### D4 — `/mcp`, not `/mcp/public`, and one entry

`/mcp` serves everyone: signing in gives the account's catalog, and "Continue without an account" gives the built-ins. Two connectors in one plugin would show the same nine tools twice.

### D5 — The version is pinned, and a test holds it to the content

Claude Code compares version strings and keeps the installed copy when they match, so an edit without a bump reaches nobody. Omitting the version would follow the commit instead, but the directory warns when it is missing, and people see a hash. So the manifest states it, starting at `1.0.0`.

The test keeps a table of released versions and a SHA-256 over the plugin's files (sorted paths and bytes). A changed file under a known version fails with "raise the version in plugin.json and record it here". Line endings are normalized for text files so a Windows checkout agrees.

Alternative: compare with `origin/main` in CI. It needs history the test runner does not have, and passes locally when it should not.

### D6 — Our own test in the gate, Claude's validator by hand

`tools/claude-marketplace.test.ts` checks what our spec promises: the names, the one server and its exact address, the closed file list, no credential-shaped value, the version table, the README's facts, and that the names and address in the docs match the files. `claude plugin validate --strict` runs before the pull request and is recorded in `TESTING.md`. Putting Claude Code in `devDependencies` to run it in CI would add a large proprietary tool to check two JSON files.

### D7 — The icon is the brand's

The 512×512 PNG that widgentic.dev already serves, committed at `plugins/widgentic/.claude-plugin/icon.png`, where the validator looks for it. It is a copy because a plugin's files must be inside its folder.

### D8 — Testing before `main`

The dialog reads the default branch, so the listing cannot be tried there before the merge. Before it, the plugin folder is tried in claude.ai with **Add > Upload plugin** (a zip), and the marketplace in Claude Code from the branch (`widgentic/widgentic#feature/claude-marketplace`). After the promotion to `main`, the dialog itself is tried and the change is archived.

### Revisions during apply

- **The rules also run on broken copies.** The test applies the same rule function to temporary copies with one edit each (a second server, a header, an extra file, an edit without a bump and nine more), so each check is seen to fail.
- **One command in Claude Code.** The validator recommends `/plugin install widgentic --marketplace widgentic/widgentic`, which adds the marketplace and installs in one step (Claude Code 2.1.275 or later). The docs give that instead of two commands.
- **The plugin's icon shows only in Anthropic's directory.** claude.ai gives an uploaded plugin a generic icon. The file stays: the validator asks for it, and DIST-1 needs it.
- **What the README says about data** was read from the server's code: tool arguments are rendered in memory and not stored; image addresses in the data are fetched by the server; actions need the `execute` permission.

## Risks / Trade-offs

- **Everyone sees two rows in claude.ai** → connecting from the plugin adds the connector to the account under the server's name in `.mcp.json`, listed beside the plugin. An account that already has a connector with the same address keeps it, and the plugin reuses it and its sign-in (owner's checks, 2026-12-30). The docs say so, and say to keep both.
- **Whoever can change `main` changes what people install** → the plugin runs nothing on their machine and holds no secret, `main` is protected, and the closed file list turns a new kind of content into a spec change.
- **On Team and Enterprise plans a member cannot finish alone** → the docs say an Owner adds the connector first.
- **Claude Code shows text, not widgets** → the docs say so next to the command.
- **Marketplace names are per person** → someone with another marketplace named `widgentic` cannot add ours. Accepted; the name is our brand.
- **The formats belong to Anthropic** → the validator run at each plugin release shows a change; the files are two small JSON documents.

## Migration Plan

No migration. Land on `staging`, try the plugin as D8 describes, promote to `main`, try the dialog, archive. Rollback is a revert on `main`: people who installed it keep a connector that still works, and new people no longer see the listing.
