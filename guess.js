/* You set the line: the small game over the table of /lines, for everybody who would never read a price. Five numbers a day: a man with his last five games, or a whole game with both teams.
   Push the number to where you think the sportsbooks have it, then theirs comes in. The closer, the more points, 100 at most. Nothing is picked and nothing is staked, and after five of them
   everybody knows what a line is. The five come from the lines that are up right now, and everybody gets the same ones on that day.
   Today's five, the best score and the days in a row stay on this phone: AR.store "guess_nfl", "guess_nba", "guess_rec". lines.js calls GUESS.show(league), and GUESS.fold folds it up again on a phone. */
(function(){
  "use strict";
  const {$, el} = EX, {h, btn, btnIco, ico} = AR, N = 5, box = $("ln-guess"); if (!box) return;
  /* ask: the question. lo, hi: both ends of the scale (the same for everybody, so they give nothing away). tol: so far off is worth nothing. dead: this close counts as dead on */
  const K = {
    passing_yards:{ask:"How many passing yards?", unit:"pass yards", lo:140.5, hi:340.5, step:1, tol:60, dead:2}, rushing_yards:{ask:"How many rushing yards?", unit:"rush yards", lo:10.5, hi:130.5, step:1, tol:36, dead:1},
    receiving_yards:{ask:"How many receiving yards?", unit:"rec yards", lo:10.5, hi:130.5, step:1, tol:36, dead:1}, receptions:{ask:"How many catches?", unit:"catches", lo:.5, hi:10.5, step:1, tol:4.5, dead:0},
    points:{ask:"How many points?", unit:"points", lo:4.5, hi:40.5, step:1, tol:10, dead:0}, rebounds:{ask:"How many rebounds?", unit:"rebounds", lo:.5, hi:16.5, step:1, tol:5.5, dead:0},
    assists:{ask:"How many assists?", unit:"assists", lo:.5, hi:14.5, step:1, tol:5.5, dead:0}, threes:{ask:"How many threes?", unit:"threes", lo:.5, hi:6.5, step:1, tol:3.5, dead:0}};
  const GAME = {spread:{nfl:[-17.5, 17.5, 9], nba:[-19.5, 19.5, 11]}, total:{nfl:[32.5, 59.5, 11], nba:[199.5, 251.5, 20]}};
  const rule = q => q.k === "spread" || q.k === "total" ? {lo:GAME[q.k][q.g][0], hi:GAME[q.k][q.g][1], tol:GAME[q.k][q.g][2], step:.5, dead:.5} : K[q.k];
  const points = (q, v) => { const r = rule(q), off = Math.abs(v - q.v); return off <= r.dead ? 20 : Math.max(0, Math.min(19, Math.round(20 * (1 - off / r.tol)))); };
  const nick = (t, g) => (ART.team(t, g) || {}).nick || t, r1 = n => String(Math.round(n * 10) / 10), key = g => "guess_" + g, sum = a => a.reduce((x, y) => x + y, 0), plus = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  /* what the number says. A spread stands on the home team here: 3 is "home by 3", -3 is "away by 3" */
  const say = (q, v) => q.k !== "spread" ? r1(v) : v === 0 ? "Even" : (v > 0 ? q.h : q.a) + " by " + r1(Math.abs(v)), loud = (q, v) => q.k === "spread" ? v === 0 ? "even" : nick(v > 0 ? q.h : q.a, q.g) + " by " + r1(Math.abs(v)) : r1(v) + " " + (q.k === "total" ? "points" : K[q.k].unit);
  const WORD = p => p === 20 ? "Dead on." : p >= 16 ? "Sharp." : p >= 11 ? "Close." : p >= 5 ? "Lukewarm." : p > 0 ? "Cold." : "Not even close.";
  const END = n => n >= 90 ? "Hire this one." : n >= 75 ? "You could run the place." : n >= 55 ? "Not bad for a visitor." : n >= 35 ? "The books say thanks." : "Please never open a sportsbook.";

  /* ---------- today's five ---------- */
  async function deal(g){
    const day = AR.day(), had = AR.store.get(key(g)); if (had && had.day === day && Array.isArray(had.q) && had.q.length === N) return had;
    const [P, L, T] = await Promise.all([AR.api("props", {league:g}, 6e4).catch(() => null), AR.api("lines", {league:g}, 6e4).catch(() => null), AR.api("teams", {league:g}, 36e5).catch(() => null)]), now = AR.now();
    /* every line draws its own number for the day. So friends who open it an hour apart still get the same five, less what has kicked off since */
    const lots = (list, id) => list.map(x => [AR.rng("set the line " + g + " " + day + " " + id(x))(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
    const rec = t => { const x = ((T && T.teams) || []).find(z => z.t === t), n = x && x.w + x.l + (x.d || 0); return x ? {w:[x.w, x.l].concat(x.d ? [x.d] : []), pts:x.pf ? r1(g === "nfl" ? x.pf / Math.max(1, n) : x.pf) : ""} : null; };
    const fits = q => { const r = rule(q); return typeof q.v === "number" && q.v > r.lo && q.v < r.hi; };
    const men = lots(((P && P.props) || []).filter(p => p && K[p.stat] && Date.parse(p.starts) > now && Array.isArray(p.last) && p.last.length > 3 && !/^out/i.test(p.status || "")).slice(0, 60), p => p.id).map(p => ({k:p.stat, g, id:p.pid, who:p.name, t:p.t, num:p.num, pos:p.pos, vs:(p.home ? "vs " : "@ ") + p.opp, at:p.starts, last:p.last.slice(0, 5), v:p.line})).filter(fits);
    const week = lots(((L && L.games) || []).filter(x => x && !x.closed && x.main && Date.parse(x.starts) > now && Date.parse(x.starts) < now + 7 * 864e5), x => x.id), games = k => week.filter(x => typeof x.main[k] === "number").map(x => ({k, g, id:x.id, a:x.away, h:x.home, at:x.starts, ra:rec(x.away), rh:rec(x.home), v:x.main[k]})).filter(fits);
    const out = [], seen = new Set(), take = (list, n) => { for (const q of list){ if (n < 1) break; const id = q.who ? q.who : q.a + q.h; if (seen.has(id) || (q.who && out.some(o => o.t === q.t))) continue; seen.add(id); out.push(q); n--; } };
    /* men first: he has five games to look at, so everybody has an idea. One spread and one total between them. On a day without player lines it is games only */
    take(men, 3); const S = games("spread"), G = games("total"); take(S, men.length > 2 ? 1 : 3); take(G, N - out.length); take(S, N - out.length); take(men, N - out.length); if (out.length < N) return null;
    const q = out.filter(x => x.who), r = out.filter(x => !x.who), five = [q[0], r[0], q[1], r[1], q[2]].filter(Boolean).concat(q.slice(3), r.slice(2)).slice(0, N); return {day, q:five, a:[]};
  }

  /* ---------- the pictures ---------- */
  const art = q => { const n = h("span", "lg__pic" + (q.who ? "" : " is-two"), q.who ? ART.jersey(q.t, q.num || "", q.g, q.who.split(" ").slice(-1)[0].length > 3 ? q.who.replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, "").split(" ").slice(1).join(" ") : undefined) : [ART.mark(q.a, q.g), ART.mark(q.h, q.g, true)]); n.setAttribute("aria-hidden", "true"); return n; };
  const small = q => { const fav = q.k === "spread" && q.v ? q.v > 0 ? q.h : q.a : "", n = h("span", "lg__mini" + (q.who || fav ? "" : " is-two"), q.who ? ART.jersey(q.t, q.num || "", q.g) : fav ? ART.mark(fav, q.g) : [ART.mark(q.a, q.g), ART.mark(q.h, q.g, true)]); AR.dye(n, q.who ? q.t : fav || q.a, q.g); return n; };
  const hint = q => q.who ? h("div", "lg__five", el("small", null, "Last " + q.last.length), ...q.last.slice().reverse().map(v => el("b", "n", r1(v))))
    : h("div", "lg__five lg__five--t", ...[[q.a, q.ra], [q.h, q.rh]].map(([t, r]) => h("span", null, el("small", null, nick(t, q.g)), el("b", "n", !r ? "?" : q.k === "total" ? r.pts || "?" : r.w[0] + " and " + r.w[1]), q.k === "total" && r && r.pts ? el("small", null, "a game") : null)));

  /* ---------- one of the five ---------- */
  let turn = 0, S = null, G = "", busy = false;
  const cross = () => { const b = btnIco("x", "", "lg__x", () => window.GUESS.fold && window.GUESS.fold()); b.setAttribute("aria-label", "Close You set the line"); return b; };      /* a phone only: the row it came from is back */
  const saved = () => AR.store.set(key(G), S), total = () => sum(S.a.map((v, i) => points(S.q[i], v))), dare = AR.dare();
  const dots = () => { const n = h("span", "lg__dots", ...S.q.map((q, i) => { const p = i < S.a.length ? points(q, S.a[i]) : -1; return el("i", p < 0 ? i === S.a.length ? "is-now" : "" : p >= 16 ? "is-hit" : p >= 5 ? "is-mid" : "is-miss"); })); n.setAttribute("aria-hidden", "true"); return n; };
  function round(fresh){
    const i = S.a.length, q = S.q[i], r = rule(q), mid = Math.round((r.lo + r.hi) / 2 / r.step) * r.step, start = q.k === "spread" ? 0 : r.step === 1 ? Math.floor((r.lo + r.hi) / 2) + .5 : mid; let v = start, told = false;
    const big = el("b", "lg__n n", say(q, v)), cap = el("small", "lg__cap"), range = el("input", "lg__r"), track = h("div", "lg__track"), at = x => (Math.min(r.hi, Math.max(r.lo, x)) - r.lo) / (r.hi - r.lo), low = h("div", "lg__low", hint(q)), pts = el("span", "lg__pts n", String(total()));
    const set = (x, buzz) => { if (told) return; v = Math.min(r.hi, Math.max(r.lo, x)); range.value = v; big.textContent = say(q, v); cap.textContent = "Your line"; range.setAttribute("aria-valuetext", loud(q, v)); box.style.setProperty("--me", at(v)); if (q.k === "spread"){ box.style.setProperty("--tip", (v / r.hi).toFixed(3)); } if (buzz) AR.buzz(5); };
    range.type = "range"; range.min = r.lo; range.max = r.hi; range.step = r.step; range.setAttribute("aria-label", q.who ? "Your line for " + q.who : "Your line for " + nick(q.a, q.g) + " at " + nick(q.h, q.g)); range.addEventListener("input", () => set(Number(range.value))); track.append(range, el("i", "lg__me"), el("i", "lg__it"));
    const step = (d, label, k) => { const b = btnIco(k, "", "lg__s", () => set(v + d * r.step, true)); b.dataset.d = d; b.setAttribute("aria-label", label); return b; };
    const go = btn("That's my line", "btn btn--wide btn--loud is-go lg__go", () => told ? next() : tell());
    const top = h("div", "lg__top", h("h2", null, "You set the line"), dots(), h("span", "lg__sum", pts, el("small", null, "of 100")), cross()); top.querySelector("h2").id = "lg-h";
    const who = q.who ? h("div", "lg__who", el("small", null, q.who.slice(0, q.who.indexOf(" "))), AR.big("lg__name", q.who.slice(q.who.indexOf(" ") + 1)), el("span", "lg__vs", q.vs + " · " + AR.short(q.at)), el("p", "lg__ask", K[q.k].ask))
      : h("div", "lg__who", el("small", null, AR.short(q.at)), el("b", "lg__name", nick(q.a, q.g) + " at " + nick(q.h, q.g)), el("p", "lg__ask", q.k === "spread" ? "Who is better, and by how much?" : "How many points, both teams together?"));
    const pic = h("div", "lg__art", art(q)); AR.dye(pic, q.who ? q.t : q.a, q.g, q.who ? undefined : q.h); const body = h("div", "lg__body", h("div", "lg__q" + (q.who ? "" : " is-two"), pic, who), h("div", "lg__play", low, h("div", "lg__set", step(-1, q.k === "spread" ? "More for " + nick(q.a, q.g) : "Lower", "minus"), h("output", "lg__out", cap, big), step(1, q.k === "spread" ? "More for " + nick(q.h, q.g) : "Higher", "plus")), track, go));
    const had = box.contains(document.activeElement); box.className = "lg pan" + (q.k === "spread" ? " is-tug" : ""); box.style.setProperty("--it", .5); box.style.setProperty("--tip", 0); box.style.setProperty("--len", q.k === "spread" ? Math.max(q.a.length, q.h.length) + 7.4 : 5); box.replaceChildren(...[!i && dare ? h("p", "lg__dare", STK.guy("smug", dare.name), h("span", null, el("b", null, dare.name + " got " + dare.score + "."), " Beat it.")) : null, top, body].filter(Boolean)); set(start); cap.textContent = "What do the books say?";
    if (fresh && !AR.CALM.matches && body.animate) [pic, who].forEach(n => n.animate([{transform:"translateX(18px)", opacity:0}, {transform:"none", opacity:1}], {duration:220, easing:"ease-out"})); if (fresh && had) go.focus({preventScroll:true});
    /* theirs comes in: the number runs from yours to the real one, the brass pin slides along */
    function tell(){
      if (told) return; told = true; const mine = v, p = points(q, mine), off = Math.abs(mine - q.v), before = total(); S.a.push(mine); saved(); box.classList.add("is-told", p >= 16 ? "is-hit" : p >= 5 ? "is-mid" : "is-miss"); range.disabled = true; box.querySelectorAll(".lg__s").forEach(b => { b.disabled = true; }); cap.textContent = "The books say";
      requestAnimationFrame(() => box.style.setProperty("--it", at(q.v))); if (q.k === "spread"){ big.textContent = say(q, q.v); box.style.setProperty("--tip", (q.v / r.hi).toFixed(3)); if (!AR.CALM.matches) big.animate([{opacity:0}, {opacity:1}], {duration:260, easing:"ease-out"}); } else AR.roll(big, mine, q.v, x => { const s = r.step, y = Math.round(x / .5) * .5; return r1(s === 1 && x !== q.v ? Math.floor(x) + .5 : y); });
      const over = q.who ? q.last.filter(x => x > q.v).length : -1, why = q.who ? "He went over that in " + (over === 5 ? "all" : over || "none") + " of his last " + q.last.length + "." : q.k === "spread" ? q.v === 0 ? "A coin flip." : "So the " + nick(q.v > 0 ? q.h : q.a, q.g) + " are the favorites." : "Over or under that is the whole bet.";
      low.replaceChildren(h("div", "lg__say", h("b", null, WORD(p)), h("span", null, off <= .001 ? "Your number exactly. " : "Off by " + r1(off) + ". ", why), h("strong", "lg__plus n", "+" + p))); top.querySelector(".lg__dots").replaceWith(dots()); AR.roll(pts, before, before + p); AR.buzz(p >= 16 ? [14, 40, 24] : 14); if (AR.snd) AR.snd(p === 20 ? "win" : p >= 11 ? "pop" : "stamp");
      go.textContent = S.a.length < N ? "Next one" : "See my score"; AR.speak((q.k === "spread" && q.v === 0 ? "The books say even" : "The books say " + loud(q, q.v)) + ". " + WORD(p) + " " + p + " points.");
    }
    function next(){ if (busy) return; if (S.a.length < N) return round(true); done(true); }
  }

  /* ---------- all five are in ---------- */
  function done(fresh){
    const n = total(), rec = AR.store.get("guess_rec") || {}, best = Math.max(rec.best || 0, n); if (fresh){ const run = rec.last === plus(S.day, -1) ? (rec.run || 1) + 1 : rec.last === S.day ? rec.run || 1 : 1; AR.store.set("guess_rec", {best, last:S.day, run, n}); }
    const now = AR.store.get("guess_rec") || {best:n, run:1}, face = n >= 75 ? "smug" : n >= 55 ? "happy" : n >= 35 ? "hope" : "panic", num = el("b", "lg__big n", fresh ? "0" : String(n));
    const row = h("div", "lg__fives", ...S.q.map((q, i) => { const p = points(q, S.a[i]), a = h("a", "lg__t " + (p >= 16 ? "is-hit" : p >= 5 ? "is-mid" : "is-miss"), small(q), el("b", "n", q.k === "spread" && q.v ? "by " + r1(Math.abs(q.v)) : say(q, q.v)), el("small", "n", "+" + p)); a.href = q.who ? "/player?id=" + encodeURIComponent(q.id) + "&league=" + q.g : "/game?id=" + encodeURIComponent(q.id) + "&league=" + q.g; a.setAttribute("aria-label", (q.who || nick(q.a, q.g) + " at " + nick(q.h, q.g)) + ". The books say " + loud(q, q.v) + ", you said " + loud(q, S.a[i]) + ". " + p + " points"); return a; }));
    const versus = dare ? n > dare.score ? "You beat " + dare.name + " by " + (n - dare.score) + "." : n === dare.score ? "Tied with " + dare.name + ". Awkward." : dare.name + " is still " + (dare.score - n) + " ahead." : "";
    const share = AR.shareBtn(dare && n > dare.score ? "Rub it in" : "Dare the chat", "btn btn--loud is-go", {text:"I know the lines better than you. " + n + " of 100. " + (n >= 55 ? "Beat that." : "Low bar. Still. Beat it."), url:AR.dareUrl(n, {league:G}), poster:{over:"You set the line, " + G.toUpperCase(), title:n + " of 100", sub:END(n), sticker:STK.guy(face, "you"), tone:n >= 75 ? "green" : "blue", cells:[S.q.map((q, i) => { const p = points(q, S.a[i]); return p >= 16 ? "g" : p >= 5 ? "y" : "x"; })]}});
    const again = el("span", "lg__when", "New five in "), c = el("b", "n"); AR.count(c, AR.nextDay()); again.append(c, "."); box.className = "lg lg--done pan" + (fresh ? " is-fresh" : ""); box.removeAttribute("style");
    const title = el("h2", null, versus || END(n)); title.id = "lg-h"; const had = box.contains(document.activeElement); box.replaceChildren(h("div", "lg__res", h("span", "lg__face", STK.guy(face, "you")), h("div", "lg__score", num, el("small", null, "of 100")), h("div", "lg__txt", title, h("p", null, now.run > 1 ? now.run + " days in a row. " : "", now.best > n ? "Your best is " + now.best + ". " : "", again)), cross()), row, h("div", "lg__acts", share, Object.assign(h("a", "btn btn--loud"), {href:"/slips?league=" + G, textContent:"Beat them on a slip"})));
    if (fresh){ if (box.getBoundingClientRect().top < 0) box.scrollIntoView({block:"start", behavior:AR.CALM.matches ? "auto" : "smooth"}); AR.roll(num, 0, n); if (n >= 75) AR.confetti(120); if (AR.snd) AR.snd(n >= 55 ? "win" : "stamp"); if (had) box.querySelector(".btn").focus({preventScroll:true}); AR.speak(n + " of 100. " + END(n)); }
  }

  const skip = box.hidden;      /* somebody who came for one price (a link with a game, a man or a view in it) gets the list first: lines.html hid this */
  async function show(g){
    if (skip || (g === G && S)) return; const my = ++turn; G = g; S = null; box.setAttribute("aria-busy", "true"); let d = null; try { d = await deal(g); } catch (_) {} if (my !== turn) return; box.removeAttribute("aria-busy"); if (!d){ box.hidden = true; return; }
    box.hidden = false; S = d; if (S.a.length >= N) done(false); else round(false);
  }
  window.GUESS = {show, points, rule};
})();
