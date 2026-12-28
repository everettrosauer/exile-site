/* Exile, the fans: little crowds of our round guys in front of every game. 62 teams, 62 ways to dress up, all drawn in code: no logo, no mascot, no letters.
   The idea is the name of the team, its city or something its fans really do.
     FANS.one("nfl", "DET", "up")   one fan, an <svg> as wide as its box (150 by 170). Fourth: a seed or {skin, head, hold}
     FANS.crowd("nfl", "DET", {n:5, mood:"up", seed:"game 1", side:"h"})   1 to 9 of them. The same words give the same people
         .mood("nail")  .hit("goal" | "ouch")  .you(color)   three seconds of joy or shock, me in the front row
     FANS.read(game, "nfl")   {a:"up", h:"down"}, from the score, the clock and the chance to win
     FANS.duel(game, "nfl")   both crowds and the score, one svg for a picture in the chat
     FANS.stand(boxA, boxH, game, "nfl", {n:2})   both sides of a card, again with every answer. FANS.game(...) is the head of /game
     FANS.load("nba", fn)   the outfits, one file a league. stand and game ask for it by themselves
     FANS.my("nfl")   the team of whoever holds this phone, "" for nobody
   Moods: hope up smug down nail hide goal lost won leave sleep.
   A fan is drawn around a head with the radius 40 at 0 0, 45 is the ground. The names of the parts are on top of fans-nfl.js. */
