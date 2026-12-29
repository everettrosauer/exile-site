/* The arcade in your pocket: coins, slips, the streak, xp, levels, badges and daily results, kept on this device for anybody who has no
   login (or while the arcade server is not up). Same questions, same answers as the server's function "arcade", so a page never has to know
   who answered:  const me = await AR.arcade("me")   await AR.arcade("score", {game, league, day, points, detail})   ...
   Rules are the server's (exile-server, functions/arcade/logic.ts). What is new on the server goes here too: tools/arcadetest/pages/shapes.mjs
   over there plays the same things on both and says what is different.
   A game the server does not know yet stays here until it does: see "a game the server does not know yet".
   Loads after arena.js. The answers it gives itself have pocket:true. */
(function(){
  "use strict";
  const KEY = "pocket", START = 1000, PAYS = [1, 1, 3, 6, 10, 20, 40], UPS = [1, 1, 4, 8, 16, 32, 64], CHARGE = 3, HOUR = 3600e3, XP = {first:10, slip:40, hit:15}, copy = x => JSON.parse(JSON.stringify(x));
  const LEVELS = [["Rookie", 0], ["Benchwarmer", 100], ["Backup", 300], ["Starter", 700], ["Captain", 1500], ["All Star", 3000], ["Superstar", 6000], ["MVP", 12000], ["Hall of Famer", 25000], ["GOAT", 50000]];
  const BADGES = [["first", "On the board", "Make your first pick."], ["exiled", "Sent packing", "Get exiled for the first time."], ["back", "Back from the dead", "Come back from exile."], ["perfect", "Hat trick", "Hit all three picks in one knockout round."], ["egg", "Goose egg", "Miss all three picks in one knockout round."], ["ghost", "Ghosted", "Get exiled because you never made your picks."],
    ["roach", "Cockroach", "Survive three knockout rounds in a row."], ["champ", "Last one standing", "Win a whole knockout."], ["flame5", "Heating up", "Play five days in a row."], ["flame30", "Eternal flame", "Play thirty days in a row."], ["shift", "Full time job", "Play four daily games in one day."], ["mind", "Mind reader", "Get the mystery player in two guesses or fewer."],
    ["lie", "Lie detector", "Go five for five on Wrong Guy."], ["grid", "Gridlock", "Fill all nine boxes in the grid."], ["mile", "Mile high", "Get 20 right in a row in Higher."], ["unbeaten", "82 and 0", "Win every single game in Perfect season."], ["run5", "Hot hand", "Hit five in a row on the streak."], ["run10", "Unconscious", "Hit ten in a row on the streak."], ["hit", "It hit", "Win your first slip."],
    ["six", "Sixth sense", "Hit a slip with six picks."], ["goblin", "Coin goblin", "Have more than 5,000 coins at once."], ["broke", "Flat broke", "Run out of coins and take the free 200."], ["cheese", "Big cheese", "Finish a week with the most coins in your group."], ["ring", "Ringleader", "Get five players into a group you run."], ["mouth", "Trash talker", "Send 50 messages in a group chat."]].map(([k, name, text]) => ({k, name, text}));
  AR.LEVELS = LEVELS; AR.BADGES = BADGES; AR.PAYS = PAYS; AR.UPS = UPS;      /* UPS: what a boosted slip pays */
  AR.level = xp => { let i = 0; while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1][1]) i++; return {n:i + 1, name:LEVELS[i][0], at:LEVELS[i][1], next:LEVELS[i + 1] ? LEVELS[i + 1][1] : null}; };
  const GAMES = {mystery:{max:100, part:"tries", most:8}, wrongguy:{max:100, part:"right", most:5}, grid:{max:900, part:"boxes", most:9}, higher:{max:1000, part:"run", most:1000, best:true},
    path:{max:100, part:"right", most:3}, huddle:{max:100, part:"groups", most:4}, five:{max:100, part:"grade", most:100}, perfect:{max:100, part:"wins", most:82}, blind:{max:100, part:"places", most:15}};
  const EARN = {mystery:n => Math.max(20, 60 - 5 * n), wrongguy:n => 10 * n, grid:n => 10 * n, higher:n => Math.min(100, 5 * n), path:n => 15 * n, huddle:n => 10 * n, five:() => 30, perfect:(n, p) => Math.max(5, 5 * Math.round(p / 10)), blind:(n, p) => EARN.perfect(n, p)};
  /* The seven on the punch card: "played", "today" and "four in one day" are about these. Perfect season and Blind rank count the same, but not there (they are in "more") */
  const SEVEN = ["mystery", "wrongguy", "grid", "higher", "path", "huddle", "five"], SEASON = {nfl:{games:17, men:6}, nba:{games:82, men:5}};
  /* What those two send along is counted again, like on the server: {wins:71, five:["12.3", ...]} and {places:13, rows:["12345", "21345", "12345"]}. A row: the true place of the man on 1, on 2 ...
     Without rows the points have to be possible with that many right ones. NEAR: right ones in a list, and how many of the others can be one place off at most */
  const NEAR = [[0, 4], [1, 4], [2, 2], [3, 2], [5, 0]], COUNT = {
    perfect:(d, lg) => { const {games, men} = SEASON[lg], f = d.five; return whole(d.wins, games) && Array.isArray(f) && f.length === men && new Set(f).size === men && f.every(x => typeof x === "string" && /^\d{1,4}\.\d{1,3}$/.test(x)) ? {p:Math.round(100 * d.wins / games), n:d.wins} : null; },
    blind:d => { const r = d.rows, n = d.places, worth = (a, b) => Math.round(100 * (3 * a + b) / 45); if (!whole(n, 15)) return null;
      if (r === undefined){ let near = -1; NEAR.forEach(([a, x]) => NEAR.forEach(([b, y]) => NEAR.forEach(([c, z]) => { if (a + b + c === n) near = Math.max(near, x + y + z); }))); return near < 0 ? null : {p:worth(n, 0), to:worth(n, near), n}; }
      if (!Array.isArray(r) || r.length !== 3 || !r.every(x => typeof x === "string" && [...x].sort().join("") === "12345")) return null; const off = [].concat(...r.map(x => [...x].map((c, i) => Math.abs(Number(c) - i - 1)))), right = off.filter(x => x === 0).length; return {p:worth(right, off.filter(x => x === 1).length), n:right}; },
  };
  /* The result of those two in words, the way the ranks say it: "71 and 11", "13 of 15 right" */
  AR.said = (game, league, d) => !d ? "" : game === "perfect" ? d.wins + " and " + (SEASON[league].games - d.wins) : game === "blind" ? d.places + " of 15 right" : "";

  /* ---------- the clock: days turn at 4 am in New York, coin weeks on Monday at 6 am ---------- */
  const plus = (day, n) => new Date(Date.parse(day + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10), today = () => AR.day(), monday = d => plus(d, -((new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7)), week = () => monday(AR.day(AR.now() - 2 * HOUR));
  const nyAt = (day, hr) => { let t = Date.parse(day + "T" + String(hr + 4).padStart(2, "0") + ":00:00Z"); const hour = Number(new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", hour:"numeric", hourCycle:"h23"}).format(new Date(t))); return new Date(t + (hr - hour) * HOUR).toISOString(); };

  /* ---------- the books ---------- */
  const blank = () => ({v:1, xp:0, flame:{days:0, best:0, last:""}, days:{}, rec:{}, badges:[], fresh:[], coins:{week:"", n:START, refill:""}, slips:[], streak:{run:0, best:0}, turns:[], seq:1, f:{picks:0, won:0, lost:0, best_win:0, best_bank:0, legs:0, refills:0}});
  const open = () => { const s = Object.assign(blank(), AR.store.get(KEY) || {}); if (s.coins.week !== week()) s.coins = {week:week(), n:START, refill:s.coins.refill || ""}; return s; };
  const close = s => { Object.keys(s.days).sort().slice(0, -40).forEach(d => delete s.days[d]); s.slips = s.slips.filter(x => x.status === "open").concat(s.slips.filter(x => x.status !== "open").slice(0, 30)); s.turns = s.turns.slice(0, 60); if (!AR.store.set(KEY, s) && !AR.store.set(KEY, thin(s))) full(); document.dispatchEvent(new CustomEvent("exile:pocket")); return s; };
  /* A phone that is full gets a thinner book. One that keeps nothing (a private window, storage switched off) is told so, once: arena.js remembers until the page is closed. */
  const thin = s => Object.assign({}, s, {days:Object.fromEntries(Object.entries(s.days).sort().slice(-8)), slips:s.slips.filter(x => x.status === "open").concat(s.slips.filter(x => x.status !== "open").slice(0, 6)), turns:s.turns.slice(0, 10)});
  let told_ = false; const full = () => { if (told_) return; told_ = true; setTimeout(() => AR.toast("This browser keeps nothing. Coins and results last until you close this page."), 1400); };
  const flame = s => { const d = today(), on = s.flame.last === d || s.flame.last === plus(d, -1); return {days:on ? s.flame.days : 0, best:s.flame.best, today:s.flame.last === d}; };
  const feed = (s, day) => { const d = day || today(); if (s.flame.last >= d) return false; s.flame.days = s.flame.last === plus(d, -1) ? s.flame.days + 1 : 1; s.flame.last = d; s.flame.best = Math.max(s.flame.best, s.flame.days); return true; };
  const facts = s => { const best = k => Math.max(0, ...Object.values(s.rec[k] || {}).map(r => r.top || 0)); return {first:s.f.picks > 0, flame5:s.flame.best >= 5, flame30:s.flame.best >= 30, shift:Object.values(s.days).some(d => SEVEN.filter(g => d[g]).length >= 4), unbeaten:best("perfect") >= 1, mind:best("mystery") >= 7, lie:best("wrongguy") >= 5, grid:best("grid") >= 9, mile:best("higher") >= 20, run5:s.streak.best >= 5, run10:s.streak.best >= 10, hit:s.f.won > 0, six:s.f.legs >= 6, goblin:s.f.best_bank > 5000, broke:s.f.refills > 0}; };
  const medals = (s, quiet) => { const f = facts(s), had = new Set(s.badges.map(b => b.k)), out = BADGES.filter(b => f[b.k] && !had.has(b.k)); out.forEach(b => { s.badges.push({k:b.k, at:new Date(AR.now()).toISOString()}); if (quiet) s.fresh.push(b.k); }); return out.map(b => Object.assign({}, b)); };

  /* ---------- the lines, and what became of a pick ---------- */
  let had = null; const boards = async () => { if (!had || Date.now() - had.at > 15e3){ had = {at:Date.now(), p:EX.call("knockout", {action:"lines"}, true)}; had.p.catch(() => { had = null; }); } const d = await had.p; if (d.now) AR.skew = Math.abs(Date.parse(d.now) - Date.now()) > 20 * 60e3 ? Date.parse(d.now) - Date.now() : 0; return d.boards || []; };
  const gone = new Map(); const byLine = async ids => { const list = await boards(), miss = ids.filter(i => !list.some(b => b.id === i) && !gone.has(i)); if (miss.length){ try { const r = await EX.call("knockout", {action:"lines", boards:miss.slice(0, 12)}, true); (r.boards || []).forEach(b => { if (miss.includes(b.id)) gone.set(b.id, b); }); } catch (_) {} } const m = new Map(); list.concat([...gone.values()]).forEach(b => [].concat(b.lines || [], b.more || []).forEach(l => m.set(b.id + "|" + l.id, l))); return m; };
  const hit = (p, l) => !l ? (AR.now() - Date.parse(p.starts) > 120 * HOUR ? .5 : null) : l.label !== p.label || Number(l.line) !== Number(p.line) ? .5 : l.result === "void" ? .5 : l.result ? (l.result === p.s ? 1 : 0) : AR.now() - Date.parse(p.starts) > 120 * HOUR ? .5 : null;
  AR.grade = hit;      /* the group parlay asks the same judge (parlay.js) */
  const settle = (got, stake, up) => { const n = got.filter(g => g !== .5).length, L = up ? UPS : PAYS; if (got.includes(0)) return {status:"lost", mult:L[n], paid:0}; if (n < 2) return {status:"void", mult:1, paid:stake}; return got.includes(null) ? null : {status:"won", mult:L[n], paid:stake * L[n]}; };
  const grade = (s, m) => {
    let moved = false;
    const at = AR.now(); s.slips.filter(x => x.status === "open").forEach(x => { const got = x.picks.map(p => hit(p, m.get(p.b + "|" + p.l))), r = settle(got, x.stake, x.up); if (!r) return; moved = true; Object.assign(x, r, {got, over:at}); if (x.week === s.coins.week || r.status === "won") s.coins.n += r.paid; /* a win pays whenever it is looked at, also after Monday. A stake that comes back belongs to its own week */ if (r.status === "won"){ s.xp += XP.slip; s.f.won++; s.f.best_win = Math.max(s.f.best_win, r.paid); s.f.legs = Math.max(s.f.legs, got.filter(g => g === 1).length); } else if (r.status === "lost") s.f.lost++; s.f.best_bank = Math.max(s.f.best_bank, START, s.coins.n); });
    s.turns.slice().reverse().forEach(t => { if (t.result) return; const g = hit(t.pick, m.get(t.pick.b + "|" + t.pick.l)); if (g === null) return; moved = true; t.result = g === 1 ? "hit" : g === 0 ? "miss" : "void"; if (g === 1){ s.streak.run++; s.xp += XP.hit; s.streak.best = Math.max(s.streak.best, s.streak.run); } else if (g === 0) s.streak.run = 0; t.run = s.streak.run; });
    if (moved) medals(s, true); return moved;
  };
  const pickView = (p, m, done) => { const l = m.get(p.b + "|" + p.l), v = l && l.label === p.label ? l : null; return Object.assign({}, p, {starts:v ? v.starts : p.starts, now:v ? v.now : null, hit:done === undefined ? hit(p, l) : done}, v && v.result === "void" ? {why:v.why || null} : null); };
  /* What a slip is worth to somebody who wants out this second: stake x multiplier x the chance of every pick that is not decided x .95, whole coins. x: a slip as a page has it. now.p is the chance of side a.
     null, there is no price: nothing has begun, one missed, all is decided, or a game is on and nobody says how it stands (six minutes after the start that is no coin flip any more). Never exactly the stake: that is how the books tell it from a void */
  const price = x => {
    const P = (x && x.picks) || [], t = AR.now(), on = p => Date.parse(p.starts) <= t; if (!x || x.status !== "open" || P.some(p => p.hit === 0) || !P.some(p => p.hit === null) || !P.some(p => p.hit === 1 || on(p)) || P.filter(p => p.hit !== .5).length < 2) return null;
    let c = 1; for (const p of P) if (p.hit === null){ const a = p.now && p.now.p, known = typeof a === "number" && Number.isFinite(a); if (!known && on(p) && t - Date.parse(p.starts) >= 6 * 60e3) return null; c *= !known ? .5 : p.s === "a" ? a : 1 - a; }
    const n = Math.max(1, Math.floor(x.stake * x.mult * c * .95 + 1e-9)); return n === x.stake ? n + 1 : n;
  };
  AR.cash = price;
  /* A slip somebody got out of (out) is over, its open picks are not: they say how it stands with them, so a page can tell how it would have ended */
  const slipView = (x, m) => { const live = x.status === "open", picks = x.picks.map((p, i) => pickView(p, m, live || (x.out && x.got[i] === null) ? undefined : x.got[i])), mult = live ? (x.up ? UPS : PAYS)[picks.filter(p => p.hit !== .5).length] : x.mult, v = {id:x.id, at:x.at, week:x.week, stake:x.stake, mult, win:x.stake * mult, status:x.status, picks, paid:x.paid || 0}; if (x.up) v.boost = true; if (x.out) v.out = x.out; if (live) v.cash = price(v); return v; };
  const turnView = (t, m) => t ? Object.assign({id:t.id, at:t.at}, pickView(t.pick, m, t.result === "hit" ? 1 : t.result === "miss" ? 0 : t.result === "void" ? .5 : undefined), {result:t.result || null, run:t.run === undefined ? null : t.run}) : null;
  const no = (t, status) => { const e = new Error(t); if (status) e.status = status; return e; }, say = (ok, t) => { if (!ok) throw no(t, 400); };
  /* A result the way the server reads it: what does not add up there is not kept here either */
  const whole = (v, most) => Number.isInteger(v) && v >= 0 && v <= most;
  const read = (b, day) => {
    const g = GAMES[b.game], p = b.points, d = b.detail && typeof b.detail === "object" && !Array.isArray(b.detail) ? b.detail : {}, told = g && d[g.part]; say(g, "That game does not exist."); say(b.league === "nfl" || b.league === "nba", "Pick NFL or NBA."); say(day === today() || day === plus(today(), -1), "That game is from another day.");
    say(whole(p, g.max) && (told === undefined || whole(told, g.most)), "That score does not add up."); say(JSON.stringify(d).length <= 1500, "That is too much to save."); if (COUNT[b.game]){ const c = COUNT[b.game](d, b.league); say(c && c.n === told && p >= c.p && p <= (c.to === undefined ? c.p : c.to), "That score does not add up."); } const lost = p === 0 || (b.game === "mystery" && d.won === false);
    const n = lost ? 0 : COUNT[b.game] ? told : told || {mystery:8, wrongguy:Math.round(p / 20), grid:Math.min(9, Math.ceil(p / 100)), higher:Math.floor(p / 10), path:Math.ceil(p / 34), huddle:Math.min(4, Math.ceil(p / 10)), five:p}[b.game]; return {g, p, d, xp:lost ? 0 : EARN[b.game](n, p), top:b.game === "perfect" ? +(n === SEASON[b.league].games) : b.game === "mystery" ? (lost || !told ? 0 : 9 - n) : n};
  };
  const take = async (raw, slip) => {
    say(Array.isArray(raw) && raw.length >= (slip ? 2 : 1) && raw.length <= (slip ? 6 : 1), slip ? "Pick 2 to 6." : "Pick one."); const list = await boards(), men = new Set(), used = new Set(), games = new Set();
    const out = raw.map(x => { const b = list.find(z => z.id === x.b), l = b && [].concat(b.lines || [], b.more || []).find(z => z.id === x.l); say(l && (x.s === "a" || x.s === "b"), "One of those lines is gone. Reload the page."); say(!used.has(x.b + x.l), "Each line only once."); say(!AR.shut_(l), l.label + (AR.now() >= Date.parse(l.starts) ? " has started. Pick another one." : " is closed. Pick another one."));
      const man = l.kind === "prop" ? l.who + l.game : ""; say(!man || !men.has(man), "One pick a player. You have " + l.who + " twice."); used.add(x.b + x.l); men.add(man); games.add(l.game); const v = AR.view(l); return {b:x.b, l:x.l, s:x.s, label:l.label, league:l.league || b.league, t:v.mine || "", num:l.card ? l.card.n || "" : "", pos:l.card ? l.card.pos || "" : "", starts:l.starts, who:l.who, what:l.what, line:l.line, kind:l.kind, say:l[x.s], teams:v.t, game:l.game, pid:l.pid || null}; });
    say(!slip || games.size >= 2, "Pick from at least two different games."); return out;
  };

  /* The boost: any three different daily games of a day charge one, it goes on one slip of that day and is gone at 4 am. Nothing is written down for it, the book knows: what was played today, and whether
     a slip from today has it (up). A slip that came back whole gives it back, one that was cashed out does not. */
  const played = (s, d) => Object.keys(GAMES).filter(g => Object.keys((s.days[d] || {})[g] || {}).length).length, from = x => { const t = Date.parse(x.at); return t ? AR.day(t) : ""; };
  const boost = s => { const d = today(), done = played(s, d), used = s.slips.some(x => x.up && (x.status !== "void" || x.out) && from(x) === d); return {need:CHARGE, done, have:done >= CHARGE && !used, used, pays:Object.fromEntries(UPS.map((x, i) => [i, x]).slice(2)), until:AR.nextDay()}; };

  /* ---------- the same actions as the server ---------- */
  const of_ = (s, seven, f) => Object.fromEntries(Object.entries(s.days[today()] || {}).filter(([g]) => SEVEN.includes(g) === seven).map(([g, l]) => [g, Object.fromEntries(Object.entries(l).map(([k, r]) => [k, f(r)]))]));
  const me = s => ({now:new Date(AR.now()).toISOString(), day:today(), week:week(), next_day:AR.nextDay(), me:null, pocket:true, xp:s.xp, level:AR.level(s.xp), flame:flame(s), coins:s.coins.n, played:of_(s, true, r => r.points), today:of_(s, true, r => r.detail), more:of_(s, false, r => ({points:r.points, detail:r.detail})), counts:Object.keys(GAMES),
    badges:s.badges, "new":s.fresh.map(k => BADGES.find(b => b.k === k)).filter(Boolean), records:{games:Object.fromEntries(Object.entries(s.rec).map(([g, l]) => [g, Object.fromEntries(Object.entries(l).map(([k, r]) => [k, {best:r.best, days:r.days, total:r.total}]))])), slips:{won:s.f.won, lost:s.f.lost, best_win:s.f.best_win, best_bank:s.f.best_bank}, streak:{run:s.streak.run, best:s.streak.best}, knockout:{rounds:0, survived:0, exiled:0, perfect:0, won:0}}, groups:[], open:s.slips.filter(x => x.status === "open").length, boost:boost(s)});
  const waiting = s => s.slips.some(x => x.status === "open" && x.picks.some(p => Date.parse(p.starts) < AR.now())) || s.turns.some(t => !t.result && Date.parse(t.pick.starts) < AR.now());
  const linesOf = s => byLine([...new Set([].concat(...s.slips.slice(0, 20).map(x => x.picks.map(p => p.b)), s.turns.slice(0, 20).map(t => t.pick.b)))]);
  const DO = {
    async me(b){ let s = open(); if (b.seen){ s.fresh = []; close(s); } else if (waiting(s)){ try { const m = await linesOf(s); s = open(); if (grade(s, m)) close(s); } catch (_) {} } return me(s); },      /* read again after waiting: something may have been put in meanwhile, here or in another tab */
    async score(b){
      const day = b.day || today(), {g, p, d, xp, top} = read(b, day), s = open(), all = s.days[day] = s.days[day] || {}, first = !Object.values(all).some(l => Object.keys(l).length), at = all[b.game] = all[b.game] || {}, was = at[b.league], before = played(s, day), sum = () => g.best ? Math.min(100, Object.values(at).reduce((n, r) => n + r.xp, 0)) : 0, had = sum(); let gained = 0;      /* a game that can be played all day gives 100 xp a day, both leagues together */
      if (!was || (g.best && p > was.points)){
        at[b.league] = {points:p, detail:d, xp:Math.max(xp, was ? was.xp : 0)}; gained = Math.max(0, g.best ? sum() - had : xp) + (first ? XP.first : 0); s.xp += gained; const r = (s.rec[b.game] = s.rec[b.game] || {})[b.league] = (s.rec[b.game][b.league] || {best:0, days:0, total:0, top:0}); r.best = Math.max(r.best, p); r.total += p - (was ? was.points : 0); if (!was){ r.days++; feed(s, day); } r.top = Math.max(r.top || 0, top); }
      const badges = medals(s), c = boost(s); close(s); return {pocket:true, game:b.game, league:b.league, day, points:at[b.league].points, xp:s.xp, gained, level:AR.level(s.xp), flame:flame(s), badges, rank:null, of:null, first, boost:Object.assign({need:CHARGE, done:c.done}, c.have && day === today() && before < CHARGE ? {have:true} : null)};
    },
    async slips(){ const m = await linesOf(open()), s = open(); if (grade(s, m)) close(s); return {now:new Date(AR.now()).toISOString(), pocket:true, week:s.coins.week, ends:nyAt(plus(s.coins.week, 7), 6), coins:s.coins.n, start:START, open:s.slips.filter(x => x.status === "open").map(x => slipView(x, m)), done:s.slips.filter(x => x.status !== "open").sort((x, y) => (y.over || 0) - (x.over || 0) || y.id - x.id).map(x => slipView(x, m)), ranks:[], me:null, of:0, group:null, last:null, refill:{can:refillOk(s), coins:200, next:s.coins.refill === today() ? AR.nextDay() : null}, pays:Object.fromEntries(PAYS.map((x, i) => [i, x]).slice(2)), stakes:[10, 500], boost:boost(s)}; },
    async slip(b){ const n = b.stake, picks = await take(b.picks, true); say(Number.isInteger(n) && n >= 10 && n <= 500, "Stake 10 to 500 coins."); const s = open(), up = b.boost === true; say(!up || boost(s).have, "No boost left today. Three daily games charge the next one."); say(up || !s.slips.some(x => x.status === "open" && !x.up && keyOf(x.picks) === keyOf(picks)), "That slip is in already."); say(s.slips.filter(x => x.status === "open").length < 30, "You have 30 slips open. Let one finish first."); say(s.coins.n >= n, "You have " + s.coins.n + " coins left. Stake less.");
      s.coins.n -= n; const x = {id:s.seq++, at:new Date(AR.now()).toISOString(), week:s.coins.week, stake:n, status:"open", picks}; if (up) x.up = 1; s.slips.unshift(x); s.f.picks++; feed(s); const badges = medals(s); close(s); return {now:x.at, pocket:true, week:x.week, coins:s.coins.n, slip:slipView(x, new Map()), badges, flame:flame(s)}; },
    /* Out with it: the coins of this second, and the slip is over. Not won and not lost. The coins belong to the week of the slip, like a stake that comes back */
    async cash(b){ const see = b.see === undefined ? 0 : b.see, id = Math.floor(Number(b.id) || 0); say(whole(see, 1e6), "That price looks odd. Try again."); say(id > 0, "That slip is not valid."); had = null; /* the lines of this second, not the ones from a moment ago */ const m = await linesOf(open()), s = open(); if (grade(s, m)) close(s); const x = s.slips.find(q => q.id === id), now = new Date(AR.now()).toISOString(); if (!x) throw no("That slip was not found.", 404); if (x.status !== "open") throw no("That slip is done already.", 409); const v = slipView(x, m), n = v.cash; if (n === null) throw no("The price is on hold for a moment. Try again.", 409); if (n < see) return {now, pocket:true, moved:n};
      Object.assign(x, {status:"void", out:n, paid:n, mult:v.mult, got:v.picks.map(p => p.hit), over:AR.now()}); if (x.week === s.coins.week) s.coins.n += n; s.f.best_bank = Math.max(s.f.best_bank, START, s.coins.n); medals(s, true); close(s); return {now, pocket:true, week:s.coins.week, coins:s.coins.n, slip:slipView(x, m), took:n}; },
    async refill(){ const s = open(); say(s.coins.n < 10, "You still have coins. Use those first."); say(s.coins.refill !== today(), "One refill a day. Come back tomorrow."); say(refillOk(s), "You still have a slip open. Wait for it to finish."); s.coins.n += 200; s.coins.refill = today(); s.f.refills++; const badges = medals(s); close(s); return {now:new Date(AR.now()).toISOString(), pocket:true, week:s.coins.week, coins:s.coins.n, refill:{can:false, coins:200, next:AR.nextDay()}, badges}; },
    async streak(){ const m = await linesOf(open()), s = open(); if (grade(s, m)) close(s); return {now:new Date(AR.now()).toISOString(), pocket:true, run:s.streak.run, best:s.streak.best, live:turnView(s.turns.find(t => !t.result), m), last:s.turns.filter(t => t.result).slice(0, 20).map(t => turnView(t, m)), ranks:[], me:null, of:0}; },
    async streak_pick(b){ const [pick] = await take([b], false), m = await linesOf(open()), s = open(); if (grade(s, m)) close(s); const live = s.turns.find(t => !t.result); say(!live || Date.parse(live.pick.starts) > AR.now(), "You have a pick riding. Wait for it to finish."); if (live) s.turns.splice(s.turns.indexOf(live), 1); s.turns.unshift({id:live ? live.id : s.seq++, at:new Date(AR.now()).toISOString(), pick}); s.f.picks++; feed(s); const badges = medals(s); close(s); return Object.assign(await DO.streak(), {badges, flame:flame(s)}); },
    async ranks(b){ const s = open(), day = today(), g = b.game, mine = g === "xp" ? s.xp : g === "slips" ? (b.span === "all" ? s.f.best_bank : s.coins.n) : g === "streak" ? (b.span === "day" ? s.streak.run : s.streak.best) : b.span === "day" ? ((s.days[day] || {})[g] || {})[b.league] && s.days[day][g][b.league].points : ((s.rec[g] || {})[b.league] || {}).total; return {now:new Date(AR.now()).toISOString(), pocket:true, game:g, league:b.league || "all", span:b.span, group:null, rows:[], me:mine ? {rank:null, points:mine, extra:g === "xp" ? AR.level(s.xp).name : b.span === "day" && COUNT[g] ? AR.said(g, b.league, s.days[day][g][b.league].detail) : ""} : null, of:0, waiting:[]}; },
  };
  const keyOf = picks => picks.map(p => p.b + p.l + p.s).sort().join(), refillOk = s => s.coins.n < 10 && s.coins.refill !== today() && !s.slips.some(x => x.status === "open" && x.week === s.coins.week);

  /* ---------- who answers? ----------
     config.js says whether the arcade server is up (window.EXILE.arcade). With it up and a login, the server. Otherwise this device.
     Rankings and the chat only live on the server. */
  AR.arcadeUp = () => !!(window.EXILE && window.EXILE.arcade);
  const nap = ms => new Promise(ok => setTimeout(ok, ms)), LIMIT = 15e3, READS = new Set(["me", "slips", "streak", "ranks", "chat"]), OUT = "Your login ran out. Log in again. Nothing is lost.";
  const once = (action, b) => READS.has(action) ? AR.patient(() => EX.call("arcade", Object.assign({action}, b), true), {late:"That took too long. Check your internet and try again."}) : Promise.race([EX.call("arcade", Object.assign({action}, b), true), nap(LIMIT).then(() => { throw no("That took too long. Check your internet and try again."); })]);
  /* A login the server does not take any more is made new once. "me" does not say no, it answers as for a stranger. */
  const ask = async (action, b) => {
    const go = async () => { const r = await once(action, b); if (action === "me" && !r.me && await EX.token().catch(() => null)) throw no(OUT, 401); return r; };
    try { return await go(); } catch (e) { if (e.status !== 401 || !EX.sb) throw e; const r = await EX.sb.auth.refreshSession().catch(() => null); if (!r || r.error || !r.data || !r.data.session) throw no(OUT, 401); try { return await go(); } catch (x) { throw x.status === 401 ? no(OUT, 401) : x; } }
  };
  /* The login is still on this phone, it could just not be checked right now (no connection). That is not the same as nobody being signed in. */
  const inside = () => { try { return !!(EX.sb && localStorage.getItem(EX.sb.auth.storageKey)); } catch (_) { return false; } };

  /* ---------- a game the server does not know yet ----------
     A page can be newer than the function behind it. "me" says which games the server counts (counts, from its version 2 on; before that it knows the seven). A result of another
     game stays on this phone and counts here, the person sees it on top of what the account has, and it goes up by itself, like everything that waits, as soon as the server says
     it knows that game. Nobody is told about it: nothing went wrong. Its ranking is the one of this phone until then. */
  const KNOWN = "arcade_counts", knows = g => !GAMES[g] || (AR.store.get(KNOWN) || SEVEN).includes(g), odd = s => waits(s).filter(x => !knows(x.game));
  const hear = m => { const l = m && Array.isArray(m.counts) ? m.counts : null, news = String(l) !== String(AR.store.get(KNOWN) || null); if (news) AR.store.set(KNOWN, l); return news; };
  const asks = async g => { if (!knows(g)) await once("me", {}).then(hear).catch(() => {}); return knows(g); };
  const older = (e, b) => { if (e.status !== 400 || !COUNT[b.game] || !/game does not exist/.test(e.message)) return false; AR.store.set(KNOWN, null); return true; };      /* the version before is back */
  const plusOdd = r => { const s = open(), x = odd(s).reduce((n, q) => n + s.days[q.day][q.game][q.league].xp, 0); if (x){ r.xp += x; r.level = AR.level(r.xp); } return r; };
  const over = m => {
    const s = open(), my = me(s), b = !knows("perfect") && s.badges.find(x => x.k === "unbeaten"); if (!m.me) return m; m.more = m.more || {};
    Object.keys(GAMES).filter(g => !knows(g)).forEach(g => { if (my.more[g]) m.more[g] = my.more[g]; if (my.records.games[g]) m.records.games[g] = my.records.games[g]; });
    if (b && !m.badges.some(x => x.k === b.k)) m.badges.push(b); return plusOdd(m);
  };
  const stay = async b => { const m = await ask("me", {}), was = over(copy(m)), r = await DO.score(b), s = open(), q = ((s.days[r.day] || {})[r.game] || {})[r.league]; if (q && !q.up){ q.quiet = 1; close(s); } delete r.boost; const now = over(m); return Object.assign(r, {xp:now.xp, gained:now.xp - was.xp, level:now.level, flame:m.flame, badges:r.badges.filter(x => !was.badges.some(y => y.k === x.k))}); };

  /* ---------- from this phone to the account ----------
     Whoever played before they signed up keeps it: the daily games of the last seven days go up, each on its own day (the server counts nothing
     twice), and so do the slips and the streak pick whose games have not started. Coins, finished slips and the run stay behind: this phone graded
     those by itself, and an account starts with 1,000 coins like everybody's. The same road takes up a result that could not be saved right away. */
  const alone = fn => navigator.locks && navigator.locks.request ? navigator.locks.request("exile pocket", fn) : fn(), wrong = e => e.status === 400 || e.status === 409;
  const waits = s => Object.keys(s.days).sort().filter(d => d >= plus(today(), -7)).flatMap(day => Object.keys(s.days[day]).flatMap(game => Object.keys(s.days[day][game]).filter(l => !s.days[day][game][l].up).map(league => ({game, league, day, points:s.days[day][game][league].points, detail:s.days[day][game][league].detail || {}}))));
  const early = p => Date.parse(p.starts) > AR.now() + 3e3; let lifting = null, rest = 0;
  const full_ = () => EX.house ? EX.house.left("arcade") : 0;      /* a full house (app.js): what waits here waits longer every time */
  const lift = () => lifting || (Date.now() < rest || full_() ? Promise.resolve() : (lifting = alone(async () => {
    const new_ = !AR.store.get("pocket_in") && odd(open())[0]; if (new_) await asks(new_.game);      /* somebody who just signed up: everything in one go */
    const s0 = open(), list = waits(s0).filter(x => knows(x.game)), ride = s0.slips.filter(x => x.status === "open" && !x.left).reverse(), turn = s0.turns.find(t => !t.result && !t.left); if (!list.length && !ride.length && !turn) return;
    const n = AR.store.get("ko_name"), who = n && String(n).trim().length > 1 ? {name:n} : {}, t = {games:0, xp:0, slips:0, streak:0, left:0}; let last = null, late = 0;
    for (let i = 0; i < list.length;){
      const lot = [list[i++]]; let size = JSON.stringify(lot).length; while (i < list.length && size + JSON.stringify(list[i]).length < 5000){ size += JSON.stringify(list[i]).length + 1; lot.push(list[i++]); }
      const r = await ask("bring", Object.assign({results:lot}, who)), s = open(); let own = 0; last = r; t.xp += r.gained; lot.forEach(x => { const q = ((s.days[x.day] || {})[x.game] || {})[x.league]; if (!q || q.points !== x.points) return; if (q.held) late++; else if (!q.quiet) own++; q.up = 1; delete q.held; delete q.quiet; }); t.games += Math.min(own, r.took); close(s);
    }
    const drop = (id, key, back) => { const s = open(), i = s[key].findIndex(x => x.id === id); if (i < 0) return; if (back){ if (s[key][i].week === s.coins.week) s.coins.n += s[key][i].stake || 0; s[key].splice(i, 1); } else s[key][i].left = 1; close(s); };
    for (const x of ride){ let ok = x.picks.every(early); const up = o => ask("slip", Object.assign({picks:x.picks.map(p => ({b:p.b, l:p.l, s:p.s})), stake:x.stake}, o, who)); if (ok) try { await (x.up ? up({boost:true}).catch(e => { if (e.status !== 400) throw e; return up(); }) : up()); } catch (e) { if (!wrong(e)) throw e; ok = e.status === 409; } drop(x.id, "slips", ok); if (ok) t.slips++; else t.left++; }
    if (turn){ let ok = early(turn.pick); if (ok) try { if ((await ask("streak")).live) ok = false; else await ask("streak_pick", Object.assign({b:turn.pick.b, l:turn.pick.l, s:turn.pick.s}, who)); } catch (e) { if (!wrong(e)) throw e; ok = false; } drop(turn.id, "turns", ok); if (ok) t.streak = 1; else t.left++; }
    if (late) AR.toast(late > 1 ? "Your results are saved." : "Your result is saved."); if (t.games || t.slips || t.streak || t.left){ t.level = last && last.level; t.back = !!AR.store.get("pocket_in") || !!last && last.xp > t.xp; AR.store.set("pocket_tale", t); setTimeout(tale, 900); }
  }).catch(e => { rest = Date.now() + Math.max(15e3, full_()); throw e; }).finally(() => { lifting = null; })));
  /* Said once, after a login, when nothing else is open */
  const tale = () => {
    const t = AR.store.get("pocket_tale"); if (!t) return; if (AR.open() || document.hidden || AR.busy){ setTimeout(tale, 1500); return; } AR.store.set("pocket_tale", null); const p = (...x) => AR.h("p", "sub", ...x), b = x => EX.el("b", null, x), won = [];
    if (t.games) won.push(b(AR.plural(t.games, "game")), " and ", b(AR.num(t.xp) + " xp"), " came along." + (t.level ? " You are level " + t.level.n + ", " + t.level.name + "." : "")); const rode = [t.slips ? AR.plural(t.slips, "open slip") : "", t.streak ? "your streak pick" : ""].filter(Boolean).join(" and ");
    AR.sheet(t.games || rode ? "It came with you" : "You are in", won.length ? p(...won) : null, rode ? p(rode.replace(/^y/, "Y") + (t.slips + t.streak > 1 ? " are" : " is") + " on your account now.") : null, t.left ? p((t.left > 1 ? AR.plural(t.left, "pick or slip", "picks and slips") + " were" : "One pick or slip was") + " already in play. Those stay behind.") : null, p(t.back ? "Your coins, your run and your slips are where you left them." : "Coins, runs and finished slips start fresh for everybody, so nobody gets a head start. You get 1,000 coins a week."), AR.btn("Let's go", "btn btn--wide is-go", () => AR.shut()));
  };
  if (AR.store.get("pocket_tale")) setTimeout(tale, 1200);
  let later = 0; const soon = () => { clearTimeout(later); later = setTimeout(() => { if (waits(open()).some(x => knows(x.game))) EX.token().then(t => t && lift()).catch(soon); }, Math.max(20e3, full_()) + 2e4 * Math.random()); }; addEventListener("online", () => { rest = 0; if (AR.arcadeUp() && waits(open()).some(x => knows(x.game))) EX.token().then(t => t && lift()).catch(() => {}); });

  /* Something went wrong on the way. A result is kept here and goes up later. For the rest we look whether it was done after all before anybody pays twice. */
  const hold = async b => { const r = await DO.score(b), s = open(), q = ((s.days[r.day] || {})[r.game] || {})[r.league]; if (q && !q.up){ q.held = 1; close(s); } return r; };
  async function mend(action, b, e){
    const lost = !e.status || e.status >= 500, now = () => new Date(AR.now()).toISOString();
    if (action === "score" && !wrong(e)){ await hold(b); rest = 0; soon(); AR.toast(e.status === 401 ? "Your login ran out. This result is safe on this phone. Log in and it counts." : "That did not save yet. The result is safe on this phone and goes up by itself.", true); throw e; }
    if ((e.was === 402 || e.was === 429) && action !== "score" && !READS.has(action)) throw Object.assign(no(action === "slip" ? "Everybody is here at once. No coins were taken, your slip stays right here. Give it another tap in a minute." : action === "cash" ? "Everybody is here at once. Your slip is still riding. Give it another tap in a minute." : e.message, e.status), {full:true, was:e.was});      /* a full house turned it away at the door: nothing was done, so there is nothing to look up. After a 5xx nobody knows, that one is looked up like before */
    if (action === "slip" && lost){ const r = await ask("slips").catch(() => null), x = r && r.open.find(q => keyOf(q.picks) === keyOf(b.picks) && !q.boost === !b.boost); if (x) return {now:now(), week:r.week, coins:r.coins, slip:x, badges:[]}; throw no(r ? "That did not go through. No coins were taken. Try again." : "The connection dropped. Look at My slips before you try again.", e.status); }
    if (action === "cash" && lost){ const r = await ask("slips").catch(() => null), x = r && [].concat(r.open, r.done).find(q => q.id === Number(b.id)); if (x && x.out) return {now:now(), week:r.week, coins:r.coins, slip:x, took:x.out}; if (x && x.status !== "open") throw no("That slip is done already.", 409); throw no(x ? "That did not go through. Your slip is still riding." : "The connection dropped. Look at My slips before you try again.", e.status); }
    if (action === "refill" && lost){ const r = await ask("slips").catch(() => null); if (r && r.refill.next && r.coins >= r.refill.coins) return {now:now(), week:r.week, coins:r.coins, refill:r.refill, badges:[]}; }
    if (action === "streak_pick" && lost){ const r = await ask("streak").catch(() => null); if (r && r.live && r.live.b === b.b && r.live.l === b.l && r.live.s === b.s) return Object.assign(r, {badges:[]}); throw no(r ? "That pick did not go through. Tap it again." : "The connection dropped. Reload the page to see if your pick is in.", e.status); }
    if (e.status === 401 && ["slip", "cash", "refill", "streak_pick", "say", "name"].includes(action) && !AR.open() && AR.login) setTimeout(() => { if (!AR.open()) AR.login({title:"Log in again", text:"Your login ran out. Your coins, level and slips are safe.", done:() => location.reload()}); }, 1200);
    throw e;
  }
  const mine = "pocket_in"; let told = false;
  AR.arcade = async (action, body) => {
    const b = Object.assign({}, body || {}), here = () => { if (!DO[action]) throw AR.arcadeUp() ? no("Log in first.", 401) : no("That opens soon."); return DO[action](b); }; if (!AR.arcadeUp()) return here();
    if (!await EX.token().catch(() => null)){
      if (inside()){ if (action === "score") await mend(action, b, no("No connection right now. Try again in a moment.")); throw no("No connection right now. Try again in a moment."); }
      if (!told && AR.store.get(mine)){ told = true; let said = false; try { said = !!sessionStorage.getItem("exile_out"); sessionStorage.setItem("exile_out", "1"); } catch (_) {} if (!said) setTimeout(() => AR.toast("You are logged out. Your coins and level are safe. Log in to see them."), 1200); }
      if (action === "ranks" && await asks(b.game)) try { return await once(action, b); } catch (e) { if (!older(e, b)) throw e; } return here();
    }
    await Promise.race([lift().catch(() => {}), nap(5000)]); const keep = () => action === "score" ? stay(b) : here();
    try {
      if ((action === "score" || action === "ranks") && !await asks(b.game)) return await keep();
      let r; try { r = await ask(action, b); } catch (e) { if (!older(e, b)) throw e; return await keep(); }
      if (!AR.store.get(mine)) AR.store.set(mine, 1); if (action === "score") return plusOdd(r); if (action !== "me") return r;
      if (hear(r) && waits(open()).some(x => knows(x.game))){ await lift().catch(() => {}); r = await ask("me", b).catch(() => r); } return over(r);      /* the server has just learned a game: what waited for that goes up now */
    } catch (e) { return mend(action, b, e); }
  };
  /* The flame somebody shares with a friend (/flame): "strip" goes under a result, "row" on the front page and on /me. null when no fire burns on this phone, then nothing is loaded */
  AR.flame = kind => { const s = AR.store.get("flame"); if (!s || !s.F || !Object.values(s.F).some(x => x && x.me)) return null; const at = AR.h("div", "flp-at"), go = () => window.FLP ? FLP[kind](at) : at.remove(); at.style.cssText = "grid-column:1/-1;min-height:76px"; if (window.FLP) go(); else { const n = EX.el("script"); n.src = "/flame-strip.js"; n.onload = go; n.onerror = () => at.remove(); document.head.append(n); } return at; };
  /* What a daily game shows when it is over: xp counting up, a level bar, new badges. r: the answer of "score". Hand the node to the result screen. */
  AR.prize = r => {
    const {h, el} = {h:AR.h, el:EX.el}, l = r.level, to = l.next ? (r.xp - l.at) / (l.next - l.at) : 1, was = l.next ? Math.max(0, (r.xp - (r.gained || 0) - l.at) / (l.next - l.at)) : 1, bar = h("span", "meter", el("i")), n = el("b", "n"), box = h("div", "prize pan");
    bar.style.setProperty("--v", was * 100 + "%"); const pic = h("span", "prize__l", window.STK ? STK.level(l.n) : null);
    box.append(pic, h("div", "prize__t", h("div", "prize__h", el("strong", null, l.name), h("span", "prize__x", n, " xp")), bar, el("small", null, l.next ? AR.num(l.next - r.xp) + " xp to " + LEVELS[l.n][0] : "The top. Nothing above this.")));
    if (r.flame && r.flame.days) box.append(h("span", "prize__f", window.STK ? STK.flame(r.flame.days) : null, el("small", null, AR.plural(r.flame.days, "day"))));
    n.textContent = r.gained ? "+0" : AR.num(r.xp); if (!r.gained) bar.style.setProperty("--v", Math.min(1, to) * 100 + "%"); else setTimeout(() => { bar.style.setProperty("--v", Math.min(1, to) * 100 + "%"); AR.roll(n, 0, r.gained || 0, v => "+" + Math.round(v)); }, 250);
    if (r.badges && r.badges.length) box.append(h("div", "prize__b", ...r.badges.map(b => h("span", null, window.STK ? STK.badge(b.k, true) : null, h("span", null, el("b", null, b.name), el("small", null, b.text))))));
    /* the battery of the boost: this game may have filled a cell, and the one that charged it gets a big moment, once a day (boost.js). Nothing to say, no row: a fourth game, or an older server */
    const c = r.boost; if (c && c.done <= c.need && (c.done < c.need || c.have)){
      const at = h("div"), go = () => { const n = window.BST && BST.row(c, {where:"prize"}); if (!n) return at.remove(); at.append(n); if (c.have) setTimeout(() => { if (box.isConnected && !AR.open() && !AR.busy) BST.full(c); }, 1600); };
      at.style.cssText = "grid-column:1/-1;min-height:76px"; box.append(at); if (window.BST) go(); else { const s = el("script"); s.src = "/boost.js"; s.onload = go; s.onerror = () => at.remove(); document.head.append(s); }
    }
    /* somebody who shares a fire with a friend: is it safe for today (flame-strip.js) */
    const fire = SEVEN.includes(location.pathname.slice(1)) && AR.flame("strip"); if (fire) box.append(fire);
    /* somebody who sits at a table of /seven sees how it looks there now (seven-strip.js) */
    const seat = AR.store.get("seven"); if (SEVEN.includes(location.pathname.slice(1)) && seat && seat.T && Object.values(seat.T).some(x => x && x.me)){ const at = h("div"), go = () => { if (window.S7P) S7P.strip(at); }; at.style.cssText = "grid-column:1/-1;min-height:70px"; box.append(at); if (window.S7P) go(); else { const s = el("script"); s.src = "/seven-strip.js"; s.onload = go; s.onerror = () => at.remove(); document.head.append(s); } }
    /* everybody else sees who they just passed in their division (climb.js). Never both strips, so the result stays in sight */
    else if (!fire) { const at = h("div"), go = () => { if (window.CLB) CLB.strip(at, r); else at.remove(); }; at.style.cssText = "grid-column:1/-1;min-height:70.5px"; box.append(at); if (window.CLB) go(); else { const s = el("script"); s.src = "/climb.js"; s.onload = go; s.onerror = () => at.remove(); document.head.append(s); } }
    return box;
  };
})();
