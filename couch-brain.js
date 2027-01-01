/* Last one on the couch: who sits, who called what, who has to go. Only thinking in here, no page, so a test runs it with node (tests/couch/brain.mjs). All of it is window.CB.
     The room N   {id, t0, on, men, w, e, won}. t0: the second it was made, every other time in it counts from there
     on           {k, lg, g, a, h, tot, fav, st, tv, at}: the game on TV. k counts them, so one link is good for the next night too. tot: the number of the books for the whole game, fav: "a" | "h"
     men          {p: {p, n, x, l, b, j, v, off, k, c, f}}: name, face, clothes, a house player?, sat down at, a number that grows with every change, left at, for which game, calls {q: [who, points, third, guess, at]}, floor calls {q: [who falls, at]}
                  Somebody is only ever written by his own phone, so two people who tap in the same second can never step on each other
     w            {q: second}: when the first phone saw that the quarter was on. Calls are closed from then on
     e            {q: {a, h, x, at, out}}: how it ended, the answer to the third call, and who had to go. The first phone that is sure writes it, and then it stays: nobody falls twice, nobody climbs back up
     club         {code, sign, by: who did it, "" for a screen nobody sits at, at} or nothing: the Knockout group somebody started for everybody here after a game. The first one counts, and it stays for every night of this couch
   The rules, for people:
     1. Three calls a quarter. Whoever has the fewest right falls. Forgot to call? The dog does it for you
     2. Tied: the guess for the points of the quarter that is further off falls. Then fewer right all night, then the later call, then who sat down last. So there is always one answer
     3. How many go follows from how many sit (go): two or three play the fourth, one is left. When nobody falls in a quarter, its calls count on for the next one
     4. Overtime belongs to the fourth. Nobody called anything: nobody goes. Late friends get a seat until the first quarter is over, then the floor */
