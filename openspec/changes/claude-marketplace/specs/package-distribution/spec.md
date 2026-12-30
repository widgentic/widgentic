## MODIFIED Requirements

### Requirement: Capabilities map to packages
Each capability specification SHALL name the distribution unit it ships in, and SHALL name exactly one: `widget-contract`, `data-adapters`, `widget-mapper`, `widget-catalog`, `widget-theming`, `template-widgets`, `widget-actions` and `reactive-rendering` to `@widgentic/core`; `widget-designer` to `@widgentic/designer`; `designer-webmcp` to `@widgentic/webmcp`; `mcp-widget-output`, `mcp-server`, `widget-store`, `widget-secrets`, `authoring-api` and `mcp-authorization` to `@widgentic/mcp`; `dotnet-host` to `Widgentic.Mcp` (NuGet); `widgentic-app` to the private apps. A capability MAY instead map to no published package — `package-distribution`, `docs-site`, `self-host-example` and `claude-marketplace` do — in which case it ships by being committed, deployed or built from this repository rather than published, and a change confined to it SHALL NOT cause a package release. A requirement that changes observable behavior SHALL ship in the distribution unit its capability names; when a capability that maps to no package needs a package change to work, that change SHALL be made as a requirement of the capability that owns it, released there, and consumed.

#### Scenario: A store requirement ships in mcp
- **WHEN** a `widget-store` requirement changes
- **THEN** the change SHALL be released in `@widgentic/mcp`, and no other package SHALL need a release for it beyond the linked version bump

#### Scenario: An unpublished capability triggers no release
- **WHEN** a change touches only a capability that maps to no published package
- **THEN** no changeset SHALL be required and no package version SHALL move

#### Scenario: An example's need becomes a package requirement
- **WHEN** `self-host-example` needs behavior that does not exist in the packages
- **THEN** that behavior SHALL be specified as a requirement of the capability that owns it and released from there, never added to the example as a private copy

#### Scenario: A webmcp requirement ships in webmcp
- **WHEN** a `designer-webmcp` requirement changes
- **THEN** the change SHALL be released in `@widgentic/webmcp` alone, and `@widgentic/designer` SHALL need no release for it

#### Scenario: The .NET host's bundle needs go through mcp
- **WHEN** a `dotnet-host` requirement needs behavior the host bundle does not have
- **THEN** that behavior SHALL be specified in `mcp-server`, released in `@widgentic/mcp`, and adopted by bumping the NuGet package's pin — never implemented in C# as a private copy

#### Scenario: An authorization requirement ships in mcp
- **WHEN** an `mcp-authorization` requirement changes
- **THEN** the change SHALL be released in `@widgentic/mcp`, and no other package SHALL need a release for it

#### Scenario: A marketplace change releases nothing
- **WHEN** a change touches only the Claude marketplace and its plugin
- **THEN** no changeset SHALL be required and no npm or NuGet package version SHALL move
