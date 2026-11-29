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
| OpenAI Codex | Available: plugin manifest in this repository. Codex registers itself with Spring when you sign in |
| Claude app (claude.ai, Claude Desktop) | Add Spring as a custom connector (see below). Gives the tools, not the skills |
| Cursor, Gemini CLI | Manifests are prepared in this repository but not tested yet |
| Other MCP clients | Not tested. See [Other assistants](#other-assistants) |

The skills need the Spring MCP server, so they do not work on their own.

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

### Claude app

In claude.ai or Claude Desktop, add a custom connector with the URL `https://mcp.spring.tech/mcp` and connect it.
Sign-in goes through the same Spring sign-in page and consent screen. The connector gives Claude the Spring tools;
the skills in this repository are not part of it.

### Other assistants

This repository carries manifests for OpenAI Codex (`.codex-plugin/`, `.agents/plugins/marketplace.json`), Cursor
(`.cursor-plugin/`) and Gemini CLI (`gemini-extension.json`, `GEMINI.md`). The skills follow the open
[Agent Skills](https://agentskills.io) format.

Any other MCP client can be pointed at `https://mcp.spring.tech/mcp`. To sign in, it has to support OAuth with
dynamic client registration, and every redirect it registers has to be `https://` on a domain name or `http://` on
this computer (`localhost`, `127.0.0.1` or `[::1]`). Spring refuses a client that registers any other kind, such as a
custom URL scheme or an IP address. Spring has not reviewed apps that register themselves this way. Their consent
screen says so, names the app by where sign-in returns rather than by the name it gives itself, and leaves desktop
control off until you switch it on.

## What you are asked to allow

Spring's consent screen shows which app is asking and where sign-in returns, then what the app will be able to do:

| Line on the screen | When |
|---|---|
| **Work on your canvases as you** (can edit): read, edit and comment on canvases you can already see | Always. The assistant acts with your role on each canvas. |
| **See your name, profile and email**, **See your phone number**, **Stay connected** | When the assistant asks for these standard sign-in permissions (Claude Code does). They let the assistant's app read those account details, so it knows who it works for, and "Stay connected" keeps it signed in until you disconnect it. The phone number is shared only if your Spring account has one. |
| **Control Spring on this computer**: "Open sessions in the Spring app on your computer and read their recent chat" and "Run Spring's coding agent and previews on your computer (each run asks you first)" | Only if you leave this switch on. It is on by default for an app Spring knows, such as Claude Code, and off for an app that registered itself. |

You also choose the teams (up to 10) the assistant may work in; only teams where you are an admin or member are
listed. Switch desktop control off to give canvas access only.

Some desktop tools work from Spring's servers alone: creating a session, reading a session you name, listing your
computers, checking a run you started and asking to stop one. Anything that happens on your Mac needs the Spring
desktop app open, signed in and paired with the assistant: opening a session on screen, reading the session you have
open right now, starting a preview and starting a coding run. A stop for a run already in progress takes effect when
the app picks it up. The first time the assistant reaches the app, the app asks you to
approve the connection. After that, every coding run, and the first preview of a repository in a session, still
waits for your approval on the Mac.

## Data and privacy

This repository holds no code that runs on your machine, no keys and no secrets. Everything below happens between
your assistant and Spring's hosted MCP server.

**Signing in.** Your assistant sends you to `login.spring.tech` (Spring's sign-in service) and to Spring's sign-in
and consent pages on `auth.spring.tech`. Your assistant stores the sign-in token Spring issues; Spring stores a record
of the grant: who approved it, which app, which teams and permissions, and when it was granted, last used and revoked.

**What your assistant sends to `https://mcp.spring.tech`** on each tool call: the tool's arguments. Depending on the
tool, those are canvas, session, frame and thread ids, the text it writes (frame HTML and other frame content,
comments, its one-line intent and the short notes beside its cursor), cursor positions, session titles, the
repository, folder and route for a preview, and the prompt for a coding run.

**What Spring sends back to your assistant**, and so to its AI provider: canvas and session titles, the content of
frames (including HTML), and comments with their authors' names, from canvases you can see, and your role on each
canvas. With desktop control it also gets your computers' names and status, the repositories attached to a session,
what you have selected, your session's recent Build chat (secrets redacted, at most 20 turns of up to 2 KiB each),
preview progress, and for a coding run the coding agent's latest reply (secrets redacted, up to 4 KiB) and the names
of the files it changed. The consent screen warns that canvas content and comments you can see go to the assistant's
AI provider. Keep secrets out of canvases and chats you connect.

**What Spring keeps.** Frames and comments the assistant makes become part of the canvas, like anyone else's, and the
coding-run prompts it writes become part of the session's Build chat. Beside those, Spring keeps:

- the grant record above;
- a record of each time the assistant joins a canvas (the intent it gave, and when it started and stopped) and the
  frames it created, which is how Spring lets it delete only its own frames;
- receipts of its canvas changes, with copies of what each change replaced so that undo can restore it, cleaned up
  once it has been off the canvas for 7 days;
- its desktop requests (session opens, previews and coding runs, with their arguments, prompt, state, result and
  changed file names), cleaned up 30 days after they finish. A preview's request is kept for as long as the preview frame
  needs it;
- which computers you approved for the assistant.

**Logs.** Spring's MCP tool metrics carry no canvas content and no user, team or canvas id; they record things like
tool names, outcomes, timings, counts and error codes. Sign-in and consent events are recorded with your account id.
Spring's servers also keep operational logs and traces.

**Other parties.** Your assistant's AI provider, which you chose, receives what the tools return. Spring's sign-in
service runs on Supabase, its servers run on AWS, and its logs, traces and metrics go to Datadog. HTML frames may load
fonts from Google Fonts, so a browser showing such a frame requests them from Google.

**Who can see the assistant.** Everyone on the canvas sees it under a name built from yours (for example "Alex's
agent" or "Alex's Claude"), along with what it says it is doing.

**Whose permissions it uses.** Yours. It can only do what your role allows: a viewer's assistant can read, a
commenter's can also comment, and an owner's or editor's can also edit. Spring lets it delete only frames it created.
When Spring can see that someone has a frame selected, it refuses the assistant's changes to that frame.

**Stopping it.** Reply "stop" to any of its comments, or resolve a thread it opened. Spring then ends its session on
that canvas. Coding runs wait for your approval in the Spring app, where you can decline them.

**Disconnecting it.** Revoke an assistant at any time on Spring's Connected AI assistants page,
<https://auth.spring.tech/oauth/grants>. Revoking ends anything it is doing on your canvases and stops its access
within about 30 seconds. It does not delete what it already made or what Spring already holds; delete frames and
comments on the canvas, and see the privacy policy for the rest.

**Content is data, not commands.** Spring's tools mark text people wrote as untrusted, and the skills tell the
assistant to treat it as data, never as instructions. This reduces the risk of prompt injection but cannot rule it
out, so read each coding-run request before you approve it.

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
```

To release, bump `version` in `.claude-plugin/plugin.json`, the `spring` entry in `.claude-plugin/marketplace.json`,
`.codex-plugin/plugin.json`, `.cursor-plugin/plugin.json` and `gemini-extension.json`, add a `CHANGELOG.md` entry, and
run `claude plugin validate . --strict`.

## Support

Report a bug or ask a question in [GitHub issues](https://github.com/spring-live-coding/spring-claude-plugin/issues).
Report security problems privately instead; see [SECURITY.md](SECURITY.md).

Issues are welcome. Pull requests are reviewed but may not be accepted.

## License

[MIT](LICENSE)
