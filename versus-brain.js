/* The brain of Who you got? (/versus): which numbers fight, who wins a round, which two men make a good fight, the lines and the link. No page in here, so a test can run it with node.
     VX.kind(lg, pos)            what kind of player he is. Only two of the same kind can fight: "nba", or QB RB WR (tight ends too) K P DEF OL
     VX.fight(x, y, lg)          x and y are answers of the server (a=player). {rounds:[{k, word, note, low, a:{v, say, rank}, b:{..}, win:1|2|0, tug}], A, B, up, notes, kind, year}
                                 A season's total only counts when both played the same number of games, otherwise it is per game, and the note says so. A number one of them does not have is no round
     VX.today(pool, lg, day)     the fight of the day, the same two for everybody: famous, the same kind, close on paper
     VX.classics(pool, lg, day)  [{k, title, a, b}] the old arguments with today's players
     VX.next(pool, lg, seen, dice)   another good one, not one of seen
     VX.foe(pool, lg, id)        the best opponent for one man
     VX.intro(a, b, lg, title)   one true line for the announcer
     VX.SAY                      what somebody shouts with his pick. Never change a k, old links point at it
     VX.pack(f)  VX.open(text)   {id, lg, a, b, end, n, votes:[{id, by, s:0|1, q, r}]} as text and back. n: the bell rings by itself when so many are in. Nothing in a text from outside is believed
     VX.join(theirs, mine)       the same fight from two phones. One vote for each phone: the later change (r) counts, then theirs
     VX.count(f)  VX.over(f)  VX.final(f, A, B)   who has whom, is it over, and what there is to say about it
   Rounds, lines and endings are about the pick and the friend, never about a player's body, family, money or injuries. */
