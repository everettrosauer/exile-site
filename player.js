/* One player. First the call: who he plays, today's number, his last ten games against it, at home and away, against this team, his streak, what the books
   disagree on, one button. Then who is better (a face off with anybody, with a picture that settles it), his season, his years, his jerseys, his prizes.
   Everything comes from one call (sports, a=player). The defense he meets next and the men like him come later and are not missed when they fail.
   Needs players.js for the small cards (window.PL). */
(function(){
  "use strict";
  const {h, btn, ico, btnIco} = AR, {el, $} = EX, box = $("pp"), id = (EX.q.get("id") || "").trim(), g = AR.league(), LG = PL.LG[g];
  const BOOK = {dk:"DraftKings", fd:"FanDuel", mgm:"BetMGM", czr:"Caesars", fan:"Fanatics", br:"BetRivers"};
  const LOW = {TO:1, FUM:1}, num = v => typeof v === "number" ? v : Number(String(v === undefined || v === null ? "" : v).replace(/,/g, "")), day = d => new Date(d + "T12:00:00"), dF = new Intl.DateTimeFormat("en-US", {month:"short", day:"numeric"});
  const nick = t => ART.team(t, g).nick || t, city = t => { const c = ART.team(t, g); return c.city || t; };
  const LONG = {"PASS YDS":"passing yards", "PASS TD":"touchdown passes", INT:"interceptions", "RUSH YDS":"rushing yards", "RUSH TD":"rushing touchdowns", "REC YDS":"receiving yards", REC:"catches", "REC TD":"touchdown catches", TGT:"targets", CMP:"completions", ATT:"attempts", CAR:"carries", TKL:"tackles", SACK:"sacks", PTS:"points", REB:"rebounds", AST:"assists", "3PM":"threes", STL:"steals", BLK:"blocks", MIN:"minutes", TO:"turnovers"};
  const say = k => LONG[k] || PL.unit(k, 2), hd = (t, more) => h("div", "hd", el("h2", null, t), more || null), pan = (cls, ...kids) => h("section", "pan" + (cls ? " " + cls : ""), ...kids);

  /* ---------- the poster ---------- */
  /* his line is closed once the clock passes the start, or once the league says his game is on */
  const begun = (d, l) => Date.parse(l.starts) <= AR.now() || !!(d.next && d.next.state === "in" && String(l.id || "").split(".")[0] === String(d.next.id));
  /* to the slips board: him, and his game (the board can open on a game) */
  const slip = d => { const l = (d.lines || [])[0], id = (d.next && d.next.id) || (l && String(l.id || "").split(".")[0]); return "/slips?player=" + encodeURIComponent(d.p.id) + "&league=" + g + (id ? "&game=" + encodeURIComponent(g + "|" + id) : ""); };
  function poster(d){
    const p = d.p, t = p.t || "", c = ART.team(t, g), has = !!c.k, x = PL.st(p.status), last = p.last || p.name, me = {id:p.id, name:p.name, g};
    const scene = g === "nba" ? ART.court() : ART.field({ends:(c.nick || "Exile").toUpperCase()}), bg = h("div", "pp__bg", scene); bg.setAttribute("aria-hidden", "true"); bg.dataset.t = has ? t : "";
    const front = ART.jersey(t, p.num || "", g), back = ART.jersey(t, p.num || "", g, PL.back(last)), flip = btn("", "pp__flip", () => man && !round ? man() : turn()), inner = h("span", "pp__both", h("span", "pp__side", front), h("span", "pp__side pp__side--b", back)); flip.append(inner); flip.setAttribute("aria-label", "Turn his jersey around");
    let round = false, man = null; const turnB = btn("", "pp__turn", () => turn()); turnB.append(ico("swap")); turnB.setAttribute("aria-hidden", "true"); turnB.tabIndex = -1;
    const turn = () => { round = !round; flip.classList.toggle("is-back", round); (man ? turnB : flip).setAttribute("aria-pressed", String(round)); if (man) flip.setAttribute("aria-label", round ? "Turn him back" : "Watch his move"); AR.buzz(14); };
    if (matchMedia("(hover:hover) and (pointer:fine)").matches && !AR.CALM.matches) flip.addEventListener("pointermove", e => { const r = flip.getBoundingClientRect(); flip.style.setProperty("--tx", ((e.clientX - r.left) / r.width - .5) * 24 + "deg"); flip.style.setProperty("--ty", (.5 - (e.clientY - r.top) / r.height) * 12 + "deg"); }), flip.addEventListener("pointerleave", () => { flip.style.setProperty("--tx", "0deg"); flip.style.setProperty("--ty", "0deg"); });
    const home = has ? h("a", "pp__team", ART.mark(t, g), h("span", null, el("b", null, c.nick), el("small", null, c.city))) : h("span", "pp__team", h("span", null, el("b", null, "Free agent"), el("small", null, "No team right now"))); if (has) home.href = PL.teamUrl(t, g);
    const star = PL.star("stars", s => String(s.id) === String(p.id) && s.league === g, {id:p.id, league:g, name:p.name}, p.name);
    const name = el("h1", "pp__h1"), first = el("span", "pp__first" + (p.first && p.first.length > 9 ? " is-long" : ""), p.first || ""); if (x) first.append(" ", el("span", "st" + (x.bad ? " st--bad" : ""), x.words)); name.append(first, AR.big("pp__last", last)); name.setAttribute("aria-label", p.name + (x ? ", " + x.words : ""));
    const fact = (v, w) => v || v === 0 ? h("li", null, el("b", null, String(v)), w) : null, yr = p.exp === 1 ? "Rookie" : p.exp ? EX.ord(p.exp) : "";
    const facts = h("ul", "pp__facts", fact(p.num ? "#" + p.num : "", "number"), fact(p.pos, {QB:"quarterback", RB:"running back", WR:"receiver", TE:"tight end", G:g === "nba" ? "guard" : "lineman", F:"forward", C:"center", K:"kicker", P:"punter", S:"safety", CB:"corner", LB:"linebacker"}[p.pos] || "position"), fact(p.ht, "height"), fact(p.wt, "pounds"), fact(p.age, "years old"), fact(yr, yr === "Rookie" ? "first year" : "season"));
    const dr = p.draft, bits = [dr ? ["cup", "Pick " + dr.pick + " in round " + dr.round + ", " + dr.year + (dr.t ? ", " + PL.was(dr.t, dr.year, g) : "")] : p.exp ? ["cup", "Undrafted"] : null, p.college ? ["star", p.college] : null, p.from ? ["home", p.from] : null, (d.clubs || []).length === 1 && p.exp > 4 ? ["lock", "One team, all his life"] : null].filter(Boolean).map(([i, w]) => h("li", null, ico(i), el("span", null, w)));
    const act = (i, w, u) => { const a = typeof u === "string" ? PL.link("", "act", u) : btn("", "act", u); a.append(ico(i), w); return a; }, set = g === "nba" ? ["stars", "stars"] : {QB:["qb", "QBs"], RB:["rb", "backs"], WR:["wr", "receivers"], TE:["wr", "receivers"]}[p.pos];
    const jig = act("star", "Make him dance", "/dance?p=" + encodeURIComponent(p.id) + "&league=" + g); jig.firstChild.innerHTML = '<path d="M9 18V6l10-2.500V15.500"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>';      /* any man, ten dances, a video for the chat (dance.js) */
    const acts = h("div", "acts pp__acts", jig, best3(d).length ? act("swap", "Compare him", () => versus(d)) : null, has && best3(d).length ? act("bolt", "Who you got?", "/versus?p=" + encodeURIComponent(p.id) + "&league=" + g) : null, has && (g === "nba" || /^(QB|RB|FB|WR|TE)$/.test(p.pos)) ? act("check", "Start him?", "/sit?p=" + encodeURIComponent(p.id) + (g === "nba" ? "&league=nba" : "")) : null, has ? act("users", "Trade him", "/trade?p=" + encodeURIComponent(p.id) + "&league=" + g) : null, set ? act("cup", "Rank the " + set[1], "/tiers?set=" + set[0]) : null, act("send", "Send his card", () => share(d)));
    const n = h("section", "pp" + (has ? "" : " pp--free"), bg, h("div", "pp__bar", home, star), h("div", "pp__in", h("div", "pp__shirt", flip, turnB), h("div", "pp__txt", name, call(d)), h("div", "pp__more", acts, facts, bits.length ? h("ul", "pp__bits", ...bits) : null)));
    n.setAttribute("aria-label", p.name); AR.dye(n, t, g);
    /* The man himself (figure.js). The shirt is there at once, he comes in when the page has a moment and keeps the shirt on his back: a tap and he does his move, the round button turns him around */
    calmly(() => figs().then(() => {
      if (!flip.isConnected || round) return; const o = {lg:g, stand:1, name:""}, s = FIG.svg(p, o), [u, v, mid] = s.dataset.u.split(" ").map(Number), side = flip.querySelector(".pp__side");
      const fit = () => { const r = flip.getBoundingClientRect(), up = LAP.matches ? 60 : 50, k = Math.min((flip.offsetHeight + up) / Math.max(v, 330), Math.min(innerWidth - 28, flip.offsetWidth * 1.5) / u); s.style.width = (u * k).toFixed(1) + "px"; s.style.height = (v * k).toFixed(1) + "px"; s.style.marginLeft = (-mid * k).toFixed(1) + "px"; };
      fit(); addEventListener("resize", fit); s.classList.add("pp__man"); s.addEventListener("animationend", () => s.classList.add("is-in"), {once:true}); side.append(s); flip.classList.add("has-man"); flip.setAttribute("aria-label", "Watch his move"); flip.removeAttribute("aria-pressed"); turnB.removeAttribute("aria-hidden"); turnB.tabIndex = 0; turnB.setAttribute("aria-label", "Turn his jersey around");
      if (AR.CALM.matches) flip.setAttribute("aria-label", "Turn his jersey around"); else man = () => { AR.buzz(14); FIG.play(s, p, o); };
    }).catch(() => {})); return n;
  }
  const LAP = matchMedia("(min-width:1000px)"), calmly = f => { const go = () => window.requestIdleCallback ? requestIdleCallback(f, {timeout:900}) : setTimeout(f, 200); document.readyState === "complete" ? go() : addEventListener("load", go, {once:true}); };
  const tallOf = p => p.ht ? FIG.feet(FIG.inches(p.ht)).replace('"', "''") : "";
  let figP = null; const figs = () => window.FIG ? Promise.resolve() : figP || (figP = new Promise((ok, no) => { const s = el("script"); s.src = "/figure.js"; s.onload = () => setTimeout(ok); s.onerror = no; document.head.append(s); }));

  /* ---------- the call ---------- */
  function call(d){
    const p = d.p, nx = d.next, last = (d.last || []).slice(0, 10), L = {}, val = (x, z) => num((x.s || {})[z]), x = PL.st(p.status); (d.lines || []).forEach(l => { if (typeof l.line === "number" && !L[l.k]) L[l.k] = l; });
    const keys = [...new Set(Object.keys(L).concat((d.keys || []).filter(z => last.some(y => typeof (y.s || {})[z] === "number"))))], open = (d.lines || []).some(l => !begun(d, l)), on = nx && (nx.state === "in" || (!nx.tbd && Date.parse(nx.starts) <= AR.now())), box = h("section", "cl"), gp = ((d.season || []).find(s => s.k === "GP") || {}).v || 0; box.setAttribute("aria-label", "His next game");
    if (nx){
      const when = el("small", null, on ? "On right now" : nx.tbd ? "Time not set yet" : AR.whenZ(nx.starts)), clock = el("b", "n"), a = h("a", "cl__g", ART.mark(nx.opp, g), h("span", "cl__o", el("b", null, (nx.home ? "vs " : "at ") + nick(nx.opp)), when), on ? h("span", "tag2 tag2--hit", el("i", "livedot"), "Live") : nx.tbd ? null : h("span", "cl__c", clock, el("small", null, "to go"))); if (!on && !nx.tbd) AR.count(clock, nx.starts); a.href = "/game?id=" + encodeURIComponent(nx.id) + "&league=" + g; box.append(a);
      AR.api("teams", {league:g}, 300e3).then(r => { const o = r.teams.find(z => z.t === nx.opp), N = r.teams.length; if (o && o.defRank) when.after(el("small", "cl__d", (o.defRank <= N * .32 ? "Tough. " : o.defRank > N * .68 ? "Soft. " : "") + PL.def(o.defRank, N).replace(/^./, z => z.toUpperCase()) + " defense")); }).catch(() => {});
    }
    if (x && (x.bad || open)) box.append(h("p", "cl__hurt", ico("info"), el("span", null, open ? "He might not play. If he sits, he drops off your slip." : "He is out. No lines for him until he is back.")));
    if (!keys.length){ const ol = g === "nfl" && /^(OT|G|C|OL|LS)$/.test(p.pos); box.append(h("div", "cl__none", STK.guy(gp ? "smug" : "hope", String(p.id)), h("p", null, el("b", null, ol ? "No stats for linemen" : gp ? "No numbers to show" : p.exp === 1 ? "A blank page" : "No numbers yet"), ol ? "He does the dirty work. Somebody else gets the yards." : gp ? "He has played " + AR.plural(gp, "game") + " this season." : "He has not played this season."))); return box; }

    let k = keys[0], cut = "", my = null; const at = x => x.opp && x.opp[0] === "@", foe = x => String(x.opp || "").replace("@", ""), CUT = [["", "Last 10", () => true], ["5", "Last 5", (x, i) => i < 5], ["home", "At home", x => !at(x)], ["away", "Away", at]].concat(nx ? [["foe", "vs " + nx.opp, x => foe(x) === nx.opp]] : []);
    const tabs = h("div", "rail cl__k", ...keys.map(z => { const l = L[z], b = btn("", l ? "" : "is-avg", () => { if (z === k) return; k = z; my = null; AR.buzz(8); draw(); }); b.append(el("b", "n", PL.n(l ? l.line : (d.avg || {})[z] || 0)), el("small", null, (l ? "" : "avg ") + PL.unit(z, 2))); return b; })); tabs.setAttribute("role", "group"); tabs.setAttribute("aria-label", "Which number");
    const chart = el("div", "lg__c"), say_ = el("p", "cl__v"), cuts = h("div", "cl__s"), books = el("div", "cl__bk"); say_.setAttribute("role", "status"); cuts.setAttribute("role", "group"); cuts.setAttribute("aria-label", "Which games");
    const draw = () => {
      const real = L[k], l = my === null ? real : {line:my}, men = last.filter(x => !Number.isNaN(val(x, k))), row = men.slice().reverse(), v = row.map(x => val(x, k)), avg = (d.avg || {})[k], mark = l ? l.line : avg, max = Math.max(...v, ((real ? real.line : avg) || 0) * 1.12, 1), test = CUT.find(c => c[0] === cut)[2], lit = men.filter(test), over = a => a.filter(x => val(x, k) > l.line).length, mean = a => Math.round(a.reduce((n, x) => n + val(x, k), 0) / a.length * 10) / 10; let run = 0; const up = l && men[0] && val(men[0], k) > l.line; if (l) while (run < men.length && (up ? val(men[run], k) > l.line : val(men[run], k) < l.line)) run++;
      [...tabs.children].forEach((b, i) => b.setAttribute("aria-pressed", String(keys[i] === k)));
      const words = () => { say_.replaceChildren(); if (!men.length) say_.append("No games yet this season."); else if (!l) say_.append("Averages ", el("b", null, PL.n(avg || 0)), " " + say(k) + " a game."); else if (my !== null){ const b = btn(real ? "Back to " + PL.n(real.line) : "Reset", "cl__re", () => { my = null; AR.buzz(8); draw(); }); say_.append(h("span", "", "Over ", el("b", null, PL.n(my)), " in ", el("b", null, over(lit) + " of " + lit.length), {"":" games", 5:"", home:" at home", away:" on the road", foe:" against them"}[cut]), b); } else if (cut) say_.append(el("b", null, "Over in " + over(lit) + " of " + lit.length), " " + {5:"in his last five", home:"at home", away:"on the road", foe:"against the " + nick(nx && nx.opp)}[cut] + "."); else if (run >= 3) say_.append(h("span", "cl__run" + (up ? "" : " is-cold"), ico(up ? "up" : "down"), (up ? "Over " : "Under ") + run + " times in a row"), " ", el("span", null, "Over in " + over(men) + " of " + men.length)); else say_.append(el("b", null, "Over in " + over(men) + " of his last " + men.length + "."), " Averages " + PL.n(avg || 0) + "."); };
      const one = i => { const x = row[i], a = PL.link("", null, "/game?id=" + encodeURIComponent(x.id) + "&league=" + g); a.append(el("b", null, PL.n(v[i]) + " " + PL.unit(k, v[i])), (at(x) ? " at the " : " against the ") + nick(foe(x)) + ", " + dF.format(day(x.day)) + ". " + (/^W/.test(x.res) ? "Won " : /^L/.test(x.res) ? "Lost " : "") + String(x.res || "").replace(/^[A-Z] /, ""), ico("next")); say_.replaceChildren(a); [...chart.querySelectorAll("button")].forEach((b, j) => b.setAttribute("aria-pressed", String(j === i))); AR.buzz(6); };
      const line = mark ? h("span", "lg__line" + (l ? "" : " is-avg") + (my === null ? "" : " is-my"), men.length > 2 ? grip(mark, max, men.length) : h("span", null, el("b", null, PL.n(mark)), l ? "line" : "avg")) : null; if (line) line.style.setProperty("--at", mark / max);
      chart.hidden = !men.length; chart.replaceChildren(h("div", "lg__p" + (row.length < 6 ? " is-few" : ""), ...row.map((x, i) => { const hit = l && v[i] > l.line, b = btn("", (l ? (hit ? "is-hit" : "is-under") : "") + (test(x, men.length - 1 - i) ? "" : " is-off"), () => one(i)), bar = el("i"); bar.style.height = Math.max(0, v[i]) / max * 100 + "%"; bar.style.animationDelay = i * 28 + "ms"; b.append(h("span", "lg__b", el("b", null, PL.n(v[i])), bar), h("small", null, el("i", null, at(x) ? "at" : "vs"), foe(x))); return AR.spoken(b, dF.format(day(x.day)) + (at(x) ? " at " : " against ") + nick(foe(x)) + ": " + PL.n(v[i]) + " " + PL.unit(k, v[i]) + (l ? (hit ? ", over" : ", under") : "")); })), line);
      const show = CUT.map(c => [c, men.filter(c[2])]).filter(([c, a]) => a.length && (c[0] !== "5" || men.length > 5)); cuts.hidden = show.length < 3; cuts.replaceChildren(...show.map(([c, a]) => { const now = nx && c[0] === (nx.home ? "home" : "away"), b = btn("", l && over(a) / a.length >= .6 ? "is-good" : "", () => { cut = c[0]; AR.buzz(8); draw(); cuts.children[show.findIndex(s => s[0] === c)].focus({preventScroll:true}); }); b.append(el("b", "n", l ? over(a) + "/" + a.length : PL.n(mean(a))), el("small", null, c[0] ? c[1] : "Last " + men.length)); if (now) b.classList.add("is-next"); b.setAttribute("aria-pressed", String(cut === c[0])); return AR.spoken(b, c[1] + ": " + (l ? "over in " + over(a) + " of " + a.length : "averages " + mean(a))); }));
      words(); books.replaceChildren(...(real ? twoSides(real) : [])); books.hidden = !books.firstChild;
    };
    /* the line is a handle: pull it up or down and the bars say how often he beat that number. Always a half, so nothing is a tie */
    const grip = (mark, max, n) => {
      const b = btn("", "lg__g", () => {}), top = Math.max(1, Math.floor(max)), to = (v, soft) => { const z = Math.min(top - .5, Math.max(.5, Math.floor(v) + .5)); if (z === my) return; my = z; AR.buzz(4); draw(); const g2 = chart.querySelector(".lg__g"); if (soft && g2) g2.focus({preventScroll:true}); };
      b.append(ico("up"), el("b", null, PL.n(mark)), ico("down")); b.setAttribute("role", "slider"); b.setAttribute("aria-orientation", "vertical"); b.setAttribute("aria-label", "Move the line"); b.setAttribute("aria-valuemin", "0.5"); b.setAttribute("aria-valuemax", String(top - .5)); b.setAttribute("aria-valuenow", String(mark)); b.setAttribute("aria-valuetext", PL.n(mark) + " " + PL.unit(k, 2));
      b.addEventListener("keydown", e => { const s = {ArrowUp:1, ArrowRight:1, ArrowDown:-1, ArrowLeft:-1, PageUp:10, PageDown:-10}[e.key]; if (!s) return; e.preventDefault(); to(Math.floor(mark) + s, true); });
      b.addEventListener("pointerdown", e => { if (e.button) return; e.preventDefault(); chart.classList.add("is-pull"); const r = chart.getBoundingClientRect(), move = x => { if (x.cancelable) x.preventDefault(); to((1 - (x.clientY - r.top - 20) / (r.height - 50)) * max); }, end = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); chart.classList.remove("is-pull"); }; addEventListener("pointermove", move, {passive:false}); addEventListener("pointerup", end); addEventListener("pointercancel", end); });
      return b; };
    box.append(tabs, say_, chart, cuts, books); draw();
    const go = open ? ["slip", "Put him on a slip", slip(d)] : on ? ["tv", "Watch it live", "/game?id=" + encodeURIComponent(nx.id) + "&league=" + g] : null, a = go ? PL.link("", "btn is-go btn--loud btn--wide cl__go", go[2]) : null; if (a){ a.append(ico(go[0]), go[1]); box.append(a); } else if (nx && !x && p.fame > 30 && (g === "nba" || /^(QB|RB|WR|TE)$/.test(p.pos))) box.append(el("p", "cl__wait", "His lines show up on game day.")); return box;
  }
  /* the lowest number is the one to go over, the highest the one to stay under. Behind a tap: every book */
  function twoSides(l){
    const e = Object.entries(l.each || {}).filter(([, x]) => x && typeof x[0] === "number"); if (!e.length) return []; const v = e.map(([, x]) => x[0]), lo = Math.min(...v), hi = Math.max(...v), who = (n, s) => { const a = e.filter(([, x]) => x[0] === n).map(([b]) => b), top = l.best && a.includes(l.best[s]) ? l.best[s] : a[0]; return (BOOK[top] || top) + (a.length > 1 ? " +" + (a.length - 1) : ""); }, gap = Math.round((hi - lo) * 10) / 10;
    const b = btn("", "cl__b" + (gap ? "" : " is-same"), () => every(l)); if (gap) b.append(el("span", "cl__q", "The books disagree by " + gap), h("span", "cl__h", el("small", null, "Go over"), el("b", "n", PL.n(lo)), el("small", null, who(lo, "over"))), h("span", "cl__h", el("small", null, "Stay under"), el("b", "n", PL.n(hi)), el("small", null, who(hi, "under")))); else b.append(el("span", null, e.length > 1 ? "All " + e.length + " books say " + PL.n(lo) : "Only " + (BOOK[e[0][0]] || e[0][0]) + " has this one")); b.append(ico("next")); return [b];
  }
  function every(l){
    const e = Object.keys(l.each || {}).filter(b => l.each[b]).sort((a, b) => l.each[a][0] - l.each[b][0]), price = (b, i, s) => { const best = l.best && l.best[s] === b; return h("td", best ? "is-best" : "", el("b", null, AR.odds(l.each[b][i])), best ? el("span", "sr", " best") : null); };
    AR.sheet(l.label + ", every book", el("p", "sub", "Gold is the best place for that side. −110 means 110 coins win 100. Closer to plus is better for you."), h("table", "ln__t", h("thead", null, h("tr", null, el("th", null, "Book"), el("th", null, "Number"), el("th", null, "Over"), el("th", null, "Under"))), h("tbody", null, ...e.map(b => h("tr", null, el("th", null, BOOK[b] || b), h("td", null, el("b", "ln__l", PL.n(l.each[b][0]))), price(b, 1, "over"), price(b, 2, "under"))))), PL.link("Every line today", "btn btn--wide ln__go", "/lines?view=players&league=" + g + "&line=" + encodeURIComponent(l.id || "")));
  }

  /* ---------- the season: every number, and his place in the league when he is in the top 50 ---------- */
  function season(d){
    const list = (d.season || []).filter(s => s.v !== null && s.v !== undefined), gp = (list.find(s => s.k === "GP") || {}).v || 0; if (!list.some(s => s.k !== "GP")) return null;
    const tile = s => { const top = s.rank && s.rank <= 50, b = el("b", "n", PL.n(s.v)), n = h("li", "ps" + (s.rank === 1 ? " is-first" : top && s.rank <= 10 ? " is-top" : ""), el("span", "ps__k", s.label || s.k), b, top ? el("em", null, s.rank === 1 ? "Best in the " + LG : EX.ord(s.rank) + " in the " + LG) : null); count(b, s.v); return n; };
    return h("section", "sea", hd("This season", gp ? el("span", "pl-note", AR.plural(gp, "game")) : null), h("ul", "pstats", ...list.filter(s => s.k !== "GP").map(tile)));
  }
  /* a number runs up the first time it comes into view */
  const seen = window.IntersectionObserver && !AR.CALM.matches ? new IntersectionObserver(x => x.forEach(e => { if (!e.isIntersecting) return; seen.unobserve(e.target); const v = e.target._v, dec = (String(v).split(".")[1] || "").length; AR.roll(e.target, 0, v, z => PL.n(Number(z.toFixed(dec)))); }), {rootMargin:"0px 0px -30px"}) : null;
  const count = (n, v) => { if (seen && typeof v === "number" && v > 0){ n._v = v; seen.observe(n); } };

  /* ---------- three seasons and this one, side by side. The best of each row is lit ---------- */
  function years(d){
    const ys = (d.years || []).slice(0, 3); if (!ys.length) return null; const now = {}; (d.season || []).forEach(s => { now[s.k] = s; }); const keys = (d.season || []).map(s => s.k), extra = ys.flatMap(y => Object.keys(y.s || {})), all = [...new Set(keys.concat(extra))].filter(k => ys.some(y => (y.s || {})[k] !== undefined)), LAB = {"PASS YDS":"Pass yards", "PASS TD":"Pass TDs", "RUSH YDS":"Rush yards", "RUSH TD":"Rush TDs", "REC YDS":"Rec yards", REC:"Catches", "REC TD":"TD catches", INT:"Picks", RTG:"Rating", YPR:"Yards a catch", GP:"Games", "FG%":g === "nba" ? "Shooting %" : "Field goal %", FG:"Field goals", XP:"Extra points", "KICK PTS":"Kicking points", PUNTS:"Punts", "3P%":"Three %", "FT%":"Free throw %", TO:"Turnovers", MIN:"Minutes", PTS:"Points", REB:"Rebounds", AST:"Assists", "3PM":"Threes", STL:"Steals", BLK:"Blocks", "CMP%":"Completion %", TGT:"Targets", TKL:"Tackles", SACK:"Sacks"};
    const thrown = d.p.pos === "QB", cols = [["Now", k => now[k] ? now[k].v : undefined]].concat(ys.map(y => [/\//.test(y.year) ? "’" + y.year.slice(2, 4) + "/" + y.year.slice(5) : y.year, k => (y.s || {})[k]]));
    const rows = all.map(k => { const v = cols.map(c => c[1](k)), nums = v.filter(z => typeof z === "number"), low = LOW[k] || (k === "INT" && thrown), best = nums.length > 1 ? (low ? Math.min(...nums) : Math.max(...nums)) : null; return h("tr", null, el("th", null, LAB[k] || (now[k] && now[k].label) || k), ...v.map((z, i) => h("td", (i === 0 ? "is-now" : "") + (z === best && k !== "GP" ? " is-best" : ""), z === undefined || z === null ? el("em", "yr__no", "·") : el("span", null, PL.n(z))))); });
    rows.forEach(r => { r.firstChild.scope = "row"; });
    return h("section", null, hd("Year by year"), pan("yr", h("table", null, h("thead", null, h("tr", null, h("th", null, el("span", "sr", "Number")), ...cols.map((c, i) => { const th = el("th", i === 0 ? "is-now" : "", c[0]); th.scope = "col"; return th; }))), h("tbody", null, ...rows))));
  }

  /* ---------- every jersey he has worn, first one first ---------- */
  function path(d){
    const cl = (d.clubs || []).slice().reverse(), p = d.p; if (cl.length < 2) return null;
    /* the NBA list ends a stay with the summer he left (2019) or with the season he was traded in (2024): only its first season is sure */
    const span = c => c.to === null || c.to === undefined ? "Since " + PL.year(c.from, g) : c.to === c.from ? PL.year(c.from, g) : g === "nba" ? "From " + PL.year(c.from, g) : c.from + " to " + c.to;
    const one = (c, i) => { const now = c.to === null || c.to === undefined, a = h("a", "cr" + (now ? " is-now" : ""), h("span", "cr__j", ART.jersey(c.t, now ? p.num || "" : "", g)), el("b", null, c.as ? c.as.split(" ").pop() : nick(c.t)), el("small", null, span(c))); a.href = PL.teamUrl(c.t, g); AR.dye(a, c.t, g); AR.spoken(a, (c.as || city(c.t) + " " + nick(c.t)) + ", " + span(c)); return i ? [ico("next", "cr__x"), a] : [a]; };
    return h("section", null, hd("The jerseys", el("span", "pl-note", cl.length + " stops")), pan("crs" + (cl.length > 3 ? " is-many" : ""), h("div", "rail cr__r", ...cl.flatMap(one))));
  }

  /* ---------- the trophy shelf ---------- */
  const PRIZE = n => /finals mvp|super bowl mvp/i.test(n) ? STK.trophy() : /^mvp$|most valuable/i.test(n) ? STK.crown() : /rookie/i.test(n) ? STK.place(1) : /all-|team/i.test(n) ? STK.shield() : STK.trophy();
  function shelf(d){
    const x = d.honors || []; if (!x.length) return null; const yr = a => { const y = (a || []).slice().sort(); return y.length > 3 ? y.slice(-3).reverse().join(", ") + " and more" : y.reverse().join(", "); };
    const item = o => h("li", "tp", h("span", "tp__a", PRIZE(o.name), o.n > 1 ? el("b", "tp__n", "x" + o.n) : null), el("b", "tp__t", o.name.replace(/-/g, " ")), el("small", null, yr(o.years))), big = x.slice(0, 6), more = x.slice(6), ul = h("ul", "tps", ...big.map(item)), all = more.length ? btn("Show all " + x.length, "btn btn--ghost btn--wide", () => { ul.append(...more.map(item)); all.remove(); }) : null;
    return h("section", null, hd("Trophy shelf"), pan("", ul, all));
  }

  /* ---------- who is better? The men closest to him, and a tap on one of them settles it ---------- */
  function like(d){
    const s = el("section", "lk"), p = d.p; s.hidden = true;
    PL.men(g).then(men => {
      if (!best3(d).length){      /* nothing to compare: then the names around him, so nobody ends on an empty page */
        const pal = men.filter(x => x.id !== String(p.id) && (p.t ? x.t === p.t : x.pos === p.pos && x.t) && x.v1).slice(0, 12); if (!pal.length) return; const H = hd(p.t ? "Who he plays with" : "Same job, with a team", PL.link(p.t ? "All " + nick(p.t) : "All players", null, p.t ? PL.teamUrl(p.t, g) : "/players?league=" + g)), R = h("div", "rail pcs", ...pal.map(x => PL.card(x))); s.append(H, R); s.hidden = false; PL.arrows(H, R); return;
      }
      const him = men.find(x => x.id === String(p.id)), f = him ? him.fame : p.fame || 0, c = men.filter(x => x.id !== String(p.id) && x.pos === p.pos && x.v1).sort((a, b) => Math.abs(a.fame - f) - Math.abs(b.fame - f) || a.i - b.i).slice(0, 12); if (!c.length || !best3(d).length) return; const H = hd("Him or him?", btn("Somebody else", "", () => versus(d))), R = h("div", "rail pcs", ...c.map(x => { const a = PL.card(x); a.href = PL.url({id:p.id, g}) + "&vs=" + x.id; a.append(el("span", "lk__v", "vs")); AR.spoken(a, p.name + " or " + x.name + "? Compare them"); a.addEventListener("click", e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); AR.buzz(12); versus(d, x); }); return a; })); s.append(H, R); s.hidden = false; PL.arrows(H, R); }).catch(() => {}); return s;
  }

  /* ---------- the face off: two jerseys, bars that push against each other ---------- */
  async function versus(d, with_){
    const p = d.p, body = el("div", "vs"), top = h("div", "vs__top kart", el("i", "vs__glow")); AR.dye(top, p.t, g, undefined); const S = AR.sheet("Who is better?", top, body); S.onclose = () => { S.onclose = null; const u = new URL(location.href); u.searchParams.delete("vs"); history.replaceState(null, "", u.pathname + u.search); };
    const mate = (q, side, won) => h("span", "vs__m vs__m--" + side + (won ? " is-won" : ""), won ? h("i", "vs__c", STK.crown()) : null, q ? ART.jersey(q.t, q.num, g, PL.back(q.last)) : h("span", "vs__q", ART.jersey("", "", g)), el("b", null, q ? q.last : "Pick one"));
    const pick = async () => {
      const f = AR.field("Who is he up against?", {type:"search", placeholder:"Name or team", autocomplete:"off", autocapitalize:"off", spellcheck:"false", id:"vs-q"}), res = el("div", "vs__r"); let men = []; top.replaceChildren(el("i", "vs__glow"), mate(p, "a"), el("em", "vs__x", "vs"), mate(null, "b")); body.replaceChildren(f.f, res); res.append(...Array.from({length:4}, () => el("i", "skel vs__sk")));
      try { men = await PL.men(g); } catch (e) { res.replaceChildren(el("p", "sub", PL.say(e))); return; }
      const near = () => men.filter(x => x.id !== String(p.id) && x.pos === p.pos).sort((a, b) => Math.abs(a.fame - (p.fame || 0)) - Math.abs(b.fame - (p.fame || 0))).slice(0, 8);
      PL.index(g, men); const draw = () => { const w = f.i.value.trim(), a = w ? PL.find(w, [g]) : near(), hit = (a.length ? a : PL.near(w, [g])).filter(x => x.id !== String(p.id)).slice(0, 12); res.replaceChildren(...(hit.length ? hit.map(x => { const b = btn("", "vs__p", () => fight(x)); b.append(ART.jersey(x.t, x.num, g), h("span", null, el("b", null, x.name), el("small", null, [x.pos, nick(x.t)].join(", "))), el("span", "n", x.v1 ? PL.n(x.v1) : "")); AR.dye(b, x.t, g); return b; }) : [el("p", "sub", "Nobody by that name.")])); };
      f.i.addEventListener("input", draw); f.i.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); const b = res.querySelector("button"); if (b) b.click(); } }); draw(); if (matchMedia("(min-width:700px)").matches) f.i.focus();
    };
    const fight = async q => {
      top.replaceChildren(el("i", "vs__glow"), mate(p, "a"), el("em", "vs__x", "vs"), mate(q, "b")); top.style.setProperty("--d1", ART.team(q.t, g).c1); body.replaceChildren(...Array.from({length:5}, () => el("i", "skel vs__sk")));
      try {
        const o = await AR.api("player", {league:g, id:q.id}, 120e3), a = {}, b = {}; (d.season || []).forEach(s => { a[s.k] = s; }); (o.season || []).forEach(s => { b[s.k] = s; }); const keys = (d.season || []).map(s => s.k).filter(k => b[k] && typeof b[k].v === "number" && typeof a[k].v === "number" && !/^(GP|MIN|FGA|ATT|CAR|TGT)$/.test(k));      /* how much he plays does not make him better */
        let A = 0, B = 0;
        const rows = keys.map((k, i) => { const x = a[k].v, y = b[k].v, low = LOW[k] || (k === "INT" && p.pos === "QB"), win = x === y ? 0 : (x > y) !== !!low ? 1 : 2, sum = Math.max(1e-9, Math.abs(x) + Math.abs(y)); if (win === 1) A++; if (win === 2) B++; const r = h("li", "vr" + (win === 1 ? " is-a" : win === 2 ? " is-b" : ""), h("span", "vr__v", el("b", null, PL.n(x)), el("small", null, a[k].label), el("b", null, PL.n(y))), h("span", "vr__b", h("i", "vr__l", el("i")), h("i", "vr__r", el("i")))), f = [Math.max(0, x) / sum, Math.max(0, y) / sum]; r.querySelectorAll(".vr__b>i>i").forEach((n, j) => { n.style.width = Math.max(3, f[j] * 100) + "%"; n.style.animationDelay = i * 45 + "ms"; }); r.setAttribute("aria-label", a[k].label + ": " + p.last + " " + x + ", " + q.last + " " + y); return r; });
        AR.dye(body, p.t, g); body.style.setProperty("--g1", ART.team(q.t, g).g);
        const k0 = keys[0], tie = A === B && k0 && a[k0].v !== b[k0].v ? (a[k0].v > b[k0].v ? 1 : -1) : 0, up = Math.sign(A - B) || tie, head = tie ? "Tied " + A + " to " + B + ", but " + (tie > 0 ? p.last : q.last) + " has more " + a[k0].label.toLowerCase() : A === B ? "Dead even" : (A > B ? p.last : q.last) + " wins " + Math.max(A, B) + " to " + Math.min(A, B), url = location.origin + "/player?id=" + encodeURIComponent(p.id) + "&league=" + g + "&vs=" + encodeURIComponent(q.id), his = PL.link("See " + q.last, "btn btn--ghost", PL.url(q));
        const list = keys.map(k => ({w:a[k].label, x:a[k].v, y:b[k].v, low:LOW[k] || (k === "INT" && p.pos === "QB")})); if (keys.length) top.replaceChildren(el("i", "vs__glow"), mate(p, "a", up > 0), el("em", "vs__x", A + ":" + B), mate(q, "b", up < 0)); if (AR.open()) history.replaceState(null, "", url.replace(location.origin, ""));
        body.replaceChildren(...(keys.length ? [el("p", "vs__w", head), h("ul", "vrs", ...rows)] : [el("p", "sub", best3(o).length ? "They do different jobs, so there is nothing to compare." : q.last + " has no numbers yet. No contest.")]), h("div", "vs__go", keys.length ? sendBtn("Send the picture", () => settle(p, q, list, A, B, up), p.name + " or " + q.name + "? " + head + ".", url, "A picture with both jerseys and who wins every number") : null, btn("Somebody else", "btn", pick), his));
      } catch (e) { body.replaceChildren(el("p", "sub", PL.say(e)), h("div", "vs__go", btn("Try again", "btn is-go", () => fight(q)), btn("Somebody else", "btn btn--ghost", pick))); }
    };
    if (with_) fight(with_); else pick();
  }

  /* ---------- how big is he? Him on the wall next to somebody else, true to scale, a line for every foot ---------- */
  const AVG = {id:"avg", ht:69, wt:199, t:"", num:"", pos:""}, long_ = n => n < 12 ? AR.plural(n, "inch", "inches").replace(/inchs$/, "inches") : Math.floor(n / 12) + (n < 24 ? " foot" : " feet") + (n % 12 ? " " + n % 12 : "");      /* the average man in America: 5 foot 9, 199 pounds (CDC) */
  function how(d){
    const p = d.p; if (!p.ht || !p.wt) return null; const last = p.last || p.name, wall = h("div", "hb__w"), say_ = el("p", "hb__s"), chips = h("div", "hb__c"), foot = h("div", "hb__f"), n = h("section", "hb", hd("How big is he?"), h("div", "pan", wall, say_, chips, foot)); n.id = "size"; wall.setAttribute("role", "img"); say_.setAttribute("role", "status"); chips.setAttribute("role", "group"); chips.setAttribute("aria-label", "Next to who?");
    let who = null, key = "avg", stars = null; const url = () => location.origin + "/player?id=" + encodeURIComponent(p.id) + "&league=" + g + "&big=" + key;
    const pool = () => stars = stars || AR.api("pool", {league:g}, 6e5).then(r => r.rows.filter(x => x.ht && x.wt && String(x.id) !== String(p.id)).sort((a, b) => b.ht - a.ht || b.fame - a.fame)).catch(e => { stars = null; throw e; });
    const CH = [["avg", "Average guy", async () => ({p:AVG, lg:"man", name:"Average guy", say:"the average guy"})], ["tall", "Tallest star", async () => (await pool())[0]], ["small", "Smallest star", async () => (await pool()).slice(-1)[0]], ["", "Somebody else", null]];
    const man = x => x.p ? x : {p:x, lg:g, name:x.last || x.name, say:x.name};
    const words = () => { const a = FIG.inches(p.ht), b = FIG.inches(who.p.ht), z = a - b, by = Math.abs(z), A = p.name; return z ? [A + " is " + long_(by) + (z > 0 ? " taller" : " shorter") + " than " + who.say + ".", z > 0 ? by > 17 ? "Bring a ladder." : by > 11 ? "He changes light bulbs without a chair." : by > 5 ? "Do not sit behind him at the movies." : "Shoes included, probably." : by > 11 ? "He still wants the ball." : by > 5 ? "Try to catch him, though." : "Do not tell him."] : [A + " and " + who.say + " are the same height.", "Somebody check the shoes."]; };
    const draw = () => { if (!who || !wall.clientWidth) return; const H = 350, k = wall.clientHeight / H, W = Math.max(300, wall.clientWidth / k); wall.innerHTML = FIG.wall([{p, lg:g, name:last}, who], {w:Math.round(W), h:H, pad:Math.max(40, (W - 460) / 2)}); const w = words(); wall.setAttribute("aria-label", w[0]); say_.replaceChildren(el("b", null, w[0]), " " + w[1]); foot.replaceChildren(sendBtn("Send it", () => bigPic(d, who, w), w[0] + " " + w[1], url(), w[0])); [...chips.children].forEach((b, i) => b.setAttribute("aria-pressed", String(CH[i][0] === key || (!CH[i][0] && /^\d+$/.test(key))))); };
    const put = async (k, get) => { const old = key; key = k; try { await figs(); who = man(await get()); draw(); wall.classList.remove("is-new"); wall.getBoundingClientRect(); wall.classList.add("is-new"); } catch (e) { key = old; AR.toast(PL.say(e), true); } };
    const other = x => put(String(x.id), async () => { const o = await AR.api("player", {league:g, id:x.id}, 6e5); if (!o.p.ht) throw new Error("Nobody ever measured him."); return o.p; });
    chips.append(...CH.map(([k, w, get]) => { const b = btn(w, "hb__b", () => { AR.buzz(10); if (get) put(k, get); else ask(); }); b.setAttribute("aria-pressed", String(k === key)); return b; }));
    /* anybody by name */
    const ask = async () => {
      const f = AR.field("Next to who?", {type:"search", placeholder:"Name or team", autocomplete:"off", autocapitalize:"off", spellcheck:"false", id:"hb-q"}), res = el("div", "vs__r"); AR.sheet("How big is he?", f.f, res); let men = []; try { men = await PL.men(g); } catch (e) { res.replaceChildren(el("p", "sub", PL.say(e))); return; } PL.index(g, men);
      const list = () => { const w = f.i.value.trim(), a = (w ? PL.find(w, [g]) : men.slice(0, 12)).concat(), hit = (a.length ? a : PL.near(w, [g])).filter(x => x.id !== String(p.id)).slice(0, 12); res.replaceChildren(...(hit.length ? hit.map(x => { const b = btn("", "vs__p", () => { AR.shut(); other(x); }); b.append(ART.jersey(x.t, x.num, g), h("span", null, el("b", null, x.name), el("small", null, [x.pos, nick(x.t)].join(", ")))); AR.dye(b, x.t, g); return b; }) : [el("p", "sub", "Nobody by that name.")])); };
      f.i.addEventListener("input", list); f.i.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); const b = res.querySelector("button"); if (b) b.click(); } }); list(); if (matchMedia("(min-width:700px)").matches) f.i.focus();
    };
    /* the wall is drawn when somebody comes near it. A link from the chat says next to who, and goes there */
    const from = EX.q.get("big") || "", first = () => figs().then(() => { const c = CH.find(x => x[0] && x[0] === from); if (/^\d+$/.test(from)) return other({id:from}).then(() => who || put("avg", CH[0][2])); return put((c || CH[0])[0], (c || CH[0])[2]); }).catch(() => n.remove());
    if (from) { first(); setTimeout(() => n.isConnected && n.scrollIntoView({block:"start"}), 60); } else if (window.IntersectionObserver) new IntersectionObserver((x, o) => { if (x.some(e => e.isIntersecting)){ o.disconnect(); first(); } }, {rootMargin:"500px"}).observe(wall); else first();
    let rz = 0, wide = innerWidth; addEventListener("resize", () => { if (innerWidth === wide) return; wide = innerWidth; clearTimeout(rz); rz = setTimeout(draw, 160); }); return n;
  }
  /* the same wall as a picture for the chat */
  async function bigPic(d, who, w){
    const W = 1080, H = 1350, cv = el("canvas"), x = cv.getContext("2d"), p = d.p; cv.width = W; cv.height = H; await fonts(); const im = await FIG.image(FIG.wall([{p, lg:g, name:p.last || p.name}, who], {w:382, h:350}), W);
    x.fillStyle = "#0B1450"; x.fillRect(0, 0, W, H); const top = x.createLinearGradient(0, 0, 0, 330); top.addColorStop(0, "#4C67F8"); top.addColorStop(1, "#2338C8"); x.fillStyle = top; x.fillRect(0, 0, W, 300); x.drawImage(im, 0, 250, W, 990); x.textAlign = "center"; x.fillStyle = "#fff"; x.shadowColor = "rgba(3,6,34,.5)"; x.shadowBlur = 22; x.shadowOffsetY = 8; const t = "HOW BIG IS HE?", s = fit(x, t, "italic 900 $ Saira", 140, 960); x.fillText(t, W / 2, 60 + s * .74); x.shadowColor = "transparent"; x.fillStyle = "#EAF0FF"; fit(x, w[0], "600 $ Sora", 40, 980); x.fillText(w[0], W / 2, 60 + s * .74 + 70);
    x.fillStyle = "#0B1450"; x.fillRect(0, 1232, W, H - 1232); x.textAlign = "left"; x.fillStyle = "#C9D5FF"; x.font = "600 34px Sora"; x.fillText("joinexile.com", 60, 1300); x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "italic 900 58px Saira"; x.fillText("EXILE.", W - 58, 1304); return file(cv, "exile-how-big-is-" + PL.plain(p.last || p.name).replace(/ /g, "-"));
  }

  /* ---------- the picture that settles it: two jerseys on their own colors, the score, every number with the winner lit ---------- */
  async function settle(p, q, list, A, B, up){
    const W = 1080, H = 1350, cv = el("canvas"), x = cv.getContext("2d"), c = ART.team(p.t || "", g), o = ART.team(q.t || "", g), rows = list.slice(0, 10), u = rows.length > 7 ? 84 : 0, z = 500 - u;      /* many numbers: all of it moves up by u, so the rows add up to the score */ cv.width = W; cv.height = H; await fonts();
    const half = (m, side) => { x.save(); x.beginPath(); if (side) x.moveTo(610, 0), x.lineTo(W, 0), x.lineTo(W, 760), x.lineTo(470, 760); else x.moveTo(0, 0), x.lineTo(610, 0), x.lineTo(470, 760), x.lineTo(0, 760); x.clip(); x.fillStyle = m.c1; x.fillRect(0, 0, W, 760); const X = side ? 810 : 270, l = x.createRadialGradient(X, 330, 20, X, 330, 420); l.addColorStop(0, m.g + "CC"); l.addColorStop(1, m.g + "00"); x.fillStyle = l; x.fillRect(0, 0, W, 760); x.restore(); };
    x.fillStyle = "#0A1249"; x.fillRect(0, 0, W, H); half(c, 0); half(o, 1); x.strokeStyle = "#fff"; x.lineWidth = 9; x.beginPath(); x.moveTo(612, -10); x.lineTo(470, 764); x.stroke(); const dark = x.createLinearGradient(0, 430 - u, 0, 762 - u); dark.addColorStop(0, "rgba(10,18,73,0)"); dark.addColorStop(1, "#0A1249"); x.fillStyle = dark; x.fillRect(0, 430 - u, W, 340 + u);
    const pics = await Promise.all([p, q].map(m => STK.image(PL.whole(ART.jersey(m.t || "", m.num || "", g, PL.back(m.last))), 600))); pics.forEach((im, i) => { x.save(); x.shadowColor = "rgba(3,6,34,.6)"; x.shadowBlur = 40; x.shadowOffsetY = 24; x.drawImage(im, (i ? 810 : 270) - z / 2, 96, z, z * 178 / 200); x.restore(); });
    if (up){ const k = await STK.image(STK.crown(), 200), X = up > 0 ? 270 : 810; x.drawImage(k, X - 76, 22, 152, 152 * (k.height / k.width || 1)); }
    x.textAlign = "center"; x.fillStyle = "#fff"; [p, q].forEach((m, i) => { const n = m.last.toUpperCase(); fit(x, n, "italic 900 $ Saira", 74, 420); x.fillText(n, i ? 812 : 262, 636 - u); }); x.font = "800 210px 'Saira Condensed'"; x.shadowColor = "rgba(3,6,34,.8)"; x.shadowBlur = 30; const lead = up >= 0 ? "#fff" : "#8FA2F5", tail = up <= 0 ? "#fff" : "#8FA2F5"; x.fillStyle = lead; x.fillText(String(A), 420, 830 - u); x.fillStyle = tail; x.fillText(String(B), 660, 830 - u); x.shadowBlur = 0; x.fillStyle = "#fff"; x.font = "italic 900 60px Saira"; x.fillText("TO", 540, 796 - u);
    const h0 = Math.min(58, (380 + u) / rows.length); rows.forEach((r, i) => { const y = 902 - u + i * h0, w = r.x === r.y ? 0 : (r.x > r.y) !== !!r.low ? 1 : 2; x.fillStyle = i % 2 ? "rgba(255,255,255,0)" : "rgba(255,255,255,.07)"; box_(x, 60, y - h0 * .72, W - 120, h0 - 4, 14); x.fill(); x.font = "600 " + Math.round(h0 * .54) + "px Sora"; x.fillStyle = "#D3DCFF"; x.textAlign = "center"; x.fillText(r.w, 540, y); x.font = "800 " + Math.round(h0 * .84) + "px 'Saira Condensed'"; x.textAlign = "left"; x.fillStyle = w === 1 ? "#fff" : "#7F92EA"; x.fillText(PL.n(r.x), 92, y + 4); x.textAlign = "right"; x.fillStyle = w === 2 ? "#fff" : "#7F92EA"; x.fillText(PL.n(r.y), W - 92, y + 4); });
    x.textAlign = "left"; x.fillStyle = "#C9D5FF"; x.font = "600 32px Sora"; x.fillText("joinexile.com", 82, 1300); x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "italic 900 54px Saira"; x.fillText("EXILE.", W - 82, 1302); return file(cv, "exile-" + PL.plain(p.last + " or " + q.last).replace(/ /g, "-"));
  }
  const fonts = () => Promise.all(["italic 900 100px Saira", "800 100px 'Saira Condensed'", "600 40px Sora"].map(f => document.fonts.load(f))), box_ = (x, X, Y, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, h, r); else x.rect(X, Y, w, h); }, fit = (x, t, face, max, width) => { let s = max; for (; s > 14; s -= s > 60 ? 4 : 1){ x.font = face.replace("$", s + "px"); if (x.measureText(t).width <= width) break; } return s; };
  const file = (cv, name) => new Promise((ok, no) => cv.toBlob(b => b ? ok(new File([b], name + ".png", {type:"image/png"})) : no(new Error("no picture")), "image/png"));

  /* ---------- a card to send: he himself on his stand (his jersey when figure.js does not come), his name and three numbers in his team's colors ---------- */
  async function picture(d){
    const W = 1080, H = 1350, p = d.p, c = ART.team(p.t || "", g), cv = el("canvas"), x = cv.getContext("2d"); cv.width = W; cv.height = H; await fonts();
    const mix = (a, b, k) => { const q = z => [1, 3, 5].map(i => parseInt(z.slice(i, i + 2), 16)), A = q(a), B = q(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
    const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, mix(c.c1, "#FFFFFF", .1)); bg.addColorStop(.42, c.c1); bg.addColorStop(.8, mix(c.c1, "#060B34", .74)); bg.addColorStop(1, "#060B34"); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.save(); x.translate(W / 2, 480); x.fillStyle = "rgba(255,255,255,.09)"; for (let i = 0; i < 24; i++){ x.rotate(Math.PI / 12); x.beginPath(); x.moveTo(0, 0); x.lineTo(-90, -1500); x.lineTo(90, -1500); x.fill(); } x.restore();
    const lamp = x.createRadialGradient(W / 2, 440, 30, W / 2, 440, 560); lamp.addColorStop(0, mix(c.g, "#FFFFFF", .5) + "E0"); lamp.addColorStop(.5, c.g + "55"); lamp.addColorStop(1, c.g + "00"); x.fillStyle = lamp; x.fillRect(0, 0, W, 1100);
    x.textAlign = "center"; x.fillStyle = "rgba(255,255,255,.2)"; fit(x, c.k || "EXILE", "italic 900 $ Saira", 560, 1040); x.fillText(c.k || "EXILE", W / 2, 520);
    const man = await figs().then(() => FIG.html(p, {lg:g, stand:1, name:tallOf(p)})).catch(() => ""), [u, v, mid] = man ? man.match(/data-u="([\d.]+) ([\d.]+) ([\d.]+)"/).slice(1).map(Number) : [200, 178, 100], k = man ? Math.min(794 / Math.max(v, 268), 960 / u) : 4.3, im = await (man ? FIG.image(man, Math.round(u * k)) : STK.image(PL.whole(ART.jersey(p.t || "", p.num || "", g)), 900));
    x.save(); x.shadowColor = "rgba(3,6,34,.6)"; x.shadowBlur = 50; x.shadowOffsetY = 30; x.drawImage(im, W / 2 - mid * k, man ? 868 - v * k : 84, u * k, v * k); x.restore();
    const dark = x.createLinearGradient(0, man ? 760 : 650, 0, man ? 960 : 900); dark.addColorStop(0, "rgba(6,11,52,0)"); dark.addColorStop(1, "rgba(6,11,52,.94)"); x.fillStyle = dark; x.fillRect(0, 650, W, H - 650);
    x.textAlign = "left"; x.fillStyle = "#fff"; x.font = "600 48px Sora"; x.fillText(p.first || "", 82, 842); const nm = (p.last || p.name).toUpperCase(), s = fit(x, nm, "italic 900 $ Saira", 190, 916); x.fillText(nm, 78, 852 + s * .8);
    const three = best3(d), y = 1066; three.forEach((t, i) => { const w = 294, X = 82 + i * (w + 17); box_(x, X, y, w, 158, 30); x.fillStyle = "rgba(255,255,255,.12)"; x.fill(); x.strokeStyle = t.rank === 1 ? "#FFD25E" : "rgba(255,255,255,.4)"; x.lineWidth = 3; x.stroke(); x.textAlign = "center"; x.fillStyle = t.rank === 1 ? "#FFD25E" : "#fff"; fit(x, PL.n(t.v), "800 $ 'Saira Condensed'", 96, w - 30); x.fillText(PL.n(t.v), X + w / 2, y + 92); x.fillStyle = "#DCE4FF"; fit(x, t.label, "600 $ Sora", 28, w - 24); x.fillText(t.label, X + w / 2, y + 134); });
    x.textAlign = "left"; x.fillStyle = "#C9D5FF"; x.font = "600 32px Sora"; x.fillText([p.pos, (c.city + " " + c.nick).trim()].filter(Boolean).join(", "), 82, 1290); x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "italic 900 54px Saira"; x.fillText("EXILE.", W - 82, 1292);
    box_(x, 28, 28, W - 56, H - 56, 54); x.strokeStyle = "rgba(255,255,255,.75)"; x.lineWidth = 6; x.stroke(); box_(x, 42, 42, W - 84, H - 84, 44); x.strokeStyle = "rgba(255,255,255,.25)"; x.lineWidth = 2; x.stroke();
    return file(cv, "exile-" + PL.plain(p.name).replace(/ /g, "-"));
  }
  const best3 = d => (d.season || []).filter(z => typeof z.v === "number" && !/^(GP|CMP%|TO)$/.test(z.k) && !(z.k === "INT" && d.p.pos === "QB")).slice(0, 3);
  /* a picture is drawn ahead of time, so the phone's share sheet opens on the tap itself. Where a phone can not send files, it is shown and can be saved */
  const canSend = f => { try { return !!(navigator.canShare && navigator.canShare({files:[f]})); } catch (_) { return false; } };
  const send = async (f, text, url) => { try { if (f && canSend(f)){ await navigator.share({files:[f], text:text + "\n" + url}); return; } } catch (e) { if (e && e.name === "AbortError") return; } EX.share({text, url}); };
  function sendBtn(label, make, text, url, alt){ let f = null; const job = make().then(x => { f = x; }).catch(() => {}); return btnIco("send", label, "btn is-go btn--loud", async () => { if (f && canSend(f)) return send(f, text, url); await job; show_("Settle it", () => f ? Promise.resolve(f) : Promise.reject(new Error("no picture")), text, url, alt); }); }
  async function show_(title, make, text, url, alt){
    const img = el("div", "shc skel"), acts = el("div", "vs__go"); AR.sheet(title, img, acts);
    try {
      const f = await make(), src = URL.createObjectURL(f), pic = el("img"); pic.src = src; pic.alt = alt; img.classList.remove("skel"); img.replaceChildren(pic);
      const save = PL.link("", "btn", src); save.download = f.name; save.append(ico("out"), "Save"); acts.replaceChildren(btnIco("send", "Send it", "btn is-go", () => send(f, text, url)), save);
    } catch (_) { img.remove(); acts.replaceChildren(btnIco("send", "Send the link", "btn is-go", () => EX.share({text, url}))); }
  }
  function share(d){
    const p = d.p, url = location.origin + "/player?id=" + encodeURIComponent(p.id) + "&league=" + g, words = best3(d).map(s => PL.n(s.v) + " " + PL.unit(s.k, s.v)).join(", ");
    show_("Send his card", () => picture(d), p.name + (words ? ": " + words + "." : "."), url, "A card with " + p.name + " and three numbers");
  }

  /* ---------- putting it together ---------- */
  const back = () => [PL.link("All players", "btn is-go", "/players?league=" + g)];
  /* His last game, drawn (film.js): where he caught it, ran it or shot it. It goes under the poster when it is there. No answer, or nothing of his in it: no trace of it */
  const reel = () => Promise.all(["link", "script"].map(t => new Promise((ok, no) => { if (window.FILM) return ok(); const n = el(t); n.onload = ok; n.onerror = no; if (t === "link"){ n.rel = "stylesheet"; n.href = "/film.css"; } else n.src = "/film.js"; document.head.append(n); })));
  async function film(d){
    const x = (d.last || [])[0], under = box.firstElementChild; if (!x || !/^\d+$/.test(x.id || "") || !under) return;
    try {
      const [f] = await Promise.all([AR.api("film", {league:g, id:x.id}, 6e5), reel()]); if (under.parentNode !== box) return; const r = /^([WLT]) (\d+)-(\d+)/.exec(x.res || ""), hold = el("div"), n = h("section", "lastg", h("div", "fr__h", el("h2", "", "His last game"), el("p", "", (x.day ? dF.format(day(x.day)) + " " : "") + (/^@/.test(x.opp || "") ? "at the " : "against the ") + nick(String(x.opp || "").replace("@", "")) + (r ? ", " + {W:"won", L:"lost", T:"tied"}[r[1]] + " " + r[2] + " to " + r[3] : "") + ".")), hold), up = under.getBoundingClientRect().bottom < 0 && !CSS.supports("overflow-anchor", "auto"), tall = document.documentElement.scrollHeight; under.after(n);
      if (!FILM.room(hold, f, {who:id, only:true, wide:true})) n.remove(); else { n.append(PL.link("The whole game, drawn", "btn btn--ghost btn--wide", "/game?id=" + x.id + "&league=" + g + "#film")); if (up) scrollBy(0, document.documentElement.scrollHeight - tall); }
    } catch (_) {}
  }
  function show(d){
    const p = d.p; document.title = p.name + (p.t ? ", " + nick(p.t) : "") + " | Exile";
    if (p.v1 >= {"PASS YDS":150, "RUSH YDS":100, "REC YDS":100, TKL:30, SACK:2, INT:2, FG:5, PUNTS:15, PTS:3, REB:3, AST:3, BLK:1}[p.k1] && p.id !== "4567123") document.head.append(Object.assign(document.createElement("link"), {rel:"canonical", href:"https://www.joinexile.com/" + g + "/" + p.name.normalize("NFD").replace(/[\u0300-\u036f'’.]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}));      /* his page for search engines (api/page.js, who has one: tests/pages/gen.mjs). 4567123: the second Byron Young */
    const at = (n, k) => { if (n) n.classList.add("o-" + k); return n; }, left = [at(season(d), 1), at(years(d), 4)].filter(Boolean), right = [at(path(d), 2), at(shelf(d), 3)].filter(Boolean);
    AR.dye(box, p.t, g); box.replaceChildren(...[poster(d), how(d), h("div", "pcols" + (left.length && right.length ? "" : " is-one"), left.length ? h("div", "pcol", ...left) : null, right.length ? h("div", "pcol", ...right) : null), like(d), h("p", "foot2", "Numbers can lag a few minutes. Exile is free and not part of the " + LG + ".")]);
    film(d); const vs = EX.q.get("vs"); if (vs && /^\d+$/.test(vs) && vs !== String(p.id)) PL.men(g).then(m => { const q = m.find(x => x.id === vs); if (q) versus(d, q); }).catch(() => {});
  }
  async function load(){
    if (!/^\d{1,12}$/.test(id)){ box.replaceChildren(PL.oops("Who?", "This link has no player in it. Pick one from the wall.", ...back())); return; }
    try { const d = await AR.api("player", {league:g, id}, 60e3); if (!d || !d.p || !d.p.name) throw new Error("Nothing here."); show(d); }
    catch (e) {
      if (!PL.gone(e)){ box.replaceChildren(PL.oops("Fumble", PL.say(e), btn("Try again", "btn is-go", load), PL.link("All players", "btn btn--ghost", "/players?league=" + g))); return; }
      const o = g === "nfl" ? "nba" : "nfl"; let there = null; try { there = (await PL.men(o)).find(x => x.id === id); } catch (_) {}      /* a link with the wrong league, or none */
      if (there){ location.replace(PL.url(there)); return; } box.replaceChildren(PL.oops("Not on a roster", "He retired, or he is not in the " + LG + " right now. Plenty of others are.", ...back()));
    }
  }
  load();
})();
