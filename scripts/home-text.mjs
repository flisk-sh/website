// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
// Finds the text a visitor reads in the English home page, and puts another language in its place.
// A unit is a run of text with its inline tags and Liquid values, written as {0}, {1}, so a sentence stays whole.
const INLINE_TAGS = new Set(['a', 'strong', 'em', 'span', 'b', 'br', 'i', 'small', 'kbd', 'sup', 'code']);
const ATTRIBUTE = /\b(alt|aria-label|title|placeholder|data-step-label)="([^"]*)"/g;
// Replayed terminal output and code stay as they were printed.
const AS_PRINTED = ['aw-try-body', 'fr-code'];
const WORDS = /[A-Za-z]{2}/;
// Elements whose inside is never cut into text: it is taken whole.
const WHOLE = new Set(['script', 'style', 'pre', 'svg', 'code']);

// The index just after the first `end` at or behind `from`, or -1.
const past = (source, end, from) => {
  const at = source.indexOf(end, from);
  return at === -1 ? -1 : at + end.length;
};
const tagName = (tag) => /^<\/?([a-zA-Z][a-zA-Z0-9-]*)/.exec(tag)?.[1].toLowerCase();

// Where the HTML tag that opens at `from` ends. Quoted values and Liquid inside it may hold a ">".
function tagEnd(source, from) {
  for (let i = from + 1; i < source.length; i += 1) {
    const c = source[i];
    let skip = -1;
    if (c === '"' || c === "'") skip = past(source, c, i + 1);
    else if (source.startsWith('{{', i)) skip = past(source, '}}', i + 2);
    else if (source.startsWith('{%', i)) skip = past(source, '%}', i + 2);
    else if (c === '>') return i + 1;
    if (skip !== -1) i = skip - 1;
  }
  return -1;
}

// Where the Liquid tag that opens at `from` ends, with its body when it is a comment or a capture.
function liquidEnd(source, from) {
  const end = past(source, '%}', from + 2);
  if (end === -1) return -1;
  const word = source.slice(from + 2, end - 2).replace('-', ' ').trim().split(/\s/)[0];
  if (word !== 'comment' && word !== 'capture') return end;
  const close = source.indexOf(`end${word}`, end);
  return close === -1 ? end : past(source, '%}', close);
}

function markupEnd(source, from) {
  if (source.startsWith('<!--', from)) return past(source, '-->', from + 4);
  if (source.startsWith('{%', from)) return liquidEnd(source, from);
  if (source.startsWith('{{', from)) return past(source, '}}', from + 2);
  if (source[from] !== '<' || !/[a-zA-Z/]/.test(source[from + 1] ?? '')) return -1;
  const end = tagEnd(source, from);
  const name = end === -1 ? undefined : tagName(source.slice(from, end));
  if (!WHOLE.has(name) || source[from + 1] === '/') return end;
  const close = source.toLowerCase().indexOf(`</${name}`, end);
  return close === -1 ? end : past(source, '>', close);
}

function tokens(source) {
  const out = [];
  let at = 0;
  for (let i = 0; i < source.length; i += 1) {
    if (source[i] !== '<' && source[i] !== '{') continue;
    const end = markupEnd(source, i);
    if (end === -1) continue;
    if (i > at) out.push({ text: true, value: source.slice(at, i) });
    out.push({ text: false, value: source.slice(i, end) });
    at = end;
    i = end - 1;
  }
  if (at < source.length) out.push({ text: true, value: source.slice(at) });
  return out;
}

const isInline = (value) => value.startsWith('{{') || INLINE_TAGS.has(tagName(value));
const isPrinted = (value) => tagName(value) === 'div' && (/\bclass="([^"]*)"/.exec(value)?.[1].split(' ') ?? []).some((c) => AS_PRINTED.includes(c));

/** translate(source, lookup, script): lookup(unit) returns the new text, or undefined to keep the English; script(block) rewrites a <script>. */
export function translate(source, lookup, script = (block) => block) {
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
    const lead = unit.slice(0, unit.length - unit.trimStart().length);
    const tail = unit.slice(unit.trimEnd().length);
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
    } else if (!t.text && isPrinted(t.value)) {
      flush();
      printed = 1;
      out += t.value;
    } else if (t.text || isInline(t.value)) {
      run.push(t);
    } else {
      flush();
      if (tagName(t.value) === 'script') out += script(t.value);
      else out += t.value.startsWith('<') ? attributes(t.value) : t.value;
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
