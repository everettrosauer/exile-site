/* Exile, the fans: the people in the stands of every game, seen from the side in front of one round light. 62 teams, 62 ways to dress up: the jersey of the club, a hat and ONE thing that is a joke about the town. All drawn in code: no logo, no mascot, no face.
   The idea is the name of the team, its city or something its fans really do.
     FANS.one("nfl", "DET", "up")   one fan in front of his light, an <svg> as wide as its box (150 by 170). Fourth: a seed or {head, hold, left}
     FANS.crowd("nfl", "DET", {n:5, mood:"up", seed:"game 1", side:"h"})   1 to 9 of them in front of one light. The same words give the same people
         .mood("nail")  .hit("goal" | "ouch")  .you()   three seconds of joy or shock, me in the front row
     FANS.read(game, "nfl")   {a:"up", h:"down"}, from the score, the clock and the chance to win
     FANS.duel(game, "nfl")   both crowds and the score, one svg for a picture in the chat
     FANS.stand(boxA, boxH, game, "nfl", {n:2})   both sides of a card, again with every answer. FANS.game(...) is the head of /game
     FANS.load("nba", fn)   the outfits, one file a league. stand and game ask for it by themselves
     FANS.my("nfl")   the team of whoever holds this phone, "" for nobody
   Moods: hope up smug down nail hide goal lost won leave sleep. Without a face the mood is the pose: where the chin is, where the hands are.
   How a fan is drawn: a shape is written once and used three times, each a little further to the bottom right (light, dark side, body). The names of the parts are on top of fans-nfl.js. */
