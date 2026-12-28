/* Counting without names. shell.js loads this last, and only when config.js says count: true. The page /numbers shows what comes out.
   Nobody gets a number, a cookie or an id. This phone keeps a small diary for itself ("exile_count": its first day here, where that visit came from, what it has said already). What goes out is a list of
   additions: ["2026-12-28", "came", "new"] means one more person who is new today. The server knows the words on its closed list, adds one, throws the rest away, and is not told who said it.
     CNT.done("grid")     a game is over (shell.js says it for every game that gives coins, the others say it themselves)
     CNT.did()            something that is as good as a finished game: a vote, a film to the end
     CNT.heard(fn, body, out)      a question to the server went well (app.js): picks, a group, pings
   Once a day and phone, so these are people and not taps: came (new or back), hour, back (their first day), play, send, group, picks, open and done (which game).
   Once in the life of a phone: from (which video, a friend, a search), page (where they landed), play1, send1, group1, again (the first time they came back), home, pings.
   It goes out when the page is put away: the first three times of a day at once (somebody who plays one game and leaves for good would look like somebody who never played), after that every 20 minutes at most. What did
   not get through waits, and is forgotten after a day. Is the page gone before the answer comes, it counts as arrived: never twice. "Do not track" and the privacy signal of the browser: not one thing is written down or sent, and the diary goes away */
