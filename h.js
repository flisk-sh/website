/* Flisk Analytics h.js: link clicks, tagged clicks, the click map and scroll depth. a.js loads it once the visit is counted. */
(function (f) {
if (!f || f.h) return;
f.h = 1;
var P = f.P, l = location, O = {}, de = document.documentElement;
var C = function (t, s) { return t && (t.closest && t.closest(s) || C(t.getRootNode && t.getRootNode().host, s)); };
addEventListener('click', function (e) {
var a = C(e.composedPath()[0], 'a[href]'), u;
if (!a) return;
try { u = new URL(a.href, l.href); } catch (x) { return; }
if (!/^https?:$/.test(u.protocol)) return;
if (u.host != l.host || /\.(zip|pdf|dmg|exe|pkg|tgz|gz|csv|xlsx?|mp4)$/i.test(u.pathname)) P({ e: 'click', p: l.pathname, l: u.host + u.pathname });
}, true);
if (navigator.doNotTrack == '1' || navigator.globalPrivacyControl) return;
var q = [], qp = '', D = function () { return innerWidth < 768 ? 'mobile' : 'desktop'; };
var M = 0, S = -1, sp = !f.R && l.pathname, Y = function () { M = Math.max(M, scrollY + innerHeight); };
var SF = function () { var H = de.scrollHeight, m; if (sp && H) { Y(); m = M / H; if (m > S) P({ e: 'scroll', p: sp, v: D(), m: m, f: S }), S = m; } };
f.n = function (p) { SF(); sp = p; M = 0; S = -1; };
addEventListener('scroll', Y);
var F = function () { if (q.length) P({ e: 'clicks', p: qp, v: D(), c: q.splice(0) }); };
addEventListener('click', function (e) {
var t = e.composedPath()[0], c = C(t, 'a,button,input,label,select,textarea,summary,[role=button],[role=tab]'), k;
if (l.pathname != qp) { F(); qp = l.pathname; }
var g = C(t, '[data-flisk-event],[data-cta]'), n = g && (g.getAttribute('data-flisk-event') || g.getAttribute('data-cta'));
if (n && !O['_' + n]) f(n, O['_' + n] = 1);
k = c ? c.matches('input,textarea,select,label') ? (c.type || c.tagName).toLowerCase() : (c.getAttribute('aria-label') || c.innerText || c.tagName).replace(/\s+/g, ' ').trim().slice(0, 60) : t && t.tagName;
var el = c || t, x = C(el, '[id]'), a = c && C(c, 'a[href]'), o = { x: e.pageX / de.scrollWidth, y: Math.round(e.pageY), k: c ? 'ctl' : 'dead', t: k, h: de.scrollHeight, w: innerWidth, g: el.tagName, s: x && x.id, n: n };
if (a) try { a = new URL(a.href); o.a = a.host + a.pathname + a.hash; } catch (x) {}
if (!c && !el.isContentEditable) o.i = (el.textContent || '').trim().slice(0, 60);
q.push(o);
if (q.length >= 20) F();
}, true);
addEventListener('pagehide', function () { F(); SF(); });
document.addEventListener('visibilitychange', function () { if (document.visibilityState == 'hidden') { F(); SF(); } });
})(window.flisk);
