/* The invite picture, 1200 by 630: the group's name as big as it fits, who is in standing on our stage, and one empty place that says You.
   Put together from the pieces in art.js in plain JavaScript, there is no canvas on the server. draw({name, count, looks, nba, late, full}) gives the bytes of a JPEG.
   name has to be plain letters already (words.js), looks are what the server says about the first six: the same color, hat and face they have everywhere on the site. */
import zlib from "node:zlib";
import {PIECES, INK, DATA} from "./art.js";
import {jpeg} from "./jpeg.js";
const W = 1200, H = 630, Z = 1.12, CW = 276, CH = 274, OX = 20, OY = 8, FEET = 222, FLOOR = 556;      /* Z, C, O: the sheet a little guy is drawn on (gen.mjs). He stands on its line 222, and that is line 556 of the picture */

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
  return {c, f:pick(["ice", "nav", "hot", "vio", "sky"].filter(q => q !== c)), hat:pick(["band", "cap", "back", "beanie", "phones", "beanie", "spin", "west", "phones", "spin"]), x:pick(["", "", "black", "dots", "specs"])}; };
const SKIN = {cob:[237, 225, 200], sky:[163, 189, 163], ice:[245, 237, 219], vio:[151, 105, 122], teal:[214, 179, 107], nav:[44, 76, 62]};      /* colors nobody has */
export function guy(l, face, pose){
  const d = new Uint8ClampedArray(CW * CH * 4), put = (p, rgb) => { if (!p) return; for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++){ const a = rgb ? p.d[j * p.w + i] : p.d[(j * p.w + i) * 4 + 3]; if (!a) continue; const o = ((p.y + j) * CW + p.x + i) * 4, r = 1 - a / 255, s = (j * p.w + i) * 4; for (let n = 0; n < 4; n++) d[o + n] = (n > 2 ? a : rgb ? rgb[n] * a / 255 : p.d[s + n]) + d[o + n] * r; } };
  put(piece("b-" + pose)); put(piece("s-" + pose), SKIN[l.c]); put(piece(l.c)); if (l.x) put(piece("x-" + l.x)); if (face) put(piece("f-" + face)); if (l.hat) put(piece(l.hat + "-" + l.f));
  return {w:CW, h:CH, c:4, d:Uint8Array.from(d)};
}

/* ---------- the words: our serif, the way it is said, in one flat color ---------- */
const GAP = -.028, wide = t => { let s = 0; for (let i = 0; i < t.length; i++) s += (INK.adv[t[i]] || 0) + (INK.kern[t.slice(i, i + 2)] || 0); return s / INK.px + GAP * (t.length - 1); };
const CAP = INK.cap / INK.px, CREAM = [246, 239, 221], BRASS = [221, 187, 124], CLAY = [226, 106, 80];
/* t with its left end at x and its base line at y */
function word(px, t, x, y, size, ink){ const k = size / INK.px; for (let i = 0; i < t.length; i++){ const p = piece("i" + t[i]), q = p && sized(p, k, x + p.x * k, y + p.y * k); if (q) for (let j = Math.max(0, -q.y); j < q.h && q.y + j < H; j++) for (let n = Math.max(0, -q.x); n < q.w && q.x + n < W; n++){ const a = q.d[j * q.w + n] / 255; if (!a) continue; const o = ((q.y + j) * W + q.x + n) * 3; for (let m = 0; m < 3; m++) px[o + m] += (ink[m] - px[o + m]) * a; } x += ((INK.adv[t[i]] || 0) + (INK.kern[t.slice(i, i + 2)] || 0)) * k + GAP * size; } return x; }
/* one row, or two when the name gets bigger by that */
function name(t){
  const fit = (L, max) => Math.min(max, 1088 / Math.max(...L.map(wide))), words = t.split(" "), one = fit([t], 118), two = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]).sort((a, b) => Math.max(...a.map(wide)) - Math.max(...b.map(wide)))[0], s2 = two ? fit(two, 78) : 0; return s2 > one * 1.12 ? {L:two, s:s2} : {L:[t], s:one};
}

