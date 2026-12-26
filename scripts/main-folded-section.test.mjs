// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/main-folded-section.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const js = read("assets/js/main.js");
const anchors = js.slice(js.indexOf("document.querySelectorAll('a[href^=\"#\"]')"), js.indexOf("// Add active class to navigation"));

/** Presses a link to #part, where `folded` is the <details> around it, if any. Returns what happened, in order. */
function press(folded) {
  const done = [];
  let click;
  const target = { closest: () => folded, scrollIntoView: () => done.push(`scroll, open: ${folded?.open}`) };
  const link = { getAttribute: () => "#part", addEventListener: (_name, fn) => { click = fn; } };
  const document = { querySelectorAll: () => [link], querySelector: () => target };
  vm.runInNewContext(anchors, { document, prefersReducedMotion: () => true });
  click.call(link, { preventDefault() {} });
  return done;
}

test("a link to a folded section opens it before it scrolls there", () => {
  assert.deepEqual(press({ open: false }), ["scroll, open: true"]);
});

test("a link to a plain section still scrolls", () => {
  assert.deepEqual(press(null), ["scroll, open: undefined"]);
});

test("the Windows steps and the demo on the Quick Start are folded sections that links point to", () => {
  const page = read("docs/quickstart/index.html");
  for (const id of ["windows-setup", "just-look"]) {
    assert.match(page, new RegExp(`<details[^>]* id="${id}"`));
    assert.match(page, new RegExp(`href="#${id}"`));
  }
});
