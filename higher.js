/* Higher: two players, one question a friend would ask ("Does Smith have more than 524 rushing yards?", "Is Smith older than 27?") and the two answers that fit it. The left one shows the number, the right one hides it.
   Right: the right one slides over and a new one flies in. Wrong: it is over. "Exiled at 14."
   Everybody gets the same order each day and league, a new one every try: deal() throws the pool with the dice "higher nfl 2026-12-27 try 1".
   It starts with big gaps and gets closer. The run is saved on this device with every tap, so a reload goes on where it stopped.
   A run is worth 10 points a step, 1000 at most, and the best run of the day counts: AR.arcade("score").
   A dare (?beat=14&from=Maya&try=3&day=2026-12-27) opens with a face off, and on the same day the friend gets the very same questions.
   Fast on purpose: a tap while a number still rolls jumps to the next question, and the buttons are live the moment the next question is there.
   The second round is another game (S.tw, "the twist"): 0 the very first run of a phone, calm and alone. 1 the shot clock is on (nine seconds, five when it burns), it stands where the VS was.
   2 the clock, and the rival sits on one of the buttons and whispers: Nana is mostly right, Boomer mostly wrong. The rival is a house bot (bots.js, loaded with the first end) with the same number /ranks shows,
   always the next one over your best of the day. The questions never change with the twist, and it rides along in the dare (?c=1), so a friend gets the same clock. Reduced motion: no clock at all. */
