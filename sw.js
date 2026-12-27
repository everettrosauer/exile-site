/* Exile without a connection. The one rule: ONLINE THIS FILE IS NOT THERE. Every page and every file comes from the network the way
   it always did, so a deploy reaches people on the next load and nobody is ever stuck on an old version.

   What it answers, and nothing else:
     1. Opening one of the pages in PAGES. Network first. When the network is dead, or silent for WAIT ms, the page comes from the copy this
        phone kept. No copy yet: /offline, which has a small game in it (after LONG ms of silence).
     2. /app/kept/..., an address that exists only in here: the files of a kept page.
   Everything else (/, /play, /matchup, /league, /account, /join, /rules, /special, site.js, app.js, every picture, every call to supabase.co)
   gets no respondWith at all. Browsers that know addRoutes do not even wake this worker for them.

   Why a script never meets a page of another version: a page is kept as one EDITION, its HTML and exactly the files it ran with, taken from the
   browser's own cache a few seconds after it worked (shell.js asks for it, so a page that never ran is never kept, and it costs no second download).
   A kept page is served whole: every address in it is turned into /app/kept/<page>/..., so its files come from its own edition too, never
   from a newer deploy. Two pages kept before and after a deploy each keep their own files. That is why there is no "copy first,
   refresh later" and no fallback for single scripts: a page is all network or all copy.

   KILL SWITCH. Set OFF to true and deploy. Browsers look at this file on every visit (it is never cached, see shell.js), the new one takes over at
   once, throws all copies away and removes itself. Nobody has to do anything, open pages keep running. Do not just delete the file:
   a 404 leaves the old worker in place. (On the page side the same: shell:false in config.js.)
   Changed how things are kept? Give KEPT a new number, the old copies go away by themselves. A new page? Add its name to PAGES.
   The day the new app takes over the front page, add "home" to PAGES: that is the name of / in here, and until then / is an old page like the others. */
"use strict";
const OFF = false, KEPT = "exile-kept-1", WAIT = 3500, LONG = 20e3, AT = "/app/kept/";
const PAGES = new Set(("start games knockout slips streak pickem mystery wrongguy grid higher path huddle five cards scores game lines players player team ranks me paper "
  + "iq tiers wheel squares bingo playoffs call rundown group tv duel draft kick threes rookie trade island how").split(" "));
const ALONE = ["kick", "threes", "rookie"];                         /* need no server at all: they come along with the first page that is kept, so they work on a plane without ever having been opened */
const TYPE = {html:"text/html; charset=utf-8", js:"text/javascript; charset=utf-8", css:"text/css; charset=utf-8", svg:"image/svg+xml", png:"image/png", woff2:"font/woff2"};
const MAY = /^\/(?:[\w-]+\.(?:js|css)|vendor\/[\w.-]+\.js|fonts\/[\w.-]+\.woff2|app\/[\w.-]+\.(?:js|css|svg|png))$/;      /* what may be part of an edition */
const pageOf = u => { const m = /^\/([a-z]+)$/.exec(u.pathname), p = u.pathname === "/" ? "home" : m && m[1]; return p && PAGES.has(p) ? p : null; }, urlOf = p => p === "home" ? "/" : "/" + p;

/* ---------- coming and going ---------- */
self.addEventListener("install", e => {
  self.skipWaiting(); if (OFF) return;
  try { if (e.addRoutes) e.waitUntil(Promise.resolve(e.addRoutes({condition:{not:{or:[...[...PAGES].map(p => ({urlPattern:{pathname:urlOf(p)}, requestMode:"navigate"})), {urlPattern:{pathname:AT + "*"}}]}}, source:"network"})).catch(() => {})); } catch (_) {}
  e.waitUntil(keep("offline").catch(() => {}));                    /* the page for pages never seen has to be here before it is needed */
});
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (OFF ? k.startsWith("exile-") : k.startsWith("exile-kept-") && k !== KEPT) await caches.delete(k);
  if (OFF) return self.registration.unregister();
  await self.clients.claim();
})()));