(function(){
  "use strict";
  if (window.FANS) return;
  const el = t => document.createElement(t), NS = "http://www.w3.org/2000/svg", NAVY = "#0A1440", ICE = "#EAF0FF", W = "#FFFFFF", GOLD = "#FFC93C", WOOD = "#B8743A", STEEL = "#B9C4DE", GRN = "#2FB86A", BLK = "#20232F";

  /* ---------- pens ---------- */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => { a = rgb(a); b = rgb(b); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
  const lum = h => { const v = rgb(h); return (.299 * v[0] + .587 * v[1] + .114 * v[2]) / 255; };
  /* every part is kept as text. lay() writes what a drawing needs into the page, once. photo() takes it along in its own file */
  let defs; const made = {}, LIB = new Map(), IN = new Set(), put = (id, s) => { LIB.set(id, s); }, text = l => l.map(k => LIB.get(k)).join("");
  let dress = () => { dress = () => {}; const st = el("style"); st.textContent = CSS; document.head.append(st); };
  const parts = (s, not = new Set()) => { const got = new Set(), go = s => { for (const [, k] of s.matchAll(/#([a-z][\w-]*)/g)) if (LIB.has(k) && !got.has(k) && !not.has(k)){ got.add(k); go(LIB.get(k)); } }; go(s); return [...got]; };
  const lay = s => { dress(); const l = parts(s, IN); if (l.length){ if (!defs){ defs = svg(1, 1, "", ""); defs.append(document.createElementNS(NS, "defs")); defs.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; document.body.prepend(defs); } l.forEach(k => IN.add(k)); defs.firstChild.insertAdjacentHTML("beforeend", text(l)); } return s; };
  /* one color becomes a material: light from the top left, its own dark at the bottom */
  const ink = c => { if (c[0] === "=") return c.slice(1); const k = "fc" + c.slice(1); if (!made[k]){ made[k] = 1; const l = lum(c); put(k, `<linearGradient id="${k}" x1=".2" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="${mix(c, W, l < .2 ? .34 : .42)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${mix(c, l > .8 ? "#7F93E6" : NAVY, l > .8 ? .4 : .34)}"/></linearGradient>`); } return `url(#${k})`; };
  const O = o => ` opacity="${o}"`, F = f => f ? ` fill="${f}"` : "";
  const P = (d, f, x = "") => `<path d="${d}"${F(f)}${x}/>`, C = (x, y, r, f, m = "") => `<circle cx="${x}" cy="${y}" r="${r}"${F(f)}${m}/>`, E = (x, y, a, b, f, m = "") => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"${F(f)}${m}/>`, R = (x, y, w, h, r, f, m = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"${F(f)}${m}/>`;
  const L = (d, c, w, x = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x}/>`, G = (t, s) => `<g transform="${t}">${s}</g>`, mir = s => s + G("scale(-1 1)", s), M2 = (d, f) => mir(P(d, f)), dots = (l, f, r) => l.map(([x, y, q]) => C(x, y, q || r, f)).join("");
  const puffs = (x, y, r, n, b, a = 0) => { let d = ""; for (let i = 0; i <= n; i++){ const t = a + i / n * Math.PI * 2, q = (x + r * Math.cos(t)).toFixed(1) + " " + (y + r * Math.sin(t)).toFixed(1); d += i ? `A${b} ${b} 0 0 1 ${q}` : "M" + q; } return d + "Z"; };
  const star = (x, y, r, q = .46, n = 5, a = -90) => { let d = ""; for (let i = 0; i < n * 2; i++){ const t = (a + i * 180 / n) * Math.PI / 180, z = i % 2 ? r * q : r; d += (i ? "L" : "M") + (x + z * Math.cos(t)).toFixed(1) + " " + (y + z * Math.sin(t)).toFixed(1); } return d + "Z"; };
  const steam = (x, y, c = W) => L(`M${x} ${y}q-5 -6 0 -11t0 -11`, NAVY, 8) + L(`M${x} ${y}q-5 -6 0 -11t0 -11`, c, 4);
  /* a part: a() a shape with its navy line, w() a wire, on() details without one. s is the outline of it all, for the cut line behind */
  const pen = () => { const p = {s:"", b:"", a(d, f, more){ if (d[0] === "M") d = P(d); p.s += d; p.b += `<g fill="${ink(f)}">${d}</g>` + (more ? `<g stroke="none">${more}</g>` : ""); return p; },
    w(d, c, w){ p.s += P(d, "none", ` stroke-width="${w + 14}"`); p.b += L(d, NAVY, w + 6.5) + L(d, c, w); return p; }, on(more){ p.b += `<g stroke="none">${more}</g>`; return p; }}; return p; };
  const LINE = ` stroke="${NAVY}" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke"`, CUT = ` fill="${ICE}" stroke="${ICE}" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"`;
  const HAND = "M-10 9C-15 2-16-6-13-13-11-17-7-15-6-9-7-17-2-21 2-16 3-13 4-11 4-9 6-15 12-16 13-10 13-5 12-1 11 2 15-2 20 1 17 6 13 12 8 15 1 15-4 15-7 13-10 9Z";

  /* ---------- things more than one of them needs ---------- */
  const west = (p, f, band, z = 1, g = s => G(`scale(${z})`, s)) => p.a(g(P("M-25-31C-31-69-15-68 0-60 15-68 31-69 25-31Z")), f, g(P("M-27.5-43Q0-34 27.5-43L26-31H-26Z", band) + L("M-20-48Q-23-59-14-62", W, 4, O(.8)))).a(g(P("M-58-44C-48-26-24-32 0-32S48-26 58-44C61-24 36-15 0-15S-61-24-58-44Z")), f, g(L("M-49-29C-34-21-16-21 0-21", W, 3.6, O(.8))));
  const beanie = (p, f, cuff, pom) => (pom ? p.a(C(1, -60, 10), pom) : p).a("M-35-24C-32-62 34-62 35-24Q0-40-35-24Z", f, L("M-24-38Q-20-48-10-51", W, 4.5, O(.7))).a("M-39-12Q0-29 39-12L37-27Q0-44-37-27Z", cuff, L("M-20-33V-22M-4-36V-25M12-35V-24M27-31V-21", NAVY, 2.6, O(.28)));
  const blooms = (p, l) => { l.forEach(([x, y, r, f]) => { let d = ""; for (let i = 0; i < 5; i++){ const a = i * 1.2566 - 1.57; d += C((x + r * .62 * Math.cos(a)).toFixed(1), (y + r * .62 * Math.sin(a)).toFixed(1), (r * .56).toFixed(1)); } p.a(d + C(x, y, r * .5), f, C(x, y, r * .36, f === GOLD ? W : GOLD)); }); return p; };
  const fish = (p, f) => p.a("M2 14C-17 0-20-34 0-56 21-34 19 0 5 14L17 30 3 25-11 30Z", f, P("M0-56C21-34 19 0 5 14 14-8 12-34 0-56Z", NAVY, O(.18)) + C(-4, -40, 3.6, NAVY) + L("M-9-28Q1-22 11-28M-11-16Q0-9 12-16M-7-4Q1 1 9-4", W, 3, O(.75)));

  /* ---------- the 62 outfits: two files, one a league, when the first game of that league needs them. They call add() ---------- */
  const WEAR = {};
  const PENS = {P, C, E, R, L, G, mir, M2, dots, puffs, star, steam, west, beanie, blooms, fish, O, W, NAVY, GOLD, WOOD, STEEL, GRN, BLK, ink, LINE, HAND}, way = {}, load = (lg, fn) => { if (WEAR[lg]) return fn(); (way[lg] = way[lg] || new Promise(ok => { const s = el("script"); s.src = lg === "nba" ? "/fans-nba.js" : "/fans-nfl.js"; s.onload = ok; document.head.append(s); })).then(() => { if (WEAR[lg]) fn(); }); };
  const add = (lg, fn) => { WEAR[lg] = fn(PENS); };
  /* only the last question counts while the file is on its way */
  const later = (at, lg, fn) => { at._late = fn; load(lg, () => { const f = at._late; at._late = null; if (f) f(); }); };
  /* nobody's team yet */
  const NONE = {s:"#8EA4FF", f:p => beanie(p, "#3C57F3", W, W)};
  const team = (lg, t) => (window.ART && ART.team ? ART.team(t, lg) : null) || {c1:"#3C57F3", c2:"#EAF0FF", c3:"#8EA4FF", g:"#8EA4FF", nick:t, city:""};
  const has = (lg, t) => !!WEAR[lg] && Object.prototype.hasOwnProperty.call(WEAR[lg], t), wear = (lg, t) => has(lg, t) ? WEAR[lg][t] : NONE;

  /* ---------- faces and hands ---------- */
  const eyes = (y, r, s, x = 0, z = 11, q = 13.5) => E(-14, y, z, q, W) + E(14, y, z, q, W) + C(-14 + x, y + s, r, NAVY) + C(14 + x, y + s, r, NAVY);
  const EYE = {
    hope:eyes(-5, 8, 0, 2, 12, 14) + C(-15, -9, 3.2, W) + C(13, -9, 3.2, W), happy:L("M-24-5Q-15-18-6-5M6-5Q15-18 24-5", NAVY, 6), smug:P("M-27-7H-3A12 12 0 0 1-27-7ZM3-7H27A12 12 0 0 1 3-7Z", W) + C(-12, -1, 4.6, NAVY) + C(18, -1, 4.6, NAVY) + L("M-28-8H-2M2-8H28", NAVY, 5),
    sad:eyes(-5, 4.6, 4, 1, 9.5, 11) + L("M-27-15L-9-23M27-15L9-23", NAVY, 5), panic:eyes(-6, 4.4, -1) + L("M-28-22L-12-28M28-22L12-28", NAVY, 5), peek:eyes(-9, 4.6, 0, 5) + L("M-28-25L-12-30M28-25L12-30", NAVY, 5),
    floor:P("M-26-7Q-15-13-4-7A11 12 0 0 1-26-7ZM26-7Q15-13 4-7A11 12 0 0 0 26-7Z", W) + C(-14, 0, 4.4, NAVY) + C(14, 0, 4.4, NAVY) + L("M-28-9Q-15-14-3-8M28-9Q15-14 3-8M-25-21L-10-25M25-21L10-25", NAVY, 4.5), sleep:L("M-25-5Q-15 5-6-5M6-5Q15 5 25-5", NAVY, 5.5)};
  const MOUTH = {hope:L("M-10 17Q0 27 10 17", NAVY, 5), happy:P("M-20 7Q0 13 20 7Q18 29 0 29T-20 7Z", NAVY) + P("M-9 26Q0 18 9 26 5 29 0 29T-9 26Z", "#FF7A8A"), smug:L("M-12 17Q4 25 17 12", NAVY, 5), sad:L("M-11 24Q0 14 11 24", NAVY, 5), teeth:R(-15, 13, 30, 14, 6, W, ` stroke="${NAVY}" stroke-width="4.5"`) + L("M-5 14V26M5 14V26", NAVY, 2.6),
    wow:P("M-22 5Q0 10 22 5Q22 35 0 35T-22 5Z", NAVY) + P("M-11 29Q0 19 11 29 6 35 0 35T-11 29Z", "#FF7A8A") + P("M-17 9Q0 13 17 9L16 13Q0 17-16 13Z", W), flat:L("M-9 23Q0 17 9 23", NAVY, 5), sleep:E(0, 17, 5.5, 6.5, NAVY), none:""};
  /* mood: eyes, mouth, left hand x y turn, right hand x y turn, how he moves */
  const MOOD = {hope:["hope", "hope", -40, 34, 8, 48, 20, 6, "bob"], up:["happy", "happy", -49, 16, -14, 51, 6, 10, "bop"], smug:["smug", "smug", -46, 28, 0, 49, 18, 4, "bop"], down:["sad", "sad", -43, 34, 0, 48, 32, 16, "bob"], nail:["panic", "teeth", -31, 19, 42, 31, 19, -42, "shake"], hide:["peek", "none", -50, 14, 0, 50, 14, 0, "duck"],
    goal:["happy", "wow", -50, -26, -18, 53, -20, 14, "jump"], lost:["floor", "flat", -42, 44, 0, 47, 44, 34, "sigh"], won:["happy", "wow", -51, -12, -14, 53, -10, 8, "dance"], leave:["floor", "flat", -50, 20, 0, 44, 36, 0, "walk"], sleep:["sleep", "sleep", -38, 42, 0, 47, 42, 34, "sigh"]};

  /* ---------- the parts of one team ---------- */
  const g = (id, attr, s) => put(id, `<g id="${id}"${attr}>${s}</g>`), use = (id, x = "") => `<use href="#${id}"${x}/>`;
  const FEET = E(-17, 46, 13, 8) + E(17, 46, 13, 8);
  const disc = c => { const k = "fd" + c.slice(1); if (!made[k]){ made[k] = 1; g(k, "", `<g${LINE}><g fill="${ICE}">${FEET}</g>${C(0, 4, 40, mix(c, NAVY, .5))}</g>` + C(0, 0, 40, ink(c)) + C(0, 0, 33, "none", ` stroke="#fff" stroke-width="3" stroke-opacity=".28"`) + L("M-33-12A35 35 0 0 1-9-33.8", W, 6, O(.8)) + L("M9 33.5A35 35 0 0 0 31 15", W, 3.5, O(.28))); } return k; };
  function sew(lg, t){
    const k = "fn-" + lg + t; if (made[k]) return k; made[k] = 1; const o = wear(lg, t), c = team(lg, t), q = n => { const p = pen(); if (o[n]) o[n](p); return p; }, b = q("b"), x = q("x"), f = q("f"), n = q("n"), all = (id, p) => g(k + id, "", `<g${CUT}>${p.s}</g><g${LINE}>${p.b}</g>`), ball = C(0, 0, 40) + C(0, 5, 40) + FEET;
    if (!made.hand){ made.hand = 1; put("fnface", `<clipPath id="fnface">${C(0, 0, 38)}</clipPath>`); put("fnclip", `<clipPath id="fnclip">${C(0, -68, 29)}</clipPath>`); put("fnbeam", `<linearGradient id="fnbeam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#F6EBFF" stop-opacity=".95"/><stop offset=".3" stop-color="#C08AFF" stop-opacity=".8"/><stop offset="1" stop-color="#8F4BFF" stop-opacity="0"/></linearGradient>`); g("fnbare", CUT, ball); g("fnhand", "", `<g${CUT}>${P(HAND)}</g><g${LINE}>${P(HAND, W)}</g>` + L("M-5 7Q0 3 5 8", "#A9BAFF", 3)); for (const m in EYE) g("fe" + m, "", EYE[m]); for (const m in MOUTH) g("fm" + m, "", MOUTH[m]); const p = pen().w("M0-3V9", STEEL, 3).a(C(0, 14, 7), GOLD, C(0, 14, 3, NAVY)).a("M-3 20H3V38H-3ZM3 28H9V33H3Z", GOLD); g("fnkeys", "", `<g${CUT}>${p.s}</g><g${LINE}>${p.b}</g>`); }
    g(k + "-s", CUT, b.s + ball + f.s + n.s); g(k + "-z", CUT, b.s + ball + f.s); if (o.up) g(k + "-c", CUT, n.s); g(k + "-b", LINE, b.b); g(k + "-u", ``, o.u || ""); g(k + "-f", LINE, x.b + f.b); g(k + "-t", LINE, f.b); g(k + "-n", LINE, n.b); if (o.r) all("-r", q("r")); if (o.h) all("-h", q("h")); if (o.l) all("-l", q("l"));
    const A = c.c1, B = lum(c.c2) - lum(c.c1) > .12 || lum(c.c1) - lum(c.c2) > .12 ? c.c2 : c.c3 || W, w = (id, fn) => { const p = pen(); fn(p); all(id, p); };
    w("-flag", p => p.w("M0 30V-62", "#D99A5B", 5).a("M2-64C16-74 30-56 50-66V-28C30-18 16-36 2-26Z", A, P("M2-51C16-61 30-43 50-53V-41C30-31 16-49 2-39Z", B)));
    w("-foam", p => p.a("M-16 14V-14C-23-18-23-29-16-32-12-34-9-32-7.5-29V-62C-7.5-74 9.5-74 9.5-62V-34C18-38 25-31 24-20 24-4 20 6 17 14Z", lum(A) < .13 ? B : A, L("M0-62V-38", W, 4.5, O(.75)) + L("M-9 6H10", W, 4, O(.6))));
    w("-pom", p => p.a(puffs(0, -18, 19, 11, 8), A, P(puffs(0, -18, 10, 8, 6, .4), B) + L("M-12-28Q-8-34-2-34", W, 3.5, O(.8))));
    w("-scarf", p => p.a("M-54 4Q0 20 54 4L56 32Q0 50-56 32Z", A, P("M-38 8.5L-24 11-25 39-40 36.5ZM-8 12.5H8V41H-8ZM38 8.5L24 11 25 39 40 36.5Z", B)).on([[NAVY, 7], [B, 3.5]].map(a => L("M-57 12L-66 14M-58 20L-67 23M-58 28L-66 32M57 12L66 14M58 20L67 23M58 28L66 32", ...a)).join("")));
    { const p = pen(); beanie(p, lum(A) < .13 ? mix(A, W, .16) : A, B, B); g(k + "-q", CUT, ball + p.s); g(k + "-e", LINE, p.b); }
    return k;
  }

  /* one guy as svg inside. look: {hold:"flag"|"foam"|"pom"|"none", head:"beanie"|"none", skin} */
  function guy(lg, t, mood, look = {}){
    const k = sew(lg, t), o = wear(lg, t), m = MOOD[mood] ? mood : "hope", [e, mo, lx, ly, la, rx, ry, ra] = MOOD[m], bare = look.head === "none", plain = bare || look.head === "beanie", low_ = bare ? "fnbare" : k + "-q", top_ = bare ? "fnbare-e" : k + "-e", d = disc(look.skin || o.s), hold = look.hold, at = (x, y, a, s) => ` transform="translate(${x} ${y}) rotate(${a})${s ? ` scale(${s})` : ""}"`;
    if (m === "leave") return use(plain ? low_ : k + "-z") + (plain ? "" : use(k + "-b")) + use(d) + `<g clip-path="url(#fnface)">${use("fefloor", at(-21, 0, 0)) + use("fmflat", at(-23, -1, 0))}</g>` + use(plain ? top_ : k + "-t") + use("fnkeys", at(lx, ly + 4, 8)) + use("fnhand", at(lx, ly, la, "-.84 .84")) + use("fnhand", at(rx, ry, ra, ".84 .84"));
    if (o.up && !plain && !hold && /goal|won/.test(m)) return use(k + "-c") + use(k + "-n") + `<g transform="translate(5-34)">` + use(k + "-z") + use(d) + use("fe" + e) + use("fm" + mo) + use(k + "-f") + use("fnhand", at(-49, -24, -18, "-.84 .84")) + use("fnhand", at(42, 32, 10, ".84 .84")) + "</g>";      /* up the pole */
    const calm = o.g && !hold && !plain && !/goal|nail|hide|won|lost/.test(m) || o.up && !plain && !hold && !/nail|hide/.test(m), L1 = calm ? o.g.slice(0, 2).concat(0) : [lx, ly, la], R1 = calm ? o.g.slice(2).concat(0) : [rx, ry, ra], both = o.h && !hold && !plain, item = hold === "none" || (plain && !hold) ? "" : hold ? k + "-" + hold : o.r ? k + "-r" : "";
    const low = m === "nail" && item ? use(item, at(56, 34, 22)) : "", up = m === "nail" || m === "hide" ? "" : item ? use(item, at(R1[0] + (hold ? 0 : 2), R1[1] - (hold ? 0 : 7), R1[2])) : "";
    const arm = (p, s) => both ? use(k + "-h", at(...p, s)) : !s && o.bare && up ? "" : use("fnhand", at(...p, (s ? "-" : "") + ".84 .84"));
    return use(plain ? low_ : k + "-s") + low + (plain ? "" : use(k + "-b")) + use(d) + (plain ? "" : use(k + "-u")) + (o.noeyes && !plain && m !== "hide" ? "" : use("fe" + e)) + use("fm" + mo) + use(plain ? top_ : k + "-f") + (plain ? "" : use(k + "-n")) + (m === "hide" ? use(k + "-scarf") : "") + up + (o.l && !hold && !plain && m !== "hide" && m !== "nail" ? use(k + "-l", at(...L1)) : "") + arm(L1, "-1 1") + arm(R1);
  }
  const svg = (w, h, cls, html) => { const s = document.createElementNS(NS, "svg"), a = {viewBox:`0 0 ${w} ${h}`, class:cls, "aria-hidden":"true", focusable:"false"}; for (const k in a) s.setAttribute(k, a[k]); s.innerHTML = html; return s; }, body = s => `<g transform="translate(75 114)">${s}</g>`;

  /* a fan as a picture made here: one node, not a hundred, with room for flags. face() waits for the new one, so nobody is gone for a moment */
  const SHOT = {}, photo = (lg, t, mood, look = {}) => { const k = [lg, t, mood, look.hold, look.head, look.skin].join(); if (!SHOT[k]){ const s = body(guy(lg, t, mood, look)); SHOT[k] = URL.createObjectURL(new Blob([`<svg xmlns="${NS}" width="264" height="276" viewBox="-34 -38 264 276"><defs>${text(parts(s))}</defs>${s}</svg>`], {type:"image/svg+xml"})); } return SHOT[k]; };
  const face = (p, u, plan) => { const n = p.s.firstChild, go = () => { if (p.u === u) n.setAttribute("href", u); }; if (n.localName !== "image") return plan(); if (p.u === u) return; const first = !p.u; p.u = u; n.onerror = plan; if (first) return go(); const i = new Image(); i.onload = i.onerror = go; i.src = u; };

  /* ---------- who is in the crowd: always the same people for the same words ---------- */
  const dice = words => { let a = 2166136261; for (const c of String(words)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const ROWS = [[], [1], [1, 1], [2, 1], [2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [4, 3, 2]], HOLD = ["flag", "foam", "", "pom", "flag", "", "foam", "none"];
  /* the first one is the best dressed and stands next to the score. x and y: parts of the box (y up from the ground), z: his size */
  function people(lg, t, o = {}){
    const n = Math.max(1, Math.min(9, o.n || 5)), d = dice([lg, t, o.seed || "", o.side || ""].join(" ")), s = wear(lg, t).s, skins = [s, mix(s, W, .38), mix(s, W, .16), s, mix(s, NAVY, .12)], rows = ROWS[n], out = [], turn = Math.floor(d() * HOLD.length), inner = o.side === "h" ? 0 : 1;
    rows.forEach((m, r) => { for (let i = 0; i < m; i++){ const x = m === 1 ? (r ? .5 : o.side ? (inner ? .62 : .38) : .5) : r ? (i + .5) / m : i / (m - 1); out.push({r, x:Math.max(0, Math.min(1, x + (r || m === 1 ? (d() - .5) * .14 : 0))), y:r * .2 + d() * .03, z:[1, .84, .7][r] * (.95 + d() * .07)}); } });
    if (n === 2) Object.assign(out[1], {x:inner ? .06 : .94});
    out.sort((a, b) => a.r - b.r || (inner ? b.x - a.x : a.x - b.x));
    return out.map((p, i) => Object.assign(p, {i, late:d(), look:i === 0 ? {} : i % 3 === 2 ? {head:"beanie", hold:HOLD[(turn + i) % 8] || "flag", skin:skins[i % 5]} : {hold:i % 4 === 1 && n > 2 ? "" : HOLD[(turn + i) % 8], skin:skins[i % 5]}}));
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
    const box = el("div"), all = people(lg, t, o), size = o.size || .76, c = team(lg, t); let base = o.mood || "hope", now = "", back = 0; box.className = "cw cw--" + (o.side || "m"); box.setAttribute("aria-hidden", "true"); dress();
    const men = all.map((p, i) => { const n = el("i"), f = el("b"), s = svg(150, 170, "fan", '<image x="-34" y="-38" width="264" height="276"/>'); f.append(s); n.append(f); n.style.setProperty("--fd", (-p.late * 2).toFixed(2) + "s"); p.n = n; p.s = s; return n; }); all.slice().sort((a, b) => b.r - a.r || b.i - a.i).forEach(p => box.append(p.n));
    const show = m => { if (m === now) return; now = m; all.forEach((p, i) => { const f = feel(m, i), q = lift(all, m, i) || p; p.n.hidden = !f; p.n.className = "m-" + (!f ? "gone" : wear(lg, t).up && !p.look.head && !p.look.hold && /goal|won/.test(f) ? "bop" : MOOD[f][8]) + (q !== p ? " is-high" : ""); p.n.style.cssText += `;--fx:${(q.x * 100).toFixed(1)}%;--fb:${(q.y * size * 100).toFixed(1)}%;--fz:${(q.z * size * 100).toFixed(1)}%`; if (f) face(p, photo(lg, t, f, p.look), () => { p.s.innerHTML = body(lay(guy(lg, t, f, p.look))); }); }); };
    const paper = () => { if (calm()) return; const l = [c.c1, c.g, "#FFFFFF", c.c2].filter(Boolean), d = el("span"); d.className = "cw__c"; for (let i = 0; i < 16; i++){ const x = el("u"); x.style.cssText = `left:${(6 + i * 5.9).toFixed(1)}%;background:${l[i % l.length]};--fx:${((i * 37) % 60 - 30)}px;--fy:${-(50 + (i * 53) % 60)}%;--fr:${(i * 97) % 540 - 270}deg;animation-delay:${(i % 5) * .05}s`; d.append(x); } box.append(d); setTimeout(() => d.remove(), 2200); };
    show(base); if (watch) watch.observe(box); else box.classList.add("is-on");
    return Object.assign(box, {mood(m){ base = m; if (!back) show(m); return box; }, feels:() => base,
      hit(k){ clearTimeout(back); show(k === "ouch" ? "ouch" : "goal"); if (k !== "ouch") paper(); back = setTimeout(() => { back = 0; show(base); }, 3200); return box; },
      /* me, in front, in the outfit of my team. skin: the color of my own guy */
      you(skin){ const p = all[0]; p.look = {skin}; const l = el("em"); l.textContent = "You"; if (!p.n.querySelector("em")) p.n.firstChild.append(l); box.classList.add("has-you"); now = ""; show(back ? "goal" : base); return box; }});
  }
  /* a crowd inside a bigger svg: x y w h is its box, y the ground */
  const troop = (lg, t, x, y, w, h, o) => { const l = people(lg, t, o), m = o.mood; return l.slice().sort((a, b) => b.r - a.r || b.i - a.i).map(p => { const f = feel(m, p.i), q = lift(l, m, p.i) || p, z = q.z * h * .76 / 170; return f ? `<g transform="translate(${(x + q.x * (w - 150 * z)).toFixed(1)} ${(y - q.y * h * .76 - 170 * z).toFixed(1)}) scale(${z.toFixed(3)})">${o.side === "h" ? `<g transform="translate(150 0) scale(-1 1)">` : "<g>"}${body(lay(guy(lg, t, f, p.look)))}</g></g>` : ""; }).join(""); };
  /* both crowds and the score between them, for a picture in the chat */
  function duel(g, lg){
    const m = read(g, lg), on = g.state === "in" || g.state === "post", big = Math.max(g.away.score, g.home.score) > 99 ? 128 : 172, num = (n, x) => `<text class="s-n" x="${x}" y="196" font-size="${big}" text-anchor="middle" fill="#fff" stroke="${NAVY}" stroke-width="16" stroke-linejoin="round" paint-order="stroke">${n}</text>`, lose = {a:g.state === "post" && g.home.score > g.away.score, h:g.state === "post" && g.away.score > g.home.score};
    return svg(1000, 520, "fan fan--duel", `<ellipse cx="500" cy="496" rx="480" ry="26" fill="${NAVY}" opacity=".45"/>` + troop(lg, g.away.t, 0, 508, 476, 336, {n:6, mood:lose.a ? "leave" : m.a, side:"a", seed:g.id}) + troop(lg, g.home.t, 524, 508, 476, 336, {n:6, mood:lose.h ? "leave" : m.h, side:"h", seed:g.id}) + (on ? num(g.away.score, 414) + num(g.home.score, 586) : ""));
  }
  const one = (lg, t, mood, seed) => { const p = seed === undefined || seed === null || seed === "" ? null : people(lg, t, {n:5, seed})[1 + Math.floor(dice(seed)() * 4)]; return svg(150, 170, "fan", body(lay(guy(lg, t, mood || "hope", typeof seed === "object" && seed ? seed : p ? p.look : {})))); };
  /* the color of my own guy, so that the one in the crowd is me */
  const SKIN = {cob:"#6C86FF", nav:"#7F93E6", ice:"#E3EAFF", sky:"#A9BAFF", vio:"#A98BFF", teal:"#5CC4F0", red:"#FF8A78", gold:"#FFD25E", lava:"#FF9A4A", turf:"#6FD98F", melon:"#FF8A95", galaxy:"#B98BFF", frozen:"#A5E6FF", camo:"#A9B884", hoops:"#FF9A4A", pigskin:"#D99A6B"};
  const mine = () => { try { const l = window.AR && AR.look ? AR.look() : {}, at = document.querySelector("[data-guy] svg"), k = l.c && l.c !== "none" ? l.c : at && (/y-\w+-(cob|sky|vio|teal|ice)-/.exec(at.innerHTML) || [])[1]; return SKIN[k] || SKIN.cob; } catch (_) { return SKIN.cob; } };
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

  const CSS = `.cw-b{position:absolute;inset:0;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;border-radius:14px}.stg .stg__land:has(.cw){height:112px}.cw-r{display:flex;justify-content:center;padding:0 14px 18px}.stg__land .cw-r{position:absolute;left:0;right:0;bottom:7px;padding:0;z-index:4;pointer-events:none}.stg__land .cw-s{pointer-events:auto}@media (max-width:999px){.stg .stg__land:has(.cw){height:92px}.stg.is-in .stg__land:has(.cw){height:84px}.stg.is-post .stg__land:has(.cw){height:108px}.stg__land .cw-s{width:46px;height:46px;min-width:0;padding:0;gap:0;border-radius:50%;font-size:0}.stg__land .cw-s svg{width:21px;height:21px;margin:0}}@media (max-width:999px) and (max-height:740px){.stg.is-in .stg__land:has(.cw){height:72px}}.cw-s{min-height:44px}
.fan{display:block;width:100%;height:100%;overflow:visible}.cw{position:absolute;inset:0;isolation:isolate;pointer-events:none}.cw>i{position:absolute;left:var(--fx);bottom:var(--fb);height:var(--fz);aspect-ratio:15/17;translate:calc(var(--fx)*-1) 0;font-style:normal}.cw>i[hidden]{display:none}.cw>i>b{display:block;width:100%;height:100%;transform-origin:50% 96%;font-weight:400}
.cw em{position:absolute;left:50%;top:7px;translate:-50% -100%;padding:2px 7px;border-radius:9px;background:#EAF0FF;color:#0A1440;font:700 12px/1.35 var(--ui,Sora),sans-serif;font-style:normal;white-space:nowrap;z-index:2}.cw>i:has(em){z-index:3}.cw>.is-high em{top:104%}
.cw.is-on>.m-bob>b{animation:fn-bob 1.5s ease-in-out var(--fd) infinite alternate}.cw.is-on>.m-bop>b{animation:fn-bop .62s ease-in-out var(--fd) infinite alternate}.cw.is-on>.m-shake>b{animation:fn-shake .16s linear var(--fd) infinite alternate}.cw.is-on>.m-duck>b{animation:fn-duck 1.9s ease-in-out var(--fd) infinite}.cw.is-on>.m-jump>b{animation:fn-jump .56s cubic-bezier(.3,0,.5,1) var(--fd) infinite}.cw.is-on>.m-dance>b{animation:fn-dance .9s ease-in-out var(--fd) infinite}.cw.is-on>.m-sigh>b{animation:fn-sigh 3.2s ease-in-out var(--fd) infinite}.cw.is-on>.m-walk{animation:fn-out 11s linear var(--fo,var(--fd)) infinite}.cw.is-on>.m-walk>b{animation:fn-waddle .5s ease-in-out infinite alternate}
.cw{--fw:150%}.cw--a{--fw:-150%}.cw--h .fan{transform:scaleX(-1)}
@keyframes fn-bob{to{transform:translateY(-3%)}}@keyframes fn-bop{from{transform:rotate(-3deg)}to{transform:translateY(-6%) rotate(3deg)}}@keyframes fn-shake{from{transform:translateX(-1.2%)}to{transform:translateX(1.2%)}}@keyframes fn-duck{0%,60%,100%{transform:scaleY(1)}70%,90%{transform:translateY(5%) scale(1.03,.88)}}
@keyframes fn-jump{0%,100%{transform:scale(1.06,.9)}18%{transform:scale(.97,1.04)}52%{transform:translateY(-30%) scale(.98,1.03)}}@keyframes fn-dance{0%,100%{transform:rotate(-7deg)}25%{transform:translateY(-11%)}50%{transform:rotate(7deg)}75%{transform:translateY(-11%)}}@keyframes fn-sigh{50%{transform:translateY(2%) scale(1.02,.96)}}@keyframes fn-waddle{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}
@keyframes fn-out{0%,30%{transform:none;opacity:1}78%{transform:translateX(var(--fw));opacity:1}86%{transform:translateX(var(--fw));opacity:0}87%{transform:none;opacity:0}100%{transform:none;opacity:1}}
.cw__c{position:absolute;inset:0}.cw__c u{position:absolute;bottom:55%;width:7px;height:10px;border-radius:2px;opacity:0;animation:fn-paper 1.7s cubic-bezier(.2,.7,.5,1) both}@keyframes fn-paper{0%{opacity:1;transform:none}45%{opacity:1;transform:translate(var(--fx),calc(var(--fy)*8)) rotate(calc(var(--fr)*.6))}100%{opacity:0;transform:translate(calc(var(--fx)*1.5),60px) rotate(var(--fr))}}
@media (max-width:759px){.sc-g[data-t="Final"] .gm__fan{bottom:35px}}
.calm .cw *{animation:none!important}@media (prefers-reduced-motion:reduce){.cw *{animation:none!important}}`;

  window.FANS = {one, crowd, read, duel, stand, game, share, words, people, feel, mine, my, has, moods:Object.keys(MOOD), get all(){ return {nfl:Object.keys(WEAR.nfl || {}), nba:Object.keys(WEAR.nba || {})}; }, add, load, inside:(...a) => lay(guy(...a)), photo, body};
})();
