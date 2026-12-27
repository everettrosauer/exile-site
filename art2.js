/* Exile art, part two: the places and the things. A field, a court and a stadium at night to put behind a page, and balls, a hoop, a goal post, a whistle and a foam finger.
   Everything is worked out from real measurements (yards and feet) and drawn in code. Needs art.js first.
   ART.field({ends:"EXILE"}), ART.court(), ART.stadium() fill any box they are put in. Colors can be set from CSS: --a-turf, --a-turf2, --a-end, --a-floor, --a-paint, --a-line. */
(function(){
  "use strict";
  const {lin, p, g, soft, flip, node, use, svg, add, mix, print, star, SEAMS, E} = ART.kit, word = ART.word;
  const n1 = v => Math.round(v * 10) / 10;
  const rad = (id, cx, cy, r, stops, more) => '<radialGradient id="' + id + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '"' + (more || "") + '>' + stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] === undefined ? "" : ' stop-opacity="' + s[2] + '"') + '/>').join("") + '</radialGradient>';
  /* the same numbers every time, so a page looks the same after a reload */
  const dice = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  let once;
  const LIGHTS = [[118, 120], [452, 62], [748, 62], [1082, 120]];
  function ready(){
    if (once) return; once = true;
    const r = dice(7); let crowd = ""; for (let i = 0; i < 80; i++) crowd += '<circle cx="' + n1(r() * 110) + '" cy="' + n1(3 + (i % 5) * 8 + r() * 3) + '" r="' + n1(1 + r() * .9) + '" fill="' + ["#A9BCFF", "#5F7CFF", "#DCE5FF", "#2F49D8"][Math.floor(r() * 4)] + '" opacity="' + n1(.25 + r() * .6) + '"/>';
    add(lin("a-night", 0, 0, 0, 1, [[0, "#050A2E"], [.5, "#122083"], [1, "#2A45DE"]])
      + rad("a-lamp", .5, .5, .5, [[0, "#FFFFFF", .95], [.12, "#DCE6FF", .7], [.4, "#8FA8FF", .22], [1, "#6F8BFF", 0]])
      + rad("a-haze", .5, .5, .5, [[0, "#8EA6FF", .6], [.45, "#5B78FF", .24], [1, "#3A55F2", 0]])
      + lin("a-beam", .5, 0, .5, 1, [[0, "#DCE6FF", .34], [1, "#DCE6FF", 0]])
      + lin("a-fade", 0, 0, 0, 1, [[0, "#050A2E", 0], [1, "#050A2E", .86]])
      + '<style>.a-flash{opacity:0;animation:a-flash 7s 4}@keyframes a-flash{0%,91%,100%{opacity:0}94%{opacity:1}}.is-still .a-flash{animation:none;opacity:.8}@media (prefers-reduced-motion:reduce){.a-flash{animation:none;opacity:.8}}</style><pattern id="a-crowd" width="110" height="40" patternUnits="userSpaceOnUse">' + crowd + '</pattern>' + g("stands", "", decks()) + g("beams", 'fill="url(#a-beam)"', beams()) + g("racks", "", racks()) + g("poles", "", poles()) + g("truss", "", truss()));
  }
  const scene = (cls, w, h, html) => { ready(); const s = svg(w, h, "art--scene art--" + cls); s.setAttribute("preserveAspectRatio", "xMidYMid slice"); s.innerHTML = html; return s; };

  /* the stands: two decks that curve around, a ribbon board between them, the wall at the bottom. Drawn once with the wall at 0. */
  function decks(){
    const arc = (dy, bow) => "M0 " + dy + "Q600 " + (dy + bow) + " 1200 " + dy, back = (dy, bow) => "V" + dy + "Q600 " + (dy + bow) + " 0 " + dy + "Z";
    return '<circle cx="600" cy="-40" r="520" fill="url(#a-haze)"/>' + p(arc(-214, 90) + "V0H0Z", 'fill="#0A1352"') + p(arc(-204, 88) + back(-112, 56), 'fill="url(#a-crowd)" opacity=".5"')
      + p(arc(-108, 54) + back(-92, 48), 'fill="#4A66FF" opacity=".55"') + p(arc(-88, 46) + "V-12H0Z", 'fill="url(#a-crowd)" opacity=".85"')
      + '<circle cx="600" cy="-60" r="430" fill="url(#a-haze)"/>' + p("M0 -14H1200V0H0Z", 'fill="#0B1666"') + p("M0 -14H1200", 'stroke="#8FA8FF" stroke-opacity=".6" stroke-width="1.5"');
  }
  const beams = () => LIGHTS.map(([x, y]) => { const s = x < 600 ? 1 : -1, cone = (a, b, o) => p("M" + (x - 16) + " " + y + "L" + (x + s * a) + " 675H" + (x + s * b) + "L" + (x + 16) + " " + y + "Z", 'opacity="' + o + '"'); return cone(20, 520, .45) + cone(90, 400, .5) + cone(170, 300, .5); }).join("");
  const racks = () => LIGHTS.map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="130" fill="url(#a-lamp)" opacity=".85"/>' + p("M" + (x - 34) + " " + (y - 18) + "h68v36h-68z", 'fill="#0B1452"') + p([0, 1, 2, 3, 4, 5, 6, 7].map(i => "M" + (x - 25.5 + (i % 4) * 17) + " " + (y - 8 + (i >> 2) * 16) + "h0").join(""), 'stroke="#fff" stroke-width="12" stroke-linecap="round"')).join("");
  const poles = () => p(LIGHTS.map(([x, y]) => "M" + (x - 3.5) + " " + y + "h7V310h-7z").join(""), 'fill="#1D2F9C"');
  const truss = () => { let z = "M0 26"; for (let x = 24; x <= 1200; x += 24) z += "L" + x + " " + (x / 24 % 2 ? 8 : 26); return '<g fill="none" stroke="#1C2E9E" stroke-width="2.4">' + p("M0 8H1200M0 26H1200") + p(z, 'stroke-width="1.5"') + p(LIGHTS.map(([x, y]) => "M" + (x - 22) + " 26V" + (y - 18) + "M" + (x + 22) + " 26V" + (y - 18)).join("")) + "</g>"; };
  const stands = (y, inside) => '<rect width="1200" height="675" fill="url(#a-night)"/><use href="#' + (inside ? "a-truss" : "a-poles") + '"/><use href="#a-stands" y="' + y + '"/>';
  const lamps = o => '<use href="#a-beams" opacity="' + (o || .5) + '"/><use href="#a-racks"/>';
  /* a goal post standing at x, y, one yard is u */
  const post = (x, y, u) => { const m = "M" + n1(x) + " " + n1(y) + "v" + n1(-3.3 * u) + "M" + n1(x - 3.08 * u) + " " + n1(y - 13 * u) + "V" + n1(y - 3.33 * u) + "H" + n1(x + 3.08 * u) + "V" + n1(y - 13 * u); return '<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="' + m + '" stroke="#7A5200" stroke-width="' + n1(.34 * u) + '"/><path d="' + m + '" stroke="#FFD449" stroke-width="' + n1(.24 * u) + '"/><path d="' + m + '" stroke="#FFF3C2" stroke-width="' + n1(.07 * u) + '" transform="translate(' + n1(-.05 * u) + ' 0)"/></g>'; };

  /* ---------- the field: the red zone at night, looking at the goal post. Measured in yards. ---------- */
  function field(o){
    o = o || {};
    const top = 262, K = 3400, S = 480, at = (x, d) => [600 + x * S / d, top + K / d], pt = (x, d) => at(x, d).map(n1).join(" "), W = 26.67, END = 36, GOAL = 26;
    let bands = "", hash = "";
    for (let y = 0; y < 20; y += 5) { const a = GOAL - y, b = Math.max(7, a - 5); if (y / 5 % 2) bands += "M" + pt(-60, a) + "L" + pt(60, a) + " " + pt(60, b) + " " + pt(-60, b) + "Z"; }
    for (let y = 1; y < 19; y++) if (y % 5) for (const x of [-3.1, 3.1]) hash += "M" + pt(x - .4, GOAL - y) + "L" + pt(x + .4, GOAL - y);
    const line = (d, w) => '<path d="M' + pt(-W, d) + "L" + pt(W, d) + '" stroke-width="' + n1(w * 10 / d) + '"/>', edge = x => "M" + pt(x - .5, END) + "L" + pt(x + .5, END) + " " + pt(x + .5, 7) + " " + pt(x - .5, 7) + "Z";
    const num = (d, side) => word("10", 0, -50, 100, 220, (x, y) => at(side * (17.5 - y * .023), d + side * x * .023), 14);
    const ends = word(o.ends === undefined ? "EXILE" : o.ends, 0, 0, 100, 900, (x, y) => at(x * .049, END - 1.6 - y * .068), 34);
    return scene("field", 1200, 675, stands(334) + '<path d="M0 334H1200V675H0Z" fill="var(--a-turf,#182EB0)"/><path d="' + bands + '" fill="var(--a-turf2,#213CD2)"/>'
      + '<path d="M' + pt(-W, END) + "L" + pt(W, END) + " " + pt(W, GOAL) + " " + pt(-W, GOAL) + 'Z" fill="var(--a-end,#0B1562)"/><path d="' + ends + '" fill="var(--a-line,#DCE6FF)" opacity=".92" fill-rule="evenodd"/>'
      + '<g stroke="var(--a-line,#DCE6FF)" fill="none" opacity=".74">' + line(END, 5) + line(GOAL, 7) + line(GOAL - 5, 3.4) + line(GOAL - 10, 3.4) + line(GOAL - 15, 3.4) + '<path d="' + hash + '" stroke-width="2.2"/><path d="' + edge(-W - .5) + edge(W + .5) + '" fill="var(--a-line,#DCE6FF)" stroke="none"/></g>'
      + '<path d="' + num(GOAL - 10, -1) + num(GOAL - 10, 1) + '" fill="var(--a-line,#DCE6FF)" opacity=".6" fill-rule="evenodd"/>'
      + '<ellipse cx="600" cy="430" rx="560" ry="150" fill="url(#a-haze)"/>' + post(600, 356, 17) + lamps() + '<path d="M0 440H1200V675H0Z" fill="url(#a-fade)"/>');
  }

  /* ---------- the court: from behind the top of the arc, looking at the rim. Measured in feet. ---------- */
  function court(o){
    o = o || {};
    const top = 196, K = 7000, S = 860, B = 52, at = (x, d) => [600 + x * S / d, top + K / d], pt = (x, d) => at(x, d).map(n1).join(" ");
    let wood = "", dark = "";
    for (let i = -23; i <= 23; i++) { const x = i * 2.6; wood += "M" + pt(x, 66) + "L" + pt(x, 13.5); if ((i * 7 + 90) % 5 < 2) { const a = 20 + (i * 13 + 400) % 40, b = Math.max(13.5, a - 16); dark += "M" + pt(x, a) + "L" + pt(x + 2.6, a) + " " + pt(x + 2.6, b) + " " + pt(x, b) + "Z"; } }
    const ring = (x, d, r, a, b, n) => { const P = t => { t = (a + (b - a) * t / n) * Math.PI / 180; return at(x + r * Math.cos(t), d - r * Math.sin(t)); }; let q = P(0), s = "M" + q.map(n1).join(" "); for (let i = 1; i <= n; i++) { const m = P(i - .5), e = P(i); s += "Q" + [0, 1].map(j => n1(2 * m[j] - (q[j] + e[j]) / 2)).join(" ") + " " + e.map(n1).join(" "); q = e; } return s; };
    const rim = B - 5.25, corner = Math.acos(22 / 23.75) * 180 / Math.PI;
    const three = "M" + pt(-22, B) + "L" + ring(0, rim, 23.75, 180 - corner, corner, 12).slice(1) + "L" + pt(22, B);
    const box = (x, a, b) => "M" + pt(-x, a) + "L" + pt(x, a) + " " + pt(x, b) + " " + pt(-x, b) + "Z";
    const hoopY = at(0, B - 4)[1];
    return scene("court", 1200, 675, stands(300, true) + '<path d="M0 300H1200V675H0Z" fill="var(--a-floor,#1C35BE)"/><path d="' + dark + '" fill="#fff" opacity=".05"/><path d="' + wood + '" stroke="#060C3C" stroke-opacity=".34" stroke-width="1.1" fill="none"/>'
      + '<path d="' + box(80, 66, B) + "M" + pt(-60, B) + "L" + pt(-25, B) + " " + pt(-25, 13) + " " + pt(-60, 13) + "ZM" + pt(60, B) + "L" + pt(25, B) + " " + pt(25, 13) + " " + pt(60, 13) + 'Z" fill="var(--a-end,#0B1562)" opacity=".8"/>'
      + '<path d="' + box(8, B, B - 19) + '" fill="var(--a-paint,#3F5DFF)" opacity=".85"/><g fill="none" stroke="var(--a-line,#E4EBFF)" stroke-linejoin="round" opacity=".86"><path d="' + "M" + pt(-25, 13) + "L" + pt(-25, B) + " " + pt(25, B) + " " + pt(25, 13) + '" stroke-width="3.6"/><path d="' + box(8, B, B - 19) + ring(0, B - 19, 6, 0, 180, 6) + ring(0, rim, 4, 180, 0, 6) + '" stroke-width="2.8"/><path d="' + ring(0, B - 19, 6, 180, 360, 6) + '" stroke-width="2.4" stroke-dasharray="12 9" opacity=".7"/><path d="' + three + '" stroke-width="3.8"/></g>'
      + '<g fill="url(#a-haze)">' + soft(600, 420, 480, 130) + soft(118, 520, 46, 150) + soft(452, 500, 40, 150) + soft(748, 500, 40, 150) + soft(1082, 520, 46, 150) + '</g>' + lamps(.34) + hoopAt(600, hoopY, 19) + '<path d="M0 440H1200V675H0Z" fill="url(#a-fade)"/>');
  }
  /* the basket as it stands on the court: a padded base behind the line, an arm, the glass, the rim. u is one foot, y is the floor. */
  function hoopAt(x, y, u){
    const f = n1, rimY = y - 10 * u, r = .95 * u, at = (a, b) => f(x + a * u) + " " + f(rimY + b * u);
    let net = ""; for (let i = 0; i <= 6; i++) { const t = -1 + i / 3; net += "M" + f(x + t * r) + " " + f(rimY + Math.sqrt(1 - t * t) * r * .3) + "L" + f(x + t * r * .56) + " " + f(rimY + 1.6 * u); }
    return p("M" + at(-1.7, 9.1) + "L" + at(-1.4, 4.6) + " " + at(1.4, 4.6) + " " + at(1.7, 9.1) + "Z", 'fill="#16268F"') + p("M" + at(-1.4, 4.6) + "L" + at(1.4, 4.6) + " " + at(1.45, 5.3) + " " + at(-1.45, 5.3) + "Z", 'fill="#5C78FF"') + p("M" + at(-.45, 4.6) + "L" + at(-.3, 0) + " " + at(.3, 0) + " " + at(.45, 4.6) + "Z", 'fill="#0D1868"')
      + p("M" + at(-3, -3) + "h" + f(6 * u) + "v" + f(3.5 * u) + "h" + f(-6 * u) + "z", 'fill="#C9D6FF" fill-opacity=".22" stroke="#F2F5FF" stroke-width="' + f(.2 * u) + '"') + p("M" + at(-2.4, -2.9) + "h" + f(1.5 * u) + "l" + f(-1.3 * u) + " " + f(3.3 * u) + "h" + f(-.7 * u) + "z", 'fill="#fff" fill-opacity=".16"') + p("M" + at(-1, -1.9) + "h" + f(2 * u) + "v" + f(1.5 * u) + "h" + f(-2 * u) + "z", 'fill="none" stroke="#F2F5FF" stroke-width="' + f(.15 * u) + '"')
      + p(net, 'stroke="#fff" stroke-opacity=".85" stroke-width="' + f(.07 * u) + '"') + '<ellipse cx="' + f(x) + '" cy="' + f(rimY) + '" rx="' + f(r) + '" ry="' + f(r * .3) + '" fill="none" stroke="#FF6A2B" stroke-width="' + f(.22 * u) + '"/>';
  }

  /* ---------- the stadium: only the stands, the lamps and the cameras going off ---------- */
  function stadium(o){
    o = o || {};
    const r = dice(o.seed || 21), bunch = ["", "", "", "", "", "", ""]; let flash = "";      /* the cameras blink in seven bunches: every single one was a layer of its own for the graphics chip */
    for (let i = 0; i < 22; i++) { const x = r() * 1200, low = r() > .45, y = (low ? 322 : 208) + r() * (low ? 62 : 70) + (1 - ((x - 600) / 600) ** 2) * (low ? 28 : 40), k = (3 + r() * 6) * (o.live ? 1.25 : 1); r(); bunch[i % 7] += 'M' + n1(x) + " " + n1(y - k) + "l" + n1(k * .22) + " " + n1(k * .78) + " " + n1(k * .78) + " " + n1(k * .22) + " " + n1(-k * .78) + " " + n1(k * .22) + " " + n1(-k * .22) + " " + n1(k * .78) + " " + n1(-k * .22) + " " + n1(-k * .78) + " " + n1(-k * .78) + " " + n1(-k * .22) + " " + n1(k * .78) + " " + n1(-k * .22) + "z"; }
    [0, 1.3, 2.1, 3.4, 4.2, 5.1, 6.2].forEach((at, i) => { flash += '<path class="a-flash" style="animation-delay:-' + at + 's" d="' + bunch[i] + '"/>'; });
    const s = scene("stadium", 1200, 675, stands(424) + '<path d="M0 424H1200V675H0Z" fill="var(--a-turf,#182EB0)"/><ellipse cx="600" cy="470" rx="620" ry="120" fill="url(#a-haze)"/>' + lamps(.6) + '<g fill="#fff">' + flash + '</g><path d="M0 400H1200V675H0Z" fill="url(#a-fade)"/>');
    if (!o.live) s.classList.add("is-still"); return s;
  }


  /* ---------- the things ---------- */
  const EGG = "M-98 0C-80 -36 -40 -54 0 -54 40 -54 80 -36 98 0 80 36 40 54 0 54 -40 54 -80 36 -98 0Z";
  let things;
  function kit(){
    ready(); if (things) return; things = true;
    add(rad("a-orange", .36, .3, .74, [[0, "#FFB56B"], [.3, "#F58235"], [.66, "#D95A16"], [1, "#7C2A06"]])
      + rad("a-hide", .42, .2, .86, [[0, "#D07A48"], [.32, "#A24E24"], [.7, "#7A3214"], [1, "#3B1406"]])
      + rad("a-spot", .5, .5, .5, [[0, "#fff", .7], [.5, "#fff", .22], [1, "#fff", 0]])
      + lin("a-under", 0, 0, 0, 1, [[.5, "#1C0803", 0], [1, "#1C0803", .6]]) + lin("a-rimlight", .2, .2, .9, .9, [[.7, "#9FB6FF", 0], [1, "#C9D7FF", .8]])
      + lin("a-glass", 0, 0, .6, 1, [[0, "#DCE6FF", .5], [.5, "#8FA8FF", .2], [1, "#5B78FF", .3]])
      + lin("a-gold", 0, 0, 1, 0, [[0, "#A86A00"], [.18, "#FFD449"], [.42, "#FFF6CF"], [.62, "#FFC628"], [1, "#9A5B00"]])
      + lin("a-goldy", 0, 0, 0, 1, [[0, "#FFF3BF"], [.4, "#FFD03A"], [1, "#B87400"]])
      + lin("a-cobalt", 0, 0, .3, 1, [[0, "#7C95FF"], [.35, "#3F5DF5"], [.75, "#2236C8"], [1, "#121F86"]])
      + lin("a-steel", 0, 0, 0, 1, [[0, "#FFFFFF"], [.35, "#C3D0F2"], [.55, "#7488C4"], [.75, "#DCE6FF"], [1, "#5367A8"]])
      + '<pattern id="a-grain" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#000" opacity=".2"/><circle cx="3" cy="3" r=".8" fill="#000" opacity=".2"/><circle cx=".7" cy=".6" r=".4" fill="#fff" opacity=".2"/><circle cx="2.7" cy="2.6" r=".4" fill="#fff" opacity=".2"/></pattern>'
      + '<clipPath id="a-eggc"><path d="' + EGG + '"/></clipPath>');
  }
  const thing = (cls, box, html) => { kit(); const s = svg(1, 1, "art--thing art--" + cls); s.setAttribute("viewBox", box); s.innerHTML = html; return s; };
  function ball(kind){
    if (kind === "nba") return thing("ball", "27 0 160 160", '<circle cx="107" cy="80" r="75" fill="url(#a-orange)"/><circle cx="107" cy="80" r="75" fill="url(#a-grain)"/><g fill="none" clip-path="url(#a-ballc)">' + p(SEAMS, 'stroke="#FFC79A" stroke-opacity=".5" stroke-width="5.6"') + p(SEAMS, 'stroke="#1D0C08" stroke-width="3.6"') + '</g><ellipse cx="78" cy="40" rx="34" ry="19" transform="rotate(-30 78 40)" fill="url(#a-spot)"/><circle cx="107" cy="80" r="73.5" fill="none" stroke="url(#a-rimlight)" stroke-width="3"/>');
    const lace = [-26, -17.3, -8.6, 0, 8.6, 17.3, 26].map(x => "M" + x + " -31.5V-18.5").join("");
    return thing("ball", "0 0 200 156", '<g transform="translate(100 78) rotate(-27)">' + p(EGG, 'fill="url(#a-hide)"') + p(EGG, 'fill="url(#a-grain)"') + '<g clip-path="url(#a-eggc)" fill="none">' + p("M-58 -60C-72 -30 -72 30 -58 60M58 -60C72 -30 72 30 58 60", 'stroke="#2A0E04" stroke-opacity=".5" stroke-width="15"') + p("M-58 -60C-72 -30 -72 30 -58 60M58 -60C72 -30 72 30 58 60", 'stroke="#EEF2FF" stroke-width="12"') + p("M-100 4C-60 -20 -30 -25 0 -25 30 -25 60 -20 100 4", 'stroke="#2A0E04" stroke-opacity=".7" stroke-width="2.2"') + p(EGG, 'fill="url(#a-under)"') + '</g>'
      + '<g fill="none" stroke-linecap="round">' + p("M-33 -23.5H33" + lace, 'stroke="#1C0803" stroke-opacity=".55" stroke-width="7" transform="translate(1 2)"') + p("M-33 -25H33", 'stroke="#D9E2FF" stroke-width="5"') + p(lace, 'stroke="#FFFFFF" stroke-width="4.6"') + '</g><ellipse cx="-22" cy="-41" rx="44" ry="7" fill="url(#a-spot)" transform="rotate(-5 -22 -41)"/>' + p(EGG, 'fill="none" stroke="url(#a-rimlight)" stroke-width="2.6"') + '</g>');
  }
  /* the basket up close. The net hangs in space: strands cross at every level, the back ones paler. */
  function hoop(){
    const cx = 120, cy = 150, lv = [[42, 0], [38, 15], [33, 30], [28.5, 45], [25.5, 59], [25, 71]], P = (i, a) => { const t = a * Math.PI / 6; return n1(cx + lv[i][0] * Math.cos(t)) + " " + n1(cy + lv[i][1] + lv[i][0] * .27 * Math.sin(t)); };
    let near = "", far = "";
    for (let i = 0; i < 5; i++) for (let a = 0; a < 12; a++) { const s = a + (i % 2) * .5, t = s < 6 ? 1 : 0, seg = "M" + P(i, s) + "L" + P(i + 1, s + .5) + "M" + P(i, s) + "L" + P(i + 1, s - .5); if (t) near += seg; else far += seg; }
    return thing("hoop", "0 0 240 236", '<rect x="16" y="10" width="208" height="128" rx="7" fill="url(#a-glass)"/>' + p("M40 14H96L46 134H20V62ZM112 14H128L78 134H62Z", 'fill="#fff" opacity=".16"') + '<rect x="18.5" y="12.5" width="203" height="123" rx="5" fill="none" stroke="#F4F7FF" stroke-width="5"/><rect x="87" y="58" width="66" height="50" fill="none" stroke="#F4F7FF" stroke-width="5"/>' + p("M14 130H226V140Q226 146 220 146H20Q14 146 14 140Z", 'fill="url(#a-cobalt)"') + p("M18 132H222", 'stroke="#A9BAFF" stroke-width="1.6"')
      + p("M102 128H138V150H102Z", 'fill="#C2410C"') + p("M102 128H138V134H102Z", 'fill="#FF8A4C"')
      + '<g fill="none" stroke-linecap="round">' + p(far, 'stroke="#AFC0F5" stroke-width="1.7" opacity=".6"') + p("M78 150A42 11.5 0 0 1 162 150", 'stroke="#A8330A" stroke-width="5.5"') + p(near, 'stroke="#0A1250" stroke-opacity=".3" stroke-width="3.4"') + p(near, 'stroke="#FFFFFF" stroke-width="2.2"') + p("M78 150A42 11.5 0 0 0 162 150", 'stroke="#7A2204" stroke-width="7.4"') + p("M78 150A42 11.5 0 0 0 162 150", 'stroke="#FF6A2B" stroke-width="5.6"') + p("M84 156A42 11.5 0 0 0 130 160.5", 'stroke="#FFC29A" stroke-width="1.6"') + '</g>');
  }
  function goal(){
    const ribbon = "c10 -7 16 6 30 -1l-3 8c-12 6 -17 -6 -27 1z";
    return thing("post", "6 0 200 250", '<ellipse cx="100" cy="236" rx="46" ry="8" fill="#02041C" opacity=".4"/>' + p("M34 19V122Q34 132 44 132H156Q166 132 166 122V19", 'fill="none" stroke="#6E4300" stroke-width="11" stroke-linecap="round"') + '<rect x="95" y="130" width="10" height="66" fill="url(#a-gold)"/><rect x="29.5" y="12" width="9" height="116" rx="4.5" fill="url(#a-gold)"/><rect x="161.5" y="12" width="9" height="116" rx="4.5" fill="url(#a-gold)"/><rect x="29.5" y="122" width="141" height="11" rx="5.5" fill="url(#a-goldy)"/>' + p("M34 127.5H166", 'stroke="#FFF8DC" stroke-opacity=".8" stroke-width="1.6" transform="translate(0 -2.5)"')
      + p("M34 15" + ribbon + "M166 15" + ribbon, 'fill="#EAF0FF"') + '<rect x="83" y="172" width="34" height="64" rx="7" fill="url(#a-cobalt)"/>' + p("M83 182H117M83 226H117", 'stroke="#0B1666" stroke-opacity=".5" stroke-width="1.6"') + p(E, 'transform="translate(88.5 193) scale(.15)" fill="#fff"') + p("M88 176V232", 'stroke="#fff" stroke-opacity=".4" stroke-width="2.6" stroke-linecap="round"'));
  }
  function whistle(){
    const cord = "M46 62C16 44 30 8 92 10 146 12 190 4 202 24 208 42 162 46 122 38 88 32 62 42 54 62";
    return thing("whistle", "0 0 220 176", '<g fill="none">' + p(cord, 'stroke="#0A1250" stroke-width="10"') + p(cord, 'stroke="#EAF0FF" stroke-width="6.5"') + p(cord, 'stroke="#3F5DF5" stroke-width="6.5" stroke-dasharray="7 7"')
      + '<circle cx="50" cy="83" r="11" stroke="#0A1250" stroke-width="8"/><circle cx="50" cy="83" r="11" stroke="#8FA0D8" stroke-width="5"/><circle cx="50" cy="82.4" r="11" stroke="#F4F7FF" stroke-width="2"/></g><rect x="41" y="54" width="18" height="19" rx="5" fill="url(#a-steel)" stroke="#0A1250" stroke-width="1.8"/>'
      + p("M98 66H204Q210 66 210 72V92Q210 98 204 98L146 102C150 140 126 168 94 168 62 168 40 144 40 116 40 88 64 66 98 66Z", 'fill="url(#a-cobalt)"') + p("M98 66H204Q210 66 210 72V74C150 74 118 74 98 76 68 78 48 96 44 124 38 92 62 66 98 66Z", 'fill="#fff" opacity=".4"')
      + p("M122 66H152L146 86H122Z", 'fill="#060C3C"') + p("M122 66H152L150.5 71H122Z", 'fill="#1D2FB0"') + '<circle cx="94" cy="118" r="29" fill="#0F1B7A"/><circle cx="94" cy="118" r="29" fill="none" stroke="#A9BAFF" stroke-opacity=".6" stroke-width="2"/>' + p(E, 'transform="translate(73.5 103) scale(.27)" fill="#fff"') + p("M60 146C72 160 98 164 118 154", 'fill="none" stroke="#A9BAFF" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"') + p("M192 70V94", 'stroke="#0B1666" stroke-opacity=".5" stroke-width="3"'));
  }
  function foam(o){
    const hand = "M70 118V37C70 21 80 11 95 11 110 11 120 21 120 37V91C130 86 150 86 159 91 169 97 169 112 161 117 170 122 170 137 161 142 169 147 169 161 161 167 166 175 163 188 154 196L149 203V233H62V205C48 197 40 185 36 170L19 137C13 124 20 111 32 109 42 108 49 114 53 122L62 140 70 131Z";
    kit(); if (!document.getElementById("a-foamc")) add('<clipPath id="a-foamc"><path d="' + hand + '"/></clipPath>');
    return thing("foam", "4 2 184 244", [10, 8, 6, 4, 2].map(i => p(hand, 'fill="#101C86" transform="translate(' + i + " " + i * .8 + ')"')).join("") + p(hand, 'fill="url(#a-cobalt)"')
      + '<g clip-path="url(#a-foamc)">' + p("M56 205H156V216H56Z", 'fill="#0E1A78" opacity=".55"') + p("M56 207.5H156V213.5H56Z", 'fill="#EAF0FF"') + '<g fill="none" stroke-linecap="round"><g stroke="#0B1666" stroke-opacity=".75" stroke-width="4.6">' + p("M120 88V106C120 113 124 117 131 117H168M128 142H168M128 167H168M120 106V176") + '</g><g stroke="#fff" stroke-opacity=".3" stroke-width="2">' + p("M124 94C136 90 150 90 158 95M130 120.5H158M130 145.5H158") + '</g>' + p(hand, 'stroke="url(#a-rim)" stroke-width="7"') + p("M80 118V38C80 28 85 21 94 20", 'stroke="#fff" stroke-opacity=".42" stroke-width="5"') + '</g></g>'
      + print("", word((o && o.text) || "1", 91, 134, 60, 50), "#FFFFFF", "#0B1666", 7, "1.5 2.5").map(n => n.outerHTML).join(""));
  }

  Object.assign(ART, {field, court, stadium, ball, hoop, post:goal, whistle, foam});
})();
