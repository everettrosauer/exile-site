/* Counting without names, for /numbers. shell.js loads it last, only with count: true in config.js. Every word: tools/numberstest/README.md.
   This phone keeps a small diary ("exile_count"). What goes out is ["2026-12-28", "came", "new"]: one more person who is new today. No id, no cookie, and the server is not told who.
     CNT.done("grid")  a game is over (shell.js says it where there are coins)   CNT.did()  a vote, a film   CNT.heard(fn, body, out)  the server said yes (app.js)
   It goes out when the page is put away: three times a day, then every 20 minutes at most. "Do not track": nothing is written down or sent */
(function(){
  "use strict"; const AR = window.AR, EX = window.EX, N = navigator; if (window.CNT || !AR || !EX || !EX.cfg) return;
  const KEY = "count", off = N.globalPrivacyControl === true || [N.doNotTrack, window.doNotTrack].some(x => x === "1" || x === "yes"), robot = !window.__test && (N.webdriver || /bot\b|crawl|spider|slurp|lighthouse|headless/i.test(N.userAgent));
  if (off){ AR.store.set(KEY, null); return; } if (robot) return;
  const DAY = 864e5, GAP = 12e5, FREE = 3, MOST = 40, SITE = /(^|\.)joinexile\.com$/, today = () => AR.day(), plus = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * DAY).toISOString().slice(0, 10);
  /* f: the first day. s: where from. d: the last day. t: said today. e: said for good. q: waits. w: on its way. n, l: how often today, and when. g: the tables */
  const book = () => { const b = AR.store.get(KEY); return b && typeof b === "object" ? b : null; }, keep = b => AR.store.set(KEY, b);
  if (book() && book().off) return;      /* the owner's own phone is no visitor */

  /* ---------- where from: the mark in the link, a friend, the page before, the app around this browser ---------- */
  const TAG = /^(tt|ig|yt|fb|sc|x|rd|sms)([1-9]\d?)?$/, APPS = [[/tiktok|musical_ly|bytedance/i, "tt"], [/instagram/i, "ig"], [/snapchat/i, "sc"], [/fban|fbav|fb_iab/i, "fb"], [/twitter/i, "x"], [/reddit/i, "rd"]],
    HOSTS = [[/(^|\.)tiktok\./, "tt"], [/(^|\.)instagram\./, "ig"], [/(^|\.)(youtube\.|youtu\.be$)/, "yt"], [/(^|\.)facebook\./, "fb"], [/(^|\.)snapchat\./, "sc"], [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "x"], [/(^|\.)reddit\./, "rd"], [/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|brave|qwant|startpage)\./, "search"]];
  const url = t => { try { return new URL(t); } catch (_) { return null; } }, mark = (q, path, hash) => { const v = (q.get("v") || "").toLowerCase(), has = k => !!q.get(k); return TAG.test(v) ? v : has("code") ? "invite" : has("beat") || has("from") || (has("s") && has("t")) || (path === "/reel" && has("p")) || (path === "/trapdoor" && has("show")) || (path === "/versus" && has("a")) || /[#&][a-z]{1,3}=/.test(hash) ? "friend" : ""; };
  const whence = () => { const r = url(document.referrer), own = r && (r.host === location.host || SITE.test(r.hostname)), m = mark(EX.q, location.pathname, AR.fun.came || location.hash) || (own ? mark(r.searchParams, r.pathname, "") : ""); if (m) return m; if (r && !own){ const h = HOSTS.find(x => x[0].test(r.hostname)); if (h) return h[1]; } const a = APPS.find(x => x[0].test(N.userAgent)); return a ? a[1] : r && !own ? "other" : "straight"; };
  const inApp = () => !!(window.SHELL && SHELL.isApp()), page = location.pathname === "/" ? "home" : (/^\/([a-z]+)/.exec(location.pathname) || [])[1] || "other", game = (AR.GAMES.find(g => g.path === location.pathname) || {}).k || "";

  /* ---------- the diary ---------- */
  const say = (b, kind, what, ever) => { const k = kind + (what ? " " + what : ""), had = ever ? b.e : b.t; if (had.includes(k)) return; had.push(k); b.q.push(what ? [b.d, kind, what] : [b.d, kind]); };
  const turn = b => {      /* a new day, or the first one. Not a clock that is put right */
    const d = today(); if (b && (b.d === d || b.d === plus(d, 1))) return b; const app = AR.store.get("app") || {}, old = app.days > 1 || (!b && inApp());      /* here before anybody counted */
    if (!b) b = {f:old ? "old" : d, s:old ? (inApp() ? "app" : "before") : whence(), e:[], q:[]};
    const back = b.f !== d; Object.assign(b, {d, t:[], n:0, l:0, q:(b.q || []).filter(x => x[0] >= plus(d, -1))}); say(b, "came", back ? "back" : "new"); if (back){ say(b, "back", b.f > plus(d, -36) && b.f !== "old" ? b.f : "old"); if (b.f !== "old") say(b, "again", b.s, true); } else say(b, "page", page, true);
    say(b, "from", b.s, true); say(b, "hour", new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", hour:"2-digit", hourCycle:"h23"}).format(AR.now()).slice(0, 2)); return b;
  };
  let good = true; const write = fn => { let b = book(); if (!good || b && b.off) return; b = turn(b); if (fn) fn(b); good = keep(b); };      /* a phone that can not remember is not counted at all */
  const did = b => { say(b, "play"); say(b, "play1", b.s, true); }, sent = () => write(b => { did(b); say(b, "send"); say(b, "send1", b.s, true); });
  const CNT = window.CNT = {
    done(k){ write(b => { if (k) say(b, "done", k); did(b); }); }, did(){ write(did); },
    heard(fn, a, out){ if (!a) return; if (fn === "pings" && a.action === "on") return write(b => say(b, "pings", "", true)); if (fn !== "knockout" || a.action !== "save") return; const g = out && out.group && out.group.id, how = a.create !== undefined ? "start" : a.code && g && g !== AR.store.get("ko_group") ? "join" : "";
      write(b => { if (a.picks !== undefined){ say(b, "picks"); did(b); } if (how && !b.t.some(x => /^group /.test(x))) say(b, "group", how); if (how) say(b, "group1", b.s, true); }); },
    picks(){ write(b => { say(b, "picks"); did(b); }); },
    seat(how){ write(b => say(b, "seat", how)); },
  };
  Object.keys(CNT).forEach(k => { const fn = CNT[k]; CNT[k] = (...a) => { try { fn(...a); } catch (_) {} }; });

  /* ---------- tables that come back, from what /tonight keeps here. Only the phone that opened one speaks. A night: three people, an evening of rounds is one. Again: another one in the eight days before, here
     or with three of the same people, and somebody locked in on a later day. g {table: [last evening, week of table, of table_again]} ---------- */
  const tables = b => {
    const m = AR.store.get("tonight") || {}, was = b.g, yes = plus(today(), -1), L = [], n = b.q.length, week = d => Math.floor((Date.parse(d) / DAY + 3) / 7); b.g = {};
    for (const id in m.t) try { const T = JSON.parse(m.t[id].t); if (T.by === m.me) b.g[id] = was && was[id] || [];
      for (const d in T.n){ const N = T.n[d], at = N.g && N.g[0], P = (at ? N.g[1] : Object.keys(N.p)).filter(k => !T.m[k].g); if (P.length > 2 && T.h[N.o ? "q" + Math.floor(at / 1e4) : d]) L.push({id, P, e:N.o ? AR.day(at) : d, l:AR.day(6e4 * Math.max(...P.map(k => N.p[k][1])))}); } } catch (_) {}
    for (const x of L.sort((x, y) => x.e + y.l < y.e + x.l ? -1 : 1)){ const G = b.g[x.id] || [x.e], near = e => e < x.e && e < x.l && e >= plus(x.e, -8), K = L.filter(y => y.e < x.e && y.P.filter(k => x.P.includes(k)).length > 2), d = x.e < yes ? yes : x.e, w = week(d); x.a = near(G[0]) || K.some(y => near(y.e));
      if (x.e <= G[0]) continue; G[0] = x.e; if (x.e >= plus(yes, was ? -7 : 0)) ["table", "table_again"].forEach((k, i) => { if (i && !x.a) return; b.q.push([d, k, G[i + 1] === w || K.some(y => y.id !== x.id && week(y.e) === w && (!i || y.a)) ? "more" : "first"]); G[i + 1] = w; }); }
    return b.q.length > n;
  };

  /* ---------- out. No login, no cookie, and not the address of this page ---------- */
  function send(){
    const b = book(), now = Date.now(); if (!b || b.off) return; const night = tables(b); if (!keep(b) || !b.q.length || N.onLine === false || (!night && b.n >= FREE && now - b.l < GAP && now >= b.l)) return; const out = b.q.filter((x, i) => b.q.findIndex(y => "" + y === "" + x) === i).slice(0, MOST); b.q = b.q.filter(x => !out.includes(x)); b.w = out; b.n++; b.l = now; if (!keep(b)) return;
    const over = yes => { const c = book(); if (!c || !c.w) return; if (!yes){ c.q = c.w.concat(c.q || []).slice(0, 80); c.n = FREE; } delete c.w; keep(c); };      /* not again within the 20 minutes */
    try { fetch(EX.cfg.url + "/rest/v1/rpc/nu_add", {method:"POST", headers:{apikey:EX.cfg.key, "Content-Type":"application/json"}, body:JSON.stringify({p:out}), keepalive:true, credentials:"omit", referrerPolicy:"no-referrer", cache:"no-store"}).then(r => over(r.ok), () => over(false)); } catch (_) { over(false); }
  }
  /* somebody sends something */
  if (N.share) try { const was = N.share.bind(N); N.share = d => { const p = was(d); p.then(sent, () => {}); return p; }; } catch (_) {}
  const share = EX.share; EX.share = d => { const p = share(d); p.then(how => { if (how !== "no") sent(); }, () => {}); return p; };
  addEventListener("appinstalled", () => write(b => say(b, "home", "", true)));

  const start = () => { write(b => { delete b.w; if (game) say(b, "open", game); if (inApp()) say(b, "home", "", true); }); };
  if (document.hidden) document.addEventListener("visibilitychange", function on(){ if (!document.hidden){ document.removeEventListener("visibilitychange", on); start(); } }); else start();
  document.addEventListener("visibilitychange", () => { if (document.hidden) send(); else write(); }); addEventListener("pagehide", send);
})();
