/* Four Sundays (/tonight): one table for the playoffs, from Wild Card to the Super Bowl. The brain, no page in here. four.js draws it, tests/tonight/four.mjs holds it.
   Everything lies in the table under f, one entry for each thing somebody did: {"what.who": [changes, ...]}. The higher first number counts, the same one twice: the words decide (both in tonight-brain.js), so two phones always come to the same end. What somebody hit is never written down. Every phone works it out of the picks and the boards, and a finished board can be asked for by its name all year.
     on           [changes, 1 or 0, minute, who]       this table plays it
     c1 .. c4     [1e9 - minute, "12 3 m7 ..."]        the ten cards of a round. The first phone that locks three in lays them
     1.maya1      [changes, "12a 3b m7a", minute]      the three of somebody in round 1
     b.maya1      [changes, 0 to 9, minute]            what the last one has to do: one voice each, until the first kickoff
     v1.maya1     [changes, who, minute]               who ends up last? Once in each of the two weeks without a game
     z            [changes, 1 or 0, minute, who]       the big one is done
   The rules. A hit is one, a game without a result is a half, and in the Super Bowl both count double (x). Points stay. Whoever misses a round gets the lowest score of that round less one, so nobody is ever out. Last after the Super Bowl does the big one. Same points: how far the numbers ended from their lines, all rounds together, then whoever locked in later the last time. Who never picked at all is no part of it. A game that is moved behind the last kickoff keeps its round open until it starts (end), at most until the next round opens: nobody has seen it yet, so whoever still has nothing may pick. Two sentences with the same votes: the one that stands first on the list */
