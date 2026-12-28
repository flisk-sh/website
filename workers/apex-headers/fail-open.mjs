// Run after each deploy (deploy.yml, after_deploy). The account's free plan stops every Worker at 100,000 requests a day. The site behind
// this one is GitHub Pages, so past the limit its routes "fail open": Cloudflare passes a visitor on to the site instead of answering error
// 1027 (developers.cloudflare.com/workers/platform/limits/). What the Worker adds, such as headers and Markdown, is missing until 00:00 UTC.
// `wrangler deploy` writes the routes again and cannot set this, so it is set after every deploy, and read back.
// Needs CLOUDFLARE_API_TOKEN (Workers Routes Write, Zone Read).
const API = "https://api.cloudflare.com/client/v4";

/** An id from an answer goes into the next address, so it has to look like one of Cloudflare's. */
const safeId = (id) => {
  if (!/^[0-9a-f]{32}$/.test(id)) throw new Error("Cloudflare answered an id that is not 32 hex characters");
  return encodeURIComponent(id);
};

// Cloudflare can answer with the old setting for a few seconds after it took the new one. On December 28, 2026 a good deploy went red by that.
const WAITS_MS = [2_000, 5_000, 10_000, 20_000];
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Turns fail open on for every route of the Worker in the zone; returns their patterns. */
export async function failOpen(zone, worker, { token, fetchFn = fetch, wait = sleep } = {}) {
  const cf = async (path, init = {}) => {
    const res = await fetchFn(API + path, { ...init, headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, signal: AbortSignal.timeout(20_000) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) throw new Error(`Cloudflare answered ${res.status}: ${(json.errors ?? []).map((e) => e.message).join("; ")}`);
    return json.result;
  };
  const zones = await cf(`/zones?name=${encodeURIComponent(zone)}`);
  if (zones.length !== 1) throw new Error(`Zone ${zone}: expected one, found ${zones.length}`);
  const base = `/zones/${safeId(zones[0].id)}/workers/routes`;
  const routes = async () => (await cf(base)).filter((r) => r.script === worker);
  const found = await routes();
  if (!found.length) throw new Error(`${worker} has no route on ${zone}`);
  for (const { id, pattern } of found.filter((r) => r.request_limit_fail_open !== true))
    await cf(`${base}/${safeId(id)}`, { method: "PUT", body: JSON.stringify({ pattern, script: worker, request_limit_fail_open: true }) });
  let after = await routes();
  const closedOf = (list) => list.filter((r) => r.request_limit_fail_open !== true);
  for (const ms of WAITS_MS) {
    if (after.length === found.length && !closedOf(after).length) break;
    await wait(ms);
    after = await routes();
  }
  const closed = closedOf(after);
  if (after.length !== found.length || closed.length) throw new Error(`Not fail open after the change: ${closed.map((r) => r.pattern).join(", ") || "a route is gone"}`);
  return after.map((r) => r.pattern);
}

if (import.meta.main ?? process.argv[1]?.endsWith("fail-open.mjs")) {
  console.log(`fail open: ${(await failOpen("flisk.sh", "flisk-apex-headers", { token: process.env.CLOUDFLARE_API_TOKEN })).join(", ")}`);
}
