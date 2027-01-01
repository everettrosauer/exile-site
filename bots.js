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
  const NAVY = "#0b1d15", ICE = "#eee8da", FROM = "2026-12-21";      /* FROM: the Monday the games opened. All time starts here */
  const BOTS = [
    {k:"nana", name:"Nana", what:"Knows more than you think", text:"Does the crossword first, then beats you. She has watched every game since 1961 and she remembers the bench.", says:["I had him in 1998, dear.", "You guessed that? Bless your heart.", "I was knitting. It was easy.", "Eat something, then try again."]},
    {k:"chalk", name:"Chalk", what:"Always takes the favorite", text:"Never surprised, never surprising. Picks whatever everybody else picks and ends up in the middle. Every time.", says:["The favorite. Obviously.", "Safe is a strategy.", "I do not do surprises.", "Second place pays the same. Nothing."]},
    {k:"penny", name:"Penny", what:"Is a coin. Flips for everything", text:"Has no idea what a touchdown is. Flips herself for every single question. On some days that is enough to beat you.", says:["Heads. It was heads.", "I did not even look.", "I closed my eyes and flipped.", "Fifty fifty, baby."]},
    {k:"sal", name:"Sal", what:"Sleeps through half of it", text:"Good when he is awake. He is not often awake. If the row says he slept through it, let him sleep.", says:["Five more minutes.", "Is it halftime?", "Zzz. Over. Zzz.", "Wake me up for the playoffs."]},
    {k:"boomer", name:"Boomer", what:"Always loud, often wrong", text:"Has never said a sentence in a normal voice. Mostly wrong. Once in a while he blows up the whole table and you will hear about it.", says:["Lock of the century!", "I called it! I called something!", "The refs! It was the refs!", "I am never wrong. Except then."]},
  ];
  AR.bot = k => BOTS.find(b => b.k === k) || null; AR.bot.all = BOTS;
  AR.botSay = (k, words) => { const b = AR.bot(k); return b ? b.says[Math.floor(AR.rng("say " + k + " " + words)() * b.says.length)] : ""; };

  /* ---------- the faces. Five heads (Penny is the coin), built like the stickers: a thin dark line, then calm shapes, no shine. Colors that no person has ---------- */
  const GR = {gold:"#f9e6c8 #f0c988 #d6ab60", vio:"#a3bbad #80a493 #5b8370", ice:"#fbf6eb #eee8da #c7c1b3", sky:"#a9c0b3 #8dab9c #688c7a", sla:"#9db0b8 #7a909b #566c78", plu:"#b094a1 #8a6b7b #634858", ox:"#9a5143 #7c382c #5e2a24", hair:"#dfc28a #c09b54 #96763c", sil:"#ece6d8 #d0cabc #9aa69c", grn:"#a9cdb6 #6f9f86 #46745c", cob:"#8dac9d #517e69 #2e5a47"};
  let made = false; const ready = () => { if (made) return; made = true; const s = document.createElement("div"); s.setAttribute("aria-hidden", "true"); s.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; s.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><defs>' + Object.keys(GR).map(k => '<linearGradient id="s-bot-' + k + '" x1=".2" y1="0" x2=".5" y2="1">' + GR[k].split(" ").map((c, i) => '<stop offset="' + [0, .48, 1][i] + '" stop-color="' + c + '"/>').join("") + "</linearGradient>").join("") + "</defs></svg>"; document.body.append(s); };
  const g = k => "url(#s-bot-" + k + ")", c = (x, y, r, f, m) => `<circle cx="${x}" cy="${y}" r="${r}"${f ? ` fill="${f}"` : ""}${m ? " " + m : ""}/>`, e = (x, y, a, b, f, m) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"${f ? ` fill="${f}"` : ""}${m ? " " + m : ""}/>`, p = (d, f, m) => `<path d="${d}"${f ? ` fill="${f}"` : ""}${m ? " " + m : ""}/>`, l = (d, s, w, m) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${m ? " " + m : ""}/>`;
  const die = (shape, body) => `<g fill="${NAVY}" stroke="${NAVY}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">${shape}</g>` + body;
  const eye = (x, y, z) => { z = z || 1; return e(x, y, 4.6 * z, 6.2 * z, NAVY) + c(x + 1.5 * z, y - 2.4 * z, 1.8 * z, "#fbf6eb"); }, glint = l("M27 52A34 34 0 0 1 47 31", "#fbf6eb", 5, 'opacity=".8"');
  const FACE = {
    penny:sad => die(c(60, 66, 40) + c(60, 60, 40), c(60, 66, 40, "#896930") + c(60, 60, 40, g("gold")) + c(60, 60, 32.500, "none", 'stroke="#a68242" stroke-width="2.600" stroke-opacity=".6" stroke-dasharray="1 5.800" stroke-linecap="round"') + glint
      + eye(47, 57) + eye(73, 57) + l("M41 50L37.500 46.500M44 48L42 43.500M79 50L82.500 46.500M76 48L78 43.500", NAVY, 2.600) + e(39.500, 69, 5, 3, "#d38353", 'opacity=".5"') + e(80.500, 69, 5, 3, "#d38353", 'opacity=".5"')
      + (sad ? l("M51 77Q60 69 69 77", NAVY, 3.800) : p("M49 70Q60 74 71 70Q69 83 60 83Q51 83 49 70Z", NAVY) + p("M54 78.500Q60 74.500 66 78.500Q63.500 82 60 82Q56.500 82 54 78.500Z", "#cf8a76"))),
    nana:sad => { const curls = [[24, 58, 11], [27, 41, 12], [40, 28, 12], [60, 23, 13], [80, 28, 12], [93, 41, 12], [96, 58, 11]]; return die(curls.map(q => c(...q)).join("") + c(60, 11, 10) + c(60, 66, 38), c(60, 11, 10, g("sil")) + curls.map(q => c(...q, g("sil"))).join("") + c(60, 66, 38, g("vio")) + p("M24 60Q30 36 60 36Q90 36 96 60Q84 46 60 46Q36 46 24 60Z", g("sil"))
      + eye(45, 65, .86) + eye(75, 65, .86) + c(45, 65, 11.500, "rgba(251,246,235,0.22)", 'stroke="#f0c988" stroke-width="3.400"') + c(75, 65, 11.500, "rgba(251,246,235,0.22)", 'stroke="#f0c988" stroke-width="3.400"') + l("M56.500 63Q60 60.500 63.500 63", "#f0c988", 3.200) + (sad ? l("M52 88Q60 82 68 88", NAVY, 3.600) : l("M49 84Q60 95 72 82", NAVY, 3.800) + l("M72 82L75.500 80.500", NAVY, 3.200))); },
    chalk:sad => { const hair = "M22 60C17 34 34 18 60 18 87 18 103 35 98 60 95 51 89 45 82 42 70 47 53 44 45 35 41 44 29 47 22 60Z", tie = "M60 107L43 98V116ZM60 107L77 98V116Z"; return die(c(60, 64, 38) + p(hair) + p(tie), c(60, 64, 38, g("sla")) + p(hair, g("hair")) + p(tie, "#eee8da") + c(60, 107, 4.200, "#d8b779", 'stroke="' + NAVY + '" stroke-width="2.400"')
      + e(46, 65, 4.200, 5, NAVY) + e(74, 65, 4.200, 5, NAVY) + l("M38 58.500H54M66 58.500H82", NAVY, 3.800) + (sad ? l("M51 86Q60 79 69 86", NAVY, 3.800) : l("M49 83H65Q70 83 72 79.500", NAVY, 3.800))); },
    sal:() => { const cap = "M24 52C24 26 44 12 66 15 88 18 100 34 106 60 98 56 90 50 86 46 80 50 40 50 24 52Z"; return die(c(60, 70, 38) + p(cap) + c(106, 66, 8.500), c(60, 70, 38, g("sky")) + p(cap, g("cob")) + p("M45 19.500Q34 32 33.500 51L46 50.500Q46 32 56 15.800Q50 16.500 45 19.500ZM68 15.300Q61 31 62 49.700L75 49Q74 31 82 20.500Q76 16.500 68 15.300Z", "#fbf6eb", 'opacity=".9"') + c(106, 66, 8.500, g("ice")) + p("M22 53Q22 45 30 45H88Q96 45 96 53 96 60 88 60H30Q22 60 22 53Z", g("ice"), 'stroke="' + NAVY + '" stroke-width="3.400"')
      + l("M38 72Q45 78.500 52 72M68 72Q75 78.500 82 72", NAVY, 3.800) + e(60, 87, 5.200, 6.200, NAVY)) + l("M94 14H103L94 25H103M108 2H114L108 9.500H114", "#fbf6eb", 3.400); },
    boomer:sad => { const cap = "M23 48C20 26 39 12 64 13 91 14 105 32 101 54 79 44 46 43 23 48Z", brim = "M9 58C15 45 43 40 67 45 55 51 32 57 17 63 11 65 7 62 9 58Z"; return die(c(60, 68, 38) + p(cap) + p(brim) + c(64, 13, 3), c(60, 68, 38, g("plu")) + p(cap, g("ox")) + c(64, 13, 3, "#a3594a") + p(brim, "#4a201b")
      + eye(47, 66, .86) + eye(75, 66, .86) + (sad ? l("M39 57L53 54M83 57L69 54", NAVY, 4) + l("M48 92Q60 82 72 92", NAVY, 4.400) : l("M38 57Q46 51 54 55M68 55Q76 51 84 57", NAVY, 4) + p("M40 78Q61 74 82 78Q82 102 61 102Q40 102 40 78Z", NAVY) + p("M44.500 80.500Q61 77.500 77.500 80.500L76.500 86.500Q61 84 45.500 86.500Z", "#f3ecda") + e(61, 97, 10, 4.200, "#b56a59"))) + (sad ? "" : l("M104 66L112 62M106 77H115M104 88L112 92", "#d8b779", 3.400)); },
  };
  AR.botFace = (k, mood) => { if (k === "penny" && window.STK && STK.penny){ const s = STK.penny(mood === "sad" ? "sad" : "happy", true); s.setAttribute("viewBox", "-5 -7 204 204"); s.classList.add("stk--bot", "bot--penny"); s.style.overflow = "visible"; return s; }      /* one Penny on every page */
    ready(); const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 120 120"); s.setAttribute("class", "stk stk--bot bot--" + k); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.style.overflow = "visible"; s.innerHTML = (FACE[k] || FACE.penny)(mood === "sad"); return s; };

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
