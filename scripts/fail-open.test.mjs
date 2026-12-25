import { test } from "node:test";
import assert from "node:assert/strict";
import { failOpen } from "../workers/apex-headers/fail-open.mjs";

const hex = (c) => c.repeat(32);
const cloudflare = (routes, { keep = false } = {}) => {
  const puts = [];
  const fetchFn = async (url, init = {}) => {
    const path = url.split("/client/v4")[1];
    let result;
    if (path.startsWith("/zones?name=")) result = [{ id: hex("f") }];
    else if (init.method === "PUT") {
      const body = JSON.parse(init.body), route = routes.find((r) => path.endsWith(`/routes/${r.id}`));
      puts.push(body);
      if (!keep) Object.assign(route, body);
      result = route;
    } else result = routes;
    return { ok: true, status: 200, json: async () => ({ success: true, result }) };
  };
  return { fetchFn, puts };
};

test("only this Worker's routes are changed, and pattern and Worker stay", async () => {
  const cf = cloudflare([
    { id: hex("a"), pattern: "x.y/*", script: "edge", request_limit_fail_open: false },
    { id: hex("b"), pattern: "x.y/assets/*", request_limit_fail_open: false },
    { id: hex("c"), pattern: "www.x.y/*", script: "edge", request_limit_fail_open: true },
  ]);
  assert.deepEqual(await failOpen("x.y", "edge", { token: "t", fetchFn: cf.fetchFn }), ["x.y/*", "www.x.y/*"]);
  assert.deepEqual(cf.puts, [{ pattern: "x.y/*", script: "edge", request_limit_fail_open: true }]);
});

test("it fails when Cloudflare did not keep the setting, or when there is no route", async () => {
  const cf = cloudflare([{ id: hex("a"), pattern: "x.y/*", script: "edge", request_limit_fail_open: false }], { keep: true });
  await assert.rejects(failOpen("x.y", "edge", { token: "t", fetchFn: cf.fetchFn }), /Not fail open/);
  await assert.rejects(failOpen("x.y", "other", { token: "t", fetchFn: cf.fetchFn }), /no route/);
});

test("an id that is not Cloudflare's never reaches an address", async () => {
  const cf = cloudflare([{ id: "../../user", pattern: "x.y/*", script: "edge", request_limit_fail_open: false }]);
  await assert.rejects(failOpen("x.y", "edge", { token: "t", fetchFn: cf.fetchFn }), /32 hex/);
  assert.deepEqual(cf.puts, []);
});
