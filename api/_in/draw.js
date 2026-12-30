/* The invite picture, 1200 by 630: the group's name as big as it fits, who is in standing on the ledge over the red pit, and one empty place that says YOU.
   Put together from the pieces in art.js in plain JavaScript, there is no canvas on the server. draw({name, count, looks, nba, late, full}) gives the bytes of a JPEG.
   name has to be plain letters already (words.js), looks are what the server says about the first six: the same color, hat and face they have everywhere on the site. */
import zlib from "node:zlib";
import {PIECES, INK, DATA} from "./art.js";
import {jpeg} from "./jpeg.js";
const W = 1200, H = 630, Z = 1.12, CW = 276, CH = 274, OX = 20, OY = 8, FEET = 222, FLOOR = 530;      /* Z, C, O: the sheet a little guy is drawn on (gen.mjs). He stands on its line 222, and that is line 530 of the picture */

/* ---------- the pieces, opened once and then kept ---------- */
let all = null; const at = new Map(PIECES.map(p => [p[0], p])), kept = new Map();
function piece(k){
  if (kept.has(k)) return kept.get(k); const p = at.get(k); if (!p) return null; if (!all) all = zlib.brotliDecompressSync(Buffer.from(DATA, "base64"));
  const [, w, h, c, x, y, from] = p, row = w * c, d = new Uint8Array(row * h); let s = from;
  for (let j = 0, o = 0; j < h; j++){ const f = all[s++]; for (let i = 0; i < row; i++, o++){ const a = i < c ? 0 : d[o - c], b = j ? d[o - row] : 0; let q = 0; if (f === 1) q = a; else if (f === 2) q = b; else if (f === 3) q = a + b >> 1; else if (f === 4){ const e = i < c || !j ? 0 : d[o - row - c], z = a + b - e, A = Math.abs(z - a), B = Math.abs(z - b), E = Math.abs(z - e); q = A <= B && A <= E ? a : B <= E ? b : e; } d[o] = all[s++] + q; } }
  if (c === 4) for (let i = 0; i < d.length; i += 4){ const a = d[i + 3]; if (a < 255){ d[i] = d[i] * a / 255; d[i + 1] = d[i + 1] * a / 255; d[i + 2] = d[i + 2] * a / 255; } }      /* colors already weakened by their mask: they add up right */
  const r = {w, h, c, x, y, d}; kept.set(k, r); return r;
}

/* ---------- bigger and smaller. Every new pixel is the fair average of the old ones under it ---------- */
const mix = (from, to, k, off, wall) => Array.from({length:to}, (_, i) => { const m = (i + .5 - off) / k - .5, r = Math.max(1, 1 / k), v = []; let s = 0; for (let j = Math.ceil(m - r); j <= m + r; j++){ const q = 1 - Math.abs(j - m) / r; s += q; if (q > 0 && (wall || (j >= 0 && j < from))) v.push(Math.max(0, Math.min(from - 1, j)), q); } for (let j = 1; j < v.length; j += 2) v[j] /= s; return v; });      /* what lies outside counts as empty, so an edge stays soft. wall: it goes on like the edge, for the place itself */
/* p drawn k times as big with its corner at (x, y), which may lie between two pixels: {x, y, w, h, d} on whole ones */
function sized(p, k, x, y){
  const X = Math.floor(x), Y = Math.floor(y), w = Math.ceil(x + p.w * k) - X + 1, h = Math.ceil(y + p.h * k) - Y + 1, c = p.c, A = mix(p.w, w, k, x - X), B = mix(p.h, h, k, y - Y), t = new Float32Array(w * p.h * c), d = new Uint8Array(w * h * c);
  for (let j = 0; j < p.h; j++) for (let i = 0; i < w; i++){ const v = A[i], o = (j * w + i) * c; for (let q = 0; q < v.length; q += 2){ const s = (j * p.w + v[q]) * c, f = v[q + 1]; for (let n = 0; n < c; n++) t[o + n] += p.d[s + n] * f; } }
  for (let j = 0; j < h; j++){ const v = B[j]; for (let i = 0; i < w; i++) for (let n = 0; n < c; n++){ let s = 0; for (let q = 0; q < v.length; q += 2) s += t[(v[q] * w + i) * c + n] * v[q + 1]; d[(j * w + i) * c + n] = s + .5; } }
  return {x:X, y:Y, w, h, c, d};
}
/* a colored piece onto the picture */
function lay(px, q, fade = 1){ for (let j = Math.max(0, -q.y); j < q.h && q.y + j < H; j++) for (let i = Math.max(0, -q.x); i < q.w && q.x + i < W; i++){ const s = (j * q.w + i) * 4, a = q.d[s + 3]; if (!a) continue; const o = ((q.y + j) * W + q.x + i) * 3, r = 1 - a * fade / 255; px[o] = q.d[s] * fade + px[o] * r; px[o + 1] = q.d[s + 1] * fade + px[o + 1] * r; px[o + 2] = q.d[s + 2] * fade + px[o + 2] * r; } }

