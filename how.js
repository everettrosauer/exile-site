/* Exile in 20 seconds: the link somebody drops into a group chat. Six cards that play like a story, for a friend who knows nothing about the game.
   Everything that moves is CSS (how.css, transform and opacity only), so holding a finger down stops the whole picture at once. This file draws the six
   scenes, turns the cards and hears the fingers. Jake is the one who gets exiled: he says "I know ball" on card 1 and still says it on the island.
   The rules on the cards are the knockout's: pick 3, fewest hits goes, about 3 in 10 a round, Penny picks once for whoever forgot, the best one in exile comes back, one winner.
     /how?code=CODE        an invitation: the big button opens that group
     /how?code=CODE&from=Maya    and the last card says whose group is waiting */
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
  const LOOK = {Maya:["Maya"], Theo:["k9"], Priya:["Priya"], Dre:["b7"], Nico:["c3"]}, guy = (who, mood, hat) => { const n = h("span", "gy", STK.guy(mood || "happy", (LOOK[who] || ["Jake"])[0], hat)); return n; };
  const two = (who, a, b, d) => { const n = h("span", "gy gy2", h("i", "gy__a", guy(who, a)), h("i", "gy__b", guy(who, b))); return vars(n, {d:d + "s"}); };      /* one face, then another one */
  const says = (t, d, cls) => { const n = vars(h("span", "say" + (cls ? " " + cls : ""), t), {d:d + "s"}); n.dataset.snd = "pop"; return n; };
  const shirt = (t, n, lg, cls) => AR.dye(h("span", "sh" + (cls ? " " + cls : ""), ART.jersey(t, n, lg)), t, lg);
  const MEN = {curry:["GS", "30", "nba"], pat:["KC", "15", "nfl"], jj:["MIN", "18", "nfl"]};
  const chip = (m, over) => h("span", "chip", shirt(...MEN[m]), h("i", "chip__s", ico(over ? "up" : "down")));
  const roll = (a, b, d) => { const n = vars(h("span", "roll", h("i", null, h("b", null, a), h("b", null, b))), {d:d + "s"}); return n; };
  const THUMB = '<path d="M40 214V78C40 38 52 14 74 14s34 24 34 64v28c14 0 24 10 24 28v80z" fill="none" stroke="#EAF0FF" stroke-width="22" stroke-linejoin="round"/><path d="M40 214V78C40 38 52 14 74 14s34 24 34 64v28c14 0 24 10 24 28v80z" fill="#fff" stroke="#0A1440" stroke-width="8" stroke-linejoin="round"/><path d="M96 40c5 10 8 22 8 38v30c14 0 24 10 24 28v74h-22v-60c0-20-10-30-10-52z" fill="#C3D0FF"/><path d="M55 58c0-19 7-30 19-30s19 11 19 30c0 8-5 12-19 12s-19-4-19-12z" fill="#8EA4FF" stroke="#0A1440" stroke-width="5"/><path d="M62 52c1-9 5-15 11-16" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>';
  const DUCK_BACK = '<path d="M26 112C4 100 0 80 6 70c14 10 26 12 40 14z" fill="#F5A81C" stroke="#0A1440" stroke-width="7" stroke-linejoin="round"/><ellipse cx="112" cy="106" rx="92" ry="30" fill="#F5A81C" stroke="#0A1440" stroke-width="7"/><ellipse cx="112" cy="104" rx="64" ry="15" fill="#0A1440"/>';
  const DUCK_FRONT = '<path d="M20 106c0 40 42 60 92 60s92-20 92-60c-14 18-50 25-92 25s-78-7-92-25z" fill="#FFD25E" stroke="#0A1440" stroke-width="7" stroke-linejoin="round"/><path d="M38 134c18 12 44 17 72 17" stroke="#FFF1B8" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M170 134c-6-22 4-34 6-50-8-6-12-16-12-27 0-20 15-34 34-34s34 14 34 33c0 18-10 28-16 40-4 9 0 22-12 34-10 9-28 12-34 4z" fill="#FFD25E" stroke="#0A1440" stroke-width="7" stroke-linejoin="round"/><path d="M226 52c14-4 28-1 32 6 3 6-4 15-14 17-9 2-18-1-22-7z" fill="#F0642C" stroke="#0A1440" stroke-width="6" stroke-linejoin="round"/><circle cx="208" cy="48" r="7.500" fill="#0A1440"/><circle cx="210.500" cy="45.500" r="2.600" fill="#fff"/><path d="M178 44c3-8 9-12 17-12" stroke="#FFF1B8" stroke-width="6" stroke-linecap="round" fill="none"/>';
  const WAVE = (c, o) => { let d = "M0 14"; for (let i = 0; i < 10; i++) d += "q10-12 20 0t20 0"; return svg("0 0 400 60", '<path d="' + d + 'V60H0z" fill="' + c + '"/>' + (o ? '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="2.500" opacity="' + o + '"/>' : "")); };

  /* ---------- how things move: the keyframes, next to the scenes they are for (how.css says who uses which). o is opacity, t transform, e the timing, 1u a hundredth of the scene.
     Whatever a line leaves out is the resting style. ---------- */
  const MOVES = {
    pop:"from{o:0;t:scale(.3)}",
    rise:"from{o:0;t:translateY(34u)}",
    off:"from{o:1}",
    bye:"0%{o:0;t:scale(.3)}14%{o:1;t:scale(1.06)}22%,82%{o:1;t:none}100%{o:0;t:scale(.8)}",
    press:"0%{o:0}30%{o:1;t:translateY(1.1u) scale(.96)}",
    thumb:"0%{o:0;t:translate(26u,60u) rotate(-14deg)}10%{o:1}32%{o:1;t:rotate(-14deg)}40%{t:translateY(1.6u) rotate(-14deg) scale(.93)}54%{o:1;t:rotate(-14deg)}100%{o:1;t:translate(34u,76u) rotate(-8deg)}",
    fly:"0%{o:0;t:translate(-14u,-46u) scale(1.7) rotate(-12deg)}20%{o:1}",
    drop:"from{o:0;t:translateY(-22u) scale(1.5)}",
    roll:"from{t:none}",
    show:"from{o:0}",
    die:"0%{t:none}20%{t:translateX(-2.6u) rotate(-3deg)}45%{t:translateX(2.4u) rotate(3deg)}70%{t:translateX(-1.4u) rotate(1deg)}",
    ax1:"0%{o:0;t:translateX(84u)}6%{o:1}78%{o:1;t:translateX(19.6u)}94%{o:1}100%{o:0;t:translateX(19.6u)}",
    ay1:"0%{t:translateY(92u);e:cubic-bezier(.2,.7,.4,1)}48%{t:translateY(-24u) rotate(-200deg);e:cubic-bezier(.6,0,.8,.5)}100%{t:translateY(32u) rotate(-340deg)}",
    ax2:"0%{o:0;t:translateX(-18u)}6%{o:1}92%{o:1}100%{o:0;t:translateX(67u)}",
    ay2:"0%{t:translateY(78u) rotate(-40deg);e:cubic-bezier(.2,.7,.4,1)}50%{t:translateY(-14u) rotate(0);e:cubic-bezier(.6,0,.8,.5)}100%{t:translateY(50u) rotate(50deg)}",
    yell:"0%{o:0;t:scale(.4)}16%{o:1;t:scale(1.14)}28%,80%{o:1;t:none}100%{o:0;t:translateY(-5u)}",
    col:"from{t:translateY(80u)}",
    lava:"from{t:translateY(70u)}",
    fall:"0%{o:1;t:none;e:cubic-bezier(.2,.7,.5,1)}36%{o:1;t:translate(-3u,-24u) rotate(-50deg);e:cubic-bezier(.5,0,.9,.6)}99%{o:1}100%{o:0;t:translate(1u,50u) rotate(210deg)}",
    splash:"0%{o:0}10%{o:1;t:none}100%{o:0;t:translate(calc((var(--k) - 2)*8u),-22u) scale(.5)}",
    stamp:"from{o:0;t:scale(2.8) rotate(9deg)}",
    peek:"0%{o:0;t:translateY(20u)}2%{o:1;t:translateY(20u)}",
    quake:"25%{t:translate(-6px,6px)}60%{t:translate(5px,-4px)}",
    sea:"to{t:translateX(22u)}",
    bob:"from{t:translateY(-.8u)}to{t:translateY(.8u)}",
    leave:"from{o:1}to{o:0;t:translateY(-5u)}",
    tick:"0%{o:0;t:scale(.2)}14%{o:1;t:scale(1.25)}22%,82%{o:1;t:none}100%{o:0;t:translateY(-6u)}",
    duck:"0%{o:0;t:translate(-6u,-26u) scale(.28)}10%{o:1}",
    rock:"from{t:rotate(-4deg)}to{t:rotate(4deg)}",
    beam:"from{t:rotate(-13deg)}to{t:rotate(13deg)}",
    crown:"0%{o:0;t:translateY(-60u) rotate(-40deg);e:cubic-bezier(.5,0,.9,.6)}20%{o:1}56%{o:1;t:translateY(2u) rotate(0)}76%{t:translateY(-6u) rotate(5deg)}",
    side:"from{o:0;t:translateX(calc(var(--dir)*-26u))}",
    bow:"from{t:none}",
    conf:"0%,90%{o:1}100%{o:0;t:translate(var(--dx),230u) rotate(var(--r))}",
    you:"to{t:scale(1.07)}"
  };
  document.head.append(Object.assign(document.createElement("style"), {textContent:Object.entries(MOVES).map(([k, v]) => "@keyframes hw-" + k + "{" + v.replace(/([{;])o:/g, "$1opacity:").replace(/([{;])t:/g, "$1transform:").replace(/([{;])e:/g, "$1animation-timing-function:").replace(/(\d)u\b/g, "$1cqh") + "}").join("")}));

  /* the white button at the end. While the story runs it asks what is open: on a day without a board nobody is promised picks. Then it is the seat at the friend's table, or a finished week to try */
  const doors = []; let shut = false; const door = a => { a.textContent = !shut ? "Make my picks" : code ? "Take my seat" : "Try it, 60 seconds"; a.href = shut && !code ? "/rewind?go=1" : "/knockout" + (code ? "?code=" + code : ""); if (!doors.includes(a)) doors.push(a); return a; };
  EX.call("knockout", {action:"lines"}, true).then(r => { shut = !(r.boards || []).some(b => b.status === "open" && b.knockout !== false && (b.lines || []).filter(l => !AR.shut_(l)).length > 2); doors.forEach(door); }).catch(() => {});
  /* ---------- the six cards. ms: how long, bg: its ground, say: read out loud, cap: the small line, art: the scene ---------- */
  const friends = () => ["Maya", "Theo", "Priya", OUT].map((n, i) => p(h("span", "fr", guy(n, ["happy", "hope", "happy", "smug"][i]), h("b", null, n), h("span", "pips", ...[0, 1, 2].map(k => vars(h("i"), {d:(i === 3 ? 1.45 + k * .42 : .7 + i * .22 + k * .3).toFixed(2) + "s"})))), 2 + i * 24.500, 0, 22, "pop", .08 + i * .09, i ? "" : "pop"));
  const DOTS = "radial-gradient(circle,rgba(255,255,255,.17) 0 1.3px,transparent 1.7px) 0 0/9px 9px,";
  const cards = [
    {ms:3900, title:["Your friends.", "3 picks each."], cap:["More than 4.5 threes? Tap ", h("b", null, "over"), "."], say:"Your friends. Three picks each. Over or under, on real players.",
      art:() => { const lc = AR.dye(h("div", "lc", h("div", "lc__top", h("span", "lc__a", ART.jersey("GS", "30", "nba")), h("span", "lc__in", h("small", null, "Stephen"), AR.big("", "Curry"), h("span", "lc__n", h("b", null, "4.5"), "threes tonight"))), h("div", "lc__go", h("span", "ob", "Over", ico("up"), vars(h("i", "ob__on", "Over", ico("up")), {d:"1.12s"})), h("span", "ob", "Under", ico("down")))), "GS", "nba");
        const tray = h("div", "tray", h("span", "tray__g", two(OUT, "hope", "smug", 2.3)), ...[chip("curry", true), chip("pat", false), chip("jj", true)].map((c, i) => h("span", "slot", (() => { c.classList.add(i ? "is-drop" : "is-fly"); c.dataset.snd = i ? "tap" : "fly"; return vars(c, {d:[1.22, 1.85, 2.2][i] + "s"}); })())));
        return [...friends(), p(lc, 3, 36, 94, "rise", .32), p(tray, 3, 88, 94, "rise", .5), p(svg("0 0 146 210", THUMB), 21, 73, 25, "thumb", .72, ""), p(says("I know ball.", 2.6), 3, 76, 60)]; }},
    {ms:4000, bg:"repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 11vmin,transparent 11vmin 22vmin),radial-gradient(100% 60% at 50% 42%,#2FA36B 0,#13734A 46%,#0A4A38 76%,#06302C)", title:["Real games", "decide."], cap:["NFL and NBA, live."], say:"Real games decide. One pick hits, another one dies.",
      art:() => { const tile = (m, name, side, line, stat, a, b, d, hit) => { const t = vars(AR.dye(h("div", "tl " + (hit ? "is-hit" : "is-miss"), h("i", "tl__on"), shirt(...MEN[m]), AR.big("tl__n", name), h("span", "tl__p", side, " " + line, ico(side === "Over" ? "up" : "down")), roll(a, b, d), h("span", "tl__s", stat), h("span", "tl__r", ico(hit ? "check" : "x"), hit ? "Hit" : "Miss")), MEN[m][0], MEN[m][2]), {d:d + "s"}); return t; };
        const l = tile("curry", "Curry", "Over", "4.5", "threes", "4", "5", 1.25, true), r = tile("pat", "Mahomes", "Under", "1.5", "TD passes", "1", "2", 2.6, false); l.querySelector(".tl__r").dataset.snd = "win"; r.querySelector(".tl__r").dataset.snd = "lose";
        return [p(ART.hoop(), 6, -3, 40, "pop", .05), p(l, 2, 31, 46, "rise", .1), p(r, 52, 31, 46, "rise", .2), h("div", "arc arc--1", h("i", null, ART.ball("nba"))), h("div", "arc arc--2", h("i", null, ART.ball("nfl"))), p(h("b", "yell", "Swish!"), 40, 5, 40, "yell", 1.2), p(h("b", "yell is-r", "Touchdown!"), 44, 14, 54, "yell", 2.5), p(two(OUT, "smug", "panic", 2.7), 38, 94, 24, "pop", .4)]; }},
    {ms:3900, bg:"radial-gradient(120% 60% at 50% 104%,#E5391F,rgba(180,30,20,0) 80%),radial-gradient(90% 50% at 50% 30%,#3247D8,#17238F 60%,#0A1246)", title:["Worst picks", "*go home."], cap:["Fewest hits? You're out."], say:"The worst picks go home. " + OUT + " got exiled.",
      art:() => { const col = (n, x, H, hits, mood, i) => [vars(p(h("div", "col", h("b", null, String(hits)), h("small", null, hits === 1 ? "hit" : "hits")), x, 112 - H, 22, "col", .05 + i * .07), {H}), n === OUT ? null : p(guy(n, mood), x, 112 - H - 21.500, 22, "pop", .25 + i * .07)];
        const f = p(h("span", "fall__s", two(OUT, "hope", "panic", 1.05)), 76, 112 - 22 - 21.500, 22, "fall", 1.75, "fly");
        return [...col("Theo", 2, 47, 1, "hope", 0), ...col("Maya", 26.600, 65, 3, "happy", 1), ...col("Priya", 51.300, 56, 2, "smug", 2), ...col(OUT, 76, 22, 0, "", 3), p(says("Wait.", 1.15, "is-r is-bye"), 60, 56, 38), f, p(guy(OUT, "panic"), 76, 65, 22, "peek", 2.85), p(says("Blub.", 3.05, "is-r"), 60, 52, 38), h("div", "lava", h("i", "lava__l"), h("i", "lava__g")), p(h("i", "splash", ...[0, 1, 2, 3, 4].map(k => vars(h("i"), {k, d:(2.3 + k * .02) + "s"}))), 76, 73, 22), p(STK.stamp("Exiled"), 11, -7, 78, "stamp", 2.55, "stamp")]; }},
    {ms:4400, bg:"linear-gradient(#3A2BB4 0,#7A38BE 24%,#E0588A 44%,#FF9A62 56%,#FFC46E 64%)", title:[OUT + " is", "not gone."], cap:["In exile you keep picking. The best one gets back in."], say:OUT + " is not gone. In exile you keep picking, and the best one gets back in.",
      art:() => { const duck = h("div", "duck", svg("0 0 262 170", DUCK_BACK), h("span", "duck__g", guy(OUT, "happy")), svg("0 0 262 170", DUCK_FRONT), h("span", "duck__f", "Back in!"));
        return [h("i", "sun"), h("div", "sea sea--1", WAVE("#2B6FD6", .35)), p(STK.island(["b7"], 3), 1, 17, 82, "bob", 0), p(h("span", "isl", two(OUT, "sad", "smug", 1.1)), 42, 38, 20, "leave", 2.25), ...[0, 1, 2].map(k => p(h("span", "tick", ico("check")), 36 + k * 11, 24, 9.500, "tick", 1.15 + k * .24, "coin")), p(says("I still know ball.", .45, "is-m is-bye2"), 23, 4, 76), h("div", "sea sea--2", WAVE("#1C50BE", .4)), p(duck, 24, 69, 64, "duck", 2.4, "fly"), h("div", "sea sea--3", WAVE("#123A9E", .45))]; }},
    {ms:3700, bg:DOTS + "radial-gradient(90% 56% at 50% 48%,#FFC23F 0,#E98A12 36%,#8C3F18 70%,#3A1540)", title:["Last one left", "_wins."], cap:["About four weeks of football, or one of NBA."], say:"The last one left wins. About four weeks in the NFL, one week in the NBA.",
      art:() => { const bow = (n, x, y, w, dir, d) => vars(p(guy(n, "happy"), x, y, w, "bow", d), {dir});
        return [h("i", "beam"), h("i", "beam beam--2"), bow("Priya", 0, 54, 25, 1, .95), bow("Dre", 75, 52, 25, -1, 1.05), p(h("div", "pod", h("b", null, "1"), h("small", null, "Maya")), 30, 74, 40, "col", .05), p(guy("Maya", "happy", "none"), 23, 23, 54, "rise", .2), p(STK.crown(), 30.500, 4, 39, "crown", .75, "win"), bow("Theo", 5, 82, 26, 1, 1.15), p(guy(OUT, "smug"), 70, 84, 27, "pop", .4), p(says("Rigged.", 2.1, "is-r2"), 60, 72, 40), h("div", "conf", ...Array.from({length:34}, (_, i) => vars(h("i"), {c:["#fff", "#3C57F3", "#FFE28A", "#45E7A2", "#8EA4FF"][i % 5], cx:(i * 37 % 100) + "%", dx:((i * 53 % 40) - 20) + "vmin", r:(i * 97 % 720 - 360) + "deg", d:(1 + i * 71 % 90 / 100).toFixed(2) + "s", t:(1.7 + i * 31 % 13 / 10).toFixed(1) + "s"})))]; }},
    {ms:0, title:["Free.", "No money.", "No download."], cap:null, say:"Free. No money. No download. Make my picks.",
      art:() => { const l = ["Maya", "Theo", "Priya", OUT].map((n, i) => p(guy(n, ["happy", "hope", "happy", "smug"][i]), [1, 17, 57, 73][i], [16, -7, -7, 16][i], 26, "pop", .15 + i * .08)); return [h("i", "beam"), h("i", "beam beam--2"), l[1], l[2], l[0], l[3], p(h("span", "you", h("i"), h("b", null, "You?")), 32, 8, 36, "you", .55, "pop")]; },
      foot:() => { const who = WHO, go = door(h("a", "btn is-go btn--loud")), look = h("a", "hw-look", "Look around first"), u = new URL("https://www.joinexile.com/how"); look.href = window.EXILE.home || "/"; if (code) u.searchParams.set("code", code); if (code && from) u.searchParams.set("from", from);
        return h("div", "hw-cta", who ? h("p", "hw-who", guy("Maya", "happy"), h("span", null, who)) : null, go, AR.shareBtn("Send it to the group", "btn btn--ghost", {url:u.href, text:code ? "20 seconds and you get it. We need one more to exile." : "This is Exile in 20 seconds. Who in here goes home first?"}), h("p", "hw-fine", look, h("span", null, "18 and up."))); }},
  ];

  /* ---------- the player ---------- */
  const stage = $("hw-stage"), face = $("hw-face"), bars = $("hw-bars"), voice = $("hw-say"), pauseB = $("hw-pause"), LAST = cards.length - 1, S = {i:0, off:false};
  const PLAY = '<path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/>', STOP = '<path d="M8.500 6v12M15.500 6v12" stroke-width="3"/>', AGAIN = '<path d="M5 12a7 7 0 1 0 2.300-5.200M7.500 3v4.200h4.200" stroke-width="2.600"/>';
  const hold = on => stage.classList.toggle("is-held", on || S.off), icon = () => { const end = S.i === LAST || calm(); pauseB.replaceChildren(svg("0 0 24 24", end ? AGAIN : S.off ? PLAY : STOP, "ico")); pauseB.setAttribute("aria-label", end ? "Play again" : S.off ? "Play" : "Pause"); }, pause = on => { S.off = on; icon(); hold(false); };
  const head = l => h("h1", "c__h", ...l.map(t => { const m = {"*":"is-red", "_":"is-gold"}[t[0]]; return [AR.big(m || "", m ? t.slice(1) : t), " "]; }).flat());
  const make = (c, i) => { const sc = h("div", "sc", ...c.art()); sc.setAttribute("aria-hidden", "true"); return h("section", "c c--" + (i + 1), Object.assign(h("i", "c__bg"), c.bg ? {style:"background:" + c.bg} : {}), h("div", "c__t", head(c.title)), h("div", "c__a", sc), h("div", "c__b", c.foot ? c.foot() : h("p", "c__cap", ...c.cap.map(k => k.cloneNode ? k.cloneNode(true) : k)))); };
  const draw = (i, dir) => {
    const c = cards[i], old = [...face.children], n = S.next && S.next.i === i ? S.next.n : make(c, i); S.i = i; S.next = null; clearTimeout(S.wait); if (i < LAST) S.wait = setTimeout(() => { S.next = {i:i + 1, n:make(cards[i + 1], i + 1)}; }, 1700);      /* the next card is drawn while this one plays, so the turn itself is quick */
    stage.dataset.i = document.documentElement.dataset.hw = i + 1;
    if (calm() || !dir) face.replaceChildren(n); else { n.classList.add(dir > 0 ? "is-in" : "is-back"); face.append(n); old.forEach(x => { x.classList.add("is-out"); setTimeout(() => x.remove(), 280); }); }
    stage.classList.toggle("is-calm", calm()); const still = calm() || !c.ms; bars.replaceChildren(...cards.map((_, x) => { const f = h("span"), b = h("i", x < i || x === i && still ? "is-done" : x === i ? "is-now" : "", f); if (x === i && !still){ vars(b, {t:c.ms + "ms"}); f.addEventListener("animationend", () => step(1, true)); } return b; }));
    if (dir) voice.textContent = c.say; mark(); $("hw-next").disabled = i === LAST; $("hw-prev").disabled = i === 0; pause(false);
  };
  /* the two sides of a wide window: the six cards as a list, and a door for whoever has seen enough. A phone never makes them */
  const LAP = matchMedia("(min-width:1180px) and (min-height:600px)"), LIST = [["3 picks each", "You and your friends"], ["Real games decide", "NFL and NBA, live"], ["Worst picks go home", "About 3 in 10, every round"], [OUT + " is not gone", "The best one gets back in"], ["Last one left wins", "NFL: about four weeks"], ["Your turn", "Free, no download"]];
  const mark = () => document.querySelectorAll(".hw-it").forEach((b, x) => { if (x === S.i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
  const sides = () => { if (!LAP.matches || S.side) return; S.side = true; const l = h("nav", "hw-side hw-side--l", h("p", "hw-side__h", "How it works"), h("ol", "", ...LIST.map(([a, b], i) => { const x = btn("", "hw-it", () => { if (i !== S.i) draw(i, i > S.i ? 1 : -1); AR.snd("tick"); }); const n = h("i", "", String(i + 1)); n.setAttribute("aria-hidden", "true"); x.append(n, h("span", null, h("b", null, a), " ", h("small", null, b))); return h("li", null, x); }))), go = door(h("a", "btn is-go btn--loud")); l.setAttribute("aria-label", "All six cards");
    const r = h("aside", "hw-side hw-side--r", h("div", "hw-3", guy("Theo", "hope"), guy("Maya", "happy"), guy("Priya", "smug")), h("p", "hw-side__b", WHO || "Seen enough?"), go, h("small", "", "Free. No money. No download.")); r.setAttribute("aria-label", "Start"); $("main").append(l, r); mark(); };
  LAP.addEventListener("change", sides);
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
  $("hw-prev").append(ico("back")); $("hw-next").append(ico("next")); $("hw-close").append(ico("x")); $("hw-prev").addEventListener("click", () => step(-1)); $("hw-next").addEventListener("click", () => step(1)); $("hw-close").addEventListener("click", close);
  pauseB.addEventListener("click", () => { if (S.i === LAST || calm()) draw(0, -1); else pause(!S.off); });
  addEventListener("pageshow", e => { if (e.persisted) draw(S.i, 0); }); AR.CALM.addEventListener("change", () => draw(S.i, 0));
  /* art2.js (hoop, balls) and the loud letters first, then the story starts: the first second is the best one. Nobody waits longer than that */
  if (calm()) document.querySelector(".hw-name span").textContent = "tap to go on";
  icon(); sides(); try { ART.hoop(); } catch (_) {} const go = () => { if (!S.on){ S.on = true; draw(0, 0); } }; Promise.all([document.fonts ? document.fonts.ready : 0, new Promise(r => setTimeout(r, 60))]).then(go); setTimeout(go, 900);
})();
