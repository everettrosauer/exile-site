/* A small JPEG writer: jpeg(pixels, w, h, quality) with three bytes a pixel gives the file. Baseline, full color for every pixel (4:4:4), because red letters on
   blue get a dirty edge when colors are stored at half the size. The code tables are made for the picture itself, that saves about a tenth. */
const ZIG = Uint8Array.of(0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63);
const LUMA = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
const COLOR = LUMA.map((_, i) => { const x = i % 8, y = i >> 3; return Math.min(82, [17, 18, 24, 40, 60, 70, 78, 82][Math.max(x, y)] + 3 * Math.min(x, y)); });      /* gentler than the usual one: the letters are red and the night is blue */
const AAN = [1, 1.387039845, 1.306562965, 1.175875602, 1, .785694958, .541196100, .275899379];

/* the well known fast cosine transform (Arai, Agui, Nakajima), rows and then columns, in place */
function dct(d){
  for (let p = 0; p < 128; p++){
    const o = p < 8 ? p * 8 : p - 8, s = p < 8 ? 1 : 8; if (p > 15) break;
    const a0 = d[o] + d[o + 7 * s], a7 = d[o] - d[o + 7 * s], a1 = d[o + s] + d[o + 6 * s], a6 = d[o + s] - d[o + 6 * s], a2 = d[o + 2 * s] + d[o + 5 * s], a5 = d[o + 2 * s] - d[o + 5 * s], a3 = d[o + 3 * s] + d[o + 4 * s], a4 = d[o + 3 * s] - d[o + 4 * s];
    const b0 = a0 + a3, b3 = a0 - a3, b1 = a1 + a2, b2 = a1 - a2, z1 = (b2 + b3) * .707106781; d[o] = b0 + b1; d[o + 4 * s] = b0 - b1; d[o + 2 * s] = b3 + z1; d[o + 6 * s] = b3 - z1;
    const c0 = a4 + a5, c1 = a5 + a6, c2 = a6 + a7, z5 = (c0 - c2) * .382683433, z2 = .541196100 * c0 + z5, z4 = 1.306562965 * c2 + z5, z3 = c1 * .707106781, x1 = a7 + z3, x3 = a7 - z3; d[o + 5 * s] = x3 + z2; d[o + 3 * s] = x3 - z2; d[o + s] = x1 + z4; d[o + 7 * s] = x1 - z4;
  }
}
const scaled = (T, q) => { const s = q < 50 ? 5000 / q : 200 - 2 * q; return T.map(v => Math.max(1, Math.min(255, Math.floor((v * s + 50) / 100)))); };
/* the best code lengths for how often each byte comes up, never longer than 16 bits (annex K.2 of the standard) */
function codes(count){
  const f = new Float64Array(257), size = new Uint8Array(257), next = new Int16Array(257).fill(-1), bits = new Uint8Array(33); for (let i = 0; i < 256; i++) f[i] = count[i]; f[256] = 1;
  for (;;){ let a = -1, b = -1; for (let i = 0; i < 257; i++) if (f[i] && (a < 0 || f[i] <= f[a])) a = i; for (let i = 0; i < 257; i++) if (f[i] && i !== a && (b < 0 || f[i] <= f[b])) b = i; if (b < 0) break;
    f[a] += f[b]; f[b] = 0; size[a]++; while (next[a] >= 0){ a = next[a]; size[a]++; } next[a] = b; size[b]++; while (next[b] >= 0){ b = next[b]; size[b]++; } }
  for (let i = 0; i < 257; i++) if (size[i]) bits[size[i]]++;
  for (let i = 32; i > 16; i--) while (bits[i]){ let j = i - 2; while (!bits[j]) j--; bits[i] -= 2; bits[i - 1]++; bits[j + 1] += 2; bits[j]--; }
  let i = 16; while (!bits[i]) i--; bits[i]--;
  const vals = []; for (let s = 1; s < 33; s++) for (let v = 0; v < 256; v++) if (size[v] === s) vals.push(v);
  const len = new Uint8Array(256), code = new Uint16Array(256); let c = 0, k = 0; for (let s = 1; s < 17; s++){ for (let n = 0; n < bits[s]; n++, k++){ len[vals[k]] = s; code[vals[k]] = c++; } c <<= 1; }
  return {bits:[...bits.slice(1, 17)], vals, len, code};
}
export function jpeg(px, w, h, quality = 86){
  const bw = Math.ceil(w / 8), bh = Math.ceil(h / 8), n = bw * bh, Q = [scaled(LUMA, quality), scaled(COLOR, quality)], K = Q.map(t => Float32Array.from(t, (v, i) => 1 / (v * AAN[i >> 3] * AAN[i & 7] * 8))), co = new Int16Array(n * 192), A = new Float32Array(64), B = new Float32Array(64), D = new Float32Array(64);
  let at = 0;
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++){
    for (let j = 0; j < 8; j++){ const Y = Math.min(h - 1, y * 8 + j) * w; for (let i = 0; i < 8; i++){ const p = (Y + Math.min(w - 1, x * 8 + i)) * 3, r = px[p], g = px[p + 1], b = px[p + 2], q = j * 8 + i; A[q] = .299 * r + .587 * g + .114 * b - 128; B[q] = -.168735892 * r - .331264108 * g + .5 * b; D[q] = .5 * r - .418687589 * g - .081312411 * b; } }
    for (let c = 0; c < 3; c++){ const d = c ? c > 1 ? D : B : A, k = K[c ? 1 : 0]; dct(d); for (let i = 0; i < 64; i++){ const z = ZIG[i], v = d[z] * k[z]; co[at++] = v < 0 ? v - .5 : v + .5; } }
  }
  /* first walk: count. second walk: write. A walk calls sym(table, byte, value, bits) */
  const size = v => 32 - Math.clz32(v < 0 ? -v : v), walk = sym => { const dc = [0, 0, 0]; for (let b = 0, o = 0; b < n; b++) for (let c = 0; c < 3; c++, o += 64){ const t = c ? 1 : 0, d = co[o] - dc[c], s = size(d); dc[c] = co[o]; sym(t, s, d, s); let run = 0, last = 63; while (last && !co[o + last]) last--; for (let i = 1; i <= last; i++){ const v = co[o + i]; if (!v){ run++; continue; } while (run > 15){ sym(t + 2, 240, 0, 0); run -= 16; } const e = size(v); sym(t + 2, run << 4 | e, v, e); run = 0; } if (last < 63) sym(t + 2, 0, 0, 0); } };
  const count = [0, 1, 2, 3].map(() => new Uint32Array(256)); walk((t, s) => { count[t][s]++; }); const H = count.map(codes);
  const head = [255, 216, 255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]; Q.forEach((t, i) => head.push(255, 219, 0, 67, i, ...Array.from(ZIG, z => t[z]))); head.push(255, 192, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 3, 1, 17, 0, 2, 17, 1, 3, 17, 1);
  [[0, 0], [2, 16], [1, 1], [3, 17]].forEach(([i, id]) => { const l = 19 + H[i].vals.length; head.push(255, 196, l >> 8, l & 255, id, ...H[i].bits, ...H[i].vals); }); head.push(255, 218, 0, 12, 3, 1, 0, 2, 17, 3, 17, 0, 63, 0);
  let bits = 0; count.forEach((c, t) => { for (let i = 0; i < 256; i++) bits += c[i] * (H[t].len[i] + (i & 15)); }); const out = new Uint8Array(head.length + Math.ceil(bits / 8) * 2 + 8); out.set(head); let p = head.length, acc = 0, have = 0;
  const put = (v, l) => { acc = acc << l | v; have += l; while (have > 7){ const b = acc >> have - 8 & 255; out[p++] = b; if (b === 255) out[p++] = 0; have -= 8; } acc &= (1 << have) - 1; };
  walk((t, s, v, l) => { put(H[t].code[s], H[t].len[s]); if (l) put(v < 0 ? v + (1 << l) - 1 : v, l); }); if (have) put((1 << 8 - have) - 1, 8 - have); out[p++] = 255; out[p++] = 217; return out.subarray(0, p);
}
