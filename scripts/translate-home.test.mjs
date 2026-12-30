// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/translate-home.test.mjs
// A German visitor once got a short plain stand-in while English had the real home page. These keep the two the same page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { units } from './home-text.mjs';
import { LANGUAGES, pages, words } from './translate-home.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const ids = (html) => [...html.matchAll(/\bid="([^"{]+)"/g)].map((m) => m[1]);
// names, commands and counts that are the same in every language
const SAME = new Set(['flisk up', '{{ c.name }}, {{ c.commits }} commits', 'TubeHaus', 'Lekast', 'mfin.services', 'MakeOffer', 'Red Moon Digital', 'Bloomberg', 'Microsoft', 'Oracle', 'flisk import . {0}&amp;&amp;{1} flisk up', 'FliskOS', 'Flisk CLI', 'try flisk', 'Premium']);

test('the translated home pages are built from the English one and are not behind it', () => {
  for (const [path, text] of Object.entries(pages())) assert.equal(read(path), text, `${path}: run node scripts/translate-home.mjs`);
});

test('every text of the English home page has its words in each language', () => {
  const dict = words();
  const missing = ['index.html', '_includes/demo-box.html', '_includes/command-block.html']
    .flatMap((file) => units(read(file).replace(/^---\n[\s\S]*?\n---\n/, '')))
    .filter((unit) => !SAME.has(unit) && !LANGUAGES.every((lang) => dict[unit]?.[lang]));
  assert.deepEqual(missing, [], 'add these to scripts/home-words.json');
});

test('a translation keeps every link and value of its sentence', () => {
  for (const [english, said] of Object.entries(words())) {
    const holes = (s) => (s.match(/\{\d+\}/g) ?? []).sort();
    for (const lang of LANGUAGES) assert.deepEqual(holes(said[lang]), holes(english), `${lang}: ${english}`);
  }
});

test('each translated home page has the sections of the English one', () => {
  for (const lang of LANGUAGES) assert.deepEqual(ids(read(`${lang}/index.html`)), ids(read('index.html')), lang);
});
