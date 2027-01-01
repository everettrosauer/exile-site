/* Divisions: the weekly ladder. Nine of them, from the Couch to Legends. From Monday 4 am in New York you sit at a table of 20, points are the xp of the week, the top 5 go up, the
   bottom 5 get exiled one down. /ranks shows all of it (ranks.js), a strip under every finished daily game says who you just passed (pocket.js, AR.prize), the front page has one line (start.js),
   /me a badge, and on Monday there is a moment for how the week ended. The other 19 are house players, and it says so everywhere.
     The rules, no page in them, node can run them (tests/climb/rules.mjs):
     CLB.DIV                       the divisions: n name, on "in Varsity", to "Varsity", t a joke, down what is said when you land there from above, a g s z the xp of the week of the best, the 5th, the 15th and the last house player
     CLB.day(ms) week(ms) end(w)   today and the Monday of this week in New York, days turn at 4 am. When the week w ends, in ms
     CLB.board(S, ms, p)           the table at that moment with me and my p points: {rows:[{k, n, say, p, r, me}], place, over, up, safe}. up: what is missing to the first five, safe: to get out of the last five
     CLB.turn(S, week, p)          the week is over: up, down or stay. Away for whole weeks: one step down at most
     Everything about the house players is thrown from the week, the division and this phone's own number (S.s): the same table after a reload, on any day, and nothing about them is ever kept.
     What is kept, in the store "climb": {v, s my number, d division, w its Monday, j the day of that week I sat down (0 Monday), p my points, x my xp in all when I read them, at when, r rings, b the best division, n weeks done,
                                   saw:{t, p} the last look at the ladder, e the end of a week nobody has seen yet: {w, d from, to, k place, p, g weeks gone, r ring}}
     On a page: CLB.sync(hint)     my points now, from the login or from this phone, and the turn of the week. {S, was: my points before} or null for somebody who never played
     CLB.badge(d)  strip(node, r)  slim(node)  show(e)  waits()      the sticker, the strip under a result, the line on the front page, the end of a week, is there one to show */
