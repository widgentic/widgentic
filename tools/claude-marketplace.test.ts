/**
 * The Claude plugin marketplace this repository is (spec: claude-marketplace):
 * `.claude-plugin/marketplace.json` lists one plugin, `plugins/widgentic`,
 * which is the hosted connector and nothing else.
 *
 * The rules are one function over a root folder, so the tests can also run
 * them on broken copies: a check nobody has seen fail proves nothing.
 * `claude plugin validate --strict` checks the formats; it is run by hand.
 */
import { createHash } from "node:crypto";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const ROOT = resolve(import.meta.dirname, "..");
const MARKETPLACE = ".claude-plugin/marketplace.json";
const PLUGIN = "plugins/widgentic";
const DOCS = ["docs/get-started/connect-a-host.mdx", "README.md", `${PLUGIN}/README.md`];

const NAME = "widgentic";
const REPOSITORY = "widgentic/widgentic";
const ENDPOINT = "https://mcp.widgentic.dev/mcp";

/** Everything the plugin may contain. A new kind of file is a spec change. */
const FILES = [".claude-plugin/icon.png", ".claude-plugin/plugin.json", ".mcp.json", "LICENSE", "README.md"];
/** Manifest keys that describe. The ones left out add components: hooks, skills, commands, servers. */
const DESCRIPTIVE_KEYS = new Set([
  "name", "displayName", "version", "description", "author", "homepage", "repository", "license", "keywords",
  "icon", "documentationUrl", "supportUrl", "privacyPolicyUrl", "termsOfServiceUrl"
]);
const CREDENTIAL = /\bwg[a-z]_[A-Za-z0-9]|[?&]key=|x-api-key|\bbearer\b|\$\{/i;

/**
 * Every version of the plugin with the digest of its files, oldest first.
 * Claude Code replaces an installed copy only when the version changes, so an
 * edit needs a higher version in plugin.json and a new line here.
 */
const VERSIONS: readonly (readonly [version: string, digest: string])[] = [
  ["1.0.0", "89fcb6dcdedf4cfb8776c40e4f931cb647868d91d56cff1dd52e73d8dac72b68"]
];

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => join(entry.parentPath, entry.name).slice(dir.length + 1).split(sep).join("/"))
    .sort();
}

/** SHA-256 over sorted paths and contents; line endings normalized so every checkout agrees. */
function digest(dir: string): string {
  const hash = createHash("sha256");
  for (const file of filesUnder(dir)) {
    const bytes = readFileSync(join(dir, file));
    const content = file.endsWith(".png") ? bytes : Buffer.from(bytes.toString("utf8").replaceAll("\r\n", "\n"));
    hash.update(`${file}\0${content.length}\0`).update(content);
  }
  return hash.digest("hex");
}

function isHigher(a: string, b: string): boolean {
  return a.localeCompare(b, "en", { numeric: true }) > 0;
}

function problems(root: string, versions = VERSIONS): string[] {
  const found: string[] = [];
  const check = (ok: boolean, problem: string): void => {
    if (!ok) found.push(problem);
  };
  const read = (file: string): string => readFileSync(join(root, file), "utf8").replaceAll("\r\n", "\n");
  const json = (file: string): Record<string, unknown> => JSON.parse(read(file)) as Record<string, unknown>;
  const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

  const marketplace = json(MARKETPLACE);
  check(marketplace.name === NAME, `the marketplace is not named ${NAME}`);
  check(typeof marketplace.description === "string" && marketplace.description !== "", "the marketplace has no description");
  check(same(marketplace.owner, { name: NAME, url: "https://widgentic.dev" }), "the marketplace does not name its owner");
  // Exactly the name and the folder: a version or a component here would be a second source.
  check(same(marketplace.plugins, [{ name: NAME, source: `./${PLUGIN}` }]), "the marketplace lists something other than its one plugin");

  const files = filesUnder(join(root, PLUGIN));
  check(same(files, FILES), `the plugin's files are ${files.join(", ")}`);
  const manifest = json(`${PLUGIN}/.claude-plugin/plugin.json`);
  check(manifest.name === NAME, `the plugin is not named ${NAME}`);
  check(manifest.repository === `https://github.com/${REPOSITORY}`, "the plugin names another repository");
  for (const key of Object.keys(manifest)) check(DESCRIPTIVE_KEYS.has(key), `plugin.json declares ${key}`);
  check(
    same(json(`${PLUGIN}/.mcp.json`), { mcpServers: { [NAME]: { type: "http", url: ENDPOINT } } }),
    `.mcp.json is not exactly one HTTP server at ${ENDPOINT}`
  );
  for (const file of [MARKETPLACE, ...files.filter((f) => !f.endsWith(".png")).map((f) => `${PLUGIN}/${f}`)]) {
    check(!CREDENTIAL.test(read(file)), `${file} holds something shaped like a credential`);
  }

  versions.forEach(([version], i) => {
    const previous = versions[i - 1];
    check(previous === undefined || isHigher(version, previous[0]), `version ${version} is not higher than the one before it`);
  });
  const latest = versions.at(-1);
  const actual = digest(join(root, PLUGIN));
  check(
    latest !== undefined && manifest.version === latest[0] && actual === latest[1],
    `the plugin changed: raise the version in ${PLUGIN}/.claude-plugin/plugin.json and add ["<version>", "${actual}"] to VERSIONS`
  );

  // The names people type are the marketplace's and the plugin's own.
  for (const file of DOCS) {
    const text = read(file);
    check(text.includes(`\`${REPOSITORY}\``), `${file} does not name ${REPOSITORY}`);
    check(text.includes(`/plugin install ${NAME} --marketplace ${REPOSITORY}\n`), `${file} does not give the Claude Code command`);
  }
  const readme = read(`${PLUGIN}/README.md`);
  for (const fact of [new URL(ENDPOINT).host, "Sign in", "Continue without an account", "What data it sends", "`execute`", "Owner"]) {
    check(readme.includes(fact), `the plugin's README does not mention ${fact}`);
  }
  const connect = read("docs/get-started/connect-a-host.mdx");
  for (const fact of ["Add marketplace", "Team", "Enterprise", "Owner", "as text"]) {
    check(connect.includes(fact), `connect-a-host.mdx does not mention ${fact}`);
  }
  return found;
}

