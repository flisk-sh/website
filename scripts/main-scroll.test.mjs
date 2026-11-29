// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/main-scroll.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const js = readFileSync(new URL("../assets/js/main.js", import.meta.url), "utf8");

test("the scroll listener is passive so it never blocks scrolling", () => {
  assert.match(js, /addEventListener\('scroll', updateActiveNav, \{ passive: true \}\)/);
});

test("scroll position is read from scrollY, not the deprecated pageYOffset", () => {
  assert.doesNotMatch(js, /window\.pageYOffset/);
  assert.match(js, /window\.scrollY >= \(sectionTop - 200\)/);
});

test("a rejected clipboard write restores the copy button instead of failing silently", () => {
  assert.match(js, /\.catch\(\(\) => \{\s*button\.innerHTML = '<i class="bi bi-clipboard"><\/i>';/);
});
