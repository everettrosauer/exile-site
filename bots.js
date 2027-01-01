/* The house bots: five characters who play every game, so a ranking is never empty and nobody starts alone.
     AR.bots("mystery", "nfl", "day", "2026-12-27")   rows shaped like the server's ranks, best first:
                                      [{id:"bot_nana", bot:"nana", name:"Nana", me:false, avatar:null, points, extra, rank, asleep}]
                                      games: xp slips streak mystery wrongguy grid higher path huddle five. spans: day week all. No day: today
     AR.bot("penny")                  who that is: {k, name, what, text, says:[...]}       AR.bot.all lists the five
     AR.botFace("penny", "sad")       the face as an <svg>. A second word changes the mood (happy sad). STK.image can put it on a picture
     AR.botSay("penny", "words")      one of the bot's own lines, the same one for the same words
   Their results are thrown from the day, so everybody sees the same ones, and they keep to the rules of each game (its points, the most
   a day can give). They are made up. Always write "House bot" next to them.
   Loads after arena.js and pocket.js. */
(function(){
  "use strict";
  const FROM = "2026-12-21";      /* FROM: the Monday the games opened. All time starts here */
  const BOTS = [
    {k:"nana", name:"Nana", what:"Knows more than you think", text:"Does the crossword first, then beats you. She has watched every game since 1961 and she remembers the bench.", says:["I had him in 1998, dear.", "You guessed that? Bless your heart.", "I was knitting. It was easy.", "Eat something, then try again."]},
    {k:"chalk", name:"Chalk", what:"Always takes the favorite", text:"Never surprised, never surprising. Picks whatever everybody else picks and ends up in the middle. Every time.", says:["The favorite. Obviously.", "Safe is a strategy.", "I do not do surprises.", "Second place pays the same. Nothing."]},
    {k:"penny", name:"Penny", what:"Is a coin. Flips for everything", text:"Has no idea what a touchdown is. Flips herself for every single question. On some days that is enough to beat you.", says:["Heads. It was heads.", "I did not even look.", "I closed my eyes and flipped.", "Fifty fifty, baby."]},
    {k:"sal", name:"Sal", what:"Sleeps through half of it", text:"Good when he is awake. He is not often awake. If the row says he slept through it, let him sleep.", says:["Five more minutes.", "Is it halftime?", "Zzz. Over. Zzz.", "Wake me up for the playoffs."]},
    {k:"boomer", name:"Boomer", what:"Always loud, often wrong", text:"Has never said a sentence in a normal voice. Mostly wrong. Once in a while he blows up the whole table and you will hear about it.", says:["Lock of the century!", "I called it! I called something!", "The refs! It was the refs!", "I am never wrong. Except then."]},
  ];
  AR.bot = k => BOTS.find(b => b.k === k) || null; AR.bot.all = BOTS;
  AR.botSay = (k, words) => { const b = AR.bot(k); return b ? b.says[Math.floor(AR.rng("say " + k + " " + words)() * b.says.length)] : ""; };

  /* ---------- the faces. Penny is the coin. The other four are people in front of their lamp like everybody else (STK.kit), each with the one thing that says who it is: knitting needles in the bun, a piece of chalk behind
     the ear, a nightcap, a megaphone. Lists of [path, material] in head units: he looks right, 0 0 is the middle of the head ---------- */
  const FACE = {
    nana:K => ({glass:1, shirt:"plum", hat:[[K.limb([[-27, -63], [6, -36]], 1.5, 1.5) + K.limb([[13, -63], [-18, -36]], 1.5, 1.5), "brass"], [K.circ(-27, -63, 3) + K.circ(13, -63, 3), "ox"], [K.circ(-6, -47, 11), "cream"], [K.circ(-27, 17, 8.5) + K.circ(-33, 4, 10) + K.circ(-32, -11, 10.5) + K.circ(-24, -25, 11) + K.circ(-9, -32, 11.5) + K.circ(7, -31, 10.5) + K.circ(18, -23, 7.5), "cream"]]}),
    chalk:K => ({shirt:"cream", neck:(w, k) => K.lit(w("M8 43L-8 34C-10 40 -10 48 -7 54ZM8 43L22 37C24 43 24 50 21 56Z"), "ox", k) + K.lit(w(K.circ(8, 44, 4.2)), "ox", k), hat:[["M-29 0C-35 -26 -23 -41 -3 -41.5C15 -42 27 -33 22.5 -17C9 -19.5 -3 -23 -10 -29C-12 -21 -18 -15 -23 -12C-23 -7 -25 -3 -29 0Z", "brass2"], [K.pos(K.box(-14, -2.8, 28, 5.6, 1.2), -11, -7.5, -20), "cream"]]}),
    sal:K => ({how:"asleep", shirt:"sage2", hat:[["M-20 -34C-38 -36 -53 -22 -52 2L-42 3C-41 -8 -34 -13 -24 -14Z", "slate"], ["M-30.5 -10C-32 -30 -21 -43 -4 -43C12 -43 24 -32 22.5 -14Z", "slate"], ["M-12 -42C-20 -36 -24 -28 -24 -16L-13 -20C-13 -29 -9 -37 -2 -43ZM8 -41C3 -35 1 -28 2 -20L12 -18C11 -26 12 -32 16 -36Z", "cream"], ["M25.5 -7.5C27 -12.5 26.5 -18 24.500 -22C8 -29 -14 -28 -31 -19C-33.5 -14 -33.5 -8 -32 -3C-14 -13 8 -13.5 25.5 -7.5Z", "cream"], [K.circ(-47, 9, 8.5), "cream"]]}),
    boomer:K => ({shirt:"clay", hat:[...K.HATS.cap("ox").map((q, i) => i ? q : [q[0], "brass"]), ["M24 9.5L53 -3C57 7 57 25 53 35L24 22.500Z", "brass"], [K.ell(53.5, 16, 4.5, 20), "brass2"], [K.box(18, 9, 9, 14, 3), "ink"]]}),
  };
  const ZZZ = K => K.L("M93 13L103 13L93 25L103 25M108 1L115 1L108 9L115 9", "#eae0c8", 3);
  AR.botFace = (k, mood) => { const sad = mood === "sad"; if (!FACE[k]){ const s = STK.penny(sad ? "sad" : "happy", true); s.setAttribute("viewBox", "-5 -7 204 204"); s.classList.add("stk--bot", "bot--penny"); s.style.overflow = "visible"; return s; }      /* one Penny on every page */
    const K = STK.kit, s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 120 120"); s.setAttribute("class", "stk stk--bot bot--" + k); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.style.overflow = "visible"; s.innerHTML = K.bust(60, 60, 55, Object.assign({how:sad ? "low" : "on"}, FACE[k](K))) + (k === "sal" ? ZZZ(K) : ""); return s; };

  /* ---------- how well they play. q is a day's form, 0 to 1. Every bot throws its own dice, seeded by the day ---------- */
  const FORM = {nana:d => .6 + .4 * d(), chalk:d => .5 + .16 * d(), penny:d => d(), sal:d => .34 + .6 * d(), boomer:d => d() < .76 ? .06 + .36 * d() : .86 + .14 * d()}, LUCK = {nana:.63, chalk:.56, penny:.5, sal:.55, boomer:.4};
  const MYST = [0, 100, 95, 85, 70, 55, 40, 25, 10], some = (n, a, b) => n + " " + (n === 1 ? a : b), plus = (day, n) => new Date(Date.parse(day + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10), monday = d => plus(d, -((new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7));
  const kept = new Map(), once = (k, make) => { if (!kept.has(k)) kept.set(k, make()); return kept.get(k); };
  const asleep = (k, day) => k === "sal" && AR.rng(day + " sal in bed")() < .5;                     /* one bed a day: when Sal sleeps, he sleeps through every game */
  const one = (k, game, league, day) => once([k, game, league, day].join(), () => {           /* one daily game on one day: {p points, n the part that counts, x the xp it is worth} */
    if (asleep(k, day)) return null; const d = AR.rng(k + " " + game + " " + league + " " + day), q = FORM[k](d);
    if (game === "mystery"){ const n = q < .13 ? 0 : Math.max(1, Math.min(8, Math.round(8.7 - 7.2 * q))); return {p:MYST[n], n, x:n ? Math.max(20, 60 - 5 * n) : 0}; }
    if (game === "wrongguy"){ const n = Math.round(5 * q); return {p:20 * n, n, x:10 * n}; }
    if (game === "grid"){ const n = Math.round(9 * q); let p = 0; for (let i = 0; i < n; i++) p += 40 + Math.round(58 * d()); return {p, n, x:10 * n}; }
    if (game === "path"){ const n = Math.round(3 * q); let p = 0; for (let i = 0; i < n; i++) p += 20 + Math.round(13 * d()); return {p, n, x:15 * n}; }
    if (game === "huddle"){ const n = q > .62 ? 4 : Math.min(2, Math.round(3.4 * q)); return {p:n === 4 ? q > .9 ? 100 : q > .8 ? 80 : q > .7 ? 60 : 40 : 10 * n, n, x:10 * n}; }      /* nobody finds three groups: the fourth is what is left */
    if (game === "perfect"){ const all = league === "nba" ? 82 : 17, n = Math.round(all * (league === "nba" ? .5 + .46 * q : .35 + .5 * q)), p = Math.round(100 * n / all); return {p, n, x:5 * Math.round(p / 10)}; }
    if (game === "blind"){ const n = Math.round(1 + 10 * q), p = Math.round(100 * (3 * n + (15 - n) * .4) / 45); return {p, n, x:5 * Math.round(p / 10)}; }
    if (game === "five"){ const n = Math.min(99, Math.round(46 + 50 * q + 3 * d())); return {p:n, n, x:30}; }
    const n = Math.round(Math.pow(q, 1.9) * 24 + 2 * d()); return {p:10 * n, n, x:Math.min(100, 5 * n)};
  });
  const xpOn = (k, day) => { if (asleep(k, day)) return 0; let x = 10; for (const m of ["mystery", "wrongguy", "grid", "higher", "path", "huddle", "five"]) for (const g of ["nfl", "nba"]) if (AR.rng("plays " + k + m + g + day)() < .3){ const r = one(k, m, g, day); if (r) x += r.x; } return x; };
  /* The streak: two picks a day, one after the other, since the games opened. The run goes on over days, so it is worked out from the start */
  const runs = (k, day) => once("run" + k + day, () => { let run = 0, best = 0, week = 0; const m = monday(day); for (let d = FROM, i = 0; d <= day && i < 800; d = plus(d, 1), i++){ if (d === m) week = 0; if (asleep(k, d)) continue; const x = AR.rng("streak " + k + d); for (let j = 0; j < 2; j++){ if (x() < LUCK[k]){ run++; best = Math.max(best, run); week = Math.max(week, run); } else run = 0; } } return {run, best, week}; });
  /* Slips: 1,000 coins every Monday, one or two slips a day */
  const bank = (k, day) => once("bank" + k + day, () => { let best = 1000, coins = 1000, hit = 0, all = 0, won = 0, now = 0; for (let d = FROM, i = 0; d <= day && i < 800; d = plus(d, 1), i++){ if (d === monday(d)){ coins = 1000; hit = all = 0; } won = now = 0; if (asleep(k, d)) continue; const x = AR.rng("slips " + k + d), n = k === "boomer" ? 3 : k === "chalk" ? 1 : 2; for (let j = 0; j < n && coins >= 50; j++){ const stake = Math.min(coins, k === "boomer" ? 200 : k === "chalk" ? 100 : 50 * (1 + Math.floor(3 * x()))), legs = k === "boomer" ? 4 : k === "chalk" ? 2 : 2 + Math.floor(2 * x()), pays = AR.PAYS[legs]; coins -= stake; all++; if (x() < Math.pow(LUCK[k] + .07, legs)){ coins += stake * pays; hit++; won += stake * pays; now++; } } best = Math.max(best, coins); } return {best, coins, hit, all, won, now}; });

  AR.bots = (game, league, span, day) => {
    day = day || AR.day(); if (day < FROM) day = FROM; const from = span === "day" ? day : span === "week" && monday(day) > FROM ? monday(day) : FROM, days = []; for (let d = from; d <= day && days.length < 800; d = plus(d, 1)) days.push(d); const g = league === "nba" ? "nba" : "nfl";
    const rows = BOTS.map(b => {
      const k = b.k, r = {id:"bot_" + k, bot:k, name:b.name, me:false, avatar:null, points:0, extra:"", asleep:span === "day" && asleep(k, day)};
      if (game === "xp"){ let all = 0; for (let d = FROM, i = 0; d <= day && i < 800; d = plus(d, 1), i++) all += xpOn(k, d); r.points = days.reduce((s, d) => s + xpOn(k, d), 0); r.extra = AR.level(all).name; }
      else if (game === "streak"){ const x = runs(k, day); r.points = span === "day" ? x.run : span === "week" ? x.week : x.best; r.extra = span !== "day" && x.run > 0 ? "On " + x.run + " now" : ""; r.asleep = false; }
      else if (game === "slips"){ const x = bank(k, day); r.points = span === "day" ? x.won : span === "week" ? x.coins : x.best; r.extra = span === "day" ? some(x.now, "slip hit", "slips hit") : span === "week" && x.all ? x.hit + " of " + x.all + " hit" : ""; }
      else { const got = days.map(d => one(k, game, g, d)).filter(Boolean); r.points = got.reduce((s, x) => s + x.p, 0); const x = got[0]; r.extra = span !== "day" ? some(got.length, "day", "days") : !x ? "" : game === "mystery" ? (x.n ? some(x.n, "try", "tries") : "Missed it") : game === "wrongguy" ? x.n + " of 5" : game === "grid" ? x.n + " of 9" : game === "path" ? x.n + " of 3" : game === "huddle" ? x.n + " of 4" : game === "five" ? "Grade " + x.n : game === "perfect" || game === "blind" ? AR.said(game, g, {wins:x.n, places:x.n}) : x.n + " in a row"; }
      if (r.asleep) r.extra = "Slept through it"; return r;
    }).sort((a, b) => b.points - a.points);
    return AR.placed(rows);
  };
  /* Ties share a place, like on the server: 1, 2, 2, 4. Expects the best first */
  AR.placed = rows => { rows.forEach((r, i) => { r.rank = i && rows[i - 1].points === r.points ? rows[i - 1].rank : i + 1; }); return rows; };
})();
