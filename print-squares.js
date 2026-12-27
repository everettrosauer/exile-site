/* Super Bowl squares to print: one page, standing, for a pen. 100 squares, or 25 for a small room (there every square has two numbers on each side).
   The AFC is along the top, the NFC down the side, with a line for the name of the team: nobody knows them before January 31.
   Two things the page can do before it prints: draw the numbers, as often as you like, and take names and deal the squares out fair: everybody gets the same count,
   what is left over goes to different people by lot. The names live in this page only. They are not sent, not kept, not in the address. */
(function(){
  "use strict";
  const {$, el} = EX, {h, btn, ico} = AR, W = 750, H = 1012, X0 = 90, Y0 = 188, C = 66, TEN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], URL_ = "https://www.joinexile.com/squares";
  const FILE = {10:"/print/super-bowl-squares-2027.pdf", 5:"/print/super-bowl-squares-25-2027.pdf"}, LONG = 16;
  let n = 10, nums = null, crew = [], deal = [], raw = "";
  /* real dice: every order is as likely as any other */
  const rnd = k => { const a = new Uint32Array(1), top = Math.floor(4294967296 / k) * k; do crypto.getRandomValues(a); while (a[0] >= top); return a[0] % k; }, mix = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--){ const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const all = () => n * n;
  function hand(){ if (!crew.length){ deal = []; return; } const each = Math.floor(all() / crew.length), l = []; crew.forEach(c => { for (let i = 0; i < each; i++) l.push(c); }); mix(crew).slice(0, all() - l.length).forEach(c => l.push(c)); deal = mix(l); }

  function name(P, t, x, y, w){
    const words = t.split(" "), one = w / Math.max(.1, PS.wide(t, "num")), o = {"text-anchor":"middle"}, max = n === 5 ? 34 : 20; let two = null;
    if (words.length > 1 && one < max){ let best = 1e9; for (let i = 1; i < words.length; i++){ const a = words.slice(0, i).join(" "), b = words.slice(i).join(" "), m = Math.max(PS.wide(a, "num"), PS.wide(b, "num")); if (m < best){ best = m; two = [a, b, w / m]; } } }
    if (two && Math.min(two[2], max * .9) > one * 1.04){ const z = Math.min(two[2], max * .9); P.text(x, y - z * .12, two[0], z.toFixed(1), "num", o); P.text(x, y + z * .82, two[1], z.toFixed(1), "num", o); } else { const z = Math.min(one, max); P.text(x, y + z * .35, t, z.toFixed(1), "num", o); }
  }
  function sheet(){
    const P = PS.pad(W, H, "Super Bowl squares 2027, " + all() + " squares" + (nums ? ", numbers drawn" : ", numbers blank") + (crew.length ? ", " + AR.plural(crew.length, "name") : "") + ", ready to print"), {rect, line, path, text} = P, G = C * 10, big = C * 10 / n, mid = {"text-anchor":"middle"};
    /* the head */
    const z = (W - 12) / (PS.wide("SUPER BOWL SQUARES 2027", "disp") + .08), T = P.text(0, z * .725, "", z.toFixed(1), "disp"); T.append(PS.node("tspan", {}, "SUPER BOWL SQUARES "), PS.node("tspan", {fill:"#fff", stroke:"#000", "stroke-width":2.200, "paint-order":"stroke", "letter-spacing":2}, "2027"));
    text(0, 85, "Sunday, February 14, 2027. Kickoff 6:30 pm in New York.", 11.500, "ui"); text(W, 85, all() + " squares, " + (n === 10 ? "one number" : "two numbers") + " on each side", 11.500, "ui", {"text-anchor":"end"}); line(0, 95, W, 95, {"stroke-width":3});
    /* the two teams */
    rect(X0, 104, G, 44, {"stroke-width":2.200}); P.helmet(X0 + 10, 108, 48); text(X0 + 68, 135, "AFC", 27, "disp"); line(X0 + 128, 138, X0 + G - 14, 138, {"stroke-width":1, stroke:"#666"}); text(X0 + 128, 116, "Team", 9, "ui", {fill:"#333"});
    const g = P.put("g", {transform:"translate(0 " + (Y0 + G) + ") rotate(-90)"}), Q = [rect(0, 0, G, 44, {"stroke-width":2.200}), P.helmet(10, 4, 48), text(68, 31, "NFC", 27, "disp"), line(128, 34, G - 14, 34, {"stroke-width":1, stroke:"#666"}), text(128, 12, "Team", 9, "ui", {fill:"#333"})]; g.append(...Q);
    /* the corner: where to look */
    text(X0 / 2 - 2, 121, "LAST DIGIT", 17, "disp", mid); text(X0 / 2 - 2, 135, "of the score", 10.500, "ui", mid); path("M44 154H82M76 148.500L82 154L76 159.500", {"stroke-width":2}); path("M56 165V183M50.500 177L56 183L61.500 177", {"stroke-width":2});
    /* the ten numbers on both sides */
    TEN.forEach(i => { rect(X0 + i * C, 148, C, 40, {fill:"#ECECEC", "stroke-width":1}); rect(44, Y0 + i * C, 46, C, {fill:"#ECECEC", "stroke-width":1}); if (nums){ text(X0 + i * C + C / 2, 179.500, String(nums[0][i]), 33, "num", mid); text(67, Y0 + i * C + C / 2 + 11.500, String(nums[1][i]), 33, "num", mid); } });
    /* the squares */
    rect(X0, Y0, G, G, {stroke:"none"}); for (let i = 1; i < n; i++){ line(X0 + i * big, Y0, X0 + i * big, Y0 + G, {"stroke-width":1}); line(X0, Y0 + i * big, X0 + G, Y0 + i * big, {"stroke-width":1}); } if (n === 5) for (let i = 1; i < 5; i++){ line(X0 + i * big, 148, X0 + i * big, Y0, {"stroke-width":2.400}); line(44, Y0 + i * big, X0, Y0 + i * big, {"stroke-width":2.400}); }
    deal.forEach((t, i) => name(P, t, X0 + (i % n) * big + big / 2, Y0 + Math.floor(i / n) * big + big / 2, big - 9));
    rect(X0, 148, G, 40, {fill:"none", "stroke-width":2.200}); rect(44, Y0, 46, G, {fill:"none", "stroke-width":2.200}); rect(X0, Y0, G, G, {fill:"none", "stroke-width":2.800});
    /* who won what */
    const y0 = 860, rh = 25, w = 622, cx = [0, 66, 120, 174, 398, w]; rect(0, y0, w, 20, {fill:"#000", stroke:"none"}); [["AFC", 1], ["NFC", 2]].forEach(([t, i]) => text((cx[i] + cx[i + 1]) / 2, y0 + 14.500, t, 13, "disp", {fill:"#fff", "text-anchor":"middle"})); text(9, y0 + 14.500, "SCORE", 13, "disp", {fill:"#fff"}); text(cx[3] + 9, y0 + 14.500, "WINNER", 13, "disp", {fill:"#fff"}); text(cx[4] + 9, y0 + 14.500, "WINNER GETS", 13, "disp", {fill:"#fff"});
    ["Q1", "Half", "Q3", "Final"].forEach((t, i) => { const y = y0 + 20 + i * rh; text(9, y + 18.500, t.toUpperCase(), 17, "disp"); if (i) line(0, y, w, y, {"stroke-width":.8}); }); [1, 2, 3, 4].forEach(i => line(cx[i], y0 + 20, cx[i], y0 + 20 + 4 * rh, {"stroke-width":.8})); rect(0, y0, w, 20 + 4 * rh, {fill:"none", "stroke-width":2.200});
    P.code(W - 114, y0, 114, URL_);
    /* the foot */
    text(0, 996, "Where the two last digits meet, that square wins. Overtime counts for the final.", 11, "ui"); text(0, 1009, "A free fan sheet. Exile is not affiliated with the NFL.", 8.600, "ui", {fill:"#333"}); text(W, 996, "JOINEXILE.COM/SQUARES", 19, "num", {"text-anchor":"end"}); text(W, 1009, "Scan it. The live one scores itself.", 9.200, "ui", {"text-anchor":"end"});
    return P.svg;
  }

  const share = k => { const a = Math.floor(all() / k); return all() % k ? a + " or " + (a + 1) + " squares" : AR.plural(a, "square"); }, count = () => { return AR.plural(crew.length, "friend") + ", " + share(crew.length) + " each."; };
  function draw(){
    PS.show(sheet()); document.querySelectorAll("#ps-mode button").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.n) === n))); const mine = !!nums || !!crew.length; PS.own = mine; $("ps-pdf").href = FILE[n]; $("ps-pdf-t").textContent = mine ? "Blank PDF" : "Save as PDF";
    AR.fill("ps-dice", ico("dice"), nums ? "New numbers" : "Draw the numbers"); AR.fill("ps-crew", ico("pen"), crew.length ? "Change names" : "Type names");
    const wipe = btn("Wipe it clean", "linkbtn ps-wipe", () => { nums = null; crew = []; deal = []; raw = ""; draw(); $("ps-dice").focus({preventScroll:true}); }); AR.fill("ps-note", crew.length ? count() + (nums ? "" : " Now draw the numbers.") : nums ? "Don't like them? Draw again." : "Blank. Fill every square first, then draw the numbers.", mine ? wipe : null);
  }
  const tidy = s => s.replace(/\s+/g, " ").trim(), read = t => { const seen = new Set(), out = []; String(t).split(/[\n\r\t,;]+/).forEach(x => { const c = [...tidy(x.replace(/<[^>]*>/g, " ").replace(/[<>]/g, ""))].slice(0, LONG).join("").trim(); if (!c) return; let v = c, i = 2; while (seen.has(v.toLowerCase())) v = [...c].slice(0, LONG - 2).join("") + " " + i++; seen.add(v.toLowerCase()); out.push(v); }); return out; };
  function ask(){
    const area = el("textarea"), bad = h("p", "ps-bad"), go = btn("Deal the squares", "btn is-go btn--loud btn--wide", () => { const l = read(area.value); if (l.length < 2){ bad.textContent = "Two names at least. Or leave it blank and use a pen."; area.focus(); return; } if (l.length > all()){ bad.textContent = "That is " + l.length + " names for " + all() + " squares." + (n === 5 ? " Take the sheet with 100." : ""); return; } raw = area.value; crew = l; hand(); AR.shut(); draw(); try { AR.snd("deal"); } catch (_) {} $("ps-desk").scrollIntoView({block:"nearest", behavior:AR.CALM.matches ? "auto" : "smooth"}); });
    area.id = "ps-area"; area.value = raw; area.placeholder = "Maya\nMarcus\nKev\nGrandma"; area.autocomplete = "off"; area.spellcheck = false; area.setAttribute("aria-label", "Names, one on each line"); bad.setAttribute("role", "alert"); area.addEventListener("input", () => { const l = read(area.value).length; bad.textContent = ""; tell.textContent = l > 1 ? AR.plural(l, "name") + "." + (l > all() ? "" : " " + share(l) + " each.") : "One name on each line, or commas between them."; });
    const tell = h("p", null, "One name on each line, or commas between them."); AR.sheet("Who is in?", h("div", "ps-names", tell, area, bad, go, h("p", null, "The names stay on this page. We never see them."))); if (raw) area.dispatchEvent(new Event("input")); setTimeout(() => area.focus({preventScroll:true}), 60);
  }
  /* the numbers roll for a moment, then they stand */
  let roll = 0;
  function dice(){ clearInterval(roll); const end = () => { nums = [mix(TEN), mix(TEN)]; draw(); }; try { AR.snd("draw"); } catch (_) {} if (AR.CALM.matches) return end(); let k = 0; end(); roll = setInterval(() => { if (++k > 6){ clearInterval(roll); return; } nums = [mix(TEN), mix(TEN)]; PS.show(sheet()); }, 70); }
  document.querySelectorAll("#ps-mode button").forEach(b => b.addEventListener("click", () => { const v = Number(b.dataset.n); if (v === n) return; n = v; if (crew.length > all()) crew = crew.slice(0, all()); hand(); try { AR.snd("tap"); } catch (_) {} draw(); }));
  $("ps-dice").addEventListener("click", dice); $("ps-crew").addEventListener("click", ask);
  if (/[?&]25\b/.test(location.search)) n = 5;
  PS.crash("KC", "PHI"); draw(); $("ps-desk").removeAttribute("aria-busy"); PS.fonts().then(draw);
})();