/* ---------- the little guys. The same sum as look() in stickers.js, so everybody is who he is on the site ---------- */
export const look = who => { let h = 2166136261; for (const q of String(who)) h = Math.imul(h ^ q.charCodeAt(0), 16777619) >>> 0;
  const pick = a => { h = Math.imul(h ^ h >>> 13, 1540483477) >>> 0; return a[(h >>> 5) % a.length]; }, c = pick(["cob", "sky", "vio", "teal", "ice", "cob"]);
  return {c, f:pick(["ice", "nav", "hot", "vio", "sky"].filter(q => q !== c)), hat:pick(["band", "cap", "back", "beanie", "phones", "hawk", "spin", "west", "party", "leaf"]), x:pick(["", "", "black", "dots", "specs"])}; };
const SKIN = {cob:[74, 101, 246], sky:[129, 151, 255], ice:[211, 221, 255], vio:[138, 102, 250], teal:[51, 171, 226], nav:[42, 63, 190]};
export function guy(l, face, pose){
  const d = new Uint8ClampedArray(CW * CH * 4), put = (p, rgb) => { if (!p) return; for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++){ const a = rgb ? p.d[j * p.w + i] : p.d[(j * p.w + i) * 4 + 3]; if (!a) continue; const o = ((p.y + j) * CW + p.x + i) * 4, r = 1 - a / 255, s = (j * p.w + i) * 4; for (let n = 0; n < 4; n++) d[o + n] = (n > 2 ? a : rgb ? rgb[n] * a / 255 : p.d[s + n]) + d[o + n] * r; } };
  put(piece("b-" + pose)); put(piece("s-" + pose), SKIN[l.c]); put(piece(l.c)); if (l.x) put(piece("x-" + l.x)); if (face) put(piece("f-" + face)); if (l.hat) put(piece(l.hat + "-" + l.f));
  /* the cut line of a sticker: the same outline six pixels wider in ice, and once more below as a shadow */
  const cut = new Uint8Array(CW * CH), ring = Array.from({length:20}, (_, i) => Math.round(Math.sin(i / 10 * Math.PI) * 6.2) * CW + Math.round(Math.cos(i / 10 * Math.PI) * 6.2)); for (let i = 0; i < cut.length; i++) if (d[i * 4 + 3] > 8){ const a = d[i * 4 + 3]; for (const r of ring){ const q = i + r; if (cut[q] < a) cut[q] = a; } if (cut[i] < a) cut[i] = a; }
  const out = new Uint8Array(CW * CH * 4); for (let i = 0; i < cut.length; i++){ const a = d[i * 4 + 3], e = cut[i], s = i > 8 * CW ? cut[i - 8 * CW] * .5 : 0, k = 1 - a / 255, m = (1 - e / 255) * k; out[i * 4] = d[i * 4] + 234 * e / 255 * k + 3 * s / 255 * m; out[i * 4 + 1] = d[i * 4 + 1] + 240 * e / 255 * k + 7 * s / 255 * m; out[i * 4 + 2] = d[i * 4 + 2] + e * k + 32 * s / 255 * m; out[i * 4 + 3] = Math.min(255, a + e * k + s * m); }
  return {w:CW, h:CH, c:4, d:out};
}

