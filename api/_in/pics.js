/* The pictures behind our links, 1200 by 630: a play, a player, his night, a game, a club, a fight, a dare. card.js knows the facts, this file only draws: play(o), player(o), night(o), game(o), team(o), fight(o), dare(o) give the bytes of a JPEG.
   There is no canvas on the server. So here is a small one: outlines become pixels (cover), a line gets fat (fat), shirts and helmets are put together from the maps in kit.js in the colors of the club, the same drawing as on the site (art.js). */
import zlib from "node:zlib";
import {TEAMS, EDGE, BLOCK, FONT, MAPS} from "./kit.js";
import {STICK} from "./stk.js";
import {jpeg} from "./jpeg.js";
import {guy} from "./draw.js";
const W = 1200, H = 630, NIGHT = [2, 3, 26], FELT = [10, 26, 19], DEEP = [3, 11, 7], clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- colors ---------- */
const rgb = c => Array.isArray(c) ? c : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), lum = c => (.299 * c[0] + .587 * c[1] + .114 * c[2]) / 255;
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, lab = c => { const [r, g, b] = c.map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
/* how far apart two colors are, how much color there is in one */
const apart = (a, b) => { const x = lab(a), y = lab(b); return Math.hypot((x[0] - y[0]) * .8, (x[1] - y[1]) * 1.7, (x[2] - y[2]) * 1.7); }, vivid = c => Math.hypot(lab(c)[1], lab(c)[2]);
export const club = (t, lg) => { const a = TEAMS[lg] && Object.hasOwn(TEAMS[lg], t) ? TEAMS[lg][t] : lg === "nba" ? ["", "", "#27604A", "#F3EAD6", "#C9A55C", "#F6EFDD", "#12291F", "#C9A55C", "panel"] : ["", "", "#27604A", "#F3EAD6", "#C9A55C", "#F6EFDD", "#12291F", "#C9A55C", "band", "#27604A", "#EFE6D2", "#F3EAD6", "#C9A55C"], c = i => a[i] && a[i][0] === "#" ? rgb(a[i]) : a[i] || ""; return {k:t, lg, city:a[0], nick:a[1], c1:c(2), c2:c(3), c3:c(4), n:c(5), o:c(6), g:c(7), cut:a[8], h:c(9), m:c(10), s1:c(11), s2:c(12)}; };
/* the light of a club: its first color that is a color, bright enough to be a wall. Black and silver clubs get steel */
const tones = c => { const out = []; for (const x of [c.c1, c.c2, c.c3]){ if (vivid(x) < .05) continue; let y = lab(x)[0] > .86 ? mix(x, [0, 0, 0], .1) : x; for (let i = 0; lab(y)[0] < .42 && i < 12; i++){ const top = Math.max(...y); y = y.map(z => Math.min(255, z * 1.09 + (top - z) * .012 + 1.5)); } out.push(y); } const brown = x => vivid(x) < .1 && lab(x)[1] > 0 && lab(x)[2] > 0; return out.sort((a, b) => brown(a) - brown(b)); };      /* a brown wall looks gray, so another color of the club goes first */
const STEEL = [88, 110, 120], yellow = c => { const [, a, b] = lab(c); return b > .09 && Math.abs(a) < .09; }, wall = c => { const T = tones(c); return T.find(x => !yellow(x)) || T[0] || STEEL; };      /* golden words on a golden wall get lost: purple for the Lakers */

/* ---------- the maps, opened when a picture needs them and then kept ---------- */
const kept = new Map();
function map(k, from = MAPS){
  if (kept.has(k)) return kept.get(k); const p = from[k]; if (!p) return null; const [w, h, c, z] = p, all = zlib.brotliDecompressSync(Buffer.from(z, "base64")), row = w * c, d = new Uint8Array(row * h); let s = 0;
  for (let j = 0, o = 0; j < h; j++){ const f = all[s++]; for (let i = 0; i < row; i++, o++){ const a = i < c ? 0 : d[o - c], b = j ? d[o - row] : 0; let q = 0; if (f === 1) q = a; else if (f === 2) q = b; else if (f === 3) q = a + b >> 1; else if (f === 4){ const e = i < c || !j ? 0 : d[o - row - c], v = a + b - e, A = Math.abs(v - a), B = Math.abs(v - b), E = Math.abs(v - e); q = A <= B && A <= E ? a : B <= E ? b : e; } d[o] = all[s++] + q; } }
  const r = {w, h, c, d}; kept.set(k, r); return r;
}

/* ---------- outlines become pixels. A ring is a list of x, y, x, y. What comes back is how much of every pixel is covered, from 0 to 1 ---------- */
const box = (rings, r = 0) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of rings) for (let i = 0; i < q.length; i += 2){ if (q[i] < a) a = q[i]; if (q[i] > c) c = q[i]; if (q[i + 1] < b) b = q[i + 1]; if (q[i + 1] > d) d = q[i + 1]; } const x = Math.floor(a - r) - 1, y = Math.floor(b - r) - 1; return a > c ? {x:0, y:0, w:1, h:1} : {x, y, w:Math.ceil(c + r) - x + 2, h:Math.ceil(d + r) - y + 2}; };
function cover(rings){
  const b = box(rings), {w, h} = b, a = new Float32Array(w * h + 2);
  for (const q of rings) for (let i = 0, n = q.length; i < n; i += 2){
    let x0 = q[i] - b.x, y0 = q[i + 1] - b.y, x1 = q[(i + 2) % n] - b.x, y1 = q[(i + 3) % n] - b.y, dir = 1; if (y0 === y1) continue; if (y0 > y1){ dir = -1; [x0, y0, x1, y1] = [x1, y1, x0, y0]; } const s = (x1 - x0) / (y1 - y0); let x = x0;
    for (let y = Math.floor(y0); y < y1; y++){ const o = y * w, dy = Math.min(y + 1, y1) - Math.max(y, y0), nx = x + s * dy, d = dy * dir, l = Math.min(x, nx), r = Math.max(x, nx), li = Math.floor(l), ri = Math.ceil(r);
      if (ri <= li + 1){ const m = .5 * (x + nx) - li; a[o + li] += d - d * m; a[o + li + 1] += d * m; }
      else { const k = 1 / (r - l), f = l - li, a0 = .5 * k * (1 - f) * (1 - f), g = r - ri + 1, am = .5 * k * g * g; a[o + li] += d * a0; if (ri === li + 2) a[o + li + 1] += d * (1 - a0 - am); else { const a1 = k * (1.5 - f); a[o + li + 1] += d * (a1 - a0); for (let i = li + 2; i < ri - 1; i++) a[o + i] += d * k; a[o + ri - 1] += d * (1 - a1 - (ri - li - 3) * k - am); } a[o + ri] += d * am; }
      x = nx; } }
  for (let y = 0; y < h; y++){ let s = 0; for (let i = y * w, e = i + w; i < e; i++){ s += a[i]; const v = Math.abs(s) % 2, u = Math.abs(s); a[i] = rings.font ? u > 1 ? 1 : u : v > 1 ? 2 - v : v; } } b.d = a; return b;      /* a hole is a hole, whichever way round it was drawn. Only in a font two parts of a letter may lie over each other (the tail of a Q) */
}
/* the same outline r pixels fatter, with round corners */
function fat(rings, r){
  const b = box(rings, r), {w, h} = b, d = b.d = new Float32Array(w * h), R = r + .5, R2 = R * R;
  for (const q of rings) for (let i = 0, n = q.length; i < n; i += 2){ const ax = q[i] - b.x, ay = q[i + 1] - b.y, dx = q[(i + 2) % n] - b.x - ax, dy = q[(i + 3) % n] - b.y - ay, L = dx * dx + dy * dy || 1, x0 = Math.max(0, Math.floor(Math.min(ax, ax + dx) - R)), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, ax + dx) + R)), y0 = Math.max(0, Math.floor(Math.min(ay, ay + dy) - R)), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, ay + dy) + R));
    for (let y = y0; y <= y1; y++) for (let x = x0, o = y * w + x0; x <= x1; x++, o++){ if (d[o] === 1) continue; const px = x + .5 - ax, py = y + .5 - ay, t = clamp((px * dx + py * dy) / L, 0, 1), ex = px - t * dx, ey = py - t * dy, e = ex * ex + ey * ey; if (e < R2){ const v = R - Math.sqrt(e); if (v > d[o]) d[o] = v > 1 ? 1 : v; } } }
  const c = cover(rings); for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++){ const o = (c.y - b.y + j) * w + c.x - b.x + i, v = c.d[j * c.w + i]; if (o >= 0 && o < d.length && v > d[o]) d[o] = v; } return b;
}
const turn = (rings, deg, cx, cy) => { if (!deg) return rings; const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return Object.assign(rings.map(q => { const o = new Array(q.length); for (let i = 0; i < q.length; i += 2){ const x = q[i] - cx, y = q[i + 1] - cy; o[i] = cx + x * c - y * s; o[i + 1] = cy + x * s + y * c; } return o; }), {font:rings.font}); };
/* a box with round corners */
const slab = (x, y, w, h, r) => { const q = []; r = Math.min(r, h / 2, w / 2); for (const [cx, cy, a] of [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]]) for (let i = 0; i <= 8; i++){ const t = (a + i * 11.25) * Math.PI / 180, Y = cy + r * Math.sin(t); q.push(cx + r * Math.cos(t), Y); } return [q]; };
const disc = (x, y, r) => [Array.from({length:128}, (_, i) => { const a = (i >> 1) * Math.PI / 32; return i & 1 ? y + r * Math.sin(a) : x + r * Math.cos(a); })];

