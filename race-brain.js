/* Race a friend, the rules (race.js is what you see). Two to six phones play the same round at the same moment, window.RB knows what is true.
   The room is one small object, and everybody writes only their own part:
     N = {v:1, id, k:"threes", m:{who: {c, n, x, l, o, j}}, r:{1: {s, e, p:{who: [d, t, sc, w]}}}, b:{n, w}}
       m   the people. c counts the changes of this one entry, n the name, x the face, l the look, o:1 has left, j when they sat down (seconds)
       r   the rounds. s the moment to start (ms), e:1 somebody waited long enough, the round is closed. p what each one did: d:1 done, t how far into the round (tenths of a second), sc the score, w when the last point fell
       b   very old rounds, folded into one line: up to round n, how many each one won
   merge(a, b) ends the same on every phone, in any order, any number of times: of two entries of one person the later one counts, of two starts the earlier one, closed stays closed.
   Who has more points wins. The same number? Then whoever got there first. So there is always one winner. Nothing in here knows about a screen: tests/race/brain.mjs plays thousands of rounds with it. */
(function(root){
  "use strict";
  const MAX = 6, ID = /^[a-z0-9]{2,12}$/, KEEP = 24, obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, int = (v, a, b) => { v = Math.round(Number(v)); return v >= a && v <= b ? v : a; }, clean = s => String(s || "").replace(/[^\p{L}\p{N} .']/gu, "").replace(/\s+/g, " ").trim().slice(0, 12).trim();
  const code = n => { const A = "abcdefghjkmnpqrstuvwxyz23456789"; let o = ""; for (let i = 0; i < n; i++) o += A[Math.floor(Math.random() * A.length)]; return o; };
  const room = (id, k) => ({v:1, id, k, m:{}, r:{}, b:null});
  /* the words of the look: a few short keys, nothing else gets in */
  const look = l => { const o = {}; ["b", "c", "h", "n", "x"].forEach(k => { if (typeof obj(l)[k] === "string" && /^[a-z0-9_-]{1,16}$/i.test(l[k])) o[k] = l[k]; }); return Object.keys(o).length ? o : null; };
  const man = m => { m = obj(m); const o = {c:int(m.c, 1, 1e6), n:clean(m.n) || "Somebody", x:/^[\w-]{1,24}$/.test(m.x || "") ? String(m.x) : "x", o:m.o ? 1 : 0, j:int(m.j, 0, 1e11)}, l = look(m.l); if (l) o.l = l; return o; }, entry = e => Array.isArray(e) ? [e[0] ? 1 : 0, int(e[1], 0, 36000), int(e[2], 0, 99999), int(e[3], 0, 36000)] : null;

  /* the same room gives the same text on every phone: sorted, and nothing twice */
  const sorted = v => Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).reduce((o, k) => { if (v[k] !== null && v[k] !== undefined) o[k] = sorted(v[k]); return o; }, {}) : v, pack = N => JSON.stringify(sorted(N));
  const unpack = t => {
    let x; try { x = typeof t === "string" ? JSON.parse(t) : t; } catch (_) { return null; } x = obj(x); if (x.v !== 1 || !ID.test(x.id || "") || !/^[a-z]{2,12}$/.test(x.k || "")) return null; const N = room(x.id, x.k);
    Object.keys(obj(x.m)).filter(p => ID.test(p)).slice(0, 24).forEach(p => { N.m[p] = man(x.m[p]); }); if (x.b && int(obj(x.b).n, 0, 1e5) > 0){ N.b = {n:int(x.b.n, 0, 1e5), w:{}}; Object.keys(obj(x.b.w)).filter(p => ID.test(p)).slice(0, 24).forEach(p => { N.b.w[p] = int(x.b.w[p], 0, 1e5); }); }
    Object.keys(obj(x.r)).filter(n => /^[1-9]\d{0,4}$/.test(n)).forEach(n => { const q = obj(x.r[n]), r = {s:int(q.s, 0, 9e12), e:q.e ? 1 : 0, p:{}}; Object.keys(obj(q.p)).filter(p => ID.test(p)).slice(0, 24).forEach(p => { const e = entry(q.p[p]); if (e) r.p[p] = e; }); N.r[n] = r; }); return drop(N);
  };
  const drop = N => { if (N.b) Object.keys(N.r).forEach(n => { if (Number(n) <= N.b.n) delete N.r[n]; }); return N; }, copy = v => JSON.parse(JSON.stringify(v));

  /* ---------- two rooms become one ---------- */
  const later = (a, b) => { for (let i = 0; i < 4; i++) if (a[i] !== b[i]) return a[i] > b[i] ? a : b; return a; };      /* done beats not done, then the time, then the points */
  const newer = (a, b) => a.c !== b.c ? a.c > b.c ? a : b : pack(a) >= pack(b) ? a : b;
  const merge = (A, B) => {
    const N = copy(A); if (!B || B.id !== A.id) return N; Object.keys(B.m).forEach(p => { N.m[p] = N.m[p] ? copy(newer(N.m[p], B.m[p])) : copy(B.m[p]); });
    if (B.b && (!N.b || B.b.n > N.b.n || B.b.n === N.b.n && pack(B.b) > pack(N.b))) N.b = copy(B.b);
    Object.keys(B.r).forEach(n => { const q = B.r[n], r = N.r[n]; if (!r){ N.r[n] = copy(q); return; } r.s = Math.min(r.s, q.s); r.e = r.e || q.e ? 1 : 0; Object.keys(q.p).forEach(p => { r.p[p] = copy(r.p[p] ? later(r.p[p], q.p[p]) : q.p[p]); }); }); return drop(N);
  };

  /* ---------- people ---------- */
  const seated = N => Object.keys(N.m).filter(p => !N.m[p].o).sort((a, b) => N.m[a].j - N.m[b].j || (a < b ? -1 : 1)), full = (N, p) => seated(N).filter(q => q !== p).length >= MAX;
  const join = (N, p, o, sec) => { const was = N.m[p], m = man({c:was ? was.c + 1 : 1, n:o.n, x:o.x, l:o.l, o:0, j:was && !was.o ? was.j : sec}); if (was && !was.o && was.n === m.n && was.x === m.x && pack(was.l || {}) === pack(m.l || {})) return false; if (full(N, p)) return false; N.m[p] = m; return true; };
  const leave = (N, p) => { if (!N.m[p] || N.m[p].o) return false; N.m[p] = Object.assign({}, N.m[p], {c:N.m[p].c + 1, o:1}); return true; };

  /* ---------- rounds ---------- */
  const last = N => Object.keys(N.r).reduce((m, n) => Math.max(m, Number(n)), N.b ? N.b.n : 0), inn = (N, n) => N.r[n] ? Object.keys(N.r[n].p).sort() : [], shut = (N, n) => { const r = N.r[n]; if (!r) return true; const l = Object.keys(r.p); return !!r.e || l.length > 0 && l.every(p => r.p[p][0]); };
  /* how far the others are, in seconds. The only clock everybody can trust: a phone may be wrong by minutes */
  const far = (N, n, me) => N.r[n] ? Object.keys(N.r[n].p).reduce((m, p) => p === me ? m : Math.max(m, N.r[n].p[p][1] / 10), 0) : 0;
  /* somebody taps GO. While a round is on there is no second one. The oldest rounds are folded away now and then */
  const go = (N, at) => { let n = last(N); if (n && N.r[n] && !shut(N, n)) return n; const l = Object.keys(N.r).map(Number).sort((a, b) => a - b); if (l.length >= KEEP){ const cut = l[l.length - KEEP / 2 - 1], w = tally(N, cut); N.b = {n:cut, w}; drop(N); } n++; N.r[n] = {s:Math.round(at), e:0, p:{}}; return n; };
  const play = (N, n, p, o) => { const r = N.r[n]; if (!r) return; const e = [o.d ? 1 : 0, int(o.t * 10, 0, 36000), int(o.sc, 0, 99999), int(o.w * 10, 0, 36000)]; r.p[p] = r.p[p] ? later(r.p[p], e) : e; }, close = (N, n) => { if (N.r[n]) N.r[n].e = 1; };
  const rank = (a, b) => b.sc - a.sc || a.w - b.w || (a.p < b.p ? -1 : 1), order = (N, n) => inn(N, n).map(p => { const e = N.r[n].p[p]; return {p, d:!!e[0], t:e[1] / 10, sc:e[2], w:e[3] / 10}; }).sort(rank), winner = (N, n) => { const l = order(N, n); return l.length > 1 && l[0].sc > 0 ? l[0].p : ""; };
  const tally = (N, upto) => { const w = {}; if (N.b) Object.assign(w, N.b.w); Object.keys(N.r).forEach(n => { if (upto && Number(n) > upto || !shut(N, n)) return; const p = winner(N, n); if (p) w[p] = (w[p] || 0) + 1; }); return w; };

  /* ---------- the house plays along when nobody is there: always close to you, a bit nervous at the end ---------- */
  const house = (step, secs, dice) => { const r = dice || Math.random, H = {sc:0, w:0, at:1.6 + r() * 1.4}; H.tick = (t, mine) => { while (t >= H.at && H.at < secs){ const d = H.sc - mine, late = H.at > secs - 14, p = d > step * 2 ? .16 : d > 0 ? .34 : d < -step * 3 ? .92 : d < 0 ? .74 : .52; if (r() < p * (late && d >= 0 ? .55 : 1)){ H.sc += step * (r() < .2 ? 2 : 1); H.w = H.at; } H.at += (step > 1 ? 3.6 : 1.9) + r() * (step > 1 ? 1.8 : 1.1); } return H; }; return H; };

  /* ---------- words ---------- */
  const lead = (l, me, nm) => { if (l.length < 2) return ""; const [a, b] = l, d = a.sc - b.sc; return !d ? "All even at " + a.sc : (a.p === me ? "You lead by " : nm(a.p) + " leads by ") + d; };
  const pick = (list, seed) => { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h = Math.imul(h ^ h >>> 13, 1540483477) >>> 0; return list[h % list.length]; };
  const WON = {close:["That close. Frame it.", "One more second and this goes the other way.", "Somebody is asking for a rematch in 3, 2, 1."], some:["Say it in the chat before anybody else does.", "Clean work.", "Your thumb gets the rest of the night off."], far:["That was a workout, not a race.", "Leave some for the others.", "Somebody call the league."]}, LOST = {close:["One ball. ONE.", "So close it hurts.", "Your thumb slipped. We saw nothing."], some:["Warm up is over now.", "Rematch. Right now.", "That was the practice round, right?"], far:["We do not talk about this one.", "The screen was wet. Sure.", "New thumb, who dis."]};
  /* what stands under the winner: by how far, always the same words for the same round */
  const line = (won, d, step, seed, tie) => tie ? "Same score. " + (won ? "You" : "They") + " got there first." : pick((won ? WON : LOST)[d <= step * 2 ? "close" : d <= step * 8 ? "some" : "far"], seed);
  const fool = seed => pick(["cry", "dizzy", "shrug", "sleep"], "fool" + seed);

  const RB = {MAX, KEEP, LEAD:4600, GRACE:12, clean, code, room, pack, unpack, merge, seated, full, join, leave, last, inn, shut, far, go, play, close, order, winner, tally, house, lead, line, fool, pick, rank};
  if (typeof module === "object" && module.exports) module.exports = RB; else root.RB = RB;
})(typeof window === "object" ? window : globalThis);
