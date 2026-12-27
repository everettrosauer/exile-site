/* The brain of Rewind (/rewind): a finished board becomes a night that runs again in under a minute. No page in here, so a test can run it with node.
   What is real: the lines, the final numbers, the final scores. What is ours: the way there (which run, which minute) and the people at the table. Both are thrown from the board, so everybody sees the same night.
     RW.read(raw)              a board as the server tells it (boardView in functions/knockout/logic.ts), checked: {id, lg, name, at, lines, out} or null. A line that does not add up is left out, out: who did not play
     RW.shelf(lists)           several lists of boards as one, newest first, nothing twice
     RW.rivals(B)              seven at the table: Penny and six with a character, three picks each   [{k, n, say, picks:[{l, s}]}]
     RW.night(B)               {games:{"Jets at Bills":[[x, away, home], ...]}, lines:{id:[[x, number], ...]}}      x: how much of the night is over, 0 to 1
     RW.val(B, l, x)           his number at that time. A spread: by how much his team leads      RW.score(B, game, x)  [away, home]
     RW.p(B, l, x)             the chance of over (or yes), 0 to 1. 1 or 0 only when nothing can change it any more      RW.how(B, pick, x)  "hit" | "miss" | ""
     RW.table(B, seats, x)     the seats in order, best first: [{i, pts, hits, miss, p:["hit", "", ...]}]. Same hits: whoever was further on the right side of his lines
     RW.safe(B, seats, i, x)   the chance that seat i is not among the last three
     RW.clock(lg, x)           {q:1 to 4, left:seconds, say:"4:12", late:the last two minutes, over}      RW.TIME, RW.at(ms)  how the seconds of the show become x
     RW.pack(id, rows) RW.open(text)     a link: the board and up to six people with their three picks. Nothing in it is believed
   Needs house.js (HOUSE) for Penny. */