/* ---------- the two things it answers ---------- */
self.addEventListener("fetch", e => {
  if (OFF || e.request.method !== "GET") return; const u = new URL(e.request.url); if (u.origin !== location.origin) return;
  if (e.request.mode === "navigate"){ const p = pageOf(u); if (p) e.respondWith(page(e, p)); return; }
  if (u.pathname.startsWith(AT)) e.respondWith(piece(u.pathname.slice(AT.length)));
});
const fresh = new Map();                                            /* the HTML that just went by, for the edition that is about to be kept */
async function page(e, p){
  const had = await record(p), net = fetch(e.request); let quiet = 0;
  try {
    const r = await Promise.race([net, new Promise((_, no) => { quiet = setTimeout(() => no(new Error("silent")), had ? WAIT : LONG); })]); clearTimeout(quiet);
    if (r.status >= 500 && had) return serve(p, had);
    if (r.ok && !r.redirected && r.type === "basic"){ const c = r.clone(); e.waitUntil(c.text().then(t => { fresh.set(p, t); }).catch(() => {})); }
    return r;
  } catch (_) { clearTimeout(quiet); net.catch(() => {}); if (had) return serve(p, had); return offline(); }
}
async function offline(){ const r = await record("offline"); return r ? serve("offline", r) : new Response("<!doctype html><meta name=viewport content='width=device-width'><title>Exile</title><body style='margin:0;display:grid;place-items:center;min-height:100vh;background:#0A1440;color:#fff;font:600 1.1rem system-ui;text-align:center'><p>No connection.<br>Try again in a minute.</p>", {status:503, headers:{"Content-Type":TYPE.html}}); }

