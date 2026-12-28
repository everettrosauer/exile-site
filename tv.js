/* TV mode: Exile as a TV network. Somebody opens this on the laptop, plugs it into the TV, and it runs by itself all Sunday.
   A director changes the scene every 15 to 25 seconds (live before the rest), a wipe in team colors hides the cut, the ticker never stops,
   and a touchdown or a friend falling under the red line breaks in over whatever is on.
   One heartbeat a second does everything that has to do with time (clocks, asking for scores, the next scene), so nothing piles up overnight.
   On a phone this page is a short note: open it on the big screen. */
(function(){
  "use strict";
  const {$, el, call, q} = EX, {h, btn, ico} = AR, MIN = 60e3, HOUR = 60 * MIN, wide = matchMedia("(min-width:900px) and (min-height:500px) and (min-aspect-ratio:6/5)"), calm = () => AR.CALM.matches;
  const group = (q.get("g") || "").replace(/[^\w-]/g, "").slice(0, 40), code = String(q.get("code") || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12), room = (/[#&]call=([0-9A-Za-z]{10}[\w-]{22})(?![\w-])/.exec(location.hash) || [])[1] || "";      /* opened from a room of /call: the code on the TV leads into it */
  const D = {sc:{}, hot:{}, det:{}, lead:{}, deck:[], boards:[], S:null, okAt:0, lost:false};      /* what we know: scores, who is hot, games up close, the league's best and the questions made of them, the knockout's lines, the group */
  const team = (t, lg) => ART.team(t, lg), nick = (t, lg) => team(t, lg).nick || t, mark = (t, lg, flip) => h("span", "tmk tmk--" + lg, ART.mark(t, lg, flip)), num = (cls, v) => el("b", "n " + (cls || ""), v === null || v === undefined ? "" : String(v));
  const once = (n, sig, fn) => { const s = JSON.stringify(sig); if (n._sig === s) return false; const first = n._sig === undefined; n._sig = s; n.replaceChildren(...[].concat(fn(first)).filter(x => x || x === 0)); return true; };      /* draw a part again only when something in it changed */
  const again = (n, cls) => { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); };

  /* ---------- the games ---------- */
  const off = g => /postponed|cancel/i.test(g.clock + " " + g.note), all = () => ["nfl", "nba"].flatMap(lg => ((D.sc[lg] || {}).games || []).filter(g => !off(g)).map(g => Object.assign(g, {lg}, / /.test(g.last || "") ? null : {last:""})));      /* at the kickoff the last play is only the word GAME */
  const live = () => all().filter(g => g.state === "in"), at = g => Date.parse(g.starts), today = g => AR.day(at(g) + 4 * HOUR) === AR.day(AR.now() + 4 * HOUR), soon = () => all().filter(g => g.state === "pre" && !g.tbd && at(g) > AR.now() - 30 * MIN).sort((a, b) => at(a) - at(b)), done = () => all().filter(g => g.state === "post" && AR.now() - at(g) < 20 * HOUR).sort((a, b) => at(b) - at(a));
  const diff = g => Math.abs((g.away.score || 0) - (g.home.score || 0)), late = g => { const m = /(\d+):(\d+)/.exec(g.clock || ""), p = Number((/(\d)(?:st|nd|rd|th)/.exec(g.clock || "") || [])[1]) || (/OT/.test(g.clock) ? 5 : /half/i.test(g.clock) ? 2 : 1), len = g.lg === "nba" ? 12 : 15; return Math.min(1, (p - (m ? (Number(m[1]) + m[2] / 60) / len : 0)) / 4); };
  const rest = g => /half|delay|suspend/i.test(g.clock || ""), heat = g => (rest(g) ? .15 : 1) * ((1 - Math.min(1, diff(g) / (g.lg === "nba" ? 24 : 21))) * (.35 + late(g)) + (g.lg === "nfl" ? .08 : 0));      /* close and late is what the couch wants to see, and nobody watches a halftime while others play */
  const big = () => live().sort((a, b) => heat(b) - heat(a))[0] || done().sort((a, b) => diff(a) - diff(b))[0] || null;
  /* The big game takes turns: the four best ones, or only the close ones when the end is near (one alone goes back and forth with the next best). Not the same picture three times in a row */
  const aired = [], crunch = g => !rest(g) && late(g) >= .9 && diff(g) <= (g.lg === "nba" ? 7 : 8), turn = () => { const L = live().sort((a, b) => heat(b) - heat(a)), c = L.filter(crunch), P = c.length > 1 ? c : c.concat(L.filter(g => !rest(g) && !c.includes(g)).slice(0, c.length ? 1 : 4)); return P.find(g => !aired.slice(0, Math.min(3, P.length - 1)).includes(g.id)) || P[0] || big(); };
  /* Who is about to score: inside the 20, the closest one first, a tight game before a blowout */
  const yards = g => { const old = (g.sat !== undefined && g.sat !== sum(g)) || /touchdown!|field goal is good|extra point|kicks (off|\d)/i.test(g.last || ""), s = !old && g.lg === "nfl" && g.state === "in" && !rest(g) && spot(g);      /* after a score the feed keeps the last spot until the kickoff: nobody is at the door then */ return s ? s.dir > 0 ? 100 - s.x : s.x : 99; }, knocks = () => live().filter(g => yards(g) <= 20).sort((a, b) => yards(a) - yards(b) - 8 * (heat(a) - heat(b)));
  const clock = g => g.state === "pre" ? AR.time(g.starts) : EX.clockShort(g.clock) || "Live", parts = g => { const m = /^(\d+:\d+(?:\.\d+)?|\d+\.\d+)\s+(.+)$/.exec(clock(g)); return m ? [m[1], m[2]] : [clock(g), ""]; };
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), far = (a, b) => { a = rgb(a); b = rgb(b); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }, light = c => { const v = rgb(c); return (.299 * v[0] + .587 * v[1] + .114 * v[2]) / 255; };
  const down = (c, k) => "#" + rgb(c).map(v => Math.round(v * k).toString(16).padStart(2, "0")).join(""), deep = c => { let k = 1; while (light(down(c, k)) > .4) k -= .06; return down(c, k); };      /* a team color white letters can stand on */
  const duo = (a, b, lg) => { const A = team(a, lg), B = team(b, lg), x = deep(A.c1), y = [B.c1, B.c2, B.c3, "#101C5C"].map(deep).find(c => far(c, x) > 80) || deep(B.c1); return [x, y]; };      /* two teams in red: the second one shows its other color */
  const dye = (n, a, b, lg) => { const [x, y] = duo(a, b, lg); n.style.setProperty("--a", x); n.style.setProperty("--b", y); return n; };

  /* ---------- asking. Every job says how often. All of them stop while nobody can see the screen ---------- */
  /* The list and the close up of one game are two answers, seconds apart. Both are laid into the same list, and points never go back within a minute, so the screen has one truth. */
  const sum = g => (g.away.score || 0) + (g.home.score || 0), settle = (old, g, t) => { if (old && old.state !== "pre" && g.state !== "post" && sum(g) < sum(old) && t - (old.seen || 0) < 45e3) return old; g.seen = old && sum(old) === sum(g) ? old.seen || t : t; g.sat = old && old.sat !== undefined && old.spot === g.spot && old.poss === g.poss ? old.sat : sum(g); return g; };      /* sat: the points on the board when the ball got to this spot */
  const detail = async g => { const d = await AR.api("game", {id:g.id, league:g.lg}, 9e3); if (!d || !d.game) return; const keep = Object.entries(D.det).filter(([k]) => k !== g.id).slice(-1); D.det = Object.fromEntries(keep.concat([[g.id, d]])); const s = D.sc[g.lg], i = s ? s.games.findIndex(x => x.id === g.id) : -1; if (i < 0) return; const old = s.games[i], t = Date.now(), now = settle(old, Object.assign({}, old, d.game), t); if (now === old) return; s.games = s.games.slice(); s.games[i] = now; if (t - s.at < 75e3) news({games:[old]}, {games:[now]}, g.lg); };
  const scores = async lg => { const was = D.sc[lg], out = await AR.api("scores", {league:lg}, 9e3), t = Date.now(); if (was && was.raw === out) return; const now = {key:out.key, label:out.label, raw:out, at:t, games:out.games.map(g => settle(was && was.games.find(x => x.id === g.id), Object.assign({}, g), t))}; D.sc[lg] = now; if (was && was.key === now.key && t - was.at < 75e3) news(was, now, lg); };
  const jobs = [
    {every:20e3, run:async () => { const r = await Promise.allSettled([scores("nfl"), scores("nba")]); if (r.every(x => x.status === "rejected")) throw r[0].reason; D.okAt = Date.now(); }, must:true},
    {every:15e3, run:async () => { const on = node && node.game && all().find(x => x.id === node.game), g = on || big(); if (g && (g.state === "in" || !D.det[g.id] || D.det[g.id].game.state !== g.state)) await detail(g); }, first:1200},
    {every:30e3, run:crew, first:300},
    {every:45e3, run:async () => { D.boards = (await call("knockout", {action:"lines"}, true)).boards || []; }, first:700},
    {every:HOUR, run:async () => { const r = await Promise.allSettled(["nfl", "nba"].map(lg => AR.api("leaders", {league:lg}, 5 * MIN).then(x => { D.lead[lg] = x; }))); if (r.every(x => x.status === "rejected")) throw r[0].reason; deal(); }, first:1800},
    {every:20 * MIN, run:async () => { const r = await Promise.allSettled(["nfl", "nba"].map(lg => AR.api("hot", {league:lg}, 5 * MIN).then(x => { D.hot[lg] = x; }))); if (r.every(x => x.status === "rejected")) throw r[0].reason; }, first:2500},
    {every:MIN, run:async () => { const L = live().concat(done()); if (!L.length) return; if (!window.REELTV) await new Promise((ok, no) => { const s = el("script"); s.src = "/reel-tv.js"; s.onload = ok; s.onerror = () => { s.remove(); no(new Error("reel")); }; document.head.append(s); }); if (await REELTV.load(L) && cur && !after && !live().some(crunch) && !/reel/.test(cur.k + trail.slice(-4).join())){ after = "reel"; text("tv-what", "Next: The reel"); } }, first:6e3},      /* the plays of the reel, drawn. Its files come when the show is running. Somebody has just scored: the drawing of it is the next picture, but not all the time */
  ];
  /* The questions for the couch: two of the ten best at something, from different teams. Three out of every list, and a new deal when all of them were asked */
  function deal(){ if (D.deck.length) return; D.deck = AR.shuffle(["nfl", "nba"].flatMap(lg => ((D.lead[lg] || {}).cats || []).flatMap(c => { const R = c.rows.filter(r => r.v && r.num).slice(0, 8); return AR.shuffle(R.flatMap((a, i) => R.slice(i + 1).filter(b => b.v !== a.v && b.t !== a.t).map(b => ({lg, what:c.label.toLowerCase(), M:AR.shuffle([a, b])})))).slice(0, 3); }))); }
  async function ask(j){
    j.on = true; try { await j.run(); j.bad = 0; if (j.must) D.lost = false; } catch (_) { j.bad = (j.bad || 0) + 1; if (j.must) D.lost = true; }
    j.on = false; j.due = Date.now() + (j.bad && !j.must ? Math.min(5 * MIN, j.every * j.bad) : j.every); fresh();
  }
  /* The group: with an invite code, or the one in the address, or the last one this device was in. The sport that is on right now wins. */
  let sport = q.get("league") === "nba" ? "nba" : q.get("league") === "nfl" ? "nfl" : null, none = 0;
  async function crew(){
    const inn = !!(await EX.token().catch(() => null)); if (!inn && !code) return; if (none > 2) return;
    const get = s => call("knockout", Object.assign({action:"load"}, s === "nba" ? {sport:"nba"} : {}, code ? {code} : group || AR.store.get("ko_group") ? {group:group || AR.store.get("ko_group")} : {}), true);
    if (!sport){ const [f, b] = await Promise.all([get("nfl"), get("nba").catch(() => null)]), hot = s => !s || !(s.group || s.invite) ? -1 : !s.board ? -.5 : s.board.status === "open" && AR.now() >= Date.parse(s.board.first_at) ? 3 : s.board.status === "open" ? 2 - Math.min(1, (Date.parse(s.board.first_at) - AR.now()) / (7 * 24 * HOUR)) : 0; sport = hot(b) > hot(f) ? "nba" : "nfl"; take(sport === "nba" ? b : f); }
    else take(await get(sport));
  }
  let crewAt = 0;
  function take(out){ if (!out) return; if (!out.group && !out.invite){ none++; D.S = out; return; } none = 0; const was = D.S, t = Date.now(), new_ = t - crewAt < 75e3; crewAt = t; D.S = out; if (was && was.group && out.group && was.board && out.board && was.board.id === out.board.id){ if (new_) called(was, out); falls(was, out); } }
  /* whose pick is the man on the reel: the group's open picks that go over on him */
  const had = p => { const C = crewOf(), low = t => String(t || "").toLowerCase(); if (!C || !p.who) return []; const L = C.board.lines.filter(l => { if (l.kind !== "prop") return false; if (l.pid && p.pid) return String(l.pid) === String(p.pid); const v = AR.view(l); return v.mine === p.t && low(v.last) === low(RB.last(p.who)); }).map(l => l.id); return L.length ? C.group.rows.concat(C.group.exile || []).filter(r => (r.picks || []).some(k => k && !k.hidden && k.s === "a" && L.includes(k.l))).map(r => AR.first(r.name)) : []; };
  /* the board closed before anybody in the group had a pick: nobody goes home, so there is no line to show, only the games */
  const slept = s => !(s.group.rows || []).concat(s.group.exile || []).some(r => r.picked) && (s.board.status === "final" || s.board.lines.filter(l => !AR.shut_(l)).length < 3), crewOf = () => D.S && D.S.group && D.S.board && !slept(D.S) ? D.S : null, link = () => { const c = (D.S && ((D.S.group && D.S.group.code) || (D.S.invite && code))) || code; return AR.invite(c, c && sport === "nba").replace(location.origin, "https://www.joinexile.com"); };

  /* ---------- breaking in ---------- */
  const say = g => nick(g.away.t, g.lg) + " " + (g.away.score || 0) + ", " + nick(g.home.t, g.lg) + " " + (g.home.score || 0);
  const took = {};
  function news(was, now, lg){
    now.games.forEach(g => {
      const o = was.games.find(x => x.id === g.id); if (!o || off(g)) return; g.lg = lg; const a = (g.away.score || 0) - (o.away.score || 0), b = (g.home.score || 0) - (o.home.score || 0);
      if (o.state === "in" && g.state === "post"){ const w = g.away.win ? g.away : g.home.win ? g.home : null; return moment({k:"Final", title:w ? nick(w.t, lg) + " win" : "It ends in a tie", text:say(g), g, t:w ? w.t : g.home.t, lg}); }
      if (g.state !== "in" || a < 0 || b < 0 || (!a && !b)) return; const s = a ? g.away : g.home, p = a || b, other = a ? g.home : g.away;
      if (lg === "nfl"){ if (a && b) return; const what = p > 5 && p < 9 ? "Touchdown" : p === 3 ? "Field goal" : p === 2 ? (/safety/i.test(g.last || "") ? "Safety" : "Two more") : ""; if (!what) return; moment({k:{3:"Three points", 6:"Six points", 7:"Seven points", 8:"Eight points"}[p] || "Score", title:what + ", " + nick(s.t, lg), text:say(g) + ". " + clock(g), g, up:a ? "away" : "home", last:/touchdown|field goal|safety/i.test(g.last || "") ? g.last : "", t:s.t, lg}); }
      else { const m = /^(\d+):\d+(?:\.\d+)? (4th|\d?OT)/.exec(clock(g)) || /^()\d+\.\d (4th|\d?OT)/.exec(clock(g)), led = Math.sign((o.away.score || 0) - (o.home.score || 0)), leads = Math.sign((g.away.score || 0) - (g.home.score || 0)); if (m && Number(m[1]) < 5 && leads && leads !== led && Date.now() - (took[g.id] || 0) > MIN){ took[g.id] = Date.now(); const f = leads > 0 ? g.away : g.home; moment({k:"Lead change", title:nick(f.t, lg) + " take the lead", text:say(g) + ". " + clock(g), g, up:leads > 0 ? "away" : "home", last:"Nobody leaves the couch.", t:f.t, lg}); } }
    });
    Object.keys(took).forEach(id => { if (!now.games.some(g => g.id === id) && Date.now() - took[id] > HOUR) delete took[id]; });
  }
  const lows = s => { const g = s.group, R = g.rows || [], n = g.safe === null || g.safe === undefined ? R.length : g.safe; return new Map(R.map((r, i) => [r.id, i >= n])); };
  function falls(was, now){
    const A = lows(was), B = lows(now), g = now.group;
    if (was.board.status === "open" && now.board.status === "final" && g.result){ const r = g.result, out = (r.cut || []).concat(r.ghosts || []); if (r.champion) moment({k:g.name, title:r.champion + " wins it all", text:"Last one standing. Hold the applause.", art:STK.trophy(), gold:true}); else if (out.length) moment({k:g.name, title:AR.names(out.map(AR.first), 3) + " got exiled", text:"We'll leave a light on.", art:STK.guy("dead", (g.exile.concat(g.rows).find(x => x.name === out[0]) || {}).id || out[0]), red:true}); return; }
    if (now.board.status !== "open" || AR.now() < Date.parse(now.board.first_at)) return;
    g.rows.forEach(r => { if (!A.has(r.id) || A.get(r.id) === B.get(r.id)) return; const n = AR.first(r.name); moment(B.get(r.id) ? {k:"The line", title:n + " is falling", text:"Below the red line. Somebody check on " + n + ".", art:AR.guy(r, "panic"), red:true} : {k:"The line", title:n + " climbs out", text:"Back above the red line. For now.", art:AR.guy(r, "smug")}); });
  }
  /* A pick of somebody on this couch is decided: the man, his number, and the face of everybody who had him, the happy ones first. Only what two answers of the group say */
  const calls = S => new Map(S.group.rows.concat(S.group.exile || []).flatMap(r => (r.picks || []).filter(k => k && k.l && !k.hidden).map(k => [r.id + "|" + k.l + "|" + k.s, {r, k}]))), told = k => k.hit === 1 || k.hit === 0;
  function called(was, now){
    if (now.board.status !== "open") return; const A = calls(was), by = new Map(); calls(now).forEach(({r, k}, id) => { const o = A.get(id); if (!o || told(o.k) || !told(k)) return; if (!by.has(k.l)) by.set(k.l, []); by.get(k.l).push({r, k, hit:k.hit === 1}); });
    [...by].sort((a, b) => b[1].length - a[1].length).forEach(([id, all]) => {
      const l = now.board.lines.find(x => x.id === id); if (!l) return; const v = AR.view(l), win = all.filter(x => x.hit), lose = all.filter(x => !x.hit), hit = win.length > 0, of = hit ? win : lose, names = L => AR.names(L.map(x => AR.first(x.r.name)), 3), n = of.length > 2 ? of.length + " of you" : names(of), s = of[0].k.s, t = v.mine || v.t[0], x = l.now && typeof l.now.v === "number" ? l.now.v : null, prop = l.kind === "prop";
      moment({k:hit ? "A pick is in" : "A pick is gone", title:prop ? v.last + ", " + (hit ? "hits for " : "sinks ") + n : n + ", " + (hit ? "called it" : "missed it"), text:(prop && x !== null ? x + " " + AR.stat(l.what, x) + ". The pick was " + (s === "a" ? "over " : "under ") + l.line + "." : "The pick was " + AR.say(l, s) + ".") + (hit && lose.length ? " Sorry, " + names(lose) + "." : ""), art:prop ? ART.jersey(t, v.no, v.g, v.last) : ART.mark(t, v.g), who:win.concat(lose), hit, t, lg:v.g});
    });
  }
  const queue = []; let onAir = 0;      /* until when a moment is on */
  const loudness = m => m.gold ? 6 : m.red ? 5 : m.who || /^Touchdown/.test(m.title) ? 4 : m.k === "Final" || m.k === "Lead change" ? 3 : m.k === "The line" ? 2 : 1;
  function moment(m){ m.at = Date.now(); queue.push(m); queue.sort((a, b) => loudness(b) - loudness(a) || a.at - b.at); queue.splice(3); }      /* eight games at once: a touchdown never waits behind a field goal */
  /* The score as big as the news: both teams, both numbers, the one that just moved jumps */
  const board = m => { const g = m.g, v = k => num(m.up === k ? "is-up" : "", g[k].score || 0), n = h("div", "mo__g", mark(g.away.t, m.lg), v("away"), v("home"), mark(g.home.t, m.lg, true), g.state === "in" ? el("span", "mo__ck", clock(g)) : null); n.setAttribute("role", "img"); n.setAttribute("aria-label", m.text); return n; };
  function breakIn(m){
    const td = /^Touchdown/.test(m.title) && !calm(), n = h("div", "mo" + (m.red ? " is-red" : m.gold ? " is-gold" : "") + (td ? " is-td" : ""), h("i", "mo__a"), h("i", "mo__b"), h("i", "mo__c"), h("div", "mo__in", h("span", "mo__art", m.art || h("span", "mo__mk", ART.mark(m.t, m.lg))), h("div", "mo__t", el("span", "mo__k", m.k), h("div", "mo__w", ...m.title.split(", ").map((w, i) => AR.big("mo__h" + (i ? " mo__h--2" : ""), w))), m.g ? board(m) : el("p", "mo__p", m.text), m.who ? h("div", "mo__who", ...m.who.slice(0, 6).map(x => h("span", null, AR.guy(x.r, x.hit ? "happy" : "sad"), el("b", null, AR.first(x.r.name))))) : null, m.last ? el("p", "mo__l", m.last) : null)), td ? el("b", "mo__td", "Touchdown") : null);
    if (m.t){ const c = team(m.t, m.lg), a = deep(c.c1); n.style.setProperty("--a", a); n.style.setProperty("--b", [c.c2, c.c3, "#FFFFFF"].find(x => far(x, a) > 110) || "#FFFFFF"); } $("tv-flash").replaceChildren(n); onAir = Date.now() + (td ? 8500 : 6500); if (!calm() && (m.gold || m.hit || /^Touchdown/.test(m.title))) AR.confetti(150, m.t ? [team(m.t, m.lg).c1, team(m.t, m.lg).c2, "#FFFFFF"].concat(team(m.t, m.lg).c3 || []) : undefined);
    try { AR.snd(m.red || m.who && !m.hit ? "lose" : m.gold || m.hit ? "win" : m.k === "Final" ? "whistle" : /^Touchdown/.test(m.title) ? "horn" : "crowd"); } catch (_) {}
  }

  /* ---------- the scenes. ok(): is there anything to show. make(): the picture, with up() on it that brings it up to date ---------- */
  const head = (t, sub, liveNow) => h("header", "sh", h("h2", null, liveNow ? el("i", "livedot") : null, AR.loud(el("span"), t)), sub ? el("p", null, sub) : null);
  const spot = g => { const m = /(\d(?:st|nd|rd|th)) and (\w+) at (?:(?:the )?(50)|([A-Z]{2,3}) (\d{1,2}))/i.exec(g.spot || ""); if (!m || !g.poss) return null; const x = m[3] ? 50 : m[4] === g.home.t ? 100 - Number(m[5]) : Number(m[5]), dir = g.poss === g.home.t ? -1 : 1, to = /goal/i.test(m[2]) ? (dir > 0 ? 100 : 0) : Math.max(0, Math.min(100, x + dir * Number(m[2]))); return {x, to, dir, say:m[1] + " and " + m[2]}; };
  function field(g, s){
    const n = h("div", "fld"), T = team, put = (cls, x) => { const i = el("i", cls); i.style.left = x + "%"; return i; }; n.append(h("span", "fld__e fld__e--a", T(g.away.t, g.lg).nick), h("span", "fld__e fld__e--h", T(g.home.t, g.lg).nick)); const m = el("div", "fld__m"); for (let i = 1; i < 10; i++){ const b = el("b", "n", String(i > 5 ? 100 - i * 10 : i * 10)); b.style.left = i * 10 + "%"; m.append(put("fld__y", i * 10), b); }
    const z = el("i", "fld__z"); z.style.left = Math.min(s.x, s.to) + "%"; z.style.width = Math.abs(s.to - s.x) + "%"; const ball = h("span", "fld__b" + (s.dir < 0 ? " is-back" : ""), ART.ball("nfl")); ball.style.left = s.x + "%"; m.append(z, put("fld__l", s.x), put("fld__f", s.to), ball); n.append(m); return n;
  }
  /* basketball: how many points in a row one team has. Only out of the plays themselves, and only while they are as new as the score */
  const streak = (g, d) => { const p = (d && d.plays || []).filter(x => typeof x.a === "number"); if (!p.length || p[0].a !== g.away.score || p[0].h !== g.home.score) return ""; let a = 0, b = 0; for (const x of p){ const m = p[0].a - x.a, n = p[0].h - x.h; if (m && n) break; a = m; b = n; } return Math.max(a, b) < 6 ? "" : nick(a ? g.away.t : g.home.t, g.lg) + " scored the last " + Math.max(a, b) + " points."; };
  const lastOf = (g, d) => { if (g.lg === "nfl") return g.last; const p = (d && d.plays || []).find(x => x.score && x.text); return p ? p.text : g.last && g.last.length > 12 ? g.last : ""; };
  const side = (g, k) => { const s = g[k], T = team(s.t, g.lg); return h("div", "duel__s duel__s--" + k, h("span", "duel__m", ART.mark(s.t, g.lg, k === "home")), h("div", "duel__n", el("small", null, T.city === T.nick ? "" : T.city), AR.big("duel__k", T.nick || s.t))); };
  const at_ = y => (25 - y) / 35 * 100 + "%"; let door = "";      /* the picture runs from the 25 to the back of the end zone */
  const SCENES = [
    {k:"big", bare:true, name:() => { const g = all().find(x => x.id === aired[0]) || big(), b = big(); return !g || g.state !== "in" ? "It was this close" : crunch(g) ? "Crunch time" : b && b.id !== g.id ? "Meanwhile" : "The big game"; }, secs:25, ok:() => !!big(), hot:() => !!live().length, dye:() => { const g = all().find(x => x.id === aired[0]) || big(); return duo(g.away.t, g.home.t, g.lg); },
      make(){
        let g = turn(); const id = g.id; aired.unshift(id); aired.splice(3); const n = Object.assign(dye(h("div", "duel is-" + g.lg), g.away.t, g.home.t, g.lg), {game:id}), sa = el("div", "duel__p duel__p--away"), sh = el("div", "duel__p duel__p--home"), mid = el("div", "duel__c"), low = el("div", "duel__low");
        n.append(h("i", "duel__bg"), side(g, "away"), sa, mid, sh, side(g, "home"), low);
        n.up = first => {
          g = all().find(x => x.id === id) || g; const d = D.det[id], x = g, sp = spot(g), on = g.state === "in", L = first ? null : again;
          [[sa, g.away], [sh, g.home]].forEach(([p, s]) => { const old = p._v; p._v = s.score; if (once(p, [s.score, on && (x.poss || g.poss) === s.t], () => [num(["", "", "is-2", "is-3"][String(s.score || 0).length] || "", s.score || 0), on && g.lg === "nfl" && (x.poss || g.poss) === s.t ? h("span", "duel__o", ART.ball("nfl")) : null]) && L && old !== undefined && old !== s.score) again(p, "is-up"); if (g.state === "post") p.classList.toggle("is-lost", !s.win && (g.away.win || g.home.win)); });
          once(mid, [clock(g), g.tv, sp && sp.say], () => { const [a, b] = parts(g); return [el("small", "duel__tv", on ? g.tv || "Live" : g.lg === "nfl" ? "NFL" : "NBA"), num("duel__ck" + (/^\d/.test(a) ? "" : " is-word"), a), b ? el("span", "duel__q", b) : null, sp ? el("span", "duel__dn", sp.say) : null]; });
          const men = (g.stars || []).slice(0, 3), per = d && d.periods || [], c = g.chance, st = g.lg === "nba" && on ? streak(g, d) : "", last = st || lastOf(g, d);
          once(low, [sp && g.spot, c, last, men, per, st, on], () => {
            const out = [], who = () => men.length ? h("div", "men", ...men.map(m => h("div", "men__m", h("span", null, mark(m.t, g.lg)), h("div", null, el("b", null, m.name), el("small", null, m.line))))) : null; if (sp) out.push(field(g, sp)); else if (on && men.length) out.push(who()); else if (per.length) out.push(h("table", "per", h("tbody", null, ...["away", "home"].map(k => h("tr", null, h("th", null, mark(g[k].t, g.lg), nick(g[k].t, g.lg)), ...per.map(p => el("td", "n", String(p[k[0]] === null || p[k[0]] === undefined ? "" : p[k[0]]))), el("td", "n per__t", String(g[k].score || 0)))))));
            if (on && typeof c === "number"){ const w = h("div", "win", h("div", "win__a", num("", AR.pct(1 - c)), el("span", null, 1 - c > .24 ? nick(g.away.t, g.lg) : "")), h("div", "win__h", el("span", null, c > .24 ? nick(g.home.t, g.lg) : ""), num("", AR.pct(c))), el("small", null, "Chance to win")); w.style.setProperty("--w", Math.max(9, Math.min(91, (1 - c) * 100)) + "%"); out.push(w); }
            if (on && last) out.push(h("p", "last", el("b", null, st ? "On a run" : g.lg === "nba" ? "Last bucket" : "Last play"), el("span", null, last))); else if (!on) out.push(who()); return out.filter(Boolean);
          });
        }; n.up(true); return n;
      }},
    /* Somebody is at the door: the last 25 yards, as big as the screen, the ball where it is. It stays for the answer, then the show goes on */
    {k:"door", name:() => "Knock knock", secs:26, ok:() => knocks().length > 0, hot:() => true, dye:() => { const g = (node && all().find(x => x.id === door)) || knocks()[0]; if (!g) return ["#0FA968", "#101C5C"]; const o = g.poss === g.home.t; return duo(o ? g.home.t : g.away.t, o ? g.away.t : g.home.t, "nfl"); },
      make(){
        const K = knocks(); let g = K.find(x => x.id !== door) || K[0], told = "", last; const id = door = g.id, T0 = g.poss, O = T0 === g.home.t ? g.away.t : g.home.t, k = T0 === g.home.t ? "home" : "away", was = g[k].score || 0, sum0 = sum(g); last = {y:yards(g), s:spot(g)};
        const top = h("div", "knk__s"), num1 = h("div", "knk__n"), say1 = el("p", "knk__p"), ball = h("span", "knk__b", ART.ball("nfl")), beam = el("i", "knk__r"), gold = el("i", "knk__d"), f = h("div", "knk__g", ...[20, 15, 10, 5].flatMap(y => { const l = el("i", "knk__y"), b = el("b", "n", String(y)); l.style.left = b.style.left = at_(y); return [l, b]; }), h("span", "knk__e", el("b", null, nick(O, "nfl"))), beam, gold, ball), low = h("div", "knk__l");
        const n = Object.assign(dye(h("div", "knk", h("i", "knk__bg"), h("div", "knk__f", f), h("div", "knk__m", ART.mark(T0, "nfl")), h("div", "knk__h", AR.loud(el("h2"), "Knock knock."), top), h("div", "knk__t", num1, say1), low), T0, O, "nfl"), {game:id});
        n.up = first => {
          g = all().find(x => x.id === id) || g; if (g.poss === T0 && yards(g) < 99) last = {y:yards(g), s:spot(g)}; const {y, s} = last, up = (g[k].score || 0) - was;      /* a timeout has no ball on the field: then it stays where it was */
          once(top, [g.away.score, g.home.score, clock(g)], () => [mark(g.away.t, "nfl"), num("", g.away.score || 0), mark(g.home.t, "nfl", true), num("", g.home.score || 0), el("span", "knk__c", clock(g))]);
          if (!told) told = up > 5 ? "They're in." : up > 0 ? "They take three." : sum(g) > sum0 ? "Other way!" : g.state !== "in" || rest(g) ? "Time's up." : g.poss && g.poss !== T0 ? "Nobody home." : ""; else if (up > 5) told = "They're in."; if (told && cur && node === n) spent = Math.max(spent, cur.secs - 7);
          const d = told ? up > 5 ? -4 : null : Math.min(24, y); if (d !== null){ ball.style.left = at_(d); beam.style.left = at_(d); beam.style.width = Math.max(0, d) / 35 * 100 + "%"; } gold.hidden = !!told || !s || s.to <= 0 || s.to >= 100; if (!gold.hidden) gold.style.left = at_(s.dir > 0 ? 100 - s.to : s.to); n.classList.toggle("is-told", !!told); n.classList.toggle("is-in", up > 5);
          once(num1, told ? [told] : [y], () => told ? [AR.big("knk__w", told)] : [num("", Math.max(1, y)), h("span", null, el("b", null, y < 2 ? "yard" : "yards"), el("b", null, "away"))]); if (!first && !told) again(num1, "is-tick");
          say1.textContent = told ? say(g) + ". " + clock(g) : nick(T0, "nfl") + (s ? ", " + s.say : ""); const also = knocks().filter(x => x.id !== id).slice(0, 3);
          once(low, [g.last, also.map(x => [x.id, x.poss, yards(x)])], () => [g.last ? h("p", "last", el("b", null, "Last play"), el("span", null, g.last)) : null, also.length ? h("p", "knk__a", el("b", null, "Also at the door"), ...also.map(x => h("span", null, mark(x.poss, "nfl"), nick(x.poss, "nfl"), num("", Math.max(1, yards(x)))))) : null]);
        }; n.up(true); return n;
      }},
    {k:"board", name:() => live().length ? "All games now" : "Today's games", secs:18, ok:() => pick16().length > 1,
      make(){
        const n = h("div", "sc bd"), hd = el("div"), grid = el("div", "bd__g"), T = new Map(); n.append(hd, grid);
        n.up = first => {
          const now = pick16(), was = [...T.keys()], add = now.filter(g => !was.includes(g.id)), L = was.length ? was.map(id => now.find(g => g.id === id) || add.shift()).filter(Boolean).concat(add) : now, on = live().length; once(hd, [on, L.length], () => [head(on ? "All games now" : "Today's games", on ? AR.plural(on, "game") + " on" : "", on > 0)]);
          if (once(grid, L.map(g => g.id), one => { const old = new Map(T); T.clear(); grid.classList.toggle("is-still", !one); return L.map((g, i) => { const t = (L.length < 5) === (was.length < 5) && old.get(g.id) || tile(g, L.length < 5); t.style.setProperty("--i", i); T.set(g.id, t); return t; }); })) grid.dataset.n = L.length < 3 ? L.length : L.length < 5 ? 4 : L.length < 7 ? 6 : L.length < 10 ? 9 : L.length < 13 ? 12 : 16;
          L.forEach(g => T.get(g.id).up(g, first));
        }; n.up(true); return n;
      }},
    {k:"line", name:() => "The line", secs:24, ok:() => !!crewOf() && D.S.group.rows.length + D.S.group.exile.length > 1, dye:() => ["#A3170B", "#101C5C"], make:ladder},
    /* The couch has to look up for this one: who has more? Twelve seconds to shout, then the real numbers. Its clock is the scene's own, so a pause stops it too */
    {k:"quiz", name:() => "Couch question", secs:21, ok:() => { deal(); return D.deck.length > 0; }, dye:() => { const q = D.deck[0]; return duo(q.M[0].t, q.M[1].t, q.lg); },
      make(){
        const q = D.deck.shift(), T = 12, dec = q.M.some(r => r.v % 1), mid = el("div", "quiz__c"), M = q.M.map(r => { const w = r.name.replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, "").split(" "), last = w.slice(1).join(" ") || w[0]; return h("div", "quiz__m", h("span", "quiz__j", ART.jersey(r.t, r.num, q.lg, last)), h("div", "quiz__n", el("small", null, w.length > 1 ? w[0] : nick(r.t, q.lg)), AR.big("", last)), num("quiz__v", "?")); });
        const n = dye(h("div", "quiz", h("i", "duel__bg"), h("header", "quiz__h", el("h2", null, "Who has more " + q.what + "?"), el("p", null, q.lg === "nba" ? "A game, this season. Shout it out." : "This season. Shout it out.")), M[0], mid, M[1]), q.M[0].t, q.M[1].t, q.lg); let told = false;
        n.up = first => {
          const left = first ? T : T - spent; if (left > 0){ if (!told && once(mid, [left], () => [num("", left)])) again(mid, "is-tick"); return; } if (told) return; told = true; n.classList.add("is-told"); M[q.M[0].v > q.M[1].v ? 0 : 1].classList.add("is-win"); once(mid, ["told"], () => [el("small", null, "By"), num("is-by", AR.num(Number(Math.abs(q.M[0].v - q.M[1].v).toFixed(1))))]);
          M.forEach((c, i) => AR.roll(c.lastChild, 0, q.M[i].v, x => dec ? x.toFixed(1) : AR.num(Math.round(x)))); try { AR.snd("crowd"); } catch (_) {}
        }; n.up(true); return n;
      }},
    {k:"star", name:() => live().length ? "Star of the hour" : "Star of the day", secs:16, ok:() => !!star(), dye:() => { const s = star(), c = team(s.t, s.g.lg); return [deep(c.c1), c.c2 || "#FFFFFF"]; }, before:() => { const s = star(); return s && !D.det[s.g.id] ? AR.api("game", {id:s.g.id, league:s.g.lg}, 5 * MIN).then(d => { nums[s.id] = number(d, s.id); }).catch(() => {}) : null; },
      make(){
        const n = h("div", "star"); let who = "";
        n.up = () => { const s = star(); if (!s || (who && who !== s.id)) return; who = s.id; const d = D.det[s.g.id], m = (d && number(d, s.id)) || nums[s.id] || {}, T = team(s.t, s.g.lg), last = s.name.replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, "").split(" ").slice(1).join(" ") || s.name, bits = s.line.split(", ").slice(0, 4);
          once(n, [s.id, s.line, m.num, say(s.g), clock(s.g)], first => { n.classList.toggle("is-still", !first); n.style.setProperty("--a", deep(T.c1)); n.style.setProperty("--b", T.c2); return [h("i", "star__bg"), h("i", "star__c", T.nick || s.t), h("div", "star__j", ART.jersey(s.t, m.num || "", s.g.lg, last)), h("div", "star__t", h("p", "star__k", s.g.state === "in" ? el("i", "livedot") : null, s.g.state === "in" ? "Star of the hour" : "Star of the day"), h("div", "star__n", el("span", null, s.name.slice(0, s.name.indexOf(" ") + 1)), AR.big("star__b", s.name.slice(s.name.indexOf(" ") + 1))), el("p", "star__s", [T.city + " " + T.nick, m.pos].filter(Boolean).join(", ").replace(/^(.+) \1/, "$1")), h("div", "star__l", ...bits.map(b => { const x = /^([\d/.]+)\s*(.*)$/.exec(b); return h("div", null, num("", x ? x[1] : b), el("small", null, x ? x[2] ? x[1] === "1" && ONE[x[2]] || STATS[x[2]] || x[2] : "passes" : "")); })), h("p", "star__g", mark(s.g.away.t, s.g.lg), num("", s.g.away.score || 0), el("span", null, clock(s.g)), num("", s.g.home.score || 0), mark(s.g.home.t, s.g.lg, true)))]; }); };
        n.up(); return n;
      }},
    /* the group's own news: the last ones who had to go, as a postcard, and who goes the most */
    {k:"reel", bare:true, name:() => "The reel", secs:23, ok:() => !!window.REELTV && REELTV.ok(), dye:() => { const p = REELTV.play; return duo(p.away, p.home, p.lg); }, make(){ const r = REELTV.make({box:$("tv-stage"), hold:() => stopped || !!onAir, had}); this.secs = r.secs; return r.node; }},
    {k:"isle", name:() => "Postcard from exile", secs:15, ok:() => !!gone(), dye:() => ["#A3170B", "#101C5C"],
      make(){
        const g = D.S.group, r = gone(), P = g.rows.concat(g.exile), who = x => P.find(p => p.name === x) || {id:x, name:x}, win = r.champion, out = r.cut.concat(r.ghosts), often = P.map(p => [p, fell(p.name)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 3);
        const n = h("div", "isle", h("div", "isle__c" + (win ? " is-win" : ""), win ? STK.trophy() : STK.island(out.slice(0, 5).map(x => who(x).id), out.length), win ? null : h("span", "isle__s", STK.stamp("Exiled"))), h("div", "isle__t", h("p", "isle__k", CREST.svg(g.id), r.name), AR.loud(el("h2"), win ? AR.first(win) + " won it all." : AR.names(out.map(AR.first), 3) + " got exiled."), el("p", "isle__p", win ? "The rest of you had one job." : r.ghosts.length ? AR.names(r.ghosts.map(AR.first), 2) + " never even picked." : ["We'll leave a light on.", "The ferry only goes one way.", "Somebody send snacks."][out.join("").length % 3]),
          often.length > 1 && often[0][1] > 1 ? h("div", "isle__w", ...often.map(([p, k]) => h("div", null, AR.guy(p, "sad"), el("b", null, AR.first(p.name)), h("span", null, num("", k), k === 1 ? "time" : "times")))) : null)); n.up = () => {}; return n;
      }},
    {k:"lines", name:() => "Lines to watch", secs:18, ok:() => watch().length > 1 && watch().some(l => l.now),
      make(){
        const n = h("div", "sc lw"), hd = el("div"), box = el("div", "lw__g"), L = watch(), ids = L.map(l => l.b + l.id), on = L.some(l => l.now); n.append(hd, box);
        n.up = first => {
          once(hd, [on], () => [head(on ? "Lines to watch" : "On the next board", on ? "Over or under? It is happening right now." : "Pick 3 of them at joinexile.com", on)]);
          if (first) box.append(...L.map((l, i) => { const v = AR.view(l), T = team(v.mine, v.g), c = h("article", "lwc", h("span", "lwc__a", ART.jersey(v.mine, v.no, v.g)), h("div", "lwc__n", el("small", null, v.first), AR.big("lwc__k", v.last)), h("div", "lwc__v"), h("div", "lwc__b", el("i"), el("s"))); c.style.setProperty("--a", deep(T.c1)); c.style.setProperty("--b", T.c2); c.style.setProperty("--i", i); return c; }));
          const now = lined(); ids.forEach((id, i) => { const l = now.find(x => x.b + x.id === id) || L[i], c = box.children[i], v = l.now ? l.now.v : l.card ? l.card.avg : null, over = l.result === "a" || (l.now && v > l.line), w = Math.min(100, (v || 0) / (l.line * 1.3333) * 100), bar = c.lastChild.firstChild; c.classList.toggle("is-hit", !!(l.now && over)); c.classList.toggle("is-miss", l.result === "b");
            once(c.children[2], [v, l.line, l.result, l.now && l.now.clock], () => [h("p", "lwc__x", num("", !l.now ? l.line : v === null || v === undefined ? "0" : v), h("span", null, el("small", null, l.now ? "line" : "averages"), num("", l.now ? l.line : v))), el("p", "lwc__w", AR.stat(l.what)), h("p", "lwc__s", ...(!l.now ? [AR.short(l.starts)] : over ? ["Over it"] : l.result === "b" ? ["Under it. Final"] : l.now.state === "post" ? ["Final"] : [l.line - v > 0 ? Math.ceil(l.line - v) + " more to go over" : "", EX.clockShort(l.now.clock)]).filter(Boolean).map(x => el("span", null, x)))]);
            if (first && !calm()){ bar.style.width = "0"; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = w + "%"; })); } else bar.style.width = w + "%"; });
        }; n.up(true); return n;
      }},
    {k:"soon", name:() => "Coming up", secs:16, ok:() => soon().length > 0,
      make(){
        const n = h("div", "sc su"), hd = el("div"), box = el("div", "su__g"); n.append(hd, box);
        n.up = () => { const L = soon().slice(0, 4), f = L[0]; if (!f) return; once(hd, ["x", f.starts], () => [h("header", "sh", el("h2", null, "Coming up"), h("p", "su__c", at(f) - AR.now() > 0 ? "Next one in " : "Any minute now", at(f) - AR.now() > 0 ? num("", "") : null))]); const c = hd.querySelector(".su__c .n"); if (c){ const t = AR.left(at(f) - AR.now()); if (c.textContent !== t) c.textContent = t; }
          once(box, L.map(g => [g.id, g.starts, g.tv, g.away.rec]), first => { box.classList.toggle("is-still", !first); return L.map((g, i) => { const c = dye(h("article", "suc" + (i ? "" : " is-first"), h("i", "suc__bg"), h("div", "suc__m", mark(g.away.t, g.lg), mark(g.home.t, g.lg, true)), h("div", "suc__t", AR.big("suc__k", nick(g.away.t, g.lg)), el("small", null, "at"), AR.big("suc__k", nick(g.home.t, g.lg))), h("p", "suc__r", num("", AR.time(g.starts)), el("span", null, [AR.day(at(g) + 4 * HOUR) !== AR.day(AR.now() + 4 * HOUR) ? new Intl.DateTimeFormat("en-US", {weekday:"long"}).format(new Date(g.starts)) : "Today", g.tv].filter(Boolean).join(", "))), el("p", "suc__f", [g.away.rec, g.home.rec].every(Boolean) ? g.away.rec.replace(/-/g, "\u2011") + " against " + g.home.rec.replace(/-/g, "\u2011") : "")), g.away.t, g.home.t, g.lg); c.style.setProperty("--i", i); return c; }); }); }; n.up(); return n;
      }},
    {k:"join", name:() => "Join in", secs:15, ok:() => true, dye:() => ["#F2402C", "#1A2BB0"],
      make(){ const n = h("div", "join"); n.up = () => { const u = room ? location.origin + "/call#r=" + room : link(), g = !room && D.S && (D.S.group || D.S.invite); once(n, [u, g && g.name], () => { const c = h("div", "join__q"); try { c.append(QR.svg(u, {quiet:4, dark:"#0A1440", label:"QR code to join"})); } catch (_) {} return [c, h("div", "join__t", g ? h("p", "join__k", D.S.group ? CREST.svg(D.S.group.id) : null, g.name + " wants you in") : null, AR.loud(el("h2"), room ? "Call it from the couch." : "Scan it. Pick 3. Don't get exiled."), h("p", "join__u", ico("phone" in AR.INK ? "phone" : "link"), u.replace(/^https?:\/\/(www\.)?|[?#].*$/g, "")), el("p", "join__s", room ? "Say how the drive ends before it does. Phone camera on, point it at the TV." : "Free. Takes one minute. Phone camera on, point it at the TV.")), h("span", "join__g", STK.guy("happy", "tv1"), STK.guy("panic", "tv7"), STK.guy("smug", "tv3"))]; }); }; n.up(); return n; }},
  ];
  SCENES.splice(-1, 0, Object.assign({}, SCENES.find(s => s.k === "quiz"), {k:"quiz2"}));      /* twice around, it is the best thing on */
  SCENES.splice(1, 0, Object.assign({}, SCENES.find(s => s.k === "reel"), {k:"reel2", ok:() => !live().length && !!window.REELTV && REELTV.ok()}));      /* between the games the reel comes twice as well */
  const BY = Object.fromEntries(SCENES.map(s => [s.k, s])), STATS = {pts:"points", reb:"rebounds", ast:"assists", stl:"steals", blk:"blocks", yds:"yards", TD:"touchdowns", INT:"picked off", "rec yds":"catch yards"}, ONE = {TD:"touchdown", pts:"point", reb:"rebound", ast:"assist", stl:"steal", blk:"block", yds:"yard"};

  const rounds = () => { const g = D.S && D.S.board && D.S.group; return g ? (g.past || []).concat(g.counted && g.result && !(g.past || []).some(p => p.board === g.result.board) ? [g.result] : []) : []; }, gone = () => rounds().reverse().find(r => r.champion || r.cut.length || r.ghosts.length), fell = name => rounds().filter(r => r.cut.includes(name) || r.ghosts.includes(name)).length;
  /* What is on, then what comes today, then what is over. Nine tiles can be read from the couch, more only when more are on */
  function pick16(){ const l = live().sort((a, b) => heat(b) - heat(a)), s = soon().filter(g => at(g) - AR.now() < 16 * HOUR), d = done(), cap = l.length > 12 ? 16 : l.length > 9 ? 12 : 9, room = Math.max(0, cap - l.length), dn = d.slice(0, Math.max(room - s.length, l.length ? 0 : Math.min(d.length, 8))); return l.concat(...(l.length ? [s.slice(0, room), dn] : [dn, s.slice(0, room - dn.length)])).slice(0, cap); }
  function tile(g, few){
    const row = k => { const r = h("div", "bt__r", mark(g[k].t, g.lg), el("b", "bt__n", few ? nick(g[k].t, g.lg) : g[k].t), num("bt__p", "")); return r; }, a = row("away"), b = row("home"), c = el("p", "bt__c"), n = dye(h("article", "bt", h("i", "bt__a"), h("i", "bt__b"), h("div", "bt__in", a, b), c), g.away.t, g.home.t, g.lg);
    n.up = (g, first) => { n.className = "bt is-" + g.state + (n.classList.contains("is-new") ? " is-new" : ""); once(c, [clock(g), g.state, g.tv], () => [g.state === "in" ? el("i", "livedot") : null, el("span", null, g.state === "pre" ? today(g) ? "At " + AR.time(g.starts) : AR.short(g.starts) : clock(g)), g.tv && g.state !== "post" ? el("small", null, g.tv) : null]);
      [[a, g.away], [b, g.home]].forEach(([r, s]) => { const p = r.lastChild, t = g.state === "pre" ? s.rec.replace(/-/g, "\u2011") : String(s.score || 0); r.classList.toggle("is-lost", g.state === "post" && !s.win && (g.away.win || g.home.win)); p.classList.toggle("is-rec", g.state === "pre"); if (p.textContent !== t){ p.textContent = t; if (!first && g.state !== "pre"){ again(n, "is-new"); again(r, "is-up"); } } }); }; return n;
  }

  /* the best line of the hour. Points for what the box score says, nothing else */
  const nums = {}, number = (d, id) => { if (!d) return null; const x = (d.leaders || []).concat((d.box && d.box.away) || [], (d.box && d.box.home) || []).find(p => p.id === id); return x ? {num:x.num, pos:x.pos} : null; };
  const worth = (s, lg) => { const v = k => Number((new RegExp("([\\d.]+) " + k).exec(s.line) || [])[1]) || 0; return lg === "nba" ? v("pts") + 1.2 * v("reb") + 1.5 * v("ast") + 3 * v("stl") + 3 * v("blk") : /^\d+\/\d+/.test(s.line) ? v("yds") / 25 + 4 * v("TD") - 2 * v("INT") : v("yds") / 10 + 6 * v("TD") + .5 * v("catch") + 4 * v("sack"); };
  function star(){ const L = live().length ? live() : done(), out = []; L.forEach(g => (g.stars || []).forEach(s => out.push(Object.assign({g, w:worth(s, g.lg) * (g.lg === "nba" ? .55 : 1)}, s)))); return out.sort((a, b) => b.w - a.w)[0] || null; }

  /* the knockout's players: the ones that are on and close to their number first */
  const lined = () => (D.boards || []).flatMap(b => b.lines.concat(b.more || []).filter(l => l.kind === "prop" && l.card && l.off !== "out" && l.result !== "void").map(l => Object.assign(l, {b:b.id, main:b.lines.includes(l)})));
  function watch(){
    const L = lined(), on = L.filter(l => l.now && l.now.v !== null && l.now.v !== undefined && l.now.state === "in"), rate = l => (l.main ? .5 : 0) + (l.result ? 0 : .7) + 2 * (1 - Math.min(1, Math.abs(1 - l.now.v / l.line))), next = L.filter(l => !l.now && !l.result && Date.parse(l.starts) > AR.now() && l.card.avg !== null && l.card.avg !== undefined && l.main); const seen = new Set();
    return (on.length > 1 ? on.sort((a, b) => rate(b) - rate(a)) : next.sort((a, b) => Date.parse(a.starts) - Date.parse(b.starts))).filter(l => !seen.has(l.pid) && seen.add(l.pid)).slice(0, 4);
  }

  /* ---------- the ladder: every friend on a pillar, the best at the left, the red line across. Under it you go home ---------- */
  const HOW = {stay:"Safe", win:"Last one standing", cut:"Exiled", ghost:"Forgot to pick", lost:"Out", back:"Back in", exile:"Still in exile"};
  function ladder(){
    const n = h("div", "lad"), zone = h("div", "lad__z", h("span", null, el("i", "hazard"), el("b"), el("i", "hazard"))), ex = h("div", "lad__x", el("b")), top = el("div", "lad__h"), P = new Map(); n.append(top, zone, ex);
    n.up = first => {
      const S = crewOf(); if (!S) return; const g = S.group, b = S.board, on = AR.now() >= Date.parse(b.first_at), over = b.status === "final", R = g.rows.slice(), X = g.exile.slice(), good = R.filter(r => r.picked).length, safe = !on && !over ? R.length : over ? (g.counted && g.safe !== null ? g.safe : R.length) : g.safe !== null && g.safe !== undefined ? g.safe : good;
      let L = R.map((r, i) => ({r, i, z:i < safe ? "" : "low"})).concat(X.map((r, i) => ({r, i, z:"out"}))); const hide = [...L.filter(x => !x.z && x.i > 0 && x.i < safe - 3), ...L.filter(x => x.z === "out" && x.i > 1).reverse(), ...L.filter(x => x.z === "low").reverse(), ...L.filter(x => !x.z && x.i > 0)].slice(0, Math.max(0, L.length - 12)); L = L.filter(x => !hide.includes(x));      /* a big group: everybody close to the line stays on the screen */
      const N = L.length, tight = N > 8, champ = over && g.result && g.result.champion, W = Math.min(29, 184 / N), left = (192 - W * N) / 2, low = L.findIndex(x => x.z === "low"), out = L.findIndex(x => x.z === "out"), nLow = L.filter(x => x.z === "low").length, nUp = low < 0 ? (out < 0 ? N : out) : low, line = id => b.lines.find(l => l.id === id), begun = l => l && (AR.now() >= Date.parse(l.starts) || l.now); n.style.setProperty("--w", W + "rem");
      const all = R.concat(X), inn = all.filter(r => r.picked).length; once(top, [g.name, b.name, over, on, all.length, inn, champ, hide.length], () => [h("h2", null, CREST.svg(g.id), on && !over ? el("i", "livedot") : null, champ ? AR.first(champ) + " wins it all" : over ? "The final line" : on ? "The line" : inn + " of " + all.length + " are in"), el("p", null, g.name + ", " + b.name + (on || over ? "" : ". Starts " + AR.short(b.first_at)) + (hide.length ? ". " + hide.length + " more off screen" : ""))]);
      zone.hidden = low < 0; zone.style.left = left + W * Math.max(0, low) + "rem"; zone.style.width = W * nLow + "rem"; once(zone.firstChild.children[1], [over, b.final, nLow, W], () => [over || W * nLow < 24 ? "Exiled" : b.final ? "Only one gets out" : "Below the line"]); ex.hidden = out < 0; ex.style.left = left + W * Math.max(0, out) + "rem"; ex.style.width = W * (N - Math.max(0, out)) + "rem"; ex.firstChild.textContent = W * (N - out) < 33 ? "In exile" : over || b.final ? "In exile" : g.back > 1 ? "In exile. Best " + g.back + " get back in" : "In exile. Best gets back in";
      const seen = new Set(); L.forEach((x, c) => {
        const r = x.r; seen.add(r.id); let p = P.get(r.id); if (!p){ p = h("div", "lad__p", h("span", "lad__g"), h("div", "lad__b")); P.set(r.id, p); n.append(p); }
        const picks = [0, 1, 2].map(i => { const k = r.picks[i]; if (!k) return {s:"none"}; if (k.hidden) return {s:"hid"}; const l = line(k.l); return {s:k.hit === 1 ? "hit" : k.hit === 0 ? "miss" : k.hit === .5 ? "half" : begun(l) ? "live" : "wait", l}; }), lv = picks.filter(k => k.s === "live").length, wt = picks.filter(k => k.s === "wait" || k.s === "hid").length, mood = over ? (x.z === "low" ? "dead" : x.z === "out" ? (r.how === "back" ? "happy" : r.picked ? "sad" : "sleep") : "smug") : !r.picked ? "sleep" : x.z === "low" ? "panic" : x.z === "out" ? "hope" : c === 0 && on ? "smug" : "happy";
        const y = x.z ? 60 : on || over ? 25 + (nUp > 1 ? c / (nUp - 1) : 0) * 13 : r.picked ? 36 : 48, was = p._z; p._z = x.z; p.className = "lad__p is-" + (x.z || "up") + (r.me ? " is-me" : ""); p.style.transform = "translate(" + (left + W * c) + "rem," + y + "rem)"; if (!first && was === "" && x.z === "low") again(p.firstChild, "is-falling");
        once(p.firstChild, [mood, r.avatar, champ === r.name], () => [champ && champ === r.name ? h("span", "lad__t", STK.trophy()) : null, AR.guy(r, mood)]);
        once(p.lastChild, [picks.map(k => [k.s, k.l && k.l.id]), r.chance, r.name, x.i, on, over, r.hits, r.picked, r.how, tight], () => [h("div", "lad__n", AR.big("lad__nn", AR.first(r.name))), r.picked ? h("div", "lad__k", ...picks.map(k => { const v = k.l && AR.view(k.l); return h("i", "pk is-" + k.s, k.l ? k.l.kind === "prop" ? ART.jersey(v.mine, v.no, v.g) : ART.mark(v.mine || v.t[0], v.g) : k.s === "hid" ? "?" : "", k.s === "hit" ? ico("check", "pk__o") : k.s === "miss" ? ico("x", "pk__o") : null); })) : null,
          h("p", "lad__v", !r.picked ? el("span", null, "No picks") : on || over ? num("", (r.hits || 0) + "") : null, r.picked && (on || over) ? el("span", null, (r.hits === 1 ? "hit" : "hits")) : null), el("p", "lad__s", over && HOW[r.how] ? HOW[r.how] : !r.picked ? "Asleep" : over ? "" : !on ? "Ready" : tight ? lv + wt ? lv + wt + " to go" : "Done" : lv && wt ? lv + " on, " + wt + " to come" : lv ? lv + " on now" : wt ? wt + " to come" : "Done"), !x.z && on && !over && !tight && typeof r.chance === "number" ? h("p", "lad__c", num("", AR.pct(b.final ? 1 - r.chance : r.chance)), el("span", null, b.final ? "to win it all" : "to get exiled")) : null, !on && !over && !tight && rounds().length ? h("p", "lad__c", fell(r.name) ? num("", fell(r.name)) : null, el("span", null, fell(r.name) ? fell(r.name) === 1 ? "time exiled" : "times exiled" : "Never exiled")) : null, !x.z && (on || over) ? el("i", "lad__r n", String(x.i + 1)) : null]);
      }); for (const [id, p] of P) if (!seen.has(id)){ p.remove(); P.delete(id); }
    }; n.up(true); return n;
  }

  /* ---------- the director ---------- */
  const trail = []; let cur = null, node = null, next = "", after = null, spent = 0, busy = false, stopped = false, begun = false;
  /* When a game is close at the end, every other picture is one of those, and nobody gets a quiz or a postcard */
  function choose(){ const tight = live().some(crunch), L = SCENES.filter(s => s.ok() && !(tight && /^(quiz2?|reel2?|isle|soon|join)$/.test(s.k))), hot = L.find(s => s.k === "big" && s.hot()), R = L.filter(s => s.k !== "door" && (!hot || s.k !== "big")), from = SCENES.findIndex(s => s.k === next); if (BY.door.ok() && !trail.slice(-3).includes("door")) return "door"; if (hot && !trail.slice(tight ? -1 : -3).includes("big")) return "big"; const s = R.find(s => SCENES.indexOf(s) > from) || R[0]; if (!s) return "big"; next = s.k; return s.k; }
  const step = d => { if (busy || !begun) return; const then = after; after = null; if (d < 0){ trail.pop(); const k = trail.pop(); show(k && BY[k].ok() ? k : choose()); } else show(then || choose()); };
  async function show(k){
    if (busy) return; busy = true; const s = BY[k]; try { const w = s.before && s.before(); if (w) await Promise.race([w, new Promise(r => setTimeout(r, 2500))]); } catch (_) {}
    trail.push(k); if (trail.length > 12) trail.shift(); let n; try { n = s.make(); } catch (e) { busy = false; spent = 0; if (k !== "join") setTimeout(() => show("join"), 0); return; }
    const put = () => { cur = s; node = n; spent = 0; $("tv-stage").replaceChildren(n); text("tv-what", s.bare ? s.name() : crewOf() ? D.S.group.name : ""); $("tv-stage").setAttribute("aria-label", s.name()); }, first = !cur;
    if (first || calm() || document.hidden){ put(); busy = false; return; } let c = ["#F2402C", "#3C57F3"]; try { if (s.dye) c = s.dye(); } catch (_) {} wipe(s.name(), c, put, () => { busy = false; });
  }
  /* The stinger: three slanted sheets sweep over the picture, the last one carries the name of what comes. The cut happens under it. */
  function wipe(t, c, put, end){
    const W = $("tv-wipe"), S = [...W.children], all = 1360; W.style.setProperty("--a", c[0]); W.style.setProperty("--b", c[1]); W.classList.add("is-on"); S[2].firstChild.replaceChildren(...t.split(" ").reduce((a, w) => { const l = a[a.length - 1]; if (l && (l + " " + w).length < 12) a[a.length - 1] = l + " " + w; else a.push(w); return a; }, []).map(x => el("span", null, x)));
    S.forEach((n, i) => n.animate([{transform:"translateX(-101%)", offset:0}, {transform:"translateX(-101%)", offset:i * 70 / all, easing:"cubic-bezier(.3,.1,.2,1)"}, {transform:"none", offset:(i * 70 + 380) / all}, {transform:"none", offset:(820 + (2 - i) * 70) / all, easing:"cubic-bezier(.7,0,.75,.4)"}, {transform:"translateX(101%)", offset:Math.min(1, (820 + (2 - i) * 70 + 380) / all)}, {transform:"translateX(101%)", offset:1}], {duration:all}));
    setTimeout(put, 640); setTimeout(() => { W.classList.remove("is-on"); end(); }, all);
  }

  /* ---------- the score bug, bottom left: one game at a time, the live ones first ---------- */
  let bugAt = 0, bugN = 0; const bugs = () => { const up = cur && /^(big|door)$/.test(cur.k) && node ? node.game : "", other = L => L.filter(g => g.id !== up), l = other(live()); return l.length ? l : other(done()).slice(0, 6).concat(soon().slice(0, 3)); };      /* never the game that is on the big picture already */
  function bug(turn){
    const L = bugs(), n = $("tv-bug"); if (!L.length) return; const was0 = L.findIndex(g => g.id === n.dataset.g); if (was0 >= 0) bugN = was0; else if (turn) bugN--; if (turn) bugN++; const g = L[bugN = (bugN + L.length) % L.length];
    const cell = (s, k) => { const c = h("span", "bug__s bug__s--" + k, mark(s.t, g.lg, false), el("b", null, s.t), g.state === "pre" ? null : num("", s.score || 0)); return c; };
    const was = n.dataset.g; if (once(n, [g.id, g.state, g.away.score, g.home.score, clock(g)], () => [cell(g.away, "a"), cell(g.home, "h"), h("span", "bug__c" + (g.state === "in" ? " is-on" : ""), ...(g.state === "pre" ? [el("b", null, AR.time(g.starts)), el("small", null, new Intl.DateTimeFormat("en-US", {weekday:"short"}).format(new Date(g.starts)))] : parts(g).map((x, i) => x ? el(i ? "small" : "b", null, x) : null)))])){ dye(n, g.away.t, g.home.t, g.lg); if (was !== g.id && !calm()) again(n, "is-turn"); n.dataset.g = g.id; }
  }

  /* ---------- the ticker. It asks for the next words only when there is room for them, so it is always today's news and never grows ---------- */
  const track = document.querySelector(".tick__in"), T = {x:0, t:0, items:[], reel:[], raf:0, step:0};
  function reel(){
    const out = [], chip = (t, cls) => out.push(() => el("span", "tki tki--h" + (cls ? " " + cls : ""), t)), now = g => all().find(x => x.id === g.id) || g, text = (a, b, t, lg) => out.push(() => { const s = el("span"), n = h("span", "tki", t ? mark(t, lg) : null, el("b", null, a), s); n.up = () => { const x = typeof b === "function" ? b() : b; if (s.textContent === x) return false; s.textContent = x; return true; }; n.up(); return n; });      /* a number that can move is asked again while its words go by */
    const game = g => out.push(() => { const n = h("span", "tki tki--g"); n.up = () => { const f = now(g), s = x => h("span", "tki__s" + (f.state === "post" && x.win ? " is-win" : ""), mark(x.t, f.lg), el("b", null, x.t), f.state === "pre" ? null : num("", x.score || 0)); return once(n, [f.state, f.away.score, f.home.score, clock(f)], () => [s(f.away), s(f.home), el("small", f.state === "in" ? "is-on" : "", f.state === "pre" ? today(f) ? AR.time(f.starts) : AR.short(f.starts) : clock(f))]); }; n.up(); return n; });
    ["nfl", "nba"].forEach(lg => { const mine = g => g.lg === lg, l = live().filter(mine), d = done().filter(mine), s = soon().filter(mine).slice(0, 8); if (l.length){ chip(lg.toUpperCase() + " live", "is-live"); l.forEach(game); } if (d.length){ chip(lg.toUpperCase() + " finals"); d.forEach(game); } if (s.length && !(l.length > 5)){ chip(lg.toUpperCase() + " next"); s.forEach(game); } });
    const pl = Object.values(D.det).flatMap(d => (d.scoring || []).slice(-3).reverse().map(p => ({p, g:d.game}))), lp = live().filter(g => g.last && g.lg === "nfl"); if (pl.length || lp.length){ chip(pl.length ? "Last scores" : "Last plays"); pl.forEach(({p, g}) => text(p.text.replace(/ \(.*\)$/, ""), g.away.t + " " + p.a + ", " + g.home.t + " " + p.h, p.t, "nfl")); if (!pl.length) lp.forEach(g => text(g.last, () => say(now(g)), g.poss || g.home.t, "nfl")); }
    const st = (live().length ? live() : done()).flatMap(g => (g.stars || []).map(s => Object.assign({g, w:worth(s, g.lg)}, s))).sort((a, b) => b.w - a.w).slice(0, 6); if (st.length){ chip("Who is hot"); st.forEach(s => text(s.name, () => ((now(s.g).stars || []).find(x => x.id === s.id) || s).line, s.t, s.g.lg)); }
    const hot = ["nfl", "nba"].flatMap(lg => ((D.hot[lg] || {}).over || []).slice(0, 4).map(m => Object.assign({lg}, m))); if (hot.length){ chip("Over again"); hot.forEach(m => text(m.name, "over " + m.line + " " + m.label.toLowerCase() + " in " + m.run + " straight games", m.t, m.lg)); }
    const S = crewOf(); if (S && S.group.rows.some(r => r.picked) && AR.now() >= Date.parse(S.board.first_at)){ chip(S.group.name); S.group.rows.forEach(r0 => out.push(() => { const n = h("span", "tki tki--p"); n.up = () => { const C = crewOf(), r = C && C.group.rows.find(x => x.id === r0.id) || r0, w = !!C && lows(C).get(r.id); n.classList.toggle("is-low", !!w); return once(n, [w, r.hits, r.picked], () => [AR.guy(r, w ? "panic" : "happy"), el("b", null, AR.first(r.name)), el("span", null, r.picked ? AR.plural(r.hits || 0, "hit") + (w ? ", below the line" : "") : "no picks")]); }; n.up(); return n; })); }
    chip("Exile", "is-ex"); out.push(() => h("span", "tki", el("b", null, "Pick 3. Don't get exiled."), el("span", null, "joinexile.com"))); return out;
  }
  const long = n => hand ? n.offsetWidth : n.getBoundingClientRect().width;      /* on its side the box on the screen is as wide as the chip is high */
  /* A score or a clock moves on: the chip changes where it is, and what stands to the right of it stays there */
  const reread = () => T.items.forEach((x, i) => { if (!x.n.up || !x.n.up()) return; const w = long(x.n); if (!i && T.x < 0) T.x -= w - x.w; x.w = w; });
  const more = () => { if (!T.reel.length) T.reel = reel(); const n = T.reel.shift()(); track.append(n); T.items.push({n, w:long(n)}); };
  function fillTick(){ if (!D.sc.nfl && !D.sc.nba) return; const room = track.parentNode.clientWidth * 1.35; let w = T.items.reduce((s, x) => s + x.w, 0) + T.x, k = 0; while (w < room && k++ < 14){ more(); w += T.items[T.items.length - 1].w; } }
  function run(t){
    T.raf = requestAnimationFrame(run); const d = Math.min(64, t - (T.t || t)); T.t = t; if (calm()){ if (!T.items.length) fillTick(); return; } T.x -= d * (hand ? Math.min(innerWidth, innerHeight) : innerHeight) / 9000; let cut = false;
    while (T.items.length && -T.x > T.items[0].w){ const x = T.items.shift(); T.x += x.w; x.n.remove(); cut = true; } if (cut || !T.items.length) fillTick(); track.style.transform = "translate3d(" + T.x.toFixed(2) + "px,0,0)";
  }
  const stepTick = () => { while (T.items.length > 0 && T.items.reduce((s, x) => s + x.w, 0) > 0){ const x = T.items.shift(); x.n.remove(); if (T.items.length < 3) break; } T.x = 0; track.style.transform = "none"; fillTick(); };      /* less motion: the strip turns a page instead */
  addEventListener("resize", () => { T.items.forEach(x => { x.w = long(x.n); }); });

  /* ---------- the heartbeat ---------- */
  const dayT = new Intl.DateTimeFormat("en-US", {hour:"numeric", minute:"2-digit"}), text = (id, t) => { const n = $(id); if (n.textContent !== t) n.textContent = t; };
  function fresh(){ if (!begun0) return; try { if (node && node.up && !busy) node.up(false); bug(); reread(); frameTop(); } catch (_) {} }
  function frameTop(){
    text("tv-clock", dayT.format(new Date(AR.now()))); const n = D.sc.nfl, b = D.sc.nba, l = live(), w = [n && n.label && ("NFL " + n.label), l.length ? (x => x && x < l.length ? l.length - x + " NFL and " + x + " NBA live" : AR.plural(l.length, "game") + " live")(l.filter(g => g.lg === "nba").length) : b && b.label ? "NBA " + b.label : ""].filter(Boolean); text("tv-week", w.join("  ·  "));
    $("tv-lost").hidden = !D.lost; if (D.lost) text("tv-lost", D.okAt ? "No connection since " + dayT.format(new Date(D.okAt + AR.skew)) : "No connection yet. Trying again");
  }
  let begun0 = false, tk = 0;
  function beat(){
    if (document.hidden || !begun0) return; const now = Date.now(); tk++; jobs.forEach(j => { if (!j.on && now >= (j.due || 0)) ask(j); }); frameTop();
    if (D.lost && D.sc.nfl === undefined && D.sc.nba === undefined && !cur) none0();
    if (onAir && now > onAir){ onAir = 0; const m = $("tv-flash").firstChild; if (m){ m.classList.add("is-off"); setTimeout(() => m.remove(), calm() ? 0 : 520); } }
    while (queue.length && now - queue[0].at > 45e3) queue.shift(); if (begun && queue.length && !onAir && !busy && !$("tv-flash").firstChild) breakIn(queue.shift());
    if (tk % 8 === 0) bug(true); if (calm() && tk % 9 === 0) stepTick();
        if (!begun){ if (openLeft > 0 && (D.sc.nfl || D.sc.nba) && --openLeft <= 0) start(); else if (openLeft > 0) text("tv-skip", "Starts by itself in " + openLeft); return; }
    if (!cur && !busy && (D.sc.nfl || D.sc.nba)) return show(choose());
    if (!stopped && !onAir && !busy && cur){ spent++; if (/^(soon|quiz)/.test(cur.k)) node.up(false); const s = cur.secs; if (!/^(door|big|quiz)/.test(cur.k) && spent > 7 && s - spent > 5 && !trail.slice(-3).includes("door") && knocks().some(g => yards(g) <= 5)){ after = "door"; spent = s - 3; text("tv-what", "Next: Knock knock"); } $("tv-line").style.transform = "scaleX(" + Math.min(1, spent / s) + ")"; if (!after && s - spent === 6){ after = choose(); if (after !== cur.k) text("tv-what", "Next: " + BY[after].name()); } if (spent >= s){ const k = after && BY[after].ok() ? after : choose(); after = null; if (k === cur.k && k === "join"){ spent = 0; return; } $("tv-line").style.transform = "scaleX(0)"; show(k); } }
  }
  const none0 = () => { const n = $("tv-stage"); if (n.dataset.none) return; n.dataset.none = 1; n.replaceChildren(h("div", "oops", STK.empty("oops"), el("h2", null, "No signal"), el("p", null, "Check the internet on this laptop. We keep trying."))); };

  /* ---------- the remote: space, arrows, F, a click, and buttons when the mouse moves ---------- */
  let openLeft = 14, lock = null;
  const awake = async () => { try { if ("wakeLock" in navigator && !document.hidden && begun && (!lock || lock.released)) lock = await navigator.wakeLock.request("screen"); } catch (_) {} };      /* the TV must not fall asleep in the fourth quarter */
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement), full = () => { const n = document.documentElement; try { const p = isFull() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (n.requestFullscreen || n.webkitRequestFullscreen).call(n, {navigationUI:"hide"}); if (p && p.catch) p.catch(() => {}); } catch (_) {} };
  const canFull = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  function start(){ if (begun) return; begun = true; const o = $("tv-open"); o.classList.add("is-off"); document.body.classList.add("is-air"); setTimeout(() => { o.hidden = true; }, calm() ? 0 : 700); awake(); if (D.sc.nfl || D.sc.nba) show(choose()); nudge(); }
  function pause(on){ if (!begun) return; stopped = on === undefined ? !stopped : on; $("tv-pause").hidden = !stopped; const b = $("tv-hold"); if (b){ b.replaceChildren(sign(stopped ? "play" : "hold"), el("span", null, stopped ? "Play" : "Pause")); } }
  /* the horn after a touchdown: the shell makes the sounds, and only after somebody asked for them */
  function noise(){ const S = window.SHELL; if (!S || !S.sound) return; S.sound(!S.sound()); if (S.sound()) AR.snd("horn"); loud(); }
  const loud = () => { const b = $("tv-snd"), S = window.SHELL; if (b) b.lastChild.textContent = S && S.sound && S.sound() ? "Sound off" : "Sound on"; };
  const NS = "http://www.w3.org/2000/svg", sign = k => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "ico"); s.innerHTML = {snd:'<path d="M4 9.700h3.200L11.600 6v12l-4.400-3.700H4zM15 9.300a4 4 0 0 1 0 5.400M17.500 6.900a7.400 7.400 0 0 1 0 10.200"/>', hold:'<path d="M9 5.500v13M15 5.500v13"/>', play:'<path d="M8 5.500v13l10.500-6.500z"/>', full:'<path d="M4.500 9.500v-5h5M19.500 9.500v-5h-5M4.500 14.500v5h5M19.500 14.500v5h-5"/>', cable:'<path d="M8 3.500h8v7l-2 3h-4l-2-3zM12 13.500v7M10 6.500v1.500M14 6.500v1.500"/>', cast:'<path d="M3.500 9V7A2.500 2.500 0 0 1 6 4.500h12A2.500 2.500 0 0 1 20.500 7v10a2.500 2.500 0 0 1-2.500 2.500h-4M3.500 12.500a7 7 0 0 1 7 7M3.500 16a3.500 3.500 0 0 1 3.500 3.500"/>', air:'<path d="M6.500 16.500H6A2.500 2.500 0 0 1 3.500 14V7A2.500 2.500 0 0 1 6 4.500h12A2.500 2.500 0 0 1 20.500 7v7a2.500 2.500 0 0 1-2.500 2.500h-.500M12 14l5 6H7z"/>', turn:'<rect x="3.500" y="9" width="17" height="11" rx="2.500"/><path d="M8 5.500c3-2.500 7-2 9 .500M17.500 3v3.500H14"/>'}[k]; return s; };
  function nudge(){ loud(); document.body.classList.remove("is-idle"); clearTimeout(nudge.t); nudge.t = setTimeout(() => { if (begun) document.body.classList.add("is-idle"); }, 3200); }
  function remote(){
    const b = (k, t, fn, id) => { const n = btn("", "key", e => { e.stopPropagation(); fn(); n.blur(); nudge(); }); if (id) n.id = id; n.append(typeof k === "string" && AR.INK[k] ? ico(k) : sign(k), el("span", null, t)); return n; };
    $("tv-keys").append(b("back", "Back", () => step(-1)), b("hold", "Pause", () => pause(), "tv-hold"), b("next", "Next", () => step(1))); if (canFull) $("tv-keys").append(b("full", "Full screen", full)); $("tv-keys").append(b("snd", "Sound on", noise, "tv-snd")); const x = h("a", "key", ico("x"), el("span", null, "Leave")); x.href = "/scores"; x.addEventListener("click", e => { e.stopPropagation(); if (hand){ e.preventDefault(); inHand(false); } }); $("tv-keys").append(x);
    if (canFull) $("tv-full").addEventListener("click", e => { e.stopPropagation(); full(); start(); }); else { $("tv-full").textContent = "Start the show"; $("tv-full").addEventListener("click", e => { e.stopPropagation(); start(); }); } $("tv-skip").addEventListener("click", e => { e.stopPropagation(); start(); });
    $("tv").addEventListener("click", e => { if (begun && !hand && !e.target.closest("a,button")) pause(); }); addEventListener("mousemove", nudge, {passive:true}); addEventListener("touchstart", nudge, {passive:true});
    addEventListener("keydown", e => { if (!(hand || wide.matches) || e.metaKey || e.ctrlKey || e.altKey) return; const on = e.target.closest && e.target.closest("button,a"); if (e.key === "f" || e.key === "F"){ full(); start(); } else if (e.key === " " && !on){ e.preventDefault(); if (begun) pause(); else start(); } else if (e.key === "ArrowRight"){ e.preventDefault(); if (begun) step(1); else start(); } else if (e.key === "ArrowLeft"){ e.preventDefault(); step(-1); } else if (e.key === "m" || e.key === "M") noise(); });
  }
  /* ---------- the show in the hand: "Watch it here" on a phone. The rules of the big screen (one block in tv.css) are told to count here too, and while the phone
     stands upright the picture lies on its side, so it works with the rotation lock on. One rem fits both sides of the screen ---------- */
  let hand = false; const BIG = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch (_) { return []; } }).find(r => r.media && [...(r.cssRules || [])].some(x => x.selectorText === ".tvs__top")), when = BIG && BIG.media.mediaText;
  const size = () => { const r = document.documentElement; r.style.fontSize = hand ? Math.min(Math.max(innerWidth, innerHeight) / 192, Math.min(innerWidth, innerHeight) / 94) + "px" : ""; };
  async function inHand(on){
    if (!BIG || hand === on) return; hand = on; BIG.media.mediaText = on ? "all" : when; document.documentElement.classList.toggle("tv-hand", on); size(); scrollTo(0, 0);
    if (!on){ stopped = false; $("tv-pause").hidden = true; go(); $("tv-here").focus({preventScroll:true}); try { if (isFull()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (lock) lock.release(); } catch (_) {} return; }
    go(); start(); if (!canFull) return; try { const n = document.documentElement; await (n.requestFullscreen || n.webkitRequestFullscreen).call(n, {navigationUI:"hide"}); await screen.orientation.lock("landscape"); } catch (_) {} }
  addEventListener("resize", () => { if (hand) size(); }); document.addEventListener("fullscreenchange", () => { if (hand && !isFull()) inHand(false); });

  document.addEventListener("visibilitychange", () => { if (document.hidden) return; jobs.forEach(j => { if (!j.on && (j.due || 0) - Date.now() < j.every - 8e3) j.due = 0; }); T.t = 0; awake(); beat(); });
  addEventListener("online", () => { jobs[0].due = 0; }); addEventListener("offline", () => { D.lost = true; D.okAt = D.okAt || 0; frameTop(); });

  /* ---------- which page is this: the show, or the note on a phone ---------- */
  function phone(){
    const u = location.origin + "/tv" + (group ? "?g=" + encodeURIComponent(group) : code ? "?code=" + code : ""); $("tv-art").replaceChildren(tvSet()); own(u); $("tv-here").addEventListener("click", () => inHand(true)); $("tv-url").textContent = "joinexile.com/tv" + (group || code ? " and log in" : ""); if (code) $("tv-url").textContent = "joinexile.com/tv";
    document.querySelectorAll("[data-how]").forEach(n => n.replaceChildren(sign(n.dataset.how)));
    $("tv-send").addEventListener("click", async () => { try { if (navigator.share){ await navigator.share({title:"Exile TV", text:"Open this on the laptop and put it on the TV.", url:u}); return; } } catch (e) { if (e && e.name === "AbortError") return; } try { await navigator.clipboard.writeText(u); AR.toast("Link copied. Paste it on the laptop."); } catch (_) { AR.toast("The address is joinexile.com/tv"); } });
  }
  /* one line for the phone in his hand, and a code for the phone when this is a laptop with a small window */
  function own(u){
    const ua = navigator.userAgent, apple = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1), droid = /Android/.test(ua), n = $("tv-own"), mouse = matchMedia("(hover:hover) and (pointer:fine)").matches && !apple && !droid;
    if (!mouse){ n.hidden = false; n.replaceChildren(sign(apple ? "air" : "cast"), h("p", null, el("b", null, apple ? "iPhone to TV" : droid ? "Android to TV" : "Phone to TV"), ...(apple ? ["Swipe down from the top right corner, tap ", el("i", null, "Screen Mirroring"), ", pick your TV."] : droid ? ["Swipe down twice, tap ", el("i", null, "Cast"), " or ", el("i", null, "Smart View"), ", pick your TV."] : ["Open the quick settings, tap ", el("i", null, "Screen Mirroring"), " or ", el("i", null, "Cast"), ", pick your TV."]), " Then hit the white button.")); return; }
    document.body.classList.add("is-mouse"); try { $("tv-qr").append(QR.svg(u, {quiet:3, dark:"#0A1440", label:"QR code for joinexile.com/tv"})); $("tv-qr").removeAttribute("aria-hidden"); } catch (_) {} document.querySelector(".tvp__lap small").textContent = "Make this window big and it starts. On another screen:";
  }
  /* our own TV set. What is on it is what is on: a real game, the red line, the ticker */
  function tvSet(){
    const scr = h("span", "set__s"), out = h("span", "set", scr, el("i", "set__f")), line = h("span", "set__v set__v--line", el("i", "set__l"), h("span", "set__g", STK.guy("smug", "tv3"), STK.guy("happy", "tv1"), STK.guy("panic", "tv7"))), tk = h("span", "set__t"); scr.append(line, h("b", "set__m", "Exile", el("i", null, "TV")), tk);
    const word = g => g.state === "pre" ? g.away.t + " at " + g.home.t + "  " + AR.short(g.starts) : g.away.t + " " + g.away.score + "  " + g.home.t + " " + g.home.score + "  " + (EX.clockShort(g.clock) || "Live");
    if (wide.matches) return out; Promise.all(["nfl", "nba"].map(lg => AR.api("scores", {league:lg}).then(d => (d.games || []).filter(g => !off(g) && ART.abbr(g.away.t, lg) && ART.abbr(g.home.t, lg)).map(g => Object.assign({}, g, {lg})), () => []))).then(l => {
      const G = l.flat(), rank = g => (g.state === "in" ? 0 : g.state === "pre" ? 1 : 2), pick = G.slice().sort((a, b) => rank(a) - rank(b) || (a.state === "in" ? heat(b) - heat(a) : at(a) - at(b)))[0]; if (!pick) return;
      const side = (s, f) => h("span", "set__d", ART.mark(s.t, pick.lg, f), el("b", null, pick.state === "pre" ? s.t : String(s.score))), game = dye(h("span", "set__v set__v--game", side(pick.away, false), h("span", "set__c", pick.state === "pre" ? AR.time(pick.starts) : EX.clockShort(pick.clock) || "Live"), side(pick.home, true)), pick.away.t, pick.home.t, pick.lg);
      scr.insertBefore(game, scr.querySelector(".set__m")); const strip = G.slice().sort((a, b) => rank(a) - rank(b)).slice(0, 9).map(word).join("     "); tk.append(el("span", null, strip), el("span", null, strip)); tk.classList.add("is-on"); out.classList.add("is-live"); }); return out;
  }
  let made = false; function go(){ if (!hand && !wide.matches){ begun0 = false; cancelAnimationFrame(T.raf); T.raf = 0; return; } begun0 = true; if (!made){ made = true; remote(); jobs.forEach(j => { j.due = Date.now() + (j.first || 0); }); if (AR.face) AR.face(); } if (!T.raf){ T.t = 0; T.raf = requestAnimationFrame(run); } frameTop(); beat(); }
  phone(); setInterval(beat, 1000); wide.addEventListener("change", go); go();
})();
