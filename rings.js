/* The row of round story rings, like the ones on top of Instagram: the reels of the rundown, your own week first. RINGS.fill(node) puts them in any box.
   Needs only the kit (arena.js, art.js). Brings its own rings.css. Asks nobody anything, so it is there at once, and its height never changes.
   A bright ring is a reel nobody watched on this device today, a gray one is done. rundown.js uses the same list and the same memory:
     RINGS.list            the reels: {k, name, text}
     RINGS.kept()          what this device saw today: {day, seen:{last:true}, at:{tonight:3}, you}. Starts over at 4 am in New York
     RINGS.mark(k)  RINGS.place(k, i)  RINGS.favs()  RINGS.face(k)      seen, the card where somebody stopped, the teams they follow, the drawing in a ring */
(function(){
  "use strict";
  const {h} = AR, KEY = "rundown", NS = "http://www.w3.org/2000/svg", me = document.currentScript && document.currentScript.src, CSS = me ? me.replace(/rings\.js/, "rings.css") : "/rings.css";
  const R = window.RINGS = {list:[{k:"you", name:"Your week", text:"All about you"}, {k:"last", name:"Last night", text:"The night in 60 seconds"}, {k:"tonight", name:"Tonight", text:"What to watch"}, {k:"hot", name:"Hot hands", text:"Who can't miss"}, {k:"hurt", name:"Who's hurt", text:"Who sits, who might"}, {k:"mine", name:"Your teams", text:"Only the ones you love"}]};
  /* your week, Tuesday to Monday. On Tuesday and Wednesday the last one, unless run */
  R.week = run => { const d = new Date(AR.now()), s = (d.getDay() + 5) % 7, at = n => new Date(d.getFullYear(), d.getMonth(), d.getDate() - s + n - (s < 2 && !run ? 7 : 0)), day = t => new Date(t - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); return {a:+at(0), z:+at(7), from:day(at(0)), to:day(at(6)), late:s < 2}; };
  R.own = () => { try { const G = k => AR.store.get(k) || {}, p = G("pocket"), c = G("week"); return [R.week(), R.week(1)].find(w => { const D = d => d >= w.from && d <= w.to, on = q => (q = Date.parse(q.starts)) >= w.a && q < w.z; return c.k === w.from && c.n > 2 || (p.slips || []).some(x => /won|lost/.test(x.status) && x.picks.some(on)) || (p.turns || []).some(t => /hit|miss/.test(t.result) && on(t.pick)) || Object.entries(p.days || {}).some(([d, g]) => D(d) && /"points":[1-9]/.test(JSON.stringify(g))) || [G("kick"), G("threes")].some(k => D(k.day) && k.dayBest); }) || null; } catch (_) { return null; } };
  R.who = mood => { let id = AR.store.get("guy") || "you"; try { id = JSON.parse(localStorage.getItem(EX.sb.auth.storageKey)).user.id; } catch (_) {} return STK.guy(mood, id, (AR.store.get("guy_look") || {}).hat); };
  R.kept = () => { const v = AR.store.get(KEY) || {}, day = AR.day(), o = v.day === day && v.seen && v.at ? v : {day, seen:{}, at:{}, you:v.you}, w = R.own(); o.seen.you = !!w && o.you === w.from; return o; };
  R.mark = k => { const v = R.kept(); v.seen[k] = true; delete v.at[k]; if (k === "you") v.you = (R.own() || {}).from; AR.store.set(KEY, v); };
  R.place = (k, i) => { const v = R.kept(); if (i) v.at[k] = i; else delete v.at[k]; AR.store.set(KEY, v); };
  /* the teams somebody follows, kept by the scores page. It has been written in three ways, so read all three */
  R.favs = () => { const v = AR.store.get("teams"), out = [], add = (lg, t) => { lg = String(lg).toLowerCase(); t = ART.abbr(t, lg); if (t && !out.some(x => x.t === t && x.lg === lg)) out.push({lg, t}); };
    if (Array.isArray(v)) v.forEach(x => { const m = typeof x === "string" ? /^(nfl|nba)\W?([A-Z]{2,4})$/i.exec(x) : x && x.t ? [0, x.league || "nfl", x.t] : null; if (m) add(m[1], m[2]); }); else if (v && typeof v === "object") ["nfl", "nba"].forEach(g => (Array.isArray(v[g]) ? v[g] : []).forEach(t => add(g, t))); return out; };
  const svg = (box, html) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", box); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.innerHTML = html; return s; };      /* only ever our own drawings */
  R.flame = () => svg("0 0 100 120", '<path d="M54 4c4 22-9 32-20 46-5-6-7-12-7-20C14 43 8 58 8 73c0 25 19 43 42 43s42-18 42-43C92 45 72 24 54 4z" fill="#d58a5a"/><path d="M54 4c4 22-9 32-20 46-5-6-7-12-7-20C14 43 8 58 8 73c0 9 3 18 7 25C8 66 44 56 54 4z" fill="#deb671"/><path d="M52 50c2 14-18 22-18 41a17 17 0 0 0 34 0c0-15-9-28-16-41z" fill="#f8e4c3"/>');
  R.patch = () => svg("0 0 140 60", '<rect x="2" y="6" width="136" height="48" rx="24" fill="#010704" opacity=".28" transform="translate(0 4)"/><rect x="2" y="6" width="136" height="48" rx="24" fill="#dac7a8"/><rect x="2" y="6" width="136" height="20" rx="10" fill="#fbf6eb" opacity=".3"/><rect x="45" y="6" width="50" height="48" fill="#f1eae0"/><g fill="#b48e71"><circle cx="16" cy="22" r="2.6"/><circle cx="28" cy="22" r="2.6"/><circle cx="16" cy="38" r="2.6"/><circle cx="28" cy="38" r="2.6"/><circle cx="112" cy="22" r="2.6"/><circle cx="124" cy="22" r="2.6"/><circle cx="112" cy="38" r="2.6"/><circle cx="124" cy="38" r="2.6"/></g><path d="M66 20h8v6h6v8h-6v6h-8v-6h-6v-8h6z" fill="#487762"/>');
  R.face = k => {
    const dice = AR.rng("rings " + AR.day() + " " + k), one = (list) => list[Math.floor(dice() * list.length)], mine = R.favs()[0];
    if (k === "last"){ const lg = AR.chose() || (dice() < .5 ? "nfl" : "nba"), t = one(ART.all[lg]); return AR.dye(h("span", "ring__a", ART.mark(t, lg)), t, lg); }
    if (k === "tonight"){ const d = new Date(AR.now()), lg = [0, 1, 4].includes(d.getDay()) && (d.getMonth() > 7 || d.getMonth() < 2) ? "nfl" : "nba", t = one(ART.all[lg]); return AR.dye(h("span", "ring__a is-shirt", ART.jersey(t, String(1 + Math.floor(dice() * 34)), lg)), t, lg); }      /* Sunday, Monday and Thursday in the season belong to football */
    if (k === "hot") return h("span", "ring__a is-flame", R.flame());
    if (k === "reel" || k === "robbed") return h("span", "ring__a is-reel", AR.sticker(k));
    if (k === "you") return h("span", "ring__a", R.who("happy"));
    if (k === "hurt") return h("span", "ring__a is-patch", R.patch());
    return mine ? AR.dye(h("span", "ring__a", ART.mark(mine.t, mine.lg)), mine.t, mine.lg) : h("span", "ring__a is-add", AR.ico("plus"));
  };
  let sheet = null;
  const css = () => sheet || (sheet = new Promise(ok => { if ([...document.styleSheets].some(s => String(s.href || "").includes("/rings.css"))) return ok(); const l = document.createElement("link"); l.rel = "stylesheet"; l.href = CSS; l.onload = l.onerror = () => ok(); document.head.append(l); setTimeout(ok, 1500); }));
  /* the touchdowns as cartoons have a page of their own (/reel), so this ring is not in R.list. The night's cruelest misses have one, too (/robbed). Gray once somebody was there today */
  const REEL = {k:"reel", name:"The reel", path:"/reel"}, ROBBED = {k:"robbed", name:"Robbed", path:"/robbed"}, there = k => (AR.store.get(k) || {}).on === AR.day(), saw = () => Object.assign({}, R.kept().seen, {reel:there("reel"), robbed:there("robbed")});
  /* "Tonight" on a Sunday at noon is "Today", and late at night it is about the next games (rundown.js knows which) */
  const name = x => { const d = new Date(AR.now()), t = d.getHours(); return x.k !== "tonight" ? x.name : t > 21 || t < 4 ? "Next up" : t < 17 && d.getDay() % 6 === 0 ? "Today" : x.name; };
  R.fill = node => {
    if (!node) return null; const row = h("nav", "rings"); row.setAttribute("aria-label", "The rundown"); row.style.cssText = "height:" + (node.closest(".back") ? 44 : 112) + "px;opacity:0;overflow:hidden";      /* 44: the quiet row on the front page (start.css) */      /* the height is set before the css is here, so nothing below ever moves */
    const seen = saw(), all = [...R.list.filter(x => x.k === "you" && R.own()), REEL, ...R.list.filter(x => x.k !== "you").flatMap(x => x.k === "last" ? [x, ROBBED] : [x])].map(x => { const a = h("a", "ring" + (seen[x.k] ? " is-seen" : ""), h("span", "ring__o", h("i", "ring__glow"), h("span", "ring__a is-wait")), h("span", "ring__t", name(x))); a.href = x.path || "/rundown?reel=" + x.k; a.dataset.reel = x.k; if (seen[x.k]) a.setAttribute("aria-label", name(x) + ", watched"); return a; });
    row.append(...all); node.replaceChildren(row); node.hidden = false;
    css().then(() => { const six = all.length > 5 && innerWidth < 420; row.style.opacity = ""; row.style.overflow = ""; row.classList.toggle("is-long", six); requestAnimationFrame(() => all.forEach(a => { try { a.querySelector(".ring__a").replaceWith(R.face(a.dataset.reel)); } catch (_) {} })); });
    if (!R.on){ R.on = true; addEventListener("pageshow", e => { if (!e.persisted) return; const s = saw(); document.querySelectorAll(".rings .ring").forEach(a => a.classList.toggle("is-seen", !!s[a.dataset.reel])); }); }      /* back from the rundown with the back button: the rings have to know */
    return row;
  };
})();
