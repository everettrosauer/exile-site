/* The drawings of Awards night (/awards): twenty trophies, the cup of the night, the friends in black tie, the brass envelope, the paper certificate and the poster for the chat. All drawn here in code.
     AA.trophy(k)                    the trophy of award k (awards-brain.js), 200 by 200
     AA.tux(name, mood, o)           a friend in black tie, 200 by 264. o: {hold:k, bare:true (no hat)}. The same name always looks the same, see STK.guy
     AA.statue()                     the prize of the night: a brass cup, 200 by 270. Somebody left his hat on it
     AA.envelope(k)                  {n, open(way)}: the brass envelope with the seal of award k
     AA.certificate(o)               o: {league, yr, k, name, line, id}: the paper, 1352 by 1000. The same drawing on the page, on the printer and as a picture
     AA.poster(o)                    o: {league, yr, rows:[{k, names}]}: the whole list, 1080 by 1350
     AA.picture(svg, w, h)           an svg from here as a canvas, for the share sheet
   A trophy is written into the page once, the first time somebody asks for it, everything else points at it. Same hand as the pictures of the games (STK.show): one thing each, one light from the top left, no outline, no face. */
(function(){
  "use strict";
  if (!window.STK || !window.AW) return;
  const NS = "http://www.w3.org/2000/svg", NAVY = "#0b1d15", ICE = "#eee8da", W = "#fbf6eb", made = {}; let defs = null;
  const put = s => { if (!defs){ const n = document.createElementNS(NS, "svg"); n.id = "aw-defs"; n.setAttribute("aria-hidden", "true"); n.setAttribute("width", "0"); n.setAttribute("height", "0"); n.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; defs = document.createElementNS(NS, "defs"); n.append(defs); document.body.append(n); } defs.insertAdjacentHTML("beforeend", s); };
  const {ell, circ, box, pos, mix} = STK.kit, {it, rod, hat, fb, cup, DARK} = STK.show, P = STK.kit.P, L = STK.kit.L, C = (x, y, r, m) => `<circle cx="${x}" cy="${y}" r="${r}"${m ? " " + m : ""}/>`, F = c => `fill="${c}"`, G = (t, s, x) => `<g transform="${t}"${x ? " " + x : ""}>${s}</g>`;
  const T = (s, x, y, z, f, x2) => `<text x="${x}" y="${y}" font-family="ExileHead,sans-serif" font-weight="900" font-size="${z}" text-anchor="middle" fill="${f}"${x2 ? " " + x2 : ""}>${s}</text>`, N = (s, x, y, z, f, x2) => `<text x="${x}" y="${y}" font-family="ExileHead,sans-serif" font-weight="800" font-size="${z}" text-anchor="middle" fill="${f}"${x2 ? " " + x2 : ""}>${s}</text>`;
  const star = (x, y, r, q = .46, n = 5, a = -90) => { let d = ""; for (let i = 0; i < n * 2; i++){ const t = (a + i * 180 / n) * Math.PI / 180, z = i % 2 ? r * q : r; d += (i ? "L" : "M") + (x + z * Math.cos(t)).toFixed(1) + " " + (y + z * Math.sin(t)).toFixed(1); } return d + "Z"; };
  const svg = (inner, w = 200, h = 200, cls = "") => { const n = document.createElementNS(NS, "svg"); n.setAttribute("viewBox", `0 0 ${w} ${h}`); n.setAttribute("aria-hidden", "true"); n.setAttribute("focusable", "false"); if (cls) n.setAttribute("class", cls); n.innerHTML = inner; return n; };

  /* ---------- the trophies: one thing everybody knows from the season, on a plinth of brass and wood ---------- */
  const PLINTH = it("M86 148L114 148L120 170L80 170Z", "brass") + it(box(48, 166, 104, 26, 5), "wood") + P(box(76, 174, 48, 10, 2), "#d0a860");
  const BOX = "-10 -16 220 220";      /* some of them reach over the edge */
  const LEAF = "M0 0C-30 -10 -44 -34 -28 -50C-16 -60 -2 -52 0 -40C2 -52 16 -60 28 -50C44 -34 30 -10 0 0Z";
  const DRAW = {
    0:() => cup(100, 92, 1.18) + P(star(99, 66, 20), "#8a6634"),
    1:() => it(box(112, 12, 50, 78, 7), "cream") + it(box(120, 23, 18, 8, 4), "brass", .5) + it("M33 88C35 116 54 130 74 138L71 152L121 152L117 137C137 129 151 112 153 88Z", "cream") + it(ell(93, 86, 64, 15), "brass") + P(ell(94, 86.500, 47, 8.500), "#17392b"),      /* in the show somebody sits in it: what is below 88 then stands in front of him, see awards.css */
    2:() => it("M32 96C28 66 52 44 84 46C104 46 118 32 142 37C166 43 176 68 169 92C162 117 140 122 120 124C100 126 92 138 70 136C47 134 35 118 32 96Z", ["#f0d9ac", "#b98d5b", "#6a4a28"]) + P(pos(ell(0, 0, 5, 2.6), 70, 76, -24) + pos(ell(0, 0, 5, 2.6), 104, 98, 8) + pos(ell(0, 0, 4.5, 2.4), 132, 62, 20) + pos(ell(0, 0, 4, 2.2), 62, 112, 12) + pos(ell(0, 0, 4, 2.2), 148, 94, -30), "#7d5a33"),
    3:() => rod("M100 78C104 108 102 128 96 150", "sage2", 9) + [45, 135, 225, 315].map(a => it(pos(LEAF, 100, 72, a, 1.02), "sage2")).join("") + it(circ(100, 72, 9), "brass", .7),
    4:() => it("M58 148L58 82C58 52 76 40 100 40C124 40 142 52 142 82L142 148C134 158 126 156 121 146C115 136 105 136 100 146C95 158 85 158 79 146C73 136 64 138 58 148Z", "cream") + hat("fedora", "brass", "ink", 102, 60, -6, 1.27, 1),
    5:() => it("M94 146C56 116 26 90 26 56C26 30 48 16 70 20C84 22 94 30 98 42L84 66L106 88Z", "clay") + it("M110 148C146 118 176 92 176 58C176 32 154 18 132 22C120 24 112 30 107 38L98 64L120 86Z", "clay"),
    6:() => it("M100 150C88 136 84 118 86 98C60 100 32 84 16 22C36 40 50 42 62 40C76 46 88 58 94 72C92 52 98 34 116 32C126 32 132 38 138 46L122 50C118 54 116 62 116 72C122 58 132 48 142 42C154 44 168 40 186 24C172 86 142 102 116 100C118 118 114 136 100 150Z", "brass"),
    7:() => it("M52 72L70 72L150 24L150 136L70 104L52 104C40 104 34 98 34 88C34 78 40 72 52 72Z", "brass") + it("M66 104L88 112L94 146L74 146Z", "ox") + it(ell(150, 80, 14, 57), "cream") + P(ell(151, 82, 8, 45), DARK),
    8:() => it(box(38, 52, 124, 92, 12), "cream") + P(box(50, 64, 100, 62, 6), "#17392b") + L("M62 80L74 90L62 100M82 102L102 102", "#9cba9b", 6) + P(box(128, 132, 16, 5, 2), "#8c4336") + hat("fedora", "brass", "ink", 100, 64, -4, 1.2, 1),
    9:() => rod("M56 62C34 40 44 14 74 18", "ox", 6, .7) + it("M34 88L64 46Q68 42 74 42L166 42Q176 42 176 52L176 124Q176 134 166 134L74 134Q68 134 64 130Z", "cream") + P(circ(62, 88, 9), DARK) + N("Sold", 121, 104, 46, "#8c4336"),
    10:() => it(box(26, 26, 148, 118, 14), "cream") + P("M40 26L160 26Q174 26 174 40L174 62L26 62L26 40Q26 26 40 26ZM26 130L174 130Q174 144 160 144L40 144Q26 144 26 130Z", "#8c4336") + P(box(64, 40, 72, 9, 4.5), "#eae0c8") + L("M48 108C54 78 66 80 62 106C70 82 82 84 76 108C92 78 100 88 94 106C106 96 110 88 116 108C124 108 130 90 138 92C136 110 144 110 152 98", DARK, 7),
    11:() => it(circ(100, 56, 42), "brass") + L(circ(100, 56, 32), "#8a6634", 3.5) + N("40", 99, 73, 48, "#4a3315") + it("M46 116L62 116L56 150L40 150ZM138 116L154 116L160 150L144 150Z", "brass") + it(box(20, 98, 160, 20, 5), "wood"),
    12:() => rod("M44 14L44 88L128 88L128 14M86 88L86 148", "brass", 12) + fb(164, 36, .62, -34) + L("M104 62Q128 56 142 46", "#eae0c8", 5, 'stroke-dasharray="1 11"'),
    13:() => it("M44 22L156 22Q178 22 178 44L178 98Q178 120 156 120L106 120L70 150L70 120L44 120Q22 120 22 98L22 44Q22 22 44 22Z", "cream") + N("Ha ha", 99, 87, 48, DARK),
    14:() => it(pos(box(-58, -38, 116, 76, 6), 104, 104, 8), "brass2") + it(pos(box(-58, -38, 116, 76, 6), 98, 88, -6), "sage") + it(pos(box(-58, -38, 116, 76, 6), 98, 72, 2), "cream") + L(pos("M-54 -33L-4 6Q0 9 4 6L54 -33", 98, 72, 2), "#a89e82", 5) + it(circ(152, 36, 25), "clay", .8) + N("99", 151, 48, 32, "#f3ecda"),
    15:() => it(star(100, 80, 70, .54, 6) + [0, 1, 2, 3, 4, 5].map(i => circ(100 + 70 * Math.cos((i * 60 - 90) * Math.PI / 180), 80 + 70 * Math.sin((i * 60 - 90) * Math.PI / 180), 9)).join(""), "brass") + P(circ(100, 80, 29), "#7a582b") + P(circ(101, 81.5, 28), "#17392b") + N("C", 100, 97, 46, "#f3ecda"),
    16:() => it("M40 30C56 18 74 22 86 38L106 74L150 84C168 88 176 104 168 120C164 130 150 132 138 126L84 110C76 108 70 102 66 94L34 56C28 48 30 38 40 30Z", "wood") + L("M44 62L66 42M58 78L80 56M118 120L124 78M134 124L142 84", "#d0a860", 7),
    17:() => it("M40 20L78 20L78 84C78 112 122 112 122 84L122 20L160 20L160 86C160 162 40 162 40 86Z", "clay") + it(box(38, 12, 42, 30, 4) + box(120, 12, 42, 30, 4), "cream") + it(pos(box(-36, -13, 72, 26, 13), 100, 60, -28), "tob") + P(pos(box(-13, -13, 26, 26, 0), 100, 60, -28), "#eae0c8"),
    18:() => it(star(98, 48, 44), "brass") + it("M50 76L150 76L140 150L60 150Z", "slate") + P("M76 90L84 90L87 138L80 138ZM96 90L104 90L104 138L96 138ZM116 90L124 90L120 138L113 138Z", "#3a525b") + it(box(40, 64, 120, 17, 6), "slate"),
    19:() => rod("M62 124L48 150M138 124L152 150", "brass", 11) + it(pos("M-24 0C-24 -28 24 -28 24 0Z", 60, 40, -36) + pos("M-24 0C-24 -28 24 -28 24 0Z", 140, 40, 36), "brass") + it(circ(100, 86, 58), "brass") + P(circ(100, 86, 45), "#7a582b") + P(circ(101.5, 88, 44), "#f1e8d3") + N("12:59", 100, 100, 32, "#8c4336"),
  };
  const trophy = k => { if (!made["t" + k]){ made["t" + k] = 1; put(`<g id="aw-p-t${k}">${PLINTH + (DRAW[k] || DRAW[0])()}</g>`); } const n = svg(`<use href="#aw-p-t${k}"/>`, 200, 200, "aw-tr"); n.setAttribute("viewBox", BOX); return n; };
  const inner = k => { trophy(k); return `<use href="#aw-p-t${k}"/>`; };

  /* ---------- black tie: the same friend as everywhere, and over his shoulders a dinner jacket, in the units of his own body (see bust in the kit of stickers.js). Most wear the dark one, some came in cream or in velvet ---------- */
  const SUIT = [["night", "ox", "#2f6049"], ["night", "ox", "#2f6049"], ["cream", "ink", "#b9ad8c"], ["night", "brass", "#2f6049"], ["ox", "ink", "#6c3026"]], LEAN = {hope:[-1, 1], smug:[-1, 1], won:[-1, 4], sad:[1, 3], cry:[1, 3], sleep:[1, 3]};
  const suit = (k, mood) => { const [m, tie, lap] = SUIT[k], [u, v] = LEAN[mood] || [-1, 0], w = d => pos(d, 100 + 2.76 * u, 96.6 + .92 * v, 0, 1.546, -1);
    return it(w("M9 38.5C22 42 36 47 42 58C46 68 47 82 47 106L-68 106C-68 74 -63 58 -49 50C-40 45.5 -31 43 -26.5 36.5C-16 47 0 47 9 38.5Z"), m, 1.1) + P(w("M-25 38C-16 46 0 46 8.5 39L9 46L-3 92L-26 48Z"), m === "cream" ? "#fffaf0" : "#eae0c8")
      + P(w("M-26.5 36.5L-35 50L-27 58L-31 63L-4 106L-1 92L-25 46ZM9 38.5L18 48L12 55L17 60L-1 106L-4 92L8.5 46Z"), lap) + it(w("M-9 47L-25 39.5C-27.5 44 -27.5 50 -25 54.5ZM-9 47L7 39.5C9.5 44 9.5 50 7 54.5Z" + circ(-9, 47, 3.6)), tie, .7) + P(w(circ(-5.5, 66, 1.5) + circ(-4, 77, 1.5)), "#8a6634"); };
  /* one svg, so a poster can take it apart again: the head is an svg of its own inside */
  function tux(name, mood, o){
    o = o || {}; const id = "vt" + AW.key(name), m = mood || "happy", head = STK.guy(m, id), n = svg("", 200, 264, "aw-tux"), t = document.createElementNS(NS, "g"); let h = 0; for (const c of id) h = h * 31 + c.charCodeAt(0) >>> 0;
    head.setAttribute("width", 200); head.setAttribute("height", 200); head.setAttribute("x", 0); head.setAttribute("y", 0); t.innerHTML = suit((h >>> 3) % SUIT.length, m); n.append(head, t); return n;
  }
  /* the prize of the night: one brass cup on a dark foot. The party went well, somebody left his hat on it */
  function statue(){
    if (!made.statue){ made.statue = 1; put(`<g id="aw-p-statue">${G("translate(6 33) scale(.875)", rod("M54 54C2 46 4 122 74 134M146 54C198 46 196 122 126 134", "brass", 12, 1.5) + it("M40 30L160 30C160 108 142 160 109 182L109 214L91 214L91 182C58 160 40 108 40 30Z", "brass", 2) + it(ell(100, 198, 18, 7), "brass") + it("M68 240C72 226 86 222 92 212L108 212C114 222 128 226 132 240Z", "brass", 1.3) + it(box(34, 24, 132, 14, 6), "brass", 1.3) + it(box(44, 238, 112, 28, 6), "wood", 1.3) + P(box(74, 246, 52, 12, 2), "#d0a860")) + hat("fedora", "cream", "ox", 126, 68, 15, 1.36, 1)}</g>`); }
    const n = svg('<use href="#aw-p-statue"/>', 200, 270, "aw-statue"); n.setAttribute("viewBox", "0 -22 200 304"); return n;
  }

  /* ---------- the envelope. Three layers: the back with its red lining, the card, the front. The strip on top is what gets torn off ---------- */
  const TEAR = (() => { const l = Array.from({length:21}, (_, i) => (10 + i * 14) + " " + (44 + (i % 2 ? 5 : -4) + (i * 7 % 5) - 2)); return {top:"M" + l.join("L"), back:"L" + l.slice().reverse().join("L")}; })();
  function envelope(k){
    const n = document.createElement("div"); n.className = "aw-env"; n.setAttribute("aria-hidden", "true");
    n.append(svg(P(box(10, 22, 280, 168, 12), "#7a582b") + P("M14 60L286 60L286 120L14 120Z", "#64271d"), 300, 200, "aw-env__b"), svg(it(box(28, 30, 244, 140, 6), "cream", 1.2) + L(box(40, 42, 220, 116, 2), "#c9b98f", 2.5), 300, 200, "aw-env__c"),
      svg(it(`${TEAR.top}L290 178Q290 190 278 190L22 190Q10 190 10 178Z`, "brass", 1.3) + L("M16 186L120 108Q150 88 180 108L284 186", "#a07a3c", 4), 300, 200, "aw-env__f"),
      svg(it(`M10 34Q10 22 22 22L278 22Q290 22 290 34L290 44${TEAR.back}Z`, "brass", 1.1), 300, 200, "aw-env__s"),
      svg(it(pos(star(0, 0, 41, .88, 13), 150, 112, 0), "ox", 1.3) + C(150, 112, 28, F("#6c2d22")) + `<svg x="126" y="86" width="48" height="48" viewBox="${BOX}">${inner(k)}</svg>`, 300, 200, "aw-env__w")); return n;
  }

  /* ---------- the certificate: paper, a border like on old money, a seal, a line to sign on. Black tie for your wall ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c])), pen = document.createElement("canvas").getContext("2d");
  const wide = (t, font) => { pen.font = font.replace("$", "100px"); return pen.measureText(t).width / 100; }, DISP = "700 $ ExileHead, sans-serif", NUM = "800 $ 'ExileHead', sans-serif", fit = (t, font, max, w) => Math.min(max, w / Math.max(.1, wide(t, font)));
  /* a rosette or a band of fine lines: many waves on top of each other, each a little further on */
  const mid = (a, b) => ((+a[0] + +b[0]) / 2).toFixed(1) + " " + ((+a[1] + +b[1]) / 2).toFixed(1), soft = (l, shut) => { if (shut) l = l.slice(0, -1); const n = l.length; let d = "M" + (shut ? mid(l[n - 1], l[0]) : l[0].join(" ")); for (let i = shut ? 0 : 1; i < (shut ? n : n - 1); i++) d += "Q" + l[i].join(" ") + " " + mid(l[i], l[(i + 1) % n]); return d + (shut ? "Z" : "L" + l[n - 1].join(" ")); };
  const band = (x0, x1, y, h, n, turns, c) => { let o = ""; for (let i = 0; i < n; i++){ const S = turns * 8, l = []; for (let s = 0; s <= S; s++){ const t = s / S, a = t * Math.PI * 2 * turns + i * Math.PI * 2 / n; l.push([(x0 + (x1 - x0) * t).toFixed(1), (y + Math.sin(a) * h * (.7 + .3 * Math.cos(a * .5 + i))).toFixed(1)]); } o += `<path d="${soft(l)}"/>`; } return `<g fill="none" stroke="${c}" stroke-width="1.300">${o}</g>`; };
  const rosette = (cx, cy, r, n, c, lobes = 12) => { let o = ""; for (let i = 0; i < n; i++){ const S = lobes * 8, l = []; for (let s = 0; s <= S; s++){ const a = s / S * Math.PI * 2, q = r * (.66 + .34 * Math.sin(lobes * a + i * Math.PI * 2 / n)); l.push([(cx + q * Math.cos(a)).toFixed(1), (cy + q * Math.sin(a)).toFixed(1)]); } o += `<path d="${soft(l, true)}"/>`; } return `<g fill="none" stroke="${c}" stroke-width="1.200">${o}</g>`; };
  /* written into the page once: eight certificates point at the same border */
  const border = () => { if (!made.border){ made.border = 1; const X = 1352, Y = 1000, a = "#294e3e", b = "#ac8a4f", top = band(92, X - 92, 58, 23, 6, 20, a) + band(92, X - 92, 58, 23, 4, 10, b), side = G("translate(58 0) rotate(90)", band(92, Y - 92, 0, 23, 6, 14, a) + band(92, Y - 92, 0, 23, 4, 7, b)), cor = (x, y) => C(x, y, 47, F("#f5f1e9")) + rosette(x, y, 46, 5, a) + rosette(x, y, 30, 4, b, 8) + C(x, y, 9, F(b));
    put(`<g id="aw-border"><g opacity=".12">${rosette(676, 520, 380, 8, a, 18)}</g><rect x="26" y="26" width="${X - 52}" height="${Y - 52}" fill="none" stroke="${a}" stroke-width="5"/><rect x="90" y="90" width="${X - 180}" height="${Y - 180}" fill="none" stroke="${a}" stroke-width="2.500"/><rect x="99" y="99" width="${X - 198}" height="${Y - 198}" fill="none" stroke="${b}" stroke-width="1.500"/>${top}${G(`translate(0 ${Y - 116})`, top)}${side}${G(`translate(${X - 116} 0)`, side)}${cor(58, 58) + cor(X - 58, 58) + cor(58, Y - 58) + cor(X - 58, Y - 58)}</g>`); } return '<use href="#aw-border"/>'; };
  const SIGN = "M4 34C26 2 44 -8 40 14 36 36 14 58 22 60 32 62 48 18 60 20 68 22 54 50 62 50 72 50 80 28 86 30 92 32 82 50 92 50 104 50 112 24 128 20 142 18 132 48 120 48 108 46 126 26 144 34 152 38 148 52 158 50 170 48 176 30 184 32 190 34 180 52 190 52 202 52 212 22 222 -6 224 -14 212 4 208 30 204 56 218 50 232 34 238 30 236 50 246 52 262 54 280 34 316 30";
  function certificate(o){
    const c = AW.of(o.k), X = 1352, name = esc(o.name), last = o.k === 1, z = fit(o.name, DISP, 148, 920), a = fit(c.a, DISP, 66, 860), lg = fit(o.league, NUM, 54, 900), over = `${o.yr} season`;
    const n = svg(`<rect width="${X}" height="1000" fill="#f5f1e9"/>${border()}`
      + N(esc(o.league), 676, 184, lg.toFixed(1), "#162d23", 'letter-spacing="2"') + `<g stroke="#ac8a4f" stroke-width="3" stroke-linecap="round"><path d="M412 218H540M812 218H940"/></g>` + N(over, 676, 230, 34, "#765d30")
      + N((AW.isHost(o.k) ? "The table does not lie" : "The league has voted") + ". This goes to", 676, 322, 32, "#485d53") + T(name, 676, 452, z.toFixed(1), "#162d23")
      + `<path d="M296 492H1056" stroke="#162d23" stroke-width="2.500"/>` + T(esc(c.a), 676, 580, a.toFixed(1), last ? "#8a372b" : "#8d6e39") + N(esc(o.line || c.s), 676, 634, fit(o.line || c.s, NUM, 36, 900).toFixed(1), "#364c41")
      /* the seal: two ribbons, a brass rim, the trophy on green */
      + it("M630 816L602 914L634 898L654 924L678 834ZM722 816L750 914L718 898L698 924L674 834Z", last ? "tob" : "ox", 1.4) + it(star(676, 782, 92, .92, 22), "brass", 2) + C(676, 782, 72, F("#8a6634")) + C(677, 783.5, 70, F("#1b3e30")) + `<svg x="620" y="724" width="112" height="112" viewBox="${BOX}">${inner(o.k)}</svg>`
      + `<g transform="translate(196 742)" fill="none" stroke="#294e3e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="${SIGN}"/></g><g stroke="#162d23" stroke-width="2.500"><path d="M170 822H522M830 822H1182"/></g>` + N("THE COMMISH", 346, 852, 27, "#485d53", 'letter-spacing="4"') + T(esc(o.date), 1006, 804, 40, "#294e3e") + N("THE NIGHT IT HAPPENED", 1006, 852, 27, "#485d53", 'letter-spacing="4"')
      + N("joinexile.com/awards", 1244, 889, 19, "#576c62", 'text-anchor="end" style="text-anchor:end"'), X, 1000, "aw-cert");
    n.setAttribute("aria-hidden", "false"); n.setAttribute("role", "img"); n.setAttribute("aria-label", `Certificate. ${o.league}, ${over}. ${c.a}: ${o.name}.`); return n;
  }

  /* ---------- an svg from here as a canvas. STK.image packs the parts and the letters in and leaves ten units around it, which are cut off again ---------- */
  async function picture(n, w, h){ await Promise.all(["700 40px ExileHead", "800 40px 'ExileHead'"].map(f => document.fonts.load(f).catch(() => {}))); const [, , vw, vh] = n.getAttribute("viewBox").split(" ").map(Number), k = w / vw, im = await STK.image(n, Math.round((vw + 20) * k)), c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(im, -10 * k, -10 * k, (vw + 20) * k, (vh + 20) * k); return c; }

  /* ---------- the poster: the stage from above, the champion in the light, then the list ---------- */
  const place = (n, x, y, w, h) => { [["x", x], ["y", y], ["width", w], ["height", h]].forEach(q => n.setAttribute(...q)); return n.outerHTML; }, face = (n, x, y, s, mood) => place(STK.guy(mood || "happy", "vt" + AW.key(n)), x, y, s, s);
  function poster(o){
    const X = 1080, Y = 1350, champ = o.rows.find(r => r.k === 0), rest = o.rows.filter(r => r.k !== 0), n = rest.length, top = 556, step = (Y - 118 - top) / n, folds = []; for (let i = 0; i < 9; i++) folds.push(`<rect x="${i * 24}" width="12" height="${Y}" fill="#4e1c1b"/><rect x="${X - 216 + i * 24}" width="12" height="${Y}" fill="#4e1c1b"/>`);
    let s = `<defs><linearGradient id="awp-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#123225"/><stop offset=".5" stop-color="#143024"/><stop offset="1" stop-color="#05150e"/></linearGradient><linearGradient id="awp-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9b3f39"/><stop offset="1" stop-color="#4a1a19"/></linearGradient><linearGradient id="awp-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8ead3" stop-opacity=".34"/><stop offset="1" stop-color="#f8ead3" stop-opacity="0"/></linearGradient><linearGradient id="awp-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8ead3"/><stop offset=".5" stop-color="#f0c988"/><stop offset="1" stop-color="#d0a65c"/></linearGradient></defs>`;
    s += `<rect width="${X}" height="${Y}" fill="url(#awp-b)"/><path d="M540 -60L230 560H850Z" fill="url(#awp-l)"/><g><path d="M0 0H200C190 300 90 420 40 620V${Y}H0Z" fill="url(#awp-v)"/><path d="M${X} 0H${X - 200}C${X - 190} 300 ${X - 90} 420 ${X - 40} 620V${Y}H${X}Z" fill="url(#awp-v)"/><g stroke="#3d1413" stroke-width="7" fill="none" opacity=".75"><path d="M44 0C44 300 24 420 14 620M96 0C94 280 48 440 26 640M150 0C146 260 72 420 38 610M${X - 44} 0C${X - 44} 300 ${X - 24} 420 ${X - 14} 620M${X - 96} 0C${X - 94} 280 ${X - 48} 440 ${X - 26} 640M${X - 150} 0C${X - 146} 260 ${X - 72} 420 ${X - 38} 610"/></g></g>`;
    s += `<path d="M0 0H${X}V54${Array.from({length:9}, (_, i) => `Q${X - i * 120 - 60} 118 ${X - i * 120 - 120} 54`).join("")}Z" fill="#81322e" stroke="#ecc27c" stroke-width="7"/>`;
    s += N(esc(o.league), 540, 158, fit(o.league, NUM, 46, 640).toFixed(1), "#f5deb7") + T("Awards night", 540, 246, 96, "#f0d9a4") + N(o.yr + " season", 540, 290, 34, "#e3decf");
    if (champ && champ.names.length){ const w = champ.names[0]; s += `<ellipse cx="540" cy="506" rx="300" ry="26" fill="#f8ead3" opacity=".3"/>` + `<svg x="176" y="370" width="156" height="156" viewBox="${BOX}">${inner(0)}</svg>` + place(tux(w, "smug"), 322, 286, 186, 246) + `<g transform="translate(542 0)" style="text-anchor:start">` + N("Champion", 0, 398, 42, "#f0c988", 'style="text-anchor:start"') + T(esc(w), -4, 470, fit(w, DISP, 84, 372).toFixed(1), W, 'style="text-anchor:start"') + `</g>`; }
    rest.forEach((r, i) => { const y = top + i * step, hh = step - 12, last = r.k === 1, m = Math.min(hh - 8, 74), names = r.names.join(" and ") || "Nobody", c = AW.of(r.k); s += `<rect x="84" y="${y}" width="912" height="${hh}" rx="24" fill="${last ? "#8a372b" : "#224435"}" stroke="${last ? "#e2a091" : "#90ae9f"}" stroke-opacity=".7" stroke-width="2.500"/><svg x="98" y="${y + (hh - m) / 2}" width="${m}" height="${m}" viewBox="${BOX}">${inner(r.k)}</svg>` + T(esc(c.a), 190, y + hh / 2 + 12, fit(c.a, DISP, 45, 420).toFixed(1), last ? "#eedad6" : "#f5deb7", 'style="text-anchor:start"');
      const z = fit(names, DISP, 48, 262); s += T(esc(names), 900 - (r.names.length > 1 ? 44 : 0), y + hh / 2 + 13, (r.names.length > 1 ? Math.min(z, fit(names, DISP, 48, 226)) : z).toFixed(1), W, 'style="text-anchor:end"') + r.names.slice(0, 2).map((x, j, l) => face(x, 906 - (l.length - 1 - j) * 40, y + (hh - 80) / 2 - 2, 80, last ? "sad" : "happy")).join(""); });
    s += N("joinexile.com/awards", 84, Y - 42, 38, "#e3decf", 'style="text-anchor:start"') + T("Exile.", 996, Y - 38, 58, W, 'style="text-anchor:end"'); return svg(s, X, Y, "aw-poster");
  }
  window.AA = {trophy, tux, statue, envelope, certificate, poster, picture, svg, esc, face};
})();
