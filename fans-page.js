/* Which fan are you? (/fans). 62 outfits on a wall, tap one: my own guy wears it, one line says why it looks like that, one link asks the chat.
     The drawings  come from fans.js (FANS), the same ones that stand in front of every game
     WHY           [what he is, why he looks like that]. A year or a city in it means it is true and looked up, the rest is only a joke
     The link      /fans#t=nfl.GB&n=Maya opens with her outfit next to a question mark. What is behind the # is never sent to us. ?t=GB&league=nfl opens on that team
     Kept here     "fan" {nfl, nba}: my team in each league (fans.js puts me into its crowd, /me can change it). "fans_quiz" {d, got}: the ten of today */
(function(){
  "use strict";
  if (!window.EX || !window.AR || !window.FANS || !document.getElementById("fp")) return;
  const {$, el} = EX, {h, btn, store} = AR, calm = () => AR.CALM.matches, snd = k => { try { AR.snd(k); } catch (_) {} };
  const WHY = {
    nfl:{ARI:["The cactus", "In October the steering wheel is still hot. That is what the mitts are for."],
      ATL:["The peach", "Georgia on his head. The rubber chicken is because the store was out of falcons."],
      BAL:["The crab", "In Baltimore you get a mallet with your dinner. He never gave his back."],
      BUF:["The folding table", "Other people put chips on a table. In Buffalo they jump through it and wear what is left."],
      CAR:["The drummer", "Before every home game in Charlotte somebody hits a giant drum. He practices at home. His neighbors moved."],
      CHI:["The hot dog", "Mustard, onions, a pickle. Ask him for ketchup and he walks you to the door."],
      CIN:["The tiger", "He painted the stripes on for one game. They were still there at his wedding."],
      CLE:["The dog", "The loudest seats in Cleveland bark. He takes that very seriously. The bowl is for nachos."],
      DAL:["The big hat", "They have played on Thanksgiving almost every year since 1966. He never put the turkey leg down."],
      DEN:["The barrel", "A guy in Denver wore a barrel to the games for 30 years because of a bet. Also in the snow."],
      DET:["The lion with a job", "Hard hat, lunch box, and a mane he only combs after a win."],
      GB:["The wedge of cheese", "Since 1987, when a guy in Milwaukee cut up his mother's couch. The shovel is real too: the stadium pays fans to clear the snow."],
      HOU:["The oil well", "He struck oil in his driveway. It was the neighbor's truck."],
      IND:["The jockey", "The horse is a broom with ears. Do not tell him. They have won races together."],
      JAX:["The pool guy", "In 2014 they put swimming pools into the stands in Jacksonville. He went in and never came out."],
      KC:["The grill", "He has been slow cooking since Tuesday. Do not lift the lid. Do not ask when it is done."],
      LV:["The spikes", "He looks like the end of the world. He also holds the door for everybody."],
      LAC:["The plug", "2 percent since the first quarter. Never stand between him and a wall."],
      LAR:["The horns", "The shades are for the cameras. The horns are for the guy behind him, who has not seen a play all year."],
      MIA:["The beach ball", "It is 80 degrees in December and he is holding a fish. He is doing better than you."],
      MIN:["The longship", "Everybody else had a helmet with horns. So he came as the whole boat."],
      NE:["The lobster man", "Straight from the boat to his seat. You cannot clap with claws. He keeps trying."],
      NO:["The parade", "In New Orleans even the walk to the car has a band. He is the band."],
      NYG:["The skyscraper", "Nobody behind him sees a thing. And yes, New York plays in New Jersey. He does not want to talk about it."],
      NYJ:["The delayed flight", "Their last Super Bowl was in January 1969. His bag has been packed for the next one ever since."],
      PHI:["The pole climber", "In 2018 the police put grease on the light poles so nobody could climb them. Everybody climbed them."],
      PIT:["The welder", "One yellow towel for games, one for weddings, one for the beach. The mask is for all three."],
      SF:["The bridge", "The fog comes with him. He has been looking for gold since 1849 and for a parking spot since noon."],
      SEA:["The coffee", "Five coffees, no sleep, one flying salmon. Now you know why it is so loud in there."],
      TB:["The treasure chest", "There is a whole pirate ship inside the stadium in Tampa. He tried to park next to it."],
      TEN:["The big hair", "The higher the hair, the closer to the playoffs. He also sings. Nobody asked."],
      WSH:["The pig in pearls", "For 30 years a bunch of guys in Washington went to the games in dresses and pig noses. He got the handbag."]},
    nba:{ATL:["The nest", "Two eggs, very high up. Please do not make him jump."],
      BOS:["The teapot", "In 1773 they threw all the tea into the harbor. He saved one pot."],
      BKN:["The butterfly guy", "Somebody told him it was about nets. Nobody has the heart to explain it."],
      CHA:["The beekeeper", "He came for the honey. The hornets came for him."],
      CHI:["The red cape", "One red cape in a building full of Bulls. He did not think this through."],
      CLE:["The plunger", "All for one and one for all. They took his sword at the door, so he brought this."],
      DAL:["The boot", "Everybody there wears the hat. He had one boot left and a bowl of cheese dip."],
      DEN:["The nuggets", "Not the gold kind. He says the sauce is for sharing. It is not."],
      DET:["The engine", "Two pistons and no brakes. He makes the noise himself."],
      GS:["The pan", "Somebody in that gym cooks every night. He came with his own spoon."],
      HOU:["The rocket", "He counts down every free throw out loud. Three, two, one. The whole row hates it."],
      IND:["The racer", "He only turns left. It takes him an hour to find his seat."],
      LAC:["The haircut", "He bought clippers. That does not make him a barber."],
      LAL:["The palm tree", "The lakes in the name are in Minnesota. He has seen the beach now. He is not going back."],
      MEM:["The banana", "Big hair, gold glasses, peanut butter on everything. Thank you very much."],
      MIA:["The fever", "It is called the Heat. He took that as a diagnosis."],
      MIL:["The coat rack", "Antlers, but useful. The whole row hangs its jackets on him."],
      MIN:["The howler", "He brings his own moon, so he can howl indoors."],
      NO:["The powdered sugar", "He sneezed into a beignet in the first quarter. It is still coming down."],
      NY:["The pigeon", "The pigeon was there first. He just put the cap under it. They split the pizza."],
      OKC:["The storm", "He has his own cloud and his own thunder. Nobody takes him to the movies."],
      ORL:["The magician", "The rabbit sees more of the game than you do."],
      PHI:["The cracked bell", "In Philadelphia somebody rings a big bell before the game. This one got hit a little too hard."],
      PHX:["The ice cream", "It was a full scoop when he left the car."],
      POR:["The tent", "Other people take an umbrella when it rains. He moved in."],
      SAC:["The beam", "When they win, a purple beam goes up into the sky over Sacramento. The cowbell never stops."],
      SA:["The confetti egg", "In San Antonio they crack eggs full of confetti on your head. It means they like you. They like him a lot."],
      TOR:["The parka", "In Toronto thousands watch the playoffs outside, on the square. He never found the way back in."],
      UTAH:["The ski jazz", "The Jazz came from New Orleans in 1979. He kept the saxophone and bought ski goggles."],
      WSH:["The wizard", "The ball says they win tonight. The ball said that yesterday too."]}
  };
  /* two that should not sit next to each other */
  const FEUD = "nfl.GB-nfl.CHI nfl.DAL-nfl.PHI nfl.DAL-nfl.WSH nfl.NYG-nfl.PHI nfl.KC-nfl.LV nfl.BAL-nfl.PIT nfl.CLE-nfl.PIT nfl.BUF-nfl.MIA nfl.NYJ-nfl.NE nfl.SF-nfl.SEA nfl.SF-nfl.LAR nfl.GB-nfl.MIN nfl.CIN-nfl.CLE nfl.ATL-nfl.NO nfl.DEN-nfl.KC nba.BOS-nba.LAL nba.BOS-nba.NY nba.BOS-nba.PHI nba.LAL-nba.LAC nba.CHI-nba.DET nba.CLE-nba.GS nba.DAL-nba.HOU nba.DAL-nba.SA nba.NY-nba.MIA nba.NY-nba.BKN".split(" ");
  const has = (lg, t) => !!(WHY[lg] && Array.isArray(WHY[lg][t])), id = x => x.lg + "." + x.t, low = s => s.replace(/^The /, "the "), nick = x => ART.team(x.t, x.lg).nick, city = x => ART.team(x.t, x.lg).city, name = x => WHY[x.lg][x.t][0], other = lg => lg === "nba" ? "nfl" : "nba", all = lg => FANS.all[lg].filter(t => has(lg, t)).sort((a, b) => ART.team(a, lg).nick < ART.team(b, lg).nick ? -1 : 1), pick = l => l[Math.floor(Math.random() * l.length)];
  const clean = n => AR.first(String(n || "").replace(/[^\p{L}\p{M}\p{N} .'-]/gu, "").trim()).slice(0, 14);

  /* ---------- who is here: me, and maybe a friend who sent a link ---------- */
  const read = () => { const p = new URLSearchParams(location.hash.slice(1)), [lg, t] = String(p.get("t") || "").split("."); return has(lg, t) ? {lg, t, n:clean(p.get("n"))} : null; };
  let friend = read(), LG = friend ? friend.lg : AR.league(), me = null, spin = 0, big = null, quiz = null;
  const q = {lg:EX.q.get("league") === "nba" ? "nba" : "nfl", t:String(EX.q.get("t") || "").toUpperCase()}; if (!friend && has(q.lg, q.t)){ me = q; LG = q.lg; }
  const skin = () => FANS.mine(), chosen = () => { const f = store.get("fan"); return f && typeof f === "object" ? f : {}; }, isMine = x => chosen()[x.lg] === x.t;

  /* Every outfit is drawn into a box of 150 by 170, and horns, tables and shovels stick out of it. On the wall each one gets a window that shows all of it: w by hh is the room in the tile.
     In the picture the ground and the sky move closer instead (seat), so that the head of a guy stays as big as it can */
  const REACH = {}, reach = (lg, t) => { const k = lg + "." + t; if (!REACH[k]){ const s = FANS.one(lg, t, "up"), d = h("div", "fp-test", s); let b = null; document.body.append(d); try { b = s.getBBox(); } catch (_) {} d.remove(); REACH[k] = b && b.width ? {l:Math.max(0, 4 - b.x), r:Math.max(0, b.x + b.width - 146), t:Math.max(0, 4 - b.y), b:Math.max(0, b.y + b.height - 166)} : {l:0, r:0, t:0, b:0}; } return REACH[k]; };
  const window_ = (s, w, hh) => { let b = null; try { b = s.getBBox(); } catch (_) {} if (!b || !b.width || !w || !hh) return s; const z = Math.min(hh / 160, w / (b.width + 8), hh / (b.height + 8)), W = w / z, H = hh / z; s.setAttribute("viewBox", [(b.x + b.width / 2 - W / 2).toFixed(1), (b.y + b.height + 4 - H).toFixed(1), W.toFixed(1), H.toFixed(1)].join(" ")); return s; };
  const seat = (c, x, w, hh, size) => { const r = reach(x.lg, x.t), u = Math.min(hh / (170 / size + r.t + r.b), w / (150 + r.l + r.r)), H = u * 170 / size; c.style.inset = Math.max(0, hh - H - r.b * u).toFixed(1) + "px 0 " + (r.b * u).toFixed(1) + "px"; return c; };

  /* ---------- the picture: a street of the team, its people left and right, and one big one in front ---------- */
  const PIC = $("fp-pic"), city_ = lg => t => { let n = PIC.querySelector(".fp-city"); if (!n){ n = h("span", "fp-city"); PIC.prepend(n); } const go = () => { if (window.CITY && n.isConnected) CITY.card(n, {home:{t}, away:{t}, state:"post", starts:"2026-12-28T02:00:00Z", sky:""}, lg); }; if (window.CITY) return go(); if (!city_.on){ city_.on = new Promise(ok => { const s = el("script"); s.src = "/city.js"; s.onload = ok; document.head.append(s); }); } city_.on.then(go); };
  const side = (x, k, n, mood) => { const b = h("span", "fp-side fp-side--" + k); b.append(FANS.crowd(x.lg, x.t, {n, size:.8, mood:mood || "up", side:k, seed:"wall"})); return b; };
  const man = (x, cls, mood, tag, sk) => { const b = h("button", "fp-man " + (cls || "")), c = FANS.crowd(x.lg, x.t, {n:1, size:.98, mood:mood || "up"}); b.type = "button"; if (sk) c.you(sk); const e = c.querySelector("em"); if (e) e.remove(); { const H = PIC.clientHeight - 20, W = PIC.clientWidth; if (H > 60) seat(c, x, cls ? W * .47 : W, H * .94, .98); } b.append(c); if (tag) b.append(el("span", "fp-tag", tag)); b._cw = c; b.setAttribute("aria-label", (tag || "This fan") + ". Tap to jump"); b.onclick = () => { c.hit("goal"); snd("crowd"); AR.buzz(12); }; return b; };
  /* nobody yet: my guy puts on one outfit after the other */
  const ask = cls => { if (cls){ clearInterval(spin); return h("span", "fp-man fp-ask " + cls, FANS.one("nfl", "GB", "hope", {skin:skin(), head:"none", hold:"none"}), el("i", "fp-q", "?"), el("span", "fp-tag", "You")); } const b = h("span", "fp-man fp-ask"), f = h("span", "fp-ask__f"), put = () => { const free = ["nfl", "nba"].flatMap(l => all(l).map(t => [l, t])).filter(x => !stand.includes(x.join(".")) && x.join(".") !== f.dataset.t), [lg, t] = pick(free); f.dataset.t = lg + "." + t; const s = FANS.one(lg, t, "hope", {skin:skin()}); s.setAttribute("viewBox", "-6 -38 162 212"); f.replaceChildren(s);      /* all of them through the same window, so the head stays where it is */
    if (!calm() && f.animate) f.animate([{transform:"scale(1.03,.96)"}, {transform:"none"}], {duration:260, easing:"ease-out"}); }; put(); b.append(f, el("span", "fp-tag", "You?")); clearInterval(spin); if (!calm()) spin = setInterval(() => { if (!b.isConnected) return clearInterval(spin); if (!document.hidden) put(); }, 1600); return b; };
  let deal = [], stand = [];      /* both sides take from the same ten, and the one in the middle never wears what one of them wears: five different people */
  const mix = k => { if (deal.length < 2) deal = AR.shuffle([["nfl", "GB"], ["nba", "PHI"], ["nfl", "SEA"], ["nba", "DEN"], ["nfl", "DEN"], ["nba", "LAL"], ["nfl", "MIN"], ["nba", "BOS"], ["nfl", "NYG"], ["nba", "NY"]]); const b = h("span", "fp-side fp-mix fp-side--" + k), l = deal.splice(0, 2); if (k === "a") stand = []; l.forEach(([lg, t]) => { stand.push(lg + "." + t); const s = FANS.one(lg, t, pick(["up", "smug", "hope"])); s.setAttribute("viewBox", "0 -38 150 212"); b.append(s); }); return b; };
  function picture(){
    clearInterval(spin); big = null; PIC.className = "fp-pic" + (friend ? " is-two" : me ? "" : " is-ask"); const x = me || friend || {lg:LG, t:LG === "nba" ? "PHI" : "GB"}, c = ART.team(x.t, x.lg); PIC.style.setProperty("--a", c.c1); PIC.style.setProperty("--b", c.g || c.c2);
    if (friend) PIC.replaceChildren(man(friend, "fp-man--l", me ? "smug" : "up", friend.n || "Your friend"), big = me ? man(me, "fp-man--r", "up", "You", skin()) : ask("fp-man--r")); else if (me) PIC.replaceChildren(side(me, "a", 3), side(me, "h", 3), big = man(me, "", "up", "You", skin())); else PIC.replaceChildren(mix("a"), mix("h"), big = ask());
    if (me || friend) city_(x.lg)(x.t);
  }

  /* ---------- the words and the buttons under it ---------- */
  const pair = (a, b) => id(a) === id(b) ? "Two of the same. Somebody has to change." : a.lg !== b.lg ? "Different sports. You can sit next to each other." : FEUD.includes(id(a) + "-" + id(b)) || FEUD.includes(id(b) + "-" + id(a)) ? "You two should not sit next to each other." : "This could be a friendship. Or a police report.";
  const link = x => { const p = new URLSearchParams({t:id(x)}), n = clean(store.get("ko_name")); if (n) p.set("n", n); return location.origin + "/fans#" + p; };
  const poster = x => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), at = [[x, "up", 160, 0, 2.0, {skin:skin()}], [x, "goal", 0, 120, 1.25, {}], [x, "smug", 440, 120, 1.25, {}]]; s.setAttribute("viewBox", "0 0 640 345"); s.innerHTML = at.slice().reverse().map(([y, m, X, Y, z, look]) => `<g transform="translate(${X + (z === 2 ? 10 : 0)} ${Y}) scale(${z})">${FANS.inside && FANS.body ? FANS.body(FANS.inside(y.lg, y.t, m, look)) : ""}</g>`).join(""); return s; };
  const send = () => AR.shareBtn(friend ? "Send it back" : "Ask the chat", "btn is-go", {text:() => friend ? "You: " + low(name(friend)) + ". Me: " + low(name(me)) + ". " + pair(friend, me) : "I'm " + low(name(me)) + ". What are you?", get url(){ return link(me); }, get poster(){ return {over:"Which fan are you?", title:"I'm " + low(name(me)), sub:"What are you?", sticker:poster(me), stickerH:430}; }});
  const mineBtn = () => { const b = btn("", "btn btn--ghost", () => { const f = {...chosen()}; if (isMine(me)) delete f[me.lg]; else f[me.lg] = me.t; store.set("fan", f); snd("stamp"); AR.buzz(16); if (big && big._cw) big._cw.hit("goal"); paint(); if (isMine(me)) AR.toast("From now on you stand in the crowd of every " + nick(me) + " game."); }), paint = () => { b.textContent = isMine(me) ? "My team \u2713" : "That's my team"; b.setAttribute("aria-pressed", String(isMine(me))); }; paint(); return b; };
  function words(){
    const H = $("fp-h"), W = $("fp-why"), B = $("fp-b"); H.classList.toggle("is-name", !!(me || friend)); $("fp-top").classList.toggle("is-start", !(me || friend));      /* nobody picked: the line stands over the picture, and a phone goes straight to the teams (fans.css) */
    if (!me){ H.textContent = friend ? (friend.n || "Your friend") + " is " + low(name(friend)) : "Dress up for your team"; W.replaceChildren(...(friend ? [el("b", null, city(friend) + " " + nick(friend)), WHY[friend.lg][friend.t][1]] : ["Tap a team. Send the outfit."])); B.replaceChildren(...(friend ? [btn("What am I?", "btn is-go", () => { $("fp-wall").scrollIntoView({behavior:calm() ? "auto" : "smooth", block:"start"}); const f = $("fp-grid").querySelector("button"); if (f) f.focus({preventScroll:true}); })] : [])); }
    else { H.textContent = name(me); W.replaceChildren(el("b", null, city(me) + " " + nick(me)), friend ? pair(friend, me) + " " + WHY[me.lg][me.t][1] : WHY[me.lg][me.t][1]); B.replaceChildren(send(), mineBtn()); }
    B.hidden = !B.children.length; B.classList.toggle("is-one", B.children.length === 1);
  }
  const show = () => { picture(); words(); };
  function choose(lg, t, quiet){
    me = {lg, t}; show(); GRID.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.t === lg + "." + t))); try { history.replaceState(history.state, "", "/fans?t=" + t + "&league=" + lg + location.hash); } catch (_) {}
    if (Q.isConnected && done().length < 10) $("fp-top").after(Q);      /* I know what I am. Then the next thing is not a wall of teams, it is the ten of today */
    if (quiet) return; $("fp-top").scrollIntoView({behavior:calm() ? "auto" : "smooth", block:"start"}); snd("fly"); AR.buzz(14); const H = $("fp-h"); H.tabIndex = -1; H.focus({preventScroll:true}); if (big && !calm() && big.animate) big.animate([{opacity:0, transform:"translateY(-18%)"}, {transform:"none"}], {duration:320, easing:"cubic-bezier(.2,.8,.3,1)"}); setTimeout(() => { if (big && big._cw && me && me.t === t) big._cw.hit("goal"); }, calm() ? 0 : 430);
  }

  /* ---------- the wall. Eight at a time, so that the page never stands still ---------- */
  const GRID = $("fp-grid"); let turn = 0;
  const cell = (lg, t, i) => { const c = ART.team(t, lg), b = h("button", "fp-c clubt" + (c.nick.length > 9 ? " is-long" : ""), h("span", "fp-c__p"), el("b", null, c.nick)); b.type = "button"; b.dataset.t = lg + "." + t; b.style.setProperty("--a", c.c1); b.style.setProperty("--b", c.g || c.c2); b.style.setProperty("--i", i); b.setAttribute("aria-label", c.city + " " + c.nick + ": " + WHY[lg][t][0]); b.setAttribute("aria-pressed", String(!!me && me.lg === lg && me.t === t)); b.onclick = () => choose(lg, t); return b; };
  function wall(){ const l = all(LG), k = ++turn; GRID.replaceChildren(...l.map((t, i) => cell(LG, t, i))); let i = 0; const go = () => { if (k !== turn) return; [...GRID.children].slice(i, i + 8).forEach(b => { const [lg, t] = b.dataset.t.split("."); const s = FANS.one(lg, t, "hope"); b.firstChild.append(s); window_(s, b.clientWidth - 14, b.firstChild.clientHeight); }); i += 8; if (i < l.length) requestAnimationFrame(go); }; go(); }
  /* the wave goes around, like in the stands */
  if (window.IntersectionObserver) new IntersectionObserver(l => GRID.classList.toggle("is-on", l[0].isIntersecting)).observe(GRID);

  /* ---------- whose fan is this: ten outfits, two teams each, the same ten for everybody today ---------- */
  const Q = $("fp-quiz"), TEN = () => { const d = AR.rng("fans" + AR.day()), a = AR.shuffle(all("nfl"), d).slice(0, 10), b = AR.shuffle(all("nba"), d).slice(0, 10); return Array.from({length:10}, (_, i) => { const lg = i % 2 ? "nba" : "nfl", l = i % 2 ? b : a, t = l[i >> 1], o = l[5 + (i >> 1)]; return {lg, t, two:d() < .5 ? [t, o] : [o, t]}; }); };
  const done = () => { const s = store.get("fans_quiz"); return s && s.d === AR.day() && Array.isArray(s.got) ? s.got : []; }, right = l => l.filter(Boolean).length;
  const says = n => n === 10 ? "You have been to all 62 cities. Or you have no job." : n > 6 ? "You know your people." : n > 4 ? "Half of them would let you sit there." : "You just high fived the wrong section.";
  const dots = got => h("div", "fp-dots", ...Array.from({length:10}, (_, i) => el("i", got[i] === 1 ? "is-y" : got[i] === 0 ? "is-n" : "")));
  function game(focus){
    const got = done(), n = got.length, L = TEN(); Q.className = "fp-quiz pan" + (n >= 10 ? " is-end" : !quiz && !n ? " is-start" : " is-on"); if (!quiz && !n){ Q.replaceChildren(h("div", "fp-q0", h("span", "fp-q0__p", FANS.one("nba", "DAL", "smug")), h("div", "", el("h2", null, "Whose fan is this?"), el("p", null, "Ten outfits, two teams each. The same ten for everybody today."))), btn("Go", "btn btn--wide", () => { quiz = 1; snd("whistle"); game(1); })); return; }
    if (n >= 10){ const r = right(got); Q.replaceChildren(h("div", "fp-qe", el("h2", null, r + " of 10"), dots(got), el("p", null, says(r) + " Ten new ones tomorrow.")), AR.shareBtn("Send my " + r, "btn btn--wide", {text:"I know whose fan it is: " + r + " of 10. You?", url:location.origin + "/fans", get poster(){ const x = L[got.lastIndexOf(1) < 0 ? 0 : got.lastIndexOf(1)]; return {over:"Whose fan is this?", title:r + " of 10", sub:"Same ten for you. Go.", sticker:FANS.one(x.lg, x.t, r > 4 ? "won" : "hide"), stickerH:380, cells:[got.map(v => v ? "g" : "r")]}; }})); return; }
    const x = L[n], c = FANS.crowd(x.lg, x.t, {n:1, size:.96, mood:"hope"}), box = h("div", "fp-qp", seat(c, x, 300, 210, .96)), say = el("p", "fp-qs", n ? "" : "Who does he belong to?"), two = x.two.map(t => btn(ART.team(t, x.lg).nick, "btn btn--ghost", () => { if (two[0].disabled) return; two.forEach(b => { b.disabled = true; }); const ok = t === x.t; two[x.two.indexOf(x.t)].classList.add("is-y"); if (!ok) two[x.two.indexOf(t)].classList.add("is-n"); store.set("fans_quiz", {d:AR.day(), got:done().concat(ok ? 1 : 0)}); c.hit(ok ? "goal" : "ouch"); snd(ok ? "win" : "lose"); AR.buzz(ok ? 14 : 40); say.textContent = (ok ? "Yes. " : "No. ") + name(x) + ", " + city(x) + "."; AR.speak(say.textContent); const w = $("fp-dots" ); if (w) w.replaceWith(Object.assign(dots(done()), {id:"fp-dots"})); setTimeout(() => game(1), ok ? 1500 : 2100); }));
    Q.replaceChildren(h("div", "fp-qh", el("h2", null, "Whose fan is this?"), el("span", null, n + 1 + " of 10")), Object.assign(dots(got), {id:"fp-dots"}), box, say, h("div", "fp-two", ...two)); if (focus) two[0].focus({preventScroll:true});
  }

  $("fp-lg").replaceWith(Object.assign(AR.leagues(LG, k => { LG = k; wall(); if (!me && !friend) picture(); }), {id:"fp-lg"}));
  show(); wall(); game(); if (done().length < 10 && (store.get("fans_quiz") || Object.keys(chosen()).length)) $("fp-top").after(Q);      /* somebody who was here before knows the wall. The new thing today is the ten */
  $("fp").setAttribute("aria-busy", "false");
  if (friend && me) me = null;
  addEventListener("hashchange", () => { const f = read(); if (!f) return; friend = f; me = null; show(); scrollTo(0, 0); });
})();
