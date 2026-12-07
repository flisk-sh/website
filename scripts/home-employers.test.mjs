// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/home-employers.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

// A company name or logo reads as that company's endorsement. Add one back only with its permission on record.
test("the home page does not claim trust from named employers", () => {
  assert.doesNotMatch(html, /Trusted by engineers from|Bloomberg|Oracle|img\/employers\//);
});

test("the adopters row stays", () => {
  assert.match(html, /aw-employers-logos" aria-label="Adopters"/);
});
