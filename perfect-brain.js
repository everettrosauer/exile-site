/* The brain of Perfect season (/perfect): what the wheel gives, what five men are worth, how the season goes. No page in here, so a test can run it (exile-server tools/perfect).

   The same seed gives the same spins to everybody, on every phone, whatever skips somebody takes. The same men with the same seed give the same season.

   Five bars, one for each thing a team needs. Every man brings some of each, in percent of a full bar (perfect-nba.json, perfect-nfl.json: his best season for that team in those ten
   years, counted against his own time). What is missing from a bar costs games. All five full: nobody beats you. That is the whole game, and the page says so. */
(root => {
  "use strict";
  const PLACES = {nba:["G", "G", "F", "F", "C"], nfl:["QB", "RB", "WR", "WR", "TE", "DEF"]}, GAMES = {nba:82, nfl:17};
  const BARS = {nba:["Scoring", "Passing", "Boards", "Stops", "Threes"], nfl:["Passing", "Running", "Catching", "Touchdowns", "Defense"]};
  /* games an empty bar costs */
  const COST = {nba:[70, 38, 42, 46, 34], nfl:[10.9, 7.5, 9.2, 5.8, 10.4]}, BEND = {nba:1.1, nfl:1.1};
  /* where a team went when it moved, for "another decade" */
  const KIN = {nba:[["SEA", "OKC"], ["NJ", "BKN"], ["VAN", "MEM"]], nfl:[["OAK", "LV"], ["STL", "LAR"], ["SD", "LAC"]]};

  const hash = s => { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++){ h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^ h >>> 16) >>> 0; };
  const dice = s => { let a = hash(s); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  /* the file -> boards: {i, t:"CHI", d:1990, men:[{id:"12.3", n, w:"GF", y, f:[facts], b:[5 bars], i, k}]} */
  function read(data){
    const lg = data.league, boards = data.boards.map((x, i) => ({i, t:x.t, d:x.d, men:x.m.split(";").map((s, k) => { const p = s.split(","), b = p.pop().split(" ").map(Number); return {id:i + "." + k, i, k, n:p[0], w:p[1], y:Number(p[2]), f:p.slice(3).map(Number), b}; })}));
    const clan = {}; KIN[lg].forEach(l => l.forEach(t => { clan[t] = l[0]; })); boards.forEach(b => { b.clan = clan[b.t] === "OAK" || clan[b.t] === "STL" || clan[b.t] === "SD" || clan[b.t] === "SEA" || clan[b.t] === "NJ" || clan[b.t] === "VAN" ? clan[b.t] : b.t; });
    return {lg, v:data.v || 1, boards, same:data.same || {}, places:PLACES[lg], games:GAMES[lg], bars:BARS[lg], rounds:PLACES[lg].length};
  }
  const man = (D, id) => { const [i, k] = String(id).split(".").map(Number), b = D.boards[i]; return b && b.men[k] || null; };

  /* ---------- who fits where ---------- */
  const can = (D, m, p) => D.lg === "nfl" ? m.w === p : m.w.includes(p);
  /* seats: which place each man takes, so that all of them have one. null: not possible. Whoever can play one place only goes first. */
  function seat(D, men){
    const P = D.places, got = Array(P.length).fill(null), order = men.map((m, i) => i).sort((a, b) => men[a].w.length - men[b].w.length || a - b);
    if (D.lg === "nfl"){ for (const i of men.keys()){ const s = P.findIndex((p, k) => got[k] === null && p === men[i].w); if (s < 0) return null; got[s] = i; } return got; }
    const go = n => { if (n === order.length) return true; const i = order[n]; for (let s = 0; s < P.length; s++) if (got[s] === null && can(D, men[i], P[s])){ got[s] = i; if (go(n + 1)) return true; got[s] = null; } return false; };
    return men.length <= P.length && go(0) ? got : null;
  }
  const person = m => m.w === "DEF" ? m.id : m.n;
  const fits = (D, men, m) => !men.some(x => person(x) === person(m)) && !!seat(D, men.concat(m));

  /* ---------- the wheel ---------- */
  function spins(D, seed){ const r = dice("perfect " + D.lg + " " + seed), out = [], used = new Set(); while (out.length < D.rounds){ const i = Math.floor(r() * D.boards.length), b = D.boards[i]; if (used.has(b.t)) continue; used.add(b.t); out.push(i); } return out; }
  /* A skip. "team": another team, the same ten years. "years": the same club, other years (null when it only has these). It hangs on the seed, the round and what is up now, never on what was picked. */
  function skip(D, seed, round, now, what){
    const b = D.boards[now], base = spins(D, seed), l = D.boards.filter(x => x.i !== now && (what === "team" ? x.d === b.d && x.clan !== b.clan && !base.includes(x.i) : x.clan === b.clan && x.d !== b.d)); if (!l.length) return null;
    return l[Math.floor(dice("skip " + D.lg + " " + seed + " " + round + " " + what + " " + now)() * l.length)].i;
  }

  /* ---------- what they are worth ---------- */
  const sums = men => { const b = [0, 0, 0, 0, 0]; for (const m of men) for (let k = 0; k < 5; k++) b[k] += m.b[k]; return b; };
  const price = (lg, b) => { let n = 0; for (let k = 0; k < 5; k++) if (b[k] < 100) n += COST[lg][k] * Math.pow(1 - b[k] / 100, BEND[lg]); return n; };
  function record(D, men){
    const b = sums(men), cost = b.map((v, k) => v < 100 ? COST[D.lg][k] * Math.pow(1 - v / 100, BEND[D.lg]) : 0), all = cost.reduce((a, x) => a + x, 0), l = Math.min(D.games, Math.round(all));
    /* the lost games, given to the bars that cost them */
    const by = cost.map(c => all ? Math.floor(c / all * l) : 0); let left = l - by.reduce((a, x) => a + x, 0); cost.map((c, k) => [all ? c / all * l - by[k] : 0, k]).sort((x, y) => y[0] - x[0]).forEach(([, k]) => { if (left > 0){ by[k]++; left--; } });
    return {w:D.games - l, l, bars:b, by};
  }

  /* The best that was possible with these boards and no skip, how many teams there were, and how many of them go through without a loss. */
  function best(D, list, most = 4e6){
    const N = list.length, boards = list.map(i => D.boards[i].men), lg = D.lg, B = [0, 0, 0, 0, 0], C = COST[lg], P = D.places, men = []; let top = null, low = 1e9, all = 0, perfect = 0, steps = 0;
    const type = m => lg === "nfl" ? 1 << P.indexOf(m.w) : [..."GFC"].reduce((a, p) => a | (m.w.includes(p) ? p === "G" ? 1 : p === "F" ? 2 : 4 : 0), 0);
    const T = boards.map(l => l.map(type)), cnt = new Int8Array(64), room = lg === "nfl" ? null : t => { let n = 0; if (t & 1) n += 2; if (t & 2) n += 2; if (t & 4) n += 1; return n; };
    const okay = lg === "nfl" ? t => cnt[t] < (t === 1 << 2 ? 2 : 1) : () => true, whole = () => { if (lg === "nfl") return true; for (let s = 1; s < 8; s++){ let n = 0; for (let t = 1; t < 8; t++) if ((t & s) === t) n += cnt[t]; if (n > room(s)) return false; } return true; };
    (function go(r){
      if (++steps > most) return;
      if (r === N){ all++; let n = 0; for (let k = 0; k < 5; k++) if (B[k] < 100) n += C[k] * Math.pow(1 - B[k] / 100, BEND[lg]); if (n < .5) perfect++; if (n < low){ low = n; top = men.slice(); } return; }
      const l = boards[r]; for (let j = 0; j < l.length; j++){ const m = l[j], t = T[r][j]; if (!okay(t)) continue; let twin = false; for (let q = 0; q < r; q++) if (men[q].n === m.n && m.w !== "DEF"){ twin = true; break; } if (twin) continue;
        cnt[t]++; if (whole()){ men[r] = m; for (let k = 0; k < 5; k++) B[k] += m.b[k]; go(r + 1); for (let k = 0; k < 5; k++) B[k] -= m.b[k]; } cnt[t]--; }
    })(0);
    men.length = 0; return top ? Object.assign(record(D, top), {men:top, all, perfect}) : null;
  }
  /* Can these spins go all the way? A quick no first: take any of the bars together; if even the best man for them from every board (in football: the best way to fill the places) leaves
     them short, no team can fill them all. Most spins fall here, and the long count is only for the rest. */
  const SETS = Array.from({length:31}, (_, i) => [0, 1, 2, 3, 4].filter(k => i + 1 >> k & 1));
  function hope(D, list){
    const P = D.places, nfl = D.lg === "nfl", full = (1 << P.length) - 1;
    return SETS.every(S => {
      const want = S.length * 100 - 2, v = m => S.reduce((a, k) => a + m.b[k], 0);
      if (!nfl) return list.reduce((a, i) => a + Math.max(...D.boards[i].men.map(v)), 0) >= want;
      let at = new Float64Array(full + 1).fill(-1); at[0] = 0;
      for (const i of list){ const top = {}; for (const m of D.boards[i].men){ const x = v(m); if (!(top[m.w] >= x)) top[m.w] = x; } const n = new Float64Array(full + 1).fill(-1); for (let q = 0; q <= full; q++) if (at[q] >= 0) for (let p = 0; p < P.length; p++) if (!(q >> p & 1) && top[P[p]] !== undefined) n[q | 1 << p] = Math.max(n[q | 1 << p], at[q] + top[P[p]]); at = n; }
      return at[full] >= want;
    });
  }
  /* The spins of the day: the first ones in line that can go through without a loss and without a skip. So there is always an answer. */
  function daily(D, day){ for (let n = 0; n < 5000; n++){      /* one day in forty needs more than 400 in football */ const seed = day + (n ? "." + n : ""), l = spins(D, seed); if (!hope(D, l)) continue; const b = best(D, l); if (b && b.l === 0) return {seed, best:b}; } return {seed:day, best:best(D, spins(D, day))}; }

  /* The one pick that cost the most: what one other man from the boards he saw would have been worth, all else the same. */
  function regret(D, boards, men){ const was = record(D, men).w; let top = null; men.forEach((m, r) => { const rest = men.filter((x, i) => i !== r); for (const x of D.boards[boards[r]].men) if (x.id !== m.id && fits(D, rest, x)){ const w = record(D, rest.concat(x)).w; if (w > was && (!top || w > top.w)) top = {round:r, took:m, left:x, w, more:w - was}; } }); return top; }

  /* ---------- the season ---------- */
  /* One line a game: {w, us, them, opp:{t, d}, star, why}. The losses fall where the dice say, more often against the strong ones; why: the bar that lost it.
     The man who beat you is never one of yours: LeBron can not score 40 against his own team, not even in another shirt. */
  function season(D, seed, men){
    const R = record(D, men), r = dice("season " + D.lg + " " + seed + " " + men.map(m => m.id).sort().join(" ")), n = D.games, nba = D.lg === "nba", mine = new Set(men.map(m => m.i)), us_ = new Set(men.map(person));
    const strong = b => b._s || (b._s = b.men.map(m => m.b.reduce((a, x) => a + Math.min(x, 45), 0)).sort((x, y) => y - x).slice(0, 5).reduce((a, x) => a + x, 0));
    const pool = D.boards.filter(b => !mine.has(b.i)), opp = []; while (opp.length < n){ const b = pool[Math.floor(r() * pool.length)]; if (!opp.slice(-8).includes(b)) opp.push(b); }
    const order = opp.map((b, i) => [strong(b) * (.75 + .5 * r()), i]).sort((a, b) => b[0] - a[0]).map(x => x[1]), lost = new Map(), why = []; R.by.forEach((c, k) => { for (let i = 0; i < c; i++) why.push(k); }); for (let i = why.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [why[i], why[j]] = [why[j], why[i]]; }
    order.slice(0, R.l).forEach((g, i) => lost.set(g, why[i]));
    const need = R.l / n, games = opp.map((b, i) => {
      const L = lost.has(i), k = L ? lost.get(i) : null, star = b.men.filter(m => m.w !== "DEF" && !us_.has(person(m))).sort((x, y) => (k === null ? 0 : y.b[k] - x.b[k]) || y.b[0] - x.b[0])[Math.floor(r() * 2)] || b.men[0]; let us, them;
      if (nba){ const pace = 98 + Math.floor(r() * 18), gap = 1 + Math.floor(Math.pow(r(), 1.6) * (L ? 9 + 16 * need : 26 - 14 * need)); us = L ? pace - gap : pace + Math.ceil(gap / 2); them = L ? pace : pace - Math.floor(gap / 2) - (gap < 2 ? 1 : 0); if (us === them) L ? them++ : us++; }
      else { const S = [3, 6, 7, 10, 13, 14, 16, 17, 20, 21, 23, 24, 27, 28, 30, 31, 34, 35, 38, 41, 42, 45], hi = 8 + Math.floor(r() * (L ? 9 : 13)), lo = Math.max(0, hi - 1 - Math.floor(r() * (L ? 5 : 9))); us = L ? S[lo] : S[hi]; them = L ? S[hi] : S[lo]; }
      return {w:!L, us, them, opp:{t:b.t, d:b.d, i:b.i}, star, why:k};
    });
    let run = 0, long = 0; games.forEach(g => { run = g.w ? run + 1 : 0; long = Math.max(long, run); }); return Object.assign(R, {games, long});
  }

  root.PB = {read, man, seat, fits, can, spins, skip, sums, price, record, best, hope, daily, regret, season, dice, PLACES, GAMES, BARS, COST};
})(typeof window === "undefined" ? globalThis : window);
