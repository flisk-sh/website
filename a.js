/* Flisk Analytics: pageviews and a click map, no cookies, nothing that identifies anyone.
   <script defer data-domain="example.com" src="https://flisk.sh/a.js"></script> */
(function () {
var s = document.currentScript, d = s && s.getAttribute('data-domain');
if (!d || navigator.webdriver || /Headless/i.test(navigator.userAgent)) return;
if (/(^|[#&])flisk-preview\b/.test(location.hash)) return;
try { var h = location.hash, W = localStorage; if (h == '#flisk-ignore') W.f_no = 1; if (h == '#flisk-count') delete W.f_no; if (W.f_no) return; } catch (e) {}
var A = (s.getAttribute('data-api') || 'https://analytics.flisk.si') + '/e', L = '', RS;
var R = (function () { try { var n = performance.getEntriesByType('navigation')[0]; return !!n && n.type === 'reload'; } catch (e) { return false; } })();
function I() {
try { var k = '_fa', v = sessionStorage.getItem(k); if (!v) { v = Math.random().toString(36).slice(2, 12); sessionStorage.setItem(k, v); } return v; } catch (e) { return ''; }
}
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
if (p === L) return;
L && RS && RS(p);
L = p;
if (R) { R = false; return; }
var q = new URLSearchParams(location.search), g = function (k) { return String(q.get(k) || '').slice(0, 80); };
P({ p: p, r: document.referrer, u: g('utm_campaign'), us: g('utm_source'), um: g('utm_medium') });
}
var O = {}, E = function (n) { P({ e: 'event', p: location.pathname, n: n }); };
if (typeof window === 'object') window.flisk = E;
var C = function (t, s) { return t && (t.closest && t.closest(s) || C(t.getRootNode && t.getRootNode().host, s)); };
addEventListener('click', function (e) {
var a = C(e.composedPath()[0], 'a[href]'), u;
if (!a) return;
try { u = new URL(a.href, location.href); } catch (x) { return; }
if (!/^https?:$/.test(u.protocol)) return;
if (u.host !== location.host || /\.(zip|pdf|dmg|exe|pkg|tgz|gz|csv|xlsx?|mp4)$/i.test(u.pathname)) P({ e: 'click', p: location.pathname, l: u.host + u.pathname });
}, true);
if (navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl) {
var q = [], qp = '', de = document.documentElement, D = function () { return innerWidth < 768 ? 'mobile' : 'desktop'; };
var M = 0, sp = location.pathname, Y = function () { M = Math.max(M, scrollY + innerHeight); };
var SF = function () { var H = de.scrollHeight; if (sp && H) { Y(); P({ e: 'scroll', p: sp, v: D(), m: Math.min(1, M / H) }); sp = ''; } };
RS = function (p) { SF(); sp = p; M = 0; };
addEventListener('scroll', Y);
var F = function () { if (q.length) P({ e: 'clicks', p: qp, v: D(), c: q.splice(0) }); };
addEventListener('click', function (e) {
var t = e.composedPath()[0], c = C(t, 'a,button,input,label,select,textarea,summary,[role=button],[role=tab]'), l;
if (location.pathname !== qp) { F(); qp = location.pathname; }
var g = C(t, '[data-flisk-event],[data-cta]'), n = g && (g.getAttribute('data-flisk-event') || g.getAttribute('data-cta'));
if (n && !O['_' + n]) E(n, O['_' + n] = 1);
if (c) l = c.matches('input,textarea,select,label') ? (c.type || c.tagName).toLowerCase() : (c.getAttribute('aria-label') || c.innerText || c.tagName).replace(/\s+/g, ' ').trim().slice(0, 60);
else l = t && t.tagName ? t.tagName.toLowerCase() : '';
var el = c || t, x = C(el, '[id]'), a = c && C(c, 'a[href]'), o = { x: +(e.pageX / (de.scrollWidth || 1)).toFixed(3), y: Math.round(e.pageY), k: c ? 'ctl' : 'dead', t: l, h: de.scrollHeight, w: innerWidth, g: el.tagName, s: x && x.id, n: n };
if (a) try { a = new URL(a.href); o.a = a.host + a.pathname + a.hash; } catch (x) {}
if (!c && !el.isContentEditable) o.i = (el.textContent || '').trim().slice(0, 60);
q.push(o);
if (q.length >= 20) F();
}, true);
addEventListener('pagehide', function () { F(); SF(); });
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { F(); SF(); } });
}
var ps = history.pushState;
if (ps) history.pushState = function () { ps.apply(this, arguments); setTimeout(N, 0); };
addEventListener('popstate', N);
if (document.visibilityState === 'prerender') document.addEventListener('visibilitychange', N, { once: true }); else N();
})();
