/* The arcade in your pocket: coins, slips, the streak, xp, levels, badges and daily results, kept on this device for anybody who has no
   login (or while the arcade server is not up). Same questions, same answers as the server's function "arcade", so a page never has to know
   who answered:  const me = await AR.arcade("me")   await AR.arcade("score", {game, league, day, points, detail})   ...
   Rules are the server's (exile-server, functions/arcade/logic.ts). What is new on the server goes here too.
   Loads after arena.js. The answers it gives itself have pocket:true. */
(function(){
  "use strict";
  const KEY = "pocket", START = 1000, PAYS = [1, 1, 3, 6, 10, 20, 40], HOUR = 3600e3, XP = {first:10, slip:40, hit:15}, copy = x => JSON.parse(JSON.stringify(x));
  const LEVELS = [["Rookie", 0], ["Practice squad", 100], ["Backup", 300], ["Starter", 700], ["Captain", 1500], ["Pro Bowler", 3000], ["All Pro", 6000], ["MVP", 12000], ["Hall of Famer", 25000], ["GOAT", 50000]];
  const BADGES = [["first", "On the board", "Make your first pick."], ["exiled", "Sent packing", "Get exiled for the first time."], ["back", "Back from the dead", "Come back from exile."], ["perfect", "Hat trick", "Hit all three picks in one knockout round."], ["egg", "Goose egg", "Miss all three picks in one knockout round."], ["ghost", "Ghosted", "Get exiled because you never made your picks."],
    ["roach", "Cockroach", "Survive three knockout rounds in a row."], ["champ", "Last one standing", "Win a whole knockout."], ["flame5", "Heating up", "Play five days in a row."], ["flame30", "Eternal flame", "Play thirty days in a row."], ["shift", "Full time job", "Play four daily games in one day."], ["mind", "Mind reader", "Get the mystery player in two guesses or fewer."],
    ["lie", "Lie detector", "Go five for five on Wrong Guy."], ["grid", "Gridlock", "Fill all nine boxes in the grid."], ["mile", "Mile high", "Get 20 right in a row in Higher."], ["run5", "Hot hand", "Hit five in a row on the streak."], ["run10", "Unconscious", "Hit ten in a row on the streak."], ["hit", "It hit", "Win your first slip."],
    ["six", "Sixth sense", "Hit a slip with six picks."], ["goblin", "Coin goblin", "Have more than 5,000 coins at once."], ["broke", "Flat broke", "Run out of coins and take the free 200."], ["cheese", "Big cheese", "Finish a week with the most coins in your group."], ["ring", "Ringleader", "Get five players into a group you run."], ["mouth", "Trash talker", "Send 50 messages in a group chat."]].map(([k, name, text]) => ({k, name, text}));
  AR.LEVELS = LEVELS; AR.BADGES = BADGES; AR.PAYS = PAYS;
  AR.level = xp => { let i = 0; while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1][1]) i++; return {n:i + 1, name:LEVELS[i][0], at:LEVELS[i][1], next:LEVELS[i + 1] ? LEVELS[i + 1][1] : null}; };
  const GAMES = {mystery:{max:100, part:"tries", most:8}, wrongguy:{max:100, part:"right", most:5}, grid:{max:900, part:"boxes", most:9}, higher:{max:1000, part:"run", most:1000, best:true},
    path:{max:100, part:"right", most:3}, huddle:{max:100, part:"groups", most:4}, five:{max:100, part:"grade", most:100}};
  const EARN = {mystery:n => Math.max(20, 60 - 5 * n), wrongguy:n => 10 * n, grid:n => 10 * n, higher:n => Math.min(100, 5 * n), path:n => 15 * n, huddle:n => 10 * n, five:() => 30};

  /* ---------- the clock: days turn at 4 am in New York, coin weeks on Monday at 6 am ---------- */
  const plus = (day, n) => new Date(Date.parse(day + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10), today = () => AR.day(), monday = d => plus(d, -((new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7)), week = () => monday(AR.day(AR.now() - 2 * HOUR));
  const nyAt = (day, hr) => { let t = Date.parse(day + "T" + String(hr + 4).padStart(2, "0") + ":00:00Z"); const hour = Number(new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", hour:"numeric", hourCycle:"h23"}).format(new Date(t))); return new Date(t + (hr - hour) * HOUR).toISOString(); };

  /* ---------- the books ---------- */
  const blank = () => ({v:1, xp:0, flame:{days:0, best:0, last:""}, days:{}, rec:{}, badges:[], fresh:[], coins:{week:"", n:START, refill:""}, slips:[], streak:{run:0, best:0}, turns:[], seq:1, f:{picks:0, won:0, lost:0, best_win:0, best_bank:0, legs:0, refills:0}});
  const open = () => { const s = Object.assign(blank(), AR.store.get(KEY) || {}); if (s.coins.week !== week()) s.coins = {week:week(), n:START, refill:s.coins.refill || ""}; return s; };
  const close = s => { Object.keys(s.days).sort().slice(0, -40).forEach(d => delete s.days[d]); s.slips = s.slips.filter(x => x.status === "open").concat(s.slips.filter(x => x.status !== "open").slice(0, 30)); s.turns = s.turns.slice(0, 60); AR.store.set(KEY, s); document.dispatchEvent(new CustomEvent("exile:pocket")); return s; };
  const flame = s => { const d = today(), on = s.flame.last === d || s.flame.last === plus(d, -1); return {days:on ? s.flame.days : 0, best:s.flame.best, today:s.flame.last === d}; };
  const feed = s => { const d = today(); if (s.flame.last === d) return false; s.flame.days = s.flame.last === plus(d, -1) ? s.flame.days + 1 : 1; s.flame.last = d; s.flame.best = Math.max(s.flame.best, s.flame.days); return true; };
  const facts = s => { const best = k => Math.max(0, ...Object.values(s.rec[k] || {}).map(r => r.top || 0)); return {first:s.f.picks > 0, flame5:s.flame.best >= 5, flame30:s.flame.best >= 30, shift:Object.values(s.days).some(d => Object.keys(GAMES).filter(g => d[g]).length >= 4), mind:best("mystery") >= 7, lie:best("wrongguy") >= 5, grid:best("grid") >= 9, mile:best("higher") >= 20, run5:s.streak.best >= 5, run10:s.streak.best >= 10, hit:s.f.won > 0, six:s.f.legs >= 6, goblin:s.f.best_bank > 5000, broke:s.f.refills > 0}; };
  const medals = (s, quiet) => { const f = facts(s), had = new Set(s.badges.map(b => b.k)), out = BADGES.filter(b => f[b.k] && !had.has(b.k)); out.forEach(b => { s.badges.push({k:b.k, at:new Date(AR.now()).toISOString()}); if (quiet) s.fresh.push(b.k); }); return out.map(b => Object.assign({}, b)); };

  /* ---------- the lines, and what became of a pick ---------- */
  let had = null; const boards = async () => { if (!had || Date.now() - had.at > 15e3){ had = {at:Date.now(), p:EX.call("knockout", {action:"lines"}, true)}; had.p.catch(() => { had = null; }); } const d = await had.p; if (d.now) AR.skew = Math.abs(Date.parse(d.now) - Date.now()) > 20 * 60e3 ? Date.parse(d.now) - Date.now() : 0; return d.boards || []; };
  const gone = new Map(); const byLine = async ids => { const list = await boards(), miss = ids.filter(i => !list.some(b => b.id === i) && !gone.has(i)); if (miss.length){ try { const r = await EX.call("knockout", {action:"lines", boards:miss.slice(0, 12)}, true); (r.boards || []).forEach(b => { if (miss.includes(b.id)) gone.set(b.id, b); }); } catch (_) {} } const m = new Map(); list.concat([...gone.values()]).forEach(b => [].concat(b.lines || [], b.more || []).forEach(l => m.set(b.id + "|" + l.id, l))); return m; };
  const hit = (p, l) => !l ? (AR.now() - Date.parse(p.starts) > 120 * HOUR ? .5 : null) : l.label !== p.label || Number(l.line) !== Number(p.line) ? .5 : l.result === "void" ? .5 : l.result ? (l.result === p.s ? 1 : 0) : AR.now() - Date.parse(p.starts) > 120 * HOUR ? .5 : null;
  const settle = (got, stake) => { const n = got.filter(g => g !== .5).length; if (got.includes(0)) return {status:"lost", mult:PAYS[n], paid:0}; if (n < 2) return {status:"void", mult:1, paid:stake}; return got.includes(null) ? null : {status:"won", mult:PAYS[n], paid:stake * PAYS[n]}; };
  const grade = (s, m) => {
    let moved = false;
    s.slips.filter(x => x.status === "open").forEach(x => { const got = x.picks.map(p => hit(p, m.get(p.b + "|" + p.l))), r = settle(got, x.stake); if (!r) return; moved = true; Object.assign(x, r, {got}); if (x.week === s.coins.week) s.coins.n += r.paid; if (r.status === "won"){ s.xp += XP.slip; s.f.won++; s.f.best_win = Math.max(s.f.best_win, r.paid); s.f.legs = Math.max(s.f.legs, got.filter(g => g === 1).length); } else if (r.status === "lost") s.f.lost++; s.f.best_bank = Math.max(s.f.best_bank, s.coins.n); });
    s.turns.slice().reverse().forEach(t => { if (t.result) return; const g = hit(t.pick, m.get(t.pick.b + "|" + t.pick.l)); if (g === null) return; moved = true; t.result = g === 1 ? "hit" : g === 0 ? "miss" : "void"; if (g === 1){ s.streak.run++; s.xp += XP.hit; s.streak.best = Math.max(s.streak.best, s.streak.run); } else if (g === 0) s.streak.run = 0; t.run = s.streak.run; });
    if (moved) medals(s, true); return moved;
  };
  const waitWhy = l => l && l.result === "void" ? l.why || "No result" : null;
  const pickView = (p, m, done) => { const l = m.get(p.b + "|" + p.l), v = l && l.label === p.label ? l : null; return Object.assign({}, p, {starts:v ? v.starts : p.starts, now:v ? v.now : null, hit:done === undefined ? hit(p, l) : done, why:waitWhy(l)}); };
  const slipView = (x, m) => { const picks = x.picks.map((p, i) => pickView(p, m, x.status === "open" ? undefined : x.got[i])), mult = x.status === "open" ? PAYS[picks.filter(p => p.hit !== .5).length] : x.mult; return {id:x.id, at:x.at, week:x.week, stake:x.stake, mult, win:x.stake * mult, status:x.status, picks, paid:x.paid || 0}; };
  const turnView = (t, m) => t ? Object.assign({id:t.id, at:t.at}, pickView(t.pick, m, t.result === "hit" ? 1 : t.result === "miss" ? 0 : t.result === "void" ? .5 : undefined), {result:t.result || null, run:t.run === undefined ? null : t.run}) : null;
  const say = (ok, t) => { if (!ok) throw new Error(t); };
  const take = async (raw, slip) => {
    say(Array.isArray(raw) && raw.length >= (slip ? 2 : 1) && raw.length <= (slip ? 6 : 1), slip ? "Pick 2 to 6." : "Pick one."); const list = await boards(), men = new Set(), used = new Set(), games = new Set();
    const out = raw.map(x => { const b = list.find(z => z.id === x.b), l = b && [].concat(b.lines || [], b.more || []).find(z => z.id === x.l); say(l && (x.s === "a" || x.s === "b"), "One of those lines is gone. Reload the page."); say(!used.has(x.b + x.l), "Each line only once."); say(!AR.shut_(l), l.label + (AR.now() >= Date.parse(l.starts) ? " has started. Pick another one." : " is closed. Pick another one."));
      const man = l.kind === "prop" ? l.who + l.game : ""; say(!man || !men.has(man), "One pick a player. You have " + l.who + " twice."); used.add(x.b + x.l); men.add(man); games.add(l.game); const v = AR.view(l); return {b:x.b, l:x.l, s:x.s, label:l.label, league:l.league || b.league, t:v.mine || "", num:l.card ? l.card.n || "" : "", pos:l.card ? l.card.pos || "" : "", starts:l.starts, who:l.who, what:l.what, line:l.line, kind:l.kind, say:l[x.s], teams:v.t, game:l.game, pid:l.pid || null}; });
    say(!slip || games.size >= 2, "Pick from at least two different games."); return out;
  };

  /* ---------- the same actions as the server ---------- */
  const me = s => ({now:new Date(AR.now()).toISOString(), day:today(), week:week(), next_day:AR.nextDay(), me:null, pocket:true, xp:s.xp, level:AR.level(s.xp), flame:flame(s), coins:s.coins.n, played:Object.fromEntries(Object.entries(s.days[today()] || {}).map(([g, l]) => [g, Object.fromEntries(Object.entries(l).map(([k, r]) => [k, r.points]))])), today:Object.fromEntries(Object.entries(s.days[today()] || {}).map(([g, l]) => [g, Object.fromEntries(Object.entries(l).map(([k, r]) => [k, r.detail]))])),
    badges:s.badges, "new":s.fresh.map(k => BADGES.find(b => b.k === k)).filter(Boolean), records:{games:s.rec, slips:{won:s.f.won, lost:s.f.lost, best_win:s.f.best_win, best_bank:s.f.best_bank}, streak:{run:s.streak.run, best:s.streak.best}, knockout:{rounds:0, survived:0, exiled:0, perfect:0, won:0}}, groups:[], open:s.slips.filter(x => x.status === "open").length});
  const waiting = s => s.slips.some(x => x.status === "open" && x.picks.some(p => Date.parse(p.starts) < AR.now())) || s.turns.some(t => !t.result && Date.parse(t.pick.starts) < AR.now());
  const linesOf = s => byLine([...new Set([].concat(...s.slips.slice(0, 20).map(x => x.picks.map(p => p.b)), s.turns.slice(0, 20).map(t => t.pick.b)))]);
  const DO = {
    async me(b){ let s = open(); if (b.seen){ s.fresh = []; close(s); } else if (waiting(s)){ try { if (grade(s, await linesOf(s))) close(s); } catch (_) {} } return me(s); },
    async score(b){
      const g = GAMES[b.game], s = open(), day = b.day || today(), d = b.detail || {}, p = Math.max(0, Math.min(g.max, Math.round(b.points || 0))); say(g, "That game does not exist."); s.days[day] = s.days[day] || {}; const at = s.days[day][b.game] = s.days[day][b.game] || {}, was = at[b.league], first = !Object.values(s.days[day]).some(l => Object.keys(l).length);
      const lost = p === 0 || (b.game === "mystery" && d.won === false), n = lost ? 0 : Math.min(g.most, d[g.part] || 0), xp = lost ? 0 : EARN[b.game](n); let gained = 0;
      if (!was || (g.best && p > was.points)){
        gained = Math.max(0, xp - (was ? was.xp : 0)) + (first ? XP.first : 0); at[b.league] = {points:p, detail:d, xp}; s.xp += gained; const r = (s.rec[b.game] = s.rec[b.game] || {})[b.league] = (s.rec[b.game][b.league] || {best:0, days:0, total:0, top:0}); r.best = Math.max(r.best, p); r.total += p - (was ? was.points : 0); if (!was) r.days++; r.top = Math.max(r.top || 0, b.game === "mystery" ? (lost || !n ? 0 : 9 - n) : n); }
      feed(s); const badges = medals(s); close(s); return {pocket:true, game:b.game, league:b.league, day, points:at[b.league].points, xp:s.xp, gained, level:AR.level(s.xp), flame:flame(s), badges, rank:null, of:null, first};
    },
    async slips(){ const s = open(), m = await linesOf(s); if (grade(s, m)) close(s); return {now:new Date(AR.now()).toISOString(), pocket:true, week:s.coins.week, ends:nyAt(plus(s.coins.week, 7), 6), coins:s.coins.n, start:START, open:s.slips.filter(x => x.status === "open").map(x => slipView(x, m)), done:s.slips.filter(x => x.status !== "open").map(x => slipView(x, m)), ranks:[], me:null, of:0, last:null, refill:{can:refillOk(s), coins:200, next:s.coins.refill === today() ? AR.nextDay() : null}}; },
    async slip(b){ const n = b.stake; say(Number.isInteger(n) && n >= 10 && n <= 500, "Stake 10 to 500 coins."); const picks = await take(b.picks, true), s = open(), key = x => x.map(p => p.b + p.l + p.s).sort().join(); say(s.coins.n >= n, "You have " + AR.num(s.coins.n) + " coins."); say(!s.slips.some(x => x.status === "open" && key(x.picks) === key(picks)), "You already have that exact slip in."); say(s.slips.filter(x => x.status === "open").length < 30, "30 open slips is the most. Let some finish first.");
      s.coins.n -= n; const x = {id:s.seq++, at:new Date(AR.now()).toISOString(), week:s.coins.week, stake:n, status:"open", picks}; s.slips.unshift(x); s.f.picks++; feed(s); const badges = medals(s); close(s); return {pocket:true, coins:s.coins.n, slip:slipView(x, new Map()), badges, flame:flame(s)}; },
    async refill(){ const s = open(); say(refillOk(s), "The free 200 is for when you are out of coins. Once a day."); s.coins.n += 200; s.coins.refill = today(); s.f.refills++; const badges = medals(s); close(s); return {pocket:true, coins:s.coins.n, refill:{can:false, coins:200, next:AR.nextDay()}, badges}; },
    async streak(){ const s = open(), m = await linesOf(s); if (grade(s, m)) close(s); return {now:new Date(AR.now()).toISOString(), pocket:true, run:s.streak.run, best:s.streak.best, live:turnView(s.turns.find(t => !t.result), m), last:s.turns.filter(t => t.result).slice(0, 20).map(t => turnView(t, m)), ranks:[], me:null, of:0}; },
    async streak_pick(b){ const [pick] = await take([b], false), s = open(), m = await linesOf(s); grade(s, m); const live = s.turns.find(t => !t.result); say(!live || Date.parse(live.pick.starts) > AR.now(), live && live.pick.label + " is still going. One at a time."); if (live) s.turns.splice(s.turns.indexOf(live), 1); s.turns.unshift({id:s.seq++, at:new Date(AR.now()).toISOString(), pick}); s.f.picks++; feed(s); const badges = medals(s); close(s); return Object.assign(await DO.streak(), {badges, flame:flame(s)}); },
    async ranks(b){ const s = open(), day = today(), g = b.game, mine = g === "xp" ? s.xp : g === "slips" ? (b.span === "all" ? s.f.best_bank : s.coins.n) : g === "streak" ? (b.span === "day" ? s.streak.run : s.streak.best) : b.span === "day" ? ((s.days[day] || {})[g] || {})[b.league] && s.days[day][g][b.league].points : ((s.rec[g] || {})[b.league] || {}).total; return {now:new Date(AR.now()).toISOString(), pocket:true, game:g, league:b.league || "all", span:b.span, group:null, rows:[], me:mine ? {rank:null, points:mine, extra:g === "xp" ? AR.level(s.xp).name : ""} : null, of:0, waiting:[]}; },
  };
  const refillOk = s => s.coins.n < 10 && s.coins.refill !== today() && !s.slips.some(x => x.status === "open" && x.week === s.coins.week);

  /* ---------- who answers? ----------
     config.js says whether the arcade server is up (window.EXILE.arcade). With it up and a login, the server. Otherwise this device.
     Rankings and the chat only live on the server. The first time a player has both, today's results on this device go up once. */
  let moved = false;
  AR.arcadeUp = () => !!(window.EXILE && window.EXILE.arcade);
  AR.arcade = async (action, body) => {
    const b = Object.assign({}, body || {}), inn = AR.arcadeUp() && await EX.token().catch(() => null);
    if (AR.arcadeUp() && (inn || action === "ranks")){
      if (inn && !moved){ moved = true; const s = open(), d = s.days[today()]; if (d && !s.up){ for (const g of Object.keys(d)) for (const l of Object.keys(d[g])) await EX.call("arcade", {action:"score", game:g, league:l, day:today(), points:d[g][l].points, detail:d[g][l].detail}, true).catch(() => {}); s.up = today(); close(s); } }
      return EX.call("arcade", Object.assign({action}, b), true);
    }
    if (!DO[action]) throw new Error("That opens soon."); return DO[action](b);
  };
  /* What a daily game shows when it is over: xp counting up, a level bar, new badges. r: the answer of "score". Hand the node to the result screen. */
  AR.prize = r => {
    const {h, el} = {h:AR.h, el:EX.el}, l = r.level, to = l.next ? (r.xp - l.at) / (l.next - l.at) : 1, was = l.next ? Math.max(0, (r.xp - (r.gained || 0) - l.at) / (l.next - l.at)) : 1, bar = h("span", "meter", el("i")), n = el("b", "n"), box = h("div", "prize pan");
    bar.style.setProperty("--v", was * 100 + "%"); const pic = h("span", "prize__l", window.STK ? STK.level(l.n) : null);
    box.append(pic, h("div", "prize__t", h("div", "prize__h", el("strong", null, l.name), h("span", "prize__x", n, " xp")), bar, el("small", null, l.next ? AR.num(l.next - r.xp) + " xp to " + LEVELS[l.n][0] : "The top. Nothing above this.")));
    if (r.flame && r.flame.days) box.append(h("span", "prize__f", window.STK ? STK.flame(r.flame.days) : null, el("small", null, AR.plural(r.flame.days, "day"))));
    n.textContent = r.gained ? "+0" : AR.num(r.xp); if (!r.gained) bar.style.setProperty("--v", Math.min(1, to) * 100 + "%"); else setTimeout(() => { bar.style.setProperty("--v", Math.min(1, to) * 100 + "%"); AR.roll(n, 0, r.gained || 0, v => "+" + Math.round(v)); }, 250);
    if (r.badges && r.badges.length) box.append(h("div", "prize__b", ...r.badges.map(b => h("span", null, window.STK ? STK.badge(b.k, true) : null, h("span", null, el("b", null, b.name), el("small", null, b.text))))));
    return box;
  };
})();