/* ---------- the picture ---------- */
let scene = null;      /* the place without anybody in it, the same for all */
function place(){
  if (scene) return scene; const c = piece("bg"), X = mix(c.w, W, 2, 0, true), Y = mix(c.h, H, 2, 0, true), t = new Float32Array(W * c.h * 3); scene = new Uint8ClampedArray(W * H * 3);
  for (let j = 0; j < c.h; j++) for (let i = 0; i < W; i++) for (let q = 0; q < X[i].length; q += 2) for (let n = 0; n < 3; n++) t[(j * W + i) * 3 + n] += c.d[(j * c.w + X[i][q]) * 3 + n] * X[i][q + 1];
  for (let j = 0; j < H; j++) for (let i = 0; i < W * 3; i++){ let s = 0; for (let q = 0; q < Y[j].length; q += 2) s += t[Y[j][q] * W * 3 + i] * Y[j][q + 1]; scene[j * W * 3 + i] = s; } return scene;
}
export function draw({name:who = "Your group chat", count = 0, looks = [], nba = false, late = false, full = false} = {}){
  const px = Uint8ClampedArray.from(place()), n = Math.max(0, Math.floor(count)), men = looks.slice(0, Math.min(6, n || looks.length)), more = n > men.length ? n - men.length : 0, spots = men.length + (more ? 1 : 0) + (full ? 0 : 1);
  const k = spots > 7 ? .8 : spots > 6 ? .86 : spots > 3 ? .92 : .98, step = Math.min(spots < 4 ? 196 : 176, 1120 / spots), x0 = W / 2 - step * (spots - 1) / 2, X = i => x0 + i * step, put = (s, cx, z = k) => lay(px, sized(s, z, cx - (OX + 100) * Z * z, FLOOR - (OY + FEET) * Z * z));
  /* a soft light on the empty place */
  if (!full){ const cx = X(spots - 1); for (let y = 0; y < FLOOR; y++){ const r = 30 + 74 * y / FLOOR, a = .04 + .2 * (y / FLOOR); for (let x = Math.max(0, Math.floor(cx - r - 30)); x < Math.min(W, cx + r + 30); x++){ const e = Math.min(1, Math.max(0, (r + 30 - Math.abs(x - cx)) / 60)), v = a * e * e * (3 - 2 * e), o = (y * W + x) * 3; px[o] += (246 - px[o]) * v; px[o + 1] += (239 - px[o + 1]) * v; px[o + 2] += (221 - px[o + 2]) * v; } } }
  /* our name, the name of the group, who is in, and the question in brass */
  const b = word(px, "Exile", 56, 78, 46, CREAM); word(px, ".", b, 78, 46, CLAY); const q = name(who === "Your group chat" ? "Your group chat" : who), lead = q.s * .98, y1 = 98 + q.s * CAP; q.L.forEach((t, i) => word(px, t, 54, y1 + i * lead, q.s, CREAM));
  const say = !n ? ["Who is in? ", "Are you?"] : [n + (n > 1 ? " are in. " : " is in. "), full ? "It's full." : late ? "You're late." : "Are you?"], s2 = q.L.length > 1 ? 46 : 58; word(px, say[1], word(px, say[0], 56, y1 + (q.L.length - 1) * lead + q.s * .32 + 14 + s2 * CAP, s2, CREAM) , y1 + (q.L.length - 1) * lead + q.s * .32 + 14 + s2 * CAP, s2, full || late ? CLAY : BRASS);
  for (let i = 0; i < spots; i++) for (let y = -11; y < 12; y++) for (let x = -72; x < 73; x++){ const v = 1 - x * x / 5184 - y * y / 121; if (v <= 0) continue; const o = ((FLOOR + y - 1) * W + Math.round(X(i)) + x) * 3; if (i === spots - 1 && !full) continue; const a = Math.min(.42, v * .7); px[o] *= 1 - a; px[o + 1] *= 1 - a; px[o + 2] *= 1 - a; }
  /* the last one points at the empty place, the others are happy to be here */
  const faces = ["smug", "happy", "hope", "grin", "happy", "smug"], poses = ["hips", "wave", "cheer", "hips", "wave", "cheer"], order = men.map((_, i) => i).sort((a, b) => (a % 2) - (b % 2));
  if (more) put(guy({c:"nav"}, "", "hips"), X(men.length)); for (const i of order) put(guy(look(men[i]), faces[i], i === men.length - 1 && !more && !full ? "call" : poses[i]), X(i));
  if (more){ const t = "+" + more, z = 74 * k * (t.length > 2 ? .82 : 1); word(px, t, X(men.length) - wide(t) * z / 2, FLOOR - (FEET - 104) * Z * k + CAP * z / 2, z, CREAM); }
  if (!full){ const p = piece("you"); lay(px, sized(p, k, X(spots - 1) - (OX + 100) * Z * k + p.x * k, FLOOR - (OY + FEET) * Z * k + p.y * k)); }
  { const b = piece(nba ? "nba" : "nfl"), z = .4, cx = spots < 6 ? X(0) - step * .5 - 40 : X(0) + step * .5; lay(px, sized(b, z, cx - b.w * z / 2, FLOOR + 14 - b.h * z)); }

  let out = null; for (const quality of [90, 84, 74, 60]){ out = jpeg(px, W, H, quality); if (out.length < 190e3) break; } return out;
}
