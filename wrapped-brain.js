/* The brain of /wrapped: from one answer of the sports function (a=team) to the facts and the words of the cards. No page, no drawing, no clock, no dice:
   the same answer gives the same cards on every phone. Every number here is counted from the finished games or stands in the answer. What is missing makes its card fall away.
     WR.read(answer, {league, t, nick:t => "Chiefs", city:t => "Kansas City", now:ms})     {ok, t, league, n, over, year, rec, points, path, runs, best, worst, close, guy, nemesis, type, rival, cards:[{k, say, ...}]}
     WR.off(guess, f)          how far off a guess was, in points and in something silly
     WR.worth(338, "nfl")      "47 touchdowns and 3 field goals". Always adds up exactly
     WR.TYPES                  every kind of fan there is */
(function(root){
  "use strict";
  const WR = {}, real = v => typeof v === "number" && isFinite(v), fin = x => !!x && x.state === "post" && real(x.us) && real(x.them), gap = x => x.us - x.them, big = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], WORD = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const day = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? MONTH[m[2] - 1] + " " + Number(m[3]) : ""; }, many = (n, one, more) => n + " " + (n === 1 ? one : more || one + "s"), list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  WR.big = big; WR.day = day;
  WR.rec = r => r.d ? r.w + ", " + r.l + " and " + r.d : r.w + " and " + r.l;

  /* points as something you can picture. 7 a touchdown, 3 a field goal, 3 a three: it always adds up */
  WR.worth = (n, g) => {
    if (n < 1) return ""; const few = (k, one, more) => k === 1 ? "one " + one : big(k) + " " + (more || one + "s");
    if (g === "nba"){ const a = Math.floor(n / 3), r = n % 3; return list([a ? few(a, "three") : "", r === 1 ? "one free throw" : r === 2 ? "one layup" : ""].filter(Boolean)); }
    for (let a = Math.floor(n / 7), i = 0; a >= 0 && i < 3; a--, i++){ const r = n - a * 7; if (r % 3 === 0) return list([a ? few(a, "touchdown") : "", r ? few(r / 3, "field goal") : ""].filter(Boolean)); }
    const a = Math.floor(n / 7), r = n % 7; return list([a ? few(a, "touchdown") : "", r >= 3 ? "one field goal" : "", r === 1 ? "one extra point" : r === 2 || r === 5 ? "one safety" : r === 4 ? "one extra point" : ""].filter(Boolean));
  };
  WR.off = (guess, f) => { const d = Math.abs(guess - f.points), p = f.points ? d / f.points : 1; return {d, over:guess > f.points, title:!d ? "On the nose." : p <= .02 ? "Scary good." : p <= .06 ? "You know ball." : p <= .13 ? "Not bad." : p <= .25 ? "Way off." : "Which team was that?", text:!d ? "Not one point off. Screenshot this." : "You were " + big(d) + " off. That is " + WR.worth(d, f.league) + "."}; };

  /* ---------- the kind of fan. The first one that fits. x: the season in a few numbers. face: a big character of ours (STK.big), two lines, both true ---------- */
  const T = (k, name, face, on, a, b) => ({k, name, face, on, a, b});
  WR.TYPES = [
    T("early", "The Early bird", "point", x => x.n < 4, x => many(x.n, "game") + " in and you already have opinions.", () => "It is early. That never stopped you."),
    T("champ", "The Champion", "cheer", x => x.champ, x => WR.rec(x.r) + " and the last game was a win too.", () => "You will bring this up at every dinner until 2050."),
    T("perfect", "The Untouchable", "cheer", x => !x.l && !x.d, x => many(x.w, "win") + ". No losses. None.", () => "Your friends stopped picking up the phone."),
    T("ghost", "The Ghost", "sleep", x => !x.w, x => "No wins in " + many(x.n, "game") + ". You still have the jersey on.", () => "That is love. Or you lost a bet."),
    T("late", "The Late believer", "run", x => x.now >= 4 && x.pct < .55, x => x.now + " wins in a row out of nowhere.", x => "You were done with them. Then you were not."),
    T("driver", "The Bandwagon driver", "cheer", x => x.pct >= .74, x => WR.rec(x.r) + ". Suddenly everybody is a fan.", () => "You were here first. You tell everybody."),
    T("sufferer", "The Sufferer", "cry", x => x.pct <= .3, x => many(x.l, "loss", "losses") + ". You watched them all.", () => "You will watch the next one too. We know you."),
    T("math", "The Mathematician", "point", x => !x.over && !x.fate && x.bubble && x.pct >= .4, x => WR.rec(x.r) + " and still alive.", () => "You know every tiebreaker by heart. Nobody asked."),
    T("dream", "The Delusional", "cheer", x => !x.over && x.pct < .5 && !x.out && !x.fate, x => WR.rec(x.r) + ". You say this is the year.", () => "It is not a phase. It is a lifestyle."),
    T("robbed", "The Robbed one", "cry", x => x.cl >= 4 && x.cl >= x.l * .6, x => x.cl + " of " + many(x.l, "loss", "losses") + " by " + x.tight + " or less.", () => "It was the refs. It is always the refs."),
    T("heart", "The Heart patient", "dizzy", x => x.close >= Math.max(4, x.n * (x.nba ? .36 : .5)), x => x.close + " of " + x.n + " games ended " + x.tight + " points apart or closer.", () => "Your doctor asked you to try golf."),
    T("traffic", "The Early leaver", "run", x => x.bl >= 3 && x.bl >= x.bw && x.pct < .6, x => x.bl + " losses by " + x.wide + " or more.", () => "You beat the traffic every single time."),
    T("mouth", "The Loudmouth", "point", x => x.bw >= 3 && x.pct >= .5, x => x.bw + " wins by " + x.wide + " or more.", () => "You sent the score to the chat every time. Twice."),
    T("coaster", "The Roller coaster", "dizzy", x => x.up < 3 && x.down < 3 && x.n > 7, () => "Never three wins in a row. Never three losses.", () => "Every week you are sure. Every week you are wrong."),
    T("next", "The Next year guy", "shrug", x => x.pct < .5, x => WR.rec(x.r) + ". So, how about the draft?", () => "You have been talking about next year since October."),
    T("cool", "The Cool one", "point", x => x.pct >= .6, x => WR.rec(x.r) + ". You don't brag.", () => "You just send the standings. No words. It hurts more."),
    T("shrug", "The Shrugger", "shrug", () => true, x => WR.rec(x.r) + ". Not great. Not bad.", () => "Somebody asks how the team is doing. You shrug."),
  ];

  /* no next game in the list, and still not over: the other side is not known yet (the same rule as /team) */
  const waits = (all, m, g, now) => {
    const last = all[all.length - 1], ago = last && last.starts ? (now - Date.parse(last.starts)) / 864e5 : 99; if (!last || !(ago <= 15) || /^out/i.test(m.fate || "")) return false; if (g === "nfl") return last.week > 18 ? gap(last) > 0 && last.week < 22 : last.week === 18 && (!!m.fate || (m.rank > 0 && m.rank <= 7));
    let w = 0, l = 0; for (let i = all.length - 1; i >= 0 && all[i].opp === last.opp; i--) gap(all[i]) > 0 ? w++ : l++; return w > 3 || (l < 4 && ago < 8 && all.length > 81 && m.rank > 0 && m.rank <= 10);
  };
  const pick = (a, by) => a.length ? a.reduce((x, y) => { const p = by(x), q = by(y); for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return q[i] > p[i] ? y : x; return x; }) : null;      /* the best one by a list of numbers. The first one stays when all are the same */
  /* the stats a man can carry the card with: its words, what a very good season makes of it in one game, and how much the people in the stands care */
  const MAIN = {nfl:[["PASS YDS", "passing yards", 250, 1.4], ["RUSH YDS", "rushing yards", 75, 1], ["REC YDS", "receiving yards", 70, 1], ["SACK", "sacks", .7, 1], ["INT", "interceptions", .35, .9], ["TKL", "tackles", 9, .8]], nba:[["PTS", "points a game", 24, 1.25], ["REB", "rebounds a game", 10.5, 1], ["AST", "assists a game", 7.5, 1]]};
  const WORDS = {"PASS TD":["touchdown pass", "touchdown passes"], "RUSH YDS":["rushing yard", "rushing yards"], "RUSH TD":["rushing touchdown", "rushing touchdowns"], "REC YDS":["receiving yard", "receiving yards"], REC:["catch", "catches"], "REC TD":["touchdown catch", "touchdown catches"], SACK:["sack", "sacks"], INT:["interception", "interceptions"], TKL:["tackle", "tackles"], REB:["rebound", "rebounds"], AST:["assist", "assists"], "3PM":["three", "threes"], STL:["steal", "steals"], BLK:["block", "blocks"]};

  WR.read = (d, o) => {
    const g = o.league === "nba" ? "nba" : "nfl", nba = g === "nba", m = (d && d.team) || {}, t = o.t || m.t || "", nick = x => (o.nick && o.nick(x)) || x, now = o.now || 0, dated = ((d && d.games) || []).filter(Boolean).slice().sort((a, b) => String(a.starts || a.day || "") < String(b.starts || b.day || "") ? -1 : String(a.starts || a.day || "") > String(b.starts || b.day || "") ? 1 : 0);
    const all = dated.filter(fin), n = all.length, me = nick(t), left = dated.filter(x => x.state === "pre" || x.state === "in").length, f = {ok:n > 0, t, league:g, n, left, me, city:(o.city && o.city(t)) || m.city || ""};
    const first = dated[0] && /^(\d{4})-(\d\d)/.exec(String(dated[0].day || dated[0].starts || "")), y = first ? Number(first[1]) - (Number(first[2]) < 7 ? 1 : 0) : 0; f.year = !y ? "" : nba ? y + "/" + String(y + 1).slice(2) : String(y); if (!n) return Object.assign(f, {over:false, points:0, cards:[]});
    f.over = !left && !waits(all, m, g, now);

    /* the record: what the league says, as long as it fits the games we have. Games on top of it are playoffs or the cup final, which does not count. In the first
       twelve hours after a game the table may just be late: then our own count goes */
    const count = a => ({w:a.filter(x => gap(x) > 0).length, l:a.filter(x => gap(x) < 0).length, d:a.filter(x => !gap(x)).length}), reg = nba ? all : all.filter(x => !(x.week > 18)), c = count(reg.length ? reg : all), own = {w:m.w || 0, l:m.l || 0, d:m.d || 0}, sum = r => r.w + r.l + r.d;
    f.rec = nba && sum(own) && sum(own) < sum(c) && own.w <= c.w && own.l <= c.l && (n > 82 || now - Date.parse(all[n - 1].starts || all[n - 1].day) > 432e5) ? own : c; f.extra = n - sum(f.rec); f.points = all.reduce((s, x) => s + x.us, 0); f.against = all.reduce((s, x) => s + x.them, 0);

    /* game by game: up one for a win, down one for a loss. And the longest runs */
    let at = 0, up = 0, down = 0, run = 0; f.path = all.map(x => { const v = Math.sign(gap(x)); at += v; run = v > 0 ? Math.max(1, run + 1) : v < 0 ? Math.min(-1, run - 1) : 0; up = Math.max(up, run); down = Math.max(down, -run); return {v, at, opp:x.opp, us:x.us, them:x.them, home:!!x.home, day:x.day, week:x.week || 0}; }); f.runs = {up, down, now:run};
    const wins = all.filter(x => gap(x) > 0), lost = all.filter(x => gap(x) < 0), TIGHT = nba ? 5 : 8, WIDE = nba ? 20 : 17, num = x => Date.parse(x.starts || x.day) || 0, where = x => (x.home ? "At home against the " : "On the road at the ") + nick(x.opp), slim = x => x && {us:x.us, them:x.them, opp:x.opp, nick:nick(x.opp), home:!!x.home, day:day(x.day || x.starts), by:Math.abs(gap(x)), won:gap(x) > 0, tie:!gap(x), week:x.week || 0, where:where(x), final:g === "nfl" && x.week === 22};
    const bestG = pick(wins, x => [gap(x), x.us, num(x)]), worstG = pick(lost, x => [-gap(x), x.them, num(x)]), rest = all.filter(x => x !== bestG && x !== worstG && Math.abs(gap(x)) <= (nba ? 6 : 8)), closeG = pick(rest, x => [-Math.abs(gap(x)), x.us + x.them, num(x)]); f.best = slim(bestG); f.worst = slim(worstG); f.close = slim(closeG);

    /* who hurt them: most losses to one club, then by how much. A club that did it once is only news when it is not the worst day again */
    const by = {}; lost.forEach(x => { (by[x.opp] = by[x.opp] || []).push(x); }); const foe = pick(Object.values(by).filter(a => a.length > 1 || a[0] !== worstG), a => [a.length, a.reduce((s, x) => s - gap(x), 0), num(a[a.length - 1])]);
    f.nemesis = foe ? {opp:foe[0].opp, nick:nick(foe[0].opp), n:foe.length, by:foe.reduce((s, x) => s - gap(x), 0), games:foe.map(slim), won:all.filter(x => x.opp === foe[0].opp && gap(x) > 0).length} : null;

    /* the one who carried them: the best season among the leaders, measured per game of the club. A passer who took over in November is not him, so six in ten games are a must */
    const L = Array.isArray(d.leaders) ? d.leaders.filter(x => x && x.name && real(x.v) && x.v > 0) : [], cand = MAIN[g].map(([k, w, par, heart]) => { const x = L.find(x => x.k === k); return x && {x, w, there:!x.gp || x.gp >= n * .6, s:x.v / (nba ? par : par * n) * heart}; }).filter(Boolean), main = cand.filter(z => z.there).sort((a, b) => b.s - a.s)[0] || cand[0];
    if (main){ const {x, w} = main, name = String(x.name), bare = name.replace(/\s+(Jr\.?|Sr\.?|I{2,3}|IV|V)$/, ""), i = bare.indexOf(" "), more = L.filter(z => z !== x && String(z.id) === String(x.id) && WORDS[z.k]).slice(0, 2).map(z => ({v:z.v, w:WORDS[z.k][z.v === 1 ? 0 : 1] + (nba ? " a game" : "")})); f.guy = {id:x.id, name, last:i < 0 ? bare : bare.slice(i + 1), first:i < 0 ? "" : bare.slice(0, i), num:x.num === undefined || x.num === null ? "" : String(x.num), pos:x.pos || "", v:x.v, w, gp:x.gp || 0, more}; } else f.guy = null;

    /* the kind of fan */
    const all_ = {n, nba, r:f.rec, w:f.rec.w, l:f.rec.l, d:f.rec.d, pct:(f.rec.w + f.rec.d / 2) / Math.max(1, sum(f.rec)), close:all.filter(x => Math.abs(gap(x)) <= TIGHT).length, cl:lost.filter(x => -gap(x) <= TIGHT).length, bw:wins.filter(x => gap(x) >= WIDE).length, bl:lost.filter(x => -gap(x) >= WIDE).length, tight:TIGHT, wide:WIDE, up, down, now:run, over:f.over, fate:m.fate || "", out:/^out/i.test(m.fate || ""), bubble:nba ? m.rank > 6 && m.rank < 13 : m.rank > 6 && m.rank < 12, champ:f.over && ((g === "nfl" && all[n - 1].week === 22 && gap(all[n - 1]) > 0) || /champion/i.test(m.fate || ""))};
    const kind = WR.TYPES.find(k => k.on(all_)); f.type = {k:kind.k, name:kind.name, face:kind.face, a:kind.a(all_), b:kind.b(all_)}; f.x = all_;
    f.rival = f.nemesis ? f.nemesis.opp : f.worst ? f.worst.opp : f.close ? f.close.opp : f.best ? f.best.opp : ""; f.rivalNick = f.rival ? nick(f.rival) : "";

    /* ---------- the cards, in order. title and sub are printed, say goes with the picture into the chat ---------- */
    const sofar = f.over ? "" : " so far", rec = WR.rec(f.rec), G = many(n, "game"), C = [], line = (x, a) => a[(x.us * 7 + x.them * 3) % a.length], res = x => me + " " + x.us + ", " + x.nick + " " + x.them, add = (k, x) => C.push(Object.assign({k}, x));
    add("open", {over:"Season " + f.year + (f.over ? "" : ", so far"), title:me + ".", big:f.over ? "This was your year." : "This is your year.", sub:f.over ? (f.extra > (nba ? 3 : 0) ? "The whole season, playoffs too. No excuses." : "The whole season. No excuses.") : G + " in. No excuses.", say:"The " + me + " season" + sofar + ", wrapped."});
    if (f.points > 0){ const per = nba ? [96, 132] : [9, 39], step = nba ? 50 : 10, lo = Math.floor(Math.min(per[0] * n, f.points * .9) / step) * step, hi = Math.ceil(Math.max(per[1] * n, f.points * 1.1) / step) * step; add("guess", {over:"Guess first", title:"How many points did they score?", sub:n === 1 ? "One game. Slide it." : "All " + G + " together. Slide it.", big:big(f.points), lo, hi, mid:Math.round((lo + hi) / 2), worth:big(f.points) + " is like " + WR.worth(f.points, g) + ".", say:"The " + me + " scored " + big(f.points) + " points" + sofar + ". I had to guess."}); }
    if (n > 1) add("path", {over:f.over ? "The road" : "The road so far", title:rec, sub:list([up > 1 ? "Best run: " + many(up, "win") : "", down > 1 ? (up > 1 ? "worst run: " : "Worst run: ") + many(down, "loss", "losses") : ""].filter(Boolean)).replace(" and worst", ". Worst") + (up > 1 || down > 1 ? "." : "Win one, lose one. All year."), line:!f.rec.l && !f.rec.d ? "Only up." : !f.rec.w ? "Only down." : at > n * .4 ? "What a climb." : at < -n * .4 ? "Mind the step." : Math.abs(at) < 2 ? "All that for nothing." : at > 0 ? "Bumpy. But up." : "It was a slope.", say:me + ": " + rec + sofar + ". Every game, one line."});
    if (f.best) add("best", {over:"The best day", title:f.best.us + " to " + f.best.them, big:f.best.final ? "Champions." : f.best.by >= WIDE ? line(f.best, ["That was rude.", "Send the bill.", "Easy work.", "Somebody stop them."]) : line(f.best, ["A win is a win.", "Never in doubt.", "Good enough."]), sub:f.best.where + ". " + f.best.day + ".", say:res(f.best) + ". The best day of the year."});
    if (f.worst) add("worst", {over:"The worst day", title:f.worst.us + " to " + f.worst.them, big:"We don't talk about this one.", sub:f.worst.where + ". " + f.worst.day + ".", say:res(f.worst) + ". We don't talk about this one."});
    if (f.close) add("heart", {over:"The heart attack", title:f.close.us + " to " + f.close.them, big:f.close.tie ? "Nobody won. Everybody aged." : f.close.won ? (f.close.by === 1 ? "Won by one. Barely alive." : "Won by " + (WORD[f.close.by] || f.close.by) + ". Never in doubt.") : f.close.by === 1 ? "Lost by one. One." : "Lost by " + (WORD[f.close.by] || f.close.by) + ". So close.", sub:f.close.where + ". " + f.close.day + ".", say:res(f.close) + ". My heart is still not fine."});
    if (f.guy) add("guy", {over:"Your guy", title:f.guy.last, big:big(f.guy.v), sub:f.guy.w, more:f.guy.more, say:f.guy.name + ": " + big(f.guy.v) + " " + f.guy.w + sofar + ". My guy."});
    if (f.nemesis){ const z = f.nemesis, a = z.games.map(x => x.them + " to " + x.us); add("nemesis", {over:"Wanted", title:z.nick, sub:z.n > 3 ? "Beat you " + z.n + " times. The worst one: " + (y => y.them + " to " + y.us)(pick(z.games, x => [x.by, x.them])) + "." : z.n > 1 ? "Beat you " + (z.n === 2 ? "twice" : z.n + " times") + ". " + list(a) + "." : "Beat you " + a[0] + ". " + z.games[0].day + ".", crime:z.n > 1 ? "for doing it " + (z.n === 2 ? "twice" : z.n + " times") : "for ruining a perfectly good day", reward:z.won ? "You got them " + (z.won === 1 ? "once" : z.won === 2 ? "twice" : z.won + " times") + ", though." : "Reward: one win. Just one.", say:"Wanted: the " + z.nick + ". They know what they did."}); }
    add("type", {over:"You are", title:f.type.name, big:f.type.a, sub:f.type.b, say:"I am " + f.type.name + ". " + f.type.a});
    add("end", {over:me + " " + f.year, title:rec, say:"The " + me + " season" + sofar + ", wrapped: " + rec + ". I am " + f.type.name + "."});
    f.cards = C; return f;
  };
  root.WR = WR; if (typeof module === "object" && module.exports) module.exports = WR;
})(typeof window === "object" ? window : globalThis);
