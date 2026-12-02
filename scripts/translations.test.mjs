// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/translations.test.mjs
// Each translated page must point at its English twin and back, and English stays the default.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const languages = [
  { code: 'zh', lang: 'zh-Hans', label: '中文', machineNote: /机器翻译/ },
  { code: 'de', lang: 'de', label: 'Deutsch', machineNote: /maschinell übersetzt/ },
  { code: 'fr', lang: 'fr', label: 'Français', machineNote: /traduite automatiquement/ },
];
const pages = [
  ['index.html', '/'],
  ['docs/quickstart/index.html', '/docs/quickstart/'],
];

for (const { code, lang, machineNote } of languages) {
  for (const [enFile, enUrl] of pages) {
    const url = `/${code}${enUrl}`;
    test(`${url} and ${enUrl} link to each other`, () => {
      assert.match(read(enFile), new RegExp(`^${code}_url: ${url}$`, 'm'));
      const page = read(`${code}/${enFile}`);
      assert.match(page, new RegExp(`^en_url: ${enUrl}$`, 'm'));
      assert.match(page, new RegExp(`^lang: ${lang}$`, 'm'));
      assert.match(page, machineNote, 'must say the text is machine translated');
      for (const other of languages.filter((l) => l.code !== code)) {
        assert.match(page, new RegExp(`^${other.code}_url: /${other.code}${enUrl}$`, 'm'), `lists its ${other.code} sibling`);
      }
    });
  }
}

test('layout emits en, x-default and one hreflang per language, and sets the page language', () => {
  const layout = read('_layouts/default.html');
  assert.match(layout, /<html lang="\{\{ page\.lang \| default: 'en' \}\}">/);
  for (const code of ['en', 'x-default', ...languages.map((l) => l.code)]) {
    assert.ok(layout.includes(`hreflang="${code}"`), code);
  }
  for (const { code, lang } of languages) {
    assert.ok(layout.includes(`page.lang == '${lang}'`), `translated ${code} page lists itself`);
  }
});

test('navigation shows a language switch per language and never redirects', () => {
  const nav = read('_includes/navigation.html');
  assert.match(nav, /page\.en_url/);
  for (const { code, label } of languages) {
    assert.match(nav, new RegExp(`page\\.${code}_url`));
    assert.ok(nav.includes(label), label);
  }
  assert.doesNotMatch(read('_layouts/default.html') + nav, /navigator\.language/);
});
