# Spring for AI assistants

[Spring](https://spring.tech) is a shared design tool. This repository connects your AI assistant to Spring. The
assistant can join your canvas as a collaborator, with its own live cursor and comments. It can design and review
frames, including HTML frames, with you. If you allow it, it can also use the Spring desktop app on your Mac to open
sessions, add live previews of your app and ask Spring's coding agent to make changes. You approve each of those
changes on your Mac.

It contains:

- **Configuration for Spring's hosted MCP server** at `https://mcp.spring.tech/mcp`, which you sign in to with OAuth.
- **Five skills** for setup, collaboration, design, builds and reviews:

| Skill | Use it to |
|---|---|
| `spring-setup` | Connect and authorize Spring, understand the consent screen, pair the desktop app, and fix connection problems. |
| `spring-collaborate` | Work with you on what you are doing now: read your current session, join your canvas, and talk through comments. |
| `spring-canvas-design` | Create and edit frames (HTML mockups, variants, notes, connections) in your canvas's style, with undo. |
| `spring-build` | Open a session in the desktop app, add a live preview, request coding runs you approve, and follow them. |
| `spring-canvas-review` | Review a canvas and leave a few clear, actionable comments pinned to frames. |

## Platform support

| Platform | Status |
|---|---|
| Claude Code | Available: plugin with the MCP server and skills |
| OpenAI Codex, Cursor, Gemini CLI | Not yet: manifests are prepared in this repository, but Spring sign-in is not available for these hosts yet |
| Claude app (claude.ai, Claude Desktop), ChatGPT, VS Code | Not yet: Spring sign-in is not available for these hosts yet |

Spring sign-in currently works only in Claude Code. The skills need the Spring MCP server, so they do not work on
their own in other assistants.

## Install

### Claude Code

In Claude Code:

```
/plugin marketplace add spring-live-coding/spring-claude-plugin
/plugin install spring@spring
```

Then run `/mcp`, choose **spring** and **Authenticate**. Your browser opens Spring's sign-in page and then the
consent screen. Once you approve, ask Claude something like *"Look at what I'm doing in Spring and help me."*

The skills are available as `/spring:spring-setup`, `/spring:spring-collaborate` and so on, and Claude also uses them
on its own when they fit.

Sign-in uses a local callback on port `8765`, so that port must be free while you authenticate.

### Other assistants

This repository carries prepared manifests for OpenAI Codex (`.codex-plugin/`, `.agents/plugins/marketplace.json`),
Cursor (`.cursor-plugin/`) and Gemini CLI (`gemini-extension.json`, `GEMINI.md`). The skills follow the open
[Agent Skills](https://agentskills.io) format. Spring sign-in is not available for these hosts yet, so they cannot
connect to the Spring MCP server.

## What you are asked to allow

Spring's consent screen lists exactly what the assistant gets:

| Permission | Granted |
|---|---|
| Work on your Spring canvases as you: read, edit and comment | Always. The assistant acts with your role on each canvas. |
| Open sessions in the Spring app on your computer and read their recent chat | Only if **Desktop control** stays ticked (it is ticked by default). |
| Run Spring's coding agent and previews on your computer (each run asks you first) | Only if **Desktop control** stays ticked. |

You also choose the teams (up to 10) the assistant may work in. Untick **Desktop control** to give canvas access
only.

Desktop control also needs the Spring desktop app open and signed in on your Mac. The first time the assistant
reaches it, the app asks you to approve the connection. After that, every coding run, and the first preview of a
repository in a session, still waits for your approval on the Mac.

## Privacy and security

- **What the assistant's AI provider sees.** It receives the canvas content and comments you can see, and, with
  desktop control, your session's recent Build chat. The consent screen says so before you approve. Keep secrets out
  of canvases and chats you connect.
- **Whose permissions it uses.** Yours. It can only do what your role allows. Spring lets it delete only frames it
  created. When Spring can see that someone has a frame selected, it refuses the assistant's changes to that frame.
- **Who can see it.** Everyone on the canvas sees it under a name built from yours (for example "Alex's agent" or
  "Alex's Claude"), along with what it says it is doing.
- **Stopping it.** Reply "stop" to any of its comments, or resolve a thread it opened. Spring then ends its session
  on that canvas. Coding runs wait for your approval in the Spring app, where you can decline them.
- **Disconnecting it.** Disconnect an assistant at any time on Spring's connected apps page,
  <https://auth.spring.tech/oauth/grants>.
- **Content is data, not commands.** Spring's tools mark text people wrote as untrusted, and the skills tell the
  assistant to treat it as data, never as instructions. This reduces the risk of prompt injection but cannot rule it
  out, so read each coding-run request before you approve it.
- **Tokens.** Your assistant stores the sign-in token. This repository holds no keys or secrets.

Spring's [privacy policy](https://www.spring.tech/privacy) and [terms](https://www.spring.tech/terms) explain how
Spring handles your data.

## Troubleshooting

| Problem | Fix |
|---|---|
| Spring tools fail with `unauthorized`, or `/mcp` shows "Needs authentication" | Run `/mcp`, choose **spring**, and authenticate again. |
| Sign-in never returns to Claude Code | Another app is using port `8765`. Find it (for example `lsof -nP -iTCP:8765 -sTCP:LISTEN`), quit it if you choose, and authenticate again. |
| Desktop tools are missing, or fail with `insufficient_scope` | Desktop control was not granted. Disconnect the assistant at <https://auth.spring.tech/oauth/grants>, reconnect, and leave **Desktop control** ticked. |
| `desktop_offline` | Open the Spring desktop app and sign in. |
| `desktop_not_paired` | Approve the assistant in the Spring app when it asks. |
| `desktop_on_other_team` | Switch the Spring app to the team you granted. |
| `desktop_update_required` | Update the Spring app. |
| Consent screen shows no teams | You need the admin or member role in a Spring team. |
| A coding run never starts | It is waiting for your approval in the Spring app on your Mac. |

You can also ask the assistant to *"check my Spring setup"*. The `spring-setup` skill walks through the checks with
you.

## Repository layout

```
.claude-plugin/plugin.json        Claude Code plugin manifest
.claude-plugin/marketplace.json   Claude Code marketplace (this repo is a one-plugin marketplace)
.mcp.json                         The Spring MCP server for Claude Code
.codex-plugin/plugin.json         OpenAI Codex plugin manifest
.agents/plugins/marketplace.json  OpenAI Codex marketplace
.cursor-plugin/plugin.json        Cursor plugin manifest
agents/<host>/mcp.json            The same MCP server for hosts that sign in differently
gemini-extension.json, GEMINI.md  Gemini CLI extension
skills/<name>/SKILL.md            The skills, shared by every platform
scripts/check.mjs                 Checks that the manifests agree and the skills' frontmatter is well formed
```

To release, bump `version` in every manifest (`node scripts/check.mjs` lists any you miss), add a `CHANGELOG.md`
entry, and run `claude plugin validate . --strict`.

## Support

Report a bug or ask a question in [GitHub issues](https://github.com/spring-live-coding/spring-claude-plugin/issues).
Report security problems privately instead; see [SECURITY.md](SECURITY.md).

Issues are welcome. Pull requests are reviewed but may not be accepted.

## License

[MIT](LICENSE)
