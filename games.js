/* The arcade hall: every game of Exile on one page, and the only place that has them all. On top a box to type in and one chip for each kind,
   then what is left to do today: a punch card with a hole for each of the seven daily games, and a machine that picks a game for people who can not.
   Below it the shop window, one section for each kind in AR.GAMES. Every game is a poster, the strong ones are wide: the knockout with its next
   board, the coin games with the coins, the daily games with today's result for the NFL and the NBA on them.
   Reads AR.arcade("me") and the knockout boards. Works without a login: then this device knows what was played. */
(function(){
  "use strict";
  const {$, el} = EX, h = AR.h, btn = AR.btn, ico = AR.ico, SEVEN = AR.GAMES.filter(g => g.kind === "daily" && g.k !== "cards"), LG = ["nfl", "nba"], SHORT = {mystery:"Mystery", wrongguy:"Wrong", grid:"Grid", higher:"Higher", path:"Path", huddle:"Huddle", five:"Five"};
  if (AR.store.get("calm")){ document.documentElement.classList.add("calm"); try { Object.defineProperty(AR.CALM, "matches", {value:true, configurable:true}); } catch (_) {} }      /* "Reduced effects" on /me */
  const S = {me:null, err:"", boards:null};
  const link = (href, cls, ...kids) => { const a = h("a", cls, ...kids); a.href = href; return a; }, name = (n, t) => { n.setAttribute("aria-label", t); return n; };

  const buzz = AR.buzz; AR.buzz = ms => { if (!navigator.userActivation || navigator.userActivation.hasBeenActive) buzz(ms); };      /* a page that was not touched yet may not shake the phone, and Chrome complains about it */

  const svg = (inner, w, ht) => { const d = el("div"); d.innerHTML = `<svg viewBox="0 0 ${w} ${ht}" aria-hidden="true" focusable="false">${inner}</svg>`; return d.firstChild; };
  const sticker = AR.sticker;

  /* ---------- what was played ---------- */
  const got = (k, l) => { const p = S.me && S.me.played && S.me.played[k]; return p && p[l] !== undefined && p[l] !== null ? Number(p[l]) : null; };
  const done = k => LG.some(l => got(k, l) !== null);
  const best = k => { const r = S.me && S.me.records && S.me.records.games && S.me.records.games[k]; return r ? Math.max(0, ...Object.values(r).map(x => Number(x.best) || 0)) : 0; };

  /* A tile leans to where it is touched, and its sticker jumps (games.css). */
  const lean = n => {
    const fine = matchMedia("(hover:hover) and (pointer:fine)").matches, set = e => { if (AR.CALM.matches) return; const r = n.getBoundingClientRect(); n.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 13 + "deg"); n.style.setProperty("--rx", (.5 - (e.clientY - r.top) / r.height) * 11 + "deg"); }, off = () => { n.classList.remove("is-down"); n.style.setProperty("--ry", "0deg"); n.style.setProperty("--rx", "0deg"); };
    n.addEventListener("pointerdown", e => { n.classList.add("is-down"); set(e); }); if (fine) n.addEventListener("pointermove", set); ["pointerup", "pointercancel", "pointerleave"].forEach(t => n.addEventListener(t, off)); return n;
  };

  /* ---------- the top: the punch card ---------- */
  function punch(){
    const n = SEVEN.filter(g => done(g.k)).length, all = n === SEVEN.length, day = AR.day(), was = AR.store.get("punched") || {}, old = was.day === day ? was.keys || [] : [], fresh = SEVEN.filter(g => done(g.k) && !old.includes(g.k)).map(g => g.k);
    const row = h("div", "pc__r", ...SEVEN.map((g, i) => { const on = done(g.k), a = link(g.path, "hole" + (on ? " is-done" : "") + (fresh.includes(g.k) ? " is-new" : ""), h("i", null, on ? ico("check") : sticker(g.k)), el("span", null, SHORT[g.k] || g.name)); a.style.setProperty("--i", fresh.indexOf(g.k)); return name(a, g.name + (on ? ". Played today" : ". Not played yet")); }));
    const say = S.err ? "Your day did not load." : all ? "Seven for seven. Go tell everybody." : n ? (SEVEN.length - n) + " more for a perfect day." : "Punch all seven for a perfect day.", clock = el("b"), left = h("span", null, ico("clock"), "New games in ", clock); AR.count(clock, S.me && Date.parse(S.me.next_day) > AR.now() ? S.me.next_day : AR.nextDay(), load);
    const num = h("div", "pc__n", S.me ? String(n) : "?", el("small", null, "/" + SEVEN.length)); num.setAttribute("aria-hidden", "true");
    const c = h("div", "pc" + (all ? " is-all" : ""), h("div", "pc__h", h("div", null, el("h2", null, all ? "Perfect day" : "Today's card"), el("p", null, say)), num), row, h("div", "pc__f", left, S.err ? btn("Try again", "linkbtn", load) : el("span", null, all ? "Done for today" : "NFL or NBA counts")));
    $("g-punch").classList.add("has"); AR.fill("g-punch", c); if (S.me) AR.fill("g-n", h("span", null, el("b", null, String(n)), " of " + SEVEN.length + " done"));
    if (S.me && !S.err){ AR.store.set("punched", {day, keys:SEVEN.filter(g => done(g.k)).map(g => g.k)}); if (all && AR.store.get("perfect_day") !== day){ AR.store.set("perfect_day", day); AR.boom({title:"Perfect day", text:"All seven games. Nothing left to prove until tomorrow.", art:[STK.trophy()], confetti:170, ms:2800}); } }
  }
  /* ---------- the machine: spins through the games and stops on one you have not played today ---------- */
  let spun = null, turning = false;
  const cell = g => { const c = h("span", "reel__c tile--" + g.k, sticker(g.k)); return c; }, tileOf = k => $("g-hall").querySelector('[data-g="' + k + '"]');
  function machine(){
    const at = $("g-slot"), strip = h("div", "reel__s", cell(AR.GAMES[4]), cell(AR.GAMES[5])), reel = h("div", "reel", el("i", "reel__p"), el("i", "reel__p"), strip), t = el("h2", null, "Can't decide?"), p = el("p", null, "Let the machine do it."), b = h("div", "sm__b"), live = el("span", "sr"), box = h("div", "sm", reel, h("div", null, t, p, b), live), bulbs = h("i", "bulbs", svg([0, 1, 2, 3].map(() => '<rect width="100%" height="100%" rx="19"/>').join(""), 1, 1)); bulbs.firstChild.removeAttribute("viewBox"); reel.setAttribute("aria-hidden", "true"); live.setAttribute("role", "status");
    const go = AR.btnIco("dice", "Pick one for me", "btn is-go", spin); b.append(go); box.append(bulbs); at.replaceChildren(box); const lamps = () => { try { const r = [...bulbs.querySelectorAll("rect")], n = Math.round(r[0].getTotalLength() / 40); if (n) r.forEach(x => x.setAttribute("pathLength", n * 40)); } catch (_) {} }; lamps(); addEventListener("resize", lamps);      /* a whole number of bulbs, so none is cut at the corner */
    const mid = () => (reel.clientHeight - strip.firstChild.offsetHeight) / 2, put = i => "translateY(" + (mid() - i * (strip.firstChild.offsetHeight + 6)) + "px)"; strip.style.transform = put(0);
    addEventListener("resize", () => { if (!turning) strip.style.transform = put(0); });
    async function spin(){
      if (turning) return; turning = true; const left = SEVEN.filter(g => !done(g.k) && g !== spun), more = left.length ? left : SEVEN.filter(g => !done(g.k)), pool = more.length ? more : AR.GAMES.filter(g => g.kind === "picks" && g !== spun), to = pool[Math.floor(Math.random() * pool.length)], n = 25;
      at.classList.remove("is-won"); box.classList.add("is-run"); b.querySelectorAll("button").forEach(x => { x.disabled = true; }); t.textContent = "Spinning"; p.textContent = "No take backs."; document.querySelectorAll(".is-lit").forEach(x => x.classList.remove("is-lit", "is-it"));
      const road = []; while (road.length < n) road.push(...AR.shuffle(AR.GAMES)); road.length = n; if (road[n - 1] === to) road[n - 1] = AR.GAMES.find(g => g !== to && g !== road[n - 2]); road[0] = spun || AR.GAMES[4]; const all = road.concat(to, AR.shuffle(AR.GAMES)[0]); strip.replaceChildren(...all.map(cell));
      if (!AR.CALM.matches && strip.animate){
        const run = strip.animate([{transform:put(0), easing:"cubic-bezier(.2,.55,.12,1)"}, {transform:put(n + .13), offset:.93, easing:"ease-out"}, {transform:put(n)}], {duration:2500, fill:"forwards"}); let was = -1;
        const watch = () => { if (run.playState !== "running") return; const y = new DOMMatrix(getComputedStyle(strip).transform).m42, i = Math.max(0, Math.min(n, Math.round((mid() - y) / (strip.firstChild.offsetHeight + 6)))); if (i !== was){ was = i; AR.buzz(5); document.querySelectorAll(".is-lit").forEach(x => x.classList.remove("is-lit")); const q = tileOf(all[i].k); if (q) q.classList.add("is-lit"); } requestAnimationFrame(watch); }; requestAnimationFrame(watch);
        await run.finished.catch(() => {}); run.cancel();
      }
      strip.replaceChildren(cell(to), cell(all[n + 1])); strip.style.transform = put(0); spun = to; turning = false; box.classList.remove("is-run"); at.classList.add("is-won"); document.querySelectorAll(".is-lit").forEach(x => x.classList.remove("is-lit")); const tile = tileOf(to.k); if (tile){ tile.classList.add("is-lit", "is-it"); setTimeout(() => tile.classList.remove("is-lit", "is-it"), 3200); }
      t.textContent = to.name; p.textContent = to.text; live.textContent = "The machine says " + to.name + "."; const again = btn("", "btn btn--ghost is-again", spin); again.append(ico("dice")); name(again, "Spin again"); const play = link(to.path, "btn is-go", "Play it"); b.replaceChildren(play, again); play.focus({preventScroll:true}); AR.buzz([20, 40, 30]); AR.confetti(46);
    }
  }

  /* ---------- the hall ---------- */
  /* two sizes of a poster: wide with something true about you on it, and tall with the sticker breaking out of the frame. The sticker has its own room, so it never touches the name */
  const wide = (g, v) => { const a = link(g.path, "gw tile--" + g.k, h("span", "gw__s", sticker(g.k)), h("span", "gw__t", el("b", null, g.name), el("small", null, g.text), v ? h("span", "gw__v", ...v) : null), h("span", "ggo", ico("next"))); a.dataset.g = g.k; return lean(a); };
  const tall = (g, v) => { const a = link(g.path, "gt gt--s tile--" + g.k, h("span", "gt__a", h("span", "gt__s", sticker(g.k)), el("b", null, g.name), el("small", null, g.text), v ? h("span", "gw__v", ...v) : null)); a.dataset.g = g.k; return lean(a); };
  const BIG = ["slips", "streak"], kind = k => AR.GAMES.filter(g => g.kind === k);
  function poster(){
    const now = AR.now(), rows = LG.map(l => { const list = (S.boards || []).filter(b => b.league === l && b.knockout), b = list.filter(x => Date.parse(x.first_at) > now).sort((x, y) => Date.parse(x.first_at) - Date.parse(y.first_at))[0], on = list.find(x => Date.parse(x.first_at) <= now); return b || on ? {l, b:b || on, live:!b} : null; }).filter(Boolean);
    const box = h("span", "poster__b" + (rows.length === 1 ? " is-one" : ""), ...rows.map(({l, b, live}) => { const n = el("b"); if (!live) AR.count(n, b.first_at, boards); return h("span", "kob", STK.ball(l), h("span", null, l.toUpperCase() + " " + b.name, el("small", null, live ? "First game started " + AR.short(b.first_at) : "First game " + AR.whenZ(b.first_at))), live ? h("em", null, el("i", "livedot"), "Live") : n); }));
    if (!rows.length) box.append(h("span", "kob", ico("cal"), h("span", null, S.boards ? "Next board soon" : "Two ways to play", el("small", null, "NFL once a week. NBA four nights a week.")), ""));
    const a = link("/knockout", "poster", h("span", "poster__a", STK.island(["ex-a", "ex-b", "ex-c", "ex-d", "ex-e"], 14)), el("span", "poster__n", "Knockout"), el("span", "poster__p", "Everybody picks 3. The worst scores get exiled."), box, h("span", "btn is-go btn--loud", rows.some(r => !r.live) ? "Make your picks" : "Step inside")); a.dataset.g = "knockout"; AR.fill("g-ko", a);
  }
  function picks(){
    const m = S.me || {}, r = (m.records && m.records.streak) || {run:0, best:0}, coins = m.coins === undefined ? 1000 : m.coins, st = {slips:() => m.open ? [STK.coin(), el("b", null, String(m.open)), m.open === 1 ? "slip in play" : "slips in play"] : [STK.coin(), el("b", null, AR.num(coins)), "coins"], streak:() => r.run ? [STK.flame(r.run), el("b", null, String(r.run)), "in a row. Best " + r.best] : r.best ? [h("i", "is-out", STK.flame(0)), "Your best is ", el("b", null, String(r.best))] : [h("i", "is-out", STK.flame(0)), "Start your first run"], pickem:() => { const v = AR.store.get("pickem") || {}, t = Object.values(v.t || {}), won = t.reduce((a, x) => a + (Number(x.w) || 0), 0), lost = t.reduce((a, x) => a + (Number(x.l) || 0), 0), open = Object.values(v.s || {}).filter(z => z && !z.r).reduce((a, z) => a + Object.keys(z.p || {}).length, 0), balls = [STK.ball("nfl"), STK.ball("nba")];      /* the shape is on top of pickem.js */
      return open ? [...balls, el("b", null, String(open)), open === 1 ? "pick in" : "picks in"] : won || lost ? [...balls, h("span", null, "You ", el("b", null, String(won)), ", books ", el("b", null, String(lost)))] : null; }};
    AR.fill("g-picks", ...kind("picks").map(g => (BIG.includes(g.k) ? wide : tall)(g, st[g.k] && st[g.k]())));
  }
  function daily(){
    const locker = AR.store.get("locker") || {}, packs = (locker.day === AR.day() ? 0 : 1) + (Number(locker.extra) || 0), opened = !packs;      /* the shape is on top of cards.js */
    AR.fill("g-daily", ...AR.GAMES.filter(g => g.kind === "daily").map(g => {
      const top = best(g.k), st = h("div", "gt__l"), a = link(g.path, "gt__a", h("span", "gt__s", sticker(g.k)), el("b", null, g.name), el("small", null, g.text));
      if (g.k === "cards") st.append(name(link(g.path, "gl gl--one" + (opened ? " is-done" : ""), opened ? "Opened today" : packs > 1 ? packs + " packs waiting" : "Free pack", opened ? h("span", "gl__k", ico("check")) : null), opened ? "Packs. Opened today" : "Packs. " + (packs > 1 ? packs + " packs are waiting" : "Your free pack is waiting")));
      else LG.forEach(l => { const p = got(g.k, l), miss = p === 0; st.append(name(link(g.path + "?league=" + l, "gl" + (p === null ? "" : miss ? " is-miss" : " is-done"), STK.ball(l), p === null ? l.toUpperCase() : el("b", p > 999 ? "is-long" : null, AR.num(p)), p === null ? null : h("span", "gl__k", ico(miss ? "x" : "check"))), g.name + ", " + l.toUpperCase() + (p === null ? ". Not played yet" : ". Played today, " + AR.plural(p, "point")))); });
      const t = h("article", "gt tile--" + g.k, a, top ? h("span", "gt__m", ico("star"), "Best ", el("b", null, AR.num(top))) : null, st); t.dataset.g = g.k; return lean(t);
    }));
  }
  function more(){
    AR.fill("g-friends", ...kind("friends").filter(g => g.k !== "knockout").map(g => tall(g))); AR.fill("g-iq", ...kind("chat").filter(g => g.k === "iq").map(g => wide(g))); ["play", "live", "chat", "read"].forEach(k => AR.fill("g-" + k, ...kind(k).filter(g => g.k !== "iq").map(g => tall(g))));
    AR.fill("g-around", ...[["scores", "Scores"], ["lines", "Lines"], ["players", "Players"], ["ranks", "Ranks"]].map(([k, t]) => link("/" + k, "ga", sticker(k), t)));
  }

  /* ---------- finding one: a chip shows one kind, a word shows every game that knows it. The address remembers the chip, so the back button comes back to it ---------- */
  const KINDS = [["", "All"], ["friends", "Friends"], ["picks", "Picks"], ["daily", "Daily"], ["play", "Quick"], ["live", "Live"], ["chat", "Chat"], ["read", "Read"]], ALSO = {knockout:"survivor pool group week exile", duel:"one versus friend head to head bet dare", draft:"snake team fantasy", slips:"parlay over under props coins", streak:"run row", pickem:"pick em winners spread week", playoffs:"bracket seeds standings", mystery:"wordle guess who", wrongguy:"stats blind", grid:"immaculate boxes", higher:"lower more less", path:"career teams jerseys", huddle:"connections groups words", five:"budget lineup", cards:"packs locker collect", kick:"field goal football wind", threes:"basketball shoot hoop", call:"live drive play", bingo:"card tv", squares:"super bowl boxes grid", tv:"screen big party", iq:"quiz trivia test", tiers:"rank ranking list", wheel:"punishment spin loser names", rookie:"jersey name card photo", trade:"swap players machine", island:"exiled out", group:"chat table friends", rundown:"stories news recap highlights", paper:"news newspaper headlines"};
  let cur = "";
  function show(k, quiet){
    cur = KINDS.some(x => x[0] === k) ? k : ""; const q = $("g-q").value.trim().toLowerCase(), main = $("main"), hits = q ? AR.GAMES.filter(g => q.split(/\s+/).every(w => (g.name + " " + g.text + " " + g.kind + " " + (ALSO[g.k] || "") + (g.k === "kick" ? " nfl" : g.k === "threes" ? " nba" : " nfl nba")).toLowerCase().split(/[^a-z0-9]+/).some(x => x.startsWith(w)))) : [];
    main.classList.toggle("is-find", !!(q || cur)); main.classList.toggle("is-q", !!q); $("g-hall").hidden = !!q; $("g-hall").querySelectorAll("section").forEach(n => { n.hidden = !!cur && n.dataset.kind !== cur; }); $("g-chips").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(!q && b.dataset.k === cur)));
    AR.fill("g-found", ...(q ? hits.length ? hits.map(g => wide(g)) : [h("div", "none", STK.empty("search"), el("h3", null, "Nobody by that name"), el("p", null, "Try quiz, cards, live or trade."), btn("Show all games", "btn", () => { $("g-q").value = ""; show(""); }))] : []));
    if (!quiet){ const u = new URL(location.href); if (cur) u.searchParams.set("kind", cur); else u.searchParams.delete("kind"); try { history.replaceState(history.state, "", u); } catch (_) {} }
  }
  function finder(){
    AR.fill("g-chips", ...KINDS.map(([k, t]) => { const b = btn(t, "gchip", () => { AR.buzz(8); $("g-q").value = ""; show(cur === k ? "" : k); }); b.dataset.k = k; if (!k) b.append(el("small", null, String(AR.GAMES.length))); return b; }));
    $("g-q").addEventListener("input", () => show(cur, true)); $("g-q").addEventListener("keydown", e => { if (e.key === "Enter"){ const a = $("g-found").querySelector("a"); if (a) a.click(); } }); show(EX.q.get("kind") || "", true);
  }

  /* ---------- reading ---------- */
  const draw = () => { punch(); picks(); daily(); };
  async function load(){ try { S.me = await AR.arcade("me"); S.err = ""; } catch (e) { S.err = e.message; } draw(); }
  async function boards(){ try { const d = await EX.call("knockout", {action:"lines"}, true); if (d.now) AR.skew = Math.abs(Date.parse(d.now) - Date.now()) > 90e3 ? Date.parse(d.now) - Date.now() : 0; S.boards = d.boards || []; } catch (_) { S.boards = S.boards || null; } poster(); }
  $("g-tags").replaceChildren(AR.tag([ico("cal"), new Intl.DateTimeFormat("en-US", {weekday:"long", month:"long", day:"numeric", timeZone:"UTC"}).format(new Date(AR.day() + "T12:00:00Z"))]), AR.tag("Always free"));
  more(); finder(); machine(); load(); boards();
  addEventListener("pageshow", e => { if (e.persisted){ load(); boards(); } });      /* back from a game: the card has to show the new hole */
  let away = 0; document.addEventListener("visibilitychange", () => { if (document.hidden) away = Date.now(); else if (away && Date.now() - away > 20e3){ load(); boards(); } });
})();
