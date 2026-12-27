/* One player: his poster (tap the jersey and he turns around), his numbers and where they rank, his last ten games against today's line,
   the books side by side, the next game, his seasons, every jersey he has worn, his trophies, and a face off with anybody else.
   Everything comes from one call (sports, a=player). The defense he meets next and the men like him come later and are not missed when they fail.
   Needs players.js for the small cards (window.PL). */
(function(){
  "use strict";
  const {h, btn, ico, btnIco} = AR, {el, $} = EX, box = $("pp"), id = (EX.q.get("id") || "").trim(), g = AR.league(), LG = PL.LG[g];
  const BOOK = {dk:"DraftKings", fd:"FanDuel", mgm:"BetMGM", czr:"Caesars", fan:"Fanatics", br:"BetRivers"};
  const LOW = {TO:1, FUM:1}, num = v => typeof v === "number" ? v : Number(String(v === undefined || v === null ? "" : v).replace(/,/g, "")), day = d => new Date(d + "T12:00:00"), dF = new Intl.DateTimeFormat("en-US", {month:"short", day:"numeric"}), wF = new Intl.DateTimeFormat("en-US", {weekday:"short"});
  const where = o => /^@/.test(o || "") ? ["at", o.slice(1)] : ["vs", o || ""], nick = t => ART.team(t, g).nick || t, city = t => { const c = ART.team(t, g); return c.city || t; };
  const LONG = {"PASS YDS":"passing yards", "PASS TD":"touchdown passes", INT:"interceptions", "RUSH YDS":"rushing yards", "RUSH TD":"rushing touchdowns", "REC YDS":"receiving yards", REC:"catches", "REC TD":"touchdown catches", TGT:"targets", CMP:"completions", ATT:"attempts", CAR:"carries", TKL:"tackles", SACK:"sacks", PTS:"points", REB:"rebounds", AST:"assists", "3PM":"threes", STL:"steals", BLK:"blocks", MIN:"minutes", TO:"turnovers", FG:"field goals"};
  const say = k => LONG[k] || PL.unit(k, 2), hd = (t, more) => h("div", "hd", el("h2", null, t), more || null), pan = (cls, ...kids) => h("section", "pan" + (cls ? " " + cls : ""), ...kids);

  /* ---------- the poster ---------- */
  /* his line is closed once the clock passes the start, or once the league says his game is on */
  const begun = (d, l) => Date.parse(l.starts) <= AR.now() || !!(d.next && d.next.state === "in" && String(l.id || "").split(".")[0] === String(d.next.id));
  /* to the slips board: him, and his game (the board can open on a game) */
  const slip = d => { const l = (d.lines || [])[0], id = (d.next && d.next.id) || (l && String(l.id || "").split(".")[0]); return "/slips?player=" + encodeURIComponent(d.p.id) + "&league=" + g + (id ? "&game=" + encodeURIComponent(g + "|" + id) : ""); };
  function poster(d){
    const p = d.p, t = p.t || "", c = ART.team(t, g), has = !!c.k, x = PL.st(p.status), last = p.last || p.name, me = {id:p.id, name:p.name, g};
    const scene = g === "nba" ? ART.court() : ART.field({ends:(c.nick || "Exile").toUpperCase()}), bg = h("div", "pp__bg", scene); bg.setAttribute("aria-hidden", "true"); bg.dataset.t = has ? t : "";
    const front = ART.jersey(t, p.num || "", g), back = ART.jersey(t, p.num || "", g, PL.back(last)), flip = btn("", "pp__flip", () => turn()), inner = h("span", "pp__both", h("span", "pp__side", front), h("span", "pp__side pp__side--b", back)); flip.append(inner); flip.setAttribute("aria-label", "Turn his jersey around");
    let round = false; const word = el("span", null, "Turn around"), turnB = btn("", "pp__turn", () => turn()); turnB.append(ico("swap"), word); turnB.setAttribute("aria-hidden", "true"); turnB.tabIndex = -1;
    const turn = () => { round = !round; flip.classList.toggle("is-back", round); flip.setAttribute("aria-pressed", String(round)); word.textContent = round ? "Front" : "Turn around"; AR.buzz(14); };
    if (matchMedia("(hover:hover) and (pointer:fine)").matches && !AR.CALM.matches) flip.addEventListener("pointermove", e => { const r = flip.getBoundingClientRect(); flip.style.setProperty("--tx", ((e.clientX - r.left) / r.width - .5) * 24 + "deg"); flip.style.setProperty("--ty", (.5 - (e.clientY - r.top) / r.height) * 12 + "deg"); }), flip.addEventListener("pointerleave", () => { flip.style.setProperty("--tx", "0deg"); flip.style.setProperty("--ty", "0deg"); });
    const home = has ? h("a", "pp__team", ART.mark(t, g), h("span", null, el("b", null, c.nick), el("small", null, c.city))) : h("span", "pp__team", h("span", null, el("b", null, "Free agent"), el("small", null, "No team right now"))); if (has) home.href = PL.teamUrl(t, g);
    const star = PL.star("stars", s => String(s.id) === String(p.id) && s.league === g, {id:p.id, league:g, name:p.name}, p.name);
    const name = el("h1", "pp__h1"); name.append(el("span", "pp__first" + (p.first && p.first.length > 9 ? " is-long" : ""), p.first || ""), AR.big("pp__last", last)); name.setAttribute("aria-label", p.name);
    const fact = (v, w) => v || v === 0 ? h("li", null, el("b", null, String(v)), w) : null, yr = p.exp === 1 ? "Rookie" : p.exp ? EX.ord(p.exp) : "";
    const facts = h("ul", "pp__facts", fact(p.num ? "#" + p.num : "", "number"), fact(p.pos, {QB:"quarterback", RB:"running back", WR:"receiver", TE:"tight end", G:g === "nba" ? "guard" : "lineman", F:"forward", C:"center", K:"kicker", P:"punter", S:"safety", CB:"corner", LB:"linebacker"}[p.pos] || "position"), fact(p.ht, "height"), fact(p.wt, "pounds"), fact(p.age, "years old"), fact(yr, yr === "Rookie" ? "first year" : "season"));
    const dr = p.draft, bits = [dr ? ["cup", "Pick " + dr.pick + " in round " + dr.round + ", " + dr.year + (dr.t ? ", " + nick(dr.t) : "")] : p.exp ? ["cup", "Undrafted"] : null, p.college ? ["star", p.college] : null, p.from ? ["home", p.from] : null].filter(Boolean).map(([i, w]) => h("li", null, ico(i), el("span", null, w)));
    const open = (d.lines || []).some(l => !begun(d, l)), link = (cls, i, w, u) => { const a = PL.link("", cls, u); a.append(ico(i), w); return a; }, n0 = d.next, face = cls => btnIco("swap", cls ? "Face off" : "Compare", "btn" + (cls || ""), () => versus(d)), send = btnIco("send", "Share", "btn", () => share(d));      /* no lines for him right now, no slip: then the face off is the big button */
    const game = x => "/game?id=" + encodeURIComponent(x.id) + "&league=" + g, acts = open ? h("div", "pp__acts", link("btn is-go btn--loud pp__slip", "slip", "Put him on a slip", slip(d)), face(), send) : n0 && n0.state === "in" ? h("div", "pp__acts", link("btn is-go btn--loud pp__slip", "tv", "Live now", game(n0)), face(), send) : h("div", "pp__acts", face(" is-go btn--loud pp__slip"), n0 ? link("btn", "tv", "Next game", game(n0)) : has ? link("btn", "users", "His team", PL.teamUrl(t, g)) : link("btn", "users", "Players", "/players?league=" + g), send);
    const n = h("section", "pp" + (has ? "" : " pp--free"), bg, h("div", "pp__bar", home, star), h("div", "pp__in", h("div", "pp__shirt" + (x ? " has-st" : ""), flip, turnB, x ? el("span", "st pp__st" + (x.bad ? " st--bad" : ""), x.words) : null), h("div", "pp__txt", name, facts, bits.length ? h("ul", "pp__bits", ...bits) : null, acts)));
    n.setAttribute("aria-label", p.name); AR.dye(n, t, g); return n;
  }

  /* ---------- the season: every number, and his place in the league when he is in the top 50 ---------- */
  function season(d){
    const list = (d.season || []).filter(s => s.v !== null && s.v !== undefined), gp = (list.find(s => s.k === "GP") || {}).v || 0, line = g === "nfl" && /^(OT|G|C|OL|LS)$/.test(d.p.pos);
    if (!list.some(s => s.k !== "GP")) return pan("quiet", ART.whistle(), h("div", null, el("h2", null, line && gp ? "No stats for linemen" : "No numbers yet"), el("p", "sub", (gp ? "He has played " + AR.plural(gp, "game") + " this season." : "He has not played this season.") + (line && gp ? " He does the dirty work, somebody else gets the yards." : ""))));
    const tile = s => { const top = s.rank && s.rank <= 50, b = el("b", "n", PL.n(s.v)), n = h("li", "ps" + (s.rank === 1 ? " is-first" : top && s.rank <= 10 ? " is-top" : ""), el("span", "ps__k", s.label || s.k), b, top ? el("em", null, s.rank === 1 ? "Best in the " + LG : EX.ord(s.rank) + " in the " + LG) : null); count(b, s.v); return n; };
    return h("section", "sea", hd("This season", gp ? el("span", "pl-note", AR.plural(gp, "game")) : null), h("ul", "pstats", ...list.filter(s => s.k !== "GP").map(tile)));
  }
  /* a number runs up the first time it comes into view */
  const seen = window.IntersectionObserver && !AR.CALM.matches ? new IntersectionObserver(x => x.forEach(e => { if (!e.isIntersecting) return; seen.unobserve(e.target); const v = e.target._v, dec = (String(v).split(".")[1] || "").length; AR.roll(e.target, 0, v, z => PL.n(Number(z.toFixed(dec)))); }), {rootMargin:"0px 0px -30px"}) : null;
  const count = (n, v) => { if (seen && typeof v === "number" && v > 0){ n._v = v; seen.observe(n); } };

  /* ---------- the last ten games as bars, one stat at a time, with today's line drawn through them ---------- */
  function games(d){
    const last = (d.last || []).slice(0, 10), keys = (d.keys || []).filter(k => last.some(x => typeof (x.s || {})[k] === "number")); if (!last.length || !keys.length) return null;
    const lines = {}; (d.lines || []).forEach(l => { if (!lines[l.k]) lines[l.k] = l; }); let k = keys.find(z => lines[z]) || keys[0], at = 0;
    const chart = el("div", "lg__c"), sum = el("p", "lg__sum"), more = el("div", "lg__one"), sw = h("div", "rail pchips lg__sw", ...keys.map(z => PL.chip(PL.unit(z, 2), z === k, () => { k = z; sw.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(keys[i] === k))); AR.buzz(8); draw(); }))); sw.setAttribute("role", "group"); sw.setAttribute("aria-label", "Stat");
    const row = last.slice().reverse(); at = row.length - 1;
    const one = () => { const x = row[at], [w, o] = where(x.opp), won = /^W/.test(x.res || ""), url = "/game?id=" + encodeURIComponent(x.id) + "&league=" + g; more.replaceChildren(h("a", "lg__g", ART.mark(o, g), h("span", null, el("b", null, (won ? "Won " : /^L/.test(x.res) ? "Lost " : "") + String(x.res || "").replace(/^[A-Z] /, "")), el("small", null, (w === "at" ? "at " : "against ") + nick(o) + ", " + dF.format(day(x.day)))), h("span", "lg__v", el("b", null, PL.n(x.s[k])), el("small", null, PL.unit(k, x.s[k]))))); more.firstChild.href = url; [...chart.querySelectorAll("button")].forEach((b, i) => b.setAttribute("aria-pressed", String(i === at))); };
    const draw = () => {
      const l = lines[k], v = row.map(x => num((x.s || {})[k]) || 0), avg = d.avg && d.avg[k], mark = l ? l.line : avg, max = Math.max(...v, (mark || 0) * 1.12, 1), ups = l ? v.filter(z => z > l.line).length : 0;
      chart.replaceChildren(h("div", "lg__p", ...row.map((x, i) => { const up = l && v[i] > l.line, [w, o] = where(x.opp), b = btn("", l ? (up ? "is-hit" : "is-under") : "", () => { at = i; one(); }), bar = el("i"); bar.style.height = Math.max(0, v[i]) / max * 100 + "%"; bar.style.animationDelay = i * 32 + "ms"; b.append(h("span", "lg__b", el("b", null, PL.n(v[i])), bar), h("small", null, h("span", null, w === "at" ? el("i", null, "@") : null, o))); b.setAttribute("aria-label", dF.format(day(x.day)) + (w === "at" ? " at " : " against ") + nick(o) + ": " + PL.n(v[i]) + " " + PL.unit(k, v[i]) + (l ? (up ? ", over" : ", under") : "")); return b; })), mark ? (() => { const m = h("span", "lg__line" + (l ? "" : " is-avg"), h("span", null, el("b", null, PL.n(mark)), l ? "line" : "avg")); m.style.setProperty("--at", mark / max); m.setAttribute("aria-hidden", "true"); return m; })() : null);
      sum.replaceChildren(); if (l) sum.append("Over " + PL.n(l.line) + " in ", el("b", null, ups + " of his last " + v.length), ". ", avg || avg === 0 ? el("span", "nb", "Averages " + PL.n(avg) + ".") : ""); else if (avg || avg === 0) sum.append("Averages ", el("b", null, PL.n(avg)), " " + say(k) + " a game."); one();
    };
    draw(); return h("section", "lgs", hd("Last " + (last.length === 1 ? "game" : last.length + " games")), pan("lg", sw, chart, sum, more));
  }

  /* ---------- today's lines: the number, how often he went over it, and every book ---------- */
  function lines(d){
    const list = (d.lines || []).filter(l => l.line !== null && l.line !== undefined); if (!list.length) return null; const p = d.p;
    const card = l => {
      const last = (d.last || []).map(x => (x.s || {})[l.k]).filter(v => typeof v === "number"), books = Object.keys(l.each || {}).filter(b => l.each[b]).sort((a, b) => (l.best && l.best.over === b ? -1 : 0) - (l.best && l.best.over === a ? -1 : 0)), on = begun(d, l), n5 = Math.min(5, last.length || 5), n10 = l.n || last.length;
      const rate = (w, a, b) => { const m = h("span", "meter" + (a / b >= .6 ? " is-hit" : ""), el("i")); m.style.setProperty("--v", b ? a / b * 100 + "%" : "0%"); return h("li", null, h("span", null, w, el("b", "n", a + " of " + b)), m); };
      const price = (b, i, side) => { const best = l.best && l.best[side] === b; return h("td", best ? "is-best" : "", el("b", null, AR.odds(l.each[b][i])), best ? el("span", "sr", " best") : null); };
      return h("article", "pan ln", h("div", "ln__h", h("div", null, el("h3", null, l.label), el("p", "ln__w", on ? "Started. Lines are closed." : AR.whenZ(l.starts))), h("div", "ln__n", el("b", null, PL.n(l.line)))),
        n10 ? h("ul", "ln__r", rate("Over in the last " + n5, l.hit5 || 0, n5), n10 > 5 ? rate("Over in the last " + n10, l.hit10 || 0, n10) : null) : null,
        books.length ? h("table", "ln__t", h("thead", null, h("tr", null, el("th", null, "Book"), el("th", null, "Line"), el("th", null, "Over"), el("th", null, "Under"))), h("tbody", null, ...books.map(b => h("tr", null, el("th", null, BOOK[b] || b), h("td", null, el("b", "ln__l", PL.n(l.each[b][0]))), price(b, 1, "over"), price(b, 2, "under"))))) : null);
    };
    return h("section", "lns", hd("Today's lines", PL.link("All lines", null, "/lines?league=" + g)), ...list.map(card), books(d));
  }
  const books = d => { const open = d.lines.some(l => !begun(d, l)), a = PL.link("", "btn btn--wide ln__go", slip(d)); a.append(ico("slip"), "Pick over or under"); return h("div", "ln__f", open ? a : null, el("p", null, "Gold is the best place for that side. Free game, no money.")); };

  /* ---------- the next game ---------- */
  function next(d){
    const n = d.next, p = d.p; if (!n) return p.t ? pan("nx nx--no", el("h2", null, "No game coming up"), el("p", "sub", "His season is over, or the schedule is not out.")) : null;
    const on = n.state === "in" || (!n.tbd && Date.parse(n.starts) <= AR.now()), clock = el("b", "nx__c n"), a = h("a", "pan nx", h("div", "nx__v", h("span", "nx__m", ART.mark(p.t, g), el("b", null, p.t)), h("span", "nx__at", on ? h("span", "tag2 tag2--hit", el("i", "livedot"), "Live") : n.tbd ? el("b", "nx__c", "Soon") : clock, el("small", null, on ? "On right now" : n.tbd ? "Time not set yet" : AR.whenZ(n.starts))), h("span", "nx__m", ART.mark(n.opp, g, true), el("b", null, n.opp))), el("p", "nx__d", (n.home ? "At home against the " : "On the road at the ") + nick(n.opp) + "." + (!(d.lines || []).length && p.fame > 30 && !on ? " His lines show up on game day." : "")));
    if (!on && !n.tbd) AR.count(clock, n.starts); a.href = "/game?id=" + encodeURIComponent(n.id) + "&league=" + g; AR.dye(a, p.t, g, n.opp);
    AR.api("teams", {league:g}, 300e3).then(x => { const o = x.teams.find(z => z.t === n.opp), N = x.teams.length; if (!o || !o.defRank) return; const soft = o.defRank > N * .68, hard = o.defRank <= N * .32, def = PL.def(o.defRank, N); a.querySelector(".nx__d").after(h("p", "nx__x", h("span", "nx__r", el("b", "n", EX.ord(o.defRank)), el("small", null, "of " + N)), h("span", null, el("b", null, hard ? "Tough one" : soft ? "Soft defense" : "Fair fight"), el("small", null, "The " + o.nick + " have the " + def + " defense in the " + LG + ".")))); }).catch(() => {});
    return h("section", null, hd(n.state === "in" ? "Right now" : "Next game"), a);
  }

  /* ---------- his last games, one row each ---------- */
  function list(d){
    const last = d.last || [], keys = (d.keys || []).slice(0, 4); if (!last.length) return null;
    const row = x => { const [w, o] = where(x.opp), won = /^W/.test(x.res || ""), a = h("a", "gm", el("span", "wl" + (won ? " wl--w" : ""), String(x.res || "?")[0]), ART.mark(o, g), h("span", "gm__t", el("b", null, w + " " + nick(o)), el("small", null, wF.format(day(x.day)) + " " + dF.format(day(x.day)) + (x.res ? " · " + x.res.replace(/^[A-Z] /, "") : ""))), h("span", "gm__s", ...keys.map(k => h("span", null, el("b", null, PL.n((x.s || {})[k] === undefined ? 0 : x.s[k])), el("small", null, k.replace("PASS", "PA").replace("RUSH", "RU").replace("REC YDS", "YDS").replace("REC TD", "TD")))))); a.href = "/game?id=" + encodeURIComponent(x.id) + "&league=" + g; a.style.setProperty("--n", keys.length); a.setAttribute("aria-label", (won ? "Won " : "Lost ") + (x.res || "").replace(/^[A-Z] /, "") + " " + (w === "at" ? "at" : "against") + " the " + nick(o) + ", " + dF.format(day(x.day)) + ". " + keys.map(k => PL.n(x.s[k]) + " " + PL.unit(k, x.s[k])).join(", ")); return a; };
    const wrap = h("div", "gms", ...last.slice(0, 5).map(row)), all = () => { wrap.append(...last.slice(5).map(row)); more.remove(); }, more = last.length > 5 ? btn("Show all " + last.length, "btn btn--ghost btn--wide", () => { all(); wrap.children[5].focus({preventScroll:true}); }) : null, sec = h("section", null, hd("Game by game"), wrap, more);
    if (more) sec._all = all; return sec;
  }

  /* ---------- three seasons and this one, side by side. The best of each row is lit ---------- */
  function years(d){
    const ys = (d.years || []).slice(0, 3); if (!ys.length) return null; const now = {}; (d.season || []).forEach(s => { now[s.k] = s; }); const keys = (d.season || []).map(s => s.k), extra = ys.flatMap(y => Object.keys(y.s || {})), all = [...new Set(keys.concat(extra))].filter(k => ys.some(y => (y.s || {})[k] !== undefined)), LAB = {"PASS YDS":"Pass yards", "PASS TD":"Pass TDs", "RUSH YDS":"Rush yards", "RUSH TD":"Rush TDs", "REC YDS":"Rec yards", REC:"Catches", "REC TD":"TD catches", INT:"Picks", RTG:"Rating", YPR:"Yards a catch", GP:"Games", "FG%":"Shooting %", "3P%":"Three %", "FT%":"Free throw %", TO:"Turnovers", MIN:"Minutes", PTS:"Points", REB:"Rebounds", AST:"Assists", "3PM":"Threes", STL:"Steals", BLK:"Blocks", "CMP%":"Completion %", TGT:"Targets", TKL:"Tackles", SACK:"Sacks"};
    const thrown = d.p.pos === "QB", cols = [["Now", k => now[k] ? now[k].v : undefined]].concat(ys.map(y => [/\//.test(y.year) ? "’" + y.year.slice(2, 4) + "/" + y.year.slice(5) : y.year, k => (y.s || {})[k]]));
    const rows = all.map(k => { const v = cols.map(c => c[1](k)), nums = v.filter(z => typeof z === "number"), low = LOW[k] || (k === "INT" && thrown), best = nums.length > 1 ? (low ? Math.min(...nums) : Math.max(...nums)) : null; return h("tr", null, el("th", null, LAB[k] || (now[k] && now[k].label) || k), ...v.map((z, i) => h("td", (i === 0 ? "is-now" : "") + (z === best && k !== "GP" ? " is-best" : ""), z === undefined || z === null ? el("em", "yr__no", "·") : el("span", null, PL.n(z))))); });
    rows.forEach(r => { r.firstChild.scope = "row"; });
    return h("section", null, hd("Year by year"), pan("yr", h("table", null, h("thead", null, h("tr", null, el("th", null, ""), ...cols.map((c, i) => { const th = el("th", i === 0 ? "is-now" : "", c[0]); th.scope = "col"; return th; }))), h("tbody", null, ...rows))));
  }

  /* ---------- every jersey he has worn, first one first ---------- */
  function path(d){
    const cl = (d.clubs || []).slice().reverse(), p = d.p; if (!cl.length) return null;
    const span = c => c.to === null || c.to === undefined ? "Since " + c.from : c.to === c.from ? String(c.from) : c.from + " to " + c.to;
    const one = (c, i) => { const now = c.to === null || c.to === undefined, a = h("a", "cr" + (now ? " is-now" : ""), h("span", "cr__j", ART.jersey(c.t, now ? p.num || "" : "", g)), el("b", null, c.as ? c.as.split(" ").pop() : nick(c.t)), el("small", null, span(c))); a.href = PL.teamUrl(c.t, g); AR.dye(a, c.t, g); a.setAttribute("aria-label", (c.as || city(c.t) + " " + nick(c.t)) + ", " + span(c)); return i ? [ico("next", "cr__x"), a] : [a]; };
    return h("section", null, hd("The jerseys", el("span", "pl-note", cl.length === 1 ? "One team, all his life" : cl.length + " stops")), pan("crs" + (cl.length > 3 ? " is-many" : ""), h("div", "rail cr__r", ...cl.flatMap(one))));
  }

  /* ---------- the trophy shelf ---------- */
  const PRIZE = n => /finals mvp|super bowl mvp/i.test(n) ? STK.trophy() : /^mvp$|most valuable/i.test(n) ? STK.crown() : /rookie/i.test(n) ? STK.place(1) : /all-|team/i.test(n) ? STK.shield() : STK.trophy();
  function shelf(d){
    const x = d.honors || []; if (!x.length) return null; const yr = a => { const y = (a || []).slice().sort(); return y.length > 3 ? y.slice(-3).reverse().join(", ") + " and more" : y.reverse().join(", "); };
    const item = o => h("li", "tp", h("span", "tp__a", PRIZE(o.name), o.n > 1 ? el("b", "tp__n", "x" + o.n) : null), el("b", "tp__t", o.name.replace(/-/g, " ")), el("small", null, yr(o.years))), big = x.slice(0, 6), more = x.slice(6), ul = h("ul", "tps", ...big.map(item)), all = more.length ? btn("Show all " + x.length, "btn btn--ghost btn--wide", () => { ul.append(...more.map(item)); all.remove(); }) : null;
    return h("section", null, hd("Trophy shelf"), pan("", ul, all));
  }

  /* ---------- men like him ---------- */
  function like(d){
    const s = el("section", "lk"), p = d.p; s.hidden = true;
    PL.men(g).then(men => { const him = men.find(x => x.id === String(p.id)), f = him ? him.fame : p.fame || 0, c = men.filter(x => x.id !== String(p.id) && x.pos === p.pos).sort((a, b) => Math.abs(a.fame - f) - Math.abs(b.fame - f) || a.i - b.i).slice(0, 12); if (!c.length) return; const H = hd("Players like him", PL.link("All players", null, "/players?league=" + g)), R = h("div", "rail pcs", ...c.map(x => PL.card(x))); s.append(H, R); s.hidden = false; PL.arrows(H, R); }).catch(() => {}); return s;
  }

  /* ---------- the face off: two jerseys, bars that push against each other ---------- */
  async function versus(d, with_){
    const p = d.p, body = el("div", "vs"), top = h("div", "vs__top kart", el("i", "vs__glow")); AR.dye(top, p.t, g, undefined); AR.sheet("Face off", top, body);
    const mate = (q, side) => h("span", "vs__m vs__m--" + side, q ? ART.jersey(q.t, q.num, g, PL.back(q.last)) : h("span", "vs__q", ART.jersey("", "", g)), el("b", null, q ? q.last : "Pick one"));
    const pick = async () => {
      const f = AR.field("Who is he up against?", {type:"search", placeholder:"Name or team", autocomplete:"off", autocapitalize:"off", spellcheck:"false", id:"vs-q"}), res = el("div", "vs__r"); let men = []; top.replaceChildren(el("i", "vs__glow"), mate(p, "a"), el("em", "vs__x", "vs"), mate(null, "b")); body.replaceChildren(f.f, res); res.append(...Array.from({length:4}, () => el("i", "skel vs__sk")));
      try { men = await PL.men(g); } catch (e) { res.replaceChildren(el("p", "sub", PL.say(e))); return; }
      const near = () => men.filter(x => x.id !== String(p.id) && x.pos === p.pos).sort((a, b) => Math.abs(a.fame - (p.fame || 0)) - Math.abs(b.fame - (p.fame || 0))).slice(0, 8), H = men.map(x => " " + PL.plain(x.name) + " " + PL.plain(x.t + " " + nick(x.t)) + " " + x.pos.toLowerCase());
      const draw = () => { const w = PL.plain(f.i.value).split(" ").filter(Boolean), hit = w.length ? men.filter((x, i) => x.id !== String(p.id) && w.every(t => H[i].includes(" " + t))).slice(0, 12) : near(); res.replaceChildren(...(hit.length ? hit.map(x => { const b = btn("", "vs__p", () => fight(x)); b.append(ART.jersey(x.t, x.num, g), h("span", null, el("b", null, x.name), el("small", null, [x.pos, nick(x.t)].join(", "))), el("span", "n", x.v1 ? PL.n(x.v1) : "")); AR.dye(b, x.t, g); return b; }) : [el("p", "sub", "Nobody by that name.")])); };
      f.i.addEventListener("input", draw); f.i.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); const b = res.querySelector("button"); if (b) b.click(); } }); draw(); if (matchMedia("(min-width:700px)").matches) f.i.focus();
    };
    const fight = async q => {
      top.replaceChildren(el("i", "vs__glow"), mate(p, "a"), el("em", "vs__x", "vs"), mate(q, "b")); top.style.setProperty("--d1", ART.team(q.t, g).c1); body.replaceChildren(...Array.from({length:5}, () => el("i", "skel vs__sk")));
      try {
        const o = await AR.api("player", {league:g, id:q.id}, 120e3), a = {}, b = {}; (d.season || []).forEach(s => { a[s.k] = s; }); (o.season || []).forEach(s => { b[s.k] = s; }); const keys = (d.season || []).map(s => s.k).filter(k => b[k] && typeof b[k].v === "number" && typeof a[k].v === "number" && k !== "GP"); let A = 0, B = 0;
        const rows = keys.map((k, i) => { const x = a[k].v, y = b[k].v, low = LOW[k] || (k === "INT" && p.pos === "QB"), win = x === y ? 0 : (x > y) !== !!low ? 1 : 2, sum = Math.max(1e-9, Math.abs(x) + Math.abs(y)); if (win === 1) A++; if (win === 2) B++; const r = h("li", "vr" + (win === 1 ? " is-a" : win === 2 ? " is-b" : ""), h("span", "vr__v", el("b", null, PL.n(x)), el("small", null, a[k].label), el("b", null, PL.n(y))), h("span", "vr__b", h("i", "vr__l", el("i")), h("i", "vr__r", el("i")))), f = [Math.max(0, x) / sum, Math.max(0, y) / sum]; r.querySelectorAll(".vr__b>i>i").forEach((n, j) => { n.style.width = Math.max(3, f[j] * 100) + "%"; n.style.animationDelay = i * 45 + "ms"; }); r.setAttribute("aria-label", a[k].label + ": " + p.last + " " + x + ", " + q.last + " " + y); return r; });
        AR.dye(body, p.t, g); body.style.setProperty("--g1", ART.team(q.t, g).g);
        const head = A === B ? "Dead even" : (A > B ? p.last : q.last) + " wins " + Math.max(A, B) + " to " + Math.min(A, B), url = location.origin + "/player?id=" + encodeURIComponent(p.id) + "&league=" + g + "&vs=" + encodeURIComponent(q.id), his = PL.link("See " + q.last, "btn btn--ghost", PL.url(q));
        body.replaceChildren(...(keys.length ? [el("p", "vs__w", head), h("ul", "vrs", ...rows)] : [el("p", "sub", "They do different jobs, so there is nothing to compare.")]), h("div", "vs__go", keys.length ? AR.shareBtn("Share the face off", "btn is-go", {url, text:p.name + " or " + q.name + "? " + head + ".", poster:{over:"Face off", big:Math.max(A, B) + ":" + Math.min(A, B), title:p.last + " or " + q.last + "?", sub:head}}) : null, btn("Somebody else", "btn", pick), his));
      } catch (e) { body.replaceChildren(el("p", "sub", PL.say(e)), h("div", "vs__go", btn("Try again", "btn is-go", () => fight(q)), btn("Somebody else", "btn btn--ghost", pick))); }
    };
    if (with_) fight(with_); else pick();
  }

  /* ---------- a card to send: his jersey, his name and three numbers in his team's colors ---------- */
  async function picture(d){
    const W = 1080, H = 1350, p = d.p, c = ART.team(p.t || "", g), cv = el("canvas"), x = cv.getContext("2d"); cv.width = W; cv.height = H; await Promise.all(["italic 900 100px Saira", "800 100px 'Saira Condensed'", "600 40px Sora"].map(f => document.fonts.load(f)));
    const mix = (a, b, k) => { const q = z => [1, 3, 5].map(i => parseInt(z.slice(i, i + 2), 16)), A = q(a), B = q(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join(""); }, round = (X, Y, w, hh, r) => { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, hh, r); else x.rect(X, Y, w, hh); }, fit = (t, face, max, width) => { let s = max; for (; s > 14; s -= s > 60 ? 4 : 1){ x.font = face.replace("$", s + "px"); if (x.measureText(t).width <= width) break; } return s; };
    const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, mix(c.c1, "#FFFFFF", .1)); bg.addColorStop(.42, c.c1); bg.addColorStop(.8, mix(c.c1, "#060B34", .74)); bg.addColorStop(1, "#060B34"); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.save(); x.translate(W / 2, 480); x.fillStyle = "rgba(255,255,255,.09)"; for (let i = 0; i < 24; i++){ x.rotate(Math.PI / 12); x.beginPath(); x.moveTo(0, 0); x.lineTo(-90, -1500); x.lineTo(90, -1500); x.fill(); } x.restore();
    const lamp = x.createRadialGradient(W / 2, 440, 30, W / 2, 440, 560); lamp.addColorStop(0, mix(c.g, "#FFFFFF", .5) + "E0"); lamp.addColorStop(.5, c.g + "55"); lamp.addColorStop(1, c.g + "00"); x.fillStyle = lamp; x.fillRect(0, 0, W, 1100);
    x.textAlign = "center"; x.fillStyle = "rgba(255,255,255,.2)"; fit(c.k || "EXILE", "italic 900 $ Saira", 560, 1040); x.fillText(c.k || "EXILE", W / 2, 520);
    const im = await STK.image(PL.whole(ART.jersey(p.t || "", p.num || "", g)), 900); x.save(); x.shadowColor = "rgba(3,6,34,.6)"; x.shadowBlur = 50; x.shadowOffsetY = 30; x.drawImage(im, W / 2 - 430, 84, 860, 860 * 178 / 200); x.restore();
    const dark = x.createLinearGradient(0, 650, 0, 900); dark.addColorStop(0, "rgba(6,11,52,0)"); dark.addColorStop(1, "rgba(6,11,52,.94)"); x.fillStyle = dark; x.fillRect(0, 650, W, H - 650);
    x.textAlign = "left"; x.fillStyle = "#fff"; x.font = "600 48px Sora"; x.fillText(p.first || "", 82, 842); const nm = (p.last || p.name).toUpperCase(), s = fit(nm, "italic 900 $ Saira", 190, 916); x.fillText(nm, 78, 852 + s * .8);
    const three = best3(d), y = 1066; three.forEach((t, i) => { const w = 294, X = 82 + i * (w + 17); round(X, y, w, 158, 30); x.fillStyle = "rgba(255,255,255,.12)"; x.fill(); x.strokeStyle = t.rank === 1 ? "#FFD25E" : "rgba(255,255,255,.4)"; x.lineWidth = 3; x.stroke(); x.textAlign = "center"; x.fillStyle = t.rank === 1 ? "#FFD25E" : "#fff"; fit(PL.n(t.v), "800 $ 'Saira Condensed'", 96, w - 30); x.fillText(PL.n(t.v), X + w / 2, y + 92); x.fillStyle = "#DCE4FF"; fit(t.label, "600 $ Sora", 28, w - 24); x.fillText(t.label, X + w / 2, y + 134); });
    x.textAlign = "left"; x.fillStyle = "#C9D5FF"; x.font = "600 32px Sora"; x.fillText([p.pos, (c.city + " " + c.nick).trim()].filter(Boolean).join(", "), 82, 1290); x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "italic 900 54px Saira"; x.fillText("EXILE.", W - 82, 1292);
    round(28, 28, W - 56, H - 56, 54); x.strokeStyle = "rgba(255,255,255,.75)"; x.lineWidth = 6; x.stroke(); round(42, 42, W - 84, H - 84, 44); x.strokeStyle = "rgba(255,255,255,.25)"; x.lineWidth = 2; x.stroke();
    return new Promise((ok, no) => cv.toBlob(b => b ? ok(new File([b], "exile-" + PL.plain(p.name).replace(/ /g, "-") + ".png", {type:"image/png"})) : no(new Error("no picture")), "image/png"));
  }
  const best3 = d => (d.season || []).filter(z => typeof z.v === "number" && !/^(GP|CMP%|TO)$/.test(z.k) && !(z.k === "INT" && d.p.pos === "QB")).slice(0, 3);
  async function share(d){
    const p = d.p, url = location.origin + "/player?id=" + encodeURIComponent(p.id) + "&league=" + g, words = best3(d).map(s => PL.n(s.v) + " " + PL.unit(s.k, s.v)).join(", "), text = p.name + (words ? ": " + words + "." : "."), img = el("div", "shc skel"), acts = el("div", "vs__go"); AR.sheet("Send his card", img, acts);
    try {
      const f = await picture(d), src = URL.createObjectURL(f), pic = el("img"); pic.src = src; pic.alt = "A card with " + p.name + ", his jersey and three numbers"; img.classList.remove("skel"); img.replaceChildren(pic);
      const save = PL.link("", "btn", src); save.download = f.name; save.append(ico("out"), "Save"); acts.replaceChildren(btnIco("send", "Send it", "btn is-go", async () => { try { if (navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f], text:text + "\n" + url}); return; } } catch (e) { if (e && e.name === "AbortError") return; } EX.share({text, url}); }), save);
    } catch (_) { img.remove(); acts.replaceChildren(btnIco("send", "Send the link", "btn is-go", () => EX.share({text, url}))); }
  }

  /* ---------- putting it together ---------- */
  const back = () => [PL.link("All players", "btn is-go", "/players?league=" + g)];
  function show(d){
    const p = d.p; document.title = p.name + (p.t ? ", " + nick(p.t) : "") + " | Exile";
    const at = (n, k) => { if (n) n.classList.add("o-" + k); return n; }, L = at(lines(d), 4), worn = at(path(d), 7), won = at(shelf(d), 8), long = L && won && (d.lines || []).length > 1;
    const left = [at(season(d), 1), at(games(d), 2), at(list(d), 5), at(years(d), 6)].filter(Boolean), right = [at(next(d), 3), L, worn, long ? null : won].filter(Boolean);      /* many lines make the right side long: his prizes get a row of their own then */
    AR.dye(box, p.t, g); box.replaceChildren(...[poster(d), h("div", "pcols" + (right.length ? "" : " is-one"), h("div", "pcol", ...left), right.length ? h("div", "pcol", ...right) : null), long ? h("div", "ptwo", won) : null, like(d), h("p", "foot2", "Numbers can lag a few minutes. Exile is free and not part of the " + LG + ".")].filter(Boolean));
    const yrs = box.querySelector(".pcol>.o-6"); if (yrs && right.length && matchMedia("(min-width:900px)").matches){ const [x, y] = box.querySelectorAll(".pcol"); if (x.offsetHeight - y.offsetHeight > yrs.offsetHeight) y.append(yrs); const l = x.querySelector(".o-5"); if (l && l._all && y.offsetHeight - x.offsetHeight > 150) l._all(); }      /* on a laptop both sides should end about together */
    const vs = EX.q.get("vs"); if (vs && /^\d+$/.test(vs) && vs !== String(p.id)) PL.men(g).then(m => { const q = m.find(x => x.id === vs); if (q) versus(d, q); }).catch(() => {});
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
