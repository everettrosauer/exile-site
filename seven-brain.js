/* The brain of The daily seven (/seven): one table for the chat, the link, how two of them become one, and who goes on the raft. No page in here, so a test can run it with node.
   A table may know one thing more, club: {code, sign, by: a k, at: minutes}, the Knockout group somebody started for everybody at it (S7.club(T, c)). The first one counts. Without one the link is what it always was
   A table   {id, name, r, men:[{k, n, r, s}], days:{"2026-12-27":{k:[7 values, 0 to 100, or null: not played]}}}
             k    who somebody is at this table: five letters. The first two are the day he sat down, so the order of the k is the order in which people came
             r    how often the name was changed. The later name counts, on every phone the same one
             s    what he shouts today, or 0: the day, how often he changed his mind, which line. The larger number is the later one. Gone when the day is over
     S7.GAMES                 the seven, in the order of the values
     S7.worth(game, points)   what a result of the game itself counts here, 0 to 100
     S7.clean(name)  S7.title(name)      a name for a person (16 letters), for a table (22)
     S7.make(name, today)     a new, empty table
     S7.add(T, name, today)   {T, k}, or null when it is full     S7.call(T, k, name)  S7.name(T, name)     new names
     S7.put(T, k, day, v)     results come in. Only ever up: the better one counts
     S7.say(T, k, day, i)  S7.shout(T, k, day)      one of S7.SHOUTS over his head, for that day. Fixed lines: nothing somebody typed is ever shown to others but a name
     S7.pack(T, days) -> text, S7.open(text, today) -> T or null    all it knows (35 days) for the live link, or only the last days for the long one. The same table always gives the same text
     S7.join(a, b)            two of the same table: everybody, and of every game the larger value. Comes to the same end in whatever order
     S7.three(d)              today's three: the places in S7.GAMES of the games that decide who goes on the raft that day, the quick one first. null before S7.FROM
     S7.day(T, d)             {three, list:[{k, n, v, raft, of3, pts, did, place}], top:[...], out:[k], king:[k], level, asleep:[{k, n, idle, sea}]}
             list    from the safest to the one who goes. raft: the points that count for that, of3: how many of the three he played. top: the same people, whoever has most in all seven (pts, did) first
     S7.week(T, today)        Monday to Sunday: {mon, sun, over, days:[...], list:[{k, n, pts, games, crowns, exiles, played, place}], champ:[k], gull:[k]}
     S7.next(have, played, leagues, o)   what to play next: {g, i, more, lg, again, in3}, or null. o: {three, out: I am the one who goes}
     S7.aim(T, d, k, i)       the least that k needs in game i to get past the next one: {x, by: who that is, dry: it takes him off the raft, out: who goes then}, or null. i: also a list, x in each of them
     S7.lines(T, d, me)       what there is to say about a night, all of it true. me: that one is "you"
   The rules, from January 1, 2027 on (S7.FROM). Seven games, each up to 100. Three of them are today's three, the same for everybody: only they decide who goes on the raft, and one that is missing counts 30.
   Whoever played one game is in. Lowest goes. Same points: whoever played more of the three stays, then whoever has more in all seven. Still the same: they share the raft. Most points in all seven gets the
   crown, same points: whoever played more games, then they share it. The two know nothing of each other: whoever is bad at the three can go with the crown on.
   The days before that are counted the way they were played, for good: all seven decide both, same points: whoever played more games is ahead.
   Always: everybody the same, or only one played: the raft stays empty. Who did not play is asleep, three days in a row and he is lost at sea. Most points from Monday to Sunday win the week, and whoever has
   the best average of a game (five games or more) is the Seagull: flies in, takes the most, gone.
   Nothing in a link is believed. */
