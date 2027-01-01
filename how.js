/* Exile in 20 seconds: the link somebody drops into a group chat. Six cards that play like a story, for a friend who knows nothing about the game. The first three are the whole game and take ten seconds.
   Everything that moves is CSS (how.css, transform and opacity only), so holding a finger down stops the whole picture at once. This file draws the six
   scenes, turns the cards and hears the fingers. Jake is the one who gets exiled: he says "I know ball" on card 1 and still says it on the island.
   There are two stories. Without a code it is the game of tonight (/tonight): one link, 3 picks each, the last one does the dare, last three times is exile, a win or three nights without last place brings you home, and card 5 tells of the knockout.
   With a code it is the friend's knockout: pick 3, fewest hits goes, about 3 in 10 a round, the best one in exile comes back, one winner, and in the last round the best one in exile can steal the crown.
     /how?code=CODE        an invitation: the big button opens that group
     /how?code=CODE&from=Maya    and a line above the button says whose group is waiting (a phone: on the last card) */
(function(){
  "use strict";
  const {h, btn, ico} = AR, $ = id => document.getElementById(id), NS = "http://www.w3.org/2000/svg", calm = () => AR.CALM.matches, q = new URLSearchParams(location.search);
  const code = String(q.get("code") || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12), from = String(q.get("from") || "").replace(/[^\p{L}\p{M}\p{N} .'’]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14).trim();
  const OUT = /^jake\b/i.test(from) ? "Cole" : "Jake";      /* whoever sent the link is not the one who falls */
  const WHO = code && from ? from + (/s$/i.test(from) ? "’" : "’s") + " group is waiting." : code ? "You are invited." : "";
  const svg = (box, html, cls) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", box); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); if (cls) s.setAttribute("class", cls); s.innerHTML = html; return s; };      /* only ever our own drawings */

  /* ---------- parts. p puts a thing on the scene: x, y, w in hundredths of the scene's width, a is its motion, d when it starts, snd what it sounds like then ---------- */
  const vars = (n, o) => { Object.entries(o).forEach(([k, v]) => { if (v !== undefined) n.style.setProperty("--" + k, v); }); return n; };
  const p = (kid, x, y, w, a, d, snd) => { const n = vars(h("div", "p" + (a ? " a-" + a : ""), kid), {x, y, w, d:d === undefined ? undefined : d + "s"}); if (snd) n.dataset.snd = snd; return n; };
  const LOOK = {Maya:["Maya", "phones"], Theo:["k9", "back"], Priya:["Priya", "beanie"], Dre:["b7", "cap"]}, guy = (who, mood, hat) => { const l = LOOK[who] || ["Jake", "spin"]; return h("span", "gy", STK.guy(mood || "happy", l[0], hat || l[1])); };
  const two = (who, a, b, d) => { const n = h("span", "gy gy2", h("i", "gy__a", guy(who, a)), h("i", "gy__b", guy(who, b))); return vars(n, {d:d + "s"}); };      /* one face, then another one */
  const says = (t, d, cls) => { const n = vars(h("span", "say" + (cls ? " " + cls : ""), t), {d:d + "s"}); n.dataset.snd = "pop"; return n; };
  const shirt = (t, n, lg, cls) => AR.dye(h("span", "sh" + (cls ? " " + cls : ""), ART.jersey(t, n, lg)), t, lg);
  const MEN = {curry:["GS", "30", "nba"], pat:["KC", "15", "nfl"]};
  const roll = (a, b, d) => { const n = vars(h("span", "roll", h("i", null, h("b", null, a), h("b", null, b))), {d:d + "s"}); return n; };
  const KIT = window.STK && STK.kit, THUMB = !KIT ? "" : KIT.man("M40 340L40 78C40 38 52 14 74 14C96 14 108 38 108 78L108 106C122 106 132 116 132 134L132 340Z", 3) + KIT.P("M58 58C58 41 65 32 75 32C85 32 92 41 92 58C92 66 87 69 75 69C63 69 58 66 58 58Z", KIT.MID) + KIT.L("M108 108L108 168", KIT.MID, 3);
  /* the boat home: behind him the light of his lantern and the far side, in front of him the hull. He sits in it, he waves */
  const DUCK_BACK = !KIT ? "" : '<defs><radialGradient id="hw-lan"><stop offset="0" stop-color="#f3dca8" stop-opacity=".95"/><stop offset=".34" stop-color="#d8b779" stop-opacity=".62"/><stop offset=".7" stop-color="#c79a5c" stop-opacity=".2"/><stop offset="1" stop-color="#c79a5c" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="50" r="104" fill="url(#hw-lan)"/>' + KIT.lit("M10 96C60 80 200 80 250 90C214 120 52 122 10 96Z", ["#c9a877", "#33231a", "#33231a"], 3);
  const DUCK_FRONT = !KIT ? "" : (() => { const at = d => KIT.pos(d, 124, 46, -4, .94, -1), low = d => KIT.pos(d, 124, 46, 0, .98, -1), w = KIT.wear("Jake", "spin");
    return KIT.man(low(KIT.SHOULDERS) + KIT.limb([[152, 98], [184, 84], [190, 50]], 11, 7) + KIT.pos(KIT.HANDS.open, 190, 52, 8, 1.15), 2) + KIT.lit(low(KIT.SHIRT), "cream", 1.8) + KIT.man(at(KIT.HEAD), 2) + KIT.L(at(KIT.EAR), KIT.MID, 2) + w.hat.map(q => KIT.lit(at(q[0]), q[1], 1.8)).join("")
      + KIT.lit("M8 98C64 118 184 118 252 90C246 132 218 160 172 165L84 165C46 162 18 138 8 98Z", "wood", 3) + KIT.L("M22 128C84 144 176 144 238 120", "#4a3218", 3)
      + KIT.L("M34 116V34Q34 22 46 22H52", "#7a582b", 5) + KIT.L("M33 116V34Q33 21 46 21H52", "#d0a860", 2.6) + KIT.lit(KIT.box(43, 28, 18, 24, 5), ["#fffaf0", "#f6dfa9", "#b98a44"], 1.6) + KIT.lit(KIT.box(40, 24, 24, 6, 3) + KIT.box(40, 50, 24, 6, 3), "brass", 1.2); })();
  const WAVE = (c, o) => { let d = "M0 14"; for (let i = 0; i < 10; i++) d += "q10-12 20 0t20 0"; return svg("0 0 400 60", '<path d="' + d + 'V60H0z" fill="' + c + '"/>' + (o ? '<path d="' + d + '" fill="none" stroke="#fbf6eb" stroke-width="2.500" opacity="' + o + '"/>' : "")); };

  /* ---------- how things move: the keyframes, next to the scenes they are for (how.css says who uses which). o is opacity, t transform, e the timing, 1u a hundredth of the scene.
     Whatever a line leaves out is the resting style. ---------- */
  const MOVES = {
    pop:"from{o:0;t:scale(.6)}",
    rise:"from{o:0;t:translateY(16u)}",
    off:"from{o:1}",
    bye:"0%{o:0;t:scale(.6)}14%{o:1;t:scale(1.03)}22%,82%{o:1;t:none}100%{o:0}",
    press:"0%{o:0}30%{o:1;t:translateY(.8u) scale(.97)}",
    thumb:"0%{o:0;t:translate(20u,50u) rotate(-14deg)}10%{o:1}32%{o:1;t:rotate(-14deg)}40%{t:translateY(1.6u) rotate(-14deg) scale(.95)}54%{o:1;t:rotate(-14deg)}88%{o:1}100%{o:0;t:translate(26u,60u) rotate(-8deg)}",
    roll:"from{t:none}",
    show:"from{o:0}",
    ax1:"0%{o:0;t:translateX(84u)}6%{o:1}78%{o:1;t:translateX(18u)}94%{o:1}100%{o:0;t:translateX(18u)}",
    ay1:"0%{t:translateY(92u);e:cubic-bezier(.2,.7,.4,1)}48%{t:translateY(-14u) rotate(-200deg);e:cubic-bezier(.6,0,.8,.5)}100%{t:translateY(30u) rotate(-340deg)}",
    ax2:"0%{o:0;t:translateX(-18u)}6%{o:1}92%{o:1}100%{o:0;t:translateX(67u)}",
    ay2:"0%{t:translateY(78u) rotate(-40deg);e:cubic-bezier(.2,.7,.4,1)}50%{t:translateY(-10u) rotate(0);e:cubic-bezier(.6,0,.8,.5)}100%{t:translateY(20u) rotate(50deg)}",
    col:"from{t:translateY(80u)}",
    tide:"from{t:translateY(70u)}",
    fall:"0%{o:1;t:none;e:cubic-bezier(.2,.7,.5,1)}36%{o:1;t:translate(-3u,-14u);e:cubic-bezier(.5,0,.9,.6)}99%{o:1}100%{o:0;t:translate(1u,50u)}",
    splash:"0%{o:0}10%{o:1;t:none}100%{o:0;t:translate(calc((var(--k) - 2)*8u),-18u) scale(.5)}",
    stamp:"from{o:0;t:rotate(7deg) scale(1.5)}",
    peek:"0%{o:0;t:translateY(20u)}2%{o:1;t:translateY(20u)}",
    sea:"to{t:translateX(22u)}",
    bob:"from{t:translateY(-.8u)}to{t:translateY(.8u)}",
    leave:"from{o:1}to{o:0;t:translateY(-5u)}",
    tick:"0%{o:0;t:scale(.4)}14%{o:1;t:scale(1.1)}22%,82%{o:1;t:none}100%{o:0;t:translateY(-6u)}",
    duck:"0%{o:0;t:translate(-6u,-26u) scale(.28)}10%{o:1}",
    crown:"0%{o:0;t:translateY(-34u);e:cubic-bezier(.5,0,.9,.6)}20%{o:1}64%{o:1;t:translateY(1.4u)}80%{t:translateY(-2u)}",
    conf:"0%,86%{o:1}100%{o:0;t:translate(var(--dx),150u) rotate(var(--r))}"
  };
  document.head.append(Object.assign(document.createElement("style"), {textContent:Object.entries(MOVES).map(([k, v]) => "@keyframes hw-" + k + "{" + v.replace(/([{;])o:/g, "$1opacity:").replace(/([{;])t:/g, "$1transform:").replace(/([{;])e:/g, "$1animation-timing-function:").replace(/(\d)u\b/g, "$1cqh") + "}").join("")}));

  /* the main button, on every card. While the story runs it asks what is open: on a day without a board nobody is promised picks. Then it is the seat at the friend's table, or last night once more (/tonight does that) */
  const door = shut => { const a = $("hw-go"); a.textContent = !shut ? "Make my picks" : code ? "Take my seat" : "Try it, 30 seconds"; a.href = code ? "/knockout?code=" + code : "/tonight"; }; door(false);
  EX.call("knockout", {action:"lines"}, true).then(r => door(!(r.boards || []).some(b => b.status === "open" && (!code || b.knockout !== false) && (b.lines || []).filter(l => !AR.shut_(l)).length > 2))).catch(() => {});
  /* ---------- the six cards. ms: how long, bg: its ground, say: read out loud, cap: the small line, art: the scene, 100 wide and 112 high ---------- */
  const FELT = "radial-gradient(90% 56% at 50% 40%,#2a5642,#1b3e2f 62%,#14301f)", CREW = ["Maya", "Theo", "Priya", OUT], MOOD = ["happy", "hope", "happy", "smug"];
  const friends = y => CREW.map((n, i) => p(h("span", "fr", guy(n, MOOD[i]), h("b", null, n), h("span", "pips", ...[0, 1, 2].map(k => vars(h("i"), {d:(i === 3 ? 1.5 + k * .4 : .9 + i * .2 + k * .3).toFixed(2) + "s"})))), 4 + i * 23.400, y, 22, "pop", .1 + i * .16, i ? "" : "pop"));
  /* the cartoon of /tonight for whoever is last: the file comes while the first card plays. No internet: Jake only looks sad */
  let props; const PROPS = () => props || (props = new Promise(ok => { const x = document.createElement("script"); x.src = "/tonight-props.js"; x.onload = () => ok(true); x.onerror = () => ok(false); document.head.append(x); }));
  const dishes = () => { const n = h("div", "dish"); PROPS().then(on => n.append(on && window.PAY ? PAY.scene(0, {guy:{id:"Jake", look:{h:"spin"}}, still:calm()}) : guy(OUT, "sad"))); return n; };
  const over = {title:["One link.", "3 picks each."], cap:["More than 4.5 threes? Tap ", h("b", null, "over"), "."], say:"One link. Three picks each. Over or under, on real players.", ms:3700, bg:FELT,
      art:() => { const lc = AR.dye(h("div", "lc", h("div", "lc__top", h("span", "lc__a", ART.jersey("GS", "30", "nba")), h("span", "lc__in", h("small", null, "Stephen", h("i", "ex", "Example")), AR.big("", "Curry"), h("span", "lc__n", h("b", null, "4.5"), "threes tonight"))), h("div", "lc__go", h("span", "ob", "Over", ico("up"), vars(h("i", "ob__on", "Over", ico("up")), {d:"1.12s"})), h("span", "ob", "Under", ico("down")))), "GS", "nba");
        const link = says("Who's in?", .1, "lk"); link.append(h("i", null, "joinexile.com")); return [p(link, 5, 0, 60), ...friends(18.500), p(lc, 5, 55, 90, "rise", .3), p(svg("0 0 146 330", THUMB), 22, 92, 25, "thumb", .72, ""), p(says("I know ball.", 2.5, "is-r"), 45, 4.500, 50)]; }};
  const real = {ms:3200, bg:FELT, title:["Real games", "decide."], cap:["NFL and NBA, live."], say:"Real games decide. One pick hits, another one misses.",
      art:() => { const tile = (m, name, side, line, stat, a, b, d, hit) => vars(AR.dye(h("div", "tl " + (hit ? "is-hit" : "is-miss"), h("i", "tl__on"), shirt(...MEN[m]), AR.big("tl__n", name), h("span", "tl__p", side, " " + line, ico(side === "Over" ? "up" : "down")), roll(a, b, d), h("span", "tl__s", stat), h("span", "tl__r", ico(hit ? "check" : "x"), hit ? "Hit" : "Miss")), MEN[m][0], MEN[m][2]), {d:d + "s"});
        const l = tile("curry", "Curry", "Over", "4.5", "threes", "4", "5", 1, true), r = tile("pat", "Mahomes", "Under", "1.5", "TD passes", "1", "2", 2.1, false); l.querySelector(".tl__r").dataset.snd = "win"; r.querySelector(".tl__r").dataset.snd = "lose";
        return [p(ART.hoop(), 9.500, 1, 35, "pop", .05), p(ART.post(), 61, .500, 25, "pop", .1), p(l, 5, 34, 43.500, "rise", .1), p(r, 51.500, 34, 43.500, "rise", .18), p(h("i", "ex", "Example"), 5, 109.500, 90, "pop", .3), h("div", "arc arc--1", h("i", null, ART.ball("nba"))), h("div", "arc arc--2", h("i", null, ART.ball("nfl"))), p(two(OUT, "smug", "panic", 2.2), 43.500, 13, 17, "pop", .3)]; }};
  const last = {title:["Free.", "No money.", "No download."], cap:null, ms:0, bg:FELT, say:"Free. No money. No download. Make my picks.",
      art:() => [p(h("i", "table"), 16, 27, 68), ...CREW.map((n, i) => p(guy(n, MOOD[i]), [1, 20, 56, 75][i], [31, 5, 5, 31][i], 24, "pop", .1 + i * .08)), p(h("span", "you", h("b", null, "You?")), 34, 60, 32, "pop", .5, "pop")]};      /* a table with one free seat */
  const isle = (say, cap, title) => ({ms:4500, bg:"linear-gradient(#14301f,#1b4032 44%,#27523f 74%)", title, cap:[cap], say,
      art:() => { const duck = h("div", "duck", svg("0 0 262 170", DUCK_BACK), svg("0 0 262 170", DUCK_FRONT)); [...duck.children].forEach(n => { n.style.overflow = "visible"; });
        return [h("div", "sea sea--1", WAVE("#2f5746", .22)), p(STK.island(["b7"], 3), 5, 14, 90, "bob", 0), p(h("span", "isl", two(OUT, "sad", "smug", 1.1)), 45, 38, 20, "leave", 2.25), ...[0, 1, 2].map(k => p(h("span", "tick", ico("check")), 33 + k * 12, 67, 10, "tick", 1.15 + k * .26, "coin")), p(says("I still know ball.", .45, "is-m is-bye2"), 20, 1, 70), h("div", "sea sea--2", WAVE("#274b3b", .28)), p(duck, 24, 66, 60, "duck", 2.4, "fly"), p(says("I'm back.", 3.2, "is-r"), 1, 60, 36), h("div", "sea sea--3", WAVE("#1f3e30", .32))]; }});
  const king = (title, cap, say, quip) => ({ms:4100, bg:"radial-gradient(74% 46% at 50% 44%,rgba(216,183,121,.3),rgba(216,183,121,0) 76%),linear-gradient(#1f4434,#14301f)", title, cap:[cap], say,
      art:() => [p(guy("Priya", "hope"), 2, 47, 22, "pop", .3), p(guy("Theo", "happy"), 7, 80, 22, "pop", .4), p(guy("Dre", "happy"), 76, 43, 22, "pop", .35), p(h("div", "pod", h("b", null, "1"), h("small", null, "Maya")), 32, 76, 36, "col", .05), p(guy("Maya", "happy", "none"), 25, 27, 50, "rise", .2), p(STK.crown(), 32, 15, 36, "crown", .75, "win"), p(guy(OUT, "smug"), 71, 84, 22, "pop", .45), p(says(quip, 2, "is-r"), 40, 70, 58),
        h("div", "conf", ...Array.from({length:14}, (_, i) => vars(h("i"), {c:["#fbf6eb", "#8fb09b", "#d8b779"][i % 3], cx:(4 + i * 37 % 92) + "%", dx:((i * 53 % 24) - 12) + "vmin", r:(i * 97 % 360 - 180) + "deg", d:(1.2 + i * 71 % 90 / 60).toFixed(2) + "s", t:(2.3 + i * 31 % 13 / 10).toFixed(1) + "s"})))]});
  const cards = code ? [
    Object.assign({}, over, {title:["Your friends.", "3 picks each."], say:"Your friends. Three picks each. Over or under, on real players."}), real,
    {ms:3900, bg:FELT, title:["Worst picks", "*go home."], cap:["Fewest hits? You're out."], say:"The worst picks go home. " + OUT + " got exiled.",
      art:() => { const col = (n, x, H, hits, mood, i) => [vars(p(h("div", "col", h("b", null, String(hits)), h("small", null, hits === 1 ? "hit" : "hits")), x, 112 - H, 22, "col", .05 + i * .07), {H}), n === OUT ? null : p(guy(n, mood), x, 112 - H - 21.500, 22, "pop", .25 + i * .07)];
        const f = p(h("span", "fall__s", two(OUT, "hope", "panic", 1.05)), 76, 112 - 22 - 21.500, 22, "fall", 1.75, "fly");
        return [...col("Theo", 2, 47, 1, "hope", 0), ...col("Maya", 26.600, 65, 3, "happy", 1), ...col("Priya", 51.300, 56, 2, "smug", 2), ...col(OUT, 76, 22, 0, "", 3), p(says("Wait.", 1.15, "is-r is-bye"), 60, 53, 38), f, p(guy(OUT, "panic"), 76, 69, 22, "peek", 2.85), p(says("Blub.", 3.05, "is-r"), 60, 55, 38), h("div", "tide", WAVE("#1f3e30", .4)), p(h("i", "splash", ...[0, 1, 2, 3, 4].map(k => vars(h("i"), {k, d:(2.3 + k * .02) + "s"}))), 76, 73, 22), p(STK.stamp("Exiled"), 14, -8, 72, "stamp", 2.55, "stamp")]; }},
    isle(OUT + " is not gone. In exile you keep picking. The best one gets back in, or steals the crown in the last round.", "In exile you keep picking. The best one gets back in, or steals the crown at the end.", [OUT + " is", "not gone."]),
    king(["One wins", "_it all."], "About four weeks of football, or one of NBA.", "One wins it all. About four weeks in the NFL, one week in the NBA.", "Rigged."), last
  ] : [
    over, real,
    {ms:3300, bg:FELT, title:["Last one", "*does the dare."], cap:["Fewest hits is last. Same hits? The\u00a0numbers\u00a0decide."], say:"The last one does the dare. Fewest hits is last. With the same hits the numbers decide. Tonight " + OUT + " does the dishes.",
      art:() => [...[["Maya", 3, "happy"], ["Priya", 2, "smug"], ["Theo", 1, "hope"], [OUT, 0, "panic"]].map(([n, k, m], i) => p(h("span", "rk" + (k ? "" : " is-0"), guy(n, m), h("b", null, k + (k === 1 ? " hit" : " hits"))), 3 + i * 24.500, 0, 21, "pop", .1 + i * .13, i ? "" : "pop")), p(dishes(), 2, 34, 96, "rise", .85, "lose"), p(says("Rigged.", 1.9, "is-r"), 60, 33.500, 38)]},
    isle("Last three times? You are exiled. Win a night, or three nights without last place, and you are home.", "Win a night, or three nights without last place, and you are home.", ["Last three times?", "*Exiled."]),
    king(["Or play for", "_the crown."], "The knockout: worst picks go home, one wins it all. Even exile can steal it at the end.", "Or play for the crown. In the knockout the worst picks go home and one wins it all. In the last round the best one in exile can steal the crown.", "I let Maya win."), last
  ];

  /* ---------- the player ---------- */
  const stage = $("hw-stage"), face = $("hw-face"), bars = $("hw-bars"), voice = $("hw-say"), pauseB = $("hw-pause"), LAST = cards.length - 1, S = {i:0, off:false};
  const PLAY = '<path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/>', STOP = '<path d="M8.500 6v12M15.500 6v12" stroke-width="3"/>', AGAIN = '<path d="M5 12a7 7 0 1 0 2.300-5.200M7.500 3v4.200h4.200" stroke-width="2.600"/>';
  const hold = on => stage.classList.toggle("is-held", on || S.off), icon = () => { const end = S.i === LAST || calm(); pauseB.replaceChildren(svg("0 0 24 24", end ? AGAIN : S.off ? PLAY : STOP, "ico")); pauseB.setAttribute("aria-label", end ? "Play again" : S.off ? "Play" : "Pause"); }, pause = on => { S.off = on; icon(); hold(false); };
  const head = l => h("h1", "c__h", ...l.map(t => { const m = {"*":"is-red", "_":"is-gold"}[t[0]]; return [AR.big(m || "", m ? t.slice(1) : t), " "]; }).flat());
  const make = (c, i) => { const sc = h("div", "sc", ...c.art()); sc.setAttribute("aria-hidden", "true"); return h("section", "c c--" + (i + 1), Object.assign(h("i", "c__bg"), {style:"background:" + c.bg}), h("div", "c__t", head(c.title), c.cap ? h("p", "c__cap", ...c.cap.map(k => k.cloneNode ? k.cloneNode(true) : k)) : null), h("div", "c__a", sc)); };
  const draw = (i, dir) => {
    const c = cards[i], old = [...face.children], n = S.next && S.next.i === i ? S.next.n : make(c, i); S.i = i; S.next = null; clearTimeout(S.wait); if (i < LAST) S.wait = setTimeout(() => { S.next = {i:i + 1, n:make(cards[i + 1], i + 1)}; }, 1700);      /* the next card is drawn while this one plays, so the turn itself is quick */
    stage.dataset.i = document.documentElement.dataset.hw = i + 1;
    if (calm() || !dir) face.replaceChildren(n); else { n.classList.add(dir > 0 ? "is-in" : "is-back"); face.append(n); old.forEach(x => { x.classList.add("is-out"); setTimeout(() => x.remove(), 280); }); }
    stage.classList.toggle("is-calm", calm()); const still = calm() || !c.ms; bars.replaceChildren(...cards.map((_, x) => { const f = h("span"), b = h("i", x < i || x === i && still ? "is-done" : x === i ? "is-now" : "", f); if (x === i && !still){ vars(b, {t:c.ms + "ms"}); f.addEventListener("animationend", () => step(1, true)); } return b; }));
    if (dir) voice.textContent = c.say; mark(); $("hw-next").disabled = i === LAST; $("hw-prev").disabled = i === 0; pause(false);
  };
  /* a wide window has the six cards as a list next to the picture (how.html), a phone never shows it. An invitation tells the other story */
  const ITEMS = [...document.querySelectorAll(".hw-it")], mark = () => ITEMS.forEach((b, x) => { if (x === S.i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
  if (code) [["3 picks each", "You and your friends"], null, ["Worst picks go home", "About 3 in 10, every round"], [OUT + " is not gone", "The best one gets back in"], ["One wins it all", "Even the island can steal it"]].forEach((t, i) => { if (t) ["b", "small"].forEach((k, x) => { ITEMS[i].querySelector(k).textContent = t[x]; }); });
  ITEMS.forEach((b, i) => b.addEventListener("click", () => { if (i !== S.i) draw(i, i > S.i ? 1 : -1); AR.snd("tick"); }));
  /* what stands around the main button: whose group it is, and at the end of the story the link for the others */
  { const u = new URL("https://www.joinexile.com/how"), say = WHO && h("p", "hw-who", guy("Maya", "happy"), h("span", null, WHO)); if (code) u.searchParams.set("code", code); if (WHO && from) u.searchParams.set("from", from); if (say) $("hw-go").before(say); $("hw-look").href = window.EXILE.home || "/";
    $("hw-go").before(AR.shareBtn("Send it to the group", "btn btn--ghost hw-send", {url:u.href, text:code ? "20 seconds and you get it. We need one more to exile." : "This is Exile in 20 seconds. Who in here does the dishes first?"})); $("hw-go").parentNode.classList.add("is-in"); }
  const nudge = () => { if (!calm() && stage.animate) stage.animate([{transform:"none"}, {transform:"translateX(14px)"}, {transform:"none"}], {duration:240, easing:"ease-out"}); };
  const step = (dir, auto) => { const i = S.i + dir; if (i < 0 || i > LAST) return auto ? null : nudge(); draw(i, dir); if (!auto) AR.snd("tick"); };
  const close = () => { let own = false; try { own = document.referrer && new URL(document.referrer).origin === location.origin && !/\/how\b/.test(document.referrer) && history.length > 1; } catch (_) {} if (own) history.back(); else location.href = window.EXILE.home || "/"; };

  /* fingers: a tap goes on (left third: back), holding stops everything, down or up closes, sideways turns the card */
  let P = null; const free = t => !(t && t.closest && t.closest("a,button,dialog")), move = y => { stage.style.transition = P ? "none" : ""; stage.style.transform = y ? "translate3d(0," + y + "px,0) scale(" + (1 - Math.min(.14, y / 1400)).toFixed(3) + ")" : ""; };
  stage.addEventListener("pointerdown", e => { if (!e.isPrimary || e.button || !free(e.target)) return; P = {x:e.clientX, y:e.clientY, t:performance.now(), id:e.pointerId}; stage.classList.add("is-held"); P.hush = setTimeout(() => stage.classList.add("is-hush"), 260); try { stage.setPointerCapture(e.pointerId); } catch (_) {} });
  stage.addEventListener("pointermove", e => { if (!P || e.pointerId !== P.id || calm() || e.pointerType === "mouse") return; const x = Math.abs(e.clientX - P.x), y = e.clientY - P.y; if (!P.on && y > 12 && y > x) P.on = true; if (P.on) move(Math.max(0, y)); });
  const up = (e, gone) => { if (!P || e.pointerId !== P.id) return; const x = e.clientX - P.x, y = e.clientY - P.y, ms = performance.now() - P.t; clearTimeout(P.hush); P = null; stage.classList.remove("is-hush"); hold(false); if (!gone && y > 90 && y > Math.abs(x) * 1.3) return close(); move(0); if (gone) return;
    if (Math.abs(x) > (ms < 260 ? 30 : 56) && Math.abs(x) > Math.abs(y) * 1.3) return step(x < 0 ? 1 : -1); if (ms < 380 && Math.hypot(x, y) < 14){ const r = stage.getBoundingClientRect(); step(e.clientX - r.left < r.width * .32 ? -1 : 1); } };
  stage.addEventListener("pointerup", e => up(e)); stage.addEventListener("pointercancel", e => up(e, true)); stage.addEventListener("contextmenu", e => { if (free(e.target)) e.preventDefault(); });
  addEventListener("keydown", e => { if (AR.open() || e.metaKey || e.ctrlKey || e.altKey) return; const on = e.target.closest && e.target.closest("a,button"); if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1); else if (e.key === "Escape") close(); else if (e.key === " " && !on && S.i < LAST && !calm()) pause(!S.off); else return; e.preventDefault(); });
  stage.addEventListener("animationstart", e => { const s = e.target.dataset && e.target.dataset.snd; if (s && !e.pseudoElement) AR.snd(s, {vol:.7}); });      /* a thing makes its sound when it starts to move, so a held picture is silent too */
  const away = () => stage.classList.toggle("is-away", document.hidden); document.addEventListener("visibilitychange", away); away();
  $("hw-prev").append(ico("back")); $("hw-next").append(ico("next")); if (!code) setTimeout(PROPS, 700); $("hw-close").append(ico("x")); $("hw-prev").addEventListener("click", () => step(-1)); $("hw-next").addEventListener("click", () => step(1)); $("hw-close").addEventListener("click", close);
  pauseB.addEventListener("click", () => { if (S.i === LAST || calm()) draw(0, -1); else pause(!S.off); });
  addEventListener("pageshow", e => { if (e.persisted) draw(S.i, 0); }); AR.CALM.addEventListener("change", () => draw(S.i, 0));
  /* art2.js (hoop, balls) and the loud letters first, then the story starts: the first second is the best one. Nobody waits longer than that */
  if (calm()) document.querySelector(".hw-name span").textContent = "tap to go on";
  icon(); try { ART.hoop(); } catch (_) {} const go = () => { if (!S.on){ S.on = true; draw(0, 0); } }; Promise.all([document.fonts ? document.fonts.ready : 0, new Promise(r => setTimeout(r, 60))]).then(go); setTimeout(go, 900);
})();
