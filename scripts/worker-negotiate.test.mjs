// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/worker-negotiate.test.mjs
// The apex Worker negotiates Markdown and JSON at the edge. These tests import the pure helpers and drive the
// Worker's default export with a stubbed globalThis.fetch, so nothing touches the network.
import assert from "node:assert/strict";
import { test } from "node:test";

import worker from "../workers/apex-headers/src/index.js";
import {
  jsonNotFound,
  markdownNotFound,
  mergeVary,
  wantsMarkdown,
} from "../workers/apex-headers/src/negotiate.js";

function urlOf(input) {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

function installFetch(handler) {
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init) => handler(urlOf(input), input, init);
  return () => {
    globalThis.fetch = original;
  };
}

function request(path, accept) {
  return new Request(`https://flisk.sh${path}`, { headers: accept ? { Accept: accept } : {} });
}

function varyHasAccept(value) {
  return String(value || "")
    .split(",")
    .some((token) => token.trim().toLowerCase() === "accept");
}

test("wantsMarkdown prefers text/markdown only when it beats or ties text/html", () => {
  assert.equal(wantsMarkdown("text/markdown"), true);
  assert.equal(wantsMarkdown("text/markdown, text/html;q=0.5"), true);
  assert.equal(wantsMarkdown("text/markdown;q=1, text/html;q=1"), true);
  assert.equal(wantsMarkdown("text/html"), false);
  assert.equal(wantsMarkdown("text/html, text/markdown;q=0.5"), false);
  assert.equal(wantsMarkdown("text/markdown;q=0"), false);
  assert.equal(wantsMarkdown(""), false);
  assert.equal(wantsMarkdown(null), false);
});

test("mergeVary keeps existing tokens and adds Accept once", () => {
  assert.equal(mergeVary("Accept-Encoding"), "Accept-Encoding, Accept");
  assert.equal(mergeVary("accept-encoding, Accept"), "accept-encoding, Accept");
  assert.equal(mergeVary("Accept-Language, Origin"), "Accept-Language, Origin, Accept");
  assert.equal(mergeVary(""), "Accept");
  assert.equal(mergeVary(null), "Accept");
});

test("the 404 bodies explain the error and link the docs, llms.txt and sitemap", () => {
  const markdown = markdownNotFound("/nope", "flisk.sh");
  assert.ok(markdown.length > 20);
  assert.match(markdown, /https:\/\/flisk\.sh\/docs\//);
  assert.match(markdown, /https:\/\/flisk\.sh\/llms\.txt/);
  assert.match(markdown, /https:\/\/flisk\.sh\/sitemap\.xml/);

  const json = jsonNotFound("/api/nope", "flisk.sh");
  assert.equal(json.error.code, "not_found");
  assert.match(json.error.message, /\/api\/nope/);
  assert.match(json.error.hint, /https:\/\/flisk\.sh\/openapi\.json/);
});

test("markdown 200 on / serves the Markdown mirror with the origin status", async () => {
  const restore = installFetch((url) => {
    if (new URL(url).pathname.endsWith("/index.md")) {
      return new Response("# Flisk CLI\n\nRun your whole app with one command.\n", {
        status: 200,
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
      });
    }
    return new Response("<html><body>home</body></html>", {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8", Vary: "Accept-Encoding" },
    });
  });
  try {
    const res = await worker.fetch(request("/", "text/markdown"));
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /^text\/markdown/);
    assert.match(await res.text(), /# Flisk CLI/);
    assert.match(res.headers.get("vary"), /Accept-Encoding/);
    assert.ok(varyHasAccept(res.headers.get("vary")));
    assert.match(res.headers.get("content-security-policy"), /default-src 'self'/);
  } finally {
    restore();
  }
});

test("markdown 404 keeps the status and returns a helpful Markdown body", async () => {
  const restore = installFetch(() => new Response("not found", { status: 404 }));
  try {
    const res = await worker.fetch(request("/no-such-page", "text/markdown"));
    assert.equal(res.status, 404);
    assert.match(res.headers.get("content-type"), /^text\/markdown; charset=utf-8/);
    const body = await res.text();
    assert.ok(body.length > 20);
    assert.match(body, /https:\/\/flisk\.sh\/docs\//);
    assert.match(body, /https:\/\/flisk\.sh\/llms\.txt/);
    assert.match(body, /https:\/\/flisk\.sh\/sitemap\.xml/);
    assert.ok(varyHasAccept(res.headers.get("vary")));
  } finally {
    restore();
  }
});

test("JSON 404 under /api/* is structured, even when the origin answers something else", async () => {
  const restore = installFetch(() => new Response("not found", { status: 404 }));
  try {
    const res = await worker.fetch(request("/api/nope", "text/html"));
    assert.equal(res.status, 404);
    assert.match(res.headers.get("content-type"), /^application\/json; charset=utf-8/);
    const parsed = JSON.parse(await res.text());
    assert.equal(parsed.error.code, "not_found");
    assert.match(parsed.error.message, /\/api\/nope/);
    assert.match(parsed.error.hint, /openapi\.json/);
  } finally {
    restore();
  }
});

test("HTML passes through unchanged with the security headers", async () => {
  const html = "<html><body>docs</body></html>";
  const restore = installFetch(
    () =>
      new Response(html, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", Vary: "Accept-Encoding" },
      }),
  );
  try {
    const res = await worker.fetch(request("/docs/", "text/html"));
    assert.equal(res.status, 200);
    assert.equal(await res.text(), html);
    assert.match(res.headers.get("content-type"), /^text\/html/);
    assert.match(res.headers.get("vary"), /Accept-Encoding/);
    assert.ok(varyHasAccept(res.headers.get("vary")));
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("strict-transport-security"), "max-age=31536000; includeSubDomains");
    assert.match(res.headers.get("content-security-policy"), /default-src 'self'/);
  } finally {
    restore();
  }
});

for (const [name, path] of [["sitemap", "/sitemap.xml"], ["home page", "/"]]) test(`a new ${name} shows within 10 minutes, past the 4 hours Cloudflare keeps the old one`, async (t) => {
  const asked = [];
  const restore = installFetch((url) => {
    asked.push(url);
    return new Response("<urlset/>", { headers: { "Content-Type": "application/xml", "Cache-Control": "max-age=14400" } });
  });
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  try {
    const first = await worker.fetch(request(path));
    assert.equal(first.headers.get("Cache-Control"), "public, max-age=600");
    assert.equal(await first.text(), "<urlset/>");
    await worker.fetch(request(path));
    t.mock.timers.tick(600_000);
    await worker.fetch(request(path));
    assert.match(asked[0].replace(`https://flisk.sh${path}`, ""), /^\?v=\d+$/);
    assert.equal(asked[1], asked[0]);
    assert.notEqual(asked[2], asked[0]);
    const page = await worker.fetch(request("/about/"));
    assert.equal(asked[3], "https://flisk.sh/about/");
    assert.equal(page.headers.get("Cache-Control"), "max-age=14400");
  } finally {
    restore();
  }
});
