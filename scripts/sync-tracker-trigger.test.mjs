// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/sync-tracker-trigger.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("the tracker sync runs on the analytics deploy signal, not only on a schedule GitHub may delay", () => {
  const yml = readFileSync(new URL("../.github/workflows/sync-tracker.yml", import.meta.url), "utf8");
  assert.match(yml, /repository_dispatch:\n    types: \[analytics-deployed\]/);
  assert.match(yml, /schedule:/);
});
