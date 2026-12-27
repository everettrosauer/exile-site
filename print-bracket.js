/* The NFL playoff bracket to print: one page, lying down, for a pen. Blank, or with the 14 teams as they stand today (the league's own order, the same answer /bracket reads).
   After the Wild Card round the 1 seed plays the lowest seed that is left. So nobody can draw a fixed line from a Wild Card game to round two:
   all three winners run into one line, and out of it come three places with a name: lowest, best and middle seed left.
   The points are the ones of /bracket: 1, 2, 4, 8 and an upset in the Wild Card round counts 2 (PTS and UPSET in bracket.js). Change them there and here. */
(function(){
  "use strict";
  const {$} = EX, W = 1020, H = 740, URL_ = "https://www.joinexile.com/bracket", CF = ["AFC", "NFC"], YEAR = 2027, MON = "January February March April May June July August September October November December".split(" ");
  const CLUBS = ["BAL BUF CIN CLE DEN HOU IND JAX KC LAC LV MIA NE NYJ PIT TEN".split(" "), "ARI ATL CAR CHI DAL DET GB LAR MIN NO NYG PHI SEA SF TB WSH".split(" ")];
  const R = 42, WC = [0, 164], DV = [208, 150], TI = [380, 122], A = 128, G = [[4, 5, 218], [3, 6, 350], [2, 7, 482]], B = 398, C = 263, S = 170;
  let field = null, final = false, mode = "blank";

  function sheet(o){
    const s = o.seeds, P = PS.pad(W, H, "NFL playoff bracket " + YEAR + (s ? " with the teams as of " + o.day : ", blank") + ", ready to print"), {rect, line, path, text} = P;
    /* a place to write: the seed in the small box, the name in the big one. c 1 is the right half, seen in a mirror */
    const X = (c, x, w) => c ? W - x - w : x, row = (c, x, w, y, seed, cap, t) => {
      const l = X(c, x, w), sx = c ? l + w - 30 : l, nx = c ? l : l + 30; rect(sx, y, 30, R, {fill:seed ? "#ECECEC" : "#fff", "stroke-width":1}); rect(nx, y, w - 30, R, {"stroke-width":1});
      if (seed) text(sx + 15, y + R / 2 + 8, seed, 23, "num", {"text-anchor":"middle"}); if (cap) text(nx + 6, y + 11.500, cap, 8.800, "ui", {fill:"#333"});
      if (t){ const n = ART.team(t, "nfl").nick || t, m = ART.mark(t, "nfl", !!c), hw = 44; m.setAttribute("x", c ? nx + w - 30 - hw - 4 : nx + 4); m.setAttribute("y", y + (R - hw * 160 / 214) / 2 + (cap ? 3 : 0)); m.setAttribute("width", hw); m.setAttribute("height", hw * 160 / 214); P.svg.append(m); P.fit(c ? nx + w - 30 - hw - 9 : nx + hw + 9, y + R / 2 + 7.500 + (cap ? 4 : 0), n.toUpperCase(), 22, w - 30 - hw - 16, "num", {"text-anchor":c ? "end" : "start"}); }
    }, box = (c, x, w, y, n, hard) => rect(X(c, x, w), y, w, R * n, {fill:"none", "stroke-width":hard || 2.2}), m = (c, x) => c ? W - x : x, arrow = (c, x, y) => path("M" + m(c, x) + " " + y + "L" + m(c, x - 8) + " " + (y - 4.500) + "V" + (y + 4.500) + "Z", {fill:"#000", stroke:"none"});

    /* the head */
    const T = P.text(0, 38, "", 43, "disp"); T.append(PS.node("tspan", {}, "NFL PLAYOFF BRACKET "), PS.node("tspan", {fill:"#fff", stroke:"#000", "stroke-width":1.800, "paint-order":"stroke", "letter-spacing":2}, String(YEAR)));
    if (s){ text(470, 22, o.final ? "The field is set." : "Seeds as of " + o.day + ".", 13, "ui"); text(470, 38, o.final ? "14 teams, one trophy." : "Final on January 10.", 10.500, "ui", {fill:"#333"}); }
    text(676, 37, "Name", 14, "ui"); line(722, 38, W, 38, {"stroke-width":1.400}); line(0, 52, W, 52, {"stroke-width":3});

    [0, 1].forEach(c => {
      const t = i => s ? s[c][i - 1] : "";
      /* what the rounds are called and when they are */
      const l = X(c, 0, 358); rect(l, 62, 358, 34, {fill:"#000", stroke:"none"}); [[WC, "Wild Card", "January 16 to 18"], [DV, "Divisional", "January 23 and 24"]].forEach(([q, a, b]) => { const mid = m(c, q[0] + q[1] / 2); text(mid, 77.500, a.toUpperCase(), 16.500, "disp", {fill:"#fff", "text-anchor":"middle"}); text(mid, 90, b, 9.200, "ui", {fill:"#fff", "text-anchor":"middle"}); });
      text(m(c, 0), 122, CF[c], 25, "disp", {"text-anchor":c ? "end" : "start"}); text(m(c, WC[1]), 121, "Rests this round", 9.200, "ui", {"text-anchor":c ? "start" : "end", fill:"#333"});
      /* round one: the 1 seed goes straight on, this line is the only one that is sure */
      row(c, WC[0], WC[1], A, 1, "", t(1)); box(c, WC[0], WC[1], A, 1); path("M" + m(c, WC[1]) + " " + (A + R / 2) + "H" + m(c, DV[0]), {"stroke-width":2.200});
      G.forEach(([a, b, y]) => { row(c, WC[0], WC[1], y, a, "", t(a)); row(c, WC[0], WC[1], y + R, b, "", t(b)); box(c, WC[0], WC[1], y, 2); });
      /* three winners, one line, three places */
      const bus = 186, low = A + R * 1.5, b1 = B + R / 2, b2 = B + R * 1.5, last = G[2][2] + R; G.forEach(g => path("M" + m(c, WC[1]) + " " + (g[2] + R) + "H" + m(c, bus))); path("M" + m(c, bus) + " " + low + "V" + last); [low, b1, b2].forEach(y => { path("M" + m(c, bus) + " " + y + "H" + m(c, DV[0] - 6)); arrow(c, DV[0] - 1, y); });
      /* round two */
      row(c, DV[0], DV[1], A, 1, "", t(1)); row(c, DV[0], DV[1], A + R, "", "Lowest seed left"); box(c, DV[0], DV[1], A, 2); row(c, DV[0], DV[1], B, "", "Best seed left"); row(c, DV[0], DV[1], B + R, "", "Middle seed left"); box(c, DV[0], DV[1], B, 2);
      const nx = X(c, DV[0], DV[1]); ["The 1 seed plays the", "lowest seed left."].forEach((x, i) => text(nx, 262 + i * 18, x.toUpperCase(), 16.500, "disp")); ["Pick your three winners,", "then sort them by seed.", "The other two play", "each other."].forEach((x, i) => text(nx, 300 + i * 14.500, x, 10, "ui", {fill:"#222"}));
      /* the title game */
      row(c, TI[0], TI[1], C, "", ""); row(c, TI[0], TI[1], C + R, "", ""); box(c, TI[0], TI[1], C, 2); [[A + R, C + R / 2], [B + R, C + R * 1.5]].forEach(([y, z]) => path("M" + m(c, DV[0] + DV[1]) + " " + y + "H" + m(c, 369) + "V" + z + "H" + m(c, TI[0])));
      const mid = m(c, TI[0] + TI[1] / 2); text(mid, C + 2 * R + 18, CF[c] + " TITLE GAME", 16, "disp", {"text-anchor":"middle"}); text(mid, C + 2 * R + 31, "January 31", 9.600, "ui", {"text-anchor":"middle", fill:"#333"});
      /* the Super Bowl */
      path("M" + mid + " " + C + "V" + (S + R)); rect(X(c, TI[0], TI[1]), S, TI[1], R, {"stroke-width":2.200}); text(X(c, TI[0], TI[1]) + 7, S + 12, CF[c] + " champion", 8.800, "ui", {fill:"#333"}); path("M" + mid + " " + S + "V" + 132);
    });
    rect(TI[0], 62, W - 2 * TI[0], 70, {"stroke-width":3}); P.icon("cup", TI[0] + 7, 72, 50, 1.150); text(TI[0] + 66, 79, "Champion", 10.500, "ui", {fill:"#222"}); line(TI[0] + 66, 119, W - TI[0] - 12, 119, {"stroke-width":1, stroke:"#777"}); text(W / 2, 150, "SUPER BOWL LXI", 17, "disp", {"text-anchor":"middle"}); text(W / 2, 163, "February 14", 9.600, "ui", {"text-anchor":"middle", fill:"#222"});

    /* the points */
    const px = TI[0], pw = W - 2 * px, py = 396, rh = 24.500, cols = [px, px + 122, px + 176, px + 208, px + pw], pts = [["Wild Card", 1], ["Wild Card upset", 2], ["Divisional", 2], ["Title game", 4], ["Super Bowl", 8]]; rect(px, py, pw, 25, {fill:"#000", stroke:"none"}); text(px + 9, py + 18, "POINTS", 16, "disp", {fill:"#fff"}); [[cols[1] + 27, "Right picks"], [cols[2] + 16, "Each"], [(cols[3] + cols[4]) / 2, "Points"]].forEach(([x, t]) => text(x, py + 16, t, 8.800, "ui", {fill:"#fff", "text-anchor":"middle"}));
    pts.forEach(([t, n], i) => { const y = py + 25 + i * rh; line(px, y + rh, px + pw, y + rh, {"stroke-width":.8}); text(px + 9, y + 16.500, t, 11.500, "ui"); text((cols[2] + cols[3]) / 2, y + 18, String(n), 17, "num", {"text-anchor":"middle"}); }); const ty = py + 25 + 5 * rh; text(px + 9, ty + 17, "ALL TOGETHER", 13, "disp"); [1, 2].forEach(i => line(cols[i], py + 25, cols[i], ty, {"stroke-width":.8})); line(cols[3], py + 25, cols[3], ty + rh, {"stroke-width":.8}); rect(px, py, pw, 25 + 6 * rh, {fill:"none", "stroke-width":2.200});

    /* the foot */
    line(0, 588, W, 588, {"stroke-width":3}); text(0, 612, "HOW IT WORKS", 18, "disp"); [["1", s ? "Circle the winner of every game." : "Write in the seven seeds of both sides."], ["2", s ? "Put the three winners into round two, sorted by seed." : "Circle your winners. Sort the three by seed for round two."], ["3", "Go on until one team is left. That is your champion."], ["4", "Wild Card upset: the 5, 6 or 7 seed wins. That counts 2."]].forEach(([n, t], i) => { const y = 633 + i * 20; P.put("circle", {cx:7.500, cy:y - 4, r:7.500, fill:"#000"}); text(7.500, y + .4, n, 11.500, "num", {fill:"#fff", "text-anchor":"middle"}); text(22, y, t, 11, "ui"); });
    text(0, 732, "A free fan sheet. Exile is not affiliated with the NFL.", 8.300, "ui", {fill:"#444"});
    rect(420, 602, 216, 126, {"stroke-width":2.200}); text(434, 627, "TIE BREAKER", 20, "disp"); ["Points in the", "Super Bowl, both", "teams together.", "Closest guess wins."].forEach((t, i) => text(434, 650 + i * 16, t, 10.500, "ui", i === 3 ? {fill:"#333"} : {})); rect(552, 638, 70, 56, {"stroke-width":1.400});
    P.code(894, 602, 126, URL_); const e = {"text-anchor":"end"}; text(878, 620, "PAPER CAN'T TALK TRASH.", 19, "disp", e); text(878, 640, "THE LIVE ONE DOES.", 19, "disp", e); text(878, 660, "Scan it and pick with friends.", 10.500, "ui", e); text(878, 675, "It keeps score by itself.", 10.500, "ui", e); text(878, 713, "JOINEXILE.COM/BRACKET", 19, "num", e); text(878, 727, "Free. No login needed.", 9.200, "ui", Object.assign({fill:"#333"}, e));
    return P.svg;
  }

  const day = d => MON[d.getMonth()] + " " + d.getDate(), draw = () => { const live = mode === "live" && field; PS.show(sheet(live ? {seeds:field, final, day:day(new Date(AR.now()))} : {})); document.querySelectorAll("#ps-mode button").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.m === "live") === !!live))); $("ps-note").textContent = live ? (final ? "The 14 teams are final." : "If the season ended today. Final on January 10.") : "Empty, for your own pen."; $("ps-pdf-t").textContent = live ? "Blank PDF" : "Save as PDF"; PS.own = !!live; };
  document.querySelectorAll("#ps-mode button").forEach(b => b.addEventListener("click", () => { mode = b.dataset.m; try { AR.snd("tap"); } catch (_) {} draw(); }));
  /* the teams as they stand. No answer: the blank sheet is all anybody needs, the switch stays away */
  async function load(){
    try {
      const d = await AR.api("teams", {league:"nfl"}, 6e4), s = CF.map((c, k) => d.teams.filter(t => t.conf === c && CLUBS[k].includes(t.t)).sort((a, b) => a.rank - b.rank).slice(0, 7).map(t => t.t)); if (!s.every(l => l.length === 7)) return;
      field = s; const l = d.teams.filter(t => CF.includes(t.conf)); final = l.length === 32 && l.every(t => Number(t.w) + Number(t.l) + Number(t.d || 0) >= 17); PS.crash(s[0][0], s[1][0]); const b = document.querySelector('#ps-mode [data-m="live"]'); b.disabled = false; b.textContent = final ? "The 14 teams" : "Teams today"; if (/[?&]teams\b/.test(location.search)){ mode = "live"; draw(); }
    } catch (_) { const b = document.querySelector('#ps-mode [data-m="live"]'); b.disabled = true; }
  }
  PS.crash("BUF", "SF"); PS.fonts().then(() => { draw(); $("ps-desk").removeAttribute("aria-busy"); return load(); });
})();