/* ---------- editions: <page> is a note {id, at, html, files:{"/arena.js":"<hash>.js"}}, f/<hash>.js is a file. Same bytes are kept once ---------- */
const box = () => caches.open(KEPT), hex = async b => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].slice(0, 9).map(x => x.toString(16).padStart(2, "0")).join("");
const record = async p => { try { const r = await (await box()).match(AT + "note/" + p); return r ? await r.json() : null; } catch (_) { return null; } };
const esc = p => AT + p;
const serve = (p, had) => {
  const html = had.html.replace(/<html\b/, '<html data-kept="' + had.at + '"').replace(/\b(src|href)="(\/[^"]+)"/g, (all, a, f) => had.files[f] ? a + '="' + esc(p) + f + '"' : all).replace(/url\("(\/[^"]+)"\)/g, (all, f) => had.files[f] ? 'url("' + esc(p) + f + '")' : all)
    .replace(/(<script\b[^>]*\/arena\.js"[^>]*><\/script>)/, (all) => had.files["/app/kept.js"] ? all + '\n<script defer src="' + esc(p) + '/app/kept.js"></script>' : all);      /* remembers the last answers of the server, see there */
  return new Response(html, {headers:{"Content-Type":TYPE.html, "Cache-Control":"no-store", "X-Exile":"kept"}});
};
async function piece(rest){
  const i = rest.indexOf("/"), p = rest.slice(0, i), f = rest.slice(i), had = await record(p), k = had && had.files[f], r = k && await (await box()).match(AT + "f/" + k);
  if (!r) return new Response("", {status:404}); const x = k.split(".").pop(), head = {"Content-Type":TYPE[x] || "application/octet-stream", "Cache-Control":"no-store"};
  if (x !== "js" && x !== "css") return new Response(await r.blob(), {headers:head});
  return new Response((await r.text()).replace(/(["'(])(\/[\w./-]+)(?=["')])/g, (all, q, a) => had.files[a] ? q + esc(p) + a : all), {headers:head});      /* fonts in a style, scripts a script loads later */
}

/* Look at the page as it is on the network now and say its edition's id. store: keep it. how: "default" takes the bytes the page just ran with, "no-cache" asks the server. */
const EXTRA = ["/art2.js", "/shell.js", "/shell.css", "/app/kept.js", "/fonts/saira-latin-900-italic.woff2", "/fonts/sora.woff2", "/fonts/saira-condensed-latin-800-normal.woff2", "/fonts/saira-condensed-latin-600-normal.woff2"];
async function edition(p, how, store, more, html){
  if (!html){ const r = await fetch(urlOf(p), {cache:how}); if (!r.ok) throw new Error("no page"); html = await r.text(); }
  const list = [...html.matchAll(/\b(?:src|href)="(\/[^"?#]+)"/g)].map(m => m[1]).concat(p === "offline" ? [] : EXTRA, more || []).filter((f, i, a) => MAY.test(f) && a.indexOf(f) === i), files = {}, got = new Map();
  await Promise.all(list.map(async f => { const r = await fetch(f, {cache:how}); if (!r.ok || r.redirected){ if (EXTRA.includes(f) || !html.includes('"' + f + '"')) return; throw new Error("missing " + f); } const b = await r.arrayBuffer(), k = await hex(b) + "." + f.split(".").pop(); files[f] = k; got.set(k, b); }));
  const id = await hex(new TextEncoder().encode(html + JSON.stringify(Object.keys(files).sort().map(f => f + files[f]))));
  if (store){ const c = await box(), had = await record(p); if (!had || had.id !== id) for (const [k, b] of got) if (!await c.match(AT + "f/" + k)) await c.put(AT + "f/" + k, new Response(b)); await c.put(AT + "note/" + p, new Response(JSON.stringify({id, at:new Date().toISOString(), html, files}))); }
  return id;
}
let busy = Promise.resolve(); const inLine = fn => { const p = busy.then(fn, fn); busy = p.catch(() => {}); return p; };      /* one at a time, so the tidying never throws away a file that is about to be used */
const keep = (p, more) => inLine(async () => {
  const had = await record(p), html = fresh.get(p); fresh.delete(p); const id = await edition(p, "default", true, more, html); if (had && had.id === id) return id;      /* nothing new: the time was written down, that is all */
  const c = await box(), notes = (await c.keys()).filter(r => r.url.includes(AT + "note/")), used = new Set();
  for (const n of notes) Object.values((await (await c.match(n)).json()).files).forEach(k => used.add(k));
  for (const r of await c.keys()){ const i = r.url.indexOf(AT + "f/"); if (i > 0 && !used.has(r.url.slice(i + AT.length + 2))) await c.delete(r); } return id;
});

/* ---------- what shell.js asks ---------- */
self.addEventListener("message", e => {
  const d = e.data || {}, say = x => { if (e.ports && e.ports[0]) e.ports[0].postMessage(x); }; if (OFF || !d.do) return; const p = String(d.page || "");
  if (d.do === "keep" && PAGES.has(p)) e.waitUntil(keep(p, Array.isArray(d.more) ? d.more.map(String) : []).then(id => say({id}), () => say({id:null})).then(async () => { const o = await record("offline"); if (!o || Date.now() - Date.parse(o.at) > 864e5) await keep("offline").catch(() => {}); if (!d.thrifty) for (const q of ALONE){ const h = await record(q); if (q !== p && (!h || Date.now() - Date.parse(h.at) > 7 * 864e5)) await keep(q).catch(() => {}); } }));
  if (d.do === "look" && PAGES.has(p)) e.waitUntil(edition(p, "no-cache", false, Array.isArray(d.more) ? d.more.map(String) : []).then(id => say({id}), () => say({id:null})));      /* is there a new version of the page that is open? */
  if (d.do === "all") e.waitUntil((async () => { for (const q of PAGES) if (!await record(q)) await keep(q).catch(() => {}); say({id:"all"}); })());      /* Exile on the home screen: every page works on the plane, also the ones not opened yet */
});
