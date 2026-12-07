import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkIcons } from "./bootstrap-icons.mjs";

function builtSite(context) {
  const site = mkdtempSync(join(tmpdir(), "flisk-icon-check-"));
  context.after(() => rmSync(site, { recursive: true, force: true }));
  for (const folder of ["assets/css", "assets/fonts", "assets/js"]) {
    mkdirSync(join(site, folder), { recursive: true });
  }
  writeFileSync(join(site, "index.html"), '<link rel="stylesheet" href="/assets/css/bootstrap-icons.subset.css"><i class="bi bi-copy"></i>');
  writeFileSync(join(site, "assets/js/main.js"), `button.innerHTML = '<i class="bi bi-check"></i>';`);
  writeFileSync(join(site, "assets/css/bootstrap-icons.subset.css"), '.bi-copy::before{content:"\\f759"}\n.bi-check::before{content:"\\f26e"}');
  writeFileSync(join(site, "assets/fonts/bootstrap-icons.subset.woff2"), "wOF2");
  return site;
}

test("the built icon subset covers both HTML and JavaScript classes", (context) => {
  const site = builtSite(context);
  assert.equal(checkIcons(site).count, 2);
});

test("adding an icon without regenerating the subset fails with its name", (context) => {
  const site = builtSite(context);
  mkdirSync(join(site, "docs"));
  writeFileSync(join(site, "docs/index.html"), '<i class="bi bi-arrow-right"></i>');
  assert.throws(() => checkIcons(site), /missing: arrow-right/);
});

test("a CDN reference or an over-budget font fails the built-site check", (context) => {
  const site = builtSite(context);
  const html = join(site, "cdn.html");
  writeFileSync(html, '<noscript><link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.2/font/bootstrap-icons.min.css"></noscript>');
  assert.throws(() => checkIcons(site), /CDN reference/);
  writeFileSync(html, "");
  writeFileSync(join(site, "assets/fonts/bootstrap-icons.subset.woff2"), "wOF2" + "x".repeat(15_000));
  assert.throws(() => checkIcons(site), /15 KB budget/);
});
