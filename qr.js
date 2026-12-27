/* QR codes, made here so no other company sees who gets invited where. A link goes in, a drawing comes out.
     QR.svg("https://www.joinexile.com/knockout", {quiet:4, dark:"#0A1440", light:"#fff", label:"Scan to join"})   an svg node, as sharp on a TV as on a phone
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
    const s = node("svg", {viewBox:"0 0 " + W + " " + W, class:"qr", role:"img", "aria-label":o.label || "QR code for " + text, "shape-rendering":"crispEdges"}); s.append(node("rect", {width:W, height:W, fill:o.light || "#fff"}), node("path", {d, fill:o.dark || "#000"})); return s;
  }
  window.QR = {make, svg};
})();

/* The crest of a group: a shape, two colors, a cut and one of our stickers, all thrown from the group's id. The same one on every phone, on the picture
   that goes out and on the TV, and nobody has to choose or save anything. Red stays out of it, red is the exile. */
(function(){
  "use strict";
  const ring = Array.from({length:13}, (_, i) => { const t = i * Math.PI / 6; return (60 + 47 * Math.sin(t)).toFixed(1) + " " + (60 - 47 * Math.cos(t)).toFixed(1); }), SHAPES = ["M60 7Q82 19 106 18V58C106 88 86 105 60 114C34 105 14 88 14 58V18Q38 19 60 7Z", "M60 7L106 33V87L60 113L14 87V33Z", "M" + ring.join("A13 13 0 0 1 ") + "Z", "M15 11H105V88L60 113L15 88Z", "M60 8A52 52 0 1 1 59.900 8Z", "M35 11H85L111 45L60 114L9 45Z"];
  const CUTS = ["M60 0H120V120H60Z", "M-4 96L96 -4H132L-4 132Z", "M0 0H120V38H0Z", "M0 62L60 104L120 62V92L60 134L0 92Z", "M24 0H44V120H24ZM76 0H96V120H76Z", "M60 0H120V60H0V120H60Z"];
  const COLORS = [["#8F5BFF", "#FFD25E"], ["#FF8A2B", "#16206E"], ["#12AE70", "#0B4A55"], ["#36B3EA", "#EAF0FF"], ["#E0589C", "#5A1E8C"], ["#FFC83D", "#2437C9"], ["#EAF0FF", "#8EA4FF"], ["#0E9C93", "#FFE08A"], ["#5A35D8", "#36E0C0"], ["#1B2A8F", "#FF9A3C"], ["#FF7FB2", "#FFE9F3"], ["#7BC943", "#14532D"]];
  const SIGNS = ["🔥", "💀", "🐐", "👑", "🍿", "👀", "🤡", "💯", "🫡", "nfl", "nba", "trophy", "megaphone", "shield", "penny", "books"];
  const dice = id => { let a = 2166136261; for (const c of "crest " + id) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return n => { a = Math.imul(a ^ a >>> 15, 2246822519) + 1831565813 | 0; return ((a ^ a >>> 13) >>> 0) % n; }; };
  const sign = k => k === "nfl" || k === "nba" ? STK.ball(k) : k === "trophy" || k === "megaphone" || k === "shield" ? STK[k]() : k === "penny" || k === "books" ? STK[k]("smug", true) : STK.react(k), NS = "http://www.w3.org/2000/svg"; let no = 0;
  function of(id){ const d = dice(id); return {shape:SHAPES[d(SHAPES.length)], cut:CUTS[d(CUTS.length)], pair:COLORS[d(COLORS.length)], sign:SIGNS[d(SIGNS.length)]}; }
  function svg(id){
    const c = of(id), k = "crest" + ++no, s = document.createElementNS(NS, "svg"), line = (w, f) => `<path d="${c.shape}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linejoin="round"/>`; s.setAttribute("viewBox", "0 0 120 120"); s.setAttribute("class", "crest"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    s.innerHTML = `<defs><clipPath id="${k}"><path d="${c.shape}"/></clipPath></defs>${line(13, "#EAF0FF")}${line(7, "#0A1440")}<g clip-path="url(#${k})"><path d="M0 0H120V120H0Z" fill="${c.pair[0]}"/><path d="${c.cut}" fill="${c.pair[1]}"/><path d="M-6 70C18 30 60 10 126 8V-6H-6Z" fill="#fff" opacity=".2"/><path d="M0 92Q60 128 120 92V124H0Z" fill="#050B33" opacity=".22"/></g><circle cx="60" cy="60" r="33" fill="#0A1440" opacity=".3"/>`;
    const a = window.STK && sign(c.sign); if (a && a.childNodes){ const [x, y, w, h] = (a.getAttribute("viewBox") || "0 0 200 200").split(" ").map(Number), g = document.createElementNS(NS, "g"), z = (c.sign.length > 3 && c.sign !== "megaphone" ? 80 : 74) / Math.max(w, h); g.setAttribute("transform", `translate(${(60 - (x + w / 2) * z).toFixed(2)} ${(59 - (y + h / 2) * z).toFixed(2)}) scale(${z.toFixed(4)})`); g.append(...a.childNodes); s.append(g); } return s;
  }
  window.CREST = {svg, of};
})();
