/* A small painter: the few words of SVG the kit writes (folk.js), put onto a picture in plain JavaScript. There is no canvas on the server.
     paint(text, pic, {x, y, z})        pic: {w, h, c, d}, c numbers a pixel: 3 is a picture, 4 has a mask (its colors are already weakened by it). 0 0 of the drawing lies on x y, z: how big a unit is
     write(pic, "Sunday Crew", x, y, size, [r, g, b])   our serif, x is its left end and y its base line. Gives back where it ends. wide(text) says how wide it is at size 1
   It knows path (M L C Q Z), use, circle, radialGradient, a clipPath with one circle, fill, stroke, stroke-width, opacity. Lines have round ends. Words in a drawing are left out. */
import {LETTERS} from "./folk.js";
const SUB = 5, MOST = 40, hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
/* a path as rings of straight lines, in its own units. fine: how many pixels a unit will have */
function rings(d, fine = 1){
  const t = d.match(/[MLCQZ]|-?\d*\.?\d+/g) || [], out = []; let i = 0, m = "", r = null, x = 0, y = 0; const n = () => +t[i++], go = (u, v) => { r.push(u, v); x = u; y = v; };
  while (i < t.length){ if (/[A-Z]/.test(t[i])){ m = t[i++]; if (m === "Z") continue; } if (m === "M"){ r = []; out.push(r); go(n(), n()); m = "L"; } else if (m === "L") go(n(), n());
    else { const c = m === "C", a = n(), b = n(), e = n(), f = n(), u = c ? n() : e, v = c ? n() : f, X = x, Y = y, k = Math.max(3, Math.min(18, Math.ceil(Math.sqrt((Math.abs(a - X) + Math.abs(b - Y) + Math.abs(u - a) + Math.abs(v - b)) * fine) * .8))); for (let j = 1; j <= k; j++){ const q = j / k, p = 1 - q; c ? go(p * p * p * X + 3 * p * p * q * a + 3 * p * q * q * e + q * q * q * u, p * p * p * Y + 3 * p * p * q * b + 3 * p * q * q * f + q * q * q * v) : go(p * p * X + 2 * p * q * a + q * q * u, p * p * Y + 2 * p * q * b + q * q * v); } } }
  return out;
}
const round = (x, y, r) => { const n = Math.max(12, Math.min(90, Math.ceil(r * 1.6))), p = []; for (let i = 0; i < n; i++) p.push(x + r * Math.cos(i / n * 6.28319), y + r * Math.sin(i / n * 6.28319)); return p; };
/* a line as thick as w with round ends, as rings that all run the same way */
const thick = (R, w, shut) => R.flatMap(r => { const out = [round(r[0], r[1], w / 2)], n = r.length; for (let i = 2; i < n + (shut ? 2 : 0); i += 2){ const a = r[i - 2], b = r[i - 1], u = r[i % n], v = r[i % n + 1], l = Math.hypot(u - a, v - b); if (!l) continue; const x = (v - b) / l * w / 2, y = (a - u) / l * w / 2; out.push([a + x, b + y, u + x, v + y, u - x, v - y, a - x, b - y], round(u, v, w / 2)); } return out; });
let XS = new Float32Array(0), DS = new Int8Array(0), CN = new Uint8Array(0), ACC = new Float32Array(0);
/* what the rings cover gets the ink. Every row is looked at five times, along the row it is exact. ink: a color, or what gives one for a place. hole: [x, y, r], nothing outside of it */
export function fill(pic, R, ink, a = 1, x = 0, y = 0, z = 1, hole = null){
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const r of R) for (let i = 0; i < r.length; i += 2){ const u = x + r[i] * z, v = y + r[i + 1] * z; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; }
  const X0 = Math.max(0, Math.floor(x0)), X1 = Math.min(pic.w, Math.ceil(x1) + 1), Y0 = Math.max(0, Math.floor(y0)), Y1 = Math.min(pic.h, Math.ceil(y1)), w = X1 - X0, rows = (Y1 - Y0) * SUB; if (w <= 0 || rows <= 0) return;
  if (CN.length < rows){ CN = new Uint8Array(rows); XS = new Float32Array(rows * MOST); DS = new Int8Array(rows * MOST); } else CN.fill(0, 0, rows); if (ACC.length < w + 3) ACC = new Float32Array(w + 3);
  for (const r of R) for (let i = 0, n = r.length; i < n; i += 2){ const j = (i + 2) % n; let ax = x + r[i] * z, ay = (y + r[i + 1] * z - Y0) * SUB - .5, bx = x + r[j] * z, by = (y + r[j + 1] * z - Y0) * SUB - .5, s = 1; if (ay === by) continue; if (ay > by){ [ax, bx, ay, by] = [bx, ax, by, ay]; s = -1; } const k = (bx - ax) / (by - ay), e = Math.min(rows, Math.ceil(by));
    for (let q = Math.max(0, Math.ceil(ay)); q < e; q++){ const v = ax + (q - ay) * k, o = q * MOST; let m = CN[q]; if (m >= MOST) continue; while (m && XS[o + m - 1] > v){ XS[o + m] = XS[o + m - 1]; DS[o + m] = DS[o + m - 1]; m--; } XS[o + m] = v; DS[o + m] = s; CN[q]++; } }
  const {d, c} = pic, flat = Array.isArray(ink) ? ink : null, edge = (v, s) => { v = Math.max(0, Math.min(w, v - X0)); const i = v | 0, f = v - i; ACC[i] += s * (1 - f); ACC[i + 1] += s * f; };
  for (let j = Y0; j < Y1; j++){ ACC.fill(0, 0, w + 3); let any = false; for (let s = 0; s < SUB; s++){ const q = (j - Y0) * SUB + s, o = q * MOST; let wind = 0; for (let m = 0; m < CN[q]; m++){ if (!wind) edge(XS[o + m], 1); wind += DS[o + m]; if (!wind) edge(XS[o + m], -1); any = true; } } if (!any) continue;
    for (let i = 0, t = 0, o = (j * pic.w + X0) * c; i < w; i++, o += c){ t += ACC[i]; let v = t / SUB * a; if (v < .003) continue; if (v > 1) v = 1; if (hole){ const h = hole[2] + .5 - Math.hypot(X0 + i + .5 - hole[0], j + .5 - hole[1]); if (h <= 0) continue; if (h < 1) v *= h; } const q = flat || ink(X0 + i + .5, j + .5), e = 1 - v; d[o] = d[o] * e + q[0] * v; d[o + 1] = d[o + 1] * e + q[1] * v; d[o + 2] = d[o + 2] * e + q[2] * v; if (c > 3) d[o + 3] = d[o + 3] * e + 255 * v; } }
}
export function paint(text, pic, {x = 0, y = 0, z = 1} = {}){
  const SHAPE = new Map(), LAMP = new Map(), HOLE = new Map(), open = [null]; let lamp = null, hole = "", at = null; const num = (k, v = 0) => at[k] === undefined ? v : +at[k];
  const color = (c, box) => { const g = /^url\(#(.+)\)$/.exec(c); if (!g) return hex(c); const {cx, cy, r, s} = LAMP.get(g[1]), X = box[0] + cx * box[2], Y = box[1] + cy * box[2], k = 1 / (r * box[2]); const T = Array.from({length:129}, (_, i) => { const t = i / 128; let j = 1; while (j < s.length - 1 && s[j][0] < t) j++; const a = s[j - 1], b = s[j], f = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))); return a[1].map((v, n) => v + (b[1][n] - v) * f); }); return (u, v) => T[Math.min(128, Math.hypot(u - X, v - Y) * k * 128 | 0)]; };
  const draw = (R, dx = 0, dy = 0, box) => { const o = num("opacity", 1), X = x + dx * z, Y = y + dy * z, h = open[open.length - 1]; if (at.fill && at.fill !== "none") fill(pic, R, color(at.fill, box), o, X, Y, z, h); if (at.stroke) fill(pic, thick(R, num("stroke-width", 1), !!box || /Z\s*$/.test(at.d || "")), hex(at.stroke), o, X, Y, z, h); };
  for (const [, end, tag, rest] of text.matchAll(/<(\/?)([a-zA-Z]+)([^>]*?)\/?>/g)){
    if (end){ if (tag === "g") open.pop(); if (tag === "clipPath") hole = ""; continue; } at = {}; for (const [, k, v] of rest.matchAll(/([\w-]+)="([^"]*)"/g)) at[k] = v;
    if (tag === "path"){ const R = rings(at.d, z); if (at.id) SHAPE.set(at.id, R); else draw(R); } else if (tag === "use"){ const R = SHAPE.get(at.href.slice(1)); if (R) draw(R, num("x"), num("y")); }
    else if (tag === "circle"){ const X = num("cx"), Y = num("cy"), r = num("r"); if (hole) HOLE.set(hole, [x + X * z, y + Y * z, r * z]); else draw([round(0, 0, r * z).map(v => v / z)], X, Y, [x + (X - r) * z, y + (Y - r) * z, 2 * r * z]); }
    else if (tag === "radialGradient") LAMP.set(at.id, lamp = {cx:num("cx", .5), cy:num("cy", .5), r:num("r", .5), s:[]}); else if (tag === "stop") lamp.s.push([num("offset"), hex(at["stop-color"])]); else if (tag === "clipPath") hole = at.id; else if (tag === "g"){ const g = /^url\(#(.+)\)$/.exec(at["clip-path"] || ""); open.push(g ? HOLE.get(g[1]) || null : open[open.length - 1]); }
  }
}

/* ---------- the words: our serif, the way it is said, in one flat color ---------- */
const GAP = -28, cuts = {}, letter = c => { if (cuts[c]) return cuts[c]; const s = LETTERS.path[c]; return cuts[c] = !s ? [] : s.split("M").map(r => { const p = r.split(" ").map(q => { const on = q.includes(","), [x, y] = q.split(on ? "," : ";").map(Number); return [x, -y, on]; }), full = []; p.forEach((a, i) => { full.push(a); const b = p[(i + 1) % p.length]; if (!a[2] && !b[2]) full.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true]); }); while (!full[0][2]) full.push(full.shift()); const out = []; for (let i = 0; i < full.length; i++){ const a = full[i], b = full[(i + 1) % full.length]; out.push(a[0], a[1]); if (!b[2]){ const e = full[(i + 2) % full.length]; for (let n = 1; n < 6; n++){ const t = n / 6, u = 1 - t; out.push(u * u * a[0] + 2 * u * t * b[0] + t * t * e[0], u * u * a[1] + 2 * u * t * b[1] + t * t * e[1]); } i++; } } return out; }); };
const step = (t, i) => (LETTERS.adv[t[i]] || 0) + (LETTERS.kern[t.slice(i, i + 2)] || 0) + GAP;
export const CAP = LETTERS.cap / 1000, wide = t => { let s = 0; for (let i = 0; i < t.length; i++) s += step(t, i); return (s - GAP) / 1000; };
export function write(pic, t, x, y, size, ink){ const k = size / 1000; for (let i = 0; i < t.length; i++){ const R = letter(t[i]); if (R.length) fill(pic, R, ink, 1, x, y, k); x += step(t, i) * k; } return x; }
