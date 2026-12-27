/* One team: a poster with the big helmet or ball, the record and where it stands, the last game and the next one, the season as a wave,
   every result in a strip, the best man in every stat, and the whole roster as a wall of jerseys.
   Two calls: sports a=team, and a=teams for the division (the page is fine without it).
   Needs players.js for the small cards, and wears player.css for the poster. */
(function(){
  "use strict";
  const {h, btn, ico} = AR, {el, $} = EX, box = $("tt"), g = AR.league(), LG = PL.LG[g], t = ART.abbr(EX.q.get("t") || "", g), c = ART.team(t, g);
  const dF = new Intl.DateTimeFormat("en-US", {month:"short", day:"numeric"}), wF = new Intl.DateTimeFormat("en-US", {weekday:"short"}), nick = x => ART.team(x, g).nick || x, hd = (w, more) => h("div", "hd", el("h2", null, w), more || null);
  const gameUrl = x => "/game?id=" + encodeURIComponent(x.id) + "&league=" + g, won = x => x.us > x.them, res = x => (won(x) ? "W" : x.us === x.them ? "T" : "L"), done = x => x.state === "post" && x.us !== null && x.them !== null;
  const rec = x => (x.w || 0) + "-" + (x.l || 0) + (x.d ? "-" + x.d : "");

  /* ---------- the poster ---------- */
  const spot = m => m.fate || (!m.w && !m.l && !m.d ? "No games yet" : "") || (!m.rank ? "This season" : "") || (m.gb === "0" ? "Best record in the " + (g === "nba" ? m.conf : m.conf) : g === "nba" ? (m.rank <= 6 ? "In a playoff spot" : m.rank <= 10 ? "In the play in for now" : "On the outside for now") : m.rank <= 7 ? "In a playoff spot" : "On the outside for now");
  function poster(d, place){
    const m = d.team, gp = (m.w || 0) + (m.l || 0) + (m.d || 0), per = v => PL.n(Math.round((g === "nba" ? v : v / gp) * 10) / 10), scene = g === "nba" ? ART.court() : ART.field({ends:(c.nick || "Exile").toUpperCase()}), bg = h("div", "pp__bg", scene); bg.setAttribute("aria-hidden", "true");
    const back = PL.link("", "pp__team tt__back", "/players?view=teams&league=" + g); back.append(ico("back"), h("span", null, el("b", null, "All teams"), el("small", null, LG + " standings")));
    const star = PL.star("teams", s => s.t === t && s.league === g, {t, league:g, name:c.city + " " + c.nick}, "the " + c.nick), mark = h("div", "tt__mark", ART.mark(t, g)); if (AR.tilt) AR.tilt(mark);
    const name = el("h1", "pp__h1"); name.append(el("span", "pp__first" + (c.city.length > 9 ? " is-long" : ""), c.city), AR.big("pp__last", c.nick)); name.setAttribute("aria-label", c.city + " " + c.nick);
    const rate = (w, r, n) => { if (!r) return null; const x = h("div", "tt__o", h("span", null, w, el("b", "n", EX.ord(r))), h("span", "meter", el("i"))); x.lastChild.style.setProperty("--v", (n - r + 1) / n * 100 + "%"); return x; }, N = ART.all[g].length;
    const facts = h("ul", "pp__facts tt__facts", ...[[m.rank ? EX.ord(m.rank) : "", "in the " + (g === "nba" ? m.conf : m.conf)], [/^[WL]\d/.test(m.streak || "") ? m.streak : "", /^W/.test(m.streak) ? "win streak" : "losing streak"], [m.home, "at home"], [m.away, "on the road"], [m.last10, "last ten"], [m.gb && m.gb !== "0" ? m.gb : "", "games back"], [gp ? per(m.pf) : "", "points a game"]].filter(x => x[0]).slice(0, 6).map(([v, w]) => h("li", null, el("b", null, v), w)));
    const lead = h("p", "tt__rec", el("b", "n", rec(m)), h("span", null, el("b", null, place || (m.rank ? EX.ord(m.rank) + " in the " + m.conf : LG)), el("small", null, spot(m))));
    const next = d.games.find(x => x.state === "pre" || x.state === "in"), acts = h("div", "pp__acts"), go = PL.link("", "btn is-go btn--loud pp__slip", next ? gameUrl(next) : "/scores?league=" + g); go.append(ico("tv"), next ? (next.state === "in" ? "Live now" : "Next game") : "Scores");
    const po = PL.link("", "btn", "/playoffs?league=" + g); po.append(ico("cup"), "Playoffs"); acts.append(go, po, share(d, place));
    const n = h("section", "pp tt", bg, h("div", "pp__bar", back, star), h("div", "pp__in", h("div", "pp__shirt", mark), h("div", "pp__txt", name, lead, facts, h("div", "tt__rates", rate("Offense", m.offRank, N), rate("Defense", m.defRank, N)), acts))); n.setAttribute("aria-label", c.city + " " + c.nick); return AR.dye(n, t, g);
  }

  /* ---------- the picture a fan sends: his colors, the helmet as big as it goes, the record, the last five ---------- */
  async function banner(d, place){
    const W = 1080, H = 1350, cv = el("canvas"), x = cv.getContext("2d"), im = await STK.image(PL.whole(ART.mark(t, g)), 1000), fit = (w, face, max, wide) => { for (let s = max; s > 20; s -= 4){ x.font = face.replace("$", s + "px"); if (x.measureText(w).width <= wide) return s; } }; cv.width = W; cv.height = H; await Promise.all(["italic 900 99px Saira", "800 99px 'Saira Condensed'", "600 40px Sora"].map(f => document.fonts.load(f)));
    const l = x.createRadialGradient(W / 2, 440, 60, W / 2, 440, 1050); l.addColorStop(0, c.g); l.addColorStop(.38, c.c1); l.addColorStop(1, "#060B34"); x.fillStyle = l; x.fillRect(0, 0, W, H); x.save(); x.translate(W / 2, 440); x.fillStyle = "rgba(255,255,255,.08)"; for (let i = 0; i < 24; i++){ x.rotate(Math.PI / 12); x.beginPath(); x.moveTo(0, 0); x.lineTo(-90, -1500); x.lineTo(90, -1500); x.fill(); } x.restore();
    const k = g === "nba" ? 1010 : 920, low = x.createLinearGradient(0, 560, 0, 900); x.shadowColor = "rgba(3,6,34,.6)"; x.shadowBlur = 60; x.shadowOffsetY = 34; x.drawImage(im, (W - k) / 2, 70, k, k * im.height / im.width); x.shadowColor = "transparent"; low.addColorStop(0, "rgba(6,11,52,0)"); low.addColorStop(1, "rgba(6,11,52,.92)"); x.fillStyle = low; x.fillRect(0, 560, W, H);
    x.fillStyle = "#fff"; x.font = "italic 900 62px Saira"; x.fillText(c.city.toUpperCase(), 80, 800); const big = c.nick.toUpperCase(), s = fit(big, "italic 900 $ Saira", 230, 920); x.fillText(big, 74, 812 + s * .8); x.font = "800 170px 'Saira Condensed'"; x.fillText(rec(d.team), 78, 1164); const w = x.measureText(rec(d.team)).width; x.fillStyle = "#DCE4FF"; fit(place || LG, "600 $ Sora", 44, 900 - w); x.fillText(place || LG, 112 + w, 1106); x.font = "600 34px Sora"; x.fillText(spot(d.team), 112 + w, 1158);
    d.games.filter(done).slice(-5).forEach((y, i) => { const X = 80 + i * 140, on = won(y); x.fillStyle = on ? "#fff" : "rgba(255,255,255,.14)"; x.beginPath(); if (x.roundRect) x.roundRect(X, 1200, 128, 74, 20); else x.rect(X, 1200, 128, 74); x.fill(); x.fillStyle = on ? "#1A2BB0" : "#DCE4FF"; x.textAlign = "center"; x.font = "800 42px 'Saira Condensed'"; x.fillText(res(y) + " " + y.opp, X + 64, 1252); }); x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "italic 900 60px Saira"; x.fillText("EXILE.", W - 78, 1262);
    return new Promise((ok, no) => cv.toBlob(b => b ? ok(new File([b], "exile-" + t.toLowerCase() + ".png", {type:"image/png"})) : no(new Error("no picture")), "image/png"));
  }
  const share = (d, place) => { const url = location.origin + PL.teamUrl(t, g), text = c.city + " " + c.nick + ", " + rec(d.team) + ". " + (place ? place + "." : ""); let f = null; requestAnimationFrame(() => setTimeout(() => banner(d, place).then(x => { f = x; }).catch(() => {}), 400)); return AR.btnIco("send", "Share", "btn", async () => { try { if (f && navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f], text:text + "\n" + url}); return; } } catch (e) { if (e && e.name === "AbortError") return; } EX.share({text, url}); }); };

  /* ---------- the last one and the next one ---------- */
  const lastGame = x => { const w = won(x), a = h("a", "pan nx nx--last", h("div", "nx__v", h("span", "nx__m", ART.mark(t, g), el("b", "n", String(x.us))), h("span", "nx__at", el("b", "nx__c", w ? "Won" : x.us === x.them ? "Tied" : "Lost"), el("small", null, wF.format(new Date(x.starts)) + ", " + dF.format(new Date(x.starts)))), h("span", "nx__m", ART.mark(x.opp, g, true), el("b", "n", String(x.them)))), el("p", "nx__d", (x.home ? "At home against the " : "On the road at the ") + nick(x.opp) + ".")); a.href = gameUrl(x); return AR.dye(a, t, g, x.opp); };
  const nextGame = x => { const on = x.state === "in" || (!x.tbd && Date.parse(x.starts) <= AR.now()), clock = el("b", "nx__c n"), a = h("a", "pan nx", h("div", "nx__v", h("span", "nx__m", ART.mark(t, g), el("b", null, t)), h("span", "nx__at", on ? h("span", "tag2 tag2--hit", el("i", "livedot"), "Live") : x.tbd ? el("b", "nx__c", "Soon") : clock, el("small", null, on ? "On right now" : x.tbd ? "Time not set yet" : AR.whenZ(x.starts))), h("span", "nx__m", ART.mark(x.opp, g, true), el("b", null, x.opp))), el("p", "nx__d", (x.home ? "At home against the " : "On the road at the ") + nick(x.opp) + ".")); if (!on && !x.tbd) AR.count(clock, x.starts); a.href = gameUrl(x); return AR.dye(a, t, g, x.opp); };
  function both(d){
    const last = d.games.filter(done).pop(), next = d.games.find(x => x.state === "pre" || x.state === "in"); if (!last && !next) return null;
    return h("section", "tt__two", last ? h("div", null, hd("Last game"), lastGame(last)) : null, next ? h("div", null, hd(next.state === "in" ? "Right now" : "Next game"), nextGame(next)) : null);
  }

  /* ---------- the season: a wave (up is a win, down is a loss, the taller the bigger) and every game in a strip ---------- */
  function season(d){
    const all = d.games, past = all.filter(done); if (!all.length) return null; const cap = g === "nba" ? 32 : 30, w = past.filter(won).length, l = past.filter(x => x.us < x.them).length;
    const by = x => Math.abs(x.us - x.them), top = f => past.filter(f).sort((a, b) => by(b) - by(a))[0], tall = [top(won), top(x => x.us < x.them)], soon = g === "nfl" ? all.filter(x => !done(x) && x.state !== "off").map(() => el("i", "is-soon")) : [];
    const wave = past.length > 1 ? h("div", "wave", ...past.map((x, i) => { const n = el("i", won(x) ? "is-w" : "is-l"); n.style.setProperty("--h", Math.max(.1, Math.min(1, by(x) / cap))); if (tall.includes(x)) n.append(el("b", "n" + (i < 3 ? " at-l" : i > past.length + soon.length - 4 ? " at-r" : ""), x.opp + " " + x.us + "-" + x.them)); n.title = (won(x) ? "Won " : "Lost ") + x.us + "-" + x.them + (x.home ? " vs " : " at ") + nick(x.opp); return n; }), ...soon) : null; if (wave){ wave.setAttribute("role", "img"); wave.setAttribute("aria-label", AR.plural(w, "win") + ", " + AR.plural(l, "loss", "losses") + ", game by game"); }
    const chip = x => { const o = done(x), live = x.state === "in", off = x.state === "off", dt = new Date(x.starts), a = h("a", "sc" + (o ? (won(x) ? " is-w" : " is-l") : live ? " is-live" : ""), el("small", null, g === "nfl" && x.week ? ["Wild Card", "Divisional", "Title game", "Super Bowl"][x.week - 19] || "Week " + x.week : dF.format(dt)), ART.mark(x.opp, g), el("span", "sc__o", (x.home ? "vs " : "at ") + x.opp), h("b", null, o ? h("i", null, res(x)) : null, o ? x.us + "-" + x.them : live ? "Live" : off ? "Off" : x.tbd ? "Soon" : g === "nfl" ? dF.format(dt) : AR.time(x.starts))); a.href = gameUrl(x); return AR.spoken(a, dF.format(dt) + (x.home ? " against the " : " at the ") + nick(x.opp) + (o ? ", " + (won(x) ? "won " : x.us === x.them ? "tied " : "lost ") + x.us + " to " + x.them : off ? ", postponed" : live ? ", live now" : "")); };
    const rail = h("div", "rail scs", ...all.map(chip)), H = hd("The season", el("span", "pl-note", all.length > past.length ? AR.plural(all.length - past.length, "game") + " to go" : "All played")), n = h("section", "sea", H, h("div", "pan sea2", wave, wave ? h("p", "wave__k", el("span", null, "Tall is a blowout"), el("span", null, "Up won, down lost")) : null, rail));
    const at = all.findIndex(x => !done(x)); requestAnimationFrame(() => { const k = rail.children[Math.max(0, (at < 0 ? all.length : at) - 2)]; if (k) rail.scrollLeft = k.offsetLeft - rail.offsetLeft - 14; PL.arrows(H, rail); }); return n;
  }

  /* ---------- the best man in every stat ---------- */
  function leaders(d){
    const list = (d.leaders || []).filter(x => x.id); if (!list.length) return null;
    return h("section", null, hd("Team leaders"), h("div", "rail lds", ...list.map(x => { const [first, last] = PL.names(x.name), a = h("a", "ld", el("span", "ld__k", x.label.replace(/^touchdown /i, "TD ").replace(/ touchdowns$/i, " TDs")), h("span", "ld__j", ART.jersey(t, x.num, g)), h("span", "ld__in", el("span", "ld__f", first), AR.big("ld__n", last)), el("b", "n", PL.n(x.v))); a.href = PL.url({id:x.id, g}); return AR.dye(AR.spoken(a, x.label + ": " + x.name + ", " + PL.n(x.v)), t, g); })));
  }

  /* ---------- the roster ---------- */
  let stop = null, only = null; function roster(d){
    const men = (d.roster || []).map((r, i) => { const [first, last] = PL.names(r.name); return {id:String(r.id), name:r.name, first, last, t, num:r.num || "", pos:r.pos || "", fame:r.fame || 0, k1:r.k1, v1:r.v1, g, i, sub:[r.pos, r.age ? "age " + r.age : ""].filter(Boolean).join(", "), ps:r.squad === "practice", st:r.squad === "practice" ? "PS" : r.squad === "ir" ? "IR" : r.status}; }); if (!men.length) return null;
    const val = p => p.num === "" ? 200 : Number(p.num) - (p.num === "00" ? .5 : 0); men.sort((a, b) => (a.ps ? 1 : 0) - (b.ps ? 1 : 0) || val(a) - val(b) || a.i - b.i); const hurt = men.filter(p => !p.ps && PL.st(p.st)), G = PL.GROUPS[g].filter(([k]) => men.some(p => PL.inGroup(p, k)));
    const grid = el("div", "pg"), bar = el("div", "pl-bar tt__bar"), count = el("span", "pl-note", AR.plural(men.length, "man", "men")), sec = h("section", "tt__all", hd("The roster", count), bar, grid); let on = "";
    const chips = [["", "All", () => true]].concat(G.map(([k, w]) => [k, w, p => PL.inGroup(p, k)]), hurt.length ? [["hurt", "Hurt", p => hurt.includes(p), hurt.length]] : []);
    const show = (jump) => { const f = chips.find(x => x[0] === on)[2], list = men.filter(f); count.textContent = AR.plural(list.length, "man", "men"); if (stop) stop(); stop = PL.wall(grid, list, {first:18}); if (jump && grid.getBoundingClientRect().top < 130) scrollTo({top:grid.getBoundingClientRect().top + scrollY - (matchMedia("(min-width:900px)").matches ? 176 : 142)}); };
    const row = h("div", "rail pchips", ...chips.map(([k, w, , n]) => { const b = PL.chip(w, k === on, () => { on = k; AR.buzz(8); [...row.children].forEach((x, i) => x.setAttribute("aria-pressed", String(chips[i][0] === on))); show(true); }, n ? null : null); if (n) b.append(el("b", "n", String(n))); return b; })); row.setAttribute("role", "group"); row.setAttribute("aria-label", "Position"); bar.append(row); only = k => { const i = chips.findIndex(x => x[0] === k), y = () => scrollTo({top:sec.getBoundingClientRect().top + scrollY - 86}); if (i < 0) return; if (on !== k) row.children[i].click(); y(); row.children[i].focus({preventScroll:true}); const b = row.children[i]; row.scrollLeft = b.offsetLeft - row.offsetLeft - 16; }; requestAnimationFrame(() => show()); return sec;
  }

  /* ---------- the division ---------- */
  const division = (d, all) => { const v = all.filter(x => x.div === d.team.div).sort((a, b) => (a.rank || 99) - (b.rank || 99)); return v.length ? h("section", null, hd(d.team.div + (g === "nba" ? " division" : ""), PL.link("All teams", null, "/players?view=teams&league=" + g)), h("div", "pan tb", ...v.map((x, i) => PL.row(x, g, {k:i + 1, me:x.t === t})))) : null; };

  function hurt(d){
    const list = (d.roster || []).filter(r => r.squad !== "practice" && (r.squad === "ir" || PL.st(r.status))).sort((a, b) => (b.fame || 0) - (a.fame || 0)); if (!list.length) return null;
    const all = list.length > 5 ? PL.link("All " + list.length, null, "#roster") : el("span", "pl-note n", String(list.length)); if (all.href) all.addEventListener("click", e => { e.preventDefault(); if (only) only("hurt"); });
    return h("section", null, hd("Hurt", all), h("div", "pan hurts", ...list.slice(0, 5).map(r => { const a = h("a", "hu", ART.jersey(t, r.num, g), h("span", null, el("b", null, r.name), el("small", null, r.pos)), PL.tag(r.squad === "ir" ? "IR" : r.status, true)); a.href = PL.url({id:r.id, g}); return a; })));
  }

  async function load(){
    const other = g === "nfl" ? "nba" : "nfl", ways = [PL.link("All teams", "btn is-go", "/players?view=teams&league=" + g)];
    if (!t){ const o = ART.abbr(EX.q.get("t") || "", other); if (o){ location.replace(PL.teamUrl(o, other)); return; } box.replaceChildren(PL.oops("No such team", "That one is not in the " + LG + ". Here are the ones that are.", ...ways)); return; }
    document.title = c.city + " " + c.nick + " | Exile";
    try {
      const [d, all] = await Promise.all([AR.api("team", {league:g, t}, 60e3), AR.api("teams", {league:g}, 60e3).then(x => x.teams, () => [])]); if (!d || !d.team) throw new Error("Nothing here."); d.games = d.games || [];
      const v = all.filter(x => x.div === d.team.div).sort((a, b) => (a.rank || 99) - (b.rank || 99)), k = v.findIndex(x => x.t === t), place = k < 0 ? "" : EX.ord(k + 1) + " in the " + d.team.div; AR.dye(box, t, g);
      box.replaceChildren(...[poster(d, place), h("div", "pcols tt__cols", h("div", "pcol", ...[both(d), season(d)].filter(Boolean).map((n, i) => { n.classList.add("o-" + (i ? 2 : 1)); return n; })), h("div", "pcol", ...[division(d, all), hurt(d)].map((n, i) => { if (n) n.classList.add("o-" + (3 + i)); return n; }))), leaders(d), roster(d), h("p", "foot2", "Numbers can lag a few minutes. Exile is free and not part of the " + LG + ".")].filter(Boolean));
    } catch (e) { box.replaceChildren(PL.gone(e) ? PL.oops("No such team", "We could not find them.", ...ways) : PL.oops("Fumble", PL.say(e), btn("Try again", "btn is-go", load), PL.link("All teams", "btn btn--ghost", "/players?view=teams&league=" + g))); }
  }
  load();
})();
