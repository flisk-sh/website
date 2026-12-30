import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// The home page's first screen is one headline, one sentence, one command and the parts that command starts.
// These tests read the source files, so they run without a Jekyll build.
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(join(root, file), "utf8");
const home = read("index.html");
const start = home.indexOf('<section class="aw-lead');
const lead = home.slice(start, home.indexOf("</section>", start));

test("the first screen holds one headline, one sentence, the command and the parts", () => {
  assert.equal((home.match(/<h1[\s>]/g) || []).length, 1, "the home page has exactly one h1");
  assert.equal((lead.match(/<h1[\s>]/g) || []).length, 1, "and it sits in the first screen");
  assert.equal((lead.match(/<p class="aw-lead-sub">/g) || []).length, 1);
  assert.match(lead, /include demo-box\.html source="hero" compact=true/);
  assert.match(lead, /<button type="button" class="fr-part is-ok"/, "without scripts every part stands as ready");
  assert.ok(lead.indexOf("demo-box.html") < lead.indexOf("fr-flow"), "the command comes before the picture on a phone");
  for (const gone of ["aw-trust", "aw-proof", "data-count"]) assert.ok(!lead.includes(gone), `${gone} is not in the first screen`);
});

test("sections keep their anchors and come in the agreed order", () => {
  const order = ["top", "paths", "adopters", "parts", "file", "agent-loop", "play", "tools", "scale", "starters", "limits", "faq", "pricing", "sponsor", "waitlist", "try"];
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

test("only the home page and its translations take the shared look, and it loads nothing from other hosts", () => {
  const layout = read("_layouts/default.html");
  assert.equal((layout.match(/front\.css/g) || []).length, 1);
  assert.match(layout, /\{% if page\.url == '\/' or page\.home %\}[^%]*front\.css/);
  assert.match(layout, /<body\{% if page\.url == '\/' or page\.home %\} class="front"\{% else %\}/);
  for (const file of ["assets/css/front.css", "assets/js/front.js", "assets/js/front-mark.js"]) {
    const hosts = [...read(file).matchAll(/https?:\/\/[^\s'")]+/g)].map((m) => m[0]).filter((url) => url !== "http://www.w3.org/2000/svg");
    assert.deepEqual(hosts, [], file);
  }
  for (const file of ["assets/fonts/handjet.woff2", "assets/fonts/handjet.LICENSE.txt", "assets/vendor/three-0.128.0.min.js", "assets/vendor/three.LICENSE.txt"]) {
    assert.ok(existsSync(join(root, file)), `${file} exists`);
  }
});

test("every page has the shared Flisk bar and footer, and no second footer of our own", () => {
  const layout = read("_layouts/default.html");
  assert.match(layout, /<script src="https:\/\/flisk\.si\/assets\/bar\.js"/);
  assert.match(layout, /<script src="https:\/\/flisk\.si\/assets\/footer\.js" defer><\/script>/);
  // footer.js adds nothing to a page that already has a footer.foot or a flisk-footer.
  assert.ok(!/<flisk-footer|class="foot"|<footer|site-footer|include footer/.test(layout));
  // The shared footer has only flisk.si links, so the header menu links the pages it does not know.
  for (const page of ["/setup/", "/about/", "/contact/", "/privacy/"]) assert.ok(read("_includes/navigation.html").includes(`'${page}'`), page);
});

test("the page stands still for people who ask for less motion", () => {
  const css = read("assets/css/front.css");
  assert.match(css.slice(css.lastIndexOf("@media")), /prefers-reduced-motion: reduce\) \{\n {2}\.front \*[^}]*animation: none !important; transition: none !important;/);
  assert.match(read("assets/js/front.js"), /if \(!calm\.matches\) play\(-1\)/, "the example does not run by itself");
  assert.match(read("assets/js/front-mark.js"), /if \(!calm\.matches\) frame = requestAnimationFrame/, "and the mark does not turn");
});
