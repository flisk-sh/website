/* Flisk Analytics: one pageview beacon and a click map, no cookies, no storage that identifies anyone.
   <script defer data-domain="example.com" src="https://flisk.sh/a.js"></script> */
(function () {
var s = document.currentScript, d = s && s.getAttribute('data-domain');
if (!d || navigator.webdriver || /Headless/i.test(navigator.userAgent)) return;
// The click heatmap shows the page in a preview frame marked #flisk-preview: not a visit.
if (/(^|[#&])flisk-preview\b/.test(location.hash)) return;
try { var h = location.hash, W = localStorage; if (h == '#flisk-ignore') W.f_no = 1; if (h == '#flisk-count') delete W.f_no; if (W.f_no) return; } catch (e) {}
var A = (s.getAttribute('data-api') || 'https://analytics.flisk.si') + '/e', L = '';
// The first load already counted a reload.
var R = (function () { try { var n = performance.getEntriesByType('navigation')[0]; return !!n && n.type === 'reload'; } catch (e) { return false; } })();
function I() {
try { var k = '_fa', v = sessionStorage.getItem(k); if (!v) { v = Math.random().toString(36).slice(2, 12); sessionStorage.setItem(k, v); } return v; } catch (e) { return ''; }
}
// data-flisk-theme, else data-theme (light and dark are not themes). Read at send time.
function T() {
var h = document.documentElement, t = h.getAttribute('data-flisk-theme');
if (!t) { t = h.getAttribute('data-theme') || ''; if (/^\s*(light|dark)\s*$/i.test(t)) t = ''; }
return t.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32);
}
function P(o) {
o.d = d; o.s = I(); o.t = T();
var body = JSON.stringify(o);
if (navigator.sendBeacon) navigator.sendBeacon(A, body); else fetch(A, { method: 'POST', body: body, keepalive: true });
}
function N() {
var p = location.pathname;
if (p === L) return; // repeat route events count once
L = p;
if (R) { R = false; return; }
var q = new URLSearchParams(location.search), g = function (k) { return String(q.get(k) || '').slice(0, 80); };
P({ p: p, r: document.referrer, u: g('utm_campaign'), us: g('utm_source'), um: g('utm_medium') });
}
// Events: flisk('name') or a tagged click.
var O = {}, E = function (n) { P({ e: 'event', p: location.pathname, n: n }); };
if (typeof window === 'object') window.flisk = E;
// Link clicks: host and path, never the query.
addEventListener('click', function (e) {
var a = e.target && e.target.closest && e.target.closest('a[href]'), u;
if (!a) return;
try { u = new URL(a.href, location.href); } catch (x) { return; }
if (!/^https?:$/.test(u.protocol)) return;
if (u.host !== location.host || /\.(zip|pdf|dmg|exe|pkg|tgz|gz|csv|xlsx?|mp4)$/i.test(u.pathname)) P({ e: 'click', p: location.pathname, l: u.host + u.pathname });
}, true);
// Click map and tagged clicks: off with Do Not Track or GPC.
if (navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl) {
var q = [], qp = '';
var F = function () { if (q.length) P({ e: 'clicks', p: qp, v: innerWidth < 768 ? 'mobile' : 'desktop', c: q.splice(0) }); };
addEventListener('click', function (e) {
var t = e.target, c = t && t.closest && t.closest('a,button,input,label,select,textarea,summary,[role=button],[role=tab]'), l;
if (location.pathname !== qp) { F(); qp = location.pathname; }
var g = t && t.closest && t.closest('[data-flisk-event],[data-cta]'), n = g && (g.getAttribute('data-flisk-event') || g.getAttribute('data-cta'));
if (n && !O['_' + n]) E(n, O['_' + n] = 1);
// A field is labelled by its kind, never by what is typed in it.
if (c) l = c.matches('input,textarea,select,label') ? (c.type || c.tagName).toLowerCase() : (c.getAttribute('aria-label') || c.innerText || c.tagName).replace(/\s+/g, ' ').trim().slice(0, 30);
else l = t && t.tagName ? t.tagName.toLowerCase() : '';
q.push({ x: +(e.pageX / (document.documentElement.scrollWidth || 1)).toFixed(3), y: Math.round(e.pageY), k: c ? 'ctl' : 'dead', t: l });
if (q.length >= 20) F();
}, true);
addEventListener('pagehide', F);
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') F(); });
}
var ps = history.pushState; // single-page apps
if (ps) history.pushState = function () { ps.apply(this, arguments); setTimeout(N, 0); };
addEventListener('popstate', N);
if (document.visibilityState === 'prerender') document.addEventListener('visibilitychange', N, { once: true }); else N();
})();
