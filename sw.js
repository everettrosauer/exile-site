/* Exile without a connection. The one rule: ONLINE THIS FILE IS NOT THERE. Every page and every file comes from the network the way
   it always did, so a deploy reaches people on the next load and nobody is ever stuck on an old version.

   What it answers, and nothing else:
     1. Opening one of the pages in PAGES. Network first. When the network is dead, or silent for WAIT ms, the page comes from the copy this
        phone kept. No copy yet: /offline, which has a small game in it (after LONG ms of silence).
     2. /app/kept/..., an address that exists only in here: the files of a kept page.
     3. Pings (the last part of this file). They have nothing to do with pages and files: a ping comes in, a ping is tapped, that is all.
   Everything else (/classic, /play, /matchup, /league, /account, /join, /rules, /special, site.js, app.js, every picture, every call to supabase.co)
   gets no respondWith at all. Browsers that know addRoutes do not even wake this worker for them.

   Why a script never meets a page of another version: a page is kept as one EDITION, its HTML and exactly the files it ran with, taken from the
   browser's own cache a few seconds after it worked (shell.js asks for it, so a page that never ran is never kept, and it costs no second download).
   A kept page is served whole: every address in it is turned into /app/kept/<page>/..., so its files come from its own edition too, never
   from a newer deploy. Two pages kept before and after a deploy each keep their own files. That is why there is no "copy first,
   refresh later" and no fallback for single scripts: a page is all network or all copy.

   Names with a print. Since build/build.mjs a file's address says which one it is (/arena.js?v=4f3a9c21), and the page's HTML says which ones it wants. So an edition is as new as its HTML: the same HTML means
   there is nothing to fetch and nothing to look at. Editions from before that (and a folder that is served without the build) have plain names, and are kept and looked at the old way: every file by its bytes.

   KILL SWITCH. Set OFF to true and deploy. The pages ask for this file under its print (shell.js), so the next page somebody opens brings the new one. It takes over at
   once, throws all copies away, turns the pings of this phone off and removes itself. Nobody has to do anything, open pages keep running. The next page
   with push.js then has the phone forgotten on the other end too (it reads the line with OFF in this file, so leave that line as it is). Do not just delete the file:
   a 404 leaves the old worker in place. (On the page side the same: shell:false in config.js.)
   Changed how things are kept? Give KEPT a new number, the old copies go away by themselves. A new page? Add its name to PAGES.
   "home" in PAGES is the front page, /. */
"use strict";
const OFF = false, KEPT = "exile-kept-3", WAIT = 3500, LONG = 20e3, AT = "/app/kept/";
const PAGES = new Set(("home games knockout slips streak pickem mystery wrongguy grid higher path huddle five cards scores game lines players player team ranks me paper "
  + "iq tiers wheel squares bingo playoffs bracket parlay party call rundown group tv duel draft kick threes rookie trade island how perfect blind vote sit awards wrapped roast calledit seven sweat superbowl bookie picksix recap rewind rivals flame drill reel versus trapdoor closet exile punishments big map fans capsule wars dance watch imposter couch scramble walkout tonight proof robbed legs support print-bracket print-squares").split(" "));
