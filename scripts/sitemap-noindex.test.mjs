import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { checkBuiltSite } from './check-seo.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const NOINDEX = /<meta\b(?=[^>]*\bname=["']robots["'])[^>]*noindex/i;

// Every folder that _config.yml keeps out of the sitemap with a default.
const config = readFileSync(`${root}_config.yml`, 'utf8');
const leftOut = config
  .split('- scope:')
  .filter((block) => /^\s+sitemap: false$/m.test(block))
  .map((block) => block.match(/path: "([^"]*)"/)?.[1]);

test('a page that says noindex is left out of the sitemap', () => {
  const pages = execFileSync('git', ['ls-files', '*.html'], { cwd: root, encoding: 'utf8' })
    .split('\n')
    .filter((file) => file && !file.startsWith('_'));
  const listed = pages.filter((file) => {
    const html = readFileSync(`${root}${file}`, 'utf8');
    if (!NOINDEX.test(html) || file === '404.html') return false;
    if (/^---\n[\s\S]*?\nsitemap: false\n[\s\S]*?---/.test(html)) return false;
    return !leftOut.some((path) => path && file.startsWith(`${path}/`));
  });
  assert.deepEqual(listed, []);
});

test('the check of the built site finds a noindex page in the sitemap', () => {
  const site = mkdtempSync(join(tmpdir(), 'sitemap-noindex-'));
  writeFileSync(join(site, 'sitemap.xml'), '<urlset><url><loc>https://flisk.sh/console/</loc></url></urlset>');
  mkdirSync(join(site, 'console'));
  writeFileSync(join(site, 'console', 'index.html'), '<meta name="robots" content="noindex" />');
  const problems = checkBuiltSite(site);
  assert.ok(problems.includes('https://flisk.sh/console/: says noindex, so leave it out of the sitemap'));
});