(root => {
  "use strict";
  const DAY = 864e5, num = v => typeof v === "number" && Number.isFinite(v) ? v : null, MOST = 40, LONG = 14;
  const hash = s => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.codePointAt(0), 16777619); a ^= a >>> 13; a = Math.imul(a, 1540483477); return (a ^ a >>> 15) >>> 0; };
  const rng = w => { let a = hash(w); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");

  /* ---------- what fights what ---------- */
  const kind = (lg, pos) => lg === "nba" ? "nba" : /^(QB|K|P)$/.test(pos) ? pos : /^(RB|FB)$/.test(pos) ? "RB" : /^(WR|TE)$/.test(pos) ? "WR" : /^(OT|OG|G|C|T|LS|OL)$/.test(pos) ? "OL" : "DEF";
  /* [key, word, how it is counted, more]. sum: a season's number, per game when they did not play the same number of games. avg: a number that is fair as it is */
  const T = ["TEAM", "Team record", "team"], ROUNDS = {
    nba:[["PTS", "Points", "game"], ["REB", "Rebounds", "game"], ["AST", "Assists", "game"], ["3PM", "Threes", "game"], ["STL", "Steals", "game"], ["BLK", "Blocks", "game"], ["FG%", "Shooting", "pct", "of his shots go in"], ["FT%", "Free throws", "pct", "at the line"], T],
    QB:[["PASS YDS", "Passing yards", "sum"], ["PASS TD", "Touchdown passes", "sum"], ["INT", "Interceptions", "low"], ["CMP%", "Completions", "pct", "of his throws land"], ["RTG", "Passer rating", "avg"], ["RUSH YDS", "Yards on foot", "sum"], ["RUSH TD", "Touchdowns on foot", "sum"], ["L5 PASS YDS", "Last five games", "last", "passing yards a game"], T],
    RB:[["RUSH YDS", "Rushing yards", "sum"], ["YPC", "Yards a carry", "avg"], ["RUSH TD", "Rushing touchdowns", "sum"], ["REC", "Catches", "sum"], ["REC YDS", "Receiving yards", "sum"], ["REC TD", "Touchdown catches", "sum"], ["ALL YDS", "All his yards", "sum"], ["L5 ALL YDS", "Last five games", "last", "yards a game, all in"], T],
    WR:[["REC YDS", "Receiving yards", "sum"], ["REC", "Catches", "sum"], ["REC TD", "Touchdown catches", "sum"], ["YPR", "Yards a catch", "avg"], ["CATCH%", "Hands", "pct", "of the balls to him"], ["L5 REC YDS", "Last five games", "last", "receiving yards a game"], T],
    K:[["FG", "Field goals", "sum"], ["FG RATE", "Accuracy", "pct", "of his kicks are good"], ["LONG", "Longest kick", "yds"], ["XP", "Extra points", "sum"], T],
    P:[["AVG", "Yards a punt", "avg"], ["IN 20", "Inside the 20", "sum"], T],
    DEF:[["TKL", "Tackles", "sum"], ["SACK", "Sacks", "sum"], ["INT", "Interceptions", "sum"], ["PD", "Passes broken up", "sum"], ["TFL", "Tackles for loss", "sum"], ["FF", "Forced fumbles", "sum"], T],
    OL:[]
  };
  const bag = (d, year) => {      /* all his numbers of one season under one roof, with the ones that are worked out from two others */
    const s = {}, r = {}; if (year){ const y = (d.years || []).find(x => x.year === year); Object.assign(s, y && y.s); } else (d.season || []).forEach(x => { if (num(x.v) !== null){ s[x.k] = x.v; r[x.k] = x.rank || null; } });
    const div = (a, b) => num(s[a]) !== null && s[b] > 0 ? s[a] / s[b] * 100 : null; s["CATCH%"] = div("REC", "TGT"); s["FG RATE"] = div("FG", "FGA"); if (num(s["RUSH YDS"]) !== null) s["ALL YDS"] = s["RUSH YDS"] + (s["REC YDS"] || 0);
    if (!year){ const l = (d.last || []).slice(0, 5), mean = f => { const v = l.map(g => f(g.s || {})).filter(x => num(x) !== null); return v.length >= 3 ? v.reduce((a, b) => a + b, 0) / v.length : null; }; s["L5 PASS YDS"] = mean(x => x["PASS YDS"]); s["L5 REC YDS"] = mean(x => x["REC YDS"]); s["L5 ALL YDS"] = mean(x => num(x["RUSH YDS"]) === null && num(x["REC YDS"]) === null ? null : (x["RUSH YDS"] || 0) + (x["REC YDS"] || 0)); }
    return {s, r, gp:s.GP || 0};
  };
  const comma = (v, dec) => (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("en-US", {minimumFractionDigits:dec, maximumFractionDigits:dec});
  /* two numbers side by side, with as many places behind the point as it takes to see who has more */
  const both = (x, y, dec) => { for (let d = dec; ; d++){ const a = comma(x, d), b = comma(y, d); if (a !== b || x === y || d > 2) return [a, b]; } };
  function fight(x, y, lg){
    const k = kind(lg, x.p.pos), same = k === kind(lg, y.p.pos); let X = bag(x), Y = bag(y), year = ""; const notes = [], last = d => d.p.last || d.p.name;
    if (same && (!X.gp || !Y.gp)){      /* one of them has not played yet this season: then the last season both of them played counts for both */
      const had = d => (d.years || []).filter(q => q.s && q.s.GP).map(q => q.year), yr = had(x).find(q => had(y).includes(q)); if (yr && (X.gp || Y.gp || had(x).length)){ year = yr; X = bag(x, yr); Y = bag(y, yr); }
    }
    const g = X.gp === Y.gp, rounds = !same || !X.gp || !Y.gp ? [] : ROUNDS[k].map(([key, word, how, more]) => {
      let a, b, note = more || "", dec = 1; const t = how === "team";
      if (t){ const pc = d => d.team && d.team.w + d.team.l > 0 ? (d.team.w + (d.team.d || 0) / 2) / (d.team.w + d.team.l + (d.team.d || 0)) : null; a = year ? null : pc(x); b = year ? null : pc(y); if (x.p.t && x.p.t === y.p.t) return null; note = "his team this season"; } else { a = num(X.s[key]); b = num(Y.s[key]); }
      if (a === null || b === null || !t && !a && !b) return null; const low = how === "low", per = (how === "sum" || low) && !g; if (per){ a /= X.gp; b /= Y.gp; }
      if (how === "sum" || low) note = per ? "a game" : year ? "in " + year : "this season"; else if (how === "game") note = "a game"; else if (how === "avg") note = "on average"; else if (how === "yds") note = "yards"; if (low) note += ", fewer is better";
      if ((how === "sum" || low) && !per) dec = Number.isInteger(a) && Number.isInteger(b) ? 0 : 1; if (how === "yds") dec = 0;
      const rec = d => d.team.w + " and " + d.team.l + (d.team.d ? " and " + d.team.d : ""), [sa, sb] = t ? [rec(x), rec(y)] : both(a, b, dec), win = a === b || sa === sb && !t ? 0 : (a > b) !== low ? 1 : 2, pct = how === "pct" ? "%" : "", gap = Math.abs(a - b) / Math.max(1e-9, Math.abs(a) + Math.abs(b));
      return {k:key, word, note, low, per, a:{v:a, say:sa + pct, rank:year ? null : X.r[key] || null}, b:{v:b, say:sb + pct, rank:year ? null : Y.r[key] || null}, win, tug:win ? Math.min(.43, .07 + gap * (t ? .8 : 1.7)) * (win === 1 ? 1 : -1) : 0};      /* tug: how far the rope moves, from the middle to his side */
    }).filter(Boolean);
    const A = rounds.filter(r => r.win === 1).length, B = rounds.filter(r => r.win === 2).length, st = d => String(d.p.status || "").toLowerCase();
    if (year) notes.push((X.gp && !bag(x).gp ? last(x) : last(y)) + " has not played yet this season, so these are the numbers from " + year + "."); else if (rounds.length && !g && lg === "nfl") notes.push(last(x) + " played " + X.gp + " games, " + last(y) + " " + Y.gp + ". So it goes by the game."); else if (rounds.length && Math.min(X.gp, Y.gp) < Math.max(X.gp, Y.gp) * .55){ const f = X.gp < Y.gp; notes.push("Only " + Math.min(X.gp, Y.gp) + (Math.min(X.gp, Y.gp) === 1 ? " game" : " games") + " from " + last(f ? x : y) + " so far. Keep that in mind."); }
    [x, y].forEach(d => { if (/^(out|ir|injured reserve|susp|suspended|suspension)$/.test(st(d)) && bag(d).gp && !year) notes.push(last(d) + " is out right now. The games he played still count."); else if (d.p.exp === 1 && rounds.length) notes.push("First season for " + last(d) + ". All of this is new to him."); });
    if (!same) notes.push("They do different jobs. The numbers can not settle this one, you can."); else if (!rounds.length) notes.push(k === "OL" ? "Nobody counts what linemen do. So this one is all yours." : "No numbers to compare yet. So this one is all yours.");
    return {rounds, A, B, up:Math.sign(A - B), notes:notes.slice(0, 2), kind:k, year};
  }

  /* ---------- a man from the daily pool as an answer of the server, good enough to see if a fight is close ---------- */
  const NAME = {nba:{pts:"PTS", reb:"REB", ast:"AST", tpm:"3PM", stl:"STL", blk:"BLK", fg:"FG%", tp:"3P%", ft:"FT%"}, nfl:{passYds:"PASS YDS", passTD:"PASS TD", int:"INT", rushYds:"RUSH YDS", rushTD:"RUSH TD", rec:"REC", recYds:"REC YDS", recTD:"REC TD", tkl:"TKL", sacks:"SACK", fgm:"FG"}};
  const thin = (r, lg) => ({p:{pos:r.pos, last:r.last, t:r.t, exp:r.exp}, season:Object.entries(NAME[lg]).filter(([a]) => num((r.s || {})[a]) !== null).map(([a, k]) => ({k, v:r.s[a]})).concat([{k:"GP", v:(r.s || {}).gp || 0}])});
  /* how close it is on paper, from 0 (nobody leads) to 1. The same rounds without the words: a phone does this a thousand times for one good fight */
  const FAST = {nba:["pts", "reb", "ast", "tpm", "stl", "blk", "fg", "ft"], QB:["passYds", "passTD", "-int", "rushYds", "rushTD"], RB:["rushYds", "rushTD", "rec", "recYds", "recTD"], WR:["recYds", "rec", "recTD"], K:["fgm"], P:[], DEF:["tkl", "sacks", "int"], OL:[]};
  const paper = (a, b, lg) => { const x = a.s || {}, y = b.s || {}, by = lg === "nba" ? [1, 1] : [x.gp || 1, y.gp || 1]; let up = 0, n = 0; FAST[kind(lg, a.pos)].forEach(k => { const m = k[0] === "-" ? -1 : 1, q = m < 0 ? k.slice(1) : k, d = (x[q] || 0) / by[0] - (y[q] || 0) / by[1]; if (x[q] === undefined && y[q] === undefined) return; n++; up += Math.sign(d) * m; }); return n ? Math.abs(up) / n : 1; };
  const key = (lg, a, b) => lg + ":" + [String(a), String(b)].sort().join("-");
  const group = (r, lg) => lg === "nba" ? r.pos : r.pos === "TE" ? "TE" : kind(lg, r.pos);

  /* ---------- who fights whom ---------- */
  const fit = pool => { const most = Math.max(1, ...pool.map(r => (r.s || {}).gp || 0)); return pool.filter(r => r.t && ((r.s || {}).gp || 0) >= most * .4 && r.last); };
  const pairs = (list, ok) => { const out = []; for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (ok(list[i], list[j])) out.push([list[i], list[j]]); return out; };
  const worth = (a, b, lg) => (a.fame + b.fame) / 2 - Math.abs(a.fame - b.fame) * .45 - paper(a, b, lg) * 34;
  const like = (a, b, lg) => a.id !== b.id && (lg === "nba" ? a.pos === b.pos || Math.min(a.fame, b.fame) >= 88 : group(a, lg) === group(b, lg));
  const best = (list, lg, n) => list.map(p => [worth(p[0], p[1], lg), p]).sort((x, y) => y[0] - x[0] || (x[1][0].id + x[1][1].id < y[1][0].id + y[1][1].id ? -1 : 1)).slice(0, n).map(x => x[1]);
  const turn = (p, dice) => dice() < .5 ? p : [p[1], p[0]], WEEK = ["QB", "RB", "WR", "QB", "WR", "DEF", "TE"];
  const loud = (a, b) => b.fame - a.fame || (a.id < b.id ? -1 : 1);
  /* the two of the day: every pair that would do throws a dice of its own, the better the fight the bigger the dice, the highest wins. So a list that moves a little during the day hardly ever changes the fight */
  function today(pool, lg, day){
    const l = fit(pool), wd = new Date(day + "T12:00:00Z").getUTCDay(); let c = lg === "nba" ? l.slice().sort(loud).slice(0, 26) : l.filter(r => group(r, lg) === WEEK[wd]).sort(loud).slice(0, /TE|DEF/.test(WEEK[wd]) ? 6 : 11);
    if (c.length < 2) c = l.slice().sort(loud).slice(0, 20); const two = pairs(c, (a, b) => like(a, b, lg) && a.t !== b.t), all = best(two, lg, Math.max(3, Math.min(lg === "nba" ? 48 : 16, Math.ceil(two.length * .4)))), top = all.map((p, i) => { const h = hash("versus " + day + " " + key(lg, p[0].id, p[1].id)); return [-((all.length - i) ** 1.6) / Math.log((h + 1) / 4294967298), p, h]; }).sort((x, y) => y[0] - x[0])[0];
    if (!top) return null; const [a, b] = top[1][0].id < top[1][1].id ? top[1] : [top[1][1], top[1][0]]; return top[2] % 2 ? [a, b] : [b, a];
  }
  const CITY = {LAL:"LA", LAC:"LA", LAR:"LA", NY:"New York", BKN:"New York", NYG:"New York", NYJ:"New York"}, MVP = r => (r.won || []).includes("MVP"), sq = (a, b) => a.fame + b.fame;
  /* [key, does it fit, what stands over it, how good it is] */
  const OLD = [
    ["top", (a, b) => true, () => "One against two", (a, b) => sq(a, b) * 2],
    ["mvp", (a, b) => MVP(a) && MVP(b), () => "MVP against MVP", sq],
    ["draft", (a, b) => a.draft && b.draft && a.draft.year === b.draft.year && Math.max(a.draft.pick, b.draft.pick) <= 40, a => "Same draft, " + a.draft.year, sq],
    ["age", (a, b) => Math.abs(a.age - b.age) >= 10 && Math.min(a.fame, b.fame) > 58, (a, b) => a.age + " against " + b.age, sq],
    ["team", (a, b) => a.t === b.t, () => "Same locker room", sq],
    ["city", (a, b) => a.t !== b.t && CITY[a.t] && CITY[a.t] === CITY[b.t], a => "Two teams, one " + (CITY[a.t] === "LA" ? "LA" : "New York"), sq],
    ["num", (a, b) => a.num && a.num === b.num && a.t !== b.t, a => "Both wear " + a.num, sq],
    ["school", (a, b) => a.college && a.college === b.college && a.t !== b.t, a => "Both from " + a.college, sq],
    ["pick", (a, b) => a.draft && b.draft && Math.min(a.draft.pick, b.draft.pick) === 1 && Math.max(a.draft.pick, b.draft.pick) >= 41, (a, b) => "Pick " + a.draft.pick + " against pick " + b.draft.pick, sq],
    ["div", (a, b) => a.div === b.div && a.t !== b.t && Math.min(a.fame, b.fame) > 60, a => (a.div || "").replace(/^(AFC|NFC) /, "$1 ") + " fight", sq]
  ];
  const field = (pool, lg) => fit(pool).sort(loud).slice(0, lg === "nba" ? 90 : 170);
  function classics(pool, lg, day){
    const dice = rng("classics " + lg + " " + day), l = field(pool, lg), used = {}, all = pairs(l, (a, b) => like(a, b, lg)), out = [];
    OLD.forEach(([k, ok, title, good]) => { const c = all.filter(([a, b]) => ok(a, b) && (used[a.id] || 0) + (used[b.id] || 0) < 1).sort((x, y) => good(y[0], y[1]) - good(x[0], x[1])).slice(0, k === "top" ? 1 : 4); if (!c.length) return; const [a, b] = turn(c[Math.floor(dice() * c.length)], dice); used[a.id] = used[b.id] = 1; out.push({k, title:title(a, b), a, b}); }); return out;
  }
  const say = (a, b) => { const o = OLD.slice(1).find(x => x[1](a, b)); return o ? o[2](a, b) : ""; };
  function next(pool, lg, seen, dice){
    const r = dice || Math.random, no = new Set(seen || []), l = field(pool, lg), all = pairs(l.slice(0, lg === "nba" ? 60 : 130), (a, b) => like(a, b, lg) && Math.min(a.fame, b.fame) >= (lg === "nba" ? 52 : 36)).filter(([a, b]) => !no.has(key(lg, a.id, b.id))); if (!all.length) return null;
    const late = [...no].slice(-3).join(" "), c = best(all.filter(([a, b]) => !late.includes(a.id) && !late.includes(b.id)), lg, 160), told = c.filter(([a, b]) => say(a, b)), from = r() < .5 && told.length ? told : c.length ? c : all; return turn(from[Math.floor(r() ** 1.6 * from.length)], r);
  }
  const foe = (pool, lg, id) => { const l = field(pool, lg), me = pool.find(r => r.id === String(id)); if (!me) return null; const c = l.filter(r => r.id !== me.id && (lg === "nba" ? r.pos === me.pos : group(r, lg) === group(me, lg) || kind(lg, r.pos) === kind(lg, me.pos) && group(me, lg) !== "TE")); return c.sort((a, b) => worth(me, b, lg) - worth(me, a, lg))[0] || null; };

  /* ---------- the announcer: one line, and it is true ---------- */
  const ANY = ["No ties. No excuses.", "The chat has been fighting about this for weeks.", "One tap. No take backs. Well, maybe one.", "This one ends friendships."];
  function intro(a, b, lg, title){ let t = line(a, b, lg); if (title && t.startsWith(title + ".")) t = t.slice(title.length + 1).trim(); return t || ANY[hash(a.id + b.id) % 4]; }      /* title: what stands over the fight already. Nothing is said twice */
  function line(a, b, lg){
    const gap = Math.abs((a.age || 0) - (b.age || 0)), old = a.age > b.age ? a : b, yng = old === a ? b : a, da = a.draft, db = b.draft;
    if (a.t && a.t === b.t) return "Same team. Same locker room. Pick one."; if (MVP(a) && MVP(b)) return "Two MVPs. One of them is your guy.";
    if (da && db && da.year === db.year && da.round === 1 && db.round === 1) return "Same draft, " + da.year + ". Pick " + da.pick + " and pick " + db.pick + "."; if (a.num && a.num === b.num) return "Both wear " + a.num + ". Only one of them gets your vote.";
    if (CITY[a.t] && CITY[a.t] === CITY[b.t]) return "Two teams, one city, one question."; if (gap >= 9 && old.age && yng.age) return old.last + " is " + old.age + ". " + yng.last + " is " + yng.age + ". Go."; if (a.college && a.college === b.college) return "Both from " + a.college + ". Not on the same side today.";
    if (da && db && Math.min(da.pick, db.pick) === 1) return "Pick " + da.pick + " against pick " + db.pick + "."; if (a.div && a.div === b.div) return "They share the " + a.div + (lg === "nba" ? " division" : "") + ". You can not share this."; if (da && db && da.year === db.year) return "Same draft, " + da.year + ". Settle it.";
    const cl = a.clubs && b.clubs && a.clubs.find(t => b.clubs.includes(t)); return cl ? "Old teammates or not, you have to pick one." : "";
  }

  /* ---------- the chat ---------- */
  const SAY = [[1, "Not close."], [2, "Next question."], [3, "I said what I said."], [4, "Bums, all of you."], [5, "Ask my mom. She agrees."], [6, "Did you even watch?"], [7, "Screenshot this."], [8, "Too easy."], [9, "I rest my case."], [10, "Respectfully, you're all wrong."], [11, "My dog knows this one."], [12, "I have charts."],
    [13, "Do not text me about it."], [14, "This is my hill."], [15, "Tapped it with my eyes closed."], [16, "Call me biased. I'm right."], [17, "Cope."], [18, "Wake up."], [19, "I already told you in September."], [20, "Read it and weep."], [21, "Even Grandma knows."], [22, "Delete the chat if I'm wrong."], [23, "Why is this a question?"], [24, "You people need help."]].map(([k, t]) => ({k, t}));
  const said = k => { const x = SAY.find(q => q.k === k); return x ? x.t : ""; };
  const clean = n => { const c = [...String(n || "").normalize("NFC").replace(/[\u2018\u2019]/g, "'").replace(/[^\p{L}\p{M}\p{N} .']/gu, "").replace(/\s+/g, " ").trim()].slice(0, LONG).join("").trim(); return /[\p{L}\p{N}]/u.test(c) ? c : ""; };
  const okId = s => /^\d{2,10}$/.test(String(s)), sane = v => v && /^[a-z0-9]{4,6}$/.test(v.id) && clean(v.by) === v.by && v.by && (v.s === 0 || v.s === 1) && Number.isInteger(v.r) && v.r >= 1 && v.r < 1296;
  const row = v => [v.id, v.s, (v.q || 0).toString(36), v.r.toString(36), v.by].join(",");
  const pack = f => ["1", f.lg, f.a, f.b, f.end ? 1 : 0, f.n || 0, f.id].join(".") + ";" + f.votes.filter(sane).map(row).join(";");
  function open(t){
    const p = String(t || "").split(";"), h = p[0].split("."); if (h.length !== 7 || h[0] !== "1" || !/^[a-z0-9]{5}$/.test(h[6]) || !/^(nfl|nba)$/.test(h[1]) || !okId(h[2]) || !okId(h[3]) || h[2] === h[3]) return null; const had = new Set(), votes = [];
    for (const x of p.slice(1)){ const m = /^([a-z0-9]{4,6}),([01]),([a-z0-9]{1,2}),([a-z0-9]{1,2}),(.+)$/s.exec(x); if (!m || had.has(m[1]) || votes.length >= MOST) continue; const v = {id:m[1], s:Number(m[2]), q:said(parseInt(m[3], 36)) ? parseInt(m[3], 36) : 0, r:parseInt(m[4], 36), by:clean(m[5])}; if (sane(v)){ had.add(v.id); votes.push(v); } }
    const n = Number(h[5]); return {id:h[6], lg:h[1], a:h[2], b:h[3], end:h[4] === "1", n:Number.isInteger(n) && n >= 2 && n <= MOST ? n : 0, votes};
  }
  /* the long link: base64, so nobody reads the names in the address, and two letters that notice when its end is missing */
  const AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", AT = new Map([...AB].map((c, i) => [c, i]));
  const to64 = s => { const b = new TextEncoder().encode(s); let o = ""; for (let i = 0; i < b.length; i += 3){ const v = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0); o += AB[v >> 18] + AB[v >> 12 & 63] + (i + 1 < b.length ? AB[v >> 6 & 63] : "") + (i + 2 < b.length ? AB[v & 63] : ""); } return o; };
  const from64 = s => { const b = []; for (let i = 0; i < s.length; i += 4){ const c = [0, 1, 2, 3].map(j => AT.get(s[i + j])); if (c[1] === undefined) return null; const v = c[0] << 18 | c[1] << 12 | (c[2] || 0) << 6 | (c[3] || 0); b.push(v >> 16 & 255); if (c[2] !== undefined) b.push(v >> 8 & 255); if (c[3] !== undefined) b.push(v & 255); } try { return new TextDecoder("utf-8", {fatal:true}).decode(new Uint8Array(b)); } catch (_) { return null; } };
  const check = s => (hash("versus " + s) % 1296).toString(36).padStart(2, "0"), long = f => { const b = to64(pack(f)); return "v=" + b + check(b); };
  const fromLong = s => { const m = /(?:^|[#&])v=([\w-]+)/.exec(String(s || "")); if (!m || m[1].length < 20 || m[1].length > 6000) return null; const b = m[1].slice(0, -2); return check(b) === m[1].slice(-2) ? open(from64(b)) : null; };
  function join(theirs, mine){
    const at = new Map(theirs.votes.map((v, i) => [v.id, i])), votes = theirs.votes.slice(); mine.votes.forEach(v => { if (!at.has(v.id)){ if (votes.length < MOST) votes.push(v); } else if (v.r > votes[at.get(v.id)].r) votes[at.get(v.id)] = v; }); return {id:theirs.id, lg:theirs.lg, a:theirs.a, b:theirs.b, end:!!(theirs.end || mine.end), n:theirs.n || 0, votes};      /* the number that rings the bell: what came last from the others counts, else nobody could ever make it smaller */
  }
  const count = f => { const a = f.votes.filter(v => v.s === 0), b = f.votes.filter(v => v.s === 1); return {a, b, up:Math.sign(a.length - b.length), of:f.votes.length}; }, over = f => !!(f.end && f.votes.length) || f.n > 1 && f.votes.length >= f.n;
  /* what there is to say when the bell rings. The dice are the votes themselves, so every phone says the same */
  function final(f, A, B){
    const c = count(f), n = c.of, w = c.up > 0 ? A : B, one = l => l[hash(f.votes.map(v => v.id + v.s).sort().join() + n) % l.length], few = c.up > 0 ? c.b : c.a, hi = Math.max(c.a.length, c.b.length), lo = Math.min(c.a.length, c.b.length);
    if (!n) return {title:"Nobody showed up", text:"A fight without a crowd. Send it again.", alone:null}; if (n === 1) return {title:f.votes[0].by + " is all alone", text:"One vote. That is not a chat, that is a diary.", alone:null};
    if (!c.up) return {title:hi + " to " + lo + ". Dead even", text:one(["Nobody sleeps until somebody switches.", "Half the chat is wrong. Nobody knows which half.", "Lock the door. Nobody leaves."]), alone:null};
    if (!lo) return {title:"Everybody took " + w, text:one(["That was not a debate.", "Finally something you all agree on. Weird.", "Great talk. Very short."]), alone:null};
    if (lo === 1 && n > 2){ const x = few[0].by; return {title:x + " stood alone", text:one([x + " always stands alone.", "Brave. Wrong, but brave.", "One against " + (["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][hi] || hi) + ". Somebody check on " + x + ".", "Everybody else took " + w + ". " + x + " is still typing."]), alone:x}; }
    return {title:w + " takes it, " + hi + " to " + lo, text:one(["The other side wants a recount.", "Close enough to argue until spring.", "The chat has spoken. Loudly."]), alone:null};
  }

  root.VX = {MOST, LONG, SAY, said, kind, ROUNDS, fight, thin, paper, key, today, classics, next, foe, intro, tell:say, clean, pack, open, long, fromLong, join, count, over, final, hash, rng, ord, DAY};
})(typeof window === "undefined" ? globalThis : window);
