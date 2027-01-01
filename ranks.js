/* The ranks. First the division: this week's table of 20 (climb.js has the rules), your place, the row right above you and the one game that gets you past it. It moves while you look and it
   shows what happened since the last time. Below that who is the best at every game, today, this week and ever, in one group or in the whole app. Friends come first.
   The games are a rail of stickers on top, then the chase (your place, how far you moved, who is right in front of you and the one game that gets
   you past them), then the best three on their steps, then the rows.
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
  let me = null, data = null, turn = 0, inn = false, asked = 0, touched = false;      /* touched: a switch was tapped, from then on the address remembers what is looked at */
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
    if (groups.length) kids.push(h("div", "rail rk-group", seg("Who", groups.map(x => [x.id, x.name, CREST.svg(x.id, {n:x.players})]).concat([["", "Everybody"]]), at.group, k => { at.group = k; load(); })));
    fill("r-bar", kids);
  }

  /* ---------- the table ---------- */
  /* the five house bots sit in the division too. Their xp of today and of this week is the one from there, so nobody has two different numbers on one page */
  const bots = (g, l, span, day) => { const list = AR.bots(g, l, span, day), S = g === "xp" && span !== "all" && DV.S, d = day || AR.day(); if (!S || CLB.week(AR.now()) !== S.w || d < S.w) return list; list.forEach(r => { r.points = CLB.xpOf(S, r.bot, AR.now(), span === "day" ? d : ""); r.asleep = !r.points && span === "day" && r.bot === "sal"; if (!r.points) r.extra = r.asleep ? "Slept through it" : "Nothing yet"; else if (r.extra === "Slept through it") r.extra = "House bot"; }); return AR.placed(list.sort((a, b) => b.points - a.points)); };
  const face = (r, mood) => r.bot ? h("span", "guy guy--bot", AR.botFace(r.bot, mood === "sad" ? "sad" : "")) : AR.guy(r, mood), who = r => r.me ? "You" : r.name || "Somebody", small = r => r.extra || "";
  const open = (r, cls) => r.bot ? btn("", cls, () => meet(r)) : h("div", cls);
  /* the small print of your own row, when it comes from this device: "3 tries". Read from what you played today */
  const how = () => { const x = at.span === "day" && me && me.more && me.more[at.game] && me.more[at.game][at.league]; if (x) return AR.said(at.game, at.league, x.detail); const d = at.span === "day" && me && me.today && me.today[at.game] && me.today[at.game][at.league]; if (!d) return ""; const g = at.game; return g === "mystery" ? (d.won === false ? "Missed it" : d.tries ? some(d.tries, "try", "tries") : "") : g === "wrongguy" ? (d.right || 0) + " of 5" : g === "grid" ? (d.boxes || 0) + " of 9" : g === "higher" ? (d.run || 0) + " in a row" : g === "path" ? (d.right || 0) + " of 3" : g === "huddle" ? (d.groups || 0) + " of 4" : g === "five" ? "Grade " + (d.grade || d.points || 0) : ""; };
  /* What this device knows about you, counted by the day. The kit answers with the total for every span, and a total does not belong on today's board */
  const plus = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10), dow = d => new Date(d + "T12:00:00Z").getUTCDay();
  function here(day){
    const s = data.pocket && AR.store.get("pocket"), g = at.game, mon = plus(day, -((dow(day) + 6) % 7)); if (!s || at.span === "all") return data.me;
    const on = d => at.span === "day" ? d === day : d >= mon && d <= day, when = x => on(AR.day(Date.parse(x.at))), days = Object.entries(s.days || {}).filter(([d]) => on(d)).map(x => x[1]), won = (s.slips || []).filter(x => x.status === "won" && when(x)), hits = (s.turns || []).filter(x => x.result === "hit" && when(x)), sum = (list, f) => list.reduce((n, x) => n + (f(x) || 0), 0), me_ = (points, extra) => points > 0 ? {rank:null, points, extra:extra || ""} : null;
    if (g === "xp") return me_(sum(days, window.CLB ? CLB.xpDay : l => 10 + sum(Object.values(l).flatMap(x => Object.values(x)), x => x.xp)) + 40 * won.length + 15 * hits.length, AR.level(s.xp).name);
    if (g === "slips") return at.span === "week" ? data.me : me_(sum(won, x => x.paid), some(won.length, "slip hit", "slips hit"));
    if (g === "streak") return at.span === "day" ? data.me : me_(Math.max(0, ...hits.map(x => x.run)), s.streak.run ? "On " + s.streak.run + " now" : "");
    const got = days.map(l => (l[g] || {})[at.league]).filter(Boolean); return me_(sum(got, x => x.points), at.span === "day" ? "" : some(got.length, "day", "days"));
  }
  function rows(){                                                       /* who is in the table: the server's rows, or the bots and you */
    const real = (data.rows || []).filter(r => !r.me), mine = (data.rows || []).find(r => r.me); if (data.me && !data.me.extra) data.me.extra = how(); if (real.length > (at.group ? 0 : 2)) return {list:data.rows, bots:false, of:data.of || data.rows.length};
    const you = data.me || mine, list = bots(at.game, at.league, at.span).concat(real.map(r => Object.assign({}, r))); if (you && (you.points > 0 || mine)) list.push({id:"me", me:true, name:"You", avatar:(mine && mine.avatar) || (me && me.me && me.me.avatar) || null, points:you.points, extra:you.extra || ""});
    list.sort((a, b) => b.points - a.points || (a.me ? -1 : b.me ? 1 : 0)); return {list:AR.placed(list), bots:true, of:list.length, real:real.length};
  }
  /* When this board starts again: at 4 in the morning in New York, the week on Monday, the coins two hours later */
  function ends(){ const late = at.game === "slips" ? 72e5 : 0, day = AR.day(AR.now() - late); if (at.span === "all" || (at.span === "day" && at.game === "streak")) return ""; let t = Date.parse(AR.nextDay()) + late; if (day !== AR.day()) t -= 864e5; if (at.span === "week") t += ((8 - dow(day)) % 7 || 7) * 864e5 - 864e5; return new Date(t).toISOString(); }
  /* How many places you moved. Without a login yesterday's board can be worked out, otherwise it is the last day this device looked at it */
  function moved(rank){
    const all = AR.store.get("rank_was") || {}, key = [at.game, game().two ? at.league : "", at.span, at.group].join(), day = AR.day(), yes = plus(day, -1), o = all[key], n = !o ? {d:day, r:rank} : o.d === day ? Object.assign(o, {r:rank}) : {d:day, r:rank, p:[o.d, o.r]}; delete all[key]; all[key] = n; Object.keys(all).slice(0, -40).forEach(k => delete all[k]); AR.store.set("rank_was", all); let p = n.p;
    if (data.pocket && at.span !== "all" && at.game !== "streak" && at.game !== "slips"){ const y = here(yes); p = y ? [yes, 1 + bots(at.game, at.league, at.span, yes).filter(b => b.points > y.points).length] : null; }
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
    const L = t.list, over = L.filter(x => x.points > r.points).pop(), next = L.find(x => !x.me && x.points <= r.points), n = over ? over.points - r.points + 1 : 0, w = over && takes(n, r, over), un = x => AR.num(x) + " " + unit(x, g), when = {day:"today", week:"this week", all:"of all time"}[at.span], a = over ? h("a", "btn", w.word) : null; if (a) a.href = w.path;
    return h("section", "pan rk-chase" + (over ? "" : " is-first"), h("div", "rk-chase__k", el("b", null, EX.ord(r.rank)), el("small", null, "of " + AR.num(t.of))), h("div", "rk-chase__t", el("h2", null, over ? (g.unit === "in a row" ? n + " more passes " : un(n) + " to pass ") + (over.name || "the next one") : "Nobody is ahead of you"), el("p", null, over ? w.text : next && next.points ? (next.name || "Second place") + " is " + (r.points - next.points ? un(r.points - next.points) + " behind." : "level with you.") : "Enjoy the view."), moved(r.rank)), over ? h("span", "rk-chase__f", face(over, "smug")) : h("span", "rk-chase__f", STK.trophy()),
      a || AR.shareBtn("Rub it in", "btn", {text:"I am first " + (at.span === "all" ? "" : when + " ") + "on Exile. " + g.name + ", " + un(r.points) + ". Come and get me.", url:location.origin + g.path, poster:{over:g.name + ", " + when, title:"First place", sub:un(r.points) + ". Come and get me.", sticker:STK.trophy(), tone:"gold"}}));
  }
  /* the best three on felt steps, first in the middle. A step nobody stands on yet stays there and waits */
  function podium(top){
    const g = game(), names = h("ol", "rk-names");
    [0, 1, 2].forEach(i => {
      const r = top[i], li = h("li", "rk-name rk-name--" + (i + 1)), place = el("i", null, EX.ord(i + 1)); li.style.order = [1, 0, 2][i]; names.append(li); if (!r){ li.append(h("span", "rk-name__b is-free", h("span", "rk-name__s", place))); return; }
      const n = open(r, "rk-name__b" + (r.me ? " is-me" : "")), v = el("b", "n rk-name__v", AR.num(r.points)); n.append(h("span", "rk-pod__f", face(r, ["happy", "smug", "hope"][i])), h("span", "rk-name__s", AR.big("rk-name__n", who(r)), v, el("small", null, r.extra || unit(r.points, g)), r.bot && r.extra !== "House bot" ? el("span", "rk-tag", "House bot") : null, place)); if (r.me) n.dataset.me = "1"; li.append(n); AR.roll(v, 0, r.points, x => AR.num(Math.round(x)));
    }); return h("div", "rk-top3", names);
  }
  const row = (r, i, last) => { const n = open(r, "rw" + (r.me ? " is-me" : "") + (r.asleep ? " is-asleep" : "")); n.append(el("span", "rw__k", String(r.rank)), face(r, last ? "sad" : i < 3 ? "smug" : "happy"), h("span", "rk-who", h("b", null, who(r), r.bot ? el("i", "rk-bot", "Bot") : null), small(r) ? el("small", null, small(r)) : null), el("b", "rw__v", r.asleep ? "Zzz" : AR.num(r.points))); if (r.me) n.dataset.me = "1"; const li = h("li", null, n); li.style.setProperty("--i", i); return li; };
  function table(){
    const g = game(), t = rows(), up = t.list.filter(r => r.points > 0).slice(0, 3), left = t.list.filter(r => !up.includes(r)), box = $("r-table"), mine = t.list.find(r => r.me) || null, my = data.me || mine, kids = [];
    kids.push(h("div", "rk-head", el("h2", null, g.name), h("p", null, g[at.span] || WHAT[at.span], t.bots || t.of < 9 ? null : ". ", t.bots || t.of < 9 ? null : el("b", null, some(t.of, "player", "players")), ends() ? h("span", null, "Ends in ", AR.count(el("b", "n"), ends(), () => load())) : null)));
    const r = mine || (my && my.rank ? {me:true, rank:my.rank, points:my.points, extra:my.extra, avatar:me && me.me ? me.me.avatar : null} : null), run = chase(r, t); kids.unshift(run); kids.push(podium(up)); if (!up.length) kids.push(h("div", "rk-free", el("h2", null, "The podium is empty"), el("p", null, "Nobody has scored yet. First one up takes it all.")));
    if (left.length) kids.push(h("ol", "rowz rise rk-rows", ...left.map((r, i) => row(r, i, i === left.length - 1 && left.length > 2))));
    if (my && !mine && my.rank) kids.push(h("p", "rk-dots", "· · ·"), h("ol", "rowz", row({id:"me", me:true, name:"You", points:my.points, extra:my.extra, rank:my.rank, avatar:me && me.me ? me.me.avatar : null}, 0)));
    const wait = data.waiting || []; if (wait.length){ const names = wait.map(w => AR.first(w.name)); kids.push(h("section", "pan rk-wait", h("div", "rk-wait__h", h("span", "guys", ...wait.slice(0, 5).map(w => AR.guy(w, "sleep"))), h("div", null, el("h3", null, wait.length + (wait.length === 1 ? " has" : " have") + " not played yet"), el("p", null, AR.names(names, 4)))), AR.shareBtn("Nudge them", "btn btn--wide", {text:AR.names(names, 5) + ": you have not played " + g.name + (at.span === "day" ? " today" : " this week") + "." + (t.list[0] && !t.list[0].me ? " " + AR.first(t.list[0].name) + " is winning and will not stop talking about it." : " I am winning. Obviously."), url:location.origin + g.path}))); }
    if (t.bots) kids.push(h("section", "pan rk-bots", h("div", "rk-bots__f", ...AR.bot.all.map(b => AR.botFace(b.k))), el("h3", null, "These five are house bots"), el("p", null, at.group ? "Nobody in your group is on this board yet, so the bots keep the seats warm." : AR.arcadeUp() ? "They only keep the seats warm. Every friend who plays takes one back." : "They play every game, every day. Beat all five, then tell somebody."), AR.shareBtn(AR.arcadeUp() ? "Bring a friend" : "Dare a friend", "btn btn--wide", {text:r ? "I have " + AR.num(r.points) + " " + unit(r.points, g) + " on Exile" + (at.span === "day" ? " today" : at.span === "week" ? " this week" : "") + ". Beat that." : "Free sports games, no money. Come and beat me.", url:location.origin + g.path})));
    box.setAttribute("aria-busy", "false"); fill(box, kids);
  }
  /* the button that gets you on the board: play, or sign up first when the ranking of everybody needs a login */
  const play = word => { const g = game(), first = ["mystery", "wrongguy", "path", "huddle", "grid", "five"].find(k => !(me && me.played && me.played[k])) || "higher"; if (AR.arcadeUp() && !inn) return btn(word || "Get on the board", "btn", () => AR.login({fresh:true, title:"Get on the board", text:"Sign up free. Every daily game counts from then on.", name:async n => { await AR.arcade("name", {name:n}).catch(() => {}); }})); const a = h("a", "btn", word || "Play " + (g.k === "xp" ? G(first).name : g.name)); a.href = g.k === "xp" ? G(first).path : g.path; return a; };
  /* nobody shouts on this page, not even Boomer */
  const low = t => String(t || "").replace(/\b(?!(?:NFL|NBA|AFC|NFC|MVP|QB|TD|JV|TV|OT|DM)\b)[A-Z]{2,}\b/g, w => w.toLowerCase()).replace(/(^|[.!?] )([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/\bsunday/g, "Sunday");
  /* a bot, up close */
  function meet(r){
    const b = AR.bot(r.bot), day = AR.day(), list = GAMES.filter(g => g.two).map(g => { const x = AR.bots(g.k, at.league, "day", day).find(z => z.bot === r.bot); return h("li", null, h("span", "rk-meet__s", AR.sticker(g.k)), el("b", null, x.asleep ? "Zzz" : x.extra), g.name); });
    AR.sheet(b.name, h("div", "kart rk-meet rk-meet--" + b.k, h("span", "rk-meet__f", AR.botFace(b.k)), el("span", "rk-meet__q", low(AR.botSay(b.k, day + at.game)))), h("p", "tags", h("span", "tag2 tag2--ice", "House bot"), h("span", "tag2", b.what)), el("p", "sub", b.text), h("h3", null, "Today, " + at.league.toUpperCase()), h("ul", "facts rk-meet__l", ...list), h("p", "sub", el("b", null, "Not a real person. "), "We made " + b.name + " up so nobody has to play alone."), btn("I can beat that", "btn btn--wide is-go", () => AR.shut()));
  }

  /* ---------- your level ---------- */
  function side(){
    const xp = me ? me.xp : 0, l = AR.level(xp), to = l.next ? (xp - l.at) / (l.next - l.at) : 1, m = h("span", "meter", el("i")); m.style.setProperty("--v", Math.max(2, to * 100) + "%");
    const all = h("a", "btn btn--small", "All ten levels"); all.href = "/me";
    fill("r-side", h("section", "pan rk-level", h("div", "rk-level__h", STK.level(l.n), h("div", null, el("small", null, "Level " + l.n), el("h2", null, l.name), m, el("p"))), h("div", "rk-level__f", btn("How points work", "btn btn--small", points), all)), shelf());
    const p = $("r-side").querySelector(".rk-level p"); p.replaceChildren(el("b", "n", AR.num(xp) + " xp"), el("span", null, l.next ? AR.num(l.next - xp) + " more to " + AR.LEVELS[l.n][0] : "Nothing above this. You are done."));
  }
  /* the last trophies, right under the level: what is won is worth a look */
  function shelf(){
    const fresh = (me && me["new"] || []).map(b => b.k), all_ = (me && me.badges || []).filter(b => !(fresh.includes(b.k) && ["exiled", "back", "perfect", "egg", "ghost", "roach", "champ"].includes(b.k)))      /* a new one of the knockout gives the result away: it is unveiled on /me, after the show */, B = all_.slice(-6).reverse(); if (!B.length) return null; const n = all_.length, a = h("a", "pan rk-shelf", h("span", "rk-shelf__h", el("b", null, "Your trophies"), h("span", null, String(n), ico("next"))), h("span", "rk-shelf__l" + (B.length > 3 && B.length < 6 ? " is-odd" : ""), ...B.map(b => h("span", null, STK.badge(b.k, true))))); a.href = "/me#m-badges"; a.setAttribute("aria-label", "Your trophies, " + n + " so far. See them all"); return a;
  }
  function points(){
    const L = [["mystery", "Name the mystery player. Fewer tries, more xp", "20 to 55"], ["wrongguy", "Every right card on Wrong Guy", 10], ["grid", "Every box in the Grid", 10], ["higher", "Every right answer in Higher. 100 a day at most", 5], ["path", "Every player in Career path", 15], ["huddle", "Every group in Huddle", 10], ["five", "Play the 15 coin five", 30], ["perfect", "Every 10 points in Perfect season", 5], ["blind", "Every 10 points in Blind rank", 5], ["slips", "A slip that hits", 40], ["streak", "Every hit on the streak", 15], ["knockout", "Survive a knockout round", 100], ["knockout", "Win the whole knockout", 500]];      /* the two that need a group stand last */
    AR.sheet("How points work", el("p", "sub", "Every game here has its own points and its own table. Daily games, picks and slips also give xp. It moves you up a level and never goes away."), h("ul", "rk-pts", h("li", "is-first", STK.flame(7), el("span", null, "First game of the day"), el("b", "n", "+10")), ...L.map(([k, t, n]) => h("li", null, AR.sticker(k), el("span", null, t), el("b", "n", "+" + n)))), btn("Got it", "btn btn--wide is-go", () => AR.shut()));
  }

  /* ================= the division ================= */
  const DV = {S:null, sat:false, B:null, rows:new Map(), more:""}, W = n => CLB.word(n).toLowerCase(), names = l => l.length < 3 ? l.map(r => r.n).join(" and ") : l[0].n + " and " + (l.length - 1) + " more";
  /* somebody who has never played looks at the table they are going to sit at: the same one, its number is kept for them */
  const look = () => { const S = CLB.read(); if (S){ DV.sat = true; return S; } DV.sat = false; const k = AR.store.get("climb"), s = k && Number.isFinite(k.s) ? k.s : 1 + Math.floor(Math.random() * 999999); if (!k) AR.store.set("climb", {v:0, s}); const d = new Date(CLB.day(AR.now()) + "T12:00:00Z").getUTCDay(); return CLB.sit(AR.now(), (d + 6) % 7, s); };
  const house = (r, mood) => AR.bot(r.k) ? h("span", "guy guy--bot", AR.botFace(r.k, mood === "sad" ? "sad" : "")) : h("span", "guy", STK.guy(mood, "house-" + r.k)), faceOf = (r, mood) => r.me ? AR.guy({id:(me && me.me && me.me.id) || AR.store.get("guy") || "me", avatar:me && me.me && me.me.avatar, me:true}, mood === "happy" ? undefined : mood) : house(r, mood);
  const zone = r => r.r <= CLB.UP ? " is-up" : r.r > CLB.OUT && DV.S.d ? " is-out" : "", moodOf = r => r.r > CLB.OUT && DV.S.d ? "panic" : r.r <= 3 ? "smug" : r.r > 12 && r.k.length % 2 ? "hope" : "happy";
  /* the one game that is enough for n more, the easiest first, nothing twice on one day */
  function pick(n){ const done = Object.assign({}, me && me.more, me && me.played), lg = AR.league(), two = [lg, lg === "nfl" ? "nba" : "nfl"], open = Object.keys(MOST).flatMap(x => two.filter(l => !(done[x] && l in done[x])).map(l => [x, l])), first = Object.keys(done).length ? 0 : 10, x = open.find(x => MOST[x[0]] + first >= n) || open[open.length - 1]; if (!x) return {word:"Make a slip", path:"/slips", text:"Every daily game is done. A slip that hits gives 40."}; const g = G(x[0]), most = MOST[x[0]] + first; return {word:"Play " + g.name, path:g.path + "?league=" + x[1], text:most >= n ? "One good " + g.name + " does it." : "That is about " + W(Math.max(2, Math.ceil(n / 50))) + " good games."}; }
  const lnk = (path, cls, ...k) => { const a = h("a", cls, ...k); a.href = path; return a; };
  /* the ladder: six steps to the right and up. You on yours, who is next to you, and on the green ones two of the five who move up */
  function ladder(on, top){
    const S = DV.S, B = DV.B, R = on ? B.rows : B.rows.filter(r => !r.me).map((r, i) => Object.assign({}, r, {r:i + 1})).concat(B.me), m = on ? B.place - 1 : 19, on_ = new Set([m]); (on ? [m + 1, m - 1, m - 2, CLB.UP - 1, 0, m - 3, CLB.UP, m + 2, 1, 2, 3] : [17, 12, 8, 4, 0]).forEach(i => { if (on_.size < 6 && i >= 0 && i < 20) on_.add(i); });      /* no points yet: you stand in front of the first step */
    const L = [...on_].sort((a, b) => b - a), n = h("div", "lad" + (top ? " is-gold" : ""), ...L.map((x, i) => { const r = R[x], c = h("span", "lad__s" + (r.me ? " is-me" : zone(r)) + (i && L[i - 1] - x > 1 ? " is-gap" : ""), h("span", "lad__f", faceOf(r, r.me ? !on ? "hope" : x < CLB.UP ? "smug" : B.safe && S.d ? "panic" : "hope" : x < 3 ? "smug" : "happy")), h("span", "lad__b", r.me && !on ? el("b", null, "You") : h("b", null, String(r.r), el("sup", null, EX.ord(r.r).slice(-2))), el("small", "n", r.me && !on ? "" : AR.num(r.p) + (x ? "" : " xp")))); c.style.setProperty("--i", i); return c; }),
      h("span", "lad__up", ico("up"), top ? "Top 5 get a ring" : "Top 5 move up"), on ? h("span", "dv-run__k", h("b", null, String(B.place), el("sup", null, EX.ord(B.place).slice(-2))), el("small", null, "of 20")) : null);
    n.style.setProperty("--n", L.length); n.setAttribute("role", "img"); n.setAttribute("aria-label", (on ? "You are " + EX.ord(B.place) + " of 20. " : "") + (top ? "The first five get a ring" : "The first five move up") + (S.d ? ", the last five get exiled." : ", nobody falls off the Couch.")); return n;
  }
  function run(){
    if (!DV.B) return; const S = DV.S, B = DV.B, D = CLB.DIV[S.d], on = S.p > 0, over = on ? B.over : B.rows.filter(r => !r.me && r.p > 0).pop() || null, n = over ? over.p - S.p : 0, w = pick(Math.max(1, n)), next = B.rows[B.place], top = S.d === CLB.TOP;
    const head = !DV.sat ? "Play one game and join a table of 20." : !on ? over ? "You are at zero" : "Everybody is at zero" : over ? AR.num(n) + " to pass " + over.n : "Nobody is ahead of you", t = !DV.sat ? "" : !on ? over ? "One game and you have a place." : "First one to play is first." : over ? B.place === CLB.UP + 1 ? top ? "That is the top 5, and a ring." : "That puts you in the top 5." : S.d && B.place === CLB.OUT + 1 ? "That gets you out of the exile zone." : CLB.stake(S, B) : next && next.p ? next.n + " is " + AR.num(S.p - next.p) + " xp behind you." : "Enjoy the view.";
    const go = on && !over ? AR.shareBtn("Rub it in", "btn is-go btn--loud", {text:"I am first " + D.on + " on Exile. Come and get me.", url:location.origin + "/ranks", poster:{over:"This week", title:"First " + D.on, sub:AR.num(S.p) + " xp. Come and get me.", sticker:CLB.badge(S.d), tone:"gold"}}) : lnk(w.path, "btn is-go btn--loud", w.word);
    const same = document.activeElement && document.activeElement.closest && document.activeElement.closest("#dv-run .btn"), box = h("section", "dv-run" + (on ? zone(B.me) : " is-none"), ladder(on, top), h("div", "dv-run__t", h("h2", null, on && over ? h("span", null, el("b", "n", AR.num(n)), " xp to pass ") : null, on && over ? over.n : head), t ? el("p", null, on && over ? t + " " + w.text : t) : null), on && over ? h("span", "dv-run__f", house(over, "smug")) : on ? h("span", "dv-run__f", STK.trophy()) : null, go);
    AR.fill("dv-run", box); if (same) box.querySelector(".btn").focus({preventScroll:true}); climb();
  }
  /* the way up: where you are, what comes next, and the top. The other ones wait behind the button */
  function way(){ const S = DV.S, T = CLB.TOP, L = S.d > T - 2 ? [T - 2, T - 1, T] : [S.d, S.d + 1, T], b = btn("", "dv-way__b", nine); b.append(h("span", "dv-way__l", ...L.map(i => h("span", i === S.d ? "is-on" : i < S.d ? "is-past" : "is-far", CLB.badge(i), el("b", null, CLB.DIV[i].n), el("small", null, i === S.d ? "You are here" : i < S.d ? "Behind you" : i === S.d + 1 ? "Next" : "The top")))), h("span", "dv-way__t", S.r ? AR.plural(S.r, "ring") + ". " : "", "All nine divisions", ico("next"))); AR.fill("dv-way", b); }
  /* A laptop has room beside the table: the nine as stairs with you on your step, where Monday takes you if it ended now, and what still moves you tonight */
  const LAP = matchMedia("(min-width:1000px)"); let upSig = "";
  function climb(){
    const box = $("dv-up"); if (!LAP.matches || !DV.B){ box.replaceChildren(); upSig = ""; return; }
    const S = DV.S, B = DV.B, on = S.p > 0, up = on && B.place <= CLB.UP && S.d < CLB.TOP, out = on && B.place > CLB.OUT && S.d > 0, to = up ? S.d + 1 : out ? S.d - 1 : S.d, L = boosts(), day = 7 - CLB.daysLeft(AR.now()), sig = JSON.stringify([S.d, to, on, L, day, S.r]); if (sig === upSig) return; upSig = sig;
    const steps = h("ol", "stair", ...CLB.DIV.map((D, i) => { const mine = i === S.d, n = h("li", "stair__s" + (mine ? " is-me" : i < S.d ? " is-past" : " is-far") + (i === to && to !== S.d ? (up ? " is-up" : " is-out") : ""), mine ? h("span", "stair__f", faceOf(B.me, up ? "smug" : out ? "panic" : "hope")) : i === to ? h("span", "stair__g", ico(up ? "up" : "down"), "Monday") : null, h("span", "stair__b", CLB.badge(i), el("b", null, D.n))); n.style.setProperty("--i", i); if (mine) n.setAttribute("aria-current", "true"); return n; }));
    steps.setAttribute("aria-label", "Nine divisions. You are " + CLB.DIV[S.d].on + (up ? ". Right now you go up on Monday." : out ? ". Right now you get exiled one down on Monday." : "."));
    const week = h("div", "wkd", ..."MTWTFSS".split("").map((t, i) => h("span", i < day ? "is-past" : i === day ? "is-now" : "", el("i"), el("b", null, t))), h("span", "wkd__e" + (S.d ? "" : " is-soft"), el("i"), el("b", null, S.d ? "Trap door" : "New week"))); week.setAttribute("aria-hidden", "true");
    AR.fill(box, h("section", "pan stairs", h("div", "hd", el("h2", null, up ? "Going up" : out ? "Hold on tight" : "The climb"), btn("All nine", "linkbtn", nine)), steps, week), h("section", "pan bsts", h("div", "hd", el("h2", null, "Moves you tonight"), el("span", "bsts__p", on ? "You are " + EX.ord(B.place) : "You are at zero")), h("div", "bsts__l", ...L.map(x => { const a = lnk(x.path, "bst" + (x.at < B.place || !on ? " is-up" : ""), h("span", "bst__s", AR.sticker(x.k)), el("b", "bst__n", x.name), h("span", "bst__x n", "+" + x.n, el("small", null, "xp")), h("span", "bst__t", x.at < B.place || !on ? ico("up") : null, x.at < B.place || !on ? "Up to " + EX.ord(x.at) : x.at === 1 ? "Stay 1st" : "Closer to " + EX.ord(x.at - 1))); return a; }))));
  }
  /* Up to three games that are still open today, the most xp first, and the place each of them gives you */
  function boosts(){
    const S = DV.S, B = DV.B, done = Object.assign({}, me && me.more, me && me.played), lg = AR.league(), two = [lg, lg === "nfl" ? "nba" : "nfl"], first = Object.keys(done).length ? 0 : 10, at_ = n => 1 + B.rows.filter(r => !r.me && r.p > S.p + n).length;
    const L = Object.keys(MOST).map(k => [k, two.find(l => !(done[k] && l in done[k]))]).filter(x => x[1]).map(([k, l]) => ({k, name:G(k).name, n:MOST[k] + first, path:G(k).path + "?league=" + l})).sort((a, b) => b.n - a.n), more = [{k:"slips", name:"A slip that hits", n:40, path:"/slips"}, {k:"streak", name:"One streak hit", n:15, path:"/streak"}, {k:"knockout", name:"Survive a round", n:100, path:"/knockout"}].filter(x => x.k !== "knockout" || !AR.out()) /* without a group there is no round to survive */; return L.concat(more).slice(0, 3).map(x => Object.assign(x, {at:at_(x.n)}));
  }
  LAP.addEventListener("change", climb);
  function nine(){
    const S = DV.S, L = h("ol", "dv-nine", ...CLB.DIV.map((D, i) => h("li", i === S.d ? "is-me" : i > S.d ? "is-far" : "", CLB.badge(i), h("span", null, el("strong", null, D.n), el("small", null, D.t)), i === S.d ? el("em", null, "You") : null)).reverse()); const cur = L.querySelector(".is-me"); cur.setAttribute("aria-current", "true");
    AR.sheet("Nine divisions", el("p", "sub", "Every Monday at 4 am in New York the top 5 go up and the bottom 5 get exiled one down. Then everybody starts at zero."), L, btn("Got it", "btn btn--wide is-go", () => AR.shut())); cur.scrollIntoView({block:"nearest"});
  }
  function meetHouse(r){
    if (AR.bot(r.k)) return meet({bot:r.k}); const c = CLB.CAST.find(x => x.k === r.k);
    AR.sheet(r.n, h("div", "kart rk-meet", h("span", "rk-meet__f", house(r, moodOf(r))), c ? el("span", "rk-meet__q", low(c.say)) : null), h("p", "tags", h("span", "tag2 tag2--ice", ico("home"), "House player"), h("span", "tag2", EX.ord(r.r) + ", " + AR.num(r.p) + " xp")), h("p", "sub", el("b", null, "Not a real person. "), "We made " + r.n + " up to keep the seat warm. Real people take the seats as they come."), btn("I can beat that", "btn btn--wide is-go", () => AR.shut()));
  }
  /* ---------- the ladder. Every row is made once and then only moves ---------- */
  function seat(r){
    const n = r.me ? h("div", "dv-r__b") : btn("", "dv-r__b", () => meetHouse(DV.B.rows.find(x => x.k === r.k) || r)), k = el("span", "dv-r__k"), f = el("span", "dv-r__f"), v = el("b", "dv-r__v n"); const say = r.me ? el("small", null, "That's you") : null, tag = r.me ? null : el("i", "dv-r__bot", "bot"); if (tag) tag.setAttribute("aria-hidden", "true"); n.append(k, f, h("span", "dv-r__n", h("b", null, r.n, tag, r.me ? null : el("span", "sr", "House player")), say), v); const li = h("li", "dv-r" + (r.me ? " is-me" : ""), n); if (r.me) n.dataset.me = "1"; const o = {li, k, f, v, say, p:null, mood:""}; DV.rows.set(r.k, o); return o;
  }
  function draw(ms, p, slide){
    const S = DV.S, B = DV.B = CLB.board(S, ms, p), box = $("dv-l"), old = new Map(), kids = []; if (slide) DV.rows.forEach((o, k) => { const r = o.li.getBoundingClientRect(); if (r.height) old.set(k, r.top); });
    /* a phone shows the five who go up, you with the two around you and the edge of the trap door. The other house players wait behind a button */
    const vis = B.rows.map(r => r.r <= CLB.UP || Math.abs(r.r - B.place) < 2 || (S.d > 0 && (r.r === CLB.OUT || r.r === CLB.OUT + 1))); for (let i = 0, j; i < vis.length; i = j + 1){ j = i; if (vis[i]) continue; while (j + 1 < vis.length && !vis[j + 1]) j++; if (j - i < 2) vis.fill(true, i, j + 1); }
    B.rows.forEach((r, i) => { const o = DV.rows.get(r.k) || seat(r), mood = moodOf(r); if (o.mood !== mood){ o.mood = mood; o.f.replaceChildren(faceOf(r, mood)); } o.k.textContent = r.me && !r.p ? "?" : r.r; if (r.me) o.say.textContent = !r.p ? "Your seat. One game and it counts." : r.r <= CLB.UP ? (S.d === CLB.TOP ? "That is a ring" : "Going up on Monday") : S.d && r.r > CLB.OUT ? "On the trap door" : "Safe. For now"; o.li.className = "dv-r" + (r.me ? " is-me" : "") + zone(r) + (vis[i] ? vis[i - 1] === false ? " is-gap" : "" : " is-off"); if (o.p === null || !slide) o.v.textContent = AR.num(r.p); else if (o.p !== r.p){ AR.roll(o.v, o.p, r.p, x => AR.num(Math.round(x))); o.li.classList.add("is-new"); setTimeout(() => o.li.classList.remove("is-new"), 1600); } o.p = r.p; kids.push(o.li); if (i === CLB.UP - 1) kids.push(DV.lineUp); if (i === CLB.OUT - 1) kids.push(DV.lineOut); }); DV.lineOut.classList.toggle("is-off", !vis[CLB.OUT - 1]); if (vis.includes(false)) kids.push(DV.all);
    const had = document.activeElement; [...box.children].forEach(n => { if (!kids.includes(n)) n.remove(); }); kids.forEach((n, i) => { if (box.children[i] !== n) box.insertBefore(n, box.children[i] || null); }); if (had && box.contains(had) && document.activeElement !== had) had.focus({preventScroll:true});
    if (slide && !AR.CALM.matches && box.animate) DV.rows.forEach((o, k) => { const r = o.li.getBoundingClientRect(), by = r.height ? old.get(k) - r.top : 0; if (!by) return; o.li.style.zIndex = k === "me" ? 3 : by > 0 ? 2 : 1; o.li.animate([{transform:"translateY(" + by + "px)"}, {transform:"translateY(" + by * .5 + "px) scale(" + (by > 0 ? 1.03 : .98) + ")", offset:.5}, {transform:"none"}], {duration:720, easing:"cubic-bezier(.4,.1,.2,1)"}).onfinish = () => { o.li.style.zIndex = ""; }; });
    run(); $("dv-left").replaceChildren(ico("clock"), CLB.daysLeft(AR.now()) === 1 ? h("span", null, "Ends in ", AR.count(el("b", "n"), new Date(CLB.end(S.w)).toISOString(), () => tick(true))) : CLB.left(AR.now()));
  }
  /* what happened between two looks, in one line: who went past you, and whom you passed */
  const ago = t => { const now = AR.now(), H = 36e5, h_ = new Date(now).getHours(), night = new Date(now); night.setHours(4, 0, 0, 0); return now - t < 3 * H ? "since you last looked" : t < night.getTime() - H && now > night.getTime() && h_ < 13 && now - t < 20 * H ? "while you slept" : now - t < 30 * H ? "since yesterday" : "since " + new Intl.DateTimeFormat("en-US", {weekday:"long"}).format(new Date(t)); };
  function news(A, B, when){
    if (B.me.p < A.me.p) return null;      /* logged out, or another phone: that says nothing about anybody */
    const at0 = new Map(A.rows.map(r => [r.k, r.r])), fell = B.rows.filter(r => !r.me && r.r < B.place && at0.get(r.k) > A.place), won = B.rows.filter(r => !r.me && r.r > B.place && at0.get(r.k) < A.place); if (!fell.length && !won.length) return null; const up = !fell.length;
    return h("span", "rk-move" + (up ? " is-up" : " is-down"), ico(up ? "up" : "down"), h("span", null, up ? "You passed " + names(won) : names(fell) + " passed you", won.length && fell.length ? ". You passed " + names(won) + "." : " " + when + "."));
  }
  const where = S => { const D = CLB.DIV[S.d], low = ", the lowest of nine. Top 5 move up."; return !DV.sat ? "You start on the Couch" + low : "You are " + D.on + (!S.d ? low : S.d === CLB.TOP ? ", the highest of nine. Top 5 get a ring." : ", division " + (S.d + 1) + " of 9. Top 5 move up, bottom 5 drop."); };      /* ranks.html writes the same words before the first paint */
  const say = n => { $("dv-say").replaceChildren(n || where(DV.S)); if (n) AR.speak(n.textContent); };
  function frame(){
    const S = DV.S, top = S.d === CLB.TOP; $("dv-b").replaceChildren(el("i"), CLB.badge(S.d)); $("dv-b").onclick = nine;
    const line = (cls, icon, text) => h("li", "dv-line " + cls, el("i"), h("span", null, icon ? ico(icon) : null, text), el("i")); DV.lineUp = line("dv-line--up" + (top ? " is-gold" : ""), "up", top ? "Top 5 get a ring" : "Top 5 go up to " + CLB.DIV[S.d + 1].to); DV.lineOut = S.d ? line("dv-line--out", "", "Bottom 5 get exiled to " + CLB.DIV[S.d - 1].to) : line("dv-line--soft", "", "Nobody falls off the Couch");
    DV.rows.clear(); const all = btn("", "dv-all__b", () => { const on = $("dv-l").classList.toggle("is-all"); tell(on); }), tell = on => { all.textContent = on ? "Fold it up" : "Show all 20"; all.setAttribute("aria-expanded", String(on)); }; tell($("dv-l").classList.contains("is-all")); DV.all = h("li", "dv-all", all); $("dv-l").replaceChildren(); say(); way();
  }
  /* the first picture is the ladder as it was the last time, then it moves to what it is now */
  function open_(again){      /* again: the week should have turned by now, so what is there is all there is */
    clearTimeout(DV.t); DV.t = 0; DV.S = look(); const S = DV.S, now = AR.now(), old = S.saw && S.saw.t < now - 9e4 && CLB.week(S.saw.t) === S.w ? S.saw : null; frame(); if (S.w !== CLB.week(now) && !again) return; if (!old){ draw(now, S.p); seen(); return; }
    const A = CLB.board(S, old.t, old.p); if (news(A, CLB.board(S, now, S.p), "")) $("dv-say").style.minHeight = "42px";      /* room for what comes in a moment, so nothing jumps */
    draw(old.t, old.p); DV.t = setTimeout(() => { DV.t = 0; draw(AR.now(), DV.S.p, true); say(news(A, DV.B, ago(old.t))); seen(); }, AR.CALM.matches ? 0 : 900);
  }
  const seen = () => { if (DV.sat) DV.S = CLB.keep({saw:{t:AR.now(), p:DV.S.p}, on:1 /* was here and looked: only then the end of a week comes up by itself on the front page (climb in start.js) */}) || DV.S; };
  /* while the page is open: somebody plays somewhere, or I did in another tab */
  let asking = 0; async function tick(ask){
    if (document.hidden || !window.CLB) return; const was = DV.S, w = was && CLB.week(AR.now()) !== was.w; if (ask || w){ asking = Date.now(); await CLB.sync().catch(() => null); } const S = CLB.read(); if (!DV.B || !!S !== DV.sat || (S && (S.w !== was.w || S.d !== was.d))){ open_(true); CLB.show(); return; }
    if (!S) return; if (DV.t){ DV.S = S; return; } const A = DV.B, B = CLB.board(S, AR.now(), S.p); if (A.rows.every((r, i) => r.k === B.rows[i].k && r.p === B.rows[i].p)) return; DV.S = S; draw(AR.now(), S.p, true); const n = news(A, B, "just now"); if (n) say(n); seen();
  }

  /* ---------- asking ---------- */
  async function load(quiet){
    const mine = ++turn, g = game(); if (touched) remember(); asked = Date.now(); const box = $("r-table"); if (!quiet){ box.setAttribute("aria-busy", "true"); box.classList.add("is-busy"); }
    try { const d = await AR.arcade("ranks", Object.assign({game:at.game, span:at.span}, g.two ? {league:at.league} : {}, at.group ? {group:at.group} : {})); if (mine !== turn) return; const same = quiet && data && JSON.stringify([d.rows, d.me, d.waiting]) === JSON.stringify([data.rows, data.me, data.waiting]); data = d; if (d.pocket) d.me = here(AR.day()); if (!same) table(); }
    catch (e) { if (mine !== turn || quiet) return; box.setAttribute("aria-busy", "false"); fill(box, h("div", "pan none", STK.empty("oops"), el("h2", null, "The scoreboard is out"), el("p", null, EX.why(e).replace(/^Could not reach the server\. /, "")), h("div", "actions", btn("Try again", "btn is-go", () => load())))); }
    finally { if (mine === turn) box.classList.remove("is-busy"); }
  }
  (async () => {
    if (window.CLB) open_(); else $("dv").remove();      /* climb.js did not come: the tables stand alone */
    ["r-games", "r-bar"].forEach(id => $(id).addEventListener("click", () => { touched = true; }, true)); games(); bar(); side();
    /* a link from a game is about that game's table, not about the division */
    const how = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0] || {}).type; const straight = q.get("game") && how !== "reload" && how !== "back_forward"; let still = true; if (straight){ $("tables").scrollIntoView(); ["wheel", "touchstart", "pointerdown", "keydown"].forEach(t => addEventListener(t, () => { still = false; }, {once:true, passive:true})); }
    tick(true).then(() => CLB.show()).then(() => { if (straight && still) $("tables").scrollIntoView(); }).catch(() => {});      /* the division above grew in the meantime */ inn = !!(await EX.token().catch(() => null)); if (inn && AR.arcadeUp() && want !== "all") at.group = want || AR.store.get("ko_group") || "";      /* friends before strangers: the group you were in last */
    const meNow = AR.arcade("me").then(m => { me = m; const L = (m.groups || []).map(x => x.id), g = L.includes(at.group) || want === "all" ? at.group : ((m.groups || []).find(x => x.players > 1) || {}).id || ""; if (g !== at.group){ at.group = g; load(); } bar(); side(); if (DV.B) run(); }).catch(() => {}); await Promise.all([load(), meNow]); if (data) table();
  })();
  setInterval(() => { if (!document.hidden && !AR.open() && Date.now() - asked > 60e3 && AR.arcadeUp()) load(true); }, 5000);
  setInterval(() => { if (!document.hidden && !AR.open()) tick(Date.now() - asking > 18e4); }, 15e3); document.addEventListener("exile:pocket", () => setTimeout(() => tick(true), 60)); document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(true); }); addEventListener("pageshow", e => { if (e.persisted) tick(true); });
})();
