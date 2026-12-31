/* What you have riding, on every live page: the bar with tiny jerseys and how far each one is, the big moment when a pick hits, dies or is one away,
   "While you were gone" after a break, and the day in one look when it is over.
   It never asks the server. The page hands over the picks and the games it has anyway: RIDE.look({bar, back, picks, games:[{g, lg}]}).
   What was shown once is kept on this phone (exile_ride) and shared with /sweat, so no moment comes twice. Needs SC (scores.js) for colors and words. */
(function(){
  "use strict";
  const {h, btn, ico} = AR, {el} = EX, K = AR.store, MIN = 6e4, calm = () => AR.CALM.matches, R = window.RIDE = {}, link = (cls, href, ...k) => { const a = h("a", cls, ...k); a.href = href; return a; };
  const set = (n, t) => { if (n.textContent !== t) n.textContent = t; }, WIDE = matchMedia("(min-width:900px)");

  /* ---------- how a pick stands. s: hit miss void live next wait. n: what is missing (over) or still free (under). k: how far along, 0 to 1. near: one away, for good or for bad ---------- */
  const key = R.key = p => [p.b || "", p.l || "", p.s, p.line].join("|"), over = p => p.s !== "b", team = p => p.kind === "spread" || p.kind === "win", yards = p => /yard/.test(p.what || "");
  const find = R.find = (p, games) => games.find(x => x.lg === (p.league || "nfl") && p.teams.includes(x.g.away.t) && p.teams.includes(x.g.home.t) && Math.abs(Date.parse(p.starts || x.g.starts) - Date.parse(x.g.starts)) < 72e6) || null;
  const stand = R.stand = (p, g) => {
    const on = g ? SC.state(g) : p.now ? p.now.state : "pre", s = p.hit === 1 ? "hit" : p.hit === 0 ? "miss" : p.hit === .5 || on === "off" ? "void" : on === "in" ? "live" : on === "post" ? "wait" : "next", L = Number(p.line), v = p.now && typeof p.now.v === "number" ? p.now.v : null, o = {s, v, n:null, k:s === "hit" ? 1 : 0, near:false};
    if (team(p)){ const a = g && [g.away, g.home].find(t => ART.team(t.t, p.league).nick === p.who), b = a && (a === g.home ? g.away : g.home); if (a && typeof a.score === "number" && typeof b.score === "number" && on !== "pre" && isFinite(L)){ const d = (a.score - b.score + L) * (over(p) ? 1 : -1); o.good = d > 0; o.n = d > 0 ? 0 : Math.floor(-d) + 1; o.k = Math.max(.05, Math.min(.95, .5 + d / 28)); } return o; }
    if (v === null || !isFinite(L)) return o; o.past = v > L; o.n = Math.max(0, over(p) ? Math.floor(L - v) + 1 : Math.ceil(L - v) - 1); o.k = Math.min(1, v / (Math.floor(L) + 1));
    if (s === "live" && v > 0 && !o.past) o.near = over(p) ? o.n > 0 && o.n <= (p.kind === "total" ? 3 : yards(p) ? 10 : 1) : o.n <= (p.kind === "total" ? 3 : yards(p) ? 5 : 0) && !(p.now && p.now.p < .5); return o;      /* an under with five yards of room and no time left is no danger */
  };
  /* The answer of one game has the numbers of all its men. It comes every 15 seconds, the picks only every 45: so the page of that game takes them from there. Whether a pick hit is still said by the picks alone */
  const STAT = {"pass yards":["PASS YDS"], "rush yards":["RUSH YDS"], "rec yards":["REC YDS"], "rush + rec yards":["RUSH YDS", "REC YDS"], "pass TDs":["PASS TD"], "kick points":["KICK PTS"], "pts + reb + ast":["PTS", "REB", "AST"], catches:["REC"], carries:["CAR"], completions:["C/ATT"], points:["PTS"], rebounds:["REB"], assists:["AST"], threes:["3PT"]};
  R.box = (picks, d) => { const g = d && d.game, b = d && d.box; if (!g || !b || g.state !== "in") return picks; const men = (b.away || []).concat(b.home || []); return picks.map(p => { const keys = p.kind === "prop" && SC.open(p) && Array.isArray(p.teams) && p.teams.includes(g.away.t) && p.teams.includes(g.home.t) && STAT[AR.stat(p.what || "")], m = keys && men.find(x => p.pid ? String(x.id) === String(p.pid) : x.name === p.who); if (!m || !m.stats) return p; const n = keys.map(k => parseFloat(m.stats[k])).filter(isFinite); return n.length ? Object.assign({}, p, {now:Object.assign({}, p.now, {v:n.reduce((a, x) => a + x, 0), state:g.state, clock:g.clock})}) : p; }); };
  const name = R.name = p => p.kind === "prop" ? SC.last(p.who) : p.kind === "total" ? "Total" : p.who || p.label || "", art = p => p.kind === "prop" && p.t ? ART.jersey(p.t, p.num || "", p.league) : p.kind === "total" ? STK.ball(p.league || "nfl") : ART.mark(p.t || p.teams[0], p.league);
  /* which ones go on the bar: the three of the knockout while one of them is open, else the closest calls. They keep their place */
  const RANK = {live:0, next:1, wait:2, hit:3, miss:4, "void":5}, three = (L, n, here) => {
    if (here){ const mine = L.filter(x => x.g && x.g.g.id === here).sort((a, b) => (b.p.from === "Knockout") - (a.p.from === "Knockout")), rest = L.filter(x => !mine.includes(x)); if (mine.length) return mine.slice(0, n).concat(mine.length < n ? three(rest, n - mine.length) : []); }      /* on the page of a game the picks of this game come first */
    const ko = L.filter(x => x.p.from === "Knockout").sort((a, b) => Date.parse(a.p.starts) - Date.parse(b.p.starts)), by = (a, b) => RANK[a.o.s] - RANK[b.o.s] || (a.o.s === "live" ? (b.o.near ? 1 : 0) - (a.o.near ? 1 : 0) || b.o.k - a.o.k : 0) || Date.parse(a.p.starts) - Date.parse(b.p.starts), rest = L.filter(x => !ko.includes(x)).sort(by);
    return (ko.some(x => RANK[x.o.s] < 3) || !rest.some(x => RANK[x.o.s] < 3) ? ko.concat(rest) : rest.concat(ko)).slice(0, n);
  };

  /* ---------- the bar. A cell stays the same node, so its number can jump and its track can run ---------- */
  const B = {cells:new Map(), sig:""}, SAYS = {hit:["Hit", ""], miss:["Gone", ""], "void":["Off", ""], wait:["Done", ""]};
  const words = (p, o, g) => o.s in SAYS ? SAYS[o.s] : o.s === "next" ? [AR.time(p.starts).replace(/(:\d\d) (am|pm)$/, "$1"), ""] : o.n === null ? ["Live", ""] : team(p) ? o.good ? ["Good", ""] : [String(o.n), "short"] : o.past ? over(p) ? ["In", ""] : ["Over", ""] : over(p) ? [String(o.n), "more"] : [String(o.n), "left"];
  function cell(){
    const c = {n:h("a", "rd__c"), up:el("em", "rd__u"), pic:h("span", "rd__a"), num:el("b", "n"), w:el("i"), nm:el("small"), say:el("small", "rd__s"), bar:el("i", "rd__m")}; c.n.append(c.pic, h("span", "rd__t", h("span", "rd__n", c.num, c.w), c.nm, c.say), c.bar, c.up); return c;
  }
  function paint(c, x, here){
    const {p, o, g, lg} = x, [n, w] = words(p, o, g && g.g), need = g ? SC.need(p, g.g, lg) : "", mark = o.s === "hit" ? "check" : o.s === "miss" ? "x" : ""; c.n.className = "rd__c is-" + o.s + (o.near ? " is-near" : "") + (o.s === "live" && !over(p) && !team(p) ? " is-under" : "") + (o.good || (o.past && over(p)) ? " is-good" : "") + (o.past && !over(p) && o.s === "live" ? " is-miss" : ""); c.n.href = !g ? "/sweat" : here === g.g.id ? "#mine" : SC.href(g.g, lg); AR.dye(c.n, p.t || p.teams[0], lg);
    if (c.k !== key(p)){ c.k = key(p); c.pic.replaceChildren(art(p)); c.v = o.v; c.m = ""; } if (c.m !== mark){ c.m = mark; const old = c.pic.querySelector("em"); if (old) old.remove(); if (mark) c.pic.append(h("em", null, ico(mark))); }
    if (c.v !== null && c.v !== undefined && o.v > c.v && o.s === "live" && !document.hidden){ c.up.textContent = "+" + (o.v - c.v); c.n.classList.remove("is-up"); void c.n.offsetWidth; c.n.classList.add("is-up"); } if (o.v !== null) c.v = o.v;
    set(c.num, n); set(c.w, w); c.num.classList.toggle("is-long", n.length > 2 && !!w); set(c.nm, name(p)); set(c.say, o.s !== "next" && o.v !== null && isFinite(Number(p.line)) ? (o.v + " of " + p.line + " " + (p.kind === "total" ? "points" : AR.stat(p.what || ""))).trim() : team(p) && need ? need : ((p.say || "") + (p.kind === "prop" && !/[a-z]{3}/.test(String(p.say).replace(/^(over|under)/i, "")) ? " " + AR.stat(p.what || "") : "")).trim()); c.n.style.setProperty("--k", (o.k * 100).toFixed(1) + "%");
    c.n.setAttribute("aria-label", (p.who || p.label) + ", " + (p.say || "") + ". " + (o.s === "hit" ? "Hit." : o.s === "miss" ? "Missed." : o.s === "next" ? "Starts " + AR.when(p.starts) + "." : need ? need + "." : "Live.") + " " + (p.from || "") + ".");
  }
  R.bar = (box, L, o) => {
    if (!box) return; if (!L.length){ box.hidden = true; box.replaceChildren(); B.sig = ""; B.cells.clear(); return; } const show = three(L, WIDE.matches ? 4 : 3, o && o.here), more = L.length - show.length, open = L.filter(x => x.o.s === "live" || x.o.s === "next").length, sig = show.map(x => key(x.p)).join() + "|" + more + "|" + open;
    show.forEach(x => { const k = key(x.p); let c = B.cells.get(k); if (!c){ c = cell(); B.cells.set(k, c); } paint(c, x, o && o.here); });
    if (B.sig !== sig || !box.firstChild || box.classList.contains("is-wait")){ B.sig = sig; const all = link("rd__all", "/sweat", h("b", "n", more ? "+" + more : ico("next")), el("small", null, more ? "more" : "Sweat")); all.setAttribute("aria-label", "All " + L.length + " picks, live"); box.className = "rd" + (o && o.mini ? " rd--mini" : ""); box.setAttribute("role", "group"); box.setAttribute("aria-label", "Your picks right now"); const at = document.activeElement; box.replaceChildren(...show.map(x => B.cells.get(key(x.p)).n), all); if (at && box.contains(at)) at.focus({preventScroll:true}); }
    box.hidden = false; box.classList.toggle("is-old", !!(o && o.old));
  };

  /* ---------- the big moment: two seconds over everything, in the colors of his team ---------- */
  const unit = (p, v) => { const [one, many] = SC.unit(p.what || ""); return p.kind === "total" ? "points" : (v === 1 ? one : many) || ""; };
  function text(x, kind){
    const {p, o, g} = x, where = g ? SC.words(g.g.clock) : "", num = o.v !== null ? (p.kind === "total" ? AR.plural(o.v, "point") : (o.v + " " + unit(p, o.v)).trim()) + (!isFinite(parseFloat(p.line)) ? "." : (over(p) ? ". The line was " : ". You said under ") + p.line + ".") : p.now && p.now.text ? p.now.text + "." : ""; if (kind === "hit" || kind === "miss") return num;
    return over(p) ? AR.plural(o.n, "more " + (p.kind === "total" ? "point" : SC.unit(p.what || "")[0] || "one"), "more " + unit(p, 2)).replace(/^1 more/, "One more") + " and it is in." + (where ? " " + where + "." : "") : o.n ? "Only " + (o.n + " " + unit(p, o.n)).trim() + " of room." + (where ? " " + where + "." : "") : "One more " + (SC.unit(p.what || "")[0] || "") + " and it is gone." + (where ? " " + where + "." : "");
  }
  const TITLE = {hit:"Hit", miss:"Gone", one:"So close", edge:"Danger"};
  R.show = (x, kind, L, rest) => new Promise(done => {
    const {p} = x, lg = p.league || "nfl", ko = p.from === "Streak" ? [] : p.mates ? p.mates.map(q => key(q) === key(p) ? x : {p:q, o:stand(q, null)}).slice(0, 6) : p.from === "Knockout" ? L.filter(y => y.p.from === "Knockout") : [], got = ko.filter(y => y.o.s === "hit").length, back = p.kind === "prop" && p.t ? ART.jersey(p.t, p.num || "", lg, SC.last(p.who)) : p.kind === "total" ? STK.ball(lg) : ART.mark(p.t || p.teams[0], lg);
    const tag = p.from === "Knockout" ? "Your knockout" : p.from === "Streak" ? "Your streak" : "Your slip", say = text(x, kind), row = ko.length > 1 ? h("div", "rdm__l", ...ko.map((y, i) => { const n = h("span", "rdm__c is-" + (y === x && kind === "hit" ? "hit" : y === x && kind === "miss" ? "miss" : y.o.s) + (y === x ? " is-it" : ""), art(y.p), y.o.s === "hit" || y.o.s === "miss" ? h("em", null, ico(y.o.s === "hit" ? "check" : "x")) : null); n.style.setProperty("--i", i); return n; }), el("b", null, got + " of " + ko.length + " in")) : null;
    const n = h("div", "rdm is-" + kind, el("i", "rdm__bg"), el("i", "rdm__r"), h("div", "rdm__in", el("span", "rdm__k", tag), h("span", "rdm__j", back), el("strong", null, TITLE[kind]), h("span", "rdm__n", AR.big("", name(p) === "Total" ? p.teams.join(" at ") : name(p))), say ? el("p", null, say) : null, row, rest ? el("small", null, "And " + rest + " more") : null)); AR.dye(n, p.t || p.teams[0], lg); n.setAttribute("aria-hidden", "true"); (AR.over || (m => document.body.append(m)))(n);
    AR.speak((p.who || p.label) + ". " + TITLE[kind] + ". " + say); const c = ART.team(p.t || p.teams[0], lg);
    if (kind === "hit"){ AR.snd("stamp"); setTimeout(() => AR.snd("win"), 160); if (!calm()) AR.confetti(110, ["#f3ecda", "#d8b779", "#8bdbb1", "#9db8a4", c.c1]); AR.buzz([18, 40, 30, 40, 60]); } else if (kind === "miss"){ AR.snd("stamp"); setTimeout(() => AR.snd("lose"), 220); AR.buzz([50, 30, 90]); } else { [0, 230, 860, 1090].forEach((t, i) => setTimeout(() => AR.snd("boom", {pitch:i % 2 ? .8 : 1, vol:.55}), t)); AR.buzz([30, 200, 30, 600, 30, 200, 30]); }
    let gone = false; const bye = () => { if (gone) return; gone = true; n.classList.add("is-off"); setTimeout(() => { n.remove(); done(); }, calm() ? 0 : 240); }; n.addEventListener("click", bye); setTimeout(bye, kind === "hit" ? 2500 : 2200);
  });

  /* ---------- what this phone remembers of the day. m: what was shown, v: the numbers, g: the scores, w: the last look ---------- */
  const mem = () => { const m = K.get("ride"); return m && m.d === AR.day() ? m : {d:AR.day(), m:{}, v:{}, g:{}, w:0, p:[]}; }, STEP = {live:0, one:1, edge:1, hit:2, miss:2, "void":2};
  let busy = false, back = false, lastSeen = 0;
  async function moments(L, m){
    const sw = K.get("sweat"), sws = sw && sw.d === m.d && sw.s || {}, L2 = []; let news = false;
    L.forEach(x => { const k = key(x.p), want = x.o.s === "live" ? x.o.near ? over(x.p) ? "one" : "edge" : "live" : x.o.s in STEP ? x.o.s : "live", was = m.m[k]; if (was === undefined){ m.m[k] = want; news = true; return; }      /* what was over before the first look is no news */
      if (STEP[want] > STEP[was]){ if (want !== "void" && !(STEP[want] === 2 && /^(hit|miss)$/.test(sws[k] || ""))) L2.push({x, want, k}); else { m.m[k] = want; news = true; } } });
    if (news) K.set("ride", m); if (!L2.length || busy || document.hidden || (AR.open && AR.open())) return; busy = true;      /* a pop out is open: it comes with the next answer */
    const ord = y => (y.x.p.from === "Knockout" ? 0 : 4) + {hit:0, miss:1, one:2, edge:2}[y.want]; L2.sort((a, b) => ord(a) - ord(b)); L2.forEach(y => { m.m[y.k] = y.want; if (sws[y.k] && STEP[y.want] === 2) sws[y.k] = y.want; }); K.set("ride", m); if (sw && sw.s) K.set("sweat", sw);
    for (const [i, y] of L2.slice(0, 2).entries()) await R.show(y.x, y.want, L, i === 1 || L2.length < 3 ? Math.max(0, L2.length - 2) : 0); busy = false;
  }

  /* ---------- while you were gone: what is decided, what moved, who scored. Only what two answers of the server say ---------- */
  function away(L, games, m, gone){
    const out = [], put = (n, tone, pic, big, t, href) => out.push({n, tone, pic, big, t, href}), nick = (t, lg) => ART.team(t, lg).nick; let pts = 0, many = 0;
    L.forEach(x => { const k = key(x.p), was = m.m[k], v = m.v[k], {p, o, g} = x, to = g ? SC.href(g.g, g.lg) : "/sweat"; if ((o.s === "hit" || o.s === "miss") && was && STEP[was] < 2) put(o.s === "hit" ? 100 : 95, o.s, art(p), o.s === "hit" ? "Hit" : "Gone", name(p) + (o.v !== null ? ", " + (o.v + " " + unit(p, o.v)).trim() : ""), to); else if (o.s === "live" && typeof v === "number" && o.v > v && !team(p)) put(60 + o.k * 20, "up", art(p), "+" + (o.v - v), SC.need(p, g && g.g, g ? g.lg : p.league) || name(p), to); });
    games.forEach(({g, lg}) => { const w = m.g[lg + g.id]; if (!w) return; const a = g.away.score, b = g.home.score, st = SC.state(g); if (typeof a !== "number" || typeof b !== "number") return; const add = a - (w[0] || 0) + b - (w[1] || 0); if (add > 0){ pts += add; many++; } const lead = Math.sign(a - b), old = Math.sign((w[0] || 0) - (w[1] || 0)), up = a > b ? g.away.t : g.home.t, sc = nick(g.away.t, lg) + " " + a + ", " + nick(g.home.t, lg) + " " + b, mk = t => ART.mark(t, lg);
      if (st === "post" && w[2] === "in") put(50 - Math.abs(a - b) / 4, "end", mk(lead ? up : g.home.t), "Final", sc, SC.href(g, lg)); else if (st === "in" && lead && old && lead !== old) put(55, "lead", mk(up), "New leader", sc, SC.href(g, lg)); else if (st === "in" && add >= (lg === "nfl" ? 10 : 25)) put(20 + add / 4, "pts", mk(a - (w[0] || 0) > b - (w[1] || 0) ? g.away.t : g.home.t), add + " points", sc, SC.href(g, lg)); else if (st === "in" && w[2] === "pre") put(18, "go", mk(g.home.t), lg === "nfl" ? "Kicked off" : "Tipped off", sc, SC.href(g, lg)); });
    return {list:out.sort((a, b) => b.n - a.n).slice(0, 7), pts, many, gone};
  }
  function tell(box, a){
    if (!box || !a.list.length) return; const mins = Math.round(a.gone / MIN), t = mins < 60 ? mins + " min" : Math.floor(mins / 60) + " h" + (mins % 60 ? " " + mins % 60 + " min" : ""), x = btn("", "rdb__x", () => { box.hidden = true; box.replaceChildren(); }); x.append(ico("x")); x.setAttribute("aria-label", "Close");
    const rail = h("div", "rdb__l", ...a.list.map((q, i) => { const n = link("rdb__c is-" + q.tone, q.href, h("span", "rdb__a", q.pic), h("span", "rdb__t", el("b", null, q.big), el("small", null, q.t))); n.style.setProperty("--i", i); return n; }));
    box.className = "rdb"; box.setAttribute("role", "region"); box.setAttribute("aria-label", "While you were gone"); box.replaceChildren(h("div", "rdb__h", h("h2", null, "While you were gone"), el("small", null, t + (a.pts ? ", " + a.pts + " points in " + AR.plural(a.many, "game") : "")), x), rail); box.hidden = false; back = true;
  }

  /* ---------- the one call for a page ---------- */
  R.look = o => {
    const m = mem(), games = o.games || [], L = (o.picks || []).filter(p => p && Array.isArray(p.teams) && p.teams.length > 1).map(p => { const g = find(p, games); return {p, g, lg:p.league || "nfl", o:stand(p, g && g.g)}; }).filter(x => Math.abs(Date.parse(x.p.starts) - AR.now()) < 40 * 36e5 || x.o.s === "live"), day = AR.day(), T = L.filter(x => RANK[x.o.s] < 3 || AR.day(Date.parse(x.p.starts)) === day); if (o.bar) R.bar(o.bar, T, o); if (!o.fresh || document.hidden) return L;      /* T: what is open, and what today decided */
    const now = Date.now(), gone = lastSeen ? now - lastSeen : m.w ? now - m.w : 0; if (o.back && games.length && gone > 5 * MIN && gone < 12 * 60 * MIN) tell(o.back, away(L, games, m, gone)); lastSeen = now;
    L.forEach(x => { if (x.o.v !== null) m.v[key(x.p)] = x.o.v; }); games.forEach(({g, lg}) => { if (SC.state(g) !== "off") m.g[lg + g.id] = [g.away.score, g.home.score, SC.state(g)]; }); m.a = now; if (o.back) m.w = now; m.p = T.slice(0, 16).map(x => Object.assign({}, x.p, {mates:undefined}));      /* w: the last look at all games, a: at any page */ K.set("ride", m); moments(T, m); return L;
  };
  /* what this phone knew last, for the first second of a page and for pages that do not ask for picks */
  R.kept = age => { const m = K.get("ride"); return m && m.d === AR.day() && Date.now() - (m.a || 0) < (age || 30 * MIN) ? m.p || [] : []; };

  /* ---------- it is over: the day in one look. The closest one, the most points, the man of the day, and how you did ---------- */
  const fan = line => { const y = s => { const m = new RegExp("([\\d,]+) " + s).exec(line); return m ? Number(m[1].replace(",", "")) : 0; }, pass = /^\d+\/\d+/.test(line), nba = / pts/.test(line); return nba ? y("pts") + y("reb") * 1.2 + y("ast") * 1.5 : y("yds") / (pass ? 25 : 10) + y("TD") * (pass ? 4 : 6) - y("INT") * 2 + (/catches/.test(line) ? y("catches") * .5 : 0); };
  R.sum = (games, lg, L, all_) => {      /* all_: these games are not on the page (last night, seen in the morning), this opens them */
    const F = games.filter(g => SC.state(g) === "post" && typeof g.away.score === "number"), last = Math.max(0, ...F.map(g => Date.parse(g.starts))), day = AR.day(last), D = F.filter(g => AR.day(Date.parse(g.starts)) === day); if (D.length < 2 || AR.now() - last > 30 * 36e5) return null;
    const by = g => Math.abs(g.away.score - g.home.score), all = g => g.away.score + g.home.score, close = D.slice().sort((a, b) => by(a) - by(b) || all(b) - all(a))[0], wild = D.filter(g => g !== close).sort((a, b) => all(b) - all(a))[0], nick = t => ART.team(t, lg).nick, W = g => g.home.win ? g.home : g.away.win ? g.away : g.home.score >= g.away.score ? g.home : g.away, O = g => W(g) === g.home ? g.away : g.home, men = D.flatMap(g => (g.stars || []).map(s => ({s, g, f:fan(s.line || "")}))).sort((a, b) => b.f - a.f)[0];
    const name_ = new Intl.DateTimeFormat("en-US", {weekday:"long", timeZone:"America/New_York"}).format(new Date(last)), card = (cls, g, k, big, t, ...pic) => { const n = link("rds__c " + cls, SC.href(g, lg), h("span", "rds__p", ...pic), h("span", "rds__t", el("small", null, k), el("b", null, big), el("span", null, t))); SC.wear(n, g, lg); return n; }, two = g => [ART.mark(g.away.t, lg), ART.mark(g.home.t, lg, true)], mine = (L || []).filter(x => AR.day(Date.parse(x.p.starts)) === day), got = mine.filter(x => x.o.s === "hit").length, of = got + mine.filter(x => x.o.s === "miss").length;
    const n = h("section", "rds pan", h("div", "rds__h", h("h2", null, "That was " + name_), of ? h("span", "rds__me" + (got * 2 >= of ? " is-good" : ""), "You: ", el("b", "n", got + " of " + of)) : all_ ? null : el("small", null, AR.plural(D.length, "game")), all_ ? btn("All " + D.length + " finals", "rds__all", all_) : null), h("div", "rds__g",
      card("is-close", close, "Best finish", by(close) ? "By " + by(close) : "A tie", nick(W(close).t) + " " + W(close).score + ", " + nick(O(close).t) + " " + O(close).score + (/OT/.test(close.clock || "") ? ". Overtime" : ""), ...two(close)), wild ? card("is-wild", wild, "Most points", String(all(wild)), nick(W(wild).t) + " " + W(wild).score + ", " + nick(O(wild).t) + " " + O(wild).score, ...two(wild)) : null, men && men.f > 0 ? card("is-man", men.g, "Man of the day", SC.last(men.s.name), SC.bits(men.s.line), ART.jersey(men.s.t, SC.num(lg, men.s.id) || "", lg)) : null),
      h("div", "rds__a", link("btn is-go", "/rundown?reel=last", "The day in 60 seconds"), link("btn btn--ghost", "/call?id=" + encodeURIComponent(close.id) + "&league=" + lg, "Play that finish"))); n.setAttribute("aria-label", "That was " + name_); return n;
  };
})();
