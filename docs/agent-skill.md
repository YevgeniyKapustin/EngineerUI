---
name: agent-ui
description: Widget sheets and custom HTML for agent-ui — JSON structure, widget choice, kit markup, questions from the page and inbox. Load it before the first JSON or HTML sheet; a plain-text note does not need it.
---

# agent-ui sheet

The rules for talking, the question screen and the text rules are in the agent-ui block of the agent's rules file. This skill covers building a sheet.

Sheet text is in Russian, as the rules block says.

## How to build

By default, build a **widget sheet**: a JSON file that the server itself draws in blueprint
style (a frame, panels A, B, C…, a title stamp). Write your own HTML only
when no widget fits (interaction, your own SVG diagram).

```json
{ "title": "2–6 слов", "summary": "1–2 фразы вывода",
  "meta": [["Ветка", "main"], ["Статус", "черновик"]],
  "panels": [{ "title": "Один вопрос", "caption": "необязательно", "span": 2,
               "widgets": [{ "kind": "stats", "items": [...] }] }] }
```

`span` is the panel width out of 4 columns: 4 is full width, 2 is half, 1 is a
narrow reference panel.

Sheet limits: a string is up to 4000 characters and not empty (except a table
column header); up to 26 panels; `list` lines do not repeat; a table row has
as many cells as there are columns. Write a sheet longer than 20 lines to a file and publish
the path, not a heredoc. A full example with all widgets:
`{{ROOT}}/examples/widgets.json`, how it looks:
<http://127.0.0.1:47700/a/widgets>.

## Which widget when

| The reader's question               | Widget      | Fields                                                      |
| ----------------------------------- | ----------- | ----------------------------------------------------------- |
| How many? The main number           | `stats`     | `items[{label, value, unit?, delta?, tone?, note?}]`        |
| Are we within the limit?            | `gauge`     | `items[{label, value, max, limit?, unit?, note?}]`          |
| What is bigger, what is smaller?    | `bars`      | `unit?, items[{label, value, tone?}]`                       |
| Compare objects by properties       | `table`     | `columns[string\|{title,mono,align}], rows[[cell]], note?`  |
| What is the whole made of?          | `tree`      | `root{label, tag?, note?, children[...]}`, up to 4 levels   |
| What is wrong in this line/phrase?  | `annotated` | `label?, caption?, parts[string\|{text, note?, tone?}]`     |
| What happened and when?             | `timeline`  | `items[{when, title, note?, tone?}]`                        |
| Where are we in the process?        | `steps`     | `items[{title, status: done\|active\|todo\|failed\|skipped, note?}]` |
| Passed or not? Result of checks     | `verdicts`  | `items[{title, status: pass\|warn\|fail\|skip, evidence?}]`; the server sets the total by the worst one |
| Which option to choose?             | `options`   | `items[{title, what, cost?, risk?, recommended?}]`, one recommendation |
| What to do / a list                 | `list`      | `items[string], ordered?`                                   |
| Reference: parameters, environment  | `keyvalue`  | `items[[key, value]]`                                       |
| Conclusion, risk, blocker           | `callout`   | `tone?, title?, text`                                       |
| What changed in the code?           | `diff`      | `file?, lines[«+…», «-…», «@@…», « …»]`                     |
| What to copy and run                | `code`      | `label?, text`                                              |
| An explanation that did not fit a widget | `text` | `text, muted?`                                              |

Tones: `good` is normal, `bad` is a failure or a violation, `warn` is a risk, `info` is
reference, `neutral` is no judgement. A tone is a judgement, not decoration: set it
only when it means something. `gauge` turns red by itself above `limit`.

Sheet order: first the conclusion (`summary`, `stats` or `callout`), then the
evidence (`table`, `gauge`, `bars`, `diff`), then reference (`keyvalue`,
`code`). One panel, one question. A diagram or a metric comes before a paragraph:
if a thought can be shown as a number, a gauge, a tree or a table, you do not need a paragraph.

## Spec sheet and decision sheet

A person who makes a decision reads this sheet. The model is
`{{ROOT}}/examples/spec.json`. Check the sheet with your eyes before you publish it:

1. First row: «Что делает» ("What it does", `span` 2) and the main metric on the right (`span` 2,
   `stats`), for example nativeness. Second row: the comparison «Сейчас → После» ("Now → After")
   at full width (`table`: capability, now, after).
2. The sheet holds only decisions taken and what we do. Do not write rejected
   options, "we do not do", open questions or "later".
3. Conclusions from a check or a spike are one phrase in the decision panel. The course of the check
   (`verdicts`, commands, image, version) goes to `<slug>-progress`, not to the spec.
4. Do not copy the formal spec whole. Skip sections with no new thought:
   a "Scope" made of numbers, "Terms", "Failure checks", "Regression", data migration
   step by step. The full text stays in the spec file.
5. No more than 12 panels. Two panels about one thing: merge them into one.
6. `caption` is one phrase up to 60 characters, only the meaning of the panel. SHA, dates,
   versions and caveats ("no numbers", "after the investigation") go into the panel text or
   `meta`. `meta` is up to 4 pairs: branch, goal, status.
7. `span` 2 panels go in pairs: a row of 4 columns is full (2+2, 4,
   1+3). A panel without a pair is `span` 4. An empty half of a row is an error.
8. If the person said "remove X" or "not needed", remove X and similar panels, do not
   write a replacement, and do not bring X back in the next version.

## Your own HTML and a live report

Every page is in blueprint style: a frame, rulers, a stamp, panels A, B, C.
A widget sheet and a note get this style by themselves. Build your own HTML on the same
markup: `<html lang="ru" data-kit="v6">`, a `<title>` of two to four words,
`<link rel="stylesheet" href="http://127.0.0.1:47700/kit.css">` and
`<link rel="stylesheet" href="http://127.0.0.1:47700/sheet.css">`, then
`.frame` → `.sheet` → `header.stamp` → `.panels` → `section.panel span-N`.
No other external resources. See the markup of the model in the source of the page
<http://127.0.0.1:47700/a/widgets/raw>.

Publishing again with the same `--id` updates the open page on the fly: this is how
you keep a live report during long work. The `slug` is lowercase Latin letters,
digits and hyphens. All pages: <http://127.0.0.1:47700/a>.

## Questions from the page

On any sheet, the person selects a phrase, clicks «Спросить агента» ("Ask the agent") and writes a question.
If a Claude Code session published the sheet, a fork of that session answers, like `/btw`:
`claude -p --resume <session> --fork-session` with the tools Read, Grep and Glob.
The fork's answer comes to a card on the sheet; the main session does not see it.

The question screen works the same way. A screen from another agent closes with the person's
question: `ask.mjs` returns `{"status":"question","quote","question","context"}`.
Answer the question with a `publish.mjs` note and ask your question again with `ask.mjs`.

If another agent published the sheet, the question goes to the server queue. Then, after
publishing the sheet, run in the background:

```bash
node {{ROOT}}/scripts/inbox.mjs --id <slug> --wait
```

stdout gets `{"questions":[{quote, question, context, version}]}`. Answer
with a new version of the same `--id` and run `inbox.mjs --wait` again. Without `--wait`
the command returns the queue at once, empty or not.
