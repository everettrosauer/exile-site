/* The invite picture, 1200 by 630: the group's name as big as it fits, who is in, each in front of his light like everywhere on the site, and one empty place that says You.
   The people come from the kit of the site itself (folk.js), paint.js puts them on the picture, there is no canvas on the server. draw({name, count, looks, nba, late, full}) gives the bytes of a JPEG.
   name has to be plain letters already (words.js), looks are what the server says about the first six: the same shirt, hat and hair they have everywhere on the site. */
import {KIT, look, friend, hatParts, band_, CLOTH, SIDE} from "./folk.js";
import {paint, write, wide, CAP} from "./paint.js";
import {jpeg} from "./jpeg.js";
export {look};
const W = 1200, H = 630, CREAM = [246, 239, 221], BRASS = [221, 187, 124], CLAY = [226, 106, 80];

/* ---------- the calm felt of every picture we send: light from the top, the middle, the edge ---------- */
let felt = null;
function place(){
  if (felt) return felt; const A = [[48, 106, 81], [29, 71, 54], [18, 50, 38]], T = Array.from({length:513}, (_, i) => { const d = i / 512, [a, b, f] = d < .48 ? [A[0], A[1], d / .48] : [A[1], A[2], (d - .48) / .52]; return a.map((v, n) => v + (b[n] - v) * f); }); felt = new Uint8ClampedArray(W * H * 3);
  for (let y = 0, o = 0, n = 7; y < H; y++){ const v = (y + 101) / 787; for (let x = 0; x < W; x++, o += 3){ const u = (x - 600) / 1260, q = T[Math.min(1, Math.sqrt(u * u + v * v)) * 512 | 0]; n = n * 16807 % 2147483647; const z = n / 2147483647 - .5; felt[o] = q[0] + z; felt[o + 1] = q[1] + z; felt[o + 2] = q[2] + z; } } return felt;
}
/* one row, or two when the name gets bigger by that */
function name(t, room){
  const fit = (L, max) => Math.min(max, 1088 / Math.max(...L.map(wide))), words = t.split(" "), one = fit([t], Math.min(156, room)), two = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]).sort((a, b) => Math.max(...a.map(wide)) - Math.max(...b.map(wide)))[0], s2 = two ? fit(two, room / 1.78) : 0; return s2 > one * 1.12 ? {L:two, s:s2} : {L:[t], s:one};
}
/* somebody on his own two feet, for a scene with a light of its own (pics.js): {w, h, c, d} with a mask, k pixels a unit, his ground at y 268 of a box of 240 by 280. pose: "cheer", or "saw" for a man who sits and works. o: {c, hat, f, x, hair, band} like look() gives it */
const POSES = {cheer:{trunk:[120, 132, 0], head:[121, 79, -10, 1], arms:[[78, 88, 68, 50, -14, "open"], [162, 88, 174, 50, 12, "open", 0, 1]], legs:[[106, 214, 100, 260, 0, -1], [134, 214, 140, 260, 0, 1]]},
  saw:{trunk:[112, 176, 9], head:[121, 124, 10, 1], arms:[[118, 196, 152, 190, 84, "fist"], [156, 190, 178, 176, 84, "fist"]], legs:[[146, 214, 158, 252, 0, 1], [150, 218, 166, 254, 0, 1]]}};
export function stood(o, pose, k = 1){ const pic = {w:Math.ceil(240 * k), h:Math.ceil(280 * k), c:4, d:new Float32Array(Math.ceil(240 * k) * Math.ceil(280 * k) * 4)}; paint(KIT.figure(Object.assign({}, POSES[pose], {hat:hatParts(o.hat, o.f, band_(o)), hair:o.hair, face:SIDE[o.x], shirt:CLOTH[o.c] || o.c, word:"", num:""})), pic, {z:k}); return pic; }