(root => {
  "use strict";
  const rng = words => { let a = 2166136261; for (const c of String(words)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };      /* the kit's dice (AR.rng) */
  const mix = (list, d) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(d() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const num = v => typeof v === "number" && isFinite(v), sum = a => a.reduce((x, y) => x + y, 0), clamp = (v, a, z) => Math.max(a, Math.min(z, v)), txt = (v, n) => String(v === null || v === undefined ? "" : v).slice(0, n || 60);
  const SEATS = 8, OUT = 3, NEED = 3, SOON = {nfl:58 / 60, nba:46 / 48};      /* two minutes left */

  /* ---------- a board ---------- */
  const points = t => { const m = [...String(t || "").matchAll(/([A-Z]{2,4}) (\d{1,3})/g)].map(x => [x[1], Number(x[2])]); return m.length === 2 ? m : null; };
  function line(l){
    if (!l || !/^[\w-]{1,24}$/.test(l.id) || !/^(prop|total|spread)$/.test(l.kind) || !num(l.line) || !/^[ab]$/.test(l.result || "")) return null;
    const two = String(l.game || "").split(" at "), s = points(l.now && l.now.text), v = l.now && num(l.now.v) ? l.now.v : null, T = Array.isArray(l.teams) && l.teams.length === 2 ? l.teams.map(t => txt(t, 4)) : s ? s.map(x => x[0]) : null; if (two.length !== 2 || !T) return null;
    const end = s ? T.map((t, i) => { const m = s.find(x => x[0] === t); return m ? m[1] : s[i][1]; }) : null, side = l.kind === "spread" ? two.indexOf(l.who) : -1, over = l.kind === "spread" ? (side < 0 || !end ? null : end[side] - end[1 - side] + l.line > 0) : v === null ? null : v > l.line;
    if (over === null || over !== (l.result === "a") || (l.kind !== "spread" && (v < 0 || v > 999 || v % 1))) return null;
    return {id:String(l.id), game:txt(l.game), kind:l.kind, label:txt(l.label, 90), a:txt(l.a, 20), b:txt(l.b, 20), line:l.line, who:txt(l.who), what:txt(l.what), v:l.kind === "spread" ? end[side] - end[1 - side] : v, result:l.result, teams:T, end, side, card:l.card ? {t:txt(l.card.t, 4), n:txt(l.card.n, 3), pos:txt(l.card.pos, 4), last:(Array.isArray(l.card.last) ? l.card.last : []).slice(0, 10).filter(g => g && num(g.v)).map(g => ({v:g.v})), avg:null} : null, pid:l.pid ? txt(l.pid, 14) : null, starts:l.starts, league:l.league === "nba" ? "nba" : "nfl"};
  }
  const read = raw => {
    if (!raw || !/^[a-z0-9][\w-]{2,39}$/i.test(raw.id || "") || /^test-/.test(raw.id) || !Array.isArray(raw.lines) || (raw.status && raw.status !== "final")) return null;
    const lg = raw.league === "nba" || (raw.lines[0] && raw.lines[0].league === "nba") || /^nba/.test(raw.id) ? "nba" : "nfl", lines = raw.lines.slice(0, 16).map(l => line(Object.assign({}, l, {league:lg}))).filter(Boolean), at = raw.first_at || (raw.lines[0] || {}).starts; if (lines.length < 6 || !at || isNaN(Date.parse(at))) return null;
    return {id:raw.id, lg, name:txt(raw.name, 30), at:new Date(at).toISOString(), lines, first_at:at, out:raw.lines.filter(l => l && l.result === "void" && l.who).map(l => txt(l.who))};
  };
  const face = B => B.lg + B.lines.map(l => l.label + l.line).sort().join("|");
  const shelf = (...lists) => { const ids = new Set(), faces = new Set(), out = []; lists.flat().forEach(raw => { const B = read(raw); if (!B || ids.has(B.id) || faces.has(face(B))) return; ids.add(B.id); faces.add(face(B)); out.push(B); }); return out.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)); };

  /* ---------- the table. Their picks come from the board alone. Two of them know how it ended, and one of those gets it wrong anyway ---------- */
  const flip = s => s === "a" ? "b" : "a", first3 = (L, d, side, want) => mix(L, d).sort((x, y) => (want ? want(y) - want(x) : 0)).slice(0, NEED).map(l => ({l:l.id, s:side(l)}));
  const CAST = [
    {k:"cole", n:"Cole", say:"Only taps over", play:(L, d) => first3(L, d, () => "a", l => l.kind === "spread" ? 0 : 1)},
    {k:"dre", n:"Dre", say:"Always takes the underdog", play:(L, d) => first3(L, d, l => l.kind === "spread" ? (l.line < 0 ? "b" : "a") : d() < .5 ? "a" : "b", l => l.kind === "spread" ? 1 : 0)},
    {k:"priya", n:"Priya", say:"Scary good", play:(L, d) => first3(L, d, l => d() < .84 ? l.result : flip(l.result))},
    {k:"jake", n:"Jake", say:"Has never been right", play:(L, d) => first3(L, d, l => d() < .8 ? flip(l.result) : l.result)},
    {k:"grandma", n:"Grandma", say:"Under. Trusts nobody", play:(L, d) => first3(L, d, () => "b", l => l.kind === "spread" ? 0 : 1)},
    {k:"theo", n:"Theo", say:"Likes the jersey", play:(L, d) => first3(L, d, () => d() < .5 ? "a" : "b", l => l.kind === "prop" ? 1 : 0)},
  ];
  const rivals = B => {
    const pen = root.HOUSE ? root.HOUSE.penny({id:B.id, first_at:B.first_at, lines:B.lines}).picks.map(p => ({l:String(p.l), s:p.s})) : first3(B.lines, rng("penny " + B.id), () => "a");
    return CAST.map(c => ({k:c.k, n:c.n, say:c.say, picks:c.play(B.lines, rng("rewind " + c.k + " " + B.id))})).concat({k:"penny", n:"Penny", say:"Is a coin. Flips", picks:pen});
  };

  /* ---------- the way there ---------- */
  const roll = (d, ...bins) => { let r = d(); for (const [p, lo, hi] of bins){ r -= p; if (r < 0) return lo + Math.floor(d() * (hi - lo + 1)); } return bins[0][1]; };
  const STEP = {
    "passing yards":[d => roll(d, [.5, 4, 11], [.34, 12, 22], [.16, 23, 44]), 30], "rushing yards":[d => roll(d, [.6, 1, 5], [.3, 6, 12], [.1, 13, 31]), 16], "receiving yards":[d => roll(d, [.5, 4, 11], [.35, 12, 21], [.15, 22, 41]), 24], "rushing + receiving yards":[d => roll(d, [.5, 1, 6], [.35, 7, 14], [.15, 15, 33]), 20],
    points:[d => roll(d, [.2, 1, 1], [.52, 2, 2], [.28, 3, 3]), 3], "points + rebounds + assists":[d => roll(d, [.45, 1, 1], [.37, 2, 2], [.18, 3, 3]), 3], "kicking points":[d => roll(d, [.5, 1, 1], [.5, 3, 3]), 3],
  };
  const SOLO = [() => 1, 1], stepOf = l => l.kind === "prop" && STEP[l.what] || SOLO, late = l => l.result === "a" && l.kind === "prop" && Math.ceil(l.v - l.line) <= stepOf(l)[1];
  const build = (F, step) => { const out = []; let s = 0; while (s < F){ const j = Math.min(step(), F - s); out.push(j); s += j; } return out; };
  /* times for n things: one quarter is quiet, the others are not. even: a whole basketball team, which scores in all four */
  const times = (n, d, a, z, even) => { const q = Math.floor(d() * 4), w = [1, 1, 1, 1].map((v, i) => even ? .84 + d() * .32 : i === q ? .22 : .7 + d() * .6), all = sum(w), out = []; for (let i = 0; i < n; i++){ let r = d() * all, k = 0; while (k < 3 && r > w[k]) r -= w[k++]; out.push(a + (z - a) * (k + d()) / 4); } return out.sort((x, y) => x - y); };
  /* how a football team gets to 17: touchdowns with the kick, field goals, and only if it has to be something strange. kick: what the kicker had of it */
  const plays = (p, kick) => { let best = null; for (let fg = 0; fg < 9; fg++) for (let td = 0; td < 11; td++) for (let six = 0; six < 4; six++) for (let two = 0; two < 3; two++) for (let saf = 0; saf < 3; saf++){ if (7 * td + 3 * fg + 6 * six + 8 * two + 2 * saf !== p || (num(kick) && td + 3 * fg !== kick)) continue; const cost = six * 3 + two * 4 + saf * 7 + Math.abs(fg - td * .8); if (!best || cost < best.cost) best = {cost, l:[].concat(Array(td).fill(7), Array(fg).fill(3), Array(six).fill(6), Array(two).fill(8), Array(saf).fill(2))}; } return best && best.l; };
  function match(g, L, d, lg, kick){      /* one game: of many ways to the same score, the one that keeps its lines open longest */
    const [A, H] = g.end, near = Math.abs(A - H) <= 7, of = (p, i) => lg === "nfl" ? plays(p, kick[i]) || plays(p) || build(p, () => 1) : build(p, () => STEP.points[0](d)); let best = null;
    for (let k = 0; k < (lg === "nfl" ? 60 : 36); k++){
      const ev = [0, 1].flatMap(i => { const j = mix(of([A, H][i], i), d); return times(j.length, d, .02, lg === "nfl" ? .985 : .994, lg === "nba").map((x, n) => [x, i, j[n]]); }).sort((x, y) => x[0] - y[0]); if (lg === "nba" && near && ev.length) ev[ev.length - 1][0] = .9978;
      let a = 0, h = 0, fun = 0, far_ = 0; const Q = [0, 0, 0, 0, 0, 0, 0, 0], was = new Map(), path = [[0, 0, 0]]; ev.forEach(([x, i, p]) => { if (i) h += p; else a += p; Q[i * 4 + Math.min(3, Math.floor(x * 4))] += p; path.push([x, a, h]); L.forEach(l => { const on = l.kind === "total" ? a + h > l.line : (l.side ? h - a : a - h) + l.line > 0; if (was.has(l.id) && was.get(l.id) !== on) fun += x * x; was.set(l.id, on); }); far_ = Math.max(far_, Math.abs(a - h)); if (x < .9 && Math.abs(a - h) <= 3) fun += .02; }); if (lg === "nba") fun -= (far_ > Math.abs(A - H) + 15 ? 90 : 0) + 30 * Q.filter((v, n) => v < .15 * g.end[n >> 2] || v > .36 * g.end[n >> 2]).length;      /* nobody believes 25 to 3 */
      if (!best || fun > best.fun) best = {fun, path, ev};
    }
    return best;
  }
  const nights = new Map();
  function night(B){
    if (nights.has(B.id)) return nights.get(B.id); const N = {games:{}, lines:{}}, ev = {}, soon = SOON[B.lg], G = new Map(); B.lines.forEach(l => { const g = G.get(l.game) || {end:null, L:[], teams:l.teams}; g.end = g.end || l.end; g.L.push(l); G.set(l.game, g); });
    G.forEach((g, k) => { if (!g.end) return; const kick = g.teams.map(t => { const m = g.L.find(l => l.what === "kicking points" && l.card && l.card.t === t); return m ? m.v : null; }), M = match(g, g.L.filter(l => l.kind !== "prop"), rng("night " + B.id + k), B.lg, kick); N.games[k] = M.path; ev[k] = M.ev; });
    /* the close ones end in the last two minutes, one after the other and never two at once */
    const close = mix(B.lines.filter(late), rng("late " + B.id)), slot = new Map(close.map((l, i) => [l.id, soon + (1 - soon) * (.1 + .84 * (i + .5) / close.length)]));
    B.lines.forEach(l => {
      if (l.kind !== "prop") return; const d = rng("line " + B.id + l.id), [step, most] = stepOf(l), F = l.v, side = l.card ? l.teams.indexOf(l.card.t) : -1, own = (ev[l.game] || []).filter(e => e[1] === side); let s = 0; const path = [[0, 0]], put = (x, j) => { s += j; path.push([x, s]); };
      N.lines[l.id] = path; if (!F) return;
      if (B.lg === "nfl" && l.what === "kicking points"){ const k = own.map(e => [e[0], e[2] === 7 ? 1 : e[2] === 3 ? 3 : 0]).filter(e => e[1]); if (sum(k.map(e => e[1])) === F){ k.forEach(e => put(e[0], e[1])); return; } }
      if (l.what === "TD passes"){ const k = mix(own.filter(e => e[2] >= 6), d).slice(0, F).sort((a, b) => a[0] - b[0]); if (k.length === F){ k.forEach(e => put(e[0], 1)); return; } }
      const gap = Math.ceil(F - l.line), end = slot.has(l.id) ? clamp(gap + Math.floor(d() * Math.min(most - gap + 1, 5)), gap, Math.min(F, most)) : 0, j = end ? mix(build(F - end, () => step(d)), d).concat(end) : mix(build(F, () => step(d)), d), tease = l.result === "b" && l.line - F <= most, t = times(j.length, d, .015, end ? soon - .02 : tease ? .93 : .97);
      if (end) t[t.length - 1] = slot.get(l.id); else if (tease) t[t.length - 1] = Math.max(t[t.length - 1], .87 + d() * .07);
      j.forEach((v, i) => put(t[i], v));
    });
    nights.set(B.id, N); return N;
  }
  const upto = (path, x) => { let lo = 0, hi = path.length - 1; while (lo < hi){ const m = (lo + hi + 1) >> 1; if (path[m][0] <= x) lo = m; else hi = m - 1; } return path[lo]; };
  const score = (B, game, x) => { const p = night(B).games[game]; return p ? upto(p, x).slice(1) : null; };
  const val = (B, l, x) => { if (l.kind === "prop") return upto(night(B).lines[l.id], x)[1]; const s = score(B, l.game, x); return !s ? (x >= 1 ? l.v : Math.floor(l.v * x)) : l.kind === "total" ? s[0] + s[1] : s[l.side] - s[1 - l.side]; };

  /* ---------- chances ---------- */
  const phi = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), q = .3989423 * Math.exp(-z * z / 2) * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - q : q; };
  const WIDE = {"passing yards":.27, points:.33, "points + rebounds + assists":.29};
  const p = (B, l, x) => {
    if (x >= 1) return l.result === "a" ? 1 : 0; const v = val(B, l, x), left = 1 - x, root_ = Math.sqrt(left);
    if (l.kind === "spread") return clamp(phi((v + l.line - l.line * left) / ((B.lg === "nfl" ? 12.5 : 12) * root_)), .02, .98);
    if (v > l.line) return 1; const pace = l.line * (.6 + .4 * (x > .15 ? clamp(v / x / l.line, .3, 1.9) : 1)), sd = l.kind === "total" ? (B.lg === "nfl" ? 12 : 18) : Math.max(1.1, l.line * (WIDE[l.what] || .46)); return clamp(1 - phi((l.line + .1 - v - pace * left) / (sd * root_)), .03, .97);
  };
  const how = (B, q, x) => { const l = B.lines.find(z => z.id === q.l), c = p(B, l, x); return c === 1 ? (q.s === "a" ? "hit" : "miss") : c === 0 ? (q.s === "b" ? "hit" : "miss") : ""; };
  /* the same number of hits: how far each number ended on the right side of its line, in lines. A big miss hurts, a big hit helps */
  const far = (B, q, x) => { const l = B.lines.find(z => z.id === q.l), v = val(B, l, x), m = l.kind === "spread" ? (v + l.line) / 14 : (v - l.line) / Math.max(4, l.line); return clamp(q.s === "a" ? m : -m, -1, 1); };
  function table(B, seats, x){
    const P = new Map(B.lines.map(l => [l.id, p(B, l, x)])), rows = seats.map((s, i) => { const h = s.picks.map(q => { const c = P.get(q.l); return c === 1 ? (q.s === "a" ? "hit" : "miss") : c === 0 ? (q.s === "b" ? "hit" : "miss") : ""; }); return {i, p:h, hits:h.filter(z => z === "hit").length, miss:h.filter(z => z === "miss").length, pts:sum(s.picks.map(q => q.s === "a" ? P.get(q.l) : 1 - P.get(q.l))), far:sum(s.picks.map(q => far(B, q, x)))}; });
    return rows.sort((a, b) => (b.pts + b.far * .004) - (a.pts + a.far * .004) || (seats[b.i].me ? 1 : 0) - (seats[a.i].me ? 1 : 0) || a.i - b.i);
  }
  const DRAWS = 240, luck = new Map();
  function safe(B, seats, me, x){
    if (x >= 1) return table(B, seats, 1).findIndex(r => r.i === me) < seats.length - OUT ? 1 : 0;
    const U = luck.get(B.id) || (() => { const d = rng("luck " + B.id), u = Array.from({length:DRAWS}, () => B.lines.map(() => d()).concat(Array.from({length:SEATS}, () => d()))); luck.set(B.id, u); return u; })(), P = B.lines.map(l => p(B, l, x)), at = new Map(B.lines.map((l, i) => [l.id, i])), Q = seats.map(s => s.picks.map(q => [at.get(q.l), q.s === "a"])), F = seats.map(s => sum(s.picks.map(q => far(B, q, x)))); let ok = 0;
    for (const u of U){ const T = Q.map((q, i) => { let n = 0; for (const [k, a] of q) if ((u[k] < P[k]) === a) n++; return n + F[i] * .1 * x + u[P.length + i] * .3 * (1 - x); }); let better = 0; for (let i = 0; i < T.length; i++) if (i !== me && T[i] > T[me]) better++; if (better < seats.length - OUT) ok++; }
    return ok / DRAWS;
  }

  /* ---------- the clock. The end takes its time ---------- */
  const TIME = {nfl:[[0, 0], [8, .25], [16.5, .5], [25, .75], [35, 58 / 60], [49, 1]], nba:[[0, 0], [8, .25], [16.5, .5], [25, .75], [35, 46 / 48], [49, 1]]};
  const at = (lg, s) => { const T = TIME[lg]; for (let i = 1; i < T.length; i++) if (s < T[i][0]) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (s - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return 1; };
  const clock = (lg, x) => { const Q = lg === "nfl" ? 900 : 720, all = Q * 4, gone = clamp(x, 0, 1) * all, q = Math.min(4, Math.floor(gone / Q) + 1), left = x >= 1 ? 0 : Math.max(0, Math.ceil(q * Q - gone)); return {q, left, say:Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"), late:q === 4 && left <= 120, over:x >= 1}; };

  /* ---------- the link: "nfl-2026-12-26!Maya~0a3b9a!Jake~1b2a4b", locked up so nobody reads it by looking. The first number of a pick is its place among the lines ---------- */
  const clean = n => [...String(n || "").replace(/[^\p{L}\p{M}\p{N} .']/gu, "").replace(/\s+/g, " ").trim()].slice(0, 14).join("").trim(), key = n => clean(n).toLowerCase();
  const mark = t => { const d = rng("rw" + t); return Math.floor(d() * 46656).toString(36).padStart(3, "0"); };
  const lock = bytes => { const d = rng("press rewind"); return bytes.map(b => b ^ Math.floor(d() * 256)); };
  const pack = (id, rows) => { const t = id + "!" + rows.slice(-6).map(r => clean(r.n).replace(/[!~]/g, "") + "~" + r.picks.map(q => q.l + q.s).join(".")).join("!"), b = lock([...new TextEncoder().encode(t + "!" + mark(t))]); return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const open = text => {
    try {
      if (!/^[\w-]{12,900}$/.test(text || "")) return null; const t = new TextDecoder("utf-8", {fatal:true}).decode(new Uint8Array(lock([...atob(text.replace(/-/g, "+").replace(/_/g, "/"))].map(c => c.charCodeAt(0))))), k = t.lastIndexOf("!"); if (k < 0 || mark(t.slice(0, k)) !== t.slice(k + 1)) return null;
      const [id, ...men] = t.slice(0, k).split("!"), had = new Set(), rows = []; men.slice(0, 6).forEach(m => { const [n, q] = m.split("~"), name = clean(n), picks = String(q || "").split(".").map(z => /^([\w-]{1,24})([ab])$/.exec(z)).filter(Boolean).map(z => ({l:z[1], s:z[2]})); if (!name || had.has(key(name)) || picks.length !== NEED || new Set(picks.map(z => z.l)).size !== NEED) return; had.add(key(name)); rows.push({n:name, picks}); }); return /^[\w-]{3,40}$/.test(id) && rows.length ? {id, rows} : null;
    } catch (_) { return null; }
  };
  /* who sits at the table: me, the friends of the link, and the regulars on the chairs that are left. Penny stays longest, then the two who know the end */
  const STAY = ["penny", "jake", "priya", "cole", "grandma", "dre", "theo"];
  const seats = (B, mine, friends) => { const F = (friends || []).filter(f => f.picks.every(q => B.lines.some(l => l.id === q.l))).slice(0, 6).map((f, i) => ({k:"f" + i, n:f.n, friend:true, say:"Locked in already", picks:f.picks})), left = SEATS - 1 - F.length, R = rivals(B), stay = new Set(STAY.slice(0, left)); return [{k:"me", n:"You", me:true, picks:mine}].concat(F, R.filter(r => stay.has(r.k))); };

  root.RW = {read, shelf, rivals, night, val, score, p, how, far, table, safe, clock, TIME, at, pack, open, seats, clean, key, rng, mix, SEATS, OUT, NEED, SOON, late, CAST};
})(typeof window === "undefined" ? globalThis : window);
