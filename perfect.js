/* Perfect season (/perfect), the page. Spin a club and ten years, draft one man, five times (six in football), then the season plays out. This file is the frame around it:
   the start, what is kept on this phone, the dares, the result and the table. The counting is perfect-brain.js (PB), the draft perfect-draft.js (PD), the season and the shirts perfect-show.js (PS).
     A run      {lg, seed, v, kind:"today"|"free"|"dare", day, blind, rows, phase:"draft"|"season", draft, men, boards}. Kept after every step, so a reload goes on exactly there.
                One of today for each league and one other can be open at the same time.
     A dare     /perfect?league=nba&s=<seed>&v=<version of the players>&t=<rows>. A row: name~12-3_5-2_...~b (b: played without numbers), rows joined with "!", the sender last.
                Nothing in a link is believed: the record is counted again here, and every man must be one the wheel really gives in that round, with one skip of each kind at most.
                A row that does not add up is left out. Whoever has not played sees names and records only, never the men.
     Today      one run a day and league, the same spins for everybody, one try. A dare with today's spins is today's run. */
(function(){
  "use strict";
  if (!window.EX || !window.AR || !window.PB || !document.getElementById("pf")) return;
  const {$, el} = EX, {h, btn, ico, store} = AR, KEY = "perfect", MAX = 12, main = $("pf"), calm = () => AR.CALM.matches, nap = ms => new Promise(ok => setTimeout(ok, ms)), snd = (k, o) => { try { AR.snd(k, o); } catch (_) {} };
  const S = Object.assign({v:1, live:{}, today:{}, done:{}, best:{}, runs:{}, perfect:{}, daily:{}, blind:false}, store.get(KEY) || {});
  const save = () => { merge(store.get(KEY), true); const old = Object.keys(S.done).sort((a, b) => S.done[b].at - S.done[a].at).slice(16), keep = new Set(Object.values(S.today).map(t => t.key)); old.forEach(k => { if (!keep.has(k)) delete S.done[k]; }); store.set(KEY, S); };
  let L = "nba", turn = 0, dare = null, ticking = 0, shown = null;
  /* Two tabs: what the other one just kept comes in here, so neither throws away the other's day. The run that is on in this tab stays this tab's */
  function merge(o, own){
    if (!o || typeof o !== "object") return; const each = (k, fn) => Object.entries(o[k] || {}).forEach(([a, x]) => { if (x) fn(a, x); });
    each("done", (k, d) => { if (!S.done[k]) S.done[k] = d; }); each("today", (lg, t) => { if (!S.today[lg] || S.today[lg].day < t.day) S.today[lg] = t; }); each("best", (lg, b) => { if (!S.best[lg] || b.w > S.best[lg].w) S.best[lg] = b; });
    ["runs", "perfect"].forEach(k => each(k, (lg, n) => { S[k][lg] = Math.max(S[k][lg] || 0, n); })); if (!own && main.dataset.view !== "play") S.live = o.live || {};
  }
  addEventListener("storage", e => { if (!e.key || !/perfect$/.test(e.key)) return; let o = null; try { o = JSON.parse(e.newValue || "null"); } catch (_) {} merge(o); const t = (store.get(KEY) || {}).today || {}; if (Object.keys(S.today).some(lg => !t[lg] || t[lg].day < S.today[lg].day)) save(); if (main.dataset.view === "start" && !dare) start(); });

  /* ---------- words ---------- */
  const key = n => String(n || "").toLowerCase().trim(), own = n => n + (/s$/i.test(n) ? "'" : "'s"), rec = R => R.w + " and " + R.l, games = lg => PB.GAMES[lg], team5 = lg => lg === "nba" ? "five" : "team";
  const clean = n => [...String(n || "").replace(/[^\p{L}\p{M}\p{N} .']/gu, "").replace(/\s+/g, " ").trim()].slice(0, 16).join("").trim();
  const me = () => clean(AR.first(store.get("ko_name") || "")), rowOf = (n, ids, b) => encodeURIComponent(n).replace(/'/g, "%27") + "~" + ids.map(x => x.replace(".", "-")).join("_") + (b ? "~b" : "");
  const spot = (D, m) => { const b = D.boards[m.i]; return PS.team(b.t, b.d, D.lg); }, nameOf = (D, m) => m.w === "DEF" ? spot(D, m).nick : PS.last(m), said = (D, m) => m.w === "DEF" ? "the " + PS.year(m) + " " + spot(D, m).nick : PS.last(m);

  /* ---------- the players: one file a league, asked for once ---------- */
  const files = {};
  const data = lg => files[lg] || (files[lg] = (async () => {
    for (let k = 0; ; k++){
      try { const c = new AbortController(), t = setTimeout(() => c.abort(), 15e3), r = await fetch("/perfect-" + lg + ".json", {signal:c.signal}); if (!r.ok) throw new Error(String(r.status)); const j = await r.json(); clearTimeout(t); return PB.read(j); }
      catch (_) { if (k){ files[lg] = null; throw new Error(navigator.onLine === false ? "You are offline. The players come back with your connection." : "The players did not make it here. Try again."); } await nap(800); }
    }
  })());
  /* the spins of the day, and how many teams go all the way with them. Counting takes a moment, so it is kept for the day */
  function daily(D){ const day = AR.day(), c = S.daily[D.lg]; if (c && c.day === day && c.v === D.v) return c; const x = PB.daily(D, day), d = S.daily[D.lg] = {day, v:D.v, seed:x.seed, all:x.best.all, perfect:x.best.l ? 0 : x.best.perfect, men:x.best.men.map(m => m.id)}; save(); return d; }
  const todays = lg => { const t = S.today[lg]; return t && t.day === AR.day() && S.done[t.key] ? S.done[t.key] : null; };

  /* ---------- a link ---------- */
  function check(D, seed, ids){      /* the men, or null when this team can not be true */
    if (ids.length !== D.rounds) return null; const men = ids.map(id => PB.man(D, id)); if (men.some(m => !m)) return null;
    for (let i = 0; i < men.length; i++) if (!PB.fits(D, men.slice(0, i), men[i])) return null;
    const ways = PB.spins(D, seed).map((b, r) => { const go = (x, w) => x === null ? null : PB.skip(D, seed, r, x, w), t = go(b, "team"), y = go(b, "years"); return [[b, 0], [t, 1], [y, 2], [go(t, "years"), 3], [go(y, "team"), 3]].filter(([x]) => x === men[r].i).map(x => x[1]); });
    return (function ok(r, used){ return r === ways.length || ways[r].some(w => !(w & used) && ok(r + 1, used | w)); })(0, 0) ? men : null;
  }
  function read(D, seed, raw){
    const had = new Set(), out = []; String(raw || "").slice(0, 4000).split("!").slice(0, 40).forEach(x => { const [n, t, b] = x.split("~"), name = clean(n), ids = String(t || "").split("_").map(s => /^\d{1,4}-\d{1,3}$/.test(s) ? s.replace("-", ".") : "?"); if (!name || had.has(key(name)) || !check(D, seed, ids)) return; had.add(key(name)); out.push([name, ids, b === "b"]); }); return out.slice(-MAX);
  }
  function asked(){ const q = EX.q, s = q.get("s"); if (s === null && q.get("t") === null) return null; const lg = q.get("league"); return /^(nba|nfl)$/.test(lg || "") && /^[\w.-]{1,24}$/.test(s || "") ? {lg, seed:s, v:Number(q.get("v")) || 0, raw:q.get("t") || ""} : {broken:true, lg:/^(nba|nfl)$/.test(lg || "") ? lg : null}; }
  const link = (run, name) => location.origin + "/perfect?league=" + run.lg + "&s=" + encodeURIComponent(run.seed) + "&v=" + run.v + "&t=" + run.rows.concat([[name || me() || "A friend", run.men, run.blind]]).map(r => rowOf(...r)).join("!");
  /* everybody with these spins, best first. The same record: whoever was closer to five full bars. */
  function ranks(D, rows, mine){
    const one = ([n, ids, blind], i, my) => { const men = ids.map(id => PB.man(D, id)), R = PB.record(D, men); return {n, ids, blind, men, R, p:PB.price(D.lg, R.bars), my:my === true}; }, l = rows.map((r, i) => one(r, i, false)); if (mine) l.push(one(mine, 0, true));
    return l.sort((a, b) => a.R.l - b.R.l || a.p - b.p || (b.blind ? 1 : 0) - (a.blind ? 1 : 0));
  }

  /* ---------- which of the three is on the screen ---------- */
  function view(v){ main.dataset.view = v; document.documentElement.classList.toggle("pf-on", v === "play"); $("pf-start").hidden = v !== "start"; $("pf-play").hidden = v !== "play"; $("pf-res").hidden = v !== "done"; clearInterval(ticking); if (v !== "play") $("pf-play").replaceChildren(); if (v !== "done") $("pf-res").replaceChildren(); main.setAttribute("aria-busy", "false"); }
  const at = o => { try { history.replaceState({pf:o}, ""); } catch (_) {} }, go = (o, url) => { try { history.pushState({pf:o}, "", url || "/perfect?league=" + L); } catch (_) {} };
  const top_ = () => scrollTo(0, 0), oops = (e, again) => h("div", "none pan pf-oops", STK.empty("oops"), el("h2", null, "Time out"), el("p", null, EX.why(e)), h("div", "actions", btn("Try again", "btn is-go", again)));

  /* ---------- the machine on the start screen: a picture of the real one ---------- */
  const SHOW = {nba:[["CHI", 1990], ["LAL", 2000], ["SA", 2000], ["GS", 2010], ["SEA", 1990], ["MIA", 2010], ["BOS", 2000], ["PHX", 2000], ["OKC", 2020]], nfl:[["NE", 2000], ["SF", 1990], ["KC", 2020], ["MIN", 1990], ["PIT", 2000], ["DET", 1990], ["SEA", 2010], ["GB", 2010], ["BAL", 2000]]};
  const STARS = {nba:[["Kevin Garnett", 2004, "MIN", 2000], ["LeBron James", 2013, "MIA", 2010], ["Michael Jordan", 1990, "CHI", 1990], ["Shaquille O'Neal", 2000, "LAL", 2000], ["Stephen Curry", 2016, "GS", 2010]], nfl:[["Randy Moss", 2003, "MIN", 2000], ["Patrick Mahomes", 2018, "KC", 2010], ["Tom Brady", 2007, "NE", 2000], ["Barry Sanders", 1997, "DET", 1990], ["Jerry Rice", 1993, "SF", 1990]]};
  function cabin(lg, o){
    const L1 = SHOW[lg]; let i = 0; const yr = h("span", "pf-reel pf-reel--y"), cl = h("span", "pf-reel pf-reel--c"), box = h("div", "pf-cab"), dye = T => { ["c1", "c2", "c3", "n", "o", "g"].forEach(k => box.style.setProperty("--" + k, T[k] || "#fbf6eb")); box.style.setProperty("--pd1", T.c1); box.style.setProperty("--pd2", T.c2); box.style.setProperty("--pdg", T.g); };
    const face = k => { const T = PS.team(L1[k][0], L1[k][1], lg); return [T, h("span", "pf-face", el("b", null, T.years)), h("span", "pf-face", h("span", "pf-face__m", PS.mark(T)), AR.big("", T.nick))]; };
    const roll = () => { if (document.hidden || !box.isConnected) return; i = (i + 1) % L1.length; shown = {t:L1[i][0], d:L1[i][1]}; const [T, a, b] = face(i); [[yr, a, 0], [cl, b, 130]].forEach(([r, n, ms]) => { const old = r.lastElementChild; n.classList.add("is-in"); n.style.animationDelay = ms + "ms"; if (old){ old.classList.remove("is-in"); old.classList.add("is-out"); old.style.animationDelay = ms + "ms"; setTimeout(() => old.remove(), 620); } r.append(n); }); setTimeout(() => dye(T), 300); };
    const [T, a, b] = face(0); shown = {t:L1[0][0], d:L1[0][1]}; dye(T); yr.append(a); cl.append(b);
    const crowd = o.rivals ? h("div", "pf-mob" + (o.rivals.length > 1 ? "" : " is-one"), ...o.rivals.slice(0, 5).map((r, k) => h("span", "pf-mob__g", AR.guy({id:"pf" + key(r.n), name:r.n}, k ? "happy" : "smug"))), o.rivals.length > 1 ? null : h("span", "pf-bub", o.rivals[0].blind ? "Without numbers" : o.rivals[0].R.l ? "Your turn" : "Good luck")) : h("div", "pf-fan", ...STARS[lg].map(([n, y, t, d]) => { const s = h("span", "pf-fan__s", PS.shirt({n, y, w:lg === "nba" ? "G" : "QB"}, PS.team(t, d, lg))); return s; }));
    const sign = h("div", "pf-sign" + (o.word ? "" : " is-big"), o.word ? h("span", "pf-sign__t", o.word) : null, h("b", "n", String(o.w), el("i", null, "and"), String(o.l)));
    box.append(crowd, h("div", "pf-cab__b", sign, h("div", "pf-win", yr, cl), o.go, h("span", "pf-lever", el("i"), el("b")))); box.querySelectorAll(".pf-fan,.pf-win,.pf-lever,.pf-mob").forEach(n => n.setAttribute("aria-hidden", "true"));
    clearInterval(ticking); if (!calm()) ticking = setInterval(() => { if (!AR.idle()) roll(); }, 2300); return box;
  }
  const big = (label, small, fn) => { const b = btn("", "btn btn--loud is-go pf-go", fn); b.append(el("span", null, label), small ? el("small", null, small) : ""); return b; };

  /* ---------- the start ---------- */
  function start(){
    turn++; view("start"); const my = turn, d = dare && !dare.gone ? dare : null, lg = d && d.lg ? d.lg : L, hero = (t, s) => AR.fill("pf-hero", el("h1", null, t), s ? el("p", "sub", s) : null); L = lg; AR.league(lg);
    if (d && d.broken){ note("That link is broken", "Something got lost on the way. Ask for it again, or show them how it's done."); dare = null; return start(); }
    if (d) return dared(d, my, hero);
    hero("Perfect season", (lg === "nba" ? "Five spins, five legends. " : "Six spins, six picks. ") + "Fill all five bars and nobody beats you.");
    const foe = todays(lg) || (EX.q.get("league") || lg) !== lg ? null : AR.dare(); if (foe && foe.score <= games(lg)) $("pf-hero").querySelector(".sub").replaceWith(h("p", "tag2 tag2--gold is-dare", ico("bolt"), h("span", null, foe.name + " went ", el("b", null, foe.score + " and " + (games(lg) - foe.score)), ". Beat it.")));      /* from a card in the group chat: ?beat=71&from=Maya */
    const t = todays(lg), open = S.live["t-" + lg], other = S.live.x && S.live.x.lg === lg ? S.live.x : null, fresh = open && open.day === AR.day();
    const say = el("p", "pf-say"), play = () => begin("today"), free = () => other ? enter("x") : begin("free"), goBtn = t ? big(other ? "Keep going" : "Free play", other ? (other.top ? "Beat " + other.top : "Your open run") : "New spins every time", free) : big(fresh ? "Keep going" : "Play today", fresh ? "Your run is still open" : "One try. Same spins for all", fresh ? () => enter("t-" + lg) : play);
    AR.fill("pf-cabin", cabin(lg, {w:games(lg), l:0, word:"Can you go", go:goBtn})); goBtn.disabled = false;
    AR.fill("pf-ctl", t ? doneToday(lg, t) : say, h("div", "pf-row", AR.leagues(lg, k => { L = k; S.lg = k; start(); }), t ? null : btn(!other ? "Free play" : other.kind === "dare" ? "Finish the dare" : "Back to free play", "btn btn--ghost pf-free", free)), blindSwitch(), numbers(lg));
    const y = !t && S.today[lg], yd = y && S.done[y.key]; if (yd) say.after(el("p", "pf-yest", (y.day === new Date(Date.parse(AR.day() + "T12:00:00Z") - 864e5).toISOString().slice(0, 10) ? "Yesterday you went " : "Last time you went ") + rec(yd) + "."));
    say.append(h("span", "skel pf-sayk")); data(lg).then(async D => { await nap(60); if (my !== turn) return; const x = daily(D); if (t) return; say.replaceChildren(h("span", "", h("b", "", x.perfect + " of " + AR.num(x.all)), " " + (lg === "nba" ? "fives" : "teams") + (x.perfect === 1 ? " goes " : " go ") + games(lg) + " and 0 today.")); }).catch(e => { if (my !== turn) return; say.replaceChildren(e.message, " ", btn("Try again", "pf-link", start)); });
  }
  const note = (t, s) => AR.fill("pf-note", h("div", "pan pf-note", STK.empty("oops"), h("div", "", el("h2", null, t), el("p", null, s)), Object.assign(btn("", "pf-x", () => AR.fill("pf-note")), {ariaLabel:"Close"}))).querySelector(".pf-x").append(ico("x"));
  function blindSwitch(){ const b = btn("", "pf-switch", () => { S.blind = !S.blind; save(); b.setAttribute("aria-checked", String(S.blind)); AR.buzz(8); snd("tick"); }); b.setAttribute("role", "switch"); b.setAttribute("aria-checked", String(!!S.blind)); b.append(h("span", "", el("b", null, "No numbers"), el("small", null, "Names only. Do you know ball?")), h("i", "")); return b; }
  function numbers(lg){ const b = S.best[lg], n = S.runs[lg] || 0; if (!n || !b) return null; return h("ul", "facts pf-facts", h("li", "", el("b", null, b.w + " and " + b.l), "Your best"), h("li", "", el("b", null, String(n)), n === 1 ? "Run" : "Runs"), h("li", "", el("b", null, String(S.perfect[lg] || 0)), "Perfect")); }
  function doneToday(lg, t){ const c = el("b", "n"), k = t.lg + "|" + t.seed, b = btn("", "pf-today pan", () => { go({res:k}); result(k); }); b.append(h("span", "pf-today__r", el("small", null, "Today"), h("b", "n", t.w, el("i", null, "and"), t.l)), h("span", "pf-today__t", el("b", null, "See it again"), h("small", "", "Next one in ", c)), ico("next")); AR.count(c, AR.nextDay(), () => { if (main.dataset.view === "start") start(); }); return b; }

  /* somebody sent a link */
  async function dared(d, my, hero){
    const wait = big("Hold on", "", () => {}); wait.disabled = true; hero("You got dared", "Same spins for you. Worst record gets exiled."); AR.fill("pf-cabin", cabin(d.lg, {w:games(d.lg), l:0, word:"Somebody went", go:wait})); $("pf-cabin").classList.add("is-wait"); AR.fill("pf-ctl", h("div", "skel pf-sk1"));
    let D; try { D = await data(d.lg); } catch (e) { if (my === turn){ $("pf-cabin").classList.remove("is-wait"); AR.fill("pf-cabin", oops(e, start)); AR.fill("pf-ctl"); } return; }
    await nap(30); if (my !== turn) return; $("pf-cabin").classList.remove("is-wait");
    if (d.v !== D.v){ dare = null; note("That dare is from last season", "The players changed since then, so it does not count any more. New spins, new beef."); return start(); }
    const k = d.lg + "|" + d.seed, rows = read(D, d.seed, d.raw), today = daily(D).seed === d.seed, done = S.done[k];
    if (done && done.v === D.v){ join(done, rows); save(); dare = null; at({res:k}); return result(k); }      /* played already: straight to the table */
    if (!rows.length && d.raw) note("Half of that link is gone", "The names got lost. The spins are still good, so play them.");
    const l = ranks(D, rows), who = rows.length ? rows[rows.length - 1][0] : "", w = l.find(r => r.n === who), first = l[0], slot = today ? "t-" + d.lg : "x", live = S.live[slot], on = live && live.seed === d.seed && live.v === D.v; if (on) join(live, rows);
    const goBtn = big(on ? "Keep going" : first ? "Beat " + first.n : "Play these spins", today ? "This is today's run. One try" : "One try. Same spins for you", () => on ? enter(slot) : begin(today ? "today" : "dare", {seed:d.seed, rows})); if (first && [...first.n].length > 9) goBtn.classList.add("is-long");
    if (first) hero(l.length > 1 ? "Beat " + first.n : who + " went", l.length > 1 ? who + " sent you this. " + l.length + " of you have the same spins." : "");
    AR.fill("pf-cabin", cabin(d.lg, first ? {w:first.R.w, l:first.R.l, word:l.length > 1 ? "Best so far" : "", go:goBtn, rivals:l} : {w:games(d.lg), l:0, word:"Can you go", go:goBtn}));
    AR.fill("pf-ctl", l.length > 1 ? h("ol", "pf-names", ...l.map((r, i) => h("li", i === l.length - 1 ? "is-last" : "", AR.guy({id:"pf" + key(r.n), name:r.n}, i === l.length - 1 ? "sad" : i ? "happy" : "smug"), h("span", "pf-names__t", h("b", "", r.n), r.blind ? el("small", "is-blind", "No numbers") : null, i === l.length - 1 ? el("small", null, "Exiled for now") : null), el("span", "n", rec(r.R))))) : null, el("p", "pf-say", first ? "Worst record gets exiled. You see " + (l.length > 1 ? "their" : own(first.n)) + " " + (d.lg === "nba" ? "five" : "team") + " when you are done." : "Nobody to beat yet. Set the bar."), blindSwitch());
  }
  /* rows from a link come to the ones we have. Me stays me. More than twelve: the oldest row goes */
  function join(run, rows){ const mine = (run.men || []).join(), had = new Set(run.rows.map(r => key(r[0]))); rows.forEach(r => { if (had.has(key(r[0])) || (mine && r[1].join() === mine && (key(r[0]) === key(me()) || r[0] === "A friend"))) return; had.add(key(r[0])); run.rows.push(r); }); run.rows = run.rows.slice(-(MAX - 1)); }

  /* ---------- a run ---------- */
  async function begin(kind, o){
    const my = ++turn, b = document.querySelector(".pf-go"); let D; if (b){ b.disabled = true; b.classList.add("is-busy"); }
    try { D = await data(L); } catch (e) { if (my === turn){ start(); AR.toast(e.message, true); } return; } if (my !== turn) return; const x = kind === "today" ? daily(D) : null;
    if (kind === "today" && todays(L)){ start(); return; }
    const slot = kind === "today" ? "t-" + L : "x"; S.live[slot] = {lg:L, seed:x ? x.seed : o && o.seed || Math.random().toString(36).slice(2, 10), v:D.v, kind, day:AR.day(), blind:!!S.blind, rows:(o && o.rows || []).slice(-(MAX - 1)), phase:"draft", draft:null, men:null, boards:null}; save(); snd("tap"); enter(slot, true);
  }
  const enter = (slot, pulled) => { go({slot}); play(slot, pulled); };
  const titleOf = run => { if (run.kind === "free") return "Free play"; if (run.kind === "today" && !run.rows.length) return "Today"; return run.top ? "Beat " + run.top : "Same spins"; };
  async function play(slot, pulled){
    const my = ++turn, run = S.live[slot], box = $("pf-play"); if (!run) return start(); L = run.lg; AR.fill("pf-note"); view("play"); top_(); box.replaceChildren(h("div", "skel pf-sk"), h("div", "skel pf-sk1")); box.setAttribute("aria-busy", "true");
    let D; try { D = await data(run.lg); if (!window.PD || !window.PS || !PS.play) throw new Error("Something did not load. Try again."); } catch (e) { if (my === turn) box.replaceChildren(oops(e, () => window.PD && PS.play ? play(slot) : location.reload())); return; }
    if (my !== turn) return; box.removeAttribute("aria-busy"); if (run.v !== D.v || (run.kind === "today" && run.day !== AR.day() && run.phase === "draft" && !run.draft)){ const old = run.v === D.v; delete S.live[slot]; save(); at(null); note("New spins for you", old ? "A new day started while you were away." : "The players changed while you were away."); return start(); }
    if (run.rows.length && !run.top) run.top = ranks(D, run.rows)[0].n;
    if (run.phase === "draft"){
      const o = {D, seed:run.seed, blind:run.blind, saved:run.draft, spin:!!pulled && !run.draft, from:shown, title:titleOf(run), save:s => { if (my !== turn) return; run.draft = s; save(); }}; let out; box.replaceChildren();
      try { out = await PD.run(box, o); } catch (e) { if (my !== turn) return; if (!run.draft) return box.replaceChildren(oops(null, () => play(slot))); run.draft = null; save(); return play(slot); }      /* what was kept makes no sense: the same spins from the first round */
      if (my !== turn) return; run.men = out.men.map(m => m.id || m); run.boards = out.boards.slice(); run.phase = "season"; run.draft = null; save();
    }
    const men = run.men.map(id => PB.man(D, id)); if (men.some(m => !m) || men.length !== D.rounds){ delete S.live[slot]; save(); at(null); return start(); } const R = PB.season(D, run.seed, men); box.replaceChildren(); top_();
    try { await PS.play(box, {D, seed:run.seed, men, R, blind:run.blind}); } catch (_) {} if (my !== turn) return; finish(slot, run, R);
  }
  function finish(slot, run, R){
    merge(store.get(KEY), true);
    const k = run.lg + "|" + run.seed, lg = run.lg, b = S.best[lg], first = run.kind === "today" && S.today[lg] && S.today[lg].day === run.day && S.done[S.today[lg].key];
    if (first){ if (S.live[slot] === run) delete S.live[slot]; save(); at({res:S.today[lg].key}); result(S.today[lg].key).then(() => note("You had today's try already", "It was in another tab. The first one counts.")); return; }
    const done = S.done[k] = {lg, seed:run.seed, v:run.v, kind:run.kind, day:run.day, blind:run.blind, rows:run.rows, men:run.men, boards:run.boards, w:R.w, l:R.l, at:AR.now(), record:!!b && R.w > b.w}; if (run.kind === "today") S.today[lg] = {day:run.day, key:k};
    S.runs[lg] = (S.runs[lg] || 0) + 1; if (!R.l) S.perfect[lg] = (S.perfect[lg] || 0) + 1; if (!b || R.w > b.w) S.best[lg] = {w:R.w, l:R.l}; if (S.live[slot] === run) delete S.live[slot]; save(); if (dare && dare.lg === lg && dare.seed === run.seed) dare = null;
    at({res:k}); result(k, true);
    if (run.kind === "today" && run.day === AR.day()) (async () => { try { const r = await AR.arcade("score", {game:"perfect", league:lg, day:run.day, points:Math.round(100 * R.w / games(lg)), detail:{wins:R.w, five:run.men}}); const at_ = $("pf-prize"); if (r && r.level && at_) AR.fill(at_, AR.prize(r)); } catch (_) {} })();
  }

  /* ---------- the result ---------- */
  const LOW = {nba:["scoring", "passing", "boards", "stops", "threes"], nfl:["passing", "running", "catching", "touchdowns", "defense"]}, short = (lg, k, v) => (v < 35 ? "No " : v < 75 ? "Thin on " : "A little short on ") + LOW[lg][k];
  const mood = R => { const p = R.w / (R.w + R.l); return !R.l ? "gold" : p >= .75 ? "great" : p >= .5 ? "ok" : "bad"; };
  const man = (D, m) => { const T = spot(D, m), n = h("span", "pf-man" + (m.w === "DEF" ? " is-def" : ""), h("span", "pf-man__s", PS.shirt(m, T)), AR.big("", nameOf(D, m)), el("small", null, PS.year(m))); n.title = (m.w === "DEF" ? T.name + " defense" : m.n) + ", " + T.name; return n; };
  const order = (D, men) => { const s = PB.seat(D, men); return s ? s.map(i => men[i]) : men; }, words = (D, R, seed) => { try { const w = PS.words && PS.words(D, R, seed); if (w && w.title) return w; } catch (_) {} return {title:!R.l ? "Perfect" : R.w > R.l ? "Not bad" : "Oh no", line:!R.l ? "Nobody beat you. Not once." : R.w > R.l ? "Good team. Somebody still got you." : "The other teams send flowers."}; };
  function bars(D, R, wide){ return h("ul", "pf-bars" + (wide ? " is-wide" : ""), ...D.bars.map((n, k) => { const v = Math.max(0, Math.min(100, Math.round(R.bars[k]))), full = R.bars[k] >= 100, i = h("i", ""); i.style.setProperty("--v", v + "%"); return h("li", full || (!R.by[k] && v > 94) ? "is-full" : v > 75 ? "is-near" : "is-low", h("b", "", n === "Touchdowns" ? "TDs" : n), i, h("small", "", full ? [ico("check"), "Full"] : R.by[k] ? AR.plural(R.by[k], "loss", "losses") : v + "%")); })); }
  async function result(k, fresh){
    const my = ++turn, run = S.done[k]; if (!run) return start(); L = run.lg; AR.fill("pf-note"); view("done"); top_(); const box = $("pf-res"); box.replaceChildren(h("div", "skel pf-sk pf-sk--r"));
    let D; try { D = await data(run.lg); } catch (e) { if (my === turn) box.replaceChildren(oops(e, () => result(k))); return; } if (my !== turn) return; if (run.v !== D.v){ delete S.done[k]; save(); at(null); note("New spins for you", "The players changed since then. Your record still counts."); return start(); }
    const lg = run.lg, men = run.men.map(id => PB.man(D, id)), R = PB.season(D, run.seed, men), W = words(D, R, run.seed), mine = [me() || "You", run.men, run.blind], table = ranks(D, run.rows, mine), group = table.length > 1, last = table[table.length - 1], tie = group && last.p === table[table.length - 2].p && last.R.l === table[table.length - 2].R.l, out = group && !tie ? last : null, today = run.kind === "today" && run.day === AR.day(), T = mood(R), foe = today && !group && !EX.q.get("t") && (EX.q.get("league") || lg) === lg ? AR.dare() : null, by = foe && foe.score <= games(lg) ? R.w - foe.score : null; if (by !== null) W.line = (by > 0 ? "You beat it. " : by ? -by + " short. " : "Dead even. ") + W.line;      /* came with ?beat=71. With a t in it, it is my own address, loaded again */
    const num = h("p", "pf-rec", el("b", "n", String(R.w)), el("i", null, "and"), el("b", "n", String(R.l))); num.setAttribute("aria-label", rec(R));
    const card = h("article", "pf-card is-" + T + " is-" + lg, h("header", "pf-card__h", h("span", "pf-card__x", "Perfect season"), h("span", "pf-card__k", lg.toUpperCase() + (run.kind === "today" ? ", " + new Intl.DateTimeFormat("en-US", {timeZone:"UTC", month:"short", day:"numeric"}).format(new Date(run.day + "T12:00:00Z")) : "")), run.blind ? h("span", "pf-card__k is-blind", "No numbers") : null),
      AR.loud(el("h1", "pf-title"), W.title), num, run.record && S.best[lg] && S.best[lg].w === R.w ? h("p", "pf-nb", ico("star"), "Your new best") : null, el("p", "pf-line", W.line), h("div", "pf-five", ...order(D, men).map(m => man(D, m))), bars(D, R));
    const send = AR.btnIco("send", group ? "Send it back" : "Dare the chat", "btn btn--loud is-go pf-send", () => share(D, run, R, table, out)), again = btn("Run it back", "btn btn--ghost pf-again", () => { S.lg = lg; begin("free"); });
    const cta = h("div", "pf-cta", h("div", "pf-cta__in", send, again)), gone = R.l ? PB.regret(D, run.boards, men) : null, cost = R.by.map((c, i) => [c, i]).filter(x => x[0]).sort((a, b) => b[0] - a[0]);
    const side = h("div", "pf-side", group ? board(D, table, out) : null,
      R.l ? h("section", "pan pf-why", el("h2", null, R.l === 1 ? "Where the one loss came from" : "Where the " + R.l + " losses came from"), h("ul", "", ...cost.map(([c, i]) => { const b = h("span", "meter", el("i")); b.style.setProperty("--v", Math.max(3, Math.min(100, R.bars[i])) + "%"); return h("li", "", h("span", "", short(lg, i, R.bars[i])), h("b", "", AR.plural(c, "loss", "losses")), b); }))) : h("section", "pan pf-why is-gold", STK.trophy(), h("div", "", el("h2", null, "Nothing was missing"), el("p", null, lg === "nba" ? "Nobody found a hole in this team. The 2016 Warriors lost nine." : "Nobody found a hole in this team. No real one has ever gone 17 and 0."))),
      gone ? h("section", "pan pf-gone", el("h2", null, "The one that got away"), h("div", "pf-gone__p", h("span", "is-took", man(D, gone.took)), h("span", "pf-gone__a", ico("next")), h("span", "is-left", man(D, gone.left)), h("b", "pf-gone__n n", "+" + gone.more, el("small", null, gone.more === 1 ? "win" : "wins"))), el("p", null, cap(said(D, gone.left)) + " instead of " + said(D, gone.took) + " was worth " + AR.plural(gone.more, "more win") + ".")) : null,
      h("div", "pf-pics", AR.btnIco("out", "Get the picture", "btn btn--ghost", () => picture(D, run, men, R)), group ? btn("Change my name", "btn btn--ghost", () => ask(run, () => result(k))) : null), Object.assign(h("div", ""), {id:"pf-prize"}), today ? after(D, lg, R) : waits(lg));
    try { history.replaceState({pf:{res:k}}, "", (link(run) + "&beat=" + R.w).slice(location.origin.length)); } catch (_) {}      /* whoever copies the address sends the dare */
    box.replaceChildren(h("div", "pf-left", card, today ? AR.dare({k:"perfect", lg, n:rec(R)}) : null), side, cta); AR.speak(W.title + ". " + rec(R) + ". " + W.line);
    if (fresh && !calm()){ card.classList.add("is-new"); if (!R.l) AR.confetti(160, ["#f0c988", "#d6ab60", "#fbf6eb", "#f7e7ce"]); if (out) setTimeout(() => { if (my === turn){ snd("stamp"); AR.buzz(30); } }, 1100); }
  }
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  /* the table: everybody with the same spins, the last one goes */
  function board(D, l, out){
    const meAt = l.findIndex(r => r.my), first = l[0], head = out && out.my ? "You are exiled" : out ? out.n + " is exiled" : "Dead even";
    return h("section", "pf-table", h("div", "pf-table__h", AR.loud(el("h2"), head), el("p", null, meAt === 0 && !(!out && l.length === 2) ? "Nobody touched you. Same spins for all." : out && out.my ? "Same spins, worst record. Get new ones and run it back." : !out ? "Same record, same spins. Somebody has to run it back." : first.n + " leads. You are " + ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"][meAt] + ".")),
      h("ol", "", ...l.map((r, i) => { const x = r === out, li = h("li", "pf-r" + (r.my ? " is-me" : "") + (i === 0 ? " is-first" : "") + (x ? " is-out" : ""), h("span", "pf-r__i n", String(i + 1)), h("span", "pf-r__g", AR.guy(r.my ? {id:"me", me:true} : {id:"pf" + key(r.n), name:r.n}, x ? "sad" : i ? "happy" : "smug")), h("span", "pf-r__n", h("b", "", r.n), r.my && r.n !== "You" ? el("small", null, "you") : null, r.blind ? el("small", null, "no numbers") : null), h("span", "pf-r__r n", String(r.R.w), el("i", null, "and"), String(r.R.l)), h("span", "pf-r__m", ...order(D, r.men).map(m => { const s = h("span", "", PS.shirt(m, spot(D, m))); s.title = nameOf(D, m) + " " + PS.year(m); s.setAttribute("role", "img"); s.setAttribute("aria-label", nameOf(D, m) + " " + m.y); return s; }))); if (x){ const s = h("span", "pf-r__x", STK.stamp("Exiled")); li.append(s); } return li; })));
  }
  /* after today's run: what would have done it, and when the next one comes */
  function after(D, lg, R){
    const x = daily(D), c = el("b", "n"), best = x.men.map(id => PB.man(D, id)), show = btn("Show me a perfect " + team5(lg), "btn btn--wide", () => { list.replaceChildren(h("div", "pf-five", ...order(D, best).map(m => man(D, m))), el("p", null, x.perfect > 1 ? "One of " + x.perfect + " that go " + games(lg) + " and 0 today." : "The only one that goes " + games(lg) + " and 0 today.")); snd("flip"); }), list = h("div", "pf-best", x.perfect && R.l ? show : null);
    AR.count(c, AR.nextDay(), () => { if (main.dataset.view === "done") show.remove(); }); return h("section", "pan pf-next", h("div", "pf-next__h", el("h2", null, R.l ? "It could be done" : "Same time tomorrow"), h("span", "", el("small", null, "Next run in"), c)), R.l ? el("p", null, x.perfect + " of " + AR.num(x.all) + " " + (lg === "nba" ? "fives" : "teams") + " went " + games(lg) + " and 0 with these spins.") : null, list);
  }
  /* any other run: today's is still there */
  const waits = lg => { if (todays(lg)) return null; return h("section", "pan pf-next", h("div", "pf-next__h", el("h2", null, "Today's run is waiting")), el("p", null, "One try, the same spins for everybody."), btn("Play today", "btn btn--wide", () => { L = lg; S.live["t-" + lg] && S.live["t-" + lg].day === AR.day() ? enter("t-" + lg) : begin("today"); })); };

  /* ---------- out to the chat ---------- */
  const squares = R => R.bars.map(v => v >= 100 ? "🟩" : v > 75 ? "🟨" : "🟥").join("");
  function ask(run, then){      /* the link says who played, so ask once */
    const f = el("form"), n = AR.field("Your first name", {type:"text", maxlength:"16", autocomplete:"given-name", placeholder:"Maya", id:"pf-name", enterkeyhint:"done"}), st = AR.status(); n.i.value = me();
    f.append(el("p", "sub", "Your friends see your name and your record. Your " + team5(run.lg) + " stays a secret until they are done."), n.f, st, btn("That's me", "btn is-go btn--wide btn--loud")); f.querySelector(".btn").type = "submit";
    f.addEventListener("submit", e => { e.preventDefault(); const v = clean(n.i.value); if (!v) return st.say("Type a name first.", true); if (run.rows.some(r => key(r[0]) === key(v))) return st.say("There is a " + v + " on this table already. Add a letter.", true); store.set("ko_name", v); AR.shut(); then(v); }); AR.sheet("Who is this?", f); setTimeout(() => n.i.focus(), 60);
  }
  async function share(D, run, R, table, out){
    const n = me(); if (!n || run.rows.some(r => key(r[0]) === key(n))) return ask(run, () => { result(run.lg + "|" + run.seed).then(() => share_(run, R, table, out)); }); share_(run, R, table, out);
  }
  /* The picture that goes with a dare shows the record and the bars, never the men: whoever gets it still has to draft */
  const pics = {}; const flat = (run, R) => { const k = run.lg + run.seed; return pics[k] || (pics[k] = AR.poster({over:"Perfect season, " + run.lg.toUpperCase(), big:rec(R), bigMax:300, title:"Beat that", cells:[R.bars.map(v => v >= 100 ? "g" : v > 75 ? "y" : "r")], sub:"Same spins for you. Worst record gets exiled.", foot:"joinexile.com/perfect", tone:mood(R) === "bad" ? "red" : mood(R) === "gold" ? "gold" : "blue"}).catch(() => null)); };
  async function share_(run, R, table, out){
    const url = link(run) + "&beat=" + R.w, text = rec(R) + " in Perfect season " + squares(R) + (out ? "\n" + (out.my ? "I am exiled for now. Somebody save me." : out.n + " is exiled with " + rec(out.R) + ".") : "") + "\nSame spins:"; run.sent = true; save(); const file = await Promise.race([flat(run, R), nap(900)]);
    try { if (file && navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], text:text + "\n" + url}); return; } } catch (e) { if (e && e.name === "AbortError") return; } EX.share({text, url});
  }
  async function picture(D, run, men, R){
    const img = el("img", "pf-pic"); img.alt = "Your team and your record"; const hold = h("div", "pf-picw skel", img), save_ = h("a", "btn is-go btn--wide", ico("out"), "Save it"); save_.download = "perfect-season.png"; AR.sheet("Show it off", hold, el("p", "sub", "Your men are on this one. Friends with the same spins should play first."), save_);
    try { const c = await PS.poster({D, seed:run.seed, men, R, name:me(), day:run.kind === "today" ? run.day : null, blind:run.blind}), b = await new Promise(ok => c.toBlob(ok, "image/png")), u = URL.createObjectURL(b); if (picture.u) URL.revokeObjectURL(picture.u); picture.u = u; img.src = u; save_.href = u; hold.classList.remove("skel"); } catch (_) { hold.replaceChildren(el("p", "sub", "The picture did not work out. A screenshot does too.")); save_.remove(); }
  }

  /* ---------- in, back and forward ---------- */
  function route(p){ if (p && p.slot && S.live[p.slot]) return play(p.slot); if (p && p.res && S.done[p.res]) return result(p.res); if (p) at(null); start(); }
  addEventListener("popstate", e => { if (window.PS && PS.stop) PS.stop(); AR.shut(); route(e.state && e.state.pf); });
  L = AR.league(); if (!AR.chose()) L = S.lg || "nba"; dare = asked(); if (dare && dare.lg) L = dare.lg;
  window.PERFECT = {S, check, read, link, clean};      /* for the tests */
  { const was = history.state && history.state.pf; if (was && was.res) dare = null; route(was); }      /* a result has its own dare in the address: after a reload that is no dare from somebody else */
})();
