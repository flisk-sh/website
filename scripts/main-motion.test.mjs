// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/main-motion.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const js = readFileSync(new URL("../assets/js/main.js", import.meta.url), "utf8");

test("main.js keeps one live reduced-motion media query", () => {
  const code = js.split("\n").filter((line) => !line.trim().startsWith("//")).join("\n");
  assert.equal((code.match(/matchMedia\('\(prefers-reduced-motion: reduce\)'\)/g) || []).length, 1);
  assert.match(js, /function prefersReducedMotion\(\)\s*\{\s*return reducedMotionMQ\.matches;/);
});

test("main.js reacts when the motion preference changes mid-session", () => {
  assert.match(js, /reducedMotionMQ\.addEventListener\('change'/);
});

test("anchor scrolling honours the live preference instead of a stale snapshot", () => {
  assert.match(js, /behavior:\s*prefersReducedMotion\(\) \? 'instant' : 'smooth'/);
  assert.doesNotMatch(js, /const reduceMotion = window\.matchMedia/);
});
