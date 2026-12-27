import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// The home page counts the lists in _data/home.yml. These tests keep the lists, the pictures and the other numbers in step.
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(join(root, file), "utf8");
const data = read("_data/home.yml");
const flisk = read("_data/flisk.yml");

// The text of one top-level key, up to the next one.
function section(key) {
  const match = data.match(new RegExp(`^${key}:[\\s\\S]*?(?=^[a-z_]+:|(?![\\s\\S]))`, "m"));
  assert.ok(match, `${key} is in home.yml`);
  return match[0].split("\n").filter((line) => !line.trim().startsWith("#")).join("\n");
}
const list = (text) => text.split(",").map((item) => item.trim()).filter(Boolean);
const inline = (key) => list(section(key).match(/\[([^\]]*)\]/)[1]);
const number = (key) => Number(flisk.match(new RegExp(`^${key}: (\\d+)`, "m"))[1]);

const tools = [...section("tools").matchAll(/items: \[([^\]]*)\]/g)].flatMap((m) => list(m[1]));
const starters = [...section("starters").matchAll(/\{ key: ([\w-]+),.*?icon: ([\w/-]+)/g)].map((m) => ({ key: m[1], icon: m[2] }));

test("the agent tools are as many as flisk.yml says, each once", () => {
  assert.equal(tools.length, number("mcp_tools"));
  assert.equal(new Set(tools).size, tools.length);
});

test("/agents/ names every tool too: seven cards and the rest in one list", () => {
  const agents = read("agents/index.html");
  const rest = [...agents.match(/<ul class="ag-more-list"[\s\S]*?<\/ul>/)[0].matchAll(/<li>(\w+)<\/li>/g)].map((m) => m[1]);
  assert.equal(rest.length, number("mcp_tools_more"));
  assert.deepEqual(rest.filter((name) => !tools.includes(name)), []);
});

test("the building blocks add up to the 93 of the CLI's own ecosystem picture", () => {
  const blocks = (section("blocks").match(/- \{ name:/g) || []).length;
  assert.equal(blocks + inline("types").length + tools.length + inline("starters_all").length, 93);
});

test("every starter shown is a real one and has its icon", () => {
  const all = inline("starters_all");
  assert.equal(new Set(all).size, all.length);
  assert.ok(starters.length > 5);
  for (const { key, icon } of starters) {
    assert.ok(all.includes(key), `${key} is in starters_all`);
    assert.ok(existsSync(join(root, `assets/img/${icon}.svg`)), `${icon}.svg exists`);
  }
});

test("every logo is in the sprite, and the sprite holds no unused one", () => {
  const drawn = new Set([...read("assets/img/home/tools.svg").matchAll(/<symbol[^>]* id="([^"]+)"/g)].map((m) => m[1]));
  const used = new Set([
    ...[...data.matchAll(/logo: ([\w-]+)/g)].map((m) => m[1]),
    ...[...data.matchAll(/logos: \[([^\]]*)\]/g)].flatMap((m) => list(m[1])),
  ]);
  assert.ok(used.size > 30);
  assert.deepEqual([...used].filter((id) => !drawn.has(id)), [], "missing from the sprite");
  assert.deepEqual([...drawn].filter((id) => !used.has(id)), [], "unused in the sprite");
});

test("every part of the example app is a kind the CLI knows, with its own error line", () => {
  const parts = [...section("parts").matchAll(/\{ id: (\w+),.*?bad: "([^"]+)" \}/g)];
  assert.equal(parts.length, 9);
  assert.equal(new Set(parts.map((m) => m[2])).size, 9);
});
