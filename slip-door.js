/* The door to Slips: one real line of tonight with Over and Under on it. A tap puts the pick into the tray and opens /slips with it, so the first half of a slip is done before anybody has read what a slip is.
     SLIPDOOR.cards({boards, open, lg, two})    the nodes, or [] when there is nothing to say
         boards   what the function knockout answers to "lines" ({boards})
         open     how many slips are in and not decided: then it is the way to them
         lg       the league they like better, "nfl" or "nba"
         two      a laptop has room for two: from two games, the way a slip needs them
   The tray is the store "slips_tray": {p:[["<board>.<line>", "a"|"b"]], stake} (the shape is in slips.js). /games has it, and the front page for somebody who is back. Looks: slip-door.css */
(function(){
  "use strict";
  const {el} = EX, h = AR.h, ico = AR.ico, link = (href, cls, ...kids) => { const a = h("a", cls, ...kids); a.href = href; return a; };
  const row = (href, b, small) => link(href, "gsl gsl--in", AR.sticker("slips"), h("span", "gsl__t", el("b", null, b), el("small", null, small)), ico("next"));
  const tray = () => AR.store.get("slips_tray") || {}, SOON = 10 * 60e3, DAYS = 36 * 36e5;
  /* the men of the next day and a half: the league they like first, then who plays first. Ten minutes before the game it is too late to think about it */
  function lines(boards, lg){
    const now = AR.now(), all = (boards || []).flatMap(b => (b.lines || []).concat(b.more || []).map(l => ({b, l}))).filter(({l}) => l.kind === "prop" && !AR.shut_(l) && Date.parse(l.starts) - now > SOON), soon = Math.min(...all.map(x => Date.parse(x.l.starts)));
    return all.filter(x => Date.parse(x.l.starts) < soon + DAYS).sort((x, y) => (y.b.league === lg) - (x.b.league === lg) || Date.parse(x.l.starts) - Date.parse(y.l.starts));
  }
  function card({b, l}){
    const v = AR.view(l), who = String(l.who || "").replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, ""), k = who.indexOf(" ");
    const go = s => { AR.store.set("slips_tray", {p:[[b.id + "." + l.id, s]], stake:tray().stake || 100}); AR.buzz(12); AR.snd("tap"); location.href = "/slips"; };
    const side = (s, t) => { const x = AR.btn("", "gsl__b", () => go(s)); x.append(AR.mark(l, s), t); x.setAttribute("aria-label", AR.say(l, s) + ". Start a slip"); return x; };
    return h("div", "gsl", ART.jersey(v.mine, v.no, v.g), h("span", "gsl__t", h("span", "gsl__k", "Slips ", el("em", null, "2 right pays " + (UP ? (AR.UPS || [])[2] || 4 : 3) + "x")), el("b", null, k > 0 ? who.slice(k + 1) : who), el("small", null, l.line + " " + AR.stat(l.what, l.line))), h("span", "gsl__bs", side("a", "Over"), side("b", "Under")));
  }
  let UP = false;      /* a boost is charged (boost.js): the same two pay more */
  function cards({boards, open, lg, two, up}){ UP = !!up;
    if (open) return [row("/slips#mine", open === 1 ? "Your slip is in" : open + " slips are in", "See how they look")];
    const mine = (tray().p || []).filter(Array.isArray); if (mine.length) return [row("/slips", AR.plural(mine.length, "pick") + " on your slip", mine.length < 2 ? "One more and it counts" : "Not locked yet")];
    const L = lines(boards, lg), first = L[0], out = first ? [first] : []; if (two) [1, 0].forEach(far => L.forEach(x => { if (out.length < (two === true ? 2 : two) && out.every(y => y.l.who !== x.l.who && (!far || y.l.game !== x.l.game))) out.push(x); })); return out.map(card);
  }
  window.SLIPDOOR = {cards};
})();