describe("the Claude marketplace", () => {
  it("lists one plugin that is the hosted connector and nothing else", () => {
    expect(problems(ROOT)).toEqual([]);
  });
});

describe("the rules refuse", () => {
  let copy = "";
  afterEach(() => rmSync(copy, { recursive: true, force: true }));

  /** A copy of the real files with one edit; the version table follows it unless told not to. */
  function broken(file: string, edit: (text: string) => string, recordVersion = true): string[] {
    copy = mkdtempSync(join(tmpdir(), "wg-marketplace-"));
    for (const path of [MARKETPLACE, PLUGIN, ...DOCS]) cpSync(join(ROOT, path), join(copy, path), { recursive: true });
    const target = join(copy, file);
    let before = "";
    try {
      before = readFileSync(target, "utf8");
    } catch {
      // A file the edit creates.
    }
    const after = edit(before);
    expect(after).not.toBe(before);
    writeFileSync(target, after);
    const [version] = VERSIONS.at(-1) ?? ["0.0.0"];
    return problems(copy, recordVersion ? [[version, digest(join(copy, PLUGIN))]] : VERSIONS);
  }
  const MCP = `${PLUGIN}/.mcp.json`;
  const MANIFEST = `${PLUGIN}/.claude-plugin/plugin.json`;

  it.each([
    ["a second server", MCP, (t: string) => t.replace('"mcpServers": {', '"mcpServers": { "other": { "type": "http", "url": "https://example.com/mcp" },'), /not exactly one HTTP server/],
    ["a local server", MCP, (t: string) => t.replace('"type": "http"', '"command": "node"'), /not exactly one HTTP server/],
    ["another address", MCP, (t: string) => t.replace("/mcp\"", "/mcp/public\""), /not exactly one HTTP server/],
    ["a key in the address", MCP, (t: string) => t.replace("/mcp\"", "/mcp?key=abc\""), /shaped like a credential/],
    ["a header", MCP, (t: string) => t.replace('"type": "http",', '"type": "http", "headers": { "X-Api-Key": "abc" },'), /shaped like a credential/],
    ["a prompt for a key", MANIFEST, (t: string) => t.replace('"license"', '"userConfig": { "key": { "type": "string" } }, "license"'), /declares userConfig/],
    ["a hook in the manifest", MANIFEST, (t: string) => t.replace('"license"', '"hooks": "./hooks.json", "license"'), /declares hooks/],
    ["an extra file", `${PLUGIN}/run.sh`, () => "echo hi\n", /files are .*run\.sh/],
    ["a renamed plugin", MANIFEST, (t: string) => t.replace('"name": "widgentic",\n  "displayName"', '"name": "widgets",\n  "displayName"'), /plugin is not named/],
    ["a version in the listing", MARKETPLACE, (t: string) => t.replace('"source"', '"version": "1.0.0", "source"'), /other than its one plugin/],
    ["a README that hides the data", `${PLUGIN}/README.md`, (t: string) => t.replace("What data it sends", "More"), /README does not mention What data/],
    ["another name in the docs", "docs/get-started/connect-a-host.mdx", (t: string) => t.replace("/plugin install widgentic ", "/plugin install widgets "), /does not give the Claude Code command/]
  ])("%s", (_what, file, edit, expected) => {
    expect(broken(file, edit).join("\n")).toMatch(expected);
  });

  it("an edit under an unchanged version, and says what to do", () => {
    const found = broken(`${PLUGIN}/README.md`, (t) => `${t}\nOne more line.\n`, false);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatch(/raise the version in plugins\/widgentic\/\.claude-plugin\/plugin\.json/);
  });

  it("a version that does not go up", () => {
    const actual = digest(join(ROOT, PLUGIN));
    expect(problems(ROOT, [["1.0.0", "old"], ["1.0.0", actual]])).toContain("version 1.0.0 is not higher than the one before it");
    expect(problems(ROOT, [["1.10.0", "old"], ["1.9.0", actual]])).toContain("version 1.9.0 is not higher than the one before it");
  });

  it("a checkout with Windows line endings is the same plugin", () => {
    expect(broken(`${PLUGIN}/README.md`, (t) => t.replaceAll("\n", "\r\n"), false)).not.toContainEqual(expect.stringMatching(/the plugin changed/));
  });
});
