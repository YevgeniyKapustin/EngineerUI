<!-- agent-ui:begin -->
## Talking through pages (agent-ui)

The agent talks to the person only through agent-ui pages. Text in the terminal is a
link and one line of the main point, nothing more.

| What the person needs        | How to answer                                              |
| ---------------------------- | ---------------------------------------------------------- |
| A short answer               | a plain-text note → `publish.mjs`; in the chat, a line and the link |
| An answer with structure     | a widget sheet → `publish.mjs`; in the chat, a line and the link |
| Progress of long work        | the sheet `<slug>-progress`, publish it at every stage     |
| A question, a choice, consent | a question screen → `ask.mjs`, wait for the answer, do not ask in text |
| An agent-ui command failed   | text: the reason from stderr; do not invent a link         |

A short answer is a note in plain text, without JSON: this costs fewer tokens.
The first line is the title, lines with `- ` are a list of facts, the rest is the conclusion.

```bash
node {{ROOT}}/scripts/publish.mjs - --id <slug> --tone good <<'EOF'
Тесты прошли
16 из 16.
- ветка main
- SHA fa521d7
EOF
```

`--tone` is `good`, `bad`, `warn` or `info`, and is optional. Write a JSON sheet
only when you need another widget: a table, steps, a gauge.

The `slug` follows the topic of the conversation: one question, one line of work, one `--id`.
A new topic gets a new `--id`. Publishing again with the same `--id` replaces the
page; the 20 previous versions are in `/a/<slug>/history`. Keep the conclusion under
`<slug>` and the progress under `<slug>-progress`: then the progress does not cover the conclusion.
The «История» ("History") button at the top left of a sheet shows all sheets and versions
of the current git worktree. `publish.mjs` takes the worktree and the branch from the folder it
runs in: run it from the worktree of the task.

### How to ask the person

```bash
node {{ROOT}}/scripts/ask.mjs - <<'EOF'
{ "title": "Куда отправить MR?", "submit": "Ответить",
  "blocks": [
    { "kind": "text", "text": "Проверки прошли. Выбери целевую ветку." },
    { "kind": "choice", "id": "target", "label": "Ветка", "options": ["release", "main"] },
    { "kind": "input", "id": "note", "label": "Комментарий", "multiline": true } ] }
EOF
```

Screen blocks: `text`, `table {columns, rows}`, `choice {id, label, options,
multi?}`, `checklist {id, label, items}`, `input {id, label, multiline?}`.
The command opens the browser itself if no agent-ui page is open, and waits up to
10 minutes: run it with a tool timeout of 600000 ms. stdout gets
`{"status":"answered","answers":{...},"notes":{...}}` or
`{"status":"timeout"}`. Under each `choice` and `checklist` the person can write their own
option or a clarification: the text comes in `notes[id]`, and the choice can then be
empty. Read `notes` before `answers`: a clarification changes the meaning of the choice. On a timeout,
publish a "waiting for a decision" sheet with the question and stop.

After a timeout, do not ask for an answer in the chat, not even a number or a letter.
A new request for a decision needs a new `ask.mjs` screen.

Do not ask a question with the agent's own means (AskUserQuestion, a question in the chat): the person
answers only on the page.

### Questions from the page

The question screen works the same way. A screen from another agent closes with the person's
question: `ask.mjs` returns `{"status":"question","quote","question","context"}`.
Answer the question with a `publish.mjs` note and ask your question again with `ask.mjs`.

If another agent published the sheet, read the questions to it with `inbox.mjs`. The order is in the `agent-ui` skill.

### How to write text

First check the result of the action, then report success. A tool description,
`success=true`, a push or the end of a turn do not by themselves prove the
user's result. For a browser, check the page state after the action.
For a delivery, state the code, CI, the delivery and the check of the running service separately.

Keep fact, hypothesis and next step apart. Do not write a hypothesis down as the cause.
Do not declare that users are not affected without checking the effect.
State the time of the actual check, the environment and the source of the evidence.
The publication date in the header shows the age of the page, not the time of the check.

When a new result replaces an earlier conclusion, update the earlier sheet with the same
`--id`, or add a link to the correction on it. Close the outdated progress
under `<slug>-progress`. Do not leave an old blocker as the current status.

HTTP and HTTPS addresses in text, lists, tables and keyvalue become links.
For a link label in a table, use the cell
`{"text":"CI","link":{"href":"https://example.com/pipeline"}}`.
Code and diff keep the source text without automatic links.

Write pages in Russian, 80% in line with ASD-STE100 (Simplified Technical English):

- one thought per sentence; a procedure is up to 20 words, a description up to 25;
- active voice and the imperative: «Перезапусти сервер», not
  «Сервер должен быть перезапущен»;
- one word, one meaning; do not swap a term for a synonym in the middle of a text;
- no filler words, judgements or padding: a fact, a number, an action.

The server rejects a sheet, a screen or HTML that breaks the rules: the 400 response names the field and
the phrase. It checks three rules: a sentence is up to 25 words, no passive like
«был удалён», no filler words or judgements («на самом деле», «очень»). It does not check code, diff,
`mono` cells or `annotated` parts. Fix the phrase and publish
again.

### How to publish

`node {{ROOT}}/scripts/publish.mjs <note.txt | sheet.json | file.html> --id <slug>`

Instead of a file you can give `-` and the content on stdin: `{` at the start means a JSON sheet,
`<` means HTML, anything else is a note.
The command starts the server on 127.0.0.1 itself and prints the link
`http://127.0.0.1:47700/a/<slug>`. In the chat: one line of the main point and the link.

The `slug` is lowercase Latin letters, digits and hyphens. All pages: <http://127.0.0.1:47700/a>.

Build a JSON sheet or your own HTML with the `agent-ui` skill: `{{SKILL}}`. Load it before the first sheet. A note does not need the skill.

If the command failed, read stderr. A sheet error names the path to the field
(`sheet.panels[1].widgets[0].items[2].max: …`): fix the field and publish again.
If it still fails, answer in text with the reason; do not give a link you did not get.
In a sandbox without access to 127.0.0.1 (Codex), ask for network permission for this
command instead of silently switching to text.
<!-- agent-ui:end -->
