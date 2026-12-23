// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/apex-csp.test.mjs
// The apex Worker sets the flisk.sh Content-Security-Policy. Every page loads the analytics tracker from
// _includes/flisk-analytics.html, and a.js then loads h.js from the same host, so script-src must allow that host,
// or the browser blocks the tracker. These tests drive the Worker with a stubbed globalThis.fetch.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import worker from "../workers/apex-headers/src/index.js";

async function cspOf(path) {
  const original = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response("<!doctype html><title>x</title>", { headers: { "Content-Type": "text/html; charset=utf-8" } });
  try {
    const res = await worker.fetch(new Request(`https://flisk.sh${path}`));
    return res.headers.get("Content-Security-Policy");
  } finally {
    globalThis.fetch = original;
  }
}

function directive(csp, name) {
  const part = csp.split(";").map((p) => p.trim().split(/\s+/)).find(([n]) => n === name);
  assert.ok(part, `the CSP must have ${name}`);
  return part.slice(1);
}

const tag = readFileSync(new URL("../_includes/flisk-analytics.html", import.meta.url), "utf8");
const trackerOrigin = new URL(tag.match(/\bsrc="([^"]+)"/)[1]).origin;

test("the tracker in _includes/flisk-analytics.html comes from analytics.flisk.si", () => {
  assert.equal(trackerOrigin, "https://analytics.flisk.si");
});

test("script-src allows the tracker host on every page", async () => {
  for (const path of ["/", "/pricing/", "/install/windows/"]) {
    const sources = directive(await cspOf(path), "script-src");
    assert.ok(sources.includes(trackerOrigin), `${path}: script-src must list ${trackerOrigin}, got ${sources.join(" ")}`);
  }
});

test("script-src stays a list of named hosts, with no wildcard", async () => {
  const sources = directive(await cspOf("/"), "script-src");
  assert.ok(!sources.some((s) => s === "*" || s === "https:" || s.includes("*")), `no wildcard in ${sources.join(" ")}`);
});

test("fonts come from this site: the CSP names no Google host and the layout links the self-hosted stylesheet", async () => {
  const csp = await cspOf("/");
  assert.ok(!/fonts\.(googleapis|gstatic)\.com/.test(csp), "the CSP must not list Google Fonts hosts");
  const layout = readFileSync(new URL("../_layouts/default.html", import.meta.url), "utf8");
  assert.ok(!/fonts\.(googleapis|gstatic)\.com/.test(layout), "the layout must not request Google Fonts");
  assert.ok(!/fontshare/.test(csp + layout), "no Fontshare host in the CSP or the layout");
  assert.ok(layout.includes('href="https://flisk.si/assets/fonts/flisk-sans.css?v=1"'), "the layout links the shared Flisk Sans stylesheet");
  const sheetHost = new URL("https://flisk.si/assets/fonts/flisk-sans.css").origin;
  assert.ok(directive(csp, "style-src").includes(sheetHost), "style-src allows that stylesheet");
  const fileHost = new URL("https://raw.githubusercontent.com/").origin;
  assert.ok(directive(csp, "font-src").includes(fileHost), "font-src allows its font files");
  for (const css of ["/fonts/jetbrainsmono.css"]) {
    assert.ok(layout.includes(`'${css}' | relative_url`), `the layout links ${css} through relative_url, so it resolves from every folder`);
    assert.ok(readFileSync(new URL(`..${css}`, import.meta.url), "utf8").includes("font-display: swap"));
  }
});

test("font-src allows the shared bar's fonts from flisk.si", async () => {
  const barFontHost = new URL("https://flisk.si/assets/fonts/bar/").origin;
  const sources = directive(await cspOf("/"), "font-src");
  assert.ok(sources.includes(barFontHost), `font-src must list ${barFontHost}, got ${sources.join(" ")}`);
});
