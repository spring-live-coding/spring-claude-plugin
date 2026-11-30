# Changelog

## [0.1.3] - 2026-11-30

- The 0.1.2 entry below no longer names the icon's file. The directory review read the file name in that line as
  code that runs the image and refused the version.

## [0.1.2] - 2026-11-30

- New plugin icon: the Spring mark in ink on a transparent background, 512×512, in
  place of the 256×256 mark on white. It sits directly on the host's own icon tile.

## [0.1.1] - 2026-11-29

- Removed the manifest-check script and its CI step; CI still runs `claude plugin validate --strict` and the
  symlink and `.DS_Store` checks. The repository now holds no scripts.
- README: a data and privacy section covering what goes to `https://mcp.spring.tech`, what comes back to the
  assistant, what Spring keeps and for how long, logging, other parties, and what revoking does.
- README and `spring-setup`: other MCP clients can now sign in by registering themselves with Spring (tested with
  OpenAI Codex), and the Claude app can connect through a custom connector.
- The consent screen tables now match the screen: identity and "Stay connected" lines, and the
  "Control Spring on this computer" switch, which is off by default for apps that registered themselves.
- Corrected which desktop tools need the Spring app open and paired (`session_create`, and `session_context` with a
  `sessionId`, do not).
- `spring-collaborate`: viewers and commenters can join a canvas too; their role limits what the assistant does.
- `spring-canvas-design`: Google Fonts in a frame are fetched from Google by everyone who views it.
- Marketplace description no longer calls the plugin "official".

## [0.1.0] - 2026-11-28

First public release.

- Claude Code plugin: configuration for Spring's hosted MCP server (`https://mcp.spring.tech/mcp`, OAuth) and five
  skills: `spring-setup`, `spring-collaborate`, `spring-canvas-design`, `spring-build` and `spring-canvas-review`.
- Prepared manifests for OpenAI Codex, Cursor and Gemini CLI. Spring sign-in is not available for those hosts yet.
