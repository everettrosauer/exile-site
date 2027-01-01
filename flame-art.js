/* One match a day. The one of today burns in its stand, the burnt ones lie beside it, and the two friends look at each other over the light (/flame). Everything is drawn here in code. window.FLA, used by flame.js (the page) and flame-strip.js (the rows on other pages).
     FLA.LOOKS                              the seven sizes of the flame: {k, name, line}. The step comes from the brain (FL.step), 0 to 6. -1 is the match before it was ever lit
     FLA.svg({step, mood, n, look, cut, dark})   the match as a still picture. n: the number on the plate, and how many burnt ones lie there. cut: for small places. dark: only the outline. look: not used any more
                                            moods: sleep happy wait worry panic cheer proud gone
     FLA.fire({step, mood, n, look})        the match alive: {node, set({...}), jump(), poke(), stop()}. One shape that is worked out again thirty times a second, only while somebody can see it
     FLA.sit({name, hat, side, lit, twin})  one of the two, side "l" or "r". lit: played today, so the lamp is on. Else only the ring, asleep
     FLA.guy(name, mood, hat, twin)         the face that belongs to a name, the same one as everywhere on Exile
     FLA.far() logs() log() bucket(full)    the table, its shadow, the coal
     FLA.poster({...}) -> canvas            1080 square, for the chat (w, h, mid, base, k and bare: the same place in another frame, without words)
   No word from outside goes through innerHTML: names are set as text, the number is a number. */
