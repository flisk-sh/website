# Design System: Flisk CLI Website

> What we say about Flisk, and to whom, lives in [POSITIONING.md](POSITIONING.md). This file covers how it looks.

> Single source of truth for every tab of the Flisk marketing site
> (home, features, compare, why, waiting, docs). Devtool aesthetic:
> honest terminal proof over stock decoration. Brand accent is Flisk green
> (the site moved from violet to green in f78441d; used with restraint,
> never as neon glow).

> Since December 2026 every page follows the visitor's light or dark setting and
> takes the look the Flisk sites share
> ([ADR 0002](docs/adr/0002-the-home-page-in-the-shared-style.md),
> [ADR 0003](docs/adr/0003-every-page-in-the-shared-style.md)). Write each colour
> as `light-dark(light, dark)`: paper #fcfbf8 / #10110f, ink #12130f / #ececf1,
> green #13803f / #6ee7a0. Where the text below says "dark only" or names a 4px
> corner, the two ADRs win.

## 1. Visual Theme & Atmosphere

A confident, quiet, dark laboratory for a serious engineering tool. Density is
balanced Daily-App (4): generous cinematic section gaps, no cockpit packing.
Variance is high (7): asymmetric splits, pinned storytelling, sticky stacking.
Motion is fluid-to-cinematic (6): GSAP scroll reveals, scrubbed text, one live
terminal typing demo. The atmosphere is a well-lit server room at night:
near-black calm, one green signal light, monospace evidence everywhere.

## 2. Color Palette & Roles

