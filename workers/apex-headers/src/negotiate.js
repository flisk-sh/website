// Pure helpers for content negotiation at the edge. Kept free of Worker APIs so the tests in
// scripts/worker-negotiate.test.mjs can import them and run on plain Node, with no network.

// True when the Accept header prefers Markdown to HTML: text/markdown is present with q > 0 and
// text/html is absent or has no higher q. A plain browser sends text/html and no text/markdown,
// so it keeps getting the HTML page.
export function wantsMarkdown(accept) {
  if (typeof accept !== "string" || accept.trim() === "") return false;
  const ranges = accept
    .split(",")
    .map((part) => {
      const [type, ...params] = part.trim().split(";");
      let q = 1;
      for (const param of params) {
        const [key, value] = param.trim().split("=");
        if (key && key.toLowerCase() === "q") {
          const parsed = Number(value);
          q = Number.isFinite(parsed) ? parsed : 0;
        }
      }
      return { type: type.trim().toLowerCase(), q };
    })
    .filter((range) => range.type !== "");
  const qualityOf = (type) => {
    const matches = ranges.filter((range) => range.type === type).map((range) => range.q);
    return matches.length === 0 ? undefined : Math.max(...matches);
  };
  const markdown = qualityOf("text/markdown");
  if (markdown === undefined || markdown <= 0) return false;
  const html = qualityOf("text/html");
  return html === undefined || markdown >= html;
}

// Markdown body for a 404, at least 20 characters, naming the path and linking the docs, the
// agent index and the sitemap on the same host.
export function markdownNotFound(pathname, host) {
  return [
    `# 404: nothing at ${pathname}`,
    "",
    `The page \`${pathname}\` does not exist on https://${host}/. It may have moved, or the link may have a typo.`,
    "",
    "Start from one of these:",
    "",
    `- Documentation: https://${host}/docs/`,
    `- Agent index: https://${host}/llms.txt`,
    `- Sitemap: https://${host}/sitemap.xml`,
    "",
  ].join("\n");
}

// Structured 404 for unknown API paths. The caller serialises it; the shape is fixed by the
// worker contract and the Error schema in /openapi.json.
export function jsonNotFound(pathname, host) {
  return {
    error: {
      code: "not_found",
      message: `No API route at ${pathname}.`,
      hint: `See https://${host}/openapi.json for available endpoints.`,
    },
  };
}

// Merge Accept into an existing Vary value without dropping any token that was already there.
export function mergeVary(existing) {
  if (typeof existing !== "string" || existing.trim() === "") return "Accept";
  const tokens = existing
    .split(",")
    .map((token) => token.trim())
    .filter((token) => token !== "");
  if (!tokens.some((token) => token.toLowerCase() === "accept")) tokens.push("Accept");
  return tokens.join(", ");
}
