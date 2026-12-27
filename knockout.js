/* The knockout: one board for everybody, three taps, and the worst scores go home. NFL once a week, NBA on Monday, Wednesday, Friday and Sunday.
   The server decides every score and every exile. This page shows it, and keeps picks on this device until there is an
   account to put them in. The board comes first and the phone number last, on purpose. The parts and the words are the kit's (arena.js). */
(function(){
  "use strict";
  const {$, el, call} = EX, {h, btn, btnIco, ico, names, plural, pct, when, whenZ} = AR, PATH = "/knockout", NEED = 3, ROW = 66, GAP = 52, MIN = 60e3;
  let sport = AR.league(), code = String(EX.q.get("code") || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);      /* the invite in the address, until this player is in that group */
  if (EX.q.get("league")) AR.league(sport);
  const link = c => { const q = [c && "code=" + c, sport === "nba" && "league=nba"].filter(Boolean).join("&"); return PATH + (q ? "?" + q : ""); };      /* back to this page, with the invite and the league still in the address */
  const linkOf = g => AR.invite(g && g.code, sport === "nba");      /* the one for the chat. Sent on an NBA night it opens on the NBA board */
  let S = null, at = 0, old_ = false;        /* the server's last answer, when it came, and whether it is too old to call it live */
  let mine = [], edit = false, busy = false; /* what is tapped right now, and whether picks are being changed */
  let guess = null, asked = 0;
  const box = {get:k => AR.store.get("ko_" + k), set:(k, v) => AR.store.set("ko_" + k, v)}, own = k => k + (sport === "nba" ? "_nba" : "");      /* each sport keeps its own picks */
  const ask = (action, body, open) => call("knockout", Object.assign({action}, sport === "nba" ? {sport} : {}, body), open);
  const nb = t => String(t).replace(/(\d) ([ap]m)/g, "$1\u00a0$2").replace(/([ap]m) ([A-Z]{2,4})/g, "$1\u00a0$2");      /* "7 am PT" stays on one line */
  /* What a screen reader says stands inside the button and not over it, so somebody who talks to their phone can say the words they see. */
  const spoken = (b, words) => { b.removeAttribute("aria-label"); [...b.children].forEach(x => x.setAttribute("aria-hidden", "true")); b.append(el("span", "sr", words)); return b; };
  const dice = words => AR.rng(words + " " + (S && S.board ? S.board.id : "")), one = (words, list) => list[Math.floor(dice(words)() * list.length)];      /* the same joke for everybody in the group */

  /* ---------- lines and picks ---------- */
  const line = id => S.board.lines.find(l => l.id === id), started = l => AR.now() >= Date.parse(l.starts), free = l => !AR.shut_(l), has = () => !!(S.me && S.me.picks.length);
  const sideOf = id => { const p = mine.find(x => x.l === id); return p ? p.s : null; }, hitOf = (l, s) => !l.result ? null : l.result === "void" ? .5 : l.result === s ? 1 : 0;
  const canPick = () => { const b = S.board; if (!b || b.status !== "open") return false; const n = b.lines.filter(free).length; return has() ? n > 0 && S.me.picks.some(p => !started(line(p.l))) : n >= NEED; };
  const tapping = () => canPick() && (edit || !has()), keep = () => box.set(own("picks"), S.board ? {b:S.board.id, picks:mine, guess} : null);
  const live = () => !!(S && S.board && S.board.status === "open" && AR.now() >= Date.parse(S.board.first_at));
  const till = () => { const b = S && S.board, n = AR.now(); return !b || b.status !== "open" ? "" : [b.first_at, b.shut_at].find(x => Date.parse(x) > n) || ""; };      /* when friends have to be in: the first kickoff, after that the last call. Never a time that is over */
  const lastOf = l => { const v = AR.view(l); return l.kind === "total" ? v.last : l.kind === "spread" ? l.who : v.last; };
  const sayPick = (l, s) => l.kind === "spread" ? (s === "a" ? "Will " : "Won't ") + l.what : AR.word(l, s) + " " + l.line + " " + AR.stat(l.what);

  /* ---------- talking to the server ---------- */
  const where = () => code ? {code} : box.get("group") ? {group:box.get("group")} : {};
  async function load(quiet){
    const turn = ++asked;
    try {
      const w = where(); let out = await ask("load", w, true); if (turn !== asked) return;
      if (w.group && !out.group && out.me){ box.set("group", null); out = await ask("load", {}, true); if (turn !== asked) return; }      /* not in that group any more */
      const old = quiet && !AR.open() ? zones() : null; take(out); seen(); if (old) crossed(old);
    } catch (e) { if (turn === asked && (!quiet || !S)){ $("k-wait").hidden = true; $("k-page").hidden = !S; $("k-oops").hidden = !!S; $("k-oops-d").textContent = why(e); if ($("k-oops").firstChild.tagName !== "svg") $("k-oops").prepend(STK.empty("oops")); if (S) AR.toast(why(e), true); }
      else if (turn === asked && live()){ dispatchEvent(new Event("exile:quiet")); if (Date.now() - at > 75e3 && !old_){ old_ = true; paint(); } }      /* games are on and nothing has come for a while: say how old the numbers are */
     }
    pace();
  }
  const tapping0 = () => !!(S && S.board && tapping() && mine.length);
  function take(out, fresh){
    const old = S && S.board && S.board.id, had = tapping0(), before = S && S.me && S.board ? new Map(S.board.lines.map(l => [l.id, l.result])) : null, odds = S && S.group ? S.group.chance : null; S = out; at = Date.now(); old_ = false; AR.skew = Date.parse(out.now) - at;
    if (S.group){ box.set("group", S.group.id); if (code){ code = ""; history.replaceState(null, "", PATH); } }
    if (S.me && window.EXILE.setSignedIn) window.EXILE.setSignedIn(true);
    if (has()) box.set(own("mine"), {b:S.board.id, at:Date.now(), picks:S.me.picks.map(p => { const l = line(p.l), v = l && AR.view(l); return l && {b:S.board.id, l:l.id, s:p.s, league:sport, kind:l.kind, who:l.who, label:l.label, t:l.card ? l.card.t : l.kind === "spread" ? v.mine : (l.teams || [])[0], num:l.card ? l.card.n : "", teams:l.teams, starts:l.starts, what:l.kind === "prop" ? AR.stat(l.what) : l.what, say:l.kind === "spread" ? AR.word(l, p.s) : AR.word(l, p.s) + " " + l.line}; }).filter(Boolean)});      /* a copy for the scores page */
    const top = document.querySelector("[data-guy]"), face = S.me ? S.me.id + (S.me.avatar || "") : ""; if (S.me && top && top.dataset.face !== face){ top.dataset.face = face; top.replaceChildren(AR.guy({id:S.me.id, avatar:S.me.avatar})); }      /* the kit draws it on load, but not after signing in here */
    if (S.board && (fresh || !had || old !== S.board.id)){
      const kept = box.get(own("picks")), ok = kept && kept.b === S.board.id ? kept : null, nba = sport === "nba";
      mine = has() ? S.me.picks.slice() : ok ? ok.picks.filter(p => line(p.l) && free(line(p.l))).slice(0, NEED) : [];
      guess = S.me && S.me.guess !== null ? S.me.guess : ok && ok.guess !== null ? ok.guess : (nba ? 214 : 38) + Math.floor(Math.random() * (nba ? 25 : 17));      /* everybody starts from a different number */
    } else if (S.board) mine = mine.filter(p => { const l = line(p.l); return l && (free(l) || (S.me && S.me.picks.some(x => x.l === p.l && x.s === p.s))); });      /* tapped, not saved, and closed since */
    if (!canPick()) edit = false; paint(); if (before && old && S.board && S.board.id === old && S.me && S.board.status === "open") cheer(before, odds);
  }
  /* The needle moved while the big moment stood in front of it. So it goes back in the dark, and moves again when everybody can see it */
  const again = odds => { const g = document.querySelector(".gauge"), turn = x => S.board.final && S.group && S.group.state !== "out" ? 1 - x : x; if (!g || !S.group || !Number.isFinite(odds) || !Number.isFinite(S.group.chance) || Math.abs(odds - S.group.chance) < .005 || AR.CALM.matches) return () => {}; const was = turn(odds), p = turn(S.group.chance), v = g.querySelector(".gauge__v"), n = g.querySelector(".gauge__n"), hold = () => { v.style.transition = "none"; g.style.setProperty("--v", was); n.textContent = pct(was); }, t = setTimeout(hold, 900); return () => { clearTimeout(t); if (!g.isConnected) return; hold(); requestAnimationFrame(() => requestAnimationFrame(() => { v.style.transition = ""; g.style.setProperty("--v", p); AR.buzz(14); AR.roll(n, was * 100, p * 100, x => x === p * 100 ? pct(p) : Math.round(x) + "%"); })); }; };
  /* One of your three landed while you were watching. */
  function cheer(before, odds){
    const news = S.me.picks.map(p => ({l:line(p.l), v:hitOf(line(p.l), p.s), p})).filter(x => (x.v === 1 || x.v === 0) && !before.get(x.l.id)); if (!news.length) return;
    const hits = S.me.picks.filter(p => hitOf(line(p.l), p.s) === 1).length, done = S.me.picks.filter(p => line(p.l).result).length, good = news.filter(x => x.v === 1);
    if (good.length) AR.boom(hits === NEED ? {title:"3 for 3", text:"Perfect. Go be loud about it.", art:S.me.picks.map(p => AR.pic(line(p.l))), confetti:200} : {title:"That hits", text:lastOf(good[0].l) + ". " + sayPick(good[0].l, good[0].p.s) + ". " + hits + " for " + done + ".", art:[AR.pic(good[0].l)], confetti:90}).then(again(odds));
    else AR.toast(lastOf(news[0].l) + " missed. " + hits + " for " + done + ".", true);
  }
  async function send(body){ const out = await ask("save", Object.assign(S && S.board ? {board:S.board.id} : {}, S && S.group && !code ? {group:S.group.id} : {}, code ? {code} : {}, body)); edit = false; take(out, true); return out; }
  const ping = kind => { if (S && S.me) ask("ping", Object.assign({kind}, S.group ? {group:S.group.id} : {})).catch(() => {}); };
  let seenAt = 0; const seen = () => { if (S.me && !document.hidden && Date.now() - seenAt > 30 * MIN){ seenAt = Date.now(); ping("open"); } };      /* counted once a visit: does anyone come back? */
  /* The next board should be up by now, but the prices are late: a clock at 0:00 would look broken. */
  const due = () => !!(S && S.next) && (!S.board || S.board.status === "final") && Date.parse(S.next.opens) <= AR.now();
  /* Every 45 seconds while games are on (scores move once a minute) or a board is due, now and then otherwise, and at once when the page comes back into view. */
  let timer = null;
  function pace(){ clearTimeout(timer); if (document.hidden) return; timer = setTimeout(() => (busy || AR.busy || AR.open() ? pace() : load(true)), live() || due() ? 45e3 : 3 * MIN); }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - at > 15e3 && !busy && !AR.busy && !AR.open()) load(true); else pace(); });
  /* No answer at all: said in our own words, and that nothing is lost (kept: the picks are on this phone until they are in). */
  const why = (x, kept) => !x.status && (navigator.onLine === false || /reach the server/i.test(x.message)) ? "No internet. " + (kept ? "Your 3 are safe on this phone. " : "") + "Try again." : x.message;
  /* What went wrong stands right above the button, where the thumb is. Both are on the screen then, and so is what comes after them (more). */
  const near = (st, go, more) => { const say = st.say; st.say = (t, bad) => { say(t, bad); if (t) [bad && more, go].forEach(n => n && n.scrollIntoView({block:"nearest"})); }; return st; };
  const fail = x => { if (x.status === 409){ box.set(own("picks"), null); mine = []; edit = false; AR.shut(); scrollTo(0, 0); AR.toast("There is a new board. Here it is.", true); load(); return true; } return false; };

  /* ---------- the page. A part is drawn again only when what it shows has changed, so nothing blinks every 45 seconds ---------- */
  const parts = {};
  function part(id, sig, make){
    const n = $(id); if (sig === null){ parts[id] = null; n.hidden = true; n.replaceChildren(); return n; }
    const s = JSON.stringify(sig); n.hidden = false; if (parts[id] === s) return n; const isNew = !parts[id]; parts[id] = s; n.replaceChildren(...make(isNew).flat().filter(Boolean)); return n;
  }
  let first_ = true;      /* the first picture of all: what is above the fold now, the rest a moment later */
  function paint(){
    $("k-wait").hidden = true; $("k-oops").hidden = true; $("k-page").hidden = false; const tap = !!S.board && tapping();
    group(tap); head(tap); card(); life(tap); hand(tap); reminder(tap); acts(tap); list(tap); doors(tap); start(tap); board(tap); past(tap); bar(tap); const rest = t => { demo(t); later(t); }; if (first_) (window.requestIdleCallback || setTimeout)(() => S && rest(!!S.board && tapping()), window.requestIdleCallback ? {timeout:900} : 200); else rest(tap); first_ = false;
    document.body.classList.toggle("has-tray", !$("k-bar").hidden); $("k-duo").classList.toggle("duo", tap); $("k-cols").classList.toggle("is-tap", tap); $("k-cols").classList.toggle("is-lone", (early(tap) || (!tap && has() && !!till() && !begun())) && lonely()); const lone = !tap && $("k-list").hidden && $("k-past").hidden; $("k-cols").classList.toggle("is-one", lone && !!S.board); $("k-cols").classList.toggle("is-bare", lone && !S.board); $("k-cols").classList.toggle("is-on", !tap && live() && has()); $("k-cols").classList.toggle("is-big", !!S.group && S.group.players > 12);
    const main = $("main").classList; main.toggle("is-inv", !!S.invite && !S.group); document.body.classList.toggle("is-guest", tap && !!S.invite && !S.me); main.toggle("is-quick", tap && !!S.group && !edit);
  }
  const clock = (iso, cls) => { const n = AR.count(el("b", cls), iso, () => setTimeout(() => load(true), 1500)); return n; };

  /* who asked you here, or the group you are looking at */
  function group(tap){
    const g = S.group, v = S.invite;
    part("k-group", g ? [g.id, g.name, g.players, g.state] : v ? [v.name, v.names, v.looks, v.late, v.players, v.by, !!tap] : null, () => {
      if (g){ const all = (g.rows || []).concat(g.exile || []), f = h("span", "guys", ...all.slice(0, 3).map(r => AR.guy(r, "happy"))), b = btn("", "kg__name", menu); b.append(f, h("span", "kg__t", el("b", null, g.name), el("small", null, plural(g.players, "player"))), ico("chev")); spoken(b, g.name + ", " + plural(g.players, "player") + ". Open the group menu"); return [h("div", "kg", b, btnIco("add", "Invite", "btn btn--small", () => invite("share")))]; }
      const by = v.by || "A friend", all = v.names.map((n, i) => ({name:n, id:(v.looks || [])[i]})), k = all.findIndex(x => x.name === by), L = [k < 0 ? {name:by} : all[k]].concat(all.filter((x, i) => i !== k)), room = v.players > 5 ? 4 : 5, more = v.players - Math.min(L.length, room), seat = (n, name, cls) => h("span", "kin__g" + (cls || ""), n, el("small", null, name)), p = el("p"); p.append(el("b", null, by), " put you in ", el("b", null, v.name), ".");
      const seats = h("div", "kin__f", ...L.slice(0, room).map((x, i) => seat(AR.guy(x, i ? "happy" : "smug"), first(x.name))), more > 0 ? seat(el("i", "kin__n n", "+" + more), "more") : null, seat(el("i", "kin__n kin__you n", "?"), "You")); seats.setAttribute("aria-hidden", "true");
      return [h("div", "kin pan", p, el("small", "kin__s", tap && v.late ? S.board.final ? "This is their last round. You play along from exile." : "They already started, so you start in exile." : v.players > 1 ? v.players + " in so far. " + (tap ? "Pick 3 and you're in." : "One seat is empty.") : "You would be the second one in."), seats)];
    });
  }

  /* In exile without ever having been in: somebody who joined while the others were already playing. Nothing is "back" for them. */
  const debut = g => { const me = g && g.state === "out" && (g.rows || []).concat(g.exile || []).find(x => x.me); return !!me && !(g.past || []).some(r => r.cut.concat(r.ghosts).includes(me.name)); };
  const KICK = () => sport === "nba" ? "Tip off" : "Kickoff";
  /* Somebody new who came through a link: the 20 second story, which leads back to this invite. Whoever knows Exile gets the rules. */
  const knows = () => !!S.me || document.documentElement.classList.contains("has-acct") || !!box.get("toured"), tour = v => { const a = el("a", "linkbtn kinline knew20", "New here? 20 seconds."), q = new URLSearchParams({code:code || v.code}); if (v.by) q.set("from", v.by); a.href = "/how?" + q; a.addEventListener("click", () => box.set("toured", 1)); return a; };
  /* nothing to play: he sleeps, with the ball of the league that was picked */
  const nap = () => sport === "nba" ? h("span", "knap", STK.empty("games"), STK.ball("nba")) : STK.empty("games");

  /* Friday after a Thursday game: the board has started, but nothing is on until this moment. "" while a game is on, or when none is left */
  const gap = () => { const l = (S.board && S.board.lines) || []; return l.some(x => x.now && x.now.state === "in") ? "" : l.filter(x => !x.result && Date.parse(x.starts) > AR.now()).map(x => x.starts).sort()[0] || ""; };
  /* no next board on the list: the season is done, or a new one is on and its first board is not up yet */
  const shut = () => { const m = +AR.day().slice(5, 7); return !!AR.off(sport) || (sport === "nba" ? m > 5 && m < 10 : m > 1 && m < 9); }, ended = () => shut() ? "The season is over." : "No board right now.", rested = () => (AR.off(sport) ? AR.off(sport) + " Then a new run starts" : shut() ? "A new run starts next season" : "The next one starts a new run") + ", with everybody back in.";
  /* the top: what is going on, in one loud line */
  function head(tap){
    const b = S.board, g = S.group, me = S.me, final = b && b.final, nx = S.next, over = b && b.status === "final", late_ = due(), soon = nb(!nx ? "" : late_ ? "The board goes up any minute now and shows up here by itself." : sport === "nba" ? nx.name + "'s board opens at " + AR.time(nx.opens) + (AR.ZONE ? " " + AR.ZONE : "") + "." : nx.name + " opens " + whenZ(nx.opens) + "."), early = b && AR.now() < Date.parse(b.first_at);
    if (S.lost){ AR.toast(S.lost, true); S.lost = null; }
    const down = () => !nx ? null : late_ ? h("div", "kdown", el("small", null, nx.name + "'s board"), el("b", "n", "Any minute")) : h("div", "kdown", el("small", null, nx.name + " board opens in"), clock(nx.opens, "n"));
    const round = b && b.of > 1 ? (sport === "nba" ? "Night " : "Round ") + b.no + " of " + b.of : "", chips = tap || !b ? [b && AR.tag(b.name, "ice"), round && AR.tag(final ? "The final" : round, final ? "gold" : "opt"), tap && AR.tag([ico("clock"), early ? KICK() + " in " : "Last call in ", clock(early ? b.first_at : b.shut_at)])].filter(Boolean) : [AR.tag(b.name, "ice"), over ? AR.tag("Final") : live() ? old_ ? AR.tag("Scores from " + AR.time(new Date(at + AR.skew))) : gap() ? null : AR.tag([el("i", "livedot"), "Live"]) : null, round && AR.tag(final ? "The final" : round, final ? "gold" : "")].filter(Boolean);
    const H = (o, title, ...sub) => part("k-head", ["h", title, o.k || "", sub.map(x => x && x.textContent !== undefined ? x.textContent : x), b && b.id, over, live(), !!tap, old_], isNew => [h("header", "hero khero" + (o.cls ? " " + o.cls : ""), chips.length ? h("div", "tags hero__tags", ...chips) : null, h("div", "hero__in", h("div", "hero__t", AR.loud(el("h1"), title), sub.some(Boolean) ? h("p", "sub", ...sub) : null), h("span", "hero__s", o.art || AR.sticker("knockout"))), (typeof o.foot === "function" ? o.foot() : o.foot) || null)]);
    const id = me ? me.id : "you", isle = () => STK.island([id], 1);
    if (!b){ const nba = sport === "nba", swap = () => $("k-sport").querySelector('[aria-pressed="false"]').click(); return H({art:nap(), foot:h("div", "kwait", down(), btnIco("next", nba ? "Pick NBA slips" : "Play the NBA board", "btn is-go kwait__b", nba ? () => { location.href = "/slips?league=nba"; } : swap), nba ? btn("Play the NFL board", "linkbtn kwait__o", swap) : null)}, nx ? (sport === "nba" ? "Next night: " + nx.name + "." : "Next up: " + nx.name + ".") : ended(), nx ? (nx.new_run ? "A new run starts and everybody is back in. " : "") + "Ten close calls, three taps. " + soon : rested()); }
    if (tap){
      if (edit) return H({k:"edit", foot:btn("Never mind, keep my 3", "linkbtn kback", back)}, "Swap your picks.", "Tap one to drop it, then tap another. Each pick locks when its game starts.");
      if (g && g.state === "out"){ const nu = debut(g); return H({art:isle()}, "You're in exile. " + (g.final ? "Play for pride." : nu ? "Pick your way in." : "Pick your way back."), g.final ? "This is the final, so nobody gets back in. The next run starts with everybody, you too." : "Tap 3. The best score in exile gets " + (nu ? "in." : "back in.")); }
      const n = g ? g.rows.length : 0, wait = g ? g.waiting : [], v = g ? null : S.invite, late = v && v.late;
      return H({cls:g && n > 1 ? "is-quick" : S.invite ? "is-inv" : ""}, late ? final ? "Pick 3. Play for pride." : "Pick 3. Play your way in." : final ? "Pick 3. One wins it all." : "Pick 3. Don't get exiled.", n > 1 ? n + " in, " + (final ? "one wins" : plural(g.cut, "goes home", "go home")) + "." + (wait.length ? " Also waiting on " + names(wait.map(first), 4) + "." : " Everyone is waiting on you.") : v ? late ? final ? "Tap 3 below. The next run starts with everybody, you too. " : "Tap 3 below. The best score in exile gets in. " : "Worst scores go home. " : "Over or under? Tap 3. Worst scores go home.", v ? knows() ? btn("How it works", "linkbtn kinline", how) : tour(v) : null);
    }
    if (over){
      const r = g && g.counted ? g.rows.concat(g.exile).find(x => x.me) : null, next = nx ? soon : "";
      if (!r){ const n = has() ? S.me.picks.reduce((x, p) => x + hitOf(line(p.l), p.s), 0) : null; return H({art:n === null ? nap() : n >= 2 ? STK.guy("smug", id) : STK.guy("sad", id), foot:() => h("div", "kwait", down(), shut() ? null : btnIco("slip", "Pick 3 for coins", "btn is-go kwait__b", () => { location.href = "/slips" + (sport === "nba" ? "?league=nba" : ""); }))}, n !== null ? "You hit " + n + " of " + S.me.picks.length + "." : nx ? (/championships$/i.test(b.name) ? "The title games are over." : b.name + " is over.") : ended(), next || rested()); }
      const T = {stay:["You're still in.", STK.shield, "is-good"], win:["You won it all.", STK.trophy, "is-gold"], cut:["You got exiled.", () => h("span", "kstamp", STK.guy("sad", id), STK.stamp("Exiled")), "is-bad"], ghost:["No picks. You got exiled.", () => h("span", "kstamp", STK.guy("sleep", id), STK.stamp("Exiled")), "is-bad"], lost:[r.hits > 1 ? "So close." : "Not your " + (sport === "nba" ? "night." : "week."), () => STK.guy("sad", id), ""], back:[(g.past || []).some(x => x.cut.concat(x.ghosts).includes(r.name)) ? "You're back in." : "You're in.", () => STK.badge("back", true), "is-good"], exile:["Still in exile.", isle, ""]}[r.how] || ["It's over.", isle, ""];
      const said = (r.hits === NEED ? "3 for 3. " : r.picked ? r.hits + " for " + r.picks.length + ". " : "") + tied(r, g, b), seenKey = b.id + g.id;
      H({art:T[1](), cls:T[2], k:r.how, foot:() => brag(r, g, b, id)}, T[0], said + (g.result && g.result.champion ? "A new run starts next, with everybody back in. " : r.now === "in" ? "" : "Best score in exile gets back in. ") + next);
      if (box.get(own("over")) !== seenKey){ box.set(own("over"), seenKey); if (g.result && showable(g) && !AR.CALM.matches) return void setTimeout(() => night(r, g, b, said), 40); const big = {stay:["Safe", STK.shield()], win:["Champion", STK.trophy()], back:["Back in", STK.badge("back", true)]}[r.how]; if (big) AR.boom({title:big[0], text:said.trim(), art:[big[1]], confetti:r.how === "win" ? 220 : 90}); }
      return;
    }
    if (live()){
      if (g && has() && g.chance !== null && g.players > 1) return danger(chips);      /* alone in a group nobody can send you home */
      if (has()){ const n = S.me.picks.filter(p => hitOf(line(p.l), p.s) === 1).length, d = S.me.picks.filter(p => line(p.l).result).length; return H({art:STK.guy(n && n === d ? "smug" : d > n ? "panic" : "hope", id)}, d ? n + " for " + d + " so far." : "Your 3 are in.", !begun() ? "Your first one starts " + AR.when(S.me.picks.map(p => line(p.l).starts).sort((x, y) => Date.parse(x) - Date.parse(y))[0]) + "." : (gap() ? "The next game is " + AR.when(gap()) + "." : "Games are on.") + " This page keeps up by itself."); }
      if (S.invite) return H({}, "This " + (sport === "nba" ? "night" : "week") + "'s board has closed.", (S.invite.late === false ? "Get in now and you play from the next board on. " : "Get in now and you start in exile. The best score down there gets in. ") + soon);
      if (g) return H({art:isle()}, g.state === "out" ? "You're in exile." : "You didn't pick.", (g.state === "out" ? "This board has closed. The best score in exile gets back in. " : "No picks means exile. You can play your way back. ") + soon);
      return H({art:nap()}, "This board has closed.", soon + " Watch it live below.");
    }
    if (has()){
      const n = g ? g.rows.length : 0, w = g ? g.waiting : [], sub = el("span"); sub.append(n > 1 ? n + " in, " + (final ? "one wins" : plural(g.cut, "goes home", "go home")) + ". " : "", "First game ", el("b", null, nb(whenZ(b.first_at))), ".");
      return H({art:g && g.state === "out" ? isle() : STK.guy("smug", id), foot:h("div", "kdown kdown--big", el("small", null, KICK() + " in"), clock(b.first_at, "n"))}, g && g.state === "out" ? g.final ? "Your 3 are in. Play for pride." : debut(g) ? "Your 3 are locked. Now get in." : "Your 3 are in. Now get back in." : "Your 3 are in.", sub, w.length ? " Still waiting on " + names(w.map(first), 5) + "." : n > 1 ? " Everybody has picked." : "");
    }
    return H({art:nap()}, "This board has closed.", soon);
  }

  /* The first name is enough, unless two people in the group share it. Then the next letter comes too: Chris B and Chris M. */
  function first(n){ const w = String(n || "").split(" "), g = (S && S.group) || {}; return w[1] && (g.rows || []).concat(g.exile || []).filter(r => String(r.name).split(" ")[0] === w[0]).length > 1 ? w[0] + " " + w[1].charAt(0).toUpperCase() : w[0]; }

  /* Same score on both sides of the line: say what decided it, or it looks unfair. */
  function tied(r, g, b){
    const T = b.tie.result, all = g.rows.concat(g.exile), same = L => all.filter(x => x !== r && x.picked && x.hits === r.hits && L.includes(x.how)); if (!r.picked || T === null || T === undefined) return "";
    const up = same({cut:["stay", "win"], lost:["win"], exile:["back"]}[r.how] || []), down = same({stay:["cut"], win:["cut", "lost"], back:["exile"]}[r.how] || []);
    if (up.length) return r.guess === null || r.guess === undefined || up.every(x => x.diff === r.diff) ? "Tied, and they picked first. " : "Sunk by the tiebreaker: you said " + r.guess + ", it was " + T + ". ";
    return !down.length ? "" : down.every(x => x.diff === r.diff) ? "Tied, but you picked first. " : "Saved by the tiebreaker. ";
  }

  /* Your own picture for the chat. The big card below is about whoever got exiled, this one is about you. */
  function brag(r, g, b, id){
    const [label, title, text, art, tone] = {
      stay:["Brag a little", "Still in", r.hits === NEED ? "3 for 3. Hold your applause. Actually, don't." : "Still in. I will not be taking questions.", () => STK.shield(), "green"],
      win:["Brag a lot", "I won it all", "Last one standing. Frame it.", () => STK.trophy(), "gold"],
      back:["Tell them you're back", "Back from exile", "I'm back from exile. I know things now.", () => STK.badge("back", true), "green"],
      cut:["Share your last words", "I got exiled", r.hits ? "I've been exiled. Tell my flame I love it." : "0 for 3. I would like a recount.", () => STK.island([id], 1), "red"],
      ghost:["Share your excuse", "I got exiled", "I forgot to pick. I remembered to get exiled.", () => STK.island([id], 1), "red"],
      lost:["File a complaint", r.hits > 1 ? "So close" : "Not my " + (sport === "nba" ? "night" : "week"), "I want a word with the fourth quarter.", () => STK.guy("sad", id), "blue"],
      exile:["Send a postcard", "Hello from exile", "Exile is nice. Nobody here knows ball either.", () => STK.island([id], 1), "blue"]}[r.how] || []; if (!label) return null;
    return h("div", "kbrag", AR.shareBtn(label, "btn btn--small", {url:linkOf(g), text, done:() => ping("card"), poster:{over:g.name + ", " + b.name, title, sub:text, sticker:art(), tone}}));
  }

  /* One huge number while the games are on: how close to exile (or, in exile and in the last round, how close to the prize). */
  const NSV = "http://www.w3.org/2000/svg", svgel = (t, a) => { const n = document.createElementNS(NSV, t); Object.keys(a).forEach(k => n.setAttribute(k, a[k])); return n; };
  let was = null;
  function danger(chips){
    const g = S.group, b = S.board, out = g.state === "out", good = b.final || out, p = out ? g.chance : b.final ? 1 - g.chance : g.chance, R = g.root, turn = x => pct(good ? 1 - x : x), open = S.me.picks.filter(x => !line(x.l).result).length;
    part("k-head", ["d", p, R, open, chips.length, old_], () => {
      const s = svgel("svg", {viewBox:"0 0 240 134", class:"gauge__s", "aria-hidden":"true"}), arc = "M20 120a100 100 0 0 1 200 0"; const tone = good ? (p >= .5 ? "is-good" : "") : p >= .5 ? "is-bad" : p >= .25 ? "is-warn" : "is-good";
      s.append(svgel("path", {d:arc, class:"gauge__t", pathLength:"100"}), svgel("path", {d:arc, class:"gauge__v", pathLength:"100"})); for (let i = 0; i <= 10; i++){ const a = Math.PI * (1 - i / 10), r1 = 82, r2 = i % 5 ? 77 : 73; s.append(svgel("path", {d:"M" + (120 + r1 * Math.cos(a)).toFixed(1) + " " + (120 - r1 * Math.sin(a)).toFixed(1) + "L" + (120 + r2 * Math.cos(a)).toFixed(1) + " " + (120 - r2 * Math.sin(a)).toFixed(1), class:"gauge__k"})); }
      const num = el("span", "gauge__n n", pct(p)), box = h("div", "gauge " + tone, s, num, el("h1", "gauge__w", out ? debut(g) ? "chance you get in" : "chance you get back in" : b.final ? "chance you win it all" : "chance you get exiled")); box.style.setProperty("--v", was === null ? 0 : was); requestAnimationFrame(() => requestAnimationFrame(() => box.style.setProperty("--v", p)));
      if (was !== null && Math.abs(was - p) > .005 && p > .01 && p < .99) AR.roll(num, was * 100, p * 100, v => Math.round(v) + "%"); if (was !== null && pct(was) !== pct(p)) $("k-say").textContent = pct(p) + " " + (out ? debut(g) ? "chance you get in" : "chance you get back in" : b.final ? "chance you win it all" : "chance you get exiled"); was = p;
      let foot; if (R && line(R.l)){ const l = line(R.l); foot = btn("", "kroot", () => AR.peek(l)); foot.append(AR.dye(h("span", "kroot__a", AR.pic(l)), AR.view(l).mine || AR.view(l).t[0], AR.view(l).g), h("span", "kroot__t", el("small", null, "Root for"), el("b", null, lastOf(l) + " " + (l.kind === "spread" ? (R.s === "a" ? "yes" : "no") : AR.word(l, R.s).toLowerCase() + " " + l.line)), h("span", null, h("i", null, "If it hits: ", el("strong", null, turn(R.hit)), "."), " ", h("i", null, "If not: ", el("strong", null, turn(R.miss)), "."))), ico("next")); }
      else foot = el("p", "sub gauge__p", open ? "Your picks are still playing." : p > 0 && p < 1 ? "Your picks are done. Now it's up to everybody else" + (S.me.guess !== null ? ", and your " + S.me.guess + " on the tiebreaker." : ".") : "Your picks are done.");
      return [h("div", "tags hero__tags kdanger__tags", ...chips), h("div", "kdanger", box, foot)];
    });
  }

  /* the card for the group chat: who got exiled, or who won */
  const showable = g => { const r = g && g.result; return !!r && !!(r.champion || r.cut.length || r.ghosts.length); };
  function card(){
    const g = S.group, b = S.board, r = b && b.status === "final" && showable(g) ? g.result : null; tell = null;
    if (!r) return part("k-card", null);
    const out = r.cut.concat(r.ghosts), win = !!r.champion, all = g.rows.concat(g.exile), title = win ? r.champion + " wins " + g.name + "." : names(out, 6) + " got exiled.", more = win ? "A new run is next, and everybody is back in." : (r.back.length ? names(r.back) + (r.back.length > 1 ? " are" : " is") + " back in. " : "") + r.left + " left.";
    part("k-card", [title, more], () => {
      const ids = out.map(n => all.find(x => x.name === n)).filter(Boolean), w = win ? all.find(x => x.name === r.champion) : null, lone = ids.length === 1 ? ids[0] : null, n = lone ? first(lone.name) : "";
      const joke = win ? one("win", ["Last one standing. Hold the applause.", "Everybody else goes home.", "Frame it."]) : lone && lone.how === "ghost" ? n + " forgot to pick. " + n + " remembered to get exiled." : lone && !lone.hits ? one("zero", [`0 for 3. ${n} picked with confidence and nothing else.`, `Please respect ${n}'s privacy. ${n} went 0 for 3.`]) : lone ? one("cut", [`${n} is out. ${n} would like a recount.`, "We'll leave a light on.", `Sorry, ${n}.`]) : one("many", ["We'll leave a light on.", "Exile is nice. Nobody there knows ball either.", "They want a word with the fourth quarter."]);
      const brief = joke.slice(joke.indexOf(". ") + 2);      /* the picture has room for one short sentence */
      const art = win ? h("span", "kres__a", STK.trophy(), w ? AR.guy(w, "smug") : null) : h("span", "kres__a kres__a--isle", STK.island(ids.slice(0, 5).map(x => x.id), ids.length));
      tell = {url:linkOf(g), text:title + " " + more, done:() => ping("card"), poster:{over:g.name + ", " + b.name, title:win ? r.champion + " wins it all" : names(out, 4) + " got exiled", sub:joke.length < 47 ? joke : brief.length < 47 ? brief : "We'll leave a light on.", sticker:win ? STK.trophy() : STK.island(ids.slice(0, 5).map(x => x.id), ids.length), tone:win ? "gold" : "red"}}; const go = AR.shareBtn("Send it to the chat", "btn btn--wide is-go", tell), me = all.find(x => x.me), owe = ids.filter(x => !x.me).slice(0, 6);
      const big = AR.loud(el("h2"), title), wide = Math.max(...title.split(" ").map(x => x.length)); if (wide > 11){ big.style.maxWidth = "100%"; big.style.fontSize = Math.min(2.3, Math.max(1.25, 35 / wide)).toFixed(2) + "rem"; }      /* a long name gets smaller letters, so it stays on the card */
      return [h("div", "kres pan" + (win ? " is-win" : ""), art, h("div", "kres__t", big, el("p", "kres__j", joke), el("p", "sub", more)), go,
        owe.length && !win ? h("div", "kowe", el("small", null, owe.length > 1 ? "The wheel picks a punishment. Who spins?" : first(owe[0].name) + (me && ["cut", "ghost"].includes(me.how) ? " went down with you. The wheel has something for that." : " owes you one. The wheel picks what.")), h("div", "kowe__l", ...owe.map(x => { const a = h("a", "kowe__a", AR.guy(x, "panic"), el("span", null, owe.length > 1 ? first(x.name) : "Spin the wheel for " + first(x.name))); a.href = "/wheel?name=" + encodeURIComponent(first(x.name)); if (owe.length > 1) a.setAttribute("aria-label", "Spin the wheel for " + first(x.name)); return a; }))) : null,
        me && !AR.CALM.matches ? btn("Play exile night again", "linkbtn kagain", () => night(me, g, b, "")) : null)];
    });
  }

  /* ---------- exile night: the results as a show. It comes by itself the first time somebody sees them. One name after the other, the stamp, the island,
     who comes back, and your own fate last. One of the kit's big moments (.boom), only longer: a tap ends it, and the page under it says the same ---------- */
  let tell = null;      /* the picture for the chat, made by card() */
  function night(me, g, b, said){
    /* the crowd stands by name: in the order of the table everybody would know the end from the first second */
    if (document.querySelector(".kn")) return; const all = g.rows.concat(g.exile), R = g.result, gone = all.filter(x => ["cut", "ghost", "lost"].includes(x.how)).reverse(), back = all.filter(x => x.how === "back" && !x.me), them = gone.filter(x => !x.me), crowd = all.slice().sort((x, y) => x.name < y.name ? -1 : 1), herd = them.length > 5 ? them.slice(0, -4) : [], solo = them.slice(herd.length), nba = sport === "nba", bad = ["cut", "ghost"].includes(me.how), good = ["stay", "win", "back"].includes(me.how);
    const fate = {stay:"Safe", win:"Champion", back:"Back in", lost:me.hits > 1 ? "So close" : nba ? "Not your night" : "Not your week", exile:"Still in exile"}[me.how] || "You got exiled", w = said || tied(me, g, b);
    const root = h("div", "kn" + (good ? " boom" : ""), h("div", "sr", el("strong", null, fate), el("p", null, w || fate + "."))), stage = h("div", "kn__s"), row = h("div", "kn__row", ...(all.length <= 14 ? crowd.map(x => { const n = AR.guy(x, "hope"); n.dataset.id = x.id; if (x.was === "out") n.classList.add("is-out"); return n; }) : [])), foot = h("div", "kn__f", btn("Skip", "linkbtn", () => bye()));
    root.append(el("i", "kn__red"), el("i", "kn__ok"), el("i", "kn__beam"), stage, row, foot); root.tabIndex = -1; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "Exile night"); let t = 0, i = 0; const was = document.activeElement;
    const bye = () => { clearTimeout(t); removeEventListener("keydown", key, true); root.classList.add("is-off"); setTimeout(() => root.remove(), 240); if (was && was.focus) was.focus({preventScroll:true}); }, key = e => { if (e.key === "Escape") bye(); }, tone = k => { root.dataset.t = k; };
    /* out with the same score as somebody who stays: say what decided it, or it looks like a mistake */
    const beat = x => { const L = all.filter(y => y.how === {lost:"win", cut:"stay"}[x.how] && y.picked && y.hits === x.hits), T = b.tie.result; return !L.length || T === null || T === undefined ? "" : L.every(y => y.diff === x.diff) ? ". Tied, but picked later" : ". Lost the tiebreaker"; };
    const act = (cls, ...kids) => { const n = h("div", "kn__a " + (cls || ""), ...kids); stage.replaceChildren(n); return n; }, big = t => { const n = AR.loud(el("b", "kn__t"), t), m = Math.max(...t.split(" ").map(x => x.length)); n.style.setProperty("--k", Math.min(1.36, 8.8 / m).toFixed(2)); return n; }, score = x => x.how === "ghost" || !x.picked ? "Forgot to pick" : x.hits + " for " + x.picks.length + beat(x);
    const falls = (L, title, line) => { tone(""); const art = h("div", "kn__g" + (L.length > 1 ? " is-many" : ""), ...L.slice(0, 5).map(x => AR.guy(x, "panic"))), n = act("is-tense", art, big(title), el("span", "kn__p", line)); AR.snd("tick"); t = setTimeout(() => { const s = h("span", "kn__x", STK.stamp(L.some(x => x.how !== "lost") ? "Exiled" : "Out")); art.replaceChildren(...L.slice(0, 5).map(x => AR.guy(x, "dead")), s); n.classList.add("is-hit"); tone("red"); AR.snd("stamp"); AR.buzz(35); L.forEach(x => { const q = row.querySelector('[data-id="' + x.id + '"]'); if (q) q.classList.add("is-gone"); }); t = setTimeout(go, 1050); }, 850); return 0; };
    const left = R.left, X = all.filter(x => x.now !== "in" || x.how === "cut" || x.how === "ghost"), acts = [
      () => { AR.snd("horn"); act("", el("span", "kn__o", g.name + ", " + b.name), big(R.champion ? "The final" : "Exile night"), el("span", "kn__p", plural(all.length, "player") + ". " + (R.champion ? "One winner." : plural(R.cut.length + R.ghosts.length, "goes home.", "go home."))), h("div", "kn__pack", ...crowd.slice(0, 9).map(x => AR.guy(x, x.picked ? "hope" : "sleep")))); return 1900; },
      ...(herd.length ? [() => falls(herd, names(herd.map(x => first(x.name)), 3), "Not even close")] : []), ...solo.map(x => () => falls([x], first(x.name), score(x))),
      ...(R.champion ? me.how === "win" ? [] : [() => { const x = all.find(y => y.how === "win"); tone("gold"); AR.snd("win"); AR.confetti(150); act("is-hit", h("div", "kn__g", AR.guy(x, "smug")), big(first(R.champion) + " wins it all"), el("span", "kn__p", "Last one standing")); return 2200; }] : them.length ? [() => { tone(""); AR.snd("crowd"); act("is-isle", STK.island(X.filter(x => !x.me).slice(0, 5).map(x => x.id), X.length - (bad ? 1 : 0)), big("Bye"), el("span", "kn__p", one("isle", ["Send a postcard.", "No wifi. One coconut.", "The football is their friend now."]))); return 1900; }] : []),
      ...back.slice(0, 2).map(x => () => { tone("ok"); AR.snd("win"); act("is-hit", h("div", "kn__g", AR.guy(x, "smug")), big(first(x.name) + " is back"), el("span", "kn__p", "Best score in exile gets back in")); return 2100; }),
      () => { tone(""); AR.snd("tick"); act("is-tense", h("div", "kn__g", AR.guy(all.find(x => x.me), "hope")), big("And you?")); return 1250; },
      () => { const face = AR.guy(all.find(x => x.me), good ? "smug" : bad ? "dead" : "sad"), art = h("div", "kn__g", face, bad ? h("span", "kn__x", STK.stamp("Exiled")) : good ? h("span", "kn__m", me.how === "win" ? STK.trophy() : me.how === "back" ? STK.badge("back", true) : STK.shield()) : null), nx = S.next, open = nx && !R.champion ? nb(" " + nx.name + (nba ? "'s board" : "") + " opens " + (nba ? "at " + AR.time(nx.opens) : whenZ(nx.opens)) + ".") : "";
        tone(good ? me.how === "win" ? "gold" : "ok" : "red"); if (good) AR.confetti(me.how === "win" ? 220 : 110); AR.snd(good ? "win" : "stamp"); if (!good) setTimeout(() => AR.snd("lose"), 260); AR.buzz([20, 40, 40]); const q = row.querySelector(".is-me"); if (bad && q) q.classList.add("is-gone");
        act("is-hit is-end", art, big(fate), el("span", "kn__p", (w || score(me) + ". ") + (good || R.champion ? (R.champion ? "" : left + " left.") : "Best score in exile gets back in." + open))); foot.replaceChildren(...[tell ? AR.shareBtn("Tell the chat", "btn btn--wide btn--loud is-go", tell) : null, btn(bad || me.how === "exile" ? "Now what?" : "See the table", "linkbtn", () => { bye(); if (!bad) return; const n = $("k-life"); if (n && !n.hidden) n.scrollIntoView({block:"center", behavior:"smooth"}); })].filter(Boolean)); return 0; }];
    const go = () => { const a = acts[i++]; if (!a || !root.isConnected) return; const ms = a(); if (ms) t = setTimeout(go, ms); }; ["pointerdown", "click"].forEach(k => root.addEventListener(k, e => { if (!e.target.closest("button")) bye(); })); addEventListener("keydown", key, true);
    AR.over(root); if (!good) requestAnimationFrame(() => root.classList.add("boom")); root.focus({preventScroll:true}); go();
  }

  /* You are out. The page owes you a laugh, something to do, and the way back. */
  function life(tap){
    const g = S.group, b = S.board, all = g && b ? g.rows.concat(g.exile || []) : [], me = all.find(x => x.me), over = b && b.status === "final", out = me && (over ? ["cut", "ghost", "exile"].includes(me.how) : g.state === "out" && !tap), nx = S.next; if (!out || (g.result && g.result.champion)) return part("k-life", null);
    const nu = !over && debut(g), n = over ? all.filter(x => x.now !== "in" || ["cut", "ghost"].includes(x.how)).length : g.exile.length, name = first(me.name), again = over ? nx ? nb(sport === "nba" ? "Pick 3 again on " + nx.name + ", " + AR.time(nx.opens) + "." : "Pick 3 again on " + whenZ(nx.opens) + ".") : "Pick 3 again next time." : has() ? "Your 3 are in." : "Pick 3 on the next board.";
    $("k-life").classList.toggle("is-later", !over); part("k-life", [n, again, name, g.id, over, nu], () => { const go = (href, art, t, sub) => { const a = h("a", "klife__a", art, h("span", null, el("b", null, t), el("small", null, sub)), ico("next")); a.href = href; return a; };
      return [h("div", "klife pan", AR.loud(el("h2"), over ? "Welcome to exile" : "Life in exile"), el("p", "klife__j", dice("life")() < .5 ? "Population " + n + ". No wifi. One coconut. The coconut has more hits than you." : "Population " + n + ". The palm tree went 3 for 3. Nobody here talks about it."), go("/island?g=" + encodeURIComponent(g.id) + "&league=" + sport, AR.sticker("island"), "Go to the island", "See who else washed up"), nu ? null : go("/wheel?name=" + encodeURIComponent(name), AR.sticker("wheel"), "Spin your punishment", "The chat will ask for it anyway"), h("p", "klife__p", STK.badge("back", true), h("span", null, el("b", null, nu ? "How you get in" : "How you get back in"), again + (g.final && !over ? " This is the final. The next run starts with everybody, you too." : " The best score in exile gets " + (nu ? "in." : "back in.")))))]; });
  }
  /* What a group has besides the board. After the picks, never while somebody is picking. */
  function doors(tap){
    const g = S.group; if (tap || !g || g.players < 2 || !S.board) return part("k-doors", null); const on = live(), q = "?g=" + encodeURIComponent(g.id);
    part("k-doors", [g.id, on], () => [h("nav", "kdoors", ...[["group", "Your group", "Table, chat, history", "/group" + q], ["tv", "TV mode", on ? "Games are on" : "For the big screen", "/tv" + q], ["duel", "1 on 1", "Dare one friend", "/duel"]].map(([k, t, sub, href]) => { const a = h("a", "kdoor", AR.sticker(k), el("b", null, t), el("small", null, sub)); a.href = href; return a; }))]).firstChild.setAttribute("aria-label", "More for " + g.name);
  }

  /* ---------- the red line, while you watch. Somebody crosses it: the two of them, over the whole screen, for three seconds ---------- */
  const zones = () => { const g = S && S.group, m = new Map(); if (g && live() && g.rows.length > 1){ m.key = g.id + S.board.id; const safe = g.safe !== null ? g.safe : g.rows.filter(r => r.picked).length; g.rows.forEach((r, i) => { if (r.picked) m.set(r.id, i >= safe); }); } return m; };
  function crossed(old){
    const now = zones(), g = S.group; if (!old.size || old.key !== now.key || edit || AR.open()) return; const who = low => g.rows.filter(r => now.get(r.id) === low && old.get(r.id) === !low), down = who(true), up = who(false); if (!down.length && !up.length) return;
    const mine = down.concat(up).find(r => r.me), a = up.find(r => r.me) || up[0], z = down.find(r => r.me) || down[0], top = g.final, say = !mine ? null : down.includes(mine) ? top ? "You lose the lead" : "You fall in" : top ? "You take the lead" : "You climb out", tale = [z && !z.me ? first(z.name) + (top ? " drops out of first." : " falls below the line.") : "", a && !a.me ? first(a.name) + (top ? " takes the lead." : " climbs out.") : ""].filter(Boolean).join(" ");
    const run = () => { if (!mine || AR.CALM.matches) return AR.toast(((say ? say + ". " : "") + tale).trim(), !!mine && down.includes(mine)); const guy = (r, was, is, cls) => { const n = h("div", "kx__r " + cls, AR.guy(r, was), el("b", null, r.me ? "You" : first(r.name))); setTimeout(() => n.firstChild.replaceWith(AR.guy(r, is)), 900); return n; };
      const n = h("div", "kx " + (down.includes(mine) ? "is-bad" : "is-good"), AR.loud(el("b", "kx__t"), say), h("span", "kx__l", el("i", "hazard"), el("em", null, top ? "Only one gets out alive" : "The line"), el("i", "hazard")), a ? guy(a, "panic", "smug", "is-up") : null, z ? guy(z, "happy", "panic", "is-down") : null, h("p", "kx__p", tale, g.chance === null ? null : el("small", null, top ? "Your chance to win it all: " + pct(1 - g.chance) : "Your chance of exile: " + pct(g.chance)))); n.setAttribute("role", "status"); AR.over(n); AR.snd("fly"); setTimeout(() => AR.snd(down.includes(mine) ? "lose" : "win"), 800); AR.buzz([20, 60, 40]);
      const bye = () => { n.classList.add("is-off"); setTimeout(() => n.remove(), 260); }; n.addEventListener("click", bye); setTimeout(bye, 3300); };
    if (document.querySelector(".boom")) setTimeout(run, 2500); else run();
  }

  /* ---------- your three ---------- */
  const real = p => !!(S.me && S.me.slip && S.me.slip.includes(p.l + p.s));      /* a real bet on this pick was shown and read */
  function hand(tap){
    if (tap || !has()) return part("k-mine", null); const b = S.board, over = b.status === "final", play = live() || over, set = S.me.picks.map(p => ({p, l:line(p.l)})).sort((x, y) => Date.parse(x.l.starts) - Date.parse(y.l.starts) || x.p.l - y.p.l);
    part("k-mine", [set.map(({p, l}) => [p, l.now, l.result, l.off, l.why, started(l), real(p)]), S.me.guess, b.tie, play], isNew => {
      const n = h("div", "khand" + (play ? " is-live" : "") + (isNew ? " rise" : ""));
      set.forEach(({p, l}, i) => {
        const v = hitOf(l, p.s), now = l.now, num = now && now.v !== null && now.v !== undefined ? now.v : null, c = now && now.p !== null && now.p !== undefined ? (p.s === "a" ? now.p : 1 - now.p) : null, w = AR.view(l), on = started(l) && v === null;
        const k = btn("", "kh" + (v === 1 ? " is-hit" : v === 0 ? " is-miss" : v === .5 ? " is-half" : on ? " is-live" : ""), () => AR.peek(l, {side:p.s})); k.style.setProperty("--i", i); const a = AR.art(l); if (real(p)) a.append(el("span", "kh__slip", "Real ticket"));
        const state = l.result === "void" ? h("span", "kh__s", el("b", "n", "½"), el("small", null, l.why || "No result")) : play && (num !== null || c !== null || v !== null) ? h("span", "kh__s", el("b", "n", num !== null ? String(num) : v === 1 ? "Hit" : v === 0 ? "Miss" : pct(c)), el("small", null, v !== null ? (now && now.state !== "post" ? EX.clockShort(now.clock) : "Final") : EX.clockShort(now && now.clock) || "Live")) : play && !l.off && !l.why ? h("span", "kh__s kh__s--at", el("b", "n", AR.time(l.starts)), el("small", null, AR.when(l.starts).split(/,? /)[0])) : h("span", "kh__s", el("small", null, l.off === "out" ? "May not play" : l.off ? "Line moved" : l.why || w.at));
        const m = h("span", "meter" + (v === 1 ? " is-hit" : v === 0 ? " is-miss" : ""), el("i")); m.style.setProperty("--v", (v === 1 ? 100 : num !== null && l.line > 0 ? Math.min(100, num / l.line * 100) : c !== null ? c * 100 : 0) + "%");
        k.append(a, h("span", "kh__in", AR.big("kh__name", lastOf(l)), h("span", "kh__say", AR.mark(l, p.s), l.kind === "spread" ? AR.word(l, p.s) : String(l.line)), el("small", "kh__w", l.kind === "spread" ? l.what : AR.stat(l.what)), state, play && started(l) && v !== .5 ? m : null, play && v === null && c !== null ? el("span", "kh__c", pct(c) + " to hit") : null));
        if (v !== null) k.append(h("span", "kh__ok", v === .5 ? "½" : ico(v ? "check" : "x"))); spoken(k, AR.say(l, p.s) + ". " + (v === 1 ? "Hit" : v === 0 ? "Missed" : v === .5 ? "Counts as half" : on ? (num !== null ? num + " so far. " : "") + (c !== null ? pct(c) + " to hit" : "") : AR.whenZ(l.starts)) + (real(p) ? ". Real ticket" : "")); n.append(k);
      });
      const t = b.tie, r = t.result !== null && t.result !== undefined ? t.result : t.now, tie = S.me.guess === null || S.me.guess === undefined ? null : h("p", "ktb", ART.mark(t.teams[0], sport), h("span", null, el("small", null, "Tiebreaker"), h("b", null, "You said ", el("strong", "n", String(S.me.guess))), el("span", "sr", " total points in " + t.game)), h("span", "ktb__n", el("b", "n", r === null || r === undefined ? "?" : String(r)), el("small", null, t.result !== null && t.result !== undefined ? "Final" : r ? "so far" : AR.short(t.starts))), ART.mark(t.teams[1], sport, true));
      return [h("div", "hd", el("h2", null, "Your 3"), over || !play ? null : el("span", "sub kmini", "Tap one for more")), n, tie];
    });
  }

  /* Picks are in, and there is one loud thing to do, never two. Somebody is asleep: wake them. Nobody else is here yet: the panel that gets friends in stands up here (.is-lone).
     Everybody is in: a reminder before the next picks lock (remind.js: pings, or the calendar, which only knows football. Gone once games are on). When it is not the loud one it is a small tile below (acts). */
  const begun = () => S.me.picks.some(p => Date.parse(line(p.l).starts) <= AR.now());      /* one of my three is on: from then on they come first, not the panel */
  const early = tap => !tap && !!S.board && has() && S.board.status === "open" && !live(), lonely = () => !S.group || S.group.players < 2, bells = tap => early(tap) && !!window.REMIND && REMIND.left(sport);
  function reminder(tap){
    const w = early(tap) && !lonely() ? S.group.waiting : [], t = names(w.map(first), 3); if (!w.length) return part("k-remind", bells(tap) && !lonely() ? ["remind"] : null, () => [REMIND.button()]);
    part("k-remind", ["poke", w], () => [btnIco("send", "Poke " + (t.length < 21 ? t : w.length > 1 ? w.length + " sleepers" : "the sleeper"), "btn btn--wide btn--loud is-go", () => invite("nudge"))]);
  }
  document.addEventListener("ar-remind", () => { if (S && S.board){ reminder(tapping()); acts(tapping()); } });

  /* small things to do once picks are in */
  function acts(tap){
    const b = S.board, g = S.group; if (tap || !has() || b.status !== "open") return part("k-acts", null); const swap = canPick(), late = live() && g && b.lines.filter(free).length >= NEED ? g.waiting : [], slips = S.me.picks.some(real) && !S.me.picks.every(real);      /* only for somebody who has shown one. The first one is asked for in the menu */
    const bell = bells(tap) && (lonely() || g.waiting.length > 0) && REMIND.word();
    part("k-acts", [swap, slips, g && g.code, live(), bell, late], () => {
      const act = (k, t, fn, id) => { const n = btn("", "act", fn); n.append(ico(k), el("span", null, t)); if (id) n.id = id; return n; }, L = []; if (late.length) L.push(act("bolt", "Poke " + (late.length > 1 ? late.length + " sleepers" : names(late.map(first))), () => invite("nudge"), "k-poke"));      /* games are on, but three more can still be picked */
      if (swap) L.push(act("swap", "Swap picks", () => { edit = true; mine = S.me.picks.slice(); paint(); scrollTo({top:0, behavior:AR.CALM.matches ? "auto" : "smooth"}); }, "k-swap"));
      if (slips) L.push(act("slip", "Another ticket", slip, "k-slip-go"));
      if (bell) L.push(act(REMIND.icon(), bell, () => REMIND.open(), "k-bell"));
      L.push(act("send", g ? "Bring a friend" : "Share", () => g ? invite("share") : EX.share({text:till() ? "My 3 are in. You have till " + whenZ(till()) + "." : one("in", ["My 3 are in. Yours are a choice.", "My 3 are in. Where are yours?"]), url:linkOf()}))); return [h("div", "acts", ...L), Object.assign(h("a", "ksw tile--sweat", AR.sticker("sweat"), el("b", null, "Watch them all in one place"), ico("next")), {href:"/sweat"})];
    });
  }

  /* ---------- the table: before kickoff faces, then rows that move over and under the red line ---------- */
  const rows = new Map(); let stage = null, look = null;      /* look: where everybody stood the last time this phone showed the table */
  const moodOf = (r, zone, on, over) => over ? (r.how === "win" || r.how === "back" ? "smug" : r.now === "in" ? "happy" : r.how === "ghost" ? "sleep" : "dead") : !on ? (r.picked ? "happy" : "sleep") : !r.picked ? "sleep" : zone === "low" ? "panic" : zone === "out" ? "hope" : r.chance !== null && r.chance < .15 ? "smug" : "happy";
  function pips(r){
    const n = el("span", "kp"); n.setAttribute("aria-hidden", "true");
    for (let i = 0; i < NEED; i++){ const p = r.picks[i], v = p && !p.hidden ? p.hit : null, l = p && !p.hidden ? line(p.l) : null, w = l && AR.view(l), k = el("i", !p ? "is-none" : p.hidden ? "is-hid" : v === 1 ? "is-hit" : v === 0 ? "is-miss" : v === .5 ? "is-half" : started(l) ? "is-live" : "is-on");
      if (l) k.append(l.kind === "prop" ? ART.jersey(w.mine, w.no, w.g) : ART.mark(w.mine || w.t[0], w.g)); else if (p) k.append("?"); n.append(k); }
    return n;
  }
  function list(tap){
    const g = S.group, b = S.board, R = g && b && g.rows ? g.rows : [], X = g && b && g.exile ? g.exile : [], off = () => { stage = null; rows.clear(); return part("k-list", null); };
    if (tap || R.length + X.length < 2) return off(); const on = live(), over = b.status === "final", final = b.final;
    if (!on && !over){ off(); return ready(R, X, g); }
    const good = R.filter(r => r.picked).length, safe = over ? (g.counted && g.safe !== null ? g.safe : R.length) : g.safe !== null ? g.safe : good;
    if (!stage || parts["k-list"] !== "stage"){
      const kept = on && box.get(own("look")); look = kept && kept.k === g.id + b.id && Date.now() - kept.at > 60e3 ? kept.ids : null; rows.clear(); stage = {box:el("div", "klist"), title:el("h2"), cap:el("span", "sub kmini"), zone:h("div", "kzone", h("span", "kzone__l", el("i", "hazard"), el("b"), el("i", "hazard"))), exile:h("div", "kexile", el("b"), h("span", "kexile__a"))}; stage.box.append(stage.zone, stage.exile);
      const n = $("k-list"); n.hidden = false; parts["k-list"] = "stage"; n.replaceChildren(h("div", "hd", stage.title, stage.cap), stage.box);
    }
    stage.title.textContent = over ? "Final table" : "The table"; stage.cap.textContent = over ? "" : final ? "Chance to win" : "Chance of exile"; const moves = [], low = R.length - safe, z = safe * ROW, zh = low ? GAP + low * ROW : 0, xh = X.length ? 74 + X.length * ROW : 0;
    stage.zone.hidden = !low; stage.zone.style.top = z + "px"; stage.zone.style.height = zh + "px"; stage.zone.querySelector("b").textContent = !low ? "" : over ? "Exiled" : final ? "Only one gets out alive" : "Below the line: exiled";
    stage.exile.hidden = !X.length; stage.exile.style.top = z + zh + "px"; stage.exile.style.height = xh + "px"; stage.exile.firstChild.textContent = !X.length ? "" : over || final ? "In exile" : g.back > 1 ? "Best " + g.back + " in exile get back in" : "Best in exile gets back in"; const isle = stage.exile.lastChild; if (X.length && isle.dataset.n !== String(X.length)){ isle.dataset.n = X.length; isle.replaceChildren(STK.island([], X.length)); }
    stage.box.style.height = z + zh + xh + "px"; const seen = new Set();
    const put = (r, i, y, zone) => {
      let n = rows.get(r.id); seen.add(r.id); const from = look && zone !== "out" ? look.indexOf(r.id) : -1, up = from < 0 ? 0 : from - i; if (!n){ n = btn("", "krow", () => person(r.id)); rows.set(r.id, n); n.style.transform = "translateY(" + (from < 0 ? y : from < safe ? from * ROW : from * ROW + GAP) + "px)"; stage.box.append(n); if (from >= 0) moves.push([n, y]); }
      const cls = "krow" + (zone === "low" ? " is-low" : zone === "out" ? " is-out" : "") + (r.me ? " is-me" : "") + (over && r.how === "win" ? " is-win" : ""), word = over && r.how ? {stay:"Safe", win:"Wins", cut:"Exiled", ghost:"No picks", lost:"Out", back:"Back in", exile:"Exile"}[r.how] : r.ghost || !r.picked ? "No picks" : null, p = word || (r.chance === null ? "" : pct(final && zone !== "out" ? 1 - r.chance : r.chance)), sig = JSON.stringify([cls, i, r.picks, p, up, g.slips.includes(r.id), r.picks.map(q => q.l && line(q.l) && started(line(q.l)))]);
      if (n.dataset.sig !== sig){ n.dataset.sig = sig; n.className = cls; const place = h("span", "krow__k n", zone === "out" ? "" : String(i + 1), up && on ? h("i", up > 0 ? "is-up" : "is-down", ico(up > 0 ? "up" : "down"), String(Math.abs(up))) : null), tell = el("span", "sr", (word ? "" : zone === "out" ? "to get back in" : final ? "to win" : "to get exiled") + ". Open picks"); place.setAttribute("aria-hidden", "true");
        n.replaceChildren(place, AR.guy(r, moodOf(r, zone, on, over)), h("span", "krow__n", el("b", null, r.me ? "You" : r.name), pips(r)), h("span", "krow__p" + (word ? " is-word" : " n"), p, g.slips.includes(r.id) ? el("small", null, "Real ticket") : null), tell); }
      if (!moves.some(m => m[0] === n)) n.style.transform = "translateY(" + y + "px)";
    };
    if (on) box.set(own("look"), {k:g.id + b.id, at:Date.now(), ids:R.map(r => r.id)});
    R.forEach((r, i) => put(r, i, i < safe ? i * ROW : i * ROW + GAP, i < safe ? "" : "low")); X.forEach((r, i) => put(r, i, z + zh + 74 + i * ROW, "out")); for (const [id, n] of rows) if (!seen.has(id)){ n.remove(); rows.delete(id); }
    if (moves.length){      /* they stand where you left them, and move once you can see it */
      const slide = () => moves.forEach(([n, y]) => { n.style.transform = "translateY(" + y + "px)"; }), fell = R.filter((r, i) => i >= safe && r.picked && look.includes(r.id) && look.indexOf(r.id) < safe), rose = R.filter((r, i) => i < safe && look.indexOf(r.id) >= safe), who = L => names(L.map(r => r.me ? "you" : first(r.name)), 3);
      if (fell.length || rose.length){ const t = (fell.length ? who(fell) + " fell in" : "") + (fell.length && rose.length ? ", " : "") + (rose.length ? who(rose) + " climbed out" : ""); stage.cap.textContent = "Since you left: " + t; }
      if (AR.CALM.matches || !window.IntersectionObserver) slide(); else { const io = new IntersectionObserver(e => { if (!e.some(x => x.isIntersecting)) return; io.disconnect(); setTimeout(slide, 420); }, {threshold:.35}); io.observe(stage.box); }
    }
  }
  /* before the first game: who is ready and who is asleep */
  function ready(R, X, g){
    const all = R.concat(X), n = all.filter(r => r.picked).length;
    part("k-list", ["ready", all.map(r => [r.id, r.name, r.picked, r.avatar, r.was]), g.slips], isNew => {
      const face = r => { const b = btn("", "kf" + (r.picked ? " is-in" : "") + (r.me ? " is-me" : ""), () => person(r.id)); b.append(AR.guy(r, r.picked ? "happy" : "sleep"), el("b", null, r.me ? "You" : first(r.name)), el("small", null, g.slips.includes(r.id) ? "Real ticket" : r.picked ? "Ready" : "Asleep")); if (r.picked) b.append(h("i", "kf__ok", ico("check"))); return b; }, m = h("span", "meter", el("i")); m.style.setProperty("--v", n / all.length * 100 + "%");
      return [h("div", "pan kready", h("div", "hd", el("h2", null, n + " of " + all.length + " are in"), null), m, Object.assign(h("div", "kfaces" + (isNew ? " rise" : ""), ...R.map(face)), {style:"--c:" + (R.length < 6 ? Math.max(3, R.length) : R.length === 6 ? 3 : R.length < 9 ? 4 : 5)}), X.length ? h("div", "kisle", STK.island(X.slice(0, 5).map(x => x.id), X.length), h("div", null, el("h3", null, "In exile"), el("p", "sub", names(X.map(x => x.me ? "you" : first(x.name)), 5).replace(/^you\b/, "You") + ". " + (g.final ? "Playing for pride." : g.back > 1 ? "Best " + g.back + " scores get back in." : "Best score gets back in.")))) : null)];
    });
  }
  function person(id){
    const r = S.group.rows.concat(S.group.exile).find(x => x.id === id); if (!r) return; const open = r.picks.filter(p => !p.hidden), hid = r.picks.length - open.length;
    const ul = h("ul", "rowz", ...open.map(p => { const l = line(p.l), w = AR.view(l), v = p.hit, k = h("li", "rw kpk" + (v === 1 ? " is-hit" : v === 0 ? " is-miss" : ""), h("span", "kpk__a", l.kind === "prop" ? ART.jersey(w.mine, w.no, w.g) : ART.mark(w.mine || w.t[0], w.g)), h("span", null, el("b", null, lastOf(l)), el("small", null, sayPick(l, p.s))), h("span", "rw__v", v === 1 ? ico("check") : v === 0 ? ico("x") : v === .5 ? "½" : l.now && l.now.v !== null && l.now.v !== undefined ? String(l.now.v) : "")); return k; }));
    AR.sheet(r.me ? "Your picks" : r.name, h("div", "kperson", AR.guy(r, r.picked ? "happy" : "sleep"), el("p", "sub", !r.picks.length ? "No picks" + (live() || S.board.status === "final" ? " this time." : " yet.") : hid ? plural(hid, "pick is", "picks are") + " hidden until " + (sport === "nba" ? "tip off." : "kickoff.") : "All three on the table.")), open.length ? ul : null, r.guess !== null && r.guess !== undefined ? el("p", "form__fine", "Tiebreaker: " + r.guess + " total points in " + S.board.tie.game + ".") : null, !r.picked && !r.me && has() && S.board.status === "open" ? btnIco("send", "Poke " + first(r.name), "btn btn--wide is-go", () => invite("nudge", [r.name])) : null);
  }

  /* ---------- the board: to tap, or to follow ---------- */
  let grid = null, allOf = null;
  function board(tap){
    const b = S.board; if (!b){ grid = null; return part("k-board", null); }
    if (tap){
      const nba = sport === "nba";
      part("k-board", ["tap", b.id, edit, b.lines.map(l => [l.id, l.off, l.result, !!l.now, started(l), AR.shut_(l) && sideOf(l.id), l.card && l.card.last && l.card.last.length])], isNew => {
        const sets = [], shutL = b.lines.filter(l => AR.shut_(l) && !sideOf(l.id)), some = shutL.length && shutL.length < b.lines.length; (some ? b.lines.filter(l => !shutL.includes(l)).concat(shutL) : b.lines).forEach(l => { const w = some && shutL.includes(l) ? "Closed" : nba ? "Tonight" : AR.windowOf(l.starts), s = sets.find(x => x.w === w) || sets[sets.push({w, at:l.starts, L:[]}) - 1]; s.L.push(l); }); grid = h("div", "kgrid ktap" + (isNew ? " rise" : "")); let i = 0, n = 0; const more = [], put = (make, isCard) => { if (isCard) n++; if (first_ && n > 4) more.push(make); else grid.append(make()); };
        sets.forEach((s, k) => { const w = s.w === "Tonight" && AR.day() !== AR.day(Date.parse(b.first_at)) ? b.name + " night" : s.w, hd = h("div", "kw", k || sets.length < 2 ? el("h2", null, w) : h("h2", null, el("span", "kw__s", w), el("span", "kw__l", "The board")), k ? el("span", "kw__t", s.w !== "Closed" && new Set(s.L.map(l => l.starts)).size === 1 ? AR.time(s.at) + " " + AR.ZONE : "") : btnIco("dice", "Surprise me", "btn btn--small btn--ghost kdice", surprise)); put(() => { hd.style.setProperty("--i", i); return hd; }); s.L.forEach((l, j) => put(() => { const sh = AR.shut_(l), side = sideOf(l.id); const c = AR.card(l, {side:sh ? side : null, sideOf:() => sideOf(l.id), pick:tapped, i:i++, wide:s.L.length % 2 === 1 && j === s.L.length - 1}), v = AR.view(l), top = c.querySelector(".kc__top"); spoken(top, top.getAttribute("aria-label")); if (l.kind !== "prop") c.querySelector(".kc__vs").textContent = (l.kind === "total" ? "" : (v.mine === v.t[1] ? "vs " + v.t[0] : "@ " + v.t[1]) + " · ") + v.at; return c; }, true)); });
        if (more.length){ const g = grid; requestAnimationFrame(() => setTimeout(() => { more.forEach(m => g.append(m())); if (g === grid) dress(); }, 0)); }      /* the first four are on the screen by now */
        return [grid];
      }); return dress();
    }
    grid = null; if (b.status === "final" && allOf !== b.id) return part("k-board", ["fold", b.id], () => [btnIco("chev", "How all " + b.lines.length + " lines ended", "btn btn--ghost btn--wide kfold", () => { allOf = b.id; board(false); })]);
    const g = S.group, on = b.lines.filter(l => started(l) || l.now || l.result), next = b.lines.filter(l => !on.includes(l)); if (!on.length) return part("k-board", null);      /* nothing to follow yet: "Swap picks" shows the board */
    const who = (l, s) => !g ? [] : g.rows.concat(g.exile).filter(r => r.picks.some(p => !p.hidden && p.l === l.id && p.s === s)).sort((x, y) => (y.me ? 1 : 0) - (x.me ? 1 : 0));
    part("k-board", ["live", on.map(l => [l.id, l.now, l.result, l.why, ["a", "b"].map(s => who(l, s).map(r => r.id))]), next.map(l => [l.id, l.off]), b.status], isNew => {
      const row = l => {
        const v = AR.view(l), n = l.now, num = n && n.v !== null && n.v !== undefined ? n.v : null, c = n && n.p !== null && n.p !== undefined ? n.p : null, k = h("article", "ks" + (l.result ? " is-over" : "")), my = S.me && S.me.picks.find(p => p.l === l.id), face = r => AR.guy(r, "happy");
        const side = s => { const w = who(l, s), d = h("div", "ks__s" + (l.result === s ? " is-won" : l.result && l.result !== "void" ? " is-lost" : "") + (my && my.s === s ? " is-mine" : ""), h("b", null, AR.mark(l, s), AR.word(l, s), l.kind === "spread" ? "" : " " + l.line)); if (g) d.append(w.length ? h("span", "guys", ...w.slice(0, 5).map(face), w.length > 5 ? el("em", null, "+" + (w.length - 5)) : null) : el("small", null, "Nobody"), el("span", "sr", names(w.map(r => r.me ? "You" : first(r.name)), 6))); return d; };
        const m = h("span", "meter ks__m" + (l.result ? (l.result === "a" ? " is-hit" : "") : ""), el("i")); m.style.setProperty("--v", (num !== null && l.line > 0 ? Math.min(100, num / (l.line * 1.35) * 100) : c !== null ? c * 100 : 0) + "%"); if (num !== null) m.append(el("u"));
        const top = btn("", "ks__t", () => AR.peek(l)); top.append(AR.dye(h("span", "ks__a", l.kind === "prop" ? ART.jersey(v.mine, v.no, v.g) : l.kind === "total" ? h("span", "ks__two", ART.mark(v.t[0], v.g), ART.mark(v.t[1], v.g, true)) : ART.mark(v.mine, v.g)), v.mine || v.t[0], v.g), h("span", "ks__w", el("b", null, l.kind === "total" ? v.last : lastOf(l)), el("small", null, l.kind === "spread" ? l.what : AR.stat(l.what)), el("small", "ks__c", l.result === "void" ? (l.why || "No result") + ". Counts half." : l.why ? l.why : n ? (n.state === "post" ? "Final" : EX.clockShort(n.clock)) + (l.kind === "spread" && n.text ? ". " + n.text : "") : "Just started")), h("span", "ks__n n", l.result === "void" ? "½" : num !== null ? String(num) : l.result ? AR.word(l, l.result) : c !== null ? pct(c) : "", num === null && c !== null && !l.result ? el("small", null, "chance") : null));
        k.append(top, ...(l.result === "void" ? [] : [m]), h("div", "ks__v", side("a"), side("b"))); return k;
      };
      return [h("div", "hd", el("h2", null, "The board"), b.status === "open" ? h("span", "tag2", el("i", "livedot"), plural(on.filter(l => !l.result).length, "line") + " on") : null), h("div", "kboard" + (isNew ? " rise" : ""), ...on.slice().sort((x, y) => (x.result ? 1 : 0) - (y.result ? 1 : 0)).map((l, i) => { const k = row(l); k.style.setProperty("--i", i); return k; })),
        next.length && b.status === "open" ? h("div", "hd", el("h2", null, "Still to come")) : null, next.length && b.status === "open" ? h("div", "rail", ...next.map(l => { const v = AR.view(l), k = btn("", "knext", () => AR.peek(l)); k.append(AR.dye(h("span", "ks__a", l.kind === "prop" ? ART.jersey(v.mine, v.no, v.g) : ART.mark(v.mine || v.t[0], v.g)), v.mine || v.t[0], v.g), h("span", null, el("b", null, lastOf(l)), el("small", null, (l.kind === "spread" ? l.what : l.line + " " + AR.stat(l.what))), el("small", null, v.at))); return k; })) : null];
    });
  }
  const dress = fresh => { if (!grid) return; grid.classList.toggle("is-full", mine.length >= NEED); grid.querySelectorAll(".kc").forEach(c => { const s = sideOf(c.dataset.l); c.classList.toggle("is-on", !!s); c.classList.toggle("is-new", !!s && c.dataset.l === fresh); c.querySelectorAll(".kb").forEach(k => k.setAttribute("aria-pressed", String(s === k.dataset.s))); }); };
  function tapped(l, s, from){
    const i = mine.findIndex(p => p.l === l.id), was = mine.length;
    if (i >= 0){ if (mine[i].s === s) mine.splice(i, 1); else mine[i] = {l:l.id, s}; } else if (mine.length >= NEED){ AR.toast("That's 3 already. Tap one to drop it."); const k = document.querySelector("#k-bar .kslots"); if (k){ k.classList.remove("is-no"); void k.offsetWidth; k.classList.add("is-no"); } AR.buzz(30); return; } else mine.push({l:l.id, s});
    keep(); AR.buzz(12); const add = mine.length > was; dress(add ? l.id : ""); bar(true, add ? l : null); if (add && from) AR.fly(from.querySelector(".pic"), document.querySelectorAll("#k-bar .kslot")[mine.length - 1]);
  }
  /* three for people who do not want to think about it */
  function surprise(){
    const open = AR.shuffle(S.board.lines.filter(free)), kept = has() ? mine.filter(p => started(line(p.l))) : []; if (open.length < NEED - kept.length) return; mine = kept.concat(open.filter(l => !kept.some(p => p.l === l.id)).slice(0, NEED - kept.length).map(l => ({l:l.id, s:Math.random() < .5 ? "a" : "b"}))); keep(); dress(); AR.buzz([10, 30, 10]);
    bar(true); const seats = document.querySelectorAll("#k-bar .kslot"); mine.forEach((p, i) => setTimeout(() => { const c = grid && grid.querySelector('.kc[data-l="' + p.l + '"]'); if (c){ c.classList.remove("is-new"); void c.offsetWidth; c.classList.add("is-new"); AR.fly(c.querySelector(".pic"), seats[i]); } }, i * 130)); AR.toast(one("surprise" + Math.random(), ["The dice have spoken.", "Three coin flips. Same as your usual.", "Blame the dice."]));
  }
  /* The big button, tapped too early: it leads to the next card without a call, and that one waves. */
  function tease(){
    const L = [...document.querySelectorAll("#k-board .kc:not(.is-on):not(.is-shut)")], k = L.find(c => c.getBoundingClientRect().top > 70) || L[0]; if (!k) return; const b = k.querySelector(".kb"), keys = document.activeElement && document.activeElement.matches(":focus-visible");
    k.scrollIntoView({behavior:AR.CALM.matches ? "auto" : "smooth", block:"center"}); document.querySelectorAll(".kc.is-hey").forEach(x => x.classList.remove("is-hey")); void k.offsetWidth; k.classList.add("is-hey"); $("k-say").textContent = ""; setTimeout(() => { $("k-say").textContent = "Tap over or under on a card."; }, 60); AR.buzz(12); if (keys && b) b.focus({preventScroll:true});
  }
  function bar(tap, fresh){
    const n = $("k-bar"); n.hidden = !tap; if (!tap){ n.replaceChildren(); return; } const c = mine.length, need = need0(), same = edit && JSON.stringify(sorted(mine)) === JSON.stringify(sorted(S.me.picks)), at = [...n.querySelectorAll("button")].indexOf(document.activeElement);
    AR.tray(n, {picks:mine.map(p => ({l:line(p.l), s:p.s, stuck:started(line(p.l))})), need, max:NEED, fresh, title:"Your 3", ready:c >= need, word:c >= need ? (same ? "Keep these" : "Lock it in") : c ? "Pick " + (need - c) + " more" : "Pick " + need, go:() => { if (c < need) tease(); else if (same){ edit = false; paint(); } else lock(); }, tease, drop:l => { mine = mine.filter(p => p.l !== l.id); keep(); if (AR.shut_(l)) board(true); dress(); bar(true); }, extra:edit ? btn("Never mind", "linkbtn kbar__no", back) : null});
    n.querySelectorAll(".kslot.is-on").forEach((k, i) => { const l = line(mine[i].l); if (l.kind === "spread") k.querySelector(".kslot__t small").textContent = sayPick(l, mine[i].s); });
    if (at >= 0){ const left = n.querySelectorAll("button:not(:disabled)"), to = left[Math.min(at, left.length - 1)] || (grid && grid.querySelector(".kb:not(:disabled)")); if (to) to.focus({preventScroll:true}); }      /* the slip is drawn anew: the keyboard stays where it was */
  }
  const back = () => { edit = false; mine = S.me.picks.slice(); box.set(own("picks"), null); paint(); scrollTo(0, 0); };
  const sorted = ps => ps.map(p => p.l + p.s).sort();
  /* three, unless fewer than three can still be had (someone changing picks late in the weekend) */
  const need0 = () => { if (!has()) return NEED; const kept = S.me.picks.filter(p => started(line(p.l))).length, open = S.board.lines.filter(l => free(l) || (S.me.picks.some(p => p.l === l.id) && !started(l))).length; return Math.min(NEED, kept + open); };

  /* ---------- lock it in: the tiebreaker first, then a name and a phone number for somebody new ---------- */
  async function lock(){
    if (!S.me && !busy && await EX.me().catch(() => null)){      /* logged in on this phone, only the last answer never came: ask again before asking for a number twice */
      try { busy = true; take(await ask("load", where(), true)); } catch (x) { AR.toast(why(x, true), true); return; } finally { busy = false; }
      if (has()){ box.set(own("picks"), null); AR.toast("You already have picks on this board. Kept those."); return; } if (mine.length < need0()) return;
    }
    const b = S.board, tie = AR.now() < Date.parse(b.tie.starts), fresh = !S.me, max = b.tie.max || 150; if (!tie && fresh) return who(); if (!tie && S.me.name) return done0();
    const form = el("form"), i = el("input"), r = el("input"); form.noValidate = true; i.type = "text"; i.inputMode = "numeric"; i.maxLength = 3; i.id = "k-guess"; i.setAttribute("aria-label", "Total points in " + b.tie.game); r.type = "range"; r.min = sport === "nba" ? 150 : 10; r.max = sport === "nba" ? 300 : 90; r.id = "k-range"; r.setAttribute("aria-label", "Slide to your guess");
    const set = v => { guess = Math.max(0, Math.min(max, Math.round(v) || 0)); i.value = guess; r.value = guess; r.style.setProperty("--v", (r.value - r.min) / (r.max - r.min) * 100 + "%"); keep(); }; i.addEventListener("input", () => { const v = i.value.replace(/\D/g, ""); if (v !== i.value) i.value = v; if (v !== ""){ guess = Math.min(max, Number(v)); r.value = guess; r.style.setProperty("--v", (r.value - r.min) / (r.max - r.min) * 100 + "%"); keep(); } }); i.addEventListener("blur", () => set(guess)); r.addEventListener("input", () => { set(Number(r.value)); AR.buzz(4); });
    const step = d => { const k = btn("", "ktie__b", () => { set(guess + d); AR.buzz(8); }); k.append(ico(d < 0 ? "minus" : "plus")); k.setAttribute("aria-label", d < 0 ? "One less" : "One more"); return k; }, go = btn(fresh ? "Next" : "Lock it in", "btn btn--wide btn--loud is-go"), st = near(AR.status(), go); go.type = "submit"; go.id = "k-go";
    const art = h("div", "kart ktieart", h("span", null, ART.mark(b.tie.teams[0], sport), el("small", null, b.tie.game.split(" at ")[0])), el("i", null, "at"), h("span", null, ART.mark(b.tie.teams[1], sport, true), el("small", null, b.tie.game.split(" at ")[1])));
    const name = S.me && !S.me.name ? AR.field("Your name, as friends will see it", {type:"text", maxlength:"40", autocomplete:"name", placeholder:"First name works", id:"k-name"}) : null; if (name) name.i.value = box.get("name") || "";
    form.append(...(tie ? [h("p", "sub", "How many points will both teams score, added up? ", el("b", null, nb(whenZ(b.tie.starts)) + ".")), h("div", "ktie", step(-1), i, step(1)), r, el("p", "form__fine ktie__p", "Same score as a friend? The closest guess stays. Everybody else packs.")] : []), ...[name && name.f, st, go].filter(Boolean));
    form.addEventListener("submit", async e => { e.preventDefault(); if (go.disabled) return; set(Number(i.value)); if (fresh) return who(); const n = name ? name.i.value.trim() : ""; if (name && n.length < 2){ st.say("Add your name so friends know who you are.", true); name.i.focus(); return; } if (name) box.set("name", n); try { go.disabled = busy = true; st.say("Locking it in."); await done(n)(t => st.say(t)); } catch (x) { trouble(x, st); } finally { go.disabled = busy = false; } });
    if (tie) AR.sheet("The tiebreaker", art, form); else AR.sheet("One last thing", form); set(guess);
  }
  /* the last game has started, so there is nothing to guess any more */
  const done0 = async () => { if (!S.me || !S.me.name) return; try { busy = true; await done("")(() => {}); } catch (x) { if (!fail(x)) AR.toast(why(x, true), true); } finally { busy = false; } };
  /* A name and a number. After the text code the picks go in by themselves. */
  function who(){
    const form = el("form"), name = AR.field("Your name, as friends will see it", {type:"text", maxlength:"40", autocomplete:"name", placeholder:"First name works", id:"k-name"}), ph = AR.phoneBits(true, link(code)), go = btn("Text me a code", "btn btn--wide btn--loud is-go"), st = near(AR.status(), go, ph.fine); go.type = "submit"; go.id = "k-go"; form.noValidate = true; name.i.value = box.get("name") || "";
    const art = h("div", "kart ktray", ...mine.slice(0, 3).map(p => AR.pic(line(p.l)))), wait = btn("Later. Keep my 3 on this phone", "linkbtn klater", () => { AR.shut(); AR.toast("Your 3 wait on this phone. Save them before " + nb(whenZ(mine.map(p => line(p.l).starts).concat(S.board.shut_at).sort((x, y) => Date.parse(x) - Date.parse(y))[0])) + "."); });
    form.append(el("p", "sub", "Save your spot. We text you a code and nothing else."), name.f, ...ph.kids, st, go, wait, ph.fine);
    form.addEventListener("submit", e => { e.preventDefault(); if (go.disabled) return; const n = name.i.value.trim(); if (n.length < 2){ st.say("Add your name so friends know who you are.", true); name.i.focus(); return; } box.set("name", n); const f = done(n); f.failed = async x => { if (fail(x)) return; await load(true); if (S.me && tapping()) lock(); else AR.shut(); AR.toast(why(x, true), true); }; ph.send(st, go, f); });
    AR.sheet("Almost in", art, form);
  }
  const done = n => async say => {
    const fresh = !S.me, body = {name:n || undefined}, back = await ask("load", where()); if (fresh && back.me && back.me.picks.length) AR.toast("You already have picks on this board. Kept those."); else Object.assign(body, {picks:mine, guess});      /* same person, another phone */
    say("Locking it in."); const art = [vault()]; await send(body); box.set(own("picks"), null); AR.shut(); scrollTo(0, 0); if (!body.picks) return;
    AR.boom({title:"Locked in", text:S.board.lines.some(l => mine.some(p => p.l === l.id) && !started(l)) ? "Swap until each game starts." : "Nothing to do now but yell.", art, ms:3600, confetti:0}); setTimeout(() => { AR.snd("stamp"); AR.confetti(130); AR.buzz(45); }, AR.CALM.matches ? 0 : 1250); const g = S.group, on = [...document.querySelectorAll(".boom")].pop(), all = g ? g.rows.concat(g.exile) : []; if (on && all.length > 1) on.firstChild.append(h("div", "kv__who", h("span", "guys", ...all.filter(r => r.picked).slice(0, 4).map(r => AR.guy(r, "smug"))), h("span", null, all.filter(r => r.picked).length + " of " + all.length + " are in", el("small", null, g.waiting.length ? "Asleep: " + names(g.waiting.map(first), 3) : "Nobody can hide now")))); try { AR.arcade("me").catch(() => {}); } catch (_) {}
  };
  /* The three shirts drop, each with its call, and the padlock shuts over them. */
  function vault(){
    const n = h("div", "kv", ...mine.map(p => { const l = line(p.l), v = AR.view(l); return AR.dye(h("span", "kv__c", AR.pic(l), h("b", "n", AR.mark(l, p.s), l.kind === "spread" ? AR.word(l, p.s) : String(l.line))), v.mine || v.t[0], v.g); })), s = svgel("svg", {viewBox:"0 0 120 150", class:"kv__l", "aria-hidden":"true"}), bow = "M34 78V50a26 26 0 0 1 52 0v28";
    const top = svgel("g", {class:"kv__bow"}); top.append(svgel("path", {d:bow, class:"kv__w"}), svgel("path", {d:bow, class:"kv__m"})); s.append(top, svgel("rect", {x:12, y:66, width:96, height:76, rx:22, class:"kv__b"}), svgel("path", {d:"M24 80h72", class:"kv__g"}), svgel("path", {d:"M60 92a10 10 0 0 1 5 18.600l3 15.400H52l3-15.400A10 10 0 0 1 60 92z", class:"kv__k"})); n.append(el("i", "kv__ring"), s); return n;
  }
  /* A pick closed while they were deciding: get the board again so the page shows it, and keep the message up. */
  function trouble(x, st){
    if (fail(x)) return; if (x.status === 401){ S.me = null; if (window.EXILE.setSignedIn) window.EXILE.setSignedIn(false); who(); AR.toast("You were logged out. Log in and your picks are saved.", true); return; }
    st.say(why(x, true), true); if (x.status === 400) load(true);
  }

  /* ---------- a real bet earns a badge, never a better score. The screenshot is made smaller here, read once on the server and not kept ---------- */
  function slip(){
    const st = AR.status(), tick = el("input"), i = el("input"), pick = h("label", "btn btn--wide filebtn is-go", "Choose a screenshot", i); tick.type = "checkbox"; tick.id = "k-21"; i.type = "file"; i.accept = "image/png,image/jpeg,image/webp"; i.id = "k-slip"; i.addEventListener("click", e => { if (tick.checked) return; e.preventDefault(); st.say("Tick the box to confirm you are 21 or older.", true); tick.focus(); });
    i.addEventListener("change", async () => {
      const f = i.files && i.files[0]; if (!f) return; busy = i.disabled = true; pick.classList.add("is-off"); st.say("Reading it. This takes about 10 seconds.");
      try { await ask("slip", {board:S.board.id, image:await shrink(f), media_type:"image/jpeg", tz:Intl.DateTimeFormat().resolvedOptions().timeZone, adult21:true}); await load(true); AR.shut(); AR.boom({title:"Real one", text:"Badge added. Your friends can see it.", art:[STK.shield()]}); }
      catch (x) { if (!fail(x)){ if (i.isConnected && AR.open()) st.say(why(x), true); else AR.toast(why(x), true); } } finally { busy = i.disabled = false; i.value = ""; pick.classList.remove("is-off"); }
    });
    const art = h("div", "kart ktray ktick", ...S.me.picks.map(p => AR.pic(line(p.l)))); art.append(el("span", "ktick__b", "Real ticket"));
    AR.sheet("Got a real ticket?", art, el("p", "sub", "Is one of your three on a real ticket too? Show it and friends see a badge. It has to be placed and still open. Your score stays the same."), h("label", "check", tick, el("span", null, "I am 21 or older. This is for people 21 and over.")), st, pick, el("p", "form__fine", "The screenshot is read once and never saved. Friends see the badge, not the ticket."));
  }
  const shrink = file => new Promise((ok, no) => {
    const u = URL.createObjectURL(file), img = new Image(), bad = () => no(new Error("That image could not be opened. Try a screenshot."));
    img.onload = () => { try { const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight)), c = el("canvas"); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k)); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); const d = c.toDataURL("image/jpeg", .9); ok(d.slice(d.indexOf(",") + 1)); } catch (_) { bad(); } finally { URL.revokeObjectURL(u); } };
    img.onerror = () => { URL.revokeObjectURL(u); bad(); }; img.src = u;
  });

  /* ---------- groups ---------- */
  async function invite(kind, only, quick){
    const g = S.group, b = S.board, w = (only || g.waiting).map(first), by = till() ? whenZ(till()) : "", inn = g.rows.concat(g.exile).filter(r => r.picked).length;
    const text = kind === "nudge" ? (inn > 1 && w.length === 1 ? inn + " picked. " + w[0] + " didn't. " : names(w) + ". ") + "3 picks" + (by ? " before " + by : "") + " or you're exiled." : by && has() ? "My 3 are in. Get yours in before " + by + ". Worst score in " + g.name + " gets exiled every " + (sport === "nba" ? "night" : "week") + "." : g.name + ". Pick 3. Worst scores get exiled every " + (sport === "nba" ? "night" : "week") + ". Last one left wins.";      /* a dare with a clock on it gets more taps than the rules */
    const how = await (quick ? fresh_ : EX.share)({text, url:linkOf(g)}); if (how === "shared" || how === "copied") ping(kind); return how;
  }
  /* The tap made the group first, so it is a moment old. Safari opens its share sheet only right after a tap: too late says "late", and the button is still there. Never the box to copy by hand, nobody asked for it */
  const fresh_ = async o => { if (!navigator.share) return EX.share(o); try { await navigator.share(o); return "shared"; } catch (e) { return e && e.name === "AbortError" ? "no" : "late"; } };

  /* What the chat will see, small: the picture that comes with the link as long as only you are in. The real one is drawn on the server (api/_in/draw.js), this one has the same places and
     the same sizes and follows the typing. Words from the field only go in as text */
  const caps = t => String(t).normalize("NFKD").replace(/\p{M}/gu, "").replace(/[’‘]/g, "'").toUpperCase().replace(/[^A-Z0-9.,!?'"&+\-#@$%/():;*=_ ]/g, " ").replace(/\s+/g, " ").trim(), PEN = el("canvas").getContext("2d"), wide = t => { PEN.font = "italic 900 100px Saira"; return PEN.measureText(t).width / 100 - .012 * t.length; };
  function mini(){
    const N = "#0A1440", s = svgel("svg", {viewBox:"0 0 1200 630", class:"kchat__p", "aria-hidden":"true"}), put = (t, a) => { const n = svgel(t, a); s.append(n); return n; }, way = (d, a) => put("path", Object.assign({d, fill:"none", "stroke-linecap":"round", "stroke-linejoin":"round"}, a)), grad = (id, ...c) => { const g = svgel("linearGradient", {id, x1:0, y1:0, x2:0, y2:1}); c.forEach(([o, f, a]) => g.append(svgel("stop", {offset:o, "stop-color":f, "stop-opacity":a === undefined ? 1 : a}))); return g; };
    const defs = svgel("defs", {}); defs.append(grad("km-s", [0, "#0D1866"], [.46, "#4153D6"], [.6, "#5E2A78"], [.8, "#A8241C"], [1, "#F0512F"]), grad("km-r", [0, "#2F49EE"], [1, "#33113F"]), grad("km-b", [0, "#fff", .34], [1, "#fff", 0])); s.append(defs); put("rect", {width:1200, height:630, fill:"url(#km-s)"});
    way("M96 -30H140L520 560H250ZM1104 -30H1060L680 560H950Z", {fill:"url(#km-b)"}); way("M672 0H724L802 528H594Z", {fill:"#DCE6FF", opacity:.3});
    way("M330 540L388 602 450 584 520 612 580 586 640 612 706 590 760 604 866 590 870 540Z", {fill:"url(#km-r)", stroke:"#FF6A4E", "stroke-width":5}); way("M330 560H870", {stroke:"#E8341F", "stroke-width":18, "stroke-linecap":"butt"}); way("M330 560H870", {stroke:"#fff", "stroke-width":18, "stroke-linecap":"butt", "stroke-dasharray":"17 17"}); way("M316 536L344 518H856L884 536 870 550H330Z", {fill:"#5B75FF", stroke:"#EAF0FF", "stroke-width":5});
    const me = STK.guy("smug", S.me.id), m = /^#s-y-\w+-(\w+)-/.exec((me.querySelector("use") || {getAttribute:() => ""}).getAttribute("href") || ""), skin = {sky:"#8197FF", ice:"#D3DDFF", vio:"#8A66FA", teal:"#33ABE2"}[m && m[1]] || "#4A65F6", limbs = "M483 462L481 510M527 462L529 510M446 430L411 446L433 472M564 432L608 426";
    way(limbs, {stroke:"#EAF0FF", "stroke-width":37}); way(limbs, {stroke:N, "stroke-width":25}); way(limbs, {stroke:skin, "stroke-width":15}); [[434, 474], [613, 425]].forEach(([cx, cy]) => put("circle", {cx, cy, r:12.5, fill:"#fff", stroke:N, "stroke-width":7})); [[478, -1], [532, 1]].forEach(([x, f]) => put("path", {d:"M-9 0H16Q20 -1 19 -6 16 -13 5 -14L-8 -15Q-13 -8 -9 0Z", transform:`translate(${x} 530) scale(${f * 1.75} 1.75)`, fill:"#FF8A2B", stroke:N, "stroke-width":4.6, "stroke-linejoin":"round"}));
    Object.entries({x:400, y:278, width:209, height:209}).forEach(([k, v]) => me.setAttribute(k, v)); s.append(me);
    put("circle", {cx:698, cy:400, r:71, fill:"rgba(10,20,64,.45)", stroke:"#fff", "stroke-width":11, "stroke-dasharray":"28 16.600", "stroke-linecap":"round"}); way("M677 486V512M719 486V512", {stroke:"#fff", "stroke-width":11, "stroke-dasharray":".1 19"});
    const ball = STK.ball(sport); Object.entries({x:326, y:462, width:84, height:84}).forEach(([k, v]) => ball.setAttribute(k, v)); s.append(ball);
    const word = (t, x, y, size, line, cls) => { const n = svgel("text", {x, y, "font-size":size, "text-anchor":"middle", "stroke-width":line, transform:`rotate(-3 ${x} ${y})`, class:"kchat__w" + (cls || "")}); n.append(...[].concat(t)); return n; }, box = put("g", {}), red = t => { const n = svgel("tspan", {class:"is-red"}); n.textContent = t; return n; };
    s.append(word("YOU", 698, 425, 74, 12)); const C = .69, room = 256, fit = (L, max, high) => { const w = Math.max(...L.map(wide)); return Math.min(max, 1096 / w, high / (1 + w * .026 / C)); };
    return {node:s, set(name){
      const t = caps(name), T = (t.match(/[A-Z0-9]/g) || []).length < 2 ? "YOUR GROUP CHAT" : t, W = T.split(" "), one = fit([T], 216, (room - 92) / C), two = W.slice(1).map((_, i) => [W.slice(0, i + 1).join(" "), W.slice(i + 1).join(" ")]).sort((a, b) => Math.max(...a.map(wide)) - Math.max(...b.map(wide)))[0], z2 = two ? fit(two, 148, (room - 80) / (C + .84)) : 0, L = z2 > one * 1.12 ? two : [T], z = L.length > 1 ? z2 : one;
      const up = .026 * wide(L[0]) * z, zs = Math.max(64, Math.min(104, Math.max(z * .78, Math.min(z, 92)), (room - up - 26 - z * (C + (L.length - 1) * .84)) / C)), y = 30 + Math.max(0, (room - up - 26 - z * (C + (L.length - 1) * .84) - zs * C) / 2) + up + z * C;
      box.replaceChildren(...[...L.map((q, i) => [q, y + i * z * .84, z]), [["1 IS IN. ", red(has() && S.board && S.board.status === "open" && !till() ? "YOU'RE LATE." : "ARE YOU?")], y + (L.length - 1) * z * .84 + 26 + zs * C, zs]].map(([q, Y, size]) => word(q, 600, Y.toFixed(1), size.toFixed(1), (size * .2).toFixed(1))));
    }};
  }
  function bubble(){ const m = mini(), b = el("b"), by = (S.me && first(S.me.name)) || "A friend", n = h("figure", "kchat", m.node, h("figcaption", null, b, el("small", null, "joinexile.com"))); n.setAttribute("aria-label", "What the chat will see"); return {node:n, set(name){ m.set(name); b.textContent = by + " wants you in" + (name.trim() ? " " + name.trim() : ""); }}; }
  /* Picks are in and there is nobody to play yet: name the group, send the link. */
  function start(tap){
    const g = S.group, v = S.invite, join = fn => [btnIco("add", "Join " + v.name, "btn btn--wide btn--loud is-go", fn), v.out ? el("p", "form__fine", "The person who runs this group took you out of it.") : null];
    if (!S.me && v && !tap) return part("k-start", ["j1", v.name], () => join(joinOnly)); if (S.me && v && (has() || !tap)) return part("k-start", ["j2", v.name, v.out], () => join(async e => { const b = e.currentTarget; b.disabled = true; try { await send({}); AR.toast("You're in " + v.name + "."); } catch (x) { if (!fail(x)) AR.toast(why(x), true); b.disabled = false; } }));
    if (tap || !S.me || v) return part("k-start", null);
    if (g) return g.players > 1 ? part("k-start", null) : part("k-start", ["g", g.id, g.name], () => { const c = bubble(); c.set(g.name); return [h("div", "pan kstart", h("div", "knew knew--go is-made", h("div", "knew__t", el("h2", null, "Nobody to beat yet."), el("p", "sub", "They tap 3 and they're in. Five or more is best.")), c.node, btnIco("send", "Send the link", "btn btn--wide btn--loud is-go", () => invite("share"))))]; });
    part("k-start", ["m"], () => [h("div", "pan kstart", maker(true))]);
  }
  /* big: right after the first three are locked. The name is there already (theirs) and under it what the chat will see, so it is one tap until the link is in the chat: it makes the group and
     opens the share sheet in the same go. Nothing slow may come in between (see fresh_). Was it too slow, the same spot says "Send the link" once more */
  function maker(big){
    const i = el("input"), go = big ? btnIco("send", "Send the link", "btn btn--wide btn--loud is-go") : btn("Make it", "btn is-go"), mine_ = big && S.me ? first(S.me.name) : "", c = big ? bubble() : null, f = big ? h("form", "knew knew--go", h("div", "knew__t", el("h2", null, "Now get your friends in."), el("p", "sub", "They tap their 3, the worst score goes home.")), h("span", "knew__i", i, ico("pen")), c.node, go) : h("form", "knew", i, go);
    i.type = "text"; i.maxLength = 30; i.placeholder = "Sunday Crew"; i.setAttribute("aria-label", "Group name"); i.id = "k-newname"; go.type = "submit";
    if (big){ i.value = mine_ && mine_.length < 16 ? mine_ + "'s crew" : "Sunday Crew"; i.autocomplete = "off"; i.enterKeyHint = "send"; i.addEventListener("focus", () => setTimeout(() => i.select(), 0)); const show = () => c.set(i.value); i.addEventListener("input", show); show(); if (document.fonts) document.fonts.load("italic 900 100px Saira").then(show, () => {}); }
    f.addEventListener("submit", async e => { e.preventDefault(); if (i.value.trim().length < 2){ AR.toast("Give your group a name first.", true); i.focus(); return; } go.disabled = true;
      try { const c = code; code = ""; try { await send({create:i.value, group:undefined}); } catch (x) { code = c; throw x; } AR.shut(); const n = $("k-start"), how = big ? invite("share", null, true) : null; if (n.hidden) scrollTo(0, 0); else n.scrollIntoView({block:"center"}); const r = await how; if (!big || r === "late") AR.toast(S.group.name + " is up. " + (big ? "One more tap sends it." : "Send the link.")); else if (r === "copied") AR.toast("Copied. Paste it in the group chat."); }
      catch (x) { if (!fail(x)) AR.toast(why(x), true); go.disabled = false; } }); return f;
  }
  /* The board has closed for this week, but the link still gets them in. */
  function joinOnly(){ AR.login({fresh:true, title:"Join " + S.invite.name, text:S.invite.late === false ? "You play from the next board on." : "You start in exile and play your way in.", name:async n => { await send({name:n}); }, done:() => { scrollTo(0, 0); AR.toast("You're in " + (S.group ? S.group.name : "") + "."); }}); }
  function menu(){
    const g = S.group, m = el("div", "kmenu"), item = (k, t, fn, cls, side) => { const b = btn("", cls, fn); b.append(ico(k), el("span", null, t)); if (side) b.append(el("small", null, side)); m.append(b); return b; };
    const act = async (action, body, note) => { try { take(await ask(action, Object.assign({group:g.id}, body)), false); AR.shut(); if (note) AR.toast(note); } catch (x) { if (!fail(x)) AR.toast(why(x), true); } };
    if (S.groups.length > 1) S.groups.forEach(x => item("users", x.name, async () => { box.set("group", x.id); AR.shut(); stage = null; await load(); scrollTo(0, 0); }, x.id === g.id ? "is-on" : "", plural(x.players, "player")));
    [["games", "Your group", "/group", "Table, chat, history"], ["tv", "TV mode", "/tv", "The big screen"]].forEach(([k, t, to, side]) => { const a = h("a", null, ico(k), el("span", null, t), el("small", null, side)); a.href = to + "?g=" + encodeURIComponent(g.id); m.append(a); });
    item("send", "Bring a friend", () => invite("share")); if (has() && S.board.status === "open" && !S.me.picks.every(real)) item("slip", "Real ticket?", slip, "", "Ages 21 and up"); item("plus", "Start another group", () => AR.sheet("Start a group", el("p", "sub", "Your same 3 picks count in every group."), maker()));
    if (g.owner){
      item("pen", "Rename the group", () => { const i = el("input"), go = btn("Save", "btn is-go"), f = h("form", "knew", i, go); i.type = "text"; i.maxLength = 30; i.value = g.name; i.setAttribute("aria-label", "Group name"); go.type = "submit"; f.addEventListener("submit", e => { e.preventDefault(); act("rename", {name:i.value}); }); AR.sheet("Rename the group", f); });
      item("cut", "Take somebody out", () => { const l = el("div", "kmenu"); g.rows.concat(g.exile).filter(r => !r.me).forEach(r => { const b = btn("", "is-bad", () => sure("Take " + r.name + " out?", "The link won't let them back in.", "Take them out", () => act("kick", {user:r.id}, r.name + " is out."))); b.append(AR.guy(r, "sad"), el("span", null, r.name)); l.append(b); }); AR.sheet("Take somebody out", l.children.length ? l : el("p", null, "It's just you in here.")); });
      item("link", "Make a new invite link", () => sure("Make a new link?", "The old link stops working right away.", "Make a new link", () => act("new_code", {}, "New link is ready.")));
    }
    item("door", "Leave this group", () => sure("Leave " + g.name + "?", g.owner && g.players > 1 ? "Whoever has been in the longest takes over." : "You can come back with the invite link.", "Leave", async () => { box.set("group", null); stage = null; await act("leave", {}, "You left " + g.name + "."); }), "is-bad"); AR.sheet(g.name, m);
  }
  const sure = (title, text, yes, fn) => AR.sheet(title, el("p", "sub", text), h("div", "actions", btn(yes, "btn btn--danger", fn), btn("Never mind", "btn btn--ghost", AR.shut)));
  function past(tap){
    const g = S.group; if (tap || !g || !g.past || !g.past.length) return part("k-past", null);
    part("k-past", g.past, () => { const all = g.rows.concat(g.exile), face = (n, mood) => { const r = all.find(x => x.name === n); return AR.guy(r || {name:n}, mood); }, meN = (all.find(x => x.me) || {}).name, who = L => { const t = names(L.includes(meN) ? ["you"].concat(L.filter(n => n !== meN)) : L); return t.charAt(0).toUpperCase() + t.slice(1); }, ul = h("ul", "kpast", ...g.past.slice().reverse().map(r => { const out = r.cut.concat(r.ghosts); return h("li", null, el("b", null, r.name), h("span", "guys", ...(r.champion ? [face(r.champion, "smug")] : out.slice(0, 4).map(n => face(n, "dead")))), h("p", null, r.champion ? who([r.champion]) + " won it all." : who(out) + " got exiled." + (r.back.length ? " " + who(r.back) + " got back in." : ""), el("small", null, r.left + " left"))); })); return [h("div", "hd", el("h2", null, "So far")), ul]; });
  }

  /* ---------- for somebody who is new: what happens after the three taps, acted out by five made up friends ---------- */
  let show = null;
  function demo(tap){
    clearInterval(show); if (S.group || S.invite || S.me || (S.board && !tap)) return part("k-demo", null);
    part("k-demo", ["demo"], () => {
      const P = [["Maya", "smug", "3 for 3"], ["Theo", "happy", "2 for 3"], ["Cole", "happy", "2 for 3"], ["Jake", "hope", "1 for 2"], ["Priya", "panic", "1 for 3"]].map(([n, m, t]) => ({n, m, t})), row = (p, i) => { const r = h("div", "kd", AR.guy({id:p.n}, p.m), h("b", null, p.n), h("span", "n", p.t)); r.style.setProperty("--y", i); return r; }, R = P.map(row), t = h("div", "kdemo__t", h("div", "kdemo__l", el("i", "hazard")), ...R, h("span", "kdemo__s", STK.stamp("Exiled"))), say = el("p", "kdemo__p", "Two games left. Jake is safe."); let k = 0;
      const step = () => { k ^= 1; t.classList.toggle("is-cut", !!k); R[3].style.setProperty("--y", k ? 4.55 : 3); R[4].style.setProperty("--y", k ? 3 : 4.55); R[3].children[0].replaceWith(AR.guy({id:"Jake"}, k ? "dead" : "hope")); R[4].children[0].replaceWith(AR.guy({id:"Priya"}, k ? "smug" : "panic")); R[3].lastChild.textContent = k ? "1 for 3" : "1 for 2"; R[4].lastChild.textContent = k ? "2 for 3" : "1 for 2"; say.textContent = k ? "Priya hits late. Jake got exiled. Sorry, Jake." : "One game left. Priya is under the line."; };
      R[4].style.setProperty("--y", 4.55); t.setAttribute("aria-hidden", "true"); if (!AR.CALM.matches && window.IntersectionObserver) new IntersectionObserver(e => { clearInterval(show); if (e[0].isIntersecting) show = setInterval(() => { if (!document.hidden) step(); }, 2600); }, {threshold:.4}).observe(t); else step();
      return [h("div", "kdemo pan", h("div", null, AR.loud(el("h2"), "Fewest hits gets exiled"), say, el("p", "sub", "About 3 in 10 go home every " + (sport === "nba" ? "night" : "week") + ". Exile isn't the end: the best score down there gets back in. Last one left wins."), btn("Show me how it works", "btn btn--ghost btn--small", how)), t)];
    });
  }
  /* what else there is to do until the next board */
  function later(tap){ if (tap || (S.board && !has() && S.board.status === "open" && live())) return part("k-next", null); part("k-next", ["next"], () => [AR.next("knockout")]); }

  /* ---------- how it works ---------- */
  function how(){
    const cardArt = h("span", "khow", ART.jersey("BUF", "17", "nfl"), ART.jersey("SA", "1", "nba")), nba = sport === "nba";
    AR.how("How it works", [[cardArt, "Ten close calls. Tap over or under on 3. Everybody gets the same board."], [STK.lock(), "Swap until " + (nba ? "tip off" : "kickoff") + ". Nobody sees a pick before its game starts."], [STK.stamp("Exiled"), "Fewest hits gets exiled. About 3 in 10 go home. No picks means you go too."], ["swap", "Tied? The closest guess on total points in the last game stays."], [STK.island([], 3), "Exile isn't the end. Keep picking. The best score down there gets back in."], [STK.trophy(), nba ? "Monday, Wednesday, Friday, Sunday. Last one left wins the week." : "Last one left wins. Then a new run starts with everybody back in."]], "Free. No prizes, no entry fee, nothing to bet.");
  }
  $("k-how").addEventListener("click", how);
  $("k-again").addEventListener("click", () => { $("k-oops").hidden = true; $("k-wait").hidden = false; load(); });
  $("k-sport").replaceChildren(AR.leagues(sport, k => { sport = k; S = null; edit = false; mine = []; stage = null; was = null; rows.clear(); Object.keys(parts).forEach(p => { parts[p] = null; }); $("k-page").hidden = true; $("k-bar").hidden = true; document.body.classList.remove("has-tray"); $("k-wait").hidden = false; load(); }));
  load();
})();
