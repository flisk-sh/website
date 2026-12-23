// The FliskOS demo ships Apple system stacks. On flisk.sh it uses the site's two faces: Flisk Sans for text and
// JetBrains Mono for code, like every other page (flisk-sh/flisk-themes ADR 0001).
const SANS = "'Flisk Sans', system-ui, sans-serif";
const MONO = "'JetBrains Mono', monospace";
export const FONT_LINKS = [
  '<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=1" />',
  '<link rel="stylesheet" href="/fonts/jetbrainsmono.css" />',
];

export function useSiteFonts(html) {
  const out = html
    .replace(/\bui-(?:rounded|monospace)\b[^;}]*/g, (stack) => (stack.startsWith('ui-monospace') ? MONO : SANS))
    .replace(/(?<![\w-])-apple-system\b[^;}]*/g, SANS);
  if (out.includes(FONT_LINKS[0])) return out;
  if (!out.includes('</head>')) throw new Error('index.html has no </head> to put the font links in');
  return out.replace('</head>', `  ${FONT_LINKS.join('\n    ')}\n  </head>`);
}
