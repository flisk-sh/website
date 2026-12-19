/* Flisk Analytics: no cookies. See docs/tracker.md */
(function(){
var s=document.currentScript,d=s&&s.getAttribute('data-domain'),n=navigator,l=location,h=l.hash,W,R,L='';
if(!d||n.webdriver||/Headless/i.test(n.userAgent)||/flisk-preview/.test(h))return;
try{W=localStorage;var m=h=='#flisk-ignore'?(W.f_no=1,'no longer counts'):h=='#flisk-count'?(delete W.f_no,'counts'):'';if(m)setTimeout(alert,9,'Flisk Analytics '+m+' you');if(W.f_no)return}catch(e){}
try{R=performance.getEntriesByType('navigation')[0].type=='reload'}catch(e){}
var A=(s.getAttribute('data-api')||'https://analytics.flisk.si')+'/e';
function P(o){
var e=document.documentElement,g=function(k){return e.getAttribute(k)||''},t=g('data-flisk-theme')||(/^(light|dark)$/i.test(g('data-theme').trim())?'':g('data-theme'));
try{var S=sessionStorage,v=S.getItem('_fa');v||S.setItem('_fa',v=Math.random().toString(36).slice(2,12))}catch(e){v=''}
o.d=d;o.s=v;o.t=t.toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,32);
n.sendBeacon(A,JSON.stringify(o))
}
function E(x){P({e:'event',p:l.pathname,n:x})}
function N(){
var p=l.pathname,q=new URLSearchParams(l.search),g=function(k){return String(q.get(k)||'').slice(0,80)};
if(p==L)return;
L&&E.n&&E.n(p);
L=p;
if(R)return R=0;
P({p:p,r:document.referrer,u:g('utm_campaign'),us:g('utm_source'),um:g('utm_medium')})
}
E.P=P;E.R=R;
if(typeof window=='object')window.flisk=E;
try{var x=document.createElement('script');x.src=new URL('h.js',s.src);document.head.appendChild(x)}catch(e){}
var ps=history.pushState;
if(ps)history.pushState=function(){ps.apply(this,arguments);setTimeout(N,0)};
addEventListener('popstate',N);
if(document.visibilityState=='prerender')document.addEventListener('visibilitychange',N,{once:true});else N();
})();
