/* The table: every round one of your friends is your opponent, and a table remembers who won. This is the part that thinks, no page in here (node runs it:
   tests/table/brain.mjs). It reads the answer of the function knockout to "load", nothing else is asked for, and it stores nothing: who plays whom is worked out
   the same way on every phone, from the group, the sport and the round.
     TBL.read(d, now, o)     null when the server does not send the past rounds yet (group.rounds), or the group is one person. Otherwise
       {lg, season:{id, name}, week, next, table, hall, me}
       week   what runs now, or the last one that was counted until the next board is up: {key, name, nba, state:"pre"|"live"|"over", sides:[me, foe], win, pairs, h2h}. null: no board
              a side: {id, p: the person, chat: it is "the chat", hits, n, nights, left: the picks still to come}. win: 1 the first side leads or won, -1 the other one, 0 even. why: "guess" | "forgot", when the score alone does not tell who won
       next   {name, opens, foe, h2h} who comes after a counted week
       table  the season so far, best first: {id, p, w, l, t, hits, form:["w","l","t"], games, crowns, exiled, alive, rank}. NFL: Week 16 to the Super Bowl. NBA: a calendar month
       hall   [{k, who:[p], t}] short lines, only when there is something to say. season.done: the last matchup is counted, the first line says who won it all
     o: {people: more people with names (the other sport's rows, when this one has no board), hush: true, it is counted but they have not seen the show on /knockout yet: that round is not in the table}
     TBL.nick(L, p)          first name, and one letter more when two of them share it
   The rules in words: more hits wins, half a hit counts half. Same hits: the closer guess, then a tie. Nobody picked: both lose. One of them did not: the other one wins.
   With an odd number one of them plays the chat, the average of everybody else, another one every week. NFL: one board is one matchup. NBA: a week, all its nights together.
   Penny picked for somebody who forgot (q[6], r.penny)? That keeps them out of exile, but it is no hand of their own: here it counts as no picks.
   Somebody new plays from their first picks on. Whoever leaves keeps the rounds they were in, under "Someone who left". */
