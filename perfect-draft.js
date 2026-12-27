/* Perfect season, the draft: a slot machine that gives a club and ten years, and the men of that club as cards. Five rounds (six in football), then the team stands there.
     PD.run(node, {D, seed, blind, saved, save, title, spin}) -> Promise<{men, boards}>      draws the whole draft into node, done when the last man is in and "Play the season" was tapped
          save(state) gets a small plain object after every step. The same object as saved goes on exactly there: same spin, same skip used, same men.
          spin:true rolls the first round at once (somebody pulled the machine on the start screen). from:{t, d} is what stood in its windows: the same machine goes on, in the same colors. title: two words for the sign on the machine ("Today"), or nothing.
     PD.machine({D, word, go}) -> node      the machine alone, reels drifting, for a start screen. A pull, a drag or a tap calls go() once
   perfect-brain.js says what the wheel gives and who fits, perfect-show.js draws the shirts. Looks: perfect-draft.css.
   Nobody ever waits: a tap ends the roll, cards can be tapped while they are still dealt, the next spin is there while the shirt still flies. */
(function(){
  "use strict";
  const {h, btn, ico} = AR, NS = "http://www.w3.org/2000/svg", LAP = matchMedia("(min-width:1000px)"), calm = () => AR.CALM.matches, snd = (k, o) => { try { AR.snd(k, o); } catch (_) {} };
  const PLACE = {G:"guard", F:"forward", C:"center", QB:"QB", RB:"RB", WR:"WR", TE:"TE", DEF:"defense"}, FULL = {G:"Guard", F:"Forward", C:"Center", QB:"Quarterback", RB:"Running back", WR:"Receiver", TE:"Tight end", DEF:"Defense"};
  /* which bar a number on the card feeds */
  const FEEDS = {nba:{PTS:0, AST:1, REB:2, STL:3, BLK:3, "3PT":4}, QB:{YDS:0, RTG:0, RUSH:1, TD:3}, RB:{RUSH:1, REC:2, TD:3}, WR:{YDS:2, REC:2, TD:3}, TE:{YDS:2, REC:2, TD:3}, DEF:{ALLOWED:4}}, feeds = (lg, m, k) => (lg === "nba" ? FEEDS.nba : FEEDS[m.w])[k];
  const places = m => m.w.length > 1 && /^[GFC]+$/.test(m.w) ? [...m.w] : [m.w], first = m => m.w === "DEF" ? "" : m.n.split(" ").length > 1 ? m.n.split(" ")[0] : "", or = l => l.length < 3 ? l.join(" or ") : l.slice(0, -1).join(", ") + " or " + l[l.length - 1];
  const lum = c => { const v = [1, 3, 5].map(i => { const x = parseInt(String(c).slice(i, i + 2), 16) / 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const dye = (n, T) => { ART.paint(n, T); n.style.setProperty("--ink2", lum(T.c1) < .17 ? T.c1 : "#101C5C"); return n; };

  /* ---------- the machine ---------- */
  const clubFace = T => dye(h("span", "pd__face", h("span", "pd__mark", PS.mark(T)), h("span", "pd__nm", h("small", null, T.city), AR.big("", T.nick))), T), yearFace = d => h("span", "pd__face pd__face--y", h("b", null, "'" + String(d).slice(2) + "s"));
  const bulbs = () => { const s = document.createElementNS(NS, "svg"); s.setAttribute("class", "pd__bulbs"); s.setAttribute("aria-hidden", "true"); s.innerHTML = '<rect class="g"/><rect class="d"/><rect class="a"/><rect class="b"/>'; const size = () => { const w = s.clientWidth, t = s.clientHeight; if (!w || !t) return; const R = 23, L = 2 * (w - 18 - 2 * R) + 2 * (t - 18 - 2 * R) + 2 * Math.PI * R, n = Math.max(12, Math.round(L / 40) * 2), u = L / n; s.querySelectorAll("rect").forEach((r, i) => { r.setAttribute("x", 9); r.setAttribute("y", 9); r.setAttribute("width", w - 18); r.setAttribute("height", t - 18); r.setAttribute("rx", R); r.style.strokeDasharray = i < 2 ? "0 " + u : "0 " + 2 * u; r.style.strokeDashoffset = i === 3 ? -u : 0; }); }; if (window.ResizeObserver) new ResizeObserver(size).observe(s); else setTimeout(size, 60); return s; };
  function machine(D, word, pulled){
    const lg = D.lg, club = h("div", "pd__win pd__win--c"), years = h("div", "pd__win pd__win--y"), sign = h("div", "pd__sign"), go = btn("", "btn is-go pd__spin", () => pulled()); go.append(h("span", null, word || "Spin"));
    const under = h("div", "pd__under", go), cab = h("div", "pd__cab", bulbs(), sign, h("div", "pd__wins", years, club), under), ball = h("i", "pd__ball"), lever = btn("", "pd__lever", null), flash = h("i", "pd__flash"); cab.append(flash);
    lever.append(h("i", "pd__base"), h("i", "pd__arm"), ball); lever.setAttribute("aria-label", "Pull the lever"); lever.tabIndex = -1;      /* the button beside it does the same, once is enough for the keyboard */
    const n = h("div", "pd__mach", cab, lever), strip = (win, faces) => { const s = h("div", "pd__strip", ...faces); s.setAttribute("aria-hidden", "true"); win.replaceChildren(s, h("i", "pd__glass")); return s; };
    const dice = l => l[Math.floor(Math.random() * l.length)], team = b => PS.team(b.t, b.d, lg), YEARS = [...new Set(D.boards.map(b => b.d))].sort();
    /* the lever: how far it is down, 0 to 1. It turns toward you, so the arm gets short and the ball big in the middle */
    const down = p => { const a = p * 2.15; n.style.setProperty("--cos", Math.cos(a).toFixed(3)); n.style.setProperty("--sin", Math.sin(a).toFixed(3)); }; down(0);
    const swing = (from, to, ms, fn) => { if (calm()){ down(0); return fn && fn(); } const t0 = performance.now(), step = t => { const k = Math.max(0, Math.min(1, (t - t0) / ms)), e = to ? k * k * (3 - 2 * k) : 1 - Math.pow(1 - k, 3) * Math.cos(k * 9); down(from + (to - from) * e); if (k < 1 && n.isConnected) requestAnimationFrame(step); else if (fn) fn(); }; requestAnimationFrame(step); };
    let y0 = null, p = 0, moved = false; const live = () => n.dataset.at === "ready" || n.dataset.at === "idle";
    lever.addEventListener("pointerdown", e => { if (!live() || e.button) return; y0 = e.clientY; p = 0; moved = false; try { lever.setPointerCapture(e.pointerId); } catch (_) {} });
    lever.addEventListener("pointermove", e => { if (y0 === null) return; const q = Math.max(0, Math.min(1, (e.clientY - y0) / 96)); if (q > .06) moved = true; if (Math.floor(q * 6) !== Math.floor(p * 6)){ snd("tick", {pitch:.7 + q * .5, vol:.5}); AR.buzz(5); } p = q; down(p); });
    const up = () => { if (y0 === null) return; y0 = null; if (!moved) return; swing(p, 0, 420); if (p > .5) pulled(); }; lever.addEventListener("pointerup", up); lever.addEventListener("pointercancel", () => { if (y0 === null) return; y0 = null; swing(p, 0, 300); });
    lever.addEventListener("click", () => { if (moved){ moved = false; return; } if (live()){ swing(0, 1, 130, () => swing(1, 0, 460)); pulled(); } });
    let hurry = null;
    const M = {n, cab, go, sign, under, club, years, lever, swing,
      at(k){ n.dataset.at = k; lever.disabled = !(k === "ready" || k === "idle"); },
      hurry(){ if (hurry) hurry(); }, rolling:() => !!hurry,
      dress(T){ if (!T){ ["--pd1", "--pd2", "--pdg"].forEach(k => n.style.removeProperty(k)); return; } n.style.setProperty("--pd1", T.c1); n.style.setProperty("--pd2", lum(T.c2) < .06 && lum(T.c1) < .1 ? T.c3 : T.c2); n.style.setProperty("--pdg", T.g); },
      still(i){ const b = D.boards[i]; strip(club, [clubFace(team(b))]); strip(years, [yearFace(b.d)]); },
      /* nobody pulled yet: the reels drift by, dim */
      drift(){ const l = Array.from({length:6}, () => clubFace(team(dice(D.boards)))), y = AR.shuffle(YEARS.concat(YEARS), Math.random).slice(0, 6).map(yearFace); for (const [w, f, s] of [[club, l, 15], [years, y, 11]]){ const t = strip(w, [...f, ...f.map(x => x.cloneNode(true))]); t.classList.add("is-drift"); t.style.setProperty("--n", 12); t.style.animationDuration = s + "s"; } },
      /* rolls to a board. what: "team" or "years" when only one window goes round again. The years land first, the club a beat later */
      roll(i, what){
        const b = D.boards[i], runs = [], T = team(b), old = club.querySelector(".pd__face"), oldY = years.querySelector(".pd__face");
        if (calm()){ M.still(i); M.dress(T); return Promise.resolve(); }
        const go_ = (win, faces, ms, land) => { const s = strip(win, faces), n = faces.length, y = k => `translateY(${(-k / n * 100).toFixed(3)}%)`; s.style.setProperty("--n", n); const a = s.animate([{transform:y(n - 1), easing:"cubic-bezier(.22,.5,.3,1)"}, {transform:y(.8), offset:.8, easing:"cubic-bezier(.4,0,.5,1)"}, {transform:y(1.06), offset:.92, easing:"ease-out"}, {transform:y(1)}], {duration:ms, fill:"both"}); win.classList.add("is-roll"); runs.push(a); return a.finished.catch(() => {}).then(() => { win.classList.remove("is-roll"); land(); }); };
        const wait = [];
        if (what !== "team") wait.push(go_(years, [yearFace(dice(YEARS)), yearFace(b.d), ...Array.from({length:9}, () => yearFace(dice(YEARS))), oldY || yearFace(dice(YEARS))], 660, () => { snd("stamp", {vol:.6}); AR.buzz(9); years.classList.add("is-hit"); }));
        if (what !== "years") wait.push(go_(club, [clubFace(team(dice(D.boards))), clubFace(T), ...Array.from({length:9}, () => clubFace(team(dice(D.boards)))), old || clubFace(team(dice(D.boards)))], 1040, () => {}));
        let k = 0; const tick = setInterval(() => { if (!document.hidden) snd("tick", {pitch:.78 + (k++ % 5) * .07, vol:.5}); }, 78), late = setTimeout(() => hurry && hurry(), 1500);
        hurry = () => runs.forEach(a => { try { a.finish(); } catch (_) {} });
        return Promise.all(wait).then(() => { clearInterval(tick); clearTimeout(late); hurry = null; [club, years].forEach(w => w.classList.remove("is-hit")); M.still(i); M.dress(T); snd("boom", {vol:.7}); AR.buzz([14, 24, 28]); cab.classList.remove("is-bump"); void cab.offsetWidth; cab.classList.add("is-bump"); });
      }};
    [club, years].forEach(w => w.setAttribute("aria-hidden", "true")); M.at("ready"); return M;
  }

  /* ---------- one man as a card ---------- */
  function card(D, m, o){
    const lg = D.lg, b = D.boards[m.i], T = PS.worn(m, PS.team(b.t, b.d, lg)), def = m.w === "DEF", c = btn("", "pd-c" + (def ? " is-def" : "") + (o.no ? " is-no" : "") + (o.blind ? " is-blind" : ""), null), art = h("span", "pd-c__art", h("span", "pic", PS.shirt(m, T))); art.dataset.t = T.k; dye(c, T);
    art.append(h("span", "pd-c__w", ...places(m).map(p => h("b", null, p))), h("span", "pd-c__y", PS.when(m)));
    const nums = PS.facts(m, lg), F = h("span", "pd-c__f n" + nums.length); nums.forEach(([v, k]) => { const f = feeds(lg, m, k), x = h("span", "pd-c__n" + (f === o.key && f !== undefined ? " is-key" : ""), h("b", null, String(v).replace("-", "−")), h("small", null, k)); if (f === o.key) x.style.setProperty("--k", o.heat.toFixed(2)); F.append(x); });
    c.append(art, h("span", "pd-c__in", h("span", "pd-c__first", def ? T.name : first(m) || " "), AR.big("pd-c__name", def ? "Defense" : PS.last(m))), o.no ? h("span", "pd-c__why", o.no) : o.blind ? "" : F, h("span", "pd-c__ok", ico("check")), h("span", "pd-c__foil"));
    const words = (def ? T.full + " defense" : m.n) + ", " + or(places(m).map(p => FULL[p].toLowerCase())) + ", " + (PS.when(m) === "Now" ? "this season" : m.y); AR.spoken(c, words + (o.no ? ". " + o.no : o.blind ? "" : ". " + nums.map(([v, , w]) => v + " " + w).join(", ")) + ".");
    c.setAttribute("aria-pressed", "false"); if (o.no) c.setAttribute("aria-disabled", "true"); c.style.setProperty("--i", o.i); AR.tilt(c); c.man = m; return c;
  }

  /* ---------- the draft ---------- */
  function run(node, o){
    return new Promise(done => {
      const D = o.D, seed = o.seed, lg = D.lg, N = D.rounds, blind = !!o.blind, base = PB.spins(D, seed), teamOf = i => PS.team(D.boards[i].t, D.boards[i].d, lg);
      const S = load(o.saved) || {men:[], boards:[], now:null, skip:{}}; let at = "", sel = null, selAt = 0, spot = null, want = null, glide = 0, early = 0, calmAt = 0, over = false;
      const keep = () => { if (o.save) o.save({v:1, seed, men:S.men.map(m => m.id), boards:S.boards.slice(), now:S.now, skip:Object.assign({}, S.skip)}); };
      function load(s){ try { if (!s || s.v !== 1 || s.seed !== seed || !Array.isArray(s.men) || s.men.length > N || s.men.length !== s.boards.length) return null; const men = s.men.map(id => PB.man(D, id)); if (men.some((m, i) => !m || m.i !== s.boards[i]) || !PB.seat(D, men) || (s.now !== null && !D.boards[s.now])) return null; return {men, boards:s.boards.slice(), now:men.length === N ? null : s.now, skip:Object.assign({}, s.skip)}; } catch (_) { return null; } }

      /* the nodes */
      const M = machine(D, "Spin", spin), line = h("ol", "pd__line"), bars = h("div", "pd__bars"), deck = h("section", "pd__deck", line, blind ? null : bars), foot = h("div", "pd__foot"), go = btn("", "btn is-go pd__go", e => { if (at === "all") return finish(); if (e.detail && spot && performance.now() - selAt < 500 && Math.hypot(e.clientX - spot[0], e.clientY - spot[1]) < 48) return; draft(); }),      /* the button comes up under the finger that tapped a card twice: that is no pick */
         side = h("aside", "pd__side", deck, foot);
      foot.append(go); deck.setAttribute("aria-label", "Your team"); line.style.setProperty("--n", N); const ask = h("div", "pd__ask"), grid = h("div", "pd__grid"), main = h("div", "pd__main", o.title ? h("h2", "sr", o.title) : null, M.n, ask, grid), root = h("div", "pd", side, main); root.dataset.lg = lg; root.classList.toggle("is-blind", blind);
      const skT = skipBtn("team", "swap", "New team"), skY = skipBtn("years", "clock", "New years"), skips = h("div", "pd__skips", skY, skT); const stop = btn("Tap to stop", "pd__stop", () => M.hurry()); M.under.append(stop, skips);
      const seats = D.places.map((p, k) => { const li = h("li", "pd-s"); li.dataset.p = p; line.append(li); return li; }), B = blind ? [] : D.bars.map(w => { const v = h("i", "v"), g = h("i", "g"), a = h("b", null, "0"), p = h("em"), n = h("div", "pd-b", h("span", "pd-b__l", w === "Touchdowns" ? h("span", null, "TDs", h("span", "sr", " touchdowns")) : w), h("span", "pd-b__t", g, v), h("span", "pd-b__n", a, p)); bars.append(n); return {n, v, g, a, p, was:0, w}; });
      node.replaceChildren(root); const top = () => { if (!root.isConnected) return removeEventListener("resize", top); const t = document.querySelector(".top"); root.style.setProperty("--pd-top", (t && getComputedStyle(t).position === "sticky" ? t.offsetHeight : 0) + 6 + "px"); }; top(); addEventListener("resize", top);

      const sums = () => PB.sums(S.men), view = k => { at = k; root.dataset.at = k; M.at(k); };
      function skipBtn(what, icon, words){ const b = btn("", "pd__skip", e => skip(what, e)); b.append(ico(icon), h("span", null, h("b", null, words), h("small", null, "1 left"))); return b; }

      /* ---------- the team and the bars ---------- */
      function team(fresh){
        const got = PB.seat(D, S.men) || [], ghost = sel ? PB.seat(D, S.men.concat(sel)) : null, mine = ghost ? ghost.indexOf(S.men.length) : -1;
        seats.forEach((li, k) => { const i = got[k], m = i === null || i === undefined ? null : S.men[i], was = li.man || null; li.classList.toggle("is-next", k === mine); if (was === m && li.childNodes.length) return; li.man = m; li.classList.toggle("is-on", !!m);
          if (m){ const T = PS.worn(m, teamOf(S.boards[i])); dye(li, T); li.replaceChildren(h("span", "pd-s__a", PS.shirt(m, T)), AR.big("pd-s__n", m.w === "DEF" ? T.nick : PS.last(m)), h("span", "sr", D.places[k] + ", " + (m.w === "DEF" ? T.full + " defense" : m.n) + ", " + m.y)); if (fresh && m !== fresh && !calm()) li.animate([{transform:"translateY(-7px) scale(1.06)"}, {transform:"none"}], {duration:320, easing:"cubic-bezier(.3,1.5,.5,1)"}); }
          else li.replaceChildren(h("span", "pd-s__a", empty()), h("b", "pd-s__p", D.places[k]), h("span", "sr", "open")); });
        return seats[got.indexOf(S.men.length - 1)];
      }
      function empty(){ const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 60 54"); s.setAttribute("class", "pd-s__e"); s.setAttribute("aria-hidden", "true"); s.innerHTML = lg === "nba" ? '<path d="M17 5h7c1 7 4 10 6 10s5-3 6-10h7c0 9 2 14 7 17v27H10V22c5-3 7-8 7-17z"/>' : '<path d="M20 6h20l13 6 4 15-9 3v19H12V30l-9-3 4-15z"/>'; return s; }
      function paint(m){      /* m: the man who is looked at, his piece shines at the end of every bar */
        if (blind) return; const s = sums(); B.forEach((x, k) => { const v = s[k], add = m ? m.b[k] : 0, a = Math.min(100, v), z = Math.min(100, v + add); x.n.classList.toggle("is-full", v >= 100); x.n.classList.toggle("is-add", add > 0); x.n.classList.toggle("is-fills", v < 100 && v + add >= 100); x.v.style.setProperty("--v", a / 100); x.g.style.setProperty("--a", a + "%"); x.g.style.setProperty("--w", z - a + "%"); x.p.textContent = add > 0 ? "+" + add : ""; if (!x.busy) x.a.textContent = v >= 100 ? "Full" : String(v); x.n.title = ""; });
      }
      function grow(was){      /* the bars after a pick: they spring up, the full ones flash */
        if (blind) return; const s = sums(); paint(null); let ding = false; B.forEach((x, k) => { if (s[k] === was[k]) return; x.n.classList.remove("is-up", "is-flash"); void x.n.offsetWidth; x.n.classList.add("is-up"); if (s[k] >= 100 && was[k] < 100){ x.n.classList.add("is-flash"); ding = true; } else if (s[k] < 100) AR.roll(x.a, was[k], s[k], v => String(Math.max(was[k], Math.round(v)))); });      /* never under where it was: in Safari the first frame of a count can lie before its start */ if (ding){ snd("coin"); AR.buzz([10, 30, 16]); }
      }

      /* ---------- a round ---------- */
      const lamps = () => { const r = S.men.length; M.sign.replaceChildren(h("b", null, "Round " + Math.min(N, r + 1), h("span", o.title ? "pd__of" : "", " of " + N)), h("span", "pd__tag" + (o.title ? "" : " is-none"), o.title || ""), h("span", "pd__lamps", ...D.places.map((p, i) => h("i", i < r ? "is-on" : i === r ? "is-now" : "")))); };
      function ready(quiet){ view("ready"); lamps(); M.dress(null); if (quiet) M.drift(); else setTimeout(() => { if (at === "ready" && !over && root.isConnected) M.drift(); }, 480);      /* new reels cost a slow phone a moment: not while the shirt flies */
        AR.fill(ask, h("p", "pd__tip", tip())); grid.replaceChildren(); foot.classList.remove("is-on"); if (!quiet) M.go.focus({preventScroll:true}); }
      function spin(){ if (at !== "ready" || over) return; view("roll"); S.now = base[S.men.length]; keep(); snd("flip"); AR.buzz(12); roll(null); }
      /* The skips stand where "Spin" and "Tap to stop" stood a moment ago, and there is one of each for the whole run: whoever is still hammering there spends none. Every tap that comes too soon keeps them shut a little longer */
      function skip(what, e){ if (at !== "pick" || S.skip[what] !== undefined) return; const t = performance.now(); if ((!e || e.detail) && t < Math.max(early, calmAt)){ calmAt = t + 420; return; } const i = PB.skip(D, seed, S.men.length, S.now, what); if (!okay(i)) return; S.skip[what] = S.men.length; S.now = i; choose(null); keep(); view("roll"); grid.replaceChildren(); ask.replaceChildren(); snd("flip"); AR.buzz(12); up(); roll(what); }
      const okay = i => i !== null && D.boards[i].men.some(m => PB.fits(D, S.men, m));
      async function roll(what){ const key = document.activeElement && root.contains(document.activeElement), p = M.roll(S.now, what); if (key) stop.focus({preventScroll:true}); await p; if (over || at !== "roll" || !root.isConnected) return; land(key); }
      function land(focus, quiet){
        view("pick"); lamps(); calmAt = quiet ? 0 : performance.now() + 600; const b = D.boards[S.now], T = teamOf(S.now); M.still(S.now); M.dress(T); if (!quiet) AR.speak(T.full + ". Pick one.");
        for (const [k, what] of [[skT, "team"], [skY, "years"]]){ const used = S.skip[what] !== undefined, can = !used && okay(PB.skip(D, seed, S.men.length, S.now, what)); k.disabled = !can; k.classList.toggle("is-used", used); k.querySelector("small").textContent = used ? "Used" : can ? "1 left" : what === "years" ? "No other years" : "Nobody fits"; }
        deal(b, quiet); if (focus) { const c = grid.querySelector(".pd-c"); if (c) c.focus({preventScroll:true}); } if (!quiet){ const y = scrollY; clearTimeout(glide); glide = setTimeout(() => { if (at === "pick" && !sel && root.isConnected && Math.abs(scrollY - y) < 3) settle(); }, calm() ? 0 : 420); }      /* a moment to read the windows, then the cards come up. Not when somebody scrolls already */
      }
      /* one line under the machine: the goal first, then what costs the most games right now, as long as a place is open that could help */
      function tip(){
        if (!S.men.length) return blind ? "No numbers this time. Trust your gut." : "Fill all five bars and nobody beats you."; const got = PB.seat(D, S.men) || [], open = [...new Set(D.places.filter((p, k) => got[k] === null))]; if (blind) return "Still open: " + AR.names(open.map(p => FULL[p].toLowerCase())) + ".";
        const s = sums(), can = k => lg === "nba" || open.some(p => [["QB"], ["RB"], ["WR", "TE"], ["QB", "RB", "WR", "TE"], ["DEF"]][k].includes(p)), l = s.map((v, k) => [PB.COST[lg][k] * (100 - v), k]).filter(x => x[0] > 0 && can(x[1])).sort((a, b) => b[0] - a[0]); if (!l.length) return "Looking good. Do not blow it now.";
        return (lg === "nba" ? ["You need a scorer.", "You need somebody who passes.", "Somebody has to rebound.", "Nobody stops anybody yet.", "You need a shooter."] : ["You need an arm.", "You need somebody who runs.", "You need good hands.", "You need touchdowns.", "You need a defense."])[l[0][1]];
      }
      /* the bar that is emptiest, of those a man on this board can still help */
      function thirst(men){ if (blind || !S.men.length) return -1; const s = sums(); let top = -1; s.forEach((v, k) => { if (v >= 100 || !men.some(m => m.b[k] > 4)) return; if (top < 0 || v < s[top] || (v === s[top] && PB.COST[lg][k] > PB.COST[lg][top])) top = k; }); return top; }
      function why(m){ if (S.men.some(x => x.w !== "DEF" && x.n === m.n)) return "You have him already"; return "No " + or(places(m).map(p => PLACE[p])) + " spot left"; }
      function deal(b, quiet){
        const yes = b.men.filter(m => PB.fits(D, S.men, m)), no = b.men.filter(m => !yes.includes(m)), key = thirst(yes), top = key < 0 ? 1 : Math.max(...yes.map(m => m.b[key])), left = D.places.filter((p, k) => (PB.seat(D, S.men) || [])[k] === null || !S.men.length);
        const T = teamOf(b.i), open = [...new Set(left)]; want = key < 0 ? null : h("span", "pd__want", ico("bolt"), h("span", null, "")); if (want) want.k = key;
        AR.fill(ask, h("div", "pd__askt", AR.big("", T.name), h("small", null, S.men.length === N - 1 ? "Last spot: " + FULL[open[0]].toLowerCase() : "Pick one")), want); hint(null);
        grid.replaceChildren(...yes.concat(no).map((m, i) => { const c = card(D, m, {i:quiet ? 0 : i, no:yes.includes(m) ? "" : why(m), blind, key, heat:key < 0 ? 0 : Math.max(0, m.b[key] / top)}); c.addEventListener("click", e => tap(m, c, e)); c.addEventListener("pointerenter", e => { if (e.pointerType === "mouse" && at === "pick" && !sel && yes.includes(m)) paint(m); }); c.addEventListener("pointerleave", e => { if (e.pointerType === "mouse" && at === "pick" && !sel) paint(null); }); return c; }));
        grid.classList.toggle("is-quiet", !!quiet); if (!quiet) snd("flip", {pitch:1.1});
      }
      /* the chip over the cards: what is missing. A man who fills just that turns it green */
      function hint(m){ if (!want) return; const k = want.k, w = D.bars[k].toLowerCase(), hit = !!m && sums()[k] + m.b[k] >= 100; want.classList.toggle("is-hit", hit); want.lastChild.textContent = (hit ? "Fills " : "Short on ") + w; if (hit){ snd("coin", {vol:.5}); if (!calm()) want.animate([{transform:"scale(.8)"}, {transform:"scale(1.14)"}, {transform:"none"}], {duration:320}); } }
      function tap(m, c, e){ spot = e && e.detail ? [e.clientX, e.clientY] : null; if (at !== "pick" || (performance.now() < early && e && e.detail !== 0)) return; if (c.classList.contains("is-no")){ snd("lose", {vol:.4}); AR.buzz(20); if (!calm()) c.animate([{transform:"none"}, {transform:"translateX(-5px)"}, {transform:"translateX(5px)"}, {transform:"none"}], {duration:220}); return; } if (sel === m){ if (e && e.detail === 0) return draft(); if (performance.now() - selAt < 450) return; return choose(null); } choose(m); }
      function choose(m){
        sel = m; selAt = performance.now(); let c = null; [...grid.children].forEach(x => { const on = x.man === m; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", String(on)); if (on) c = x; }); grid.classList.toggle("has-on", !!m); team(); paint(m); hint(m); foot.classList.toggle("is-on", !!m); if (!m) return;
        const add = m.b.map((v, k) => [v, k]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]), s = sums(), fills = add.filter(([v, k]) => s[k] < 100 && s[k] + v >= 100).map(([, k]) => D.bars[k]); const T = teamOf(S.now);
        go.replaceChildren(h("span", "pd__gow", AR.big("", "Draft " + (m.w === "DEF" ? "the " + T.nick : PS.last(m)))), blind ? "" : h("small", null, !add.length ? "" : fills.includes(D.bars[add[0][1]]) ? "Fills " + AR.names(fills.map(x => x.toLowerCase())) : D.bars[add[0][1]] + " +" + add[0][0] + (fills.length ? ", fills " + AR.names(fills.map(x => x.toLowerCase())) : add[1] ? ", " + D.bars[add[1][1]].toLowerCase() + " +" + add[1][0] : ""))); snd("tap"); AR.buzz(10);
        AR.speak((m.w === "DEF" ? T.full + " defense" : m.n) + (blind ? "" : ". Adds " + add.slice(0, 3).map(([v, k]) => v + " " + D.bars[k].toLowerCase()).join(", ")) + ". Press again to draft."); inView(c);
      }
      /* a card half under the bars or under the button comes into view when it is tapped */
      function inView(c){ if (!c || LAP.matches) return; const r = c.getBoundingClientRect(), hi = deck.getBoundingClientRect().bottom + 12, lo = innerHeight - (parseFloat(getComputedStyle(foot).bottom) || 0) - foot.offsetHeight + 12, d = r.top < hi ? r.top - hi : r.bottom > lo ? Math.min(r.bottom - lo, r.top - hi) : 0; if (Math.abs(d) > 4) scrollBy({top:d, behavior:calm() ? "auto" : "smooth"}); }
      const up = () => { const y = root.getBoundingClientRect().top - (parseFloat(root.style.getPropertyValue("--pd-top")) || 0); if (y < 0) scrollBy({top:y, behavior:"instant"}); }, settle = () => { const c = grid.firstElementChild; if (!c || LAP.matches) return; const g = grid.getBoundingClientRect().top, floor = innerHeight - (parseFloat(getComputedStyle(foot).bottom) || 0), d = Math.min(g + c.offsetHeight + 12 - floor, ask.getBoundingClientRect().top - deck.getBoundingClientRect().bottom - 10); if (d > 8) scrollBy({top:d, behavior:calm() ? "auto" : "smooth"}); };

      function draft(){
        if (at !== "pick" || !sel) return; const m = sel, c = [...grid.children].find(x => x.man === m), pic = c.querySelector(".pic .art"), r = pic.getBoundingClientRect(), was = sums(), copy = pic.cloneNode(true); at = "fly";
        S.men.push(m); S.boards.push(S.now); S.now = null; sel = null; keep(); foot.classList.remove("is-on"); const seat = team(m), last = S.men.length === N; snd("fly"); AR.buzz([12, 20, 18]); up(); if (last) all(); else ready(); seat.classList.add("is-coming");
        const p = D.places[seats.indexOf(seat)], s = sums(), T = teamOf(S.boards[S.boards.length - 1]); AR.speak((m.w === "DEF" ? T.full + " defense" : m.n) + " is in at " + FULL[p].toLowerCase() + ". " + (blind ? "" : D.bars.map((w, k) => s[k] !== was[k] ? w + " " + (s[k] >= 100 ? "is full" : s[k] + " percent") : "").filter(Boolean).join(", ") + "."));
        const down = () => { seat.classList.remove("is-coming"); if (!calm()){ seat.classList.remove("is-in"); void seat.offsetWidth; seat.classList.add("is-in"); } snd("pop"); AR.buzz(16); grow(was); };
        if (calm() || !r.width || !copy.animate) return down();
        const z = seat.querySelector(".pd-s__a").getBoundingClientRect(); copy.classList.add("pd__fly"); Object.assign(copy.style, {left:r.left + "px", top:r.top + "px", width:r.width + "px", height:r.height + "px"}); document.body.append(copy); const dx = z.left + z.width / 2 - r.left - r.width / 2, dy = z.top + z.height / 2 - r.top - r.height / 2, k = Math.max(.2, z.width / r.width);
        const a = copy.animate([{transform:"none"}, {transform:`translate(${dx * .2}px,${dy * .1 - 26}px) scale(1.22) rotate(-8deg)`, offset:.34}, {transform:`translate(${dx}px,${dy}px) scale(${k}) rotate(3deg)`}], {duration:430, easing:"cubic-bezier(.45,.05,.35,1)"}); a.onfinish = a.oncancel = () => { copy.remove(); down(); };
      }

      /* ---------- everybody is in ---------- */
      let since = 0;
      function all(quiet){
        view("all"); lamps(); since = performance.now(); const got = PB.seat(D, S.men), s = sums(), short = s.map((v, k) => [v, k]).filter(x => x[0] < 100).sort((a, b) => PB.COST[lg][b[1]] * (100 - b[0]) - PB.COST[lg][a[1]] * (100 - a[0])), names = short.map(x => D.bars[x[1]].toLowerCase()), scene = lg === "nba" ? ART.court() : ART.field({ends:"EXILE"});
        const men = got.map((i, k) => { const m = S.men[i], T = PS.worn(m, teamOf(S.boards[i])), n = h("li", "pd-m", h("span", "pd-m__a", PS.shirt(m, T)), h("span", "pd-m__t", AR.big("", m.w === "DEF" ? "Defense" : PS.last(m)), h("small", null, PS.year(m) + " " + T.nick))); n.style.setProperty("--i", k); n.dataset.k = k; return dye(n, T); });
        const say = blind ? "No numbers, no help. Let's see it." : !short.length ? "Five full bars. Nobody beats you." : names.length === 1 ? "Short on " + names[0] + " only. Will it hurt?" : "Short on " + AR.names(names.slice(0, 2)) + ". That can hurt.";
        ask.replaceChildren(); grid.replaceChildren(h("section", "pd__end" + (quiet ? " is-quiet" : ""), h("div", "pd__stage", scene, h("div", "pd__endt", h("h2", null, lg === "nba" ? "Your five is in" : "Your team is in"), h("p", null, say)), h("ol", "pd__five", ...men))));
        go.replaceChildren(h("span", "pd__gow", AR.big("", "Play the season"))); foot.classList.add("is-on"); if (!quiet){ setTimeout(() => { if (!over){ snd("crowd"); AR.confetti(calm() ? 0 : 60); } }, calm() ? 0 : 480); go.focus({preventScroll:true}); }
      }
      function finish(){ if (over || at !== "all" || performance.now() - since < 550) return; over = true; removeEventListener("resize", top); snd("horn"); AR.buzz([20, 30, 40]); done({men:S.men.slice(), boards:S.boards.slice()}); }

      /* a tap anywhere ends the roll. Arrows walk through the cards */
      root.addEventListener("pointerdown", () => { if (at === "roll"){ early = performance.now() + 400; M.hurry(); } });      /* the finger that stops the wheel may come up on a skip or on a card that was not there before: that tap counts for nothing */
       root.addEventListener("keydown", e => {
        const c = e.target.closest && e.target.closest(".pd-c"); if (e.key === "Escape" && sel){ choose(null); return; } if (!c || !/^Arrow/.test(e.key)) return;
        const l = [...grid.children], i = l.indexOf(c), cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length, j = i + {ArrowRight:1, ArrowLeft:-1, ArrowDown:cols, ArrowUp:-cols}[e.key]; if (l[j]){ e.preventDefault(); l[j].focus(); }
      });

      team(); paint(null); if (S.men.length === N) all(true); else if (S.now !== null) land(false, true); else { ready(true); if (o.spin){ const i = o.from ? D.boards.findIndex(b => b.t === o.from.t && b.d === o.from.d) : -1; if (i >= 0){ M.still(i); M.dress(teamOf(i)); } spin(); } }
    });
  }

  /* the machine for a start screen */
  function still(o){ let gone = false; const M = machine(o.D, o.word || "Spin", () => { if (gone) return; gone = true; snd("flip"); AR.buzz(12); setTimeout(() => { gone = false; if (o.go) o.go(); }, calm() ? 0 : 160); }); M.at("idle"); M.drift(); M.sign.replaceChildren(h("b", null, o.sign || (o.D.lg === "nba" ? "82 and 0" : "17 and 0")), h("span", "pd__lamps", ...o.D.places.map(() => h("i", "is-on")))); const n = h("div", "pd pd--still", M.n); n.dataset.lg = o.D.lg; n.dataset.at = "idle"; return n; }
  window.PD = {run, machine:still};
})();
