// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
// A step above the FliskOS demo that is pressed before the demo has loaded runs once it has (it used to be lost, and the button still said "done").
//   node --test scripts/home-stage-early-press.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const ORIGIN = "https://flisk.sh";

function target() {
  const heard = {};
  return { addEventListener: (type, fn) => (heard[type] ??= []).push(fn), fire: (type, event) => (heard[type] || []).forEach((fn) => fn(event)) };
}

// The home page's script and the demo's script, joined by postMessage like the page and its frame.
function stage() {
  const clicked = [], drawn = new Set(), mutations = [];
  const page = target(), demo = target(), guide = target();
  const setTimeout = (fn) => fn();
  const sender = (to, source) => (data, origin) => { assert.equal(origin, ORIGIN); to.fire("message", { data, origin, source }); };
  const frameWindow = { postMessage: sender(demo, page) };
  page.postMessage = sender(page, frameWindow);
  const frame = { contentWindow: frameWindow };
  const box = { querySelector: () => ({}), querySelectorAll: () => [] };
  guide.querySelectorAll = () => [];
  const found = { "[data-stage-frame]": frame, "[data-stage-guide]": guide, "[data-stage]": box };
  Object.assign(page, { location: { origin: ORIGIN, hash: "" }, matchMedia: () => ({ matches: false }) });
  vm.runInNewContext(read("assets/js/home-journey.js"), { window: page, document: { querySelector: (s) => found[s] ?? null, querySelectorAll: () => [], addEventListener() {} } });

  const load = () => {
    Object.assign(demo, { location: { origin: ORIGIN }, fetch() {}, setTimeout, parent: page, top: page, self: demo,
      FLISK_SAMPLE: { projects: [{ id: "o1", name: "orders-app", resources: [] }], state: {}, thread: { id: "t1" } } });
    const document = { documentElement: {}, querySelectorAll: () => [], querySelector: (s) => (drawn.has(s) ? { click: () => clicked.push(s) } : null) };
    class MutationObserver { constructor(fn) { this.fn = fn; } observe() { mutations.push(this); } disconnect() { mutations.splice(mutations.indexOf(this), 1); } }
    vm.runInNewContext(read("console/sample.js"), { window: demo, document, MutationObserver });
  };
  const PROJECT = '[data-select-project="o1"]', LOGS = '[data-action="logs"][data-project="o1"][data-name="api"]';
  const draw = () => { drawn.add(PROJECT).add(LOGS); [...mutations].forEach((m) => m.fn()); };
  const press = (step) => { const button = { dataset: { stageStep: step }, classList: { add() {} } }; guide.fire("click", { target: { closest: () => button } }); };
  return { load, draw, press, clicked, LOG_STEPS: [PROJECT, LOGS] };
}

test("a step pressed before the demo has loaded runs once when it is ready", () => {
  const s = stage();
  s.press("logs");
  s.load();
  assert.deepEqual(s.clicked, []);
  s.draw();
  assert.deepEqual(s.clicked, s.LOG_STEPS);
  s.draw();
  assert.deepEqual(s.clicked, s.LOG_STEPS, "only once");
});

test("a step pressed after the script ran but before the projects are drawn is kept too, and only the last one", () => {
  const s = stage();
  s.load();
  s.press("project");
  s.press("logs");
  s.draw();
  assert.deepEqual(s.clicked, s.LOG_STEPS);
});

test("a step pressed when the demo is ready runs at once", () => {
  const s = stage();
  s.load();
  s.draw();
  assert.deepEqual(s.clicked, []);
  s.press("logs");
  assert.deepEqual(s.clicked, s.LOG_STEPS);
});
