/* A night that is over, played again on /tonight. For the hours without a game (an ad is seen at ten in the evening, the next cards come in the morning) and for somebody who sits at his table alone
   and wants to see how a night ends. The newest finished board of the knockout, its cards without the end, four of ours at the table, and the whole night on the same crane in about 25 seconds.
     const O = await TNO.open(get, {skip, days, id, lg})     get: loads a script once. skip: boards that were played already, days: evenings this table knows already, id: this one and no other, lg: only "nba" or "nfl". null: there is none
       O.id, O.name "last night" | "Monday" | "Week 16", O.d (its real day), O.c, O.L: the cards the way TNB.deal gives them, O.all: every line it has, O.more: how many other nights are left
       O.seat(T)              ours sit down with three cards each. T is a table of tonight-brain.js where the visitor has locked in
       await O.play(draw, {T, at})     the night. draw() after every beat. O.fast = true: hurry up. O.stop(). With T and at (ms, AR.now) it is a table of friends: every phone shows the same moment, whoever comes in late catches up
       O.finish()             everything has its end already: somebody has seen this night and opens the page again
       O.clock()              what time it was, "9:42 pm"
   Real: the lines, the men, how every card ended. Ours: the four at the table, and in which order the cards end. They come so that it stays open as long as it can who is last, and only one is last.
   The lines here look like open ones (nothing has started), l.past says when it really was. The end is kept apart until its minute has come. Needs rewind-brain.js (RW: the way of the numbers). */