/* ---------- paint ---------- */
/* ink is a color, or f(x, y) that gives one */
function fill(px, m, ink, a = 1){ const f = typeof ink === "function" ? ink : null; let [r, g, b] = f ? [0, 0, 0] : ink; for (let j = Math.max(0, -m.y); j < m.h && m.y + j < H; j++) for (let i = Math.max(0, -m.x), s = j * m.w + i, o = ((m.y + j) * W + m.x + i) * 3; i < m.w && m.x + i < W; i++, s++, o += 3){ const v = m.d[s] * a; if (v <= 0) continue; if (f) [r, g, b] = f(m.x + i, m.y + j); px[o] += (r - px[o]) * v; px[o + 1] += (g - px[o + 1]) * v; px[o + 2] += (b - px[o + 2]) * v; } }
const down = (a, b, y, h) => { const t = Array.from({length:Math.ceil(h) + 1}, (_, i) => mix(a, b, clamp(i / h, 0, 1))), n = t.length - 1; return (X, Y) => t[clamp(Math.floor(Y - y), 0, n)]; };
/* a soft shadow of a mask, worked out four times smaller */
function soft(px, m, dx, dy, r, ink, a){
  const k = 4, p = Math.ceil(r * 1.6 / k) + 2, w = Math.ceil(m.w / k) + 2 * p, h = Math.ceil(m.h / k) + 2 * p; let s = new Float32Array(w * h), t = new Float32Array(w * h); for (let j = 0, o = 0; j < m.h; j++) for (let i = 0, q = ((j >> 2) + p) * w + p; i < m.w; i++, o++) if (m.d[o]) s[q + (i >> 2)] += m.d[o] * .0625;
  const n = Math.max(1, Math.round(r / k / 1.8)); for (let z = 0; z < 6; z++){ const across = z % 2 === 0, A = across ? h : w, B = across ? w : h, st = across ? 1 : w, ln = across ? w : 1; for (let u = 0; u < A; u++){ let sum = 0; const o = u * ln; for (let v = 0; v < n && v < B; v++) sum += s[o + v * st]; for (let v = 0; v < B; v++){ if (v + n < B) sum += s[o + (v + n) * st]; if (v - n - 1 >= 0) sum -= s[o + (v - n - 1) * st]; t[o + v * st] = sum / (2 * n + 1); } } [s, t] = [t, s]; }
  const X = m.x + dx - p * k, Y = m.y + dy - p * k, x0 = Math.max(0, Math.ceil(X)), x1 = Math.min(W, X + w * k - k), [r0, g0, b0] = ink; for (let y = Math.max(0, Math.ceil(Y)); y < Math.min(H, Y + h * k - k); y++){ const v = (y - Y + .5) / k - .5, j = Math.max(0, Math.floor(v)), fy = Math.max(0, v - j), J = Math.min(h - 1, j + 1); for (let x = x0, o = (y * W + x0) * 3; x < x1; x++, o += 3){ const u = (x - X + .5) / k - .5, i = u < 0 ? 0 : u | 0, fx = u < 0 ? 0 : u - i, I = i + 1 < w ? i + 1 : i, A = s[j * w + i], B = s[J * w + i], C = A + (s[j * w + I] - A) * fx, c = (C + (B + (s[J * w + I] - B) * fx - C) * fy) * a; if (c < .002) continue;
    const z = c > 1 ? 1 : c; px[o] += (r0 - px[o]) * z; px[o + 1] += (g0 - px[o + 1]) * z; px[o + 2] += (b0 - px[o + 2]) * z; } }
}
/* a soft pool of light, never a glow around a thing */
function light(px, cx, cy, rx, ry, c, a){ const [r, g, b] = c; for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(H, cy + ry); y++){ const v = (y - cy) / ry, e = 1 - v * v; for (let x = Math.max(0, Math.floor(cx - rx)), o = (y * W + x) * 3; x < Math.min(W, cx + rx); x++, o += 3){ const u = (x - cx) / rx, d = e - u * u; if (d <= 0) continue; const f = d * d * a; px[o] += (r - px[o]) * f; px[o + 1] += (g - px[o + 1]) * f; px[o + 2] += (b - px[o + 2]) * f; } } }
/* the calm grounds of every link picture (tools/site/og/kit.js): light from the top, the middle, the edge. A color gives a wall in it */
const GROUND = {felt:[[44, 99, 75], [26, 63, 48], [14, 36, 27]], bottle:[[51, 116, 90], [31, 77, 58], [17, 46, 34]], oxblood:[[131, 65, 58], [90, 40, 34], [44, 19, 16]], night:[[29, 65, 51], [18, 43, 33], [10, 24, 18]]};
function ground(px, k){ const [a, b, c] = Array.isArray(k) ? [mix(mix(k, WHITE, .1), FELT, .12), mix(k, FELT, .4), mix(k, FELT, .76)] : GROUND[k], T = Array.from({length:513}, (_, i) => { const d = i / 512; return d < .48 ? mix(a, b, d / .48) : mix(b, c, (d - .48) / .52); }); let n = 7; for (let y = 0, o = 0; y < H; y++){ const v = (y + 101) / 787, vv = v * v; for (let x = 0; x < W; x++, o += 3){ const u = (x - 600) / 1260, d = Math.min(1, Math.sqrt(u * u + vv)) * 512, i = d | 0, f = d - i, p = T[i], q = T[Math.min(512, i + 1)]; n = n * 16807 % 2147483647; const z = n / 2147483647 - .5; px[o] = p[0] + (q[0] - p[0]) * f + z; px[o + 1] = p[1] + (q[1] - p[1]) * f + z; px[o + 2] = p[2] + (q[2] - p[2]) * f + z; } } }
/* dark from the left, so words can be read on a picture */
const aside = px => { for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 3){ const t = clamp((x - 180) / 560, 0, 1), k = .82 * (1 - t * t * (3 - 2 * t)); px[o] += (FELT[0] - px[o]) * k; px[o + 1] += (FELT[1] - px[o + 1]) * k; px[o + 2] += (FELT[2] - px[o + 2]) * k; } };
/* our field or our court at night. Made big once and then kept, the light of the club comes on top */
const big_ = {}; function place(k){ if (big_[k]) return big_[k]; const s = map("s-" + k), {w, h, d} = s, o = big_[k] = new Float32Array(W * H * 3), Z = W / w, X = Array.from({length:W}, (_, x) => { const u = clamp((x + .5) / Z - .5, 0, w - 1), i = Math.floor(u); return [i * 3, Math.min(w - 1, i + 1) * 3, u - i]; }); for (let y = 0, p = 0; y < H; y++){ const v = clamp((y + .5) / Z - .5, 0, h - 1), j = Math.floor(v), f = v - j, a = j * w * 3, b = Math.min(h - 1, j + 1) * w * 3; for (let x = 0; x < W; x++){ const [i, I, e] = X[x]; for (let q = 0; q < 3; q++) o[p++] = (d[a + i + q] * (1 - e) + d[a + I + q] * e) * (1 - f) + (d[b + i + q] * (1 - e) + d[b + I + q] * e) * f; } } return o; }
const scene = (k, c) => { const px = Float32Array.from(place(k)), base = mix(mix(c, FELT, .5), [60, 74, 66], .2), tab = Array.from({length:256}, (_, i) => { const l = Math.min(1, i / 255 * 1.12) ** 1.12; return l < .42 ? mix(FELT, base, (l / .42) ** 1.1) : mix(base, [214, 206, 186], ((l - .42) / .58) ** 1.2); }); for (let i = 0; i < px.length; i += 3){ const l = Math.min(254.99, .3 * px[i] + .38 * px[i + 1] + .42 * px[i + 2]), n = l | 0, f = l - n, a = tab[n], b = tab[n + 1]; px[i] = a[0] + (b[0] - a[0]) * f; px[i + 1] = a[1] + (b[1] - a[1]) * f; px[i + 2] = a[2] + (b[2] - a[2]) * f; } return px; };

