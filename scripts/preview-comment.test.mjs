// node --test scripts/preview-comment.test.mjs
import assert from "node:assert/strict";
import { mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { body, main, pagesAt, stateOf } from "../.github/preview/comment.mjs";

const SHA = "5f33661".padEnd(40, "0");
const run = (more = {}) => ({ status: "completed", conclusion: "success", head_sha: SHA, head_branch: "fix", html_url: "https://github.com/o/r/actions/runs/1", head_repository: { id: 7, full_name: "o/r", owner: { login: "o" } }, ...more });
const pull = { number: 5, head: { sha: SHA, repo: { id: 7 } } };
const URL_ = "https://pr-5--r-o.flisk.sh";

function fake({ pulls = [pull], comments = [], ship = () => Response.json({ url: URL_ }, { status: 201 }) } = {}) {
  const calls = [], sent = [];
  const github = async (method, path, data) => {
    calls.push({ method, path, data });
    if (path.includes("/pulls?")) return pulls;
    if (method === "GET") return comments.slice((Number(/&page=(\d+)/.exec(path)[1]) - 1) * 100).slice(0, 100);
    return {};
  };
  return { github, calls, sent, ship: async (...a) => { sent.push(a); return ship(); }, writes: () => calls.filter((c) => c.method !== "GET") };
}
const say = (gh, r = run(), pages = "pages") => main({ event: { workflow_run: r }, repo: "o/r", github: gh.github, ship: gh.ship, pages: () => pages });
const mine = { id: 900, user: { login: "github-actions[bot]" }, body: body("building", { repo: "o/r", sha: SHA, logUrl: "u" }) };

test("a finished build is sent to Ship, and the comment has its link", async () => {
  const gh = fake();
  await say(gh);
  assert.deepEqual(gh.sent, [["POST", 5, "pages"]]);
  const [w] = gh.writes();
  assert.deepEqual([w.method, w.path], ["POST", "repos/o/r/issues/5/comments"]);
  assert.match(w.data.body, /preview of \*r\* is ready[^]*5f336610{33}[^]*https:\/\/pr-5--r-o\.flisk\.sh/i);
  assert.match(w.data.body, /<img src="https:\/\/pr-5--r-o\.flisk\.sh\/\.ship\/qr\.svg"/);
});

test("without room on Ship, without an answer or without pages it says coming soon, and why", async () => {
  for (const [ship, pages, why] of [
    [() => Response.json({ error: "the room for previews is full" }, { status: 429 }), "p", /coming soon[^]*the room for previews is full/],
    [() => { throw new Error("down"); }, "p", /coming soon[^]*did not answer/],
    [() => new Response("<html>", { status: 502 }), "p", /coming soon[^]*did not answer/],
    [undefined, null, /coming soon[^]*left no pages/],
  ]) {
    const gh = fake({ ship });
    await say(gh, run(), pages);
    assert.match(gh.writes()[0].data.body, why);
    assert.doesNotMatch(gh.writes()[0].data.body, /flisk\.sh/);
  }
});

test("a fork gets coming soon and nothing is sent", async () => {
  const gh = fake({ pulls: [{ number: 5, head: { sha: SHA, repo: { id: 8 } } }] });
  await say(gh, run({ head_repository: { id: 8, full_name: "someone/r", owner: { login: "someone" } } }));
  assert.deepEqual(gh.sent, []);
  assert.match(gh.writes()[0].data.body, /coming soon[^]*fork/);
});

test("the next push updates the same comment", async () => {
  const old = Array.from({ length: 100 }, (_, id) => ({ id, user: { login: "x" }, body: "hi" }));
  const gh = fake({ comments: [...old, mine] });
  await say(gh, run({ status: "in_progress", conclusion: null }));
  assert.deepEqual(gh.writes().map((w) => [w.method, w.path]), [["PATCH", "repos/o/r/issues/comments/900"]]);
  assert.match(gh.writes()[0].data.body, /building/);
});

test("closing takes the preview away, and writes no first comment", async () => {
  const closing = run({ conclusion: "skipped" });
  const gh = fake({ comments: [mine] });
  await say(gh, closing);
  assert.deepEqual(gh.sent, [["DELETE", 5]]);
  assert.match(gh.calls[0].path, /state=closed/);
  assert.match(gh.writes()[0].data.body, /removed/);
  const quiet = fake();
  await say(quiet, closing);
  assert.deepEqual(quiet.writes(), []);
});

test("somebody else's comment with the mark is not touched", async () => {
  const gh = fake({ comments: [{ id: 1, user: { login: "mallory" }, body: "<!-- gel:preview --> hi" }] });
  await say(gh);
  assert.equal(gh.writes()[0].method, "POST");
});

test("an older commit, and a branch of the same name elsewhere, are not published", async () => {
  for (const head of [{ sha: "a".repeat(40), repo: { id: 7 } }, { sha: SHA, repo: { id: 8 } }, { sha: SHA, repo: null }]) {
    const gh = fake({ pulls: [{ number: 5, head }] });
    await say(gh);
    assert.deepEqual([gh.writes(), gh.sent], [[], []]);
  }
});

test("a build that a newer push cancelled says nothing; a failed one says so", async () => {
  assert.equal(stateOf(run({ conclusion: "cancelled" })), null);
  assert.equal(stateOf(run({ conclusion: "timed_out" })), "failed");
  const gh = fake();
  await say(gh, run({ conclusion: "failure" }));
  assert.match(gh.writes()[0].data.body, /failed to build/);
});

test("a branch name cannot change the request", async () => {
  const gh = fake();
  await say(gh, run({ head_branch: "a&state=all#x" }));
  assert.ok(gh.calls[0].path.includes("head=o%3Aa%26state%3Dall%23x&"));
});

test("a link in place of the pages is not followed", () => {
  const dir = mkdtempSync(join(tmpdir(), "p-"));
  writeFileSync(join(dir, "real"), "x");
  symlinkSync(join(dir, "real"), join(dir, "link"));
  assert.equal(String(pagesAt(join(dir, "real"))), "x");
  assert.equal(pagesAt(join(dir, "link")), null);
  assert.equal(pagesAt(join(dir, "none")), null);
});