(function(){
  "use strict"; if (window.TNO) return;
  const B = TNB, nap = ms => new Promise(ok => setTimeout(ok, ms)), DAY = 864e5, OURS = [["maya1", "Maya", "vio1", {h:"phones"}], ["jake1", "Jake", "cob7", {h:"cap"}], ["priya", "Priya", "tea3", {h:"leaf"}], ["theo1", "Theo", "sky2", {h:"spin"}]], SPARE = ["wesw1", "Wes", "cob3", {h:"back"}];      /* SPARE: takes the seat of the one who has the name of the visitor */
  /* asked by hand and not with AR.api, like on /rewind: a server that says nothing must not switch the near answers off for the whole visit. The file is there for when it does */
  const ask = async u => { const c = new AbortController(), t = setTimeout(() => c.abort(), 7000); try { const r = await fetch(u, {signal:c.signal}), j = await r.json(); return r.ok && j && Array.isArray(j.boards) ? j.boards : []; } catch (_) { return []; } finally { clearTimeout(t); } };
  const live = async lg => { const E = window.EXILE || {}, q = "a=rewind&league=" + lg, near = /(^|\.)joinexile\.com$/.test(location.hostname) && E.near ? await ask(E.near + "?" + q) : []; return near.length ? near : ask(EX.cfg.url + "/functions/v1/sports?" + q + "&forceFunctionRegion=us-east-1"); };
  let shelf = null; async function boards(get){ if (shelf) return shelf; const file = ask("/rewind-tapes.json"), both = Promise.all([live("nba"), live("nfl")]).then(l => l.flat()); await get("/rewind-brain.js"); const l = await Promise.race([both, nap(4000).then(() => [])]), all = RW.shelf(l, await file).filter(b => b.lines.length >= 8); if (l.length) shelf = all; return all; }

  const day_ = b => B.dayOf(Math.max(...b.lines.map(l => Date.parse(l.starts))));      /* the evening a board belongs to: the one of its last game */
  async function open(get, o){
    const {skip = [], days = [], id = "", lg = ""} = o || {}, all = (await boards(get)).filter(b => lg && b.lg !== lg ? false : id ? b.id === id : !skip.includes(b.id) && !days.includes(day_(b))), W = all[0]; if (!W) return null; const now = AR.now(), first = Date.parse(B.dayOf(now + DAY) + "T09:00:00Z"), END = new Map();
    /* the same hour on the next evening: open for picks, and all of them on one evening, so the table takes ten good ones the way it always does. A night with a single game gives all it has */
    const lines = W.lines.map(l => { let t = Date.parse(l.starts); while (t < first) t += DAY; while (t >= first + DAY) t -= DAY; END.set(W.id + "." + l.id, l); return Object.assign({}, l, {starts:new Date(t).toISOString(), past:AR.short(l.starts), now:null, result:null, off:null}); });
    const D = B.deal([{id:W.id, status:"open", league:W.lg, lines}], now) || {c:lines.slice(0, B.CARDS).map(l => W.id + "." + l.id), L:lines.slice(0, B.CARDS).map(l => ({r:W.id + "." + l.id, l}))}, L = new Map(lines.map(l => [W.id + "." + l.id, l])), find = r => L.get(r) || null, last = Math.max(...W.lines.map(l => Date.parse(l.starts))), d = B.dayOf(last), ago = Math.round((Date.parse(B.dayOf(now) + "T12:00:00Z") - Date.parse(d + "T12:00:00Z")) / DAY), wd = new Date(d + "T17:00:00Z").toLocaleDateString("en-US", {weekday:"long", timeZone:"UTC"});
    const O = {id:W.id, lg:W.lg, d, c:D.c, L:D.L, all:[...L].map(([r, l]) => ({r, l})), own:true, more:all.length - 1, fast:false, name:/week/i.test(W.name) ? W.name : ago <= 1 ? "last night" : ago < 7 ? wd : new Date(d + "T17:00:00Z").toLocaleDateString("en-US", {month:"long", day:"numeric", timeZone:"UTC"})}; let on = true, T = null, x_ = 0;
    const won = p => END.get(p.slice(0, -1)).result === p.slice(-1), hits = P => P.filter(won).length;

    O.seat = t => { T = t; const own = String((T.m[Object.keys(T.n[d].p)[0]] || {}).n || "").trim().toLowerCase(), mine = Object.values(T.n[d].p)[0][0], my = hits(mine); let best = null; for (let n = 0; n < 300 && !best; n++){ const z = RW.rng("table " + mine + n), S = OURS.map(() => RW.mix(D.c, z).slice(0, 3).map(r => r + (z() < .5 ? "a" : "b"))), H = S.map(hits).concat(my).sort((a, b) => a - b); if (H[0] < H[1] || n === 299) best = S; }      /* only one is last, and the clock does not have to say who */
      OURS.map(o => o[1].toLowerCase() === own ? SPARE : o).forEach(([k, name, x, l], i) => { const who = T.m[k] ? k + "x" : k; B.sit(T, who, {n:name, x, l}); B.lock(T, who, d, best[i], AR.now() + (i + 1) * 6e4); }); };

    /* the last word on a card: its number, and the score of its game (a spread has no other number). While a number still grows it is not the last word */
    const fin_ = e => ({v:e.kind === "spread" ? null : e.v, text:e.end ? e.teams.map((t, i) => t + " " + e.end[i]).join(", ") : null, clock:"", state:"post", p:e.result === "a" ? 1 : 0});
    /* the order in which the cards end: of many, the one that keeps it open longest who is last */
    const order = () => { const N_ = T.n[d], used = [...new Set(Object.keys(N_.p).filter(k => !N_.g || N_.g[1].includes(k)).sort().flatMap(k => N_.p[k][0]).map(r => r.slice(0, -1)))].filter(r => END.has(r)); let best = null; for (let n = 0; n < 60; n++){ const z = RW.rng("order " + W.id + n), Q = RW.mix(used, z), done = new Set(); let turn = 0, was = "", open_ = 0; const f = r => { const l = find(r); return l && done.has(r) ? Object.assign({}, l, {result:END.get(r).result, now:fin_(END.get(r))}) : l; };
      Q.forEach((r, i) => { done.add(r); const S = B.score(T, d, f, 0, ""), low = S.men[S.men.length - 1]; if (low.k !== was) turn++; was = low.k; if (!S.over && !low.gone) open_ = i; }); const good = open_ * 3 + turn; if (!best || good > best.good) best = {good, Q}; } return best.Q; };

    const finish = (r, l) => { const e = END.get(r); l.now = fin_(e); l.result = e.result; }; O.finish = () => { x_ = 1; L.forEach((l, r) => finish(r, l)); };
    O.play = async (draw, o) => {
      const us = !!(o && o.T); if (us) T = o.T; const Q = order(), N = Q.length, GAP = 1700, all_ = Q.map((r, i) => { const l = END.get(r), over = l.kind !== "spread" && l.result === "a"; let x = 1; if (over) for (let k = 1; k <= 200; k++) if (RW.val(W, l, k / 200) > l.line){ x = k / 200; break; } return {r, l, x, at:(i + 1) / N}; });      /* x: the minute in which it was decided. An over is in as soon as the number is there, everything else when the game is done */
      /* by the clock and not by counting naps: a slow phone is not later than the others. Alone the night waits while nobody looks, among friends it goes on */
      let due = performance.now() - (us && AR.now() - o.at < 3e4 ? Math.max(0, AR.now() - o.at) : 0); const beat = async ms => { due += O.fast ? Math.min(ms, 170) : ms; if (performance.now() > due) await nap(110); while (on && (performance.now() < due || !us && document.hidden)){ const t = performance.now(); await nap(60); if (!us && document.hidden) due += performance.now() - t; } return on; };
      const show = t => { x_ = t; all_.forEach(q => { const l = find(q.r), done = t >= q.at - 1e-6, x = done ? q.x + (1 - q.x) * (q.at >= 1 ? 1 : (t - q.at) / (1 - q.at)) : q.x * .985 * t / q.at, v = RW.val(W, q.l, x); let show_ = v; if (!done && q.l.kind !== "spread" && v > q.l.line) show_ = Math.floor(q.l.line); l.now = done && x > .9999 ? fin_(q.l) : {v:q.l.kind === "spread" ? null : show_, text:null, clock:"", state:"in", p:done ? (q.l.result === "a" ? 1 : 0) : Math.min(.96, Math.max(.04, RW.p(W, q.l, x)))}; l.result = done ? q.l.result : null; }); };
      if (!(await beat(1300))) return; show(.004); draw(); if (!(await beat(1500))) return;
      for (let i = 0; i < N; i++){ show((i + .55) / N); draw(); if (!(await beat(GAP * .5))) return; show((i + 1) / N); draw(); if (!(await beat(GAP * .5))) return; }
    };
    /* from the first tip to the last buzzer, two and a half hours later (three for football) */
    const t0 = Math.min(...D.c.map(r => Date.parse(END.get(r).starts))), t1 = Math.min(last, t0 + DAY / 4) + (W.lg === "nfl" ? 195 : 155) * 6e4; O.clock = () => AR.time(new Date(Math.round((t0 + (t1 - t0) * x_) / 6e4) * 6e4).toISOString()); O.stop = () => { on = false; }; return O;
  }
  window.TNO = {open};
})();
