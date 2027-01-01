/* QR codes, made here so no other company sees who gets invited where. A link goes in, a drawing comes out.
     QR.svg("https://www.joinexile.com/knockout", {quiet:4, dark:"#0b1d15", light:"#fbf6eb", label:"Scan to join"})   an svg node, as sharp on a TV as on a phone
     QR.make(text)     {size, version, mask, at(row, col)}, for a page that wants to draw the squares itself
   Bytes only, error correction M (a finger on the glass or a shiny TV may hide about 15 of 100 squares), versions 1 to 10, up to 213 bytes.
   Tested against two decoders that are not ours. The light border (quiet) is part of the code: never draw anything on it.
   And at the end of this file, the other thing that says "this is our group" from across a room: its crest.
     CREST.svg(group.id)   a node, square, good from 30 pixels, and good for STK.image. Needs stickers.js */
(function(){
  "use strict";
  /* for error correction M, version 1 to 10: [check words in a block, [blocks, data words in each], ...] */
  const M = [null, [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]], [16, [4, 27]], [18, [4, 31]], [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]], [26, [4, 43], [1, 44]]];
  const EYES = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];      /* where the small squares sit */
  const room = v => M[v].slice(1).reduce((s, [n, k]) => s + n * k, 0), big = v => v < 10 ? 8 : 16;                                /* how many data words fit, and how many bits say how long the text is */

  /* the arithmetic of the check words: numbers from 0 to 255 where adding is xor (x^8 + x^4 + x^3 + x^2 + 1) */
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++){ EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
  function check(data, n){
    let g = [1]; for (let i = 0; i < n; i++){ const t = new Array(g.length + 1).fill(0); g.forEach((c, j) => { t[j] ^= c; t[j + 1] ^= mul(c, EXP[i]); }); g = t; }
    const r = data.concat(new Array(n).fill(0)); for (let i = 0; i < data.length; i++){ const k = r[i]; if (k) for (let j = 1; j <= n; j++) r[i + j] ^= mul(g[j], k); } return r.slice(data.length);
  }

  function words(bytes, v){
    const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); }, all = room(v) * 8;
    put(4, 4); put(bytes.length, big(v)); bytes.forEach(b => put(b, 8)); put(0, Math.min(4, all - bits.length)); while (bits.length % 8) bits.push(0);
    const out = []; for (let i = 0; i < bits.length; i += 8) out.push(bits.slice(i, i + 8).reduce((s, b) => s << 1 | b, 0)); for (let i = 0; out.length < room(v); i++) out.push(i % 2 ? 17 : 236);
    const [n, ...sets] = M[v], A = [], B = []; let at = 0; sets.forEach(([k, len]) => { for (let i = 0; i < k; i++){ const d = out.slice(at, at + len); at += len; A.push(d); B.push(check(d, n)); } });
    const mix = []; for (let i = 0; i < Math.max(...A.map(d => d.length)); i++) A.forEach(d => { if (i < d.length) mix.push(d[i]); }); for (let i = 0; i < n; i++) B.forEach(d => mix.push(d[i])); return mix;
  }

  const MASK = [(r, c) => (r + c) % 2 === 0, r => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2 === 0, (r, c) => r * c % 2 + r * c % 3 === 0, (r, c) => (r * c % 2 + r * c % 3) % 2 === 0, (r, c) => ((r + c) % 2 + r * c % 3) % 2 === 0];
  const bch = (v, poly, n) => { let x = v << n; for (let i = 31 - Math.clz32(x); i >= n; i = x ? 31 - Math.clz32(x) : -1) x ^= poly << i - n; return v << n | x; };

  /* everything that is not data: the three big eyes, the small squares, the dotted lines, and the room for the format */
  function frame(v){
    const N = 17 + 4 * v, m = Array.from({length:N}, () => new Uint8Array(N)), used = Array.from({length:N}, () => new Uint8Array(N)), set = (r, c, x) => { if (r >= 0 && c >= 0 && r < N && c < N){ m[r][c] = x ? 1 : 0; used[r][c] = 1; } };
    [[0, 0], [0, N - 7], [N - 7, 0]].forEach(([R, C]) => { for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++){ const d = Math.max(Math.abs(r - 3), Math.abs(c - 3)); set(R + r, C + c, d !== 2 && d !== 4); } });
    const E = EYES[v], last = E.length - 1; E.forEach((R, i) => E.forEach((C, j) => { if ((!i && !j) || (!i && j === last) || (i === last && !j)) return; for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) set(R + r, C + c, Math.max(Math.abs(r), Math.abs(c)) !== 1); }));
    for (let i = 8; i < N - 8; i++){ if (!used[6][i]) set(6, i, i % 2 === 0); if (!used[i][6]) set(i, 6, i % 2 === 0); }
    for (let i = 0; i < 9; i++){ if (!used[8][i]) set(8, i, 0); if (!used[i][8]) set(i, 8, 0); } for (let i = 0; i < 8; i++){ set(8, N - 1 - i, 0); set(N - 1 - i, 8, 0); } set(N - 8, 8, 1);
    if (v > 6){ const x = bch(v, 0x1F25, 12); for (let i = 0; i < 18; i++){ const b = x >> i & 1, a = Math.floor(i / 3), c = i % 3 + N - 11; set(a, c, b); set(c, a, b); } } return {N, m, used, set};
  }
  function format(f, k){
    const x = bch(k, 0x537, 10) ^ 0x5412, N = f.N, b = i => x >> i & 1;                /* error correction M is written as 00, so only the mask's number is left */
    for (let i = 0; i < 6; i++) f.set(i, 8, b(i)); f.set(7, 8, b(6)); f.set(8, 8, b(7)); f.set(8, 7, b(8)); for (let i = 9; i < 15; i++) f.set(8, 14 - i, b(i));
    for (let i = 0; i < 8; i++) f.set(8, N - 1 - i, b(i)); for (let i = 8; i < 15; i++) f.set(N - 15 + i, 8, b(i)); f.set(N - 8, 8, 1);
  }
  /* how hard a finished code is to read: long runs, blocks of one color, shapes that look like an eye, too dark or too light */
  function pain(m, N){
    let p = 0, dark = 0; const line = get => { let run = 1, bits = get(0); for (let i = 1; i <= N; i++){ if (i < N && get(i) === get(i - 1)) run++; else { if (run > 4) p += run - 2; run = 1; } if (i < N){ bits = (bits << 1 | get(i)) & 0x7FF; if (i > 9 && (bits === 0x5D0 || bits === 0x05D)) p += 40; } } };
    for (let i = 0; i < N; i++){ line(j => m[i][j]); line(j => m[j][i]); }
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++){ dark += m[r][c]; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3; }
    return p + 10 * Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N));
  }

  function make(text){
    const bytes = [...new TextEncoder().encode(String(text))]; let v = 1; while (v < 11 && 4 + big(v) + bytes.length * 8 > room(v) * 8) v++; if (v > 10) throw new Error("That link is too long for a code.");
    const f = frame(v), N = f.N, data = words(bytes, v), spots = []; for (let c = N - 1, up = true; c > 0; c -= 2, up = !up){ if (c === 6) c--; for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++){ const r = up ? N - 1 - i : i; if (!f.used[r][c - j]) spots.push([r, c - j]); } }
    let best = null; MASK.forEach((flip, k) => { spots.forEach(([r, c], i) => { f.m[r][c] = (i >> 3 < data.length ? data[i >> 3] >> 7 - (i & 7) & 1 : 0) ^ (flip(r, c) ? 1 : 0); }); format(f, k); const p = pain(f.m, N); if (!best || p < best.p) best = {p, k, m:f.m.map(r => r.slice())}; });
    return {size:N, version:v, mask:best.k, at:(r, c) => !!best.m[r][c]};
  }

  /* One path for all dark squares, whole numbers only, so no hairlines show between them. */
  function svg(text, o){
    o = o || {}; const q = make(text), z = o.quiet === undefined ? 4 : o.quiet, W = q.size + 2 * z, NS = "http://www.w3.org/2000/svg", node = (t, a) => { const n = document.createElementNS(NS, t); Object.keys(a).forEach(k => n.setAttribute(k, a[k])); return n; }; let d = "";
    for (let r = 0; r < q.size; r++) for (let c = 0; c < q.size; c++) if (q.at(r, c)){ let e = c + 1; while (e < q.size && q.at(r, e)) e++; d += "M" + (c + z) + " " + (r + z) + "h" + (e - c) + "v1h-" + (e - c) + "z"; c = e; }
    const s = node("svg", {viewBox:"0 0 " + W + " " + W, class:"qr", role:"img", "aria-label":o.label || "QR code for " + text, "shape-rendering":"crispEdges"}); s.append(node("rect", {width:W, height:W, fill:o.light || "#fbf6eb"}), node("path", {d, fill:o.dark || "#000000"})); return s;
  }
  window.QR = {make, svg};
})();