const ALONE = ["kick", "threes", "rookie", "drill", "rewind"];                         /* need no server at all: they come along with the first page that is kept, so they work on a plane without ever having been opened */
const SETS = {perfect:["/perfect-nba.json", "/perfect-nfl.json"], rewind:["/rewind-tapes.json"]};      /* the lists of a page that was never opened. An open one names the ones it has used (shell.js) */
const TYPE = {json:"application/json; charset=utf-8", html:"text/html; charset=utf-8", js:"text/javascript; charset=utf-8", css:"text/css; charset=utf-8", svg:"image/svg+xml", png:"image/png", woff2:"font/woff2"};
const MAY = /^\/(?:[\w-]+\.(?:js|css|json)|vendor\/[\w.-]+\.js|fonts\/[\w.-]+\.woff2|app\/[\w.-]+\.(?:js|css|svg|png))$/;      /* what may be part of an edition. The PDFs in /print never are: whoever wants one saves it */
const V = /^([^?]+)(?:\?v=(\w+))?$/, bare = f => (V.exec(f) || [])[1] || "", printOf = f => (V.exec(f) || [])[2] || "", may = f => MAY.test(bare(f)), printed = html => /<script\b[^>]*\bsrc="\/[\w-]+\.js\?v=\w+"/.test(html);
const isList = f => f.endsWith(".json");                            /* the players of /perfect: a new list is not a new version of the page, so it does not count for the id of an edition */
const pageOf = u => { const m = /^\/([a-z]+(?:-[a-z]+)*)$/.exec(u.pathname), p = u.pathname === "/" ? "home" : m && m[1]; return p && PAGES.has(p) ? p : null; }, urlOf = p => p === "home" ? "/" : "/" + p;

/* ---------- coming and going ---------- */
self.addEventListener("install", e => {
  self.skipWaiting(); if (OFF) return;
  try { if (e.addRoutes) e.waitUntil(Promise.resolve(e.addRoutes({condition:{not:{or:[...[...PAGES].map(p => ({urlPattern:{pathname:urlOf(p)}, requestMode:"navigate"})), {urlPattern:{pathname:AT + "*"}}]}}, source:"network"})).catch(() => {})); } catch (_) {}
  e.waitUntil(keep("offline").catch(() => {}));                    /* the page for pages never seen has to be here before it is needed */
});
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (OFF ? k.startsWith("exile-") : k.startsWith("exile-kept-") && k !== KEPT) await caches.delete(k);
  if (OFF){ const s = await phone().catch(() => null); if (s) await s.unsubscribe().catch(() => {}); for (const w of await tabs()) w.postMessage({do:"off"}); return self.registration.unregister(); }
  await self.clients.claim();
})()));

