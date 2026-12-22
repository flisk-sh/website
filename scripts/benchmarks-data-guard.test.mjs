import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const html = readFileSync(new URL("../benchmarks/index.html", import.meta.url), "utf8");
const DEFAULT = "https://raw.githubusercontent.com/flisk-sh/flisk/benchmarks-data/stack-timings/latest.json";

// Evaluate the page's own ?data= guard line with a given query value.
function pick(qd) {
  const line = html.match(/const DATA = .*;/)?.[0];
  assert.ok(line, "DATA guard is defined");
  return new Function("qd", "DEFAULT", `${line}; return DATA;`)(qd, DEFAULT);
}

test("benchmarks ?data= accepts same-site paths and flisk-sh raw URLs", () => {
  for (const good of ["/data.json", "/benchmarks/x.json", "https://raw.githubusercontent.com/flisk-sh/flisk/x/latest.json"]) {
    assert.equal(pick(good), good);
  }
});

test("benchmarks ?data= rejects protocol-relative and backslash URLs", () => {
  for (const bad of ["//evil.com/x", "/\\evil.com/x", "https://evil.com/x", "https://raw.githubusercontent.com/other/x.json", "javascript:alert(1)", "", null]) {
    assert.equal(pick(bad), DEFAULT, String(bad));
  }
});
