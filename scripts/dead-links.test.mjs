// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/dead-links.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("no visitor link goes to Helpdock while it is paused", () => {
  for (const file of ["_data/products.yml", "_data/mcp_servers.yml", "_data/nav.yml", "index.html"]) {
    assert.doesNotMatch(read(file), /helpdock\.flisk\./, file);
  }
});

test("the benchmark share link opens a page a signed-out visitor can read", () => {
  const html = read("index.html");
  assert.doesNotMatch(html, /orgs\/flisk-sh\/discussions\/\d+/);
  assert.match(html, /flisk-sh\/flisk-cli\/discussions\/categories\/show-and-tell/);
});