/* The crest of a group: a shape, two colors, a cut and one of our stickers, all thrown from the group's id. The same one on every phone, on the picture
   that goes out and on the TV, and nobody has to choose or save anything. Red stays out of it, red is the exile.
   It grows with the group: a frame at 3, 5, 8, 12 and 20 friends (wood, bronze, silver, gold, diamond), each with a shape of its own around it, because at 30 px nobody can tell metals apart. And it
   is lit while everybody picks, round after round (crew-brain.js counts).
     CREST.svg(id, {n: friends, fire: full houses in a row, num: true writes them on it}). Without the second one it takes what this phone knows about the group
     CREST.know(id, {n, nfl, nba, plus})  what /group and /knockout have seen, so that every page draws it the same. CREST.known(id) reads it */
(function(){
  "use strict";
  const ring = Array.from({length:13}, (_, i) => { const t = i * Math.PI / 6; return (60 + 47 * Math.sin(t)).toFixed(1) + " " + (60 - 47 * Math.cos(t)).toFixed(1); }), SHAPES = ["M60 7Q82 19 106 18V58C106 88 86 105 60 114C34 105 14 88 14 58V18Q38 19 60 7Z", "M60 7L106 33V87L60 113L14 87V33Z", "M" + ring.join("A13 13 0 0 1 ") + "Z", "M15 11H105V88L60 113L15 88Z", "M60 8A52 52 0 1 1 59.900 8Z", "M35 11H85L111 45L60 114L9 45Z"];
  const CUTS = ["M60 0H120V120H60Z", "M-4 96L96 -4H132L-4 132Z", "M0 0H120V38H0Z", "M0 62L60 104L120 62V92L60 134L0 92Z", "M24 0H44V120H24ZM76 0H96V120H76Z", "M60 0H120V60H0V120H60Z"];
  const COLORS = [["#1f4d3a", "#d8b779"], ["#a8553f", "#1b3a2d"], ["#33444f", "#c09b54"], ["#33444f", "#e9dfc8"], ["#5e2a24", "#d8b779"], ["#c09b54", "#1f4d3a"], ["#e9dfc8", "#1f4d3a"], ["#5a4228", "#e3cfa0"], ["#4f7a66", "#1b3a2d"], ["#5a4228", "#4f7a66"], ["#5e2a24", "#e9dfc8"], ["#4a343e", "#c09b54"]];
  const SIGNS = ["🔥", "💀", "🐐", "👑", "🍿", "👀", "🤡", "💯", "🫡", "nfl", "nba", "trophy", "megaphone", "shield", "penny", "books"];
  const has = v => v !== null && v !== undefined, dice = id => { let a = 2166136261; for (const c of "crest " + id) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return n => { a = Math.imul(a ^ a >>> 15, 2246822519) + 1831565813 | 0; return ((a ^ a >>> 13) >>> 0) % n; }; };
  const sign = k => k === "nfl" || k === "nba" ? STK.ball(k) : k === "trophy" || k === "megaphone" || k === "shield" ? STK[k]() : k === "penny" || k === "books" ? STK[k]("smug", true) : STK.react(k), NS = "http://www.w3.org/2000/svg"; let no = 0;
  function of(id){ const d = dice(id); return {shape:SHAPES[d(SHAPES.length)], cut:CUTS[d(CUTS.length)], pair:COLORS[d(COLORS.length)], sign:SIGNS[d(SIGNS.length)]}; }
  /* ---------- the frames. All of it stands around a crest of 120 x 120, in a box from -34 -38 that is 188 wide. Quiet ones: 1 a band of wood, 2 two bronze lines, 3 two silver lines and a ribbon, 4 a line and a laurel of gold, 5 the laurel, two lines and a ribbon, all of it pale ---------- */
  const METAL = [null, ["#94714c", "#5a4228"], ["#c08f60", "#6b4a2e"], ["#d5d0c3", "#8b968c"], ["#d8b779", "#8f6f38"], ["#efe6d2", "#93a699"]], GROUND = "#10251b", at = (x, y, r, k, t) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${t}</g>`;
  function frame(i, k, shape){
    const [b, c] = METAL[i], met = `url(#${k}m)`, line = (w, f) => `<path d="${shape}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linejoin="round"/>`, two = line(25, met) + line(20, GROUND) + line(13, met) + line(8, GROUND); let front = "";      /* metal: light at the top left, dark at the bottom right, no dark line around it */
    const rim = `<linearGradient id="${k}m" gradientUnits="userSpaceOnUse" x1="10" y1="4" x2="110" y2="116"><stop offset=".3" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>` + (i === 1 ? line(20, met) + line(10, c) + line(7, GROUND) : i === 4 ? line(17, met) + line(11, GROUND) : two);
    const band = (x, w, y, h) => { const t = (e, s) => `<path d="M${e} ${y + 6}h${-20 * s}l${7 * s} ${h / 2}l${-7 * s} ${h / 2}h${20 * s}Z" fill="${c}"/>`; return t(x + 10, 1) + t(x + w - 10, -1) + `<path d="M${x} ${y}h${w}v${h}h${-w}Z" fill="${b}"/><path d="M${x + w * .7} ${y}H${x + w}v${h}H${x + w * .6}Z" fill="${c}" opacity=".45"/><path d="M${x} ${y + h}h10v6ZM${x + w} ${y + h}h-10v6Z" fill="#0d1f17"/><path d="M${x + 9} ${y + h / 2}h${w - 18}" fill="none" stroke="${c}" stroke-width="1.800" stroke-linecap="round"/>`; };
    if (i > 3){      /* a twig with leaves on both sides, left and right */
      const on = (deg, r) => [60 - r * Math.cos(deg * Math.PI / 180), 60 + r * Math.sin(deg * Math.PI / 180)].map(v => v.toFixed(1)), twig = `d="M${on(92, 77).join(" ")}A77 77 0 0 1 ${on(-8, 77).join(" ")}" fill="none"`, leaf = `<path d="M0 0C4-11 17-14 30-6C24 6 11 9 0 0Z"/><path d="M0 0Q15-2 30-6C24 6 11 9 0 0Z" fill="${c}"/>`;
      const side = `<path ${twig} stroke="${c}" stroke-width="3.500" stroke-linecap="round"/>` + [-10, 7, 24, 41, 58, 75].map((g, j) => { const [x, y] = on(g, 77), z = [.74, .84, .9, .9, .84, .72][j]; return at(x, y, 236 - g, z * .76, leaf) + at(x, y, 282 - g, z, leaf); }).join(""); front = `<g fill="${b}">${side}<g transform="translate(120 0) scale(-1 1)">${side}</g></g>`;
    }
    if (i === 3) front = band(12, 96, 112, 22); if (i === 5) front += band(30, 60, 120, 20);
    return {rim, front, z:[1, 1.16, 1.14, 1.06, .98, .92][i]};
  }
  /* everybody picks, round after round: a warm light behind it, a little stronger with every full house until the fifth. And a small flame at the top right corner, with the number next to it. /group puts a number of its own on the same place */
  const FLAME = `<path d="M52 6C58 26 84 36 82 62 80 84 66 94 50 94 32 94 18 82 18 62 18 48 28 42 32 30 40 34 42 40 42 46 52 38 56 22 52 6Z" fill="#d8b779"/><path d="M50 50C54 60 66 64 64 76 62 86 56 90 50 90 42 90 36 84 36 76 36 66 46 62 50 50Z" fill="#f3e3bf"/>`;
  const glow = k => `<radialGradient id="${k}f"><stop offset=".55" stop-color="#d8b779"/><stop offset="1" stop-color="#d8b779" stop-opacity="0"/></radialGradient>`, fire = (n, framed, k) => `<g class="crest__f"><circle cx="60" cy="${framed ? 56 : 60}" r="${framed ? 93 : 71}" fill="url(#${k}f)" opacity="${[0, .34, .42, .5, .58, .66][Math.min(5, n)]}"/></g>`;
  const badge = (f, num, framed) => { const t = String(+f || 0), w = num ? 50 + 15 * t.length : 40, x = framed ? 143 : 129, y = framed ? 2 : 10; return `<g transform="translate(${x - w / 2} ${y})"><rect x="${-w / 2}" y="-20" width="${w}" height="40" rx="20" fill="#10251b" stroke="#d8b779" stroke-width="2.400"/><g transform="translate(${num ? 8 - w / 2 : -13} -13.500) scale(.26)">${FLAME}</g>${num ? `<text x="${w / 2 - 9}" y="9.500" text-anchor="end" font-family="ExileHead,sans-serif" font-weight="700" font-size="28" fill="#f3ecda">${t}</text>` : ""}</g>`; };
  const store = () => (window.AR && AR.store && AR.store.get("crews")) || {};
  function know(id, o){ if (!id || !window.AR || !AR.store) return; const S = store(), was = JSON.stringify(S[id] || {}), v = Object.assign({}, S[id], o); if (was === JSON.stringify(v)) return; delete S[id]; S[id] = v; const ids = Object.keys(S); ids.slice(0, Math.max(0, ids.length - 24)).forEach(x => delete S[x]); AR.store.set("crews", S); }
  const known = id => { const x = store()[id]; return x ? {n:x.n || 0, fire:Math.max(x.nfl || 0, x.nba || 0)} : {n:0, fire:0}; };
  const LEAST = [3, 5, 8, 12, 20], level = n => LEAST.filter(x => n >= x).length;
  function svg(id, o){
    const c = of(id), k = "crest" + ++no, s = document.createElementNS(NS, "svg"), kn = o && has(o.n) && has(o.fire) ? {} : known(id), n = o && has(o.n) ? o.n : kn.n || 0, f = o && has(o.fire) ? o.fire : kn.fire || 0, i = level(n), F = i ? frame(i, k, c.shape) : null, line = (w, f) => `<path d="${c.shape}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linejoin="round"/>`;
    const [X, Y, Z] = F ? [34, 38, 188] : f ? [12, 12, 144] : [0, 0, 120]; s.setAttribute("viewBox", `0 0 ${Z} ${Z}`); s.setAttribute("class", "crest" + (i ? " is-l" + i : "") + (f ? " is-lit" : "")); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    s.innerHTML = `<defs>${f ? glow(k) : ""}<clipPath id="${k}"><path d="${c.shape}"/></clipPath></defs>${f ? fire(f, !!F, k) : ""}<g data-c="" transform="translate(60 60) scale(${F ? F.z : 1}) translate(-60 -60)">${F ? F.rim : line(4, "#12291f") + line(1.6, "#d8b779")}<g clip-path="url(#${k})"><path d="M0 0H120V120H0Z" fill="${c.pair[0]}"/><path d="${c.cut}" fill="${c.pair[1]}"/><path d="M-6 70C18 30 60 10 126 8V-6H-6Z" fill="#fbf6eb" opacity=".07"/><path d="M0 92Q60 128 120 92V124H0Z" fill="#04140d" opacity=".22"/></g><circle cx="60" cy="60" r="33" fill="#0b1d15" opacity=".3"/></g>`;
    const a = window.STK && sign(c.sign); if (a && a.childNodes){ const [x, y, w, h] = (a.getAttribute("viewBox") || "0 0 200 200").split(" ").map(Number), g = document.createElementNS(NS, "g"), z = (c.sign.length > 3 && c.sign !== "megaphone" ? 80 : 74) / Math.max(w, h); g.setAttribute("transform", `translate(${(60 - (x + w / 2) * z).toFixed(2)} ${(59 - (y + h / 2) * z).toFixed(2)}) scale(${z.toFixed(4)})`); g.append(...a.childNodes); s.querySelector("[data-c]").append(g); }
    if (F && F.front || f){ const g = document.createElementNS(NS, "g"); g.innerHTML = (F ? F.front : "") + (f ? badge(f, !!(o && o.num), !!F) : ""); s.append(g); }
    if (X){ const g = document.createElementNS(NS, "g"); g.setAttribute("transform", `translate(${X} ${Y})`); g.append(...s.childNodes); s.append(g); } return s;      /* the box starts at 0 0, STK.image counts on that */
  }
  window.CREST = {svg, of, know, known};
})();
