// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/star-ask.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const include = readFileSync(new URL("../_includes/star-ask.html", import.meta.url), "utf8");
const script = include.slice(include.indexOf("<script>") + "<script>".length, include.lastIndexOf("</script>"));

// Runs the include's script against a 5000px page in an 800px window.
function load({ asked = false } = {}) {
  const card = { hidden: true, addEventListener() {} };
  const listeners = {};
  const on = (type, fn) => { (listeners[type] ||= []).push(fn); };
  const window = { innerHeight: 800, scrollY: 0, addEventListener: on, getSelection: () => null };
  const document = {
    querySelector: () => card,
    addEventListener: on,
    documentElement: { scrollHeight: 5000 },
  };
  const localStorage = { getItem: () => (asked ? "1" : null), setItem() {} };
  const timers = [];
  new Function("window", "document", "localStorage", "setTimeout", script)(window, document, localStorage, (fn) => timers.push(fn));
  const fire = (type, event) => (listeners[type] || []).forEach((fn) => fn(event));
  const element = (matches) => ({ closest: (selector) => (matches.some((m) => selector.split(",").includes(m)) ? {} : null) });
  return { card, window, fire, element, timers };
}

test("the card does not show on load or on a timer", () => {
  const page = load();
  page.timers.forEach((fn) => fn());
  assert.equal(page.card.hidden, true);
});

test("a copy button shows the card, another click does not", () => {
  for (const control of ["[data-copy-text]", ".copy-code-button", "[data-mcp-copy]", "[data-copy]"]) {
    const page = load();
    page.fire("click", { target: page.element(["a"]) });
    assert.equal(page.card.hidden, true);
    page.fire("click", { target: page.element([control]) });
    assert.equal(page.card.hidden, false, control);
  }
});

test("copying selected command text shows the card, copying prose does not", () => {
  const page = load();
  const select = (matches) => { page.window.getSelection = () => ({ anchorNode: { parentElement: page.element(matches) } }); };
  select(["p"]);
  page.fire("copy", {});
  assert.equal(page.card.hidden, true);
  select(["code"]);
  page.fire("copy", {});
  assert.equal(page.card.hidden, false);
});

test("scrolling well down shows the card, a short scroll does not", () => {
  const page = load();
  page.window.scrollY = 900;
  page.fire("scroll");
  assert.equal(page.card.hidden, true);
  page.window.scrollY = 2600;
  page.fire("scroll");
  assert.equal(page.card.hidden, false);
});

test("a visitor already asked never sees it again", () => {
  const page = load({ asked: true });
  page.window.scrollY = 4200;
  page.fire("scroll");
  assert.equal(page.card.hidden, true);
});