(root => {
  "use strict";
  const MIN = 6e4, P = Date.parse, CARDS = 10, obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, minute = t => Math.floor(t / MIN), B = () => root.TNB;
  /* the board, its name, its short name, when the cards are up, the first and the last kickoff: the same as WAY in road-brain.js */
  const R = [["nfl26-wc", "Wild Card", "WC", "2027-01-13T23:00:00Z", "2027-01-16T21:30:00Z", "2027-01-19T01:15:00Z"], ["nfl26-div", "Divisional", "DIV", "2027-01-20T23:00:00Z", "2027-01-23T21:30:00Z", "2027-01-24T23:30:00Z"], ["nfl26-conf", "Conference", "CONF", "2027-01-27T23:00:00Z", "2027-01-31T20:00:00Z", "2027-01-31T23:30:00Z"], ["nfl26-sb", "Super Bowl", "SB", "2027-02-08T23:00:00Z", "2027-02-14T23:30:00Z", "2027-02-14T23:30:00Z"]].map(([id, n, s, a, b, c], i) => ({i:i + 1, id, n, s, x:i > 2 ? 2 : 1, opens:P(a), first:P(b), last:P(c)}));
  /* what the last one does, once. The number stands in the tables: only add at the end */
  const BIG = ["makes breakfast for everybody", "does the dishes until spring break", "cooks dinner for the whole table", "washes everybody's car", "drives the whole spring break trip", "reads everybody a valentine, out loud", "does five minutes at an open mic", "runs a lemonade stand in February", "spends 12 hours in a diner, minus one per pancake", "wears the shirt the others pick, all week"];
  /* from when the page offers it, until when somebody can still start (two rounds are left), how long the end stays up. The weeks without a game */
  const FROM = P("2027-01-13T15:00:00Z"), STOP = R[2].first, GONE = P("2027-02-23T15:00:00Z"), DEC = P("2027-12-01T15:00:00Z"), WEEKS = [[P("2027-02-01T09:00:00Z"), P("2027-02-08T15:00:00Z")], [P("2027-02-08T15:00:00Z"), R[3].first]];

  /* ---------- what lies in the table ---------- */
  const get = (T, k) => { const v = obj(T && T.f)[k]; return Array.isArray(v) ? v : null; }, put = (T, k, ...v) => { const o = get(T, k); T.f = Object.assign({}, T.f, {[k]:[(o ? o[0] : 0) + 1].concat(v)}); return true; }, sits = (T, k) => !!(T && T.m[k] && !T.m[k].g), seats = T => Object.keys(T.m).filter(k => sits(T, k)).sort();
  const on = T => { const v = get(T, "on"); return v && v[1] === 1 ? {at:v[2] * MIN, who:v[3]} : null; }, rounds = T => { const o = on(T); return o ? R.filter(r => r.last > o.at) : []; }, kick = T => { const o = on(T), L = rounds(T); return (L.find(r => !o || r.first > o.at) || L[0] || R[0]).first; } /* until then everybody votes. Started while a round is on: until the first game of the next one */;
  const left = now => R.filter(r => r.last - 30 * MIN > now), offer = now => now >= FROM && now < STOP, up = (T, now) => now < GONE ? !!on(T) || offer(now) : owes(T, now);
  /* after that the table comes down, but not where somebody still owes the big one: there it hangs until it is done, and a day longer, so that a wrong tap can be taken back. At the latest until the next December. tonight.js and pool.html ask the same before this file is there */
  const owes = (T, now) => !!on(T) && now < DEC && seats(T).filter(k => R.some(r => get(T, r.i + "." + k))).length > 1 && !(paid(T) && paid(T).at < now - 864e5);
  /* loose: until when it can be taken off again. The first kickoff. Started while a round is on: a day, and never after the next kickoff (who is last by then does not get out) */
  const start = (T, k, now) => !on(T) && sits(T, k) && left(now).length > 0 && put(T, "on", 1, minute(now), k), loose = (T, now) => { const o = on(T); return !!o && now < Math.max((rounds(T)[0] || R[0]).first, Math.min(kick(T), o.at + 864e5)); }, stop = (T, k, now) => loose(T, now) && put(T, "on", 0, minute(now), k);

  /* ---------- the cards: ten out of one round, whatever day their game is on. One of every game, the last game has three, so somebody who comes late still finds three, then once more around from the last one back ---------- */
  const lines = b => b ? (b.lines || []).concat(b.more || []) : [], begun = (l, now) => !!l && (P(l.starts) <= now || !!l.now || !!l.result), free = (l, now) => !!l && !l.off && !begun(l, now + 2 * MIN);
  function deal(b, now){
    const L = lines(b).map((l, i) => ({l, i, at:P(l.starts)})).filter(x => free(x.l, now) && /^[a-z]?\d{1,3}$/.test(x.l.id)), G = [...new Set(L.slice().sort((a, b) => a.at - b.at || a.i - b.i).map(x => x.l.game))], out = [], men = new Set(), n = {}; let team = 0;
    const take = g => { const x = out.length < CARDS && L.find(x => x.l.game === g && !out.includes(x) && !men.has(x.l.who || x.l.label) && (x.l.kind === "prop" || team < 2)); if (!x) return false; if (x.l.kind !== "prop") team++; men.add(x.l.who || x.l.label); n[g] = (n[g] || 0) + 1; out.push(x); return true; };
    G.forEach(take); const end = G[G.length - 1]; while (G.length > 1 && n[end] < 3 && take(end)); for (let more = true; more; ){ more = false; G.slice().reverse().forEach(g => { more = take(g) || more; }); }
    return out.length < 5 ? [] : out.sort((a, b) => a.at - b.at || a.i - b.i).map(x => x.l.id);
  }
  const cards = (T, i, b, now) => { const v = get(T, "c" + i), L = v && typeof v[1] === "string" ? [...new Set(v[1].split(" "))].filter(x => /^[a-z]?\d{1,3}$/.test(x)).slice(0, CARDS) : []; return L.length > 4 ? L : deal(b, now); };

  /* ---------- three of somebody. They can change as long as none of the three has begun ---------- */
  const three = L => L.length === 3 && L.every(p => /^[a-z]?\d{1,3}[ab]$/.test(p)) && new Set(L.map(p => p.slice(0, -1))).size === 3, mine = (T, i, k) => { const v = get(T, i + "." + k), L = v && typeof v[1] === "string" ? v[1].split(" ") : []; return three(L) ? {p:L, at:v[2] * MIN} : null; }, line = (i, p, find) => find(R[i - 1].id + "." + p.slice(0, -1));
  function lock(T, i, k, L, now, find, laid){
    const was = mine(T, i, k); if (!three(L) || !sits(T, k) || !rounds(T).some(r => r.i === i) || L.some(p => !free(line(i, p, find), now)) || was && was.p.some(p => begun(line(i, p, find), now))) return false; if (was && was.p.join(" ") === L.join(" ")) return true;
    if (laid && laid.length > 4 && !get(T, "c" + i)) T.f = Object.assign({}, T.f, {["c" + i]:[1e9 - minute(now), laid.join(" ")]}); return put(T, i + "." + k, L.join(" "), minute(now));
  }

  /* until when a round is open: its last kickoff as planned, or as it is now for the ten cards that lie here */
  const end = (T, r, find) => Math.min((R[r.i] || {opens:GONE}).opens, Math.max(r.last, ...String((get(T, "c" + r.i) || [])[1] || "").split(" ").map(x => { const l = find && x && find(r.id + "." + x); return l && !l.off && !l.result && P(l.starts) || 0; })));

  /* ---------- who is where ---------- */
  /* final(id): that board is counted, so a card without a result counts as a half */
  function round(T, r, find, now, final){
    const men = {}; seats(T).forEach(k => { const m = mine(T, r.i, k); if (!m) return; const p = m.p.map(x => { const l = line(r.i, x, find) || null, s = x.slice(-1), e = l && (l.result || B().early(l)), res = l && m.at > P(l.starts) ? 0 : e ? e === "void" ? .5 : e === s ? 1 : 0 : final(r.id) ? .5 : null, g = l && (res === 1 || res === 0) ? B().gap(l) : null; return {x, s, l, res, on:begun(l, now) && res === null, far:g ? Math.round(Math.abs(g) * (res ? 1 : -1) / B().usual(l) * 1000) : 0}; }); men[k] = {p, at:m.at, v:p.reduce((n, x) => n + (x.res || 0), 0) * r.x, left:p.filter(x => x.res === null).length, far:p.reduce((n, x) => n + x.far, 0)}; });
    const K = Object.keys(men), over = now > end(T, r, find) && K.every(k => !men[k].left); return {r, men, over, low:K.length ? Math.min(...K.map(k => men[k].v)) : null, begun:now >= r.first};
  }
  /* L: the rounds that count (somebody started on January 20: three). men: first to last, c: one field for each round {v, left} or {v, miss} or {v:null}, nothing yet */
  function table(T, find, now, final){
    const L = rounds(T).map(r => round(T, r, find, now, final || (() => false))), men = seats(T).filter(k => L.some(x => x.men[k])).map(k => { const c = L.map(x => x.men[k] ? {v:x.men[k].v, left:x.men[k].left} : x.over ? {v:x.low === null ? 0 : x.low - 1, miss:true} : {v:null}); return {k, c, sum:c.reduce((n, x) => n + (x.v || 0), 0), far:L.reduce((n, x) => n + (x.men[k] ? x.men[k].far : 0), 0), at:Math.max(...L.map(x => x.men[k] ? x.men[k].at : 0))}; });
    men.sort((a, b) => b.sum - a.sum || b.far - a.far || a.at - b.at || (a.k < b.k ? -1 : 1)); const over = L.length > 0 && L.every(x => x.over); return {L, men, over, played:L.filter(x => x.over && x.low !== null).length, last:over && men.length > 1 ? men[men.length - 1].k : "", first:over && men.length > 1 ? men[0].k : ""};
  }
  /* the round people can pick for right now, and who of the table has not */
  const open = (T, now, find) => rounds(T).find(r => now >= r.opens && now < end(T, r, find)) || null, missing = (T, i) => seats(T).filter(k => !mine(T, i, k));

  /* ---------- one voice each: what the last one does, and in the weeks without a game who that will be ---------- */
  const voices = T => BIG.map((w, n) => seats(T).filter(k => { const v = get(T, "b." + k); return v && v[1] === n; })), big = T => { const V = voices(T), top = Math.max(...V.map(L => L.length)), i = Math.max(0, V.findIndex(L => L.length === top)); return {i, w:BIG[i], V, n:top, sum:V.reduce((n, L) => n + L.length, 0), tie:top > 0 && V.filter(L => L.length === top).length > 1}; }, vote = (T, k, n, now) => !!on(T) && sits(T, k) && !!BIG[n] && now < kick(T) && ((get(T, "b." + k) || [])[1] === n || put(T, "b." + k, n, minute(now)));
  const week = now => WEEKS.findIndex(w => now >= w[0] && now < w[1]) + 1, said = (T, w, k) => { const v = get(T, "v" + w + "." + k); return v && sits(T, v[1]) ? v[1] : ""; }, guess = (T, w, k, who, now) => !!on(T) && week(now) === w && sits(T, k) && sits(T, who) && k !== who && (said(T, w, k) === who || put(T, "v" + w + "." + k, who, minute(now))), guesses = (T, w) => { const o = {}; seats(T).forEach(k => { const x = said(T, w, k); if (x) (o[x] = o[x] || []).push(k); }); return o; }, right = (T, last) => last ? seats(T).filter(k => [1, 2].some(w => said(T, w, k) === last)) : [];
  const stamp = (T, k, yes, now) => !!on(T) && sits(T, k) && put(T, "z", yes ? 1 : 0, minute(now), k), paid = T => { const v = get(T, "z"); return v && v[1] === 1 ? {at:v[2] * MIN, who:v[3]} : null; };

  const FOURB = {R, BIG, FROM, STOP, GONE, DEC, WEEKS, on, owes, rounds, kick, left, offer, up, start, loose, stop, deal, cards, mine, lock, begun, free, line, table, end, open, missing, voices, big, vote, week, said, guess, guesses, right, stamp, paid};
  if (typeof module !== "undefined" && module.exports) module.exports = FOURB; else root.FOURB = FOURB;
})(typeof globalThis !== "undefined" ? globalThis : this);
