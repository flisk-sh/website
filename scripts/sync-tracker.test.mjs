// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/sync-tracker.test.mjs
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { deployedSha, extraProblems, sourceAt, sync, trackerProblems } from "./sync-tracker.mjs";

const SOURCE = "/* Flisk Analytics: no cookies. */\n(function () {\nif (location.hash == '#flisk-ignore') return;\n})();\n";

test("a source that would break tracking is refused", () => {
  assert.deepEqual(trackerProblems(SOURCE), []);
  assert.match(trackerProblems("<!doctype html><p>404</p>").join(), /does not start/);
  assert.match(trackerProblems(SOURCE.replace("})();", "")).join(), /closing/);
  assert.match(trackerProblems(SOURCE.replace("#flisk-ignore", "#x")).join(), /opt-out/);
  const huge = SOURCE.replace("(function () {", `(function () {\n//${Array.from({ length: 4000 }, (_, i) => (i * 7919).toString(36)).join(" ")}`);
  assert.match(trackerProblems(huge).join(), /over the 2 KB budget/);
});

test("sync writes a stale a.js, then --check passes; --check on a stale copy writes nothing", () => {
  const dir = mkdtempSync(join(tmpdir(), "tracker-"));
  const root = pathToFileURL(`${dir}/`);
  writeFileSync(join(dir, "a.js"), "old");
  assert.equal(sync({ root, source: SOURCE, check: true }), true);
  assert.equal(readFileSync(join(dir, "a.js"), "utf8"), "old", "--check writes nothing");
  assert.equal(sync({ root, source: SOURCE }), true);
  assert.equal(readFileSync(join(dir, "a.js"), "utf8"), SOURCE);
  assert.equal(sync({ root, source: SOURCE, check: true }), false);
  assert.throws(() => sync({ root, source: "<html>oops</html>" }), /the source a.js does not start/);
});

test("the a.js served here passes the same checks as a fresh copy", () => {
  assert.deepEqual(trackerProblems(readFileSync(new URL("../a.js", import.meta.url), "utf8")), []);
});

test("only the commit of a passing analytics deploy is copied", () => {
  const sha = "68c8253" + "0".repeat(33);
  assert.equal(deployedSha({ workflow_runs: [{ head_sha: sha }] }), sha);
  assert.equal(deployedSha({ workflow_runs: [] }), null);
  assert.equal(deployedSha({ message: "API rate limit exceeded" }), null);
  assert.equal(deployedSha({ workflow_runs: [{ head_sha: "main" }] }), null);
  assert.equal(sourceAt(sha), `https://raw.githubusercontent.com/flisk-sh/analytics/${sha}/public/a.js`);
  assert.equal(sourceAt(sha, "h.js"), `https://raw.githubusercontent.com/flisk-sh/analytics/${sha}/public/h.js`);
});

const EXTRA = "/* Flisk Analytics h.js */\n(function (f) {\nif (!f) return;\n})(window.flisk);\n";

test("h.js, which a.js loads, is checked and written next to a.js; a missing one is made", () => {
  assert.deepEqual(extraProblems(EXTRA), []);
  assert.match(extraProblems("<!doctype html><p>404</p>").join(), /does not start/);
  assert.match(extraProblems(EXTRA.replace("})(window.flisk);", "")).join(), /closing/);
  const dir = mkdtempSync(join(tmpdir(), "tracker-"));
  const root = pathToFileURL(`${dir}/`);
  assert.equal(sync({ root, source: EXTRA, target: "h.js", check: true }), true);
  assert.equal(sync({ root, source: EXTRA, target: "h.js" }), true);
  assert.equal(readFileSync(join(dir, "h.js"), "utf8"), EXTRA);
  assert.equal(sync({ root, source: EXTRA, target: "h.js", check: true }), false);
  assert.throws(() => sync({ root, source: "<html>oops</html>", target: "h.js" }), /the source h.js does not start/);
});
