/* Your hand: the three picks as real playing cards. A cream face, the shirt twice, upright and upside down like a king, in two corners the number, over or under as the suit and the town, and his name on a band of cloth between the two.
     HAND.card(l, s)                    one card, an svg, 250 by 350. l: a line of the board, s: "a" over, "b" under
     HAND.dress(box, L, still)          the hand of deck.js: the three buttons in .dk__fan become cards. They lie on the felt, slide together, open into a hand, a lamp goes on, then the loud button comes. 1.2 seconds, a tap skips it, "less motion" shows the hand at once
     HAND.node(L)                       the hand as one picture that stands still, 660 by 440: for the own seat at the table (tonight-scene.js)
     await HAND.paint(x, L, {x, y, w})  the same on a canvas (tonight-pic.js has to be there)
   L: [{l, s}, ...]. {shut:true} instead of a pick is a card face down: what goes into the chat before its game has begun. HAND.ready: hand.css is here. It comes late, with the first pick: the first screen of a page does not wait for it (deck.js, tonight-scene.js). */
(function(){
  "use strict"; if (window.HAND) return;
  const NS = "http://www.w3.org/2000/svg", W = 660, H = 440, FACE = ["#fffaf0", "#f2e9d6", "#a59c82"], INK = "#1d3329", SUIT = {a:"#2f6049", b:"#8c4336"}, NAME = "ExileHead", TEXT = "ExileText", calm = () => window.AR && AR.CALM.matches;
  /* where the three are: x, y of the middle, the turn. In the picture of 660 by 440 */
  const SPOTS = [[143, 232, -12], [330, 206, 0], [517, 232, 12]], BAND = [142, 66];
  const lum = c => { const m = /^#(..)(..)(..)/.exec(c || ""); return m ? (.299 * parseInt(m[1], 16) + .587 * parseInt(m[2], 16) + .114 * parseInt(m[3], 16)) / 255 : 0; };
  /* what stands on a card */
  const facts = (l, s) => { const v = AR.view(l), two = l.kind === "total", t = v.mine || v.t[0] || "", c = AR.cloth(ART.team(t, v.g).c1 || "#2f6049"), num = two || l.kind === "prop" ? String(l.line) : v.num; return {v, two, t, c, num, town:two ? "Both" : t, name:two ? v.t.join(" and ") : v.last, sub:two ? "total points" : l.kind === "prop" ? v.stat : v.pre ? v.pre + " " + v.num : "win the game", yes:l.kind === "spread", ball:l.kind === "prop" && v.g !== "nba"}; };
  const wide = (t, k) => [...String(t)].reduce((s, q) => s + (/[.,'1ijl ]/.test(q) ? .32 : /[mwMW]/.test(q) ? .86 : /[A-Z]/.test(q) ? .68 : .53), 0) * k, fit = (t, k, room) => Math.min(k, k * room / Math.max(1, wide(t, k)));
  /* every word on a card: [text, x, y, size, color, face, weight]. The number in two corners, the second time upside down, and the name on the band. It is as wide as what the next card leaves of it (ROOM, out of spots): a long one stands in two lines. The full pick is the line under the hand (deck.js). The svg and the canvas write from this list */
  const halves = t => { const L = [...String(t).matchAll(/[ -]/g)].map(m => m.index + (m[0] === "-" ? 1 : 0)).sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2)); return L.length ? [t.slice(0, L[0]).trim(), t.slice(L[0]).trim()] : [t]; };
  const words = (f, s, ROOM = 166) => { const k = fit(f.num, 42, f.ball ? 86 : 92), one = fit(f.name, 38, ROOM), T = one < 27 ? halves(f.name) : [f.name], n = T.length > 1 ? Math.min(29, ...T.map(t => fit(t, 29, ROOM))) : one, y = BAND[0] + BAND[1] / 2; return {corner:[[f.num, 15, 17 + k * .74, k, SUIT[s], NAME, 700]], band:T.map((t, i) => [t, 15, T.length > 1 ? y - 3 + i * 27 : y + n * .33, n, "#fbf6eb", NAME, 700, "hnd-n"]), suit:[31, 17 + k * .74 + 25]}; };
  const text = ([t, x, y, k, c, face, w, cls]) => `<text${cls ? ` class="${cls}"` : ""} x="${x}" y="${y.toFixed(1)}" font-family="${face},serif" font-weight="${w}" font-size="${k.toFixed(1)}" fill="${c}">${String(t).replace(/[&<>]/g, q => ({"&":"&amp;", "<":"&lt;", ">":"&gt;"}[q]))}</text>`;
  const suit = (f, s, x, y) => f.yes ? s === "a" ? `<path d="M${x - 11} ${y}L${x - 3} ${y + 8}L${x + 12} ${y - 9}" fill="none" stroke="${SUIT.a}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="M${x - 9} ${y - 9}L${x + 9} ${y + 9}M${x + 9} ${y - 9}L${x - 9} ${y + 9}" fill="none" stroke="${SUIT.b}" stroke-width="6" stroke-linecap="round"/>` : s === "a" ? `<path d="M${x} ${y - 11}L${x + 13} ${y + 9}L${x - 13} ${y + 9}Z" fill="${SUIT.a}"/>` : `<path d="M${x} ${y + 11}L${x + 13} ${y - 9}L${x - 13} ${y - 9}Z" fill="${SUIT.b}"/>`;
  const inside = (n, x, y, w) => { const v = (n.getAttribute("viewBox") || "0 0 100 100").split(/[ ,]+/).map(Number), q = n.cloneNode(true); [["x", x], ["y", y], ["width", w], ["height", (w * v[3] / v[2]).toFixed(1)]].forEach(a => q.setAttribute(...a)); q.removeAttribute("class"); q.removeAttribute("style"); return new XMLSerializer().serializeToString(q); };
  let no = 0;
  /* the card without (mute) or with its words */
  const inner = (l, s, mute, room) => {
    const f = facts(l, s), w = words(f, s, room), K = STK.kit, id = "hnd" + ++no, prop = l.kind === "prop" && (f.v.mine || !f.v.t[0]), art = (t, big) => prop ? inside(ART.jersey(f.v.mine, f.v.no, f.v.g), ...(f.ball ? [62, 30, 134] : [52, 20, 148])) : f.two ? inside(ART.mark(f.v.t[0], f.v.g), 62, 62, 76) + inside(ART.mark(f.v.t[1], f.v.g, true), 130, 62, 76) : inside(ART.mark(f.v.mine, f.v.g), 74, 28, 120);
    const half = `<svg x="0" y="0" width="250" height="${BAND[0]}" viewBox="0 0 250 ${BAND[0]}" overflow="hidden">${art()}</svg>` + suit(f, s, ...w.suit) + (mute ? "" : w.corner.map(text).join(""));
    return K.lit(K.box(3, 3, 244, 344, 20), FACE, 2.200) + half + `<g transform="rotate(180 125 175)">${half}</g>` + K.lit(K.box(3, BAND[0], 244, BAND[1], 1), f.c, 1.400) + (mute ? "" : w.band.map(text).join(""));
  };
  /* face down: dark cloth in a cream edge, a thin line, and the E with its dot in a ring. The letter is drawn, so a picture has it too */
  const E = "M4 0L100 0L103 38L92 38C88 18 80 11 60 11L52 11L52 58L58 58C68 58 72 53 74 42L82 42L82 86L74 86C72 74 68 69 58 69L52 69L52 119L64 119C86 119 94 110 99 88L110 88L106 130L4 130L4 121C15 119.500 18 118 18 111L18 19C18 12 15 10.500 4 9Z";
  const back = () => { const K = STK.kit; return K.lit(K.box(3, 3, 244, 344, 20), FACE, 2.200) + K.P(K.box(17, 17, 216, 316, 10), "#1f4535") + `<g fill="none" stroke="#7ea893" stroke-width="2.500"><path d="${K.box(27, 27, 196, 296, 5)}"/><circle cx="125" cy="175" r="66"/></g>` + K.P(K.pos(E + K.circ(124, 119, 11), 82, 135, 0, .62), "#eae0c8"); };
  const side = (q, mute, room) => q.shut ? back() : inner(q.l, q.s, mute, room);
  const svg = (w, h, s, cls) => { const n = document.createElementNS(NS, "svg"); n.setAttribute("viewBox", `0 0 ${w} ${h}`); n.setAttribute("class", cls || "hnd-s"); n.setAttribute("aria-hidden", "true"); n.setAttribute("focusable", "false"); n.innerHTML = s; return n; };
  const card = (l, s, room) => svg(250, 350, inner(l, s, false, room)), lamp = () => STK.kit.spot(330, 212, 232), at = ([x, y, a], s) => `<g transform="translate(${x} ${y}) rotate(${a}) translate(-125 -175)">${s}</g>`;
  /* five (1 on 1) reach a little over the box on both sides, so that every name can be read. room: how much of a card the next one leaves free */
  const spots = n => { const R = n === 2 ? 105 : Math.min(280, 70 * (n - 1)), P = n === 3 ? SPOTS.slice() : Array.from({length:n}, (_, i) => { const k = n < 2 ? 0 : i / (n - 1) * 2 - 1; return [330 + k * R, 206 + Math.abs(k) * 26, k * 12]; }); P.room = n === 3 ? 166 : n < 2 ? 218 : Math.min(190, 2 * R / (n - 1) - 20); return P; };
  const node = L => { const P = spots(L.length), n = svg(W, H, L.map((q, i) => at(P[i], side(q, false, P.room))).join(""), "hnd-p"); n.style.overflow = "visible"; return n; };

  /* ---------- on the page ---------- */
  function dress(box, L, still){
    const fan = box.querySelector(".dk__fan"), B = fan ? [...fan.querySelectorAll(".dkm")] : []; if (!fan || fan.classList.contains("hnd") || B.length !== L.length) return; const P = spots(L.length); fan.classList.add("hnd"); box.classList.add("has-hnd");
    B.forEach((b, i) => { b.classList.add("hnd__c"); [...b.children].forEach(k => { if (!k.classList.contains("sr")) k.remove(); }); b.prepend(card(L[i].l, L[i].s, P.room)); b.style.setProperty("--x", ((P[i][0] - 330) / 2.5).toFixed(1) + "%"); b.style.setProperty("--y", ((P[i][1] - 206) / 3.5).toFixed(1) + "%"); b.style.setProperty("--r", P[i][2] + "deg"); b.style.zIndex = i + 1; });
    const light = svg(W, H, lamp(), "hnd__l"); fan.append(light) /* behind the cards (hand.css), and last: the second card stays the second child */; if (still || calm() || !light.animate) return;
    const T = 1200, run = [], go = (n, f, o) => { if (n) run.push(n.animate(f, Object.assign({duration:T, fill:"backwards"}, o))); }, mid = (L.length - 1) / 2, io = "cubic-bezier(.45,.05,.25,1)", out = "cubic-bezier(.2,.75,.25,1)";
    /* 0.0 they lie on the felt, 0.4 they slide together, 0.7 they open, 1.2 the button */
    B.forEach((b, i) => { const k = i - mid, lie = `translate(${(k * (mid > 1 ? 46 : 88)).toFixed(1)}%,${[5, 2, 6][i % 3]}%) rotate(${[-4, 2, 5][i % 3]}deg) scale(.8)`, one = `translate(${k * 3}%,3%) rotate(${k * 2}deg) scale(.84)`; go(b, [{transform:lie, opacity:0}, {transform:lie, opacity:1, offset:.1}, {transform:lie, opacity:1, offset:.33, easing:io}, {transform:one, opacity:1, offset:.58, easing:out}, {transform:`translate(${b.style.getPropertyValue("--x")},${b.style.getPropertyValue("--y")}) rotate(${P[i][2]}deg)`, opacity:1, offset:.92}, {transform:`translate(${b.style.getPropertyValue("--x")},${b.style.getPropertyValue("--y")}) rotate(${P[i][2]}deg)`, opacity:1}]); });
    go(light, [{opacity:0}, {opacity:0, offset:.58, easing:"ease-out"}, {opacity:1, offset:.84}, {opacity:1}]); [...box.children].forEach(n => { if (n !== fan) go(n, [{opacity:0}, {opacity:0, offset:.84, easing:"ease-out"}, {opacity:1}]); });
    if (window.AR && AR.snd){ setTimeout(() => { if (run[0] && run[0].playState === "running") AR.snd("flip", {vol:.6}); }, 400); }
    /* a tap on the felt or a card is "I know": the hand stands. Every button and link around it does what it says at any time */
    const skip = e => { if (!run.some(a => a.playState === "running")) return box.removeEventListener("click", skip, true); if (e.target.closest("a,button:not(.hnd__c)")) return; e.preventDefault(); e.stopPropagation(); run.forEach(a => a.finish()); box.removeEventListener("click", skip, true); }; box.addEventListener("click", skip, true);
  }

  /* ---------- on a canvas: the drawing as an image, the words by hand (an image does not know our letters) ---------- */
  async function paint(x, L, o){
    const k = o.w / W, P = spots(L.length), pics = await Promise.all(L.map(q => TNPIC.img(svg(250, 350, side(q, true, P.room)), Math.round(250 * k)))), light = await TNPIC.img(svg(W, 520, `<g transform="translate(0 40)">${lamp()}</g>`) /* the lamp is higher than the hand, and an image cuts what looks over its edge */, Math.round(o.w)); x.save(); x.translate(o.x, o.y); x.drawImage(light.i, 0, -40 * k, o.w, 520 * k); x.scale(k, k);
    const say = ([t, X, Y, q, c, face, w]) => { x.font = `${w} ${q}px ${face}`; x.fillStyle = c; x.fillText(t, X, Y); }; x.textAlign = "left"; x.textBaseline = "alphabetic";
    L.forEach(({l, s, shut}, i) => { const w = shut ? {corner:[], band:[]} : words(facts(l, s), s, P.room); x.save(); x.translate(P[i][0], P[i][1]); x.rotate(P[i][2] * Math.PI / 180); x.translate(-125, -175); x.drawImage(pics[i].i, 0, 0, 250, 350); w.corner.forEach(say); w.band.forEach(say); x.translate(125, 175); x.rotate(Math.PI); x.translate(-125, -175); w.corner.forEach(say); x.restore(); }); x.restore();
  }

  const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "/hand.css"; const ready = new Promise(ok => { css.onload = css.onerror = () => ok(true); }); document.head.append(css);
  window.HAND = {card, node, dress, paint, ready, W, H};
})();