/* ---------- the loud words ---------- */
const GAP = -.012, wide = t => { let s = 0; for (let i = 0; i < t.length; i++) s += (INK.adv[t[i]] || 0) + (INK.kern[t.slice(i, i + 2)] || 0); return s / INK.px + GAP * (t.length - 1); };
const CAP = INK.cap / INK.px, TILT = Math.tan(INK.lean), WHITE = [[.34, 255, 255, 255], [1, 190, 205, 255]], RED = [[.05, 255, 168, 150], [.5, 248, 74, 50], [1, 212, 36, 18]];
/* rows: [text, size, middle x, base line y, how many of the last letters are red] */
function words(px, rows){
  let y0 = H, y1 = 0; const line = new Uint8Array(W * H), marks = [];
  for (const [t, size, cx, by, red] of rows){ const k = size / INK.px, w = wide(t) * size; let x = -w / 2; for (let i = 0; i < t.length; i++){ const c = t[i], X = cx + x, Y = by + x * TILT; if (c !== " ") for (const s of ["l", "i"]){ const p = piece(s + c); if (!p) continue; const q = sized(p, k, X + p.x * k, Y + p.y * k); if (s === "i"){ marks.push([q, by, cx, size, i >= t.length - (red || 0) ? RED : WHITE]); continue; } y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y + q.h); for (let j = 0; j < q.h; j++){ if (q.y + j < 0 || q.y + j >= H) continue; for (let n = 0; n < q.w; n++){ const Q = q.x + n; if (Q < 0 || Q >= W) continue; const o = (q.y + j) * W + Q, v = q.d[j * q.w + n]; if (line[o] < v) line[o] = v; } } } x += ((INK.adv[c] || 0) + (INK.kern[t.slice(i, i + 2)] || 0)) * k + GAP * size; } }
  y0 = Math.max(0, y0); y1 = Math.min(H, y1 + 60); const deep = Math.max(4, Math.round(Math.max(...rows.map(r => r[1])) * .06));
  for (let s = 1, left = deep; left > 0; s *= 2){ const n = Math.min(s, left); left -= n; for (let y = y1 - 1; y >= y0 + n; y--) for (let x = 0, o = y * W; x < W; x++, o++) if (line[o - n * W] > line[o]) line[o] = line[o - n * W]; }      /* the block under the letters */
  /* a soft shadow, worked out four times smaller */
  const w = W / 4, h = Math.ceil(H / 4); let soft = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){ let s = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) s += line[Math.min(H - 1, y * 4 + j) * W + x * 4 + i]; soft[y * w + x] = s / 16; }
  for (let n = 0; n < 6; n++){ const t = new Float32Array(w * h), d = n % 2 ? w : 1; for (let i = 0; i < soft.length; i++){ let s = 0; for (let q = -3; q <= 3; q++) s += soft[i + q * d] || 0; t[i] = s / 7; } soft = t; }
  for (let y = y0; y < Math.min(H, y1 + 40); y++) for (let x = 0; x < W; x++){ const o = y * W + x, u = (x + .5) / 4 - .5, v = (y - 14 + .5) / 4 - .5, i = Math.max(0, Math.floor(u)), j = Math.max(0, Math.floor(v)), fx = Math.max(0, u - i), fy = Math.max(0, v - j), i1 = Math.min(w - 1, i + 1), j1 = Math.min(h - 1, j + 1), s = (soft[j * w + i] * (1 - fx) + soft[j * w + i1] * fx) * (1 - fy) + (soft[j1 * w + i] * (1 - fx) + soft[j1 * w + i1] * fx) * fy, a = line[o] / 255, b = s / 255 * .62; if (!a && b < .004) continue; const p = o * 3; for (let n = 0; n < 3; n++){ const z = px[p + n] * (1 - b) + [2, 5, 30][n] * b; px[p + n] = z * (1 - a) + [7, 13, 56][n] * a; } }
  for (const [q, by, cx, size, ink] of marks) for (let j = 0; j < q.h; j++){ const Y = q.y + j; if (Y < 0 || Y >= H) continue; for (let n = 0; n < q.w; n++){ const X = q.x + n, a = q.d[j * q.w + n] / 255; if (!a || X < 0 || X >= W) continue; const v = 1 + (Y - by - (X - cx) * TILT) / (CAP * size); let g = 0; while (g < ink.length - 1 && v > ink[g][0]) g++; const hi = ink[g], lo = ink[Math.max(0, g - 1)], f = hi === lo ? 1 : Math.max(0, Math.min(1, (v - lo[0]) / (hi[0] - lo[0]))), o = (Y * W + X) * 3; for (let m = 0; m < 3; m++) px[o + m] = px[o + m] * (1 - a) + (lo[m + 1] + (hi[m + 1] - lo[m + 1]) * f) * a; } }
}
/* one row or two, whatever makes the name bigger */
function name(t, room){
  const fit = (L, max, high) => { const w = Math.max(...L.map(wide)); return Math.min(max, 1096 / w, high / (1 + w * .026 / CAP)); }, W_ = t.split(" "), one = fit([t], 216, (room - 92) / CAP), two = W_.slice(1).map((_, i) => [W_.slice(0, i + 1).join(" "), W_.slice(i + 1).join(" ")]).sort((a, b) => Math.max(...a.map(wide)) - Math.max(...b.map(wide)))[0], s2 = two ? fit(two, 148, (room - 80) / (CAP + .84)) : 0;
  return s2 > one * 1.12 ? {L:two, s:s2} : {L:[t], s:one};
}

