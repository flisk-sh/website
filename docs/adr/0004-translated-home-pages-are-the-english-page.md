# ADR 0004: The translated home pages are the English page in other words

- Status: accepted
- Date: 2026-12-30
- Decided by: Kate (`kburym`)

## Context

The German, French and Chinese home pages were short text pages written by hand. English had the full home page. A visitor who chose German saw what looked like a broken site. ADR 0002 left these three pages as they were.

## Decision

1. `scripts/translate-home.mjs` writes `de/`, `fr/` and `zh/index.html` from `index.html`, its includes and its data, with the text from `scripts/home-words.json`. The result is committed, because GitHub Pages builds the site without our plugins.
2. `scripts/translate-home.test.mjs` fails when the three pages are behind the English one or when an English sentence has no words in a language. A change to the English home page therefore adds the three translations in the same pull request.
3. Code, commands, log lines and the FliskOS window stay as they are printed. The header menus and the shared footer are not part of this.

This replaces the parts of ADR 0002 and 0003 that left the translated home pages as separate texts.

## Rejected

- **Sending German visitors to the English page.** The language switch would then do nothing.
- **Keeping short pages in the new colours.** They would still say a fraction of what the page says, and fall behind again.