(function(){
  "use strict"; const AR = window.AR, EX = window.EX, N = navigator; if (window.CNT || !AR || !EX || !EX.cfg) return;
  const KEY = "count", off = N.globalPrivacyControl === true || [N.doNotTrack, window.doNotTrack].some(x => x === "1" || x === "yes"), robot = !window.__test && (N.webdriver || /bot\b|crawl|spider|slurp|lighthouse|headless/i.test(N.userAgent));
  if (off){ AR.store.set(KEY, null); return; } if (robot) return;
  const DAY = 864e5, GAP = 12e5, FREE = 3, MOST = 40, SITE = /(^|\.)joinexile\.com$/, today = () => AR.day(), plus = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * DAY).toISOString().slice(0, 10);
  /* f: the first day. s: where from. d: the last day. t: said today. e: said once and for all. q: waits to go out. w: is on its way since. n, l: how often today, and when */
  const book = () => { const b = AR.store.get(KEY); return b && typeof b === "object" ? b : null; }, keep = b => AR.store.set(KEY, b);
  if (book() && book().off) return;      /* the owner's own phone (numbers.js) is no visitor */

  /* ---------- where from. The mark in the link, else a friend, else the page before, else the app around this browser ---------- */
  const TAG = /^(tt|ig|yt|fb|sc|x|rd|sms)([1-9]\d?)?$/, APPS = [[/tiktok|musical_ly|bytedance/i, "tt"], [/instagram/i, "ig"], [/snapchat/i, "sc"], [/fban|fbav|fb_iab/i, "fb"], [/twitter/i, "x"], [/reddit/i, "rd"]],
    HOSTS = [[/(^|\.)tiktok\./, "tt"], [/(^|\.)instagram\./, "ig"], [/(^|\.)(youtube\.|youtu\.be$)/, "yt"], [/(^|\.)facebook\./, "fb"], [/(^|\.)snapchat\./, "sc"], [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "x"], [/(^|\.)reddit\./, "rd"], [/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|brave|qwant|startpage)\./, "search"]];
  const url = t => { try { return new URL(t); } catch (_) { return null; } }, mark = (q, path, hash) => { const v = (q.get("v") || "").toLowerCase(), has = k => !!q.get(k); return TAG.test(v) ? v : has("code") ? "invite" : has("beat") || has("from") || (has("s") && has("t")) || (path === "/reel" && has("p")) || (path === "/trapdoor" && has("show")) || (path === "/versus" && has("a")) || /[#&][a-z]{1,3}=/.test(hash) ? "friend" : ""; };
  const whence = () => { const r = url(document.referrer), own = r && (r.host === location.host || SITE.test(r.hostname)), m = mark(EX.q, location.pathname, AR.fun.came || location.hash) || (own ? mark(r.searchParams, r.pathname, "") : ""); if (m) return m; if (r && !own){ const h = HOSTS.find(x => x[0].test(r.hostname)); if (h) return h[1]; } const a = APPS.find(x => x[0].test(N.userAgent)); return a ? a[1] : r && !own ? "other" : "straight"; };      /* on the second page already before this script came: the first one stands in the referrer */
  const inApp = () => !!(window.SHELL && SHELL.isApp()), page = location.pathname === "/" ? "home" : (/^\/([a-z]+)/.exec(location.pathname) || [])[1] || "other", game = (AR.GAMES.find(g => g.path === location.pathname) || {}).k || "";

  /* ---------- the diary ---------- */
  const say = (b, kind, what, ever) => { const k = kind + (what ? " " + what : ""), had = ever ? b.e : b.t; if (had.includes(k)) return; had.push(k); b.q.push(what ? [b.d, kind, what] : [b.d, kind]); };
  const turn = b => {      /* a new day, or the very first one. Not a clock that was a day ahead and is put right */
    const d = today(); if (b && (b.d === d || b.d === plus(d, 1))) return b; const app = AR.store.get("app") || {}, old = app.days > 1 || (!b && inApp());      /* here before anybody counted. An iPhone keeps the app on the home screen apart from Safari, so its first visit is none */
    if (!b) b = {f:old ? "old" : d, s:old ? (inApp() ? "app" : "before") : whence(), e:[], q:[]};
    const back = b.f !== d; Object.assign(b, {d, t:[], n:0, l:0, q:(b.q || []).filter(x => x[0] >= plus(d, -1))}); say(b, "came", back ? "back" : "new"); if (back){ say(b, "back", b.f > plus(d, -36) && b.f !== "old" ? b.f : "old"); if (b.f !== "old") say(b, "again", b.s, true); } else say(b, "page", page, true);
    say(b, "from", b.s, true); say(b, "hour", new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", hour:"2-digit", hourCycle:"h23"}).format(AR.now()).slice(0, 2)); return b;
  };
  let good = true; const write = fn => { if (!good) return; const b = turn(book()); if (fn) fn(b); good = keep(b); };      /* a phone that can not remember would be a new one on every page: it is not counted at all */
  const did = b => { say(b, "play"); say(b, "play1", b.s, true); }, sent = () => write(b => { did(b); say(b, "send"); say(b, "send1", b.s, true); });      /* nobody sends what they have not played, or seen */
  const CNT = window.CNT = {
    done(k){ write(b => { if (k) say(b, "done", k); did(b); }); }, did(){ write(did); },
    heard(fn, a, out){ if (!a) return; if (fn === "pings" && a.action === "on") return write(b => say(b, "pings", "", true)); if (fn !== "knockout" || a.action !== "save") return; const g = out && out.group && out.group.id, how = a.create !== undefined ? "start" : a.code && g && g !== AR.store.get("ko_group") ? "join" : "";
      write(b => { if (a.picks !== undefined){ say(b, "picks"); did(b); } if (how && !b.t.some(x => /^group /.test(x))) say(b, "group", how); if (how) say(b, "group1", b.s, true); }); },
    picks(){ write(b => { say(b, "picks"); did(b); }); },
    seat(how){ write(b => say(b, "seat", how)); },      /* seat.js: "guest", somebody sat down with only a name. "saved", and put a number on it later */
  };
  Object.keys(CNT).forEach(k => { const fn = CNT[k]; CNT[k] = (...a) => { try { fn(...a); } catch (_) {} }; });      /* whatever goes wrong in here, the page goes on */

  /* ---------- out. No login goes along, no cookie, and not the address of this page ---------- */
  function send(){
    const b = book(), now = Date.now(); if (!b || !b.q || !b.q.length || N.onLine === false || (b.n >= FREE && now - b.l < GAP && now >= b.l)) return; const out = b.q.slice(0, MOST); b.q = b.q.slice(MOST); b.w = out; b.n++; b.l = now; if (!keep(b)) return;
    const over = yes => { const c = book(); if (!c || !c.w) return; if (!yes){ c.q = c.w.concat(c.q || []).slice(0, 80); c.n = FREE; } delete c.w; keep(c); };      /* it did not work: not again within the 20 minutes */
    try { fetch(EX.cfg.url + "/rest/v1/rpc/nu_add", {method:"POST", headers:{apikey:EX.cfg.key, "Content-Type":"application/json"}, body:JSON.stringify({p:out}), keepalive:true, credentials:"omit", referrerPolicy:"no-referrer", cache:"no-store"}).then(r => over(r.ok), () => over(false)); } catch (_) { over(false); }
  }
  /* somebody sends something: the phone's own sheet, or a copied link. Every page goes through one of these two */
  if (N.share) try { const was = N.share.bind(N); N.share = d => { const p = was(d); p.then(sent, () => {}); return p; }; } catch (_) {}
  const share = EX.share; EX.share = d => { const p = share(d); p.then(how => { if (how !== "no") sent(); }, () => {}); return p; };
  addEventListener("appinstalled", () => write(b => say(b, "home", "", true)));

  const start = () => { write(b => { delete b.w; if (game) say(b, "open", game); if (inApp()) say(b, "home", "", true); }); };      /* w: the page went away while it was on its way */
  if (document.hidden) document.addEventListener("visibilitychange", function on(){ if (!document.hidden){ document.removeEventListener("visibilitychange", on); start(); } }); else start();
  document.addEventListener("visibilitychange", () => { if (document.hidden) send(); else write(); }); addEventListener("pagehide", send);
})();