/* ---------- drawings with a mask of their own: {w, h, d}, four numbers a pixel, colors already weakened by the mask ---------- */
function resize(p, w){
  const k = w / p.w, h = Math.max(1, Math.round(p.h * k)), kern = (from, to) => Array.from({length:to}, (_, i) => { const m = (i + .5) / k - .5, r = Math.max(1, 1 / k), v = []; let s = 0; for (let j = Math.ceil(m - r); j <= m + r; j++){ const q = 1 - Math.abs(j - m) / r; if (q <= 0) continue; s += q; v.push(clamp(j, 0, from - 1), q); } for (let j = 1; j < v.length; j += 2) v[j] /= s; return v; }), A = kern(p.w, w), B = kern(p.h, h), t = new Float32Array(w * p.h * 4), d = new Float32Array(w * h * 4);
  for (let j = 0; j < p.h; j++) for (let i = 0; i < w; i++){ const v = A[i], o = (j * w + i) * 4; for (let q = 0; q < v.length; q += 2){ const s = (j * p.w + v[q]) * 4, f = v[q + 1]; t[o] += p.d[s] * f; t[o + 1] += p.d[s + 1] * f; t[o + 2] += p.d[s + 2] * f; t[o + 3] += p.d[s + 3] * f; } }
  for (let j = 0; j < h; j++){ const v = B[j]; for (let q = 0; q < v.length; q += 2){ const s = v[q] * w * 4, f = v[q + 1], o = j * w * 4; for (let i = 0; i < w * 4; i++) d[o + i] += t[s + i] * f; } } return {w, h, d};
}
/* p with its middle at (x, y), w wide, turned: where it lands on the picture, not painted yet */
function lie(p, x, y, w, deg = 0){
  const q = Math.abs(w - p.w) < 2 ? p : w < p.w * .9 || !deg ? resize(p, Math.round(w)) : p, k = w / q.w, a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), hw = q.w * k / 2, hh = q.h * k / 2, ex = Math.abs(hw * c) + Math.abs(hh * s) + 1, ey = Math.abs(hw * s) + Math.abs(hh * c) + 1, X = Math.floor(x - ex), Y = Math.floor(y - ey), ow = Math.ceil(ex * 2) + 2, oh = Math.ceil(ey * 2) + 2, d = new Float32Array(ow * oh * 4);
  const Q = q.d, qw = q.w, qh = q.h, ck = c / k, sk = s / k; for (let j = 0, o = 0; j < oh; j++){ const dy = Y + j + .5 - y; let u = (X + .5 - x) * ck + dy * sk + qw / 2 - .5, v = -(X + .5 - x) * sk + dy * ck + qh / 2 - .5; for (let i = 0; i < ow; i++, o += 4, u += ck, v -= sk){ const I = Math.floor(u), J = Math.floor(v); if (I < -1 || J < -1 || I >= qw || J >= qh) continue; const fx = u - I, fy = v - J, z = (J * qw + I) * 4; let f;
    if (I >= 0 && J >= 0 && (f = (1 - fx) * (1 - fy)) && Q[z + 3]){ d[o] += Q[z] * f; d[o + 1] += Q[z + 1] * f; d[o + 2] += Q[z + 2] * f; d[o + 3] += Q[z + 3] * f; } if (I + 1 < qw && J >= 0 && (f = fx * (1 - fy)) && Q[z + 7]){ d[o] += Q[z + 4] * f; d[o + 1] += Q[z + 5] * f; d[o + 2] += Q[z + 6] * f; d[o + 3] += Q[z + 7] * f; }
    const e = z + qw * 4; if (I >= 0 && J + 1 < qh && (f = (1 - fx) * fy) && Q[e + 3]){ d[o] += Q[e] * f; d[o + 1] += Q[e + 1] * f; d[o + 2] += Q[e + 2] * f; d[o + 3] += Q[e + 3] * f; } if (I + 1 < qw && J + 1 < qh && (f = fx * fy) && Q[e + 7]){ d[o] += Q[e + 4] * f; d[o + 1] += Q[e + 5] * f; d[o + 2] += Q[e + 6] * f; d[o + 3] += Q[e + 7] * f; } } }
  return {x:X, y:Y, w:ow, h:oh, d};
}
const mask = q => { const d = new Float32Array(q.w * q.h); for (let i = 0; i < d.length; i++) d[i] = q.d[i * 4 + 3] / 255; return {x:q.x, y:q.y, w:q.w, h:q.h, d}; };
const lay = (px, q, a = 1) => { for (let j = Math.max(0, -q.y); j < q.h && q.y + j < H; j++) for (let i = Math.max(0, -q.x); i < q.w && q.x + i < W; i++){ const s = (j * q.w + i) * 4, v = q.d[s + 3]; if (v <= .5) continue; const o = ((q.y + j) * W + q.x + i) * 3, r = 1 - v * a / 255; px[o] = q.d[s] * a + px[o] * r; px[o + 1] = q.d[s + 1] * a + px[o + 1] * r; px[o + 2] = q.d[s + 2] * a + px[o + 2] * r; } };
/* everything that stands in front: its shadow, then the thing */
function stand(px, p, x, y, w, deg, o = {}){ const q = lie(p, x, y, w, deg); soft(px, mask(q), o.dx || 0, o.dy === undefined ? 20 : o.dy, o.sr || 22, DEEP, o.sa || .5); lay(px, q); return q; }

