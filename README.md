# EngineerUI

The agent answers a person with a page, not with text in the terminal. The page is a note, a sheet of
blueprint-style widgets, or a question screen. The person answers on the screen, and the agent gets
the answer as JSON.

Works with Claude Code, Codex and omp. Needs Node 24, no dependencies.

> The interface is in Russian, and the rules tell agents to write pages in Russian.

## Install

```bash
git clone https://github.com/YevgeniyKapustin/EngineerUI.git
cd EngineerUI
npm run rules:install
```

`rules:install` writes the rules for talking through pages to `~/.claude/CLAUDE.md` and
`~/.codex/AGENTS.md` (Codex and omp read it). The rules sit between the markers
`<!-- agent-ui:begin -->` and `<!-- agent-ui:end -->`; the command does not touch the rest of
these files. Script paths in the rules point to this copy of the repository. If you move the
folder, run `rules:install` again.

| Command                   | What it does                                 |
| ------------------------- | -------------------------------------------- |
| `npm run rules:install`   | adds or updates the rules block              |
| `npm run rules:uninstall` | removes the rules block                      |
| `npm run rules:status`    | shows where the block is                     |

Check after install:

```bash
node scripts/publish.mjs examples/widgets.json --id widgets
# http://127.0.0.1:47700/a/widgets
```

Start a new agent session: the agent reads the rules at start.

## How it works

- `scripts/publish.mjs` publishes a note, a JSON sheet or HTML and prints the link
  `http://127.0.0.1:47700/a/<slug>`. The command starts the server itself. The log is in
  `~/.agent-ui/server.log`, the pages are in `~/.agent-ui/artifacts`.
- `scripts/ask.mjs` opens a question screen and waits up to 10 minutes for the answer. stdout
  gets `{"status":"answered","answers":{...}}` or `{"status":"timeout"}`.
- The question screen opens on top of any open sheet `/a/<slug>`. The «К листу» ("To the sheet")
  button hides the screen while the person reads the sheet. If no sheet is open, `ask.mjs` opens
  the browser.
- On any sheet, the person selects a phrase and clicks «Спросить агента» ("Ask the agent"). A sheet
  from a Claude Code session gets the answer from a fork of that session (`--fork-session`, only
  Read, Grep and Glob) right in the card. A question to a sheet of another agent goes to a queue:
  `scripts/inbox.mjs --id <slug> --wait` picks it up.
- The server listens only on 127.0.0.1. The page opens in an iframe with `sandbox`: its script
  cannot publish pages or answer questions.
- The server checks the sheet text against ASD-STE100: a long sentence, the passive voice or a
  filler word gives a 400 with the phrase.
- The server rejects a request to answer in the chat. A decision needs the `ask.mjs` screen.
- A sheet shows the publication time and a link between the result and the work log. It is a
  snapshot of the report, not a live check of the service state.
- Saved HTML with `data-kit="v6"` gets the current styles on view and download. The source
  and the history are kept.
- HTTP and HTTPS addresses in plain text become links. A table cell supports
  `{"text":"CI","link":{"href":"https://example.com/pipeline"}}`.

Rules for the agent: [docs/agent-instructions.md](docs/agent-instructions.md), a short block in
the rules file at every start. The `agent-ui` skill describes how to build a sheet:
[docs/agent-skill.md](docs/agent-skill.md); `npm run rules:install` puts it into
`~/.claude/skills` and `~/.codex/skills`.
All widgets: [examples/widgets.json](examples/widgets.json).

| Variable              | Default               |
| --------------------- | --------------------- |
| `AGENT_UI_PORT`       | `47700`               |
| `AGENT_UI_TIMEOUT_MS` | `600000`              |
| `AGENT_UI_ARTIFACTS`  | `~/.agent-ui/artifacts` |
| `AGENT_UI_HOME`       | home folder where `rules:install` writes the rules |

## Development

```bash
npm start   # server at http://127.0.0.1:47700
npm run demo
npm test
```

The Inter font is under the SIL OFL license, text in [kit/fonts/LICENSE](kit/fonts/LICENSE).
