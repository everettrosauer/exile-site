/* Exile stickers: the key art of every game, the level shields, the badges, the trophies, the empty screens and the little guy, drawn here in code.
   No logos, no photos, nothing borrowed. Every piece is built the same way: a soft shadow, an ice cut line, a navy line, then thick
   glossy shapes with the light from the top left. A part is written into the page once, the first time somebody asks for it, and every
   sticker points at it, so a page only pays for what it shows.
   Everything gives back an <svg> as wide as the box you put it in, hidden from screen readers (say it in words next to it):
     STK.game("knockout")          also slips streak mystery higher wrongguy grid scores lines players ranks chat pickem path huddle five cards paper
                                   iq tiers wheel squares bingo playoffs parlay bracket party perfect blind call rundown recap group tv duel draft kick threes rookie trade island vote sit seven sweat wrapped roast awards rivals closet exile punishments fans map capsule wars dance walkout scramble tonight proof
     STK.level(1 to 10)            STK.badge("roach", got)      got false is the dark one that is still to win
     STK.flame(days)               STK.coins(n)                 grow with the number
     STK.guy("happy", userId)      moods: happy smug hope sleep sad panic dead. The same id always gets the same color and hat. A third word picks the hat
                                   The third word may also be a look from the closet: {h:"viking", x:"shades", n:"chain", b:"fire", c:"gold"}, see closet-items.js
     STK.big("cheer")              the same guy as a whole person in the Exile jersey, for big empty screens and share pictures. 240 by 280
                                   moods: cheer point (to the right) shrug cry run dizzy sleep. A second word, a user id, gives him the color and hat of that person
     STK.island([ids], total)      exile itself, with the exiled on it and a sign that counts them. 360 by 228
     STK.podium([ids])             the top three on their steps, 300 by 218. First is in the middle, second at 19 percent of the width, third at 81
     STK.react("🔥")               the chat reactions, by their emoji: ❤ 👍 😂 😭 🔥 💀 🤡 🐐 👑 🗑 🍿 👀 💯 💔 🫡. Any other emoji comes back as it is
     STK.empty("games")            also friends slips chat search oops paper locker. 240 by 180
     STK.penny("happy")            Penny, an old copper coin, our worst and luckiest player. Moods: happy smug flip sad panic sleep champ
     STK.books("smug")             the old book you play against in Beat the books. Moods: smug laugh beaten. For both, a second word true leaves the arms out:
                                   the face gets bigger, good for the small round spots
     STK.pack("nfl" or "nba", hue) a foil pack, still closed, 200 by 280. A hue from 0 to 360 gives it another color
     STK.medal(1 to 3)             a small prize mark for a list, good from 24 pixels
     STK.stamp("Exiled")           STK.place(1 to 3)            STK.ball("nfl" or "nba")
                                   a stamp is as long as its word. What has no size here is square
     STK.trophy() shield() coin() crown() gift() lock() megaphone()
     await STK.image(sticker, 400)  any of them as an <img> that stands alone, 400 wide, to draw on a share picture
   Some parts move a little. They stand still for people who ask for less motion, and anywhere you set --s-play:paused.
   --s-cut changes the color of the cut line. Works from about 40 pixels up, reactions from 18. */
