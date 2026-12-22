import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// The home page's first screen is one headline, one sentence, one command and one real picture.
// These tests read the source files, so they run without a Jekyll build.
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(join(root, file), "utf8");
const home = read("index.html");
const lead = home.slice(home.indexOf('<section class="aw-lead"'), home.indexOf("</section>", home.indexOf('<section class="aw-lead"')));

test("the first screen holds one headline, one sentence, the command and one picture", () => {
  assert.equal((home.match(/<h1[\s>]/g) || []).length, 1, "the home page has exactly one h1");
  assert.equal((lead.match(/<h1[\s>]/g) || []).length, 1, "and it sits in the first screen");
  assert.equal((lead.match(/<p class="aw-lead-sub">/g) || []).length, 1);
  assert.match(lead, /include demo-box\.html source="hero" compact=true/);
  assert.equal((lead.match(/<img\s/g) || []).length, 1);
  for (const gone of ["aw-agents-pill", "aw-trust", "aw-hero-proof", "data-count", "marquee"]) {
    assert.ok(!lead.includes(gone), `${gone} is not in the first screen`);
  }
});

test("the picture is a real file with its size set, so the page does not jump", () => {
  const img = lead.match(/<img\s[^>]*>/)[0];
  assert.match(img, /width="\d+" height="\d+"/);
  assert.match(img, /alt="[^"]{20,}"/);
  const files = [...lead.matchAll(/'(\/assets\/img\/home\/[^']+)'/g)].map((m) => m[1]);
  assert.ok(files.length >= 2);
  for (const file of new Set(files)) assert.ok(existsSync(join(root, file)), `${file} exists`);
});

test("sections keep their anchors and come in the agreed order", () => {
  const order = ["top", "adopters", "agent-loop", "play", "paths", "limits", "faq", "pricing", "sponsor", "waitlist", "try"];
  const at = order.map((id) => home.indexOf(`id="${id}"`));
  at.forEach((position, i) => assert.ok(position > -1, `#${order[i]} exists`));
  assert.deepEqual([...at].sort((a, b) => a - b), at, "sections are in order");
  for (const id of ["demo", "how-it-works", "replaces"]) assert.ok(home.includes(`id="${id}"`), `#${id} still exists`);
});

test("the scripts no longer drive the parts that were cut", () => {
  const main = read("assets/js/main.js");
  const journey = read("assets/js/home-journey.js");
  assert.ok(!main.includes("initSectionIndex"), "the section index bar is gone from main.js");
  assert.ok(!journey.includes("initPhoneBar"), "the phone sticky button is gone from home-journey.js");
  assert.ok(!home.includes("aw-index"), "and so is its markup");
  assert.ok(!home.includes("gsap"), "the home page loads no animation library");
  assert.ok(journey.includes("[data-paths], [data-tabs]"), "tabs still start from home-journey.js");
});

// Text a visitor reads: the markup before the page's own scripts, without comment lines and hidden form values.
// The form script and a Ruby test read those values, so they keep their dashes.
function visibleLines(html) {
  const start = html.indexOf('<div class="aw aw-home">');
  const end = html.indexOf("<script", start);
  return html
    .slice(start, end === -1 ? html.length : end)
    .split("\n")
    .filter((line) => !line.trim().startsWith("<!--"))
    .map((line) => {
      const parts = line.split('value="');
      return parts[0] + parts.slice(1).map((part) => part.slice(part.indexOf('"') + 1)).join("");
    });
}

test("visible home page text has no long dashes", () => {
  const lines = visibleLines(home);
  assert.ok(lines.length > 100, "the home markup was found");
  const bad = lines.filter((line) => line.includes("\u2014") || line.includes("\u2013"));
  assert.deepEqual(bad, [], "no em or en dash in visible text");
});

test("only the English home page takes the light family look", () => {
  const layout = read("_layouts/default.html");
  const block = layout.slice(layout.indexOf("{% if page.url == '/' %}\n  <!-- The English home page"));
  assert.match(block.slice(0, 600), /home-light\.css/);
  assert.match(layout, /\{% else %\} class="aw-light"\{% endif %\}>/);
  assert.ok(existsSync(join(root, "assets/fonts/flisk-sans/flisk-sans-latin.woff2")), "the family font is self-hosted");
  assert.ok(existsSync(join(root, "assets/fonts/flisk-sans/OFL.txt")), "with its licence");
  assert.ok(existsSync(join(root, "assets/img/home/light.webp")), "the green light picture is a local file");
  const css = read("assets/css/home-light.css");
  assert.ok(!/fonts\.googleapis|https?:\/\//.test(css), "the light look loads nothing from other hosts");
});

test("the phone tour crops the same FliskOS picture, inside its 1360 x 800 pixels", () => {
  assert.ok(lead.includes('class="aw-tour"'), "the tour sits in the first screen");
  assert.ok(lead.includes("--shot: url({{ '/assets/img/home/fliskos-agent-1360.webp'"), "it reuses the hero picture, so phones download nothing extra");
  assert.ok(!existsSync(join(root, "assets/img/home/agent-answer-phone.webp")), "the old phone close-up is gone");
  const crops = [...lead.matchAll(/--x: (\d+); --y: (\d+); --w: (\d+); --h: (\d+)/g)].map((m) => m.slice(1).map(Number));
  assert.equal(crops.length, 3, "three tiles");
  for (const [x, y, w, h] of crops) {
    assert.ok(x + w <= 1360 && y + h <= 800, `crop ${x},${y} ${w}x${h} stays inside the picture`);
  }
  for (const label of lead.matchAll(/class="aw-tour-crop"[^>]*>/g)) assert.match(label[0], /role="img" aria-label="[^"]+"/);
});

test("home motion moves things only without reduced motion, and never hides content for good", () => {
  const css = read("assets/css/home-light.css");
  const js = read("assets/js/main.js");
  const motion = css.slice(css.indexOf("/* ---------- Motion"));
  const free = motion.slice(0, motion.indexOf("@media (prefers-reduced-motion: no-preference)"));
  assert.ok(!/transform|translate|rotate|scale/.test(free.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes aw-(rise|settle)[^}]*\}[^}]*\}[^}]*\}/g, "")), "outside the no-preference block only opacity changes");
  assert.match(js, /function homeMotion/);
  assert.match(js, /classList\.contains\('aw-light'\)/, "motion runs on the light home page only");
  assert.match(js, /addEventListener\('scrollend', catchUp/, "parts skipped by a fast scroll are shown when scrolling stops");
});
