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
   that goes out and on the TV, and nobody has to choose or save anything. Red stays out of it, red is the exile.
   It grows with the group: a frame at 3, 5, 8, 12 and 20 friends (wood, bronze, silver, gold, diamond), each with a shape of its own around it, because at 30 px nobody can tell metals apart. And it
   burns while everybody picks, round after round (crew-brain.js counts).
     CREST.svg(id, {n: friends, fire: full houses in a row, num: true writes them on it}). Without the second one it takes what this phone knows about the group
     CREST.know(id, {n, nfl, nba, plus})  what /group and /knockout have seen, so that every page draws it the same. CREST.known(id) reads it */
(function(){
  "use strict";
  const ring = Array.from({length:13}, (_, i) => { const t = i * Math.PI / 6; return (60 + 47 * Math.sin(t)).toFixed(1) + " " + (60 - 47 * Math.cos(t)).toFixed(1); }), SHAPES = ["M60 7Q82 19 106 18V58C106 88 86 105 60 114C34 105 14 88 14 58V18Q38 19 60 7Z", "M60 7L106 33V87L60 113L14 87V33Z", "M" + ring.join("A13 13 0 0 1 ") + "Z", "M15 11H105V88L60 113L15 88Z", "M60 8A52 52 0 1 1 59.900 8Z", "M35 11H85L111 45L60 114L9 45Z"];
  const CUTS = ["M60 0H120V120H60Z", "M-4 96L96 -4H132L-4 132Z", "M0 0H120V38H0Z", "M0 62L60 104L120 62V92L60 134L0 92Z", "M24 0H44V120H24ZM76 0H96V120H76Z", "M60 0H120V60H0V120H60Z"];
  const COLORS = [["#8F5BFF", "#FFD25E"], ["#FF8A2B", "#16206E"], ["#12AE70", "#0B4A55"], ["#36B3EA", "#EAF0FF"], ["#E0589C", "#5A1E8C"], ["#FFC83D", "#2437C9"], ["#EAF0FF", "#8EA4FF"], ["#0E9C93", "#FFE08A"], ["#5A35D8", "#36E0C0"], ["#1B2A8F", "#FF9A3C"], ["#FF7FB2", "#FFE9F3"], ["#7BC943", "#14532D"]];
  const SIGNS = ["🔥", "💀", "🐐", "👑", "🍿", "👀", "🤡", "💯", "🫡", "nfl", "nba", "trophy", "megaphone", "shield", "penny", "books"];
  const has = v => v !== null && v !== undefined, dice = id => { let a = 2166136261; for (const c of "crest " + id) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return n => { a = Math.imul(a ^ a >>> 15, 2246822519) + 1831565813 | 0; return ((a ^ a >>> 13) >>> 0) % n; }; };
  const sign = k => k === "nfl" || k === "nba" ? STK.ball(k) : k === "trophy" || k === "megaphone" || k === "shield" ? STK[k]() : k === "penny" || k === "books" ? STK[k]("smug", true) : STK.react(k), NS = "http://www.w3.org/2000/svg"; let no = 0;
  function of(id){ const d = dice(id); return {shape:SHAPES[d(SHAPES.length)], cut:CUTS[d(CUTS.length)], pair:COLORS[d(COLORS.length)], sign:SIGNS[d(SIGNS.length)]}; }
  /* ---------- the frames. All of it stands around a crest of 120 x 120, in a box from -34 -38 that is 188 wide ---------- */
  const METAL = [null, ["#F3C68C", "#C4854A", "#7F4A20"], ["#FFDDB8", "#D07C3C", "#7A3A12"], ["#FFFFFF", "#BFCAE6", "#6C7AA8"], ["#FFF7CF", "#FFC631", "#B9730A"], ["#FFFFFF", "#9BE9FF", "#4F7DFF"]], INK = "#0A1440", at = (x, y, r, k, t) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${t}</g>`;
  const feather = (l, w) => `<path d="M0 ${-w}C${l * .4} ${-w * 1.5} ${l * .8} ${-w * 1.1} ${l} 0C${l * .75} ${w * .9} ${l * .35} ${w * 1.1} 0 ${w}Z"/>`, leaf = "<path d=\"M0 0C4-11 17-14 30-6C24 6 11 9 0 0Z\"/><path d=\"M5-1Q15-3 23-5\" fill=\"none\" stroke=\"#A8680A\" stroke-width=\"2\"/>";
  function frame(i, k, shape){
    const [a, b, c] = METAL[i], u = `url(#${k}m)`, line = (w, f, x) => `<path d="${shape}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linejoin="${i === 5 ? "miter" : "round"}" ${x || ""}/>`, out = `stroke="${INK}" stroke-width="4.500" stroke-linejoin="round"`;
    const defs = `<linearGradient id="${k}m" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".34" stop-color="${b}"/><stop offset=".52" stop-color="${c}"/><stop offset=".6" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
    let back = "", front = "", rim = line(43, INK) + line(36, i === 1 ? b : u) + line(25, c) + line(20, i === 1 ? "#E3AC6B" : b) + line(14, INK), dots = (n, w, f) => `<g transform="translate(60 60) scale(1.235) translate(-60 -60)">${`<path d="${shape}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray=".1 ${n}"/>`}</g>`;
    if (i === 1){      /* two planks nailed across, a rim of boards */
      const plank = r => at(60, 58, r, 1, `<path d="M-96-15L-90-3L-98 4L-91 15H91L98 5L90-4L96-15Z" fill="${b}" ${out}/><path d="M-84-6H-52M-80 6H-60M84-5H56M80 6H62" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>`); back = plank(42) + plank(-42);
      rim = line(43, INK) + line(36, b) + line(30, "#E3AC6B", 'stroke-dasharray="46 4"') + line(20, c) + line(14, INK); front = dots(47, 6.500, "#4A2A10");
    }
    if (i === 2){      /* rivets all around and a ribbon under it */
      rim += dots(24, 6.500, "#5A2A0C") + dots(24, 3.600, a); front = `<g ${out}><path d="M-30 98L4 106V136L-30 130L-18 115Z" fill="${c}"/><path d="M150 98L116 106V136L150 130L138 115Z" fill="${c}"/><path d="M-8 106Q60 132 128 106V134Q60 160 -8 134Z" fill="${u}"/></g><path d="M8 126Q60 144 112 126" fill="none" stroke="#5A2A0C" stroke-width="4" stroke-linecap="round" stroke-dasharray=".1 13"/>`;
    }
    if (i === 3){      /* wings */
      const wing = [[24, 34, 10], [4, 42, 12], [-17, 52, 13], [-39, 66, 14]].map(([r, l, w], j) => at(107 - j, 84 - j * 11, r, 1, feather(l, w))).join(""), w = `<g fill="${u}" ${out}>${wing}</g>`; back = w + `<g transform="translate(120 0) scale(-1 1)">${w}</g>`;
      front = `<g ${out}><path d="M60 -36L70 -20L60 -5L50 -20Z" fill="#8FC1FF"/><path d="M60 -36L70 -20H50Z" fill="#E4F1FF" stroke="none"/><path d="M60 -36L70 -20L60 -5L50 -20Z" fill="none"/></g>`;
    }
    if (i === 4 || i === 5){      /* a crown, and laurels or ice around it */
      const on = (deg, r) => [60 - r * Math.cos(deg * Math.PI / 180), 60 + r * Math.sin(deg * Math.PI / 180)].map(v => v.toFixed(1)), twig = `d="M${on(96, 77).join(" ")}A77 77 0 0 1 ${on(-2, 77).join(" ")}" fill="none"`;
      const side = i === 4 ? `<path ${twig} stroke="${INK}" stroke-width="9"/><path ${twig} stroke="${c}" stroke-width="4"/>` + [-4, 13, 30, 47, 64, 81].map((g, j) => { const [x, y] = on(g, 77), z = [.8, .92, 1, 1, .94, .8][j]; return at(x, y, 236 - g, z * .76, leaf) + at(x, y, 282 - g, z, leaf); }).join("") : "";      /* a twig with leaves on both sides */
      if (i === 4) front = `<g fill="${u}" ${out}>${side}<g transform="translate(120 0) scale(-1 1)">${side}</g></g>`;
      else { back = `<circle cx="60" cy="60" r="94" fill="url(#${k}g)"/>` + [...Array(16).keys()].sort((a, b) => b % 2 - a % 2).map(j => { const r = j * 22.5 - 90, l = j % 2 ? 82 : [94, 98, 90, 100, 88, 100, 90, 98][j / 2], w = j % 2 ? 10 : 15; return at(60, 60, r, 1, `<path d="M30 ${-w}L${l - 17} ${-w * .8}L${l} 0L${l - 17} ${w * .8}L30 ${w}Z" fill="#5F9BFF" stroke="${INK}" stroke-width="4.500" stroke-linejoin="round"/><path d="M30 ${-w}L${l - 17} ${-w * .8}L${l} 0H30Z" fill="${j % 2 ? "#B9EEFF" : "#fff"}"/>`); }).join("");
        rim += `<g transform="translate(60 60) scale(1.235) translate(-60 -60)"><path d="${shape}" fill="none" stroke="#fff" stroke-width="5.500" stroke-dasharray="26 34" opacity=".95"/></g>`; }
      front += `<g ${out}${i === 5 ? ' transform="translate(0 3)"' : ""}><path d="M27 2L20 -27L41 -14L60 -37L79 -14L100 -27L93 2Q60 -8 27 2Z" fill="${i === 4 ? u : `url(#${k}c)`}"/><circle cx="60" cy="-12" r="5.500" fill="${i === 4 ? "#8FC1FF" : "#6BE3FF"}" stroke-width="3"/>${i === 5 ? '<circle cx="38" cy="-7" r="3.600" fill="#6BE3FF" stroke-width="2.600"/><circle cx="82" cy="-7" r="3.600" fill="#6BE3FF" stroke-width="2.600"/><circle cx="20" cy="-28" r="4.200" fill="#fff" stroke-width="3"/><circle cx="100" cy="-28" r="4.200" fill="#fff" stroke-width="3"/>' : ""}</g>`;
      if (i === 5) front += [[-16, 8, 1.200], [140, 26, 1], [128, 122, 1.300], [-6, 118, .9]].map(([x, y, z]) => at(x, y, 0, z, `<path d="M0-15Q2-2 15 0Q2 2 0 15Q-2 2-15 0Q-2-2 0-15Z" fill="#fff"/>`)).join("");
    }
    return {defs:defs + (i === 5 ? `<radialGradient id="${k}g"><stop offset=".5" stop-color="#A9F1FF" stop-opacity=".9"/><stop offset="1" stop-color="#8FE9FF" stop-opacity="0"/></radialGradient><linearGradient id="${k}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF7CF"/><stop offset=".5" stop-color="#FFC631"/><stop offset="1" stop-color="#E08E10"/></linearGradient>` : ""), back, rim, front, z:[1, 1, 1, .97, .96, .9][i]};
  }
  /* the fire behind it, bigger with every full house until the fifth. Orange, yellow and white, never red */
  function fire(n, framed){
    const z = [0, .86, .92, .97, 1.020, 1.060][Math.min(5, n)], w = framed ? 1.360 : 1.120, h = framed ? 1 : .84, one = "M60 78C6 78 -18 44 -10 8C-7 -4 -1 -10 -3 -26C12 -18 18 -8 19 2C24 -14 22 -28 14 -44C36 -38 46 -22 48 -8C54 -24 56 -40 50 -58C76 -46 82 -24 80 -6C88 -14 92 -24 90 -38C110 -22 114 -6 110 8C118 2 122 -6 122 -16C142 14 138 78 60 78Z", y = framed ? 2 : 6;
    return `<g class="crest__f"><g transform="translate(60 ${y + 60}) scale(${(z * w).toFixed(3)} ${(z * h).toFixed(3)}) translate(-60 -60)"><path d="${one}" fill="#FF7A1A" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><g transform="translate(60 62) scale(.8) translate(-60 -60)"><path d="${one}" fill="#FFC22E"/></g><g transform="translate(60 66) scale(.58) translate(-60 -60)"><path d="${one}" fill="#FFF3B0"/></g></g></g>`;
  }
  const store = () => (window.AR && AR.store && AR.store.get("crews")) || {};
  function know(id, o){ if (!id || !window.AR || !AR.store) return; const S = store(), was = JSON.stringify(S[id] || {}), v = Object.assign({}, S[id], o); if (was === JSON.stringify(v)) return; delete S[id]; S[id] = v; const ids = Object.keys(S); ids.slice(0, Math.max(0, ids.length - 24)).forEach(x => delete S[x]); AR.store.set("crews", S); }
  const known = id => { const x = store()[id]; return x ? {n:x.n || 0, fire:Math.max(x.nfl || 0, x.nba || 0)} : {n:0, fire:0}; };
  const LEAST = [3, 5, 8, 12, 20], level = n => LEAST.filter(x => n >= x).length;
  function svg(id, o){
    const c = of(id), k = "crest" + ++no, s = document.createElementNS(NS, "svg"), kn = o && has(o.n) && has(o.fire) ? {} : known(id), n = o && has(o.n) ? o.n : kn.n || 0, f = o && has(o.fire) ? o.fire : kn.fire || 0, i = level(n), F = i ? frame(i, k, c.shape) : null, line = (w, f) => `<path d="${c.shape}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linejoin="round"/>`;
    const [X, Y, Z] = F ? f ? [48, 66, 216] : [34, 38, 188] : f ? [22, 42, 164] : [0, 0, 120]; s.setAttribute("viewBox", `0 0 ${Z} ${Z}`); s.setAttribute("class", "crest" + (i ? " is-l" + i : "") + (f ? " is-lit" : "")); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    s.innerHTML = `<defs>${F ? F.defs : ""}<clipPath id="${k}"><path d="${c.shape}"/></clipPath></defs>${F && i === 5 ? F.back : ""}${f ? fire(f, !!F) : ""}${F ? i === 5 ? "" : F.back : ""}<g data-c="" transform="translate(60 60) scale(${F ? F.z : 1}) translate(-60 -60)">${F ? F.rim : line(13, "#EAF0FF") + line(7, "#0A1440")}<g clip-path="url(#${k})"><path d="M0 0H120V120H0Z" fill="${c.pair[0]}"/><path d="${c.cut}" fill="${c.pair[1]}"/><path d="M-6 70C18 30 60 10 126 8V-6H-6Z" fill="#fff" opacity=".2"/><path d="M0 92Q60 128 120 92V124H0Z" fill="#050B33" opacity=".22"/></g><circle cx="60" cy="60" r="33" fill="#0A1440" opacity=".3"/></g>`;
    const a = window.STK && sign(c.sign); if (a && a.childNodes){ const [x, y, w, h] = (a.getAttribute("viewBox") || "0 0 200 200").split(" ").map(Number), g = document.createElementNS(NS, "g"), z = (c.sign.length > 3 && c.sign !== "megaphone" ? 80 : 74) / Math.max(w, h); g.setAttribute("transform", `translate(${(60 - (x + w / 2) * z).toFixed(2)} ${(59 - (y + h / 2) * z).toFixed(2)}) scale(${z.toFixed(4)})`); g.append(...a.childNodes); s.querySelector("[data-c]").append(g); }
    if (F && F.front || f && o && o.num){ const g = document.createElementNS(NS, "g"); g.innerHTML = (F ? F.front : "") + (f && o && o.num ? `<g transform="translate(${F ? 128 : 104} ${F ? 112 : 96})"><circle r="25" fill="#0A1440" stroke="#FF8A2B" stroke-width="6"/><text y="${String(f).length > 1 ? 10 : 12}" text-anchor="middle" font-family="Saira Condensed,Saira,sans-serif" font-weight="800" font-size="${String(f).length > 1 ? 30 : 36}" fill="#fff">${+f || 0}</text></g>` : ""); s.append(g); }
    if (X){ const g = document.createElementNS(NS, "g"); g.setAttribute("transform", `translate(${X} ${Y})`); g.append(...s.childNodes); s.append(g); } return s;      /* the box starts at 0 0, STK.image counts on that */
  }
  window.CREST = {svg, of, know, known};
})();