(function(root){
  "use strict";
  const T = Date.parse, DAY = 864e5, CHAT = "the chat", GONE = "Someone who left", MONTHS = "January February March April May June July August September October November December".split(" ");
  const key2 = (a, b) => a < b ? a + "|" + b : b + "|" + a, r1 = n => Math.round(n * 10) / 10, one = n => String(n || "").split(" ")[0];
  /* a number from 0 to 1 for a word, the same everywhere */
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const nyF = new Intl.DateTimeFormat("en-CA", {timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit"}), nyDay = ms => nyF.format(new Date(ms));
  const plus = (day, n) => new Date(T(day + "T12:00:00Z") + n * DAY).toISOString().slice(0, 10), monday = day => plus(day, -((new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7));
  const nick = (L, p) => { const w = String(p.name || "").split(" "), f = w[0]; return w[1] && L.filter(x => one(x.name) === f).length > 1 ? f + " " + w[1].charAt(0).toUpperCase() : f; };

  /* ---------- who plays whom ----------
     Every pair gets a number from the group, the round and the two people. The biggest numbers find each other first. Two who already met this season count less,
     so everybody meets everybody, and two who met last week never meet again right away (unless there are only two). Somebody new only moves a few pairs. */
  function match(ids, w, prev){
    const all = []; for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++){ const k = ids[i] + "|" + ids[j]; if (ids.length < 3 || !prev.has(k)) all.push([w(k), ids[i], ids[j]]); }      /* ids come sorted, so this is key2 */
    all.sort((x, y) => y[0] - x[0] || (x[1] + x[2] < y[1] + y[2] ? -1 : 1)); const used = new Set(), out = [];
    all.forEach(([, a, b]) => { if (used.has(a) || used.has(b)) return; used.add(a); used.add(b); out.push([a, b]); });
    const [x, y] = ids.filter(i => !used.has(i)); if (!y) return out;      /* the last two met last week: they trade with the pair that minds the least */
    let best = null; out.forEach((p, i) => [[x, p[0], y, p[1]], [x, p[1], y, p[0]]].forEach(q => { if (prev.has(key2(q[0], q[1])) || prev.has(key2(q[2], q[3]))) return; const v = w(key2(q[0], q[1])) + w(key2(q[2], q[3])) - w(key2(p[0], p[1])); if (!best || v > best.v) best = {v, i, q}; }));
    if (best) out.splice(best.i, 1, [best.q[0], best.q[1]], [best.q[2], best.q[3]]); else out.push([x, y]); return out;
  }
  function pair(seed, S, met, prev){
    const ids = [...new Set(S)].sort(), w = k => hash(seed + "|" + k) - (met.get(k) || 0), n = a => met.get(key2(a, CHAT)) || 0, was = a => prev.has(key2(a, CHAT)) ? 1 : 0; if (ids.length < 2) return [];
    if (ids.length % 2 === 0) return match(ids, w, prev);
    const order = ids.slice().sort((a, b) => was(a) - was(b) || n(a) - n(b) || w(key2(b, CHAT)) - w(key2(a, CHAT))); let x = order[0];      /* the chat goes to whoever had it the least, never the same one twice in a row */
    if (ids.length === 3) x = order.find(a => { const r = ids.filter(i => i !== a); return !prev.has(key2(r[0], r[1])); }) || x;
    return [[x, CHAT]].concat(match(ids.filter(i => i !== x), w, prev));
  }
  /* P: the rounds in order. A new month starts over, and the server only sends the last 24 nights, so later in a month nobody can look up how the old one went. That is why the last week of a month
     is thrown from nothing but the names in it (plain): the first week of the new month always knows it and keeps away from it, and the week before it does the same */
  const DONE = new Map();
  function chain(gid, lg, P){
    const sig = gid + lg + P.map(p => p.wk + p.season + p.S.length + hash(p.S.slice().sort().join())).join(), had = DONE.get(sig); if (had) return P.forEach((p, i) => { p.pairs = had[i]; });      /* a page draws every 20 seconds, and nobody came or went since */
    let season = null, prev = new Set(), met = new Map(), before = null; const keys = L => new Set(L.map(x => key2(x[0], x[1]))), seed = wk => gid + "|" + lg + "|" + wk, plain = (wk, S) => pair(seed(wk), S, new Map(), new Set()), nba = lg === "nba", later = wk => "nba-week-" + plus(monOf(wk), 7), ends = wk => nba && month(wk).id !== month(later(wk)).id;
    P.forEach(p => { if (p.season !== season){ season = p.season; met = new Map(); prev = before ? keys(plain(before.wk, before.S)) : new Set(); }
      const L = ends(p.wk) ? plain(p.wk, p.S) : null, again = L && p.S.length > 2 && L.some(x => prev.has(key2(x[0], x[1])));      /* again: somebody came or left right before the last week, so the week before could not keep away from all of it */
      p.pairs = L ? again ? pair(seed(p.wk), p.S, new Map(), prev) : L : pair(seed(p.wk), p.S, met, nba && ends(later(p.wk)) ? new Set([...prev, ...keys(plain(later(p.wk), p.S))]) : prev); prev = keys(p.pairs); prev.forEach(k => met.set(k, (met.get(k) || 0) + 1)); before = p; });
    if (DONE.size > 11) DONE.clear(); DONE.set(sig, P.map(p => p.pairs));
  }

  /* ---------- the rounds, put together to matchups ---------- */
  const seasonNfl = b => "nfl" + (/^nfl(\d\d)/.exec(b) || ["", "26"])[1], monOf = run => (/(\d{4}-\d\d-\d\d)$/.exec(run) || [])[1] || "2026-12-28", month = run => { const d = plus(monOf(run), 6); return {id:"nba" + d.slice(0, 7), name:MONTHS[+d.slice(5, 7) - 1]}; };      /* a week counts for the month it ends in: December 28 to January 3 is the first one of January */
  const season = (lg, b, run) => lg === "nba" ? month(run) : {id:seasonNfl(b), name:"Week 16 to the Super Bowl"}, weekName = run => "Week of " + MONTHS[+monOf(run).slice(5, 7) - 1].slice(0, 3) + " " + +monOf(run).slice(8);
  /* somebody who came too late, did not pick and was never in this run before does not play this one */
  const late = (how, n, id, before) => how === "exile" && !n && !(before && before.rows.some(q => q[0] === id));
  function make(d){
    const g = d.group, lg = d.sport === "nba" ? "nba" : "nfl", nba = lg === "nba", R = (g.rounds || []).slice().sort((x, y) => T(x.first_at) - T(y.first_at)), P = [], by = new Map(), b = d.board, mem = (g.rows || []).concat(g.exile || []);
    R.forEach((r, i) => { const k = nba ? r.run : r.b; let p = by.get(k); if (!p){ const s = season(lg, r.b, r.run); p = {key:k, wk:nba ? r.run : r.name, name:nba ? weekName(r.run) : r.name, season:s.id, sname:s.name, R:[], live:null, over:true}; const before = R.slice(0, i).reverse().find(x => x.run === r.run); p.S = r.rows.filter(q => !late(q[4], q[1], q[0], before)).map(q => q[0]); by.set(k, p); P.push(p); } p.R.push(r); });
    const here = () => { const before = b && R.filter(r => r.run === b.run).pop(); return mem.filter(r => !(r.was === "out" && !r.picked && !(before && before.rows.some(q => q[0] === r.id)))).map(r => r.id); };
    if (b){ const done = R.some(r => r.b === b.id), k = nba ? b.run : b.id; let p = by.get(k);
      if (nba && p && !(done && (!d.next || d.next.new_run))) p.over = false; if (!done){ if (!p){ const s = season(lg, b.id, b.run); p = {key:k, wk:nba ? b.run : b.name, name:nba ? weekName(b.run) : b.name, season:s.id, sname:s.name, R:[], live:b, over:false, S:here()}; P.push(p); by.set(k, p); } else p.live = b; } }
    let N = null; const x = d.next, last = P[P.length - 1]; if (x && (!last || last.over) && mem.length > 1){ const run = nba ? "nba-week-" + monday(nyDay(T(x.opens) + 6 * 36e5)) : "", s = season(lg, b && !x.new_run ? b.id : "nfl26", run); N = {key:"next", wk:nba ? run : x.name, name:nba ? weekName(run) : x.name, season:s.id, sname:s.name, R:[], live:null, S:mem.map(r => r.id), opens:x.opens}; }
    chain(g.id, lg, N ? P.concat(N) : P); return {P, N, R, mem, lg};
  }

  /* ---------- who won ---------- */
  function score(p, id, mem){
    const o = {id, hits:0, n:0, nights:[], left:[], diff:null}, ds = []; p.R.forEach(r => { const q = r.rows.find(x => x[0] === id); o.nights.push(q && !q[6] ? {name:r.name, hits:q[2], n:q[1]} : {name:r.name, hits:0, n:0}); if (!q || q[6]) return; o.hits += q[2]; o.n += q[1]; if (q[3] !== null && q[3] !== undefined && q[1]) ds.push(q[3]); });
    const r = p.live && mem.find(m => m.id === id); if (r && r.penny){ o.slept = true; o.live = Object.assign({}, r, {picked:false, picks:[], hits:0}); o.nights.push({name:p.live.name, hits:0, n:0, now:true}); } else if (r && r.picks){ o.n += r.picks.length; o.hits += r.hits || 0; o.live = r; const line = q => q.l && p.live.lines && p.live.lines.find(l => l.id === q.l); o.left = r.picks.filter(q => q.hidden || q.hit === null || q.hit === undefined).map(q => q.hidden ? null : line(q) || null); o.nights.push({name:p.live.name, hits:r.hits || 0, n:r.picks.length, now:true}); }
    if (ds.length) o.diff = ds.reduce((a, c) => a + c, 0) / ds.length; o.hits = r1(o.hits); return o;
  }
  const mean = (p, id, mem) => { const L = p.S.filter(x => x !== id).map(x => score(p, x, mem)).filter(s => s.n > 0); return L.length ? r1(L.reduce((a, s) => a + s.hits, 0) / L.length) : null; };
  /* 1: a won, -1: b won, 0: a tie, 2: nobody picked, both lost. The chat never loses because it forgot */
  function result(a, b){
    if (b.id === CHAT) return !a.n ? -1 : b.hits === null || a.hits > b.hits ? 1 : a.hits < b.hits ? -1 : 0;
    if (!a.n || !b.n) return !a.n && !b.n ? 2 : a.n ? 1 : -1; if (a.hits !== b.hits) return a.hits > b.hits ? 1 : -1; const x = a.diff === null ? 1e6 : a.diff, y = b.diff === null ? 1e6 : b.diff; return x === y ? 0 : x < y ? 1 : -1;
  }
  /* a win that the score does not tell: the closer guess, or the other one forgot to pick */
  const why = (a, b, v) => (v !== 1 && v !== -1) || a.id === CHAT || b.id === CHAT ? "" : !a.n || !b.n ? "forgot" : a.hits === b.hits ? "guess" : "";
  const sides = (p, pr, mem) => { const a = score(p, pr[0], mem); return [a, pr[1] === CHAT ? {id:CHAT, chat:true, hits:mean(p, pr[0], mem), n:1, nights:[], left:[]} : score(p, pr[1], mem)]; };
  const lead = (a, b) => { const x = a.hits, y = b.hits === null ? 0 : b.hits; return x > y ? 1 : x < y ? -1 : 0; };

  function read(d, now, o){
    o = o || {}; const g = d && d.group; if (!g || !Array.isArray(g.rounds)) return null; const M = make(d), {P, N, mem} = M, more = new Map((o.people || []).map(p => [p.id, p])), me = mem.find(r => r.me) || (o.people || []).find(r => r.me) || null; if (!me || (g.players || mem.length) < 2) return null;
    const hush = o.hush && d.board ? d.board.id : null, who = id => id === CHAT ? {id:CHAT, name:"The chat", chat:true} : mem.find(r => r.id === id) || more.get(id) || {id, name:GONE, gone:true}, face = s => Object.assign(s, {p:who(s.id)});
    const cur = P.find(p => !p.over) || (d.board ? P.slice().reverse().find(p => p.over) : null) || null, S = cur ? cur.season : N ? N.season : P.length ? P[P.length - 1].season : null, name = cur ? cur.sname : N ? N.sname : P.length ? P[P.length - 1].sname : "";
    /* the table of this season: every counted matchup, everybody who was in one or is in the group now */
    const T_ = new Map(), row = id => { let r = T_.get(id); if (!r){ r = {id, p:who(id), w:0, l:0, t:0, hits:0, form:[], games:[], crowns:0, exiled:0, alive:0}; T_.set(id, r); } return r; };
    mem.forEach(r => row(r.id)); P.filter(p => p.over && p.season === S && !(hush && p.R.some(r => r.b === hush))).forEach(p => p.pairs.forEach(pr => { const [a, b] = sides(p, pr, mem), w = result(a, b), put = (x, y, v) => { if (x.id === CHAT) return; const r = row(x.id), f = v === 2 ? "l" : v === 0 ? "t" : v > 0 ? "w" : "l"; r[f]++; r.form.push(f); r.games.push({key:p.key, name:p.name, foe:y.id, foeP:who(y.id), r:f, my:x.hits, his:y.hits, both:v === 2, why:why(x, y, v)}); }; put(a, b, w); put(b, a, w === 2 ? 2 : -w); }));
    P.filter(p => p.season === S).forEach(p => p.R.forEach(r => r.b !== hush && r.rows.forEach(q => { if (T_.has(q[0]) && !q[6]) T_.get(q[0]).hits += q[2]; })));
    M.R.forEach(r => { if (r.b === hush) return; if (r.champion && T_.has(r.champion)) T_.get(r.champion).crowns++; r.rows.forEach(q => { const t = T_.get(q[0]); if (!t) return; if (q[4] === "cut" || q[4] === "ghost") t.exiled++; if (q[4] === "stay" || q[4] === "win") t.alive++; else if (q[4] !== "exile" || q[1]) t.alive = 0; if (q[4] === "back") t.alive = 1; }); });
    const table = [...T_.values()].filter(r => !r.p.gone).map(r => Object.assign(r, {hits:r1(r.hits), n:r.games.length})).sort((x, y) => (y.w - y.l) - (x.w - x.l) || y.w - x.w || y.hits - x.hits || (x.p.name < y.p.name ? -1 : 1)); table.forEach((r, i) => { r.rank = i && table[i - 1].w - table[i - 1].l === r.w - r.l && table[i - 1].w === r.w && table[i - 1].hits === r.hits ? table[i - 1].rank : i + 1; });
    const mine = T_.get(me.id), h2h = foe => { const L = mine ? mine.games.filter(x => x.foe === foe) : []; return {w:L.filter(x => x.r === "w").length, l:L.filter(x => x.r === "l").length, t:L.filter(x => x.r === "t").length}; };
    let week = null; if (cur){ const PR = cur.pairs.map(pr => { const s = sides(cur, pr, mem).map(face), v = cur.over ? result(s[0], s[1]) : lead(s[0], s[1]); return {sides:s, win:v === 2 ? 0 : v, both:v === 2, why:cur.over ? why(s[0], s[1], v) : ""}; }), i = PR.findIndex(x => x.sides.some(s => s.id === me.id)), first = cur.live || (cur.R[0] && {first_at:cur.R[0].first_at});
      if (i > -1 && PR[i].sides[0].id !== me.id){ PR[i].sides.reverse(); PR[i].win = -PR[i].win; } const mine_ = i > -1 ? PR.splice(i, 1)[0] : null;
      week = {key:cur.key, name:cur.name, nba:M.lg === "nba", state:cur.over ? "over" : now < T((cur.R[0] || first || {}).first_at || 0) ? "pre" : "live", sides:mine_ ? mine_.sides : null, win:mine_ ? mine_.win : 0, both:!!mine_ && mine_.both, why:mine_ ? mine_.why : "", pairs:PR, out:!mine_, first_at:(cur.R[0] || first || {}).first_at, board:cur.live, nights:cur.R.length + (cur.live ? 1 : 0), left:M.lg === "nba" && !cur.over ? Math.max(0, 4 - cur.R.length - (cur.live ? 1 : 0)) : 0};      /* left: the knockout nights still to come this week, Monday, Wednesday, Friday and Sunday */
      if (mine_) week.h2h = h2h(mine_.sides[1].id); if (cur.over && mine_){ const w = h2h(mine_.sides[1].id); week.h2h = w; } }
    let next = null; if (N){ const pr = N.pairs.find(x => x.includes(me.id)); if (pr){ const f = pr[0] === me.id ? pr[1] : pr[0]; next = {name:N.name, opens:N.opens, foe:who(f), h2h:h2h(f)}; } }
    const done = !!cur && cur.over && cur.season === S && (!N || N.season !== S) && !(hush && cur.R.some(r => r.b === hush));      /* the last matchup of the season is counted: the Super Bowl, or the last week of the month */
    return {lg:M.lg, season:{id:S, name, done}, week, next, table, hall:hall(table, P, S, hush, done ? M.lg === "nba" ? name + " is over. " : "That's the season. " : ""), me:me.id, people:mem.concat([...more.values()].filter(p => !mem.some(r => r.id === p.id)))};
  }

  /* ---------- the hall. Two or three lines about who is the best and who is the worst, never a dull one ---------- */
  function hall(table, P, S, hush, over){
    const L = [], people = table.map(r => r.p), nm = p => nick(people, p), used = new Set(), add = (k, who, t) => { if (L.length < 3 && !who.some(p => used.has(k + p.id))) { who.forEach(p => used.add(k + p.id)); L.push({k, who, t}); } }, cap = t => t.charAt(0).toUpperCase() + t.slice(1), you = p => p.me ? "you" : nm(p), has = p => p.me ? "have" : "has", is = p => p.me ? "are" : "is";
    if (over && table[0] && table[0].w){ const top = table.filter(r => r.rank === 1).map(r => r.p), t = table[0]; add("champ", top.slice(0, 3), over + (top.length > 1 ? (top.length > 2 ? top.length + " of you" : cap(you(top[0])) + " and " + you(top[1])) + " share the table." : cap(you(top[0])) + " " + (top[0].me ? "win" : "wins") + " the table, " + t.w + " and " + t.l + ".")); }
    const hot = table.map(r => { let n = 0; for (let i = r.form.length - 1; i >= 0 && r.form[i] === "w"; i--) n++; return {r, n}; }).sort((a, b) => b.n - a.n); if (hot[0] && hot[0].n > 1 && (!hot[1] || hot[1].n < hot[0].n)) add("fire", [hot[0].r.p], cap(you(hot[0].r.p)) + " " + has(hot[0].r.p) + " won " + hot[0].n + " in a row." + (hot[0].n > 2 ? " Somebody stop " + (hot[0].r.p.me ? "you" : nm(hot[0].r.p)) + "." : ""));
    const pairs = []; table.forEach(r => { const by = new Map(); r.games.forEach(x => { if (x.foe === CHAT || (x.foeP && x.foeP.gone)) return; const m = by.get(x.foe) || {w:0, l:0, t:0, p:x.foeP}; m[x.r]++; by.set(x.foe, m); }); by.forEach((m, f) => { if (m.w > 1 && !m.l) pairs.push({r, f, m}); }); }); pairs.sort((a, b) => b.m.w - a.m.w); if (pairs[0]) add("own", [pairs[0].r.p, pairs[0].m.p], cap(you(pairs[0].r.p)) + " " + is(pairs[0].r.p) + " " + pairs[0].m.w + " and 0 against " + you(pairs[0].m.p) + ".");
    let best = null; P.forEach(p => p.R.forEach(r => { if (r.b === hush) return; r.rows.forEach(q => { const p_ = table.find(t => t.id === q[0]); if (!p_ || q[2] < 3 || q[6]) return; const d = q[3] === null || q[3] === undefined ? 1e6 : q[3]; if (!best || q[2] > best.hits || (q[2] === best.hits && d < best.d)) best = {p:p_.p, hits:q[2], d, name:r.name}; }); })); if (best) add("best", [best.p], "Best night: " + you(best.p) + ", 3 for 3 on " + best.name + (best.d < 4 ? ", " + (best.d === 0 ? "and the guess was perfect." : "and only " + Math.round(best.d) + " off on the guess.") : "."));
    const cold = table.map(r => { let n = 0; for (let i = r.form.length - 1; i >= 0 && r.form[i] === "l"; i--) n++; return {r, n}; }).sort((a, b) => b.n - a.n); if (cold[0] && cold[0].n > 2 && (!cold[1] || cold[1].n < cold[0].n)) add("cold", [cold[0].r.p], cap(you(cold[0].r.p)) + " " + has(cold[0].r.p) + " lost " + cold[0].n + " in a row. Send help.");
    return L;
  }

  const TBL = Object.assign(root.TBL || {}, {read, nick, CHAT, GONE, pair, hash, result}); root.TBL = TBL; if (typeof module !== "undefined" && module.exports) module.exports = TBL;
})(typeof window !== "undefined" ? window : globalThis);
