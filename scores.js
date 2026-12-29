/* Scores: every NFL and NBA game as a broadcast. A card in both teams' colors, the ball on the field, the last play, who is winning and by how much.
   On top the board: every live game in one glance, the best one first, with the reason in words. Yours count most, then close and late. Asks again every 15 seconds while a game is on and the page is in view, else every 60.
   The parts the game page shares are in window.SC: colors that can be told apart, where the ball is, the tug of war bar, your picks, your teams. */
(function(){
  "use strict";
  const {h, btn, ico} = AR, {$, el} = EX, NS = "http://www.w3.org/2000/svg", SC = window.SC = {};
  const link = SC.link = (cls, href, ...kids) => { const a = h("a", cls, ...kids); a.href = href; return a; };
  const svg = SC.svg = (box, cls, html) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", box); s.setAttribute("class", cls || ""); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.innerHTML = html; return s; };      /* only ever our own drawings */
  const clamp = SC.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- colors. A navy team on a navy page can not be seen, and red against red can not be told apart, so every pair gets two colors that work ---------- */
  const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), lum = x => { const [r, g, b] = rgb(x); return .2126 * r + .7152 * g + .0722 * b; };
  const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const lab = x => { const [r, g, b] = rgb(x), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
  const far = SC.far = (a, b) => { const x = lab(a), y = lab(b); return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  const PAN = "#0E1A66", tints = (t, g) => { const c = ART.team(t, g), ok = [c.c1, c.g, c.c2, c.c3].filter(x => x && con(x, PAN) >= 3), pale = x => far(x, "#FFFFFF") < 14; return ok.filter(x => !pale(x)).concat(ok.filter(pale), "#EAF0FF"); };      /* a real color before white */
  SC.pair = (a, b, g) => { const H = tints(b, g), A = tints(a, g), home = H[0]; return [A.find(x => far(x, home) >= 17) || (far("#EAF0FF", home) >= 17 ? "#EAF0FF" : "#8EA4FF"), home]; };
  SC.wear = (n, g, lg) => { const a = ART.team(g.away.t, lg), b = ART.team(g.home.t, lg), p = SC.pair(g.away.t, g.home.t, lg); [["--a", a.c1], ["--ag", a.g], ["--a2", a.c2], ["--h", b.c1], ["--hg", b.g], ["--h2", b.c2], ["--at", p[0]], ["--ht", p[1]]].forEach(([k, v]) => n.style.setProperty(k, v)); return n; };

  /* ---------- what kind of moment it is ---------- */
  const state = SC.state = g => /postpone|cancel|suspend/i.test(g.clock || "") ? "off" : g.state;
  const word = SC.words = c => { const m = /^(\d+(?::\d+)?(?:\.\d+)?)\s+(\S+)$/.exec(String(c || "")); return m ? m[1] + (/OT$/.test(m[2]) ? " left in " : " left in the ") + m[2] : String(c || ""); };      /* "8:23 3rd" out loud */
  SC.quarter = c => { const s = String(c || ""); return /OT/.test(s) ? 5 : /4th/.test(s) ? 4 : /3rd/.test(s) ? 3 : /half|2nd/i.test(s) ? 2 : 1; };
  /* Close and late: 1 warm, 2 hot, 3 do not look away */
  SC.heat = (g, lg) => {
    if (state(g) !== "in" || g.away.score === null || g.home.score === null) return 0;
    const c = String(g.clock || ""), by = Math.abs(g.away.score - g.home.score), m = /^(\d+):(\d+)/.exec(c), left = m ? Number(m[1]) + Number(m[2]) / 60 : /^\d+(\.\d+)?\s/.test(c) ? parseFloat(c) / 60 : 0, q = SC.quarter(c); if (q === 5) return 3;
    if (q !== 4 || /^end/i.test(c)) return 0;
    return lg === "nfl" ? (by > 8 ? 0 : left <= 2.05 ? 3 : left <= 7.5 ? 2 : 1) : by > 6 || left > 6 ? 0 : left <= 1.05 ? 3 : left <= 3 ? 2 : 1;
  };
  SC.hot = (n, why) => h("span", "hot hot--" + n, SC.flame(), why || "Watch this");
  SC.flame = () => svg("0 0 24 24", "fl", '<path d="M12.600 1.800c.5 3.700-1.700 5.300-3.600 7.500-.8-1-1.100-2-1.100-3.300C5.200 8.200 3.800 11 3.800 14a8.200 8.200 0 0 0 16.400 0c0-5-3.700-9.300-7.600-12.200z" fill="currentColor"/><path d="M12.200 11.500c.3 2.200-2.900 3.400-2.900 6.200a2.900 2.900 0 0 0 5.800 0c0-2.300-1.400-4.500-2.900-6.200z" fill="#fff" fill-opacity=".85"/>');
  SC.score = (was, now, lg) => { const d = now - was; return lg === "nfl" ? (d === 3 ? "Field goal" : d >= 6 && d <= 8 ? "Touchdown" : d === 2 ? "Two points" : d === 1 ? "Extra point" : "+" + d) : d === 3 ? "Three" : "+" + d; };

  /* A feed can say just "foul". Words that tell nothing are not a last play: first what counts, then a miss, else nothing */
  SC.tells = (t, lg) => { const x = String(t || ""); return lg === "nba" ? (/ makes | blocks | steals |turnover|dunk/i.test(x) ? 2 : / misses /.test(x) ? 1 : 0) : x.split(" ").length > 2 && !/^(timeout|end of|two.minute|official|the game)/i.test(x) ? 2 : 0; };
  const LAST = {}; SC.lastPlay = (g, lg, plays) => { const l = (plays || []).map(p => p.text).concat(g.last), t = l.find(x => SC.tells(x, lg) === 2) || (SC.tells(LAST[g.id], lg) ? LAST[g.id] : l.find(x => SC.tells(x, lg))) || ""; if (t) LAST[g.id] = t; return t; };

  /* ---------- why look here? A number to sort by and the reason in words. Yours first, then close and late, then a big play or a team at the goal line ---------- */
  SC.left = c => { const s = String(c || ""), m = /^(\d+):(\d+)/.exec(s), t = m ? Number(m[1]) * 60 + Number(m[2]) : /^\d+(\.\d+)?\s/.test(s) ? Math.ceil(parseFloat(s)) : -1; return t < 0 ? "" : t === 0 ? "no time left" : t < 60 ? AR.plural(t, "second") + " left" : t < 120 ? "1:" + String(t % 60).padStart(2, "0") + " left" : Math.floor(t / 60) + " min left"; };
  SC.wow = t => { const y = Number((/for (\d+) yards/.exec(t) || [])[1]) || 0, far = y >= 30 && !/punts|kicks/.test(t); return /No play\.|does not count/.test(t) ? "" : /touchdown!/i.test(t) ? (far ? y + " yard touchdown" : "Touchdown") + " just now" : /intercepted/.test(t) ? "Picked off just now" : /fumbles.*recovered/i.test(t) ? "Fumble just now" : far ? y + " yards just now" : ""; };
  const UNIT = SC.unit = w => /yards/.test(w) ? ["yard", "yards"] : /^TD/.test(w) ? ["TD pass", "TD passes"] : /catch|recep/.test(w) ? ["catch", "catches"] : /\+/.test(w) ? ["", ""] : [String(w).replace(/^total /, "").replace(/s$/, ""), String(w).replace(/^total /, "")];
  /* What a pick still needs: "Flowers needs 12 more yards" */
  SC.need = (p, g, lg) => {
    if (p.hit === 0 || p.hit === 1 || p.hit === .5 || !p.now || !isFinite(parseFloat(p.line))) return ""; const v = p.now.v, over = p.s !== "b", who = p.kind === "prop" ? SC.last(p.who) : "", [one, many] = UNIT(p.what || "");
    if (p.kind === "spread"){ const T = [g.away, g.home].find(t => ART.team(t.t, lg).nick === p.who), O = T === g.home ? g.away : g.home; if (!T || T.score === null || O.score === null) return ""; const d = T.score - O.score + Number(p.line); return d > 0 === over ? "Your pick is good right now" : over ? p.who + " need " + AR.plural(Math.ceil(-d + (d ? 0 : 1)), "more point", "more points") : p.who + " have to cool off"; }
    if (typeof v !== "number") return who ? who + " has not started yet" : ""; const n = over ? Math.floor(p.line - v) + 1 : Math.ceil(p.line - v) - 1; if (over) return n < 1 ? "" : (who || "Your over") + " needs " + n + " more" + (n === 1 ? one && " " + one : many && " " + many); return n < 0 ? "" : n === 0 ? (who || "Your under") + ": not one more" + (one && " " + one) : (who || "Your under") + " has room for " + n + (n === 1 ? one && " " + one : many && " " + many);
  };
  SC.drama = (g, lg, mine, fav) => {
    const nick = t => ART.team(t, lg).nick, c = String(g.clock || ""), a = g.away.score || 0, b = g.home.score || 0, by = Math.abs(a - b), up = nick(a > b ? g.away.t : g.home.t), q = SC.quarter(c), heat = SC.heat(g, lg), left = SC.left(c), one = lg === "nfl" ? 8 : 10, s = lg === "nfl" && SC.spot(g), goal = s ? (s.dir > 0 ? 100 - s.x : s.x) : 99, held = /delay/i.test(c), half = /half/i.test(c); let n, why;
    if (held){ n = 8; why = /storm|rain|snow|shower/i.test(g.sky || "") ? "Waiting out the weather" : "On hold for now"; } else if (half){ n = by > one ? 12 : 20; why = "Halftime. " + (by ? up + " by " + by : "All tied"); } else if (q === 5){ n = 97; why = "Overtime. " + (by ? AR.plural(by, "point") : "All tied"); }
    else if (heat){ n = by && left === "no time left" ? 24 : 54 + heat * 13 - by; why = (by ? AR.plural(by, "point") : "Tied") + ", " + left; } else { n = by > 2 * one ? (q > 2 ? 2 : 8) : Math.max(10, 32 - by) + q; why = !a && !b ? "No score yet" : by ? up + " by " + by : "All tied up"; }
    const wow = held || half ? "" : SC.wow(String(g.last || "")); if (wow && by <= 2 * one){ n += 14; if (heat < 3 && q < 5) why = wow; } else if (goal <= 20 && by <= 2 * one && !half && !held){ n += 10; if (heat < 2) why = nick(g.poss) + (goal < 2 ? " at the 1" : " " + goal + " yards away"); }
    const open = (mine || []).filter(p => p.hit === null || p.hit === undefined).sort((x, y) => Math.abs(((x.now && x.now.p) || .5) - .5) - Math.abs(((y.now && y.now.p) || .5) - .5)), need = open.map(p => SC.need(p, g, lg)).find(Boolean); if (open.length) n += 100; if (fav) n += n < 10 ? 50 : 100;
    return need ? {n, why:need, also:why, me:true} : {n, why, also:"", me:false};
  };

  /* ---------- where the ball is: 0 is the away team's goal line, 100 the home team's. The away team goes up, the home team down ---------- */
  SC.yard = (t, n, g) => !t || Number(n) === 50 ? 50 : t === g.home.t ? 100 - Number(n) : Number(n);
  SC.spot = g => {
    const m = /(\d(?:st|nd|rd|th)) and (\w+) at (?:(?:the )?(50)|([A-Z]{2,3}) (\d{1,2}))/i.exec(g.spot || ""); if (!m || !g.poss) return null;
    const x = m[3] ? 50 : SC.yard(m[4], m[5], g), dir = g.poss === g.home.t ? -1 : 1, goal = /goal/i.test(m[2]), to = goal ? (dir > 0 ? 100 : 0) : clamp(x + dir * Number(m[2]), 0, 100); return {x, to, dir, goal};
  };
  /* the drive in words for everybody: how far to a first down and how far to a touchdown */
  SC.plain = g => { const s = SC.spot(g); if (!s) return ""; const goal = Math.max(1, Math.round(s.dir > 0 ? 100 - s.x : s.x)), need = Math.max(1, Math.round(Math.abs(s.to - s.x))), who = ART.team(g.poss, "nfl").nick, four = /^4th/.test(g.spot); return (s.goal || need >= goal ? who + " are " + AR.plural(goal, "yard") + " from a touchdown." : who + " need " + AR.plural(need, "yard") + (four ? " right now or the ball is gone." : " for a first down, " + goal + " for a touchdown.")) + (goal <= 37 && goal > 3 && (four || goal > 10) ? " Close enough for a field goal." : ""); };
  SC.where = g => String(g.spot || "").replace(/^.* at /, "").replace(/^50$/, "the 50");
  const pct = x => (x + 10) / 1.2 + "%";
  SC.field = g => {
    const s = SC.spot(g), n = h("div", "mf"), grid = el("span", "mf__g"), end = (k, t) => el("b", "mf__e mf__e--" + k, t); n.setAttribute("role", "img"); n.setAttribute("aria-label", "The ball is " + (g.spot || "on the field").replace(/^.* at /, "at ") + ". " + (g.poss || "") + " have it."); n.append(end("a", g.away.t), end("h", g.home.t), grid);
    for (let y = 10; y < 100; y += 10){ const i = el("i", null, y === 50 ? "50" : ""); i.style.left = y + "%"; grid.append(i); }
    if (s){ n.style.setProperty("--x", pct(s.x)); n.style.setProperty("--to", pct(s.to)); const push = el("span", "mf__p"); push.style.left = pct(Math.min(s.x, s.to)); push.style.width = Math.abs(s.to - s.x) / 1.2 + "%"; n.append(push, el("i", "mf__to"), h("span", "mf__b" + (s.dir < 0 ? " is-back" : ""), STK.ball("nfl"), (s.dir > 0 ? s.x < 88 : s.x > 12) ? SC.arrow() : null)); }
    return n;
  };
  SC.arrow = () => svg("0 0 12 12", "arw", '<path d="M3 1.500 9.500 6 3 10.500z" fill="currentColor"/>');

  /* ---------- who wins this? A rope between two teams. Two flat colors and no knot: with one it looks like something to drag ---------- */
  SC.tug = (g, lg, label) => {
    if (typeof g.chance !== "number") return null; const p = clamp(g.chance, 0, 1), a = AR.pct(1 - p), b = AR.pct(p), n = h("div", "tug", h("span", "tug__s", el("b", null, a), g.away.t), h("span", "tug__b", el("i"), el("i")), h("span", "tug__s tug__s--h", g.home.t, el("b", null, b)));
    n.style.setProperty("--p", clamp((1 - p) * 100, 2, 98) + "%"); n.setAttribute("role", "img"); n.setAttribute("aria-label", (label || "Chance to win") + ": " + ART.team(g.away.t, lg).nick + " " + a + ", " + ART.team(g.home.t, lg).nick + " " + b); return n;
  };

  /* ---------- the sky over the game ---------- */
  /* six teams always play under a roof. A game abroad or the Super Bowl is somewhere else */
  SC.indoors = (g, lg) => lg === "nfl" && /^(DET|LV|LAC|LAR|MIN|NO)$/.test(g.home.t) && !/ games?$|super bowl/i.test(g.note || "");
  const SKY = {roof:'<path d="M3 11.500C6 6 18 6 21 11.500" stroke="#C9D6FF"/><path d="M5.500 11.500V18.500M18.500 11.500V18.500M4 18.500H20M10 18.500V15h4V18.500" stroke="#C9D6FF"/>', sun:'<circle cx="12" cy="12" r="4.300" fill="#FFD25E" stroke="none"/><path d="M12 3v2.200M12 18.800V21M3 12h2.200M18.800 12H21M5.600 5.600l1.600 1.600M16.800 16.800l1.600 1.600M5.600 18.400l1.600-1.600M16.800 7.200l1.600-1.600" stroke="#FFD25E"/>', cloud:'<path d="M7 18.500a4 4 0 0 1-.4-8A5.500 5.500 0 0 1 17.200 9.800 4.400 4.400 0 0 1 17 18.500z" fill="#C9D6FF" stroke="none"/>', rain:'<path d="M7 14.500a4 4 0 0 1-.4-8A5.500 5.500 0 0 1 17.200 5.800 4.400 4.400 0 0 1 17 14.500z" fill="#C9D6FF" stroke="none"/><path d="M8.500 17l-1 3M12.500 17l-1 3M16.500 17l-1 3" stroke="#7CC4FF"/>', snow:'<path d="M7 14.500a4 4 0 0 1-.4-8A5.500 5.500 0 0 1 17.200 5.800 4.400 4.400 0 0 1 17 14.500z" fill="#C9D6FF" stroke="none"/><path d="M8 18v.1M12 20v.1M16 18v.1" stroke="#fff" stroke-width="3"/>'};
  SKY.part = '<g transform="translate(-3.500 -3.500)">' + SKY.sun + '</g><g transform="translate(3 3) scale(.88)">' + SKY.cloud + '</g>';
  SC.sky = s => h("span", "wx", svg("0 0 24 24", "ico", SKY[/indoors/i.test(s) ? "roof" : /snow|flurr|ice|sleet/i.test(s) ? "snow" : /rain|shower|storm|drizzle/i.test(s) ? "rain" : /partly|intermittent|mostly/i.test(s) ? "part" : /sun|clear|fair/i.test(s) ? "sun" : "cloud"]), s.replace(/intermittent clouds/i, "some clouds"));

  /* ---------- your teams, kept on this device as "nfl:KC" ---------- */
  SC.favs = () => { const v = AR.store.get("teams"), out = new Set(); if (Array.isArray(v)) v.forEach(x => { const m = typeof x === "string" ? /^(nfl|nba)\W?([A-Z]{2,4})$/i.exec(x) : x && x.t ? [0, x.league || "nfl", x.t] : null; if (m) out.add(m[1].toLowerCase() + ":" + m[2].toUpperCase()); }); else if (v && typeof v === "object") ["nfl", "nba"].forEach(g => (Array.isArray(v[g]) ? v[g] : []).forEach(t => out.add(g + ":" + t))); return out; };
  SC.fav = (lg, t, on) => { const s = SC.favs(), k = lg + ":" + t, was = AR.store.get("teams"); if (on) s.add(k); else s.delete(k); AR.store.set("teams", was && !Array.isArray(was) && typeof was === "object" ? {nfl:[...s].filter(x => x[1] === "f").map(x => x.slice(4)), nba:[...s].filter(x => x[1] === "b").map(x => x.slice(4))} : [...s]); return s; };
  SC.starBtn = (lg, t, fn) => { const c = ART.team(t, lg), b = btn("", "fav", () => { const on = b.getAttribute("aria-pressed") !== "true"; SC.fav(lg, t, on); AR.buzz(10); set(); if (on) AR.toast(c.nick + " go to the top from now on."); if (fn) fn(on); }), set = () => b.setAttribute("aria-pressed", String(SC.favs().has(lg + ":" + t))); b.append(ico("star")); b.setAttribute("aria-label", "Follow the " + c.nick); set(); b.again = set; return b; };

  SC.act = (k, path, text) => SC.link("act pa__a", path, AR.sticker(k), text); SC.acts = (...l) => h("div", "acts", ...l.map(x => SC.act(...x)));

  /* ---------- your open picks: slips, the streak, and the knockout if this device knows them ---------- */
  let had = null;
  /* The knockout page leaves a copy of what you locked in (ko_mine). The numbers come fresh from the board while it runs. */
  async function koPicks(){
    const out = []; for (const g of ["nfl", "nba"]){
      const k = AR.store.get("ko_mine" + (g === "nba" ? "_nba" : "")); if (!k || !Array.isArray(k.picks) || Date.now() - k.at > 8 * 864e5) continue; let b = null;
      try { if (await EX.token()){ const d = await EX.call("knockout", Object.assign({action:"load"}, g === "nba" ? {sport:"nba"} : {}), true); b = d && d.board && d.board.id === k.b ? d.board : null; } } catch (_) {}
      k.picks.forEach(p => { const l = b && b.lines.find(x => x.id === p.l); out.push(l ? Object.assign({}, p, {line:l.line, pid:l.pid, now:l.now, hit:!l.result ? null : l.result === "void" ? .5 : l.result === p.s ? 1 : 0}) : p); });      /* the copy has no line of its own, the board has */
    } return out;
  }
  SC.picks = async () => {
    if (had && Date.now() - had.at < 40e3) return had.p; const dev = AR.store.get("pocket") || {}, here = (dev.slips || []).some(x => x.status === "open") || (dev.turns || []).some(x => !x.result);
    had = {at:Date.now(), p:(async () => {
      const out = [], seen = new Set(), late = p => AR.day(Date.parse(p.starts)) === AR.day(), put = (p, from, mates) => { if (!p || !Array.isArray(p.teams) || p.teams.length < 2) return; const k = [p.b, p.l, p.s].join("|"); if (seen.has(k)){ if (from === "Knockout") Object.assign(out.find(x => [x.b, x.l, x.s].join("|") === k), {from, mates:null}); return; } seen.add(k); out.push(Object.assign({}, p, {from, mates:mates || null})); };      /* on a slip and in the knockout: the knockout counts */
      if (here || (AR.arcadeUp() && await EX.token().catch(() => null))){ const [s, k] = await Promise.all([AR.arcade("slips").catch(() => null), AR.arcade("streak").catch(() => null)]); ((s && s.open) || []).forEach(x => (x.picks || []).forEach(p => put(p, "Slip", x.picks))); if (k && k.live) put(k.live, "Streak"); ((s && s.done) || []).slice(0, 6).forEach(x => (x.picks || []).forEach(p => { if (late(p) && (p.hit === 0 || p.hit === 1)) put(p, "Slip", x.picks); })); const z = k && !k.live && k.last && k.last[0]; if (z && z.starts && late(z) && /^(hit|miss)$/.test(z.result)) put(Object.assign({}, z, {hit:z.result === "hit" ? 1 : 0}), "Streak"); }      /* what was decided today stays: the last hit closes a slip, the first miss ends it, and that is the moment to tell */
      (await koPicks()).forEach(p => put(p, "Knockout")); return out;
    })().catch(() => [])}; return had.p;
  };
  SC.open = p => p.hit === null || p.hit === undefined;      /* only an open pick is a reason to ask again */
  SC.mine = (list, g, lg) => list.filter(p => (p.league || "nfl") === lg && p.teams.includes(g.away.t) && p.teams.includes(g.home.t) && Math.abs(Date.parse(p.starts || g.starts) - Date.parse(g.starts)) < 20 * 3600e3);
  SC.pickRow = (p, g, lg) => { const need = g ? SC.need(p, g, lg) : "", team = p.kind === "spread" || p.kind === "win", n = !team && p.now && typeof p.now.v === "number" ? p.now.v : null, a = p.hit === 1 ? "is-hit" : p.hit === 0 ? "is-miss" : "", li = h("li", "pk " + a + (p.s === "b" ? " is-under" : ""), h("span", "pk__a", p.kind === "prop" && p.t ? ART.jersey(p.t, p.num || "", p.league) : ART.mark(p.t || p.teams[0], p.league)), h("span", "pk__t", el("b", null, p.who || p.label), el("small", null, (p.say || "") + (p.kind === "prop" && !/[a-z]{3}/.test(String(p.say).replace(/^(over|under)/i, "")) ? " " + (AR.stat(p.what) || "") : ""))), h("span", "pk__v", p.hit === 1 ? ico("check") : p.hit === 0 ? ico("x") : null, n !== null ? h("span", "pk__n", el("b", "n", String(n)), " of " + p.line) : p.hit === 1 ? "Hit" : p.hit === 0 ? "Missed" : p.hit === .5 ? "No play" : team && need ? "" : "Not yet"), n !== null ? el("i", "pk__m") : null, h("span", "pk__s", el("em", null, p.hit === 1 ? "That one is in" : p.hit === 0 ? "That one is gone" : need), el("small", null, p.from))); if (n !== null) li.style.setProperty("--k", clamp(n / (Math.floor(Number(p.line)) + 1), 0, 1) * 100 + "%"); return li; };
  SC.pickSheet = (list, g, lg) => AR.sheet("Your picks here", el("p", "sub", ART.team(g.away.t, lg).nick + " at " + ART.team(g.home.t, lg).nick + "."), h("ul", "pks", ...list.map(p => SC.pickRow(p, g, lg))), h("div", "actions pks__go", link("btn is-go", "/slips", "My slips"), link("btn btn--ghost", "/streak", "My streak")));

  /* ---------- shirt numbers. The board has names only, the player list has the numbers: read once, kept for three days ---------- */
  const NUMS = {}; let asked = {};
  SC.num = (lg, id) => { const k = NUMS[lg] || (NUMS[lg] = AR.store.get("nums_" + lg) || {at:0, m:{}}); return k.m[id]; };
  SC.askNums = (lg, ids, done) => { const k = (SC.num(lg, "0"), NUMS[lg]); if (asked[lg] || !ids.some(i => k.m[i] === undefined) || (AR.now() - k.at < 72 * 3600e3 && ids.every(i => k.m[i] !== undefined))) return; asked[lg] = true; const go = () => AR.api("players", {league:lg}, 6e5).then(d => { const c = d.cols || [], i = c.indexOf("id"), n = c.indexOf("num"), f = c.indexOf("fame"), m = {}; (d.rows || []).forEach((r, x) => { if (x < 900 || r[f] > 5 || ids.includes(r[i])) m[r[i]] = r[n] || ""; }); ids.forEach(x => { if (m[x] === undefined) m[x] = ""; }); NUMS[lg] = {at:AR.now(), m}; AR.store.set("nums_" + lg, NUMS[lg]); done(); }).catch(() => {}); if (window.requestIdleCallback) requestIdleCallback(go, {timeout:2500}); else setTimeout(go, 900); };
  SC.glue = s => String(s || "").replace(/\b([A-Z]{2,3}) (\d{1,2})\b/g, "$1\u00a0$2").replace(/(\d+) (yards?)\b/g, "$1\u00a0$2"); SC.bits = s => String(s || "").split(", ").map(x => x.replace(/ /g, "\u00a0")).join(", ");      /* "MIN 21" and "261 yds" never break in the middle */
  SC.last = n => { const x = String(n || "").replace(/\s+(Jr\.?|Sr\.?|I{2,3}|IV|V)$/, ""), i = x.indexOf(" "); return i < 0 ? x : x.slice(i + 1); };
  SC.soon = iso => { const w = SC.when(iso); return AR.whenZ(iso).replace(/^\S+/, /^To/.test(w) ? w.toLowerCase() : "$&"); };      /* "tonight 7:30 pm PT" */
  SC.when = iso => { const d = new Date(iso), n = new Date(AR.now()), k = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), days = Math.round((k(d) - k(n)) / 864e5); return days === 0 ? (d.getHours() >= 17 ? "Tonight" : "Today") : days === 1 ? "Tomorrow" : days === -1 ? "Yesterday" : days > 1 && days < 7 ? new Intl.DateTimeFormat("en-US", {weekday:"long"}).format(d) : new Intl.DateTimeFormat("en-US", {weekday:"short", month:"short", day:"numeric"}).format(d); };
  SC.line = s => String(s === null || s === undefined ? "" : s).replace(/(^|\s)-(?=\d)/g, "$1−");      /* a real minus sign: CAR −3. A record stays 6-4 */
  SC.href = (g, lg) => "/game?id=" + encodeURIComponent(g.id) + "&league=" + lg;
  /* the place behind a game (city.js, CITY) comes after the first screen. Without it everything looks like before */
  let town; SC.city = fn => { if (window.CITY) return fn(); town = town || new Promise(ok => { const go = () => { const s = el("script"); s.src = "/city.js"; s.onload = ok; document.head.append(s); }; if (window.requestIdleCallback) requestIdleCallback(go, {timeout:1500}); else setTimeout(go, 500); }); town.then(() => { if (window.CITY) fn(); }); };
  /* the fans in front of a game (fans.js), late like the city */
  let crew; SC.fans = fn => { if (window.FANS) return fn(); crew = crew || new Promise(ok => { const go = () => { const s = el("script"); s.src = "/fans.js"; s.onload = ok; document.head.append(s); }; if (window.requestIdleCallback) requestIdleCallback(go, {timeout:2000}); else setTimeout(go, 700); }); crew.then(() => { if (window.FANS) fn(); }); };

  /* ================================================================ the scores page itself ================================================================ */
  if (!$("sc-list")) return;
  const S = {lg:AR.league(), key:EX.q.get("day") || EX.q.get("week") || null, now:{}, d:null, cards:new Map(), sig:"", picks:[], other:null, at:0, busy:0}, NIGHT = 6;
  const keyOf = lg => lg === "nba" ? "day" : "week", params = (lg, key) => Object.assign({league:lg}, key ? {[keyOf(lg)]:String(key)} : {});

  /* one game. Its picture of the city comes when the card is close to the screen */
  const near = window.IntersectionObserver ? new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting){ near.unobserve(e.target); e.target._place(); } }), {rootMargin:"400px 0px"}) : null;
  function card(g, lg){
    const n = h("article", "gm"), c = {n, g, lg, sig:{}, P:null}; n.dataset.id = g.id; n._place = () => { c.near = true; if (!c.P) build(c); else town_(c); }; if (near) near.observe(n); return c;
  }
  /* The first cards are there at once. The others are boxes with their size, and each is drawn when it comes near the screen or when the phone has a moment, a few thousandths of a second at a time: sixteen games in one go
     were a whole second in which an old phone did not answer a finger */
  const todo = new Set(), FIRST = () => innerWidth > 999 ? 6 : innerWidth > 759 ? 4 : 2; let busy = false, finger = 0;
  const work = () => { busy = false; const t0 = performance.now(); if (t0 >= finger) for (const c of todo){ todo.delete(c); if (!c.P && c.n.isConnected) build(c); if (performance.now() - t0 > 7) break; } if (todo.size) later_(); };
  const later_ = () => { if (busy) return; busy = true; if (window.requestIdleCallback) requestIdleCallback(work, {timeout:500}); else setTimeout(work, 40); };
  addEventListener("pointerdown", () => { finger = performance.now() + 250; }, {passive:true, capture:true});      /* whoever taps goes first */
  const town_ = c => { const P = c.P, lg = c.lg; SC.city(() => CITY.card(P.city, c.g, lg)); SC.fans(() => FANS.stand(P.fa, P.fh, c.g, lg, {n:2, size:1})); };
  function build(c){
    todo.delete(c); const {n, g, lg} = c, P = {}; SC.wear(n, g, lg); const A = ART.team(g.away.t, lg), H = ART.team(g.home.t, lg);
    const side = (k, t, T) => { const who = ART.abbr(t, lg); if (!who) T = {city:"Still", nick:"Open"}; P[k + "n"] = el("b", "gm__n n"); P[k + "p"] = el("span", "gm__pop"); P[k + "b"] = el("span", "gm__poss"); P[k] = h("span", "gm__s gm__s--" + k, h("span", "gm__m", who ? ART.mark(t, lg, k === "h") : el("b", "gm__huh", "?")), P[k + "n"], P[k + "p"]); P[k + "r"] = el("small", "gm__r"); P[k + "f"] = !who ? Object.assign(el("span", "fav"), {again(){}}) : SC.starBtn(lg, t, () => { draw(true); strip(); }); return h("span", "gm__t gm__t--" + k, P[k + "f"], h("span", "gm__w", el("small", "gm__c", T.city), h("span", "gm__nk", AR.big("", T.nick)), h("span", "gm__rr", P[k + "r"], P[k + "b"]))); };
    const ta = side("a", g.away.t, A), th = side("h", g.home.t, H); P.chip = el("span", "gm__chip"); P.mid = el("span", "gm__mid"); P.body = el("div", "gm__b"); P.go = link("gm__go", SC.href(g, lg)); P.city = el("span", "gm__city"); P.fa = el("span", "gm__fan gm__fan--a"); P.fh = el("span", "gm__fan gm__fan--h");      /* the place behind the game (city.js) and the people in front of it (fans.js). Empty they take no room */
    n.append(P.go, h("div", "gm__in", h("div", null, h("div", "gm__st", el("span", "gm__bg"), P.city, P.fa, P.fh, P.a, P.h, P.mid, P.chip), h("div", "gm__ts", ta, th)), P.body)); c.P = P; c.g = null; paint(c, g, true);
  }
  const once = (c, k, v, fn) => { const s = JSON.stringify(v === undefined ? null : v); if (c.sig[k] === s) return; c.sig[k] = s; fn(); };
  const has = (n, on) => { n.hidden = !on; if (on && !n.firstChild) n.append(STK.ball("nfl")); };      /* the ball next to who has it: drawn for him, not for all thirty-two */
  function paint(c, g, quiet){
    const P = c.P, was = c.g, lg = c.lg, st = state(g); if (!P){ c.g = g; c.n.className = "gm gm--box is-" + st + (c.n.classList.contains("is-close") ? " is-close" : ""); return; }      /* not drawn yet: it only remembers what is new */
    const D = st === "in" ? drama(g, lg) : {}, A = ART.team(g.away.t, lg), H = ART.team(g.home.t, lg), heat = SC.heat(g, lg), mine = SC.mine(S.picks, g, lg), n = c.n; c.g = g;
    n.className = "gm is-" + st + (n.classList.contains("is-close") ? " is-close" : "") + (heat ? " is-hot is-hot" + heat : "") + (mine.length ? " is-mine" : "") + (n.classList.contains("is-boom") ? " is-boom" : "");
    [["a", g.away, was && was.away], ["h", g.home, was && was.home]].forEach(([k, t, w]) => {
      const show = t.score !== null && t.score !== undefined && st !== "pre" && st !== "off"; P[k + "n"].hidden = !show; P[k].classList.toggle("is-lose", st === "post" && !t.win && (k === "a" ? g.home : g.away).win); n.classList.toggle("lose-" + k, P[k].classList.contains("is-lose")); P[k].classList.toggle("is-win", st === "post" && !!t.win);
      if (show){ if (w && w.score !== null && w.score !== undefined && w.score !== t.score && !quiet){ AR.roll(P[k + "n"], w.score, t.score); if (t.score > w.score) boom(c, k, w.score, t.score); } else if (P[k + "n"].textContent !== String(t.score)) P[k + "n"].textContent = String(t.score); }
      P[k + "r"].textContent = t.rec || ""; has(P[k + "b"], st === "in" && g.poss === t.t);
    });
    once(c, "chip", [st, g.clock, heat, SC.when(g.starts)], () => { P.chip.className = "gm__chip gm__chip--" + st; P.chip.replaceChildren(...(st === "in" ? [el("i", "livedot"), g.clock || "Live"] : st === "post" ? [g.clock || "Final", lg === "nfl" && !/^To/.test(SC.when(g.starts)) ? el("small", "gm__day", new Intl.DateTimeFormat("en-US", {weekday:"short"}).format(new Date(g.starts))) : null].filter(Boolean) : st === "off" ? [g.clock] : [g.tbd ? "Time not set" : SC.when(g.starts)])); });
    once(c, "mid", [st, g.starts, g.tbd, st === "pre" && Math.floor((Date.parse(g.starts) - AR.now()) / 864e5) < 1], () => {
      if (st !== "pre"){ P.mid.replaceChildren(); P.mid.hidden = true; return; } P.mid.hidden = false; const soon = !g.tbd && Date.parse(g.starts) - AR.now() < 864e5, t = Date.parse(g.starts), ct = el("span", "gm__ct n");
      P.mid.replaceChildren(...(g.tbd ? [el("b", "gm__tm", "Soon")] : [el("b", "gm__tm", AR.time(g.starts)), soon ? (t > AR.now() ? AR.count(ct, g.starts, () => { ct.textContent = "Any second now"; load(true); }) : (ct.textContent = "Any second now", ct)) : null].filter(Boolean)));
    });
    once(c, "body", [st, g.spot, g.poss, g.last, g.chance, g.stars, g.tv, g.sky, g.spread, g.total, g.note, mine.map(p => [p.l, p.hit, p.now && p.now.v]), heat, D.why, st === "post" && SC.how(g, lg), S.filled, (g.stars || []).map(s => SC.num(lg, s.id))], () => { P.body.replaceChildren(...body(g, lg, st, mine, heat, D)); });
    P.go.setAttribute("aria-label", say(g, lg, st, A, H)); n.classList.toggle("is-fav", S.favs.has(lg + ":" + g.away.t) || S.favs.has(lg + ":" + g.home.t)); P.af.again(); P.hf.again(); if (c.near) n._place();
  }
  const say = (g, lg, st, A, H) => st === "pre" ? A.city + " " + A.nick + " at " + H.city + " " + H.nick + ". " + (g.tbd ? "Time not set yet" : AR.whenZ(g.starts)) + ". See the preview" : st === "off" ? A.nick + " at " + H.nick + ". " + g.clock : A.nick + " " + g.away.score + ", " + H.nick + " " + g.home.score + ". " + (st === "in" ? SC.words(g.clock) + ". See it live" : g.clock + ". See the recap");
  /* was it any good? The end of a game in two words */
  const by = g => Math.abs((g.away.score || 0) - (g.home.score || 0)), ot = g => /OT/.test(g.clock || ""), close = (g, lg) => ot(g) || by(g) <= (lg === "nfl" ? 8 : 6);
  SC.how = (g, lg) => { const n = by(g); return ot(g) ? "Needed overtime" : n === 0 ? "Nobody won" : n <= 3 ? "Won by " + n : n >= (lg === "nfl" ? 21 : 25) ? "Blowout" : ""; };
  /* one tap and only the good ones stay */
  const onlyClose = (l, lg, sec) => { const n = l.filter(g => close(g, lg)).length; if (l.length < 5 || !n || n === l.length) return null; const b = btn("", "sc-only", () => { S.only = !S.only; set(); AR.buzz(8); }), set = () => { b.setAttribute("aria-pressed", String(!!S.only)); sec.classList.toggle("is-only", !!S.only); }; b.append(ico("bolt"), "Close ones", el("b", "n", String(n))); set(); return b; };
  /* how far it still is, for people who do not read yard lines */
  const togo = g => { const s = SC.spot(g), n = Math.max(1, Math.round(s.dir > 0 ? 100 - s.x : s.x)); return el("em", n <= 20 ? "is-close" : "", n + (n === 1 ? " yard" : " yards") + " to go"); };
  function body(g, lg, st, mine, heat, D){
    const out = [], tag = (i, t) => h("span", "gm__tag", i, t), foot = h("div", "gm__f");
    if (st === "in"){
      if (heat || D.me) foot.append(SC.hot(heat || 1, heat && !D.me ? D.why : D.me ? D.why : ""));
      if (lg === "nfl" && SC.spot(g)) out.push(h("div", "gm__field", h("p", "gm__spot", h("span", null, el("b", null, String(g.spot).replace(/ at .*/, "")), " at " + SC.where(g)), togo(g)), SC.field(g))); else if (g.spot) out.push(el("p", "gm__spot", g.spot));
      const lp = SC.lastPlay(g, lg); if (lp) out.push(el("p", "gm__last", SC.glue(lp))); const t = SC.tug(g, lg); if (t) out.push(t);
    }
    if (st === "pre"){
      const f = [[SC.line(g.spread), "Spread"], [g.total === null || g.total === undefined ? "" : String(g.total), "Total"], [g.tv, "TV"]].filter(x => x[0]); if (f.length) out.push(h("ul", "gm__facts", ...f.map(([v, k]) => h("li", v.length > 9 ? "is-long" : "", el("b", null, v), k)))); const t = SC.tug(g, lg); if (t) out.push(t);
    }
    if (st === "off") out.push(el("p", "gm__last", /cancel/i.test(g.clock || "") ? "This one will not be played." : "Not today. The new time shows up here."));
    const top = st === "post" && (g.stars || []).slice(0, 3).filter(s => s.t === (g.home.win ? g.home.t : g.away.t)).sort((a, b) => / TD/.test(b.line) - / TD/.test(a.line))[0];      /* two finals share a row on a phone, there only this one shows */
    if (st === "post" && SC.how(g, lg)) out.push(el("p", "gm__how", SC.how(g, lg)));
    if (st !== "pre" && (g.stars || []).length) out.push(h("ul", "gm__stars", ...g.stars.slice(0, 3).map(s => h("li", s === (top || g.stars[0]) ? "is-top" : "", h("span", "gm__j", ART.jersey(s.t, SC.num(lg, s.id) || "", lg)), h("span", "gm__sn", AR.big("", SC.last(s.name))), el("small", null, SC.bits(s.line))))));
    if (st === "in" || st === "post"){ const w = SC.link("gm__pk gm__toon" + (st === "in" ? "" : " is-end"), "/watch?id=" + encodeURIComponent(g.id) + "&league=" + lg, ico("tv"), st === "in" ? "Watch the cartoon" : "Watch it"); if (st !== "in") w.setAttribute("aria-label", "Watch it as a cartoon, " + ART.team(g.away.t, lg).nick + " at " + ART.team(g.home.t, lg).nick); foot.append(w); }      /* the whole game drawn, minute by minute (watch.js). Two finals share a row on a phone: short there, and quiet */
    if (mine.length){ const b = btn("", "gm__pk", () => SC.pickSheet(mine, g, lg)); b.append(ico("slip"), mine.length + " of your picks"); foot.append(b); }
    if (g.tv && st !== "pre" && st !== "post") foot.append(tag(ico("tv"), g.tv)); if (st !== "post" && (g.sky || (SC.indoors(g, lg) && foot.childNodes.length === 1))) foot.append(SC.sky(g.sky || "Indoors"));      /* never a line more just for a roof */ if (g.note && !/postpone|cancel/i.test(g.note)) foot.append(tag(ico("info"), g.note)); if (foot.childNodes.length) out.push(foot); return out;
  }
  /* Somebody scored: the card lights up in that team's color, the number rolls, and the word flies up */
  function boom(c, k, from, to){
    const p = c.P[k + "p"], t = ART.team(c.g[k === "a" ? "away" : "home"].t, c.lg), w = SC.score(from, to, c.lg); p.textContent = w; c.n.classList.remove("is-boom", "is-boom-a", "is-boom-h"); void c.n.offsetWidth; c.n.classList.add("is-boom", "is-boom-" + k); clearTimeout(c["t" + k]); c["t" + k] = setTimeout(() => { c.n.classList.remove("is-boom", "is-boom-" + k); p.textContent = ""; }, 2600);
    $("sc-say").textContent = w.replace("+", "") + (w === "+1" ? " point" : /^\+/.test(w) ? " points" : "") + " " + t.nick + ". " + t.nick + " " + to + ", " + ART.team(c.g[k === "a" ? "home" : "away"].t, c.lg).nick + " " + c.g[k === "a" ? "home" : "away"].score + "."; if (S.favs.has(c.lg + ":" + c.g[k === "a" ? "away" : "home"].t)) AR.buzz([20, 40, 20]);
  }

  /* the page: groups of cards. Cards stay the same nodes, so a number can roll from what it was */
  function groups(list, lg){
    const fav = g => S.favs.has(lg + ":" + g.away.t) || S.favs.has(lg + ":" + g.home.t), rank = {in:0, pre:1, post:2, off:3}, by = (a, b) => rank[state(a)] - rank[state(b)] || Date.parse(a.starts) - Date.parse(b.starts), out = [], put = (t, l, cls) => { if (l.length) out.push({t, l, cls:cls || ""}); };
    const rest = list.filter(g => !fav(g)), on = rest.filter(g => state(g) === "in"), yours = list.filter(fav), onn = best(yours.filter(g => state(g) === "in"), lg); put("Your teams", onn.concat(yours.filter(g => state(g) !== "in").sort(by))); put("Live now", best(on, lg), "gmz--live");
    const done = rest.filter(g => state(g) === "post").sort((a, b) => Date.parse(b.starts) - Date.parse(a.starts)), T = AR.now(), news = done.length && !on.length && T - Date.parse(done[0].starts) < 2 * 36e6 && !list.some(g => state(g) === "pre" && !g.tbd && Date.parse(g.starts) - T < 6 * 36e5); if (news) put("Final", done);      /* the day is over and the next kickoff is far away: how it ended comes first, not under fifteen games of the weekend */
    if (lg === "nfl"){ const m = new Map(); rest.filter(g => state(g) === "pre").sort(by).forEach(g => { const w = g.tbd ? "Time not set yet" : AR.windowOf(g.starts); m.set(w, (m.get(w) || []).concat(g)); }); m.forEach((l, w) => put(w, l)); } else put("Coming up", rest.filter(g => state(g) === "pre").sort(by));
    if (!news) put("Final", done); put("Called off", rest.filter(g => state(g) === "off")); return out;
  }
  /* On a laptop every row is full: small groups share a row, and the last four cards of a group go two and two when one would be left alone. In sixths of a row */
  function pack(gs){
    let used = 0, last = null; const close = () => { if (last && used < 6){ last.s += 6 - used; const n = last.l.length; last.w = last.l.map(() => 6 / n); } used = 0; last = null; };
    gs.forEach(x => { const n = x.l.length, live = !!x.cls; if (live || n > 2){ close(); x.s = 6; x.w = x.l.map((_, i) => live ? (n % 2 && i === n - 1 ? 6 : 3) : n % 3 === 1 && i >= n - 4 ? 3 : n % 3 === 2 && i >= n - 2 ? 3 : 2); } else { if (used + n * 2 > 6) close(); x.s = n * 2; x.w = x.l.map(() => 6 / n); used += n * 2; last = x; if (used === 6){ used = 0; last = null; } } }); close();
  }
  /* ---------- a week whose teams nobody knows yet, Wild Card and later: who would play if the season ended today. The seeds are the league's own (the rank in the teams answer) ---------- */
  const nobody = (l, lg) => lg === "nfl" && l.length > 0 && l.every(g => !ART.abbr(g.away.t, lg) && !ART.abbr(g.home.t, lg)), rec = x => x.w + "-" + x.l + (x.d ? "-" + x.d : ""), date = iso => new Intl.DateTimeFormat("en-US", {weekday:"short", month:"short", day:"numeric"}).format(new Date(iso));
  const BIG = {20:["Eight teams left by then", "The top seeds come off the couch for this one."], 21:["Four teams left by then", "Win here and you are in the big one."], 22:["Two seats. Fourteen teams.", "One of these gets the trophy."]};
  function maybe(a, b){
    const n = link("gm gm--if is-pre", "/playoffs"), side = (k, x) => h("div", "gm__s gm__s--" + k, h("span", "gm__m", ART.mark(x.t, "nfl", k === "h"))), who = (k, x) => h("div", "gm__t gm__t--" + k, h("span", "gm__w", el("small", "gm__c", x.city), h("span", "gm__nk", AR.big("", x.nick)), h("span", "gm__rr", el("small", "gm__r", rec(x)))));
    SC.wear(n, {away:a, home:b}, "nfl"); n.append(h("div", "gm__st", el("span", "gm__bg"), side("a", a), side("h", b), h("span", "gm__mid", el("b", "gm__tm", a.rank + " at " + b.rank))), h("div", "gm__ts", who("a", a), who("h", b))); n.setAttribute("aria-label", "Seed " + a.rank + ", the " + a.nick + ", at seed " + b.rank + ", the " + b.nick + ". Play out the season"); return n;
  }
  async function someday(d, box, k){
    const w = Number(d.key), T = await AR.api("teams", {league:"nfl"}, 36e5).catch(() => null); if (S.sig !== k) return; const conf = c => ((T && T.teams) || []).filter(x => x.conf === c && x.rank).sort((a, b) => a.rank - b.rank), C = ["AFC", "NFC"].map(c => [c, conf(c)]).filter(x => x[1].length > 7), days = new Map(); d.games.forEach(g => { const t = date(g.starts); days.set(t, (days.get(t) || []).concat(g)); });
    const when = h("ul", "sc-days", ...[...days].map(([t, l]) => h("li", null, el("b", null, t), el("span", null, l.length > 1 ? AR.plural(l.length, "game") : l[0].tbd ? "Time not set yet" : AR.time(l[0].starts)), l.some(g => g.tv) ? el("small", null, [...new Set(l.map(g => g.tv).filter(Boolean))].join(", ")) : null))), door = l => { const x = l.slice(7).filter(t => !/^out/i.test(t.fate || "")).slice(0, 3).map(t => t.nick); return x.length ? el("p", "sc-door", "Knocking on the door: " + (x.length > 1 ? x.slice(0, -1).join(", ") + " and " + x[x.length - 1] : x[0]) + ".") : null; };
    const go14 = link("btn btn--wide btn--loud is-go", "/playoffs", "Play out the season yourself"), acts = SC.acts(["bracket", "/bracket", "Fill a bracket"], ["squares", "/squares", "Squares"], ["party", "/party", "Bowl party"]), out = []; let i = 0;
    if (BIG[w] || !C.length){ const [t, p] = BIG[w] || ["Nobody knows yet", "The teams show up here once the season is over."], noon = t => new Date(t).setHours(12, 0, 0, 0), left = Math.round((noon(d.games[0].starts) - noon(AR.now())) / 864e5), n = h("section", "pan sbw" + (w === 22 ? " is-bowl" : ""), h("span", "sbw__a", w === 22 ? STK.trophy() : AR.sticker("bracket")), h("div", "sbw__t", el("h2", null, t), el("p", null, p)), left > 0 ? h("div", "sbw__n", el("b", "n", String(left)), left === 1 ? "day" : "days") : null, C.length ? h("div", "sbw__f", ...C.map(([c, l]) => { const r = h("div", "sbw__r", el("small", null, c), ...l.slice(0, 7).map(x => h("span", "sbw__h", ART.mark(x.t, "nfl"), el("b", "n", String(x.rank))))); r.setAttribute("role", "img"); r.setAttribute("aria-label", c + " right now: " + l.slice(0, 7).map(x => x.nick).join(", ")); return r; })) : null); out.push(n, when, go14, acts); }
    else { C.forEach(([c, l]) => { const s = h("section", "sc-g", h("div", "hd", el("h2", null, c + " if it ended today")), h("div", "gmz rise", ...[[7, 2], [6, 3], [5, 4]].map(([a, b]) => { const n = maybe(l[a - 1], l[b - 1]); n.style.setProperty("--i", i++); n.style.setProperty("--w", 2); return n; })), h("div", "sc-bye", ART.mark(l[0].t, "nfl"), h("p", null, el("b", null, "The " + l[0].nick + " get the week off."), door(l)))); s.style.setProperty("--s", 6); out.push(s); }); out.splice(1, 0, go14); out.push(when, acts); }
    box.replaceChildren(...out);
  }
  function draw(moved){
    const d = S.d; if (!d) return; let first_ = FIRST(); S.favs = SC.favs(); const list = d.games || []; if (first_ < 3 && list.filter(g => state(g) === "in").length > 2) first_ = 0;      /* on a phone the board of live games fills the first screen */ const lg = d.league, box = $("sc-list");
    if (nobody(list, lg)){ const k = "someday|" + d.key; word2(); if (S.sig === k) return; S.sig = k; S.cards.clear(); someday(d, box, k); return; }
    if (!list.length){ S.sig = ""; S.cards.clear(); const nx = d.next === undefined ? null : d.next, now = String(S.now[lg] || AR.day()), day = k => k === now ? "today" : k === plus(now, 1) ? "tomorrow" : k === plus(now, -1) ? "yesterday" : DAY({weekday:"long"}, k), say = el("p", "none__nx"), to = nx === null ? null : btn("See " + (lg === "nba" ? day(String(nx)) : WEEK(Number(nx)).replace("Week", "week")), "btn is-go", () => go(nx));
      const n = h("div", "none pan", STK.empty("games"), el("h2", null, "No games" + (lg === "nba" && d.key === now ? " today" : "")), el("p", null, AR.off(lg) || (lg === "nba" ? "Nobody plays. Even legs need a day off." : "Nobody plays this week.")), nx === null ? null : say, h("div", "actions", to, d.prev !== null && d.prev !== undefined ? btn("Games before", "btn btn--ghost", () => go(d.prev)) : null)); box.replaceChildren(n, SC.acts(["call", "/call", "Replay a finish"], ["rundown", "/rundown", "The rundown"], ["mystery", "/games", "Today's games"])); $("sc-sub").textContent = "Quiet out there.";
      if (nx !== null) AR.api("scores", params(lg, nx), 6e4).then(v => { const G = v.games.slice().sort((a, b) => Date.parse(a.starts) - Date.parse(b.starts)), g = G.find(x => state(x) === "pre" && !x.tbd); if (!n.isConnected || !g) return; say.replaceChildren("Back ", el("b", null, AR.near(g.starts, true)), ", " + ART.team(g.away.t, lg).nick + " at " + ART.team(g.home.t, lg).nick + (G.length > 1 ? ". " + G.length + " games " + (lg === "nba" ? "that day." : "that week.") : ".")); }).catch(() => {}); return; }      /* an empty day says when the next one is. Its line has its height from the start, the names come a moment later */
    const gs = groups(list, lg); if (scrollY > 120 && S.sig){ const at = new Map([...box.querySelectorAll(".gm")].map((n, i) => [n.dataset.id, i])), k = g => at.has(g.id) ? at.get(g.id) : 99; gs.forEach(x => { if (x.cls || x.t === "Your teams") x.l.sort((a, b) => k(a) - k(b)); }); }      /* best one first, but nothing is dealt new while somebody reads further down */
    const sig = lg + "|" + d.key + "|" + gs.map(x => x.t + ":" + x.l.map(g => g.id)).join("|"); let i = 0;
    const first = S.sig.split("|").slice(0, 2).join() !== sig.split("|").slice(0, 2).join(), keep = first || scrollY < 120 ? [] : [...box.querySelectorAll(".gm")].map(n => [n, n.getBoundingClientRect(), n.closest(".sc-g")]).filter(([, r, s]) => s && r.bottom > 90 && r.top < innerHeight).map(([n, r, s]) => [n, r.top, s.dataset.t]);
    list.forEach(g => { const k = lg + g.id; let c = S.cards.get(k); if (!c){ c = card(g, lg); S.cards.set(k, c); } paint(c, g, moved === "quiet"); });
    if (sig !== S.sig){ S.sig = sig; pack(gs); const at = document.activeElement, had = box.contains(at);
      box.replaceChildren(...gs.map(x => { const n = h("section", "sc-g", h("div", "hd", el("h2", null, x.t), el("span", "sc-c", AR.plural(x.l.length, "game"))), h("div", "gmz " + x.cls + (first ? " rise" : ""), ...x.l.map((g, j) => { const c = S.cards.get(lg + g.id); c.n.style.setProperty("--i", i++); c.n.style.setProperty("--w", x.w[j]); c.n.classList.toggle("is-close", state(g) === "post" && close(g, lg)); return c.n; }))), only = x.t === "Final" ? onlyClose(x.l, lg, n) : null; if (only) n.querySelector(".sc-c").replaceWith(only); n.style.setProperty("--s", x.s); n.dataset.t = x.t; return n; })); let wide = 0; box.insertBefore(sky(), box.children[gs.findIndex(x => (wide += x.s || 6) >= 6) + 1] || null); if (had && at.isConnected) at.focus({preventScroll:true});
      [...S.cards.keys()].forEach(k => { if (!list.some(g => lg + g.id === k)) S.cards.delete(k); }); todo.clear(); gs.forEach(x => x.l.forEach(g => { const c = S.cards.get(lg + g.id); if (c.P) return; if (first_-- > 0) build(c); else todo.add(c); })); if (todo.size) later_(); clearTimeout(S.lazy); S.lazy = setTimeout(calmly, 2500); }
    const by = keep.filter(([n, , t]) => n.isConnected && n.closest(".sc-g").dataset.t === t).map(([n, y]) => n.getBoundingClientRect().top - y).sort((a, b) => Math.abs(a) - Math.abs(b))[0]; if (Math.abs(by || 0) > .5) scrollBy({top:by, behavior:"instant"});      /* a card got longer or a game moved up, down or to the finals: what you were looking at stays where it is, and nobody is dragged along with a game that ended */
    word2(); const ids = list.flatMap(g => (g.stars || []).map(s => s.id)); if (ids.length) SC.askNums(lg, ids, () => draw("quiet"));
  }
  /* the pictures further down are made one by one while nothing else happens, so scrolling later costs nothing */
  const calmly = () => { const c = [...S.cards.values()].find(c => !c.near && c.n.isConnected); if (c) SC.city(() => { if (near) near.unobserve(c.n); c.n._place(); (window.requestIdleCallback || (f => setTimeout(f, 120)))(calmly); }); };
  /* the door to the map, under the first games */
  function sky(){ if (!S.sky){ const i = el("i", "sc-map__f"); i.innerHTML = '<svg viewBox="0 0 60 14" aria-hidden="true"><path d="M0 8H40" stroke="url(#sc-tr)" stroke-width="2"/><defs><linearGradient id="sc-tr" gradientUnits="userSpaceOnUse" x1="0" x2="40" y1="0" y2="0"><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><path d="M58 7C58 8.500 56 9 54 9H49L44 14H42L44.500 9H41L39 11H37.500L38.500 7.500 37.500 4H39L41 6H44.500L42 0H44L49 6H54C56 6 58 6 58 7Z" fill="#fff"/></svg>'; S.sky = link("sc-map", "/map", i, el("span", "sc-map__s"), h("span", "sc-map__t", el("b", null, "See it on the map"), el("small", null, (new Date(AR.now()).getHours() > 16 ? "Tonight" : "Today") + ", seen from space.")), ico("next")); S.sky.children[1].append(AR.sticker("map")); } return S.sky; }
  function sub(){
    if (S.bad && hot(S.d) && Date.now() - S.okAt > 6e4){ $("sc-sub").textContent = "No new scores since " + AR.time(S.okAt + AR.skew) + ". We keep trying."; return; }      /* old numbers say that they are old */
    if (nobody(S.d.games, S.lg)){ $("sc-sub").textContent = "Nobody knows yet. That is the fun part."; return; }
    const l = S.d.games, on = l.filter(g => state(g) === "in").length, pre = l.filter(g => state(g) === "pre" && !g.tbd).sort((a, b) => Date.parse(a.starts) - Date.parse(b.starts)), done = l.filter(g => state(g) === "post").length, all = String(S.d.key) === String(S.now[S.lg]) ? ["nfl", "nba"].reduce((n, x) => n + (S.live[x] ? S.live[x].games.filter(g => state(g) === "in").length : 0), 0) : on;      /* the board under it shows both leagues */
    $("sc-sub").textContent = on ? (all > on ? all + " on right now." + (pre.length ? " " + AR.plural(pre.length, S.lg.toUpperCase() + " game") + " to come." : "") : AR.plural(on, "game") + " on right now." + (pre.length ? " " + pre.length + " more to come." : "")) : pre.length ? (Date.parse(pre[0].starts) - AR.now() < 4 * 36e5 ? (done ? pre.length > 1 ? "Next up: " : "Last one: " : "First up: ") + ART.team(pre[0].away.t, S.lg).nick + " at " + ART.team(pre[0].home.t, S.lg).nick + "." : "Next one: " + ART.team(pre[0].away.t, S.lg).nick + " at " + ART.team(pre[0].home.t, S.lg).nick + ", " + SC.soon(pre[0].starts) + ".") : done ? all ? "All done here. " + all + " still on in the " + (S.lg === "nfl" ? "NBA." : "NFL.") : (AR.off(S.lg) || "All done.") + " Tap a game for the full story." : l.some(g => g.tbd) ? "The times are not set yet." : "Nothing on.";
  }

  /* ---------- weeks and days ---------- */
  const WEEK = n => n === 19 ? "Wild Card" : n === 20 ? "Divisional" : n === 21 ? "Conference" : n === 22 ? "Super Bowl" : "Week " + n, plus = (day, n) => new Date(Date.parse(day + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10), DAY = (o, d) => new Intl.DateTimeFormat("en-US", Object.assign({timeZone:"UTC"}, o)).format(new Date(d + "T12:00:00Z"));
  function rail(){
    const lg = S.lg, key = String(S.key || (S.d && S.d.key) || S.now[lg] || ""), now = String(S.now[lg] || key), box = $("sc-when"); if (!key) return; const list = [];
    if (lg === "nfl") for (let i = 1; i <= 22; i++) list.push({k:String(i), a:i > 18 ? "Playoffs" : "Week", b:i > 18 ? WEEK(i).replace("Super Bowl", "The Bowl") : String(i), wide:i > 18});
    else { const mid = Math.abs(Date.parse(key) - Date.parse(now)) > 9 * 864e5 ? key : now; for (let i = -9; i <= 9; i++){ const d = plus(mid, i); list.push({k:d, a:d === now ? "Today" : DAY({weekday:"short"}, d), b:DAY({day:"numeric"}, d), say:(d === now ? "Today, " : "") + DAY({weekday:"long"}, d) + ", " + DAY({month:"long"}, d) + " "}); } }
    const at = list.findIndex(x => x.k === key), step = (dir) => { const d = S.d, to = d && String(d.key) === key ? (dir < 0 ? d.prev : d.next) : list[at + dir] && list[at + dir].k, b = btn("", "wh__a", () => go(to)); b.append(ico(dir < 0 ? "back" : "next")); b.disabled = to === null || to === undefined; b.setAttribute("aria-label", dir < 0 ? "Before" : "After"); return b; };
    const r = h("div", "wh__r", ...list.map(x => { const b = btn("", "wh__d" + (x.wide ? " is-wide" : "") + (x.k === now ? " is-now" : ""), () => go(x.k)); const a = el("small", null, x.a); if (x.say) a.setAttribute("aria-hidden", "true"); b.append(a, x.say ? el("span", "sr", x.say) : " ", el("b", null, x.b), x.k === now && !x.say ? el("span", "sr", ", now") : ""); b.tabIndex = x.k === key ? 0 : -1; if (x.k === key) b.setAttribute("aria-current", "true"); return b; })), old = box.querySelector(".wh__r"), was = old ? old.scrollLeft : null, focus = box.contains(document.activeElement) ? document.activeElement.className.includes("wh__a") ? [...box.children].indexOf(document.activeElement) : "day" : null;
    if (at < 0 && r.children[0]) r.children[0].tabIndex = 0;
    r.addEventListener("keydown", e => { const l = [...r.children], i = l.indexOf(document.activeElement), to = {ArrowLeft:i - 1, ArrowRight:i + 1, Home:0, End:l.length - 1}[e.key]; if (i < 0 || to === undefined || !l[to]) return; e.preventDefault(); l.forEach((b, n) => { b.tabIndex = n === to ? 0 : -1; }); l[to].focus(); });      /* one stop on the Tab way, arrows inside */
    box.replaceChildren(step(-1), r, step(1)); box.setAttribute("aria-label", lg === "nfl" ? "Pick a week" : "Pick a day"); const cur = r.querySelector('[aria-current="true"]'); if (cur){ const x = cur.offsetLeft - r.clientWidth / 2 + cur.offsetWidth / 2; if (was !== null) r.scrollLeft = was; if (was === null || AR.CALM.matches || S.railFor !== lg) r.scrollLeft = x; else r.scrollTo({left:x, behavior:"smooth"}); } S.railFor = lg;
    if (focus === "day" && cur) cur.focus({preventScroll:true}); else if (typeof focus === "number" && box.children[focus]) box.children[focus].focus({preventScroll:true});
  }
  function go(key){ if (key === null || key === undefined) return; S.key = String(key); S.other = S.other || null; bones(); url(); rail(); load(true); }
  const url = () => { const u = new URL(location.href); u.search = ""; u.searchParams.set("league", S.lg); if (S.key && String(S.key) !== String(S.now[S.lg])) u.searchParams.set(keyOf(S.lg), S.key); history.replaceState(null, "", u.pathname + u.search); };
  const bones = () => { S.d = null; S.sig = ""; S.cards.clear(); const one = () => { const n = h("div", "gm gm--skel", el("div", "gm__st skel"), h("div", "gm__sk", el("i", "skel"), el("i", "skel")), h("div", "gm__sk gm__sk--b", el("i", "skel"))); n.setAttribute("aria-hidden", "true"); return n; }; $("sc-list").replaceChildren(h("div", "gmz gmz--first", one(), one(), one(), one())); };

  /* ---------- the board: what is on in both leagues in one glance, the best one first and why. A row stays the same node, so it can slide, flash and count ---------- */
  const drama = (g, lg) => SC.drama(g, lg, SC.mine(S.picks, g, lg), S.favs.has(lg + ":" + g.away.t) || S.favs.has(lg + ":" + g.home.t));
  /* Best first, but a row does not change places for a few points: eight to a step, and who was higher stays higher */
  function best(l, lg){ const at = S.place = S.place || {}, w = l.map(x => { const g = x.g || x, k = (x.lg || lg) + g.id, d = x.d || drama(g, x.lg || lg); return {x, k, d, s:Math.round(d.n / 8)}; }).sort((a, b) => b.s - a.s || (at[a.k] === undefined || at[b.k] === undefined ? b.d.n - a.d.n : at[a.k] - at[b.k])); return w.map((y, i) => { at[y.k] = i; return y.x; }); }
  function row(g, lg){
    const b = {n:SC.wear(link("bug", SC.href(g, lg)), g, lg), lg, g:null}, side = (k, t) => { b[k] = el("b", "n bug__n"); b[k + "p"] = el("i", "bug__p"); return h("span", "bug__s bug__s--" + k, h("span", "bug__m", ART.mark(t, lg, k === "h")), h("span", "bug__v", b[k], h("small", null, t, b[k + "p"]))); };
    b.why = el("b", "bug__y"); b.also = el("small", "bug__o"); b.tv = el("span", "bug__go"); b.n.append(el("i", "bug__f"), side("a", g.away.t), h("span", "bug__c", b.why, b.also, b.tv), side("h", g.home.t)); return b;
  }
  function paintRow(b, x, first){
    const g = x.g, lg = x.lg, was = b.g, heat = SC.heat(g, lg); b.g = g; b.n.className = "bug" + (first ? " bug--top" : "") + (heat > 1 ? " is-hot" : "") + (x.d.me ? " is-me" : "") + (first && heat > 1 ? " is-beat" : "");
    [["a", g.away, was && was.away], ["h", g.home, was && was.home]].forEach(([k, t, w]) => { const v = t.score || 0; if (w && v !== w.score && w.score !== null){ AR.roll(b[k], w.score, v); if (v > w.score) cheer(b, k, SC.score(w.score, v, lg)); } else b[k].textContent = String(v); b[k].classList.toggle("is-low", v < ((k === "a" ? g.home : g.away).score || 0)); has(b[k + "p"], g.poss === t.t); });
    const s = [x.d.why, x.d.also, g.clock, g.tv, first, x.d.me].join("|"); if (b.s !== s){ b.s = s; b.why.replaceChildren(...(x.d.me ? [ico("slip")] : heat > 1 ? [SC.flame()] : []), x.d.why); const tv = String(g.tv || "").split(",")[0]; b.also.textContent = [first && x.d.also ? x.d.also : x.d.why.startsWith(g.clock) ? "" : first && heat ? "" : g.clock, first ? "" : tv].filter(Boolean).join(" · "); b.tv.hidden = !first || !tv; b.tv.replaceChildren(...(first && tv ? [ico("tv"), "Put on " + tv] : [])); }      /* which one to switch to, and where */
  }
  /* Somebody scored: the row lights up. A touchdown runs the whole row over */
  function cheer(b, k, w){
    if (document.hidden) return; b.n.style.setProperty("--c", k === "a" ? "var(--at)" : "var(--ht)"); const f = b.n.querySelector(".bug__f"); f.classList.remove("is-on"); void f.offsetWidth; f.classList.add("is-on"); if (w !== "Touchdown") return;
    const t = b.g[k === "a" ? "away" : "home"].t, n = h("span", "bug__td", h("span", null, ART.mark(t, b.lg, k === "h")), el("b", null, "Touchdown")); n.style.setProperty("--c", k === "a" ? "var(--a)" : "var(--h)"); n.setAttribute("aria-hidden", "true"); b.n.append(n); setTimeout(() => n.remove(), 2700); try { AR.snd("crowd"); } catch (_) {}
  }
  /* The board on top gets a row more or less while you read further down: what you read stays where it is */
  function strip(first){      /* first: nothing was there before, so there is nothing to hold in its place (asking where things are costs a whole layout) */
    const n = !first && scrollY > 120 ? [...document.querySelectorAll("#sc-list .gm")].find(x => x.getBoundingClientRect().bottom > 90) : null, y = n ? n.getBoundingClientRect().top : 0; board(); if (!n || !n.isConnected) return; const by = n.getBoundingClientRect().top - y; if (Math.abs(by) > .5) scrollBy({top:by, behavior:"instant"});
  }
  function board(){
    const box = $("sc-live"); let all = []; [S.lg, S.lg === "nfl" ? "nba" : "nfl"].forEach(lg => { const d = S.live[lg]; if (d) d.games.filter(g => state(g) === "in").forEach(g => all.push({g, lg, k:lg + g.id, d:drama(g, lg)})); }); const guest = all.filter(x => x.lg !== S.lg); if (guest.length === all.length) all = []; under(all.length ? null : best(guest)[0], guest.length); const here = all.length > 0 && all.length < 3 && all.every(x => x.lg === S.lg && S.d && S.d.games.some(g => g.id === x.g.id)); if (here) all = [];      /* one or two are already the first cards: nothing is shown twice */
    if (!all.length){ S.bugs = null; if (here){ S.soon = ""; box.hidden = true; box.replaceChildren(); } else soon(box); word2(); return; } all = best(all); const own = all.filter(x => x.lg === S.lg), other = all.filter(x => x.lg !== S.lg), more = other.splice(own.length ? 2 : 1).length; all = own.concat(other); box.hidden = false; S.soon = "";      /* the league you picked is all there, of the other one only the best */
    if (!S.bugs){ S.bugs = new Map(); box.replaceChildren(h("div", "lv__h", el("i", "livedot"), el("h2", null, "Live now"), el("small", null, all.length > 1 ? "Best one first" : "")), el("div", "bd")); } const bd = box.querySelector(".bd"), say = box.querySelector(".lv__h small"), t = more ? more + " more in the " + other[0].lg.toUpperCase() : all.length > 1 ? "Best one first" : ""; if (say.textContent !== t) say.textContent = t;
    all.forEach((x, i) => { let b = S.bugs.get(x.k); if (!b){ b = row(x.g, x.lg); S.bugs.set(x.k, b); } paintRow(b, x, !i); }); [...S.bugs.keys()].forEach(k => { if (!all.some(x => x.k === k)) S.bugs.delete(k); });
    const to = all.map(x => S.bugs.get(x.k).n); if (to.length !== bd.children.length || to.some((n, i) => bd.children[i] !== n)){ const old = new Map([...bd.children].map(n => [n, n.offsetTop])), at = document.activeElement; bd.replaceChildren(...to); if (at && bd.contains(at)) at.focus({preventScroll:true}); if (!AR.CALM.matches) to.forEach(n => { const y = old.has(n) ? old.get(n) - n.offsetTop : 0; if (y && n.animate) n.animate([{transform:"translateY(" + y + "px)"}, {transform:"none"}], {duration:460, easing:"cubic-bezier(.2,.8,.2,1)"}); }); }
    word2();
  }
  /* The league you picked comes first. When only the other one plays, its best game is one thin row under the first card, and a green dot sits on its name in the switch */
  function under(x, n){
    [...$("sc-lg").querySelectorAll("button")].forEach((b, i) => b.classList.toggle("is-on", n > 0 && S.lg === (i ? "nfl" : "nba"))); const f = S.far; if (f && (!x || f.k !== x.k)){ f.n.remove(); S.far = null; } if (!x) return;
    if (!S.far){ const b = row(x.g, x.lg), say = el("small"); S.far = {k:x.k, b, say, n:h("section", "lv lv--far", h("div", "lv__h", el("i", "livedot"), el("h2", null, "On in the " + x.lg.toUpperCase()), say), b.n)}; }
    paintRow(S.far.b, x, false); const t = n > 1 ? AR.plural(n - 1, "more game") : ""; if (S.far.say.textContent !== t) S.far.say.textContent = t; tuck();
  }
  /* everything here is over and the other league still plays: live comes before final, not under sixteen of them */
  function tuck(){ const f = S.far, box = $("sc-list"), one = box.querySelector(".sc-g"); if (f && one && one.dataset.t === "Final"){ if (one.previousElementSibling !== f.n) one.before(f.n); return; } const g = innerWidth < 760 && box.querySelector('.sc-g:first-child:not([data-t="Final"]) .gm'), at = g || (S.sky && S.sky.parentNode === box ? S.sky.previousElementSibling === (f && f.n) ? f.n.previousElementSibling : S.sky.previousElementSibling : box.firstElementChild); if (f && at && at.nextElementSibling !== f.n) at.after(f.n); }
  /* Nothing on yet, but soon: the clock runs, and there is something to do until then */
  function soon(box){
    const l = (S.far ? [S.lg] : ["nfl", "nba"]).flatMap(lg => (S.live[lg] ? S.live[lg].games : []).filter(g => state(g) === "pre" && !g.tbd && Date.parse(g.starts) - AR.now() < 4 * 36e5 && Date.parse(g.starts) > AR.now() - 20 * 6e4).map(g => ({g, lg}))).sort((x, y) => (y.lg === S.lg) - (x.lg === S.lg) || Date.parse(x.g.starts) - Date.parse(y.g.starts)), one = l[0], late = !!one && Date.parse(one.g.starts) <= AR.now(); box.hidden = !one; const sig = one ? one.g.id + (late ? " now" : "") : ""; if (S.soon === sig && box.childNodes.length) return; S.soon = sig; if (!one) return void box.replaceChildren();
    const {g, lg} = one, n = l.filter(x => x.g.starts === g.starts).length, q = "?id=" + encodeURIComponent(g.id) + "&league=" + lg;
    box.replaceChildren(h("div", "lv__h", el("h2", null, (lg === "nfl" ? "Kickoff" : "Tip off") + (late ? "" : " in")), late ? el("b", "n lv__t", "Any second now") : AR.count(el("b", "n lv__t"), g.starts, () => load(true)), el("small", null, n > 1 ? AR.plural(n, "game") + " at once" : ART.team(g.away.t, lg).nick + " at " + ART.team(g.home.t, lg).nick)), SC.acts(["slips", "/slips?league=" + lg, "Get your picks in"], ["squares", "/squares" + q, "Fill the squares"], ["bingo", "/bingo" + q, "Grab a bingo card"]));
  }
  /* your picks on top, the moments, and what you missed (ride.js). Both leagues and the picks have to be here once, so that a break is told in one go. Before that the bar shows what this phone knew last */
  function ride(){ if (!window.RIDE) return; const games = ["nfl", "nba"].flatMap(lg => S.live[lg] ? S.live[lg].games.map(g => ({g, lg})) : []), ready = S.picked && S.sided; S.rides = RIDE.look({bar:$("rd"), back:$("rd-back"), picks:ready ? S.picks : RIDE.kept(12 * 36e5), games, fresh:ready, old:!ready}); document.body.classList.toggle("has-rd", !$("rd").hidden && games.some(x => state(x.g) === "in")); sum(); }
  /* everything is over and the next one is far away: the day in one look */
  function sum(){ const d = S.d, box = $("sc-sum"), t = AR.now(), quiet = d && String(d.key) === String(S.now[S.lg]) && !d.games.some(g => state(g) === "in" || (state(g) === "pre" && !g.tbd && Date.parse(g.starts) - t < 3 * 36e5)), done = quiet ? d.games.filter(g => state(g) === "post").length : 0, old = quiet && !done && S.lg === "nba" && d.prev ? eve(String(d.prev)) : null, sig = quiet ? S.lg + d.key + done + (old ? "eve" + old.length : "") + (S.rides || []).map(x => x.o.s).join() : ""; if (S.sumSig === sig) return; S.sumSig = sig; const n = quiet && window.RIDE ? old ? RIDE.sum(old, S.lg, S.rides, () => go(d.prev)) : RIDE.sum(d.games, S.lg, S.rides) : null; box.hidden = !n; box.replaceChildren(...(n ? [n] : [])); }
  /* Basketball in the morning: today has not begun, and "who won?" means last night. One question more, once: those results never change again */
  function eve(key){ const E = S.eve; if (E && E.key === key) return E.games; S.eve = {key, games:null}; AR.api("scores", params("nba", key), 6e5).then(v => { if (S.eve.key !== key) return; S.eve.games = v.games || []; sum(); }).catch(() => { S.eve = null; }); return null; }
  function word2(){ if (S.d) sub(); const n = document.querySelector("#sc-list .gmz--live"), t = n && n.parentNode.querySelector("h2"); if (t) t.textContent = $("sc-live").hidden ? "Live now" : S.lg === "nba" ? "On the court" : "On the field"; }      /* the strip above already says Live now */
  S.live = {};

  /* ---------- asking ---------- */
  async function load(loud){
    const lg = S.lg, key = S.key, turn = ++S.busy; S.at = Date.now();
    try {
      const d = await AR.api("scores", params(lg, key), loud ? 5e3 : 9e3); if (turn !== S.busy) return; S.okAt = Date.now(); S.bad = false; if (!key){ S.now[lg] = String(d.key); S.key = null; } if (String(d.key) === String(S.now[lg])) S.live[lg] = d; const first = !S.d; let later = false; S.d = d; draw(first ? "quiet" : undefined); if (first || S.railKey !== lg + d.key + S.now[lg]){ S.railKey = lg + d.key + S.now[lg]; later = true; } strip(first); if (later) first ? requestAnimationFrame(() => setTimeout(rail, 0)) : rail(); ride();      /* the rail measures itself: that makes the browser work out the whole page. So the first time it comes after the first picture, its place is there already */
      if (first) SC.picks().then(p => { S.picks = p; S.picked = true; if (p.length){ draw("quiet"); strip(); } ride(); }); fill(d, lg);
    } catch (e) {
      if (turn !== S.busy) return; if (S.d){ S.bad = true; sub(); return; }      /* what is on the page stays, the next look comes by itself */
      const again = btn("Try again", "btn is-go", () => { bones(); load(true); }), strip = $("sc-live"); if (strip.querySelector(".lv__w")) strip.hidden = true; $("sc-list").replaceChildren(h("div", "none pan", STK.empty("oops"), el("h2", null, "No signal"), el("p", null, EX.why(e)), h("div", "actions", again))); $("sc-sub").textContent = "The scoreboard went dark."; rail();
    }
  }
  /* An nba card whose last play is only "foul": look into the game once for one that means something, two games a turn */
  async function fill(d, lg){ if (lg !== "nba") return; const l = d.games.filter(g => state(g) === "in" && !SC.lastPlay(g, lg)).slice(0, 2); for (const g of l) try { const x = await AR.api("game", {league:lg, id:g.id}, 6e4); if (SC.lastPlay(g, lg, x.plays)){ S.filled = (S.filled || 0) + 1; draw("quiet"); } } catch (_) {} }
  /* the other league, for the board, and today of this league while another day is open */
  async function aside(){ const o = S.lg === "nfl" ? "nba" : "nfl", ask = async lg => { try { const d = await AR.api("scores", params(lg), 13e3); S.live[lg] = d; if (!S.now[lg]){ S.now[lg] = String(d.key); if (lg === S.lg) rail(); } } catch (_) {} }; await Promise.all([ask(o), S.key && String(S.key) !== String(S.now[S.lg]) ? ask(S.lg) : null]); S.sided = true; strip(); ride(); S.asideAt = Date.now(); }
  const hot = d => !!d && d.games.some(g => state(g) === "in" || (state(g) === "pre" && !g.tbd && Date.parse(g.starts) < AR.now() + 60e3 && Date.parse(g.starts) > AR.now() - 3600e3));
  setInterval(() => { if (document.hidden) return; const t = Date.now(); if (t - S.at >= (hot(S.d) ? 15e3 : 60e3) - 400) load(); if (t - (S.asideAt || t) >= (hot(S.live.nfl) || hot(S.live.nba) ? 15e3 : 60e3) - 400){ S.asideAt = t; aside(); } if (S.picks.some(SC.open) && t - (S.pickAt || t) > 45e3){ S.pickAt = t; SC.picks().then(p => { S.picks = p; draw("quiet"); strip(); ride(); }); } S.pickAt = S.pickAt || t; }, 1000);
  document.addEventListener("visibilitychange", () => { if (document.hidden || Date.now() - S.at <= 14e3) return; const p = S.picks.some(SC.open) && Date.now() - (S.pickAt || 0) > 45e3; S.sided = false; if (p) S.pickAt = Date.now(); Promise.all([load(), p && SC.picks().then(p => { S.picks = p; })]).then(aside); });      /* back after a break: first everything new, then one story about it (ride) */
  addEventListener("storage", e => { if (e.key === "exile_teams"){ draw("quiet"); strip(); } });

  /* the reel, every touchdown as a cartoon. The number on it: games that are on and have points you have not been to the reel for. Costs no question, reel.js wrote down what was known when you were there */
  function reel(d, lg){
    const a = $("sc-reel"); if (!a) return; a.href = "/reel?league=" + lg; if (!a.querySelector("svg")) a.firstElementChild.append(AR.sticker("reel")); const was = (AR.store.get("reel") || {}).pts || {}, n = d.games.filter(g => state(g) === "in" && g.away.score + g.home.score > (was[g.id] || 0)).length, b = a.querySelector("b"); if ((b ? b.textContent : "") === (n ? String(n) : "")) return;
    if (b) b.remove(); if (n){ a.append(el("b", null, String(n))); a.setAttribute("aria-label", "The reel, new plays from " + n + (n === 1 ? " game" : " games")); } else a.removeAttribute("aria-label");
  }
  if ($("sc-reel")) $("sc-reel").firstElementChild.append(AR.sticker("reel")); setInterval(() => { if (S.d && !document.hidden) reel(S.d, S.lg); }, 1500);

  S.favs = SC.favs(); if (S.key && !(S.lg === "nba" ? /^\d{4}-\d\d-\d\d$/ : /^\d{1,2}$/).test(S.key)) S.key = null;
  $("sc-lg").replaceChildren(AR.leagues(S.lg, k => { S.lg = k; S.key = null; S.d = null; bones(); url(); $("sc-when").replaceChildren(el("i", "wh__a skel"), h("span", "wh__sk", el("i", "skel"), el("i", "skel"), el("i", "skel"), el("i", "skel")), el("i", "wh__a skel")); load(true); aside(); }));
  load(true); setTimeout(aside, 500);
})();