/* ---------- the letters on a shirt, cut with straight edges like twill (word() in art.js) ---------- */
const plain = s => String(s === null || s === undefined ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[æÆ]/g, "AE").replace(/[œŒ]/g, "OE").replace(/[øØ]/g, "O").replace(/[đĐðÐ]/g, "D").replace(/[łŁ]/g, "L").replace(/ı/g, "i").replace(/[’‘`´]/g, "'"), flat = s => plain(s).toUpperCase();
function twill(t, x, y, h, w, bend, gap = 11){
  const s = flat(t), rings = []; let at = 0; for (let i = 0; i < s.length; i++){ const g = BLOCK[s[i]]; if (!g){ at += s[i] === " " ? 26 : 0; continue; } if (i && /A[TVY]|[TVY]A|L[TVY]|LA|RT|FA|PA/.test(s[i - 1] + s[i])) at -= 9; let wide = 0; for (const r of g.split("M")){ const p = r.split(" ").map(Number); for (let j = 0; j < p.length; j += 2){ wide = Math.max(wide, p[j]); p[j] += at; } rings.push(p); } at += wide + gap; }
  const L = at - gap, k = h / 100, kx = Math.min(k, w / L); for (const p of rings) for (let j = 0; j < p.length; j += 2){ let a = x + (p[j] - L / 2) * kx, b = y + p[j + 1] * k; if (bend) [a, b] = bend(a, b); p[j] = a; p[j + 1] = b; } return rings;
}
const big = (rings, k) => rings.map(r => r.map(v => v * k)), stamp = (to, w, h, m, a = 1) => { for (let j = Math.max(0, -m.y); j < m.h && m.y + j < h; j++) for (let i = Math.max(0, -m.x); i < m.w && m.x + i < w; i++){ const v = m.d[j * m.w + i] * a, o = (m.y + j) * w + m.x + i; if (v > to[o]) to[o] = v; } };
const darkOf = c => c[0] > 200 && c[1] > 120 && c[2] < 110 ? [143, 67, 0] : Math.min(...c) > 170 ? [47, 60, 112] : mix(c, NIGHT, .86);      /* the shade that belongs to a color (tone() in art.js) */
const near = (m, u, v, c) => { const x = clamp(u, 0, m.w - 1.001), y = clamp(v, 0, m.h - 1.001), i = x | 0, j = y | 0, fx = x - i, fy = y - j, o = (j * m.w + i) * m.c + c, r = m.w * m.c, d = m.d; return (d[o] * (1 - fx) + d[o + m.c] * fx) * (1 - fy) + (d[o + r] * (1 - fx) + d[o + r + m.c] * fx) * fy; };

/* the back of a shirt, 600 wide: his name, his number, the colors and the cut of the club */
export function shirt(c, num, name){
  const k = c.lg === "nba" ? "t" : "p", R = map(k + "-" + c.cut) || map(k === "t" ? "t-classic" : "p-band"), A = map(k + "-all"), S = map(k), w = 600, h = 534, d = new Float32Array(w * h * 4), Z = 3, tank = k === "t";
  const no = flat(num).replace(/[^0-9]/g, "").slice(0, 2), nm = flat(name).replace(/[^A-Z0-9.'\- ]/g, "").slice(0, 22), yoke = tank && c.cut === "yoke" && apart(c.n, c.c2) < .3;
  const N = no ? big(tank ? twill(no, 100, 59, 80, 96, null, 9) : twill(no, 100, 57, 84, 100, null, 9), Z) : [], T = nm ? big(tank ? twill(nm, 100, 36, 14.5, 76, (x, y) => [x, y + 4.5 * ((x - 100) / 44) ** 2 - 2]) : twill(nm, 100, 34.5, 14.5, 108, (x, y) => [x, y + 2.6 * ((x - 100) / 52) ** 2 - 1]), Z) : [];
  const print = new Float32Array(w * h), edge = new Float32Array(w * h), drop = new Float32Array(w * h), letters = new Float32Array(w * h); if (N.length){ const m = cover(N), e = c.o ? fat(N, 3.1 * Z) : m; stamp(print, w, h, m); stamp(edge, w, h, e); stamp(drop, w, h, {...e, x:e.x + 3, y:e.y + 8}); } if (T.length){ const m = cover(T); stamp(letters, w, h, m); const e = fat(T, 1.3 * Z); stamp(drop, w, h, {...e, x:e.x + 2, y:e.y + 3}, .8); if (!yoke && lum(c.n) - lum(c.c1) < .45) stamp(edge, w, h, e); }
  const dark = darkOf(c.c1), inner = mix(c.c1, NIGHT, .66), pale = lum(c.c2) - lum(c.c1) > .2 && /^(panel|blade|curve|yoke|side)$/.test(c.cut) ? .74 : 1, line = c.o || mix(c.c1, NIGHT, .62), ink = yoke ? c.c1 : c.n, dot = tank ? .16 : .13;
  for (let j = 0, i = 0; j < h; j++) for (let x = 0; x < w; x++, i++){ const a = A.d[i]; if (!a) continue; const s = i * 3, r2 = R.d[s] / 255, r3 = R.d[s + 1] / 255, r4 = R.d[s + 2] / 255, r1 = Math.max(0, a / 255 - r2 - r3 - r4), u = (x + .5) / 1.5 - .5, v = (j + .5) / 1.5 - .5; let t = near(S, u, v, 0) / 255, l = near(S, u, v, 1) / 255; const al = a / 255; let f = Math.max(0, al - t - l); if (pale < 1){ t += f * (1 - pale); f *= pale; } if ((x % 9 < 3 && j % 9 < 2) || ((x + 4) % 9 < 3 && (j + 4) % 9 < 2)){ t *= 1 - dot; f += t * dot; }      /* the net of the cloth */
    const D = drop[i] * .36, E = edge[i], P = Math.max(print[i], letters[i]), q = P > 0 && letters[i] >= print[i] ? ink : c.n, o = i * 4, wash = Math.max(E, P), t2 = t + (1 - wash) * 0 + wash * f * .62, f2 = f * (1 - wash * .62), l2 = l * (1 - wash * .45), t3 = t2 + wash * l * .45;
    for (let z = 0; z < 3; z++){ let b = al > 0 ? (c.c1[z] * r1 + c.c2[z] * r2 + c.c3[z] * r3 + inner[z] * r4) / al : 0; b += (NIGHT[z] - b) * D; b += (line[z] - b) * E; b += (q[z] - b) * P; d[o + z] = b * t3 + dark[z] * f2 + 255 * l2; } d[o + 3] = a; }
  return {w, h, d};
}
/* a helmet, facing right, or left with flip. The letters are never the wrong way round */
export function helmet(c, flip){
  const R = map(c.s1 === "tiger" ? "h-tiger" : c.s1 ? "h-stripe" : "h-plain"), S = map("h"), B = map("bars"), w = 642, h = 480, d = new Float32Array(w * h * 4), Z = 3, tiger = c.s1 === "tiger", s1 = tiger ? [20, 20, 22] : c.s1 || c.h, s2 = c.s2 || s1, dark = darkOf(c.h), k = c.k || "E", x0 = flip ? 134 : 80, side = flip ? -1 : 1, pale = lum(c.h) > .5, H_ = k.length > 2 ? 38 : 45;
  const T = big(twill(k, x0, 80 - H_ / 2, H_, 82, (a, b) => { const u = (a - x0) / 50, v = b - 80; return [x0 + (a - x0) * (1 - .05 * u * u), 80 + v * (1 - .12 * u * u) - side * (a - x0) * .1 + 2.5 * u * u]; }, 10), Z), same = (a, b) => a && b && a.join() === b.join(), ink = pale ? c.c1 : same(c.n, c.h) || same(c.n, c.c1) ? c.c2 : [255, 255, 255], line = pale ? [255, 255, 255] : mix(c.h, NIGHT, .7), m = cover(T), e = fat(T, 3.5 * Z), P = new Float32Array(w * h), E = new Float32Array(w * h), D = new Float32Array(w * h); stamp(P, w, h, m); stamp(E, w, h, e); stamp(D, w, h, {...e, x:e.x + 3, y:e.y + 7}, .36);
  for (let j = 0, i = 0; j < h; j++) for (let x = 0; x < w; x++, i++){ const X = flip ? w - 1 - x : x, g = j * w + X, r = g * 4, u = (X + .5) / 1.2 - .5, v = (j + .5) / 1.2 - .5, t = near(S, u, v, 0) / 255, a2 = R.d[r] / 255, a3 = R.d[r + 1] / 255, al = R.d[r + 3] / 255, a1 = Math.max(0, al - a2 - a3), b = g * 3, bw = B.d[b] / 255, bk = B.d[b + 1], ba = B.d[b + 2] / 255, o = i * 4, A = Math.max(al, near(S, u, v, 4) / 255); if (!A && !ba && !E[i]) continue;
    const f = Math.max(0, al - t - (near(S, u, v, 1) / 255) * al); for (let z = 0; z < 3; z++){ let q = (al ? (c.h[z] * a1 + s1[z] * a2 + s2[z] * a3) / al : 0) * t + dark[z] * f + near(S, u, v, 1 + z); q = q * (1 - ba) + (typeof c.m === "string" ? 255 : c.m[z]) * bw + bk; q += (NIGHT[z] - q) * D[i] * A; q += (line[z] - q) * E[i]; q += (ink[z] - q) * P[i]; d[o + z] = q; } d[o + 3] = 255 * Math.max(E[i], P[i], 1 - (1 - A) * (1 - ba)); }
  return {w, h, d};
}
/* a ball in the colors of the club */
export function ball(c, flip){
  const R = map("b-ball"), S = map("b"), w = 642, h = 480, d = new Float32Array(w * h * 4), Z = 3, k = c.k || "E", T = big(twill(k, 107, k.length > 3 ? 62 : 57, k.length > 3 ? 36 : 46, 112, (x, y) => { const u = (x - 107) / 75, v = (y - 80) / 75, q = 1.14 - .3 * (u * u + v * v); return [107 + (x - 107) * q, 80 + (y - 80) * q]; }, 10), Z), m = cover(T), e = fat(T, 4.5 * Z), P = new Float32Array(w * h), E = new Float32Array(w * h), line = lum(c.n) > .5 ? mix(c.c1, NIGHT, .72) : [255, 255, 255], seam = [8, 9, 28]; stamp(P, w, h, m); stamp(E, w, h, e);
  for (let j = 0, i = 0; j < h; j++) for (let x = 0; x < w; x++, i++){ const X = flip ? w - 1 - x : x, r = (j * w + X) * 4, u = (x + .5) / 1.5 - .5, v = (j + .5) / 1.5 - .5, al = R.d[r + 3] / 255; if (!al) continue; const a2 = R.d[r] / 255, a3 = R.d[r + 1] / 255, a4 = R.d[r + 2] / 255, a1 = Math.max(0, al - a2 - a3 - a4), t = near(S, u, v, 0) / 255 / Math.max(al, .01), o = i * 4, peb = (x % 12 < 5 && j % 12 < 5) || ((x + 6) % 12 < 5 && (j + 6) % 12 < 5) ? .88 : 1;
    for (let z = 0; z < 3; z++){ let q = (c.c1[z] * a1 + c.c2[z] * a2 + seam[z] * a3 + 255 * a4) / al * peb; q += (line[z] - q) * E[i]; q += (c.n[z] - q) * P[i]; d[o + z] = Math.min(255, q * Math.min(1, t) * al + near(S, u, v, 1 + z) * al); } d[o + 3] = 255 * al; }
  return {w, h, d};
}
const sign = (c, flip) => c.lg === "nba" ? ball(c, flip) : helmet(c, flip);

/* ---------- the words: the serif of the site, written the way it is said, in one flat color. No outline, nothing leans ---------- */
const INKS = {white:[246, 239, 221], gold:[221, 187, 124], red:[226, 106, 80], green:[139, 219, 177], sage:[200, 214, 202], ink:[18, 41, 31]};
const cut = {}, glyph = (f, c) => { const id = f + c; if (cut[id]) return cut[id]; const s = FONT[f].path[c]; return cut[id] = !s ? [] : s.split("M").map(r => { const p = r.split(" ").map(q => { const on = q.includes(","), [x, y] = q.split(on ? "," : ";").map(Number); return [x, -y, on]; }), full = []; p.forEach((a, i) => { full.push(a); const b = p[(i + 1) % p.length]; if (!a[2] && !b[2]) full.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true]); }); while (!full[0][2]) full.push(full.shift()); const out = []; for (let i = 0; i < full.length; i++){ const a = full[i], b = full[(i + 1) % full.length]; out.push(a[0], a[1]); if (!b[2]){ const e = full[(i + 2) % full.length]; for (let n = 1; n < 6; n++){ const t = n / 6, u = 1 - t; out.push(u * u * a[0] + 2 * u * t * b[0] + t * t * e[0], u * u * a[1] + 2 * u * t * b[1] + t * t * e[1]); } i++; } } return out; }); };
const GAP = {loud:-28, num:-12}, wide = (t, f = "loud") => { let s = 0; for (let i = 0; i < t.length; i++) s += (FONT[f].adv[t[i]] || 0) + (FONT[f].kern[t.slice(i, i + 2)] || 0) + (i ? GAP[f] : 0); return s / 1000; };
const word = (t, f, size, x, y) => { const k = size / 1000, out = Object.assign([], {font:true}); let at = 0; for (let i = 0; i < t.length; i++){ for (const r of glyph(f, t[i])){ const q = new Array(r.length); for (let j = 0; j < r.length; j += 2){ q[j] = x + (at + r[j]) * k; q[j + 1] = y + r[j + 1] * k; } out.push(q); } at += (FONT[f].adv[t[i]] || 0) + (FONT[f].kern[t.slice(i, i + 2)] || 0) + GAP[f]; } return out; };
const CAP = FONT.loud.cap / 1000, ncap = FONT.num.cap / 1000, high = f => f === "num" ? ncap : CAP;
const say = s => plain(s).replace(/[^A-Za-z0-9.,'!?\-+/:&%# ]/g, " ").replace(/\s+/g, " ").trim(), big1 = s => { const t = say(s); return t.charAt(0).toUpperCase() + t.slice(1); };
/* one line of words. x is its left end, or the middle or the right end with at: "m" or "r", y its base line. The shadow is only there to keep it apart from a picture */
const note = (px, t, x, y, size, ink = INKS.white, o = {}) => { const f = o.f || "num", w = wide(t, f) * size, X = o.at === "m" ? x - w / 2 : o.at === "r" ? x - w : x, m = cover(word(t, f, size, X, y)); if (o.shade) soft(px, m, 0, 3, 14, DEEP, .5); fill(px, m, ink); return w; };
const fit = (t, size, room, f = "loud") => t ? Math.min(size, room / wide(t, f)) : size;
/* a few big words, one under the other, their left ends on one line, in the middle between y0 and y1. L: [{t, s: at most this big, ink, f, more: [[words, ink], ...] on the same line}] */
function stack(px, L, o = {}){
  const x = o.x || 56, room = o.room || 500, list = L.filter(l => l && l.t).map(l => { const f = l.f || "loud", all = l.t + (l.more || []).map(m => m[0]).join(""); return {...l, f, s:fit(all, l.s, room, f)}; }), low = l => /[gjpqyQ,]/.test(l.t + (l.more || []).map(m => m[0]).join("")), gap = (a, b) => a ? Math.max(20, a.s * (low(a) ? .34 : .2) + (b.f === "num" ? 6 : b.s * .1)) : 0;
  const tall = list.reduce((h, l, i) => h + gap(list[i - 1], l) + high(l.f) * l.s, 0); let y = o.y0 + Math.max(0, (o.y1 - o.y0 - tall) / 2); list.forEach((l, i) => { y += gap(list[i - 1], l) + high(l.f) * l.s; let X = x; for (const [t, ink] of [[l.t, l.ink], ...(l.more || [])]){ const lead = t.length - t.trimStart().length; note(px, t.trimStart(), X + (lead ? wide(" ", l.f) * l.s : 0), y, l.s, INKS[ink || "white"], {f:l.f, shade:o.shade}); X += (wide(t, l.f) + GAP[l.f] / 1000) * l.s; } }); return y;
}
/* a small label, a pill of brass, cream or clay */
function pill(px, t, x, y, size, o = {}){ const w = wide(t, "num") * size, h = size * 1.7, p = size * .72, X = (o.at === "m" ? x - w / 2 - p : x), m = cover(slab(X, y, w + 2 * p, h, h / 2)); soft(px, m, 0, 8, 14, DEEP, .45); fill(px, m, o.c || INKS.gold); note(px, t, X + p, y + h / 2 + ncap * size / 2, size, o.ink || INKS.ink); return w + 2 * p; }
/* our name, in the corner of every picture */
function brand(px, x = 56, y = 78, s = 46){ const w = note(px, "Exile", x, y, s, INKS.white, {f:"loud"}); note(px, ".", x + w + GAP.loud / 1000 * s, y, s, INKS.red, {f:"loud"}); }
/* a tap plays it */
function playButton(px, x, y, r){ const m = cover(disc(x, y, r)); soft(px, m, 0, 8, 16, DEEP, .5); fill(px, m, INKS.white); fill(px, fat([[x - r * .22, y - r * .36, x + r * .42, y, x - r * .22, y + r * .36]], r * .08), INKS.ink); }
/* a panel of dark felt with a hairline */
const panel = (px, x, y, w, h, r = 20, hot = false) => { const R = slab(x, y, w, h, r), m = cover(R); soft(px, m, 0, 12, 22, DEEP, .5); fill(px, m, hot ? down([150, 62, 46], [112, 42, 32], y, h) : down([24, 50, 39], [15, 33, 25], y, h)); for (const [a, b, c, d] of [[x + r, y, w - 2 * r, 1.6]]) fill(px, cover(slab(a, b, c, d, .8)), INKS.white, .22); };
/* the clock and the score of a TV picture. men: [{c, score, on}, ...], clock: "1:37 4th" in two rows, or one word */
function bug(px, x, y, w, men, clock, o = {}){
  const h = o.h || 104; panel(px, x, y, w, h, 20); const rows = clock.split(" ").length === 2 ? clock.split(" ") : clock ? [clock] : [], cs = rows.length > 1 ? h * .36 : h * .36, cw = rows.length ? clamp(Math.max(...rows.map(t => wide(t, "num"))) * cs + h * .5, h * 1.1, w * .34) : 0, each = (w - cw) / men.length;
  if (rows.length){ fill(px, cover(slab(x + w - cw, y + h * .2, 1.6, h * .6, .8)), INKS.white, .25); rows.forEach((t, i) => { const z = Math.min(cs, (cw - h * .24) / wide(t, "num")), Y = y + h / 2 + (rows.length > 1 ? (i ? h * .34 : -h * .07) : ncap * z / 2); note(px, t, x + w - cw / 2, Y, z, o.hot ? INKS.red : i ? INKS.sage : INKS.white, {at:"m"}); }); }
  const long = Math.max(...men.map(q => wide(String(q.score)))), hw = h * (long > 1.2 ? .78 : .9), gap = h * .13, z = Math.min(h * .72, (each - hw - gap - h * .16) / long); men.forEach((q, i) => { const S = String(q.score), sw = wide(S) * z, X = x + i * each + (each - hw - gap - sw) / 2 + (i ? 0 : h * .04); lay(px, lie(sign(q.c, false), X + hw / 2, y + h / 2 - 1, hw)); note(px, S, X + hw + gap, y + h / 2 + CAP * z / 2, z, q.on ? INKS.gold : INKS.white, {f:"loud"}); });
}
/* a shirt on the picture: its shadow, then the shirt */
function wear(px, c, num, name, x, y, w, deg, o = {}){ const k = w / 200, E = cover(turn([EDGE[c.lg === "nba" ? "t" : "p"].map((v, i) => (v - (i & 1 ? 89 : 100)) * k + (i & 1 ? y : x))], deg, x, y)); soft(px, E, o.dx || 0, o.dy === undefined ? 20 : o.dy, o.sr || 26, DEEP, o.sa || .55); lay(px, lie(shirt(c, num, name), x, y, w, deg)); }
const done = px => { let o = null; const b = Uint8ClampedArray.from(px); for (const q of [88, 82, 74, 62]){ o = jpeg(b, W, H, q); if (o.length < 192e3) break; } return o; }, blank = () => new Float32Array(W * H * 3), WHITE = [255, 255, 255];
const last = n => { const x = String(n || "").trim().replace(/\s+(Jr\.?|Sr\.?|I{2,3}|IV|V)$/i, ""), i = x.indexOf(" "); return i < 0 ? x : x.slice(i + 1); };
/* a sticker of one of our games */
function sticker(k){ const id = "st-" + k; if (kept.has(id)) return kept.get(id); const p = Object.hasOwn(STICK, k) ? STICK[k] : null; if (!p) return null; const [w, h, pal, z] = p, P = Buffer.from(pal, "base64"), I = zlib.brotliDecompressSync(Buffer.from(z, "base64")), d = new Float32Array(w * h * 4); for (let i = 0; i < w * h; i++){ const o = I[i] * 4, a = P[o + 3]; for (let q = 0; q < 3; q++) d[i * 4 + q] = P[o + q] * a / 255; d[i * 4 + 3] = a; } const r = {w, h, d}; kept.set(id, r); return r; }
/* "vs" on a coin of brass */
const versus = (px, x, y, r) => { const m = cover(disc(x, y, r)); soft(px, m, 0, 10, 18, DEEP, .5); fill(px, m, INKS.gold); fill(px, fat([disc(x, y, r * .84)[0]], 1.2), INKS.ink, .28); fill(px, cover(disc(x, y, r * .84 - 1)), INKS.gold); note(px, "vs", x, y + r * .22, r * .98, INKS.ink, {at:"m", f:"loud"}); };

/* ---------- 1. a play: how far, and his shirt on the field at night ---------- */
export function play(o){
  const c = club(o.t, o.lg), L = wall(c), px = scene(o.lg === "nba" ? "court" : "field", L); aside(px); light(px, 880, 250, 420, 360, INKS.white, .1);
  wear(px, c, o.num, last(o.who) || c.nick, 880, 330, 590, 4); if (o.tag) pill(px, big1(o.tag), 880, 548, 32, {at:"m"}); playButton(px, 1112, 104, 44);
  stack(px, [{t:big1(o.big), s:o.unit && /^\d/.test(o.big) ? 300 : 190, ink:"gold"}, {t:say(o.unit), s:112}], {y0:112, y1:o.men ? 456 : 596, room:o.men ? 500 : 510, shade:true});
  if (o.men) bug(px, 56, 484, 500, o.men.map(m => ({c:club(m.t, o.lg), score:m.score, on:m.on})), say(o.clock), {h:96, hot:o.hot}); brand(px); return done(px);
}
/* ---------- 2. a player: his shirt, the next number on him, his last ten games. Green went over ---------- */
export function player(o){
  const c = club(o.t, o.lg), L = wall(c), px = blank(); ground(px, L); wear(px, c, o.num, last(o.name) || c.nick, 890, 332, 580, 4); const v = (o.vals || []).slice(-10), n = v.length;
  stack(px, [{t:big1(o.big), s:n ? 176 : 190, ink:"gold"}, {t:say(o.unit), s:n ? 62 : 84, f:n ? "num" : "loud"}], {y0:104, y1:n ? 318 : 590, room:510});
  if (n){ const x = 56, y = 344, w = 520, h = 234, base = y + h - 22, tall = h - 92, most = Math.max(o.line * 1.25, ...v, .1), step = (w - 48) / n, bw = Math.min(58, step * .74), ly = base - tall * o.line / most; panel(px, x, y, w, h, 22); if (o.label) note(px, say(o.label), x + 26, y + 46, 32, o.good ? INKS.green : INKS.sage);
    v.forEach((q, i) => { const up = q > o.line, H_ = Math.max(10, tall * q / most), X = x + 24 + step * i + (step - bw) / 2; fill(px, cover(slab(X, base - H_, bw, H_, Math.min(9, H_ / 2))), up ? [122, 199, 158] : [92, 116, 104]); }); for (let a = x + 20; a < x + w - 24; a += 26) fill(px, cover(slab(a, ly - 2, 15, 4, 2)), INKS.white); }
  brand(px); return done(px);
}
/* ---------- 2b. his night: the number, and every shot he took from where he took it. Gold is a three. In football there are no spots, so it is the picture of a play ---------- */
const thread = pts => [pts.concat(Array.from({length:pts.length / 2}, (_, i) => pts.slice(pts.length - 2 * i - 2, pts.length - 2 * i)).flat())];      /* a line that is not closed: there and back again */
export function night(o){
  if (!o.shots) return play(o); const c = club(o.t, o.lg), L = wall(c), px = blank(); ground(px, L); wear(px, c, o.num, last(o.name) || c.nick, 890, 332, 580, 4);
  const x = 56, y = 330, w = 520, h = 254, X = x + w / 2, kx = 9, spot = (a, b) => { const f = .84 + clamp(b, -5, 30) * .011; return [X + clamp(a, -25, 25) * kx * f, y + 58 + clamp(b, -5, 27) * 6 * f]; }, way = l => l.flatMap(q => spot(...q)), line = (pts, k, ink, a) => fill(px, fat(thread(pts), k), ink, a), arc = (r, a, b, y0, n = 26) => Array.from({length:n + 1}, (_, i) => { const t = a + (b - a) * i / n; return [Math.cos(t) * r, y0 + Math.sin(t) * r]; });
  panel(px, x, y, w, h, 22); fill(px, cover([way([[-8, -5], [8, -5], [8, 13.75], [-8, 13.75]])]), INKS.white, .07);
  const A = Math.asin(8.95 / 23.75), ice = INKS.sage; for (const l of [[[-22, -5], [-22, 8.95], ...arc(23.75, Math.PI - A, A, 0), [22, 8.95], [22, -5]], [[-8, -5], [-8, 13.75], [8, 13.75], [8, -5]], arc(6, 0, Math.PI, 13.75, 14)]) line(way(l), 1.3, ice, .5);
  const [hx, hy] = spot(0, 0), top = hy - 13; for (const [a, b, v] of o.shots) if (v < 0){ const [u, z] = spot(a, b); line([u - 5, z - 5, u + 5, z + 5], 1.8, ice, .5); line([u - 5, z + 5, u + 5, z - 5], 1.8, ice, .5); }
  const made = o.shots.filter(q => q[2] > 0), gold = INKS.gold, cream = INKS.white; for (const [a, b, v] of made){ const [u, z] = spot(a, b), far = Math.hypot(a, b), my = Math.max(y - 20, (z + top) / 2 - 24 - far * 5), P_ = Array.from({length:19}, (_, i) => { const t = i / 18, e = 1 - t; return [e * e * u + 2 * e * t * (u + hx) / 2 + t * t * hx, e * e * z + 2 * e * t * my + t * t * top]; }).flat(); line(P_, v === 3 ? 2.2 : 1.6, v === 3 ? gold : cream, v === 3 ? .8 : .55); }
  for (const [a, b, v] of made){ const [u, z] = spot(a, b); fill(px, cover(disc(u, z, 8.5)), [15, 33, 25]); fill(px, cover(disc(u, z, 6.5)), v === 3 ? gold : cream); } line([hx - 32, hy - 40, hx + 32, hy - 40, hx + 32, hy - 8, hx - 32, hy - 8, hx - 32, hy - 40], 1.8, cream); line(Array.from({length:17}, (_, i) => [hx + 14 * Math.cos(i * Math.PI / 8), hy - 6 + 5 * Math.sin(i * Math.PI / 8)]).flat(), 2.2, INKS.red);
  stack(px, [{t:big1(o.big), s:170, ink:"gold"}, {t:say(o.unit), s:58, f:"num"}], {y0:100, y1:308, room:510}); if (o.tag) pill(px, big1(o.tag), 890, 552, 32, {at:"m"}); brand(px); return done(px);
}
/* ---------- 3. a game: helmet against helmet, the score and the clock, or when it starts. Close and late: the ground is oxblood ---------- */
export function game(o){
  const a = club(o.away.t, o.lg), b = club(o.home.t, o.lg), nba = o.lg === "nba", px = blank(), y = o.score ? 268 : 402, w = nba ? 400 : 470, d = 278; ground(px, o.hot ? "oxblood" : "felt");
  stand(px, sign(a, false), 600 - d, y, w, nba ? 0 : -2, {sr:26, dy:22, sa:.5}); stand(px, sign(b, true), 600 + d, y, w, nba ? 0 : 2, {sr:26, dy:22, sa:.5});
  if (o.score){ const s = 190, win = o.away.score > o.home.score ? 0 : o.away.score < o.home.score ? 1 : -1, z = [o.away, o.home].map(q => String(q.score)), fs = Math.min(...z.map(t => fit(t, s, 330))); z.forEach((t, i) => note(px, t, i ? 600 + d : 600 - d, 588, fs, win === i ? INKS.gold : INKS.white, {at:"m", f:"loud"})); const t = say(o.clock), two = t.split(" ").length === 2 && /\d:|\d\.|^end|^ot/i.test(t); clockBox(px, two ? t.split(" ") : [t], 600, 530, o.hot); }
  else { const t = say(o.when[0]), u = say(o.when[1]); stack(px, [{t, s:122, more:u ? [[" " + u, "gold"]] : []}], {y0:112, y1:206, room:1088}); versus(px, 600, 410, 62); }
  brand(px); return done(px);
}
function clockBox(px, rows, cx, cy, hot){ const s = rows.length > 1 ? [66, 40] : [56], w = Math.max(196, ...rows.map((t, i) => wide(t, "num") * s[i] + 64)), h = rows.length > 1 ? 138 : 92, y = cy - h / 2; if (hot){ const m = cover(slab(cx - w / 2, y, w, h, 22)); soft(px, m, 0, 12, 22, DEEP, .5); fill(px, m, INKS.white); } else panel(px, cx - w / 2, y, w, h, 22); rows.forEach((t, i) => note(px, t, cx, rows.length > 1 ? (i ? y + h - 24 : y + 22 + ncap * s[0]) : cy + ncap * s[0] / 2, s[i], hot ? i ? [140, 58, 44] : INKS.ink : i ? INKS.sage : INKS.white, {at:"m"})); }
/* ---------- 4. a club: its helmet, its record, its place ---------- */
export function team(o){
  const c = club(o.t, o.lg), px = blank(), nba = o.lg === "nba"; ground(px, wall(c)); stand(px, sign(c, false), 876, 326, nba ? 640 : 600, nba ? 0 : -4, {sr:30, dy:24, sa:.5});
  stack(px, [{t:say(c.nick), s:140}, {t:say(o.rec), s:140, ink:"gold"}, {t:big1(o.place || ""), s:40, f:"num"}], {y0:112, y1:590, room:470}); brand(px); return done(px);
}
/* ---------- 5. a fight: two shirts and the question ---------- */
export function fight(o){
  const [m, n] = o.men, a = club(m.t, o.lg), b = club(n.t, o.lg), px = blank(); ground(px, "bottle"); wear(px, a, m.num, last(m.name), 322, 440, 440, -4); wear(px, b, n.num, last(n.name), 878, 440, 440, 4); versus(px, 600, 424, 70);
  stack(px, [{t:"Who", s:138, more:[[" you got?", "gold"]]}], {y0:104, y1:204, room:1088}); brand(px); return done(px);
}
/* ---------- 6. a dare: the sticker of the game, the number, beat it ---------- */
export function dare(o){
  const p = sticker(o.k), q = STICK[o.k], px = blank(); ground(px, mix(rgb(q[4]), rgb(q[5]), .45)); const w = Math.min(560, 520 * p.w / p.h); stand(px, p, 884, 322, w, 0, {sr:26, dy:22, sa:.45});
  const N = say(o.big), U = say(o.unit); stack(px, [{t:N, s:U ? 236 : 210, ink:"gold"}, {t:U, s:76}, {t:"Beat it.", s:124}], {y0:108, y1:o.name ? 540 : 590, room:490}); if (o.name) note(px, say(o.name), 58, 586, 32, INKS.sage); brand(px); return done(px);
}
/* ---------- 7. one robbery: whose shirt (or the helmet, the ball of a club), what it was, what it had to be, and the question to the whole chat ---------- */
export function robbed(o){
  const c = club(o.t, o.lg), px = blank(); ground(px, "night"); /* the tape goes out before it gets to the words */ const out = m => { for (let j = 0, i = 0; j < m.h; j++) for (let x = 0; x < m.w; x++, i++) m.d[i] *= clamp((m.x + x - 500) / 110, 0, 1); return m; }, tape = (x, y, r) => { const m = out(cover(turn(slab(x - 520, y - 25, 1040, 50, 2), r, x, y))); soft(px, m, 0, 8, 12, DEEP, .5); fill(px, m, [226, 190, 116]); let X = x - 430; for (let i = 0; i < 4; i++){ const t = "Do not cross"; fill(px, out(cover(turn(word(t, "num", 30, X, y + 11), r, x, y))), [52, 38, 14]); X += wide(t, "num") * 30 + 66; } };
  tape(930, 148, 8); if (o.team) stand(px, sign(c, false), 884, 326, o.lg === "nba" ? 560 : 520, -4, {sr:30, dy:24, sa:.55}); else wear(px, c, o.num, last(o.name || "") || c.nick, 884, 326, 530, 4); tape(860, 500, -6);
  stack(px, [{t:big1(o.big), s:200, ink:"gold"}, {t:say(o.unit), s:60, f:"num"}, {t:"Robbed?", s:132, ink:"red"}], {y0:112, y1:590, room:470}); brand(px); return done(px);
}
/* a real parlay on the pier, by night: every leg a post with the shirt and the line on it, whoever put it in stands on top, and somebody saws already.
   o: {legs:[{lg, k, t, o, no, cap, unit}], who:{c, hat, f, x}} */
export function slip(o){
  const px = blank(), n = o.legs.length, gap = 1120 / n, T = Math.min(160, gap - 14), X = i => 40 + (i + .5) * gap, TOP = 226, SEA = 552;
  for (let y = 0, q = 0; y < H; y++){ const c = mix([22, 38, 46], [82, 108, 121], clamp(y / SEA, 0, 1) ** 1.4); for (let x = 0; x < W; x++, q += 3){ px[q] = c[0]; px[q + 1] = c[1]; px[q + 2] = c[2]; } }
  [[318, 34, 2.2], [452, 62, 2.5], [604, 40, 2.2], [742, 84, 2.2], [812, 30, 2.5], [906, 58, 2.2], [1172, 212, 2.5], [1160, 40, 2.2], [980, 26, 2.5]].forEach(([x, y, r]) => fill(px, cover(disc(x, y, r)), INKS.white, .6)); light(px, 1062, 112, 230, 210, INKS.white, .22); fill(px, cover(disc(1062, 112, 78)), down([246, 239, 221], [226, 209, 170], 34, 156));
  /* the posts, then the boards they carry, then the deck */
  o.legs.forEach((l, i) => { const x = X(i), w = Math.min(46, T * .3); fill(px, cover(slab(x - w / 2, TOP + 20, w, 400, 4)), down([146, 109, 70], [104, 74, 45], TOP, 400)); fill(px, cover(slab(x - w / 2, TOP + 20, w * .3, 400, 3)), [176, 138, 94], .7); for (let y = TOP + 74; y < SEA; y += 30) fill(px, cover(slab(x - w / 2, y, w, 3, 1)), [74, 51, 29], .6); });
  const D = slab(24, TOP, 1152, 36, 8), dm = cover(D); soft(px, dm, 0, 12, 16, DEEP, .5); fill(px, dm, down([176, 138, 94], [138, 101, 65], TOP, 36)); fill(px, cover(slab(28, TOP, 1144, 5, 2)), [214, 182, 138], .9); for (let x = 86; x < 1150; x += 62) fill(px, cover(slab(x, TOP + 5, 3, 31, 1)), [74, 51, 29], .55);
  o.legs.forEach((l, i) => {
    const x = X(i), y = TOP + 58 + (160 - T) * .62, c = club(l.t || l.o.split("@")[1], l.lg), a = l.k === "o" ? club(l.o.split("@")[0], l.lg) : null, B = cover(slab(x - T / 2, y, T, T, T * .13)), L = wall(c); soft(px, B, 0, 10, 14, DEEP, .55); fill(px, B, down(mix(L, WHITE, .14), mix(L, FELT, .5), y, T));
    const tank = l.lg === "nba", z = T * (l.k === "p" ? tank ? 1.12 : .96 : a ? .62 : .88), Y = y + T * (l.k === "p" ? tank ? .53 : .46 : .42); if (l.k === "p") wear(px, c, l.no, "", x, Y, z, 0, {sr:10, dy:5, sa:.45}); else if (a){ stand(px, sign(a, false), x - T * .17, y + T * .3, z, 0, {sr:8, dy:4, sa:.45}); stand(px, sign(c, false), x + T * .17, y + T * .56, z, 0, {sr:8, dy:4, sa:.45}); } else stand(px, sign(c, false), x, Y, z, 0, {sr:10, dy:5, sa:.45});
    /* the line: big the number, small what is counted */
    const s = say(l.cap.replace("\u2212", "-")).replace(/^[A-Z]{3,}$/, t => t[0] + t.slice(1).toLowerCase()), u = say(l.unit || "").toLowerCase(), h = T * .34, room = T * .98, S = Math.min(h * .9, room / (wide(s, "num") + (u ? .16 + wide(u, "num") * .56 : 0) + .5)), q = u ? S * .56 : 0, w = wide(s, "num") * S + (u ? S * .16 + wide(u, "num") * q : 0), P = cover(slab(x - w / 2 - S * .34, y + T - h * .5, w + S * .68, h, h * .5)), b = y + T + ncap * S / 2; soft(px, P, 0, 6, 9, DEEP, .5); fill(px, P, INKS.white); note(px, s, x - w / 2, b, S, INKS.ink); if (u) note(px, u, x - w / 2 + wide(s, "num") * S + S * .16, b, q, [84, 104, 92]);
  });
  /* he stands there, under the moon */
  const k = .84, G = guy({c:"cob", ...o.who}, "smug", "cheer"); stand(px, G, 1062, TOP + 1 - 85 * k, 276 * k, 0, {sr:10, dy:6, sa:.4});
  /* the sea, and a friend with a saw */
  const wave = (y, a, l, s) => [[...Array.from({length:101}, (_, i) => [i * 12, y + a * Math.sin(i * 12 / l * 6.2832 + s)]).flat(), W, H, 0, H]];
  fill(px, cover(wave(SEA, 6, 230, 0)), [58, 100, 112], .95); fill(px, cover(wave(SEA + 24, 6, 270, 4)), [50, 90, 102], .95); const f = X(n > 3 ? 1 : 0), z = clamp(gap / 210, .66, 1) * 1.08, bx = f + 60 * z, by = SEA + 32, at = p => [p.map((v, i) => i & 1 ? by + (v - 4) * z : bx + (v - 50) * z)];
  stand(px, guy({c:"sky", hat:"back", f:"hot", x:""}, "smug", "hips"), bx + 8 * z, by - 34 * z, 150 * z, 0, {sr:6, dy:4, sa:.35});
  const blade = at([-34, -28, 22, -20, 22, -6, 17, 0, 12, -7, 7, -1, 2, -9, -3, -3, -8, -10, -13, -4, -18, -12, -23, -6, -28, -14, -34, -16]); fill(px, fat(blade, 2.5), INKS.ink); fill(px, cover(blade), [232, 226, 210]); const grip = at([18, -24, 30, -25, 38, -18, 38, -8, 30, -2, 19, -4]); fill(px, fat(grip, 2.5), INKS.ink); fill(px, cover(grip), [212, 88, 67]);
  const hull = at([3, 4, 97, 4, 95, 13, 90, 22, 84, 27, 78, 29, 22, 29, 16, 27, 10, 22, 5, 13]); fill(px, fat(hull, 2.5), [58, 39, 22]); fill(px, cover(hull), down([176, 138, 94], [120, 87, 54], by, 26 * z)); fill(px, cover(at([6, 12, 94, 12, 93, 15, 7, 15])), [74, 51, 29], .6);
  fill(px, cover(wave(SEA + 50, 6, 250, 1.6)), down([40, 78, 89], [30, 62, 72], SEA + 42, 50));
  /* what it is about */
  stack(px, [{t:n > 1 ? "Which leg" : "Does it", s:104, more:[[n > 1 ? " breaks?" : " hold?", "gold"]]}], {y0:112, y1:190, room:840}); brand(px, 56, 72, 46); return done(px);
}
export const has = k => Object.hasOwn(STICK, k);