(function(){
  "use strict";
  if (window.FANS) return;
  const el = t => document.createElement(t), NS = "http://www.w3.org/2000/svg", INK = "#123a2c", MID = "#2c6650", RIM = "#d9e4c9", NAVY = "#0b1d15", W = "#fbf6eb";

  /* ---------- pens ---------- */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => { a = rgb(a); b = rgb(b); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
  const lum = h => { const v = rgb(h); return (.299 * v[0] + .587 * v[1] + .114 * v[2]) / 255; };
  /* every part is kept as text. lay() writes what a drawing needs into the page, once. photo() takes it along in its own file */
  let defs; const LIB = new Map(), IN = new Set(), put = (id, s) => { LIB.set(id, s); }, text = l => l.map(k => LIB.get(k)).join("");
  let dress = () => { dress = () => {}; const st = el("style"); st.textContent = CSS; document.head.append(st); };
  const parts = (s, not = new Set()) => { const got = new Set(); for (const [, k] of s.matchAll(/#(f[a-z]\w*)/g)) if (LIB.has(k) && !got.has(k) && !not.has(k)) got.add(k); return [...got]; };
  const lay = s => { dress(); const l = parts(s, IN); if (l.length){ if (!defs){ defs = svg(1, 1, "", ""); defs.append(document.createElementNS(NS, "defs")); defs.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; document.body.prepend(defs); } l.forEach(k => IN.add(k)); defs.firstChild.insertAdjacentHTML("beforeend", text(l)); } return s; };
  /* light, body, dark side */
  const MAT = {brass:["#f8e9bf", "#d0a860", "#7a582b"], cream:["#fffaf0", "#eae0c8", "#8f8a70"], clay:["#f2bda8", "#bf5a45", "#64271d"], slate:["#d3e1e0", "#7b9ca5", "#3a525b"], ox:["#e2a898", "#8c4336", "#47201a"], sage:["#e8f2dd", "#9cba9b", "#4b6a55"], copper:["#f3c79b", "#ab6637", "#592b15"], felt:["#86b39c", "#2f6049", "#17392b"], wood:["#c49a69", "#6c4a30", "#35231a"], tob:["#d6b88e", "#846341", "#433020"], night:["#8fb5a0", "#173428", "#0b1d15"], peach:["#f8dcc0", "#d99a68", "#8a4f2d"]}, CLUB = {};
  const r1 = v => Math.round(v * 10) / 10, mat = m => MAT[m] || CLUB[m] || (CLUB[m] = [mix(m, W, lum(m) < .2 ? .46 : .6), m, mix(m, NAVY, lum(m) > .5 ? .5 : .56)]);
  const pos = (d, x, y, a, s, m) => { a = (a || 0) * Math.PI / 180; s = s === undefined ? 1 : s; m = m || 1; const c = Math.cos(a), z = Math.sin(a); return d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (q, u, v) => { u = u * s * m; v = v * s; return r1(x + u * c - v * z) + " " + r1(y + u * z + v * c); }); };
  const ell = (x, y, a, b) => { const k = .5523; return "M" + [x - a, y].map(r1).join(" ") + [[[x - a, y - b * k], [x - a * k, y - b], [x, y - b]], [[x + a * k, y - b], [x + a, y - b * k], [x + a, y]], [[x + a, y + b * k], [x + a * k, y + b], [x, y + b]], [[x - a * k, y + b], [x - a, y + b * k], [x - a, y]]].map(c => "C" + c.map(q => q.map(r1).join(" ")).join(" ")).join("") + "Z"; }, circ = (x, y, r) => ell(x, y, r, r);
  const box = (x, y, w, h, r = 2) => `M${r1(x + r)} ${r1(y)}L${r1(x + w - r)} ${r1(y)}Q${r1(x + w)} ${r1(y)} ${r1(x + w)} ${r1(y + r)}L${r1(x + w)} ${r1(y + h - r)}Q${r1(x + w)} ${r1(y + h)} ${r1(x + w - r)} ${r1(y + h)}L${r1(x + r)} ${r1(y + h)}Q${r1(x)} ${r1(y + h)} ${r1(x)} ${r1(y + h - r)}L${r1(x)} ${r1(y + r)}Q${r1(x)} ${r1(y)} ${r1(x + r)} ${r1(y)}Z`;
  const dots = l => l.map(q => circ(q[0], q[1], q[2])).join(""), flip = d => d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (q, u, v) => r1(-u) + " " + v);
  /* one path, one name: the same shape stands in the page once, whoever uses it */
  const NAME = new Map(), name = d => { let k = NAME.get(d); if (!k){ k = "fn" + NAME.size.toString(36); NAME.set(d, k); put(k, `<path id="${k}" d="${d}"/>`); } return k; };
  const P = (d, f, x) => `<path d="${d}" fill="${f}"${x ? " " + x : ""}/>`, L = (d, c, w, x) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${r1(w)}" stroke-linecap="round" stroke-linejoin="round"${x ? " " + x : ""}/>`;
  const use = (k, v, f, more) => `<use href="#${k}"${v ? ` x="${r1(v)}" y="${r1(v * 1.18)}"` : ""} ${more || ""}fill="${f}"/>`, rope_ = (k, v, c, w) => `<use href="#${k}"${v ? ` x="${r1(v)}" y="${r1(v * 1.18)}"` : ""} fill="none" stroke="${c}" stroke-width="${r1(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const lit = (d, m, k = 1.5) => { const q = mat(m), i = name(d); return use(i, -2.1 * k, q[0]) + use(i, 0, q[2]) + use(i, -1.3 * k, q[1]); }, rope = (d, m, w, k = 1.3) => { const q = mat(m), i = name(d); return rope_(i, -1.9 * k, q[0], w) + rope_(i, 0, q[2], w) + rope_(i, -1.1 * k, q[1], w); };
  const man = (d, k = 1.3) => { const i = name(d); return use(i, -1.1 * k, RIM) + use(i, 0, MID) + use(i, 1.7 * k, INK); };

  /* ---------- the outfits: two files, one a league, when the first game of that league needs them. They call add() ---------- */
  const WEAR = {};
  /* hats more than one of them needs. All of them in the units of the head (60 high), looking to the right */
  const WEST = (c, b) => [["M-23 -16C-26.5 -36 -23 -50 -11 -52C-4 -53 -1 -48.5 5 -50C15 -52.5 22 -38 22.5 -16Z", c], ["M-25 -27C-10 -23.5 8 -23.5 22 -27.5L22.8 -17C8 -14 -10 -14 -24.5 -16Z", b], ["M-54 -23C-46 -12 -32 -15.5 -20 -18C-6 -20.5 8 -20.5 22 -18C34 -15.5 47 -12 57 -25C55 -7 36 -3.5 18 -5C4 -6.5 -10 -6 -22 -4.5C-39 -3 -53 -7 -54 -23Z", c]], BEANIE = (c, b, p) => [["M22.5 -14C24 -32 12 -43 -4 -43C-21 -43 -31 -30 -30.5 -10Z", c], ["M25 -9C26.2 -13.5 25.7 -18 24 -21.5C8 -28.5 -14 -27.5 -30.5 -18.5C-32.7 -14 -32.7 -9 -31.5 -4.5C-14 -14.5 8 -15 25 -9Z", b], [circ(-7, -47.5, 7.5), p || b]], CAP = (c, b) => [["M19 -20C31 -21 41 -17 46 -8C38 -11 28 -11.5 19 -11Z", b || c], ["M-29.5 -7C-32 -28 -20 -41 -4 -41.500C13 -42 23.5 -32 22.5 -13.5C6 -18.5 -14 -17 -29.5 -7Z", c]], HOOD = c => [["M-30.5 -6C-34 -28 -20 -39 -4 -39C14 -39 24 -29 22.5 -13C6 -18 -14 -16 -30.5 -6Z", c]], BRIM = (y = 0) => pos("M-44 -10C-38 -18 -28 -19 -20 -20C-6 -22 10 -22 22 -19C32 -17 38 -13 42 -6C32 -10 12 -11 0 -10.500C-16 -10 -32 -8 -44 -4Z", 0, y);
  const PENS = {pos, ell, circ, box, dots, flip, WEST, BEANIE, CAP, HOOD, BRIM, word:(...a) => window.ART && ART.word ? ART.word(...a) : "M0 0Z"}, way = {}, load = (lg, fn) => { if (WEAR[lg]) return fn(); (way[lg] = way[lg] || new Promise(ok => { const s = el("script"); s.src = lg === "nba" ? "/fans-nba.js" : "/fans-nfl.js"; s.onload = ok; document.head.append(s); })).then(() => { if (WEAR[lg]) fn(); }); };
  const add = (lg, fn) => { WEAR[lg] = fn(PENS); };
  /* only the last question counts while the file is on its way */
  const later = (at, lg, fn) => { at._late = fn; load(lg, () => { const f = at._late; at._late = null; if (f) f(); }); };
  /* nobody's team yet */
  const NONE = {h:BEANIE("felt", "cream")};
  const team = (lg, t) => (window.ART && ART.team ? ART.team(t, lg) : null) || {c1:"#487762", c2:"#eee8da", c3:"#90ae9f", n:"#eee8da", o:"", g:"#90ae9f", nick:t, city:""};
  const has = (lg, t) => !!WEAR[lg] && Object.prototype.hasOwnProperty.call(WEAR[lg], t), wear = (lg, t) => has(lg, t) ? WEAR[lg][t] : NONE;

  /* ---------- the man. Head: the same profile as in the kit of stickers.js ---------- */
  const HEAD = "M-4 -33C7 -34.5 17.5 -30.5 20.6 -22.5C21.2 -20.8 20.6 -19.5 19.7 -18.8C20.7 -15 19.9 -9.5 19.7 -5.8C21.2 -1.3 24 2.3 25.6 5.3C26.4 7.3 24.7 8.6 21.9 9C21.7 10.4 22.2 11.6 21.9 12.9C21.6 13.9 20.9 14.3 20.7 15C21 15.9 21.2 16.8 20.8 18C20.5 19.3 19.7 20 19.7 21.6C19.9 24.4 19.3 27.4 15.6 29C10 30.8 3 27.6 -2.5 22.6C-8 20 -16 18.5 -20.5 13C-27 5 -30 -5.5 -27.6 -15C-24.5 -27 -15 -32.4 -4 -33Z", EAR = "M-6.5 3.5C-10 -2 -8.5 -9 -4 -8.8C0.5 -8.5 0.8 -3.5 -1.8 -1.2C-3.5 0.3 -2.6 3 -4.2 4.6", NECK = "M-24 2C-22 14 -22 24 -27 42L16 42C8 36 5 28 6 17Z";
  const FIST = "M-8.5 -5C-7 -10 5 -10.5 8 -6.5C10.5 -2 10 6 4.5 8.5C-2 10.5 -8.5 7.5 -9.5 2Z", OPEN = "M-7 11C-9 4 -9 0 -9.5 -4C-14 -8 -15.500 -12 -13.5 -13.5C-11 -14.500 -8.500 -11 -6.500 -8.500C-7.500 -15 -8 -20 -5.500 -20.5C-3 -21 -2.5 -15 -1.5 -10.500C-1.500 -17 -1 -23 1.500 -23C4 -23 3.500 -16 3.5 -10.500C4.500 -16 5.500 -21 7.500 -20.500C10 -20 8.500 -13 8 -8C9.500 -12 11 -15.500 13 -14.500C15 -13.500 12.500 -6 11 -1C10 4 8.500 8 7.500 11Z";
  /* an arm from the shoulder to where the hand has to be: two bones, the elbow finds itself. cap: as far as the sleeve goes */
  const turn = p => { let a = 0; p.forEach((q, i) => { const n = p[(i + 1) % p.length]; a += q[0] * n[1] - n[0] * q[1]; }); return a < 0 ? p.slice().reverse() : p; }, bone = (a, b, u, v) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]), x = Math.sin(t), y = Math.cos(t); return "M" + turn([[a[0] - x * u, a[1] + y * u], [b[0] - x * v, b[1] + y * v], [b[0] + x * v, b[1] - y * v], [a[0] + x * u, a[1] - y * u]]).map(q => q.map(r1).join(" ")).join("L") + "Z"; };
  const limb = (S, H, out, q) => { const A = 40, B = 37; let dx = H[0] - S[0], dy = H[1] - S[1], d = Math.hypot(dx, dy) || 1; if (d > A + B - 1){ const k = (A + B - 1) / d; dx *= k; dy *= k; d = A + B - 1; } if (d < 14) d = 14; const c = (A * A + d * d - B * B) / (2 * A * d), t = Math.atan2(dy, dx) + out * Math.acos(Math.max(-1, Math.min(1, c))), E = [S[0] + A * Math.cos(t), S[1] + A * Math.sin(t)], h = [S[0] + dx, S[1] + dy], C = [S[0] + (E[0] - S[0]) * .62, S[1] + (E[1] - S[1]) * .62];
    return {E, h, t:Math.atan2(h[1] - E[1], h[0] - E[0]) * 180 / Math.PI + 90, skin:bone(S, E, 9.5, 8) + circ(E[0], E[1], 8) + bone(E, h, 8, 5.4) + circ(h[0], h[1], 5.4), cap:circ(S[0], S[1], q ? 15.500 : 13) + bone(S, C, q ? 15.500 : 13, 14), edge:[C, t]}; };
  /* mood: the head [x y turn], the right hand [x y] and how the thing in it leans, the left hand [x y], which way the elbows go, how he moves */
  const MOOD = {hope:{H:[0, 0, 0], R:[128, 113], a:6, L:[13, 178], m:"bob"}, up:{H:[0, -1, -9], R:[127, 66], a:8, L:[2, 84], m:"bop"}, smug:{H:[-2, 0, -12], R:[126, 116], a:10, L:[33, 158], hip:1, m:"bop"}, down:{H:[5, 6, 20], R:[126, 148], a:66, L:[14, 180], m:"bob"}, nail:{H:[2, 2, 5], R:[91, 97], L:[14, 178], face:1, m:"shake"}, hide:{H:[4, 6, 15], R:[93, 78], L:[14, 178], face:1, m:"duck"},
    goal:{H:[0, -2, -15], R:[117, 46], a:4, L:[12, 46], m:"jump"}, lost:{H:[7, 10, 30], R:[104, 184], L:[16, 184], m:"sigh"}, won:{H:[0, -2, -11], R:[122, 52], a:10, L:[6, 56], m:"dance"}, leave:{H:[4, 5, 14], R:[122, 140], a:0, L:[16, 184], m:"walk"}, sleep:{H:[7, 10, 32], R:[104, 184], L:[16, 184], low:1, m:"sigh"}};
  const SPOT = "fnspot", ROUND = "fnround"; put(SPOT, `<radialGradient id="${SPOT}" cx=".34" cy=".26" r=".86"><stop offset="0" stop-color="#7aa98f"/><stop offset="1" stop-color="#467560"/></radialGradient>`); put(ROUND, `<clipPath id="${ROUND}"><path d="M-90 -90L240 -90L240 96L147 96C147 136 115 168 75 168C35 168 3 136 3 96L-90 96Z"/></clipPath>`);
  const LIGHT = circ(75, 96, 72);
  /* what a fan can hold instead, in the colors of his club */
  const two = c => lum(c.c1) < .12 && lum(c.c2) > .2 ? [c.c2, c.c1] : [c.c1, Math.abs(lum(c.c2) - lum(c.c1)) > .12 ? c.c2 : c.c3 || W];
  const HOLD_ = {flag:(A, B) => [[box(-2, -66, 4, 84, 2), "wood"], ["M2 -66C14 -74 26 -58 42 -66L42 -34C26 -26 14 -42 2 -34Z", A], ["M2 -54C14 -62 26 -46 42 -54L42 -44C26 -36 14 -52 2 -44Z", B, 0]], foam:(A, B) => [["M-14 10L-15 -12C-22 -18 -20 -28 -13 -29C-10 -30 -8 -28 -7 -26L-7 -56C-7 -67 9 -67 9 -56L9 -31C16 -35 23 -28 22 -18C21 -6 18 2 14 10Z", A], ["M-7 -12L9 -12M-7 -4L10 -4", B, 3]], pom:(A, B) => [[dots([[-12, -14, 10], [0, -22, 11], [12, -13, 10], [-9, -2, 9], [9, -2, 9], [0, -11, 10]]), A], ["M-12 -14L-4 -8M0 -24L0 -12M13 -14L5 -8", B, 3]]};
  /* a list of pieces: [path, material] with its light, [path, color, 0] flat, [path, material or color, width] a line */
  const piece = (q, at, k) => { const d = at(q[0]), w = q[2]; return w === undefined ? lit(d, q[1], k) : w === 0 ? P(d, MAT[q[1]] ? MAT[q[1]][1] : q[1], q[3]) : MAT[q[1]] && !q[3] ? rope(d, q[1], w * (q.z || 1), k) : L(d, MAT[q[1]] ? MAT[q[1]][1] : q[1], w, q[3]); }, all = (l, at, k, z) => (l || []).map(q => { if (z && q[2]) q = Object.assign(q.slice(), {2:q[2] * z}); return piece(q, at, k); }).join("");

  /* one fan as svg inside. look: {hold:"flag"|"foam"|"pom"|"none", head:"beanie"|"none", left: he looks the other way}. s: the head, x y: where it sits */
  function guy(lg, t, mood, look = {}, cut = ""){
    const o = wear(lg, t), c = team(lg, t), q = MOOD[mood] || MOOD.hope, bare = look.head === "none", plain = bare || look.head === "beanie", hold = look.hold, [A, B] = two(c), nba = lg === "nba", gone = mood === "leave", m = (look.left ? -1 : 1) * (gone ? -1 : 1), X = x => m < 0 ? 150 - x : x, S = .92, NO = look.no || o.no || 1, hx = 66 + q.H[0], hy = 72 + q.H[1];
    const at = (d, x = 0, y = 0, a = 0) => { const r = (q.H[2] + (o.tilt || 0)) * Math.PI / 180, nx = -10, ny = 20, dx = (x - nx) * S, dy = (y - ny) * S, px = hx + nx * S + dx * Math.cos(r) - dy * Math.sin(r), py = hy + ny * S + dx * Math.sin(r) + dy * Math.cos(r); return pos(d, X(px), py, m * (q.H[2] + (o.tilt || 0) + a), S, m); }, on = d => m < 0 ? pos(d, 150, 0, 0, 1, -1) : d;
    const both = o.both && !plain && !hold, item = q.face || gone || hold === "none" || plain && !hold || /lost|sleep/.test(mood) ? null : hold ? HOLD_[hold](A, B) : o.r, RA = limb([94, 119], o.at && !hold && !plain && /hope|smug/.test(mood) ? o.at : q.R, q.face || o.hang && !hold && !plain && /hope|smug/.test(mood) ? -1 : 1, !nba), LA = limb([24, 119], q.L, q.hip ? 1 : q.L[1] < 100 ? -1 : 1, !nba), nude = o.bare && !plain;
    const sleeve = l => nba || nude ? "" : lit(on(l.cap), c.c1, 1.2) + L(on("M" + [-1, 1].map(k => [r1(l.edge[0][0] - Math.sin(l.edge[1]) * 11 * k), r1(l.edge[0][1] + Math.cos(l.edge[1]) * 11 * k)].join(" ")).join("L")), B, 3.600), hand = (l, d, a) => man(pos(d, X(l.h[0]), l.h[1], m * (a === undefined ? l.t : a), 1, m), 1.1);
    /* the jersey: shirt or tank, its dark side, the number */
    const shirt = nude ? man(on("M42 101C34 107 26 107 20 112C11 119 12 128 13 140L14 270L104 270L105 140C106 128 105 119 97 112C92 107 84 106 76 101Z")) : nba ? man(on("M42 101C34 107 26 107 20 112C11 119 12 128 13 140L105 140C106 128 105 119 97 112C92 107 84 106 76 101Z")) + lit(on("M34 105L42 103C46 117 71 117 76 102L84 104C85 116 92 124 101 129L101 270L17 270L17 129C26 124 33 116 34 105Z"), c.c1) + L(on("M42 104C47 117 70 117 75.500 103M33 106C32 116 26 124 17 129M84 105C85 116 92 124 100.500 128.500"), B, 2.800) : lit(on("M42 103C48 111 70 111 76 102C85 105 93 107 98 112C103 118 103 124 102 134C100 160 100 200 101 270L16 270C17 200 17 160 15 134C14 124 14 118 20 112C26 107 34 106 42 103Z"), c.c1) + L(on("M42.500 104.500C48 111.500 64 112 71 107.500"), B, 3.200);
    const num = nude || !(window.ART && ART.word) ? "" : (d => (c.o ? `<path d="${d}" fill="${c.n}" stroke="${c.o}" stroke-width="4" stroke-linejoin="round" paint-order="stroke"/>` : P(d, c.n || B)))(ART.word(String(NO), X(58), nba ? 126 : 123, 33, NO > 9 ? 42 : 26, (a, b) => [r1(a), r1(b)], 10)), dark = nude ? "" : P(on(nba ? "M84 118C90 124 95 127 99 129L99 270L82 270C88 200 90 150 84 118Z" : "M86 106C92 108 96 110 98 113C102 118 102 124 101 134C99 160 99 200 99 270L83 270C90 200 92 150 86 106Z"), NAVY, 'opacity=".26"');
    const top = plain ? (bare ? "" : all(BEANIE(A, B), at)) : all(o.h, q.low && !o.stay ? d => at(d, 5, 9, 12) : at, 1.5, S), held = (l, a, list) => list.map(x => x[3] === "sign" ? P(pos(x[0], X(l.h[0]), l.h[1], m * a, 1, 1), x[1]) : all([x], d => pos(d, X(l.h[0]), l.h[1], m * a, 1, m), 1.5)).join(""), keys = gone ? all([[circ(0, 8, 6), "brass", 2.600], ["M-2 14L-6 30L-1 30L3 15Z", "brass"]], d => pos(d, X(RA.h[0]), RA.h[1], 0, 1, m), .9) : "";
    const rest = plain ? "" : "b", fore = item || (both ? o.r : null);
    const own = o.nohand && item && !hold, thing = fore ? held(RA, item ? (o.hang && !hold ? 0 : q.a || 0) : 0, fore) : "", G = s => cut && s ? `<g ${cut}>${s}</g>` : s;
    return G((rest ? all(o.b, on) : "") + (both && !q.hip ? held(LA, -(q.a || 0) * (q.R[1] < 100 ? 1 : 1), o.r.map(x => [flip(x[0]), ...x.slice(1)])) : "") + man(on(LA.skin), 1.1) + (both ? "" : hand(LA, q.L[1] < 100 && !/up/.test(mood) ? OPEN : FIST)) + sleeve(LA)
      + (rest ? all(o.m, at) : "") + shirt + num + dark + (rest ? all(o.c, on) : "") + man(pos(NECK, X(hx - q.H[0] * .5), hy - q.H[1] * .4, 0, S, m), 1.2) + man(at(HEAD), 1.3) + L(at(EAR), "#3b7a62", 1.900) + (rest ? all(o.x, at, 1.2, S) : "") + top + (rest ? all(o.n, on) : "")) + (own ? "" : thing)
      + G(man(on(RA.skin), 1.1) + sleeve(RA)) + (own ? thing : q.face ? hand(RA, OPEN, mood === "hide" ? -62 : -40) : hand(RA, item || gone ? FIST : q.R[1] < 100 ? OPEN : FIST)) + keys;
  }
  const svg = (w, h, cls, html) => { const s = document.createElementNS(NS, "svg"), a = {viewBox:`0 0 ${w} ${h}`, class:cls, "aria-hidden":"true", focusable:"false"}; for (const k in a) s.setAttribute(k, a[k]); s.innerHTML = html; return s; }, body = s => `<g>${s}</g>`, CUT = `clip-path="url(#${ROUND})"`, lamp = s => P(LIGHT, `url(#${SPOT})`) + s;

  /* a fan as a picture made here: one node, not a hundred, with room for flags. face() waits for the new one, so nobody is gone for a moment */
  const SHOT = {}, photo = (lg, t, mood, look = {}) => { const k = [lg, t, mood, look.hold, look.head, look.left ? 1 : 0, look.no].join(); if (!SHOT[k]){ const s = body(guy(lg, t, mood, look)); SHOT[k] = URL.createObjectURL(new Blob([`<svg xmlns="${NS}" width="264" height="300" viewBox="-57 -52 264 300"><defs>${text(parts(s))}</defs>${s}</svg>`], {type:"image/svg+xml"})); } return SHOT[k]; };
  const face = (p, u, plan) => { const n = p.s.firstChild, go = () => { if (p.u === u) n.setAttribute("href", u); }; if (n.localName !== "image") return plan(); if (p.u === u) return; const first = !p.u; p.u = u; n.onerror = plan; if (first) return go(); const i = new Image(); i.onload = i.onerror = go; i.src = u; };

  /* ---------- who is in the crowd: always the same people for the same words ---------- */
  const dice = words => { let a = 2166136261; for (const c of String(words)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const ROWS = [[], [1], [1, 1], [2, 1], [2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [4, 3, 2]], HOLD = ["flag", "foam", "", "pom", "flag", "", "foam", "none"];
  /* the first one is the best dressed and stands next to the score. x and y: parts of the box (y up from the ground), z: his size */
  function people(lg, t, o = {}){
    const n = Math.max(1, Math.min(9, o.n || 5)), d = dice([lg, t, o.seed || "", o.side || ""].join(" ")), rows = ROWS[n], out = [], turn = Math.floor(d() * HOLD.length), inner = o.side === "h" ? 0 : 1;
    rows.forEach((m, r) => { for (let i = 0; i < m; i++){ const x = m === 1 ? (r ? .5 : o.side ? (inner ? .62 : .38) : .5) : r ? (i + .5) / m : i / (m - 1); out.push({r, x:Math.max(0, Math.min(1, x + (r || m === 1 ? (d() - .5) * .14 : 0))), y:r * .2 + d() * .03, z:[1, .84, .7][r] * (.95 + d() * .07)}); } });
    if (n === 2) Object.assign(out[1], {x:inner ? .06 : .94});
    out.sort((a, b) => a.r - b.r || (inner ? b.x - a.x : a.x - b.x));
    return out.map((p, i) => (p.late = d(), p)).map((p, i) => Object.assign(p, {i, look:i === 0 ? {} : Object.assign({no:3 + Math.floor(p.late * 94)}, i % 3 === 2 ? {head:"beanie", hold:HOLD[(turn + i) % 8] || "flag"} : {hold:i % 4 === 1 && n > 2 ? "" : HOLD[(turn + i) % 8]})}));
  }
  /* one feeling for the crowd, but not everybody shows it the same way */
  const MIX = {hope:"hope hope smug hope up", up:"up up smug up goal", smug:"smug up smug won up", down:"down nail down hide down", nail:"nail nail hide nail nail", hide:"hide down hide nail down", goal:"goal goal won goal goal", lost:"lost leave lost  lost   lost ", won:"won won goal won won", leave:"lost leave  leave hide  leave  lost", sleep:"sleep sleep hope sleep sleep", ouch:"hide nail hide down nail"};      /* two spaces: one of them is gone */
  const feel = (m, i) => { const l = (MIX[m] || MIX.hope).split(" "); return l[i % l.length]; };
  /* who won has somebody on the shoulders */
  const lift = (l, m, i) => m === "won" && i === 0 && l.length > 2 ? {x:l[1].x, y:l[1].z * .44, z:l[0].z * .85} : null;

  const off = g => g.state === "off" || /postpone|cancel|suspend/i.test(String(g.clock || ""));
  function read(g, lg){
    const c = String(g.clock || ""), a = g.away.score, h = g.home.score, st = off(g) ? "off" : g.state, nba = lg === "nba"; if (st === "off") return {a:"sleep", h:"sleep"}; if ((st !== "in" && st !== "post") || typeof a !== "number" || typeof h !== "number") return {a:"hope", h:"hope"};
    const d = h - a, by = Math.abs(d), up = d > 0 ? "h" : "a", say = (win, lose) => up === "h" ? {a:lose, h:win} : {a:win, h:lose}; if (st === "post") return d ? say("won", "lost") : {a:"down", h:"down"};
    const q = /OT/.test(c) ? 5 : /4th/.test(c) ? 4 : /3rd/.test(c) ? 3 : /half|2nd/i.test(c) ? 2 : 1, m = /^(\d+):(\d+)/.exec(c), min = m ? +m[1] + m[2] / 60 : /^\d+(\.\d+)?\s/.test(c) ? parseFloat(c) / 60 : /^end/i.test(c) ? 0 : 15;
    if ((q === 5 || (q === 4 && min <= (nba ? 4 : 7))) && by <= (nba ? 6 : 8)) return {a:"nail", h:"nail"}; if (!by) return {a:"hope", h:"hope"};
    if (by >= (nba ? [99, 40, 30, 25, 18, 99] : [99, 35, 30, 24, 17, 99])[q]) return say("smug", "leave");
    const p = typeof g.chance === "number" ? (d > 0 ? 1 - g.chance : g.chance) : .5 - by / (nba ? 50 : 40); return say(p > .62 ? "hope" : "up", p < .14 ? "hide" : p < .5 ? "down" : "hope");
  }

  /* ---------- a crowd on the page ---------- */
  const calm = () => !!(window.AR && AR.CALM ? AR.CALM.matches : matchMedia("(prefers-reduced-motion:reduce)").matches), watch = window.IntersectionObserver ? new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle("is-on", e.isIntersecting))) : null;
  function crowd(lg, t, o = {}){
    const box = el("div"), all = people(lg, t, o), left = o.side === "h", size = o.size || .76, c = team(lg, t); let base = o.mood || "hope", now = "", back = 0; box.className = "cw cw--" + (o.side || "m"); box.setAttribute("aria-hidden", "true"); dress();
    const men = all.map((p, i) => { const n = el("i"), f = el("b"), s = svg(150, 170, "fan", '<image x="-57" y="-52" width="264" height="300"/>'); f.append(s); n.append(f); n.style.setProperty("--fd", (-p.late * 2).toFixed(2) + "s"); p.n = n; p.s = s; return n; }); all.slice().sort((a, b) => b.r - a.r || b.i - a.i).forEach(p => box.append(p.n));
    const show = m => { if (m === now) return; now = m; all.forEach((p, i) => { const f = feel(m, i), q = lift(all, m, i) || p; p.n.hidden = !f; p.n.className = "m-" + (!f ? "gone" : MOOD[f].m) + (q !== p ? " is-high" : ""); p.n.style.cssText += `;--fx:${(q.x * 100).toFixed(1)}%;--fb:${(q.y * size * 100).toFixed(1)}%;--fz:${(q.z * size * 100).toFixed(1)}%`; const look = left ? {...p.look, left} : p.look; if (f) face(p, photo(lg, t, f, look), () => { p.s.innerHTML = body(lay(guy(lg, t, f, look))); }); }); };
    const paper = () => { if (calm()) return; const l = [c.c1, c.g, "#fbf6eb", c.c2].filter(Boolean), d = el("span"); d.className = "cw__c"; for (let i = 0; i < 16; i++){ const x = el("u"); x.style.cssText = `left:${(6 + i * 5.9).toFixed(1)}%;background:${l[i % l.length]};--fx:${((i * 37) % 60 - 30)}px;--fy:${-(50 + (i * 53) % 60)}%;--fr:${(i * 97) % 540 - 270}deg;animation-delay:${(i % 5) * .05}s`; d.append(x); } box.append(d); setTimeout(() => d.remove(), 2200); };
    show(base); if (watch) watch.observe(box); else box.classList.add("is-on");
    return Object.assign(box, {mood(m){ base = m; if (!back) show(m); return box; }, feels:() => base,
      hit(k){ clearTimeout(back); show(k === "ouch" ? "ouch" : "goal"); if (k !== "ouch") paper(); back = setTimeout(() => { back = 0; show(base); }, 3200); return box; },
      /* me, in front, in the outfit of my team */
      you(){ const p = all[0]; p.look = {}; const l = el("em"); l.textContent = "You"; if (!p.n.querySelector("em")) p.n.firstChild.append(l); box.classList.add("has-you"); now = ""; show(back ? "goal" : base); return box; }});
  }
  /* a crowd inside a bigger svg: x y w h is its box, y the ground */
  const troop = (lg, t, x, y, w, h, o) => { const l = people(lg, t, o), m = o.mood; return l.slice().sort((a, b) => b.r - a.r || b.i - a.i).map(p => { const f = feel(m, p.i), q = lift(l, m, p.i) || p, z = q.z * h * .76 / 170; return f ? `<g transform="translate(${(x + q.x * (w - 150 * z)).toFixed(1)} ${(y - q.y * h * .76 - 170 * z).toFixed(1)}) scale(${z.toFixed(3)})">${body(lay(guy(lg, t, f, o.side === "h" ? {...p.look, left:true} : p.look)))}</g>` : ""; }).join(""); };
  /* both crowds and the score between them, for a picture in the chat */
  function duel(g, lg){
    const m = read(g, lg), on = g.state === "in" || g.state === "post", big = Math.max(g.away.score, g.home.score) > 99 ? 128 : 172, num = (n, x) => `<text class="s-n" x="${x}" y="196" font-size="${big}" text-anchor="middle" fill="#fbf6eb">${n}</text>`, lose = {a:g.state === "post" && g.home.score > g.away.score, h:g.state === "post" && g.away.score > g.home.score};
    const half = x => P(`M${x - 214} 508C${x - 214} 390 ${x - 118} 294 ${x} 294C${x + 118} 294 ${x + 214} 390 ${x + 214} 508Z`, `url(#${SPOT})`); return svg(1000, 520, "fan fan--duel", lay(half(238) + half(762)) + `<clipPath id="fnrail"><path d="M-20 -60L1020 -60L1020 508L-20 508Z"/></clipPath><g clip-path="url(#fnrail)">` + troop(lg, g.away.t, 0, 508, 476, 336, {n:6, mood:lose.a ? "leave" : m.a, side:"a", seed:g.id}) + troop(lg, g.home.t, 524, 508, 476, 336, {n:6, mood:lose.h ? "leave" : m.h, side:"h", seed:g.id}) + `</g><path d="M14 508L986 508" stroke="#d0a860" stroke-width="4" stroke-linecap="round"/>` + (on ? num(g.away.score, 414) + num(g.home.score, 586) : ""));
  }
  const one = (lg, t, mood, seed) => { const p = seed === undefined || seed === null || seed === "" ? null : people(lg, t, {n:5, seed})[1 + Math.floor(dice(seed)() * 4)], look = typeof seed === "object" && seed ? seed : p ? p.look : {}; return svg(150, 170, "fan", lay(lamp(guy(lg, t, mood || "hope", look, CUT)))); };
  const mine = () => "";
  /* the team I am a fan of, one a league, on this phone only (/me and /fans set it). Without one: the first team with a star on it */
  const my = lg => { try { const f = (AR.store.get("fan") || {})[lg]; if (f) return has(lg, f) ? f : ""; const v = AR.store.get("teams"), l = Array.isArray(v) ? v : v && Array.isArray(v[lg]) ? v[lg].map(t => lg + ":" + t) : [], m = l.map(x => typeof x === "string" ? new RegExp("^" + lg + "\\W?([A-Z]{2,4})$", "i").exec(x) : x && x.t && (x.league || "nfl") === lg ? [0, x.t] : null).find(Boolean), k = m ? String(m[1]).toUpperCase() : ""; return has(lg, k) ? k : ""; } catch (_) { return ""; } };

  /* ---------- both sides of one game, called with every new answer: a new score makes them jump or hide. o.n how many a side, o.size how much of the box one of them fills, o.tap: they can be tapped */
  function stand(A, H, g, lg, o = {}){
    if (!WEAR[lg]) return later(A, lg, () => stand(A, H, g, lg, o));
    const m = read(g, lg), was = A._was, on = g.state === "in", hit = {}; if (was && on && was.id === g.id){ if (g.away.score > was.a) hit.a = 1; if (g.home.score > was.h) hit.h = 1; } A._was = {id:g.id, a:g.away.score, h:g.home.score};
    [["a", A, g.away], ["h", H, g.home]].forEach(([k, box, t]) => {
      const who = window.ART ? ART.abbr(t.t, lg) : t.t; if (!has(lg, who)) return; let c = box._cw;
      if (!c || c.who !== who){ c = box._cw = crowd(lg, who, {n:o.n || 5, size:o.size, mood:m[k], side:k, seed:g.id}); c.who = who; if (my(lg) === who) c.you(mine()); if (o.tap){ const b = el("button"); b.type = "button"; b.className = "cw-b"; b.setAttribute("aria-label", "Cheer with the " + team(lg, who).nick + " fans"); b.append(c); b.onclick = () => { c.hit("goal"); if (window.AR){ AR.snd("crowd"); AR.buzz(12); } }; box.replaceChildren(b); } else box.replaceChildren(c); }
      else c.mood(m[k]); const them = k === "a" ? "h" : "a"; if (hit[k]) c.hit("goal"); else if (hit[them]) c.hit("ouch");
    });
  }
  /* what the picture says. Two teams from one city go by their names */
  function words(g, lg){
    const A = team(lg, g.away.t), H = team(lg, g.home.t), twin = A.city === H.city, m = read(g, lg), a = g.away.score || 0, h = g.home.score || 0, W1 = h > a ? H : A, L1 = h > a ? A : H, is = t => twin ? "The " + t.nick + " are" : t.city + " is", by = Math.abs(a - h);
    if (g.state === "post") return a === h ? {title:"Nobody won. Nobody left.", sub:"It ended " + a + " to " + h + "."} : {title:is(W1) + " dancing", sub:is(L1) + " going home."};
    if (g.state !== "in") return {title:"The fans are here", sub:A.nick + " at " + H.nick + ". Who you got?"};
    if (m.a === "nail") return {title:"Nobody can watch", sub:(by ? AR.plural(by, "point") : "All tied") + " and it is late."}; if (m.a === "leave" || m.h === "leave") return {title:is(L1) + " going home", sub:"And it is not even over."};
    return by ? {title:is(W1) + " jumping", sub:is(L1) + " looking for a scarf to hide behind."} : {title:"All tied up", sub:A.nick + " and " + H.nick + ", " + a + " to " + h + "."};
  }
  const share = (g, lg, label, cls) => AR.shareBtn(label || "Send the crowd", cls || "btn cw-s", {get text(){ const w = words(g.now || g, lg); return w.title + ". " + w.sub; }, get url(){ return location.origin + "/game?id=" + encodeURIComponent(g.id) + "&league=" + lg; }, get poster(){ const n = g.now || g, w = words(n, lg); return {over:n.state === "pre" ? "" : String(n.clock || ""), title:w.title, sub:w.sub, sticker:duel(n, lg), stickerH:530}; }});
  /* the head of /game and the button that sends it. While a game is on, and on a short phone, what comes below counts more: the button stands between the crowds and takes no room */
  function game(head, P, g, lg){
    if (!WEAR[lg]) return later(P, lg, () => game(head, P, g, lg));
    if (P._low === undefined) P._low = innerHeight < 741; const lap = innerWidth > 999, seat = () => { const n = P._row, land = P.fa.parentNode, on = lap || P._low || g.state === "in"; if (n && off(g)) n.remove(); else if (n && n.parentNode !== (on ? land : P.info.parentNode)) on ? land.append(n) : P.info.after(n); }; stand(P.fa, P.fh, g, lg, {n:lap ? 9 : 5, size:.86, tap:true}); if (!P.fa._cw || !P.fh._cw || off(g) && !P._row || !window.STK || !STK.image) return; const sig = [g.state, g.away.score, g.home.score, read(g, lg).a].join();
    seat(); if (P._send){ if (P._sig !== sig){ P._sig = sig; P._keep.now = g; P._send.redraw(); } return; } if (P._wait) return; P._wait = 1; P._sig = sig; const keep = P._keep = {id:g.id, now:g};
    setTimeout(() => { if (!P.info.isConnected) return; P._send = share(keep, lg, "Send the crowd", "btn btn--small cw-s"); P.info.after(P._row = h1("div", "cw-r", P._send)); seat(); }, 1600);
  }
  const h1 = (tag, cls, ...kids) => { const n = el(tag); n.className = cls; n.append(...kids); return n; };

  const CSS = `.cw-b{position:absolute;inset:0;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;border-radius:11px}.stg .stg__land:has(.cw){height:112px}.cw-r{display:flex;justify-content:center;padding:0 14px 18px}.stg__land .cw-r{position:absolute;left:0;right:0;bottom:7px;padding:0;z-index:4;pointer-events:none}.stg__land .cw-s{pointer-events:auto}@media (max-width:999px){.stg .stg__land:has(.cw){height:92px}.stg.is-in .stg__land:has(.cw){height:84px}.stg.is-post .stg__land:has(.cw){height:108px}.stg__land .cw-s{width:46px;height:46px;min-width:0;padding:0;gap:0;border-radius:50%;font-size:0}.stg__land .cw-s svg{width:21px;height:21px;margin:0}}@media (max-width:999px) and (max-height:740px){.stg.is-in .stg__land:has(.cw){height:68px;margin-top:-6px}}.cw-s{min-height:44px}
.fan{display:block;width:100%;height:100%;overflow:visible}.cw{position:absolute;inset:0;isolation:isolate;pointer-events:none;clip-path:inset(-140px -40px 0)}.cw::before{content:"";position:absolute;z-index:-1;left:50%;bottom:0;height:86%;aspect-ratio:2/1;max-width:98%;translate:-50% 0;border-radius:999px 999px 0 0;background:radial-gradient(90% 120% at 34% 20%,#7aa98f,#467560 88%)}.cw>i{position:absolute;left:var(--fx);bottom:var(--fb);height:var(--fz);aspect-ratio:15/17;translate:calc(var(--fx)*-1) 0;font-style:normal}.cw>i[hidden]{display:none}.cw>i>b{display:block;width:100%;height:100%;transform-origin:50% 96%;font-weight:400}
.cw em{position:absolute;left:50%;top:7px;translate:-50% -100%;padding:2px 7px;border-radius:7px;background:#e2dbd1;color:#172920;font:700 12px/1.35 var(--ui,ExileText),sans-serif;font-style:normal;white-space:nowrap;z-index:2}.cw>i:has(em){z-index:3}.cw>.is-high em{top:104%}
.cw.is-on>.m-bob>b{animation:fn-bob 1.5s ease-in-out var(--fd) 14 alternate}.cw.is-on>.m-bop>b{animation:fn-bop .62s ease-in-out var(--fd) 18 alternate}.cw.is-on>.m-shake>b{animation:fn-shake .16s linear var(--fd) 60 alternate}.cw.is-on>.m-duck>b{animation:fn-duck 1.9s ease-in-out var(--fd) 8}.cw.is-on>.m-jump>b{animation:fn-jump .56s cubic-bezier(.3,0,.5,1) var(--fd) 14}.cw.is-on>.m-dance>b{animation:fn-dance .9s ease-in-out var(--fd) 14}.cw.is-on>.m-sigh>b{animation:fn-sigh 3.2s ease-in-out var(--fd) 6}.cw.is-on>.m-walk{animation:fn-out 11s linear var(--fo,var(--fd)) infinite}.cw.is-on>.m-walk>b{animation:fn-waddle .5s ease-in-out infinite alternate}
.cw{--fw:150%}.cw--a{--fw:-150%}
@keyframes fn-bob{to{transform:translateY(-2%)}}@keyframes fn-bop{from{transform:none}to{transform:translateY(-5%)}}@keyframes fn-shake{from{transform:translateX(-.6%)}to{transform:translateX(.6%)}}@keyframes fn-duck{0%,60%,100%{transform:none}70%,90%{transform:translateY(7%)}}
@keyframes fn-jump{0%,100%{transform:none}50%{transform:translateY(-14%)}}@keyframes fn-dance{0%,100%{transform:translateX(-2%)}50%{transform:translateX(2%) translateY(-5%)}}@keyframes fn-sigh{50%{transform:translateY(2%)}}@keyframes fn-waddle{from{transform:translateY(-1%)}to{transform:translateY(1%)}}
@keyframes fn-out{0%,30%{transform:none;opacity:1}78%{transform:translateX(var(--fw));opacity:1}86%{transform:translateX(var(--fw));opacity:0}87%{transform:none;opacity:0}100%{transform:none;opacity:1}}
.cw__c{position:absolute;inset:0}.cw__c u{position:absolute;bottom:55%;width:7px;height:10px;border-radius:2px;opacity:0;animation:fn-paper 1.7s cubic-bezier(.2,.7,.5,1) both}@keyframes fn-paper{0%{opacity:1;transform:none}45%{opacity:1;transform:translate(var(--fx),calc(var(--fy)*8)) rotate(calc(var(--fr)*.6))}100%{opacity:0;transform:translate(calc(var(--fx)*1.5),60px) rotate(var(--fr))}}
@media (max-width:759px){.sc-g[data-t="Final"] .gm__fan{bottom:35px}}
.calm .cw *{animation:none!important}@media (prefers-reduced-motion:reduce){.cw *{animation:none!important}}`;

  window.FANS = {one, crowd, read, duel, stand, game, share, words, people, feel, mine, my, has, lamp, moods:Object.keys(MOOD), get all(){ return {nfl:Object.keys(WEAR.nfl || {}), nba:Object.keys(WEAR.nba || {})}; }, add, load, inside:(lg, t, mood, look, light) => lay(light ? lamp(guy(lg, t, mood, look || {}, CUT)) : guy(lg, t, mood, look || {})), photo, body};
})();
