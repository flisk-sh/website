# ADR 0002: The home page in the shared Flisk style

- Status: accepted
- Date: 2026-12-27
- Decided by: Albert (`odykyi`)

## Context

Fleet, Host, Code, Inference, Run My Agents and Ads moved to one look on 2026-12-27: warm paper with a dot grid, large light headings with one word in a pixel face, coloured wires, soft cards, and the shared Flisk footer. Albert asked for flisk.sh in the same look, with its own decision record and the shared footer.

The home page was mint green with a screenshot at the top. A visitor could read that Flisk runs an app, but could not see it. What Flisk can run (93 building blocks), the files it writes and the agent tools were not on the page.

## Decision

1. **The English home page takes the shared look, in light and dark.** It lives in `assets/css/front.css`, `assets/js/front.js` and `assets/js/front-mark.js`. These replace `home-light.css`. The page follows the visitor's system setting.
2. **The first screen shows the product working.** `flisk up` starts nine example parts, one fails, the agent reads its log and restarts it. A visitor can press a part to break it. It is an example, and the page says so where a screen reader meets it.
3. **Lists come from data.** `_data/home.yml` holds the blocks, tools and starters, copied from the CLI's code. The page counts them. `scripts/home-data.test.mjs` fails when a list and a number disagree.
4. **The shared footer is on every page.** `https://flisk.si/assets/footer.js` adds it. Changed on 2026-12-27, after Albert saw two footers on the page: it is the only footer. The site's own block of links above it is gone. Links to flisk.sh pages are in the header menus, and the project links, badges and copyright line are on `/about/`.
5. **The home page may round its corners.** Four tokens, `--r-1` to `--r-4`, exist only in `front.css`. `check-radius.mjs` refuses them anywhere else.
6. **One more typeface, for one word per heading.** Handjet (SIL Open Font License) is served from this site and allowed only in `front.css`.
7. **Three.js 0.128 (MIT) draws the mark.** It is served from this site and loads after the page. The flat icon stays when it cannot load, when the browser has no WebGL, or when the visitor asked to save data.

## What did not change

The order of ADR 0001: "Run your own app" stays right below the first screen. Texts about the license, the limits, the price, the trial and the sponsor. The live FliskOS window, the terminal replay and their measured numbers. The inner pages and the Chinese, German and French home pages keep the dark look; they get the shared footer.

## Consequences

- flisk.sh looks like the other Flisk sites on its first page, and different from them one click further. Moving the inner pages is a separate decision.
- The mark costs about 600 KB before compression, after the page has loaded.
- The lists in `_data/home.yml` have to be updated when the CLI gains a framework or a tool. The test compares them with `mcp_tools` in `_data/flisk.yml`, not with the CLI itself.
- With `prefers-reduced-motion` nothing moves: every part stands as ready, and pressing one changes words and colours only.

## Rejected

- **Changing only the colours.** The page would still not show what Flisk does.
- **Moving every page at once.** The site has more than 40 pages with their own layouts; the change could not be reviewed in one go.
- **Loading fonts and three.js from a CDN.** The page would tell another company about each visitor.

Pictures of the first screen before and after are in [0002-pictures](0002-pictures/).
