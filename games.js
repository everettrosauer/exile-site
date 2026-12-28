/* The arcade hall (/games), made to play in three seconds. On top the next daily game this phone has not played yet, with one button to play it and
   one that spins through the games and opens one by itself. Then today's card: a hole for each of the seven daily games and the free pack.
   Below that every game of Exile as a small tile, a section for each kind in AR.GAMES, a box to type in and one chip for each kind.
   What just came in has a flag until its last day in NEW, and Perfect season the big card on top of the hall. After that day it is a small tile like the others.
   Reads AR.arcade("me") and the knockout boards. Works without a login: then this device knows what was played. */
(function(){
  "use strict";
  const {$, el} = EX, h = AR.h, btn = AR.btn, ico = AR.ico, SEVEN = AR.GAMES.filter(g => g.kind === "daily" && g.k !== "cards"), LG = ["nfl", "nba"], SHORT = {wrapped:"Wrapped", seven:"Daily seven", mystery:"Mystery", five:"15 coins", path:"Career", threes:"Three points", playoffs:"Playoffs", pickem:"Beat the books", trade:"Trades", paper:"Daily Exile", bingo:"Bingo", rookie:"Rookie card"};
  if (AR.store.get("calm")){ document.documentElement.classList.add("calm"); try { Object.defineProperty(AR.CALM, "matches", {value:true, configurable:true}); } catch (_) {} }      /* "Reduced effects" on /me */
  const S = {me:null, err:"", boards:null};
  const link = (href, cls, ...kids) => { const a = h("a", cls, ...kids); a.href = href; return a; }, name = (n, t) => { n.setAttribute("aria-label", t); return n; };

  const buzz = AR.buzz; AR.buzz = ms => { if (!navigator.userActivation || navigator.userActivation.hasBeenActive) buzz(ms); };      /* a page that was not touched yet may not shake the phone, and Chrome complains about it */

  const sticker = AR.sticker, first = () => LG.slice().sort((a, b) => (b === AR.league()) - (a === AR.league()));

  /* ---------- what was played ---------- */
  const got = (k, l) => { const p = S.me && S.me.played && S.me.played[k]; return p && p[l] !== undefined && p[l] !== null ? Number(p[l]) : null; };
  const done = k => LG.some(l => got(k, l) !== null);
  const packs = () => { const l = AR.store.get("locker") || {}; return (l.day >= AR.day() ? 0 : 1) + (Number(l.extra) || 0); };      /* the shape is on top of cards.js */
  /* A tile leans to where it is touched, and its sticker jumps (games.css). */
  const lean = n => {
    const fine = matchMedia("(hover:hover) and (pointer:fine)").matches, set = e => { if (AR.CALM.matches) return; const r = n.getBoundingClientRect(); n.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 13 + "deg"); n.style.setProperty("--rx", (.5 - (e.clientY - r.top) / r.height) * 11 + "deg"); }, off = () => { n.classList.remove("is-down"); n.style.setProperty("--ry", "0deg"); n.style.setProperty("--rx", "0deg"); };
    n.addEventListener("pointerdown", e => { n.classList.add("is-down"); set(e); }); if (fine) n.addEventListener("pointermove", set); ["pointerup", "pointercancel", "pointerleave"].forEach(t => n.addEventListener(t, off)); return n;
  };

  /* ---------- play now: the next one you have not played today, in your league. The dice opens any game by itself ---------- */
  let turning = false, off = 0;
  const todo = () => { const a = SEVEN.filter(g => !done(g.k)).map(g => ({g, l:first()[0]})), b = SEVEN.filter(g => done(g.k)).flatMap(g => first().filter(l => got(g.k, l) === null).map(l => ({g, l}))); return a.concat(packs() ? [{g:AR.GAMES.find(x => x.k === "cards")}] : [], b, AR.GAMES.filter(x => x.kind === "play").map(g => ({g}))); };
  function next(){
    if (turning) return; const list = todo(), it = list[off % list.length], g = it.g, fresh = g.kind === "daily" && !done(g.k), n = SEVEN.filter(x => !done(x.k)).length;
    const pic = h("span", "nx__s", sticker(g.k)), name_ = el("h2", "nx__n" + (g.name.length > 11 ? " is-long" : ""), g.name), text = el("p", "nx__p", g.text), tag = h("span", "nx__k", fresh ? g.k === "cards" ? "Free today" : "New today" : it.l ? "Now the " + it.l.toUpperCase() + " one" : "Again and again"), go = link(g.path + (it.l ? "?league=" + it.l : ""), "btn btn--loud is-go nx__go", g.k === "cards" ? "Rip it" : "Play");
    const dice = AR.btnIco("dice", "Surprise me", "btn nx__d", () => roll(card, pic, name_, text, tag)), skip = list.length > 1 ? btn("", "nx__x", () => { off++; AR.buzz(8); next(); const b = $("g-next").querySelector(".nx__x"); if (b) b.focus({preventScroll:true}); }) : null; if (skip){ skip.append(ico("next")); name(skip, "Show another game"); }
    const card = h("div", "nx tile--" + g.k, pic, h("div", "nx__t", tag, name_, text), skip, h("div", "nx__b", go, dice)); name(go, "Play " + g.name + (it.l ? ", " + it.l.toUpperCase() : "")); AR.fill("g-next", lean(card)); $("g-next").classList.add("has"); card.dataset.left = n;
  }
  /* one tap: the games fly by for less than a second, also on a slow phone, then the last one opens */
  async function roll(card, pic, title, text, tag){
    if (turning) return; turning = true; const left = SEVEN.filter(g => !done(g.k)), more = AR.GAMES.filter(g => ["perfect", "kick", "threes", "drill", "rewind", "iq", "tiers", "trade", "rookie", "wheel", "streak"].includes(g.k)), pool = AR.shuffle(left.concat(left, more)).filter(g => !card.classList.contains("tile--" + g.k)), to = pool[0];
    card.querySelectorAll("button").forEach(b => { b.disabled = true; }); card.querySelector(".nx__go").inert = true; tag.textContent = "No take backs"; text.textContent = "";
    const put = g => { card.className = "nx is-roll tile--" + g.k; pic.replaceChildren(sticker(g.k)); title.textContent = g.name; };
    const t0 = performance.now(); if (!AR.CALM.matches) for (const [i, g] of AR.shuffle(AR.GAMES.filter(x => x !== to)).slice(0, 10).entries()){ if (performance.now() - t0 > 800) break; put(g); AR.buzz(5); AR.snd("tick", {pitch:.8 + i * .06, vol:.4}); await new Promise(r => setTimeout(r, 46 + i * i * 1.1)); }
    put(to); card.classList.remove("is-roll"); card.classList.add("is-it"); text.textContent = to.text; tag.textContent = "The dice say"; AR.buzz([20, 40, 30]); AR.confetti(50); $("g-say").textContent = "The dice say " + to.name + ".";
    setTimeout(() => { turning = false; location.href = to.path + (to.kind === "daily" ? "?league=" + first()[0] : ""); }, AR.CALM.matches ? 500 : 560);
  }
  /* ---------- today's card: seven holes and the pack ---------- */
  /* the seven are better against somebody: under the holes it goes to the table of the chat */
  const seat = () => { const s = AR.store.get("seven"), T = s && s.T || {}, x = [T[s && s.cur]].concat(Object.values(T)).find(q => q && q.me && q.t && q.t.name), at = x && x.now || {}, eve = AR.day(AR.now() - 864e5); return link("/seven", "pc__7", sticker("seven"), h("span", null, el("b", null, x ? x.t.name : "Play them against the chat"), el("small", null, x ? at.y === eve && x.seen !== eve ? "Who got exiled last night?" : at.d === AR.day() && at.t || "Who has one foot on the raft?" : "Last one gets exiled every night")), ico("next")); };
  const sun = () => { const b = btn("", "btn btn--wide pc__day", () => TODAY.show()); b.append(STK.trophy(), h("span", null, el("b", null, "See your day"), el("small", null, "And show the chat")), ico("next")); return b; };
  function punch(){
    const n = SEVEN.filter(g => done(g.k)).length, all = n === SEVEN.length, day = AR.day(), was = AR.store.get("punched") || {}, old = was.day === day ? was.keys || [] : [], fresh = SEVEN.filter(g => done(g.k) && !old.includes(g.k)).map(g => g.k), p = packs();
    const row = h("div", "pc__r", ...SEVEN.map(g => { const on = done(g.k), top = Math.max(0, ...LG.map(l => got(g.k, l) || 0)), a = link(g.path + "?league=" + (first().find(l => got(g.k, l) === null) || first()[0]), "hole" + (on ? " is-done" : "") + (fresh.includes(g.k) ? " is-new" : ""), h("i", null, sticker(g.k), on ? h("em", null, ico("check"), AR.num(top)) : null), el("span", null, SHORT[g.k] || g.name)); a.style.setProperty("--i", fresh.indexOf(g.k)); return name(a, g.name + (on ? ". Played today, " + AR.plural(top, "point") : ". Not played yet")); }), name(link("/cards", "hole" + (p ? "" : " is-done"), h("i", null, sticker("cards"), p ? null : h("em", null, ico("check"))), el("span", null, p > 1 ? p + " packs" : p ? "Free pack" : "Ripped")), p ? "Packs. " + (p > 1 ? p + " packs are waiting" : "Your free pack is waiting") : "Packs. Opened today"));
    const say = S.err ? "Your day did not load." : all ? "Seven for seven. That is a day." : n ? (SEVEN.length - n) + " more for a perfect day." : "Punch all seven for a perfect day.";
    const num = h("div", "pc__n", S.me ? String(n) : "?", el("small", null, "/" + SEVEN.length)); num.setAttribute("aria-hidden", "true");
    const c = h("div", "pc" + (all ? " is-all" : ""), h("div", "pc__h", h("div", null, el("h2", null, all ? "Perfect day" : "New today"), el("p", null, say, " ", S.err ? btn("Try again", "linkbtn", load) : null)), num), row, all && window.TODAY ? sun() : null, seat());
    $("g-punch").parentNode.classList.toggle("is-all", all);
    $("g-punch").classList.add("has"); AR.fill("g-punch", c);
    if (S.me && !S.err){ AR.store.set("punched", {day, keys:SEVEN.filter(g => done(g.k)).map(g => g.k)}); if (all && AR.store.get("perfect_day") !== day){ if (window.TODAY) TODAY.show(); else { AR.store.set("perfect_day", day); AR.boom({title:"Perfect day", text:"All seven games. Nothing left to prove until tomorrow.", art:[STK.trophy()], confetti:170, ms:2800}); } } }
  }

  /* ---------- one line of tonight, over or under (slip-door.js). Whoever has played slips before finds it on top, and a slip that runs is one tap away ---------- */
  function door(){
    const m = S.me || {}, rec = m.records && m.records.slips || {}; $("g-next").parentNode.classList.toggle("is-slips", !!(m.open || rec.won || rec.lost)); if (window.SLIPDOOR) AR.fill("g-slip", ...SLIPDOOR.cards({boards:S.boards, open:m.open, lg:first()[0], two:true}));
  }

  /* ---------- the hall: small tiles, like the first page of a phone ---------- */
  const NEW = {perfect:"2027-01-10", wrapped:"2027-01-10", calledit:"2027-01-10", superbowl:"2027-01-31", picksix:"2027-01-31", bookie:"2027-01-31", recap:"2027-01-31", flame:"2027-01-31", rivals:"2027-01-31", drill:"2027-01-31", rewind:"2027-01-31", reel:"2027-02-14", versus:"2027-02-14", trapdoor:"2027-02-14", closet:"2027-02-14", exile:"2027-02-14"}, isNew = g => AR.day() <= (NEW[g.k] || "");
  const small = (g, badge) => { const a = link(g.path, "gs", h("span", "gs__a tile--" + g.k, sticker(g.k), badge ? h("em", null, ...badge) : isNew(g) ? el("em", "is-new", "New") : null), el("b", null, SHORT[g.k] || g.name)); a.dataset.g = g.k; return name(a, g.name + ". " + (isNew(g) ? "New. " : "") + g.text); };
  const wide = g => { const a = link(g.path, "gw tile--" + g.k, h("span", "gw__s", sticker(g.k)), h("span", "gw__t", el("b", null, g.name), el("small", null, g.text)), h("span", "ggo", ico("next")), isNew(g) ? el("em", "is-new", "New") : null); a.dataset.g = g.k; return lean(a); };
  /* the big tiles next to Knockout, three of them. Trapdoor and The reel stay: nobody else has them. The third place changes: the bookie is for New Year's Eve, Awards night for the end of the fantasy season, else Who you got?, which brings a whole chat with one tap. [name, first day, last day] */
  const WIDE = [["trapdoor"], ["reel"], ["bookie", "2026-12-30", "2027-01-03"], ["awards", "2027-01-04", "2027-01-17"], ["versus"], ["flame"], ["rivals"]].filter(x => AR.day() >= (x[1] || "") && AR.day() <= (x[2] || "9999")).slice(0, 3).map(x => x[0]);
  const kind = k => AR.GAMES.filter(g => g.kind === k);
  function poster(){
    const last = b => (b.lines || []).map(x => x.starts).sort().slice(-3)[0] || b.last_at;      /* the last call: three lines are still open until then */
    const now = AR.now(), rows = first().map(l => { const list = (S.boards || []).filter(b => b.league === l && b.knockout), b = list.filter(x => Date.parse(x.first_at) > now).sort((x, y) => Date.parse(x.first_at) - Date.parse(y.first_at))[0], on = list.find(x => Date.parse(x.first_at) <= now); return b || on ? {l, b:b || on, live:!b && !(Date.parse(last(on)) > now && !(on.lines || []).some(x => x.now && x.now.state === "in"))} : null; }).filter(Boolean);
    const line = ({l, b, live}) => { const n = el("b"); if (!live) AR.count(n, Date.parse(b.first_at) > now ? b.first_at : last(b), boards); return h("span", "ko__r", STK.ball(l), h("span", null, l.toUpperCase() + " " + b.name), live ? h("em", null, el("i", "livedot"), "Live") : n); }, none = l => h("span", "ko__r", STK.ball(l), h("span", null, l === "nba" ? "NBA, four nights a week" : "NFL, every week"));
    const a = link("/knockout", "ko", h("span", "ko__a", STK.island(["ex-a", "ex-b", "ex-c", "ex-d", "ex-e"], 14)), h("span", "ko__t", el("b", null, "Knockout"), el("small", null, "Everybody picks 3. The worst scores get exiled.")), h("span", "ko__b", ...first().map(l => { const r = rows.find(x => x.l === l); return r ? line(r) : none(l); }))); a.dataset.g = "knockout"; AR.fill("g-ko", a);
  }
  /* the slot machine of /perfect as a card: legends look out of the top. The same as on the front page */
  const LEGENDS = {nba:[["MIN", "'04", "Garnett"], ["MIA", "'13", "James"], ["CHI", "'90", "Jordan"], ["LAL", "'00", "O'Neal"], ["GS", "'16", "Curry"]], nfl:[["MIN", "'03", "Moss"], ["NE", "'07", "Brady"], ["SF", "'93", "Rice"], ["KC", "'18", "Mahomes"], ["DET", "'97", "Sanders"]]};
  function big(){
    const n = $("g-new"), g = AR.GAMES.find(x => x.k === "perfect"); if (!isNew(g)) return n.remove(); const lg = AR.chose() === "nfl" ? "nfl" : "nba", fan = h("span", "gpf__fan", ...LEGENDS[lg].map(([t, y, who]) => h("span", null, ART.jersey(t, y, lg, who)))); fan.setAttribute("aria-hidden", "true");
    const a = link(g.path + "?league=" + lg, "gpf", fan, h("span", "gpf__t", el("em", null, "New"), " ", el("b", null, g.name), " ", el("small", null, g.text)), " ", el("span", "btn is-go btn--loud gpf__go", "Spin")); a.dataset.g = g.k; AR.fill(n, a);
  }
  function hall(){
    const m = S.me || {}, r = (m.records && m.records.streak) || {run:0}, v = AR.store.get("pickem") || {}, open = Object.values(v.s || {}).filter(z => z && !z.r).reduce((a, z) => a + Object.keys(z.p || {}).length, 0), badge = {slips:m.open ? [String(m.open) + " in"] : null, streak:r.run ? [String(r.run)] : null, pickem:open ? [String(open) + " in"] : null};      /* the shape is on top of pickem.js */
    AR.fill("g-wide", ...WIDE.map(k => wide(AR.GAMES.find(g => g.k === k)))); const crew = kind("friends").filter(g => g.k !== "knockout" && (g.k !== "perfect" || !isNew(g))).concat(AR.GAMES.filter(g => ["group", "island", "recap"].includes(g.k))).filter(g => !WIDE.includes(g.k)).map(g => small(g)); AR.fill("g-friends", ...crew); $("g-friends").style.setProperty("--c", [7, 8, 6, 9].map(c => [c, (c - crew.length % c) % c]).sort((a, b) => a[1] - b[1])[0][0]);      /* the row length that leaves the smallest hole */
    AR.fill("g-daily", ...kind("daily").map(g => small(g, done(g.k) || (g.k === "cards" && !packs()) ? [ico("check")] : null)));
    AR.fill("g-iq", wide(AR.GAMES.find(g => g.k === "iq"))); ["picks", "play", "live", "chat", "read"].forEach(k => AR.fill("g-" + k, ...kind(k).filter(g => !["group", "island", "recap", "iq"].includes(g.k)).map(g => ["sweat", "lines", "tv", "superbowl"].includes(g.k) ? wide(g) : small(g, badge[g.k]))));
    AR.fill("g-easy", ...["kick", "threes", "squares", "rookie", "wheel", "roast", "vote", "bookie", "cards"].map(k => AR.GAMES.find(g => g.k === k)).filter(Boolean).map(wide));      /* for somebody who has never seen a game: luck, thumbs and big mouths */
    AR.fill("g-around", ...[["scores", "Scores"], ["lines", "Lines"], ["players", "Players"], ["ranks", "Ranks"]].map(([k, t]) => link("/" + k, "ga", sticker(k), t)));
  }

  /* ---------- finding one: a chip shows one kind, a word shows every game that knows it. The address remembers the chip, so the back button comes back to it ---------- */
  const KINDS = [["", "All"], ["friends", "Friends"], ["easy", "No ball knowledge"], ["picks", "Picks"], ["daily", "Daily"], ["play", "Quick"], ["live", "Live"], ["chat", "Chat"], ["read", "Read"]], ALSO = {knockout:"survivor pool group week exile", trapdoor:"quiz trivia show live question questions answers true false floor fall drop hole last one standing twelve survivor tonight every night 9 pm", exile:"video clip film movie cartoon friend name funny roast trash talk boot kick cannon seagull trap door island send share tiktok meme prank punish kick out of the group", closet:"hat hats cap crown skin skins outfit clothes dress up shop store buy pennies avatar character costume shades glasses chain cape wings paper bag loser punishment wardrobe style", reel:"touchdown highlights highlight clips video cartoon animation dunk watch swipe tiktok best plays scores", versus:"compare debate argue fight better goat mvp poll boxing vs player face off", flame:"fire streak duo couple buddy two friends every day daily campfire coal", rivals:"group versus group battle war fight other league crew scoreboard average", drill:"quarterback qb football throw pass touchdown arcade field drive 2", rewind:"replay tape cassette yesterday again time machine last night simulator", seven:"wordle table score compare chat survivor last place every day raft", vote:"most likely to friends rank poll survivor fire torch tribal", awards:"fantasy football season end trophy certificate last place commish ceremony toilet", calledit:"prediction predict hot take receipt sealed envelope bet futures super bowl mvp champion winner screenshot", sit:"who should i start fantasy football lineup bench flex ppr projections week", superbowl:"super bowl party props prop sheet countdown lxi winner champion host", perfect:"82-0 legends decade spin draft wheel best five goat", blind:"blind ranking tier top five tiktok", bookie:"bookmaker sportsbook house book odds bets on your friends coins party new year prop make your own lines", recap:"weekly review story stories show late night monologue group week tape highlights", duel:"one versus friend head to head bet dare", draft:"snake team fantasy", picksix:"playoff fantasy football challenge pool lineup one and done super bowl", slips:"parlay over under props coins", streak:"run row", pickem:"pick em winners spread week", lines:"odds sportsbook books spread total price guess daily", playoffs:"bracket seeds standings", bracket:"playoffs office pool super bowl wild card print blank", mystery:"wordle guess who", wrongguy:"stats blind", grid:"immaculate boxes", higher:"lower more less", path:"career teams jerseys", huddle:"connections groups words", five:"budget lineup", cards:"packs cards locker collect battle versus swap trade friend", kick:"field goal football wind", threes:"basketball shoot hoop", call:"live drive play friends together room", bingo:"card tv", squares:"super bowl boxes grid print blank numbers", tv:"screen big party", sweat:"live picks legs parlay slip track tracker ticket riding heart sunday bets", iq:"quiz trivia test", tiers:"rank ranking list", wheel:"punishment spin loser names", roast:"trash talk poster meme roast picture funny wanted name", wrapped:"year in review recap season story stories team end of the year december", rookie:"jersey name card photo", trade:"swap players machine", island:"exiled out", group:"chat table friends", rundown:"stories news recap highlights", paper:"news newspaper headlines"};
  let cur = "";
  function show(k, quiet){
    cur = KINDS.some(x => x[0] === k) ? k : ""; const q = $("g-q").value.trim().toLowerCase(), words = q.split(/[^\p{L}\p{N}]+/u).filter(Boolean), main = $("main"), hits = words.length ? AR.GAMES.filter(g => words.every(w => (g.name + " " + g.text + " " + g.kind + " " + (ALSO[g.k] || "") + (["kick", "drill"].includes(g.k) ? " nfl" : g.k === "threes" ? " nba" : " nfl nba")).toLowerCase().split(/[^a-z0-9]+/).some(x => x.startsWith(w)))) : [], called = g => words.every(w => g.name.toLowerCase().split(/[^a-z0-9]+/).some(x => x.startsWith(w))) ? 0 : 1; hits.sort((a, b) => called(a) - called(b));      /* the game that is called that goes first: "wheel" is The wheel, not everything that has one */
    main.classList.toggle("is-find", !!(q || cur)); main.classList.toggle("is-q", !!q); $("g-hall").hidden = !!q; $("g-hall").querySelectorAll("section").forEach(n => { n.hidden = cur ? n.dataset.kind !== cur : ["daily", "easy"].includes(n.dataset.kind); }); $("g-chips").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(!q && b.dataset.k === cur)));
    AR.fill("g-found", ...(q ? hits.length ? hits.map(g => wide(g)) : [h("div", "none", STK.empty("search"), el("h3", null, "Nobody by that name"), el("p", null, "Try quiz, cards, live or trade."), btn("Show all games", "btn", () => { $("g-q").value = ""; show(""); }))] : []));
    if (!quiet){ const u = new URL(location.href); if (cur) u.searchParams.set("kind", cur); else u.searchParams.delete("kind"); try { history.replaceState(history.state, "", u); } catch (_) {} }
  }
  function finder(){
    AR.fill("g-chips", ...KINDS.map(([k, t]) => { const b = btn(t, "gchip", () => { AR.buzz(8); $("g-q").value = ""; show(cur === k ? "" : k); }); b.dataset.k = k; if (!k) b.append(el("small", null, String(AR.GAMES.length))); return b; }));
    $("g-q").addEventListener("input", () => show(cur, true)); $("g-q").addEventListener("keydown", e => { if (e.key === "Enter"){ const a = $("g-found").querySelector("a"); if (a) a.click(); } }); show(EX.q.get("kind") || "", true); if (cur) requestAnimationFrame(() => $("g-find").scrollIntoView({block:"start"}));
  }

  /* ---------- reading ---------- */
  const draw = () => { next(); punch(); door(); hall(); };
  async function load(){ try { S.me = await AR.arcade("me"); S.err = ""; } catch (e) { S.err = e.message; } draw(); }
  async function boards(){ try { const d = await EX.call("knockout", {action:"lines"}, true); if (d.now) AR.skew = Math.abs(Date.parse(d.now) - Date.now()) > 90e3 ? Date.parse(d.now) - Date.now() : 0; S.boards = d.boards || []; } catch (_) { S.boards = S.boards || null; } poster(); door(); }
  const clock = el("b"); $("g-tags").replaceChildren(AR.tag([ico("clock"), "New in ", clock])); AR.count(clock, AR.nextDay(), () => { off = 0; load(); });
  big(); hall(); finder(); poster(); load(); boards();
  addEventListener("pageshow", e => { if (e.persisted){ turning = false; off = 0; load(); boards(); } });      /* back from a game: the card has to show the new hole */
  let away = 0; document.addEventListener("visibilitychange", () => { if (document.hidden) away = Date.now(); else if (away && Date.now() - away > 20e3){ load(); boards(); } });
})();
