// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
//   node scripts/translate-home.mjs          write the German, French and Chinese home pages
//   node scripts/translate-home.mjs --check  fail when they are behind the English page
// The translated home pages are the English page with other words: index.html, its two includes and its data, with the
// text from scripts/home-words.json. Nothing in de/, fr/, zh/index.html, _includes/i18n/ or _data/i18n_home/ is edited by hand.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { translate } from './home-text.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(ROOT + p, 'utf8');
export const LANGUAGES = ['de', 'fr', 'zh', 'es'];
const INCLUDES = ['demo-box.html', 'command-block.html'];
const DATA = ['home', 'loop', 'benchmarks'];
const TRANSLATED_KEYS = new Set(['name', 'what', 'text', 'title', 'verb', 'tab', 'proof', 'link_text', 'row_suffix']);

const NOTES = {
  de: 'Diese Seite ist maschinell übersetzt. Korrekturen von Muttersprachlern sind willkommen. Die übrigen Seiten gibt es vorerst nur auf Englisch.',
  fr: 'Cette page est traduite automatiquement. Les corrections de locuteurs natifs sont les bienvenues. Les autres pages ne sont pour l’instant disponibles qu’en anglais.',
  zh: '本页为机器翻译，欢迎母语者指正。其他页面目前仅提供英文版。',
  es: 'Esta página está traducida automáticamente. Las correcciones de hablantes nativos son bienvenidas. Las demás páginas solo están disponibles en inglés por ahora.',
};
const HEAD = {
  de: { lang: 'de', title: 'Flisk: Deine ganze App lokal mit einem Befehl', description: 'Starte deine ganze Multi-Service-App lokal mit einem Befehl. Ein MCP-Server lässt Claude Code, Cursor und Codex sie starten, ihre Logs lesen und Fehler beheben. Kostenlos, MIT.' },
  fr: { lang: 'fr', title: 'Flisk : toute votre application en local, en une commande', description: 'Lancez toute votre application multi-services en local avec une seule commande. Un serveur MCP permet à Claude Code, Cursor et Codex de la démarrer, de lire ses logs et de la réparer. Gratuit, MIT.' },
  zh: { lang: 'zh-Hans', title: 'Flisk：一条命令在本地运行整个应用', description: '用一条命令在本地运行整个多服务应用。MCP 服务器让 Claude Code、Cursor 和 Codex 启动它、读取日志并修复问题。免费，MIT 许可。' },
  es: { lang: 'es', title: 'Flisk: toda tu app en local con un solo comando', description: 'Ejecuta toda tu app de varios servicios en local con un solo comando. Un servidor MCP permite que Claude Code, Cursor y Codex la inicien, lean sus logs y reparen lo que falle. Gratis, MIT.' },
};

export const words = () => JSON.parse(read('scripts/home-words.json'));
const frontMatter = /^---\n[\s\S]*?\n---\n/;

function build(lang, dict) {
  const t = (english) => (Object.hasOwn(dict, english) ? dict[english][lang] : undefined);
  const out = {};

  // The data keeps its shape; only what a visitor reads changes. A value is the rest of its line, or in { } it ends at , or }.
  const data = (source) => source.split('\n').map((line) => {
    if (line.trimStart().startsWith('#')) return line;
    const pattern = line.includes('{ ') ? /(\b([a-z_]+): )("[^"]*"|[^,"}]+)/g : /^(\s*(?:- )?([a-z_]+): )(.+)$/g;
    return line.replace(pattern, (all, head, key, raw) => {
      const value = raw.startsWith('"') ? raw.slice(1, -1) : raw.trim();
      const said = TRANSLATED_KEYS.has(key) ? t(value) : undefined;
      return said === undefined ? all : `${head}${JSON.stringify(said)}${raw.slice(raw.trimEnd().length)}`;
    });
  }).join('\n');
  for (const name of DATA) out[`_data/i18n_home/${lang}/${name}.yml`] = data(read(`_data/${name}.yml`));

  // strings the page's own script shows
  const spoken = (block) => [/'([^'\\\n]*)'/g, /"(Couldn't [^"\\\n]*)"/g]
    .reduce((js, quoted) => js.replace(quoted, (all, s) => (t(s) === undefined ? all : `'${t(s).replace(/'/g, '’')}'`)), block);

  const markup = (source) => translate(source, t, spoken)
    .replace(/site\.data\.(home|loop|benchmarks)\b/g, `site.data.i18n_home.${lang}.$1`)
    .replace(/\{% include (demo-box|command-block)\.html/g, `{% include i18n/${lang}/$1.html`)
    .replace(/\{\{ '\/docs\/quickstart\/' \| relative_url \}\}(?!#)/g, `{{ '/${lang}/docs/quickstart/' | relative_url }}`)
    .replace(/\{\{ '\/#(waitlist|pricing)' \| relative_url \}\}/g, '#$1')
    .replace("window.location.origin + '/#pricing'", "window.location.origin + window.location.pathname + '#pricing'");

  const stops = (html) => (lang === 'zh' ? html.replace(/<\/a>\.(?=\s*<)/g, '</a>。') : html);

  for (const name of INCLUDES) out[`_includes/i18n/${lang}/${name}`] = stops(markup(read(`_includes/${name}`)));

  const others = ['zh', 'de', 'fr', 'es'].filter((l) => l !== lang).map((l) => `${l}_url: /${l}/`);
  const { lang: tag, title, description } = HEAD[lang];
  const head = ['---', 'layout: default', `lang: ${tag}`, 'home: true', 'en_url: /', ...others, `title: ${JSON.stringify(title)}`, `description: ${JSON.stringify(description)}`, 'image: /assets/images/flisk-social-card.png?v=2', '---', ''].join('\n');
  // words that the scripts of the page write into it
  const said = Object.fromEntries(Object.keys(dict).filter((k) => !/[{<]/.test(k.replace('{0}', ''))).map((k) => [k, dict[k][lang]]));
  const body = stops(markup(read('index.html').replace(frontMatter, '')))
    .replace('<div class="aw aw-home">', () => `<script>window.fliskWords = ${JSON.stringify(said).replace(/</g, '\\u003c')};</script>\n<div class="aw aw-home">`)
    .replace('<!-- ================= PATHS', () => `<div class="aw-wrap" style="padding-block: 24px"><p class="fr-note">${NOTES[lang]}</p></div>\n\n  <!-- ================= PATHS`);
  out[`${lang}/index.html`] = `${head}{% comment %} Written by scripts/translate-home.mjs from index.html. Do not edit. {% endcomment %}\n${body}`;
  return out;
}

export function pages() {
  const dict = words();
  return Object.assign({}, ...LANGUAGES.map((lang) => build(lang, dict)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const stale = [];
  for (const [path, text] of Object.entries(pages())) {
    if (existsSync(ROOT + path) && read(path) === text) continue;
    stale.push(path);
    if (!check) {
      mkdirSync(dirname(ROOT + path), { recursive: true });
      writeFileSync(ROOT + path, text);
    }
  }
  console.log(stale.length ? `${check ? 'behind the English page' : 'written'}: ${stale.join(', ')}` : 'translated home pages are up to date');
  if (check && stale.length) process.exit(1);
}