(function(root){
  "use strict";
  const CB = {}, MAX = CB.MAX = 12, GRACE = CB.GRACE = 20, big = (a, b) => a > b ? 1 : a < b ? -1 : 0, num = v => typeof v === "number" && isFinite(v) ? v : 0, sum = l => l.reduce((x, y) => x + y, 0);
  const rng = CB.rng = words => { let a = 2166136261; for (const c of String(words)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };      /* the kit's dice (AR.rng) */
  const LET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"; CB.code = n => Array.from({length:n}, () => LET[Math.floor(Math.random() * LET.length)]).join("");
  const clean = CB.clean = n => String(n || "").replace(/[^\p{L}\p{N} .']/gu, "").replace(/\s+/g, " ").trim().slice(0, 12).trim();

  /* ---------- the feed: one look at a=game becomes F ---------- */
  CB.clock = c => { const w = String(c || ""), o = /(\d)?OT/.exec(w), q = o ? 4 + Number(o[1] || 1) : /1st/.test(w) ? 1 : /2nd/.test(w) ? 2 : /3rd/.test(w) ? 3 : /4th/.test(w) ? 4 : 0; if (/half/i.test(w)) return {q:2, s:0, brk:true}; if (/^(end|final)/i.test(w)) return {q:q || 4, s:0, brk:true}; const m = /^(?:(\d+):)?(\d+(?:\.\d+)?)\s/.exec(w); return m && q ? {q, s:Number(m[1] || 0) * 60 + Number(m[2])} : null; };
  CB.read = (d, lg) => {
    const g = d && d.game; if (!g || !g.away || !g.home) return null; const c = CB.clock(g.clock) || {q:0, s:0, brk:true}, off = /postpone|cancel/i.test(g.clock + " " + g.note), per = (d.periods || []).map(p => ({a:num(p.a), h:num(p.h)}));
    return {st:off ? "off" : g.state, q:g.state === "pre" ? 0 : g.state === "post" ? Math.max(4, per.length) : c.q, s:c.s, brk:g.state !== "in" || !!c.brk, len:lg === "nba" ? 720 : 900, lg, per, A:num(g.away.score), H:num(g.home.score), clock:g.clock || "", last:g.last || "", sc:lg === "nba" ? null : (d.scoring || []).map(x => ({q:(CB.clock(x.clock) || {q:0}).q, a:num(x.a), h:num(x.h), td:/touchdown/i.test(x.what), fg:/field goal/i.test(x.what)}))};
  };
  const row = (F, q) => { const l = q === 4 ? F.per.slice(3) : F.per.slice(q - 1, q); return {a:sum(l.map(p => p.a)), h:sum(l.map(p => p.h))}; };
  /* can nobody call this quarter any more? One minute of it is gone, or there are points in it */
  CB.shut = (F, q) => { if (!F || F.st === "pre" || F.st === "off") return false; if (F.st === "post" || F.q > q) return true; if (F.q < q) return false; const p = row(F, q); return F.brk || F.len - F.s >= 60 || p.a + p.h > 0; };
  CB.over = (F, q) => !!F && (F.st === "post" || (F.st === "in" && q < 4 && (F.q > q || (F.q === q && F.brk))));
  /* what a quarter gave: its points (overtime counts to the fourth), the score before and after, touchdowns and field goals */
  CB.res = (F, q) => { const p = row(F, q), b = F.per.slice(0, q - 1), A0 = sum(b.map(x => x.a)), H0 = sum(b.map(x => x.h)), mine = (F.sc || []).filter(x => q === 4 ? x.q >= 4 : x.q === q); return {a:p.a, h:p.h, A0, H0, A:A0 + p.a, H:H0 + p.h, td:mine.filter(x => x.td).length, fg:mine.filter(x => x.fg).length}; };
  /* does the feed agree with itself? The score by quarters comes from another place than the big score and the list of touchdowns, and one of them is often a minute behind */
  CB.sure = (F, q) => { if (!CB.over(F, q)) return false; const r = CB.res(F, q); if (F.per.length < q) return false; if (F.st === "post" ? q === 4 : F.q <= q){ if (F.A !== r.A || F.H !== r.H) return false; } if (!F.sc) return true; const l = F.sc.filter(x => q === 4 || x.q <= q), z = l[l.length - 1] || {a:0, h:0}; return z.a === r.A && z.h === r.H; };

  /* ---------- the three calls of a quarter ---------- */
  const PART = {nfl:[.195, .31, .205, .29], nba:[.255, .25, .25, .245]};
  CB.line = (on, q) => Math.floor((on.tot || (on.lg === "nba" ? 226 : 44)) * PART[on.lg][q - 1]) + .5;
  CB.hi = on => Math.round((on.tot || 226) / 8 + 3);
  /* the third one changes. Only what the score by quarters or the list of scores answers for sure, today and next week */
  const ASK = {td:["Is there a touchdown?", r => r.td > 0], two:["Two touchdowns or more?", r => r.td > 1], fg:["Is there a field goal?", r => r.fg > 0], both:["Do both teams score?", r => r.a > 0 && r.h > 0], by7:["Does somebody win it by 7 or more?", r => Math.abs(r.a - r.h) >= 7], by6:["Does somebody win it by 6 or more?", r => Math.abs(r.a - r.h) >= 6], lead:["Is a new team in front at the end of it?", r => Math.sign(r.A - r.H) !== 0 && Math.sign(r.A - r.H) !== Math.sign(r.A0 - r.H0)], near:["Is it a 5 point game at the end of it?", r => Math.abs(r.A - r.H) <= 5], ten:["Is somebody up by 10 at the end of it?", r => Math.abs(r.A - r.H) >= 10], hi:["", (r, on) => Math.max(r.a, r.h) >= CB.hi(on)]};
  const POOL = {nfl:[["td", "fg"], ["two", "both", "fg"], ["td", "lead", "by7"], ["fg", "two", "lead", "by7"]], nba:[["by6", "hi"], ["hi", "near", "by6"], ["lead", "ten", "hi"], ["near", "by6", "lead", "ten"]]};
  CB.third = (N, q) => { const had = []; for (let i = 1; i <= q; i++){ const l = POOL[N.on.lg][i - 1].filter(k => !had.includes(k)), d = rng(N.id + " third " + N.on.k + " " + i); had.push(l[Math.floor(d() * l.length)]); } const k = had[q - 1]; return {k, q:k === "hi" ? "Does a team score " + CB.hi(N.on) + " or more?" : ASK[k][0]}; };
  CB.fact = (N, q, r) => ASK[CB.third(N, q).k][1](r, N.on) ? 1 : 0;

  /* ---------- a room, and what a phone changes in it ---------- */
  CB.sec = (N, ms) => Math.max(0, Math.round(ms / 1000) - N.t0);
  const game = (on, k, at) => ({k, lg:on.lg === "nba" ? "nba" : "nfl", g:String(on.g).replace(/[^\w-]/g, "").slice(0, 20), a:String(on.a || "").slice(0, 4), h:String(on.h || "").slice(0, 4), tot:num(on.tot), fav:on.fav === "a" ? "a" : "h", st:String(on.st || "").slice(0, 24), tv:String(on.tv || "").slice(0, 24), at});
  CB.room = (ms, on, id) => ({id:id || CB.code(6), t0:Math.floor(ms / 1000), on:game(on, 1, 0), men:{}, w:{}, e:{}, won:[]});
  const touch = (N, m, ms) => { m.v = Math.max((m.v || 0) + 1, CB.sec(N, ms)); return m; }, face = l => { const o = {}; ["h", "x", "n", "b", "c"].forEach(k => { if (l && typeof l[k] === "string" && /^[a-z0-9]{1,14}$/i.test(l[k])) o[k] = l[k]; }); return o; };
  CB.join = (N, p, who, ms) => { const o = N.men[p], again = o && o.k === N.on.k, m = N.men[p] = {p, n:clean(who.n) || (o && o.n) || "Somebody", x:String(who.x || (o && o.x) || p).replace(/[^\w]/g, "").slice(0, 20), l:face(who.l || (o && o.l)), b:who.b || (o && o.b) || "", j:again ? o.j : CB.sec(N, ms), v:o ? o.v : 0, off:0, k:N.on.k, c:again ? o.c : {}, f:again ? o.f : {}}; return touch(N, m, ms); };
  CB.leave = (N, p, ms) => { const m = N.men[p]; if (m && !m.off){ m.off = Math.max(1, CB.sec(N, ms)); touch(N, m, ms); } };
  /* c: {w:"a" | "h" | "e", m:"m" over | "l" under, t:"y" | "n", g:guess} */
  CB.call = (N, p, q, c, ms) => { const m = N.men[p]; if (!m || m.k !== N.on.k || !/^[ahe]$/.test(c.w) || !/^[ml]$/.test(c.m) || !/^[yn]$/.test(c.t)) return false; m.c[q] = [c.w, c.m, c.t, Math.max(0, Math.min(150, Math.round(num(c.g)))), CB.sec(N, ms)]; touch(N, m, ms); return true; };
  CB.point = (N, p, q, who, ms) => { const m = N.men[p]; if (!m || m.k !== N.on.k || !N.men[who]) return false; m.f[q] = [who, CB.sec(N, ms)]; touch(N, m, ms); return true; };
  CB.whistle = (N, q, ms) => { if (N.w[q] !== undefined) return false; N.w[q] = CB.sec(N, ms); return true; };
  /* the same friends, the next game. Everybody has to sit down again, whoever is not there keeps nobody waiting */
  CB.again = (N, on, ms) => { const R = CB.run(N), W = R.winner && N.men[R.winner]; if (R.over) N.won = N.won.filter(x => x[0] !== N.on.k).concat([[N.on.k, W ? W.n : "The dog", N.on.a, N.on.h]]).slice(-9); N.on = game(on, N.on.k + 1, CB.sec(N, ms)); N.w = {}; N.e = {}; };

  /* ---------- the calls that count ---------- */
  /* the house players have their own heads (bots.js): Chalk takes the favorite, Boomer the opposite and a lot of points, Penny flips, Nana knows a bit more, and Sal sleeps through every other quarter */
  const house = (N, b, q) => { const d = rng(N.id + " " + b + " " + N.on.k + " " + q), L = CB.line(N.on, q), f = N.on.fav, o = f === "a" ? "h" : "a", s = N.on.lg === "nba" ? 1 : .6, g = x => Math.max(0, Math.round(L + x * s)), at = 0; if (b === "sal" && (q % 2 || d() < .3)) return null; if (b === "chalk") return ["" + f, "l", "y", g(-3), at]; if (b === "boomer") return [o, "m", "y", g(13), at]; if (b === "nana") return [d() < .68 ? f : o, d() < .5 ? "m" : "l", d() < .55 ? "y" : "n", g(d() * 8 - 4), at]; return [d() < .5 ? "a" : "h", d() < .5 ? "m" : "l", d() < .5 ? "y" : "n", g(d() * 16 - 8), at]; };
  const dog = (N, p, q) => { const d = rng(N.id + " dog " + p + " " + N.on.k + " " + q); return [d() < .5 ? "a" : "h", d() < .5 ? "m" : "l", d() < .5 ? "y" : "n", -1, 1e9]; };
  CB.own = (N, p, q) => { const m = N.men[p]; if (!m) return null; if (m.b) return house(N, m.b, q); const c = m.c[q]; return c && (N.w[q] === undefined || c[4] <= N.w[q] + GRACE) ? c : null; };
  CB.of = (N, p, q) => { const o = CB.own(N, p, q), c = o || dog(N, p, q); return {w:c[0], m:c[1], t:c[2], g:c[3], at:c[4], dog:!o}; };
  /* e: how it ended, or how it stands (CB.now). [who, points, third] right or not */
  const side = e => e.a > e.h ? "a" : e.h > e.a ? "h" : "e";
  CB.right = (N, q, c, e) => [c.w === side(e), c.m === ((e.n === undefined ? e.a + e.h : e.n) > CB.line(N.on, q) ? "m" : "l"), c.t === (e.x ? "y" : "n")];

  /* ---------- who is ahead of whom: the quarters since somebody fell the last time count ---------- */
  CB.rank = (N, couch, from, q, E) => {
    const L = couch.map((p, i) => { let right = 0, all = 0, gap = 0, late = 0, own = 0, last = null; for (let k = 1; k <= q; k++){ const e = E[k]; if (!e) continue; const c = CB.of(N, p, k), ok = CB.right(N, k, c, e), n = ok.filter(Boolean).length; all += n; if (k < from) continue; right += n; if (!c.dog) own++; gap += c.dog ? 99 : Math.abs(c.g - (e.n === undefined ? e.a + e.h : e.n)); late = Math.max(late, c.at); last = {c, ok, n}; } return {p, i, right, all, gap, late, own, last, of:3 * (q - from + 1)}; });
    return L.sort((x, y) => y.right - x.right || x.gap - y.gap || y.all - x.all || x.late - y.late || x.i - y.i);
  };
  /* how many go after quarter q when k sit there. 12: 3 3 3 2, 8: 2 2 1 2, 6: 1 1 1 2, 5: 1 1 1 1, 4: 0 1 1 1, 3: 0 1 0 1, 2: 0 0 0 1 */
  CB.go = (k, q) => q >= 4 ? Math.max(0, k - 1) : k <= 2 || (q === 1 && k <= 4) ? 0 : Math.max(1, Math.ceil((k - 3) / (4 - q)));

  /* ---------- the whole game, from the start, out of what is in the room ---------- */
  CB.run = N => {
    const M = Object.values(N.men).filter(m => m.k === N.on.k && !(m.off && (N.w[1] === undefined || m.off <= N.w[1]))).sort((a, b) => a.j - b.j || big(a.p, b.p)), end = N.e[1] ? N.e[1].at : Infinity, seats = M.filter(m => m.j <= end).slice(0, MAX).map(m => m.p), floor = M.filter(m => !seats.includes(m.p)).map(m => ({p:m.p, q:0, why:"late"})), rounds = []; let couch = seats.slice(), from = 1, q = 1, dogs = false;
    for (; q <= 4 && N.e[q]; q++){
      const e = N.e[q], left = couch.filter(p => N.men[p].off && N.men[p].off <= e.at); if (left.length < couch.length || couch.length > 1){ left.forEach(p => floor.push({p, q, why:"left"})); couch = couch.filter(p => !left.includes(p)); }
      const had = couch.slice(), rows = CB.rank(N, had, from, q, N.e), called = had.filter(p => CB.own(N, p, q)); let out = e.out.filter(p => had.includes(p));
      if (q === 4){ dogs = !!e.dog && out.length === had.length; if (!dogs && out.length !== had.length - 1) out = rows.slice(1).map(r => r.p); } else if (out.length >= had.length) out = [];
      out = rows.filter(r => out.includes(r.p)).map(r => r.p).reverse(); rounds.push({q, e, from, had, rows, called, out, left}); out.forEach(p => floor.push({p, q, why:"fell"})); couch = had.filter(p => !out.includes(p)); if (out.length) from = q + 1;
    }
    return {seats, couch, floor, rounds, from, q:Math.min(q, 5), over:q > 4, winner:q > 4 && couch.length === 1 ? couch[0] : q > 4 ? "dog" : "", all:M.map(m => m.p)};
  };
  /* A quarter is over and this phone is sure how. Writes it down, with who has to go, true when that was news */
  CB.settle = (N, q, r, ms) => {
    if (N.e[q] || (q > 1 && !N.e[q - 1])) return false; const R = CB.run(N), at = Math.max(CB.sec(N, ms), q > 1 ? N.e[q - 1].at + 1 : 1), e = {a:num(r.a), h:num(r.h), x:CB.fact(N, q, r), at, out:[]}, couch = R.couch.filter(p => !(N.men[p].off && N.men[p].off <= at)), use = couch.length ? couch : R.couch.slice(0, 1), rows = CB.rank(N, use, R.from, q, Object.assign({}, N.e, {[q]:e}));
    const any = use.some(p => CB.own(N, p, q)), ever = R.seats.some(p => [1, 2, 3, 4].some(k => k <= q && CB.own(N, p, k))); if (q === 4 && !ever){ e.dog = 1; e.out = use.slice(); } else { const n = q < 4 && !any ? 0 : CB.go(use.length, q); e.out = n ? rows.slice(-n).map(x => x.p) : []; } e.out.sort(big); N.e[q] = e; return true;
  };
  /* The quarter that is on, as if it ended like it goes now: {a, h, n: points at this pace, x, sure: [who, points, third] can nothing change it any more?} */
  CB.now = (N, F, q) => { const r = CB.res(F, q), p = r.a + r.h, k = F.st === "post" || F.q > q ? 0 : F.q < q ? 1 : F.brk ? 0 : Math.max(0, Math.min(1, F.s / F.len)), L = CB.line(N.on, q), t = CB.third(N, q).k, x = CB.fact(N, q, r); return {a:r.a, h:r.h, p, n:p > L ? Math.max(p, Math.round(p + L * k)) : p + L * k, x, r, sure:[false, p > L, (t === "td" || t === "two" || t === "fg" || t === "both" || t === "hi") && !!x]}; };
  /* who would go right now: the rows of the couch, best first, and how many of them */
  CB.heat = (N, F, q) => { const R = CB.run(N), e = CB.now(N, F, q), rows = CB.rank(N, R.couch, R.from, q, Object.assign({}, N.e, {[q]:e})), any = R.couch.some(p => CB.own(N, p, q)), n = q < 4 && !any ? 0 : CB.go(R.couch.length, q); return {rows, n, low:n ? rows.slice(-n).map(x => x.p) : [], now:e}; };
  /* why he went and not the one next to him: a line for people. me: my own id */
  CB.why = (N, r, p, me) => { const i = r.rows.findIndex(x => x.p === p), x = r.rows[i], y = r.rows.filter(z => !r.out.includes(z.p)).pop(); if (!x) return ""; const s = x.right + " of " + x.of + " right."; if (!y || y.right > x.right || r.q === 4 && r.rows.length < 2) return x.last && x.last.c.dog && !x.own ? "The dog called for " + (p === me ? "you" : N.men[p].n) + ". " + s : s; const n = p === me ? "Your" : N.men[p].n + "'s", o = y.p === me ? "you" : N.men[y.p].n; return x.last && x.last.c.dog ? "Tied with " + o + ". The dog can not guess points." : x.gap !== y.gap ? "Tied with " + o + ". " + n + " guess was " + x.gap + " off, " + (y.p === me ? "yours" : N.men[y.p].n + "'s") + " " + y.gap + "." : x.all !== y.all ? "Tied with " + o + ". " + (p === me ? "You had" : N.men[p].n + " had") + " fewer right all night." : "Tied with " + o + ". " + (p === me ? "You were" : N.men[p].n + " was") + " slower."; };
  /* the floor: who said it right how often. Best first */
  CB.eyes = N => { const R = CB.run(N); return R.all.map(p => { let ok = 0, of = 0; R.rounds.forEach(r => { const f = N.men[p].f[r.q]; if (!f || r.had.includes(p) || !r.out.length || (N.w[r.q] !== undefined && f[1] > N.w[r.q] + GRACE)) return; of++; if (r.out.includes(f[0])) ok++; }); return {p, ok, of}; }).filter(x => x.of).sort((a, b) => b.ok - a.ok || a.of - b.of || big(a.p, b.p)); };

  /* ---------- two rooms become one. It does not matter in which order things arrive ---------- */
  const flat = m => JSON.stringify([m.n, m.x, m.l, m.b, m.j, m.off, m.k, m.c, m.f]), first = (a, b) => !a ? b : !b ? a : (a.at - b.at || big(JSON.stringify(a), JSON.stringify(b))) <= 0 ? a : b;
  const later = (a, b) => (a.k - b.k || a.at - b.at || big(a.lg + a.g, b.lg + b.g)) >= 0 ? a : b;
  CB.merge = (A, B) => {
    if (!A || !B || A.id !== B.id) return A || B; const on = later(A.on, B.on), N = Object.assign({id:A.id, t0:Math.min(A.t0, B.t0), on, men:{}, w:{}, e:{}, won:[]}, A.club || B.club ? {club:first(A.club, B.club)} : null), same = X => X.on.k === on.k && X.on.g === on.g && X.on.lg === on.lg;
    [A, B].forEach(X => { Object.values(X.men).forEach(m => { const o = N.men[m.p]; if (!o || (m.v - o.v || big(flat(m), flat(o))) > 0) N.men[m.p] = m; }); if (same(X)) [1, 2, 3, 4].forEach(q => { if (X.w[q] !== undefined) N.w[q] = N.w[q] === undefined ? X.w[q] : Math.min(N.w[q], X.w[q]); if (X.e[q]) N.e[q] = first(N.e[q], X.e[q]); }); X.won.forEach(x => { const i = N.won.findIndex(y => y[0] === x[0]); if (i < 0) N.won.push(x); else if (JSON.stringify(x) < JSON.stringify(N.won[i])) N.won[i] = x; }); });
    N.won.sort((x, y) => x[0] - y[0]); [2, 3, 4].forEach(q => { if (!N.e[q - 1]) delete N.e[q]; }); return N;
  };

  /* ---------- the room as one line of text. The same room always gives the same text. Nothing in a text is believed ---------- */
  CB.pack = N => { const o = N.on, qs = m => [1, 2, 3, 4].map(q => m[q] || 0); return JSON.stringify([1, N.id, N.t0, [o.k, o.lg, o.g, o.a, o.h, o.tot, o.fav, o.st, o.tv, o.at], Object.values(N.men).sort((a, b) => big(a.p, b.p)).slice(0, 40).map(m => [m.p, m.n, m.x, ["h", "x", "n", "b", "c"].map(k => m.l[k] || "").join("."), m.b, m.j, m.v, m.off, m.k, qs(m.c), qs(m.f)]), [1, 2, 3, 4].map(q => N.w[q] === undefined ? -1 : N.w[q]), [1, 2, 3, 4].map(q => N.e[q] ? [N.e[q].a, N.e[q].h, N.e[q].x, N.e[q].at, N.e[q].out, N.e[q].dog ? 1 : 0] : 0), N.won].concat(N.club ? [[N.club.code, N.club.sign, N.club.by, N.club.at]] : [])); };
  CB.unpack = text => {
    try {
      const a = JSON.parse(text), P = s => { if (typeof s !== "string" || !/^[0-9A-Za-z_]{2,12}$/.test(s)) throw 0; return s; }, I = (v, max) => { if (!Number.isInteger(v) || v < 0 || v > (max || 4e8)) throw 0; return v; }; if (!Array.isArray(a) || a[0] !== 1 || !/^[0-9A-Za-z]{4,8}$/.test(a[1]) || !Array.isArray(a[3]) || !/^[\w-]{1,20}$/.test(a[3][2])) return null;
      if (isNaN(Date.parse(String(a[3][7] || "").slice(0, 24)))) return null; const o = a[3], N = {id:a[1], t0:I(a[2], 4e9), on:game({lg:o[1], g:o[2], a:o[3], h:o[4], tot:o[5], fav:o[6], st:o[7], tv:o[8]}, I(o[0], 9999), I(o[9])), men:{}, w:{}, e:{}, won:[]};
      a[4].slice(0, 40).forEach(m => { const p = P(m[0]), l = String(m[3]).split("."), c = {}, f = {}; m[9].forEach((x, i) => { if (!x) return; if (i > 3 || !/^[ahe]$/.test(x[0]) || !/^[ml]$/.test(x[1]) || !/^[yn]$/.test(x[2])) throw 0; c[i + 1] = [x[0], x[1], x[2], I(x[3], 150), I(x[4])]; }); m[10].forEach((x, i) => { if (x && i < 4) f[i + 1] = [P(x[0]), I(x[1])]; }); N.men[p] = {p, n:clean(m[1]) || "Somebody", x:String(m[2]).replace(/[^\w]/g, "").slice(0, 20), l:face({h:l[0], x:l[1], n:l[2], b:l[3], c:l[4]}), b:/^(nana|chalk|penny|sal|boomer)$/.test(m[4]) ? m[4] : "", j:I(m[5]), v:I(m[6]), off:I(m[7]), k:I(m[8], 9999), c, f}; });
      a[5].forEach((v, i) => { if (i < 4 && v !== -1) N.w[i + 1] = I(v); }); a[6].forEach((e, i) => { if (!e || i > 3) return; N.e[i + 1] = {a:I(e[0], 300), h:I(e[1], 300), x:e[2] ? 1 : 0, at:I(e[3]), out:e[4].slice(0, 40).map(P)}; if (e[5]) N.e[i + 1].dog = 1; }); (a[7] || []).slice(-9).forEach(x => N.won.push([I(x[0], 9999), clean(x[1]), String(x[2]).slice(0, 4), String(x[3]).slice(0, 4)])); const u = a[8]; if (Array.isArray(u) && typeof u[0] === "string" && /^[a-z0-9]{6,12}$/.test(u[0]) && typeof u[1] === "string" && /^[a-z0-9]{0,8}$/.test(u[1])) N.club = {code:u[0], sign:u[1], by:u[2] === "" ? "" : P(u[2]), at:I(u[3])}; [2, 3, 4].forEach(q => { if (!N.e[q - 1]) delete N.e[q]; }); return N;
    } catch (_) { return null; }
  };
  /* the long way, for when there is no server: the whole room behind the # */
  CB.long = N => { const s = unescape(encodeURIComponent(CB.pack(N))); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  CB.short = t => { try { return CB.unpack(decodeURIComponent(escape(atob(String(t).replace(/-/g, "+").replace(/_/g, "/"))))); } catch (_) { return null; } };

  /* ---------- the practice: a real game that is over, played again in two minutes. tape: {lg, a, h, tot, fav, sc: [[quarter, seconds left, away, home, words]]}. CB.tape(T, q, s) is what the feed would have said with s seconds left in quarter q ---------- */
  CB.tape = (T, q, s, end) => { const seen = T.sc.filter(x => x[0] < q || (x[0] === q && x[1] >= s)), Q = Math.max(q, 1), per = []; for (let i = 1; i <= Q; i++){ const z = seen.filter(x => x[0] <= i).pop() || [0, 0, 0, 0], y = seen.filter(x => x[0] < i).pop() || [0, 0, 0, 0]; per.push({a:z[2] - y[2], h:z[3] - y[3]}); } const z = seen[seen.length - 1] || [0, 0, 0, 0, ""]; return {st:end ? "post" : q ? "in" : "pre", q, s, brk:s <= 0 || !q, len:T.lg === "nba" ? 720 : 900, lg:T.lg, per, A:z[2], H:z[3], clock:"", last:z[4] || "", at:z, sc:T.lg === "nba" ? null : seen.map((x, i) => { const y = seen[i - 1] || [0, 0, 0, 0], d = x[2] + x[3] - y[2] - y[3]; return {q:x[0], a:x[2], h:x[3], td:d >= 6, fg:d === 3}; })}; };
  root.CB = CB;
})(typeof window === "undefined" ? globalThis : window);
