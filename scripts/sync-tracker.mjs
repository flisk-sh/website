// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
// Copies the analytics tracker into a.js (served at https://flisk.sh/a.js) from its one source, flisk-sh/analytics
// public/a.js. The copy here was updated by hand and fell behind. Edit the tracker at the source; this script, CI
// (--check) and a daily job that opens the pull request keep the copy in step.
//   node scripts/sync-tracker.mjs               write a.js
//   node scripts/sync-tracker.mjs --check       exit 1 if a.js differs from the source (writes nothing)
//   node scripts/sync-tracker.mjs --from <file> use a local copy of the source instead of the URL
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

export const SOURCE_URL = "https://raw.githubusercontent.com/flisk-sh/analytics/main/public/a.js";
export const TARGET = "a.js";

// Refuses a source that would break tracking on every Flisk site: an error page, a cut-off file, or a script that
// lost its opt-out or outgrew the 2 KB gzipped the sign-in page promises.
export function trackerProblems(src) {
  const problems = [];
  if (!src.startsWith("/* Flisk Analytics")) problems.push('does not start with "/* Flisk Analytics"');
  if (/<html|<!doctype/i.test(src)) problems.push("looks like an HTML page");
  if (!src.trimEnd().endsWith("})();")) problems.push("does not end with the closing })();");
  if (!src.includes("#flisk-ignore")) problems.push("lost the #flisk-ignore opt-out");
  const gz = gzipSync(src, { level: 9 }).length;
  if (gz >= 2048) problems.push(`is ${gz} bytes gzipped, over the 2 KB budget`);
  return problems;
}

export function sync({ root, source, check = false }) {
  const problems = trackerProblems(source);
  if (problems.length) throw new Error(`the source ${problems.join("; ")}`);
  const path = new URL(TARGET, root);
  if (readFileSync(path, "utf8") === source) return false;
  if (!check) writeFileSync(path, source);
  return true;
}

async function main() {
  const args = process.argv.slice(2);
  const from = args.includes("--from") ? args[args.indexOf("--from") + 1] : null;
  const check = args.includes("--check");
  let source;
  if (from) {
    source = readFileSync(from, "utf8");
  } else {
    const url = process.env.TRACKER_URL ?? SOURCE_URL;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url} answered ${res.status}`);
    source = await res.text();
  }
  const changed = sync({ root: new URL("../", import.meta.url), source, check });
  if (!changed) return console.log("a.js is in step with flisk-sh/analytics");
  console.log(check ? "a.js is out of step with flisk-sh/analytics: run node scripts/sync-tracker.mjs" : "a.js updated from flisk-sh/analytics");
  if (check) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`sync-tracker: ${err.message}`);
    process.exitCode = 2;
  });
}
