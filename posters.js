/* Two posters of /games on a laptop. Next to four rows of small tiles the big one is as tall as a poster, and a small sticker in the middle of it looked like nobody was home. So something happens on them:
   Ball IQ asks a real question (two men, one tap, the numbers flip up), "Set the line" puts a famous Super Bowl on the field and you say how big the favorite was before the books tell you.
   The answers never change: careers that are over and games that were played. Checked on December 29, 2026: careers against the lists of pro-football-reference and basketball-reference, lines against covers.com and the Las Vegas Review-Journal (they differ by half a point at most, so one point off is a hit).
     POSTERS.iq(sport)      POSTERS.line()      each a node that games.js puts next to the small tile. posters.css shows the one or the other */
(function(root){
  "use strict";
  const {el} = EX, h = AR.h, btn = AR.btn, ico = AR.ico, link = (to, cls, ...kids) => { const a = h("a", cls, ...kids); a.href = to; return a; };
  /* [the question, league, [team, number, name, his number], [the same for the other one], the word behind the number]. The bigger number is right, except where the question says otherwise */
  const Q = [
    ["Who has more rings?", "nba", ["CHI", "23", "Michael Jordan", 6], ["HOU", "25", "Robert Horry", 7], "rings"],
    ["Who ran for more yards?", "nfl", ["DET", "20", "Barry Sanders", 15269], ["DAL", "22", "Emmitt Smith", 18355], "yards"],
    ["Who threw more interceptions?", "nfl", ["GB", "4", "Brett Favre", 336], ["IND", "18", "Peyton Manning", 251], "picks"],
    ["Who hit more threes?", "nba", ["IND", "31", "Reggie Miller", 2560], ["MIA", "34", "Ray Allen", 2973], "threes"],
    ["Who has more sacks?", "nfl", ["PHI", "92", "Reggie White", 198], ["BUF", "78", "Bruce Smith", 200], "sacks"],
    ["Who has more rebounds?", "nba", ["BOS", "6", "Bill Russell", 21620], ["LAL", "13", "Wilt Chamberlain", 23924], "rebounds"],
    ["Who has more rings?", "nfl", ["SF", "16", "Joe Montana", 4], ["DAL", "94", "Charles Haley", 5], "rings"],
    ["Who has more assists?", "nba", ["DAL", "2", "Jason Kidd", 12091], ["UTAH", "12", "John Stockton", 15806], "assists"],
    ["Who scored more touchdowns?", "nfl", ["MIN", "84", "Randy Moss", 157], ["SF", "80", "Jerry Rice", 208], "touchdowns"],
    ["Who made more free throws?", "nba", ["LAL", "24", "Kobe Bryant", 8378], ["UTAH", "32", "Karl Malone", 9787], "free throws"]
  ];
  /* [year, favorite, its name, the others, their name, the line, how it ended] */
  const G = [
    ["2008", "NE", "Patriots", "NYG", "Giants", 12, "The Giants won. 17 to 14."],
    ["2002", "LAR", "Rams", "NE", "Patriots", 14, "The Patriots won. 20 to 17."],
    ["2016", "CAR", "Panthers", "DEN", "Broncos", 5, "The Broncos won. 24 to 10."],
    ["1998", "GB", "Packers", "DEN", "Broncos", 11, "The Broncos won. 31 to 24."],
    ["2021", "KC", "Chiefs", "TB", "Buccaneers", 3, "The Buccaneers won. 31 to 9."]
  ];
  const day = n => Math.floor(Date.parse(AR.day() + "T12:00:00Z") / 864e5) % n, spin = (l, i) => l.slice(i).concat(l.slice(0, i));
  const head = (k, t, p, to) => { const go = link(to, "ggo", ico("next")); go.setAttribute("aria-label", "Open " + t); return h("div", "pst__h", h("span", "pst__s", AR.sticker(k)), h("div", "", el("h3", null, t), el("p", null, p)), go); };

  function iq(sport){
    const mine = Q.filter(q => q[1] === sport), L = spin(mine, day(mine.length)).concat(Q.filter(q => q[1] !== sport)), box = h("section", "pst pst--iq tile--iq"); let at = 0, hits = 0;
    const ask = () => {
      const [text, lg, a, b, unit] = L[at % L.length], best = a[3] > b[3] ? 0 : 1, say = h("p", "pst__say", at ? hits + " of " + at + " so far." : "Tap one."), foot = h("div", "pst__f", say), keys = [a, b].map((m, i) => { const [first, last] = m[2].split(" "), n = el("b", "pst__n", "?"), k = btn("", "pst__k", () => pick(i)); k.append(h("span", "pst__j", ART.jersey(m[0], m[1], lg, last)), h("span", "pst__w", el("small", null, first), last), h("span", "pst__c", n, el("small", null, unit))); AR.dye(k, m[0], lg); k.setAttribute("aria-label", m[2]); return {k, n, v:m[3]}; });
      say.setAttribute("role", "status");
      function pick(i){
        const ok = i === best; at++; if (ok) hits++; keys.forEach((x, j) => { x.k.disabled = true; x.k.classList.add(j === best ? "is-right" : "is-wrong"); if (j === i) x.k.classList.add("is-mine"); AR.roll(x.n, 0, x.v, v => AR.num(Math.round(v))); }); AR.snd(ok ? "coin" : "lose", {vol:.6}); AR.buzz(ok ? [10, 30, 10] : 30); if (ok) AR.confetti(24, keys[i].k);
        say.textContent = (ok ? "You know ball." : "You do not know ball.") + (at > 1 ? " " + hits + " of " + at + "." : ""); foot.append(h("span", "pst__b", btn("Another one", "btn", () => { ask(); const f = box.querySelector(".pst__k"); if (f) f.focus({preventScroll:true}); }), link("/iq", "btn btn--loud is-go", "Get your IQ")));
      }
      AR.fill(box, head("iq", "Ball IQ", "Do you know ball? Prove it.", "/iq"), el("p", "pst__q", text), h("div", "pst__two", keys[0].k, el("i", "pst__or", "or"), keys[1].k), foot);
    };
    ask(); return box;
  }

  function line(){
    const L = spin(G, day(G.length)), box = h("section", "pst pst--line tile--lines"); let at = 0;
    const ask = () => {
      const [year, fav, name, dog, them, real, end] = L[at % L.length]; let v = 6; const num = el("b", "pst__v", String(v)), say = h("p", "pst__say", "Super Bowl " + year + ". You are the bookie."), foot = h("div", "pst__f", say); say.setAttribute("role", "status");
      const step = d => { const k = btn("", "pst__pm", () => { v = Math.max(1, Math.min(21, v + d)); num.textContent = String(v); num.classList.remove("is-tick"); void num.offsetWidth; num.classList.add("is-tick"); AR.buzz(6); AR.snd("tick", {pitch:.8 + v * .03, vol:.4}); AR.speak(AR.plural(v, "point")); }); k.append(ico(d < 0 ? "minus" : "plus")); k.setAttribute("aria-label", d < 0 ? "One point less" : "One point more"); return k; };
      const lock = btn("That's my line", "btn btn--loud is-go", () => {
        const off = Math.abs(v - real), ok = off <= 1; at++; box.classList.add("is-open"); field.classList.add("is-open"); lock.remove(); dial.querySelectorAll("button").forEach(b => b.remove()); AR.snd(ok ? "win" : "stamp", {vol:.6}); AR.buzz(ok ? [10, 30, 10] : 30); if (ok) AR.confetti(30, num);
        dial.replaceChildren(h("span", "pst__ans", el("small", null, "The books"), el("b", null, String(real))), h("span", "pst__ans", el("small", null, "You"), el("b", null, String(v)))); say.textContent = (ok ? "Hired. " : off < 5 ? "Close. " : "Fired. ") + end; foot.append(h("span", "pst__b", btn("Another one", "btn", () => { box.classList.remove("is-open"); ask(); const f = box.querySelector(".pst__pm"); if (f) f.focus({preventScroll:true}); }), link("/lines", "btn btn--loud is-go", "Set today's")));
      });
      const dial = h("div", "pst__dial", step(-1), h("span", "", num, el("small", null, "points")), step(1)), field = h("div", "pst__field", h("span", "pst__hm", ART.mark(fav, "nfl")), h("span", "pst__hm is-r", ART.mark(dog, "nfl", true))); foot.append(lock);
      AR.fill(box, head("lines", "Set the line", "Guess the number before the books show it.", "/lines"), el("p", "pst__q", name + " by how much?"), field, dial, foot);
    };
    ask(); return box;
  }
  root.POSTERS = {iq, line, Q, G};
})(window);