(function(){
  "use strict";
  if (!window.AR || window.FLA) return;
  const {h} = AR, NS = "http://www.w3.org/2000/svg", NAVY = "#0b1d15", W = "#fbf6eb", calm = () => AR.CALM.matches, FLA = window.FLA = {}; let uid = 0;

  /* ---------- pens ---------- */
  const draw = (w, hh, inner, cls) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", `0 0 ${w} ${hh}`); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); if (cls) s.setAttribute("class", cls); s.innerHTML = inner; return s; };
  const P = (d, f, x) => `<path d="${d}" fill="${f}"${x ? " " + x : ""}/>`, L = (d, c, w, x) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x ? " " + x : ""}/>`, C = (x, y, r, f, m) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${m ? " " + m : ""}/>`, E = (x, y, a, b, f, m) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${m ? " " + m : ""}/>`, R = (x, y, w, hh, r, f, m) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${r}" fill="${f}"${m ? " " + m : ""}/>`, K = (w = 5) => `stroke="${NAVY}" stroke-width="${+(w * .78).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"`;
  const KT = () => STK.kit, T = (d, m, k = 2.4) => KT().lit(d, m, k), BX = (x, y, w, hh, r) => KT().box(x, y, w, hh, r), AT = (d, x, y, a, z, f) => KT().pos(d, x, y, a, z, f);
  const G = (t, s) => `<g transform="${t}">${s}</g>`, star = (x, y, r, q = .46) => { let d = ""; for (let i = 0; i < 10; i++){ const t = (i * 36 - 90) * Math.PI / 180, z = i % 2 ? r * q : r; d += (i ? "L" : "M") + (x + z * Math.cos(t)).toFixed(1) + " " + (y + z * Math.sin(t)).toFixed(1); } return d + "Z"; }, glint = (x, y, r) => `M${x} ${y - r}Q${x + r * .14} ${y - r * .14} ${x + r} ${y}Q${x + r * .14} ${y + r * .14} ${x} ${y + r}Q${x - r * .14} ${y + r * .14} ${x - r} ${y}Q${x - r * .14} ${y - r * .14} ${x} ${y - r}Z`;

  /* ---------- the seven flames. w: half as wide as the belly, by: where it is widest, tips and dips from the left to the right, face: the middle. All in a box of 260 by 300, y goes up from the head of the match ---------- */
  const X0 = 130, Y0 = 282, SHAPE = {
    "-1":{w:24, by:24, tips:[[5, 70]], dips:[], face:34, c:["#ab6637", "#d9a155", "#f8e6bd"]},
    0:{w:40, by:42, tips:[[10, 150]], dips:[], face:70, c:["#b5693c", "#d9a155", "#f8e6bd"]},
    1:{w:47, by:48, tips:[[10, 190]], dips:[], face:84, c:["#b5633a", "#d99d52", "#f8e4b8"]},
    2:{w:54, by:54, tips:[[10, 226]], dips:[], face:98, c:["#ad5738", "#d6934c", "#f7dfae"]},
    3:{w:61, by:60, tips:[[-38, 168], [15, 254]], dips:[[-19, 156]], face:110, c:["#a04c38", "#d08546", "#f5d8a0"]},
    4:{w:67, by:66, tips:[[-44, 184], [14, 276]], dips:[[-22, 170]], face:120, c:["#8c4336", "#c97a42", "#f2cf92"]},
    5:{w:71, by:70, tips:[[-48, 190], [8, 290], [48, 202]], dips:[[-25, 180], [32, 190]], face:126, c:["#3a525b", "#7b9ca5", "#e6ece4"]},
    6:{w:76, by:74, tips:[[-58, 186], [-20, 250], [18, 304], [56, 208]], dips:[[-42, 180], [-4, 232], [40, 196]], face:136, c:["#9f783c", "#ddb76c", "#fbf0d2"]}};
  FLA.LOOKS = [{k:"spark", name:"A spark", line:"It just caught."}, {k:"kid", name:"Small fire", line:"Two hands fit around it."}, {k:"warm", name:"Warm hands", line:"Coats off."}, {k:"cool", name:"Big fire", line:"The neighbors noticed."}, {k:"champ", name:"Brass stand", line:"It earned the good stand."}, {k:"blue", name:"Blue fire", line:"The hottest fire is blue."}, {k:"goat", name:"The GOAT", line:"Nobody argues."}];
  const f1 = v => v.toFixed(1), pt = (x, y) => f1(X0 + x) + " " + f1(Y0 - y);
  /* his outline at the moment t. The sway runs up through him, so it licks instead of wagging. en: how wild. z: smaller, for the lighter flames inside */
  function outline(S, t, en, z = 1, ph = 0){
    const {w, by, tips, dips} = S, top = Math.max(...tips.map(p => p[1])), mv = ([x, y], s, tip) => { const q = Math.pow(y / 210, 1.5) * en, v = t - y * .0065; return [(x + q * (10 * Math.sin(v * 2.3 + ph) + 5.5 * Math.sin(v * 4.1 + s * 1.9 + ph)) + (tip ? q * 5 * Math.sin(t * 5.3 + s * 2.4) : 0)) * z, by * .34 * (1 - z) + (y + en * (tip ? 6 : 2.5) * Math.sin(t * 3.1 + s * 2.1 + ph)) * z]; };
    const T = tips.map((p, i) => mv(p, i, true)), D = dips.map((p, i) => mv(p, i + .5)), b = 1 + .016 * en * Math.sin(t * 2.6 + ph), wl = -w * z * b, wr = w * z * b, yb = by * .34 * (1 - z) + by * z, y0 = by * .34 * (1 - z), a = T[0], e = T[T.length - 1];
    let d = `M${pt(0, y0)}C${pt(wl * .6, y0)} ${pt(wl, yb * .4 + y0 * .5)} ${pt(wl, yb)}C${pt(wl * 1.02, yb + (a[1] - yb) * .4)} ${pt(a[0] + (T.length > 1 ? w * .1 : -w * .06) * z, a[1] - (a[1] - yb) * .36)} ${pt(...a)}`;
    D.forEach((p, i) => { const u = T[i], n = T[i + 1]; d += `C${pt(u[0] + (p[0] - u[0]) * .3, u[1] - (u[1] - p[1]) * .5)} ${pt(p[0] - (p[0] - u[0]) * .56, p[1])} ${pt(...p)}C${pt(p[0] + (n[0] - p[0]) * .5, p[1])} ${pt(n[0] - (n[0] - p[0]) * .3, n[1] - (n[1] - p[1]) * .48)} ${pt(...n)}`; });
    return d + `C${pt(e[0] - (T.length > 1 ? w * .1 : -w * .1) * z, e[1] - (e[1] - yb) * .36)} ${pt(wr * 1.02, yb + (e[1] - yb) * .4)} ${pt(wr, yb)}C${pt(wr, yb * .4 + y0 * .5)} ${pt(wr * .6, y0)} ${pt(0, y0)}Z`;
  }

  /* ---------- the stand with the number, the match in it and the burnt ones of the days before. The flame sits on the head of the match, so it is moved up and made smaller ---------- */
  const LIFT = 112, SZ = .55, TALL = {sleep:.74, worry:.84, panic:.64, gone:.2, cheer:1.08}, WD = ["#f3dcb2", "#c9a06a", "#7a582b"], CH = "#1c130b";
  const put = (sx, sy, x) => `translate(${f1(X0 + (x || 0))} ${Y0 - LIFT}) scale(${(SZ * sx).toFixed(3)} ${(SZ * sy).toFixed(3)}) translate(${-X0} ${-Y0})`;
  const PILE = [[13, 287, -3, 1], [247, 286, 4, -1], [19, 278, 9, 1], [243, 277, -8, -1], [5, 272, -12, 1], [254, 291, 2, -1], [26, 292, 3, 1], [238, 270, 13, -1], [10, 265, 2, 1], [251, 268, -15, -1], [1, 281, 15, 1], [256, 280, -5, -1]];
  const burnt = ([x, y, a, f]) => L(AT("M0 0L30 0", x, y, a, 1, f), "#7a582b", 5) + L(AT("M0 -.8L29 -.8", x, y, a, 1, f), "#d5ab72", 3) + L(AT("M28 -.5C35 -.5 40 -2 44 -7", x, y, a, 1, f), CH, 4.4) + P(AT("M40 -6C40 -10 43 -12 46 -11C49 -10 49 -6 47 -4C44 -2 40 -3 40 -6Z", x, y, a, 1, f), CH);
  const back = (i, off, n) => PILE.slice(0, Math.max(0, Math.min(PILE.length, (n || 0) - 1))).map(burnt).join("") + E(X0 + 8, 289, 76, 6, "#0a1c14") + (off ? "" : T(BX(X0 - 6, 168, 12, 66, 0), WD, 2) + P(AT("M-6 16L-6 2C-6 -5 6 -5 6 2L6 12C3 10 -2 17 -6 16Z", X0, 168, 0, 1), CH));
  const front = (i, n, off) => { const t = String(n === undefined || n === null ? "" : Math.round(n)), z = t.length > 2 ? 27 : 34, w = t.length > 2 ? 74 : 62, gold = i > 3 && !off; return T("M76 226L184 226L195 286C195 288 194 289 192 289L68 289C66 289 65 288 65 286Z", gold ? "brass" : ["#6f9f86", "#24503c", "#122e22"], 2.8) + P("M79 229.500L181 229.500L182 235L78 235Z", gold ? "#7a582b" : "#47201a")
      + (t ? T(BX(X0 - w / 2, 239, w, 41, 2), gold ? "cream" : "brass", 1.6) + `<text class="fa-n" x="${X0}" y="${f1(258.5 + z * .35)}" font-size="${z}" fill="#2a1f10">${t}</text>` : ""); };

  /* everything as one text: the parts that move have a class */
  const paint = (o, t, en) => {
    const i = o.step, S = SHAPE[i], gone = o.mood === "gone", main = outline(S, t, en), k = TALL[o.mood] || 1;
    if (o.dark) return `<g opacity=".75">${back(i, false)}<g transform="${put(1, 1)}">${P(main, "none", `class="fa-o" stroke="#8fb5a0" stroke-opacity=".7" stroke-width="5" stroke-dasharray="1 11" stroke-linecap="round"`)}</g>${front(0, null, true)}</g>`;
    return back(i, gone, o.n) + (gone ? "" : `<g class="fa-f" transform="${put(1, k)}">` + P(main, S.c[0], 'class="fa-o"') + P(outline(S, t, en, .8, .5), S.c[1], 'class="fa-m"') + P(outline(S, t, en, .58, 1.1), S.c[2], 'class="fa-c"') + "</g>") + front(i, o.n, gone);
  };
  const EN = {sleep:.55, happy:1, wait:.9, worry:1.15, panic:1.5, cheer:1.6, proud:.95, gone:.3};
  FLA.svg = o => { const q = Object.assign({step:0, mood:"wait"}, o), s = draw(260, 300, paint(q, 1.35 + q.step * .7, EN[q.mood] || 1), "fa" + (q.cut ? " fa--cut" : "") + (q.dark ? " fa--dark" : "")); return s; };
  /* cut to what is really there, for small places: the match fills its box, whatever its size is */
  FLA.mini = o => { const s = FLA.svg(Object.assign({cut:true}, o)), S = SHAPE[o.step], top = Math.max(...S.tips.map(p => p[1])) * SZ * (TALL[o.mood] || 1) + LIFT + 14, side = Math.max((top + 14) / 2, 76); s.setAttribute("viewBox", `${f1(X0 - side)} ${f1(Y0 + 14 - side * 2)} ${f1(side * 2)} ${f1(side * 2)}`); return s; };

  /* ---------- the match alive ---------- */
  FLA.fire = o => {
    const q = Object.assign({step:0, mood:"wait", n:null, look:0}, o), node = h("div", "fa-box"), svg = draw(260, 300, "", "fa"), bits = draw(260, 300, "", "fa fa-bits"); node.append(svg, bits); let t = Math.random() * 9, last = 0, raf = 0, on = true, seen = true, en = 1, y = 0, v = 0, sq = 0, sv = 0, giggle = 0, X = null, dim = TALL[q.mood] || 1; const sparks = [];
    const S = () => SHAPE[q.step], mood = () => giggle > 0 ? "cheer" : q.mood, take = () => { svg.innerHTML = paint(q, t, en); X = {f:svg.querySelector(".fa-f"), o:svg.querySelector(".fa-o"), m:svg.querySelector(".fa-m"), c:svg.querySelector(".fa-c")}; };
    for (let i = 0; i < 16; i++){ const c = document.createElementNS(NS, "circle"); c.setAttribute("r", 0); bits.append(c); sparks.push({c, t:1, life:1}); }
    const spark = (x, yy, vx, vy, r, life) => { const p = sparks.find(p => p.t >= p.life); if (!p) return; Object.assign(p, {t:0, x, y:yy, vx, vy, r, life, s:Math.random() * 9}); p.c.setAttribute("fill", q.step === 5 ? (Math.random() < .5 ? "#b3cbc6" : "#fbf6eb") : q.step === 6 ? ["#f0c988", "#e0b26a", "#f3ecda"][Math.floor(Math.random() * 3)] : Math.random() < .5 ? "#f0c988" : "#e09e69"); };
    const frame = d => {
      t += d * (q.mood === "panic" ? 1.7 : q.mood === "worry" ? 1.25 : q.mood === "sleep" ? .6 : 1); en += ((EN[mood()] || 1) - en) * Math.min(1, d * 5);
      v -= 900 * d; y += v * d; if (y < 0){ if (v < -120){ sv += v * .0042; } y = 0; v = 0; } sv += (-sq * 210 - sv * 13) * d; sq += sv * d; sq = Math.max(-.34, Math.min(.34, sq));
      const low = q.mood === "worry" ? .84 + .06 * Math.sin(t * 9) * Math.sin(t * 2.3) : q.mood === "panic" ? .64 + .07 * Math.sin(t * 13) * Math.sin(t * 3.1) : TALL[mood()] || 1; dim += (low - dim) * Math.min(1, d * 12); const breath = 1 + .012 * Math.sin(t * 2.2), jit = q.mood === "panic" ? Math.sin(t * 38) * 1.4 : 0;
      if (X && X.f){ const s = S(); X.f.setAttribute("transform", put((1 - sq * .8) * (dim * .4 + .6), (1 + sq + y / 420) * dim * breath, jit)); X.o.setAttribute("d", outline(s, t, en)); X.m.setAttribute("d", outline(s, t, en, .8, .5)); X.c.setAttribute("d", outline(s, t, en, .6, 1.1)); }
      if (giggle > 0) giggle -= d;
      if (Math.random() < d * (q.step < 0 ? 1 : 2 + q.step * .7) * (q.mood === "sleep" ? .5 : 1)) spark(X0 + (Math.random() - .5) * S().w * 1.2, Y0 - LIFT - S().face * (.7 + Math.random() * .7), (Math.random() - .5) * 16, -(30 + Math.random() * 44), 1.6 + Math.random() * 2, 1.2 + Math.random());
      sparks.forEach(p => { if (p.t >= p.life) return; p.t += d; p.x += p.vx * d; p.y += p.vy * d; const k = Math.max(0, 1 - p.t / p.life); p.c.setAttribute("cx", f1(p.x + Math.sin(p.t * 5 + p.s) * 5)); p.c.setAttribute("cy", f1(p.y)); p.c.setAttribute("r", p.t >= p.life ? 0 : f1(p.r * (.4 + k * .6))); p.c.setAttribute("opacity", k.toFixed(2)); });
    };
    const step = now => { raf = 0; if (!on || !seen || document.hidden) return; raf = AR.frame(step); if (now - last < 30) return; const d = Math.min(.05, (now - last) / 1000 || .033); last = now; frame(d); }, go = () => { if (!on || raf || calm()) return; last = performance.now(); raf = requestAnimationFrame(step); };
    const eye = window.IntersectionObserver ? new IntersectionObserver(l => { seen = l[l.length - 1].isIntersecting; if (seen) go(); }) : null; if (eye) eye.observe(node); const back = () => { if (!document.hidden) go(); }; document.addEventListener("visibilitychange", back);
    const puff = n => { for (let i = 0; i < n; i++){ const a = Math.random() * 6.3, z = 60 + Math.random() * 130; spark(X0, Y0 - LIFT - S().face * .6, Math.cos(a) * z, Math.sin(a) * z - 60, 2.5 + Math.random() * 3, .6 + Math.random() * .6); } };
    take(); go(); return {node, get step(){ return q.step; }, set(n){ const was = JSON.stringify([q.step, q.mood, q.n]); Object.assign(q, n); if (JSON.stringify([q.step, q.mood, q.n]) !== was) take(); }, jump(){ if (calm()) return; v = 330; sv = 3.4; puff(16); }, poke(){ if (calm()) return; giggle = .8; sv = 3.6; puff(7); go(); }, stop(){ on = false; if (raf) cancelAnimationFrame(raf); if (eye) eye.disconnect(); document.removeEventListener("visibilitychange", back); }};
  };

  /* ---------- the two at the fire ---------- */
  const seed = (n, twin) => AR.head(n) + (twin ? " 2" : "") /* one person, one head: arena.js */, hatOf = i => (window.STK.hats || [])[i - 1];
  FLA.guy = (n, mood, hat, twin) => STK.guy(mood || "happy", seed(n, twin), hatOf(hat) || AR.lookOf({name:n}) || undefined);
  /* The two look at each other over the flame. Lamp on: played today. Only the ring: not yet. The one on the left is turned around, so the light of the match falls on both faces (flame.css) */
  FLA.sit = o => { const n = h("div", "fs fs--" + (o.side || "l") + (o.lit ? " is-lit" : " is-dark")); n.append(h("span", "fs__h", FLA.guy(o.name, o.lit ? o.mood || "happy" : "sleep", o.hat, o.twin))); if (!o.lit) n.append(h("span", "fs__z", "z"), h("span", "fs__z", "z")); return n; };
  const chair = () => draw(200, 200, C(100, 100, 90, "#122c21", 'stroke="#8fb5a0" stroke-width="3.5" stroke-dasharray="2 11" stroke-linecap="round"'), "fs__b");
  FLA.empty = side => { const n = h("div", "fs fs--" + (side || "r") + " is-free"); n.append(chair(), h("span", "fs__q", "?")); return n; };

  /* ---------- the place: a table in the dark, 780 wide, its edge at 226 of 360 ---------- */
  FLA.far = () => draw(780, 360, P("M0 226L780 226L780 360L0 360Z", "#1a3b2d") + P("M0 226L780 226L780 228L0 228Z", "#3d7059"), "fp-far");
  FLA.logs = () => draw(260, 80, E(136, 62, 122, 12, "#122e22"), "fp-logs"); FLA.log = () => draw(150, 54, "", "fp-log");
  FLA.bucket = full => draw(120, 120, E(66, 108, 44, 6, "#0a1c14") + L("M20 46C12 2 108 2 100 46", "#3a525b", 6) + L("M19 45C11 1 107 1 99 45", "#9db7bd", 3.5) + (full ? T("M24 46L30 26L46 16L58 26L68 12L88 16L98 34L98 46Z", ["#8a8272", "#2b2721", "#14110d"], 2) + P("M46 16L58 26L48 40L34 36Z", "#3b352c") + P("M68 12L88 16L84 32L70 30Z", "#3b352c") + P("M58 34L66 32L70 40L60 42Z", "#c97a42") + P("M84 34L90 33L92 40L85 41Z", "#e0b066") : "") + T("M17 44L103 44L93 101C92 105 89 108 85 108L35 108C31 108 28 105 27 101Z", "slate", 2.4) + T(BX(13, 39, 94, 10, 3), "slate", 2) + (full ? "" : P(BX(18, 41, 84, 5, 2), "#1b2b30")), "fp-coal");
  /* when it is over: the burnt match, bent, and a last line of smoke */
  FLA.ghost = () => draw(260, 300, `<g class="fp-soul">${L("M157 136C138 110 178 92 160 62C148 42 168 26 162 8", "#8fb5a0", 6, 'opacity=".55"')}</g>` + PILE.slice(0, 6).map(burnt).join("") + E(X0 + 8, 289, 76, 6, "#0a1c14") + T("M124 234L124 206L136 204L136 234Z", WD, 2) + P("M124 210L124 190C124 172 134 160 146 150L154 158C144 167 136 178 136 192L136 207C131 205 128 211 124 210Z", CH) + P("M144 153C142 145 150 139 157 142C164 146 163 156 156 159C150 161 145 158 144 153Z", CH) + front(0, null, true), "fp-ghost");

  /* ---------- the picture for the chat ----------
     o: {two:[{name, hat, lit}], step, mood, n, look, head, sub, dead} */
  const image = async (s, w) => { const c = s.cloneNode(true), b = (s.getAttribute("viewBox") || "0 0 100 100").split(" ").map(Number); c.setAttribute("xmlns", NS); c.setAttribute("width", w); c.setAttribute("height", Math.round(w * b[3] / b[2])); const i = new Image(); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c)); await i.decode(); return i; };
  FLA.poster = async o => {
    const Q = 1080, H = o.h || Q, c = document.createElement("canvas"), x = c.getContext("2d"); c.width = o.w || Q; c.height = H; const Z = c.width, mid = o.mid || Z / 2, base = o.base || 800; await Promise.all(["700 100px ExileHead", "800 100px 'ExileHead'", "600 40px ExileText"].map(f => document.fonts.load(f)));
    const edge = base - 36, TB = "#1a3b2d"; x.fillStyle = "#10281e"; x.fillRect(0, 0, Z, H); x.fillStyle = TB; x.fillRect(0, edge, Z, H); x.fillStyle = "#3d7059"; x.fillRect(0, edge, Z, 3);
    x.save(); if (o.k){ x.translate(mid, base); x.scale(o.k, o.k); x.translate(-mid, -base); }
    if (!o.dead){ const q = x.createRadialGradient(mid - 70, base - 350, 20, mid - 70, base - 350, 380), w = o.step === 5 ? ["#5f7f88", "#3f5960", "#263e3d"] : ["#a58149", "#7a6339", "#4c462a"]; w.forEach((v, i) => q.addColorStop(i / 2, v)); x.fillStyle = q; x.beginPath(); x.arc(mid, base - 290, 262, 0, 7); x.fill(); x.fillStyle = TB; x.fillRect(mid - 270, edge + 3, 540, 90); }
    const s = async (svg, X, Y, w) => { const i = await image(svg, w), hh = w * i.height / i.width; x.drawImage(i, X - w / 2, Y - hh, w, hh); };
    const seat = async (p, sx) => { const X = mid + sx * 372, w = 312, y = base - 78 - w; if (!p){ await s(chair(), X, y + w, w); x.fillStyle = "#d8cfba"; x.textAlign = "center"; x.font = "700 130px ExileHead"; x.fillText("?", X, y + w * .5 + 44); return; }
      const i = await STK.image(FLA.guy(p.name, p.lit ? "happy" : "sleep", p.hat, p.twin), 460); x.save(); x.translate(X, y); if (sx < 0) x.scale(-1, 1); x.drawImage(i, -w / 2, 0, w, w); x.restore(); };
    await seat(o.two[0], -1); await seat(o.two[1], 1); await s(FLA.logs(), mid, base + 76, 540); if (o.dead) await s(FLA.ghost(), mid, base + 50, 520); else { const w = 550, k = w / 260, fire = FLA.svg({step:o.step, mood:o.mood || "happy", n:o.n || null}); fire.querySelectorAll("text").forEach(t => t.remove()); await s(fire, mid, base + 50, w); if (o.n){ const z = String(o.n).length > 2 ? 27 : 34; x.font = "800 " + z * k + "px 'ExileHead'"; x.textAlign = "center"; x.fillStyle = "#2a1f10"; x.fillText(o.n, mid, base + 50 - (300 - 258.5 - z * .35) * k); } } x.restore();
    if (o.bare) return c; x.textAlign = "center"; const fit = (t, face, max, width) => { let k = max; for (; k > 40; k -= 4){ x.font = face.replace("$", k + "px"); if (x.measureText(t).width <= width) break; } return k; }; x.fillStyle = "#f3ecda"; const T = String(o.head), k = fit(T, "700 $ ExileHead", 128, 980), lines = k < 76 && T.includes(" ") ? T.split(" ").reduce((l, w, i, all) => { const half = T.length / 2; if (l[0].length + w.length <= half + 3 && !l[1]) l[0] += (l[0] ? " " : "") + w; else l[1] = (l[1] ? l[1] + " " : "") + w; return l; }, ["", ""]).filter(Boolean) : [T]; const kk = Math.min(...lines.map(t => fit(t, "700 $ ExileHead", 144, 980))); lines.forEach((t, i) => { x.font = "700 " + kk + "px ExileHead"; x.fillText(t, Q / 2, 150 + i * kk * 1.02); }); if (o.sub){ for (let k = 42; k > 24; k -= 2){ x.font = "600 " + k + "px ExileText"; if (x.measureText(o.sub).width <= 960) break; } x.fillStyle = "#d9d2c1"; x.fillText(o.sub, Q / 2, 150 + (lines.length - 1) * kk * 1.02 + 72); }
    /* the names under the two */
    [[o.two[0], -1], [o.two[1], 1]].forEach(([p, sx]) => { if (!p) return; x.font = "800 50px 'ExileHead'"; const w = Math.min(280, x.measureText(p.name).width + 56), X = mid + sx * 372; x.fillStyle = p.lit ? "#efe6d0" : "#27523f"; x.beginPath(); if (x.roundRect) x.roundRect(X - w / 2, base + 72, w, 68, 12); else x.rect(X - w / 2, base + 72, w, 68); x.fill(); x.fillStyle = p.lit ? "#17382b" : "#fbf6eb"; x.fillText(p.name, X, base + 123, 240); });
    x.fillStyle = "rgba(3,15,9,0.55)"; x.fillRect(0, H - 118, Z, 118); x.textAlign = "left"; x.fillStyle = "#d5cfc1"; x.font = "600 36px ExileText"; x.fillText("joinexile.com/flame", 60, H - 46); x.textAlign = "right"; x.fillStyle = "#fbf6eb"; x.font = "700 52px ExileHead"; x.fillText("Exile.", Z - 58, H - 42); return c;
  };

  /* ---------- the few styles that go with him, also where flame.css is not loaded ---------- */
  const css = document.createElement("style"); css.textContent = `.fa{display:block;width:100%;height:auto;overflow:visible}.fa-n{font-family:"ExileHead","Arial Narrow",sans-serif;font-weight:800;text-anchor:middle}.fa-box{position:relative}.fa-box .fa{transform-origin:50% 94%}.fa-bits{position:absolute;inset:0;pointer-events:none}`; document.head.append(css);
})();