(root => {
  "use strict";
  const GAMES = ["mystery", "wrongguy", "grid", "higher", "path", "huddle", "five"], MEN = 20, KEEP = 35, SEND = 8, SEA = 3, G = GAMES.length;
  const SAY = ["Mystery player", "Wrong Guy", "the Grid", "Higher", "Career path", "Huddle", "15 coin five"];
  const SHOUTS = ["Who wants some?", "Too easy.", "I was robbed.", "Blame the ref.", "Enjoy the raft.", "I am coming for you.", "Save me a seat.", "Coffee first.", "My dog picked these.", "I can swim.", "Check the scoreboard.", "Good game.", "Do not look at me.", "Call my mom.", "Living rent free.", "Nobody saw that."], ONE = 512;      /* the place in this list is what travels: change the words, never the order. A day has room for 32 changes of mind, 16 lines each */
  const AB = "-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz", AT = new Map([...AB].map((c, i) => [c, i]));      /* in the order of the computer: letters compare like the numbers behind them */
  const T0 = Date.parse("2026-01-01T12:00:00Z"), num = d => /^\d{4}-\d\d-\d\d$/.test(d) ? Math.round((Date.parse(d + "T12:00:00Z") - T0) / 864e5) : NaN, dayOf = n => new Date(T0 + n * 864e5).toISOString().slice(0, 10), plus = (d, n) => dayOf(num(d) + n), okNum = n => Number.isInteger(n) && n >= 0 && n < 4096;
  const code = (v, n) => { let s = ""; for (let i = 0; i < n; i++){ s = AB[v % 64] + s; v = Math.floor(v / 64); } return s; }, value = s => { let v = 0; for (const c of s) v = v * 64 + AT.get(c); return v; }, isK = k => typeof k === "string" && k.length === 5 && [...k].every(c => AT.has(c)), since = k => value(k.slice(0, 2)), okS = s => Number.isInteger(s) && s >= 0 && s < 4096 * ONE;
  const monday = d => plus(d, -((new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7));
  const hash = s => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.codePointAt(0), 16777619); a ^= a >>> 13; a = Math.imul(a, 1540483477); return (a ^ a >>> 15) >>> 0; };
  const tidy = (n, odd, long) => { const c = [...String(n === null || n === undefined ? "" : n).normalize("NFC").replace(/[\u2018\u2019]/g, "'").replace(odd, "").replace(/\s+/g, " ").trim()].slice(0, long).join("").trim(); return /[\p{L}\p{N}]/u.test(c) ? c : ""; };
  const clean = n => tidy(n, /[^\p{L}\p{M}\p{N} .']/gu, 16), title = n => tidy(n, /[^\p{L}\p{M}\p{N} .'&!]/gu, 22), key = n => String(n || "").toLowerCase().trim();
  const better = (a, b) => (b.r - a.r || (b.n > a.n ? 1 : -1)) > 0 ? b : a;      /* two names for the same thing: the one that was changed more often, then the one further back in the alphabet. No clock in it, every phone says the same */
  const good = x => Number.isInteger(x) && x >= 0 && x <= 100 ? x : null, times = r => Math.min(63, Math.max(0, r | 0));

  /* ---------- today's three. The same for everybody, thrown with the date, one week (Monday to Sunday) at a time: every game three times, the two long ones never on the same day, no day without a quick one, two
     days in a row share one game at most, nothing three days in a row. So that this is also true from Sunday to Monday, every second week looks at both of its neighbors. The number in the words was picked: with
     it January 1 is a quick day. Never touch the words, the order in PACE or a line of WEEK: they also say who had to go on days that are over ---------- */
  const FROM = "2027-01-01", FILL = 30, LEAST = 5, PACE = [3, 1, 6, 4, 0, 5, 2], WEEK = [[6, 0, 1], [6, 2, 3], [6, 0, 4], [5, 1, 3], [5, 2, 4], [5, 0, 3], [1, 2, 4]], weeks = new Map();      /* PACE: the quick ones first. WEEK: seven days in places of PACE */
  const thrown = (l, words) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--){ const j = hash(words + " " + i) % (i + 1), x = l[i]; l[i] = l[j]; l[j] = x; } return l; };
  const mix = L => !L.some((x, d) => d && (x.filter(g => L[d - 1].includes(g)).length > 1 || d > 1 && x.some(g => L[d - 1].includes(g) && L[d - 2].includes(g))));
  const deal = mon => { if (weeks.has(mon)) return weeks.get(mon); const free = Math.floor(num(mon) / 7) % 2, was = free ? [] : deal(plus(mon, -7)).slice(5), then_ = free ? [] : deal(plus(mon, 7)).slice(0, 2);
    for (let t = 0; ; t++){ const w = "three 15364 " + mon + " " + t, at = [[0, 3], [3, 5], [5, 7]].flatMap(([a, b]) => thrown(PACE.slice(a, b), w + " " + a)), W = thrown(WEEK, w).map(x => x.map(i => at[i]).sort((a, b) => PACE.indexOf(a) - PACE.indexOf(b))); if (mix([...was, ...W, ...then_])){ weeks.set(mon, W); return W; } } };
  const three = d => { if (!okNum(num(d)) || d < FROM) return null; const mon = monday(d); return deal(mon)[num(d) - num(mon)].slice(); };

  /* One table has one way to be written down: people in order, 20 at most (who came first stays), days in order, 35 at most, nothing empty, nothing of anybody who is not there */
  function canon(T){
    const men = [...T.men].sort((a, b) => a.k < b.k ? -1 : 1).slice(0, MEN), here = new Set(men.map(m => m.k)), all = Object.keys(T.days).filter(d => okNum(num(d)) && Object.keys(T.days[d]).some(k => here.has(k) && since(k) <= num(d))).sort(), last = all.length ? num(all[all.length - 1]) : 0, days = {};
    all.filter(d => num(d) > last - KEEP).forEach(d => { const o = {}; men.forEach(m => { const v = T.days[d][m.k]; if (v && since(m.k) <= num(d) && v.some(x => x !== null)) o[m.k] = v; }); if (Object.keys(o).length) days[d] = o; });
    return Object.assign({id:T.id, name:T.name, r:T.r, men:men.map(m => m.s && Math.floor(m.s / ONE) < last ? Object.assign({}, m, {s:0}) : m), days}, T.club ? {club:T.club} : null);
  }
  const okClub = c => !!c && typeof c.code === "string" && /^[a-z0-9]{6,12}$/.test(c.code) && typeof c.sign === "string" && /^[a-z0-9]{0,8}$/.test(c.sign) && isK(c.by) && Number.isInteger(c.at) && c.at > 0 && c.at < 2 ** 24, older = (c, d) => !c ? d : !d ? c : c.at !== d.at ? (c.at < d.at ? c : d) : c.code <= d.code ? c : d, club = (T, c) => { const x = {code:c.code, sign:c.sign, by:c.by, at:Math.floor((c.t - T0) / 6e4)}; return okClub(x) ? canon(Object.assign({}, T, {club:older(T.club, x)})) : T; };
  const rnd = n => { let v = 0; try { v = crypto.getRandomValues(new Uint32Array(1))[0]; } catch (_) { v = Math.floor(Math.random() * 4294967296); } return code(v % 64 ** n, n); }, newK = d => code(Math.max(0, num(d)), 2) + rnd(3);
  const make = (name, today) => ({id:newK(today), name:title(name) || "The chat", r:0, men:[], days:{}});
  const add = (T, name, today) => { const n = clean(name); if (!n || T.men.length >= MEN) return null; let k; do k = newK(today); while (T.men.some(m => m.k === k)); return {T:canon(Object.assign({}, T, {men:T.men.concat({k, n, r:0, s:0})})), k}; };
  const call = (T, k, name) => { const n = clean(name); return n ? canon(Object.assign({}, T, {men:T.men.map(m => m.k === k && m.n !== n ? {k, n, r:times(m.r + 1), s:m.s} : m)})) : T; };
  const rename = (T, name) => { const n = title(name); return n && n !== T.name ? canon(Object.assign({}, T, {name:n, r:times(T.r + 1)})) : T; };
  const most = (a, b) => Array.from({length:G}, (_, i) => { const x = a ? good(a[i]) : null, y = b ? good(b[i]) : null; return x === null ? y : y === null ? x : Math.max(x, y); });
  const put = (T, k, d, v) => canon(Object.assign({}, T, {days:Object.assign({}, T.days, {[d]:Object.assign({}, T.days[d], {[k]:most((T.days[d] || {})[k], v)})})}));

  const say = (T, k, d, i) => canon(Object.assign({}, T, {men:T.men.map(m => m.k !== k || !SHOUTS[i] ? m : Object.assign({}, m, {s:num(d) * ONE + (Math.floor(m.s / ONE) === num(d) ? Math.min(31, Math.floor(m.s / 16) % 32 + 1) : 0) * 16 + i}))})), shout = (T, k, d) => { const m = T.men.find(x => x.k === k); return m && m.s && Math.floor(m.s / ONE) === num(d) ? SHOUTS[m.s % 16] : ""; };

  /* what one of the games says, in points of this table. A run of Higher is 10 points a step over there and 5 here, the nine boxes of the Grid are 900 */
  const worth = (g, p) => p === null || p === undefined || !Number.isFinite(Number(p)) ? null : Math.max(0, Math.min(100, Math.round(g === "grid" ? p / 9 : g === "higher" ? p / 2 : Number(p))));

  /* ---------- the link: "1", then bits, six to a letter, then two letters that check the rest. A link that lost its end in some app is noticed ---------- */
  const enc = new TextEncoder(), dec = new TextDecoder("utf-8", {fatal:true}), check = s => code(hash("seven " + s) % 4096, 2);
  const bits = () => { let s = "", v = 0, have = 0; const put_ = (x, n) => { for (let i = n - 1; i >= 0; i--){ v = v << 1 | (Math.floor(x / 2 ** i) % 2); if (++have === 6){ s += AB[v]; v = have = 0; } } }; return {put:put_, word(t){ const b = enc.encode(t); put_(b.length, 7); b.forEach(x => put_(x, 8)); }, end(){ while (have) put_(0, 1); return s; }}; };
  const read = s => { let i = 0; const all = s.length * 6, get = n => { if (i + n > all) throw new Error("short"); let x = 0; while (n--){ x = x * 2 + (AT.get(s[Math.floor(i / 6)]) >> (5 - i % 6) & 1); i++; } return x; }; return {get, word(){ const n = get(7), b = new Uint8Array(n); for (let j = 0; j < n; j++) b[j] = get(8); return dec.decode(b); }, more:() => all - i > 5, end(){ if (all - i > 5) throw new Error("long"); while (i < all) if (get(1)) throw new Error("rest"); }}; };
  function pack(T, few){
    T = canon(T); const w = bits(), D = Object.keys(T.days), last = D.length ? num(D[D.length - 1]) : 0, list = D.filter(d => num(d) > last - (few || KEEP));
    w.put(value(T.id), 30); w.put(times(T.r), 6); w.word(T.name); w.put(T.men.length, 5); T.men.forEach(m => { w.put(value(m.k), 30); w.put(times(m.r), 6); w.word(m.n); w.put(m.s ? 1 : 0, 1); if (m.s) w.put(m.s, 21); }); w.put(last, 12); w.put(list.length, 6);
    list.forEach(d => { w.put(last - num(d), 6); T.men.forEach(m => { const v = T.days[d][m.k]; w.put(v ? 1 : 0, 1); if (v){ v.forEach(x => w.put(x === null ? 0 : 1, 1)); v.forEach(x => { if (x !== null) w.put(x, 7); }); } }); }); if (T.club){ w.word(T.club.code); w.word(T.club.sign); w.put(value(T.club.by), 30); w.put(T.club.at, 24); } const body = w.end(); return "1" + body + check(body);
  }
  function open(s, today){
    s = String(s || "").replace(/^#?(t=)?/, "").replace(/[^A-Za-z0-9_-].*$/s, ""); if (s.length < 14 || s.length > 12000 || s[0] !== "1") return null; const body = s.slice(1, -2), t = num(today); if (check(body) !== s.slice(-2)) return null;
    try {
      const b = read(body), id = code(b.get(30), 5), r = b.get(6), name = title(b.word()), n = b.get(5), men = [], days = {}; if (!name || n > MEN) return null;
      for (let i = 0; i < n; i++){ const k = code(b.get(30), 5), q = b.get(6), who = clean(b.word()), s_ = b.get(1) ? b.get(21) : 0; if (!who || men.some(m => m.k === k)) return null; men.push({k, n:who, r:q, s:Math.floor(s_ / ONE) > t + 1 ? 0 : s_}); }
      const last = b.get(12), D = b.get(6); if (D > KEEP) return null;
      for (let i = 0; i < D; i++){ const at = last - b.get(6), o = {}; men.forEach(m => { if (!b.get(1)) return; const has = Array.from({length:G}, () => b.get(1)); const v = has.map(h => h ? b.get(7) : null); if (v.some(x => x > 100)) throw new Error("more"); if (v.some(x => x !== null)) o[m.k] = v; }); if (at >= 0 && !(at > t + 1)) days[dayOf(at)] = o; }      /* a phone whose clock is a little ahead has tomorrow already. The day after that does not exist */
      const c = b.more() ? {code:b.word(), sign:b.word(), by:code(b.get(30), 5), at:b.get(24)} : null; if (c && !okClub(c)) return null; b.end(); return canon({id, name, r, men, days, club:c});
    } catch (_) { return null; }
  }
  function join(a, b){
    if (!a || !b || a.id !== b.id) return a || b || null; const top = better({n:a.name, r:a.r}, {n:b.name, r:b.r}), men = new Map(), days = {}; a.men.concat(b.men).forEach(m => { const q = men.get(m.k); men.set(m.k, q ? Object.assign({}, better(q, m), {s:Math.max(q.s, m.s)}) : m); });
    [a, b].forEach(T => Object.keys(T.days).forEach(d => { const o = days[d] = days[d] || {}; Object.keys(T.days[d]).forEach(k => { o[k] = most(o[k], T.days[d][k]); }); })); return canon({id:a.id, name:top.n, r:top.r, men:[...men.values()], days, club:older(a.club, b.club)});
  }
  /* what a phone kept, or somebody wrote into its memory */
  const okTable = T => { try { return isK(T.id) && title(T.name) === T.name && !!T.name && Number.isInteger(T.r) && Array.isArray(T.men) && T.men.length <= MEN && new Set(T.men.map(m => m.k)).size === T.men.length && T.men.every(m => isK(m.k) && m.n && clean(m.n) === m.n && Number.isInteger(m.r) && okS(m.s)) && T.days && typeof T.days === "object" && Object.keys(T.days).every(d => okNum(num(d)) && Object.values(T.days[d]).every(v => Array.isArray(v) && v.length === G && v.every(x => x === null || good(x) === x))) && (T.club === undefined || okClub(T.club)); } catch (_) { return false; } };

  /* ---------- the count ---------- */
  const total = v => v ? v.reduce((a, x) => a + (x || 0), 0) : 0, did = v => v ? v.filter(x => x !== null).length : 0;
  const placed = (list, same) => list.map((x, i) => { x.place = i && same(list[i - 1], x) ? list[i - 1].place : i + 1; return x; });
  const idle = (T, k, d) => { let n = 0, at = num(d); while (n < KEEP && at >= since(k) && !((T.days[dayOf(at)] || {})[k])){ n++; at--; } return n; };      /* how many days in a row, up to and with d, somebody did not play. Days before he sat down are none */
  /* two orders: list is the way to the raft, top the way to the crown. On a day before FROM they are the same one */
  function stand(men, D, d){
    const t = three(d), two = (a, b) => a.k < b.k ? -1 : 1, dry = (a, b) => b.raft - a.raft || b.of3 - a.of3 || b.pts - a.pts, best = (a, b) => b.pts - a.pts || b.did - a.did;
    const all = men.filter(m => D[m.k]).map(m => { const v = D[m.k], pts = total(v), n = did(v); return {k:m.k, n:m.n, v, raft:t ? t.reduce((a, i) => a + (v[i] === null ? FILL : v[i]), 0) : pts, of3:t ? t.filter(i => v[i] !== null).length : n, pts, did:n}; });
    const list = placed(all.sort((a, b) => dry(a, b) || two(a, b)), (a, b) => !dry(a, b)), top = all.slice().sort((a, b) => best(a, b) || two(a, b)), n = list.length, level = n > 1 && !dry(list[0], list[n - 1]);
    return {d, three:t, list, top, level, king:n > 1 && best(top[0], top[n - 1]) ? top.filter(x => !best(x, top[0])).map(x => x.k) : [], out:n > 1 && !level ? list.filter(x => !dry(x, list[n - 1])).map(x => x.k) : []};
  }
  function day(T, d, on){
    const D = T.days[d] || {}, asleep = T.men.filter(m => !D[m.k] && since(m.k) <= num(d)).map(m => { const z = idle(T, m.k, on ? plus(d, -1) : d); return {k:m.k, n:m.n, idle:z, sea:z >= SEA}; });      /* on: the day is still running, so it is not a miss yet */
    return Object.assign(stand(T.men, D, d), {asleep});
  }
  /* what one more game has to bring. Every number is tried, with all the ties, so the page never promises a point too few */
  function aim(T, d, k, i){
    const D = T.days[d] || {}, l = [].concat(i), was = D[k] ? Math.max(...l.map(j => D[k][j] === null ? -1 : D[k][j])) : -1, at = X => X.list.findIndex(p => p.k === k), A = stand(T.men, D, d), a = at(A), low = a < 0 || A.out.includes(k), ahead = a < 0 ? A.list : A.list.slice(0, a); if (!T.men.some(m => m.k === k) || !ahead.length) return null;
    for (let x = was + 1; x <= 100; x++){ const v = most(D[k], Array.from({length:G}, (_, j) => l.includes(j) ? x : null)), X = stand(T.men, Object.assign({}, D, {[k]:v}), d), b = at(X), dry = !X.out.includes(k) && X.list.length > 1 && !X.level, past = ahead.filter(p => X.list.findIndex(q => q.k === p.k) > b && X.list.find(q => q.k === p.k).place > X.list[b].place); if (past.length && (dry || !low)) return {x, by:past[past.length - 1].k, dry:low && dry, out:X.out}; }
    return null;
  }
  /* Sunday counts double for the week, from the week of TWICE on: before, two of three could not catch the first one any more when Sunday came (node tools/sim/crowd/run.mjs seven). pts: with the double, raw: without it, for the average. Weeks before that stay how they ended */
  const TWICE = "2027-01-04";
  function week(T, today, of){
    const mon = monday(of || today), sun = plus(mon, 6), twice = mon >= TWICE, days = Array.from({length:7}, (_, i) => { const d = plus(mon, i); return Object.assign(day(T, d, d === today), {over:d < today, now:d === today}); }), M = new Map(T.men.map(m => [m.k, {k:m.k, n:m.n, pts:0, raw:0, games:0, crowns:0, exiles:0, played:0}]));
    days.forEach(x => { x.list.forEach(p => { const m = M.get(p.k); m.raw += p.pts; m.pts += twice && x.d === sun ? 2 * p.pts : p.pts; m.games += p.did; m.played++; }); if (x.over){ x.king.forEach(k => M.get(k).crowns++); x.out.forEach(k => M.get(k).exiles++); } }); const same = (a, b) => a.pts === b.pts && a.crowns === b.crowns && a.exiles === b.exiles;
    const list = placed([...M.values()].filter(m => m.played).sort((a, b) => b.pts - a.pts || b.crowns - a.crowns || a.exiles - b.exiles || (a.k < b.k ? -1 : 1)), same), over = today > sun;
    /* the Seagull: the best average of a game, five games or more. Whole numbers, crosswise: a tie is a tie to the last digit. Then more games are worth more. In weeks that ended before FROM there was none */
    const more = (a, b) => b.raw * a.games - a.raw * b.games || b.games - a.games, birds = sun < FROM || list.length < 2 ? [] : list.filter(p => p.games >= LEAST).sort((a, b) => more(a, b) || (a.k < b.k ? -1 : 1)), gull = birds.filter(p => !more(p, birds[0])).map(p => p.k);
    return {mon, sun, twice, over, days, list, champ:list.length > 1 && !same(list[0], list[list.length - 1]) ? list.filter(x => same(x, list[0])).map(x => x.k) : [], gull:gull.length < list.length ? gull : []};
  }
  const avg = p => p.games ? (Math.round(p.raw / p.games * 10) / 10).toString() : "0";      /* 82.4, the way every fan reads an average */
  /* nights in a row that somebody played and stayed. Sleeping through one is not staying */
  const dry = (T, k, today) => { let n = 0; for (let d = plus(today, -1); n < KEEP; d = plus(d, -1)){ const x = day(T, d); if (!x.list.some(p => p.k === k) || x.out.includes(k)) break; n++; } return n; };

  /* ---------- what to play next. have: my seven values, played: {mystery:{nfl:80}} of today. The better league counts, so the other one is a second chance. Higher can be played all day.
     Today's three come first, the quick one before the long one. All three in and I am still the one who goes (o.out): a second try at them, because nothing else gets me off the raft. Then the four for the crown,
     then whatever can still bring most ---------- */
  function next(have, played, leagues, o){
    const L = leagues || ["nfl", "nba"], t = o && o.three || null, all = GAMES.map((g, i) => { const p = (played || {})[g] || {}, left = L.filter(l => p[l] === undefined || p[l] === null), got = have ? have[i] : null; return {g, i, more:100 - (got || 0), lg:left[0] || L[0], again:got !== null && got !== undefined, open:left.length > 0 || g === "higher", in3:!!t && t.includes(i)}; });
    const turn = x => !t ? x.again ? 1 : 0 : x.in3 ? !x.again ? 0 : o.out ? 1 : 3 : !x.again ? 2 : 3, pace = x => t && !x.again ? PACE.indexOf(x.i) : 0, r = all.filter(x => x.open && x.more > 0).sort((a, b) => turn(a) - turn(b) || pace(a) - pace(b) || b.more - a.more || a.i - b.i)[0]; if (!r) return null; delete r.open; return r;
  }

  /* ---------- lines about a night. The most surprising first ---------- */
  const and = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1], pt = n => n + (n === 1 ? " point" : " points");
  function lines(T, d, me){
    const X = day(T, d), L = [], add_ = (w, t) => L.push([w, t]), n = X.list.length, by = k => X.list.find(x => x.k === k), N = x => x.k === me ? "You" : x.n, you = x => x.k === me ? "you" : x.n, names = l => and(l.slice().sort((a, b) => (b === me) - (a === me)).map(k => N(by(k)))); if (n < 2) return [];
    if (X.level) return ["Everybody had " + X.list[0].raft + ". Nobody goes" + (X.king.length ? "." : ", nobody gets the crown.")]; const t = X.three, top = X.top[0], low = X.list[n - 1], rest = X.list.filter(x => !X.out.includes(x.k)), safe = rest[rest.length - 1], gap = safe.raft - low.raft, no = 3 - low.of3, both = X.king.find(k => X.out.includes(k));
    if (both) add_(101, N(by(both)) + " took the crown and the raft. Royalty in exile."); if (!gap) add_(100, t && low.of3 === safe.of3 ? "Same points as " + you(safe) + " in the three. All seven together decided it." : "Same points as " + you(safe) + ", but fewer " + (t ? "of the three" : "games") + ". That did it."); else if (gap <= 12) add_(98, (gap === 1 ? "One point" : gap + " points") + ". That is all that saved " + you(safe) + ".");
    if (X.out.length > 1) add_(96, "A tie at the bottom. It is a big raft."); if (X.king.length > 1) add_(94, names(X.king) + " have to share the crown."); if (top.pts === 700) add_(99, "700 of 700. " + N(top) + " had a perfect day.");
    if (t ? no > 0 : low.did < 3 && top.did > 4) add_(90, N(low) + (t ? " skipped " + (no === 3 ? "all three" : (no === 2 ? "two" : "one") + " of the three") : " played " + (low.did === 1 ? "one game" : "two games")) + ". The raft does not ask why."); if (low.did === G) add_(92, N(low) + " played all seven and still " + (low.k === me ? "have" : "has") + " to go."); if (X.king.length === 1 && n > 2 && top.pts - X.top[1].pts >= 150) add_(84, N(top) + " won by " + (top.pts - X.top[1].pts) + ". Show off.");
    const back = X.out.find(k => day(T, plus(d, -1)).king.includes(k)), again = X.out.find(k => day(T, plus(d, -1)).out.includes(k)), up = X.king.find(k => day(T, plus(d, -1)).out.includes(k)); if (back) add_(97, "Yesterday the crown, today the raft. Poor " + you(by(back)) + "."); if (again) add_(93, N(by(again)) + " again. The raft knows the way."); if (up) add_(95, N(by(up)) + " came back from the raft and took the crown.");
    const z = X.asleep.filter(x => !x.sea).map(N); if (z.length === 1) add_(60, z[0] + " slept through all of it."); else if (z.length > 1) add_(58, z.length + " people slept through all of it.");
    const best = GAMES.map((g, i) => ({g, i, who:X.list.filter(x => x.v[i] === 100)})).filter(x => x.who.length === 1 && x.who[0].k !== top.k)[0]; if (best) add_(50, N(best.who[0]) + (best.who[0].k === me ? " were" : " was") + " the only one with 100 in " + SAY[best.i] + "."); add_(20, "It went from " + X.list[0].raft + " down to " + pt(low.raft) + "."); return L.sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
  }
  root.S7 = {GAMES, SAY, SHOUTS, say, shout, MEN, KEEP, SEND, SEA, FROM, TWICE, FILL, LEAST, PACE, three, clean, title, key, worth, make, add, call, name:rename, put, club, pack, open, join, okTable, day, stand, aim, week, avg, dry, idle, next, lines, total, did, num, dayOf, plus, monday, since, hash, and};
})(typeof window === "undefined" ? globalThis : window);
