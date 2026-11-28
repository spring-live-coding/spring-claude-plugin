# Changelog

## [0.1.0] - 2026-11-28

First public release.

- Claude Code plugin: configuration for Spring's hosted MCP server (`https://mcp.spring.tech/mcp`, OAuth) and five
  skills: `spring-setup`, `spring-collaborate`, `spring-canvas-design`, `spring-build` and `spring-canvas-review`.
- Prepared manifests for OpenAI Codex, Cursor and Gemini CLI. Spring sign-in is not available for those hosts yet.
- `scripts/check.mjs`, which checks that the manifests agree and the skills' frontmatter is well formed.
