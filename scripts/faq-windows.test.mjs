// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/faq-windows.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const faq = read("docs/faq/index.html");

test("the questions page answers Windows visitors and says what needs WSL2", () => {
  const answer = faq.match(/Does Flisk work on Windows\?[\s\S]*?<\/details>/)?.[0] ?? "";
  assert.match(answer, /a project that uses Docker needs Ubuntu on WSL2/);
  assert.match(answer, /\/docs\/quickstart\/#windows-setup/);
  assert.match(read("docs/quickstart/index.html"), /id="windows-setup"/);
});

test("the intro of the questions page leads to the Quick Start", () => {
  assert.match(faq, /class="aw-lead">[^\n]*\/docs\/quickstart\/'/);
});
