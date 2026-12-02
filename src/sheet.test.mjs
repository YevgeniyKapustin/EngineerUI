import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { WIDGETS, parseSheet } from "./sheet.mjs";
import { renderSheet } from "./sheet-page.mjs";
import { storedText } from "./ste.mjs";

const ORIGIN = "http://127.0.0.1:1";
const sheetOf = (...widgets) => ({ title: "Лист", panels: [{ title: "Панель", widgets }] });
const render = (...widgets) => renderSheet(parseSheet(sheetOf(...widgets)), { origin: ORIGIN }).split("<body>")[1];
const refusal = (input) => {
  try {
    parseSheet(input);
  } catch (error) {
    assert.equal(error.status, 400);
    return error.message;
  }
  assert.fail("лист принят, а должен быть отклонён");
};

test("пример из examples/widgets.json проходит проверку и показывает все виджеты", () => {
  const example = JSON.parse(readFileSync(join(import.meta.dirname, "..", "examples", "widgets.json"), "utf8"));
  const kinds = new Set(parseSheet(example).panels.flatMap((panel) => panel.widgets.map((widget) => widget.kind)));
  assert.deepEqual([...kinds].sort(), Object.keys(WIDGETS).sort());
});

test("ошибка называет путь до поля", () => {
  assert.match(refusal(sheetOf({ kind: "pie" })), /^sheet\.panels\[0\]\.widgets\[0\]\.kind: неизвестный виджет, есть: text/);
  assert.match(
    refusal(sheetOf({ kind: "gauge", items: [{ label: "Фраза", value: 3, max: 0 }] })),
    /^sheet\.panels\[0\]\.widgets\[0\]\.items\[0\]\.max: нужно число больше нуля/,
  );
  assert.match(
    refusal(sheetOf({ kind: "table", columns: ["А", "Б"], rows: [["1"]] })),
    /^sheet\.panels\[0\]\.widgets\[0\]\.rows\[0\]: нужно 2 ячеек/,
  );
  assert.match(refusal(sheetOf({ kind: "callout", tone: "red", text: "x" })), /\.tone: «red» нет среди вариантов/);
  assert.match(refusal({ title: "Лист", panels: [] }), /^sheet\.panels: нужен непустой список/);
});

test("текст агента экранируется во всех полях", () => {
  const html = render(
    { kind: "text", text: "<script>alert(1)</script>" },
    { kind: "stats", items: [{ label: "<b>", value: "<i>", note: "\"><img src=x>" }] },
    { kind: "annotated", parts: [{ text: "<u>", note: "<s>" }] },
  );
  assert.doesNotMatch(html, /<script>alert|<b>|<i>|<u>|<s>|<img/);
  assert.match(html, /&#60;script&#62;/);
});

test("шкала выше предела красная, в пределе — нет", () => {
  const over = render({ kind: "gauge", items: [{ label: "Фраза", value: 29, limit: 25, max: 35 }] });
  const within = render({ kind: "gauge", items: [{ label: "Фраза", value: 14, limit: 20, max: 30 }] });
  assert.match(over, /class="gauge tone-bad"/);
  assert.doesNotMatch(within, /tone-bad/);
  assert.match(within, /<span style="left:50\.00%">15<\/span>/);
});

test("шаги и тона таблицы получают свой знак", () => {
  const html = render(
    { kind: "steps", items: [{ title: "Сборка", status: "done" }, { title: "Тесты", status: "failed" }] },
    { kind: "table", columns: ["Форма"], rows: [[{ text: "has closed", tone: "bad" }]] },
  );
  assert.match(html, /class="step-done"><span class="step-mark" aria-hidden="true">✓/);
  assert.match(html, /class="step-failed"><span class="step-mark" aria-hidden="true">✗/);
  assert.match(html, /<td class="tone-bad"><span class="mark" aria-hidden="true">✗<\/span>has closed<\/td>/);
});

test("ссылка ячейки сохраняется, URL становятся ссылками, код сохраняет текст", () => {
  const url = "https://example.test/ci?x=1&y=2";
  const html = render(
    { kind: "table", columns: ["Источник"], rows: [[{ text: "CI", link: { href: url } }]] },
    { kind: "keyvalue", items: [["Адрес", url]] },
    { kind: "code", text: url },
  );
  assert.match(html, /<a href="https:\/\/example.test\/ci\?x=1&#38;y=2"[^>]*>CI<\/a>/);
  assert.match(html, /<dd><a href=/);
  assert.match(html, /<pre>https:\/\/example.test\/ci\?x=1&#38;y=2<\/pre>/);
  assert.match(refusal(sheetOf({ kind: "table", columns: ["А"], rows: [[{ text: "CI", link: { href: "javascript:alert(1)" } }]] })), /\.link\.href:/);
});

test("новая просьба ответить в чате отклоняется, цитата и старый лист доступны", () => {
  const old = sheetOf({ kind: "text", text: "Вопрос истёк. Ответь в чате буквой варианта." });
  assert.match(refusal(old), /вопрос требует экрана ask\.mjs/);
  assert.doesNotThrow(() => storedText(() => parseSheet(old)));
  assert.doesNotThrow(() => parseSheet(sheetOf({ kind: "text", text: "Прежняя фраза: «Ответь в чате»." })));
});

test("длинная подпись панели не сжимает заголовок: у заголовка есть доля, у подписи — предел", () => {
  const css = readFileSync(join(import.meta.dirname, "sheet.css"), "utf8");
  const rule = (selector) => css.match(new RegExp(`^${selector.replace(/[.]/g, "\.")} \{([^}]*)\}`, "m"))?.[1] ?? "";
  assert.match(rule(".panel h2"), /flex: 1 1 50%/);
  assert.match(rule(".panel h2"), /min-width: 0/);
  assert.match(rule(".panel-caption"), /max-width: 50%/);
  const html = render({ kind: "text", text: "Текст" });
  assert.match(html, /<h2>Панель<\/h2>/);
});

test("пример листа-спеки: строки заполнены, подписи короткие, панелей не больше 12", () => {
  const example = JSON.parse(readFileSync(join(import.meta.dirname, "..", "examples", "spec.json"), "utf8"));
  const sheet = parseSheet(example);
  assert.ok(sheet.panels.length <= 12);
  assert.equal(sheet.panels[0].title, "Что делает MR");
  let row = 0;
  for (const panel of sheet.panels) {
    assert.ok((panel.caption ?? "").length <= 60, `подпись «${panel.title}» длиннее 60 знаков`);
    row += panel.span;
    assert.ok(row <= 4, `панель «${panel.title}» не влезла в строку`);
    if (row === 4) row = 0;
    else assert.equal(panel.span, 2, "незаполненная строка");
  }
  assert.equal(row, 0, "последняя строка не заполнена");
});
