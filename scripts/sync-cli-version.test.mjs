// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/sync-cli-version.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { latestVersion, setCliVersion } from "./sync-cli-version.mjs";

const yaml = 'a: 1\ncli_version: "1.4.45"      # Latest on npm\nterminal_capture_version: "1.4.45"\n';

test("sets cli_version and keeps its comment and the other lines", () => {
  assert.equal(setCliVersion(yaml, "1.4.86"), 'a: 1\ncli_version: "1.4.86"      # Latest on npm\nterminal_capture_version: "1.4.45"\n');
});

test("refuses a value that is not x.y.z", () => {
  assert.throws(() => setCliVersion(yaml, "1.4.86-rc.1"), /not a version/);
  assert.throws(() => setCliVersion(yaml, ""), /not a version/);
});

test("refuses a file with no cli_version line", () => {
  assert.throws(() => setCliVersion("a: 1\n", "1.4.86"), /no cli_version/);
});

test("reads the version npm calls latest", async () => {
  const fake = async () => ({ ok: true, json: async () => ({ version: "1.4.86" }) });
  assert.equal(await latestVersion(fake), "1.4.86");
  await assert.rejects(latestVersion(async () => ({ ok: false, status: 503 })), /503/);
});

test("the weekly sync docs job runs it", () => {
  const job = readFileSync(new URL("../.github/workflows/sync-docs.yml", import.meta.url), "utf8");
  assert.match(job, /node scripts\/sync-cli-version\.mjs/);
});
