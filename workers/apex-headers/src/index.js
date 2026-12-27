// Security headers for flisk.sh and www.flisk.sh (GitHub Pages cannot set headers itself), plus
// content negotiation: a client that prefers text/markdown gets the Markdown mirror of the
// homepage, Markdown 404 pages, and JSON 404 errors under /api/.
// Deployed as the Cloudflare Worker "flisk-apex-headers"; routes are in wrangler.toml.
import { jsonNotFound, markdownNotFound, mergeVary, wantsMarkdown } from "./negotiate.js";

// script-src lists analytics.flisk.si: every page loads the tracker (a.js, then h.js) from there (_includes/flisk-analytics.html).
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://flisk.si https://flisk.sh https://analytics.flisk.si; style-src 'self' 'unsafe-inline' https://flisk.si https://cdn.jsdelivr.net; font-src 'self' data: https://flisk.si https://raw.githubusercontent.com https://cdn.jsdelivr.net; img-src 'self' data: https:; connect-src 'self' https:; frame-src 'self' https:; object-src 'none'; frame-ancestors 'self' https://analytics.flisk.si; base-uri 'self'; form-action 'self' https:";
const HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

// The only API endpoint is the static file at /api/site.json. Anything else under /api/ is a 404.
const SITE_INFO_PATH = "/api/site.json";
// Pages that have a Markdown mirror at /index.md.
const MARKDOWN_PAGES = new Set(["/", "/index.html"]);

// Cloudflare keeps files of the origin for 4 hours, so a new sitemap or home page would show hours late.
// The address the Worker asks the origin for changes every 10 minutes.
const FRESH_PATHS = new Set(["/", "/sitemap.xml"]);
const FRESH_SECONDS = 600;
const freshUrl = (url) => new URL(`${url.pathname}?v=${Math.floor(Date.now() / (FRESH_SECONDS * 1000))}`, url);

function negotiationResponse(status, body, contentType, isHead) {
  return new Response(isHead ? null : body, {
    status,
    headers: { "Content-Type": contentType },
  });
}

// Replace a response body: drop the origin stream so the subrequest does not stay open.
function replacedResponse(res, status, body, contentType, isHead) {
  if (res.body) res.body.cancel().catch(() => {});
  return negotiationResponse(status, body, contentType, isHead);
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const host = url.host;
    const isHead = request.method === "HEAD";
    const markdown = wantsMarkdown(request.headers.get("Accept") || "");

    const isFresh = FRESH_PATHS.has(pathname);
    const res = await fetch(isFresh ? new Request(freshUrl(url), request) : request);
    let out;

    if (pathname.startsWith("/api/") && (pathname !== SITE_INFO_PATH || res.status === 404)) {
      // Unknown API route, or the published one missing: always structured JSON.
      out = replacedResponse(
        res,
        404,
        JSON.stringify(jsonNotFound(pathname, host)),
        "application/json; charset=utf-8",
        isHead,
      );
    } else if (res.status === 404 && markdown) {
      out = replacedResponse(res, 404, markdownNotFound(pathname, host), "text/markdown; charset=utf-8", isHead);
    } else if (markdown && MARKDOWN_PAGES.has(pathname) && res.ok) {
      // ?flisk-md keeps the subrequest out of any cached 404 for the bare path; bump it if /index.md changes shape.
      const mdRes = await fetch(new URL("/index.md?flisk-md=1", request.url));
      if (mdRes.ok) {
        out = replacedResponse(res, res.status, await mdRes.text(), "text/markdown; charset=utf-8", isHead);
      } else {
        out = new Response(res.body, res);
      }
    } else {
      out = new Response(res.body, res);
    }

    if (isFresh && res.ok) out.headers.set("Cache-Control", `public, max-age=${FRESH_SECONDS}`);
    for (const [k, v] of Object.entries(HEADERS)) if (!out.headers.has(k)) out.headers.set(k, v);
    out.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    // analytics.flisk.si frames the site for the click heatmap. X-Frame-Options is not sent: it cannot allowlist another origin.
    out.headers.set("Content-Security-Policy", CSP);
    // Every response varies on Accept, and existing Vary tokens (Accept-Encoding) are kept. When the body was
    // replaced, the origin response's Vary still describes this resource, so carry it over.
    out.headers.set("Vary", mergeVary(out.headers.get("Vary") || res.headers.get("Vary")));
    return out;
  },
};