(function(){
  "use strict";
  const all_ = typeof window === "undefined" ? globalThis : window; if (all_.CLB) return; const CLB = all_.CLB = {}, H = 36e5, DAY = 864e5;

  /* ================= the rules ================= */
  const DIV = CLB.DIV = [
    {n:"Couch", on:"on the Couch", to:"the Couch", a:380, g:190, s:40, z:5, t:"Everybody starts here. Nobody falls off.", down:"It is still warm."},
    {n:"Backyard", on:"in the Backyard", to:"the Backyard", a:540, g:290, s:75, z:10, t:"Two hand touch. The dog plays safety.", down:"The dog missed you."},
    {n:"Rec league", on:"in the Rec league", to:"the Rec league", a:720, g:410, s:150, z:15, t:"Everybody gets a ribbon.", down:"You do get a ribbon."},
    {n:"JV", on:"in JV", to:"JV", a:930, g:550, s:200, z:20, t:"Real jerseys. Your mom is in the stands.", down:"The jacket goes back in the closet."},
    {n:"Varsity", on:"in Varsity", to:"Varsity", a:1180, g:710, s:300, z:30, t:"You get the jacket.", down:"Your old locker still smells."},
    {n:"College", on:"in College", to:"College", a:1500, g:910, s:480, z:45, t:"Undecided major. Very decided picks.", down:"Back to class. The dorm has bunk beds."},
    {n:"Pro", on:"in Pro", to:"Pro", a:1950, g:1180, s:640, z:60, t:"You have your own shoe now.", down:"The shoe is on sale."},
    {n:"All Pro", on:"in All Pro", to:"All Pro", a:2550, g:1560, s:800, z:90, t:"People argue about you on TV.", down:"The statue has to wait."},
    {n:"Legends", on:"in Legends", to:"Legends", a:3300, g:2050, s:1100, z:130, t:"Nothing above this. Only rings.", down:""},
  ];
  const TOP = CLB.TOP = DIV.length - 1, UP = CLB.UP = 5, OUT = CLB.OUT = 15;      /* the first five go up, whoever is behind the fifteenth goes down */

  /* ---------- the clock ---------- */
  const F = new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", hourCycle:"h23", year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit"});
  const ny = ms => { const o = {}; F.formatToParts(new Date(ms)).forEach(x => { o[x.type] = x.value; }); return {d:o.year + "-" + o.month + "-" + o.day, h:Number(o.hour) % 24}; };
  const plus = CLB.plus = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * DAY).toISOString().slice(0, 10), dow = d => (new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7;
  CLB.day = ms => { const x = ny(ms); return x.h < 4 ? plus(x.d, -1) : x.d; };
  CLB.week = ms => { const d = CLB.day(ms); return plus(d, -dow(d)); };
  const four = new Map(), at4 = d => { if (!four.has(d)){ const t = Date.parse(d + "T08:00:00Z"); four.set(d, ny(t).h === 4 ? t : t + H); } return four.get(d); };      /* 4 am in New York is 8 or 9 in London, the clocks change twice a year */
  CLB.end = w => at4(plus(w, 7)); CLB.nth = n => n + (["", "st", "nd", "rd"][n] || "th");
  CLB.daysLeft = ms => 7 - dow(CLB.day(ms)); const WORD = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"], word = CLB.word = n => WORD[n] || String(n);
  CLB.left = ms => { const n = CLB.daysLeft(ms); return n === 1 ? "Last day" : word(n) + " days left"; };

  /* ---------- the house players ----------
     habit: how a week is spread. d: Monday to Sunday. h: [from, to, how often], hours after 4 am in New York */
  const EV = [1, 1, 1, 1, 1, 1, 1], WK = [1, 1, 1, 1, 1, 0, 0], HAB = {
    dawn:{d:EV, h:[[1, 4, 5], [13, 17, 1]]}, noon:{d:EV, h:[[7.500, 9.500, 4], [15, 18, 1]]}, eve:{d:EV, h:[[14, 19, 1]]}, night:{d:EV, h:[[20, 23.800, 4], [17, 20, 1]]}, bus:{d:[1, 1, 1, 1, 1, .4, .4], h:[[3, 5, 1], [12.500, 14.500, 1]]},
    sun:{d:[0, 0, 0, 0, 0, 0, 1], h:[[5, 18, 1]]}, wknd:{d:[0, 0, 0, 0, .3, 1, 1.200], h:[[5, 19, 1]]}, fizz:{d:[1.500, 1, .5, 0, 0, 0, 0], h:[[3, 18, 1]]}, late:{d:[.1, 0, 0, 0, 0, 0, 1], h:[[14, 20, 1]]}, mon:{d:[1, .1, 0, 0, 0, 0, 0], h:[[2, 17, 1]]},
    odd:{d:[1, 0, 1, 0, 1, 0, 1], h:[[4, 18, 1]]}, any:{d:EV, h:[[3, 20, 1]]}, work:{d:WK, h:[[5, 13, 1]]}, slow:{d:EV, h:[[2, 20, 1]], most:28}, flip:{d:EV, h:[[4, 19, 1]], coin:.5}, nap:{d:EV, h:[[9, 21, 1]], coin:.45}, loud:{d:[1.400, .4, .3, .6, .3, .9, 1.800], h:[[8, 19, 1]]},
  };
  /* key, name, habit, how good (0 to 1), what they are like. The first five are the house bots of bots.js and sit at every table. All made up, no real person */
  const CAST = CLB.CAST = [
    ["nana", "Nana", "dawn", .8, "First the crossword, then you."], ["chalk", "Chalk", "noon", .55, "The safe pick. Every day at noon."], ["penny", "Penny", "flip", .5, "Flips a coin if today is a day."], ["sal", "Sal", "nap", .4, "Good when awake. So, sometimes."], ["boomer", "Boomer", "loud", .6, "Loud on Sundays!"],
    ["biscuit", "Biscuit", "dawn", .6, "Up at five. Every single day."], ["rooster", "Rooster", "dawn", .5, "Plays before you wake up. Tells everybody."], ["latte", "Latte", "dawn", .4, "Nothing before the first cup."],
    ["noodle", "Noodle", "noon", .5, "Plays in the lunch line."], ["pretzel", "Pretzel", "noon", .35, "Lunch break only. Never late."],
    ["gravy", "Gravy", "eve", .6, "After dinner. From the couch."], ["grumps", "Grumps", "eve", .5, "Hates every game. Plays every night."], ["slippers", "Slippers", "eve", .4, "Every night. In slippers."],
    ["owlbert", "Owlbert", "night", .65, "Passes people while they sleep."], ["nightlight", "Nightlight", "night", .45, "Awake at two. Do not ask."],
    ["zippy", "Zippy", "bus", .55, "Plays on the bus. There and back."], ["stubs", "Stubs", "bus", .4, "Always in a line somewhere."],
    ["sunny", "Sunny", "sun", .55, "Only plays on Sundays."], ["brunch", "Brunch", "sun", .4, "Sunday at eleven. Stays all day."], ["tailgate", "Tailgate", "sun", .6, "Sundays. From a parking lot."],
    ["waffles", "Waffles", "wknd", .55, "Weekends only. Big ones."], ["flipflop", "Flipflop", "wknd", .4, "Works all week. Plays all weekend."],
    ["fizzle", "Fizzle", "fizz", .6, "Hot on Monday. Gone by Wednesday."], ["gymbag", "Gymbag", "fizz", .45, "Big plans every Monday. Quits on Wednesday."],
    ["buzzer", "Buzzer", "late", .6, "Nothing all week. Then the last evening."], ["homework", "Homework", "late", .5, "Does the whole week on Sunday night."], ["turbo", "Turbo", "mon", .55, "The whole week on Monday. Then a nap."],
    ["hiccup", "Hiccup", "odd", .5, "Every other day. Never two in a row."], ["yoyo", "Yoyo", "odd", .6, "Up one day, gone the next."],
    ["pickles", "Pickles", "any", .55, "Gets sour when you pass."], ["coupon", "Coupon", "any", .5, "Only plays free games. Lucky."], ["doink", "Doink", "any", .4, "Hits the post. Keeps kicking."], ["fumbles", "Fumbles", "any", .3, "Drops the phone a lot."], ["meatball", "Meatball", "any", .5, "Rolls in whenever."],
    ["popcorn", "Popcorn", "any", .6, "Pops up when you least expect it."], ["boo", "Boo", "night", .5, "Nobody has ever seen Boo."], ["cactus", "Cactus", "any", .45, "Needs no water and no friends."], ["tater", "Tater", "eve", .35, "One thumb. No hurry."],
    ["stapler", "Stapler", "work", .5, "Plays in meetings. Monday to Friday."], ["intern", "Intern", "work", .6, "Nine to five, and not working."], ["turtle", "Turtle", "slow", .6, "Slow. Never stops."], ["molasses", "Molasses", "slow", .5, "A little bit, all day long."],
    ["prof", "Prof", "eve", .9, "Reads the rules twice. Then wins."], ["duchess", "Duchess", "any", .95, "Does not lose. Refuses to."], ["sandbag", "Sandbag", "any", .02, "Loses on purpose. Wants the first pick."], ["mittens", "Mittens", "any", .12, "Plays in mittens. It shows."], ["cushion", "Cushion", "eve", .15, "Keeps the bench warm. Likes it there."], ["muffin", "Muffin", "noon", .2, "Here for the snacks."],
  ].map(([k, n, h, f, say]) => ({k, n, h, f, say}));

  /* the same dice as AR.rng: words in, the same numbers out, on every phone */
  const rng = words => { let a = 2166136261; for (const c of String(words)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const mix = (l, dice) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(dice() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* what the house player on place i has at the end: from the best over the fifth and the fifteenth to the last, evenly */
  const goal = (D, i) => { const [a, b, x, y] = i <= 4 ? [D.a, D.g, 0, 4] : i <= 14 ? [D.g, D.s, 4, 14] : [D.s, D.z, 14, 18]; return a * Math.pow(b / a, (i - x) / (y - x)); };
  /* one week of one of them, as single games: [when, who, xp]. A game gives 10 to 100, like yours */
  function plays(m, w, j, dice){
    const h = HAB[m.h], W = h.d.map((x, i) => { const a = dice(), b = dice(); return i < j || (h.coin && a > h.coin) ? 0 : x * (.6 + .8 * b); }), sum = W.reduce((a, x) => a + x, 0), out = []; if (!sum) return out; let over = 0;
    W.forEach((x, i) => {
      const day = Math.min(760, m.t * x / sum) + over, n = Math.max(1, Math.min(h.most || 14, Math.round(day / (30 + 26 * dice())))), S = Array.from({length:n}, () => .5 + dice()), all = S.reduce((a, b) => a + b, 0); over = 0; if (day < 10){ over = day; return; }
      S.forEach(q => { const g = Math.min(100, 5 * Math.round(day * q / all / 5)); if (g < 10){ over += g; return; } let z = dice() * h.h.reduce((a, b) => a + b[2], 0), k = 0; while (k < h.h.length - 1 && z >= h.h[k][2]) z -= h.h[k++][2]; out.push([at4(plus(w, i)) + (h.h[k][0] + (h.h[k][1] - h.h[k][0]) * dice()) * H, m.k, g]); });
    }); return out;
  }
  /* who sits here this week, and everything they are going to do. Somebody who sat down in the middle of a week (j) gets a table that sat down on the same day, so the first Sunday is not lost before it began */
  const had = new Map(), table = S => {
    const key = [S.s, S.w, S.d, S.j || 0].join(); if (had.has(key)) return had.get(key); const base = [S.s, S.w, S.d].join(" "), dice = rng("table " + base), j = S.j || 0, D = DIV[S.d], part = Math.pow((7 - j) / 7, .75);
    const men = CAST.slice(0, 5).concat(mix(CAST.slice(5), dice).slice(0, 14)).map(c => Object.assign({}, c, {q:c.f + .7 * (dice() - .5)})).sort((a, b) => b.q - a.q); men.forEach((m, i) => { m.t = goal(D, i) * (.94 + .12 * dice()) * part; });
    const log = men.flatMap(m => plays(m, S.w, j, rng(base + " " + m.k))).sort((a, b) => a[0] - b[0]), T = {men, log}; if (had.size > 12) had.clear(); had.set(key, T); return T;
  };
  CLB.board = (S, ms, p) => {
    const T = table(S), sum = {}; for (const [t, k, g] of T.log){ if (t > ms) break; sum[k] = (sum[k] || 0) + g; } p = Math.max(0, Math.round(Number(p) || 0));
    const rows = T.men.map(m => ({k:m.k, n:m.n, say:m.say, p:sum[m.k] || 0})).sort((a, b) => b.p - a.p), i = rows.filter(r => r.p > p).length, me = {k:"me", me:true, n:"You", p};      /* level with a house player: you are in front */
    rows.splice(i, 0, me); rows.forEach((r, x) => { r.r = x + 1; }); return {rows, me, place:i + 1, over:rows[i - 1] || null, up:i + 1 > UP ? rows[UP - 1].p - p : 0, safe:i + 1 > OUT ? rows[OUT - 1].p - p : 0};
  };
  /* who plays when, for the tables on /ranks: the xp of one of them on one day, or in the week so far */
  CLB.xpOf = (S, k, ms, day) => table(S).log.reduce((n, [t, who, g]) => n + (who === k && t <= ms && (!day || CLB.day(t) === day) ? g : 0), 0);
  CLB.sit = (ms, j, s) => ({v:1, s, d:0, w:CLB.week(ms), j, p:0, x:0, at:0, r:0, b:0, n:0, saw:null, e:null});
  CLB.turn = (S, week, p) => {
    if (!(week > S.w)) return S; const gone = Math.round((Date.parse(week) - Date.parse(S.w)) / DAY / 7) - 1, k = CLB.board(S, CLB.end(S.w) - 1, p).place, r = S.d === TOP && k <= UP ? 1 : 0; let to = S.d + (k <= UP && S.d < TOP ? 1 : k > OUT && S.d > 0 ? -1 : 0); if (gone > 0) to = Math.max(0, S.d - 1, to - 1);      /* the weeks without a visit cost one step, however many they were */
    return Object.assign({}, S, {d:to, w:week, j:0, p:0, x:0, at:0, r:S.r + r, b:Math.max(S.b, to), n:S.n + 1, saw:null, e:{w:S.w, d:S.d, to, k, p:Math.round(p) || 0, g:Math.max(0, gone), r}});
  };
  if (typeof document === "undefined" || !all_.AR) return;

  /* ================= the plate of a step =================
     A brass plate with the number of the step, one to nine. Its name always stands next to it */
  const svg = (body, cls) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 120 120"); s.setAttribute("class", "stk clb" + (cls ? " " + cls : "")); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.style.overflow = "visible"; s.innerHTML = body; return s; };
  let brass = 0; CLB.badge = (d, cls) => { const n = (DIV[d] ? d : 0) + 1, id = "clb-br" + ++brass; return svg(`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8e9bf"/><stop offset=".4" stop-color="#d0a860"/><stop offset="1" stop-color="#8a6632"/></linearGradient></defs><rect x="12" y="17" width="96" height="90" rx="10" fill="#04130c" opacity=".3"/><rect x="12" y="14" width="96" height="90" rx="10" fill="url(#${id})"/><path d="M19 17.500H100M15.500 22V92" fill="none" stroke="#fffaf0" stroke-width="2" stroke-linecap="round" opacity=".7"/><circle cx="22" cy="24" r="3" fill="#7a582b"/><circle cx="98" cy="94" r="3" fill="#4a3213"/><text x="61" y="81" text-anchor="middle" font-family="ExileHead,Georgia,serif" font-weight="700" font-size="62" fill="#fbeec8" opacity=".7">${n}</text><text x="60" y="79.500" text-anchor="middle" font-family="ExileHead,Georgia,serif" font-weight="700" font-size="62" fill="#4a3213">${n}</text>`, cls); };

  /* ================= my points, and the turn of the week ================= */
  const {h, el, ico, store} = {h:AR.h, el:EX.el, ico:AR.ico, store:AR.store}, num = v => Number.isFinite(v) ? v : 0, week = () => CLB.week(AR.now());
  const read = CLB.read = () => { const o = store.get("climb"); if (!o || o.v !== 1 || !DIV[o.d] || !/^\d{4}-\d\d-\d\d$/.test(o.w) || dow(o.w) || !Number.isFinite(o.s)) return null; const S = Object.assign(CLB.sit(AR.now(), 0, o.s), o); ["p", "x", "at", "r", "b", "n"].forEach(k => { S[k] = num(S[k]); }); if (!(S.j >= 0 && S.j < 7)) S.j = 0; if (S.saw && !Number.isFinite(S.saw.t)) S.saw = null; if (S.e && !DIV[S.e.to]) S.e = null; return S; };
  const keep = CLB.keep = more => { const S = read(); if (!S) return null; Object.assign(S, more); store.set("climb", S); return S; };
  /* one day of the pocket: 10 for showing up and the xp of every game. Higher gives 100 a day at most, both leagues together (pocket.js) */
  CLB.xpDay = D => { let on = false; const n = Object.entries(D || {}).reduce((a, [g, l]) => { const v = Object.values(l || {}); on = on || v.length > 0; const x = v.reduce((b, r) => b + num(r && r.xp), 0); return a + (g === "higher" ? Math.min(100, x) : x); }, 0); return on ? 10 + n : 0; };
  /* the xp of a week from what this phone keeps: the same sum as "This week" on /ranks. And the first day of it that has a game */
  const kept = w => { const s = store.get("pocket") || {}, on = d => d >= w && d < plus(w, 7), when = x => on(CLB.day(Date.parse(x.at) || 0)); let first = ""; const n = Object.keys(s.days || {}).sort().filter(on).reduce((a, d) => { const x = CLB.xpDay(s.days[d]); if (x) first = first || d; return a + x; }, 0); return {first, p:n + 40 * (s.slips || []).filter(x => x.status === "won" && when(x)).length + 15 * (s.turns || []).filter(x => x.result === "hit" && when(x)).length}; };
  let busy = null; CLB.sync = hint => busy || (busy = sync(hint || {}).finally(() => { busy = null; }));
  async function sync(hint){
    const inn = AR.arcadeUp && AR.arcadeUp() && !!await EX.token().catch(() => null); let p = null, x = 0, first = "";
    if (inn) try { const r = await AR.arcade("ranks", {game:"xp", span:"week"}); if (!r.pocket){ p = r.me ? num(r.me.points) : 0; const m = hint.xp ? {xp:hint.xp} : await AR.arcade("me"); x = num(m.xp); if (p && !read()){ const d = await AR.arcade("ranks", {game:"xp", span:"day"}).catch(() => null); first = d && d.me && d.me.points === p ? CLB.day(AR.now()) : m.flame && m.flame.days ? plus(CLB.day(AR.now()), (m.flame.today ? 1 : 0) - m.flame.days) : ""; } } } catch (_) { if (!read()) return null; }      /* no connection: then what we knew */
    const now = week(), S0 = read(), k = kept(now); if (!inn){ p = S0 && S0.x ? Math.max(S0.w === now ? S0.p : 0, k.p) : k.p; first = k.first; }      /* logged out for a moment: what the account had still counts */
    if (!S0){ if (!p) return null; const k0 = store.get("climb"), S = Object.assign(CLB.sit(AR.now(), first > now ? Math.min(6, dow(first)) : 0, k0 && k0.s > 0 && Number.isFinite(k0.s) ? k0.s : 1 + Math.floor(Math.random() * 999999)), {p, x, at:AR.now()}); store.set("climb", S); return {S, was:0, first:true}; }
    let S = S0, was = S.p; if (now > S.w){ const gone = plus(S.w, 7) < now; if (p === null && inn) return {S, was}; S = CLB.turn(S, now, inn && S.x && x && !gone ? S.p + Math.max(0, x - S.x - p) : Math.max(S.p, inn ? 0 : kept(S.w).p)); was = 0; }      /* the login only tells the week that is on. What came in after the last look at the old one is in the xp of all time */
    if (p !== null){ S.p = p; S.x = x || (inn ? S.x : 0) || S.x; } S.at = AR.now(); store.set("climb", S); return {S, was};
  }

  /* ================= words ================= */
  const nth = CLB.nth, last = () => CLB.daysLeft(AR.now()) === 1, more = n => AR.num(n) + " more ";
  /* what is at stake, in one line. short: for a strip */
  CLB.stake = (S, B) => B.place <= UP ? S.d === TOP ? "Stay in the top 5 and you get a ring." : "Stay in the top 5 and you go up." : B.safe && S.d ? more(B.safe) + "to stay out of exile." : more(B.up) + (S.d === TOP ? "for a ring." : "to go up.");
  const names = l => l.length < 3 ? l.map(r => r.n).join(" and ") : l[0].n + " and " + (l.length - 1) + " more";
  const CSS = ".clb{display:block;overflow:visible}.clb-s{display:grid;grid-template-columns:50px minmax(0,1fr) 22px;align-items:center;gap:10px;min-height:66px;padding:6px 10px 7px 9px;border-radius:14px;background:#27523f;box-shadow:var(--ring);color:#fdf6e6;text-align:left;text-decoration:none;-webkit-tap-highlight-color:transparent}.clb-s:active{transform:translateY(1px)}.clb-s .clb{width:50px;height:50px}.clb-s b{display:block;font:700 .98rem/1.22 var(--ui,ExileText),sans-serif;overflow-wrap:anywhere;text-wrap:balance}.clb-s .prize__t small,.clb-s small{display:block;margin-top:2px;color:#ded6c0;font:600 .86rem/1.25 var(--ui,ExileText),sans-serif}.clb-s>.ico{width:22px;height:22px;stroke-width:3}.clb-s.is-up{box-shadow:inset 0 0 0 1px rgba(139,219,177,.45)}.clb-s.is-out{background:#5e2a24;box-shadow:inset 0 0 0 1px rgba(212,88,67,.5)}.clb-s.is-out small{color:#e6d6cb}"
    + ".clb-l{display:grid;grid-template-columns:40px minmax(0,1fr) auto 20px;align-items:center;gap:10px;min-height:56px;margin:0 0 8px;padding:8px 12px 8px 9px;border-radius:14px;background:rgba(250,243,226,0.07);box-shadow:var(--ring);color:#fdf6e6;text-decoration:none;-webkit-tap-highlight-color:transparent}.clb-l:active{background:rgba(250,243,226,0.12)}.clb-l .clb{width:40px;height:40px}.clb-l b{display:block;font:700 1.22rem/1 var(--disp);text-transform:none}.clb-l small{display:block;margin-top:4px;font:500 .8rem/1.25 var(--ui);color:#ded6c0}.clb-l>.ico{width:20px;height:20px;stroke-width:3;opacity:.8}.clb-l__k{font:800 1.7rem/1 var(--num);text-align:right}.clb-l__k sup{font-size:.56em;line-height:0;vertical-align:.52em;margin-left:1px}.clb-l.is-up .clb-l__k{color:#a5d5bd}.clb-l.is-out .clb-l__k{color:#d4b0a8}@media (min-width:1000px){.clb-l{min-height:66px;margin:0 0 10px;padding:8px 16px 8px 12px;grid-template-columns:50px minmax(0,1fr) auto 22px;gap:14px}.clb-l .clb{width:50px;height:50px}.clb-l b{font-size:1.44rem}.clb-l small{font-size:.9rem}.clb-l__k{font-size:2.1rem}}"
    + ".clb-d{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;color:#fdf6e6;overflow:hidden auto;background:radial-gradient(90% 56% at 50% 30%,#27523f,#28362f 42%,#17241e);font-family:var(--ui)}.clb-d::backdrop{background:#17241e}.clb-d[open]{animation:kfade .22s}.clb-d.is-out{background:radial-gradient(90% 56% at 50% 30%,#213029,#18251f 46%,#111f19)}.clb-d.is-ring,.clb-d.is-up{background:radial-gradient(90% 56% at 50% 30%,#27523f,#27523f 42%,#17241e)}.clb-d__in{position:relative;z-index:1;display:grid;grid-template-rows:minmax(190px,1fr) auto;justify-items:center;width:min(100%,560px);min-height:100%;margin:0 auto;padding:calc(10px + env(safe-area-inset-top,0px)) 20px calc(18px + env(safe-area-inset-bottom,0px));text-align:center}"
    + ".clb-d__x{position:absolute;z-index:3;right:12px;top:calc(12px + env(safe-area-inset-top,0px));display:grid;place-items:center;width:46px;height:46px;border:0;border-radius:50%;background:rgba(18,32,26,0.5);box-shadow:inset 0 0 0 1px rgba(212,205,195,0.4);color:#fdf6e6;cursor:pointer}.clb-d__x .ico{width:22px;height:22px}.clb-d__s{position:relative;align-self:center;display:grid;place-items:center;width:min(64vw,35vh,300px);aspect-ratio:1}.clb-d__s>*{grid-area:1/1}.clb-d__s .clb{width:100%;height:auto;filter:drop-shadow(0 22px 20px rgba(1,4,2,0.33))}.clb-d__f{position:fixed;inset:0;overflow:hidden;pointer-events:none}.clb-d__r{position:absolute;left:50%;top:34%;width:1200px;height:1200px;margin:-600px 0 0 -600px;background:radial-gradient(circle,rgba(243,236,218,.07),transparent 40%);pointer-events:none}.is-out>.clb-d__f,.is-stay>.clb-d__f,.is-away>.clb-d__f{display:none}"
    + ".clb-d__o{margin:0 0 8px;font:600 .95rem/1.3 var(--ui);color:#ded6c0}.clb-d h2{margin:0;font:700 clamp(2.7rem,14.500vw,5rem)/.86 var(--disp);letter-spacing:-.01em;text-transform:none;text-wrap:balance;text-shadow:none}.clb-d h2 em{font-style:inherit;color:#c8887b}.clb-d p.clb-d__p{margin:12px auto 0;max-width:34ch;font:500 1.06rem/1.42 var(--ui);color:#ece5d4;text-wrap:balance}.clb-d__b{display:grid;gap:12px;width:100%;margin-top:20px}.clb-d__b .btn{width:100%;min-height:54px;display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none}"
    + ".clb-d__h{display:grid;width:100%;height:100%;place-items:center}.clb-t{position:absolute;left:50%;bottom:-2%;width:112%;margin-left:-56%;height:30px}.clb-t::before{content:'';position:absolute;inset:-4px 0 -26px;border-radius:50%;background:radial-gradient(50% 50% at 50% 50%,#0d1a14 60%,rgba(13,26,20,0))}.clb-t i{position:absolute;top:6px;width:50%;height:16px;background:repeating-linear-gradient(-45deg,#a55c4b 0 12px,#5e2e23 12px 24px);box-shadow:none}.clb-t i:first-child{left:0;border-radius:7px 0 0 7px;transform-origin:0 50%}.clb-t i:last-child{right:0;border-radius:0 7px 7px 0;transform-origin:100% 50%}.clb-d__z{position:absolute;z-index:2;right:-9%;top:46%;width:78%;padding:3px;border-radius:11px;background:rgba(17,31,25,0.84);transform:rotate(-7deg)}.clb-d__z svg{display:block;width:100%;height:auto}"
    + "@media (max-height:600px){.clb-d h2{font-size:2.5rem}.clb-d p.clb-d__p{margin-top:8px;font-size:.96rem;line-height:1.35}.clb-d__b{margin-top:14px;gap:10px}.clb-d__in{grid-template-rows:minmax(150px,1fr) auto}}@media (min-width:800px){.clb-d__b{grid-template-columns:1fr 1fr}.clb-d__s{width:min(40vh,340px)}}";
  const dress = () => { if (document.getElementById("clb-css")) return; const s = el("style"); s.id = "clb-css"; s.textContent = CSS; document.head.append(s); };

  /* ---------- under the result of a daily game ----------
     r: what the game brought. Says who was passed only once: somebody who comes back to look at the result sees where they stand */
  let told = null;
  CLB.strip = async (box, r) => {
    const G = await CLB.sync({xp:r && r.xp}).catch(() => null); if (!G || !box) return box && box.remove(); dress(); const {S} = G, now = AR.now(), B = CLB.board(S, now, S.p), key = S.w + S.p; const got = r && r.gained > 0 ? Math.min(r.gained, S.p) : 0; if (S.p > G.was) told = {key, got, by:B.rows.filter(x => !x.me && x.p > S.p - got && x.p <= S.p), first:G.first}; const T = told && told.key === key ? told : null, D = DIV[S.d];
    const a = el("a", "clb-s" + (S.e ? "" : B.place <= UP ? " is-up" : B.safe && S.d ? " is-out" : "")); a.href = "/ranks";
    const t = S.e ? "New week, new table." : T && T.first ? "You are in. " + nth(B.place) + " " + D.on + "." : (T && T.got ? "+" + AR.num(T.got) + " xp. " + (T.by.length ? "You passed " + names(T.by) + ", " : "You are ") : "") + nth(B.place) + " " + D.on + ".", s = S.e ? "See how the last one ended." : (last() ? "Last day. " : "") + CLB.stake(S, B);
    a.append(CLB.badge(S.d), h("span", "", el("b", null, t), el("small", null, s)), ico("next")); box.replaceChildren(a); if (T && a.animate && !AR.CALM.matches) a.animate([{transform:"translateY(16px) scale(.96)", opacity:0}, {transform:"none", opacity:1}], {duration:360, easing:"cubic-bezier(.3,1.4,.5,1)"});
  };

  /* ---------- one line on the front page ---------- */
  CLB.slim = async (box, any) => {      /* any: also for somebody who has played before but has no seat yet */
    dress(); const seat = () => { const a = el("a", "clb-l"); a.href = "/ranks"; a.append(CLB.badge(0), h("span", "", el("b", null, "Get a seat"), el("small", null, "Table of 20. Top 5 go up, bottom 5 get exiled.")), el("span"), ico("next")); box.replaceChildren(a); }, paint = S => { const D = DIV[S.d], now = AR.now(), B = CLB.board(S, now, S.p), on = S.p > 0, a = el("a", "clb-l" + (!on ? "" : B.place <= UP ? " is-up" : B.safe && S.d ? " is-out" : "")), k = h("span", "clb-l__k", on ? String(B.place) : "", on ? el("sup", null, nth(B.place).slice(-2)) : ""); a.href = "/ranks"; a.append(CLB.badge(S.d), h("span", "", el("b", null, D.n), el("small", null, CLB.left(now) + ". " + (on ? CLB.stake(S, B) : "One game and you have a place."))), on ? k : el("span"), ico("next")); const was = box.firstChild, had = was && was === document.activeElement; box.replaceChildren(a); if (had) a.focus({preventScroll:true}); };
    const S = read(); if (S && S.w === week()) paint(S); if (S && S.w === week() && AR.now() - S.at < (S.x ? 6e4 : 3e5)) return S; const G = await CLB.sync().catch(() => null); if (G) paint(G.S); else if (!S && any) seat(); else if (!S) box.remove(); return G && G.S;
  };

  /* ---------- the end of a week, over everything, once ----------
     Waits until nothing else is open, never lies on top of an invite, and is marked as seen the moment it opens. A tap in the middle of it goes to the end */
  CLB.waits = () => { const S = read(); return !!(S && S.e); };
  const invited = () => /[?&#](?:code|join|from|beat|g|t|r|p)=/.test(location.search + location.hash), taken = () => document.hidden || AR.open() || AR.busy || document.querySelector("dialog[open],.boom,.shcard"), date = w => new Intl.DateTimeFormat("en-US", {month:"long", day:"numeric", timeZone:"UTC"}).format(new Date(w + "T12:00:00Z"));
  /* everything that is said about it, and the picture for the chat */
  CLB.tell = e => {
    const A = DIV[e.d], Z = DIV[e.to], pts = AR.num(e.p) + " xp", kind = e.g ? "away" : e.to > e.d ? "up" : e.to < e.d ? "out" : e.r ? "ring" : "stay", place = nth(e.k) + " of 20", weeks = e.g === 1 ? "a whole week" : word(e.g).toLowerCase() + " weeks", S = read() || {r:1}, rings = Math.max(1, S.r);
    const o = {up:{h:"Hello, " + Z.n, p:place + " " + A.on + " with " + pts + ". " + Z.t, say:"I am going up to " + Z.to + " on Exile. " + nth(e.k) + " of 20 this week. Come and get me.", go:"Show it off", tone:"gold", big:"Up to " + Z.to},
      out:{h:"Exiled to " + Z.to, p:place + " " + A.on + ". " + (Z.down || "") + " Top 5 brings you right back.", say:"I got exiled to " + Z.to + ". " + nth(e.k) + " of 20. Not a word.", go:"Tell the chat", tone:"red", big:"Exiled to " + Z.to},
      ring:{h:rings > 1 ? "Ring number " + rings : "You got a ring", p:place + " " + A.on + " with " + pts + ". Nothing above this, so you get jewelry.", say:"I got a ring on Exile. " + nth(e.k) + " of 20 in Legends. There is nothing above that.", go:"Show the ring", tone:"gold", big:rings > 1 ? "Ring number " + rings : "I got a ring"},
      stay:{h:"Still " + A.on, p:place + (e.p ? " with " + pts : "") + ". " + (e.d ? "Not up, not out. " : "Nobody falls off the Couch. ") + "New week, everybody is at zero.", say:"Still " + A.on + " on Exile. " + nth(e.k) + " of 20. Next week I go up.", go:"Tell the chat", tone:"blue", big:"Still " + A.on},
      away:{h:"There you are", p:"You were gone for " + weeks + ", " + (e.to < e.d ? "so somebody took your seat " + A.on + ". You are " + Z.on + " now." : e.d ? "but your seat " + A.on + " is still free." : "and the Couch is still warm.")}}[kind]; return Object.assign({kind, over:"Week of " + date(e.w)}, o);
  };
  let on_ = false; CLB.show = (more, tries) => {
    const S = read(); if (!S || !S.e || on_ || invited()) return; if (taken()){ if ((tries || 0) < 60) setTimeout(() => CLB.show(more, (tries || 0) + 1), 1000); return; }
    on_ = true; dress(); const e = S.e, T = CLB.tell(e), calm = AR.CALM.matches || !el("i").animate, low = CLB.badge(e.d), next = CLB.badge(e.to), H = AR.loud(el("h2"), T.h), P = el("p", "clb-d__p", T.p), stage = h("div", "clb-d__s"), x = AR.btn("", "clb-d__x", () => d.close()), rays = el("i", "clb-d__r"), here = location.pathname === "/ranks"; stage.setAttribute("aria-hidden", "true"); x.append(ico("x")); x.setAttribute("aria-label", "Close"); H.id = "clb-h"; H.tabIndex = -1; H.style.outline = "none";
    const new_ = here ? AR.btn("New week, go", "btn", () => d.close()) : Object.assign(el("a", "btn", "See my new table"), {href:"/ranks"}), share = T.say ? AR.shareBtn(T.go, "btn is-go", {text:T.say, url:location.origin + "/ranks", poster:{title:T.big, over:T.over, sub:nth(e.k) + " of 20 " + DIV[e.d].on + ", " + AR.num(e.p) + " xp", sticker:CLB.badge(e.to), tone:T.tone}}) : null, B = h("div", "clb-d__b", share, new_); if (!share) new_.classList.add("is-go");
    const d = h("dialog", "clb-d is-" + T.kind, h("span", "clb-d__f", rays), h("div", "clb-d__in", x, h("div", "clb-d__s", stage), h("div", "clb-d__t", el("p", "clb-d__o", T.over), H, P, B))); d.setAttribute("aria-labelledby", "clb-h"); stage.style.cssText = "width:100%"; const rest = [H, P, B];
    const trap = h("span", "clb-t", el("i"), el("i")), stamp = h("span", "clb-d__z", window.STK ? STK.stamp("Exiled") : null), hold = h("span", "clb-d__h", low); let runs = [];
    if (T.kind === "out") stage.append(trap, hold, stamp); else stage.append(T.kind === "up" && !calm ? low : next);
    const end = () => { if (T.kind === "up" || T.kind === "out") stage.replaceChildren(...(T.kind === "out" ? [trap, next, stamp] : [next])); };
    keep({e:null}); document.body.append(d); d.addEventListener("close", () => { d.remove(); on_ = false; if (more) more(); }); if (d.showModal) d.showModal(); else d.setAttribute("open", ""); H.focus({preventScroll:true}); const c = stage.getBoundingClientRect(); rays.style.top = c.top + c.height / 2 + "px";
    if (calm) return end();
    /* the film. One step after the other, and a tap jumps over the rest */
    let off = false; const wait = ms => new Promise(ok => setTimeout(ok, off ? 0 : ms)), run = (n, k, o) => { if (off || !n.animate) return Promise.resolve(); const a = n.animate(k, o); runs.push(a); return a.finished.catch(() => {}); }, skip = () => { if (off) return; off = true; runs.forEach(a => { try { a.finish(); } catch (_) {} }); }, pop = (n, i) => run(n, [{transform:"translateY(26px) scale(.9)", opacity:0}, {transform:"none", opacity:1}], {duration:420, delay:i * 110, easing:"cubic-bezier(.3,1.5,.5,1)", fill:"backwards"});
    d.addEventListener("click", ev => { if (!ev.target.closest("button,a")) skip(); });
    (async () => {
      const veil = on => rest.forEach(n => { n.style.opacity = on ? 0 : ""; n.inert = on; }), bang = () => { AR.buzz([18, 40, 30]); if (T.kind === "up" || T.kind === "ring"){ AR.confetti(150, T.kind === "ring" ? ["#f0c988", "#f9e6c8", "#bfbaac", "#e3ddcd", "#fbf6eb"] : ["#f0c988", "#7bd5a7", "#fbf6eb", "#729886", "#bdb7aa"]); } };
      if (T.kind === "up"){ veil(true); await wait(420); await run(low, [{transform:"none"}, {transform:"scale(1.12,.84) translateY(8%)", offset:.3}, {transform:"scale(.92,1.12) translateY(-10%)", offset:.45}, {transform:"translateY(-150%) rotate(18deg) scale(.7)", opacity:1, offset:.95}, {transform:"translateY(-170%) scale(.6)", opacity:0}], {duration:900, easing:"cubic-bezier(.5,0,.8,.6)", fill:"forwards"}); end(); bang(); veil(false); rest.forEach(pop); await run(next, [{transform:"scale(2.6) rotate(-24deg)", opacity:0}, {transform:"scale(.86) rotate(5deg)", opacity:1, offset:.55}, {transform:"scale(1.08) rotate(-2deg)", offset:.78}, {transform:"none"}], {duration:620, easing:"cubic-bezier(.3,.7,.4,1)"}); }
      else if (T.kind === "out"){ stamp.style.opacity = 0; veil(true); await wait(380); await run(low, [0, 1, 0, -1, 0, 1, 0, -1, 0].map(i => ({transform:"translateX(" + i * 3 + "%) rotate(" + i * 3 + "deg)"})), {duration:640}); const [a, b] = trap.children, o = {duration:240, easing:"cubic-bezier(.5,0,.9,.5)", fill:"forwards"}; run(a, [{transform:"none"}, {transform:"rotate(82deg)"}], o); run(b, [{transform:"none"}, {transform:"rotate(-82deg)"}], o); AR.buzz([30, 30, 60]); setTimeout(() => { hold.style.clipPath = "inset(-100vh -50vw -9px -50vw)"; }, 180);      /* into the hole, not over the words */
        await run(low, [{transform:"none"}, {transform:"translateY(-9%) rotate(-5deg)", offset:.22, easing:"cubic-bezier(.6,0,.9,.55)"}, {transform:"translateY(118%) rotate(28deg) scale(.5)", opacity:1, offset:.86}, {transform:"translateY(150%) scale(.3)", opacity:0}], {duration:820, fill:"forwards"}); run(a, [{transform:"rotate(82deg)"}, {transform:"none"}], {duration:260, fill:"forwards", easing:"ease-out"}); run(b, [{transform:"rotate(-82deg)"}, {transform:"none"}], {duration:260, fill:"forwards", easing:"ease-out"}); end(); veil(false); rest.forEach(pop); await run(next, [{transform:"translateY(-190%) rotate(-14deg)", opacity:0}, {opacity:1, offset:.2}, {transform:"scale(1.08,.88) translateY(5%)", offset:.62}, {transform:"translateY(-7%)", offset:.8}, {transform:"none"}], {duration:640, easing:"cubic-bezier(.5,0,.8,.6)"}); stamp.style.opacity = ""; run(stamp, [{transform:"rotate(-24deg) scale(2.4)", opacity:0}, {transform:"rotate(-7deg) scale(.94)", opacity:1, offset:.7}, {transform:"rotate(-7deg)"}], {duration:300, easing:"ease-in"}); AR.buzz(40); }
      else { run(next, [{transform:"scale(.3) rotate(-20deg)", opacity:0}, {transform:"scale(1.1) rotate(4deg)", opacity:1, offset:.6}, {transform:"none"}], {duration:560, easing:"cubic-bezier(.3,.8,.4,1)"}); rest.forEach(pop); if (T.kind === "ring") bang(); }
    })();
  };
})();
