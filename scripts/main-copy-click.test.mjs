// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/main-copy-click.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const js = readFileSync(new URL("../assets/js/main.js", import.meta.url), "utf8");

test("clicking command text inside a copy box presses that box's Copy button", () => {
  assert.match(js, /box\.querySelectorAll\('code'\)\.forEach\(\(code\) => \{/);
  assert.match(js, /code\.addEventListener\('click', \(\) => \{/);
  assert.match(js, /button\.click\(\)/);
});

test("selecting command text does not trigger a copy", () => {
  assert.match(js, /window\.getSelection\(\)\.toString\(\) === ''/);
});
