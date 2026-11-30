// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node --test scripts/zh-translation.test.mjs
// The Chinese pages must point at their English twins and back, and English stays the default.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const pairs = [
  ['index.html', '/', 'zh/index.html', '/zh/'],
  ['docs/quickstart/index.html', '/docs/quickstart/', 'zh/docs/quickstart/index.html', '/zh/docs/quickstart/'],
];

for (const [enFile, enUrl, zhFile, zhUrl] of pairs) {
  test(`${zhUrl} and ${enUrl} link to each other`, () => {
    assert.match(read(enFile), new RegExp(`^zh_url: ${zhUrl}$`, 'm'));
    const zh = read(zhFile);
    assert.match(zh, new RegExp(`^en_url: ${enUrl}$`, 'm'));
    assert.match(zh, /^lang: zh-Hans$/m);
    assert.match(zh, /机器翻译/, 'must say the text is machine translated');
  });
}

test('layout emits en, zh and x-default hreflang and sets the page language', () => {
  const layout = read('_layouts/default.html');
  assert.match(layout, /<html lang="\{\{ page\.lang \| default: 'en' \}\}">/);
  for (const code of ['en', 'zh', 'x-default']) assert.ok(layout.includes(`hreflang="${code}"`), code);
});

test('navigation shows a language switch and never redirects', () => {
  const nav = read('_includes/navigation.html');
  assert.match(nav, /page\.zh_url/);
  assert.match(nav, /page\.en_url/);
  assert.doesNotMatch(read('_layouts/default.html') + nav, /navigator\.language/);
});
