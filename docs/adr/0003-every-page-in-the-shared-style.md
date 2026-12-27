# ADR 0003: Every page in the shared Flisk style

- Status: accepted
- Date: 2026-12-27
- Asked for by: Albert (`odykyi`), who saw ADR 0002 live and said to continue

## Context

ADR 0002 moved only the English home page. One click further, and on the Chinese, German and French home pages, the site was still blue-black, so it read as two sites.

## Decision

1. **Every page follows the visitor's light or dark setting**, with the paper, ink and green of the home page.
2. **Colours are pairs where they are used.** Each colour in `style.css`, `aw-dark.css`, `home.css` and the pages' own styles is now `light-dark(light, dark)`. The dark half is the old colour, with the blue-black backgrounds warmed. The light half was worked out from it by role: backgrounds to paper, light text to ink, accents darkened.
3. **The shape is in one file**, `assets/css/inner.css`: soft corners, light headings, the pixel word, the dot grid.
4. `check-radius.mjs` and `fonts.test.mjs` allow the home page's corners and typeface in that file too.

## What did not change

Text, addresses, layouts and scripts. The FliskOS demo under `/console/` keeps its own dark look, because it shows the app.

## Consequences

- A new colour needs both halves.
- `aw-dark.css` keeps its name although it now holds both themes. Renaming it would touch every reference for no visible gain.
- Browsers from before 2024 do not know `light-dark()` and show unstyled colours.

## Rejected

- **Rewriting each page with the home page's classes.** About 150 pages; it could not be reviewed, and texts would have to move.
- **A filter that inverts the old pages.** It would also invert screenshots and logos.

Pictures of some pages after: [0003-pictures](0003-pictures/).
