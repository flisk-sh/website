// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
// Finds the text a visitor reads in the English home page, and puts another language in its place.
// A unit is a run of text with its inline tags and Liquid values, written as {0}, {1}, so a sentence stays whole.
const TOKEN = /(<!--[\s\S]*?-->|\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}|\{%-?\s*capture[\s\S]*?endcapture\s*-?%\}|<(script|style|pre|svg)\b[\s\S]*?<\/\2>|<code\b[^>]*>(?:\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}|[^{]|\{(?!\{|\%))*?<\/code>|\{%[\s\S]*?%\}|\{\{[\s\S]*?\}\}|<\/?[a-zA-Z](?:\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}|"[^"]*"|'[^']*'|[^>"'])*>)/g;
const INLINE = /^(\{\{|<code\b|<\/?(a|strong|em|span|b|br|i|small|kbd|sup)\b)/;
const ATTRIBUTE = /\b(alt|aria-label|title|placeholder|data-step-label)="([^"]*)"/g;
// Replayed terminal output and code stay as they were printed.
const AS_PRINTED = /^<div\b[^>]*class="[^"]*\b(aw-try-body|fr-code)\b/;
const WORDS = /[A-Za-z]{2}/;

function tokens(source) {
  const out = [];
  let at = 0;
  for (const m of source.matchAll(TOKEN)) {
    if (m.index > at) out.push({ text: true, value: source.slice(at, m.index) });
    out.push({ text: false, value: m[0] });
    at = m.index + m[0].length;
  }
  if (at < source.length) out.push({ text: true, value: source.slice(at) });
  return out;
}

/** translate(source, lookup): lookup(unit) returns the new text, or undefined to keep the English. */
export function translate(source, lookup) {
  let out = '';
  let run = [];
  let printed = 0; // depth of <div> inside a block that stays as printed
  const attributes = (tag) => tag.replace(ATTRIBUTE, (all, name, value) => {
    if (!WORDS.test(value.replace(/\{\{.*?\}\}/g, ''))) return all;
    const next = lookup(value);
    return next === undefined ? all : `${name}="${next}"`;
  });
  const flush = () => {
    const wordy = (t) => t.text && WORDS.test(t.value.replace(/&[a-z]+;/g, ''));
    const first = run.findIndex(wordy);
    if (first === -1) {
      out += run.map((t) => (t.text ? t.value : attributes(t.value))).join('');
      run = [];
      return;
    }
    const last = run.findLastIndex(wordy);
    const before = run.slice(0, first);
    const after = run.slice(last + 1);
    const middle = run.slice(first, last + 1);
    const holes = [];
    const unit = middle.map((t) => (t.text ? t.value : `{${holes.push(attributes(t.value)) - 1}}`)).join('');
    const key = unit.replace(/\s+/g, ' ').trim();
    const next = lookup(key);
    const lead = unit.match(/^\s*/)[0];
    const tail = unit.match(/\s*$/)[0];
    const body = next === undefined ? unit : lead + next + tail;
    out += before.map((t) => (t.text ? t.value : attributes(t.value))).join('')
      + body.replace(/\{(\d+)\}/g, (all, n) => holes[n] ?? all)
      + after.map((t) => (t.text ? t.value : attributes(t.value))).join('');
    run = [];
  };
  for (const t of tokens(source)) {
    if (printed) {
      if (/^<div\b/.test(t.value)) printed += 1;
      else if (t.value === '</div>') printed -= 1;
      out += t.value;
    } else if (!t.text && AS_PRINTED.test(t.value)) {
      flush();
      printed = 1;
      out += t.value;
    } else if (t.text || INLINE.test(t.value)) {
      run.push(t);
    } else {
      flush();
      out += t.value.startsWith('<') ? attributes(t.value) : t.value;
    }
  }
  flush();
  return out;
}

/** Every unit of a source, in order, once. */
export function units(source) {
  const seen = new Set();
  translate(source, (unit) => { seen.add(unit); });
  return [...seen];
}
