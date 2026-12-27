/* The ranks: who is the best at every game, today, this week and ever, in the whole app or in one group.
   The games are a rail of stickers on top, then the podium, then the rows. Your own row sticks to the bottom of the screen while it is out of sight.
   Nobody plays alone: while there is nobody else to rank, the five house bots (bots.js) are in the table, and it says so.
   The address remembers what you look at: /ranks?game=grid&league=nba&span=week&group=<id>. */
(function(){
  "use strict";
  const {h, btn, ico, fill} = AR, {$, el} = EX, G = k => AR.GAMES.find(g => g.k === k) || {};
  const GAMES = [
    {k:"xp", name:"All games", unit:"xp", path:"/games", day:"Xp won today", week:"Xp won this week", all:"Every xp ever won"}, {k:"slips", unit:"coins", day:"Coins won today", week:"Coins in the bank right now", all:"The most coins they ever had"}, {k:"streak", unit:"in a row", day:"Runs that are alive right now", week:"The best run this week", all:"The best run ever"},
    {k:"mystery", unit:"points", two:true, name:"Mystery"}, {k:"wrongguy", unit:"points", two:true}, {k:"grid", unit:"points", two:true}, {k:"higher", unit:"points", two:true},
    {k:"path", unit:"points", two:true}, {k:"huddle", unit:"points", two:true}, {k:"five", unit:"points", two:true},
  ].map(g => Object.assign({name:G(g.k).name, path:G(g.k).path}, g)), SPANS = [["day", "Today"], ["week", "This week"], ["all", "All time"]], WHAT = {day:"Points from today", week:"Points this week, every day counts", all:"Every point ever scored"};
  const q = EX.q, one = (v, list, d) => list.includes(v) ? v : d;
  const at = {game:one(q.get("game"), GAMES.map(g => g.k), "xp"), span:one(q.get("span"), SPANS.map(s => s[0]), "day"), league:AR.league(), group:q.get("group") || ""};
  let me = null, data = null, turn = 0, eye = null, inn = false, asked = 0;
  const game = () => GAMES.find(g => g.k === at.game), some = (n, a, b) => AR.num(n) + " " + (n === 1 ? a : b);
  const unit = (n, g) => g.unit === "points" ? (n === 1 ? "point" : "points") : g.unit === "coins" ? (n === 1 ? "coin" : "coins") : g.unit;
  const remember = () => { const u = new URL(location.href); u.search = ""; u.searchParams.set("game", at.game); if (game().two) u.searchParams.set("league", at.league); u.searchParams.set("span", at.span); if (at.group) u.searchParams.set("group", at.group); try { history.replaceState(null, "", u); } catch (_) {} };

  /* ---------- the switches ---------- */
  function games(){
    fill("r-games", GAMES.map(g => { const b = btn("", "rk-game rk-game--" + g.k, () => { if (at.game === g.k) return; at.game = g.k; AR.buzz(8); $("r-games").querySelectorAll(".rk-game").forEach(x => x.setAttribute("aria-pressed", String(x === b))); b.scrollIntoView({inline:"center", block:"nearest", behavior:AR.CALM.matches ? "auto" : "smooth"}); bar(); load(); }); b.append(h("span", "rk-game__s", g.k === "xp" ? STK.trophy() : AR.sticker(g.k)), el("b", null, g.name)); b.setAttribute("aria-pressed", String(g.k === at.game)); return b; }));
    const on = $("r-games").querySelector('[aria-pressed="true"]'), rail = $("r-games"); if (on) rail.scrollLeft = on.offsetLeft - rail.clientWidth / 2 + on.offsetWidth / 2;
  }
  const seg = (label, list, cur, fn) => { const n = h("div", "seg"); n.setAttribute("role", "group"); n.setAttribute("aria-label", label); list.forEach(([k, t]) => { const b = btn(t, "", () => { if (b.getAttribute("aria-pressed") === "true") return; n.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); AR.buzz(8); fn(k); }); b.setAttribute("aria-pressed", String(k === cur)); n.append(b); }); return n; };
  function bar(){
    const g = game(), groups = me && me.groups || [], kids = [h("div", "rk-span", seg("When", SPANS, at.span, k => { at.span = k; load(); }))];
    if (g.two) kids.push(h("div", "rk-league", AR.leagues(at.league, k => { at.league = k; load(); })));
    if (groups.length) kids.push(h("div", "rail rk-group", seg("Who", [["", "Everybody"]].concat(groups.map(x => [x.id, x.name])), at.group, k => { at.group = k; load(); })));
    fill("r-bar", kids);
  }

  /* ---------- the table ---------- */
  const face = (r, mood) => r.bot ? h("span", "guy guy--bot", AR.botFace(r.bot, mood === "sad" ? "sad" : "")) : AR.guy(r, mood), who = r => r.me ? "You" : r.name || "Somebody", small = r => [r.bot ? "House bot" : "", r.extra].filter(Boolean).join(". ");
  const open = (r, cls) => { const n = r.bot ? btn("", cls, () => meet(r)) : h("div", cls); if (r.bot) n.setAttribute("aria-label", EX.ord(r.rank) + ", " + r.name + ", house bot, " + r.points + " " + unit(r.points, game()) + (r.extra ? ", " + r.extra : "") + ". See more"); return n; };
  /* the small print of your own row, when it comes from this device: "3 tries". Read from what you played today */
  const how = () => { const d = at.span === "day" && me && me.today && me.today[at.game] && me.today[at.game][at.league]; if (!d) return ""; const g = at.game; return g === "mystery" ? (d.won === false ? "Missed it" : d.tries ? some(d.tries, "try", "tries") : "") : g === "wrongguy" ? (d.right || 0) + " of 5" : g === "grid" ? (d.boxes || 0) + " of 9" : g === "higher" ? (d.run || 0) + " in a row" : g === "path" ? (d.right || 0) + " of 3" : g === "huddle" ? (d.groups || 0) + " of 4" : g === "five" ? "Grade " + (d.grade || d.points || 0) : ""; };
  /* What this device knows about you, counted by the day. The kit answers with the total for every span, and a total does not belong on today's board */
  function here(){
    const s = data.pocket && AR.store.get("pocket"), g = at.game, day = AR.day(), mon = new Date(Date.parse(day + "T12:00:00Z") - ((new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10); if (!s || at.span === "all") return data.me;
    const on = d => at.span === "day" ? d === day : d >= mon, when = x => on(AR.day(Date.parse(x.at))), days = Object.entries(s.days || {}).filter(([d]) => on(d)).map(x => x[1]), won = (s.slips || []).filter(x => x.status === "won" && when(x)), hits = (s.turns || []).filter(x => x.result === "hit" && when(x)), sum = (list, f) => list.reduce((n, x) => n + (f(x) || 0), 0), me_ = (points, extra) => points > 0 ? {rank:null, points, extra:extra || ""} : null;
    if (g === "xp") return me_(sum(days, l => { const all = Object.values(l).flatMap(x => Object.values(x)); return all.length ? 10 + sum(all, x => x.xp) : 0; }) + 40 * won.length + 15 * hits.length, AR.level(s.xp).name);
    if (g === "slips") return at.span === "week" ? data.me : me_(sum(won, x => x.paid), some(won.length, "slip hit", "slips hit"));
    if (g === "streak") return at.span === "day" ? data.me : me_(Math.max(0, ...hits.map(x => x.run)), s.streak.run ? "On " + s.streak.run + " now" : "");
    const got = days.map(l => (l[g] || {})[at.league]).filter(Boolean); return me_(sum(got, x => x.points), at.span === "day" ? "" : some(got.length, "day", "days"));
  }
  function rows(){                                                       /* who is in the table: the server's rows, or the bots and you */
    const real = (data.rows || []).filter(r => !r.me), mine = (data.rows || []).find(r => r.me); if (data.me && !data.me.extra) data.me.extra = how(); if (real.length) return {list:data.rows, bots:false, of:data.of || data.rows.length};
    const you = data.me || mine, list = AR.bots(at.game, at.league, at.span); if (you && (you.points > 0 || mine)) list.push({id:"me", me:true, name:"You", avatar:(mine && mine.avatar) || (me && me.me && me.me.avatar) || null, points:you.points, extra:you.extra || ""});
    list.sort((a, b) => b.points - a.points || (a.me ? -1 : b.me ? 1 : 0)); return {list:AR.placed(list), bots:true, of:list.length};
  }
  function podium(top){
    const g = game(), spot = [[50, 34], [19.300, 48.200], [80.700, 55.500]], box = h("div", "rk-pod", STK.podium([]));
    top.forEach((r, i) => { const f = h("span", "rk-pod__f rk-pod__f--" + (i + 1), !i && !r.bot && !r.avatar ? h("span", "guy", STK.guy("happy", r.id || r.name, "crown")) : face(r, ["happy", "smug", "hope"][i]), i || (!r.bot && !r.avatar) ? null : h("span", "rk-pod__c", STK.crown())); f.style.left = spot[i][0] + "%"; f.style.top = spot[i][1] + "%"; f.style.setProperty("--i", 2 - i); box.append(f); });
    if (!top.length) box.classList.add("is-empty");
    const names = h("ol", "rk-names"); [1, 0, 2].forEach(i => { const r = top[i]; const li = h("li", "rk-name rk-name--" + (i + 1)); li.style.order = [1, 0, 2][i]; if (r){ const n = open(r, "rk-name__b" + (r.me ? " is-me" : "")), v = el("b", "n rk-name__v", AR.num(r.points)); n.append(AR.big("rk-name__n", who(r)), v, el("small", null, r.extra || unit(r.points, g)), r.bot ? el("span", "rk-tag", "House bot") : ""); if (r.me) n.dataset.me = "1"; li.append(n); AR.roll(v, 0, r.points, x => AR.num(Math.round(x))); } names.append(li); });
    [...names.children].sort((a, b) => a.className < b.className ? -1 : 1).forEach(n => names.append(n)); return h("div", "rk-top3", box, top.length ? names : null);
  }
  const row = (r, i, last) => { const n = open(r, "rw" + (r.me ? " is-me" : "") + (r.asleep ? " is-asleep" : "")); n.append(el("span", "rw__k", String(r.rank)), face(r, last ? "sad" : i < 3 ? "smug" : "happy"), h("span", "rk-who", el("b", null, who(r)), small(r) ? el("small", null, small(r)) : null), el("b", "rw__v", r.asleep ? "Zzz" : AR.num(r.points))); if (r.me) n.dataset.me = "1"; const li = h("li", null, n); li.style.setProperty("--i", i); return li; };
  function table(){
    const g = game(), t = rows(), up = t.list.filter(r => r.points > 0).slice(0, 3), left = t.list.filter(r => !up.includes(r)), box = $("r-table"), mine = t.list.find(r => r.me) || null, my = data.me || mine, kids = [];
    kids.push(h("div", "rk-head", el("h2", null, g.name), h("p", null, g[at.span] || WHAT[at.span], t.bots ? null : ". ", t.bots ? null : el("b", null, data.group ? data.group.name : some(t.of, "player", "players")))));
    kids.push(podium(up)); if (!up.length) kids.push(h("div", "rk-free", el("h2", null, "The podium is empty"), el("p", null, "Nobody has scored yet. First one up takes it all."), play("Take it")));
    if (left.length) kids.push(h("ol", "rowz rise rk-rows", ...left.map((r, i) => row(r, i, i === left.length - 1 && left.length > 2))));
    if (my && !mine && my.rank) kids.push(h("p", "rk-dots", "· · ·"), h("ol", "rowz", row({id:"me", me:true, name:"You", points:my.points, extra:my.extra, rank:my.rank, avatar:me && me.me ? me.me.avatar : null}, 0)));
    const wait = data.waiting || []; if (wait.length){ const names = wait.map(w => AR.first(w.name)); kids.push(h("section", "pan rk-wait", h("div", "rk-wait__h", h("span", "guys", ...wait.slice(0, 5).map(w => AR.guy(w, "sleep"))), h("div", null, el("h3", null, wait.length + (wait.length === 1 ? " has" : " have") + " not played yet"), el("p", null, AR.names(names, 4)))), AR.shareBtn("Poke them", "btn is-go btn--wide", {text:AR.names(names, 5) + ": you have not played " + g.name + (at.span === "day" ? " today" : " this week") + "." + (t.list[0] && !t.list[0].me ? " " + AR.first(t.list[0].name) + " is winning and will not stop talking about it." : " I am winning. Obviously."), url:location.origin + g.path}))); }
    if (t.bots) kids.push(h("section", "pan rk-bots", h("div", "rk-bots__f", ...AR.bot.all.map(b => AR.botFace(b.k))), el("h3", null, "These five are house bots"), el("p", null, at.group ? "Nobody in your group is on this board yet, so the bots keep the seats warm." : "They play every game, every day. Your friends show up here the moment they join."), AR.shareBtn("Bring a friend", "btn is-go btn--wide", {text:"I am playing Exile. Free sports games, no money. Come and beat me.", url:location.origin + "/games"})));
    box.setAttribute("aria-busy", "false"); fill(box, kids); pin(mine, my, t);
  }
  /* the button that gets you on the board: play, or sign up first when the ranking of everybody needs a login */
  const play = word => { const g = game(); if (AR.arcadeUp() && !inn) return btn(word || "Get on the board", "btn is-go btn--small", () => AR.login({fresh:true, title:"Get on the board", text:"Sign up free. Every game you play counts from then on.", name:async n => { await AR.arcade("name", {name:n}).catch(() => {}); }})); const a = h("a", "btn is-go btn--small", word || "Play " + (g.k === "xp" ? "now" : g.name)); a.href = g.path; return a; };
  /* Your row, stuck to the bottom of the screen while the real one is out of sight. Not on the board yet? Then it says how to get there */
  function pin(mine, my, t){
    const n = $("r-pin"); if (eye){ eye.disconnect(); eye = null; } document.body.classList.toggle("has-pin", true);
    if (!mine && !(my && my.rank)){ fill(n, h("div", "rk-pin__in", h("span", "guy", STK.guy("hope", "you", "cap")), h("span", "rk-who", el("b", null, "You are not here"), el("small", null, "Yet.")), play(AR.arcadeUp() && !inn ? "Sign up" : "Play it"))); n.classList.add("is-up"); return; }
    const r = mine || {me:true, rank:my.rank, points:my.points, extra:my.extra, avatar:me && me.me ? me.me.avatar : null}, over = t.list.filter(x => x.points > r.points).pop(), g = game(); fill(n, h("div", "rk-pin__in is-me", el("span", "rw__k", String(r.rank)), face(Object.assign({id:"me", name:"You"}, r), "happy"), h("span", "rk-who", el("b", null, "You"), el("small", null, over ? (over.points - r.points === 1 ? "1 more" : AR.num(over.points - r.points) + " more") + " catches " + (over.name || "the next one") : "Nobody is ahead of you")), h("span", "rk-pin__v", el("b", "rw__v", AR.num(r.points)), el("small", null, unit(r.points, g)))));
    const step = mine && t.list.filter(x => x.points > 0).indexOf(mine), real = $("r-table").querySelector(step >= 0 && step < 3 ? ".rk-pod" : "[data-me]");      /* on the podium the face up there is enough */ if (!real || !window.IntersectionObserver){ n.classList.add("is-up"); return; }
    eye = new IntersectionObserver(e => { n.classList.toggle("is-up", !e[e.length - 1].isIntersecting); }, {rootMargin:"-70px 0px -96px 0px", threshold:.6}); eye.observe(real);
  }
  /* a bot, up close */
  function meet(r){
    const b = AR.bot(r.bot), day = AR.day(), list = GAMES.filter(g => g.two).map(g => { const x = AR.bots(g.k, at.league, "day", day).find(z => z.bot === r.bot); return h("li", null, h("span", "rk-meet__s", AR.sticker(g.k)), el("b", null, x.asleep ? "Zzz" : x.extra), g.name); });
    AR.sheet(b.name, h("div", "kart rk-meet rk-meet--" + b.k, h("span", "rk-meet__f", AR.botFace(b.k)), el("span", "rk-meet__q", AR.botSay(b.k, day + at.game))), h("p", "tags", h("span", "tag2 tag2--ice", "House bot"), h("span", "tag2", b.what)), el("p", "sub", b.text), h("h3", null, "Today, " + at.league.toUpperCase()), h("ul", "facts rk-meet__l", ...list), h("p", "sub", el("b", null, "Not a real person. "), "We made " + b.name + " up so nobody has to play alone."), btn("I can beat that", "btn btn--wide is-go", () => AR.shut()));
  }

  /* ---------- your level, and all ten of them ---------- */
  function side(){
    const xp = me ? me.xp : 0, l = AR.level(xp), to = l.next ? (xp - l.at) / (l.next - l.at) : 1, m = h("span", "meter", el("i")); m.style.setProperty("--v", Math.max(2, to * 100) + "%");
    const steps = AR.LEVELS.map(([name, need], i) => { const got = xp >= need, li = h("li", "rk-lvl" + (i + 1 === l.n ? " is-now" : "") + (got ? "" : " is-off"), STK.level(i + 1), el("b", null, name), el("small", null, i ? AR.num(need) + " xp" : "Start")); if (i + 1 === l.n) li.setAttribute("aria-current", "step"); return li; });
    fill("r-side", h("section", "pan rk-level", h("div", "rk-level__h", STK.level(l.n), h("div", null, el("small", null, "Level " + l.n), el("h2", null, l.name), m, el("p")))), h("section", "rk-lvls", h("div", "hd", el("h2", null, "All ten levels"), btn("How points work", "", points)), h("ol", "rail rk-ladder", ...steps)));
    const p = $("r-side").querySelector(".rk-level p"); p.replaceChildren(el("b", "n", AR.num(xp) + " xp"), el("span", null, l.next ? AR.num(l.next - xp) + " more to " + AR.LEVELS[l.n][0] : "Nothing above this. You are done."));
    const now = $("r-side").querySelector(".is-now"), rail = $("r-side").querySelector(".rk-ladder"); if (now && rail.scrollWidth > rail.clientWidth) rail.scrollLeft = now.offsetLeft - 20;
  }
  function points(){
    const L = [["knockout", "Survive a knockout round", 100], ["knockout", "Win the whole knockout", 500], ["mystery", "Name the mystery player. Fewer tries, more xp", "20 to 55"], ["wrongguy", "Every right card on Wrong Guy", 10], ["grid", "Every box in the Grid", 10], ["higher", "Every right answer in Higher. 100 a day at most", 5], ["path", "Every player in Career path", 15], ["huddle", "Every group in Huddle", 10], ["five", "Play the 15 coin five", 30], ["slips", "A slip that hits", 40], ["streak", "Every hit on the streak", 15]];
    AR.sheet("How points work", el("p", "sub", "Every game has its own points and its own table. On top of that everything you do gives xp. Xp moves you up a level, and it never goes away."), h("ul", "rk-pts", h("li", "is-first", STK.flame(7), el("span", null, "First game of the day"), el("b", "n", "+10")), ...L.map(([k, t, n]) => h("li", null, AR.sticker(k), el("span", null, t), el("b", "n", "+" + n)))), btn("Got it", "btn btn--wide is-go", () => AR.shut()));
  }

  /* ---------- asking ---------- */
  async function load(quiet){
    const mine = ++turn, g = game(); remember(); asked = Date.now(); const box = $("r-table"); if (!quiet){ box.setAttribute("aria-busy", "true"); box.classList.add("is-busy"); }
    try { const d = await AR.arcade("ranks", Object.assign({game:at.game, span:at.span}, g.two ? {league:at.league} : {}, at.group ? {group:at.group} : {})); if (mine !== turn) return; const same = quiet && data && JSON.stringify([d.rows, d.me, d.waiting]) === JSON.stringify([data.rows, data.me, data.waiting]); data = d; if (d.pocket) d.me = here(); if (!same) table(); }
    catch (e) { if (mine !== turn || quiet) return; $("r-pin").classList.remove("is-up"); box.setAttribute("aria-busy", "false"); fill(box, h("div", "pan none", STK.empty("oops"), el("h2", null, "The scoreboard is out"), el("p", null, e.message), h("div", "actions", btn("Try again", "btn is-go", () => load())))); }
    finally { if (mine === turn) box.classList.remove("is-busy"); }
  }
  (async () => {
    fill("r-art", STK.game("ranks")); games(); bar(); side(); inn = !!(await EX.token().catch(() => null));
    const meNow = AR.arcade("me").then(m => { me = m; if (at.group && !(m.groups || []).some(x => x.id === at.group)){ at.group = ""; load(); } bar(); side(); }).catch(() => {}); await Promise.all([load(), meNow]); if (data) table();
  })();
  setInterval(() => { if (!document.hidden && !AR.open() && Date.now() - asked > 60e3 && AR.arcadeUp()) load(true); }, 5000);
})();
