/* Two minute drill, the part without a page: the field, the routes, the men who cover them, the ball, the clock and the points. drill.js draws it, tests/drill/brain.mjs plays it a thousand times.
   Yards and seconds. x: -20 is the left sideline, 20 the right one. y: 0 is your own goal line, 100 is theirs, 110 the back of their end zone. You always go up.
   Everything that is luck comes from words like "drill 2026-12-27": the same day gives the same routes, the same defense and the same dice on every phone.
   const d = new DRILL.Drive(words, 0); d.snap(); d.step(1 / 60) ...; d.aim(x, y) says where a ball would come down and who gets there; d.throw(x, y); d.juke(1); d.away(-1); d.timeout(); d.next()
   d.st: set (at the line), live (he has the ball), air, run, dead (the whistle), over (the drive is done: d.won, d.why). d.ev: what just happened, for the noise and the big words */
(function(root){
  "use strict";
  const HW = 20, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, G = 10.7, DT = 1 / 60;
  /* the same dice as AR.rng, so this file needs nobody */
  const rng = words => { let a = 2166136261; for (const c of String(words)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* ---------- the routes: [out, deep] from where he stands, out is toward his sideline. A 1 at the end: there he stops and looks back ---------- */
  const ROUTE = {go:[[0, 62]], seam:[[-.6, 62]], slant:[[0, 3], [-7, 8.500], [-30, 20]], hitch:[[0, 6.500], [-.5, 5.200], 1], curl:[[0, 12], [-1.400, 10], 1], back:[[0, 15], [2.200, 12.800], 1], out:[[0, 6.500], [9.500, 7.400], 1], sail:[[0, 11], [10, 14.500], 1], dig:[[0, 11], [-30, 12]], post:[[0, 11], [-17, 42]], corner:[[0, 10], [11, 23], 1], drag:[[-3, 2.400], [-34, 6]], flat:[[5, 5.500], [15, 9], 1], wheel:[[7, 5], [12, 10], [12.500, 60]], swing:[[7, 1], [13, 6.500], [13.500, 20]], arrow:[[3, 7.500], [14, 13], 1]};
  /* the plays. X and Z stand outside, Y in the slot, H is the fourth man: in the other slot, or next to the quarterback */
  const BOOK = [
    {n:"Curls", m:[["X", -15.200, "curl"], ["Z", 15.200, "curl"], ["Y", 8, "hitch"], ["H", -2.600, "flat"]]},
    {n:"Slants", m:[["X", -15.200, "slant"], ["Z", 15.600, "slant"], ["Y", 8.500, "out"], ["H", -2.600, "swing"]]},
    {n:"Four verticals", m:[["X", -15.600, "go"], ["Z", 15.600, "go"], ["Y", 7.500, "seam"], ["H", -7.500, "seam"]]},
    {n:"Smash", m:[["X", -15.200, "hitch"], ["Z", 15.200, "hitch"], ["Y", 8, "corner"], ["H", -8, "corner"]]},
    {n:"Mesh", m:[["X", -13, "drag"], ["Z", 13, "drag"], ["Y", 7, "corner"], ["H", -2.600, "wheel"]]},
    {n:"Dagger", m:[["X", -15.200, "dig"], ["Z", 15.200, "back"], ["Y", 6.500, "drag"], ["H", -8, "seam"]]},
    {n:"Flood", m:[["X", -15, "post"], ["Z", 15.600, "go"], ["Y", 8, "sail"], ["H", 2.600, "flat"]]},
    {n:"Scissors", m:[["X", -15, "post"], ["Z", 15, "dig"], ["Y", 6, "hitch"], ["H", -8, "corner"]]},
    {n:"Comebacks", m:[["X", -15.200, "back"], ["Z", 15.200, "back"], ["Y", 7, "dig"], ["H", -2.600, "swing"]]},
    {n:"Stick", m:[["X", -15.600, "go"], ["Z", 15, "out"], ["Y", 7, "hitch"], ["H", 2.600, "arrow"]]},
    {n:"Levels", m:[["X", -14, "drag"], ["Z", 15.200, "post"], ["Y", 8, "out"], ["H", -8, "dig"]]},
    {n:"Double post", m:[["X", -15.200, "post"], ["Z", 15.500, "curl"], ["Y", 7, "post"], ["H", -2.600, "flat"]]},
  ];
  const TOP = {X:7.9, Z:7.8, Y:7.5, H:7.2}, MAN = 4, HOLD = 9;      /* how fast each one is; seconds of every route that are worked out before the snap */

  /* ---------- how hard: the first drive is kind, then the gap closes and never quite shuts ---------- */
  const FAR = [75, 82, 90], SECS = [120, 115, 110];
  const level = n => { const k = 1 - Math.pow(.78, n); return {n, k, far:FAR[n] || Math.min(97, 90 + (n - 2) * 2), secs:SECS[n] || Math.max(80, 110 - (n - 2) * 5), outs:n < 2 ? 2 : 1, spd:mix(6.900, 8, k), run:mix(7.500, 8.400, k), lag:mix(.5, .2, k), wake:mix(.38, .2, k), hold:mix(3.300, 2.400, k), men:n ? 7 : 6, shade:mix(.4, .85, k), greed:mix(.36, .95, k), blitz:n ? mix(.12, .34, k) : .06, help:mix(.8, .6, k)}; };
  const flight = d => .4 + .031 * d;      /* how long the ball is in the air */

  /* one man's way, worked out before the snap: a place for every sixtieth of a second */
  function way(kind, x, y, los, v){
    const side = x < 0 ? -1 : 1, R = ROUTE[kind], sit = R[R.length - 1] === 1, pts = R.filter(p => p !== 1), room = 107.500 - (los + y), need = Math.max(...pts.map(p => p[1])), k = sit || need < 40 ? Math.min(1, Math.max(.3, room / need)) : 1;
    const P = [[x, los + y]].concat(pts.map(([o, d]) => [clamp(x + side * o, -HW + 1.100, HW - 1.100), los + y + d * k])), n = HOLD * 60, px = new Float32Array(n), py = new Float32Array(n); let cx = P[0][0], cy = P[0][1], s = 0, i = 1;
    for (let t = 0; t < n; t++){
      px[t] = cx; py[t] = Math.min(108.600, cy); const at = P[i]; if (!at){ if (sit) continue; break; } const dx = at[0] - cx, dy = at[1] - cy, d = hyp(dx, dy), last = i === P.length - 1;
      s = Math.min(s + 15 * DT, v); if (last && sit) s = Math.min(s, Math.max(.6, d * 3.600)); const go = s * DT;
      if (d <= go + .02){ cx = at[0]; cy = at[1]; i++; const nx = P[i]; if (nx){ const a = Math.atan2(dy, dx), b = Math.atan2(nx[1] - cy, nx[0] - cx), turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); s *= 1 - Math.min(.8, turn * .5); } } else { cx += dx / d * go; cy += dy / d * go; }
    }
    return {px, py};
  }

  class Drive {
    constructor(words, n, o){ this.words = words; this.n = n; this.L = Object.assign(level(n), o || {}); this.y = this.from = 100 - this.L.far; this.clock = this.L.secs; this.outs = this.L.outs; this.down = 1; this.mark = Math.min(100, this.y + 10); this.no = 0; this.runs = false; this.won = false; this.why = ""; this.log = []; this.ev = []; this.best = this.y; this.set(); }
    /* everybody to the line */
    set(){
      const L = this.L, r = rng(this.words + " " + this.n + " " + this.no), easy = !this.n && !this.no, i = easy ? 0 : Math.floor(r() * BOOK.length), flip = r() < .5 ? -1 : 1, B = BOOK[i], y = this.y, p = this.p = {name:B.n, book:i, t:0, dice:[r(), r(), r()], b:null, c:null, who:-1, juked:0};
      p.men = B.m.map(([k, x, route]) => { const X = x * flip, back = Math.abs(x) < 4, y0 = back ? -5.800 : k === "Y" || k === "H" ? -1.300 : -.6, w = way(route, X, y0, y, TOP[k]); return {k, route, x:X, y:y + y0, vx:0, vy:0, px:w.px, py:w.py, back}; });
      p.qb = {x:0, y:y - 5.500, vx:0, vy:0}; p.ol = [-3.400, 0, 3.400].map(x => ({x, y:y - .5, vx:0, vy:0, home:x}));
      const kind = easy ? "soft" : ((q, z) => q < L.blitz ? "blitz" : z < .4 ? "man" : z < .7 ? "two" : "three")(r(), r()); p.cover = kind; const D = p.def = [], add = (x, dy, o) => D.push(Object.assign({x, y:Math.min(y + dy, 109), hx:x, hy:Math.min(y + dy, 108.500), vx:0, vy:0, down:0, wait:0}, o)), deep = 109 - y;
      /* the rush: when each one gets loose */
      const loose = (easy ? 4.600 : L.hold) + (r() - .4) * .8; [-3.700, 0, 3.700].map(x => [x, r()]).sort((a, b) => a[1] - b[1]).forEach(([x, q], j) => add(x, .9, {job:"rush", free:loose + j * .45 + q * .4, v:5.600 + L.k * .7})); D.sort((a, b) => a.x - b.x);
      const M = p.men, cush = mix(6, 3.200, L.k), man = () => M.forEach((m, j) => add(m.x + (m.x < 0 ? .9 : -.9) * (Math.abs(m.x) > 4 ? 1 : 0), m.back ? 5 : j < 2 ? cush : cush + .6, {job:"man", who:j, gap:m.back ? 3 : cush}));
      if (kind === "blitz"){ man(); add(0, Math.min(13, deep), {job:"deep"}); add(flip * 7, 3, {job:"rush", free:Math.max(1.300, loose - 1.500), v:6.500 + L.k * .6, hot:true}); }
      else if (kind === "man"){ man(); add(r() < .5 ? -2 : 2, Math.min(15, deep), {job:"deep"}); add(flip * -2, 6, {job:"zone", rad:6}); if (L.men > 6) add(flip * 6, 8, {job:"zone", rad:5}); }
      else if (kind === "two"){ add(-9, Math.min(16, deep), {job:"deep", half:-1}); add(9, Math.min(16, deep), {job:"deep", half:1}); [-15, 0, 15].forEach(x => add(x, x ? 5.500 : 7, {job:"zone", rad:7.500})); add(-7, 7.500, {job:"zone", rad:6}); if (L.men > 6) add(7, 7.500, {job:"zone", rad:6}); }
      else { const s = kind === "soft" ? 3 : 0; [-10, 0, 10].forEach(x => add(x, Math.min((x ? 13 : 17) + s, deep), {job:"deep", half:Math.sign(x), third:true})); [-14.500, 0, 14.500].forEach(x => add(x, 5.500 + s * (x ? 1.700 : .8), {job:"zone", rad:x ? 6.500 : 6})); if (L.men > 6) add(6.500, 8, {job:"zone", rad:6}); }
      this.st = "set"; this.res = null; this.still = 0;
    }
    at(i, t){ const m = this.p.men[i], k = clamp(Math.round(t * 60), 0, HOLD * 60 - 1); return [m.px[k], m.py[k]]; }
    snap(){ if (this.st !== "set") return false; this.st = "live"; this.runs = true; this.no++; this.ev.push({k:"snap"}); return true; }
    timeout(){ if (!this.outs || !this.runs || (this.st !== "set" && this.st !== "dead")) return false; this.outs--; this.runs = false; this.ev.push({k:"timeout"}); return true; }

    /* how open a spot is for the man who runs there: 2 open, 1 tight, 0 somebody else is there first */
    open(x, y, T){ const L = this.L; let s = 9; for (const d of this.p.def){ if (d.down > 0 || (d.job === "rush" && !d.hot && y > this.y + 3)) continue; const far = Math.max(0, hyp(d.x + d.vx * L.wake * .7 - x, d.y + d.vy * L.wake * .7 - y) - 1), q = far / (L.spd * .96) + L.wake - T; if (q < s) s = q; } return s > .2 ? 2 : s > -.12 ? 1 : 0; }
    /* A finger points somewhere: where does the ball come down, who runs there, how good is that. Close to a man the spot leans to where he will be: what the arc shows is what gets thrown */
    aim(x, y){
      const p = this.p, q = p.qb, L = this.L; let dx = x - q.x, dy = y - q.y, d = hyp(dx, dy) || .01; const most = 56; if (d > most){ x = q.x + dx / d * most; y = q.y + dy / d * most; d = most; } y = clamp(y, q.y - 4, 109.500); let who = -1, near = 1e9, fx = 0, fy = 0;
      p.men.forEach((m, i) => { let T = flight(d), a; for (let k = 0; k < 3; k++){ a = this.at(i, p.t + T); T = flight(hyp(a[0] - q.x, a[1] - q.y)); } const e = hyp(a[0] - x, a[1] - y); if (e < near){ near = e; who = i; fx = a[0]; fy = a[1]; } });
      const MAG = 3 + 1.800 * L.help; if (near < MAG){ const k = L.help * (1 - Math.pow(near / MAG, 2)); x = mix(x, fx, k); y = mix(y, fy, k); }
      const T = flight(hyp(x - q.x, y - q.y)), a = this.at(who, p.t + T), off = hyp(a[0] - x, a[1] - y), can = off < 1 + 1.100 * T && Math.abs(x) < HW, g = can ? this.open(x, y, T) : -1; return {x, y, T, who:can ? who : -1, near:who, off, g};
    }
    throw(x, y){ if (this.st !== "live" || this.p.t < .12) return null; const p = this.p, a = this.aim(x, y), q = p.qb, d = hyp(a.x - q.x, a.y - q.y); p.b = {x0:q.x + .4, y0:q.y + .4, x:a.x, y:a.y, T:a.T, t:0, far:d, vz:(1.300 - 2.200) / a.T + G / 2 * a.T}; p.who = a.who >= 0 ? a.who : a.near; p.g = a.g; this.wake(); this.st = "air"; this.ev.push({k:"throw", far:d, who:p.who, g:a.g, T:a.T}); return a; }
    away(side){ if (this.st !== "live" || this.p.t < .12) return false; const p = this.p, q = p.qb; p.b = {x0:q.x, y0:q.y, x:side * (HW + 5), y:q.y + 13, T:.9, t:0, far:18, vz:4, away:true}; p.who = -1; this.wake(); this.st = "air"; this.ev.push({k:"away"}); return true; }
    wake(){ const L = this.L, b = this.p.b; this.p.def.forEach(d => { const m = d.job === "man" && d.who !== this.p.who ? .28 : 0; d.wait = L.wake + m + Math.min(.2, hyp(d.x - b.x, d.y - b.y) * .008); }); }
    ball(){ const b = this.p.b; if (!b) return null; const k = Math.min(1, b.t / b.T), t = b.t; return [mix(b.x0, b.x, k), mix(b.y0, b.y, k), Math.max(.1, 2.200 + b.vz * t - G / 2 * t * t)]; }

    /* one man goes somewhere: he needs a moment to turn */
    walk(o, x, y, v, acc, dt, full){ const dx = x - o.x, dy = y - o.y, d = hyp(dx, dy) || .001, s = full ? v : Math.min(v, d * 5), wx = dx / d * s - o.vx, wy = dy / d * s - o.vy, w = hyp(wx, wy) || .001, a = Math.min(w, acc * dt); o.vx += wx / w * a; o.vy += wy / w * a; o.x += o.vx * dt; o.y += o.vy * dt; }

    step(dt){
      if (this.st === "set"){ if (this.runs){ this.clock = Math.max(0, this.clock - dt * 1.250); if (!this.clock) this.end(false, "time"); } return; }
      if (this.st === "over" || !this.p) return; const p = this.p, L = this.L; p.t += dt;
      if (this.st === "dead"){ this.still += dt; this.drift(dt); return; }
      this.clock = Math.max(0, this.clock - dt * 1.500); const live = this.st === "live", air = this.st === "air", run = this.st === "run";
      /* the men on their routes */
      p.men.forEach((m, i) => {
        if (m.c) return; if (air && i === p.who && !p.b.away){ const left = Math.max(.02, p.b.T - p.b.t), d = hyp(p.b.x - m.x, p.b.y - m.y), v = Math.min(d / left, TOP[m.k] * 1.120); this.walk(m, p.b.x, p.b.y, Math.max(v, .1), 34, dt); if (d < .3){ m.vx *= .8; m.vy *= .8; } return; }
        if (run && p.c){ const c = p.c; this.walk(m, clamp(c.x + (m.x > c.x ? 4 : -4), -HW, HW), Math.min(109, c.y + 5), 6.500, 12, dt); return; }
        const a = this.at(i, p.t), b = this.at(i, p.t + dt); m.vx = (b[0] - a[0]) / dt; m.vy = (b[1] - a[1]) / dt; m.x = a[0]; m.y = a[1]; });
      /* the quarterback drops back, and slides away from whoever gets loose */
      const q = p.qb; if (live){ let qx = 0, qy = this.y - 7; for (const d of p.def) if (d.job === "rush" && p.t > d.free){ const e = hyp(d.x - q.x, d.y - q.y); if (e < 5) qx += (q.x >= d.x ? 1 : -1) * (5 - e) * .9; } this.walk(q, clamp(qx, -5, 5), Math.max(qy, -8), 3.200, 9, dt); } else { q.vx *= .9; q.vy *= .9; q.x += q.vx * dt; q.y += q.vy * dt; }
      p.def.forEach(d => this.defend(d, dt)); p.ol.forEach((o, i) => { const j = p.def.filter(d => d.job === "rush" && !d.hot)[i], hold = j && p.t < j.free; this.walk(o, hold ? mix(j.x, o.home, .3) : o.x, hold ? Math.min(j.y - .9, this.y - .5) : o.y, 3.500, 10, dt); });
      if (live){ for (const d of p.def) if (d.job === "rush" && !d.down && hyp(d.x - q.x, d.y - q.y) < 1.150){ this.whistle({k:"sack", x:q.x, y:q.y, by:d}); return; } }
      else if (air){ const b = p.b; b.t += dt; const [bx, by, bz] = this.ball(); if (!b.away && bz < 2.500 && b.t > .16 && b.t < b.T - .22) for (const d of p.def) if (!d.hit && d.job !== "rush" && !d.down && hyp(d.x - bx, d.y - by) < .75){ d.hit = true; if (p.dice[2] < .3 + L.k * .3){ if (p.dice[0] < .22 * L.greed){ this.pick(d); return; } this.whistle({k:"inc", how:"tip", x:bx, y:by, by:d}); return; } } if (b.t >= b.T) this.land(); }
      else if (run) this.carry(dt);
    }
    defend(d, dt){
      const p = this.p, L = this.L, q = p.qb; if (d.down > 0){ d.down -= dt; d.vx *= .93; d.vy *= .93; d.x += d.vx * dt; d.y += d.vy * dt; return; } const v = L.spd;
      if (d.job === "rush"){ if (p.c){ this.chase(d, 5.800, dt); return; } if (p.t < d.free){ if (d.hot){ this.walk(d, d.hx * .8, this.y - 1 + (d.free - p.t) * 1.500, 4, 12, dt); return; } const k = clamp(p.t / d.free, 0, 1); this.walk(d, d.hx + Math.sin(p.t * 5 + d.hx * 3) * .28 - q.x * -.1, this.y + .7 - k * 2.600, 3, 14, dt); } else this.walk(d, q.x, q.y, d.v, 15, dt); return; }
      if (p.c){ if ((d.wait -= dt) > 0 && hyp(d.x - p.c.x, d.y - p.c.y) > 3) this.walk(d, d.x + d.vx, d.y + d.vy, v * .6, 9, dt); else this.chase(d, L.run * (d.job === "zone" ? .96 : 1) + (d.y < p.c.y - 1 ? 1.150 : 0), dt); return; }
      if (this.st === "air" && !p.b.away){ if ((d.wait -= dt) <= 0){ this.walk(d, p.b.x, p.b.y + .15, v * 1.020, 21, dt); return; } }
      if (d.job === "man"){ const t = p.t - L.lag, a = this.at(d.who, t), z = this.at(d.who, t - .05); if (p.t < .1) return; const in_ = p.men[d.who].x < 0 ? 1 : -1, up = (a[1] - z[1]) * 20, gap = mix(d.gap, a[1] - this.y > 9 ? 2 : .8, clamp((p.t - .3) / 1.900, 0, 1)); let y = a[1] + up * L.lag + gap; if (up > 3 && p.t < 1.800) y = Math.max(y, d.y + .3); this.walk(d, a[0] + (a[0] - z[0]) * 20 * L.lag + in_ * .7, Math.min(y, 109), v * 1.120, 18, dt); return; }      /* he backs up with him, and runs on for a blink when his man cuts */
      if (d.job === "deep"){ let far = -1, y = this.y + 9, x = d.hx, n = 0; p.men.forEach((m, i) => { if (d.half && Math.sign(m.x || 1) !== d.half && Math.abs(m.x) > 3) return; if (m.y > y){ y = m.y; far = i; } }); const dep = Math.min(108.500, Math.max(d.hy, (far < 0 ? 0 : p.men[far].y + 4))); if (far >= 0) x = mix(d.hx, p.men[far].x, d.half ? .62 : .45); this.walk(d, x, dep, v * .97, 13, dt); return; }
      let best = null, e = d.rad; for (const m of p.men){ const g = hyp(m.x - d.hx, m.y - d.hy); if (g < e){ e = g; best = m; } } this.walk(d, best ? mix(d.hx, best.x, L.shade) : d.hx, best ? mix(d.hy, Math.min(best.y + .8, d.hy + 5), L.shade) : d.hy, v * .92, 13, dt);
    }
    chase(d, v, dt){ const c = this.p.c, e = hyp(d.x - c.x, d.y - c.y), t = clamp(e / 9, 0, 1), ahead = d.y > c.y - .5; this.walk(d, clamp(c.x + c.vx * t * .8, -HW, HW), c.y + c.vy * t * (ahead ? .55 : 1), v, e < 3 ? 17 : 22, dt, true); }

    /* the ball comes down */
    land(){
      const p = this.p, b = p.b, u = p.dice[0], L = this.L; if (b.away){ this.whistle({k:"inc", how:"away", x:b.x, y:b.y}); return; }
      const m = p.men[p.who], r = m ? hyp(m.x - b.x, m.y - b.y) : 9, D = p.def.filter(d => !d.down).map(d => [hyp(d.x - b.x, d.y - b.y), d]).sort((a, c) => a[0] - c[0]), s = D[0][0], by = D[0][1], two = D[1] && D[1][0] < 1.500, out = Math.abs(b.x) > HW || b.y > 109.800;
      if (out){ this.whistle({k:"inc", how:"out", x:b.x, y:b.y}); return; }
      if (r > 1.800){ if (s < 1.200 && u < .4 * L.greed) return this.pick(by); this.whistle({k:"inc", how:s < 1.200 ? "tip" : "miss", x:b.x, y:b.y, by, who:p.who, off:r}); return; }
      let good = 1, pick = 0; if (s < 1){ good = two ? .16 : .36; pick = (two ? .22 : .13) * L.greed; } else if (s < 1.900) good = two ? .56 : .78; if (r > 1.150) good *= .8;
      if (u < good){ m.x = mix(m.x, b.x, .5); m.y = mix(m.y, b.y, .5); m.c = true; const c = p.c = m; c.air = b.y - this.y; c.dive = r > 1.150; p.def.forEach(d => { d.wait = Math.min(d.wait, .1); }); const td = c.y >= 100; this.ev.push({k:"catch", who:p.who, far:b.far, x:c.x, y:c.y, tight:s < 1.900, dive:c.dive, td}); if (td){ this.whistle({k:"td", x:c.x, y:c.y, who:p.who}); return; } if (c.dive){ this.whistle({k:"tackle", x:c.x, y:c.y, who:p.who, by, dive:true}); return; } this.st = "run"; p.b = null; p.rt = 0; p.free = -1; }
      else if (u > 1 - pick) this.pick(by); else this.whistle({k:"inc", how:s < 1.900 ? "tip" : "drop", x:b.x, y:b.y, by, who:p.who});
    }
    pick(d){ this.p.thief = d; this.whistle({k:"pick", x:d.x, y:d.y, by:d}); }
    juke(side){ const p = this.p, c = p.c; if (this.st !== "run" || !c || p.rt - (p.lj === undefined ? -9 : p.lj) < .42) return false; p.lj = p.rt; p.jd = side; let n = 0; for (const d of p.def){ if (d.down > 0 || d.fool) continue; const e = hyp(d.x - c.x, d.y - c.y), closing = (d.vx - c.vx) * (c.x - d.x) + (d.vy - c.vy) * (c.y - d.y); if (e < 3 && (closing > 0 || e < 1.700)){ d.fool = true; d.down = 1.250; d.vx = d.vx * .9 - side * 2; n++; } } p.juked += n; if (!n) p.slow = .35; this.ev.push({k:"juke", side, n, x:c.x, y:c.y}); return true; }
    carry(dt){
      const p = this.p, c = p.c, was = p.rt; p.rt += dt; const j = p.rt - (p.lj === undefined ? -9 : p.lj), top = 7.700 - Math.min(1.100, p.rt * .42) - (p.slow > 0 ? 2.600 : 0); if (p.slow > 0) p.slow -= dt;
      let push = 0, near = 9; for (const d of p.def){ if (d.down > 0) continue; const dx = c.x - d.x, dy = d.y - c.y, e = hyp(dx, dy); if (e < near) near = e; if (dy < -1.500 || e > 9) continue; push += (dx >= 0 ? 1 : -1) * (9 - e) * .34 / (1 + Math.abs(dx) * .3); } const edge = HW - Math.abs(c.x); if (edge < 3.500) push -= Math.sign(c.x) * (3.500 - edge) * 1.500;
      const vx = j < .24 ? p.jd * 9.500 : clamp(push, -4, 4), vy = j < .24 ? 5 : Math.sqrt(Math.max(4, top * top - vx * vx)), wx = vx - c.vx, wy = vy - c.vy, w = hyp(wx, wy) || .01, a = Math.min(w, (j < .24 ? 90 : 17) * dt); c.vx += wx / w * a; c.vy += wy / w * a; c.x += c.vx * dt; c.y += c.vy * dt; p.near = near;
      if (c.y >= 100){ this.whistle({k:"td", x:c.x, y:c.y, who:p.who}); return; } if (Math.abs(c.x) > HW){ this.whistle({k:"tackle", x:c.x, y:c.y, who:p.who, out:true}); return; }
      if (j > .36) for (const d of p.def) if (!(d.down > 0) && hyp(d.x - c.x, d.y - c.y) < 1){ c.y = Math.min(99.700, c.y + .5); this.whistle({k:"tackle", x:c.x, y:c.y, who:p.who, by:d}); return; }
    }
    /* after the whistle nobody stops at once */
    drift(dt){ const p = this.p, k = Math.max(0, 1 - this.still * 1.600), go = o => { o.vx *= Math.pow(.02, dt); o.vy *= Math.pow(.02, dt); o.x += o.vx * dt; o.y += o.vy * dt; }; p.men.forEach(go); p.def.forEach(d => { if (d.down > 0) d.down -= dt; if (p.thief === d && this.still < 1.600){ this.walk(d, d.x * .7, d.y - 12, 7.5, 14, dt); return; } go(d); }); if (this.why === "td" && p.c){ p.men.concat(p.qb, p.ol).filter(o => o !== p.c).forEach((o, i) => { const a = i * .9 - .3; this.walk(o, clamp(p.c.x, 5 - HW, HW - 5) + Math.cos(a) * 3.2, Math.min(107, p.c.y) + Math.sin(a) * 2.2 - .6, 8.5, 20, dt); }); return; } p.ol.forEach(go); go(p.qb); if (p.b && k > 0) p.b.t += dt; }
    /* the play is over: the yards, the down, the clock */
    whistle(r){
      const y0 = this.y, L = this.L; let y = y0, stop = false; this.st = "dead"; this.still = 0; if (r.k === "tackle" || r.k === "td"){ y = r.k === "td" ? 100 : clamp(r.y, .5, 99.500); stop = !!r.out; } else if (r.k === "sack"){ y = r.y; } else stop = true;
      r.gain = Math.round(y) - Math.round(y0) || 0; if (r.k === "tackle") y = Math.round(y); if (r.k === "sack") y = Math.max(1, Math.round(y)); r.from = y0; this.res = r; this.log.push({k:r.k, gain:r.gain, down:this.down, name:this.p.name, clock:this.clock, juked:this.p.juked}); this.y = y; this.best = Math.max(this.best, y); this.runs = !stop;
      if (r.k === "td") return this.end(true, "td", r); if (r.k === "pick") return this.end(false, "pick", r);
      if (y >= this.mark){ r.first = true; this.down = 1; this.mark = Math.min(100, y + 10); } else if (++this.down > 4){ return this.end(false, "downs", r); }
      if (!this.clock) return this.end(false, "time", r); this.ev.push(Object.assign({}, r));
    }
    end(won, why, r){ this.won = won; this.why = why; this.over = true; this.ev.push(Object.assign({}, r || {}, {k:r ? r.k : why, over:true, won, why})); if (!r) this.st = "over"; }
    /* walk up to the ball. The clock does not wait when the last man went down in bounds */
    next(){ if (this.st !== "dead") return false; if (this.over){ this.st = "over"; return false; } if (this.runs){ this.clock = Math.max(0, this.clock - 7); if (!this.clock){ this.end(false, "time"); return false; } } this.set(); return true; }
    get yards(){ return this.won ? this.L.far : Math.max(0, Math.round(this.best - this.from)); }
    get used(){ return Math.round(this.L.secs - this.clock); }
  }

  /* ---------- the score: a yard is a point, a touchdown is a hundred, and every second left counts too ---------- */
  const worth = l => l.reduce((s, d) => s + d.yards + (d.won ? 100 + Math.max(0, d.left) : 0), 0);
  const sum = d => ({won:d.won, yards:d.yards, left:Math.round(d.clock), used:d.used, why:d.why});
  const WHY = ["td", "pick", "downs", "time", "quit"], DAY0 = Date.UTC(2026, 0, 1), two = n => clamp(Math.round(n), 0, 1295).toString(36).padStart(2, "0");
  /* a few letters for a link: the day, then for every drive how it ended, its yards and the seconds left */
  const pack = (day, l) => Math.round((Date.parse(day) - DAY0) / 864e5).toString(36) + "-" + l.slice(0, 3).map(d => Math.max(0, WHY.indexOf(d.why)) + two(d.yards) + two(d.left)).join("");
  const unpack = t => { const m = /^([0-9a-z]{1,4})-((?:[0-4][0-9a-z]{4}){1,3})$/.exec(String(t || "")); if (!m) return null; const day = new Date(DAY0 + parseInt(m[1], 36) * 864e5).toISOString().slice(0, 10), l = m[2].match(/.{5}/g).map((s, i) => { const why = WHY[+s[0]], yards = parseInt(s.slice(1, 3), 36), left = parseInt(s.slice(3), 36); return {won:why === "td", why, yards, left, used:SECS[i] - left}; }); return l.some((d, i) => d.yards > FAR[i] || d.left > SECS[i] || (d.won && d.yards !== FAR[i]) || (!d.won && i < l.length - 1)) ? null : {day, l, pts:worth(l)}; };

  /* ---------- thumbs that play by themselves: the show behind the first screen, and the scale for how hard it is ---------- */
  const THUMB = {good:{miss:.7, wait:.75, late:.1, juke:.8, eye:.95}, fair:{miss:1.600, wait:1.100, late:.3, juke:.42, eye:.72}, bad:{miss:3.400, wait:1.200, late:.4, juke:.12, eye:.25}};
  function thumb(kind, dice){
    const K = THUMB[kind] || kind, r = dice, gs = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.28318 * r()), S = {t:0, plan:null, seen:new Set(), think:0};
    return (d, dt) => {
      const p = d.p; if (d.st === "set"){ S.t += dt; S.plan = null; S.seen.clear(); S.think = 0; S.job = null; S.min = K.wait + r() * .7; if (S.t > .7){ S.t = 0; d.snap(); } return; }
      if (d.st === "live"){ if (S.plan){ if ((S.plan.t -= dt) <= 0){ const a = d.at(S.plan.who, p.t + S.plan.T); d.throw(a[0] + S.plan.ex, a[1] + S.plan.ey); S.plan = null; } return; } if (p.t < S.min || (S.think -= dt) > 0) return; S.think = .12; let best = null, top = -9; const left = 100 - d.y, need = d.mark - d.y;
        p.men.forEach((m, i) => { let T = .8, a; for (let k = 0; k < 3; k++){ a = d.at(i, p.t + T); T = flight(hyp(a[0] - p.qb.x, a[1] - p.qb.y)); } const g = r() < K.eye ? d.open(a[0], a[1], T) : 2, deep = Math.min(a[1] - d.y, left), v = (g === 2 ? 10 : g === 1 ? 3 : -8) + Math.min(deep, 24) * .32 + (deep >= need && d.down > 2 ? 5 : 0) + (r() - .5) * 2; if (v > top){ top = v; best = {who:i, T, g, far:hyp(a[0] - p.qb.x, a[1] - p.qb.y)}; } });
        const late = p.t > 2.900; if (best && (best.g === 2 || (late && best.g === 1) || p.t > 3.500)){ if (best.g === 0 && K.eye > .6 && d.down < 4){ d.away(r() < .5 ? -1 : 1); return; } const s = K.miss * (.55 + best.far / 34); S.plan = Object.assign(best, {t:K.late * (.5 + r()), ex:gs() * s, ey:gs() * s}); } return; }
      if (d.st === "run"){ const c = p.c; for (const q of p.def){ if (q.down > 0 || S.seen.has(q)) continue; const e = hyp(q.x - c.x, q.y - c.y); if (e < 2.700 && (q.vx - c.vx) * (c.x - q.x) + (q.vy - c.vy) * (c.y - q.y) > 0){ S.seen.add(q); if (r() < K.juke) d.juke(q.x > c.x ? -1 : 1); return; } } }
    };
  }
  /* a whole drive by itself. Ends always: for the test and for the scale */
  const play = (d, kind, dice, cap) => { const t = thumb(kind, dice); let n = 0; for (; d.st !== "over" && n < (cap || 60 * 600); n++){ if (d.st === "dead" && d.still > .3) d.next(); else { t(d, DT); d.step(DT); } } d.steps = n; return d; };
  root.DRILL = {HW, DT, G, ROUTE, BOOK, FAR, SECS, WHY, Drive, level, flight, rng, worth, sum, pack, unpack, thumb, play};
})(typeof window === "undefined" ? globalThis : window);
