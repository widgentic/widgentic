# claude-marketplace Specification

## Purpose
Lets a person add widgentic to Claude by naming this repository instead of configuring an endpoint: a plugin marketplace whose one plugin is the hosted connector, safe to install because it runs nothing and carries no credential.

## Requirements

### Requirement: The repository is a Claude plugin marketplace
The repository SHALL be a Claude plugin marketplace that a person adds as `widgentic/widgentic`. The marketplace SHALL be named `widgentic`, SHALL name its owner, SHALL describe itself, and SHALL list exactly one plugin, `widgentic`, whose files are in this repository, so that the listing and the plugin always come from the same commit. The marketplace and plugin names are permanent: people install the plugin by them.

#### Scenario: Adding the marketplace offers the plugin
- **WHEN** a person adds `widgentic/widgentic` as a marketplace in Claude's apps or in Claude Code
- **THEN** the marketplace SHALL be added under the name `widgentic`, and the `widgentic` plugin SHALL be offered with its display name and description

#### Scenario: The listing resolves inside the repository
- **WHEN** the marketplace file is inspected
- **THEN** its one entry SHALL point to a folder of this repository that holds a plugin manifest of the same name

#### Scenario: The files are valid for Claude
- **WHEN** Claude Code's own validator checks the marketplace and the plugin with warnings treated as errors
- **THEN** both SHALL pass

### Requirement: The plugin is the hosted connector and nothing else
The plugin SHALL declare exactly one MCP server, remote, at the hosted endpoint `https://mcp.widgentic.dev/mcp`. It SHALL contain nothing that runs on a person's machine and nothing that instructs the model: no local server, hook, script, executable, agent, command or skill. How to use the tools SHALL stay where every host reads it, in the server's own tool descriptions.

#### Scenario: One remote server
- **WHEN** the plugin's MCP configuration is inspected
- **THEN** it SHALL hold one server, over HTTP, whose address is exactly the hosted endpoint

#### Scenario: Nothing runs locally
- **WHEN** the plugin's files are listed
- **THEN** they SHALL be its manifest, its MCP configuration, its README, its license and its icon, and nothing else

#### Scenario: A new tool needs no plugin release
- **WHEN** the hosted server adds or changes a tool
- **THEN** a person with the plugin SHALL get it with no change to the plugin

### Requirement: The plugin carries no credential
No file of the plugin or the marketplace SHALL contain a key, a token, a header or a placeholder for one, and the endpoint's address SHALL carry no query. What the connector may do SHALL be decided when the person signs in at widgentic.dev and chooses an API key, or continues without an account and gets the built-in widgets only.

#### Scenario: Installing asks for nothing secret
- **WHEN** a person installs the plugin
- **THEN** they SHALL be asked for no key, and the connector SHALL report that it needs sign-in until they connect it

#### Scenario: Signing in decides the catalog
- **WHEN** the person connects the plugin's connector, signs in and chooses an API key
- **THEN** Claude SHALL list that account's widgets with that key's permissions

#### Scenario: An anonymous connection still works
- **WHEN** a person who is signed out of widgentic.dev connects and continues without an account
- **THEN** Claude SHALL list the built-in widgets only

### Requirement: A changed plugin has a new version
The plugin SHALL state its version in its manifest and nowhere else, because Claude Code replaces an installed copy only when that version changes. Any change to the plugin's files SHALL come with a higher version. The plugin's version SHALL move independently of the npm and NuGet packages.

#### Scenario: A forgotten version bump fails the gate
- **WHEN** a file of the plugin changes and its version does not
- **THEN** the repository's test gate SHALL fail and say that the version must be raised

#### Scenario: The version has one source
- **WHEN** the marketplace entry is inspected
- **THEN** it SHALL state no version

### Requirement: A person knows what they are connecting
The plugin's README SHALL say what the plugin adds, how to connect it, that an account is optional and what one gives, and what data leaves the conversation and where it goes. The documentation SHALL say how to add the marketplace in Claude's apps and in Claude Code, that on a Team or Enterprise plan an Owner adds the connector for the organization, and that Claude Code shows widget results as text.

#### Scenario: The README answers the questions before connecting
- **WHEN** the plugin's README is read
- **THEN** it SHALL name the endpoint's host, the sign-in, the anonymous choice, and the data the tools send

#### Scenario: The documentation gives both paths
- **WHEN** the "Connect a host" page is read
- **THEN** it SHALL give the repository name for the "Add marketplace" dialog and the commands for Claude Code, and the names in them SHALL be the marketplace's and the plugin's own
