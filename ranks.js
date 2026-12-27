/* The ranks: who is the best at every game, today, this week and ever, in one group or in the whole app. Friends come first.
   The games are a rail of stickers on top, then the chase (your place, how far you moved, who is right in front of you and the one game that gets
   you past them), then the podium, then the rows.
   Nobody plays alone: while there are fewer than four people on a board, the five house bots (bots.js) sit in the empty seats, and it says so.
   The address remembers what you look at: /ranks?game=grid&league=nba&span=week&group=<id, or all>. */
(function(){
  "use strict";
  const {h, btn, ico, fill} = AR, {$, el} = EX, G = k => AR.GAMES.find(g => g.k === k) || {};
  const GAMES = [
    {k:"xp", name:"All games", unit:"xp", path:"/games", day:"Xp won today", week:"Xp won this week", all:"Every xp ever won"}, {k:"slips", unit:"coins", day:"Coins won today", week:"Coins in the bank right now", all:"The most coins they ever had"}, {k:"streak", unit:"in a row", day:"Runs that are alive right now", week:"The best run this week", all:"The best run ever"},
    {k:"mystery", unit:"points", two:true, name:"Mystery"}, {k:"wrongguy", unit:"points", two:true}, {k:"grid", unit:"points", two:true}, {k:"higher", unit:"points", two:true},
    {k:"path", unit:"points", two:true}, {k:"huddle", unit:"points", two:true}, {k:"five", unit:"points", two:true}, {k:"perfect", unit:"points", two:true}, {k:"blind", unit:"points", two:true},
  ].map(g => Object.assign({name:G(g.k).name, path:G(g.k).path}, g)), SPANS = [["day", "Today"], ["week", "This week"], ["all", "All time"]], WHAT = {day:"Points from today", week:"Points this week, every day counts", all:"Every point ever scored"};
  const q = EX.q, one = (v, list, d) => list.includes(v) ? v : d;
  const at = {game:one(q.get("game"), GAMES.map(g => g.k), "xp"), span:one(q.get("span"), SPANS.map(s => s[0]), "day"), league:AR.league(), group:""}, want = q.get("group");
  let me = null, data = null, turn = 0, inn = false, asked = 0;
  const game = () => GAMES.find(g => g.k === at.game), some = (n, a, b) => AR.num(n) + " " + (n === 1 ? a : b);
  const unit = (n, g) => g.unit === "points" ? (n === 1 ? "point" : "points") : g.unit === "coins" ? (n === 1 ? "coin" : "coins") : g.unit;
  const remember = () => { const u = new URL(location.href); u.search = ""; u.searchParams.set("game", at.game); if (game().two) u.searchParams.set("league", at.league); u.searchParams.set("span", at.span); if (at.group || (me && (me.groups || []).length)) u.searchParams.set("group", at.group || "all"); try { history.replaceState(null, "", u); } catch (_) {} };

  /* ---------- the switches ---------- */
  function games(){
    fill("r-games", GAMES.map(g => { const b = btn("", "rk-game rk-game--" + g.k, () => { if (at.game === g.k) return; at.game = g.k; AR.buzz(8); $("r-games").querySelectorAll(".rk-game").forEach(x => x.setAttribute("aria-pressed", String(x === b))); b.scrollIntoView({inline:"center", block:"nearest", behavior:AR.CALM.matches ? "auto" : "smooth"}); bar(); load(); }); b.append(h("span", "rk-game__s", g.k === "xp" ? STK.trophy() : AR.sticker(g.k)), el("b", null, g.name)); b.setAttribute("aria-pressed", String(g.k === at.game)); return b; }));
    const on = $("r-games").querySelector('[aria-pressed="true"]'), rail = $("r-games"); if (on) rail.scrollLeft = on.offsetLeft - rail.clientWidth / 2 + on.offsetWidth / 2;
  }
  const seg = (label, list, cur, fn) => { const n = h("div", "seg"); n.setAttribute("role", "group"); n.setAttribute("aria-label", label); list.forEach(([k, t, art]) => { const b = btn(t, "", () => { if (b.getAttribute("aria-pressed") === "true") return; n.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); AR.buzz(8); fn(k); }); b.setAttribute("aria-pressed", String(k === cur)); if (art) b.prepend(art); n.append(b); }); return n; };
  function bar(){
    const g = game(), groups = me && me.groups || [], kids = [h("div", "rk-span", seg("When", SPANS, at.span, k => { at.span = k; load(); }))];
    if (g.two) kids.push(h("div", "rk-league", AR.leagues(at.league, k => { at.league = k; load(); })));
    if (groups.length) kids.push(h("div", "rail rk-group", seg("Who", groups.map(x => [x.id, x.name, CREST.svg(x.id)]).concat([["", "Everybody"]]), at.group, k => { at.group = k; load(); })));
    fill("r-bar", kids);
  }

  /* ---------- the table ---------- */
  const face = (r, mood) => r.bot ? h("span", "guy guy--bot", AR.botFace(r.bot, mood === "sad" ? "sad" : "")) : AR.guy(r, mood), who = r => r.me ? "You" : r.name || "Somebody", small = r => r.extra || "";
  const open = (r, cls) => r.bot ? btn("", cls, () => meet(r)) : h("div", cls);
  /* the small print of your own row, when it comes from this device: "3 tries". Read from what you played today */
  const how = () => { const x = at.span === "day" && me && me.more && me.more[at.game] && me.more[at.game][at.league]; if (x) return AR.said(at.game, at.league, x.detail); const d = at.span === "day" && me && me.today && me.today[at.game] && me.today[at.game][at.league]; if (!d) return ""; const g = at.game; return g === "mystery" ? (d.won === false ? "Missed it" : d.tries ? some(d.tries, "try", "tries") : "") : g === "wrongguy" ? (d.right || 0) + " of 5" : g === "grid" ? (d.boxes || 0) + " of 9" : g === "higher" ? (d.run || 0) + " in a row" : g === "path" ? (d.right || 0) + " of 3" : g === "huddle" ? (d.groups || 0) + " of 4" : g === "five" ? "Grade " + (d.grade || d.points || 0) : ""; };
  /* What this device knows about you, counted by the day. The kit answers with the total for every span, and a total does not belong on today's board */
  const plus = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10), dow = d => new Date(d + "T12:00:00Z").getUTCDay();
  function here(day){
    const s = data.pocket && AR.store.get("pocket"), g = at.game, mon = plus(day, -((dow(day) + 6) % 7)); if (!s || at.span === "all") return data.me;
    const on = d => at.span === "day" ? d === day : d >= mon && d <= day, when = x => on(AR.day(Date.parse(x.at))), days = Object.entries(s.days || {}).filter(([d]) => on(d)).map(x => x[1]), won = (s.slips || []).filter(x => x.status === "won" && when(x)), hits = (s.turns || []).filter(x => x.result === "hit" && when(x)), sum = (list, f) => list.reduce((n, x) => n + (f(x) || 0), 0), me_ = (points, extra) => points > 0 ? {rank:null, points, extra:extra || ""} : null;
    if (g === "xp") return me_(sum(days, l => { const all = Object.values(l).flatMap(x => Object.values(x)); return all.length ? 10 + sum(all, x => x.xp) : 0; }) + 40 * won.length + 15 * hits.length, AR.level(s.xp).name);
    if (g === "slips") return at.span === "week" ? data.me : me_(sum(won, x => x.paid), some(won.length, "slip hit", "slips hit"));
    if (g === "streak") return at.span === "day" ? data.me : me_(Math.max(0, ...hits.map(x => x.run)), s.streak.run ? "On " + s.streak.run + " now" : "");
    const got = days.map(l => (l[g] || {})[at.league]).filter(Boolean); return me_(sum(got, x => x.points), at.span === "day" ? "" : some(got.length, "day", "days"));
  }
  function rows(){                                                       /* who is in the table: the server's rows, or the bots and you */
    const real = (data.rows || []).filter(r => !r.me), mine = (data.rows || []).find(r => r.me); if (data.me && !data.me.extra) data.me.extra = how(); if (real.length > (at.group ? 0 : 2)) return {list:data.rows, bots:false, of:data.of || data.rows.length};
    const you = data.me || mine, list = AR.bots(at.game, at.league, at.span).concat(real.map(r => Object.assign({}, r))); if (you && (you.points > 0 || mine)) list.push({id:"me", me:true, name:"You", avatar:(mine && mine.avatar) || (me && me.me && me.me.avatar) || null, points:you.points, extra:you.extra || ""});
    list.sort((a, b) => b.points - a.points || (a.me ? -1 : b.me ? 1 : 0)); return {list:AR.placed(list), bots:true, of:list.length, real:real.length};
  }
  /* When this board starts again: at 4 in the morning in New York, the week on Monday, the coins two hours later */
  function ends(){ const late = at.game === "slips" ? 72e5 : 0, day = AR.day(AR.now() - late); if (at.span === "all" || (at.span === "day" && at.game === "streak")) return ""; let t = Date.parse(AR.nextDay()) + late; if (day !== AR.day()) t -= 864e5; if (at.span === "week") t += ((8 - dow(day)) % 7 || 7) * 864e5 - 864e5; return new Date(t).toISOString(); }
  /* How many places you moved. Without a login yesterday's board can be worked out, otherwise it is the last day this device looked at it */
  function moved(rank){
    const all = AR.store.get("rank_was") || {}, key = [at.game, game().two ? at.league : "", at.span, at.group].join(), day = AR.day(), yes = plus(day, -1), o = all[key], n = !o ? {d:day, r:rank} : o.d === day ? Object.assign(o, {r:rank}) : {d:day, r:rank, p:[o.d, o.r]}; delete all[key]; all[key] = n; Object.keys(all).slice(0, -40).forEach(k => delete all[k]); AR.store.set("rank_was", all); let p = n.p;
    if (data.pocket && at.span !== "all" && at.game !== "streak" && at.game !== "slips"){ const y = here(yes); p = y ? [yes, 1 + AR.bots(at.game, at.league, at.span, yes).filter(b => b.points > y.points).length] : null; }
    if (!p) return null; const by = p[1] - rank, ago = Math.round((Date.parse(day) - Date.parse(p[0])) / 864e5); return h("span", "rk-move" + (by > 0 ? " is-up" : by < 0 ? " is-down" : ""), by ? ico(by > 0 ? "up" : "down") : null, h("span", null, by ? el("b", "n", String(Math.abs(by))) : "Same spot", " since " + (ago === 1 ? "yesterday" : ago < 7 ? new Intl.DateTimeFormat("en-US", {weekday:"long", timeZone:"UTC"}).format(new Date(p[0] + "T12:00:00Z")) : "last time")));
  }
  /* What it takes to win n points more: one game, the easiest one that is enough, and nothing you already played today */
  const MOST = {five:30, huddle:40, path:45, perfect:50, blind:50, wrongguy:50, mystery:55, grid:90, higher:100};
  function takes(n, r, over){
    const k = at.game, g = game(), done = Object.assign({}, me && me.more, me && me.played), open = Object.keys(MOST).flatMap(x => ["nfl", "nba"].filter(l => !(done[x] && l in done[x])).map(l => [x, l])), go = (x, l, text) => ({text, path:(G(x).path || "/games") + (l ? "?league=" + l : ""), word:"Play " + G(x).name}), other = text => open.length ? go(open[0][0], open[0][1], text) : go("slips", "", text);
    if (k === "xp"){ const x = open.find(x => MOST[x[0]] >= n); return x ? go(x[0], x[1], "A good " + G(x[0]).name + " gets you there.") : open.length ? go(open[open.length - 1][0], open[open.length - 1][1], n > 600 ? "Long way up. Start now." : "That is about " + Math.max(2, Math.ceil(n / 50)) + " good games.") : go("slips", "", "Every daily game is done. A slip that hits gives 40."); }
    if (k === "streak") return Object.assign(go("streak", "", n === 1 ? "One more hit does it." : n + " more hits in a row."), {word:"Make a pick"});
    if (k === "slips"){ const c = (me && me.coins) || 0, s = at.span !== "all" && [[2, 3], [3, 6], [4, 10], [5, 20], [6, 40]].map(([p, x]) => [p, Math.max(10, Math.ceil(n / (at.span === "week" ? x - 1 : x) / 10) * 10)]).find(x => x[1] <= Math.min(500, c)); return Object.assign(go("slips", "", s ? s[0] + " right picks with " + s[1] + " coins on them." : at.span === "all" ? "Get your bank over " + AR.num(over.points) + "." : "Time for a big slip."), {word:"Make a slip"}); }
    if (k === "higher" && at.span === "day") return go(k, at.league, "Get " + Math.ceil((r.points + n) / 10) + " in a row."); if (!(done[k] && at.league in done[k])) return go(k, at.league, "Today's " + g.name + " is still open."); return other(at.span === "day" ? "Too late for today. Revenge is tomorrow." : "Your next chance is tomorrow.");
  }
  function chase(r, t){
    const g = game(), out = AR.arcadeUp() && !inn; if (!r) return h("section", "pan rk-chase is-out", h("span", "rk-chase__f", h("span", "guy", STK.guy("hope", "you", "cap"))), h("div", "rk-chase__t", el("h2", null, "You are not here. Yet."), el("p", null, out ? "Sign up free. Every daily game then counts." : "One game puts you on the board.")), play(out ? "Sign up" : ""));
    const L = t.list, over = L.filter(x => x.points > r.points).pop(), next = L.find(x => !x.me && x.points <= r.points), n = over ? over.points - r.points + 1 : 0, w = over && takes(n, r, over), un = x => AR.num(x) + " " + unit(x, g), when = {day:"today", week:"this week", all:"of all time"}[at.span], a = over ? h("a", "btn is-go", w.word) : null; if (a) a.href = w.path;
    return h("section", "pan rk-chase" + (over ? "" : " is-first"), h("div", "rk-chase__k", el("b", null, EX.ord(r.rank)), el("small", null, "of " + AR.num(t.of))), h("div", "rk-chase__t", el("h2", null, over ? (g.unit === "in a row" ? n + " more passes " : un(n) + " to pass ") + (over.name || "the next one") : "Nobody is ahead of you"), el("p", null, over ? w.text : next && next.points ? (next.name || "Second place") + " is " + (r.points - next.points ? un(r.points - next.points) + " behind." : "level with you.") : "Enjoy the view."), moved(r.rank)), over ? h("span", "rk-chase__f", face(over, "smug")) : h("span", "rk-chase__f", STK.trophy()),
      a || AR.shareBtn("Rub it in", "btn is-go", {text:"I am first " + (at.span === "all" ? "" : when + " ") + "on Exile. " + g.name + ", " + un(r.points) + ". Come and get me.", url:location.origin + g.path, poster:{over:g.name + ", " + when, title:"First place", sub:un(r.points) + ". Come and get me.", sticker:STK.trophy(), tone:"gold"}}));
  }
  function podium(top){
    const g = game(), spot = [[50, 34], [19.300, 48.200], [80.700, 55.500]], box = h("div", "rk-pod", STK.podium([]));
    top.forEach((r, i) => { const f = h("span", "rk-pod__f rk-pod__f--" + (i + 1), !i && !r.bot && !r.avatar ? h("span", "guy", STK.guy("happy", r.id || r.name, "crown")) : face(r, ["happy", "smug", "hope"][i]), i || (!r.bot && !r.avatar) ? null : h("span", "rk-pod__c", STK.crown())); f.style.left = spot[i][0] + "%"; f.style.top = spot[i][1] + "%"; f.style.setProperty("--i", 2 - i); box.append(f); });
    if (!top.length) box.classList.add("is-empty");
    const names = h("ol", "rk-names"); [1, 0, 2].forEach(i => { const r = top[i]; const li = h("li", "rk-name rk-name--" + (i + 1)); li.style.order = [1, 0, 2][i]; if (r){ const n = open(r, "rk-name__b" + (r.me ? " is-me" : "")), v = el("b", "n rk-name__v", AR.num(r.points)); n.append(AR.big("rk-name__n", who(r)), v, el("small", null, r.extra || unit(r.points, g)), r.bot ? el("span", "rk-tag", "House bot") : ""); if (r.me) n.dataset.me = "1"; li.append(n); AR.roll(v, 0, r.points, x => AR.num(Math.round(x))); } names.append(li); });
    [...names.children].sort((a, b) => a.className < b.className ? -1 : 1).forEach(n => names.append(n)); return h("div", "rk-top3", box, top.length ? names : null);
  }
  const row = (r, i, last) => { const n = open(r, "rw" + (r.me ? " is-me" : "") + (r.asleep ? " is-asleep" : "")); n.append(el("span", "rw__k", String(r.rank)), face(r, last ? "sad" : i < 3 ? "smug" : "happy"), h("span", "rk-who", h("b", null, who(r), r.bot ? el("i", "rk-bot", "Bot") : null), small(r) ? el("small", null, small(r)) : null), el("b", "rw__v", r.asleep ? "Zzz" : AR.num(r.points))); if (r.me) n.dataset.me = "1"; const li = h("li", null, n); li.style.setProperty("--i", i); return li; };
  function table(){
    const g = game(), t = rows(), up = t.list.filter(r => r.points > 0).slice(0, 3), left = t.list.filter(r => !up.includes(r)), box = $("r-table"), mine = t.list.find(r => r.me) || null, my = data.me || mine, kids = [];
    kids.push(h("div", "rk-head", el("h2", null, g.name), h("p", null, g[at.span] || WHAT[at.span], t.bots || t.of < 9 ? null : ". ", t.bots || t.of < 9 ? null : el("b", null, some(t.of, "player", "players")), ends() ? h("span", null, "Ends in ", AR.count(el("b", "n"), ends(), () => load())) : null)));
    const r = mine || (my && my.rank ? {me:true, rank:my.rank, points:my.points, extra:my.extra, avatar:me && me.me ? me.me.avatar : null} : null), run = chase(r, t); kids.unshift(run); kids.push(podium(up)); if (!up.length) kids.push(h("div", "rk-free", el("h2", null, "The podium is empty"), el("p", null, "Nobody has scored yet. First one up takes it all.")));
    if (left.length) kids.push(h("ol", "rowz rise rk-rows", ...left.map((r, i) => row(r, i, i === left.length - 1 && left.length > 2))));
    if (my && !mine && my.rank) kids.push(h("p", "rk-dots", "· · ·"), h("ol", "rowz", row({id:"me", me:true, name:"You", points:my.points, extra:my.extra, rank:my.rank, avatar:me && me.me ? me.me.avatar : null}, 0)));
    const wait = data.waiting || []; if (wait.length){ const names = wait.map(w => AR.first(w.name)); kids.push(h("section", "pan rk-wait", h("div", "rk-wait__h", h("span", "guys", ...wait.slice(0, 5).map(w => AR.guy(w, "sleep"))), h("div", null, el("h3", null, wait.length + (wait.length === 1 ? " has" : " have") + " not played yet"), el("p", null, AR.names(names, 4)))), AR.shareBtn("Poke them", "btn is-go btn--wide", {text:AR.names(names, 5) + ": you have not played " + g.name + (at.span === "day" ? " today" : " this week") + "." + (t.list[0] && !t.list[0].me ? " " + AR.first(t.list[0].name) + " is winning and will not stop talking about it." : " I am winning. Obviously."), url:location.origin + g.path}))); }
    if (t.bots) kids.push(h("section", "pan rk-bots", h("div", "rk-bots__f", ...AR.bot.all.map(b => AR.botFace(b.k))), el("h3", null, "These five are house bots"), el("p", null, at.group ? "Nobody in your group is on this board yet, so the bots keep the seats warm." : AR.arcadeUp() ? "They only keep the seats warm. Every friend who plays takes one back." : "They play every game, every day. Beat all five, then tell somebody."), AR.shareBtn(AR.arcadeUp() ? "Bring a friend" : "Dare a friend", "btn btn--wide", {text:r ? "I have " + AR.num(r.points) + " " + unit(r.points, g) + " on Exile" + (at.span === "day" ? " today" : at.span === "week" ? " this week" : "") + ". Beat that." : "Free sports games, no money. Come and beat me.", url:location.origin + g.path})));
    box.setAttribute("aria-busy", "false"); fill(box, kids);
  }
  /* the button that gets you on the board: play, or sign up first when the ranking of everybody needs a login */
  const play = word => { const g = game(), first = ["mystery", "wrongguy", "path", "huddle", "grid", "five"].find(k => !(me && me.played && me.played[k])) || "higher"; if (AR.arcadeUp() && !inn) return btn(word || "Get on the board", "btn is-go", () => AR.login({fresh:true, title:"Get on the board", text:"Sign up free. Every daily game counts from then on.", name:async n => { await AR.arcade("name", {name:n}).catch(() => {}); }})); const a = h("a", "btn is-go", word || "Play " + (g.k === "xp" ? G(first).name : g.name)); a.href = g.k === "xp" ? G(first).path : g.path; return a; };
  /* a bot, up close */
  function meet(r){
    const b = AR.bot(r.bot), day = AR.day(), list = GAMES.filter(g => g.two).map(g => { const x = AR.bots(g.k, at.league, "day", day).find(z => z.bot === r.bot); return h("li", null, h("span", "rk-meet__s", AR.sticker(g.k)), el("b", null, x.asleep ? "Zzz" : x.extra), g.name); });
    AR.sheet(b.name, h("div", "kart rk-meet rk-meet--" + b.k, h("span", "rk-meet__f", AR.botFace(b.k)), el("span", "rk-meet__q", AR.botSay(b.k, day + at.game))), h("p", "tags", h("span", "tag2 tag2--ice", "House bot"), h("span", "tag2", b.what)), el("p", "sub", b.text), h("h3", null, "Today, " + at.league.toUpperCase()), h("ul", "facts rk-meet__l", ...list), h("p", "sub", el("b", null, "Not a real person. "), "We made " + b.name + " up so nobody has to play alone."), btn("I can beat that", "btn btn--wide is-go", () => AR.shut()));
  }

  /* ---------- your level ---------- */
  function side(){
    const xp = me ? me.xp : 0, l = AR.level(xp), to = l.next ? (xp - l.at) / (l.next - l.at) : 1, m = h("span", "meter", el("i")); m.style.setProperty("--v", Math.max(2, to * 100) + "%");
    const all = h("a", "btn btn--small", "All ten levels"); all.href = "/me";
    fill("r-side", h("section", "pan rk-level", h("div", "rk-level__h", STK.level(l.n), h("div", null, el("small", null, "Level " + l.n), el("h2", null, l.name), m, el("p"))), h("div", "rk-level__f", btn("How points work", "btn btn--small", points), all)));
    const p = $("r-side").querySelector(".rk-level p"); p.replaceChildren(el("b", "n", AR.num(xp) + " xp"), el("span", null, l.next ? AR.num(l.next - xp) + " more to " + AR.LEVELS[l.n][0] : "Nothing above this. You are done."));
  }
  function points(){
    const L = [["knockout", "Survive a knockout round", 100], ["knockout", "Win the whole knockout", 500], ["mystery", "Name the mystery player. Fewer tries, more xp", "20 to 55"], ["wrongguy", "Every right card on Wrong Guy", 10], ["grid", "Every box in the Grid", 10], ["higher", "Every right answer in Higher. 100 a day at most", 5], ["path", "Every player in Career path", 15], ["huddle", "Every group in Huddle", 10], ["five", "Play the 15 coin five", 30], ["perfect", "Every 10 points in Perfect season", 5], ["blind", "Every 10 points in Blind rank", 5], ["slips", "A slip that hits", 40], ["streak", "Every hit on the streak", 15]];
    AR.sheet("How points work", el("p", "sub", "Every game here has its own points and its own table. Daily games, picks and slips also give xp. It moves you up a level and never goes away."), h("ul", "rk-pts", h("li", "is-first", STK.flame(7), el("span", null, "First game of the day"), el("b", "n", "+10")), ...L.map(([k, t, n]) => h("li", null, AR.sticker(k), el("span", null, t), el("b", "n", "+" + n)))), btn("Got it", "btn btn--wide is-go", () => AR.shut()));
  }

  /* ---------- asking ---------- */
  async function load(quiet){
    const mine = ++turn, g = game(); remember(); asked = Date.now(); const box = $("r-table"); if (!quiet){ box.setAttribute("aria-busy", "true"); box.classList.add("is-busy"); }
    try { const d = await AR.arcade("ranks", Object.assign({game:at.game, span:at.span}, g.two ? {league:at.league} : {}, at.group ? {group:at.group} : {})); if (mine !== turn) return; const same = quiet && data && JSON.stringify([d.rows, d.me, d.waiting]) === JSON.stringify([data.rows, data.me, data.waiting]); data = d; if (d.pocket) d.me = here(AR.day()); if (!same) table(); }
    catch (e) { if (mine !== turn || quiet) return; box.setAttribute("aria-busy", "false"); fill(box, h("div", "pan none", STK.empty("oops"), el("h2", null, "The scoreboard is out"), el("p", null, String(e.message).replace(/^Could not reach the server\. /, "")), h("div", "actions", btn("Try again", "btn is-go", () => load())))); }
    finally { if (mine === turn) box.classList.remove("is-busy"); }
  }
  (async () => {
    fill("r-art", STK.game("ranks")); games(); bar(); side(); inn = !!(await EX.token().catch(() => null)); if (inn && AR.arcadeUp() && want !== "all") at.group = want || AR.store.get("ko_group") || "";      /* friends before strangers: the group you were in last */
    const meNow = AR.arcade("me").then(m => { me = m; const L = (m.groups || []).map(x => x.id), g = L.includes(at.group) || want === "all" ? at.group : ((m.groups || []).find(x => x.players > 1) || {}).id || ""; if (g !== at.group){ at.group = g; load(); } bar(); side(); }).catch(() => {}); await Promise.all([load(), meNow]); if (data) table();
  })();
  setInterval(() => { if (!document.hidden && !AR.open() && Date.now() - asked > 60e3 && AR.arcadeUp()) load(true); }, 5000);
})();
