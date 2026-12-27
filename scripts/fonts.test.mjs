// flisk.sh has two text families: Flisk Sans for text and headings, JetBrains Mono for code and terminal output
// (flisk-sh/flisk-themes ADR 0001). This reads every page and stylesheet in the source and fails on a third one.
// The English home page adds Handjet for one word per heading (docs/adr/0002-the-home-page-in-the-shared-style.md).
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP_DIRS = new Set(['.git', '_site', 'node_modules', 'vendor', '.jekyll-cache', '.bundle', 'scripts', 'test']);
const ALLOWED = ['Flisk Sans', 'JetBrains Mono', 'bootstrap-icons'];
const ONLY_IN = { Handjet: ['assets/css/front.css', 'assets/css/inner.css'] };
// File -> why it may name another face. Keep this short.
const EXCEPTIONS = {
  'assets/css/bootstrap.purged.min.css': 'vendor file; style.css points its two font variables at the site families',
  'assets/images/flisk-social-card.svg': 'source of a share image, not page text; redrawing it needs the owner’s yes',
};

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return SKIP_DIRS.has(entry.name) ? [] : files(path);
    return /\.(css|html|svg|js|md)$/.test(entry.name) ? [path] : [];
  });
}

const first = (stack) => stack.replace(/&quot;|&#39;/g, "'").split(',')[0].replace(/!important/, '').trim().replace(/^['"]|['"]$/g, '');
const fine = (value) => /^(inherit|initial|unset)$/.test(value) || value.startsWith('var(') || ALLOWED.includes(value);

// Every family a file asks for: font-family declarations and attributes, the font shorthand, font custom properties.
function families(text, extension) {
  const found = [];
  const css = text.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of css.matchAll(/(?<![\w-])font-family["']?\s*:\s*([^;{}\n]+)/g)) found.push(match[1].replace(/^["'](?=['"A-Za-z])/, ''));
  for (const match of css.matchAll(/(?<![\w-])font-family="([^"]+)"/g)) found.push(match[1]);
  // Markdown prose says "font:" too, so it is not read. Scripts write CSS in strings (style.cssText).
  if (extension !== 'md' && extension !== 'svg') {
    for (const match of css.matchAll(/(?<![\w-])font\s*:\s*([^;{}"\n]+)/g)) {
      const shorthand = match[1].match(/(?:clamp\([^)]*\)|[\d.]+(?:px|rem|em|%|vw))(?:\s*\/\s*[\d.]+(?:px|rem|em)?)?\s+(.+)$/);
      if (shorthand) found.push(shorthand[1]);
    }
    for (const match of css.matchAll(/--(?:font-[\w-]*(?:body|display|mono|sans-serif|monospace)|bs-font-[\w-]+|sans|serif|mono|pixel)\s*:\s*([^;{}\n]+)/g)) found.push(match[1]);
  }
  return found;
}

test('pages and stylesheets use only Flisk Sans and JetBrains Mono', () => {
  const wrong = [];
  for (const path of files(ROOT)) {
    const name = relative(ROOT, path);
    if (EXCEPTIONS[name]) continue;
    const text = readFileSync(path, 'utf8');
    for (const stack of families(text, name.split('.').pop())) {
      if (!fine(first(stack)) && !ONLY_IN[first(stack)]?.includes(name)) wrong.push(`${name}: ${stack.trim().slice(0, 80)}`);
    }
    if (/fonts\.(googleapis|gstatic)\.com\/(css|s\/)/.test(text) && /<link|@import|url\(/.test(text)) {
      if (/(<link[^>]*|@import[^;]*|url\()[^>;)]*fonts\.(googleapis|gstatic)\.com\/(css|s\/)/.test(text)) wrong.push(`${name}: loads Google Fonts`);
    }
  }
  assert.deepEqual(wrong, []);
});

test('the guard sees each way of naming a face', () => {
  const sample = `a{font-family: Geist}b{font: 600 12px/1.4 'Inter', sans-serif}:root{--sans:-apple-system}<text font-family="Helvetica">`;
  assert.deepEqual(families(sample, 'html').map(first).filter((family) => !fine(family)).sort(), ['-apple-system', 'Geist', 'Helvetica', 'Inter']);
});

test('the exceptions still exist', () => {
  for (const name of Object.keys(EXCEPTIONS)) assert.ok(readFileSync(join(ROOT, name), 'utf8').length, name);
});

test('no font file or @font-face here: the one shared stylesheet brings both families', () => {
  const own = files(ROOT).filter((path) => !EXCEPTIONS[relative(ROOT, path)] && /@font-face\s*\{[^}]*(Flisk Sans|JetBrains Mono)/.test(readFileSync(path, 'utf8')));
  assert.deepEqual(own.map((path) => relative(ROOT, path)), []);
  assert.ok(!existsSync(join(ROOT, 'fonts')), 'fonts/ is back');
});