/* ---------- the picture ---------- */
let scene = null;      /* the place without anybody in it, the same for all */
function place(){
  if (scene) return scene; const c = piece("bg"), X = mix(c.w, W, 2, 0, true), Y = mix(c.h, H, 2, 0, true), t = new Float32Array(W * c.h * 3); scene = new Uint8ClampedArray(W * H * 3);
  for (let j = 0; j < c.h; j++) for (let i = 0; i < W; i++) for (let q = 0; q < X[i].length; q += 2) for (let n = 0; n < 3; n++) t[(j * W + i) * 3 + n] += c.d[(j * c.w + X[i][q]) * 3 + n] * X[i][q + 1];
  for (let j = 0; j < H; j++) for (let i = 0; i < W * 3; i++){ let s = 0; for (let q = 0; q < Y[j].length; q += 2) s += t[Y[j][q] * W * 3 + i] * Y[j][q + 1]; scene[j * W * 3 + i] = s; } return scene;
}
export function draw({name:who = "YOUR GROUP CHAT", count = 0, looks = [], nba = false, late = false, full = false} = {}){
  const px = Uint8ClampedArray.from(place()), n = Math.max(0, Math.floor(count)), men = looks.slice(0, Math.min(6, n || looks.length)), more = n > men.length ? n - men.length : 0, spots = men.length + (more ? 1 : 0) + (full ? 0 : 1);
  const k = spots > 7 ? .8 : spots > 6 ? .86 : spots > 3 ? .92 : .98, step = Math.min(spots < 4 ? 196 : 180, 1120 / spots), x0 = W / 2 - step * (spots - 1) / 2, X = i => x0 + i * step, put = (s, cx, z = k) => lay(px, sized(s, z, cx - (OX + 100) * Z * z, FLOOR - (OY + FEET) * Z * z));
  const wideL = spots < 3 ? 620 : spots < 5 ? 900 : 1180, end = W / 2 + wideL / 2 - 50;
  /* light on the empty place. Next to the ledge it goes out before it hits the floor line, there is no floor */
  if (!full){ const cx = X(spots - 1); for (let y = 0; y < FLOOR; y++){ const r = 26 + 78 * y / FLOOR, a = .1 + .34 * (y / FLOOR); for (let x = Math.max(0, Math.floor(cx - r - 26)); x < Math.min(W, cx + r + 26); x++){ const e = Math.min(1, Math.max(0, (r + 26 - Math.abs(x - cx)) / 52)), v = a * e * e * (3 - 2 * e) * (1 - Math.min(1, Math.max(0, (x - end) / 50)) * (1 - Math.min(1, (FLOOR - y) / 170))), o = (y * W + x) * 3; px[o] += (225 - px[o]) * v; px[o + 1] += (234 - px[o + 1]) * v; px[o + 2] += (255 - px[o + 2]) * v; } } }
  /* the words, in what is left above the hats. Under a long name the second line is almost as big as the name */
  const top = 30, tip = Math.min(56, ...men.map(m => { const l = look(m); return at.get(l.hat + "-" + l.f)[5]; })), room = FLOOR - (OY + FEET) * Z * k + tip * k - 14 - top, q = name(who, room), sub = !n ? "WHO IS IN? ARE YOU?" : n + (n > 1 ? " ARE IN. " : " IS IN. ") + (full ? "IT'S FULL." : late ? "YOU'RE LATE." : "ARE YOU?"), red = !n ? 8 : full ? 10 : late ? 12 : 8;
  const rise = -TILT * wide(q.L[0]) * q.s / 2, gap = 26, s2 = Math.max(64, Math.min(104, Math.max(q.s * .78, Math.min(q.s, 92)), 1000 / wide(sub), (room - rise - gap - q.s * (CAP + (q.L.length - 1) * .84)) / CAP)), tall = rise + q.s * (CAP + (q.L.length - 1) * .84) + gap + s2 * CAP; let y = top + Math.max(0, (room - tall) / 2) + rise + q.s * CAP; const rows = q.L.map((t, i) => [t, q.s, W / 2, y + i * q.s * .84]); y += (q.L.length - 1) * q.s * .84 + gap + s2 * CAP; rows.push([sub, s2, W / 2, y, red]);
  words(px, rows);
  const L = piece(spots < 3 ? "ledge0" : spots < 5 ? "ledge1" : "ledge2");
  lay(px, {x:Math.round(W / 2 - wideL / 2 + L.x), y:FLOOR - 38 + L.y, w:L.w, h:L.h, d:L.d});
  for (let i = 0; i < spots; i++) for (let y = -9; y < 10; y++) for (let x = -66; x < 67; x++){ const v = 1 - x * x / 4356 - y * y / 81; if (v <= 0) continue; const o = ((FLOOR + y - 2) * W + Math.round(X(i)) + x) * 3; if (i === spots - 1 && !full) continue; const a = Math.min(.5, v * .8); px[o] *= 1 - a; px[o + 1] *= 1 - a; px[o + 2] *= 1 - a * .7; }
  /* the last one points at the empty place, the others are happy to be here */
  const faces = ["smug", "happy", "hope", "grin", "happy", "smug"], poses = ["hips", "wave", "cheer", "hips", "wave", "cheer"], order = men.map((_, i) => i).sort((a, b) => (a % 2) - (b % 2));
  if (more){ const s = guy({c:"nav"}, "", "hips"); put(s, X(men.length)); } for (const i of order) put(guy(look(men[i]), faces[i], i === men.length - 1 && !more && !full ? "call" : poses[i]), X(i));
  if (more){ const t = "+" + more; label(px, t, X(men.length), FLOOR - (FEET - 104) * Z * k, 92 * k * (t.length > 2 ? .82 : 1)); }
  if (!full){ const p = piece("you"), z = k; lay(px, sized(p, z, X(spots - 1) - (OX + 100) * Z * z + p.x * z, FLOOR - (OY + FEET) * Z * z + p.y * z)); }
  { const b = piece(nba ? "nba" : "nfl"), z = .44, cx = spots < 6 ? X(0) - step * .5 - 34 : X(0) + step * .5; lay(px, sized(b, z, cx - b.w * z / 2, FLOOR + 15 - b.h * z)); }
  const m = piece("mark"); lay(px, sized(m, .84, 26, 556));

  let out = null; for (const quality of [87, 80, 70, 55]){ out = jpeg(px, W, H, quality); if (out.length < 190e3) break; } return out;
}
/* white numbers on a round face */
function label(px, t, cx, cy, size){ const k = size / INK.px; let x = -wide(t) * size / 2; for (let i = 0; i < t.length; i++){ const p = piece("i" + t[i]), q = p && sized(p, k, cx + x + p.x * k, cy + CAP * size / 2 + x * TILT + p.y * k); if (q) for (let j = 0; j < q.h; j++) for (let n = 0; n < q.w; n++){ const a = q.d[j * q.w + n] / 255, o = ((q.y + j) * W + q.x + n) * 3; for (let m = 0; m < 3; m++) px[o + m] += (255 - px[o + m]) * a; } x += ((INK.adv[t[i]] || 0) + (INK.kern[t.slice(i, i + 2)] || 0)) * k + GAP * size; } }