(function(){
  "use strict";
  const {h, btn, ico} = AR, {$, el} = EX, GAME = "higher", calm = () => AR.CALM.matches, stage = $("hi-stage"), say = t => { $("hi-say").textContent = t; };

  /* ---------- the questions. ask: for /studio, the words between the stars are the ones that light up. q: how it is asked here, * is the name, # the number of the left one. a: the two answers when they are not "More" and "Fewer". tell: how the number is said in the question. min: from here on a number means something. w: how often. pos: who can be asked about it ---------- */
  const D = /^(LB|DE|DT)$/, whole = v => AR.num(v), one = v => Number(v).toFixed(1), pc = v => (v >= 100 ? "100" : Number(v).toFixed(1)) + "%";
  const BODY = [
    {k:"ht", ask:"Who is *taller*?", q:"Is * taller than #?", a:["Taller", "Shorter"], tell:v => Math.floor(v / 12) + " foot" + (v % 12 ? " " + v % 12 : ""), unit:"tall", show:v => Math.floor(v / 12) + "'" + v % 12 + '"', w:1.3}, {k:"age", ask:"Who is *older*?", q:"Is * older than #?", a:["Older", "Younger"], unit:"years old", w:1.6}, {k:"wt", ask:"Who is *heavier*?", q:"Is * heavier than # pounds?", a:["Heavier", "Lighter"], unit:"pounds", w:.8},
    {k:"exp", ask:"Who has been *in the league longer*?", q:"Has * been in the league for more than # year(s)?", unit:"years in the league", min:1, w:1}, {k:"num", ask:"Who wears the *bigger number*?", q:"Does * wear a higher number than #?", a:["Higher", "Lower"], tell:v => String(v), unit:"on his back", show:v => "#" + v, joke:true, w:.55},
  ];
  const CATS = {
    nfl:[{k:"passYds", ask:"Who has more *passing yards*?", q:"Does * have more than # passing yards?", unit:"passing yards", min:500, pos:/QB/, w:4}, {k:"passTD", ask:"Who *threw* more *touchdowns*?", q:"Did * throw more than # touchdown(s)?", unit:"touchdown passes", min:4, pos:/QB/, w:3}, {k:"int", ask:"Who threw more *picks*?", q:"Did * throw more than # pick(s)?", unit:"picks thrown", min:2, pos:/QB/, w:2},
      {k:"rushYds", ask:"Who has more *rushing yards*?", q:"Does * have more than # rushing yards?", unit:"rushing yards", min:90, w:4}, {k:"rushTD", ask:"Who *ran in* more *touchdowns*?", q:"Did * run in more than # touchdown(s)?", unit:"rushing touchdowns", min:1, pos:/QB|RB/, w:2}, {k:"recYds", ask:"Who has more *receiving yards*?", q:"Does * have more than # receiving yards?", unit:"receiving yards", min:150, w:4}, {k:"rec", ask:"Who has more *catches*?", q:"Does * have more than # catches?", unit:"catches", min:14, w:3},
      {k:"recTD", ask:"Who *caught* more *touchdowns*?", q:"Did * catch more than # touchdown(s)?", unit:"touchdown catches", min:1, w:2}, {k:"sacks", ask:"Who has more *sacks*?", q:"Does * have more than # sack(s)?", unit:"sacks", min:1, pos:D, show:v => String(v), w:3}, {k:"tkl", ask:"Who has more *tackles*?", q:"Does * have more than # tackles?", unit:"tackles", min:20, pos:/LB|DE|DT|S|CB/, w:2}, {k:"fgm", ask:"Who made more *field goals*?", q:"Did * make more than # field goals?", unit:"field goals", min:5, pos:/^K$/, w:2}].concat(BODY),
    nba:[{k:"pts", ask:"Who *scores* more?", q:"Does * score more than # points a game?", unit:"points a game", min:5, show:one, w:4}, {k:"reb", ask:"Who grabs more *rebounds*?", q:"Does * grab more than # rebounds a game?", unit:"rebounds a game", min:2, show:one, w:3}, {k:"ast", ask:"Who has more *assists*?", q:"Does * have more than # assists a game?", unit:"assists a game", min:1.2, show:one, w:3}, {k:"tpm", ask:"Who hits more *threes*?", q:"Does * hit more than # threes a game?", unit:"threes a game", min:.7, gap:.29, show:one, w:3},
      {k:"blk", ask:"Who *blocks* more shots?", q:"Does * block more than # shots a game?", unit:"blocks a game", min:.4, gap:.29, show:one, w:1.5}, {k:"stl", ask:"Who gets more *steals*?", q:"Does * have more than # steals a game?", unit:"steals a game", min:.6, gap:.29, show:one, w:1.5}, {k:"fg", ask:"Who *shoots* better?", q:"Does * make more than # of his shots?", unit:"from the field", min:30, show:pc, w:1.5}, {k:"ft", ask:"Who is better *at the line*?", q:"Does * make more than # of his free throws?", unit:"free throws", min:50, show:pc, w:1.5}, {k:"min", ask:"Who plays more *minutes*?", q:"Does * play more than # minutes a game?", unit:"minutes a game", min:12, show:one, w:1}].concat(BODY.map(c => Object.assign({}, c, {w:c.w * .7}))),
  };
  const LEAD = {passYds:"PASS YDS", passTD:"PASS TD", int:"", rushYds:"RUSH YDS", rushTD:"RUSH TD", recYds:"REC YDS", rec:"REC", recTD:"REC TD", sacks:"SACK", tkl:"TKL", fgm:"FG", pts:"PTS", reb:"REB", ast:"AST", tpm:"3PM", stl:"STL", blk:"BLK"};
  const plain = c => c.ask.replace(/\*/g, ""), last = r => String(r.last || r.name).replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, "");
  /* What is asked is one sentence and the two buttons are its answers: "Is Smith older than 27?" Older, Younger. Inside, up is still the bigger number and down the smaller one */
  const fits = (q, up) => (q.c.a || ["More", "Fewer"])[up ? 0 : 1], told = q => (q.c.tell || q.c.show)(q.va), parts = (q, name) => q.c.q.replace(/\((e?s)\)/g, told(q) === "1" ? "" : "$1").split(/([*#])/).map(x => x === "*" ? [name || last(q.b)] : x === "#" ? [told(q)] : x).filter(x => x.length), asks = (q, name) => parts(q, name).flat().join("");
  const lit = q => { const b = el("b", "ask2__q"); b.append(...parts(q).map(x => Array.isArray(x) ? el("span", "is-key", x[0]) : x)); b.style.setProperty("--len", asks(q).length); return b; };

  /* The endless list of questions of one try: q(i) always gives the same answer for the same words. Every question picks a man for the right side
     who is as far from the left one as the run asks for, never the same number, never somebody who was just there.
     From December 28 on the week has a shape (Monday kind, Sunday mean), the first ten are all stars, the end is hard but no coin flip, and two games are no season. */
  const SHAPE = "2026-12-28", EASE = [.85, 1.25, 1.15, 1.08, 1, .94, .9];      /* Sunday first */
  function deal(pool, league, words, day){
    const shape = day >= SHAPE, ease = shape ? EASE[new Date(day + "T12:00:00Z").getUTCDay()] : 1, most = Math.max(...pool.map(r => r.s.gp || 0)), place = new Map(pool.map((r, n) => [r.id, n])), knows = (r, i) => !shape || place.get(r.id) < 55 + i * 6;
    const dice = AR.rng(words), cats = CATS[league].map(c => { const body = BODY.some(b => b.k === c.k), l = pool.filter(r => { const v = val(r, c.k); return (!c.pos || c.pos.test(r.pos)) && v !== null && v >= (c.min || 1) && (!shape || body || r.s.gp >= most * .3); }), a = l.reduce((s, r) => s + val(r, c.k), 0) / (l.length || 1); return Object.assign({show:whole}, c, {l, ids:new Set(l.map(r => r.id)), sd:Math.sqrt(l.reduce((s, r) => s + (val(r, c.k) - a) ** 2, 0) / (l.length || 1)) || 1}); }).filter(c => c.l.length > 5);
    const out = [], seen = []; let cat = null, left = 0, man = pool[Math.floor(dice() * Math.min(18, pool.length))]; seen.push(man.id);
    const pick = (c, i) => {
      const v = val(man, c.k), lo = Math.max(shape ? .12 : .05, 1.15 * ease * Math.pow(shape ? .92 : .9, i)), hi = lo * 2.1 + .12, up = dice() < .5, deep = 36 + i * 9, fits = (a, b, side) => c.l.slice(0, deep).filter(r => { if (!knows(r, i)) return false; const x = val(r, c.k), z = Math.abs(x - v) / c.sd; return x !== v && (!shape || Math.abs(x - v) >= (c.gap || 0)) && r.last !== man.last && !seen.includes(r.id) && z >= a && z <= b && (side === null || (x > v) === side); });
      for (const [a, b, side] of [[lo, hi, up], [lo, hi, !up], [lo * .7, hi * 1.5, up], [lo * .7, hi * 1.5, !up], [lo * .4, hi * 2.4, null], [0, 99, null]]){ const f = fits(a, b, side); if (f.length > (a ? 1 : 0)) return f[Math.floor(dice() * Math.min(f.length, 14))]; } return null;
    };
    return i => {
      while (out.length <= i){
        const n = out.length, can = cats.filter(c => c.ids.has(man.id) && c !== cat && !(c.joke && n < 4)); let next = null, c = left > 0 && cat && cat.ids.has(man.id) ? cat : null;
        if (c) next = pick(c, n);
        for (let tries = 0; !next && tries < 30; tries++){ let x = dice() * can.reduce((s, q) => s + q.w, 0); c = can.find(q => (x -= q.w) <= 0) || can[0]; next = pick(c, n); left = c.joke ? 1 : 2 + Math.floor(dice() * 2); }
        cat = c; left--; out.push({c, a:man, b:next, va:val(man, c.k), vb:val(next, c.k), up:val(next, c.k) > val(man, c.k)}); man = next; seen.push(man.id); if (seen.length > 34) seen.shift();
      }
      return out[i];
    };
  }
  const val = (r, k) => { const v = k === "num" ? (r.num === "" || r.num === null ? null : Number(r.num)) : ["ht", "wt", "age", "exp"].includes(k) ? r[k] : r.s ? r.s[k] : null; return v === undefined || v === null || !isFinite(v) ? null : Number(v); };
  AR.higher = {deal, last, plain}; if (!stage) return;      /* /studio deals the same way */

  /* ---------- what is kept on this device: today's tries, and the best run ever ---------- */
  const S = {league:AR.league(), day:AR.day(), run:0, turn:0, phase:"", q:null}, quick = EX.q.get("m") === "fast", came = (d => d && d.score <= 100 ? d : null)(AR.dare()), dare = quick ? null : came, theirs = came && /^\d{1,3}$/.test(EX.q.get("try") || "") ? {t:Number(EX.q.get("try")), day:EX.q.get("day"), league:EX.q.get("league"), c:/^[12]$/.test(EX.q.get("c") || "") ? Number(EX.q.get("c")) : 0} : null, token = came ? [came.name, came.score, EX.q.get("try"), EX.q.get("day")].join(" ") + (quick ? " fast" : "") : "";
  const same = () => !!theirs && theirs.day === S.day && theirs.league === S.league, order = m => "higher " + S.league + " " + S.day + " try " + (m.as || m.t);      /* as: this try runs in a friend's order */
  const book = () => { const s = AR.store.get(GAME); return s && s.day === S.day ? s : {day:S.day}; };
  const mine = () => Object.assign({t:1, run:0, live:true, best:0, plays:0}, book()[S.league]);
  const keep = o => { const s = book(); s[S.league] = Object.assign(mine(), o); AR.store.set(GAME, s); };
  const top = set => { const t = AR.store.get(GAME + "_best") || {}; if (set > (t[S.league] || 0)){ t[S.league] = set; AR.store.set(GAME + "_best", t); } return t[S.league] || 0; };

  /* ---------- the rival: the next one over my best of today. A friend's dare first, then the house bots with the number they have on /ranks ---------- */
  const house = () => AR.bots ? Promise.resolve() : house.on || (house.on = new Promise(ok => { const n = el("script"); n.src = "/bots.js"; n.onload = () => ok(); n.onerror = () => { house.on = null; n.remove(); ok(); }; document.head.append(n); }));
  const bots = () => { try { return AR.bots(GAME, S.league, "day", S.day).filter(b => !b.asleep && b.points > 0).map(b => ({k:b.bot, name:b.name, n:Math.round(b.points / 10)})).sort((a, b) => a.n - b.n); } catch (_) { return []; } };
  const whom = n => /^A\sfriend$/.test(n) ? "your friend" : n;      /* a link without a name */
  const over_ = n => dare && dare.score > n ? {name:dare.name, n:dare.score, dare:true} : bots().find(b => b.n > n) || null, headOf = (r, mood) => r.k ? AR.botFace(r.k, mood) : AR.guy(r.me ? {id:"me", me:true} : {id:r.name, name:r.name}, mood || "smug");
  /* how the rounds change: the first run of a phone is plain, then clock, clock and whisper, clock .. */
  const twist = () => calm() ? 0 : mine().as && theirs ? theirs.c : mine().plays ? (mine().ck === 1 ? 2 : 1) : (AR.store.get(GAME + "_best") || {})[S.league] ? 1 : 0;
  const HINT = {nana:[.82, "Nana whispers. She knows things."], chalk:[.64, "Chalk whispers. Often right."], penny:[.5, "Penny whispers. She flipped a coin."], sal:[.36, "Sal whispers. Half asleep."], boomer:[.18, "Boomer helps. Do the opposite."]}, helper = () => S.riv && S.riv.k || "boomer";

  /* ---------- heat: five steps, a word for each ---------- */
  const WORDS = {5:"Heating up", 10:"On fire", 15:"Unconscious", 20:"Unreal", 25:"Stop it", 30:"Who are you?", 40:"Call a doctor", 50:"Not human", 75:"We give up", 100:"Goodbye"}, heat = n => n >= 20 ? 4 : n >= 15 ? 3 : n >= 10 ? 2 : n >= 5 ? 1 : 0;
  const fire = h("div", "heat", el("i", "heat__glow"), el("i", "heat__a"), el("i", "heat__b")); fire.setAttribute("aria-hidden", "true"); (document.querySelector(".arena") || document.body.firstElementChild).after(fire);      /* over the stadium, under the page */
  const warm = n => { document.body.dataset.heat = heat(n); };
  const shout = (t, cls) => { const old = stage.querySelector(".shout"); if (old) old.remove(); const at = stage.querySelector(".play"); if (!at) return; const n = h("b", "shout" + (cls ? " " + cls : ""), ...t.split(" ").reduce((a, w) => { const i = a.length - 1; if (i >= 0 && (a[i] + " " + w).length < 11) a[i] += " " + w; else a.push(w); return a; }, []).map(w => el("span", null, w))); n.setAttribute("aria-hidden", "true"); at.append(n); setTimeout(() => n.remove(), calm() ? 900 : 1150); };

  /* ---------- the run bar: how far you are, your best, and the friend who dared you ---------- */
  let bar = null;
  function drawBar(){
    const R = S.riv, best = S.best, max = Math.max(10, S.run + 3, best + 2, R ? R.n + 2 : 0), at = v => Math.min(100, v / max * 100) + "%";
    if (!bar){ const flame = el("span", "rb__f"), n = el("b", "n rb__n", "0"), fill = el("i", "rb__fill"), mark = h("span", "rb__best", el("small")), flag = R ? h("span", "rb__flag" + (R.k ? " is-bot" : ""), R.k ? headOf(R) : flagArt(), el("small", null, R.name + " " + R.n)) : null, track = h("div", "rb__t", fill, mark, flag), words = h("p", "rb__w", R ? h("i", "rb__wf", headOf(R)) : null, h("span", null, (R ? R.name.replace("\u00a0", " ") + " has " + R.n + ". " : "") + (best ? "Your best is " + best + "." : R ? "One miss and you are out." : "One miss and you are out"))); bar = {box:h("div", "rb", flame, n, track, words), flame, n, fill, mark, flag, track}; bar.box.setAttribute("role", "img"); }
    const f = S.run >= 30 ? 30 : S.run >= 14 ? 14 : S.run >= 7 ? 7 : S.run >= 3 ? 3 : 1; if (bar.was !== f){ bar.was = f; bar.flame.replaceChildren(STK.flame(f)); } bar.box.classList.toggle("is-zero", !S.run); bolt.hidden = !!S.run;      /* words and the door to the speed run stand here until the first one is right */
    bar.track.querySelectorAll(".rb__tick").forEach(t => t.remove()); for (let s = Math.max(5, Math.ceil(max / 50) * 5), k = s; k < max; k += s){ const t = el("i", "rb__tick" + (S.run >= k ? " is-past" : "")); t.style.left = at(k); bar.fill.after(t); } bar.n.textContent = String(S.run); bar.box.style.setProperty("--v", at(S.run)); bar.mark.hidden = !best; bar.mark.style.left = at(best); bar.mark.firstChild.textContent = "Best " + best; bar.mark.classList.toggle("is-past", S.run > best); bar.mark.classList.toggle("is-left", best / max > .8);
    if (bar.flag){ bar.flag.style.left = at(R.n); bar.flag.classList.toggle("is-past", S.run > R.n); bar.flag.classList.toggle("is-left", R.n / max > .7); }
    bar.box.setAttribute("aria-label", "Run " + S.run + (best ? ", your best is " + best : "") + (R ? ", " + R.name + " got " + R.n : "")); return bar.box;
  }
  const svg = (box, inner, cls, fit) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", box); if (fit) s.setAttribute("preserveAspectRatio", fit); if (cls) s.setAttribute("class", cls); s.setAttribute("aria-hidden", "true"); s.innerHTML = inner; return s; };      /* our own drawings only, never words from outside */
  const flagArt = () => svg("0 0 26 34", '<path d="M4 2v31" stroke="#fbf6eb" stroke-width="3" stroke-linecap="round"/><path d="M5 3h19l-5 6.500 5 6.500H5z" fill="#f0c988" stroke="#0b1d15" stroke-width="1.500" stroke-linejoin="round"/>');

  /* ---------- one player ---------- */
  function panel(r, c, v, hide){
    const t = ART.team(r.t, S.league), n = h("article", "pl" + (hide ? " is-hid" : ""), h("span", "pl__art", ART.jersey(r.t, r.num, S.league, last(r))), h("div", "pl__t", el("span", "pl__first", r.first || ""), AR.big("", last(r)), el("span", "pl__team", t.nick + " " + r.pos)), h("div", "slot", el("b", "n slot__n"), el("small", "slot__u")));
    n.dataset.t = r.t; AR.dye(n, r.t, S.league); n.num = n.querySelector(".slot__n"); n.unit = n.querySelector(".slot__u"); n.r = r; set(n, c, v, hide); return n;
  }
  function set(n, c, v, hide, told){ n.classList.toggle("is-hid", !!hide); n.unit.textContent = c.unit; const t = hide ? "?" : c.show(v); n.num.replaceChildren(t); n.num.style.setProperty("--len", Math.max(3, t.length)); n.setAttribute("aria-label", n.r.name.replace(/\.$/, "") + ". " + (hide ? "Hidden" : t + " " + c.unit));
    const old = n.querySelector(".pl__no"), top = !hide && S.lead && S.lead[c.k] && S.lead[c.k].indexOf(n.r.id) + 1; if (old) old.remove(); if (top > 1 || (top && told)) n.querySelector(".pl__art").append(el("span", "pl__no" + (top === 1 ? " is-first" : ""), (top === 1 ? "Most" : top + ["th", "st", "nd", "rd"][top > 3 ? 0 : top]) + " in the " + S.league.toUpperCase())); }
  /* the slot machine: every digit is a strip that runs and stops, the left one first */
  function reels(n, text, ms){
    const strips = []; n.style.setProperty("--len", Math.max(3, text.length)); n.replaceChildren(...[...text].map((ch, i) => { if (!/\d/.test(ch)) return el("span", "reel__s", ch); const k = 9 + i * 3, list = Array.from({length:k}, (_, j) => String((Number(ch) + (k - 1 - j) * 7) % 10)), s = h("span", "reel__in", ...list.map(x => el("i", null, x))); strips.push([s, k, i]); return h("span", "reel", s); }));
    return Promise.all(strips.map(([s, k, i]) => { const a = s.animate([{transform:"translateY(0)"}, {transform:`translateY(${-(k - 1) / k * 100}%)`}], {duration:ms * (.62 + .38 * (i + 1) / text.length), easing:"cubic-bezier(.2,.75,.3,1.06)", fill:"forwards"}); S.anims.push(a); return a.finished.catch(() => {}); }));
  }

  /* ---------- the game ---------- */
  const wait = ms => new Promise(ok => { const t = setTimeout(ok, ms); S.hurry.push(() => { clearTimeout(t); ok(); }); });
  const rush = () => { S.anims.splice(0).forEach(a => { try { a.finish(); } catch (_) {} }); S.hurry.splice(0).forEach(f => f()); };
  S.anims = []; S.hurry = [];
  /* on a very short phone the page moves up a little, so both buttons are in reach */
  const sight = () => { const g = stage.querySelector(".go2"), tabs = document.querySelector(".tab"); if (!g) return; const over = g.getBoundingClientRect().bottom - (innerHeight - (tabs && tabs.offsetHeight || 0) - 16), room = bar.box.getBoundingClientRect().top - 78; if (over > 0 && room > 0) window.scrollBy({top:Math.min(over, room), behavior:"auto"}); };
  /* the end of a round stands still. The card for the friends (funnel.js) pulls a page down to itself unless a finger has been on it, so it hears of a wheel. And "Next up" (today.js) waits below the edge until it lies on neither of the two buttons, whatever stands above them and however large the letters are */
  const shy = () => { const l = S.phase === "over" && innerWidth < 900 ? [...stage.querySelectorAll(".out__a,.fun__a,.fun__go")] : [], tabs = document.querySelector(".tab"), edge = innerHeight - (tabs && tabs.offsetHeight || 0) - 88; document.body.classList.toggle("hi-hush", l.some(n => n.getBoundingClientRect().bottom > edge)); };
  const stay = (n = 24) => { if (window.FUN) dispatchEvent(new Event("wheel")); else if (n && stage.querySelector(".fun")) setTimeout(stay, 250, n - 1); };
  ["scroll", "resize"].forEach(k => addEventListener(k, shy, {passive:true})); if (window.ResizeObserver) new ResizeObserver(shy).observe(stage);
  function draw(){
    const q = S.q, a = panel(q.a, q.c, q.va), b = panel(q.b, q.c, q.vb, true), up = btn("", "big2 big2--up", () => answer(true)), dn = btn("", "big2 big2--dn", () => answer(false)), ask = h("h2", "ask2", lit(q)), vs = h("span", "vs2", el("b", null, "vs"));
    up.append(ico("up"), el("span", "big2__w")); dn.append(ico("down"), el("span", "big2__w")); vs.setAttribute("aria-hidden", "true"); S.P = {a, b, up, dn, ask, vs, two:h("div", "play", a, b, vs, h("div", "go2", up, dn))}; label();
    stage.replaceChildren(h("div", "rbrow", S.F ? drawClock() : drawBar(), bolt), h("div", "ask2box", ask), S.P.two); S.phase = "ask"; warm(S.run); shy();
  }
  const label = () => { const q = S.q; [S.P.up, S.P.dn].forEach((b, i) => { const w = fits(q, !i); b.querySelector(".big2__w").textContent = w; b.setAttribute("aria-label", w + " than " + q.a.name + ", " + told(q)); }); };
  async function answer(up){
    if (S.F) return dash(up); if (S.phase === "intro") return S.skip(); if (S.phase === "roll"){ rush(); return; } if (S.phase !== "ask" && S.phase !== "slide") return; if (S.phase === "slide") rush();
    const q = S.q, P = S.P, turn = S.turn, ok = up === q.up, here = () => turn === S.turn; S.phase = "roll"; AR.buzz(10); if (ok) S.run++;
    keep(ok ? {run:S.run} : {live:false, said:up === null ? "nothing" : up ? "higher" : "lower", plays:mine().plays + 1, best:Math.max(mine().best, S.run)}); if (ok) top(S.run);
    [P.up, P.dn].forEach(b => b.classList.toggle("is-on", (b === P.up) === up)); P.b.classList.remove("is-hid"); P.b.classList.add("is-roll");
    if (calm()) set(P.b, q.c, q.vb); else await reels(P.b.num, q.c.show(q.vb), 470); if (!here()) return;
    set(P.b, q.c, q.vb, false, true); P.b.classList.remove("is-roll");      /* "Most in the NBA" only now: over an open question it would give the answer away */
     P.b.classList.add(ok ? "is-yes" : "is-no"); P.vs.classList.add(ok ? "is-yes" : "is-no"); P.vs.replaceChildren(ico(ok ? "check" : "x"));
    if (!ok){ if (up === null && AR.snd) AR.snd("horn"); stage.classList.add("is-smash"); AR.buzz([70, 40, 90]); if (AR.snd) AR.snd("stamp"); if (!calm()) setTimeout(() => { if (here()) P.two.append(h("span", "smash", STK.stamp("Exiled")));      /* on the card that was wrong */ }, 190); say("Wrong. " + q.b.name + ": " + q.c.show(q.vb) + " " + q.c.unit + ". Exiled at " + S.run + "."); await wait(calm() ? 700 : 1080); if (here()) over(true); return; }
    AR.buzz(16); if (AR.snd) AR.snd("coin", {pitch:.8 + Math.min(S.run, 24) * .035}); drawBar(); if (!calm()) bar.n.animate([{transform:"scale(1.7)"}, {transform:"none"}], {duration:260, easing:"cubic-bezier(.3,1.5,.5,1)"}); warm(S.run);
    const R = S.riv; if (R && S.run === R.n + 1){ shout("You passed " + R.name, "is-gold"); AR.confetti(50); S.riv = over_(S.run); if (S.riv){ const was = bar.box; bar = null; was.replaceWith(drawBar()); bar.flag.animate([{transform:"translateY(-40px) scale(1.6)"}, {transform:"none"}], {duration:calm() ? 0 : 420, easing:"cubic-bezier(.3,1.5,.5,1)"}); } } else if (R && S.run === R.n) shout("Tied with " + R.name, "is-gold"); else if (R && R.n > 4 && S.run === R.n - 3) shout("3 to go"); else if (WORDS[S.run]) shout(WORDS[S.run]); else if (S.best && S.run === S.best + 1) shout("New best", "is-gold");
    await wait(calm() ? 420 : 340); if (!here()) return; advance();
  }
  function advance(at){
    const P = S.P, was = S.q, q = S.q = S.next(at === undefined ? S.run : at), old = P.a, step = P.b.getBoundingClientRect().left - old.getBoundingClientRect().left, c = panel(q.b, q.c, q.vb, true), turned = was.c !== q.c;
    const ghost = old; ghost.style.width = old.offsetWidth + "px"; ghost.style.height = old.offsetHeight + "px"; ghost.classList.add("is-gone"); P.a = P.b; P.b = c; P.a.classList.remove("is-yes"); P.a.after(c); P.vs.className = "vs2"; P.vs.replaceChildren(el("b", null, "vs")); [P.up, P.dn].forEach(b => b.classList.remove("is-on"));
    label(); S.phase = "slide"; const b = lit(q); P.ask.replaceChildren(b); if (!calm()){ b.animate([{transform:"translateY(18px) scale(.94)", opacity:0}, {transform:"none", opacity:1}], {duration:260, easing:"cubic-bezier(.2,1.3,.4,1)"}); }
    say(asks(q, q.b.name)); if (!S.F) whisper(); const done = () => { ghost.remove(); if (S.phase === "slide" && S.P === P && S.q === q){ S.phase = "ask"; if (!S.F) shot(); } };
    if (calm()){ set(P.a, q.c, q.va); done(); return; }
    const ease = "cubic-bezier(.25,1.02,.35,1)", run = (n, k, ms) => { const a = n.animate(k, {duration:S.F ? ms * .62 : ms, easing:ease}); S.anims.push(a); return a.finished.catch(() => {}); };
    if (turned){ set(P.a, q.c, q.va); P.a.num.animate([{transform:"translateY(60%)", opacity:0}, {transform:"none", opacity:1}], {duration:240, easing:ease}); } else set(P.a, q.c, q.va);
    Promise.all([run(ghost, [{transform:"none", opacity:1}, {transform:`translateX(${-step}px)`, opacity:0}], 260), run(P.a, [{transform:`translateX(${step}px)`}, {transform:"none"}], 300), run(c, [{transform:`translateX(${step * 1.1}px)`, opacity:.2}, {transform:"none", opacity:1}], 340)]).then(done);
  }

  /* ---------- the twists. The clock runs where the VS was and stands still while nobody looks or a pop out is open ---------- */
  const LIMIT = [9, 8, 7, 6, 5];
  function shot(){
    if (!S.tw || S.F || calm() || S.phase !== "ask") return; const P = S.P, q = S.q, turn = S.turn, full = LIMIT[heat(S.run)] * 1000, b = el("b", "n"); let left = full, was = performance.now(), sec = 0; P.vs.className = "vs2 is-clock"; P.vs.replaceChildren(b);
    const step = t => { if (S.q !== q || S.turn !== turn || S.phase !== "ask" || !P.vs.isConnected) return; if (!AR.open()) left -= Math.min(250, Math.max(0, t - was)); was = t; const s = Math.max(0, Math.ceil(left / 1000)); P.vs.style.setProperty("--t", Math.max(0, left / full).toFixed(3));
      if (s !== sec){ sec = s; b.textContent = String(s); P.vs.classList.toggle("is-low", s < 4); if (s && s < 4){ if (AR.snd) AR.snd("tick", {pitch:1.5 - s * .15, vol:1.4}); AR.buzz(8); } } if (left <= 0) return answer(null); requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
  function whisper(){
    stage.querySelectorAll(".hi-wh").forEach(n => n.remove()); if (S.tw !== 2 || !AR.botFace) return; const k = helper(), dice = AR.rng("whisper " + k + " " + order(mine()) + " " + S.run), right = dice() < HINT[k][0], up = right === S.q.up, WORD = ["This one", "Trust me", "Easy", "I saw it", "Tap here"][Math.floor(dice() * 5)], n = h("span", "hi-wh", AR.botFace(k), el("i", null, k === "boomer" ? WORD.toUpperCase() + "!" : k === "sal" ? "Zzz. This?" : WORD)); n.setAttribute("aria-hidden", "true"); (up ? S.P.up : S.P.dn).append(n); return n;
  }
  /* before a later round: the rival comes up, with the number to beat and the one new thing. A tap and it starts, or it starts by itself */
  function intro(){
    const R = S.riv, k = helper(), line = S.tw === 2 ? HINT[k][1] : S.tw ? "Shot clock: " + LIMIT[0] + " seconds." : ""; if (S.F || (!R && !line) || !AR.botFace) return shot(); const n = h("div", "hi-in", h("span", "hi-in__f", R ? headOf(R) : headOf({me:true}, "smug")), h("div", "hi-in__t", el("small", null, "Round " + (mine().plays + 1)), AR.big("", R ? R.name + " has " + R.n : "You had " + S.best), line ? el("p", null, line) : null)); n.addEventListener("pointerdown", e => { e.preventDefault(); S.skip(); });
    S.phase = "intro"; S.P.two.append(n); const turn = S.turn; let gone = false; S.skip = () => { if (gone) return; gone = true; n.classList.add("is-off"); setTimeout(() => n.remove(), calm() ? 0 : 180); if (S.turn !== turn || S.phase !== "intro") return; S.phase = "ask"; shot(); }; if (AR.snd) AR.snd("horn", {vol:.5}); say((R ? R.name + " has " + R.n + ". " : "") + line); setTimeout(() => S.skip && S.turn === turn && S.skip(), calm() ? 2600 : 1900);
  }

  /* ---------- the speed run: 30 seconds on the clock, as many as you can. A miss costs three seconds and the next one flies in. The clock starts with the first tap, and it stands still while nobody looks.
     Just for fun: its own dice words, its own book (exile_higher_fast: {nfl:{best, day, t}}), nothing goes to the ranks, and the long run waits where it was ---------- */
  const FAST = 30, LOSE = 3, CHEER = {5:"Quick", 10:"Too quick", 15:"Slow down", 20:"Is this legal?", 25:"Call the league"}, MIND = [[25, "Not human"], [20, "Ridiculous"], [15, "Lightning"], [10, "Quick hands"], [5, "Warmed up"], [1, "Half asleep"], [0, "Exiled at zero"]];
  const fbook = () => { const m = (AR.store.get(GAME + "_fast") || {})[S.league] || {}; return m.day === S.day ? m : {best:m.best || 0, day:S.day, t:0}; }, fkeep = o => { const s = AR.store.get(GAME + "_fast") || {}; s[S.league] = Object.assign(fbook(), o); AR.store.set(GAME + "_fast", s); };
  const foe = quick ? came : null, SECS = v => String(Math.max(0, Math.ceil(v / 1000)));
  function drawClock(){
    const F = S.F; if (!bar){ const n = el("b", "n rb__n", "0"), s = el("b", "n rb__s", String(FAST)), hint = el("small", "rb__hint", ""), words = h("p", "rb__w", h("span", null, "Your first tap starts the clock. A miss costs " + LOSE + " seconds.")); bar = {box:h("div", "rb rb--clock", h("span", "rb__f", ico("bolt")), n, h("div", "rb__t", el("i", "rb__fill"), hint), s, words), n, s, hint}; bar.box.setAttribute("role", "img"); }
    bar.n.textContent = String(F.n); bar.hint.textContent = F.on || F.n ? foe ? (F.n > foe.score ? "You passed " + foe.name : foe.name + " got " + foe.score) : F.best ? F.n > F.best ? "New best" : "Best " + F.best : "" : ""; bar.box.classList.toggle("is-zero", !F.on && !F.n); bolt.hidden = !!(F.on || F.n); tell(); return bar.box;
  }
  const tell = () => { const F = S.F; if (!F || !bar || !bar.s) return; bar.box.style.setProperty("--v", Math.max(0, F.left / FAST / 10) + "%"); const t = SECS(F.left); if (bar.s.textContent !== t){ bar.s.textContent = t; if (F.on && F.left < 5500){ bar.box.classList.add("is-low"); if (AR.snd) AR.snd("tick", {pitch:1.2, vol:1.4}); AR.buzz(8); if (!calm()) bar.s.animate([{transform:"scale(1.5)"}, {transform:"none"}], {duration:260, easing:"ease-out"}); } } bar.box.setAttribute("aria-label", F.n + " right. " + t + " seconds left"); };
  const begin = (F, turn) => { F.on = true; F.last = performance.now(); const step = t => { if (turn !== S.turn || S.F !== F) return; F.left -= Math.min(250, Math.max(0, t - F.last)); F.last = t; tell(); if (F.left <= 0) return time(); requestAnimationFrame(step); }; requestAnimationFrame(step); };
  function fast(){
    if (AR.day() !== S.day){ start(); return; } const m = fbook(), mineT = m.t + 1, as = foe && same() && AR.store.get(GAME + "_dare") !== token ? theirs.t : 0; if (foe) AR.store.set(GAME + "_dare", token); fkeep({t:as ? m.t : mineT});
    S.quick = true; S.turn++; S.prize = null; S.anims = []; S.hurry = []; bar = null; S.run = 0; S.F = {n:0, miss:0, at:0, left:FAST * 1000, on:false, best:m.best, t:as || mineT}; S.next = deal(S.pool, S.league, "higher fast " + S.league + " " + S.day + " try " + S.F.t, S.day); S.q = S.next(0); lamp(); draw(); window.scrollTo({top:0, behavior:"auto"}); sight(); say("Speed run. " + FAST + " seconds. " + asks(S.q, S.q.b.name)); if (!calm()){ const two = S.P.two; two.classList.add("is-in"); setTimeout(() => two.classList.remove("is-in"), 480); }
  }
  async function dash(up){
    if (S.phase === "roll"){ rush(); return; } if (S.phase !== "ask" && S.phase !== "slide") return; if (S.phase === "slide") rush();
    const F = S.F, q = S.q, P = S.P, turn = S.turn, ok = up === q.up; S.phase = "roll"; if (!F.on) begin(F, turn); if (ok) S.run = ++F.n; else { F.miss++; F.left -= LOSE * 1000; }
    [P.up, P.dn].forEach(b => b.classList.toggle("is-on", (b === P.up) === up)); set(P.b, q.c, q.vb, false, true); P.b.classList.add(ok ? "is-yes" : "is-no"); P.vs.classList.add(ok ? "is-yes" : "is-no"); P.vs.replaceChildren(ico(ok ? "check" : "x")); drawClock();
    if (ok){ AR.buzz(14); if (AR.snd) AR.snd("coin", {pitch:.8 + Math.min(F.n, 24) * .035}); if (!calm()) bar.n.animate([{transform:"scale(1.7)"}, {transform:"none"}], {duration:220, easing:"cubic-bezier(.3,1.5,.5,1)"}); warm(F.n); if (CHEER[F.n]) shout(CHEER[F.n]); else if ((F.best && F.n === F.best + 1) || (foe && F.n === foe.score + 1)) shout(foe && F.n === foe.score + 1 ? "You passed " + foe.name : "New best", "is-gold"); }
    else { AR.buzz([50, 30, 50]); if (AR.snd) AR.snd("stamp"); const cut = el("b", "rb__cut n", "−" + LOSE); cut.setAttribute("aria-hidden", "true"); bar.box.append(cut); setTimeout(() => cut.remove(), 800); if (!calm()) P.two.animate([{transform:"translateX(0)"}, {transform:"translateX(-9px)"}, {transform:"translateX(8px)"}, {transform:"translateX(-4px)"}, {transform:"none"}], {duration:240}); }
    say((ok ? "Right. " : "Wrong. ") + q.c.show(q.vb)); await wait(ok ? 200 : 460); if (turn !== S.turn || S.F !== F) return; advance(++F.at);
  }
  function time(){
    const F = S.F, q = S.q, n = F.n, league = S.league, was = F.best, won = n > was; S.F = null; S.turn++; S.phase = "over"; rush(); warm(0); if (won) fkeep({best:n}); AR.buzz([30, 60, 90]); if (AR.snd) AR.snd("horn");
    const beat = foe && n > foe.score, short = was - n, title = MIND.find(x => n >= x[0])[1], name = foe && foe.name.length < 9 ? foe.name : "them", tries = n + F.miss;
    const again = btn("Go again", "btn btn--wide btn--loud" + (beat ? "" : " is-go"), () => fast()), share = AR.shareBtn(foe ? "Tell " + name : "Dare a friend", "btn btn--wide btn--loud" + (beat ? " is-go" : ""), {url:AR.dareUrl(n, {league, m:"fast", try:F.t, day:S.day}), text:beat ? "You got " + foe.score + " in 30 seconds. I got " + n + ". Sit down." : foe ? foe.name.replace("\u00a0", " ") + " got " + foe.score + " in 30 seconds, I got " + n + ". Same questions for you. Go." : "I got " + n + " right in 30 seconds. Same questions for you. Go.", poster:{over:"Higher, speed run, " + league.toUpperCase() + ", " + AR.date(S.day + "T12:00:00Z"), sticker:pair(q), stickerH:330, big:String(n), title:"In 30 seconds", foot:"joinexile.com/higher", tone:n >= 10 ? "gold" : "blue"}});
    const line = foe ? h("p", "out__d" + (beat ? " is-hit" : ""), flagArt(), h("span", null, beat ? "You beat " + foe.name + ", " + n + " to " + foe.score + "." : n === foe.score ? "Tied with " + foe.name + " at " + n + ". Again?" : foe.name + " still has you, " + foe.score + " to " + n + ".")) : won && n ? h("p", "out__d is-gold", h("span", null, was ? "New best. The old one was " + was + "." : "First time on the clock. Now beat it.")) : was && short <= 2 ? h("p", "out__d", h("i", "out__g", STK.guy("hope", "clock")), h("span", null, short ? "So close. " + short + " short of your best." : "Same as your best. Again.")) : null;
    stage.replaceChildren(h("div", "hi-end hi-end--fast", h("section", "out pan out--fast" + (calm() ? "" : " is-in"), h("div", "face__a", h("span", "face__g", STK.guy(n >= 15 ? "smug" : n >= 7 ? "happy" : n >= 3 ? "hope" : "sad", "clock")), h("b", "n face__n", String(n))), AR.loud(el("h2", "out__h"), title), line, h("div", "out__a", again, share),
      h("ul", "facts", h("li", null, el("b", null, String(n)), "right"), h("li", null, el("b", null, String(F.miss)), F.miss === 1 ? "miss" : "misses"), h("li", won && n ? "is-top" : "", el("b", null, String(Math.max(was, n))), "best"), h("li", null, el("b", null, tries ? (FAST / tries).toFixed(1) : "0"), "secs a tap")), btn("Back to the long run", "btn btn--wide btn--ghost hi-long", () => slow()))));
    say("Time. " + n + " right in " + FAST + " seconds. " + title + "."); if (won && n > 2) AR.confetti(n >= 10 ? 150 : 70); window.scrollTo({top:0, behavior:"auto"}); setTimeout(() => { if (S.phase === "over" && again.isConnected && document.activeElement === document.body) again.focus({preventScroll:true}); }, 700);      /* a thumb that is still tapping must not start the next one */
    again.style.pointerEvents = share.style.pointerEvents = "none"; setTimeout(() => { again.style.pointerEvents = share.style.pointerEvents = ""; }, 420);
  }
  const slow = () => { S.quick = false; S.F = null; lamp(); start(); };
  /* the door to it stands next to the bar until the first one is right. In a speed run it leads back */
  const bolt = btn("", "hi-bolt", () => { AR.buzz(8); if (S.quick) slow(); else if (S.pool && S.phase !== "") fast(); }); const lamp = () => { const t = S.quick ? "Long run" : "Speed run"; bolt.replaceChildren(...(S.quick ? [] : [ico("bolt")]), t); bolt.setAttribute("aria-label", S.quick ? "Back to the long run" : "Speed run, " + FAST + " seconds"); bolt.title = S.quick ? "Back to the long run" : FAST + " seconds. How many can you get?"; };
  const fastTile = () => { const b = btn("", "hi-tofast", () => fast()), m = fbook(); b.append(h("span", "hi-tofast__i", ico("bolt")), h("span", null, el("b", null, "Speed run"), el("small", null, m.best ? FAST + " seconds. Your best is " + m.best + "." : FAST + " seconds. How many can you get?")), ico("next")); return b; };

  /* ---------- the end of a run ---------- */
  const solo = n => {      /* a shirt from art.js points at parts that live in this page. On a picture that stands alone the parts have to come along */
    const need = new Map(), find = x => { for (const a of x.attributes) for (const m of a.value.matchAll(/#([\w-]+)/g)){ const t = !need.has(m[1]) && document.getElementById(m[1]); if (t){ need.set(m[1], t); find(t); } } for (const c of x.children) find(c); }; find(n); return [...need.values()].map(x => x.outerHTML).join(""); };
  function pair(q){
    const a = ART.jersey(q.a.t, q.a.num, S.league, last(q.a)), b = ART.jersey(q.b.t, q.b.num, S.league, last(q.b)), s = svg("0 0 700 330", ""), put = (n, x, turn) => { const c = n.cloneNode(true); c.setAttribute("x", x); c.setAttribute("y", 20); c.setAttribute("width", 330); c.setAttribute("height", 294); const g = document.createElementNS(s.namespaceURI, "g"); g.setAttribute("transform", `rotate(${turn} ${x + 165} 160)`); g.append(c); return g; };
    const defs = document.createElementNS(s.namespaceURI, "defs"); const box = h("div", null, a, b); box.hidden = true; document.body.append(box); defs.innerHTML = solo(box); box.remove(); const vs = document.createElementNS(s.namespaceURI, "g"); vs.innerHTML = '<circle cx="350" cy="168" r="52" fill="#0b1d15"/><circle cx="350" cy="168" r="44" fill="#fbf6eb"/><text x="346" y="184" text-anchor="middle" font-family="ExileHead" font-weight="900" font-size="46" fill="#234c3b">VS</text>'; const near = S.league === "nba" ? 36 : 0; s.append(defs, put(a, 6 + near, 0), put(b, 364 - near, 0), vs); return s;
  }
  /* one joke, and it is about what just happened. Always on the player, never on the man */
  const JOKE = {ht:"You should see him stand up.", age:"Never guess an age.", wt:"Never guess a weight out loud.", num:"It is printed on his back.", exp:"You had one season to look it up.", passYds:"Incomplete.", passTD:"Picked off in the end zone.", int:"You threw that one away.", rushYds:"Stuffed at the line.", rushTD:"Stopped at the one.", recYds:"Right through your hands.", rec:"You dropped it.", recTD:"One foot out of bounds.", sacks:"You got sacked too.", tkl:"He got you as well.", fgm:"Wide left.",
    pts:"Air ball.", reb:"You forgot to box out.", ast:"Nice pass. Wrong guy.", tpm:"Off the back rim.", blk:"Get that out of here.", stl:"There goes your run.", fg:"That one was a brick.", ft:"And it was a free one.", min:"Time to sit down."}, DONE = {nana:"Nana put her knitting down.", chalk:"Chalk did not see that coming.", penny:"Penny wants a rematch. Heads.", sal:"Sal slept through it.", boomer:"Boomer blames the refs."};
  const joke = (q, run, said, beat, down) => { const gap = Math.abs(q.va - q.vb), near = gap / (Math.max(Math.abs(q.va), Math.abs(q.vb)) || 1), by = Number.isInteger(gap) ? AR.num(gap) : gap.toFixed(1); return said === "nothing" ? "You froze. The clock did not." : beat ? "Tell " + dare.name + " gently." : near < .035 && !["num", "ht"].includes(q.c.k) ? "Off by " + by + ". Still counts as wrong." : down ? DONE[down.k] || "Somebody call " + down.name + "." : JOKE[q.c.k] || "Close the app. Or do not."; };
  /* the island at the end of a run, the same night as on /vote and /island: one moon, two palms, and the number stands in the sand. Brass when you beat somebody */
  const isle = gold => { const P = (d, c, x) => `<path d="${d}" fill="${c}"${x || ""}/>`, D = "#081711", stars = [[128, 70], [176, 104], [232, 62], [262, 118], [318, 82], [404, 68], [436, 112], [470, 74], [604, 128], [648, 66], [84, 122], [40, 84], [690, 104]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.1 : 1.7}"/>`).join(""), palm = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${D}"><path d="M-7 0Q5 -52 -11 -104L-3 -106Q15 -54 9 0Z"/><path d="M-7 -104C-20 -132 -52 -132 -66 -108-46 -116 -24 -112 -7 -104ZM-7 -104C-32 -112 -56 -94 -56 -70-40 -90 -24 -98 -7 -104ZM-7 -104C10 -134 42 -128 54 -102 34 -112 14 -112 -7 -104ZM-7 -104C20 -108 38 -90 36 -64 24 -84 10 -96 -7 -104ZM-7 -104C-14 -128 2 -146 20 -144 6 -132 -2 -120 -7 -104Z"/></g>`;
    return svg("0 0 720 300", '<defs><linearGradient id="hf-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c2219"/><stop offset="1" stop-color="#1d4435"/></linearGradient><radialGradient id="hf-m"><stop offset=".3" stop-color="#e3decf" stop-opacity=".3"/><stop offset="1" stop-color="#e3decf" stop-opacity="0"/></radialGradient><radialGradient id="hf-g"><stop offset="0" stop-color="' + (gold ? "#d8b779" : "#8a6a45") + '" stop-opacity="' + (gold ? ".42" : ".26") + '"/><stop offset="1" stop-color="#8a6a45" stop-opacity="0"/></radialGradient></defs>' +
      P("M0 0H720V200H0Z", "url(#hf-s)") + `<g fill="#f4eedd" opacity=".62">${stars}</g>` + '<circle cx="566" cy="98" r="62" fill="url(#hf-m)"/><circle cx="566" cy="98" r="22" fill="#d6d1bf"/><circle cx="558" cy="92" r="4" fill="#b9b5a3"/><circle cx="573" cy="107" r="5" fill="#b9b5a3"/><circle cx="574" cy="91" r="2.600" fill="#b9b5a3"/>' +
      P("M0 196H720V300H0Z", "#10291f") + P("M0 195.400H720V196.600H0Z", "#e3decf", ' opacity=".2"') + [[34, 202], [24, 209], [30, 216], [16, 223]].map(([w, y], i) => `<path d="M${566 - w} ${y}H${566 + w}" stroke="#e3decf" stroke-width="1.600" stroke-linecap="round" opacity="${(.5 - i * .1).toFixed(1)}"/>`).join("") +
      '<ellipse cx="360" cy="196" rx="240" ry="86" fill="url(#hf-g)"/>' + palm(192, 252, 1.02) + palm(150, 258, .7) + P("M92 272Q140 232 360 232T628 272Q560 296 360 296T92 272Z", "#5d442e") + P("M112 266Q176 236 360 236T608 266Q520 254 360 254T112 266Z", "#7d6042"), "fin__bg", "xMidYMax slice"); };
  /* who is above and who is below: the friend, the five of the house and you */
  function rungs(best, run){
    const l = bots().concat(dare ? [{name:dare.name, n:dare.score, dare:true}] : [], [{me:true, name:"You", n:best}]).sort((a, b) => a.n - b.n || (a.me ? 1 : -1)); if (l.length < 2) return null; const at = l.findIndex(r => r.me), next = l.slice(at + 1).find(r => r.n > best);
    const o = h("ol", "lad", ...l.map((r, i) => h("li", (r.me ? "is-me" : i < at ? "is-down" : r === next ? "is-next" : ""), h("span", "lad__f", headOf(r, r.me ? (at > 2 ? "smug" : "hope") : i < at ? "sad" : undefined)), el("b", "n", String(r.n)), el("small", null, r.name)))); o.setAttribute("aria-label", "Today's ladder"); o.style.setProperty("--k", l.length);
    return h("div", "lad__box", o, el("p", "lad__p", (next ? next.name + " is " + (next.n - best) + " away." : "Nobody is above you today.") + (l.some(r => r.k) ? " House bots play too." : "")));
  }
  async function over(fresh){
    const q = S.q, run = S.run, league = S.league, was = S.best, wasDay = mine().dayWas || 0, best = Math.max(mine().best, run), ever = top(run), said = mine().said, won = fresh && run > was && run > 0; S.phase = "over"; S.turn++; stage.classList.remove("is-smash"); warm(0);
    if (fresh && run >= mine().best) keep({bt:mine().as || mine().t, bc:mine().ck || 0}); await Promise.race([house(), new Promise(ok => setTimeout(ok, 900))]); if (S.phase !== "over" || S.league !== league) return;
    const beat = dare && run > dare.score, brag = beat ? run : best, tries = brag === best && mine().bt || mine().as || mine().t, tw = (brag === best && mine().bt ? mine().bc : mine().ck) || 0;      /* bt: the try of today's best run, bc: its twist */
    const down = bots().filter(b => b.n < run && b.n >= wasDay).pop(), next = over_(best), gold = !!(run && (dare ? beat : won || (fresh && down))), fun = joke(q, run, said, beat, gold && down), link = {league, try:tries, day:S.day}; if (tw) link.c = tw;
    const pic = {over:"Higher, " + league.toUpperCase() + ", " + AR.date(S.day + "T12:00:00Z"), sticker:pair(q), stickerH:330, big:String(brag), title:tw ? "With the clock on" : "Beat it", foot:"joinexile.com/higher", tone:brag >= 10 ? "gold" : "blue"}, word = next && next.dare ? "Try again" : next ? "Beat " + next.name : "Beat your " + Math.max(best, ever), again = btn("", "btn btn--wide btn--loud" + (beat ? "" : " is-go") + (next && next.k ? " fin__go" : ""), () => play()), t = beat ? "You got " + dare.score + ". I got " + run + ". Your move." : dare && run ? dare.name.replace("\u00a0", " ") + " got " + dare.score + ", I got " + run + ". Same questions for you. Beat us both." : "I got " + brag + " in a row" + (tw ? " with a shot clock" : "") + ". Same questions for you. Beat it.", share = AR.shareBtn(beat ? "Tell " + (dare.name.length < 9 ? dare.name : "them") : "Dare a friend", "btn btn--wide btn--loud" + (beat ? " is-go" : ""), {url:AR.dareUrl(brag, link), text:t, poster:pic});
    again.append(...(next && next.k ? [h("span", "fin__gf", headOf(next))] : []), word); const clock = el("b", "n"); AR.count(clock, AR.nextDay(), () => location.reload());
    const big = el("b", "n fin__n", String(run)), scene = h("div", "fin" + (gold ? " is-gold" : ""), isle(gold), h("p", "fin__k", run ? "Exiled at" : "Exiled"), big, h("span", "fin__me", STK.guy(gold ? "smug" : run ? "sad" : "panic", "me", AR.look()))), prize = el("div", "hi-prize"); big.style.setProperty("--len", Math.max(1, String(run).length));
    const line = dare ? h("p", "out__d" + (run > dare.score ? " is-hit" : ""), flagArt(), h("span", null, run > dare.score ? "You beat " + dare.name + ", " + run + " to " + dare.score + "." : run === dare.score ? "Tied with " + dare.name + " at " + run + ". One more would do it." : dare.name + " still has you, " + dare.score + " to " + run + ".")) : won && was ? h("p", "out__d is-gold", h("span", null, "New best. The old one was " + was + ".")) : null;
    stage.replaceChildren(h("div", "hi-end", h("section", "out out--fin pan" + (fresh && !calm() ? " is-in" : ""), scene, h("div", "fin__t", el("h2", "out__h fin__h", fun), h("p", "fin__why", h("i", "fin__j", ART.jersey(q.b.t, q.b.num, league, "")), h("span", null, el("b", null, last(q.b) + " " + q.c.show(q.vb)), ", " + last(q.a) + " " + q.c.show(q.va) + ". You said " + (said === "nothing" ? said : fits(q, said ? said === "higher" : !q.up).toLowerCase()) + ".")), line), h("div", "fin__b", AR.fun({k:GAME, lg:league, n:brag, id:mine().t + "." + run, said:brag + " in a row", text:t, url:() => AR.dareUrl(brag, link), poster:pic, same:"They get the same questions.", again:[word, () => play()]}, [h("div", "out__a", again, share)]), brag || dare ? AR.dare({k:GAME, lg:league, n:brag + " in a row"}) : null,
        fastTile(), el("p", "out__c", "")) ), h("div", "hi-side", prize, AR.next(GAME)))); const steps = rungs(best, run); shy(); stay(); if (steps) stage.querySelector(".hi-tofast").before(steps);      /* first the two buttons, then the ladder: a phone has to show both buttons over the bar "Next up" */
    stage.querySelector(".out__c").append("Every round has new questions. New day in ", clock); if (gold && fresh && run > 4) AR.confetti(130); if (fresh && AR.snd) AR.snd(gold ? "win" : "land");
    if (fresh){ window.scrollTo({top:0, behavior:"auto"}); again.focus({preventScroll:true}); }
    if (S.prize && !fresh){ prize.append(AR.prize(S.prize)); return; }
    if (!fresh && !run && !mine().plays) return;
    try { const r = await AR.arcade("score", {game:GAME, league, day:S.day, points:Math.min(1000, run * 10), detail:{run}}); S.prize = {xp:r.xp, gained:r.gained, level:r.level, flame:r.flame, badges:r.badges || []}; keep({prize:S.prize}); if (S.phase === "over" && S.league === league && prize.isConnected) prize.append(AR.prize(S.prize), r.rank && r.of > 1 ? h("p", "hi-rank", "You are ", el("b", "n", "#" + r.rank), " of " + AR.num(r.of) + " today. ", Object.assign(el("a", null, "See the ranks"), {href:"/ranks?game=" + GAME + "&league=" + league})) : ""); }
    catch (x) { if (S.phase === "over" && prize.isConnected) prize.append(h("div", "pan hi-oops", el("p", null, "This run is only here so far. Save it and it counts."), btn("Save it", "btn btn--small", () => over(false)))); }
  }
  /* the same for a speed run. No clock yet: it starts with the first answer */
  function faceFast(){
    const go = btn("Start the clock", "btn btn--wide btn--loud is-go", () => { AR.buzz(12); fast(); }); S.phase = "dare"; lamp(); warm(1);
    stage.replaceChildren(h("section", "face pan", h("div", "face__a", h("span", "face__g", STK.guy("smug", foe.name)), h("b", "n face__n", String(foe.score))), h("h2", "face__h", AR.big("", "Beat " + whom(foe.name))), el("p", null, foe.name + " got " + foe.score + " in 30 seconds. " + (same() ? "You get the same questions. " : "") + "A miss costs " + LOSE + " seconds."), go)); say(foe.name + " got " + foe.score + " in 30 seconds. Beat it."); if (matchMedia("(hover:hover)").matches) go.focus({preventScroll:true});
  }
  /* a friend's link opens on the friend: who, how many, one button */
  function faceOff(){
    const go = btn("Bring it", "btn btn--wide btn--loud is-go", () => { AR.buzz(12); AR.store.set(GAME + "_dare", token); keep(same() ? {as:theirs.t, ck:theirs.c} : {ck:null}); play(true); }); S.phase = "dare"; warm(dare.score >= 5 ? 1 : 0);
    stage.replaceChildren(h("section", "face pan", h("div", "face__a", h("span", "face__g", STK.guy("smug", dare.name)), h("b", "n face__n", String(dare.score))), h("h2", "face__h", AR.big("", "Beat " + whom(dare.name))), el("p", null, dare.name + " got " + dare.score + " in a row. " + (same() ? theirs.c ? "Same questions for you, same shot clock. " : "You get the same questions. " : "") + "One miss and you are out."), go)); say(dare.name + " got " + dare.score + ". Beat it."); if (matchMedia("(hover:hover)").matches) go.focus({preventScroll:true});
  }
  function play(resume){
    S.F = null; S.quick = false; lamp();
    if (!resume && AR.day() !== S.day){ start(); return; }      /* left open over night: a new day has a new pool */
    const m = mine(); S.turn++; S.prize = null; if (!resume) keep({t:m.live && !m.as ? m.t : m.t + 1, as:0, run:0, live:true, said:null, prize:null}); const n = mine();
    if (n.ck === undefined || n.ck === null || !resume) keep({ck:twist()}); if (!n.run) keep({dayWas:n.best}); S.tw = calm() ? 0 : mine().ck; S.best = Math.max(top(), n.best); S.run = n.run; S.riv = over_(Math.max(n.best, S.run)); S.next = deal(S.pool, S.league, order(n), S.day); S.q = S.next(S.run); bar = null; S.anims = []; S.hurry = []; draw(); if (!resume) window.scrollTo({top:0, behavior:"auto"}); sight(); whisper(); if (!S.run && (S.riv || S.tw) && (n.plays || S.tw) && !(S.riv && S.riv.dare && !n.plays)) intro(); else shot(); if (!calm()){ const two = S.P.two; two.classList.add("is-in"); setTimeout(() => two.classList.remove("is-in"), 480); }
  }

  /* ---------- start ---------- */
  async function start(){
    const league = S.league; S.turn++; S.phase = ""; S.prize = null; S.F = null; S.day = AR.day(); warm(0);
    try {
      S.lead = null; AR.api("leaders", {league}, 6e5).then(d => { if (league !== S.league) return; S.lead = {}; Object.keys(LEAD).forEach(k => { const c = LEAD[k] && (d.cats || []).find(x => x.k === LEAD[k]); if (c) S.lead[k] = c.rows.map(r => r.id); }); }).catch(() => {});      /* only for the small "2nd in the NFL". The order never depends on it: these numbers move during the day */
      const [pool, me] = await Promise.all([AR.api("pool", {league}, 6e5), Promise.race([AR.arcade("me").catch(() => null), new Promise(ok => setTimeout(ok, 3000))])]); if (league !== S.league) return; S.day = AR.day();
      S.pool = (pool.rows || []).filter(r => r.s).sort((a, b) => b.fame - a.fame || (a.id < b.id ? -1 : 1)); if (S.pool.length < 40) throw new Error("No players today. Come back in a bit.");
      if (S.quick){ if (foe && AR.store.get(GAME + "_dare") !== token) faceFast(); else fast(); return; }
      const up = me && me.today && me.today[GAME] && me.today[GAME][league], rec = me && me.records && me.records.games && me.records.games[GAME] && me.records.games[GAME][league]; if (rec && rec.best) top(Math.round(rec.best / 10)); if (up && up.run > mine().best) keep({best:up.run});      /* the best run from another phone */
      if (top()){ await Promise.race([house(), new Promise(ok => setTimeout(ok, 1500))]); if (league !== S.league) return; }      /* somebody who was here before gets the rival at once */
      const m = mine(); if (dare && AR.store.get(GAME + "_dare") !== token && !(m.live && m.run)){ if (!m.live) keep({t:m.t + 1, as:0, ck:null, run:0, live:true, said:null, prize:null}); S.best = Math.max(top(), m.best); faceOff(); return; }
      if (m.live){ play(true); if (m.run) shout("Back at " + m.run); return; }
      S.run = m.run; S.best = Math.max(top(), m.best); S.prize = m.prize || null; S.next = deal(S.pool, league, order(m), S.day); S.q = S.next(m.run); over(false);
    } catch (x) { if (league === S.league) stage.replaceChildren(h("div", "pan none", STK.empty("oops"), el("h2", null, "That did not load"), el("p", null, EX.why(x)), h("div", "actions", btn("Try again", "btn is-go", () => start())))); }
  }
  const pickLeague = k => { S.league = k; start(); };
  document.addEventListener("keydown", e => {
    if (AR.open() || e.metaKey || e.ctrlKey || e.altKey || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const k = e.key;
    if (S.phase === "over"){ if ((k === "Enter" || k === " ") && !(e.target.closest && e.target.closest("button,a"))){ e.preventDefault(); S.quick ? fast() : play(); } return; }
    if (k === "ArrowUp" || k === "ArrowLeft"){ e.preventDefault(); answer(true); } else if (k === "ArrowDown" || k === "ArrowRight"){ e.preventDefault(); answer(false); }
  });
  S.quick = quick; lamp(); $("hi-league").replaceChildren(AR.leagues(S.league, pickLeague)); start();
})();