(function(){
  "use strict";
  const NS = "http://www.w3.org/2000/svg", NAVY = "#0A1440", ICE = "#EAF0FF", W = "#fff", COB = "#3C57F3", SKY = "#8EA4FF", MIST = "#A9BAFF";
  const S_ICE = "#7F93E6", S_COB = "#16229B", S_SKY = "#2C41CF", S_NAV = "#060C33", S_GRN = "#0A7A4F", S_GOLD = "#A85F04", S_SIL = "#56659A", S_BRZ = "#5E2F12", S_SAND = "#B07A4E", S_LEA = "#54240F", S_COP = "#7A2A10";   /* the dark side of each material */
  const A = {}, made = {};
  let defs;

  /* ---------- materials: name, stops as "color place alpha", then the direction ---------- */
  const M = {
    ice:["#FFFFFF 0,#EAF0FF 50,#B6C5FF 100"], cob:["#8CA1FF 0,#4661F6 42,#2437C9 100"], sky:["#D5DEFF 0,#8EA4FF 55,#5670F5 100"], nav:["#3145BE 0,#16237F 50,#0B154C 100"], ink:["#1B2A8F 0,#0B154C 100"],
    gold:["#FFF3BF 0,#FFD25E 40,#F5A81C 100"], amber:["#FFD25E 0,#E98F0C 100"], grn:["#9DFBD5 0,#3DDF9A 45,#12AE70 100"], red:["#FF8D78 0,#F2402C 48,#C4210F 100"],
    neon:["#C4210F 0,#FF4A34 22,#FFE3DD 48,#FF4A34 74,#A3170B 100"], beam:["#FFFFFF 0,#C9D5FF 45,#7E95FF 100"],
    silver:["#FFFFFF 0,#CBD6F2 48,#8493C6 100"], bronze:["#FFD9B0 0,#DE9258 46,#96512A 100"], sand:["#FFF6E8 0,#F8DCC0 55,#E0B188 100"], hot:["#FFC861 0,#FF8A2B 45,#F4581A 100"], vio:["#D3C2FF 0,#8F6BFF 48,#5A35D8 100"], teal:["#B5F0FF 0,#36B3EA 48,#1470B5 100"],
    gas:["#FF9A3C 0,#FF7A4A 26,#8A5CFF 58,#2F49EE 100", .5, 0, .5, 1],
    holo:["#A5F3FF 0,#C3B1FF 28,#FFC0EA 52,#FFEFB0 74,#A8F7D8 100", 0, 0, 1, 1],
    ring:["#FFD25E 0,#FF8A2B 34,#F0476E 66,#8F5BFF 100", .5, 0, .5, 1], brn:["#FFF0FA 0,#FFB4E2 46,#D062CC 100"], lea:["#FFC796 0,#DA8A54 45,#A15A31 100"], cop:["#FFDCC6 0,#F08A58 42,#B0461F 100"], copi:["#FFD0AE 0,#F39B6B 55,#D9743F 100"], pnba:["#CDB8FF 0,#8F6BFF 34,#5A35D8 100"],
  };
  const GLOW = {b:SKY, r:"#FF4A34", g:"#45E7A2", y:"#FFC24A", i:"#DDE6FF", o:"#FF9A3C"};
  const put = s => { ready(); defs.insertAdjacentHTML("beforeend", s); };
  const stops = s => s.split(",").map(q => { const [c, o, a] = q.split(" "); return `<stop offset="${o / 100}" stop-color="${c}"${a ? ` stop-opacity="${a}"` : ""}/>`; }).join("");
  function g(k){ if (!made[k]){ made[k] = 1; const [s, x1 = .2, y1 = 0, x2 = .5, y2 = 1] = M[k]; put(`<linearGradient id="s-${k}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`); } return `url(#s-${k})`; }
  function glow(c, x = 100, y = 100, r = 100, a = .62){ const k = "gl-" + c; if (!made[k]){ made[k] = 1; put(`<radialGradient id="s-${k}">${stops(`${GLOW[c]} 0 1,${GLOW[c]} 45 .42,${GLOW[c]} 100 0`)}</radialGradient>`); } return `<circle class="s-glow" cx="${x}" cy="${y}" r="${r}" fill="url(#s-${k})" opacity="${a}"/>`; }

  /* ---------- pens ---------- */
  const P = (d, f, x) => `<path d="${d}"${f ? ` fill="${f}"` : ""}${x ? " " + x : ""}/>`;
  const L = (d, c, w, x) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x ? " " + x : ""}/>`;
  const C = (x, y, r, f, m) => `<circle cx="${x}" cy="${y}" r="${r}"${f ? ` fill="${f}"` : ""}${m ? " " + m : ""}/>`;
  const E = (x, y, a, b, f, m) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"${f ? ` fill="${f}"` : ""}${m ? " " + m : ""}/>`;
  const R = (x, y, w, h, r, f, m) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"${f ? ` fill="${f}"` : ""}${m ? " " + m : ""}/>`;
  /* a scaled group writes @scale@ where its line width goes, and fit() works the width out at the end, so every outline in the family is equally thick */
  const fit = (s, w) => s.replace(/@([\d.]+)@/g, (m, z) => +(w / z).toFixed(2));
  const G = (t, s, x) => { const m = /scale\(-?([\d.]+) ?-?([\d.]*)\)/.exec(t || ""), z = m ? Math.max(+m[1], +m[2] || 0) : 1; if (z !== 1) s = s.replace(/@([\d.]+)@/g, (q, a) => `@${+(a * z).toFixed(3)}@`); return `<g${t ? ` transform="${t}"` : ""}${z !== 1 ? ` stroke-width="@${z}@"` : ""}${x ? " " + x : ""}>${s}</g>`; };
  const T = (s, x, y, z, f, x2) => `<text x="${x}" y="${y}" font-size="${z}" fill="${f}" class="s-t"${x2 ? " " + x2 : ""}>${s}</text>`;   /* Saira, the loud face */
  const N = (s, x, y, z, f, x2) => T(s, x, y, z, f, x2).replace("s-t", "s-n");                                                              /* Saira Condensed, for numbers */
  const O = n => `opacity="${n}"`, LINE = w => `stroke="${NAVY}" stroke-width="${w}" stroke-linejoin="round"`;
  const at = (x, y, r, s) => `translate(${x} ${y})${r ? ` rotate(${r})` : ""}${s ? ` scale(${s})` : ""}`;
  function U(k, x){ if (!made[k]){ made[k] = 1; const s = fit(A[k](), 7); moves[k] = stirs(s); put(`<g id="s-${k}">${s}</g>`); } return `<use href="#s-${k}"${x ? " " + x : ""}/>`; }
  /* the cut: the same outline three times, as a shadow, as ice and as navy, with the picture on top */
  function die(k, shape, body, w = 7, cut = "s-cut"){ const o = w => G("", fit(shape, w), `stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`); A["o-" + k] = () => o(17); A["i-" + k] = () => o(8);
    return U("o-" + k, 'transform="translate(0 6)" fill="#030720" stroke="#030720" opacity=".45"') + U("o-" + k, `class="${cut}" fill="${ICE}" stroke="${ICE}"`) + U("i-" + k, `fill="${NAVY}" stroke="${NAVY}"`) + fit(body, w); }
  const star = (x, y, r, q = .46, n = 5, a = -90) => { let d = ""; for (let i = 0; i < n * 2; i++){ const t = (a + i * 180 / n) * Math.PI / 180, z = i % 2 ? r * q : r; d += (i ? "L" : "M") + (x + z * Math.cos(t)).toFixed(1) + " " + (y + z * Math.sin(t)).toFixed(1); } return d + "Z"; };
  const spark = (x, y, r) => `M${x} ${y - r}Q${x + r * .14} ${y - r * .14} ${x + r} ${y}Q${x + r * .14} ${y + r * .14} ${x} ${y + r}Q${x - r * .14} ${y + r * .14} ${x - r} ${y}Q${x - r * .14} ${y - r * .14} ${x} ${y - r}Z`;
  const ck = (x, y, s, w = 8, c = W, d = "#0A7A4F") => { const p = `M${x - 11 * s} ${y + s}L${x - 3 * s} ${y + 9 * s}L${x + 12 * s} ${y - 8 * s}`; return (d ? L(p, d, w, `transform="translate(0 ${w * .34})"`) : "") + L(p, c, w); };

  /* ---------- parts everybody uses ---------- */
  const J = "M35 4C29 8 20 11 12 15 7 18 4 24 2 32L0 46C0 49 1 50 3 51L18 55C21 55 22 54 23 51L25 43V86C25 90 27 92 31 92H69C73 92 75 90 75 86V43L77 51C78 54 79 55 82 55L97 51C99 50 100 49 100 46L98 32C96 24 93 18 88 15 80 11 71 8 65 4 62 12 56 17 50 17 44 17 38 12 35 4Z";
  const shirt = (fill, neck, more = "") => P(J, fill) + L("M1 41L23 47M99 41L77 47", neck, 5) + more + P("M35 4C38 12 44 17 50 17 56 17 62 12 65 4 58 7 42 7 35 4Z", "#060C33") + L("M35 4C38 12 44 17 50 17 56 17 62 12 65 4", neck, 5) + L("M8 27C11 21 16 19 24 15", W, 4, O(.55));
  A["j-cob"] = () => shirt(g("cob"), ICE); A["j-sky"] = () => shirt(g("sky"), W); A["j-nav"] = () => shirt(g("nav"), SKY); A["j-ice"] = () => shirt(g("ice"), COB);

  /* the little guy: one round token, many moods */
  const disc = (f, side, ring) => C(0, 5, 40, side) + C(0, 0, 40, f) + C(0, 0, 32.5, "none", `stroke="${ring}" stroke-width="3" stroke-opacity=".4"`) + L("M-33 -12A35 35 0 0 1 -9 -33.8", W, 6, O(.85)) + C(1, -35, 3, W, O(.85)) + L("M9 33.5A35 35 0 0 0 31 15", W, 3.5, O(.28));
  A["d-cob"] = () => disc(g("cob"), "#16229B", W); A["d-ice"] = () => disc(g("ice"), "#7F93E6", "#5670F5"); A["d-sky"] = () => disc(g("sky"), "#2C41CF", W); A["d-red"] = () => disc(g("red"), "#7E0F06", W); A["d-vio"] = () => disc(g("vio"), "#3C1FA3", W); A["d-teal"] = () => disc(g("teal"), "#0B4F85", W);
  A["f-blind"] = () => P("M-19 13Q0 19 21 11 20 32 2 32T-19 13Z", NAVY) + P("M-8 28Q2 20 12 27 8 32 2 32T-8 28Z", SKY);
  A["f-panic"] = () => G("", E(-14, -6, 11.5, 14, W) + E(14, -6, 11.5, 14, W) + C(-12, -8, 4.6, NAVY) + C(12, -8, 4.6, NAVY), 'class="s-blink"') + E(0, 21, 9, 11, NAVY) + E(0, 27, 5.6, 4.4, SKY) + L("M-27 -23L-12 -28M27 -23L12 -28", NAVY, 5);
  A["f-smug"] = () => P("M-27 -7H-3A12 12 0 0 1 -27 -7ZM3 -7H27A12 12 0 0 1 3 -7Z", W) + C(-12, -1, 4.6, NAVY) + C(18, -1, 4.6, NAVY) + L("M-28 -8H-2M2 -8H28M-12 17Q4 25 17 12", NAVY, 5);
  A["f-happy"] = () => L("M-24 -5Q-15 -18 -6 -5M6 -5Q15 -18 24 -5", NAVY, 6) + P("M-20 7Q0 13 20 7Q18 29 0 29T-20 7Z", NAVY) + P("M-9 26Q0 18 9 26 5 29 0 29T-9 26Z", SKY);
  A["f-sleep"] = () => L("M-25 -5Q-15 5 -6 -5M6 -5Q15 5 25 -5", NAVY, 5.5) + E(0, 17, 5.5, 6.5, NAVY);
  A["f-hope"] = () => G("", E(-14, -5, 12, 14, W) + E(14, -5, 12, 14, W) + C(-12, -5, 8, NAVY) + C(16, -5, 8, NAVY) + C(-15, -9, 3.2, W) + C(13, -9, 3.2, W), 'class="s-blink"') + L("M-9 18Q1 27 11 18", NAVY, 5);
  A["f-sad"] = () => E(-14, -5, 9, 11, W) + E(14, -5, 9, 11, W) + C(-13, -1, 4.6, NAVY) + C(13, -1, 4.6, NAVY) + L("M-26 -16L-9 -23M26 -16L9 -23", NAVY, 5) + L("M-11 24Q0 14 11 24", NAVY, 5);
  A["f-scan"] = () => E(-16, -4, 10, 12, W) + C(-12, -3, 5, NAVY) + L("M-29 -21L-9 -25M-12 24Q-4 19 4 22", NAVY, 5);
  A["f-cry"] = () => L("M-27 -7Q-16 2 -6 -7M6 -7Q16 2 27 -7M-28 -21L-14 -26M28 -21L14 -26", NAVY, 6) + P("M-23 0H-9V31A7 7 0 0 1 -23 31ZM23 0H9V31A7 7 0 0 0 23 31Z", W) + E(0, 20, 7.5, 10, NAVY);
  A["f-clown"] = () => P("M-17 -26L-11 -10 -17 6 -23 -10ZM17 -26L23 -10 17 6 11 -10Z", COB) + C(-17, -10, 5, NAVY) + C(17, -10, 5, NAVY) + P("M-25 11Q0 24 25 11 22 35 0 35T-25 11Z", NAVY) + P("M-17 18Q0 25 17 18 13 28 0 28T-17 18Z", W) + C(0, 4, 9.5, g("hot"), LINE(4));
  A["f-dead"] = () => L("M-24 -14L-8 2M-8 -14L-24 2M8 -14L24 2M24 -14L8 2", NAVY, 6) + L("M-13 21Q-6 14 0 20T13 20", NAVY, 5);
  A["f-mad"] = () => E(-15, -2, 11, 12.5, W) + E(12, -2, 10, 12.5, W) + C(-10, 0, 5.4, NAVY) + C(16, 0, 5.4, NAVY) + L("M-30 -19L-4 -9M25 -18L6 -9", NAVY, 7) + P("M-17 15H16Q21 15 20 20 18 29 10 29H-10Q-18 29 -21 21 -22 15 -17 15Z", W, LINE(4.5)) + L("M-8 16V28M1.500 16V28M11 16V28", NAVY, 3);
  A["f-grin"] = () => L("M-25 -7Q-15 -20 -5 -7M5 -7Q15 -20 25 -7", NAVY, 6) + P("M-24 5Q0 11 24 5 22 30 0 30T-24 5Z", W, LINE(5)) + L("M-22 16Q0 23 22 16M-8 9V28M8 9V28", NAVY, 3);
  const MOODS = {happy:"cob", smug:"cob", hope:"cob", sleep:"cob", sad:"sky", panic:"cob", dead:"red"};

  /* a picture made of parts: each part brings its own navy line and its own thickness, and the outline of the whole comes free */
  const INK = `fill="${NAVY}" ${LINE("@1@")}`;
  const pic = () => { const k = {s:"", b:"",
    add(d, f, more = "", side = "", h = 0){ if (d[0] === "M") d = P(d); const low = h ? G(`translate(0 ${h})`, d) : ""; k.s += d + low;
      k.b += G("", d + low, INK) + (h ? G(`translate(0 ${h})`, d, `fill="${side}"`) : "") + G("", d, `fill="${f}"`) + more; return k; },
    wire(d, c, w = 4){ k.s += P(d, "none"); k.b += L(d, NAVY, w + 6) + (c ? L(d, c, w) : ""); return k; },
    rope(d, c, w){ k.s += P(d, "none", `stroke-width="@${(17 / (w + 15)).toFixed(3)}@"`); k.b += L(d, NAVY, w + 6) + L(d, c, w); return k; },   /* a wire so thick that its cut line has to grow with it */
    on(more){ k.b += more; return k; },
    put(t, o){ k.s += G(t, o.s); k.b += G(t, o.b); return k; } }; return k; };
  /* the coin, face on */
  A.coin = () => C(0, 5, 40, "#A85F04") + C(0, 0, 40, g("gold")) + C(0, 0, 36, "none", 'stroke="#C67A08" stroke-width="4" stroke-dasharray="2.2 5.34" opacity=".55"') + C(0, 0, 31, "#C67A08") + C(0, 1.5, 30, g("amber")) + T("E", -2, 21, 58, "#9A5503") + T("E", -2, 18, 58, "#FFF8DC") + L("M-33 -12A35 35 0 0 1 -9 -33.8", W, 5, O(.9));
  /* round things: x, y, size, lean, how much of it faces you, and the drawing on it */
  const round = (x, y, r, turn, sx, art) => { const t = `translate(${x} ${y}) rotate(${turn}) scale(${+(r / 40 * sx).toFixed(3)} ${+(r / 40).toFixed(3)})`, d = G(t, C(0, 0, 40) + C(0, 5, 40)); return {s:d, b:G("", d, INK) + G(t, art)}; };
  const coin = (x, y, r, turn = 0, sx = 1) => round(x, y, r, turn, sx, U("coin"));
  const tok = (x, y, r, col, face, turn = 0, more) => round(x, y, r, turn, 1, U("d-" + col) + (more ? U("x-" + more) : "") + U("f-" + face));
  const ball = (x, y, r, more) => round(x, y, r, 0, 1, C(0, 4, 40, S_COB) + C(0, 0, 40, g("cob")) + more + L("M-33 -12A35 35 0 0 1 -9 -33.8", W, 6, O(.9)));
  const FL = "M0 60C-36 60 -60 34 -60 0 -60 -24 -48 -36 -45 -60 -36 -54 -31 -46 -29 -36 -27 -68 -14 -88 8 -110 5 -88 12 -76 21 -64 27 -70 30 -78 29 -88 48 -68 60 -32 60 0 60 34 36 60 0 60Z";
  const crown = () => pic().add(P("M-28 18L-34 -12 -15 0 0 -21 15 0 34 -12 28 18Q0 11 -28 18Z") + C(-34, -14, 5) + C(0, -23, 5.5) + C(34, -14, 5), g("gold"), C(-35, -15.5, 2, W) + C(-1, -25, 2.2, W) + C(33, -15.5, 2, W) + L("M-23 10Q0 4 23 10", "#FFF8DC", 3) + L("M-29 -4L-26 8", W, 3, O(.8)), S_GOLD, 4);
  const PAPER = "M-34 -46H34Q40 -46 40 -40V42L30 50 20 42 10 50 0 42 -10 50 -20 42 -30 50 -40 42V-40Q-40 -46 -34 -46Z";
  const FOOT = "M-44 0C-30 -26 30 -26 44 0 30 26 -30 26 -44 0Z", STRIPE = "M-31 -13C-26 -5 -26 5 -31 13L-23 16C-18 6 -18 -6 -23 -16ZM31 -13C26 -5 26 5 31 13L23 16C18 6 18 -6 23 -16Z";
  const TURN = "translate(200 0) scale(-1 1)", FLIP = `transform="${TURN}"`, HAND = "M-10 9C-15 2 -16 -6 -13 -13 -11 -17 -7 -15 -6 -9 -7 -17 -2 -21 2 -16 3 -13 4 -11 4 -9 6 -15 12 -16 13 -10 13 -5 12 -1 11 2 15 -2 20 1 17 6 13 12 8 15 1 15 -4 15 -7 13 -10 9Z";
  const TANK = "M30 3C31 18 28 30 16 38V86C16 90 18 92 22 92H78C82 92 84 90 84 86V38C72 30 69 18 70 3H59C59 15 56 21 50 21S41 15 41 3Z";
  A["k-ice"] = () => P(TANK, g("ice")) + L("M30 5C31 18 28 30 17 38M70 5C69 18 72 30 83 38M41 4C41 15 44 21 50 21S59 15 59 4", COB, 5);
  const num = (s, x, y, z, w = 9, face = T) => face(s, x, y, z, W, `${LINE(w)} paint-order="stroke"`);
  const step = (x, y, w, n, z, low = 176) => [R(x, y, w, low - y, 9), g(n > 1 ? "cob" : "sky"), R(x + 5, y + 5, w - 10, 6, 3, W, O(.8)) + T(n, x + w / 2 - 2, (y + low + 1) / 2 + z * .35, z, W), n > 1 ? S_COB : S_SKY, 5];
  const bit = (x, y, a, f) => R(-7, -4.5, 14, 9, 2.5, f, `transform="translate(${x} ${y}) rotate(${a})"`);
  const WHISTLE = "M-40 -18H16A26 26 0 1 1 -10 8L-15 3H-40Q-46 3 -46 -3V-12Q-46 -18 -40 -18Z", whistle = (f, side) => pic().add(WHISTLE, g(f), C(16, 8, 13, NAVY, O(.85)) + C(19, 11, 6, SKY) + R(-14, -18, 15, 9, 2, NAVY) + L("M-38 -11H-22", W, 4, O(.8)), side, 5);
  const moth = f => pic().add("M0 0C-7 -20 -22 -24 -28 -16 -32 -8 -22 0 -4 2 -18 4 -24 12 -18 18 -12 22 -2 14 0 6 2 14 12 22 18 18 24 12 18 4 4 2 22 0 32 -8 28 -16 22 -24 7 -20 0 0Z", g(f), L("M0 -5V9", NAVY, 5) + L("M-1 -7Q-5 -15 -9 -15M1 -7Q5 -15 9 -15", NAVY, 2.5));
  const cup = () => pic().add("M-32 -36C-60 -44 -66 -20 -56 -4 -49 8 -38 14 -26 16H26C38 14 49 8 56 -4 66 -20 60 -44 32 -36Z", NAVY).add("M-32 -36C-60 -44 -66 -20 -56 -4 -49 8 -38 14 -26 16V6C-36 4 -44 -2 -48 -10 -54 -22 -48 -30 -32 -26ZM32 -36C60 -44 66 -20 56 -4 49 8 38 14 26 16V6C36 4 44 -2 48 -10 54 -22 48 -30 32 -26Z", g("gold"))
    .add("M-9 22H9L13 46H-13Z", g("gold")).add("M-34 -44H34C34 -4 24 22 0 26 -24 22 -34 -4 -34 -44Z", g("ice"), L("M-24 -34C-23 -14 -20 -2 -12 8", W, 5) + P(star(2, -14, 15), g("gold")))
    .add(R(-40, -52, 80, 13, 6.5), g("gold")).add(R(-28, 44, 56, 20, 6), g("nav"), R(-14, 50, 28, 8, 3, g("gold")));

  /* ---------- parts of the newer games, of Penny and of the old book ---------- */
  A["j-hot"] = () => shirt(g("hot"), W); A["j-vio"] = () => shirt(g("vio"), W); A["j-gold"] = () => shirt(g("gold"), W); A["j-red"] = () => shirt(g("red"), W);
  A["b-nba"] = () => C(0, 5, 40, "#A93A06") + C(0, 0, 40, g("hot")) + L("M0 -40V40M-40 0H40M-28 -29Q-8 0 -28 29M28 -29Q8 0 28 29", NAVY, 3.5) + L("M-33 -12A35 35 0 0 1 -9 -33.8", W, 6, O(.85));
  const hoop = (x, y, r, turn = 0) => round(x, y, r, turn, 1, U("b-nba"));
  const vest = (x, y, z, f, n, c = W, neck = W) => { const t = at(x, y, 0, z) + " translate(-50 -47)"; return pic().add(G(t, P(TANK)), g(f), G(t, L("M30 5C31 18 28 30 17 38M70 5C69 18 72 30 83 38M41 4C41 15 44 21 50 21S59 15 59 4", neck, 5) + N(n, 50, 79, 46, c))); };
  const helm = f => pic().wire("M10 12H44Q55 12 53 22L50 34Q48 42 40 42L8 38M33 13L30 40", ICE, 5).add("M-46 14C-52 -20 -32 -46 0 -46 28 -46 42 -28 44 -3Q45 4 38 5L14 8Q8 9 9 15L12 30Q13 38 5 39L-22 41Q-33 41 -38 32 -44 24 -46 14Z", g(f), L("M-41 -7C-37 -28 -20 -39 1 -38 20 -37 31 -26 36 -10", W, 7) + C(-12, 13, 8, W, O(.9)) + C(-12, 13, 4.5, NAVY) + L("M-33 -14Q-27 -25 -17 -28", W, 4, O(.6)));
  /* the old book. His face is the little guy's, his visor and glasses are his own */
  const FACE = {smug:"smug", laugh:"happy", beaten:"dead"};
  const tome = m => { const o = m === "beaten", ring = x => `M${x + 19} -4A19 19 0 1 1 ${x - 19} -4A19 19 0 1 1 ${x + 19} -4Z`;
    return pic().add("M11 60H33V99L22 90 11 99Z", g("grn")).add(R(-54, -60, 122, 138, 11), g("lea"), "", S_LEA, 3).add(R(-50, -56, 112, 126, 5), g("sand"), L("M57 -46V62M52 -46V62M-44 65H48", "#C79468", 2))
      .add(R(-66, -72, 116, 132, 12), g("lea"), P("M-54 -72H-46V60H-54Q-66 60 -66 48V-60Q-66 -72 -54 -72Z", S_LEA, O(.5)) + L("M-64 -46H-48M-64 40H-48", "#FFD25E", 5) + P("M22 60L50 32V48Q50 60 38 60ZM22 -72L50 -44V-60Q50 -72 38 -72Z", g("gold")) + L("M-34 50H12M-34 -62H12", "#FFDDB8", 2.5, 'stroke-dasharray="6 6" opacity=".8"') + C(-18, -4, 17, W, O(.45)) + C(28, -4, 17, W, O(.45)) + (o ? L("M-26 -12L-10 4M-10 -12L-26 4M20 -12L36 4M36 -12L20 4", NAVY, 6.5) + L("M-17 49Q-8 38 1 46T19 46", NAVY, 6.5) + G("translate(36 46) rotate(-42)", R(-15, -6, 30, 12, 5, "#FFE9D2", LINE(3.5)) + R(-5, -6, 10, 12, 0, "#F0B98C")) : G("translate(5 11) scale(1.45)", U("f-" + FACE[m])) + (m === "smug" ? P("M-11 36Q8 45 29 33 29 53 9 54 -9 54 -11 36Z", W, LINE(5)) + L("M-1 43V51M9 43V52M19 42V50.5", "#8493C6", 2.6) : "")))
      .put(o ? "rotate(9)" : "", pic().wire(ring(-18) + ring(28), "#FFE9AD", 4.5)).on(P("M5 21C-1 13 -14 13 -21 21 -26 26 -33 26 -38 21 -38 34 -23 39 -10 34 -3 31 2 29 5 26 8 29 13 31 20 34 33 39 48 34 48 21 43 26 36 26 31 21 24 13 11 13 5 21Z", W, LINE(4.5)) + L("M-23 29Q-16 28 -11 23M33 29Q26 28 21 23", MIST, 3))
      .add(G("translate(-40 -58) rotate(-16)", R(-6.5, -32, 13, 46, 3)), g("gold"), G("translate(-40 -58) rotate(-16)", R(-6.5, -32, 13, 10, 3, "#FF9C86") + R(-6.5, -23, 13, 5, 0, "#DCE5FF") + L("M-2 -14V10", W, 2.5, O(.7))))
      .put(o ? "translate(6 -4) rotate(13)" : "", pic().add("M-66 -36Q-4 -66 54 -36L52 -50Q-4 -80 -64 -50Z", g("nav")).add("M-82 -14C-72 -62 62 -62 74 -14 74 -9 69 -7 65 -10 40 -30 -48 -30 -73 -10 -77 -7 -82 -9 -82 -14Z", g("grn"), L("M-66 -25C-52 -42 -28 -45 -12 -46", W, 5, O(.85)))); };

  /* ---------- the games ---------- */
  const GAME = {
    knockout(){
      const l = "M12 64H60L56 70 66 72 60 79 71 82 62 88 66 93 55 90H12Q6 90 6 84V70Q6 64 12 64Z", both = q => `${P(q)}<g ${FLIP}>${P(q)}</g>`, hand = (x, a, m) => at(x, 126, a) + (m ? " scale(-1 1)" : ""), palm = L("M-5 6Q0 2 5 7", MIST, 3);
      return [glow("r", 100, 118, 98, .9) + L("M83 18V46M100 6V52M117 22V48", ICE, 6, 'class="s-rush"'), pic().put("", tok(34, 43, 21, "ice", "smug")).put(TURN, tok(34, 43, 21, "ice", "happy"))
        .add(both(l), g("neon"), L("M17 69H44M156 69H183", "#FFD2CA", 3), "#7E0F06", 6).add(both("M77 66L86 62 84 72Z"), "#FF4A34")
        .add(G(hand(45, -24), P(HAND)) + G(hand(155, 24, 1), P(HAND)), W, G(hand(45, -24), palm) + G(hand(155, 24, 1), palm)).put("", tok(100, 140, 43, "cob", "panic", -8))];
    },
    slips(){
      const head = "M-46 -78H46Q56 -78 56 -68V-42A8 8 0 0 0 48 -34H-48A8 8 0 0 0 -56 -42V-68Q-56 -78 -46 -78Z", k = "M-46 -78H46Q56 -78 56 -68V-42A8 8 0 0 0 56 -26V66L46 76 37 66 28 76 19 66 10 76 0 66 -10 76 -19 66 -28 76 -37 66 -46 76 -56 66V-26A8 8 0 0 0 -56 -42V-68Q-56 -78 -46 -78Z", t = "translate(92 100) rotate(-8)";
      const row = (y, j) => G(at(-49, y - 13, 0, .285), P(J, "", LINE(13)) + U("j-" + j)) + R(-6, y - 7, 26, 7, 3.5, "#1B2A8F") + R(-6, y + 5, 18, 5, 2.5, "#9FB1FA") + C(38, y, 12, g("grn")) + ck(38, y, .6, 4.6, W, "");
      return [glow("b"), pic().add(G(t, P(k)), g("ice"), G(t, P(head, g("cob")) + L("M-39 -34H40", MIST, 3, 'stroke-dasharray="1 8"') + T("10X", -1, -43, 38, W) + row(-13, "cob") + row(20, "sky") + row(53, "nav") + P("M-56 30L-14 -78H-46Q-56 -78 -56 -68Z", W, O(.2))), S_ICE, 4)
        .put("", coin(172, 156, 25, 12)).put("", coin(170, 46, 19, -20, .8)).put("", coin(20, 158, 15, 22, .72))];
    },
    streak(){
      const t = "translate(118 120) rotate(-36)", f = (z, y, c) => G(t, P(FL, c, `transform="translate(0 ${y}) scale(${z})"`));
      return [glow("o", 96, 96, 100, .8), pic().add(G(t, P(FL)) + P("M30 118Q22 128 30 136 38 128 30 118ZM112 20Q104 28 111 36 119 29 112 20Z"), g("hot"), G("", f(.86, 2, "#FFD36B") + f(.74, 3, "#FFF7D6"), 'class="s-lick"')).put("", ball(118, 121, 43, L("M0 -40V40M-40 0H40M-28 -29Q-9 0 -28 29M28 -29Q9 0 28 29", NAVY, 3.5, O(.5)))).on(num("7", 116, 146, 68))];
    },
    mystery(){
      const beam = "M36 66L66 36 158 54A72 72 0 1 1 58 156Z", lamp = "M-34 -14H-8L18 -25V25L-8 14H-34Q-41 14 -41 0T-34 -14Z", torch = "translate(37 37) rotate(45)", t = "translate(112 110)";
      return [glow("i", 110, 110, 90), pic().add(beam, g("beam"), P("M44 68L70 44 148 60 64 146Z", W, O(.5)) + G(t, C(0, 0, 60, W, 'opacity=".7" class="s-pulse"')))
        .add(G(torch, P(lamp) + R(17, -30, 13, 60, 5)), g("cob"), G(torch, L("M-31 -7H-12M-4 -10L10 -16", W, 5, O(.85)) + L("M-8 -12V12", S_COB, 4) + R(-31, 1, 15, 6, 3, NAVY) + L("M17 -24V24", S_COB, 3)))
        .add(G("translate(112 112) scale(1.2) translate(-50 -48)", P(J)), g("nav"), G("translate(112 112) scale(1.2) translate(-50 -48)", U("j-nav"))).on(num("?", 111, 146, 80))];
    },
    higher(){
      const up = "M0 -38L35 0H16V32H-16V0H-35Z", card = (x, a, f, side, turn) => { const q = at(x, 104, a), ar = `stroke-width="8" stroke-linejoin="round" transform="rotate(${turn})`; return [G(q, R(-44, -58, 88, 118, 17)), g(f), G(q, R(-36, -50, 72, 102, 11, NAVY, O(.16)) + P(up, side, `stroke="${side}" ${ar} translate(0 ${turn ? -5 : 5})"`) + P(up, W, `stroke="#fff" ${ar}"`) + L("M-36 -34V-40Q-36 -50 -26 -50H-14", W, 5, O(.75))), side, 5]; };
      return [glow("b"), pic().add(...card(53, -8, "grn", S_GRN, 0)).add(...card(147, 8, "cob", S_COB, 180)).add("M110 8L74 104H97L82 194 130 86H106L126 8Z", g("ice"), L("M110 18L84 96", W, 5))];
    },
    imposter(){      /* the one in the middle has glasses and a nose from the joke shop. The other two know who the player is */
      const cut = [["M52 78Q71 61 92 75M108 75Q129 61 148 78", ICE, 20], ["M52 78Q71 61 92 75M108 75Q129 61 148 78", NAVY, 12.5]].map(x => L(...x)).join(""), nose = "M100 94C91 103 84 112 85 122 87 132 113 132 115 122 116 112 109 103 100 94Z", tash = "M100 131C85 123 65 125 55 143 70 149 91 150 100 140 109 150 130 149 145 143 135 125 115 123 100 131Z";
      return [glow("r", 100, 100, 98, .9), pic().put("", tok(36, 150, 33, "ice", "happy", -8)).put("", tok(164, 150, 33, "cob", "happy", 8)).put("", tok(100, 96, 68, "red", "smug"))
        .on(cut + [73, 127].map(x => C(x, 101, 23, ICE, LINE(5.5)) + L(`M${x - 15} 94H${x + 15}`, NAVY, 9) + C(x + 4, 104, 7.5, NAVY)).join("") + L("M94 98Q100 91 106 98", NAVY, 8) + P(nose, "#FFB38A", LINE(5.5)) + P(tash, NAVY, `stroke="${ICE}" stroke-width="5" stroke-linejoin="round"`))];
    },
    couch(){      /* one lies back, one is off in a cloud of popcorn. The couch is made of a football */
      const pop = (x, y, a, s = 1) => P("M-8 -2C-13 -10 -4 -16 1 -11 6 -17 14 -11 11 -4 16 1 11 10 4 7 0 14 -11 11 -9 4 -15 3 -14 -4 -8 -2Z", "#FFF3BF", `transform="translate(${x} ${y}) rotate(${a}) scale(${s})" stroke="${NAVY}" stroke-width="5" stroke-linejoin="round"`), nb = hoops(), lea = nb ? "#FF8A2B" : "#C26A35", low = nb ? "#A93A06" : "#7A3916";
      return [glow("b"), pic().add("M44 78H156Q176 78 176 98V160H24V98Q24 78 44 78Z", lea, L("M46 87H120", W, 5, O(.45)), low, 4).put("", tok(76, 100, 47, "cob", "smug", -8)).add(R(28, 134, 144, 34, 11), lea, L("M40 142H112", W, 4, O(.45)) + (nb ? L("M100 134V168M62 134Q78 151 62 168M138 134Q122 151 138 168", NAVY, 4.5) : L("M82 153H118M88 146V160M96 146V160M104 146V160M112 146V160", W, 4)), low, 9).add(R(4, 106, 36, 70, 16), lea, L("M14 118Q16 112 24 112", W, 5, O(.6)), low, 5).add(R(160, 106, 36, 70, 16), lea, L("M170 118Q172 112 180 112", W, 5, O(.6)), low, 5).put("", tok(150, 42, 34, "red", "panic", 24)).on(pop(104, 30, 0) + pop(196, 86, 40, .9) + pop(112, 62, 70, .8))];
    },
    wrongguy(){
      const bod = "M-46 62C-49 24 -30 3 0 3S49 24 46 62V66Q46 73 39 73H-39Q-46 73 -46 66Z", tag = R(-28, 22, 56, 36, 6, NAVY) + R(-24.500, 25.500, 49, 29, 4, W) + R(-24.500, 25.500, 49, 7, 3, COB) + N("HIM", 0, 52, 22, NAVY);
      const man = (x, f, more) => { const t = at(x, 104, 0, 1.08); return [G(t, C(0, -26, 27) + P(bod)), f, G(t, L("M-32 40V32Q-30 18 -20 14", W, 5, O(.45)) + L("M-20 -34A21 21 0 0 1 -6 -46", W, 5, O(.7)) + more)]; }, x = "M110 112L172 174M172 112L110 174";
      return [glow("b"), pic().add("M32 14H168Q191 14 191 37V176Q191 185 182 185H18Q9 185 9 176V37Q9 14 32 14Z", g("gold"), L("M24 34H176M24 58H176M24 82H176M24 106H176", "#B06A05", 3.500, O(.5)))
        .add(...man(138, g("vio"), E(-11, -29, 8.500, 9.500, W) + E(10, -29, 8.500, 9.500, W) + C(-15, -28, 4.400, NAVY) + C(6, -28, 4.400, NAVY) + L("M-7 -11Q0 -16 7 -11", NAVY, 4.500) + P("M29 -58C35 -49 37 -46 37 -42A7.500 7.500 0 0 1 22 -42C22 -46 24 -50 29 -58Z", "#BFE9FF", LINE(4))))
        .add(...man(61, g("cob"), P("M-22 -31H-3A9.500 9.500 0 0 1 -22 -31ZM3 -31H22A9.500 9.500 0 0 1 3 -31Z", W) + C(-10, -27, 4.200, NAVY) + C(15, -27, 4.200, NAVY) + L("M-23 -32H-2M2 -32H23M-9 -12Q3 -6 11 -15", NAVY, 5) + tag))
        .wire(x, "#A3170B", 17).on(L(x, "#F2402C", 15, 'transform="translate(0 -3)"') + L("M111 108L131 128M170 108L154 124", "#FFA99C", 4))];
    },
    grid(){
      const tile = (x, y, k) => R(x, y + 5, 39, 38, 10, {g:S_GRN, b:S_COB, i:S_ICE, n:"#050A2C"}[k]) + (k === "n" ? "" : R(x, y, 39, 38, 10, g({g:"grn", b:"cob", i:"ice"}[k])) + L(`M${x + 6} ${y + 14}V${y + 11}Q${x + 6} ${y + 6} ${x + 11} ${y + 6}H${x + 16}`, W, 3.5, O(.8))) + (k === "g" ? ck(x + 19, y + 19, 1, 7.5) : "");
      return [glow("b"), pic().add(G("rotate(-7 100 100)", R(17, 14, 156, 156, 28)), g("nav"), G("rotate(-7 100 100)", R(22, 19, 146, 146, 23, "none", 'stroke="#6C86FF" stroke-width="3" opacity=".55"') + "gigbgigbn".split("").map((k, i) => tile(30 + i % 3 * 45, 27 + (i / 3 | 0) * 45, k)).join("")), S_NAV, 9)
        .add(G(at(156, 150, 12), R(-31, -31, 62, 60, 15)), g("grn"), G(at(156, 150, 12), ck(0, 0, 1.65, 11.5) + L("M-22 -14V-15Q-22 -22 -14 -22H-6", W, 5, O(.85))), S_GRN, 7)];
    },
    scores(){
      const lamp = (x, a) => G(at(x, 34, a), R(-33, -21, 66, 42, 10)), bulbs = (x, a) => G(at(x, 34, a), [0, 1, 2, 3, 4, 5].map(i => C(-20 + i % 3 * 20, -9 + (i / 3 | 0) * 18, 7.500, "#FFF3BF") + C(-20 + i % 3 * 20, -9 + (i / 3 | 0) * 18, 7.500, "none", 'stroke="#FFC24A" stroke-width="2.500"')).join(""));
      return [glow("b") + G("", glow("y", 48, 34, 50, .9) + glow("y", 152, 34, 50, .9), 'class="s-pulse"'), pic().add(R(42, 140, 16, 50, 4) + R(142, 140, 16, 50, 4) + R(44, 42, 9, 20, 0) + R(147, 42, 9, 20, 0), g("cob"), R(42, 140, 16, 28, 0, NAVY, O(.45))).add(lamp(48, -9) + lamp(152, 9), g("nav"), bulbs(48, -9) + bulbs(152, 9))
        .add(R(7, 57, 186, 102, 20), g("cob"), R(18, 68, 164, 80, 12, NAVY) + R(18, 71, 164, 77, 12, "#0E1A66") + P("M18 80Q18 71 30 71H94L60 148H30Q18 148 18 136Z", W, O(.08)) + L("M15 79Q15 65 29 65", W, 4, O(.85)) + N(hoops() ? "98" : "24", 57, 134.500, 72, "#FFD25E") + N(hoops() ? "95" : "21", 144, 134.500, 72, W) + P("M107 98L93 109.500 107 121Z", "#45E7A2"), S_COB, 7)];
    },
    lines(){
      const t = "M-12 0H12Q16 0 18 4L29 32Q31 38 31 42V104Q31 114 21 114H-21Q-31 114 -31 104V42Q-31 38 -29 32L-18 4Q-16 0 -12 0Z", tag = (a, z, f, side, s, y, c, more = "") => { const q = at(100, 32, a, z); return [G(q, P(t)), g(f), G(q, C(0, 14, 7, NAVY) + N(s, 0, y, 31, c) + L("M-23 46V41L-14 19", W, 5, O(.8)) + more), side, 6]; };
      return [glow("g", 100, 112), pic().add(...tag(47, .93, "sky", S_SKY, "+105", 102, W)).add(...tag(-47, .93, "sky", S_SKY, "+110", 102, W)).add(...tag(0, 1.2, "grn", S_GRN, "+120", 78, W, P(star(0, 95, 12), W))).add(C(100, 28, 15), NAVY).wire("M100 11A17 17 0 1 1 99.9 11Z", "#DCE5FF", 6.5).on(L("M88 27A12 12 0 0 1 95 16", W, 3))];
    },
    players(){
      const card = (x, y, a, f, more) => { const q = at(x, y, a); return [G(q, R(-50, -68, 100, 136, 15)), W, G(q, R(-42.5, -60.5, 85, 121, 10, g(f)) + P("M-42 40L42 -30V-2L-42 68Z", W, O(.12)) + more), S_ICE, 5]; };
      return [glow("b"), pic().put("translate(7 2) scale(.96)", pic().add(...card(58, 104, -17, "sky", G("translate(-47 -52) scale(.8)", P(J, "", LINE(8)) + U("j-hot")))).add(...card(82, 98, -7, "nav", G(at(-46, -50, 0, .78), P(TANK, "", `fill="${NAVY}" ${LINE(9)}`) + U("k-ice")) + N("8", -7, 14, 40, "#2437C9")))
        .add(...card(128, 102, 8, "cob", R(-34, 34, 68, 19, 7, NAVY) + P(star(-20, 43.5, 7.5) + star(0, 43.5, 7.5) + star(20, 43.5, 7.5), W))).add(G(at(128, 102, 8), G("translate(-49 -66) scale(.98)", P(J))), g("ice"), G(at(128, 102, 8), G("translate(-49 -66) scale(.98)", U("j-ice")) + T("1", -1, 12, 48, "#2437C9"))).add(P(spark(180, 34, 13)), "none", P(spark(180, 34, 13), W, 'class="s-pulse"')))];
    },
    ranks(){
      const metal = (x, y, w, n, z, f, side, c) => { const q = step(x, y, w, n, z), by = (y + 177) / 2 + z * .35; return [q[0], g(f), R(x + 5, y + 5, w - 10, 6, 3, W, O(.8)) + num(n, c - 1, by, z, 9), side, 5]; };
      return [glow("y", 100, 66, 92, .6), pic().add(...metal(10, 112, 66, 2, 38, "silver", S_SIL, 43)).add(...metal(124, 122, 66, 3, 32, "bronze", S_BRZ, 157)).add(...metal(64, 94, 72, 1, 60, "gold", S_GOLD, 100)).add(R(4, 168, 192, 14, 6), g("nav"), L("M14 173H60", W, 3, O(.4))).put("", tok(100, 66, 30, "cob", "happy")).put("translate(103 30) rotate(6) scale(.9)", crown())];
    },
    chat(){
      const b = "M54 34H146Q178 34 178 66V106Q178 138 146 138H96L62 172Q53 180 54 168L57 138H54Q22 138 22 106V66Q22 34 54 34Z";
      return [glow("b"), L("M164 18L172 6M184 34L197 26M36 18L28 6M16 34L3 26", ICE, 7, 'class="s-rush"'), pic().add(G("rotate(-4 100 100)", P(b)), g("ice"), G("rotate(-4 100 100)", L("M58 56L78 68 58 78M142 56L122 68 142 78", NAVY, 8) + P("M56 88Q100 80 144 88 146 130 100 130T56 88Z", NAVY) + P("M64 89Q100 83 136 89L133 98Q100 93 67 98Z", W) + P("M74 121Q100 100 126 121 116 128 100 128T74 121Z", "#6C86FF") + L("M33 70Q33 45 56 45", W, 7)), S_ICE, 6).add("M118 146H174Q190 146 190 160V172Q190 186 176 186L179 194 161 186H118Q104 186 104 172V160Q104 146 118 146Z", g("cob"), C(129, 166, 5.5, W) + C(147, 166, 5.5, W) + C(165, 166, 5.5, W) + L("M112 160Q112 153 119 153", W, 3.5, O(.8)), S_COB, 4)];
    },
    pickem(){
      return [glow("o", 100, 100, 100, .5) + L("M176 8L183 1M189 25L198 20M10 98L22 108M0 116L14 121", ICE, 6, 'class="s-rush"'), pic().put("translate(110 105) rotate(5) scale(.92)", tome("smug"))
        .add(P(star(141, 53, 36, .64, 10, 5)) + P(star(57, 134, 27, .64, 10, 5)), "#FFE08A").put("", hoop(155, 39, 29, 18)).put("translate(40 155) rotate(-20) scale(.82)", helm("cob"))];
    },
    path(){
      const top = (x, y, z, c) => { const t = at(x, y, 0, z) + " translate(-50 -48)"; return [G(t, P(J)), NAVY, G(t, U("j-" + c) + N("8", 50, 82, 56, c === "ice" ? COB : W))]; }, way = "M20 176H134C182 176 182 114 134 114H62C20 114 20 56 62 56H146";
      return [glow("y", 122, 78, 84, .65), pic().rope(way, "#16237F", 26).on(L(way, "#FFD25E", 5, 'stroke-dasharray="9 13" stroke-dashoffset="-5"') + P("M78 126H148V167H78Z", "#16237F")).wire("M136 74V14", ICE, 6).add("M139 13C156 5 170 21 193 13V60C171 68 157 52 139 60Z", g("gold"), T("?", 164, 55, 50, NAVY), S_GOLD, 4)
        .add(...top(54, 54, .74, "vio")).add(...top(136, 121, .76, "hot")).add(...top(56, 150, .88, "ice"))];
    },
    huddle(){
      const spin = i => `rotate(${i * 90} 100 100)`, k = pic().add(C(100, 100, 61), S_GRN), each = f => ["#FFC641", "#3C57F3", "#FF7A2E", "#36B3EA"].forEach((c, i) => f(spin(i), c)), arm = "M100 22A78 78 0 0 1 159.9 50.1";
      each((t, c) => k.put(t, pic().rope("M44.8 44.8A78 78 0 0 1 155.2 44.8", c, 30)));
      each((t, c) => k.on(G(t, P(arm, "none", `stroke="${NAVY}" stroke-width="36"`) + P(arm, "none", `stroke="${c}" stroke-width="30"`) + L("M64 22A86 86 0 0 1 128 18.5", W, 4, O(.6)) + L("M141.5 50.5L158 30.5", W, 6))));
      each(t => k.put(t, pic().add(G(at(163, 54, 146, .95), P(HAND)), W, G(at(163, 54, 146, .95), L("M-1 -8V0M5 -5V1", MIST, 3)))));
      ["ice happy", "sky smug", "cob happy", "vio hope"].forEach((q, i) => { const [c, m] = q.split(" "), t = i * Math.PI / 2; k.put("", tok(Math.round(100 + 55 * Math.sin(t)), Math.round(100 - 55 * Math.cos(t)), 28, c, m)); });
      return [glow("i", 100, 100, 100, .5), k.on(L("M80 86L95 101M95 86L80 101", W, 6) + C(113, 109, 8.5, "none", 'stroke="#fff" stroke-width="6"'))];
    },
    five(){
      const k = pic().add(R(14, 14, 172, 166, 18), g("cob"), R(24, 25, 152, 144, 10, "#0E1A66") + L("M21 40V32Q21 22 31 22H50", W, 4, O(.8)), S_COB, 6);
      [["sky", 50, 58], ["hot", 100, 58], ["ice", 150, 58], ["vio", 50, 130], ["grn", 100, 130]].forEach(([f, x, y], i) => k.put("", vest(x, y, .62, f, i + 1, f === "ice" ? COB : W, f === "ice" ? COB : W)));
      return [glow("y", 100, 100, 100, .5), k.add(R(9, 88, 182, 13, 6) + R(9, 162, 182, 13, 6), g("sky")).put("", round(154, 142, 37, 10, 1, U("coin") + C(0, 1.5, 30, g("amber")) + T("15", -2, 18, 46, "#9A5503") + T("15", -2, 15.5, 46, "#FFF8DC")))];
    },
    cards(){
      const c = at(108, 68, 9), t = at(94, 128, -7), w = "M-58 -34L-46 -44 -35 -33 -22 -45 -10 -34 2 -46 14 -34 26 -44 38 -33 58 -45V46H-58Z", e = "M-58 40H58V56L52 62 46 56 40 62 34 56 28 62 22 56 16 62 10 56 4 62 -2 56 -8 62 -14 56 -20 62 -26 56 -32 62 -38 56 -44 62 -50 56 -58 62Z";
      return [glow("y", 108, 66, 100, .9) + L("M60 26L50 12M88 10L86 -2M132 8L138 -4M160 28L172 16M172 62L188 58", "#FFE9AD", 6, 'class="s-rush"'), pic()
        .add(G(t, P("M-58 -44H58V20H-58Z")), g("ink")).add(G(c, R(-44, -60, 88, 120, 12)), g("gold"), G(c, R(-36, -52, 72, 104, 7, "none", 'stroke="#FFF3BF" stroke-width="3"') + P("M-36 6L22 -52H36V-38L-36 34Z", W, O(.35)) + G("translate(-34 -45) scale(.68)", P(J, "", LINE(10)) + U("j-ice")) + P(star(0, -6, 13), g("amber"))))
        .add(G(t, P(w)), g("vio"), G(t, P("M-58 -34V46H-30L10 -34 2 -46 -10 -34 -22 -45 -35 -33 -46 -44Z", W, O(.16)) + T("EXILE", -2, 14, 34, W, `${LINE(7)} paint-order="stroke"`))).add(G(t, P(e)), g("vio"), G(t, L("M-46 44V54M-34 44V54M-22 44V54M-10 44V54M2 44V54M14 44V54M26 44V54M38 44V54M49 44V54", "#3C1FA3", 3)))
        .add(G(at(32, 50, -38), P("M-30 -8H30V6L22 12 14 5 6 12 -2 5 -10 12 -18 5 -30 11Z")), g("vio"), G(at(32, 50, -38), L("M-22 -5V1M-12 -5V1M-2 -5V1M8 -5V1M18 -5V1", "#3C1FA3", 3))).add(P(spark(166, 104, 13)), W)];
    },
    paper(){
      const t = at(100, 100, -7), bar = (x, y, w) => R(x, y, w, 5, 2.5, "#8EA4FF");
      return [glow("b"), pic().add(G(t, R(-68, -65, 150, 145, 7)), g("sky")).add(G(t, P("M-69 -73H69Q76 -73 76 -66V48L52 73H-69Q-76 73 -76 66V-66Q-76 -73 -69 -73Z")), g("ice"), G(t, T("THE DAILY EXILE", -1, -51, 18, NAVY) + R(-66, -45, 132, 3.5, 1.5, NAVY) + T("UPSET!", -3, 3, 53, NAVY) + R(-66, 11, 132, 3.5, 1.5, NAVY) + R(-66, 21, 74, 46, 5, g("cob")) + R(-66, 52, 74, 15, 5, S_GRN) + bar(17, 22, 49) + bar(17, 32, 40) + bar(17, 42, 49) + bar(17, 52, 30) + bar(17, 62, 30)), S_ICE, 5)
        .add(G(t, P("M76 48H59Q52 48 52 55V73Z")), g("sky")).put("", hoop(73, 140, 28, 14))];
    },
    iq(){
      const head = "M100 12C152 12 179 42 177 79 176 103 160 112 148 128 138 144 122 153 100 153S62 144 52 128C40 112 24 103 23 79 21 42 48 12 100 12Z", brain = "M100 37C93 28 78 28 72 36 61 33 50 41 52 52 41 57 42 72 53 77 55 90 72 95 83 88 88 95 97 95 100 90 103 95 112 95 117 88 128 95 145 90 147 77 158 72 159 57 148 52 150 41 139 33 128 36 122 28 107 28 100 37Z";
      const fold = "M73 38Q83 43 79 53M54 55Q65 52 70 61M90 52Q79 60 88 70M56 75Q65 68 74 76M89 82Q86 77 80 80", t = "translate(65 130) scale(.7)";
      return [glow("i", 100, 74, 104, .85) + L("M28 24L18 13M172 24L182 13M11 58L-3 53M189 58L203 53", "#FFE9AD", 6, 'class="s-rush"'), pic().add(G(t, P(J)), g("hot"), G(t, U("j-hot") + N("1", 50, 82, 48, W)))
        .add(head, g("cob"), P("M100 22C143 22 167 45 166 77 165 89 159 97 149 100 119 109 81 109 51 100 41 97 35 89 34 77 33 45 57 22 100 22Z", W, O(.22)) + G("", E(100, 63, 62, 42, W, O(.42)), 'class="s-pulse"'))
        .add(brain, g("brn"), L("M100 40V87", "#A63C9E", 4.5) + G("", L(fold, "#A63C9E", 4)) + G("", L(fold, "#A63C9E", 4), FLIP) + L("M58 49Q61 41 69 41M108 36Q113 32 119 36", W, 4, O(.9)))
        .on(L("M32 66C33 45 46 31 65 24", W, 6, O(.9)) + C(76, 21, 3, W, O(.9)) + G("translate(102 127) scale(.84)", U("f-smug") + L("M4 -18Q15 -27 27 -19", NAVY, 5))).put("translate(97 28.5) rotate(-8) scale(.56)", HATS.cap("gold"))];
    },
    tiers(){
      const bar = (x, y, w, a, f, side, c, s, men = "") => { const q = at(x, y, a), l = -w / 2, n = men ? men.split(" ") : []; return [G(q, R(l, -16, w, 29, 9)), g(f), G(q, L(n.length ? `M${l + 9} -4V-6Q${l + 9} -10 ${l + 13} -10` : `M${l + 8} -1V-5Q${l + 8} -10 ${l + 13} -10H${l + 21}`, W, 4, O(.9)) + T(s, n.length ? l + 25 : -2, n.length ? 11.5 : 12, n.length ? 34 : 31, c) + n.map((m, i) => G(at(l + 47 + i * 26, -11, 0, .24), P(J, "", LINE(15)) + U("j-" + m))).join("")), side, 5]; };
      let z = ""; for (let i = 0; i < 6; i++) z += `M${16 + i * 32} 196L${27 + i * 32} 173H${42 + i * 32}L${31 + i * 32} 196Z`;
      return [glow("y", 84, 60, 92, .55) + L("M177 88V108M160 80V100M192 104V118", ICE, 6, 'class="s-rush"'), pic().add(R(4, 173, 192, 23, 7), g("red"), P(z, NAVY) + L("M12 178H188", W, 3, O(.35)), "#7E0F06", 3)
        .add(...bar(80, 151, 136, -2, "cob", S_COB, W, "C", "ice hot vio")).add(...bar(93, 112, 112, 3, "sky", S_SKY, W, "B", "nav gold")).add(...bar(75, 73, 92, -3, "ice", S_ICE, "#2437C9", "A", "cob")).add(...bar(90, 36, 74, 6, "gold", S_GOLD, NAVY, "S"))
        .put("translate(93 12.3) rotate(6) scale(.43)", crown()).add(...bar(170, 146, 52, 34, "nav", S_NAV, "#FF8D78", "F"))];
    },
    wheel(){
      const p = (a, q) => (100 + q * Math.sin(a * Math.PI / 180)).toFixed(1) + " " + (97 - q * Math.cos(a * Math.PI / 180)).toFixed(1), cut = (a, b, f) => P(`M100 97L${p(a, 66)}A66 66 0 0 1 ${p(b, 66)}Z`, f, LINE(5));
      let bulbs = ""; for (let i = 0; i < 13; i++){ const [x, y] = p(26 + i * 25.67, 76).split(" "); bulbs += C(x, y, 6.2, i % 2 ? W : "#FFF3BF", LINE(3)); }
      return [glow("y", 100, 98, 104, .7), pic().add("M70 160H130L147 190Q149 195 143 195H57Q51 195 53 190Z", g("nav"), L("M66 188H92", W, 3.5, O(.5)), S_NAV, 3).add(C(100, 97, 85), g("gold"), C(100, 97, 68, NAVY) + cut(44, 113, g("hot")) + cut(113, 180, g("ice")) + cut(180, 247, g("vio")) + cut(247, 316, g("grn")) + cut(-44, 44, g("cob")) + P(star(151, 85, 11), W, "", 0) + P(star(49, 85, 11), W) + G("translate(100 60) scale(.73)", U("f-panic")) + L("M20 84A81 81 0 0 1 60 27", W, 4.5, O(.9)) + G("", bulbs, 'class="s-pulse"'), S_GOLD, 5)
        .add(C(100, 98, 10), g("ice"), C(100, 98, 3.6, COB)).add("M83 1H117Q125 1 121 8L104 35Q100 41 96 35L79 8Q75 1 83 1Z", g("red"), L("M87 8H102", W, 4, O(.85)), "#7E0F06", 3)];
    },
    squares(){
      const t = "rotate(-9 100 108)", box = (i, j) => R(47 + i * 29, 63 + j * 29, 26, 26, 6, (i + j) % 2 ? "#3C57F3" : "#A9BAFF") + L(`M${52 + i * 29} ${72 + j * 29}V${70 + j * 29}Q${52 + i * 29} ${68 + j * 29} ${54 + i * 29} ${68 + j * 29}H${59 + i * 29}`, W, 2.5, O(.8));
      let all = ""; for (let i = 0; i < 16; i++) all += box(i % 4, i / 4 | 0);
      const f = "translate(120 126) rotate(-9) scale(.5)", q = "translate(155 42) rotate(-32) scale(1.02)";
      return [glow("y", 118, 130, 90, .7), pic().add(G(t, R(16, 32, 152, 152, 17)), g("ice"), G(t, R(47, 38, 113, 20, 6, g("hot")) + R(22, 63, 20, 113, 6, g("teal")) + ["7", "0", "3", "4"].map((n, i) => N(n, 60 + i * 29, 54.5, 18, W) + N(n, 32, 82.5 + i * 29, 18, W)).join("") + all), S_ICE, 6)
        .add(G(f, P(FL)), g("hot"), G(f, P(FL, "#FFD36B", 'transform="translate(1 6) scale(.78)"'))).add(G(at(121, 143, -9), R(-20, -19, 40, 38, 9)), g("gold"), G(at(121, 143, -9), P(star(0, 1, 13.5), "#9A5503", 'transform="translate(0 2)"') + P(star(0, 0, 13.5), W) + L("M-14 -8V-10Q-14 -13 -11 -13H-5", W, 3.5, O(.9))), S_GOLD, 4)
        .put("", hoops() ? pic().add(C(160, 42, 31), g("hot"), HOOP(160, 42, 31), "#A93A06", 4) : pic().add(G(q, P(FOOT)), g("bronze"), G(q, P(STRIPE, W) + L("M-13 -3H13M-8 -8V2M0 -8V2M8 -8V2", W, 3.2) + L("M-24 -13Q-13 -18 0 -18", W, 3.5, O(.75))), S_BRZ, 4))];
    },
    bingo(){
      const t = "rotate(-7 90 100)", n = [4, 18, 31, 52, 66, 9, 22, 38, 47, 71, 0, 0, 0, 0, 0, 12, 27, 40, 58, 63, 2, 20, 35, 49, 75], d = at(160, 150, -40);
      const ink = (x, y) => C(x, y, 11.6, "#6A3FEE") + L(`M${x - 7} ${y - 2}A7.4 7.4 0 0 1 ${x - 1} ${y - 7.2}`, "#D3C2FF", 3);
      const cells = n.map((s, i) => { const x = 34.5 + i % 5 * 23.5, y = 73 + (i / 5 | 0) * 23.2; return R(x - 10.5, y - 10.4, 21, 20.8, 4, "#C9D5FF") + ([0, 4, 8, 16, 22].includes(i) ? ink(x, y) : s ? N(s, x, y + 5.7, 16, COB) : ""); }).join(""), row = [0, 1, 2, 3, 4].map(i => ink(34.5 + i * 23.5, 119.4)).join("");
      return [glow("b"), pic().add(G(t, R(16, 14, 132, 172, 14)), g("ice"), G(t, P("M30 14H134Q148 14 148 28V56H16V28Q16 14 30 14Z", g("cob")) + T("BINGO", 80, 48, 39, W) + L("M23 32V29Q23 21 31 21H44", W, 4, O(.85)) + cells + R(16, 105.5, 132, 28, 0, "#FFD25E", O(.6)) + row + L("M23 121L141 117.5", NAVY, 9) + L("M23 121L141 117.5", "#FFD25E", 4.6)), S_ICE, 6)
        .add(G(d, `<path d="M-12 -26V-34Q-12 -48 0 -48T12 -34V-26Z"/>`), "#5A35D8", G(d, L("M-5 -38Q-4 -42 1 -42", "#C9B6FF", 3.5))).add(G(d, R(-15, -30, 30, 13, 5)), g("ice")).add(G(d, R(-20, -18, 40, 62, 11)), g("vio"), G(d, R(-20, 2, 40, 24, 0, W, O(.92)) + P(star(0, 14, 9), "#5A35D8") + L("M-12 -4V-8Q-12 -11 -9 -11H-3", W, 4, O(.9))), "#3C1FA3", 4)];
    },
    playoffs(){
      const l = "M14 22H40V74H14M40 48H70", sl = y => R(1, y - 10, 27, 20, 7) + R(172, y - 10, 27, 20, 7), sh = y => L(`M6 ${y - 4}H15M179 ${y - 4}H188`, W, 3.5, O(.8));
      return [glow("y", 100, 60, 96, .7), pic().rope(l, ICE, 8).put(TURN, pic().rope(l, ICE, 8)).add(sl(22), g("gold"), sh(22)).add(sl(74), g("sky"), sh(74))
        .put("translate(100 58) scale(.8)", cup()).add(P(star(100, 153, 35, .56, 9)), "#FFE08A").put(...(hoops() ? ["", HB(52, 152, 34)] : ["translate(48 151) rotate(8) scale(.86)", helm("hot")])).put(...(hoops() ? ["", pic().add(C(148, 152, 34), g("teal"), HOOP(148, 152, 34), S_COB, 4)] : ["translate(152 151) rotate(-8) scale(-.86 .86)", helm("teal")]))];
    },
    parlay(){      /* the long ticket, ripped right where somebody sold */
      const up = "M-60 -92H60V15L46 2 31 17 15 1 -2 17 -18 2 -35 17 -60 3Z", lo = "M-60 8L-35 22 -18 7 -2 22 15 6 31 22 46 7 60 20V69L50 59 40 69 30 59 20 69 10 59 0 69 -10 59 -20 69 -30 59 -40 69 -50 59 -60 69Z", a = at(88, 100, -9), b = at(112, 115, 8);
      const row = (y, j, ok) => G(at(-54, y - 14.500, 0, .295), P(J, "", LINE(13)) + U("j-" + j)) + R(-13, y - 8, 35, 8.500, 4, "#1B2A8F") + R(-13, y + 6, 23, 6, 3, "#9FB1FA") + C(42, y, 14, g(ok ? "grn" : "red")) + (ok ? ck(42, y, .72, 5.600, W, "") : L(`M36.500 ${y - 5.500}L47.500 ${y + 5.500}M47.500 ${y - 5.500}L36.500 ${y + 5.500}`, W, 5.600));
      return [glow("r") + L("M170 62L185 55M174 82H191M20 134L6 141M24 154L11 164", "#FFB3A8", 6, 'class="s-rush"'), pic().add(G(b, P(lo)), g("ice"), G(b, row(39, "hot", 0)), S_ICE, 4)
        .add(G(a, P(up)), g("ice"), G(a, P("M-60 -92H60V-62H-60Z", g("cob")) + T("+900", -2, -67, 28, W) + row(-44, "cob", 1) + row(-12, "sky", 1)), S_ICE, 4)];
    },
    bracket(){      /* the sheet for the fridge: the tree is filled out, the cup sits where the lines meet, the pencil is still on it */
      const t = at(92, 100, -7), side = "M-66 -34H-46V-6H-66M-46 -20H-30M-66 18H-46V46H-66M-46 32H-30M-30 -20V32M-30 6H-18", both = (c, w) => L(side, c, w) + `<g transform="scale(-1 1)">${L(side, c, w)}</g>`, p = at(161, 141, 38, 1.12);
      return [glow("y", 100, 100, 100, .7) + L("M22 26L12 14M44 12L41 -1M178 34L189 25", ICE, 6, 'class="s-rush"'), pic().add(G(t, R(-82, -70, 164, 138, 15)), g("ice"), G(t, P("M-82 -46V-55Q-82 -70 -67 -70H67Q82 -70 82 -55V-46Z", g("cob")) + L("M-68 -62H-30", W, 4, O(.7)) + both(COB, 7)), S_ICE, 6)
        .put(at(92, 100, -7, .74), cup()).add(G(t, R(-26, -82, 52, 22, 8)), g("gold"), G(t, L("M-16 -76H8", W, 4, O(.75))), S_GOLD, 3)
        .add(G(p, P("M-11 -58Q-11 -66 -3 -66H3Q11 -66 11 -58V28L0 54 -11 28Z")), g("hot"), G(p, P("M-11 -45V-58Q-11 -66 -3 -66H3Q11 -66 11 -58V-45Z", g("red")) + R(-11, -47, 22, 8, 0, "#DCE5FF") + L("M-4.500 -34V24", W, 4, O(.6)) + P("M-11 28H11L0 54Z", g("sand")) + P("M-4.600 43H4.600L0 54Z", NAVY)), "#A93A06", 3)];
    },
    party(){      /* midnight in a living room: the football comes down its pole, and somebody on the couch wears the hat already */
      const b = at(140, 48, -10, 1.18), low = "#3A1FA6", arm = x => [R(x, 116, 37, 66, 16), "#9B7BFF", L(`M${x + 10} 129Q${x + 12} 122 ${x + 20} 122`, W, 5, O(.6)), low, 6];
      return [glow("y", 118, 66, 100, .9) + L("M30 58L15 53M38 38L27 26M58 26L54 11", "#FFD25E", 7) + L("M190 88L198 92M181 14L191 6", "#5FD4FF", 7), pic().add(R(133, 2, 14, 118, 7), g("ice"), "", S_ICE, 0).put("", hoops() ? HB(140, 46, 34) : pic().add(G(b, P(FOOT)), "#C26A35", G(b, P(STRIPE, W) + L("M-13 0H13M-8 -6V6M0 -6V6M8 -6V6", W, 4.500)), "#7A3916", 6))
        .add("M38 104H162Q184 104 184 126V166H16V126Q16 104 38 104Z", "#7C5CFF", L("M124 114H160", W, 5, O(.45)), low, 4).put("", buddy(80, 104, 47, "happy", "sky", "party", "hot")).add(R(26, 143, 148, 33, 11), "#9B7BFF", L("M42 151H112", W, 4, O(.45)), low, 8).add(...arm(2)).add(...arm(161))];
    },
    perfect(){      /* the machine that deals legends. Its two windows are the eyes, the tray grins, the knob of the lever is the ball, and the man pops out like toast with the crown already on */
      const nba = hoops(), t = at(82, 134, -4), bulbs = [-46, -27.500, -9, 9, 27.500, 46].map((x, i) => C(x, i % 5 ? -42.500 : -38, 5.400, i % 2 ? W : "#FFF3BF", LINE(3))).join("");
      const eye = (x, w, s, f, c, sh) => R(x - 6.500, -30, w + 13, 66, 12, g("gold"), LINE(4)) + R(x, -23.500, w, 53, 6, f, LINE(3)) + P(`M${x + 1.500} -22H${x + w - 1.500}V-13H${x + 1.500}ZM${x + 1.500} 28H${x + w - 1.500}V20H${x + 1.500}Z`, sh, O(.55)) + N(s, x + w / 2, nba ? 22.500 : 23.500, nba ? 56 : 59, c);
      const q = at(82, 66, -3, .84) + " translate(-50 -48)", man = nba ? vest(82, 64, .86, "ice", "1", COB, COB) : pic().add(G(q, P(J)), NAVY, G(q, U("j-ice") + N("1", 50, 78, 50, COB)));
      return [glow("y", 92, 80, 104, .85) + L("M30 38L17 30M26 58L11 55M134 30L145 19", "#FFE9AD", 6, 'class="s-rush"'), pic().put("", man).put("translate(82 27) rotate(-7) scale(.6)", crown())
        .rope("M140 146H160Q174 146 174 132V88", "#FFC641", 9).put("", nba ? hoop(174, 78, 19, 14) : pic().add(G(at(174, 73, -72, .58), P(FOOT)), g("bronze"), G(at(174, 73, -72, .58), P(STRIPE, W) + L("M-13 -3H13M-8 -8V2M0 -8V2M8 -8V2", W, 3.600)), S_BRZ, 3))
        .add(G(t, P("M-64 -28Q-64 -54 -40 -54H40Q64 -54 64 -28V48Q64 58 54 58H-54Q-64 58 -64 48Z")), g("red"), G(t, P("M-64 -28Q-64 -54 -40 -54H40Q64 -54 64 -28Z", g("gold")) + L("M-64 -28H64", NAVY, 4) + eye(-54.500, 58, nba ? "82" : "17", W, NAVY, "#B6C5FF") + eye(20.500, 34, "0", "#16237F", "#FFD25E", "#0B154C") + G("", bulbs, 'class="s-pulse"') + P("M-24 41H24Q23 53 0 53T-24 41Z", NAVY, LINE(3)) + P("M-20 42H20L18.500 46.500H-18.500Z", W)), "#7E0F06", 5)];
    },
    blind(){      /* he gives out first place with his eyes shut, and the man who gets it has not even turned up. The card is on the left: a page puts its "New" on the right corner */
      const c = at(50, 52, -10), b = at(114, 117, -5, 1.38), m = at(48, 149, -7, .74), nba = hoops(), q = m + " translate(-50 -48)", h = at(45, 103, -14, 1.1) + " scale(-1 1)";
      return [glow("i", 100, 96, 104, .65), pic().rope("M80 128Q46 126 48 98", "#4A65F6", 13).put(b + " scale(-1 1)", pic().add("M-36 -11C-44 -23 -53 -26 -63 -22L-56 -13 -62 -4C-52 -7 -45 -5 -37 -1Z", g("hot"), L("M-43 -11Q-48 -15 -53 -15", "#A93A06", 3)).add("M-37 -7C-49 -2 -55 7 -56 20L-47 15 -41 24C-39 13 -36 6 -31 1Z", g("hot"), L("M-42 1Q-46 6 -47 10", "#A93A06", 3))).put("", tok(114, 117, 55, "cob", "blind", -5))
        .put(b, pic().add("M-35 -21Q0 -28 35 -21L40 -4 39.500 1Q0 7 -39.500 1L-40 -4Z", g("hot"), L("M-20 -17Q0 -20 22 -17", W, 4.500, O(.8)) + L("M34 -3Q12 1 -10 -1M30 -10Q24 -12 16 -12", "#A93A06", 3)))
        .put("", nba ? vest(48, 149, .74, "nav", "", W, SKY) : pic().add(G(q, P(J)), NAVY, G(q, U("j-nav")))).on(G(m, T("?", -2, 30, 60, "#FFD25E")))
        .add(G(c, R(-31, -43, 62, 80, 12)), g("gold"), G(c, R(-23, -35, 46, 64, 7, W) + T("1", -3, 16, 64, NAVY)), S_GOLD, 5).add(G(h, P(HAND)), W, G(h, L("M-5 7Q0 3 5 8", MIST, 3)))];
    },
    call(){
      const t = at(94, 121, -8), b = "translate(130 58) rotate(-28) scale(1.18)", fl = "translate(47 41) rotate(-12) scale(1.08)", fing = [0, 1, 2, 3].map(i => R(28, -22 + i * 17, 24, 15, 7.5)).join("");
      return [glow("g", 100, 100, 100, .75) + L("M100 19L97 5M121 16L125 2", ICE, 6, 'class="s-rush"'), pic().add("M56 192C57 178 48 168 47 150L141 146C146 162 139 176 138 192Z", W).add(G(t, R(-39, -63, 78, 120, 15)), g("nav"), G(t, R(-32, -54, 64, 98, 8, g(hoops() ? "sand" : "grn")) + L("M-32 -28H32M-32 -4H32M-32 20H32", W, 3, O(.65)) + L("M-32 -37V-46Q-32 -54 -24 -54H-8", W, 4, O(.6)) + R(-10, 48, 20, 4, 2, SKY)), S_NAV, 4)
        .add(G(t, fing), W, G(t, L("M34 -7H48M34 10H48M34 27H48", MIST, 2.5))).add(G(t, P("M-52 66C-58 42 -56 22 -44 10 -36 4 -26 8 -28 18 -30 26 -36 32 -34 44L-28 66Z")), W, G(t, L("M-42 18Q-36 14 -34 18", MIST, 3)))
        .add(G("rotate(-4 98 190)", R(48, 177, 98, 17, 7)), g("cob"), G("rotate(-4 98 190)", R(48, 181, 98, 4.5, 0, ICE)), S_COB, 2)
        .add(G(fl, P("M-37 -15C-24 -27 -12 -11 3 -19 15 -25 27 -24 38 -17L35 20C24 14 13 14 2 20 -12 27 -24 14 -40 23Z")), g("gold"), G(fl, P("M-10 -14.5C-2 -14 6 -22 16 -22L12 16C4 17 -2 22 -12 21Z", "#E98F0C", O(.35)) + T(hoops() ? "FOUL" : "FLAG", -3, 10, 27, NAVY, 'textLength="56" lengthAdjust="spacingAndGlyphs" transform="rotate(-3)"') + L("M-31 -13Q-26 -17 -20 -16", W, 4, O(.9))), S_GOLD, 3).add(G(fl, C(-37, 26, 8)), g("nav"), G(fl, C(-39.5, 23, 2.4, W, O(.9))))
        .put("", hoops() ? pic().add(C(134, 58, 40), g("hot"), HOOP(134, 58, 40), "#A93A06", 4) : pic().add(G(b, P(FOOT)), g("bronze"), G(b, P(STRIPE, W) + L("M-24 -13Q-13 -18 0 -18", W, 3.5, O(.75))), S_BRZ, 4)).on(num("?", 128, 83, 66, 11))];
    },
    rundown(){
      const s = "translate(100 108) scale(1.27) translate(-50 -48)";
      return [glow("o", 100, 116, 100, .7), pic().add(R(16, 4, 50, 13, 6.5) + R(75, 4, 50, 13, 6.5), W).add(R(134, 4, 50, 13, 6.5), "#6C86FF", R(134, 4, 24, 13, 6.5, W)).add(C(100, 116, 78), g("ring"), C(100, 116, 59, NAVY) + C(100, 116, 55, g("cob")))
        .add(P(star(100, 126, 63, .76, 14, 90)), "#FFE08A").add(G(s, P(J)), g("ice"), G(s, U("j-ice") + N("23", 50, 80, 46, "#2437C9"))).add(C(156, 162, 28), g("hot"), P("M148 148Q148 144 152 146L171 158.5Q174 161 171 164L152 177Q148 179 148 175Z", W) + L("M137 154A21 21 0 0 1 148 143", W, 4, O(.8)), "#B43A05", 4)];
    },
    recap(){      /* the late show about your group. The anchor has a moustache, the cards and no mercy */
      const t = "translate(4 1) scale(.8)";
      return [glow("y", 100, 92, 104, .85), pic().add("M12 184C12 156 34 137 70 126H130C166 137 188 156 188 184Z", g("gold"), P("M72 125L100 176 128 125Z", W) + P("M91 134H109L105 146 112 186H88L95 146Z", "#F2402C") + L("M72 125L52 158 72 162M128 125L148 158 128 162", NAVY, 5) + L("M25 164Q32 146 54 139", "#FFF8DC", 6)).put("", tok(100, 69, 48, "cob", "smug"))
        .add(G(t, P("M60 84C46 32 82 4 122 6 164 4 194 36 180 84 176 68 166 56 152 52 134 64 102 64 82 48 74 58 64 68 60 84Z")), "#6B3A1E", G(t, L("M84 30Q100 16 126 18", "#E2A878", 9))).add(G(t, P("M120 95C110 83 90 84 80 102 96 100 106 109 120 103 134 109 144 100 160 102 150 84 130 83 120 95Z")), "#4A2412")
        .add(R(5, 153, 190, 35, 11), g("red"), L("M18 163H40", W, 4.5, O(.7)) + C(58, 171, 7, W) + T("LIVE", 110, 183, 33, W), "#7E0F06", 6)];
    },
    group(){
      const top = (x, y, z, c, n, col = W) => { const t = at(x, y, 0, z) + " translate(-50 -48)"; return [G(t, P(J)), NAVY, G(t, U("j-" + c) + N(n, 50, 82, 46, col))]; }, h = (x, y, a) => [G(at(x, y, a), R(-15, -7, 8, 15, 4) + R(-4, -9, 8, 18, 4) + R(7, -7, 8, 15, 4)), W];
      const f = at(165, 46, 7, 1.03), foam = "M-15 4V-32Q-15 -44 -3 -44T9 -32V-9H20Q31 -9 31 2V18Q31 36 13 36H2Q-9 36 -15 28L-31 13Q-38 5 -31 -1T-18 1Z";
      return [glow("i", 100, 104, 104, .55), pic().add("M20 6H76Q92 6 92 21V36Q92 51 76 51H48L31 65 31 51H20Q4 51 4 36V21Q4 6 20 6Z", g("ice"), T("LOL", 47, 40, 33, COB) + L("M12 23Q12 14 21 14", W, 4), S_ICE, 3)
        .rope("M166 150Q196 128 176 80", SKY, 11).add(G(f, P(foam)), g("hot"), G(f, T("#1", 7, 27, 27, W) + L("M-7 -14V-31", W, 4, O(.85)) + L("M16.5 -8V-1M24 -7V0", "#B43A05", 3)), "#B43A05", 4)
        .add(...top(37, 164, .72, "vio", "7")).add(...top(153, 164, .72, "gold", "3", NAVY)).put("", buddy(37, 116, 28, "smug", "ice", "beanie", "cob")).put("", buddy(153, 118, 27, "happy", "sky", "back", "hot"))
        .add(...top(95, 160, .86, "ice", "1", "#2437C9")).put("", buddy(95, 100, 35, "happy", "cob", "hawk", "hot")).add(...h(17, 149, -24)).add(...h(64, 146, -22)).add(...h(127, 146, 22))];
    },
    tv(){
      const pal = "M0 0C8 -16 26 -22 44 -10 38 -10 34 -8 32 -4 26 -8 20 -6 16 0 10 -4 4 -2 0 0Z", leaf = (a, m = 1) => G(`translate(96 86) rotate(${a}) scale(${.82 * m} .82)`, P(pal, g("grn"), LINE(3.6)));
      return [glow("i", 86, 104, 100, .6), pic().wire("M92 48L58 10M108 48L146 8", ICE, 6).add(C(57, 9, 7) + C(147, 7, 7), g("red")).add("M52 158H70L56 194H44ZM148 158H130L144 194H156Z", g("lea")).add(R(10, 44, 180, 122, 24), g("lea"), L("M20 74V68Q20 54 34 54H62", "#FFE9D2", 5, O(.9)) + L("M24 156H176", S_LEA, 3, O(.5)), S_LEA, 6)
        .add("M38 58H126Q142 58 142 76V134Q142 152 126 152H38Q22 152 22 134V76Q22 58 38 58Z", g("ice"), R(30, 66, 104, 78, 15, "#0E1A66") + C(52, 84, 9, W) + C(56, 81, 8, "#0E1A66") + P(spark(74, 78, 4.5) + spark(122, 78, 4) + spark(40, 104, 3.5), MIST) + P("M30 120H134V130Q134 144 119 144H45Q30 144 30 130Z", g("cob")) + P("M46 132C50 118 66 114 84 114S116 118 120 132Q104 138 83 138T46 132Z", g("sand"), LINE(3.6)) + P("M91 120C90 108 92 96 95 86L101 88C98 98 98 108 99 120Z", g("bronze"), LINE(3.4)) + leaf(-34) + leaf(8) + leaf(-30, -1) + leaf(10, -1) + L("M36 137Q41 134 46 137M112 139Q117 136 122 139", W, 2.5, O(.7)))
        .put("", tok(66, 114, 15, "cob", "sad")).on(P("M34 92V80Q34 70 44 70H78L42 134Q34 132 34 124Z", W, O(.13))).add(C(166, 80, 14), g("gold"), L("M166 80L172 71", NAVY, 4.5)).add(C(166, 114, 11), g("silver"), L("M166 114L160 108", NAVY, 4)).on(L("M156 136H176M156 145H176", S_LEA, 4))];
    },
    rivals(){      /* two crests run into each other. Both of them say the other one started it */
      const sh = "M0 -53Q22 -41 47 -42V-2C47 28 26 46 0 55C-26 46 -47 28 -47 -2V-42Q-22 -41 0 -53Z", one = (x, y, r, m, f, rim, side) => { const t = at(x, y, r, 1.16); return [G(t, P(sh)), g(f), G(t, P("M0 -43Q19 -33 38 -33V-2C38 22 21 37 0 45C-21 37 -38 22 -38 -2V-33Q-19 -33 0 -43Z", "none", `stroke="${rim}" stroke-width="4" opacity=".9"`) + L("M-39 -8V-35", W, 5, O(.85)) + G(`translate(0 1) scale(${m * .84} .84)`, U("f-mad"))), side, 6]; };
      return [glow("r", 40, 110, 86, .7) + glow("i", 160, 110, 86, .65) + L("M8 48L-4 40M0 76H-10M192 48L204 40M200 76H210", ICE, 6, 'class="s-rush"'), pic().add(...one(50, 120, 13, 1, "red", "#FFC2B8", "#8E1408")).add(...one(150, 120, -13, -1, "cob", SKY, S_COB)).add(P(star(100, 64, 44, .55, 11)), g("gold"), P(star(100, 64, 26, .55, 11, -74), W)).add(P(spark(58, 20, 15)), "#FFE08A").add(P(spark(146, 16, 17)), W).add(P(spark(100, 3, 9)), "#FFE08A")];
    },
    wars(){      /* the wall of the houses: one chain has snapped, the crest hangs by the other one, and the water is already waiting */
      const sh = "M0 -53Q22 -41 47 -42V-2C47 28 26 46 0 55C-26 46 -47 28 -47 -2V-42Q-22 -41 0 -53Z", t = at(104, 106, 18, 1.2), ring = (x, y, r) => [G(at(x, y, r), E(0, 0, 9.5, 14)), g("silver"), G(at(x, y, r), E(0, 0, 3.6, 7.6, "#141E5C")), S_SIL, 3], b = (x, y, w) => R(x, y, w, 40, 10);
      return [glow("o", 100, 92, 106, .8), pic().add(b(4, 12, 58) + b(68, 12, 66) + b(140, 12, 56) + b(-4, 58, 44) + b(46, 58, 108) + b(160, 58, 44) + b(4, 104, 52) + b(62, 104, 78) + b(146, 104, 50), g("cob"), L("M14 22H40M150 22H176M4 68H20M170 68H190M14 114H30", W, 4, O(.45)), S_NAV, 5).add(C(88, 12, 9), g("nav")).add(...ring(86, 24, 8)).add(...ring(79, 44, 24)).add(...ring(181, 34, 62)).on(L("M158 40L164 26M168 58L184 62M146 52L142 38", "#FFE08A", 6))
        .add(G(t, P(sh)), g("gold"), G(t, P("M0 -43Q19 -33 38 -33V-2C38 22 21 37 0 45C-21 37 -38 22 -38 -2V-33Q-19 -33 0 -43Z", g("red")) + L("M-42 -8V-36", W, 4, O(.8)) + G("translate(0 1) scale(.84)", U("f-panic"))), S_GOLD, 6)
        .add("M-6 170Q12 150 32 166T72 164T112 166T152 164T206 162V186Q206 198 192 198H8Q-6 198 -6 186Z", g("sky"), L("M10 182H44M92 184H132M160 180H186", W, 4.5, O(.7)), S_COB, 3)];
    },
    duel(){
      const top = (x, c) => { const t = at(x, 157, 0, .78) + " translate(-50 -48)"; return [G(t, P(J)), NAVY, G(t, U("j-" + c) + N("1", 50, 82, 50, W))]; }, man = (c, f) => pic().put("", tok(58, 84, 43, c, "mad", 5)).put("translate(58 84) rotate(5) scale(-1.075 1.075)", HATS.band(f));
      return [glow("r", 40, 100, 84, .75) + glow("i", 156, 100, 84, .6) + L("M84 14L78 1M66 22L55 10M116 14L122 1M134 22L145 10", "#FFE9AD", 6, 'class="s-rush"'), pic().add(...top(50, "red")).add(...top(150, "cob")).put("", man("red", "ice")).put(TURN, man("cob", "ice"))
        .add(P(star(101, 121, 29, .6, 10)), "#FFE08A").add("M105 3L83 97H98L88 193 120 84H104L119 3Z", g("gold"), L("M106 13L91 87", W, 4.5, O(.95)))];
    },
    draft(){
      const t = at(100, 47, -4), h = (x, y, a, m = 1) => at(x, y, a) + ` scale(${m * 1.15} 1.15)`, palm = L("M-5 7Q0 3 5 8", MIST, 3), arm = "M72 158Q30 146 39 96";
      return [glow("y", 100, 56, 100, .85) + G("", bit(16, 34, 24, "#45E7A2") + bit(184, 26, -30, "#FF9A3C") + bit(8, 74, -40, ICE) + bit(192, 68, 35, "#FFD25E") + bit(18, 122, 40, "#FFD25E") + bit(184, 124, -25, "#45E7A2") + bit(30, 6, 60, SKY) + bit(172, 2, 20, SKY), 'class="s-pulse"'), pic().rope(arm, "#4A65F6", 13).put(TURN, pic().rope(arm, "#4A65F6", 13)).put("", tok(100, 123, 34, "cob", "happy"))
        .add(G(t, R(-57, -45, 114, 87, 13)), g("ice"), G(t, R(-49, -37, 98, 71, 8, g("cob")) + P("M-49 14L2 -37H30L-49 42Z", W, O(.16)) + G("translate(-37 -36.500) scale(.74)", P(J, "", LINE(10)) + U("j-hot")) + num("1", -1, 25, 44, 7, N)), S_ICE, 5)
        .add(G(h(40, 86, -20), P(HAND)) + G(h(160, 78, 20, -1), P(HAND)), W, G(h(40, 86, -20), palm) + G(h(160, 78, 20, -1), palm))
        .add("M56 166H144L136 197H64Z", g("nav"), P(star(100, 185, 10.5), g("gold"))).add(R(42, 154, 116, 15, 6), g("sky"), L("M51 159H80", W, 3.5, O(.8)), S_SKY, 3)];
    },
    kick(){
      const b = "translate(110 54) rotate(-38) scale(1.02)", s = "translate(84 160) rotate(-34) scale(1.72)";
      return [glow("y", 108, 62, 98, .65) + L("M2 40H21Q32 40 32 30T22 21M-3 60H31M4 80H22Q33 80 33 90T23 98", ICE, 6, 'class="s-rush"'), pic().add(R(46, 4, 14, 104, 7) + R(160, 4, 14, 104, 7) + R(46, 96, 128, 15, 7) + R(102, 104, 16, 88, 5), g("gold"), L("M52 12V88M166 12V88M66 101H150", "#FFFBE6", 4, O(.9)), S_GOLD, 4)
        .add(G(b, P(FOOT)), g("bronze"), G(b, P(STRIPE, W) + L("M-13 -3H13M-8 -8V2M0 -8V2M8 -8V2", W, 3.2) + L("M-24 -13Q-13 -18 0 -18", W, 3.5, O(.75))), S_BRZ, 4)
        .rope("M17 171L62 168", W, 27).on(L("M27 158V183M40 157V182", COB, 6, 'stroke-linecap="butt"')).add(G(s, P("M-14 -13H6C8 -5 14 -2 22 0 31 2 32 9 31 14H-15C-18 5 -17 -5 -14 -13Z")), g("hot"), G(s, P("M-16 6H30Q32 10 31 14H-15Q-17 10 -16 6Z", W) + L("M-5 -7L4 -9M0 -1L10 -4", W, 3.6)))];
    },
    threes(){
      const f = "translate(78 87) scale(.78)", t = at(158, 143, 4, 1.02), fin = (a, x, y) => G(`translate(${x} 4) rotate(${a}) translate(0 ${y})`, R(-7, -58, 14, 62, 7)), three = fin(-17, -11, 0) + fin(1, 1, -5) + fin(19, 13, 0), net = "M30 128Q80 156 130 128L112 186Q80 200 48 186Z";
      return [glow("o", 82, 74, 98, .9), pic().add(G(f, P(FL)) + P("M12 72Q5 81 12 88 19 81 12 72ZM140 26Q133 34 139 41 147 35 140 26Z"), g("hot"), G("", G(f, P(FL, "#FFD36B", 'transform="translate(0 4) scale(.8)"') + P(FL, "#FFF7D6", 'transform="translate(0 6) scale(.62)"')), 'class="s-lick"'))
        .add(E(80, 126, 53, 14), NAVY, E(80, 126, 53, 14, "#8A1207") + E(80, 131, 46, 11, "#4A0904")).put("", hoop(78, 97, 35, 14)).add(net, "#0E1A66", L("M44 144L63 164 80 150 97 164 116 144M47 166L63 191 80 166 97 191 113 166M38 146L47 166 63 164 80 166 97 164 113 166 122 146", W, 4.5))
        .add("M27 121C32 132 54 138 80 138S128 132 133 121Q138 124 135 131C127 143 104 149 80 149S33 143 25 131Q22 124 27 121Z", g("red"), L("M34 134Q48 141 66 143", "#FFC2B8", 3.5))
        .add(G(t, three + P("M-19 -6Q-19 -12 -10 -12H14Q22 -12 22 -4V14Q22 30 8 31H-6Q-19 30 -19 14Z") + R(-14, 26, 29, 17, 5)), W, G(t, R(-14, 31, 29, 12, 4, g("cob")) + P("M19 -2Q26 4 20 11 12 15 4 14 -4 18 -12 14 -15 6 -8 3 2 3 9 -3 15 -7 19 -2Z", W, LINE(4)))) ];
    },
    rewind(){      /* last night on a tape. The reels are his eyes, they look back, and some of the tape is out already */
      const t = at(99, 100, -7), eye = x => C(x, 13, 23, W, LINE(4)) + [15, 75, 135].map(a => L(`M${x - 17} 13H${x + 17}`, MIST, 4, `transform="rotate(${a} ${x} 13)"`)).join("") + C(x - 6, 13, 11, NAVY) + C(x - 10, 8.500, 3.600, W);
      return [glow("i", 100, 98, 104, .8) + L("M13 58L3 53M10 82H-1M188 122L198 127M190 98H201", ICE, 6, 'class="s-rush"'), pic().rope("M148 148C178 146 192 162 176 176 162 188 142 174 122 184 104 193 86 182 66 190", "#6B3E2A", 8)
        .add(G(t, R(-84, -60, 168, 118, 17)), g("cob"), G(t, R(-70, -51, 140, 34, 8, g("ice"), LINE(4)) + P("M-36 -46V-22L-60 -34ZM-10 -46V-22L-34 -34Z", "#F2402C", LINE(3)) + L("M8 -40H56M8 -28H40", COB, 6) + R(-68, -12, 136, 50, 24, NAVY) + eye(-36) + eye(36) + P("M-15 41H15Q12 54 0 54T-15 41Z", NAVY) + C(-73, 47, 4.500, NAVY) + C(73, 47, 4.500, NAVY)), S_COB, 7)];
    },
    reel(){      /* a film reel, and the play does not stay in it */
      const hole = [0, 1, 2, 3, 4].map(i => { const a = i * 1.257 - 1.1; return C((88 + 43 * Math.cos(a)).toFixed(1), (104 + 43 * Math.sin(a)).toFixed(1), 14.500, NAVY); }).join(""), f = at(146, 44, -34, .98);
      return [glow("i", 100, 98, 104, .8) + L("M96 12L104 -2M62 16L58 2", ICE, 6, 'class="s-rush"'), pic().add(P("M84 146H186Q196 146 196 156V184Q196 194 186 194H84Z"), g("ice"), [100, 122, 144, 166].map(x => R(x, 151, 12, 9, 2.500, NAVY) + R(x, 180, 12, 9, 2.500, NAVY)).join("") + R(98, 165, 90, 10, 3, "#F2402C"), S_ICE, 5).add(C(88, 104, 72), g("cob"), hole + C(88, 104, 21, g("ice"), LINE(4.500)) + P("M81 93V115L101 104Z", "#F2402C", LINE(2.500)) + L("M34 84A58 58 0 0 1 66 52", W, 6, O(.8)), S_COB, 7)
        .put("", hoops() ? HB(150, 44, 33) : pic().add(G(f, P(FOOT)), g("bronze"), G(f, P(STRIPE, W) + L("M-13 -3H13M-8 -8V2M0 -8V2M8 -8V2", W, 3.4) + L("M-24 -13Q-13 -18 0 -18", W, 3.5, O(.75))), S_BRZ, 5))];
    },
    watch(){      /* an old television, a player in it, and the ball does not stay inside */
      const f = at(158, 54, -34, 1.020);
      return [glow("i", 100, 100, 104, .8) + L("M182 14L194 0M192 40L206 36M160 6L163 -8", ICE, 6, 'class="s-rush"'), pic().wire("M74 46L46 8M96 46L114 6", ICE, 6).add(C(45, 8, 7.500) + C(115, 6, 7.500), g("red")).add("M38 164H60L50 196H34ZM136 164H114L124 196H140Z", g("ice"))
        .add(R(6, 42, 164, 132, 28), g("cob"), R(20, 56, 136, 104, 20, "#0E1A66", LINE(4)) + P("M22 130H154V142Q154 158 138 158H38Q22 158 22 142Z", g(hoops() ? "sand" : "grn")) + L("M52 131L44 157M124 131L132 157M88 131V157", W, 3.500, O(.8)) + (hoops() ? C(88, 104, 40, "#5C78FF", LINE(5)) + P("M50 90Q88 68 126 90V78Q88 56 50 78Z", g("hot"), LINE(4)) + L("M74 124Q90 136 106 122", NAVY, 5) : C(88, 104, 41, g("hot"), LINE(5)) + P("M80 64H96V82H80Z", W) + P("M57 106Q57 85 88 85T119 106Q119 134 88 134T57 106Z", "#5C78FF", LINE(4))) + C(75, 103, 10.500, W) + C(101, 103, 10.500, W) + C(79, 104, 4.800, NAVY) + C(105, 104, 4.800, NAVY) + (hoops() ? "" : L("M53 121H123M60 134H116M88 121V134", NAVY, 9) + L("M53 121H123M60 134H116M88 121V134", W, 4.500)) + L("M20 74V72Q20 56 36 56H60", W, 5, O(.6)), S_COB, 7)
        .put("", hoops() ? HB(160, 52, 32) : pic().add(G(f, P(FOOT)), g("bronze"), G(f, P(STRIPE, W) + L("M-13 -3H13M-8 -8V2M0 -8V2M8 -8V2", W, 3.4) + L("M-24 -13Q-13 -18 0 -18", W, 3.5, O(.75))), S_BRZ, 5))];
    },
    drill(){      /* the last two minutes in person: he has the ball and no time to talk */
      const f = at(152, 122, -30, .84), sh = (x, y, a) => at(x, y, a, 1.02), S = "M-14 -13H6C8 -5 14 -2 22 0 31 2 32 9 31 14H-15C-18 5 -17 -5 -14 -13Z", sole = P("M-16 6H30Q32 10 31 14H-15Q-17 10 -16 6Z", W) + L("M-5 -7L4 -9M0 -1L10 -4", W, 3.6);
      return [glow("y", 100, 92, 104, .9) + L("M4 62H25M-4 88H17M3 114H21", ICE, 6, 'class="s-rush"'), pic().rope("M76 144Q62 168 40 158", COB, 14).add(G(sh(30, 164, 74), P(S)), g("hot"), G(sh(30, 164, 74), sole)).rope("M118 148Q134 160 126 174", COB, 14).add(G(sh(131, 181, -4), P(S)), g("hot"), G(sh(131, 181, -4), sole)).rope("M46 104Q22 112 30 136", COB, 13).add(C(31, 138, 10), W)
        .add(R(86, 4, 28, 20, 7) + "", g("gold"), "", S_GOLD, 3).add(G(at(148, 34, 45), R(-9, -8, 18, 16, 5)), g("gold"), "", S_GOLD, 2).add(C(98, 88, 66), g("gold"), L("M44 72A58 58 0 0 1 80 34", "#FFFBE6", 6, O(.9)), S_GOLD, 6).on(C(98, 88, 52, g("ice"), LINE(5)) + P("M98 88V41A47 47 0 0 1 131 55Z", "#F2402C") + L("M98 39V47M98 129V137M49 88H57M139 88H147", NAVY, 5) + G(at(98, 94, 0, 1.02), U("f-mad")))
        .add(G(f, P(FOOT)), g("bronze"), G(f, P(STRIPE, W) + L("M-13 -3H13M-8 -8V2M0 -8V2M8 -8V2", W, 3.4) + L("M-24 -13Q-13 -18 0 -18", W, 3.5, O(.75))), S_BRZ, 4).rope("M156 74Q192 84 180 118", COB, 13).add(C(176, 122, 11), W)];
    },
    rookie(){
      const t = at(98, 100, -7), ray = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `M0 -20L${(120 * Math.cos(i * .628)).toFixed(0)} ${(120 * Math.sin(i * .628) - 20).toFixed(0)}L${(120 * Math.cos(i * .628 + .3)).toFixed(0)} ${(120 * Math.sin(i * .628 + .3) - 20).toFixed(0)}Z`).join("");
      if (!made.rk){ made.rk = 1; put(`<clipPath id="s-rk">${R(-50, -73, 100, 146, 9)}</clipPath>`); }
      return [glow("y", 100, 90, 104, .8), pic().add(G(t, R(-60, -83, 120, 166, 17)), g("holo"), G(t, `<g clip-path="url(#s-rk)">` + R(-50, -73, 100, 146, 0, g("hot")) + P(ray, "#FFE08A", O(.55)) + G("translate(0 41) scale(1.02) translate(-50 -47)", P(J, "", LINE(8)) + U("j-ice")) + "</g>" + R(-50, -73, 100, 146, 9, "none", LINE(4.5))), "#7A5BD6", 5)
        .put(t + " translate(0 -23) scale(.86)", tok(0, 0, 40, "cob", "grin")).add(G(t, R(-55, 52, 110, 24, 8)), NAVY, G(t, T("ROOKIE", -1, 71.500, 22, "#FFD25E") + P("M14 -73H36L-20 50H-42Z", W, O(.2))))
        .add(G(t, P("M-60 -66Q-60 -83 -43 -83H-2L-60 -25Z")), g("gold"), G(t, P(star(-39, -62, 13), W) + L("M-50 -74Q-47 -77 -42 -77H-18", "#FFFBE6", 3.500))).add(P(spark(180, 28, 17)), W).add(P(spark(18, 170, 12)), W)];
    },
    trade(){
      const top = (x, y, a, c) => { const t = at(x, y, a, .86) + " translate(-50 -48)"; return [G(t, P(J)), NAVY, G(t, U("j-" + c) + N("1", 50, 82, 50, W))]; }, ar = "M88 22H126C158 22 170 40 170 62H188L154 98 120 62H138C138 54 134 50 124 50H88Z", back = "M112 178H74C42 178 30 160 30 138H12L46 102 80 138H62C62 146 66 150 76 150H112Z", p = "translate(102 100) rotate(-32) scale(1.18)";
      return [glow("b"), pic().add(ar, g("grn"), L("M94 29H126Q146 29 156 40", W, 5, O(.8)), S_GRN, 4).add(back, g("gold"), L("M23 132L45 109M37 145Q41 160 55 167M84 156H106", "#FFFBE6", 4.5, O(.9)), S_GOLD, 4)
        .add(...top(46, 52, -8, "hot")).add(...top(154, 148, 8, "vio"))
        .add(G(p, P("M-44 0C-46 -20 -26 -27 0 -27S46 -20 44 0L46 9Q47 16 40 16H19Q12 16 13 9L15 -3Q0 -8 -15 -3L-13 9Q-12 16 -19 16H-40Q-47 16 -46 9Z")), g("ice"), G(p, L("M-36 -6C-33 -15 -18 -19 -5 -19.500", W, 5) + P("M-45.500 6H-13.500L-13 9Q-12 16 -19 16H-40Q-47 16 -46 9ZM45.500 6H13.500L13 9Q12 16 19 16H40Q47 16 46 9Z", COB) + L("M-38 11H-37M-30 11H-29M-22 11H-21M22 11H23M30 11H31M38 11H39", W, 3.6)), S_ICE, 4)];
    },
    vote(){      /* one name, one cross. He can read it from where he is. The torch is still burning, but not for long */
      const t = at(80, 144, -7), f = "translate(156 62) rotate(8) scale(.56)", hand = (x, a, m) => at(x, 104, a, 1) + (m ? " scale(-1 1)" : ""), palm = L("M-5 6Q0 2 5 7", MIST, 3), bar = a => G(`${t} rotate(${a})`, R(-40, -7, 80, 14, 6));
      return [glow("o", 116, 80, 104, .95), pic().put("", tok(78, 66, 47, "cob", "panic", -7)).rope("M176 184L163 104", "#C98750", 13).add("M142 86L179 81 175 111 151 114Z", g("bronze"), L("M147 98L176 94", NAVY, 3.5, O(.5)), S_BRZ, 2).add(G(f, P(FL)), g("hot"), G(f, G("", P(FL, "#FFD36B", 'transform="translate(1 6) scale(.78)"') + P(FL, "#FFF7D6", 'transform="translate(2 14) scale(.54)"'), 'class="s-lick"')))
        .add(G(t, P("M-62 -44L-20 -48 18 -43 60 -47 63 -12 59 16 62 44 20 41 -18 45 -60 42 -57 12 -63 -14Z")), g("sand"), "", S_SAND, 5).add(bar(36) + bar(-36), g("red"), "", "#7E0F06", 3).add(G(hand(32, -20), P(HAND)) + G(hand(124, 16, 1), P(HAND)), W, G(hand(32, -20), palm) + G(hand(124, 16, 1), palm))];
    },
    awards(){      /* black tie, one cup. He has a speech in his pocket */
      return [glow("y", 96, 100, 104, .85), pic().put("", tok(82, 96, 52, "cob", "happy", -6)).put("translate(82 96) rotate(-6) scale(1.3)", HATS.party("vio")).add(P("M80 160L40 137Q32 160 40 183ZM80 160L120 137Q128 160 120 183Z"), g("red"), L("M48 149Q45 160 48 170", W, 5, O(.6)), "#7E0F06", 4).add(C(80, 160, 12), g("red"), L("M74 156Q76 152 80 152", W, 3.5, O(.8)))
        .put("translate(143 132) rotate(8) scale(.84)", cup()).add(P(spark(168, 56, 17) + spark(22, 46, 10)), W)];
    },
    bookie(){      /* the board says 22.5 minutes late. He has taken bets on worse */
      const t = at(122, 94, 3, 1.2);
      return [glow("b", 100, 100, 104, .9), pic().add(G(at(60, 44, -8), R(-54, -31, 108, 62, 14)), g("cob"), G(at(60, 44, -8), R(-45, -22, 90, 44, 8, "#050A26") + N("22.5", 0, 17, 47, "#FFC24A")), S_COB, 5).put("", tok(122, 100, 48, "cob", "smug", 3))
        .put(t, pic().add("M-38 -10C-40 -20 -37 -27 -34 -31 -14 -40 14 -40 34 -31 37 -27 40 -20 38 -10 14 -20 -14 -20 -38 -10Z", "#0B7A49").add("M-54 1C-49 -14 -43 -23 -33 -28 -12 -35 12 -35 33 -28 43 -23 49 -14 54 1 38 -8 19 -12 0 -12S-38 -8 -54 1Z", g("grn"), L("M-38 -13Q-26 -21 -8 -22", W, 5, O(.85))))
        .add(R(8, 148, 184, 34, 12), g("lea"), L("M20 157H128", W, 4, O(.45)), S_LEA, 6).put("", coin(42, 130, 23, -12)).add("M142 122H180V172L172 166 164 172 156 166 148 172 142 167Z", g("ice"), L("M151 134H171M151 145H165", COB, 5) + L("M151 156H170", "#F2402C", 5))];
    },
    sit(){      /* one stands on green, the other one had a trap door under him */
      const t = at(54, 70, -6, 1.04) + " translate(-50 -48)", d = "translate(190 118) rotate(-72)";
      return [glow("b", 100, 100, 104, .9) + L("M124 16V50M146 6V44M168 18V52", ICE, 6, 'class="s-rush"'), pic().add(G(d, R(-78, -10, 86, 20, 7)), g("red"), G(d, L("M-64 -7L-54 7M-42 -7L-32 7M-20 -7L-10 7", "#FFD2CA", 6)), "#7E0F06", 4).add(R(6, 126, 98, 54, 12), g("grn"), L("M17 136H88", W, 5, O(.6)) + L("M36 156L49 168 74 146", W, 10), S_GRN, 5)
        .add(G(t, P(J)), NAVY, G(t, U("j-hot") + N("1", 50, 82, 50, W))).put("", tok(147, 104, 39, "cob", "panic", 14))];
    },
    roast(){      /* wanted, for crimes against parlays */
      const t = "rotate(-6 100 100)", tear = "M32 22L52 17 74 22 98 16 122 21 146 16 168 22 171 52 167 84 172 116 167 148 171 182 146 178 122 184 98 179 74 184 52 179 31 183 35 150 30 116 34 84 29 52Z";
      return [glow("o", 100, 100, 104, .5), pic().add(G(t, P(tear)), g("sand"), G(t, L("M44 69H156M46 171H154", "#8A5530", 4) + T("WANTED", 99, 61, 37, "#5E2F12")), S_SAND, 5).put("", tok(99, 127, 35, "cob", "smug", -6)).put("translate(99 127) rotate(-6) scale(.875)", HATS.west("cob")).add(C(97, 17, 8), g("red"), C(94, 14, 2.600, W), "#7E0F06", 4)];
    },
    exile(){      /* a very big boot, and a friend on the way out */
      const m = at(134, 146, 24, .37), leg = "M-62 -250H62V-470H-62Z", boot = "M-78 -250L78 -250C84 -160 86 -80 92 -20 96 10 96 30 92 44H-222C-250 30 -252 -20 -222 -44 -190 -70 -140 -74 -108 -104 -86 -126 -80 -190 -78 -250Z", star = "M0 -30L8 -13 25 -19 17 -3 32 7 14 11 15 29 1 18 -13 30 -13 12 -31 9 -17 -3 -25 -19 -8 -13Z";
      return [glow("o", 100, 100, 104, .62) + L("M22 128L10 146M38 142L32 162M10 108L-4 116", ICE, 6, 'class="s-rush"'), pic().add(G(m, P(leg)), W, G(m, P("M-62 -300H62V-344H-62ZM-62 -388H62V-432H-62Z", "#F2402C")), "#8E1207", 5).add(G(m, P(boot)), g("hot"), G(m, P("M-222 -44C-250 -20 -250 30 -222 40H-146C-136 8 -146 -42 -172 -64 -196 -58 -210 -52 -222 -44Z", "#FFD25E") + P("M-236 30H98C106 48 106 68 98 80H40L34 66H-20L-26 80H-226C-246 72 -248 46 -236 30Z", "#26304F") + L("M-98 -108L-34 -84M-84 -156L-18 -134", W, 18)), "#7A2E08", 6).add(G(m, R(-94, -290, 188, 56, 24)), g("ice"), "", S_ICE, 4)
        .add(G(at(66, 114, 10, .92), P(star)), g("gold"), "", S_GOLD, 3).put("", tok(64, 69, 39, "cob", "panic", -20)).put("translate(54 61) rotate(-31) scale(.9)", HATS.west("cob")).on(P(spark(104, 40, 9) + spark(18, 26, 7) + spark(108, 92, 6), W, 'class="s-pulse"'))];
    },
    closet(){      /* the doors were open. He found the good hat */
      const z = at(99, 121, -3, 1.14), hang = x => L(`M${x} 34V40L${x - 10} 48H${x + 10}L${x} 40`, "#C9D5FF", 3.400);
      return [glow("y", 100, 100, 104, .6), pic().add(R(32, 12, 136, 172, 12), g("ink"), R(42, 22, 116, 152, 6, "#0A1450") + L("M44 33H156", "#EAF0FF", 5) + hang(62) + hang(138), "#060C33", 6).add("M34 14L8 28V180Q8 186 14 185L34 182Z", g("cob"), L("M15 40V96M15 112V168", W, 4, O(.45)) + C(27, 102, 4, "#FFD25E"), S_COB, 4).add("M166 14L192 28V180Q192 186 186 185L166 182Z", g("cob"), L("M185 40V96M185 112V168", W, 4, O(.45)) + C(173, 102, 4, "#FFD25E"), S_COB, 4)
        .put("", tok(99, 121, 45, "vio", "smug", -3)).add(G(z, P("M-40 -20H40L38 -12H34V-6C34 5 27 12 18 12S3 5 2 -9H-2C-3 5 -9 12 -18 12S-34 5 -34 -6V-12H-38Z")), "#141D5C", G(z, P("M-30 -14H-19L-28 0Q-30 -3 -30 -8ZM7 -14H18L9 0Q7 -3 7 -8Z", "#8FA3FF", O(.85)) + L("M-11 -12L-16 -2M26 -12L21 -2", W, 3.600, O(.9)))).put(at(99, 121, -3, 1.22), HATS.west("gold")).on(P(spark(56, 66, 9) + spark(152, 74, 7) + spark(148, 148, 6), W, 'class="s-pulse"'))];
    },
    map(){      /* the country at night on a folded map, and the team is in the air already */
      const t = at(98, 122, -4), f = at(150, 42, 34, 1.950), lamp = [[-52, -14], [-48, 2], [-28, -18], [-22, 4], [-6, 12], [4, -12], [20, -4], [30, 6], [44, -10], [48, 22], [38, -4]].map(([x, y], i) => C(x, y, i % 3 ? 2.600 : 3.800, "#FFE08A")).join("");
      return [glow("i", 100, 100, 104, .75), pic().add(G(t, P("M-88 -46L-30 -60 30 -46 88 -60V44L30 58 -30 44 -88 58Z")), g("ice"), G(t, P("M-79 -37L-30 -49 30 -35 79 -47V36L30 48 -30 34 -79 46Z", "#0A1452") + P("M-66 -31L-61 -35 -52 -34 3 -32 10 -25 20 -29 27 -15 35 -20 42 -14 52 -24 60 -36 67 -32 62 -18 55 -4 51 8 45 17 51 37 45 38 37 22 21 21 13 26 5 38 -5 28 -14 27 -20 22 -43 19 -55 9 -65 -10Z", "#4A6CF7", LINE(3)) + lamp + L("M-30 -49V34M30 -35V48", W, 3, O(.35)) + L("M-50 0Q-14 -52 26 -62", W, 5, 'stroke-dasharray=".1 10"')) + G(t, C(-50, 0, 7, "#F2402C", LINE(3))), S_ICE, 7)
        .add(G(f, P("M0 -26C4 -26 5 -20 5 -15V-7L25 6V12L5 6V16L11 21V25L0 22 -11 25V21L-5 16V6L-25 12V6L-5 -7V-15C-5 -20 -4 -26 0 -26Z")), g("hot"), G(f, L("M-1.500 -20V-6", W, 2.400, O(.85)) + L("M8 -1L20 7", W, 1.800, O(.7))), "#8E2A05", 5).on(P(spark(34, 40, 8) + spark(184, 132, 7), W, 'class="s-pulse"'))];
    },
    punishments(){      /* he lost, he signed, and now he wears it */
      const t = at(100, 145, -5), k = at(100, 45, -5);
      return [glow("o", 100, 100, 104, .62), pic().wire("M56 78L42 120M144 72L158 112", "#C9D5FF", 6).put("", tok(100, 86, 50, "cob", "sad", -5)).add(G(k, P("M-9 -40Q0 -48 9 -40L30 18H-30Z")), g("hot"), G(k, P("M-17 -18H17L23 -2H-23Z", W) + L("M-8 -34L-13 -22", W, 4, O(.7))), "#8E2A05", 5).add(G(k, R(-42, 14, 84, 13, 6)), g("hot"), G(k, L("M-34 19H-6", W, 3.4, O(.7))), "#8E2A05", 4)
        .add(G(t, R(-82, -36, 164, 74, 12)), g("ice"), G(t, R(-71, -26, 142, 54, 6, "none", 'stroke="#F2402C" stroke-width="5"') + T("LAST", -2, 21, 54, "#F2402C")), S_ICE, 6).on(P(spark(28, 60, 8) + spark(176, 64, 7), W, 'class="s-pulse"'))];
    },
    wrapped(){      /* the season as a story card, with a ribbon around it. He already looked */
      const t = "rotate(-7 100 104)", loop = "M100 152C84 118 46 118 50 146 54 172 82 168 100 152ZM100 152C116 118 154 118 150 146 146 172 118 168 100 152Z", tail = "M94 154L72 190 88 187 95 200 106 160ZM106 154L128 190 112 187 105 200 94 160Z";
      return [glow("y", 100, 100, 104, .7), pic().add(G(t, R(36, 10, 128, 174, 20)), g("vio"), G(t, L("M53 28H79", W, 7) + L("M91 28H109M121 28H147", W, 7, O(.45))), "#3A1E9E", 6).put("", tok(94, 86, 40, "cob", "happy", -7)).put("translate(94 86) rotate(-7) scale(1)", HATS.band("ice"))
        .add(G(t, R(36, 140, 128, 24, 5)), g("hot"), G(t, L("M44 146H88", W, 4, O(.6))), "#8E2A05", 4).add(G(t, P(tail)), g("hot"), "", "#8E2A05", 4).add(G(t, P(loop)), g("gold"), G(t, L("M62 140Q68 132 78 136M138 140Q132 132 122 136", W, 4.500, O(.9)) + L("M88 150Q76 146 68 150M112 150Q124 146 132 150", "#A85F04", 4)), S_GOLD, 5).add(G(t, C(100, 152, 11)), g("gold"), G(t, L("M94 149Q96 144 101 144", W, 4)), S_GOLD, 4)];
    },
    sweat(){      /* his picks are close. The heart is his */
      const dr = (x, y, z) => P("M0 -15C8 -4 11 1 11 7A11 11 0 0 1 -11 7C-11 1 -8 -4 0 -15Z", "", `transform="translate(${x} ${y}) scale(${z})"`), wet = (x, y, z) => L("M-5 6A5.500 5.500 0 0 0 -1 11.500", W, 3.2, `transform="translate(${x} ${y}) scale(${z})"`), heart = "M0 34C-42 6 -46 -28 -22 -33 -9 -36 -2 -27 0 -20 2 -27 9 -36 22 -33 46 -28 42 6 0 34Z", h = at(148, 149, 6, 1.06);
      return [glow("i", 96, 100, 104, .6), pic().put("", tok(84, 102, 65, "cob", "panic", -5)).put("translate(84 102) rotate(-5) scale(1.625)", HATS.band("ice")).add(dr(20, 88, 1.15) + dr(163, 38, 1.55) + dr(180, 88, 1), g("teal"), wet(20, 88, 1.15) + wet(163, 38, 1.55) + wet(180, 88, 1)).add(G(h, P(heart)), g("hot"), G(h, L("M-29 -14Q-28 -24 -19 -25", W, 5, O(.9)) + L("M-33 1H-15L-8 -12 3 15 10 1H33", NAVY, 11) + L("M-33 1H-15L-8 -12 3 15 10 1H33", W, 5.5)), "#8E2A05", 5)];
    },
    superbowl(){      /* the last seconds before kickoff, and the thing everybody wants */
      let bulbs = ""; for (let i = 0; i < 9; i++) bulbs += C(24 + i * 19, 27, 3.6, "#FFF3BF") + C(24 + i * 19, 117, 3.6, "#FFF3BF"); for (let i = 1; i < 5; i++) bulbs += C(22, 27 + i * 18, 3.6, "#FFF3BF") + C(178, 27 + i * 18, 3.6, "#FFF3BF");
      return [glow("y", 100, 88, 104, .7), pic().wire("M56 -2V20M144 -2V20", ICE, 5).add(R(12, 17, 176, 110, 20), g("cob"), R(31, 36, 138, 72, 10, NAVY) + ["3", "2", "1"].map((n, i) => R(37 + i * 43, 42, 40, 60, 8, "#2F49EE") + N(n, 57 + i * 43, 88, 48, W) + R(37 + i * 43, 71, 40, 2, 0, NAVY, O(.6))).join("") + G("", bulbs, 'class="s-pulse"'), S_COB, 5)
        .put("", tok(38, 153, 31, "vio", "happy", -8)).put("", tok(162, 153, 31, "sky", "hope", 8)).put("translate(100 143) scale(.86)", cup())];
    },
    picksix(){      /* one of the six, on stage and in good voice */
      const t = at(86, 137, -4, 1.26) + " translate(-50 -48)", m = at(160, 84, 24), a = at(143, 128, 24, 1.08);
      return [glow("y", 96, 96, 104, .8) + P("M66 -2H118L192 190Q98 212 2 190Z", "#E6EDFF", O(.34)) + E(97, 190, 95, 12, W, O(.5)), pic().add(G(t, P(J)), NAVY, G(t, U("j-hot") + N("6", 49, 85, 60, W))).put("", tok(84, 64, 39, "cob", "happy", -5)).put("translate(84 64) rotate(-5) scale(.94)", HATS.hawk("vio"))
        .add(G(m, R(-9, 8, 18, 78, 9)), g("cob"), G(m, L("M-2 64V76", W, 4, O(.8))), S_COB, 4).add(G(m, C(0, -6, 25)), g("silver"), G(m, L("M-21 -14Q0 -4 21 -14M-23 2Q0 12 23 2M-11 -27Q-3 -6 -9 15M11 -27Q3 -6 9 15", "#56659A", 3.5) + L("M-16 -17Q-12 -24 -5 -26", W, 5)), S_SIL, 4).add(G(a, P(HAND)), W, G(a, L("M-1 -8V-3M6 -7L5 -2", MIST, 2.6)))];
    },
    big(){      /* a floor full of people, and the light has found one */
      const S = (x, y, r, c, m, t) => tok(x, y, r, c, m, t);
      return [glow("y", 100, 92, 104, .9), pic().put("", S(45, 50, 21, "sky", "hope", -8)).put("", S(155, 50, 21, "teal", "panic", 8)).put("", S(22, 92, 22, "cob", "panic", -10)).put("", S(178, 92, 22, "ice", "hope", 10)).put("", S(36, 134, 25, "teal", "sad", -6)).put("", S(164, 134, 25, "cob", "sad", 6)).add("M84 0H116L150 150H50Z", "#FFDE7A", P("M100 0H116L150 150H112Z", W, O(.45)), "#D98A12", 4).put("", S(100, 96, 53, "vio", "happy", -5)).add(R(6, 152, 188, 30, 9), g("cob"), L("M24 167H176", W, 6, 'opacity=".75" stroke-dasharray="1 15"') + L("M14 157H186", W, 4, O(.85)), S_COB, 6)];
    },
    trapdoor(){      /* the floor opens under him, and he was so sure */
      const rim = "M6 124A94 36 0 0 0 194 124H160A60 21 0 0 1 40 124Z", wall = "M6 124V144A94 36 0 0 0 194 144V124A94 36 0 0 1 6 124Z", hand = (x, y, a, m) => at(x, y, a) + (m ? " scale(-1.2 1.2)" : " scale(1.2)"), palm = L("M-5 6Q0 2 5 7", MIST, 3);
      const y = x => +(124 + 36 * Math.sqrt(1 - ((x - 100) / 94) ** 2)).toFixed(1), bars = [[13, 28], [47, 68], [89, 111], [132, 153], [172, 187]].map(([a, b]) => `M${a} ${y(a)}L${b} ${y(b)}V${y(b) + 20}L${a} ${y(a) + 20}Z`).join("");
      return [glow("i", 100, 100, 104, .7) + L("M72 4V20M100 -2V12M128 4V20", ICE, 7, 'class="s-rush"'), pic().add(E(100, 124, 94, 36), g("red"), E(100, 124, 60, 21, "#060C33", LINE(4))).put("", tok(100, 84, 46, "cob", "panic", 7)).on(P(rim, g("red")) + L("M40 124A60 21 0 0 0 160 124", NAVY, 4) + L("M22 135A84 29 0 0 0 66 151", W, 5, O(.8))).add(P(wall), g("gold"), P(bars, NAVY) + L("M10 131V142", W, 4, O(.8)))
        .add(G(hand(43, 52, -30), P(HAND)) + G(hand(157, 48, 30, 1), P(HAND)), W, G(hand(43, 52, -30), palm) + G(hand(157, 48, 30, 1), palm))];
    },
    scramble(){      /* a little television on the run. Both games want out of it at the same time, and it has five seconds */
      const f = at(48, 44, -30, 1.06), S = "M-14 -13H6C8 -5 14 -2 22 0 31 2 32 9 31 14H-15C-18 5 -17 -5 -14 -13Z", sole = P("M-16 6H30Q32 10 31 14H-15Q-17 10 -16 6Z", W) + L("M-5 -7L4 -9M0 -1L10 -4", W, 3.6), l = at(44, 184, 22, 1.08), r = at(140, 188, -8, 1.08), hl = at(62, 60, -22, 1.62), hr = at(144, 68, 16) + " scale(-1.62 1.62)", palm = c => L("M-5 6Q0 2 5 7", c, 2.4, O(.7)), hole = "M92 66L103 84 124 74 122 93 147 98 130 113 143 131 118 130 110 150 93 136 75 151 70 132 42 135 57 114 38 96 62 94 60 73 81 84Z";
      return [glow("y", 100, 96, 106, .95) + L("M2 104L18 107M-2 128H14M6 150L20 145", ICE, 6, 'class="s-rush"'), pic().put("translate(8 3) scale(.92)", pic().rope("M72 152C74 168 66 176 50 176", COB, 15).add(G(l, P(S)), g("hot"), G(l, sole)).rope("M126 152Q138 164 132 180", COB, 15).add(G(r, P(S)), g("hot"), G(r, sole))
        .add(R(20, 60, 160, 98, 26), g("red"), R(31, 70, 118, 78, 18, "#0E1A66", LINE(4)) + P(hole, "#060C33", `stroke="${ICE}" stroke-width="5" stroke-linejoin="round"`) + L("M38 96L33 92M143 131L148 136M42 135L36 141", ICE, 3.500, O(.8)) + [92, 115].map(y => C(164.500, y, 7.500, g("gold"), LINE(3.5))).join("") + L("M159 134H170M159 142H170", "#7E0F06", 3.500) + L("M29 84Q30 68 46 67", W, 5, O(.7)), "#7E0F06", 7)
        .rope("M88 114C80 102 74 92 68 78", "#2F49EE", 22).rope("M100 114C114 106 128 98 141 86", "#8F6BFF", 22).on(L("M59 89L84 77", W, 6) + L("M128 80L146 98", W, 6))
        .add(G(f, P(FOOT)), g("bronze"), G(f, P(STRIPE, W) + L("M-13 -3H13M-8 -8V2M0 -8V2M8 -8V2", W, 3.4) + L("M-24 -13Q-13 -18 0 -18", W, 3.5, O(.75))), S_BRZ, 5).put("", hoop(147, 36, 32, 14)).add(G(hl, P(HAND)), g("gold"), G(hl, palm("#A85F04"))).add(G(hr, P(HAND)), "#A98BFF", G(hr, palm(S_SKY)))
        .on(N("5", 92, 154, 80, "#F2402C", `stroke="${W}" stroke-width="14" stroke-linejoin="round" paint-order="stroke"`))).on(P(spark(99, 30, 13) + spark(14, 82, 8) + spark(188, 104, 9), W, 'class="s-pulse"'))];
    },
    tonight(){      /* two hits under his feet, the friend has none and his last card still hangs on the crane */
      const up = (x, y) => P(`M${x} ${y - 13}L${x + 15} ${y + 10}H${x - 15}Z`, W, 'stroke="#fff" stroke-width="5" stroke-linejoin="round"'), ok = (x, y) => C(x, y, 11.5, "#45E7A2", LINE(3.5)) + L(`M${x - 5} ${y}L${x - 1} ${y + 4} ${x + 6} ${y - 4}`, "#04251A", 4), sea = (y, a) => "M-4 200V" + y + [0, 1, 2, 3].map(i => `q13 ${-a} 26 0t26 0`).join("") + "V200Z", sh = L("M0 0H9", W, 5, O(.75));
      return [glow("b", 100, 96, 106, .95) + P(spark(26, 40, 9) + spark(184, 96, 8), W, 'class="s-pulse"'), pic().add(R(-2, 2, 204, 15, 4), "#8EA4FF", L("M4 14L14 5 24 14 34 5 44 14 54 5 64 14 74 5 84 14 94 5 104 14 114 5 124 14 134 5 144 14 154 5 164 14 174 5 184 14 194 5", "#1D2E9E", 3)).rope("M148 16V34", ICE, 7)
        .add(R(121, 32, 54, 52, 13), g("cob"), T("?", 148, 73, 42, W, 'text-anchor="middle"') + G("translate(129 40)", sh), "#1423A0", 6)
        .add(R(40, 122, 60, 56, 14), g("hot"), up(70, 150) + G("translate(49 131)", sh), "#A93A06", 6).add(R(40, 70, 60, 56, 14), g("vio"), up(70, 98) + G("translate(49 79)", sh), "#3B1FA8", 6).on(ok(99, 124) + ok(99, 72))
        .put("", buddy(70, 44, 29, "grin", "cob", "crown", "gold")).put("", tok(148, 153, 30, "sky", "panic", 0)).add(sea(176, 7), "#4C74FF", L("M8 188q9 -6 18 0M70 190q9 -6 18 0M132 189q9 -6 18 0", W, 4, O(.6)))];
    },
    legs(){      /* he stands on two posts, and a friend saws at one of them */
      const sea = (y, a) => "M-4 200V" + y + [0, 1, 2, 3].map(i => `q13 ${-a} 26 0t26 0`).join("") + "V200Z";
      return [glow("b", 100, 96, 106, .95) + P(spark(30, 34, 9) + spark(182, 62, 8), W, 'class="s-pulse"'),
        pic().add(R(34, 78, 28, 122, 4), "#B9783A", P("M34 78h9v122h-9Z", "#E7B170", O(.8)) + L("M34 128h28M34 148h28M34 168h28", "#6B3B12", 3), "#5B2F0B", 5).add(R(128, 78, 28, 122, 4), "#B9783A", P("M128 78h9v122h-9Z", "#E7B170", O(.8)) + L("M128 148h28M128 168h28", "#6B3B12", 3), "#5B2F0B", 5)
          .add(R(0, 66, 188, 19, 7), "#D49A5C", P("M0 66h188v6H0Z", "#F0C58D", O(.85)) + L("M28 66v19M62 66v19M96 66v19M130 66v19M164 66v19", "#6B3B12", 3), "#5B2F0B", 6)
          .add(R(20, 88, 56, 44, 12), g("hot"), T("25+", 48, 121, 29, W, 'text-anchor="middle"'), "#A93A06", 6).add(R(114, 88, 56, 44, 12), g("vio"), T("8+", 142, 121, 29, W, 'text-anchor="middle"'), "#3B1FA8", 6)
          .put("", buddy(92, 38, 31, "grin", "cob", "cap", "hot")).put("", tok(175, 160, 20, "sky", "smug", 6)).add("M154 172H196V190H166Q157 188 154 172Z", "#9A5A22", P("M154 172H196V178H155Z", "#D49A5C", O(.8)), "#5B2F0B", 5)
          .add("M110 146L162 150V162L110 157Z", "#E8EEFF", L("M112 158l5 5 5-4 5 5 5-4 5 5 5-4 5 5 5-4", "#7F92DA", 3), "#33418F", 4).add(R(153, 143, 20, 22, 7), "#FF7A1F", "", "#8E3A04", 4)
          .add(sea(180, 7), "#4C74FF", L("M8 191q9 -6 18 0M74 192q9 -6 18 0", W, 4, O(.6)))];
    },
    robbed(){      /* he is off with your last point. The mask fools nobody */
      const eye = x => E(x, 111, 10.5, 9, "#fff") + C(x + 4, 112, 5.200, NAVY), st = [0, 1, 2, 3, 4, 5, 6].map(i => `M${i * 30 - 4} 190L${i * 30 + 8} 166H${i * 30 + 21}L${i * 30 + 7} 190Z`).join("");
      return [glow("r", 100, 92, 104, .9) + P(spark(176, 40, 10) + spark(26, 40, 8), W, 'class="s-pulse"'),
        pic().add("M120 92C108 84 108 70 116 60L128 68 141 58 153 68 165 59C174 70 172 84 161 92 189 110 198 176 141 176 84 176 92 110 120 92Z", "#EFD7A4", P("M150 98C170 112 178 158 156 171 190 168 186 112 161 96Z", "#C79D55", O(.75)) + L("M121 92Q141 101 160 92", "#E0321C", 11) + T("1", 141, 161, 62, NAVY, 'text-anchor="middle"'), "#A9793A", 5)
          .put("", tok(72, 112, 47, "cob", "smug", -4)).add("M27 100C40 88 60 92 72 101 84 92 104 88 117 100 119 119 107 129 94 127 83 125 79 117 72 117 65 117 61 125 50 127 37 129 25 119 27 100Z", "#131B4E", eye(51) + eye(94))
          .add("M28 91C28 60 46 44 72 44S116 60 116 91Z", "#131B4E", P("M37 64H107Q113 71 115 79H29Q31 71 37 64ZM55 48Q63 43.500 72 43.500 81 43.500 89 48Z", W))
          .add(R(-4, 166, 208, 24, 3), "#FFD62E", P(st, "#15120A"), "#A8740A", 4)];
    },
    proof(){      /* an instant camera. The photo is still warm, and there he is */
      return [glow("r", 100, 92, 104, .8) + P(spark(24, 118, 9) + spark(182, 132, 11) + spark(170, 14, 8), W, 'class="s-pulse"'),
        pic().put("rotate(4 100 140)", pic().add(R(53, 92, 94, 104, 7), W, R(62, 100, 76, 66, 4, g("nav")) + P("M100 133L62 104V100H76ZM100 133L108 100H128ZM100 133L138 112V136ZM100 133L138 162V166H122ZM100 133L96 166H76ZM100 133L62 156V134Z", COB, O(.7)) + L("M74 181H104", S_ICE, 6, O(.7)) + G("translate(121 180) rotate(-9)", R(-15, -9, 30, 18, 4, "none", 'stroke="#F2402C" stroke-width="4"') + L("M-7 0L-2 4 7 -4", "#F2402C", 4)), S_ICE, 4).put("", tok(100, 137, 27, "cob", "sad", 0)))
        .add(R(40, 14, 30, 20, 7), g("red"), "", "#7E0F06", 3).add(R(18, 28, 164, 84, 22), g("ice"), P("M18 78H182V90A22 22 0 0 1 160 112H40A22 22 0 0 1 18 90Z", g("cob")) + L("M18 78H182", NAVY, 5) + L("M34 44Q38 38 46 38H70", W, 6) + R(136, 40, 32, 22, 6, g("nav"), LINE(5)) + L("M143 47H153", W, 4, O(.8)) + C(34, 62, 6, "#F2402C", LINE(4)), S_ICE, 6)
        .add(C(100, 66, 37), g("sky"), C(100, 66, 26, g("ink"), LINE(6)) + C(100, 66, 14, COB) + C(100, 66, 7, NAVY) + C(91, 56, 6, W) + C(108, 75, 3, W, O(.8)) + L("M72 50A33 33 0 0 1 88 36", W, 5, O(.9)), S_SKY, 4).on(R(52, 101, 96, 10, 5, NAVY))];
    },
    walkout(){      /* out of the tunnel, arms up, fire left and right */
      const fl = (x, s) => G(at(x, 190, 0, s), P("M0 0C-24 0 -32 -20 -21 -40 -14 -52 -13 -62 -16 -74 -2 -67 5 -55 6 -45 11 -51 12 -58 10 -67 27 -52 33 -30 25 -13 20 -3 10 0 0 0Z")), fi = (x, s) => G(at(x, 190, 0, s), P("M0 -3C-11 -3 -15 -13 -9 -23 -5 -30 -3 -35 -3 -42 8 -34 14 -22 11 -12 9 -5 5 -3 0 -3Z", "#FFF3BF"));
      return [glow("r", 100, 100, 104, .85), pic().add("M26 190V94C26 42 58 12 100 12S174 42 174 94V190Z", g("ink"), P("M40 190V96C40 54 64 28 100 28S160 54 160 96V190Z", "#F2402C") + P("M54 190V98C54 66 72 44 100 44S146 66 146 98V190Z", "#FF9A2B") + P("M70 190V102C70 78 82 62 100 62S130 78 130 102V190Z", "#FFE9A8"))
        .rope("M90 146L84 184", "#5C78FF", 15).rope("M110 146L116 184", "#5C78FF", 15).add("M62 194Q60 182 76 181L90 183Q96 188 94 194Z", W, "", S_ICE, 2).add("M106 194Q104 188 110 183L124 181Q140 182 138 194Z", W, "", S_ICE, 2).rope("M78 118C60 108 54 92 54 72", "#5C78FF", 15).rope("M122 118C140 108 146 92 146 72", "#5C78FF", 15).add("M76 108H124L128 156H72Z", g("red"), N("1", 100, 148, 34, W))
        .put("", tok(100, 82, 34, "cob", "grin", 0)).add(fl(34, .98), g("amber"), fi(34, .98)).add(fl(166, .98), g("amber"), fi(166, .98))];
    },
    dance(){      /* one arm up, one on the hip, and he means it */
      const note = (x, y, a, s) => G(at(x, y, a, s), P("M-9 14A9 7 0 1 1 -5 8V-20L17 -26V6A9 7 0 1 1 13 0V-14L-1 -10V14Z")), n1 = note(166, 104, 12, 1.05), n2 = note(26, 88, -14, .86);
      return [glow("r", 100, 96, 104, .8) + L("M100 186L18 30M100 186L64 8M100 186L140 6M100 186L184 34", ICE, 9, O(.28)), pic().add(n1, g("gold"), "", S_GOLD, 3).add(n2, W, "", S_ICE, 3)
        .rope("M80 124L62 150 74 178", "#5C78FF", 17).rope("M112 124L136 148 126 180", "#5C78FF", 17).add("M52 190Q50 174 68 173L84 178Q92 184 90 191Z", W, "", S_ICE, 3).add("M106 192Q104 178 120 176L138 178Q152 184 150 193Z", W, "", S_ICE, 3)
        .rope("M66 96C38 100 30 124 58 132", "#5C78FF", 17).rope("M126 84C146 74 152 54 152 32", "#5C78FF", 17).add(G(at(151, 26, 4, 1.05), P(HAND)), W, G(at(151, 26, 4, 1.05), L("M-5 7Q0 3 5 8", MIST, 3))).put("", tok(96, 92, 46, "cob", "grin", -9))];
    },
    fans(){      /* three in the cheap seats. One of them brought cheese */
      const hole = (x, y, a, b) => E(x, y, a, b, "#E08A0C", O(.75));
      return [glow("y", 100, 96, 104, .8), pic().put("", tok(44, 124, 35, "red", "happy", -10)).add(C(38, 70, 10), W).add("M9 116C6 90 22 76 40 76 60 75 76 88 78 108Q42 96 9 116Z", g("red"), P("M9 116C8 108 9 101 12 95Q42 80 74 92 77 100 78 108 42 96 9 116Z", W) + L("M22 104V92M40 98V86M58 97V86", NAVY, 3, O(.3)), "#7E0F06", 4)
        .put("", tok(157, 124, 35, "teal", "hope", 10)).add("M118 98Q138 104 158 98T199 106Q190 116 176 113 156 106 136 112 122 112 118 98Z", g("bronze"), "", S_BRZ, 4).add("M134 101C132 78 138 66 148 66 154 66 156 71 160 71 165 71 168 67 173 68 183 71 185 86 184 105Q160 96 134 101Z", g("bronze"), P("M134 101Q133 95 134 90 160 84 184 94L184 105Q160 96 134 101Z", "#F2402C"))
        .put("", tok(100, 134, 47, "cob", "happy", 0)).add("M40 104L132 40Q142 34 147 45L166 96Q168 105 158 105L46 112Q32 112 40 104Z", g("gold"), P("M36 109L165 97Q168 105 158 105L46 112Q38 112 36 109Z", "#E08A0C", O(.55)) + hole(82, 90, 9, 7) + hole(122, 66, 8, 7) + hole(136, 90, 10, 7) + hole(105, 98, 6, 4) + L("M62 91L128 46", W, 5, O(.85)), S_GOLD, 5)
        .add(G(at(48, 160, -28, 1.05), P(HAND)), W, G(at(48, 160, -28, 1.05), L("M-5 7Q0 3 5 8", MIST, 3))).add(G(at(152, 160, 28, 1.05), P(HAND)), W, G(at(152, 160, 28, 1.05), L("M-5 7Q0 3 5 8", MIST, 3)))];
    },
    versus(){      /* two gloves, one question */
      const l = at(-1, 78, -10, .73), r = "translate(201 78) rotate(10) scale(-.73 .73)", cuff = "M10 38H42V92H10Q2 92 2 84V46Q2 38 10 38Z", fist = "M38 32C44 11 73 2 101 6 130 10 146 29 145 56 144 85 125 105 95 106H48Q35 106 35 92V46C35 41 36 36 38 32Z", thumb = "M52 40C59 23 86 18 101 29 112 38 108 52 94 55L66 60C53 62 47 52 52 40Z", hand = (t, m, dark) => [G(t, P(fist)), g(m), G(t, P(thumb, g(m), LINE(5)) + L("M61 35Q70 27 84 28M118 21Q131 26 135 39", W, 6, O(.85))), dark, 6];
      return [glow("y", 100, 78, 104, .85), pic().add(P(star(100, 66, 66, .58, 11)), g("gold"), P(star(100, 66, 43, .56, 11, -74), W)).add(G(l, P(cuff)), W, G(l, L("M14 53H34M14 66H34M14 79H34", "#B9C6F2", 5)), S_ICE, 5).add(G(r, P(cuff)), W, G(r, L("M14 53H34M14 66H34M14 79H34", "#B9C6F2", 5)), S_ICE, 5).add(...hand(l, "red", "#7E0F06")).add(...hand(r, "cob", S_COB))];
    },
    capsule(){      /* steel, sand up to the belly, and one more letter on its way in */
      const e = at(74, 34, -13), v = at(150, 128, 11), riv = [58, 79, 121, 142].map(x => C(x, 144 - Math.abs(x - 100) * .08, 3.400, W, LINE(2))).join("");
      return [glow("y", 100, 78, 104, .95), pic().add(G(v, R(-6, -92, 12, 120, 4)), g("bronze"), "", S_BRZ, 4).add(G(v, R(-23, -108, 46, 23, 9)), g("red"), G(v, L("M-14 -101H4", W, 5, O(.8))), "#7E0F06", 4)
        .add("M46 66V170H154V66Z", g("silver"), P("M46 96Q100 112 154 96V134Q100 150 46 134Z", g("cob"), LINE(4)) + riv.replace(/cy="[^"]*"/g, 'cy="158"') + L("M60 86V92M60 140V166", W, 7, O(.85)), S_SIL, 5).add(C(100, 123, 21), g("gold"), P(star(100, 123, 14, .5, 5), W), S_GOLD, 4).add(E(100, 66, 62, 19), g("silver"), E(100, 66, 47, 11.500, g("gold"), LINE(4)) + L("M44 62Q52 52 72 50", W, 4, O(.9)), S_SIL, 5)
        .add(G(e, R(-42, -28, 84, 56, 8)), g("ice"), G(e, L("M-38 -22L0 8 38 -22M-38 24L-12 2M38 24L12 2", COB, 4.500)) + G(e, C(0, 6, 12, g("red"), LINE(3))), S_ICE, 5).add("M2 176C18 152 44 150 66 160 88 168 112 168 134 160 156 150 184 154 198 176V184Q196 197 180 197H20Q4 197 2 184Z", g("sand"), L("M20 166Q36 158 54 164M148 164Q166 158 180 168", W, 5, O(.85)) + L("M60 184q8 -5 16 0M120 184q8 -5 16 0", "#B9764A", 4, O(.7)), S_SAND, 5)];
    },
    calledit(){      /* a paper and hot wax. From now on nobody can change it */
      const t = at(88, 88, -8), r = at(128, 136, 7), w = "M0 -46C14 -50 24 -40 34 -34 48 -26 44 -12 47 2 50 18 40 26 32 35 22 47 10 43 -2 47 -16 50 -26 40 -35 32 -47 22 -43 8 -47 -4 -49 -20 -38 -26 -31 -36 -22 -48 -12 -43 0 -46Z";
      return [glow("o", 104, 104, 104, .9), pic().add(G(t, R(-58, -58, 116, 124, 6)), g("sand"), G(t, L("M-40 -26H34M-40 -6H40M-40 14H4", COB, 8)), S_SAND, 4).add(G(t, R(-72, -76, 144, 26, 13)), g("sand"), G(t, L("M-58 -68H14", W, 5, O(.9))), S_SAND, 4).add(G(r, P(w)), g("red"), G(r, C(0, 0, 32, "#8E1409") + C(0, 2, 30.5, g("red")) + T("e.", -1, 19, 52, "#7E0F06") + T("e.", -1, 15, 52, "#FFE3DD") + L("M-37 -12Q-31 -32 -13 -38", W, 6, O(.75))), "#6E0D06", 6)];
    },
    seven(){      /* two posts in the sea. One of them is high enough */
      const post = (x, y, w) => `M${x} ${y}V184H${x + w}V${y}Z`, top = (x, y, w) => E(x + w / 2, y, w / 2, 9, "#F2BE8C", LINE(5)) + E(x + w / 2, y, w / 4.5, 3.6, "none", 'stroke="#A8683A" stroke-width="3"'), rope = (x, y, w) => L(`M${x + 1} ${y}Q${x + w / 2} ${y + 11} ${x + w - 1} ${y}`, NAVY, 13) + L(`M${x + 2} ${y}Q${x + w / 2} ${y + 11} ${x + w - 2} ${y}`, "#F0DDBB", 7);
      return [glow("b", 100, 96, 104, .7), pic().add(post(26, 105, 66), g("bronze"), rope(26, 126, 66) + L("M46 146V166M70 142V170", NAVY, 4, O(.35)) + top(26, 105, 66)).add(post(112, 146, 62), g("bronze"), top(112, 146, 62)).put("", tok(59, 66, 37, "cob", "happy", -5)).put("translate(55.500 28) rotate(-5) scale(.92)", crown()).put("", tok(143, 110, 35, "vio", "panic", 9))
        .add("M4 170Q20 156 36 168T68 168T100 168T132 168T164 168T196 166V180Q194 196 176 196H24Q6 196 4 180Z", g("teal"), L("M18 182Q28 175 38 182T58 182M120 184Q130 177 140 184T160 184", W, 4.5, O(.75))).add(C(166, 40, 27), g("gold"), T("7", 164, 57, 47, "#8A4A02") + L("M146 30A24 24 0 0 1 158 18", W, 4.5, O(.9)), S_GOLD, 4)];
    },
    flame(){      /* made of fire, seven days old. He stretches before he burns */
      const log = a => G(`translate(100 181) rotate(${a})`, R(-70, -9, 140, 18, 9)), top = "M100 174C69 174 49 155 49 126C48 97 63 80 58 54C63 61 65 69 75 69C90 69 96 42 105 14C109 41 111 64 118 64C127 64 131 55 137 46C132 75 152 94 151 126C151 155 131 174 100 174Z";
      return [glow("o", 100, 106, 102, .95) + L("M24 52V66M176 50V64M150 18L156 8", "#FFD25E", 6, 'class="s-rush"'), pic().rope("M52 138Q30 134 27 106", "#F4581A", 9).rope("M148 138Q170 134 173 106", "#F4581A", 9).add(C(27, 101, 11) + C(173, 101, 11), "#F4581A").add(log(8) + log(-8), g("bronze"), E(158, 189, 8, 9, "#E7B27A", LINE(3.5)) + E(158, 173, 8, 9, "#E7B27A", LINE(3.5)))
        .add(top, g("hot"), P("M100 171C75 171 59 156 59 132C58 110 70 96 66 76C70 82 72 88 79 88C90 88 95 66 101 45C105 64 107 82 113 82C120 82 123 74 128 67C124 90 142 106 141 132C141 156 125 171 100 171Z", "#FFA938") + P("M100 167C80 167 67 156 67 138C67 120 79 104 100 100 121 104 133 120 133 138C133 156 120 167 100 167Z", "#FFEDA8") + E(68, 126, 7, 5, "#FF4E3A", O(.55)) + E(132, 126, 7, 5, "#FF4E3A", O(.55))
          + P("M52 88Q100 68 148 88L147 104Q100 84 53 104Z", W, LINE(5)) + P("M52.500 93.500Q100 73.500 147.500 93.500L147.200 98.500Q100 78.500 52.800 98.500Z", COB) + E(82, 114, 8.500, 11, NAVY) + E(118, 114, 8.500, 11, NAVY) + C(79, 110, 3.600, W) + C(115, 110, 3.600, W) + P("M80 131Q100 137 120 131 119 158 100 158T80 131Z", NAVY, LINE(4)) + P("M89 151Q100 143 111 151 106 157 100 157T89 151Z", "#FF6A52"))];
    },
    island(){
      const pal = "M0 0C8 -16 26 -22 44 -10 38 -10 34 -8 32 -4 26 -8 20 -6 16 0 10 -4 4 -2 0 0Z", leaf = (a, z, m = 1) => G(`translate(66 52) rotate(${a}) scale(${m * z} ${z})`, P(pal)), ring = "M78 124C82 142 98 149 120 149S158 142 162 124";
      return [glow("i", 100, 90, 104, .6), pic().add("M5 158V169A95 27 0 0 0 195 169V158A95 27 0 0 0 5 158Z", S_COB, E(100, 158, 95, 27, g("teal")) + E(100, 156, 78, 20, W, O(.32)) + L("M140 180Q148 174 156 180M30 176Q24 172 18 170", W, 4, O(.8)))
        .add("M26 152C32 136 62 128 98 128S166 136 172 152C166 163 134 169 98 169S32 163 26 152Z", g("sand"), L("M44 146Q62 137 84 135", W, 4, O(.8)), S_SAND, 4)
        .add("M42 150C42 112 48 82 60 52L73 57C64 88 62 118 66 152Z", g("bronze"), L("M43 128Q54 133 64 129M46 106Q55 111 64 107M50 84Q58 89 66 85", NAVY, 3.5, O(.5)))
        .add(leaf(-34, 1.28, -1) + leaf(20, 1.2, -1) + leaf(-40, 1.2), S_GRN).add(leaf(-8, 1.36, -1) + leaf(-6, 1.3) + leaf(34, 1.2), g("grn")).add(C(62, 58, 7) + C(75, 60, 7), g("lea"))
        .wire("M166 138L171 28", ICE, 5).add("M172 24C158 16 146 34 118 24L115 60C143 69 155 52 170 60Z", W, P("M150 24C146 27 142 28 138 28L135 63C139 63 143 61 147 58Z", MIST, O(.6))).put("", tok(120, 108, 35, "cob", "sad")).rope(ring, W, 19).on(P(ring, "none", 'stroke="#F2402C" stroke-width="19" stroke-dasharray="17 17.500" stroke-dashoffset="-8"') + L("M88 133Q96 140 108 142", W, 4, O(.6)))
        .add(G(at(166, 112, 10, 1.05), P(HAND)), W, G(at(166, 112, 10, 1.05), L("M-5 7Q0 3 5 8", MIST, 3))).add("M22 184C24 164 34 150 52 146 48 158 50 172 58 186Q40 192 22 184Z", g("nav"), L("M31 172Q35 160 43 154", SKY, 4)).on(L("M12 187Q22 180 32 187T52 187T70 186", W, 4.5))];
    },
  };

  /* ---------- the badges: [metal, picture]. Bronze is a start, silver is work, gold is skill, and the burst is for the ones people brag about ---------- */
  const pal = (x, y, r = 14) => pic().add(C(x, y, r), g("grn"), ck(x, y, r / 17, r / 2.6, W, ""), S_GRN, 3);
  const OFF = 'stroke="#B2C4FF" stroke-opacity=".42" stroke-linejoin="round"';
  const BADGE = {
    first:["bronze", () => pic().add(R(-44, 28, 12, 28, 3) + R(32, 28, 12, 28, 3), g("sky")).add(R(-62, -40, 124, 76, 14), g("cob"), R(-53, -31, 106, 58, 7, NAVY), S_COB, 5).add(R(-46, -24, 38, 44, 5), g("sky"), N("0", -27, 14, 46, W, O(.9)) + R(-46, -3.5, 38, 4, 0, NAVY, O(.5))).add(R(-2, -48, 56, 78, 9), g("ice"), T("1", 24, 20, 76, "#2437C9") + R(-2, -11, 56, 5, 0, NAVY, O(.5)), S_ICE, 4).add(P(spark(56, -52, 13)), W)],
    exiled:["bronze", () => pic().add("M-20 -30V-42Q-20 -52 -10 -52H10Q20 -52 20 -42V-30H10V-39Q10 -42 7 -42H-7Q-10 -42 -10 -39V-30Z", g("silver")).add(R(-56, -34, 112, 78, 14), g("sky"), R(-42, -34, 11, 78, 0, g("ice")) + R(31, -34, 11, 78, 0, g("ice")) + L("M-49 -20Q-49 -27 -44 -28", W, 4) + G("translate(0 5) rotate(16)", P("M-1 -33C12 -35 17 -21 15 -8 14 0 10 5 9 10H-12C-13 2 -18 -6 -17 -16 -16 -26 -10 -32 -1 -33ZM-12 15H9C12 26 7 35 -1 35S-14 27 -12 15Z", "#E3301F") + L("M-13 -20H13M-14 -9H12M-10 2H8M-9 24H6", "#FFB9AE", 3)), S_SKY, 5)],
    back:["silver", () => pic().add(R(-16, -20, 30, 56, 4), g("sky"), R(-16, -8, 30, 10, 0, S_SKY, O(.6))).add(R(-31, -58, 15, 38, 7.5) + R(-16, -62, 15, 42, 7.5) + R(-1, -61, 15, 41, 7.5) + R(14, -56, 14, 36, 7), g("ice")).add("M-31 -36H12Q22 -36 22 -28T12 -20H4Q22 -18 20 -6 16 2 0 2 -26 2 -31 -16Z", g("ice"), L("M-23 -52V-46M-8 -56V-50M7 -55V-49", W, 4)).add("M-62 30Q-46 14 -30 20 -24 6 -12 16 -2 4 8 14 18 4 24 20 44 12 62 30V38Q62 54 46 54H-46Q-62 54 -62 38Z", g("grn"), L("M-36 30L-42 46M0 30V46M36 30L42 46", W, 5, O(.9)), S_GRN, 4).add("M-46 -2L-36 -10 -34 2ZM36 -4L48 -12 46 2Z", g("grn"))],
    perfect:["silver", () => pic().put("", pal(-36, -34)).put("", pal(36, -34)).put("", pal(0, -52, 16)).add("M-36 0L-29 46Q0 58 29 46L36 0Z", g("nav"), P("M-33 22Q0 34 33 22L31 36Q0 48 -31 36Z", g("ice"))).add(E(0, -3, 52, 12), g("cob"), E(0, -4, 38, 7, NAVY))],
    egg:["bronze", () => pic().add("M0 -56C27 -56 44 -16 44 8 44 36 26 52 0 52S-44 36 -44 8C-44 -16 -27 -56 0 -56Z", g("ice"), N("0", 0, 42, 66, COB) + L("M-39 -20L-25 -9 -13 -23 0 -8 13 -23 25 -9 39 -20", NAVY, 5) + L("M-22 -34Q-16 -44 -8 -47", W, 6), S_ICE, 4)],
    ghost:["bronze", () => pic().add("M-24 34V-30C-24 -48 -14 -62 0 -62S24 -48 24 -30V34Q30 60 18 54 10 48 6 54 0 62 -6 54 -12 48 -18 54 -30 60 -24 34Z", g("ice"), E(-9, -40, 5, 7.5, NAVY) + E(9, -40, 5, 7.5, NAVY) + E(0, -27, 4, 5, NAVY)).add(G(at(-42, -20, 0, .84), P(J)), g("cob"), G(at(-42, -20, 0, .84), U("j-cob")) + N("?", 0, 38, 42, W))],
    roach:["silver", () => pic().wire("M-8 -38C-14 -58 -28 -64 -42 -56M8 -38C14 -58 28 -64 42 -56").wire("M-22 -6L-46 -18 -56 -8M-26 12H-52L-60 24M-22 30L-44 38 -48 54M22 -6L46 -18 56 -8M26 12H52L60 24M22 30L44 38 48 54").add(E(0, 14, 30, 42), g("bronze"), L("M0 -10V54M-24 2Q0 12 24 2", NAVY, 4, O(.6)) + L("M-18 16Q-20 30 -14 40", W, 5, O(.6))).add(E(0, -26, 28, 23), g("bronze"), E(-11, -33, 9, 9.5, W) + E(11, -33, 9, 9.5, W) + C(-8, -31, 4.3, NAVY) + C(8, -31, 4.3, NAVY) + L("M-22 -43L-5 -38M22 -43L5 -38", NAVY, 4.5) + R(-19, -21, 14, 6, 2, NAVY) + R(5, -21, 14, 6, 2, NAVY) + L("M-7 -10Q2 -6 9 -12", NAVY, 3.5))],
    champ:["rare", () => pic().put("translate(0 -2) scale(.95)", cup())],
    flame5:["bronze", () => pic().add("M-22 -14C-32 -34 -12 -42 -10 -64 4 -55 8 -46 9 -36 14 -40 16 -44 16 -50 28 -38 32 -24 22 -12Z", g("hot"), P("M-12 -14C-18 -28 -6 -34 -4 -46 6 -36 6 -28 8 -22 12 -26 13 -28 14 -32 20 -24 18 -18 14 -12Z", "#FFE9AD")).add(C(0, 18, 36), g("cob"), L("M0 -18V54M-36 18H36M-25 -7Q-6 18 -25 43M25 -7Q6 18 25 43", NAVY, 3.5, O(.55)) + L("M-28 6A30 30 0 0 1 -10 -11", W, 5), S_COB, 3)],
    flame30:["rare", () => pic().add("M-11 10H11L6 64H-6Z", g("ice"), L("M-4 22L-2 54", W, 4)).add(G("translate(0 -20) scale(.52)", P(FL)), g("cob"), G("translate(0 -20) scale(.52)", P(FL, SKY, 'transform="translate(1 4) scale(.8)"') + P(FL, W, 'transform="translate(2 9) scale(.56)"'))).add("M-26 2H26Q30 2 28 7L18 22H-18L-28 7Q-30 2 -26 2Z", g("gold"), "", S_GOLD, 3)],
    shift:["silver", () => pic().add(G("rotate(6)", P("M-34 -58H24L42 -40V50Q42 57 35 57H-34Q-41 57 -41 50V-51Q-41 -58 -34 -58Z")), g("ice"), G("rotate(6)", P("M-34 -58H24L42 -40V-28H-41V-51Q-41 -58 -34 -58Z", g("cob")) + C(-24, -43, 9, W) + L("M-24 -48V-43L-20 -41", NAVY, 3) + L("M-7 -43H14", W, 5) + [0, 1, 2, 3].map(i => L(`M-31 ${-13 + i * 18}H${i % 2 ? 0 : 6}`, SKY, 5) + C(25, -13 + i * 18, 7.5, NAVY) + L(`M20 ${-15 + i * 18}A6 6 0 0 1 30 ${-15 + i * 18}`, "#050A2C", 2)).join("")), S_ICE, 4)],
    mind:["gold", () => pic().add("M-36 36H36L46 52Q48 58 42 58H-42Q-48 58 -46 52Z", g("cob"), L("M-32 46H-8", W, 4, O(.6))).add(C(0, -8, 48), g("sky"), C(0, -10, 38, W, O(.35)) + P("M-39 20C-36 8 -28 3 -16 3L-19 -4C-25 -10 -27 -18 -25 -27 -21 -45 21 -45 25 -27 27 -18 25 -10 19 -4L16 3C28 3 36 8 39 20A48 48 0 0 1 -39 20Z", "#16237F") + P("M-17 -25Q0 -31 17 -25L16 -15Q0 -19 -16 -15Z", W) + L("M-19 -9H19M-14 -1H14M0 -21V-1M-19 -9L-14 -1M19 -9L14 -1", "#C9D5FF", 3.5) + P("M-3 -42H3V-31H-3Z", SKY) + L("M-39 -14A40 40 0 0 1 -20 -43", W, 7) + P(spark(35, -30, 9), W))],
    lie:["gold", () => pic().add(R(-60, -34, 120, 76, 10), g("ice"), L("M-60 -15H60M-60 4H60M-60 23H60M-36 -34V42M-12 -34V42M12 -34V42M36 -34V42", "#B6C5FF", 2) + L("M-54 6H-40L-30 -18 -18 28 -4 -26 8 22 18 2H26", COB, 6), S_ICE, 4).add("M22 2L44 -56 54 -52 32 6Z", g("silver")).add(C(50, -52, 11), g("cob"))],
    grid:["gold", () => pic().add("M-30 -12V-30A30 30 0 0 1 30 -30V-12H16V-30A16 16 0 0 0 -16 -30V-12Z", g("silver")).add(R(-43, -16, 86, 74, 14), g("cob"), [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => R(-34 + i % 3 * 24, -8 + (i / 3 | 0) * 20.5, 20, 17, 5, g("grn"))).join("") + C(0, 19, 5, NAVY) + P("M-2.5 20H2.5L4.5 28H-4.5Z", NAVY), S_COB, 4)],
    unbeaten:["rare", () => pic().wire("M44 24H60V-14").add(C(60, -20, 10.5), g("hot"), C(56.5, -23.5, 3, W, O(.8))).put("translate(-4 -41) scale(.98)", crown()).add(R(-56, -24, 104, 68, 15), g("gold"), R(-47, -14, 86, 46, 8, NAVY) + N("82", -23, 22, 38, W) + N("0", 21, 22, 38, "#FFD36B") + R(-1, -14, 3.5, 46, 0, g("gold")) + L("M-49 -13Q-48 -19 -41 -19H-20", W, 3.5, O(.75)) + [-38, -20, -2, 16, 34].map(x => C(x - 2, 36.6, 2.2, W)).join(""), S_GOLD, 5).add(R(-61, 43, 114, 13, 6.5), g("cob"), "", S_COB, 3)],
    mile:["gold", () => pic().wire("M-6 -38V-66", W, 3).add("M-6 -68L22 -59 -6 -48Z", g("grn")).add("M-62 42L-13 -34Q-6 -44 1 -34L20 -4 28 -13Q32 -17 36 -11L58 42Z", g("cob"), P("M-13 -34Q-6 -44 1 -34L14 -13 4 -7 -4 -17 -13 -6 -26 -13Z", W) + P("M1 -34L20 -4 28 -13Q32 -17 36 -11L58 42H10Z", NAVY, O(.28))).add("M-54 54A15 15 0 0 1 -48 26 21 21 0 0 1 -10 22 17 17 0 0 1 18 28 16 16 0 0 1 46 30 13 13 0 0 1 54 54Z", g("ice"), "", S_ICE, 3)],
    run5:["silver", () => pic().add(G("translate(0 6) scale(.8 .72)", P(FL)), g("hot"), G("translate(0 10) scale(.66 .58)", P(FL, "#FFD36B"))).add("M-27 26V-22A6.5 6.5 0 0 1 -14 -22V-34A6.5 6.5 0 0 1 -1 -34V-37A6.5 6.5 0 0 1 12 -37V-30A6.5 6.5 0 0 1 25 -30V2L34 -8A7 7 0 0 1 45 1L28 30Q20 46 2 46 -27 46 -27 26Z", g("ice"), L("M-14 -20V0M-1 -28V-1M12 -26V0", NAVY, 3.5) + L("M-16 14Q0 6 14 18", SKY, 4))],
    run10:["rare", () => pic().add(C(0, -54, 17), g("hot"), L("M0 -71V-37M-17 -54H17", NAVY, 3, O(.55))).add("M-27 -38H27L17 -11 11 -16 5 -9 0 -15 -5 -9 -11 -16 -17 -11Z", "#EAF0FF", L("M-15 -38L-8 -16M0 -38V-16M15 -38L8 -16M-24 -28H24", "#6C86FF", 2.5)).add(R(-34, -44, 68, 9, 4.5), g("sky")).put("", tok(0, 31, 30, "ice", "sleep")).on(num("Z", 40, 14, 22, 6) + num("Z", 54, -8, 30, 6))],
    hit:["bronze", () => pic().add(G("rotate(-8) translate(-8 -4)", P(PAPER)), g("ice"), G("rotate(-8) translate(-8 -4)", R(-28, -34, 40, 7, 3.5, COB) + R(-28, -20, 52, 6, 3, "#B6C5FF") + R(-28, -8, 46, 6, 3, "#B6C5FF") + R(-28, 4, 30, 6, 3, "#B6C5FF"))).add(C(18, 18, 31), g("grn"), ck(18, 18, 1.6, 11), S_GRN, 4)],
    six:["rare", () => pic().add("M-64 0C-44 -34 -22 -46 0 -46S44 -34 64 0C44 34 22 46 0 46S-44 34 -64 0Z", W, P("M-64 0C-44 -34 -22 -46 0 -46S44 -34 64 0C44 -20 22 -30 0 -30S-44 -20 -64 0Z", SKY, O(.5)) + C(0, 2, 36, g("cob")) + C(0, 2, 27, NAVY) + N("6", 0, 19, 48, W) + C(-17, -16, 6, W))],
    goblin:["gold", () => { const arm = "M-46 6C-58 18 -56 36 -40 42 -30 46 -18 42 -12 36L-18 26C-26 32 -36 30 -36 22 -36 16 -32 12 -26 10Z";
      return pic().add("M-24 -24L-68 -50Q-66 -14 -24 -4ZM24 -24L68 -50Q66 -14 24 -4Z", g("grn"), P("M-28 -20L-58 -39Q-53 -18 -28 -10ZM28 -20L58 -39Q53 -18 28 -10Z", S_GRN, O(.75))).add("M-34 -22C-34 -48 -20 -58 0 -58S34 -48 34 -22 18 13 0 13 -34 2 -34 -22Z", g("grn"), E(-13, -26, 10.5, 11.5, W) + E(13, -26, 10.5, 11.5, W) + C(-9, -21, 5, NAVY) + C(9, -21, 5, NAVY) + L("M-26 -41L-6 -34M26 -41L6 -34", NAVY, 5) + P("M-19 -7Q0 -1 19 -7 15 9 0 9T-19 -7Z", NAVY) + P("M-11 -5.5L-7 2 -3 -4ZM11 -5.5L7 2 3 -4Z", W) + L("M-22 -46Q-14 -53 -4 -53", W, 4, O(.8)))
      .add(E(-28, 50, 22, 10) + E(28, 50, 22, 10) + E(0, 52, 22, 10), g("gold"), "", S_GOLD, 5).put("", coin(-23, 32, 19, -14)).put("", coin(23, 32, 19, 14)).put("", coin(0, 26, 22)).add(`${P(arm)}<g transform="scale(-1 1)">${P(arm)}</g>`, g("grn")); }],
    broke:["bronze", () => pic().put("translate(9 -40)", moth("ice")).add("M-50 6L-40 -10H44L52 6Z", NAVY).add(R(-56, 2, 112, 50, 13), g("cob"), L("M-46 12H46", W, 2.5, 'stroke-dasharray="5 6" opacity=".6"'), S_COB, 4).add(R(26, 16, 38, 22, 9), g("sky"), C(39, 27, 5, NAVY))],
    cheese:["gold", () => pic().add("M-56 6L30 -30Q50 -24 54 6V40Q54 46 48 46H-50Q-56 46 -56 40Z", g("gold"), P("M-56 6L30 -30Q50 -24 54 6Z", "#FFF3BF") + E(-30, 26, 11, 9, "#DB8A10") + C(8, 22, 7, "#DB8A10") + E(34, 34, 11, 9, "#DB8A10") + E(-4, 40, 7, 5, "#DB8A10") + E(14, -8, 9, 4, "#F0B53A"), S_GOLD, 4).put("translate(14 -40) rotate(8) scale(.9)", crown())],
    ring:["silver", () => { const k = pic().wire("M28 14C62 0 58 -36 0 -36S-60 2 -30 20", SKY, 6).put("translate(-2 18) rotate(-10) scale(1.05)", whistle("ice", S_ICE)); [-130, -110, -90, -70, -50].forEach(a => k.add(star(68 * Math.cos(a * Math.PI / 180), 12 + 68 * Math.sin(a * Math.PI / 180), 11), W)); return k; }],
    mouth:["bronze", () => pic().add("M-28 -64H40Q52 -64 52 -53V-34Q52 -23 40 -23H10L-2 -6V-23H-28Q-40 -23 -40 -34V-53Q-40 -64 -28 -64Z", g("ice"), N("@#!?", 6, -33, 32, NAVY)).add("M-34 6H34L28 52Q27 58 20 58H-20Q-27 58 -28 52Z", g("sky"), L("M-17 20L-14 47M0 20V47M17 20L14 47", S_SKY, 5)).add(R(-40, -1, 80, 13, 6), g("silver"), L("M-32 4H-10", W, 3)).add(G("rotate(48 50 0)", R(44, -16, 13, 60, 6) + R(56, 5, 9, 18, 4)), g("silver"))],
  };
  const RIM = {bronze:S_BRZ, silver:"#46548A", gold:S_GOLD, rare:COB};
  /* the shared medal: twelve scallops of metal around blue enamel. The rare one is a burst of ice */
  const SCAL = (() => { let d = ""; for (let i = 0; i <= 14; i++){ const t = i * Math.PI / 7, x = (100 + 80 * Math.sin(t)).toFixed(1), y = (100 - 80 * Math.cos(t)).toFixed(1); d += i ? `A21 21 0 0 1 ${x} ${y}` : `M${x} ${y}`; } return d + "Z"; })(), BURST = star(100, 100, 92, .84, 14);
  const ring14 = f => { let d = ""; for (let i = 0; i < 14; i++) d += f(i * Math.PI / 7); return d; }, pt = (t, r) => (100 + r * Math.sin(t)).toFixed(1) + " " + (100 - r * Math.cos(t)).toFixed(1);
  const FACET = ring14(t => `M100 100L${pt(t, 92)}L${pt(t + Math.PI / 14, 77.3)}Z`), RAYS = [0, 1, 2, 3, 4, 5, 6, 7].map(i => `M100 100L${pt(i * Math.PI / 4 - .16, 66)}L${pt(i * Math.PI / 4 + .16, 66)}Z`).join("");
  A.sheen = () => { put(`<clipPath id="s-scal">${P(SCAL)}</clipPath>`); return `<g clip-path="url(#s-scal)">${P("M0 118L118 0H150L0 150ZM60 200L200 60V72L72 200Z", W, O(.38))}</g>`; };
  function medal(m){ const x = m === "rare", d = x ? BURST : SCAL; return P(d, RIM[m], 'transform="translate(0 5)"') + P(d, x ? g("ice") : g(m)) + (x ? P(FACET, "#5670F5", O(.42)) : L(ring14(t => `M${pt(t + Math.PI / 14, 83)}v.01`), W, 6, O(.5)) + U("sheen")) + C(100, 100, 70, RIM[m]) + C(100, 101.5, 66, g(x || m === "silver" ? "cob" : "nav")) + P(RAYS, W, O(.08)) + L("M43 80A60 60 0 0 1 76 45", W, 5, O(.45)); }

  /* ---------- the ten levels ---------- */
  const SH = "M100 34C117 46 139 51 158 51 163 51 166 54 166 59V98C166 137 139 162 104 177Q100 179 96 177C61 162 34 137 34 98V59C34 54 37 51 42 51 61 51 83 46 100 34Z";
  const WING = "M64 72C44 70 22 60 5 36 2 56 8 70 18 79 12 79 9 77 6 75 9 92 19 102 31 106 26 107 22 106 19 105 26 119 42 128 64 128Z";
  const wings = (k, f, y = 0) => { const one = P(WING), lines = L("M18 79C32 87 46 89 60 88M31 106C42 109 52 109 60 107", NAVY, 3.5, O(.55)); return k.add(G(`translate(0 ${y})`, one + `<g ${FLIP}>${one}</g>`), g(f), G(`translate(0 ${y})`, lines + `<g ${FLIP}>${lines}</g>`)); };
  const LEAF = "M0 4C-10 -5 -9 -21 0 -33 9 -21 10 -5 0 4Z";
  const laurel = (k, f) => { let d = ""; for (let i = 0; i < 6; i++){ const a = 104 + i * 25, t = a * Math.PI / 180; d += G(`translate(${(100 + 74 * Math.cos(t)).toFixed(1)} ${(106 + 74 * Math.sin(t)).toFixed(1)}) rotate(${a + 180 - 24}) scale(${1.08 - i * .05})`, P(LEAF)); } return k.add(d + `<g ${FLIP}>${d}</g>`, g(f)); };
  function plate(k, m, side, f, z = 1, y = 0){ const t = `translate(${100 - 100 * z} ${y + 105 - 105 * z}) scale(${z})`, p = P(SH), q = `translate(${100 - 100 * z * .79} ${y + 104 - 105 * z * .79}) scale(${(z * .79).toFixed(3)})`;
    return k.add(G(t, p), g(m), G(q, P(SH, side, 'transform="translate(0 -3)"') + P(SH, g(f)) + P("M34 59Q34 51 42 51C61 51 83 46 100 34L60 162C44 148 34 126 34 98Z", W, O(.1))) + G(t, L("M42 92V63Q42 59 46 59C66 58 84 53 98 44", W, 4, O(.85))), side, 6); }
  const goat = () => pic().add("M-7 -30C-14 -44 -20 -60 -38 -70 -56 -78 -72 -64 -66 -42 -60 -54 -50 -56 -42 -50 -32 -44 -28 -34 -24 -22ZM7 -30C14 -44 20 -60 38 -70 56 -78 72 -64 66 -42 60 -54 50 -56 42 -50 32 -44 28 -34 24 -22Z", g("gold"), L("M-26 -46L-18 -54M-38 -54L-34 -65M-52 -58L-54 -68M26 -46L18 -54M38 -54L34 -65M52 -58L54 -68", S_GOLD, 3.5))
    .add("M-22 -16C-36 -24 -52 -22 -61 -11 -50 1 -34 1 -21 -5ZM22 -16C36 -24 52 -22 61 -11 50 1 34 1 21 -5Z", g("ice"), P("M-28 -13C-36 -17 -46 -16 -52 -11 -44 -5 -34 -5 -27 -8ZM28 -13C36 -17 46 -16 52 -11 44 -5 34 -5 27 -8Z", SKY))
    .add("M-11 40C-10 56 -5 64 1 74 5 64 10 56 11 40Z", g("sky")).add("M-25 -22C-29 -6 -24 14 -18 30 -14 43 -8 48 0 48S14 43 18 30C24 14 29 -6 25 -22 18 -38 -18 -38 -25 -22Z", g("ice"), P("M-17 24Q0 12 17 24 14 44 0 45T-17 24Z", "#C9D5FF") + L("M-6 28L-3 31M6 28L3 31", NAVY, 3.5) + L("M-9 38Q1 42 10 35", NAVY, 3.5) + P("M-21 -6H-6A7.5 7.5 0 0 1 -21 -6ZM6 -6H21A7.5 7.5 0 0 1 6 -6Z", W, LINE(3)) + R(-16, -5, 7, 4, 1, NAVY) + R(9, -5, 7, 4, 1, NAVY) + L("M-23 -11L-5 -7M23 -11L5 -7", NAVY, 5)).add("M-12 -30Q-14 -44 0 -48 14 -44 12 -30 7 -24 4 -16 0 -22 -4 -16 -7 -24 -12 -30Z", g("ice"));
  const LEVEL = [["Rookie", k => plate(k, "bronze", S_BRZ, "nav", .86).put("translate(97 100) rotate(-12) scale(.86)", whistle("sky", S_SKY))],
    ["Benchwarmer", k => plate(k, "bronze", S_BRZ, "cob", .92).put("translate(100 104)", pic().add("M-38 28H38Q43 28 43 33V40H-43V33Q-43 28 -38 28Z", g("hot")).add("M-7 -44H7Q10 -44 11 -41L29 28H-29L-11 -41Q-10 -44 -7 -44Z", g("hot"), P("M-15 -24H15L20 -6H-20ZM-24 9H24L28 24H-28Z", W)))],
    ["Backup", k => plate(k, "silver", S_SIL, "nav", .96).put("translate(100 103) rotate(-6)", pic().add(R(-33, -38, 66, 82, 9), g("bronze"), R(-26, -30, 52, 67, 4, W) + L("M-16 -8L-8 0M-8 -8L-16 0M8 18L16 26M16 18L8 26", COB, 4.5) + C(12, -5, 5.5, "none", 'stroke="#3C57F3" stroke-width="4"') + L("M-12 26Q-14 10 4 8M-2 2L5 8 -2 14", NAVY, 4), S_BRZ, 3).add(R(-16, -46, 32, 16, 6), g("silver")))],
    ["Starter", k => plate(k, "silver", S_SIL, "cob").put("translate(54 62) scale(.92)", pic().add(P(J), g("ice"), U("j-ice") + T("1", 49, 76, 52, "#2437C9"))).add(star(100, 32, 20), W)],
    ["Captain", k => plate(k, "gold", S_GOLD, "nav").on(num("C", 100, 130, 96, 9, N)).add(star(100, 154, 11) + star(74, 142, 9) + star(126, 142, 9), W).add(star(100, 30, 18) + star(64, 40, 13) + star(136, 40, 13), g("gold"))],
    ["All Star", k => plate(wings(k, "ice", 2), "gold", S_GOLD, "cob", .82, 4).add(star(100, 104, 38, .5), W, "", S_ICE, 4).add(star(100, 34, 19), g("gold"))],
    ["Superstar", k => plate(laurel(k, "ice"), "sky", S_SKY, "nav", .8, -4).put("translate(100 100)", pic().add(star(-20, 6, 26, .5) + star(20, 6, 26, .5), W, "", S_ICE, 3).add(star(0, -12, 32, .5), g("gold"), "", S_GOLD, 3)).add(star(100, 28, 15), W)],
    ["MVP", k => plate(wings(k, "sky", 4), "cob", S_COB, "ink", .84, 8).on(num("MVP", 98, 126, 41, 7)).put("translate(100 40) scale(1.08)", crown()).add(star(100, 154, 12), W)],
    ["Hall of Famer", k => plate(wings(k, "ice", 0), "ice", S_ICE, "cob", .86, 6).put("translate(100 104)", pic().add("M-26 34H26V40H36V55H-36V40H-26Z", g("nav"), R(-15, 43.5, 30, 8, 2.5, g("gold"))).add("M-33 37C-33 16 -18 8 0 8S33 16 33 37Z", g("bronze"), L("M-24 30C-23 22 -19 18 -13 16", W, 4, O(.6)) + L("M-9 10L0 20 9 10", S_BRZ, 3.5)).add(C(0, -14, 27), g("bronze"), G(at(0, -14, 0, .66), P("M-27 -7H-3A12 12 0 0 1 -27 -7ZM3 -7H27A12 12 0 0 1 3 -7Z", "#FFD9B0") + L("M-28 -8H-2M2 -8H28M-12 17Q4 25 17 12", S_BRZ, 6) + P("M-39 -8C-42 -38 -20 -40 0 -40S42 -38 39 -8C36 -18 30 -24 20 -24 6 -20 -10 -30 -22 -22 -32 -20 -36 -16 -39 -8Z", S_BRZ, O(.6)) + L("M-26 -27Q-19 -33 -9 -34", W, 5, O(.6))))).add(star(100, 28, 15) + star(68, 36, 11) + star(132, 36, 11), g("gold"))],
    ["GOAT", k => { const t = "translate(100 60) scale(.68 .56)"; k.add(G(t, P(FL)), g("cob"), G(t, `<g class="s-lick">${P(FL, SKY, 'transform="translate(1 4) scale(.78)"') + P(FL, W, 'transform="translate(2 9) scale(.52)"')}</g>`));
      return plate(wings(wings(k, "gold", 0), "ice", 17), "gold", S_GOLD, "nav", .86, 13).put("translate(100 111) scale(1.02)", goat()); }]];

  /* ---------- trophies and moments ---------- */
  const heat = [[3, "hot", "#FFB03A", "#FFE9AD", .84], [7, "hot", "#FFD36B", "#FFF7D6", .94], [14, "hot", "#FFE08A", W, 1.02], [30, "gas", "#B9A8FF", W, 1.08], [100, "cob", SKY, W, 1.12], [1e9, "sky", "#DCE5FF", W, 1.15]];
 
  const ONE = {
    trophy:() => { const hand = "M62 46C28 32 14 56 22 80 30 102 52 112 74 114L70 99C54 97 42 88 37 74 32 58 42 48 62 60Z";
      return [glow("y", 100, 88, 100, .7) + G("", bit(26, 20, 24, SKY) + bit(177, 22, -30, "#45E7A2") + bit(16, 134, -20, "#45E7A2") + bit(184, 130, 35, SKY) + bit(34, 166, 40, "#EAF0FF") + bit(170, 168, -15, "#EAF0FF") + bit(6, 44, -40, "#EAF0FF") + bit(194, 58, 50, "#EAF0FF"), 'class="s-pulse"'), pic().add("M62 46C28 32 14 56 22 80 30 102 52 112 74 114H126C148 112 170 102 178 80 186 56 172 32 138 46Z", NAVY).add(`${P(hand)}<g ${FLIP}>${P(hand)}</g>`, g("gold"), L("M29 74C24 58 30 48 44 47M171 74C176 58 170 48 156 47", W, 4, O(.75)))
        .add("M86 122H114L122 150H78Z", g("gold"), P("M104 122H114L122 150H110Z", S_GOLD, O(.45))).add(R(84, 116, 32, 12, 6), g("gold"))
        .add("M54 34H146C147 76 138 112 100 122 62 112 53 76 54 34Z", g("ice"), P("M126 34H146C147 76 138 112 100 122 118 108 127 76 126 34Z", "#6C86FF", O(.5)) + P("M112 34H119C119 74 114 100 100 118 108 98 112 70 112 34Z", W, O(.8)) + L("M67 48C67 70 72 88 82 100", W, 7))
        .add(P(star(96, 74, 23, .5)), g("gold"), "", S_GOLD, 3).add(E(100, 32, 53, 13), g("gold"), E(100, 31, 43, 7.5, NAVY) + P("M57 31A43 7.5 0 0 1 143 31 60 9 0 0 0 57 31Z", "#C67A08"), S_GOLD, 5).add(R(66, 146, 68, 14, 5), g("cob"), L("M74 152H92", W, 3, O(.7))).add(R(52, 158, 96, 27, 8), g("nav"), R(72, 164, 56, 15, 4, g("gold")) + N("CHAMP", 100, 176, 14, "#7A4302", 'letter-spacing=".5"'), S_NAV, 4).add(P(spark(150, 52, 12)), W)]; },
    shield:() => [glow("g"), plate(pic(), "ice", S_ICE, "grn", 1).on(ck(100, 104, 2.6, 19))],
    crown:() => [glow("y", 100, 100, 95, .55) + P(spark(24, 40, 12) + spark(178, 160, 9), "#FFF3BF", 'class="s-pulse"'), pic().put("translate(100 104) scale(2.3)", crown()).add(C(100, 121, 9) + C(65, 124, 7) + C(135, 124, 7), g("cob"), C(97, 118, 2.5, W) + C(63, 122, 2, W) + C(133, 122, 2, W))],
    gift:() => [glow("b"), '<g class="s-shake">', pic().add("M98 52C84 20 48 16 44 34 42 52 72 58 98 56ZM102 52C116 20 152 16 156 34 158 52 128 58 102 56Z", g("ice"), E(68, 38, 10, 6, NAVY, 'transform="rotate(20 68 38)"') + E(132, 38, 10, 6, NAVY, 'transform="rotate(-20 132 38)"')).add(R(34, 84, 132, 92, 13), g("cob"), R(86, 84, 28, 92, 0, g("ice")), S_COB, 5).add(R(24, 56, 152, 36, 11), g("sky"), R(84, 56, 32, 36, 0, g("ice")) + L("M34 66H70", W, 5, O(.8)), S_SKY, 4), "</g>"],
    lock:() => [glow("b"), pic().add("M60 92V66A40 40 0 0 1 140 66V92H118V66A18 18 0 0 0 82 66V92Z", g("silver"), L("M69 84V66A31 31 0 0 1 84 40", W, 5)).add(R(38, 84, 124, 92, 24), g("cob"), C(100, 122, 14, NAVY) + P("M94 126H106L112 154H88Z", NAVY) + L("M50 112V106Q50 96 60 96H78", W, 6, O(.8)), S_COB, 6)],
    megaphone:() => [glow("b"), L("M170 40L186 30M176 72H194M172 104L186 114", ICE, 8, 'class="s-rush"'), pic().put("rotate(-16 100 100) translate(-6 2)", pic().add("M50 116L62 168Q64 176 72 176H84Q92 176 90 168L80 116Z", g("nav")).add("M66 70L142 30V156L66 118Z", g("ice"), P("M66 100L142 122V156L66 118Z", "#6C86FF", O(.45)) + L("M76 76L126 50", W, 6)).add("M40 68H72V120H40Q22 120 22 94T40 68Z", g("cob"), L("M34 84Q36 78 44 78", W, 5, O(.8))).add(E(142, 93, 16, 64), g("sky"), E(144, 93, 9.5, 51, NAVY) + E(147, 93, 5, 22, COB)))],
  };

  /* ---------- empty screens: wider, 240 by 180, with the little guy in them ---------- */
  const floor = (y = 158, w = 96) => E(120, y, w, 14, "#050A2C", O(.45)) + E(120, y - 2, w * .82, 9, "#6C86FF", O(.22));
  const foot = (x, y, z, r) => G(at(x, y, r, z), P(FOOT, g("sky")) + P(STRIPE, W) + L("M-13 -4H13M-8 -9V1M0 -9V1M8 -9V1", W, 3.5) + L("M-30 -8Q-20 -15 -8 -17", W, 4, O(.7)));
  /* A basketball where a football would be, for somebody who picked the NBA. Its pictures are kept under a name of their own */
  const hoops = () => { try { return !!(window.AR && AR.sport && AR.sport() === "nba"); } catch (_) { return false; } };
  const HOOP = (x, y, r) => G(`translate(${x} ${y}) rotate(-14) scale(${(r / 76).toFixed(3)})`, L("M0 -76V76M-76 0H76M-54 -54Q-14 0 -54 54M54 -54Q14 0 54 54", NAVY, 9) + L("M-62 -24A66 66 0 0 1 -18 -63", W, 11, O(.8)));
  const HB = (x, y, r) => pic().add(C(x, y, r), g("hot"), HOOP(x, y, r), "#A93A06", 4);
  const BOTH = {call:1, squares:1, perfect:1, blind:1, reel:1, party:1, watch:1, couch:1, playoffs:1, scores:1};      /* the game stickers with a ball or a shirt in them that both sports play */
  const EMPTY = {
    games:() => floor() + P("M36 18A24 24 0 1 0 58 52 21 21 0 0 1 36 18Z", g("ice")) + P(spark(76, 22, 6) + spark(14, 84, 5) + spark(222, 92, 7), MIST)
      + done(hoops() ? "e1n" : "e1", pic().put("", hoops() ? pic().add(C(168, 130, 28), g("hot"), HOOP(168, 130, 28), "#A93A06", 3) : pic().add(G(at(166, 134, -12, 1.05), P(FOOT)), g("sky"), foot(166, 134, 1.05, -12))).put("", tok(98, 112, 44, "cob", "sleep", 10)).put("", nightcap()))
      + G("", T("Z", 158, 50, 20, MIST) + T("Z", 178, 38, 28, "#DCE5FF") + T("Z", 206, 34, 38, W), 'class="s-pulse"'),
    friends:() => floor() + [30, 210].map(x => C(x, 114, 27, SKY, 'fill-opacity=".12" stroke="#A9BAFF" stroke-width="4.5" stroke-dasharray="9 9" stroke-linecap="round"') + L(`M${x - 11} 114H${x + 11}M${x} 103V125`, "#EAF0FF", 6)).join("") + done("e2", pic().put("", tok(120, 102, 48, "cob", "hope", -4))) + P(spark(30, 52, 8) + spark(206, 46, 10) + spark(74, 32, 6), MIST),
    slips:() => { const t = "translate(104 90) rotate(-5) scale(1.48)"; return floor() + L("M170 124Q198 130 188 104T204 72", MIST, 4, 'stroke-dasharray="1 10"') + done("e3", pic().add(G(t, P(PAPER)), g("ice"), G(t, P("M-34 -46H34Q40 -46 40 -40V-7H-40V-40Q-40 -46 -34 -46Z", g("cob")) + G("", E(-12, -29, 8, 9.5, W) + E(12, -29, 8, 9.5, W) + C(-8.5, -32, 4, NAVY) + C(15.5, -32, 4, NAVY), 'class="s-blink"') + L("M-5 -14Q1 -17 7 -14", NAVY, 3.5) + [1, 16].map(y => R(-31, y, 62, 11, 4, "none", 'stroke="#8EA4FF" stroke-width="2.4" stroke-dasharray="4.5 4"')).join("") + L("M-35 -30V-36Q-35 -41 -30 -41H-20", W, 3, O(.8))), S_ICE, 4)
      .put("translate(205 48)", moth("ice"))); },
    chat:() => floor(164) + L("M212 92L220 80M228 104L240 98", ICE, 6, 'class="s-rush"') + done("e4", pic().add("M32 12H140Q162 12 162 34V66Q162 88 140 88L144 108Q144 115 137 111L104 88H32Q10 88 10 66V34Q10 12 32 12Z", g("ice"), T("CHIRP", 85, 65, 42, COB) + L("M21 40Q21 23 38 23", W, 6), S_ICE, 5)
      .wire("M122 128C112 112 96 108 82 114M118 134C104 124 88 126 80 134", SKY, 3.5).wire("M144 156L136 170M164 158L160 172M204 112L226 170", "#6C86FF", 5).add("M134 140C140 116 176 116 202 128 220 137 230 148 234 156 212 166 150 168 134 154Z", g("sky"), L("M156 130C178 128 202 138 218 150M150 142C170 140 188 146 200 154", S_SKY, 3)).add("M172 152L196 106Q204 100 210 108L194 154Q182 162 172 152Z", g("cob")).add(C(130, 140, 18), g("cob"), C(125, 136, 8, W) + C(122, 138, 4, NAVY) + L("M118 149Q124 153 131 150", NAVY, 3.5))),
    search:() => floor() + done("e5", pic().put("", tok(108, 96, 52, "cob", "scan")).add("M160 124L174 111 210 146Q217 154 209 161T193 161Z", g("nav")).add(C(140, 88, 39), g("silver"), C(140, 88, 29, W) + C(137, 90, 17, g("cob")) + C(137, 90, 10, NAVY) + C(131, 83, 5, W) + P("M111 82A30 30 0 0 1 169 82Q140 68 111 82Z", SKY, O(.55)) + L("M106 80A35 35 0 0 1 122 58", W, 5))) + T("?", 34, 74, 46, MIST, 'transform="rotate(-14 34 60)"') + T("?", 206, 52, 34, "#DCE5FF", 'transform="rotate(12 206 40)"'),
    oops:() => floor() + done("e6", pic().add(G("rotate(-6 120 90)", R(50, 36, 140, 92, 18)), g("cob"), G("rotate(-6 120 90)", R(62, 48, 116, 68, 10, "#0E1A66") + L("M88 68L104 84M104 68L88 84M136 68L152 84M152 68L136 84M104 104Q120 92 136 104", MIST, 7) + L("M60 52Q60 44 68 43", W, 5)), S_COB, 7).wire("M186 122C214 126 212 150 188 150", "#6C86FF", 5).add(R(166, 141, 24, 18, 5) + R(156, 144, 12, 4, 1) + R(156, 152, 12, 4, 1), g("ice"))) + P(spark(142, 152, 10), "#FFD36B", 'class="s-pulse"') + P(spark(36, 48, 7) + spark(212, 40, 9), MIST),
    paper:() => floor() + done("e7", pic().put("", tok(120, 62, 45, "cob", "hope")).put("translate(120 62) rotate(-5) scale(1.12)", HATS.cap("nav")).add(G("rotate(-3 120 118)", P("M44 82Q82 72 120 82 158 72 196 82V152Q158 142 120 152 82 142 44 152Z")), g("ice"), G("rotate(-3 120 118)", P("M120 82Q158 72 196 82V152Q158 142 120 152Z", "#9FB1FA", O(.28)) + T("NO NEWS", 118, 112, 34, NAVY) + L("M54 86Q84 78 112 86M128 86Q156 78 186 86", NAVY, 3.5) + L("M54 124Q84 117 111 125M54 134Q84 127 100 132M129 125Q156 117 186 124M129 135Q156 127 170 129", "#8EA4FF", 4.5)), S_ICE, 4)
      .add(G(at(41, 124, 78, .8), P(HAND)) + G(at(200, 114, -78) + " scale(-.8 .8)", P(HAND)), W)) + P(spark(34, 48, 8) + spark(208, 40, 9) + spark(182, 20, 5), MIST),
    locker:() => floor(162, 104) + done("e8", pic().add("M66 12L24 28V170L66 158Z", g("sky"), L("M34 46L56 38M34 58L56 50M34 70L56 62", S_SKY, 5) + R(33, 98, 7, 20, 3.5, NAVY) + L("M30 34V60", W, 3.5, O(.7))).add(R(62, 10, 90, 150, 9), g("cob"), R(71, 20, 72, 131, 5, "#0E1A66") + P("M71 20H108L71 98Z", W, O(.07)) + L("M71 20L97 46M71 34Q82 33 85 20M71 46Q92 43 97 20", MIST, 2, O(.55)) + R(71, 50, 72, 7, 0, g("sky")) + G("translate(71 77) scale(.72)", P(J, "none", 'stroke="#A9BAFF" stroke-width="4.5" stroke-dasharray="7 7" stroke-linecap="round"')), S_COB, 5)
      .wire("M107 58V63Q113 66 107 71L82 85H132L107 71", "#EAF0FF", 4).put("translate(191 112) rotate(6) scale(-1 1)", tok(0, 0, 40, "vio", "hope")).put("translate(194 36) rotate(12) scale(.86)", moth("ice"))) + P(spark(228, 62, 7) + spark(12, 70, 6), MIST),
  };

  /* ---------- putting it on a page ---------- */
  const CSS = `.stk{display:block;width:100%;height:auto;overflow:visible}.s-cut{fill:var(--s-cut,#EAF0FF);stroke:var(--s-cut,#EAF0FF)}.s-bare{fill:var(--s-cut,transparent);stroke:var(--s-cut,transparent)}.s-glint{transform:translateX(-130px)}.s-t,.s-n{text-anchor:middle;user-select:none}.s-t{font-family:Saira,"Saira Condensed","Arial Narrow",sans-serif;font-weight:900;font-style:italic}.s-n{font-family:"Saira Condensed",Saira,"Arial Narrow",sans-serif;font-weight:800}`, MOVE = `@media (prefers-reduced-motion:no-preference){.s-lick,.s-pulse,.s-rush,.s-glint,.s-shake,.s-blink,.s-swim{animation:s-lick 1.3s ease-in-out 14;animation-play-state:var(--s-play,running);animation-delay:var(--s-d,0s);transform-box:fill-box;transform-origin:50% 100%}
.s-pulse{animation-name:s-pulse;animation-duration:2.8s;animation-iteration-count:6}.s-rush{animation-name:s-rush;animation-duration:1.5s;animation-iteration-count:8;transform-origin:50% 50%}.s-glint{animation-name:s-glint;animation-duration:4.8s;animation-iteration-count:4}.s-shake{animation-name:s-shake;animation-duration:3.6s;animation-iteration-count:5}.s-swim{animation-name:s-swim;animation-duration:9s;animation-iteration-count:3}.s-blink{animation-name:s-blink;animation-duration:4.2s;animation-iteration-count:7;transform-origin:50% 50%}
@keyframes s-lick{0%,to{transform:none}22%{transform:scale(1.04,.94) skewX(2.5deg)}48%{transform:scale(.96,1.05) skewX(-2deg)}74%{transform:scale(1.03,.97) skewX(-1.5deg)}}
@keyframes s-pulse{0%,to{opacity:1}50%{opacity:.45}}@keyframes s-rush{0%,to{opacity:1;transform:none}50%{opacity:.55;transform:scale(1.03,.86)}}
@keyframes s-glint{0%,60%{transform:translateX(-130px)}88%,to{transform:translateX(130px)}}@keyframes s-swim{0%,to{transform:none}47%{transform:translateX(-168px)}50%{transform:translateX(-168px) scaleX(-1)}97%{transform:scaleX(-1)}}@keyframes s-shake{0%,72%,to{transform:none}77%,87%{transform:rotate(-3.5deg)}82%,92%{transform:rotate(3.5deg)}}@keyframes s-blink{0%,92%,to{transform:none}96%{transform:scaleY(.08)}}.s-spin{animation:s-spin 3.4s ease-in-out 6;animation-play-state:var(--s-play,running);transform-box:fill-box;transform-origin:50% 50%}@keyframes s-spin{0%,52%,to{transform:none}64%{transform:translateY(-10px) scaleX(.1)}76%{transform:translateY(-15px) scaleX(-1)}88%{transform:translateY(-10px) scaleX(.1)}}#s-art,.s-rest{--s-play:paused}}`;
  function ready(){
    if (defs) return;
    const s = document.createElement("style"); s.id = "s-css"; s.textContent = CSS + MOVE; document.head.append(s);
    const b = document.createElement("div"); b.id = "s-art"; b.setAttribute("aria-hidden", "true"); b.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    b.innerHTML = `<svg xmlns="${NS}" width="0" height="0"><defs></defs></svg>`; defs = b.querySelector("defs"); (document.body || document.documentElement).prepend(b);
  }
  /* What moves inside a sticker (an eye, a flame, the lines of speed) is drawn by the page itself on every picture, all of them at once, also the ones far below. A cheap phone cannot do that and
     scroll: it cost half of the frames. So a sticker moves only while it is on the screen, and all of them hold still while the page moves under the finger, and go on from there. The pattern every
     sticker is drawn from (#s-art) is never seen and never moves. stir(node) is for a sticker that has just been drawn */
  const MOVES = /s-(?:lick|pulse|rush|glint|shake|blink|swim|spin)\b/, moves = {}, stirs = t => MOVES.test(t) || (t.match(/#s-[^"]+/g) || []).some(k => moves[k.slice(3)]), seen = new Set(), rest = (s, on) => s.classList.toggle("s-rest", on);
  let sight = null, still = 0;
  const stir = (s, t) => { if (!window.IntersectionObserver || !stirs(t)) return;
    if (!sight){ sight = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); rest(e.target, !e.isIntersecting || !!still); }), {rootMargin:"30px"});
      addEventListener("scroll", () => { if (still) clearTimeout(still); else seen.forEach(s => rest(s, true)); still = setTimeout(() => { still = 0; seen.forEach(s => rest(s, false)); }, 180); }, {passive:true}); }
    sight.observe(s); };
  function svg(cls, layers, w = 200, h = 200){
    ready(); const s = document.createElementNS(NS, "svg");
    for (const [k, v] of [["viewBox", `0 0 ${w} ${h}`], ["class", "stk stk--" + cls], ["aria-hidden", "true"], ["focusable", "false"]]) s.setAttribute(k, v);
    s.style.setProperty("--s-d", (-6 * Math.random()).toFixed(1) + "s"); s.innerHTML = layers.join(""); if (layers.length) stir(s, layers.join("")); return s;
  }
  const done = (k, p) => typeof p === "string" ? p : die(k, p.s, p.b);
  const keep = (k, make) => { if (!A[k]) A[k] = make; return U(k); };
  /* The pictures of the games are the big ones, and a page can have forty. The first few are drawn right away. The others stand there with their size, and the drawing goes in when they
     come near the screen, or when the phone has a moment, whatever is first. game(k, true): only when it comes near, for a long row nobody may ever swipe. drawIn(node) draws what is still missing in it at once, for whoever copies a sticker (image does it) */
  let quick = 6, eye = null, line = false; const late = new Map(), now_ = s => { const f = late.get(s); if (f){ late.delete(s); if (eye) eye.unobserve(s); const t = f(); s.innerHTML = t; stir(s, t); } }, drawIn = n => { for (const s of [...late.keys()]) if (n === s || (n && n.contains && n.contains(s))) now_(s); return n; };
  const shy = new WeakSet(), due = () => [...late.keys()].filter(s => !shy.has(s)), slack = () => { if (line || !due().length) return; line = true; const go = d => { line = false; let i = 0; for (const s of due()){ now_(s); if (++i > 11 || (d && d.timeRemaining && d.timeRemaining() < 6)) break; } slack(); }; if (window.requestIdleCallback) setTimeout(() => requestIdleCallback(go, {timeout:900}), 60); else setTimeout(go, 160); };
  const game = (k, only) => { const n = BOTH[k] && hoops() ? "-nba" : "", make = () => keep("g-" + (GAME[k] ? k : "knockout") + n, () => (GAME[k] || GAME.knockout)().map(p => done("g" + k + n, p)).join(""));
    if (quick-- > 0 || !window.IntersectionObserver) return svg("game", [make()]); const s = svg("game", []); late.set(s, make); eye = eye || new IntersectionObserver(l => { const t0 = performance.now(); l.forEach(e => { if (!e.isIntersecting) return; if (performance.now() - t0 < 12) now_(e.target); else setTimeout(now_, 0, e.target); }); }, {rootMargin:"300px 200px", scrollMargin:"0px 200px"}); if (only) shy.add(s); eye.observe(s); slack(); return s; };
  const level = n => { n = Math.max(1, Math.min(10, Math.round(+n) || 1)); return svg("level", [keep("l-" + n, () => (n > 5 ? glow(n > 9 ? "i" : "b", 100, 100, 100, .6) : "") + done("l" + n, LEVEL[n - 1][1](pic())))]); };
  function badge(k, got = true){
    if (!BADGE[k]) k = "new"; const [m, draw] = BADGE[k] || ["bronze", () => pic().add(star(0, 0, 44, .5), W, "", S_ICE, 4)], shape = m === "rare" ? BURST : SCAL;
    if (got) return svg("badge", [keep("b-" + k, () => { const p = draw(); return done("b" + k, {s:P(shape) + P(shape, "", 'transform="translate(0 5)"') + G("translate(100 100)", p.s), b:medal(m) + G("translate(100 100)", p.b)}); })]);
    return svg("badge stk--off", [keep("n-" + k, () => P(shape, NAVY, `fill-opacity=".5" ${OFF} stroke-width="3"`) + C(100, 100, 67, "none", 'stroke="#B2C4FF" stroke-opacity=".2" stroke-width="2.5"') + G("translate(100 100)", draw().b, O(.26)))]);
  }
  const one = k => () => svg(k, [keep("m-" + k, () => ONE[k]().map(p => done("m" + k, p)).join(""))]);
  function flame(days = 1){
    days = +days || 0; const i = heat.findIndex(h => days < h[0]), [, a, b, c, z] = heat[i], off = !(days > 0), k = off ? "off" : i;
    return svg("flame", [keep("fl-" + k, () => { const q = +(z * .93).toFixed(3), t = `translate(98 ${(190 - 60 * q).toFixed(1)}) scale(${q})`;
      return off ? G(t, P(FL, NAVY, `fill-opacity=".5" ${OFF} stroke-width="4"`) + P(FL, "#B2C4FF", 'opacity=".14" transform="translate(2 14) scale(.54)"')) : glow(i > 2 ? "b" : "o", 100, 108, 98, .75) + (i > 4 ? P(spark(30, 74, 13) + spark(172, 50, 11) + spark(180, 128, 8), W, 'class="s-pulse"') : "") + die("fl" + k, G(t, P(FL)), G(t, P(FL, g(a)) + `<g class="s-lick">${P(FL, b, 'transform="translate(1 6) scale(.78)"') + P(FL, c, 'transform="translate(2 14) scale(.54)"')}</g>`)); })]);
  }
  /* a pile that grows with the count: up to five it is that many coins, after that it climbs slowly */
  function coins(n = 1){
    n = Math.max(1, +n || 1); const k = n <= 5 ? Math.round(n) : Math.min(20, Math.round(4 + 1.95 * Math.log2(n / 5)));
    return svg("coins", [keep("cs-" + k, () => {
      const lay = (x, y) => pic().add(P(`M${x - 34} ${y}V${y + 13}A34 14 0 0 0 ${x + 34} ${y + 13}V${y}A34 14 0 0 0 ${x - 34} ${y}Z`), g("amber"), P(`M${x + 8} ${y + 14}V${y + 27}A34 14 0 0 0 ${x + 34} ${y + 13}V${y}Z`, S_GOLD, O(.5)) + L(`M${x - 24} ${y + 11}V${y + 20}M${x - 10} ${y + 15}V${y + 24}M${x + 6} ${y + 16}V${y + 24}`, "#FFF3BF", 3, O(.75)) + E(x, y, 34, 14, g("gold")) + E(x, y, 24, 8.5, "#C67A08") + E(x, y + 1.5, 23, 7.5, "#FFC741"));
      const spots = [[100, 1, 0], [100, 1, 1], [46, 1, 0], [100, 1, 2], [154, 1, 0], [46, 1, 1], [73, 0, 1], [100, 1, 3], [154, 1, 1], [127, 0, 2], [73, 0, 2], [46, 1, 2], [127, 0, 3], [73, 0, 3], [154, 1, 2], [100, 1, 4], [73, 0, 4], [127, 0, 4], [127, 0, 5], [73, 0, 5]].slice(0, Math.max(1, k - (k > 2)));
      const p = pic(); spots.sort((a, b) => a[1] - b[1] || a[2] - b[2]).forEach(([x, f, l]) => p.put("", lay(x, (f ? 152 : 134) - l * 17)));
      if (k > 2) p.put("", coin(k > 4 ? 148 : 122, 160, 25, 12)); if (k > 11) p.add(P(spark(30, 60, 13) + spark(172, 40, 16)), W);
      const z = k < 3 ? 1.7 : k < 5 ? 1.3 : 1, q = pic().put(`translate(${100 - 100 * z} ${184 - 186 * z}) scale(${z})`, p); return glow("y", 100, 124, 96, .55) + done("cs" + k, q); })]);
  }
  const shine = (d, band) => { if (!made.shine){ made.shine = 1; put(`<clipPath id="s-shine">${d}</clipPath>`); } return `<g clip-path="url(#s-shine)">${P(band, W, 'class="s-glint" opacity=".5"')}</g>`; };
  const coin1 = () => svg("coin", [keep("m-coin", () => glow("y", 100, 100, 98, .5) + done("mcoin", coin(100, 98, 76)) + shine(C(100, 98, 76), "M84 0H118L98 200H64Z"))]);
  /* a rubber stamp: the box follows the length of the word */
  function stamp(text = "Exiled"){
    const t = String(text).toUpperCase().replace(/[<>&]/g, ""), w = Math.max(120, Math.round(t.length * 33 + 52)), h = 92;
    if (!made.worn){ made.worn = 1; put(`<pattern id="s-inkp" width="120" height="86" patternUnits="userSpaceOnUse">${R(0, 0, 120, 86, 0, W)}${P("M14 9l5 2-2 4-5-2ZM41 30l3 1-1 5-4-2ZM70 12l2 4-5 1ZM98 40l6 1-3 4ZM24 58l4 3-6 2ZM58 70l7-1-4 4ZM88 64l3 5-6-1ZM109 16l4 1-2 5ZM6 40l3 3-4 2ZM49 49l2 2-3 1ZM80 27l3 1-2 2ZM33 77l4 1-3 3ZM112 72l3 2-4 2ZM64 38l1 3-3-1ZM16 27l2 1-2 2Z")}${L("M2 20L22 24M50 6L66 3M84 50L104 54M30 44L40 42M70 82L92 78", "#000", 1.4)}</pattern><mask id="s-worn" maskUnits="userSpaceOnUse" x="-60" y="-60" width="2000" height="400"><rect x="-60" y="-60" width="2000" height="400" fill="url(#s-inkp)"/></mask>`); }
    return svg("stamp", [`<g transform="rotate(-7 ${w / 2} ${h / 2 + 14})" mask="url(#s-worn)" stroke-linejoin="round">` + R(8, 20, w - 16, h - 12, 14, "none", 'stroke="#F2402C" stroke-width="9"') + R(20, 32, w - 40, h - 36, 6, "none", 'stroke="#F2402C" stroke-width="3"') + `<text class="s-t" x="${w / 2 - 2}" y="81" font-size="56" fill="#F2402C" textLength="${w - 62}" lengthAdjust="spacingAndGlyphs">${t}</text></g>`], w, h + 28);
  }

  /* a guy for everybody: the same person always gets the same color, hat and extra, and the mood is up to the page */
  const HATS = {
    band:f => pic().add("M30 -26L52 -34 48 -22 56 -12 34 -16Z", g(f)).add("M-38 -13Q0 -29 38 -13L35 -27Q0 -43 -35 -27Z", g(f), L("M-24 -25Q-10 -31 4 -32", W, 3, O(.7))),
    cap:f => pic().add("M-37 -19C-40 -58 38 -58 37 -21 50 -22 59 -16 61 -9 44 -15 18 -19 -37 -19Z", g(f), L("M-26 -31Q-22 -42 -8 -45", W, 5, O(.75)) + L("M10 -47Q18 -35 17 -22", NAVY, 3, O(.4)) + C(0, -48, 4, NAVY)),
    back:f => pic().add("M-37 -15C-40 -56 40 -56 37 -15Q0 -29 -37 -15Z", g(f), L("M-26 -28Q-22 -40 -8 -43", W, 5, O(.75))).add("M-17 -24Q0 -42 17 -24 0 -31 -17 -24Z", NAVY).add("M-36 -13Q0 -27 36 -13L35 -21Q0 -35 -35 -21Z", W),
    beanie:f => pic().add(C(2, -55, 9), W).add("M-35 -24C-32 -60 34 -60 35 -24Q0 -40 -35 -24Z", g(f)).add("M-39 -12Q0 -29 39 -12L37 -27Q0 -44 -37 -27Z", W, L("M-20 -33V-22M-4 -36V-25M12 -35V-24M27 -31V-21", MIST, 3)),
    phones:f => pic().wire("M-42 -4C-46 -62 46 -62 42 -4", "#EAF0FF", 7).add(R(-53, -16, 17, 32, 8) + R(36, -16, 17, 32, 8), g(f)),
    hawk:f => pic().add("M-15 -34L-24 -52 -11 -49 -8 -67 2 -53 13 -66 13 -50 26 -51 16 -34Q0 -40 -15 -34Z", g(f)),
    spin:f => pic().add(E(-15, -60, 16, 5) + E(15, -60, 16, 5), W).add("M-3 -60H3V-46H-3Z", NAVY).add("M-34 -22C-32 -56 32 -56 34 -22Q0 -38 -34 -22Z", g(f), P("M-12 -50Q-16 -40 -15 -29L15 -29Q16 -40 12 -50 0 -54 -12 -50Z", W)),
    west:f => pic().add("M-25 -34C-30 -68 -14 -66 0 -59 14 -66 30 -68 25 -34Z", g(f), P("M-27 -42Q0 -34 27 -42L26 -32Q0 -26 -26 -32Z", NAVY)).add("M-57 -41C-46 -26 -24 -33 0 -33S46 -26 57 -41C59 -24 36 -17 0 -17S-59 -24 -57 -41Z", g(f)),
    party:f => pic().add("M-21 -31L5 -61 24 -31Q2 -41 -21 -31Z", g(f), L("M-9 -44L17 -40M0 -53L12 -50", W, 4)).add(C(5, -61, 6), W),
    leaf:f => pic().wire("M0 -38Q-1 -44 2 -48", "#EAF0FF", 4).add("M2 -47C-8 -62 -24 -61 -28 -55 -22 -43 -8 -41 2 -47ZM2 -47C8 -64 26 -66 32 -60 28 -47 14 -41 2 -47Z", g(f)),
    crown:() => pic().put("translate(0 -40)", crown()), none:() => pic(),
  };
  A["x-black"] = () => R(-31, 6, 13, 6, 2, NAVY) + R(18, 6, 13, 6, 2, NAVY); A["x-specs"] = () => C(-14, -6, 15, W, LINE(4) + ' fill-opacity=".3"') + C(14, -6, 15, W, LINE(4) + ' fill-opacity=".3"') + L("M-29 -8L-38 -11M29 -8L38 -11", NAVY, 4);
  A["x-dots"] = () => [-27, -21, -24, 21, 27, 24].map((x, i) => C(x, i % 3 > 1 ? 14 : 9, 1.9, NAVY, O(.55))).join("");
  const look = who => { let h = 2166136261; for (const q of String(who)) h = Math.imul(h ^ q.charCodeAt(0), 16777619) >>> 0;
    const pick = a => { h = Math.imul(h ^ h >>> 13, 1540483477) >>> 0; return a[(h >>> 5) % a.length]; }, c = pick(["cob", "sky", "vio", "teal", "ice", "cob"]);
    return {c, f:pick(["ice", "nav", "hot", "vio", "sky"].filter(q => q !== c)), hat:pick(["band", "cap", "back", "beanie", "phones", "hawk", "spin", "west", "party", "leaf"]), x:pick(["", "", "black", "dots", "specs"]), m:pick(["smug", "sad", "sleep", "sad", "hope", "panic"])}; };
  const buddy = (x, y, r, m, c, hat, f, more) => { const t = at(x, y, 0, r / 40); return pic().put("", tok(x, y, r, c, m, 0, more)).put(t, HATS[hat](f)); };
  /* the closet: the third word of STK.guy may be a look {h, x, n, b, c}: hat, face, neck or hand, behind, skin. A missing part is the one of the id, "none" takes it off. What is new hangs in
     closet-items.js, which comes along the first time a face wears something from it: until then the face stands there without the thing, then it pops on */
  M.den = ["#93A9FF 0,#3B56DC 46,#1D2DA6 100"]; A["d-nav"] = () => disc(g("den"), "#111B74", W);
  let tailor = null, asked = null; const bare = new Set(), own = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
  const closet = () => asked || (asked = new Promise(ok => { const s = document.createElement("script"); s.src = "/closet-items.js"; s.onload = ok; s.onerror = () => { asked = null; s.remove(); ok(); }; document.head.append(s); }));
  function dress(mood, who, l, s = svg("guy", [])){
    const m = MOODS[mood] ? mood : "happy", p = who ? look(who) : {c:MOODS[m], f:"ice", hat:"none", x:""}, h = own(HATS, l.h) ? l.h : p.hat, x = l.x === "none" ? "" : own(A, "x-" + l.x) ? l.x : p.x, c = own(A, "d-" + l.c) ? l.c : p.c, col = m === "dead" ? "red" : c, f = p.f === c ? "hot" : p.f;
    const odd = l.n || l.b || (l.h && l.h !== h) || (l.x && l.x !== "none" && l.x !== x) || (l.c && l.c !== c), k = ["y", m, col, h, f, x].join("-"); let t;
    if (odd && tailor) t = tailor(m, p, l); else { t = keep(k, () => glow(col === "red" ? "r" : "b", 100, 100, 100, .6) + done(k, buddy(100, 117, 65, m, col, h, f, x))); if (odd){ bare.add([s, mood, who, l]); closet(); } }
    s.innerHTML = t; stir(s, t); return s;
  }
  function guy1(mood, who, hat){
    if (hat && typeof hat === "object") return dress(mood, who, hat);
    const m = MOODS[mood] ? mood : "happy", p = who ? look(who) : {c:MOODS[m], f:"ice", hat:"none", x:""}, c = m === "dead" ? "red" : p.c, h = HATS[hat] ? hat : p.hat, k = ["y", m, c, h, p.f, p.x].join("-");
    return svg("guy", [keep(k, () => glow(c === "red" ? "r" : "b", 100, 100, 100, .6) + done(k, who || hat ? buddy(100, 117, 65, m, c, h, p.f, p.x) : pic().put("", tok(100, 95, 74, c, m))))]);
  }

  /* first, second and third with their own hats, and the crown for the winner */
  function podium(who){
    const men = [].concat(who === undefined ? [1, 2, 3] : who).slice(0, 3).map(look), k = "pod" + men.map((q, i) => "-" + q.c + (i ? q.hat + q.f : "") + q.x).join("");
    return svg("podium", [keep(k, () => {
      const p = pic().add(...step(12, 134, 92, 2, 44, 202)).add(...step(196, 150, 92, 3, 38, 202)).add(...step(102, 106, 96, 1, 74, 202)).add(R(3, 196, 294, 15, 7), g("nav"));
      [[150, 74, 30, "happy"], [58, 105, 27, "smug"], [242, 121, 27, "hope"]].forEach(([x, y, r, m], i) => { const q = men[i]; if (q) p.put("", buddy(x, y, r, m, q.c, i ? q.hat : "crown", q.f, q.x)); });
      return glow("y", 150, 84, 120, .55) + G("", bit(40, 40, 24, SKY) + bit(104, 24, -30, "#45E7A2") + bit(18, 88, -20, ICE) + bit(204, 20, 35, ICE) + bit(262, 44, 40, "#45E7A2") + bit(286, 92, -15, SKY) + bit(92, 66, 60, ICE) + bit(212, 66, 10, SKY), 'class="s-pulse"') + done(k, p); })], 300, 218);
  }
  /* the reactions of the group chat, in our own hand. They live at 20 pixels, so the lines are thicker and the cut line only comes when the page sets --s-cut */
  const REACT = {
    "❤":() => pic().add("M100 178C58 148 18 118 18 74 18 44 40 24 64 24 80 24 93 32 100 46 107 32 120 24 136 24 160 24 182 44 182 74 182 118 142 148 100 178Z", g("cob"), L("M38 74Q38 48 60 45", W, 11, O(.9)), S_COB, 6),
    "👍":() => pic().add("M66 94C82 86 92 68 95 42 97 22 126 22 128 46 129 60 126 72 122 82H160C178 82 184 98 174 107 184 113 183 127 172 131 179 139 175 152 163 154 167 165 160 175 147 175H94C80 175 72 170 66 166Z", g("ice"), L("M172 107H146M171 131H142M162 154H138", NAVY, 7), S_ICE, 5).add(R(18, 86, 46, 88, 13), g("cob"), "", S_COB, 5),
    "😂":() => pic().put("", tok(100, 96, 78, "ice", "happy")).add(`${P(TEAR)}<g ${FLIP}>${P(TEAR)}</g>`, g("teal")),
    "😭":() => pic().put("", tok(100, 96, 78, "sky", "cry")),
    "🔥":() => pic().add(G("translate(98 128) scale(.98)", P(FL)), g("hot"), G("translate(98 128) scale(.98)", P(FL, "#FFD36B", 'transform="translate(1 6) scale(.78)"') + P(FL, "#FFF7D6", 'transform="translate(2 14) scale(.54)"'))),
    "💀":() => pic().add("M100 18C52 18 22 50 22 92 22 114 32 130 46 138V160Q46 174 60 174H140Q154 174 154 160V138C168 130 178 114 178 92 178 50 148 18 100 18Z", g("ice"), E(66, 96, 20, 23, NAVY) + E(134, 96, 20, 23, NAVY) + P("M100 114L88 136H112Z", NAVY) + L("M80 152V174M100 152V174M120 152V174", NAVY, 7) + L("M42 74Q48 48 72 40", W, 9), S_ICE, 5),
    "🤡":() => pic().add(`${P(PUFF)}<g ${FLIP}>${P(PUFF)}</g>`, g("hot")).put("", tok(100, 108, 68, "ice", "clown")).put("translate(100 104) scale(1.62)", HATS.party("vio")),
    "🐐":() => pic().put("translate(100 103) scale(1.28)", goat()),
    "👑":() => pic().put("translate(99 112) scale(2.5)", crown()).add(C(99, 131, 10) + C(61, 134, 7.5) + C(137, 134, 7.5), g("cob")),
    "🗑":() => pic().wire("M82 36V24Q82 16 90 16H110Q118 16 118 24V36", ICE, 9).add("M42 62H158L147 172Q146 184 134 184H66Q54 184 53 172Z", g("sky"), L("M74 84L79 160M100 84V160M126 84L121 160", S_SKY, 10)).add(G("rotate(-7 100 48)", R(28, 36, 144, 26, 11)), g("silver"), G("rotate(-7 100 48)", L("M42 46H90", W, 7)), S_SIL, 4),
    "🍿":() => pic().add("M58 96C34 100 20 78 34 62 30 42 52 32 66 42 76 28 98 34 98 52 108 66 96 86 80 86Z", "#FFF3BF", L("M42 72Q46 60 58 62M68 50Q78 46 84 54", "#F0A92B", 7)).add("M120 92C102 84 98 62 112 52 112 32 138 24 148 40 168 36 180 56 168 70 176 88 156 102 142 94Z", "#FFF3BF", L("M126 50Q134 42 142 50M150 66Q160 62 164 72", "#F0A92B", 7)).add("M78 100C62 92 66 70 82 70 86 54 112 54 116 70 134 70 140 92 122 100Z", "#FFFBE6", L("M88 80Q98 72 108 82", "#F0A92B", 7)).add("M34 88H166L150 176Q148 186 138 186H62Q52 186 50 176Z", W, P("M34 88H60L72 186H62Q52 186 50 176ZM85 88H115L111 186H89ZM140 88H166L150 176Q148 186 138 186H128Z", g("cob"))),
    "👀":() => pic().add(E(55, 100, 43, 62) + E(145, 100, 43, 62), W, P("M14 116A43 62 0 0 0 96 116 60 60 0 0 1 14 116ZM104 116A43 62 0 0 0 186 116 60 60 0 0 1 104 116Z", "#C9D5FF") + E(42, 106, 24, 33, NAVY) + E(132, 106, 24, 33, NAVY) + C(34, 92, 9.5, W) + C(124, 92, 9.5, W)),
    "💯":() => pic().add(T("100", 97, 118, 116, "", 'textLength="172" lengthAdjust="spacingAndGlyphs"'), g("red")).add("M24 140Q100 124 178 128L176 143Q100 140 26 156ZM46 168Q104 156 160 157L158 171Q104 170 48 183Z", g("red")),
    "💔":() => pic().add("M84 178C44 146 10 116 10 74 10 44 32 26 56 26 70 26 82 32 90 42L74 74 102 98 78 126Z", g("cob"), L("M30 76Q30 51 51 48", W, 11, O(.9)), S_COB, 5).add("M112 186C156 154 194 124 194 82 194 52 172 32 146 32 132 32 120 38 112 48L98 76 126 102 102 132Z", g("cob"), "", S_COB, 5),
    "🫡":() => pic().put("translate(0 9) scale(.92)", pic().put("", tok(90, 106, 74, "cob", "salute")).add("M178 84L160 116C144 108 134 98 122 92 114 90 102 84 94 74 86 64 96 54 107 60L128 70C136 66 146 66 154 70 164 74 172 78 178 84Z", W, L("M118 78L140 88M106 74L112 78", MIST, 6)).add("M158 122L184 82 206 98Q212 103 208 109L189 137Q184 143 178 139Z", g("sky"), L("M170 129L195 91", W, 7))),
  };
  const TEAR = "M50 92C56 112 52 142 30 146 10 148 0 126 14 112 24 102 40 104 50 92Z", PUFF = "M44 76C36 60 14 66 18 84 2 88 2 110 18 114 14 132 38 138 46 124Z";
  function react(e = ""){
    const k = String(e).replace(/\ufe0f/g, ""), draw = REACT[k];
    if (!draw) return svg("react", [`<text x="100" y="152" font-size="150" text-anchor="middle">${k.replace(/[<>&]/g, "")}</text>`]);
    return svg("react", [keep("r-" + k.codePointAt(0).toString(16), () => { const p = draw(); return die("r" + k.codePointAt(0).toString(16), p.s, p.b, 10, "s-bare"); })]);
  }

  /* the guy as a whole person: the same head, an Exile jersey, shorts, legs and loud shoes. 240 by 280 */
  A["f-salute"] = () => E(-14, -3, 9, 10.5, W) + E(12, -3, 9, 10.5, W) + C(-11, -2, 4.8, NAVY) + C(14, -2, 4.8, NAVY) + L("M-26 -17H-7M5 -17H24M-10 20H10", NAVY, 5.5);
  A["f-shrug"] = () => E(-14, -5, 9.5, 11, W) + E(14, -5, 9.5, 11, W) + C(-14, -8, 4.6, NAVY) + C(14, -8, 4.6, NAVY) + L("M-26 -19Q-15 -28 -6 -23M6 -23Q15 -28 26 -19M-12 17Q-2 13 12 21", NAVY, 5);
  A["f-dizzy"] = () => [-15, 15].map(x => C(x, -5, 12.5, W) + L(`M${x} -5a3 3 0 0 1 5 2a6 6 0 0 1 -11 1a8 8 0 0 1 14 -7`, NAVY, 3.6)).join("") + P("M-17 16Q-8 8 0 14T17 12Q15 31 0 30T-17 16Z", NAVY) + P("M-4 23Q4 17 11 22 12 38 4 39T-4 23Z", "#FF9C86", LINE(3));
  A["f-wink"] = () => E(-14, -5, 11, 13, W) + C(-11, -5, 7, NAVY) + C(-14, -9, 2.8, W) + L("M6 -4Q15 -13 25 -4M-26 -23Q-16 -30 -6 -25", NAVY, 5.5) + P("M-18 8Q2 14 21 5 18 27 1 27T-18 8Z", NAVY) + P("M-8 24Q1 17 11 23 7 27 1 27T-8 24Z", SKY);
  const SHOE = "M-13 -13H6C8 -5 14 -2 22 0 31 2 32 9 31 14H-15C-18 5 -17 -5 -13 -13Z", INDEX = "M-9 10C-15 4 -16 -5 -12 -11 -9 -14 -6 -12 -5 -8V-26C-5 -33 5 -33 5 -26V-9C10 -12 15 -8 14 -2 14 6 11 13 6 16 0 18 -5 15 -9 10Z";
  const nightcap = () => pic().add("M62 88C64 52 104 36 136 60 150 56 162 66 162 80 152 74 144 76 138 82 128 82 86 74 62 88Z", g("sky"), P("M84 60C92 53 102 50 112 50L104 77 86 80ZM126 55L136 60 143 61 134 81 120 79Z", W, O(.85))).add(C(163, 82, 9), W).add("M58 90C74 74 118 70 142 86Q146 92 140 97C118 84 80 86 66 101 56 102 54 96 58 90Z", g("ice"));
  const SKIN = {cob:"#4A65F6", sky:"#8197FF", ice:"#D3DDFF", vio:"#8A66FA", teal:"#33ABE2"}, SHORT = "#1C2C9C";
  /* mood: [face, lean of the whole man, head x y lean, body x y lean, back arms, front arms, legs, more]. An arm is [path, hand x, y, turn, mirrored, pointing], a leg is [hip to knee, knee to foot, shoe x, y, turn, mirrored] */
  const BIG = {
    cheer:["happy", -3, [120, 76, -5], [120, 160, 0], [["M80 136Q46 128 38 82", 35, 66, -14], ["M160 136Q196 126 204 78", 207, 62, 14, 1]], [], [["M106 200L88 214", "M88 214L82 244", 74, 254, 14, 1], ["M134 200L154 212", "M154 212L166 236", 176, 246, -16]]],
    point:["wink", 0, [112, 76, 5], [112, 160, 0], [["M150 136Q170 140 185 134", 201, 130, 82, 0, 1]], [["M74 138Q38 150 52 176T78 186", 80, 187, 100]], [["M98 200L94 222", "M94 222L90 250", 82, 256, 0, 1], ["M126 200L132 222", "M132 222L138 250", 146, 256, 0]]],
    shrug:["shrug", 0, [120, 81, 7], [120, 164, 0], [], [["M82 140Q48 156 50 172T28 142", 22, 132, -52], ["M158 140Q192 156 190 172T212 142", 218, 132, 52, 1]], [["M106 204L102 224", "M102 224L98 250", 90, 256, 0, 1], ["M134 204L138 224", "M138 224L142 250", 150, 256, 0]]],
    cry:["cry", 0, [120, 84, -4], [120, 166, 0], [["M82 144Q54 168 52 196", 51, 208, 188], ["M158 144Q186 168 188 196", 189, 208, 172, 1]], [], [["M108 206L106 226", "M106 226L104 250", 96, 256, 0, 1], ["M132 206L134 226", "M134 226L136 250", 144, 256, 0]]],
    run:["happy", 9, [138, 78, 0], [118, 158, 6], [["M150 138Q178 158 200 138", 210, 128, 40, 1]], [["M86 136Q52 146 48 172T72 186", 82, 188, 96]], [["M102 198L74 214", "M74 214L42 204", 32, 194, 104], ["M130 200L160 208", "M160 208L170 240", 180, 248, -8]]],
    dizzy:["dizzy", 7, [116, 84, -10], [122, 164, 0], [["M84 142Q54 146 36 166", 26, 174, -120], ["M160 142Q186 138 200 118", 206, 106, 34, 1]], [], [["M108 204L96 222", "M96 222L112 250", 104, 256, 0, 1], ["M134 204L150 222", "M150 222L138 250", 146, 256, 0]]],
    sleep:["sleep", 0, [124, 122, 12], [120, 202, 0], [], [["M84 182Q58 200 80 222", 90, 228, 118], ["M156 182Q182 200 160 222", 150, 228, -118, 1]], [["M104 240L68 246", "", 0, 0, 0], ["M136 240L172 246", "", 0, 0, 0]]],
  };
  function big(mood, who){
    const m = BIG[mood] ? mood : "cheer", [face, lean, [hx, hy, ha], [bx, by, ba], back, front, legs] = BIG[m], q = who ? look(who) : {c:m === "cry" ? "sky" : "cob"}, skin = SKIN[q.c], k = "big-" + m + (who ? "-" + q.c + q.hat + q.f + q.x : "");
    return svg("big", [keep(k, () => {
      const p = pic(), arms = l => l.forEach(([d, x, y, a, mir, idx]) => { p.rope(d, skin, 12); const q = at(x, y, a) + ` scale(${mir ? -1.05 : 1.05} 1.05)`; p.add(G(q, P(idx ? INDEX : HAND)), W, G(q, L(idx ? "M-1 -2Q4 -4 7 0M0 5Q5 3 8 6" : "M-5 7Q0 3 5 8", MIST, 3))); });
      const shoe = (x, y, a, mir) => { const q = at(x, y, a) + ` scale(${mir ? -1 : 1} 1)`; p.add(G(q, P(SHOE)), g("hot"), G(q, P("M-16 6H30Q32 10 31 14H-15Q-17 10 -16 6Z", W) + L("M-6 -8L4 -9M-1 -2L10 -4", W, 4))); };
      arms(back);
      if (m !== "sleep") legs.forEach(([a, b, x, y, t, mir]) => { p.rope(b, skin, 13); shoe(x, y, t, mir); p.rope(a, SHORT, 25); });
      else { legs.forEach(([a]) => p.rope(a, SHORT, 27)); [[48, -16], [192, 16]].forEach(([x, a]) => { const q = at(x, 246, a); p.add(G(q, P("M-15 -26Q0 -34 15 -26 24 -6 16 22 0 32 -16 22 -24 -6 -15 -26Z")), W, G(q, P("M-9 -20Q0 -25 9 -20 16 -5 10 16 0 22 -10 16 -16 -5 -9 -20Z", g("hot")) + L("M-7 -8H7M-8 2H8M-7 12H7", "#B43A05", 3.5)), S_ICE, 0); }); }
      const t = at(bx, by, ba) + " scale(1.02) translate(-50 -48)"; p.add(G(t, P(J)), g("ice"), G(t, U("j-ice") + T("EXILE", 49, 45, 17.5, COB) + T("0", 48, 85, 45, "#2437C9")));
      if (m === "run"){ const f = at(72, 176, -38, .82); p.add(G(f, P(FOOT)), g("bronze"), G(f, P(STRIPE, W) + L("M-13 -3H13M-8 -8V2M0 -8V2M8 -8V2", W, 3.4)), S_BRZ, 3); }
      if (who) p.put(`rotate(${ha} ${hx} ${hy})`, buddy(hx, hy, 54, face, q.c, m === "sleep" ? "none" : q.hat, q.f, q.x)); else p.put("", tok(hx, hy, 54, q.c, face, ha)); if (m === "sleep") p.put(at(hx, hy, 0, 54 / 44) + " translate(-98 -112)", nightcap()); arms(front);
      const under = {cheer:G("", bit(18, 40, 24, "#45E7A2") + bit(64, 14, -30, SKY) + bit(176, 12, 35, "#FFD36B") + bit(226, 36, -20, ICE) + bit(14, 116, 40, "#FFD36B") + bit(228, 118, -15, "#45E7A2") + bit(40, 176, 20, ICE) + bit(206, 182, 50, SKY), 'class="s-pulse"'),
        run:L("M4 120H34M-4 146H22M8 230H24M14 92H40", ICE, 7, 'class="s-rush"'), sleep:G("", T("Z", 170, 50, 24, MIST) + T("Z", 191, 41, 34, "#DCE5FF") + T("Z", 219, 34, 46, W), 'class="s-pulse"'),
        cry:E(120, 266, 92, 12, "#36B3EA", O(.75)) + E(112, 264, 60, 6, W, O(.35)), dizzy:"", point:L("M210 100L219 93M214 158L224 165", ICE, 6, 'class="s-rush"'), shrug:T("?", 40, 74, 44, MIST, 'transform="rotate(-14 40 60)"') + T("?", 204, 58, 34, "#DCE5FF", 'transform="rotate(12 204 46)"')}[m];
      const over = m === "dizzy" ? `<g class="s-pulse">${L("M62 41A58 17 0 0 1 174 31", "#FFE9AD", 5, 'stroke-dasharray="2 11"')}${done("bigs", pic().add(star(62, 40, 15) + star(118, 18, 17) + star(174, 32, 14), g("gold")))}</g>` : m === "cry" ? done("bigt", pic().add("M44 96C51 106 54 110 54 115A10 10 0 0 1 34 115C34 110 37 106 44 96ZM198 90C205 100 208 104 208 109A10 10 0 0 1 188 109C188 104 191 100 198 90ZM30 138C35 146 38 149 38 153A8 8 0 0 1 22 153C22 149 25 146 30 138ZM212 134C217 142 220 145 220 149A8 8 0 0 1 204 149C204 145 207 142 212 134Z", g("teal"))) : "";
      return glow(m === "cry" ? "b" : "i", 120, 130, 130, .5) + (m === "cheer" || m === "cry" ? "" : E(120, 266, 78, 10, "#050A2C", O(.4))) + under + G((who ? "translate(10 23) scale(.918) " : "") + (lean ? `rotate(${lean} 120 200)` : ""), done(k, p)) + (who ? G("translate(10 23) scale(.918)", over) : over); })], 240, 280);
  }

  /* exile is a real place: hand it the ids of everybody who is out and they sit on the island with their own hats. The sign counts them all, the first six get a spot */
  const SPOTS = [[190, 140, 29], [136, 152, 23], [240, 154, 23], [54, 166, 22], [306, 66, 20], [110, 38, 20]];
  function island(who = [], n){
    if (!Array.isArray(who)) who = Array.from({length:Math.max(0, Math.min(99, +who || 0))}, (_, i) => i + 1); n = +(n === undefined ? who.length : n) || 0;
    const men = who.slice(0, 6).map(look), k = "is" + n + men.map(q => "-" + q.m + q.c + q.hat + q.f + q.x).join("");
    return svg("island", [keep(k, () => {
      const p = pic(), sit = i => { const q = men[i]; if (q) p.put("", buddy(...SPOTS[i], q.m, q.c, q.hat, q.f, q.x)); }, shade = (x, y, r) => p.on(E(x, y, r, r * .2, NAVY, O(.28)));
      const tuft = (x, y, z) => G(at(x, y, 0, z), P("M-20 0L-22 -13 -13 -7 -9 -20 -2 -8 5 -18 9 -7 19 -14 19 0Q0 5 -20 0Z")), wil = "translate(140 182) rotate(-12) scale(.54)";
      const leaf = (a, z, m = 1) => G(`translate(104 66) rotate(${a}) scale(${z * m} ${z})`, P("M0 0C10 -20 34 -30 60 -16 70 -10 76 0 78 12 68 4 62 4 58 8 54 0 46 0 42 5 36 -2 28 -1 24 4 16 0 8 2 0 0Z"));
      p.add("M8 182V193A172 30 0 0 0 352 193V182A172 30 0 0 0 8 182Z", S_COB, E(180, 182, 172, 30, g("cob")) + E(182, 180, 140, 23, W, O(.35)) + L("M18 186Q26 180 34 186M100 205Q109 199 118 205M262 205Q271 199 280 205", W, 4, O(.6)));
      p.add("M60 176V183C64 196 118 201 182 201S300 196 304 183V176C298 159 246 145 182 145S66 159 60 176Z", S_SAND, P("M60 176C66 159 118 145 182 145S298 159 304 176C300 189 246 194 182 194S64 189 60 176Z", g("sand")));
      p.add("M80 174C82 132 87 98 98 64L112 68C105 100 103 136 107 174Z", g("bronze"), L("M83 150Q94 155 105 150M85 126Q95 131 104 126M89 102Q98 107 106 102M94 82Q101 86 108 83", NAVY, 3.5, O(.5)));
      sit(4); p.add(R(288, 128, 11, 48, 3), g("bronze")).add(tuft(94, 180, 1) + tuft(294, 180, .7), g("grn"));
      sit(5); p.add(leaf(-28, .8, -1) + (men[5] ? "" : leaf(-52, .8)), S_GRN).add(leaf(24, .86, -1) + leaf(-16, .86) + leaf(28, .8), g("grn")).add(C(97, 72, 8) + C(111, 74, 8), g("bronze"));
      p.add(G("rotate(5 306 110)", R(258, 84, 92, 54, 8)), g("bronze"), G("rotate(5 306 110)", num("EXILE", 303, 110, 26, 6) + N("POP. " + (n > 9999 ? Math.round(n / 1000) + "K" : n.toLocaleString("en-US")), 304, 129, 18, NAVY)), S_BRZ, 5);
      [[190, 171, 28], [136, 177, 22], [240, 179, 22]].slice(0, men.length).forEach(q => shade(...q)); sit(0); sit(1); sit(2);
      if (men.length < 2) p.add(G(wil, P(FOOT)), g("bronze"), G(wil, P(STRIPE, W) + C(-10, -4, 5, NAVY) + C(12, -4, 5, NAVY) + L("M-7 8Q1 14 9 8", NAVY, 5)));
      if (men[3]){ sit(3); p.add(E(54, 189, 31, 11), W, P("M27 184Q34 180 41 179L38 199 28 195ZM81 184Q74 180 67 179L70 199 80 195Z", "#FF8A2B")); }
      p.on(P("M252 208C254 197 262 189 274 187 270 194 272 202 276 208Z", g("nav"), LINE(4) + ' class="s-swim"'));
      return glow("b", 180, 110, 170, .5) + P("M236 14A20 20 0 1 0 254 43 17 17 0 0 1 236 14Z", g("ice")) + P(spark(196, 22, 7) + spark(270, 18, 6) + spark(28, 34, 6) + spark(38, 122, 5) + spark(346, 26, 5), MIST) + done(k, p); })], 360, 228);
  }
  const ball1 = league => { const n = league === "nba" ? "nba" : "nfl"; return svg("ball", [keep("ball-" + n, () => glow(n === "nba" ? "o" : "b", 100, 100, 98, .6) + done("ball" + n, n === "nba"
    ? pic().add(C(100, 98, 76), g("hot"), L("M100 22V174M24 98H176M46 44Q86 98 46 152M154 44Q114 98 154 152", NAVY, 6) + L("M38 74A66 66 0 0 1 82 35", W, 9, O(.85)), "#A93A06", 7)
    : pic().add(G("translate(100 98) rotate(-32) scale(1.95 1.98)", P("M-46 0C-30 -28 30 -28 46 0 30 28 -30 28 -46 0Z")), g("bronze"), G("translate(100 98) rotate(-32) scale(1.95 1.98)", P("M-34 -13C-29 -5 -29 5 -34 13L-26 17C-21 6 -21 -6 -26 -17ZM34 -13C29 -5 29 5 34 13L26 17C21 6 21 -6 26 -17Z", W) + L("M-14 0H14M-9 -5V5M0 -5V5M9 -5V5", W, 3.6) + L("M-19 -16Q-8 -20 4 -20", W, 4, O(.75))), S_BRZ, 6)))]); };
  const place = n => { n = Math.max(1, Math.min(3, Math.round(+n) || 1)); const m = ["", "gold", "silver", "bronze"][n]; return svg("place", [keep("p-" + n, () => done("p" + n, {s:P(SCAL) + P(SCAL, "", 'transform="translate(0 5)"'), b:medal(m) + num(n, 96, 138, 104, 14)}))]); };
  const empty = (kind = "") => { const w = String(kind).toLowerCase(), k = EMPTY[w] ? w : /friend|group|people/.test(w) ? "friends" : /slip|pick|coin/.test(w) ? "slips" : /chat|message/.test(w) ? "chat" : /found|search|player/.test(w) ? "search" : /load|error|oops|line|wrong/.test(w) ? "oops" : "games";
    return svg("empty", [keep("e-" + k + (k === "games" && hoops() ? "-nba" : ""), () => glow("b", 120, 88, 118, .4) + EMPTY[k]())], 240, 180); };

  /* ---------- Penny, an old copper coin. She flips herself for every pick. Then the book she is up against ---------- */
  A.pen = () => C(4, 6, 40, S_COP) + C(4, 6, 37.6, "none", 'stroke="#DE7B48" stroke-width="5" stroke-dasharray="2 4"') + C(0, 0, 40, g("cop")) + C(0, 0, 35.8, "none", 'stroke="#FFE7D8" stroke-width="3" stroke-linecap="round" stroke-dasharray="0 7.03"') + C(0, 0, 31.4, "#A94620") + C(0, 1.3, 30.6, g("copi"))
    + L("M-35.4 7A36 36 0 0 0 -24 27M36 -1A36 36 0 0 1 33.6 13", "#43C6A2", 7.5) + C(-25, 15.5, 2.4, "#43C6A2") + C(-18.5, 23, 1.7, "#43C6A2") + C(28.4, 6.5, 1.8, "#43C6A2") + L("M-33 -12A35 35 0 0 1 -9 -33.8", W, 5, O(.9));
  const BROW = "M-27 -23Q-17 -31 -7 -25M7 -26Q17 -32 27 -24", CLOVER = "M0 -2C-12 -8 -14 -20 -6 -20 -2 -20 0 -17 0 -14 0 -17 2 -20 6 -20 14 -20 12 -8 0 -2Z";
  A["p-happy"] = () => G("", E(-13, -7, 10.5, 12.5, W) + E(13, -7, 10.5, 12.5, W) + C(-11, -6, 7, NAVY) + C(14, -6, 7, NAVY) + C(-14, -10, 2.8, W) + C(11, -10, 2.8, W), 'class="s-blink"') + L(BROW, NAVY, 5) + P("M-18 9Q0 14 18 9 16 28 0 28T-18 9Z", NAVY) + P("M-13 11.5Q0 14.8 13 11.5L11.5 17Q0 19 -11.5 17Z", W) + R(-1.4, 11, 2.8, 8, 0, NAVY) + P("M-8 25Q0 18 8 25 5 28 0 28T-8 25Z", "#FF9C86");
  A["p-smug"] = () => U("f-smug") + L("M4 -22Q15 -31 27 -23", NAVY, 5);
  A["p-flip"] = () => U("f-happy") + L("M-26 -23Q-17 -30 -8 -25M8 -25Q17 -30 26 -23", NAVY, 5);
  A["p-sad"] = () => U("f-sad") + P("M22 5C27 11 29 14 29 17.5A6 6 0 0 1 17 17.5C17 14 18 11 22 5Z", "#8FE3FF", LINE(3));
  A["p-panic"] = () => U("f-panic");
  A["p-sleep"] = () => U("f-sleep") + L("M-25 -17Q-16 -22 -8 -18M8 -18Q16 -22 25 -17", NAVY, 4.5);
  A["p-champ"] = () => P(star(-14, -6, 12, .5) + star(14, -6, 12, .5), "#FFF3BF", LINE(4)) + L("M-27 -24Q-17 -31 -8 -26M8 -26Q17 -31 27 -24", NAVY, 5) + P("M-19 8Q0 14 19 8 17 28 0 28T-19 8Z", NAVY) + P("M-13.5 10.8Q0 14.6 13.5 10.8L12 16.5Q0 19 -12 16.5Z", W) + R(-1.4, 11, 2.8, 8, 0, NAVY) + P("M-8 25Q0 18 8 25 5 28 0 28T-8 25Z", "#FF9C86");
  /* mood: lean, x, y, size, how much of her faces you, arms behind her and arms in front: [path, hand x, y, turn] */
  const PEN = {
    happy:[-5, 100, 102, 62, 1, [["M48 124Q10 126 17 88", 16, 74, -14], ["M150 130Q180 138 183 156", 184, 167, 165]]],
    smug:[5, 98, 104, 62, 1, [["M46 112Q0 118 12 138T40 148"], ["M150 124Q180 126 182 98", 182, 84, 10]], [["", 47, 147, 74]]],
    flip:[20, 101, 98, 62, .84, [["M56 82Q28 66 32 42", 30, 29, -22], ["M146 92Q174 84 176 60", 176, 46, 16]]],
    sad:[-7, 99, 94, 62, 1, [["M50 126Q28 140 26 160", 25, 171, 188], ["M150 124Q174 138 176 158", 176, 170, 172]]],
    panic:[0, 99, 104, 62, 1, [["M52 144Q10 152 20 118"], ["M148 144Q192 152 182 118"]], [["", 33, 104, 26], ["", 169, 104, -26, 1]]],
    sleep:[12, 96, 108, 62, 1, [], [["M46 130Q54 156 72 157", 82, 156, 82], ["M154 128Q148 156 128 159", 118, 158, -84, 1]]],
    champ:[-4, 99, 118, 60, 1, [["M50 108Q14 102 17 68", 16, 54, -14], ["M150 108Q186 102 183 68", 183, 54, 14, 1]]],
  };
  function penny(mood, face){
    const m = PEN[mood] ? mood : "happy", up = m === "champ", [lean, x, y, r, sx, back, front = []] = face ? [PEN[m][0], 97, up ? 114 : 95, up ? 64 : 74, 1, []] : PEN[m], k = "pn" + (face ? "f-" : "-") + m;
    return svg("penny", [keep(k, () => {
      const p = pic(), t = at(x, y, lean) + ` scale(${(r / 40 * sx).toFixed(3)} ${r / 40})`, arms = l => l.forEach(([d, hx, hy, a, m]) => { if (d) p.rope(d, "#E07C49", 9); if (hx){ const q = at(hx, hy, a) + ` scale(${m ? -.82 : .82} .82)`; p.add(G(q, P(HAND)), W, G(q, L("M-5 7Q0 3 5 8", "#FFC9A8", 3))); } });
      arms(back); p.put("", {s:G(t, C(0, 0, 40) + C(4, 6, 40)), b:G("", G(t, C(0, 0, 40) + C(2, 3, 40) + C(4, 6, 40)), INK) + G(t, U("pen") + G("translate(0 1) scale(.94)", U("p-" + m)))}); arms(front);
      if (m === "smug" && !face) [0, 90, 180, 270].forEach(a => p.add(G(`translate(183 51) rotate(${a + 20}) scale(.95)`, P(CLOVER)), g("grn")));
      if (up) p.put(`translate(${x - 4} ${y - r * 1.12}) rotate(-4) scale(${r / 52})`, crown());
      return [glow(m === "sad" ? "b" : up ? "y" : "o", 100, 104, 98, .6), face ? "" : m === "flip" ? L("M17 74A88 88 0 0 0 16 128M184 126A88 88 0 0 1 168 158M64 199V184M99 203V189M134 197V182", ICE, 7, 'class="s-rush"') : m === "sleep" ? G("", T("Z", 150, 48, 22, MIST) + T("Z", 172, 30, 32, "#DCE5FF"), 'class="s-pulse"') : up ? G("", bit(22, 24, 24, "#45E7A2") + bit(180, 20, -30, SKY) + bit(44, 10, -20, ICE) + bit(152, 6, 35, "#FFD36B") + bit(8, 110, 40, SKY) + bit(193, 112, -15, "#45E7A2"), 'class="s-pulse"') : m === "panic" ? P("M26 32C33 42 36 46 36 51A10 10 0 0 1 16 51C16 46 19 42 26 32ZM176 24C183 34 186 38 186 43A10 10 0 0 1 166 43C166 38 169 34 176 24Z", "#8FE3FF", LINE(5)) + L("M22 51V48M172 43V40", W, 3.5) : "", `<g class="${m === "flip" && !face ? "s-spin" : ""}">${done(k, p)}</g>`].join(""); })]);
  }
  /* the book in full, with arms. Beaten, he waves the white flag */
  function books(mood, face){
    const m = FACE[mood] ? mood : mood === "lost" ? "beaten" : "smug", k = "bk" + (face ? "f-" : "-") + m, arm = (p, d, x, y, a, f) => { if (d) p.rope(d, "#B8683A", 10); const q = at(x, y, a) + ` scale(${f ? -.86 : .86} .86)`; return p.add(G(q, P(HAND)), W, G(q, L("M-5 7Q0 3 5 8", MIST, 3))); };
    return svg("books", [keep(k, () => { const p = pic(); if (face) return glow("g", 100, 104, 98, .5) + done(k, p.put("translate(104 98) rotate(-3) scale(1.04)", tome(m)));
      if (m === "smug"){ p.rope("M40 106Q-2 110 10 132T38 144", "#B8683A", 10); arm(p, "M154 116Q184 118 184 92", 184, 80, 8, 1); }
      if (m === "laugh"){ arm(p, "M40 108Q12 102 16 76", 14, 64, -16); arm(p, "M156 112Q186 112 185 86", 187, 74, 14, 1); }
      if (m === "beaten"){ arm(p, "M44 132Q20 146 18 164", 17, 176, 190); p.wire("M172 150V14", ICE, 6).add("M169 14C150 4 130 24 104 12V54C130 64 150 46 169 56Z", W, L("M118 26Q130 30 142 26", MIST, 3), S_ICE, 3); arm(p, "M136 140Q170 150 172 120", 173, 110, 0, 1); }
      return [glow(m === "beaten" ? "b" : "g", 100, 104, 98, .5), m === "laugh" ? L("M22 34L12 25M36 22L29 9M172 36L183 27M154 20L160 7", ICE, 6, 'class="s-rush"') : "", `<g class="${m === "laugh" ? "s-shake" : ""}">${done(k, (p.put(m === "beaten" ? "translate(92 113) rotate(5) scale(.85)" : `translate(102 98) rotate(${m === "smug" ? -3 : -8}) scale(.96)`, tome(m)), m === "smug" ? arm(p, "", 44, 143, 74) : p))}</g>`].join(""); })]);
  }
  /* a foil pack, still closed. Give it a hue from 0 to 360 for another color */
  const ZIG = (() => { let a = "M19 26", b = ""; for (let i = 0; i < 18; i++){ a += `L${19 + i * 9 + 4.5} 15L${28 + i * 9} 26`; b += `L${181 - i * 9 - 4.5} 265L${172 - i * 9} 254`; } return a + "V44C186 90 186 190 181 236V254" + b + "V236C14 190 14 90 19 44Z"; })();
  function pack(league, hue){
    const n = league === "nba" ? "nba" : "nfl", own = Number.isFinite(+hue) && hue !== null && hue !== "", h = own ? Math.round(+hue) % 360 : 0, k = n + (own ? h : ""), c = (s, l, d = 0) => "#" + [0, 8, 4].map(n => { const q = (n + (h + d + 720) / 30) % 12; return Math.round(2.55 * (l - s * Math.min(l, 100 - l) / 100 * Math.max(-1, Math.min(q - 3, 9 - q, 1)))).toString(16).padStart(2, "0"); }).join("");
    if (own) M["pf-" + k] = [`${c(95, 84)} 0,${c(90, 62)} 30,${c(82, 44)} 100`];
    return svg("pack", [keep("pk-" + k, () => {
      const f = g(own ? "pf-" + k : n === "nba" ? "pnba" : "cob"), dark = own ? c(80, 24) : n === "nba" ? "#3C1FA3" : S_COB, band = own ? c(90, 72, 18) : n === "nba" ? "#FF8A2B" : "#8CA1FF";
      if (!made.foil){ made.foil = 1; put(`<clipPath id="s-foil">${P(ZIG)}</clipPath>`); }
      const ridges = y => { let d = ""; for (let i = 0; i < 17; i++) d += `M${27.5 + i * 9} ${y}v13`; return L(d, dark, 2.4, O(.75)); };
      const p = pic().add(P(ZIG), f, `<g clip-path="url(#s-foil)">` + P("M-10 206L210 118V176L-10 264Z", band, O(.9)) + P("M-10 196L210 108V114L-10 202Z", W, O(.75)) + P("M20 0H62L-20 120V60ZM96 0H110L-20 190V170ZM200 150V196L130 280H96Z", W, O(.2)) + R(10, 40, 180, 4, 0, dark, O(.6)) + R(10, 236, 180, 4, 0, dark, O(.6)) + R(10, 44, 180, 3, 0, W, O(.5)) + ridges(26) + ridges(241) + L("M27 60C24 90 23 120 24 150", W, 5, O(.7)) + "</g>", dark, 5);
      const t = "translate(104 182) rotate(-30) scale(1.52 1.6)"; p.on(L("M22 196L58 183M16 222L62 205M40 236L74 224", W, 5, O(.75)));
      if (n === "nba") p.put("", hoop(104, 182, 52, 16)); else p.add(G(t, P(FOOT)), g("bronze"), G(t, P(STRIPE, W) + L("M-13 -3H13M-8 -8V2M0 -8V2M8 -8V2", W, 3.2) + L("M-24 -13Q-13 -18 0 -18", W, 3.5, O(.7))), S_BRZ, 5);
      return glow(n === "nba" ? "o" : "b", 100, 140, 138, .5) + done("pk" + k, p.on(G("rotate(-7 100 92)", num("EXILE", 97, 112, 74, 12) + R(48, 122, 104, 22, 11, g("gold"), LINE(4)) + T("DAILY PACK", 98.5, 138.5, 15.5, NAVY)) + P(spark(168, 226, 9) + spark(32, 128, 7), W, 'class="s-pulse"')))
        + `<g clip-path="url(#s-foil)">${P("M84 0H120L98 280H62Z", W, 'class="s-glint" opacity=".4"')}</g>`; })], 200, 280);
  }
  /* a prize mark for a list, 1 2 or 3. It has to read at 24 pixels, so everything on it is big */
  const prize = n => { n = Math.max(1, Math.min(3, Math.round(+n) || 1)); const m = ["", "gold", "silver", "bronze"][n], one = "M36 8H92L126 70H70Z";
    return svg("medal", [keep("md-" + n, () => { const p = pic().add(P(one, "", FLIP), S_SKY).add(one, g("cob"), L("M64 8L98 70", W, 10, O(.85))).add(C(100, 120, 66), g(m), C(100, 120, 53, RIM[m]) + C(100, 122, 51.5, g(m)) + L("M44 103A59 59 0 0 1 80 65", W, 8, O(.9)), RIM[m], 7).on(num(n, 96, 156, 102, 16)); return die("md" + n, p.s, p.b, 10); })]); };

  /* for share pictures: the same sticker as an image that stands alone, with its parts, its style and its letters inside, ready for drawImage. The glow stays home, its edge would show */
  const letters = {}, letter = (name, file, weight, style) => letters[file] = letters[file] || fetch("/fonts/" + file + ".woff2").then(q => q.blob()).then(b => new Promise(ok => { const f = new FileReader(); f.onload = () => ok(`@font-face{font-family:"${name}";src:url(${f.result});font-weight:${weight};font-style:${style}}`); f.readAsDataURL(b); })).catch(() => "");
  async function image(el, px = 400){
    drawIn(el); if ([...bare].some(b => el === b[0] || el.contains(b[0]))) await closet();
    const need = new Set(), find = n => { for (const a of n.attributes) for (const m of a.value.matchAll(/(?:^|url\(["']?)#([A-Za-z][\w-]*)/g)){ const t = document.getElementById(m[1]); if (t && !need.has(t) && !el.contains(t)){ need.add(t); find(t); } } for (const c of n.children) find(c); };
    find(el); const c = el.cloneNode(true), [, , w, h] = el.getAttribute("viewBox").split(" ").map(Number), type = await Promise.all([letter("Saira", "saira-latin-900-italic", 900, "italic"), letter("Saira Condensed", "saira-condensed-latin-800-normal", 800, "normal")]);
    c.setAttribute("viewBox", `-10 -10 ${w + 20} ${h + 20}`); c.setAttribute("width", px); c.setAttribute("height", Math.round(px * (h + 20) / (w + 20)));
    c.innerHTML = `<style>${CSS + type.join("")}.s-glow{display:none}</style><defs>${[...need].map(n => n.outerHTML).join("")}</defs>` + c.innerHTML;
    const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c)); await img.decode(); await new Promise(ok => setTimeout(ok, 60)); return img;   /* some browsers need a moment for the letters */
  }

  /* closet-items.js draws with the same pens: STK.tailor(pens => (mood, person, look) => "the svg inside") */
  const pens = {NAVY, ICE, W, COB, SKY, MIST, S_ICE, S_COB, S_SKY, S_GRN, S_GOLD, S_SIL, S_BRZ, S_LEA, S_COP, M, A, put, g, glow, P, L, C, E, R, G, T, N, O, LINE, at, U, star, spark, pic, crown, round, cup, HATS, FL, FOOT, STRIPE, HAND, SHOE, FLIP, PUFF, svg, keep, done, stir, look, own};
  const tailor_ = fn => { tailor = fn(pens); const l = [...bare]; bare.clear(); l.forEach(([s, m, who, k]) => { dress(m, who, k, s); s.classList.add("s-new"); }); };
  window.STK = {game, level, badge, flame, coins, stamp, coin:coin1, trophy:one("trophy"), shield:one("shield"), crown:one("crown"), gift:one("gift"), lock:one("lock"), megaphone:one("megaphone"),
    games:Object.keys(GAME), badges:Object.keys(BADGE), levels:LEVEL.map(l => l[0]), empties:Object.keys(EMPTY), empty, guy:guy1, island, podium, react, image, reacts:Object.keys(REACT), moods:Object.keys(MOODS), hats:Object.keys(HATS), big, bigs:Object.keys(BIG), ball:ball1, place, penny, pennies:Object.keys(PEN), books, pack, medal:prize, tailor:tailor_, closet, base:look};
})();