/* ---------- the two things it answers ---------- */
self.addEventListener("fetch", e => {
  if (OFF || e.request.method !== "GET") return; const u = new URL(e.request.url); if (u.origin !== location.origin) return;
  if (e.request.mode === "navigate"){ const p = pageOf(u); if (p) e.respondWith(page(e, p)); return; }
  if (u.pathname.startsWith(AT)) e.respondWith(piece(u.pathname.slice(AT.length) + u.search));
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
const record = async p => { try { const r = await (await box()).match(AT + "note/" + p), n = r ? await r.json() : null; return n && [...n.html.matchAll(/\bsrc="(\/[\w-]+\.js\?v=\w+)"/g)].every(m => n.files[m[1]]) ? n : null; } catch (_) { return null; } };      /* a page whose files are not all here is no copy */
const esc = p => AT + p;
const serve = (p, had) => {
  const kept = had.files["/app/kept.js"] && '<script defer src="' + esc(p) + '/app/kept.js', html = had.html.replace(/<html\b/, '<html data-kept="' + had.at + '"').replace(/\b(src|href)="(\/[^"]+)"/g, (all, a, f) => had.files[f] ? a + '="' + esc(p) + f + '"' : all).replace(/url\("(\/[^"]+)"\)/g, (all, f) => had.files[f] ? 'url("' + esc(p) + f + '")' : all)
    .replace(/<script\b[^>]*\bdata-run\b/, all => kept ? kept + '?shelf"></script>\n' + all : all).replace(/(<script\b[^>]*\/arena\.js(?:\?v=\w+)?"[^>]*><\/script>)/, all => kept ? all + "\n" + kept + '"></script>' : all);      /* remembers the last answers of the server, see there. In a pack arena.js is run by the page's own pack, so this one waits on the shelf too */
  return new Response(html, {headers:{"Content-Type":TYPE.html, "Cache-Control":"no-store", "X-Exile":"kept"}});
};
async function piece(rest){
  const i = rest.indexOf("/"), p = rest.slice(0, i), shelf = rest.endsWith("?shelf"), f = rest.slice(i).replace(/\?shelf$/, ""), had = await record(p), k = had && had.files[f], r = k && await (await box()).match(AT + "f/" + k);
  if (!r) return isList(f) && MAY.test(f) ? fetch(f).catch(() => new Response("", {status:404})) : new Response("", {status:404}); const x = k.split(".").pop(), head = {"Content-Type":TYPE[x] || "application/octet-stream", "Cache-Control":"no-store"};
  if (x !== "js" && x !== "css") return new Response(await r.blob(), {headers:head});
  const lists = Object.keys(had.files).filter(isList), t = (await r.text()).replace(/(["'(])(\/[\w./-]+(?:\?v=\w+)?)(?=["')])/g, (all, q, a) => had.files[a] || (a.endsWith("-") && lists.some(f => f.startsWith(a))) ? q + esc(p) + a : all); return new Response(shelf ? 'XF.f["' + f + '"]=function(){\n' + t + "\n};" : t, {headers:head});      /* fonts in a style, scripts a script loads later, a list whose name is put together ("/perfect-" + league + ".json") */
}

/* Look at the page as it is on the network now and say its edition's id. store: keep it. how: "default" takes the bytes the page just ran with, "no-cache" asks the server. */
const EXTRA = ["/art2.js", "/shell.js", "/shell.css", "/app/kept.js", "/fonts/saira-latin-900-italic.woff2", "/fonts/sora.woff2", "/fonts/saira-condensed-latin-800-normal.woff2", "/fonts/saira-condensed-latin-600-normal.woff2"];
async function edition(p, how, store, more, html, had){
  if (!html){ const r = await fetch(urlOf(p), {cache:how}); if (!r.ok) throw new Error("no page"); html = await r.text(); }
  const full = printed(html), all = (more || []).filter(f => isList(f) || !full || printOf(f)); let id = full ? await hex(new TextEncoder().encode(html)) : "";      /* full: the names have prints. Then the HTML alone says which version this is: one request, not thirty */
  if (full && !store) return id; const note = files => box().then(c => c.put(AT + "note/" + p, new Response(JSON.stringify({id, at:new Date().toISOString(), html, files}))));
  if (full && had && had.id === id && all.every(f => !may(f) || had.files[f])){ await note(had.files); return id; }      /* nothing new: only the time is written down */
  const named = [...html.matchAll(/\b(?:src|href)="(\/[^"#]+)"/g)].map(m => m[1]), files = full && had && had.id === id ? Object.assign({}, had.files) : {}, got = new Map(), texts = [], list = named.concat(all, p === "offline" || full ? [] : EXTRA).filter((f, i, a) => may(f) && a.indexOf(f) === i && (store || !isList(f)));
  const take = async f => { if (files[f]) return; const r = await fetch(f, {cache:how}); if (!r.ok || r.redirected){ if (EXTRA.includes(f) || !html.includes('"' + f + '"')) return; throw new Error("missing " + f); } const b = await r.arrayBuffer(), k = await hex(b) + "." + bare(f).split(".").pop(), v = printOf(f), t = /\.(js|css)$/.test(bare(f)) ? new TextDecoder().decode(b) : ""; if (v && !t.includes('"' + v + '"')) throw new Error("another version of " + f); files[f] = k; got.set(k, b); if (/\.js$/.test(bare(f))) texts.push(t); };
  await Promise.all(list.map(take));
  if (full && p !== "offline") for (let left = EXTRA, i = 0; left.length && i < 3; i++){ const now = left.map(f => [f, /^\/[\w-]+\.(js|css)$/.test(f) ? texts.map(t => t.split('"' + f + "?v=")[1]).filter(Boolean).map(t => f + "?v=" + /^\w*/.exec(t)[0])[0] : f]); left = now.filter(x => !x[1]).map(x => x[0]); await Promise.all(now.map(x => x[1]).filter(Boolean).map(f => take(f).catch(() => {}))); }      /* what the scripts of this very edition call them: shell.js is named in the kit, shell.css in shell.js */
  if (!full) id = await hex(new TextEncoder().encode(html + JSON.stringify(Object.keys(files).filter(f => !isList(f)).sort().map(f => f + files[f]))));
  if (store){ const c = await box(); if (!had || had.id !== id || Object.keys(files).some(f => files[f] !== had.files[f])) for (const [k, b] of got) if (!await c.match(AT + "f/" + k)) await c.put(AT + "f/" + k, new Response(b)); await note(files); }
  return id;
}
let busy = Promise.resolve(); const inLine = fn => { const p = busy.then(fn, fn); busy = p.catch(() => {}); return p; };      /* one at a time, so the tidying never throws away a file that is about to be used */
const keep = (p, more) => inLine(async () => {
  const had = await record(p), html = fresh.get(p); fresh.delete(p); const id = await edition(p, "default", true, (more || []).concat(had ? Object.keys(had.files).filter(isList) : []), html, had);      /* a list from an earlier visit stays */
  if (had && had.id === id) return id;      /* nothing new: the time was written down, that is all */
  const c = await box(), notes = (await c.keys()).filter(r => r.url.includes(AT + "note/")), used = new Set();
  for (const n of notes) Object.values((await (await c.match(n)).json()).files).forEach(k => used.add(k));
  for (const r of await c.keys()){ const i = r.url.indexOf(AT + "f/"); if (i > 0 && !used.has(r.url.slice(i + AT.length + 2))) await c.delete(r); } return id;
});

/* ---------- what shell.js asks ---------- */
self.addEventListener("message", e => {
  const d = e.data || {}, say = x => { if (e.ports && e.ports[0]) e.ports[0].postMessage(x); }; if (OFF || !d.do) return; const p = String(d.page || "");
  if ((d.do === "hold" || d.do === "keep") && PAGES.has(p)) e.waitUntil(keep(p, Array.isArray(d.more) ? d.more.map(String) : []).then(id => say({id}), () => say({id:null})).then(async () => { const o = await record("offline"); if (!o || Date.now() - Date.parse(o.at) > 7 * 864e5) await keep("offline").catch(() => {}); if (!d.thrifty) for (const q of ALONE){ const h = await record(q); if (q !== p && (!h || Date.now() - Date.parse(h.at) > 30 * 864e5)) await keep(q, SETS[q]).catch(() => {}); } }));      /* "keep" is what a tab from before the prints says, "hold" what shell.js says now: a worker from before the prints does not know it, and that is right, it would keep the page with holes. The five of ALONE: about 16 requests once, then five a month */
  if (d.do === "look" && PAGES.has(p)) e.waitUntil(edition(p, "no-cache", false, Array.isArray(d.more) ? d.more.map(String) : []).then(id => say({id}), () => say({id:null})));      /* is there a new version of the page that is open? */
  if (d.do === "all") e.waitUntil((async () => { for (const q of PAGES) if (!await record(q)) await keep(q, SETS[q]).catch(() => {}); say({id:"all"}); })());      /* Exile on the home screen: every page works on the plane, also the ones not opened yet */
});

/* ---------- pings. The other end sends {title, body, url, tag, kind}. push.js turns them on and off and listens to what is said to the page in here ----------
   A ping is always shown, also one that can not be read. The one exception: the very page it is about is open and in sight. Then that page gets it and says it in its own small
   bar, and only when the page does not answer it is shown after all. Safari gets no exception: it takes the pings away from a site that keeps three to itself.
   "hello" is the one somebody asked for to see that it works (Send me one now): that one is always a real one, and always buzzes.
   Whatever a ping says, a tap never leads anywhere but to our own site. */
const tabs = () => self.clients.matchAll({type:"window", includeUncontrolled:true}), phone = async () => self.registration.pushManager ? self.registration.pushManager.getSubscription() : null;
const STRICT = /applewebkit/i.test(navigator.userAgent) && !/chrome|chromium|android/i.test(navigator.userAgent), FRONT = "/knockout";
const inside = to => { try { const u = new URL(typeof to === "string" && to ? to : FRONT, location.origin); if (u.origin === location.origin) return u.pathname + u.search + u.hash; } catch (_) {} return FRONT; };
const at = (w, to, loose) => { const a = new URL(w.url), b = new URL(to, location.origin), n = p => p.replace(/\/$/, ""); return n(a.pathname) === n(b.pathname) && [...b.searchParams].every(([k, v]) => a.searchParams.get(k) === v || (loose && !a.searchParams.has(k))); };      /* is this tab on that page? loose: an address that does not say which league or group may be the one */
const heard = (w, m) => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = () => ok(true); setTimeout(() => ok(false), 900); try { w.postMessage(m, [c.port2]); } catch (_) { ok(false); } });
self.addEventListener("push", e => { if (!OFF) e.waitUntil(ping(e.data)); });
async function ping(data){
  let d = null; try { d = data.json(); } catch (_) {} if (!d || typeof d !== "object" || Array.isArray(d)) d = {}; const word = (x, n) => typeof x === "string" ? x.trim().slice(0, n) : "", has = word(d.title, 90) || word(d.body, 240);
  const m = {title:word(d.title, 90) || "Exile", body:word(d.body, 240) || (has ? "" : "Something happened in your group. Take a look."), url:inside(d.url), kind:word(d.kind, 20)}; m.tag = word(d.tag, 80) || m.kind || "exile";
  const had = (await self.registration.getNotifications({tag:m.tag}).catch(() => [])).filter(n => n.tag === m.tag);
  if (!STRICT && m.kind !== "hello") for (const w of await tabs().catch(() => [])) if (w.visibilityState === "visible" && at(w, m.url, true) && await heard(w, Object.assign({do:"ping"}, m))){ had.forEach(n => n.close()); return; }
  return self.registration.showNotification(m.title, {body:m.body, tag:m.tag, icon:"/app/icon-192.png", badge:"/app/badge-96.png", vibrate:[70, 50, 110], renotify:had.length > 0 && (m.kind === "hello" || !had.some(n => ((n.data || {}).kind || "") === m.kind)), data:{url:m.url, kind:m.kind}});      /* the same thing again takes the place of the old one without another buzz */
}
self.addEventListener("notificationclick", e => { e.notification.close(); if (!OFF) e.waitUntil(lead(inside((e.notification.data || {}).url))); });
async function lead(to){      /* a tab that is there already, then any of the new pages, then any page of ours, then a new one */
  const all = await tabs(), ours = all.filter(w => pageOf(new URL(w.url))), w = all.find(x => at(x, to)) || ours.find(x => x.focused) || ours.find(x => x.visibilityState === "visible") || ours[0] || all[0];
  if (w) try { await w.focus().catch(() => {}); if (at(w, to)){ const u = new URL(to, location.origin); if (u.hash && new URL(w.url).hash !== u.hash) await heard(w, {do:"go", url:to}); return; }      /* the group is open already, the ping wants its chat */ if (await w.navigate(to).catch(() => null) || await heard(w, {do:"go", url:to})) return; } catch (_) {}
  return self.clients.openWindow(to);
}
/* The browser threw the address of this phone away. A new one right here, and the next page with push.js sees that it is another one and passes it on (only a page knows who is logged in) */
self.addEventListener("pushsubscriptionchange", e => { if (!OFF) e.waitUntil((async () => {
  if (!e.newSubscription && !await phone().catch(() => null)){ const was = e.oldSubscription && e.oldSubscription.options, t = await fetch("/config.js", {cache:"no-cache"}).then(r => r.text()).catch(() => ""), key = (/\bpush\s*:\s*["']([\w-]{40,})["']/.exec(t) || [])[1] || (!t && was && was.applicationServerKey); if (key) await self.registration.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:key}).catch(() => {}); }
  for (const w of await tabs()) w.postMessage({do:"moved"});
})()); });