- **Void Canvas** (#0A0A0E) — Primary page background (off-black, never pure #000000)
- **Raised Surface** (#121218) — Cards, bands, calculator shells
- **Deep Terminal** (#0D0D13) — Code windows, terminal, docs codeblocks
- **Signal Text** (#ECECF1) — Primary text, off-white
- **Muted Steel** (rgba(236,236,241,0.55)) — Secondary text, descriptions
- **Faint Steel** (rgba(236,236,241,0.4)) — Captions, footnotes, math printouts
- **Hairline** (rgba(255,255,255,0.07)) — Card borders, table row dividers
- **Flisk Green** (#22C55E) — Single brand accent: CTAs focus, active states, key numbers. Fills carry near-black text (white on this green is too faint)
- **Signal Mint** (#6EE7A0) — Green at readable lightness: headline accents, links, outputs
- **Success Mint** (#6EE7B7) — Semantic only: healthy states, savings, "with Flisk" column
- **Cost Orchid** (#F0ABFC) — Semantic only: prices being replaced, money burned
- **Info Ice** (#4DD0FF) — Sparing: terminal highlights, gradient endpoint
- No neon outer glows. Depth via layered radial washes and 1px inner borders.

## 3. Typography Rules

- **Display:** Flisk Sans (450, letter-spacing -0.016em). Hero
  `clamp(3rem, 5.5vw, 5.75rem)`, section heads `clamp(2rem, 4vw, 3.75rem)`.
  Hierarchy through weight and color, never raw scale alone.
- **Body:** Flisk Sans (400, normal spacing), relaxed leading 1.6-1.7, muted steel.
- **Mono:** JetBrains Mono — code, terminal, calculator outputs, cost figures,
  file names. All money and metric numerals set in mono.
- **Banned:** Inter, generic system stacks, generic serifs. No serif anywhere
  on this property (software UI, not editorial).
- **Emphasis:** bold or color of the SAME family. Never mixed-family emphasis.
- **Hero discipline:** headline max 2 lines, subtext max 20 words, CTAs visible
  without scroll. Plain words first: a non-technical buyer must understand
  the hero with zero jargon.

## 4. Component Stylings

- **Buttons:** 4px radius (`--radius`), never pills. Primary: white fill, near-black text.
  Secondary: transparent with 1px white/25 border, white text. Hover lifts
  2px. Active presses to scale 0.98. No outer glow. One label per intent
  across the whole site ("Join waitlist" everywhere).
- **Cards:** 4px radius (`--radius`), hairline border, lift 4px + green-tinted border on
  hover. Used only where elevation carries hierarchy.
- **Grids:** Asymmetric only. Never 3 equal columns of uniform cards. Varied
  spans with dense flow, mathematically gapless. Two-column pairs for
  verdict-style content.
- **Code windows:** 4px radius (`--radius`), traffic-light bar with filename in mono,
  syntax tint (green keys, blue strings, sky numbers, grey comments).
- **Terminal demo:** real mini-version of the product CLI, typed live on
  scroll into view, instant static render under prefers-reduced-motion.
- **Inputs:** Dark fill, label above, green focus ring with soft halo,
  placeholder at readable contrast. No floating labels.
- **Carousel:** Arrow buttons (square 4px, hairline) plus dot indicators. Never
  numeric "1 / 5" pagination.
- **Nav:** the second row, under the shared Flisk bar, so it stays quiet:
  Flisk Sans, sentence case, muted, no version or live counts, a border only once
  the page is scrolled. Collapses to a burger.

## 5. Layout Principles

- Grid-first, max-width 80rem centered. Sections breathe (see the homepage
  frame below).
- Heroes are asymmetric or left-aligned. No centered hero walls of text.
- Sticky storytelling: pinned titles with scrolling evidence columns.
- Strict single-column collapse below 768px. No horizontal scroll, ever
  (`overflow-x: hidden` on themed wrappers).
- One look for the whole property, light or dark by the visitor's setting.
  One exception: the homepage generated-files explorer (`#generated`) is a
  light "paper" band in the manner of warp.dev's configuration section:
  off-white with a dot grid, 1px ink hairlines, sharp corners, mono only,
  near-monochrome code, and a single deep-green accent (#15803D) carrying
  white text. Keep it to that one section; do not add other light bands.
- Homepage frame: one hairline rule between sections with
  `clamp(4rem, 7vw, 6.5rem)` padding above and below it. `/features/` keeps two
  side rails from 1024px up, with a small cross where they meet the rules.
- Homepage look: the English home page is in the look the Flisk sites share
  ([ADR 0002](docs/adr/0002-the-home-page-in-the-shared-style.md)): warm paper
  (#fcfbf8, dark #10110f) with a dot grid, light headings, one pixel word per
  heading (Handjet), one green (#13803f, dark #6ee7a0), coloured wires and soft
  cards. It follows the visitor's light or dark setting. `assets/css/front.css`
  holds all of it. Other pages take the same colours, and their shape from
  `assets/css/inner.css`.
- Homepage first screen: the headline, one sentence and the one command to copy
  on the left. Under them the mark, and on the right the nine parts it starts.
  One part breaks and the agent fixes it. No counters, faces or customer logos.
  "Run your own app" (`#paths`) comes right below it, so a visitor can say what
  they have before the proof (docs/adr/0001).
- Every page ends with one footer, the shared Flisk one (`footer.js` from
  flisk.si). We add no footer of our own. Links to flisk.sh pages live in the
  header menus, and project links and badges on `/about/`.
- Homepage try-it window (`#play`): a window frame with lights, an address line
  and two tabs: FliskOS on sample data and the terminal replay.
- One corner-radius doctrine: sharp. Every card, panel, code window,
  button, input, chip, menu and nav bar uses `--radius` (4px, defined once
  in `assets/css/style.css`). No pills, no 12-24px rounding, no second
  radius token. Only true circles (status dots, avatars, window lights)
  use `50%`. The `#generated` paper band stays at 0.
  The English home page has four softer tokens of its own, `--r-1` to `--r-4`
  (7, 11, 15 and 24px), allowed only in `assets/css/front.css`.
  `node scripts/check-radius.mjs` enforces this in CI: any other
  `border-radius` value or radius token fails the Site workflow.

## 6. Motion & Interaction

- GSAP + ScrollTrigger for scrolltelling (reveals, scrubs, pins, stacks).
  Transform and opacity only. Marquee pauses on hover.
- Every animation answers: hierarchy, storytelling, feedback, or state
  transition. Maximum one marquee per page.
- Full `prefers-reduced-motion` support: marquee, typing, pins and reveals
  collapse to instant static. Tested, not claimed.
- Anchor targets clear the fixed nav (`scroll-padding-top`, scroll margins).

## 7. Content & Numbers Discipline

- Copy register: plain, confident, zero hype verbs (no elevate/seamless/
  unleash/next-gen/revolutionize). Non-technical readers first, proof below.
- Every marketing number lives in `_data/flisk.yml` (single source of truth)
  with a comment stating its verification source. No hardcoded claims in HTML.
- Money and metric numerals always in mono. Formulas printed next to results.

## 8. Anti-Patterns (Banned)

No emojis. No Inter. No pure black. No neon/outer glows. No centered heroes.
No 3-column equal card rows. No em-dashes or en-dash separators (hyphens and
restructured sentences only). No middle-dot separators. No numeric "1 / 5"
pagination. No pills or tags overlaid on images. No photo-credit decoration.
No version footers or version labels. No scroll cues. No locale/time strips.
No duplicate CTA intents. No generic step labels. No hairlines on every row.
No div-based fake screenshots (the terminal is a real working mini-UI).
No generic names, no fake-precise invented specs, no stock-photo pretending.