/* ---------- the picture ---------- */
const BALL = {nba:(x, y, r) => KIT.lit(KIT.circ(x, y, r), "copper", r * .05) + KIT.L(`M${x - r * .9} ${y - r * .1}C${x - r * .3} ${y - r * .34} ${x + r * .4} ${y - r * .3} ${x + r * .92} ${y + r * .06}M${x - r * .12} ${y - r * .96}C${x + r * .22} ${y - r * .3} ${x + r * .22} ${y + r * .4} ${x - r * .02} ${y + r * .95}M${x - r * .74} ${y - r * .6}C${x - r * .2} ${y - r * .2} ${x - r * .24} ${y + r * .4} ${x - r * .66} ${y + r * .68}M${x + r * .62} ${y - r * .72}C${x + r * .28} ${y - r * .2} ${x + r * .34} ${y + r * .36} ${x + r * .74} ${y + r * .6}`, "#592b15", r * .075),
  nfl:(x, y, r) => { const p = d => KIT.pos(d, x, y, -24, r / 50); return KIT.lit(p("M-60 0C-40 -41 40 -41 60 0C40 41 -40 41 -60 0Z"), "copper", r * .05) + KIT.P(p("M-43 -19C-37 -7 -37 7 -43 19L-34 24C-27 9 -27 -9 -34 -24Z"), "#f0e6cc") + KIT.P(p("M43 -19C37 -7 37 7 43 19L34 24C27 9 27 -9 34 -24Z"), "#f0e6cc") + KIT.L(p("M-17 -4L17 -4M-12 -10L-12 2M-4 -10L-4 2M4 -10L4 2M12 -10L12 2"), "#f0e6cc", r * .075); }};
export function draw({name:who = "Your group chat", count = 0, looks = [], nba = false, late = false, full = false} = {}){
  const px = Uint8ClampedArray.from(place()), pic = {w:W, h:H, c:3, d:px}, n = Math.max(0, Math.floor(count)), men = looks.slice(0, Math.min(6, n || looks.length)), more = n > men.length ? n - men.length : 0, spots = men.length + (more ? 1 : 0) + (full ? 0 : 1);
  /* the row of heads goes from edge to edge, as big as it can. What is over it belongs to the words */
  const r = Math.min(114, 1106 / spots / 2.22), y = H - 46 - r, X = i => 56 + r + i * 2.22 * r, top = y - 1.42 * r, room = top - 100, s2 = Math.min(70, room * .28);
  const b = write(pic, "Exile", 56, 78, 46, CREAM); write(pic, ".", b, 78, 46, CLAY); paint(BALL[nba ? "nba" : "nfl"](1112, 66, 30), pic);
  const q = name(who, (room - s2 * 1.1) * (men.length + (more ? 1 : 0) > 4 ? .98 : 1.06)), lead = q.s * .98, all = q.s * CAP + (q.L.length - 1) * lead + q.s * .3 + s2 * (.25 + CAP), y1 = 104 + Math.max(0, room - all) * .42 + q.s * CAP, y2 = y1 + (q.L.length - 1) * lead + q.s * .3 + s2 * (.25 + CAP); q.L.forEach((t, i) => write(pic, t, 54, y1 + i * lead, q.s, CREAM));
  const say = !n ? ["Who is in? ", "Are you?"] : [n + (n > 1 ? " are in. " : " is in. "), full ? "It's full." : late ? "You're late." : "Are you?"]; write(pic, say[1], write(pic, say[0], 56, y2, s2, CREAM), y2, s2, full || late ? CLAY : BRASS);
  /* who is in, then how many more, then the empty place */
  const spot = (t, x, c, size) => write(pic, t, x - wide(t) * size / 2, y + CAP * size / 2, size, c); men.forEach((m, i) => paint(friend(X(i), y, r, "happy", look(m)), pic));
  if (more){ const t = "+" + more; paint(KIT.spot(X(men.length), y, r, "gone"), pic); spot(t, X(men.length), CREAM, r * (t.length > 3 ? .6 : .74)); }
  if (!full){ const x = X(spots - 1), N = 22, R = r - 4, d = Array.from({length:N}, (_, i) => { const a = i / N * 6.28319, e = a + 6.28319 / N * .5, m = (a + e) / 2, p = (v, k = 1) => (x + R * k * Math.cos(v)).toFixed(1) + " " + (y + R * k * Math.sin(v)).toFixed(1); return `M${p(a)}Q${p(m, 1.01)} ${p(e)}`; }).join(""); paint(`<circle cx="${x}" cy="${y}" r="${r}" fill="#0c2018" opacity=".34"/>` + KIT.L(d, "#DDBB7C", Math.max(4, r * .065)), pic); spot("You", x, BRASS, r * .68); }
  let out = null; for (const quality of [92, 86, 76, 62]){ out = jpeg(px, W, H, quality); if (out.length < 190e3) break; } return out;
}
