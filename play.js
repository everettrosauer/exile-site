/* The lineup: your picks for the week (one to three), the special event (up to two bets) when your league runs one, and adding a pick from a screenshot.
   The server decides everything that matters: what the screenshot says, which game it is, the odds it scores at,
   which week it belongs to, when it locks and what it scores. This file shows that and collects your confirmation.
   The image is shrunk on your device, sent once to be read, and never stored. No stake is ever read, asked for or shown. */
(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const VIEWS = ["b-wait", "b-oops", "b-out", "b-in"];
  const show = id => VIEWS.forEach(v => { $(v).hidden = v !== id; });
  $("b-reload").addEventListener("click", () => location.reload());
  const EX = window.EX, cfg = window.EXILE && window.EXILE.supabase;
  if (!EX || !EX.sb || !cfg){ $("b-oops-d").textContent = "A file this page needs did not load. Reload the page, or write to hello@joinexile.com."; show("b-oops"); return; }

  const sb = EX.sb, el = EX.el;
  const KIND = {bet:"Bet", parlay:"Parlay"};
  const STAT = EX.STAT || {}, PERIOD = EX.PERIOD || {};
  const LEG = {won:"Hit", lost:"Miss", push:"Push"};
  const dlg = $("add"), STEPS = ["add-pick", "add-wait", "add-no", "add-form"];
  const POLL_LIVE = 25000, GAME_MS = 6 * 3600e3, CACHE_MS = 10 * 60e3;
  let me = null, board = null, home = null, spx = {}, skew = 0, tab = "live", got = null, busy = false, timer = null, polls = 0, fresh = null, lastLoad = 0;

  const call = body => EX.call("receipts", body);

  /* ---------- words and numbers ---------- */
  const whenNY = EX.whenNY, weekName = EX.weekName;
  const nowMs = () => Date.now() + skew;
  function until(iso){
    let mins = Math.round((Date.parse(iso) - nowMs()) / 60000);
    if (!(mins > 0)) return "";
    const d = Math.floor(mins / 1440); mins -= d * 1440;
    const h = Math.floor(mins / 60), m = mins - h * 60, s = (n, w) => n + " " + w + (n === 1 ? "" : "s");
    if (d) return "in " + s(d, "day") + (h ? " " + s(h, "hour") : "");
    if (h) return "in " + s(h, "hour") + (m ? " " + s(m, "minute") : "");
    return "in " + s(m, "minute");
  }
  /* the same wait, short enough for a ticket's top line: "in 2 days", "in 4h 59m", "in 12 min" */
  function untilShort(iso){
    const mins = Math.round((Date.parse(iso) - nowMs()) / 60000);
    if (!(mins > 0)) return "";
    if (mins >= 2880) return "in " + Math.floor(mins / 1440) + " days";
    const h = Math.floor(mins / 60), m = mins - h * 60;
    return h ? "in " + h + "h" + (m ? " " + m + "m" : "") : "in " + m + " min";
  }
  const n1 = v => String(Math.round(Number(v) * 10) / 10);             /* points as printed: 66.6, 75 */
  const n0 = v => String(Math.round(Number(v)));
  const has = v => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
  const pct = p => (Math.round(p * 1000) / 10).toFixed(1).replace(/\.0$/, "") + "%";
  const pctShort = p => EX.pct0(p).replace("under 1%", "<1%").replace("over 99%", "99%+");
  const missTop = chance => Math.round(100 * (1 - Number(chance)));     /* the best a miss can score: 100 x (1 - chance) */
  const say = (text, bad) => { const s = $("b-status"); s.textContent = text || ""; s.classList.toggle("is-error", !!bad); };
  const shutOf = w => (w && w.shut) || (w && w.locked_in ? "locked_in" : null);
  /* Par: in a week where the server says so (w.par), a slot the player skips scores that many points, the same as the average
     pick, once the lineup locks and as long as one pick is in. No w.par: an empty slot is worth nothing, as before. */
  const parOf = w => (w && typeof w.par === "number" ? w.par : null);
  const spBets = sp => (sp ? sp.picks.filter(p => Number(p.slot) > 3 && Number(p.slot) <= 3 + SP_BETS) : []);
  const picksIn = key => ((board.plays[key] || []).length) + spBets(specialFor(key)).length;
  const legsOf = p => (Array.isArray(p && p.legs) ? p.legs.filter(l => l && l.label) : []);
  const graded = p => p.status !== "locked";
  const started = p => nowMs() >= Date.parse(p.starts_at);

  /* A number that counts up to its new value. The first paint and people who asked for less motion get the number at once. */
  function countTo(node, value, fmt){
    const to = Number(value) || 0, from = typeof node._v === "number" ? node._v : null;
    node._v = to;
    if (from === null || from === to || EX.calm() || document.hidden || !window.requestAnimationFrame){ node.textContent = fmt(to); return; }
    const t0 = performance.now(), span = 600;
    const step = t => { if (node._v !== to) return; const k = Math.min(1, (t - t0) / span), e = 1 - Math.pow(1 - k, 3); node.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ---------- what the server said, kept for the session so the page opens at once ---------- */
  const cacheKey = () => "exile_play_" + (me ? me.id : "");
  function save(){ try { sessionStorage.setItem(cacheKey(), JSON.stringify({at: Date.now(), board, home, spx})); } catch (_) {} }
  function restore(){
    try { const c = JSON.parse(sessionStorage.getItem(cacheKey()) || "null"); if (!c || !c.board || Date.now() - c.at > CACHE_MS) return false; board = c.board; home = c.home || null; spx = c.spx || {}; EX.display(board.display); skew = 0; return true; }
    catch (_) { return false; }
  }
  const take = b => { EX.display(b.display); board = b; skew = Date.parse(b.now) - Date.now(); };

  /* My side of this week's matchup, as the league sees it: it carries each pick's live chance and the numbers behind a leg. */
  function mySlot(id){
    const m = home && home.matchup;
    if (!m || !m.me || !board || !m.week || m.week.id !== board.weeks.live.id) return null;
    const s = m[m.me];
    return (s && Array.isArray(s.slots) && s.slots.find(x => x && x.id === id)) || null;
  }

  /* The special event for the week on screen: from my matchup, from a pick I already made, or asked once from each league. */
  function specialFor(key){
    if (!board) return null;
    const w = board.weeks[key], picks = ((board.special && board.special[key]) || []).slice().sort((a, b) => a.slot - b.slot), pick = picks[0] || null;      /* up to two bets on one event: slots 4 and 5 */
    const m = home && home.matchup;
    if (m && m.special && m.special.week === w.id && m.league) return {league: m.league.id, name: m.league.name, ev: m.special, picks};
    for (const id of Object.keys(spx)){ const x = spx[id]; if (x && x.ev && x.ev.week === w.id) return {league: id, name: x.name, ev: x.ev, picks}; }
    if (pick){ const lg = pick.checks && pick.checks.league; return lg ? {league: lg, name: "", ev: {title: "Special event", locks_at: pick.locks_at, status: graded(pick) ? "final" : "open", locked: nowMs() >= Date.parse(pick.locks_at)}, picks} : null; }
    return null;
  }
  /* Leagues that did not come with a matchup this week (not started yet, or more than one league): ask each once whether it runs an event. */
  async function askSpecials(){
    if (!home || !Array.isArray(home.leagues)) return false;
    const m = home.matchup, known = m && m.special && m.league ? m.league.id : null;
    const todo = home.leagues.filter(l => l.id !== known && l.status !== "done" && !(l.id in spx)).slice(0, 3);
    if (!todo.length) return false;
    await Promise.all(todo.map(async l => {
      try { const out = await EX.call("special", {action:"get", league:l.id}); const e = out && out.event; spx[l.id] = e ? {name: l.name, ev: {id: e.id, week: e.week, title: e.title, blurb: e.blurb, locks_at: e.locks_at, status: e.status, locked: !!e.locked}} : {name: l.name, ev: null}; }
      catch (_) { /* an older server, or no event: nothing to show */ }
    }));
    return true;
  }

  /* ---------- one pick ---------- */
  function tagsFor(p){
    const t = [], c = p.checks || {};
    if (c.edited && c.edited.length) t.push("Edited by hand");
    if (c.old_slip) t.push("Old slip");
    if (c.boost) t.push("Boosted");
    if (c.same_slip_elsewhere) t.push("Same slip on another lineup");
    if (c.settled_by === "receipt") t.push("Settled by screenshot");
    if (c.price === "off") t.push("Slip price did not fit the market");
    if (c.corrected) t.push("Corrected after a stat change");
    if (c.settled_by === "commissioner") t.push("Ruled by the commissioner");
    if (c.no_result) t.push("Never settled. Scores nothing");
    if (c.no_slip) t.push("No slip in 72 hours");
    if (c.late_slip) t.push("Settled by a late slip");
    if (c.push_dropped) t.push("A leg pushed");
    if (c.unreadable) t.push("Could not be graded");
    return t;
  }
  async function act(body, done){
    if (busy) return;
    busy = true; say("");
    try { const out = await call(body); take(out.board); save(); paint(); say(done); }
    catch (e) { say(e.message, true); }
    finally { busy = false; }
  }
  const feedGrades = legs => Array.isArray(legs) && legs.length > 0 && legs.every(l => l && l.auto === true);
  const legWord = l => {
    if (LEG[l.out]) return [LEG[l.out], "is-" + l.out];
    const v = l.live;
    if (v && v.state !== "pre"){
      if (v.sure && v.now === "won") return ["Hit", "is-won"];
      if (v.sure && v.now === "lost") return ["Miss", "is-lost"];
      return ["Live", "is-live"];
    }
    return [l.auto === false ? "Needs the slip" : "", ""];
  };
  const legKey = l => { const [w] = legWord(l); return w === "Hit" ? "hit" : w === "Miss" ? "miss" : w === "Live" ? "live" : "wait"; };
  const twoTap = (btn, label, go) => btn.addEventListener("click", () => {
    if (btn.dataset.sure) return go();
    btn.dataset.sure = "1"; btn.textContent = "Tap again to confirm";
    setTimeout(() => { delete btn.dataset.sure; btn.textContent = label; }, 4000);
  });

  /* Why a miss scored what it did, in one short line. Only says a number the data really has. */
  function missWhy(p, slot){
    const legs = legsOf(p);
    if (legs.length > 1){
      const won = legs.filter(l => l.out === "won").length, counted = legs.filter(l => l.out === "won" || l.out === "lost").length;
      return counted > 1 ? won + " of " + counted + " legs hit." : "Missed.";
    }
    const l = legs[0], sl = slot && Array.isArray(slot.legs) ? slot.legs[0] : null, c = has(p.chance_fair) ? Number(p.chance_fair) : null;
    let by = null, verb = "Missed by ";
    if (l && has(l.line) && (l.market === "player_prop" || l.market === "total") && l.live && has(l.live.v)) by = Math.abs(Number(l.live.v) - Number(l.line));
    else if (l && l.market === "spread" && has(l.line) && sl && has(sl.now)) by = Math.abs(Number(sl.now) + Number(l.line));
    else if (l && l.market === "moneyline" && sl && has(sl.now) && Number(sl.now) < 0){ by = Math.abs(Number(sl.now)); verb = "Lost by "; }
    const top = c !== null ? 100 * (1 - c) : 0, share = top > 0 && has(p.points) ? Number(p.points) / top : null;
    const feel = by === null || share === null ? "" : share >= 0.7 ? " Close call." : share <= 0.2 ? " Not close." : "";
    return by !== null && by > 0 ? verb + n1(by) + "." + feel : "Missed.";
  }

  function settle(p){
    const pick = el("input"); pick.type = "file"; pick.accept = "image/png,image/jpeg,image/webp";
    pick.addEventListener("change", async () => {
      const file = pick.files && pick.files[0];
      if (!file || busy) return;
      busy = true; say("Reading the settled slip.");
      try { const img = await shrink(file); const out = await call({action:"settle", id:p.id, image:img.data, media_type:img.type}); take(out.board); save(); paint(); say("Settled."); }
      catch (e) { say(e.message, true); }
      finally { busy = false; }
    });
    pick.click();
  }

  const openLegs = new Set();           /* parlays whose legs are opened up: they stay open through a refresh */
  const shownPts = new Map();           /* the points last drawn for each pick, so a change counts up from there */

  /* One slot as a ticket stub: the pick on the left, one big number on the stub. A tap opens the longer facts. */
  function slotCard(n, p){
    const li = el("li", "slot"), spot = "Pick " + n;
    let row = el("div", "tk"), main = el("div", "tk__m"), stub = el("div", "tk__s");
    if (!p){
      li.classList.add("is-empty");
      const par = parOf(board.weeks[tab]), some = picksIn(tab) > 0;
      if (shutOf(board.weeks[tab])){
        row.classList.add("tk--empty", "is-shut"); li.classList.add("is-shut");
        const skip = par !== null && some;               /* skipped with a pick in: it scores par */
        main.append(el("small", "tk__k", spot), el("b", "tk__name", skip ? "Skipped" : "Closed"));
        if (skip){ li.classList.add("is-skip"); main.append(el("small", "tk__sub", "Scores the same as the average pick")); stub.append(el("b", "slot__pts tk__n d", n1(par)), el("small", "tk__l", "points")); }
        row.append(main, stub); li.append(row); return li;
      }
      row = el("button", "tk tk--empty slot__add"); row.type = "button"; main = el("span", "tk__m"); stub = el("span", "tk__s");
      main.append(el("small", "tk__k", spot), el("span", "tk__name", "Any bet or parlay from any app on any sport"));
      if (par !== null && some) main.append(el("small", "tk__sub slot__skip", "Or skip it and it scores " + n1(par) + "."));      /* nobody has to fill a slot */
      stub.append(el("span", "mini", "Add"));
      row.append(main, stub); row.addEventListener("click", openSheet); li.append(row);
      return li;
    }
    row = el("button", "tk slot__how"); row.type = "button"; main = el("span", "tk__m"); stub = el("span", "tk__s");
    const foot = el("div", "slot__foot"), slot = mySlot(p.id), legs = legsOf(p), c0 = p.checks || {};
    const done = graded(p), on = started(p), chance = has(p.chance_fair) ? Number(p.chance_fair) : null;
    const won = legs.filter(l => legKey(l) === "hit").length, missed = legs.filter(l => legKey(l) === "miss").length, dead = !done && missed > 0;
    const word = p.open ? "open" + (until(p.locks_at) ? " for " + until(p.locks_at).replace(/^in /, "") : "") : done ? ({won:"hit", lost:"missed", push:"push", void:"void"})[p.status] || "final" : on ? "live" : "locked";
    main.append(el("small", "tk__k" + (p.status === "won" ? " is-pos" : p.status === "lost" ? " is-neg" : done ? " is-flat" : ""), spot + ", " + word), el("span", "tk__name", EX.playName(p)));
    const notes = [[KIND[p.kind] || "Pick", p.platform].filter(Boolean).join(", ") + "."];
    if (p.starts_at) notes.push((on ? "Started " : "Starts ") + whenNY(p.starts_at) + ".");
    const nums = l => { const x = EX.legNums(l); return x && x.now !== null && !/lead$/.test(x.unit) ? n1(x.now) + " / " + (x.dir === "under" ? "under " : "") + n1(x.need) : ""; };

    if (legs.length > 1){
      const c = {hit:0, live:0, miss:0, wait:0}; legs.forEach(l => c[legKey(l)]++);
      const wrap = el("span", "chainrow"), dots = el("span", "chain" + (legs.length > 7 ? " chain--many" : "")); dots.setAttribute("role", "img");
      dots.setAttribute("aria-label", [[c.hit, "hit"], [c.live, "live"], [c.miss, "missed"], [c.wait, "waiting"]].filter(z => z[0]).map(z => z[0] + " " + z[1]).join(", "));
      legs.forEach(l => dots.append(el("i", "is-" + legKey(l))));
      wrap.append(dots);
      if (on || done) wrap.append(el("b", "chain__n", won + " of " + legs.length + " in"));
      main.append(wrap);
      const games = legs.map(l => EX.legGame(l)), same = !!games[0] && games.every(g => g === games[0]);
      const box = el("details", "slot__picks"), sm = el("summary", "mini", legs.length + " legs");
      box.open = openLegs.has(p.id); box.addEventListener("toggle", () => { if (box.open) openLegs.add(p.id); else openLegs.delete(p.id); });
      box.append(sm);
      if (same) box.append(el("p", "slot__game", games[0]));
      const ul = el("ul", "slot__legs");
      legs.forEach(l => { const [w, cls] = legWord(l), i = el("li", cls), nn = nums(l), x = EX.legNums(l);
        const t = el("b", null, EX.legText(l)); i.append(t);
        if (nn && !LEG[l.out]) i.append(el("em", "num", nn));
        i.append(el("span", null, w || (done ? "Not needed" : on ? "Waiting" : "Not started")));
        if (x && x.now !== null && !LEG[l.out] && !/lead$/.test(x.unit)){ const bar = el("span", "legbar"), f = el("i"); f.style.width = (x.dir === "under" ? Math.min(100, x.fill) : x.fill) + "%"; if (x.dir === "under" && x.now > x.need) bar.classList.add("is-over"); bar.append(f); i.append(bar); }
        ul.append(i); });
      box.append(ul); foot.append(box);
    } else if (legs.length === 1 && legs[0].live && legs[0].live.state !== "pre" && !done){
      const v = legs[0].live, nn = nums(legs[0]);
      main.append(el("small", "tk__sub is-live slot__live", [nn, v.text, v.clock ? EX.clock(v.clock) : ""].filter(Boolean).join(", ") + "."));
    }
    const waits = legs.filter(l => l.wait && !l.out).map(l => (legs.length > 1 ? EX.legText(l) + ": " : "") + l.wait);
    if (waits.length && !done) notes.push(...waits);

    /* the line under the name: what it can score, or why it scored what it did */
    let line = "";
    if (done){
      if (p.status === "won") line = legs.length > 1 ? "All " + legs.length + " legs in." : "Hit.";
      else if (p.status === "lost") line = c0.no_slip ? "No slip in 72 hours. Counted as a miss." : missWhy(p, slot);
      else if (p.status === "push") line = "Push. The average, 50.";
      else if (p.status === "void") line = Number(p.points) > 0 ? (c0.postponed ? "A game was postponed. The average, " + n1(p.points) + "." : "Void. The average, " + n1(p.points) + ".") : "Void. Scores nothing.";
    } else if (dead) line = "A leg missed. Still earning credit for every leg that hits.";
    else if (has(p.hit) && chance !== null) line = "Hit " + n1(p.hit) + ". Miss 0 to " + missTop(chance) + ".";
    if (line) main.append(el("small", "tk__sub slot__if" + (done ? " is-why" : ""), line));

    /* the stub: points once there are any, else the chance to hit */
    const put = (text, cls, label) => { const b = el("b", ("slot__pts tk__n d " + (cls || "")).trim(), text); stub.append(b); if (label) stub.append(el("small", "tk__l", label)); return b; };
    if (has(p.points) && (done || dead)){
      const v = Number(p.points), b = put("", p.status === "won" ? "pos" : "", done ? (p.status === "push" ? "push" : p.status === "void" ? "void" : "points") : "so far");
      b._v = shownPts.has(p.id) ? shownPts.get(p.id) : (done && fresh === null ? 0 : undefined);      /* a pick that just went final counts up */
      if (b._v === undefined) delete b._v;
      countTo(b, v, n1); shownPts.set(p.id, v);
    } else {
      const ch = EX.chanceOf(slot) || EX.chanceOf(p);
      if (ch) put(pctShort(ch.p), on ? "is-blue" : "", ch.basis === "live" ? "to hit, live" : "to hit");
      else put(on ? "Live" : "Set", "tk__n--word" + (on ? " is-blue" : ""), "");
      if (!done && !p.open) notes.push(on ? (feedGrades(p.legs) ? "Exile is following this live." : "Part of this needs the settled slip.") : feedGrades(p.legs) ? "Locked. Exile grades it." : "Locked.");
    }
    if (chance !== null) notes.push("Chance at lock: " + pct(chance) + ". A hit scores " + n1(100 - 50 * chance) + ". A miss scores 0 to " + missTop(chance) + (legs.length > 1 ? ", by how many legs hit." : ", by how close it comes."));
    notes.push("Money never counts. Exile does not read your stake.");
    row.append(main, stub); if (EX.deco) EX.deco(row, p); li.append(row);
    if (fresh === p.id) li.classList.add("is-new");

    const tags = tagsFor(p);
    if (tags.length){ const w = el("div", "slot__tags"); tags.forEach(t => w.append(el("span", "pill", t))); foot.append(w); }
    const acts = el("div", "slot__acts");
    if (p.open){
      const r = el("button", "mini mini--no", "Remove"); r.type = "button";
      twoTap(r, "Remove", () => act({action:"remove", id:p.id}, "Removed."));
      acts.append(r);
    } else if ((!done && on && !feedGrades(p.legs)) || (p.status === "lost" && c0.no_slip)){
      const c = el("button", "mini", "Settle with a screenshot"); c.type = "button";
      c.addEventListener("click", () => settle(p));
      acts.append(c);
    }
    row.setAttribute("aria-haspopup", "dialog");
    row.addEventListener("click", () => EX.popup(EX.playName(p), notes));
    if (acts.children.length) foot.append(acts);
    if (foot.children.length) li.append(foot);
    return li;
  }

  /* The league's own game: two cards, one for each bet a player may put on it. Lines come from the house, no slip. Each is picked on the event's own page. */
  const SP_BETS = 2, spPick = (sp, n) => sp.picks.find(p => Number(p.slot) === 3 + n) || null;
  function specialCard(sp, n){
    const li = el("li", "slot slot--sp"), a = el("a", "tk tk--sp"), main = el("span", "tk__m"), stub = el("span", "tk__s");
    a.href = "/special?league=" + encodeURIComponent(sp.league) + (n > 1 ? "&bet=" + n : "");
    const ev = sp.ev, p = spPick(sp, n), locked = !!ev.locked || nowMs() >= Date.parse(ev.locks_at), left = untilShort(ev.locks_at);
    const state = p && graded(p) ? ({won:"hit", lost:"missed", push:"push", void:"void"})[p.status] || "final" : locked ? (ev.status === "final" ? "final" : "locked") : left ? "locks " + left : "open";
    main.append(el("small", "tk__k" + (p && p.status === "won" ? " is-pos" : p && p.status === "lost" ? " is-neg" : ""), "Special bet " + n + ", " + state));
    if (p){
      const legs = legsOf(p), chance = has(p.chance_fair) ? Number(p.chance_fair) : null;
      main.append(el("span", "tk__name", legs.length > 1 ? legs.length + " pick special" : EX.whole(p.label, 120)));
      main.append(el("small", "tk__sub", ev.title + (sp.name ? ", " + sp.name : "") + "."));
      if (has(p.points) && graded(p)){ const b = el("b", "slot__pts tk__n d" + (p.status === "won" ? " pos" : "")); b._v = shownPts.has("sp" + p.id) ? shownPts.get("sp" + p.id) : undefined; if (b._v === undefined) delete b._v; countTo(b, Number(p.points), n1); shownPts.set("sp" + p.id, Number(p.points)); stub.append(b, el("small", "tk__l", "points")); }
      else {
        if (chance !== null && has(p.hit)) main.append(el("small", "tk__sub slot__if", "Hit " + n1(p.hit) + ". Miss 0 to " + missTop(chance) + "."));
        if (chance !== null) stub.append(el("b", "tk__n d", pctShort(chance)), el("small", "tk__l", locked ? "to hit" : "tap to change")); else stub.append(el("b", "tk__n tk__n--word", "Set"));
      }
    } else {
      main.append(el("span", "tk__name", ev.title || "Special event"));
      const par = parOf(board.weeks[tab]), skip = locked && par !== null && picksIn(tab) > 0;      /* skipped with a pick in that week: it scores par */
      main.append(el("small", "tk__sub", skip ? "Skipped. It scores " + n1(par) + ", the same as the average pick." : locked ? (n > 1 ? "Closed. No second bet." : "Closed. You made no pick.") : n > 1 ? "A second bet on the same game, if you want one. A single or a parlay." : "The house set the lines. No slip needed. A single or a parlay."));
      stub.append(el("span", "mini" + (locked ? " is-off" : ""), locked ? "View" : n > 1 ? "Add" : "Pick"));
      if (!locked) a.classList.add("is-open");
    }
    a.append(main, stub); li.append(a);
    return li;
  }

  function paint(){
    if (!board) return;
    const w = board.weeks[tab], plays = board.plays[tab] || [], slots = board.slots || (board.lineup || []).length || 3, sp = specialFor(tab);
    $("tab-live").setAttribute("aria-selected", String(tab === "live"));
    $("tab-next").setAttribute("aria-selected", String(tab === "next"));
    const wk = $("b-week"); wk.replaceChildren();
    const lastDay = EX.weekday(Date.parse(w.end) - 60000), shut = shutOf(w), before = w.deadline && Date.parse(w.deadline) > nowMs();
    wk.append(el("b", null, tab === "live" ? "This week" : "Next week"), el("span", null, tab === "live" ? "Runs through " + lastDay + " night." : "Starts " + EX.weekday(Date.parse(w.start)) + "."));
    if (shut) wk.append(el("span", "wk__lock", shut === "locked_in" ? "You locked in your lineup." : "Lineups are locked."));
    else if (before) wk.append(el("span", "wk__lock", "Lineups lock " + EX.deadline(w.deadline) + "."));
    else if (!w.deadline) wk.append(el("span", "wk__lock", "Each pick locks when its game starts."));
    /* lock in early: only this week, only while it is open, only in a week that has a deadline */
    if (tab === "live" && w.deadline && !shut && before){
      const b = el("button", "btn btn--small", "Lock in my lineup"); b.type = "button"; b.id = "b-lockin";
      b.addEventListener("click", () => EX.lockIn(w.deadline, () => { load(true).then(() => say("Locked in.")).catch(() => {}); }, parOf(w) !== null ? {par: parOf(w), picks: picksIn(tab)} : null));
      wk.append(b);
    }
    const list = $("b-slots"); list.replaceChildren();
    for (let n = 1; n <= slots; n++) list.append(slotCard(n, plays.find(p => p.slot === n) || null));
    if (sp) for (let n = 1; n <= SP_BETS; n++) list.append(specialCard(sp, n));
    list.setAttribute("aria-label", tab === "live" ? "Your picks this week" : "Your picks next week");
    /* the two big numbers: the week so far, and how many picks are in */
    const spIn = spBets(sp), all = [...plays, ...spIn], scored = all.filter(p => has(p.points) && (graded(p) || legsOf(p).some(l => l.out === "lost")));
    const max = (slots + (sp ? SP_BETS : 0)) * 100, of = slots + (sp ? SP_BETS : 0), filled = plays.length + spIn.length;
    /* par: with a pick in, each slot skipped scores once it can no longer be filled: the lineup is locked, or the special event has locked */
    const par = parOf(w), spShut = !!sp && (!!sp.ev.locked || nowMs() >= Date.parse(sp.ev.locks_at));
    const skipped = par === null || !filled ? 0 : (shut ? Math.max(0, slots - plays.length) : 0) + (spShut ? Math.max(0, SP_BETS - spIn.length) : 0);
    const sum = scored.reduce((a, p) => a + Number(p.points), 0) + skipped * (par || 0);
    countTo($("b-pts"), sum, n1); $("b-max").textContent = " of " + max;
    $("b-fill").textContent = String(filled); $("b-of").textContent = " of " + of;
    const meter = $("b-meter-i"); meter.style.width = Math.max(0, Math.min(100, sum / max * 100)) + "%";
    $("b-meter").setAttribute("aria-label", n1(sum) + " of " + max + " points so far");
    const full = plays.length >= slots, add = $("b-add");
    add.hidden = full || !!shut;
    $("b-sub").textContent = "Week of " + weekName(w.id) + "." + (shut ? (skipped ? " " + skipped + (skipped > 1 ? " skipped slots score " : " skipped slot scores ") + n1(par) + (skipped > 1 ? " each." : ".") : "") : full ? " All " + slots + " picks are in." : !plays.length ? (par !== null ? " Add 1 to " + slots + " picks." : " Add your " + slots + " picks.") : par !== null ? " Play 1, 2 or " + slots + ". A slot you skip scores " + n1(par) + "." : "");
    hello(sp);
  }
  $("tab-live").addEventListener("click", () => { tab = "live"; paint(); });
  $("tab-next").addEventListener("click", () => { tab = "next"; paint(); });

  /* The next step, said once and plainly: just joined, or no league yet. */
  function hello(sp){
    const top = $("b-hello"), low = $("b-next"); top.replaceChildren(); low.replaceChildren();
    if (!home) return;
    const leagues = Array.isArray(home.leagues) ? home.leagues : [];
    if (EX.q.get("joined") === "1" && leagues.length){
      const lg = leagues.find(l => l.id === EX.q.get("league")) || leagues[0], c = el("div", "hello glass");
      c.append(el("b", null, "You are in " + lg.name + "."));
      /* a special event that locks in the next two days comes first: it is the one a new friend can miss */
      const spOpen = sp && !sp.picks.length && !sp.ev.locked && Date.parse(sp.ev.locks_at) > nowMs(), soon = spOpen && Date.parse(sp.ev.locks_at) - nowMs() < 48 * 3600e3 && untilShort(sp.ev.locks_at);
      c.append(el("span", null, soon ? "First: your special event pick. It locks " + soon + ". Then add your picks." : "Next: add your picks. One, two or three." + (spOpen ? " Then make your special event pick." : "")));
      const acts = el("div", "hello__acts"), a = el("a", "mini", soon ? "Make the pick" : "See the league"); a.href = soon ? "/special?league=" + encodeURIComponent(sp.league) : "/league?id=" + encodeURIComponent(lg.id); acts.append(a);
      c.append(acts); top.append(c);
    }
    if (!leagues.length){
      const c = el("div", "hello glass");
      c.append(el("b", null, "No league yet."), el("span", null, "Picks only count inside a league. Start one and send the link, or open an invite a friend sent you."));
      const acts = el("div", "hello__acts"), a = el("a", "btn btn--small", "Start a league"); a.href = "/league?new=1"; acts.append(a);
      c.append(acts); low.append(c);
    }
  }

  /* ---------- loading and staying fresh ---------- */
  async function load(withHome){
    const jobs = [call({action:"board"})];
    if (withHome) jobs.push(EX.call("league", {action:"home"}).catch(() => null));
    const [b, h] = await Promise.all(jobs);
    take(b); if (withHome && h) home = h;
    lastLoad = Date.now();
    paint(); save();
    if (me) show("b-in");                                               /* the picks are on screen before the special event is asked about */
    if (withHome && await askSpecials()){ paint(); save(); }
  }
  /* A game of mine is on: a locked pick whose game started in the last few hours. Only then does the page ask again by itself. */
  function gameOn(){
    if (!board) return false;
    const now = nowMs(), all = [...(board.plays.live || []), ...((board.special && board.special.live) || [])];
    return all.some(p => p.status === "locked" && Date.parse(p.starts_at) <= now && now - Date.parse(p.starts_at) < GAME_MS);
  }
  function beat(){
    if (document.hidden || dlg.open || busy || !me) return;
    if (gameOn()){ polls++; load(polls % 2 === 0).catch(() => paint()); }      /* the board every 25 seconds, the league's live chances every other time */
    else paint();                                                              /* nothing live: only keep "in 2 hours" honest */
  }
  function schedule(){ if (timer) clearInterval(timer); timer = setInterval(beat, POLL_LIVE); }

  /* ---------- adding a pick ---------- */
  const step = id => STEPS.forEach(s => { $(s).hidden = s !== id; });
  function openSheet(){
    got = null; $("add-file").value = ""; $("add-pick-status").textContent = ""; $("add-status").textContent = "";
    $("add-left").textContent = board && has(board.reads_left) ? board.reads_left + " reads left today." : "";
    step("add-pick");
    if (typeof dlg.showModal === "function"){ if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
  }
  function closeSheet(){ if (dlg.open && typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open"); }
  $("b-add").addEventListener("click", openSheet);
  $("add-again").addEventListener("click", openSheet);
  $("add-other").addEventListener("click", openSheet);

  function shrink(file){
    return new Promise((resolve, reject) => {
      if (file.size > 25e6) return reject(new Error("That image is too large. Try a normal screenshot."));
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        try {
          const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
          const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
          const g = c.getContext("2d"); g.fillStyle = "#fbf6eb"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          const data = c.toDataURL("image/jpeg", 0.9);
          resolve({data: data.slice(data.indexOf(",") + 1), type: "image/jpeg"});
        } catch (_) { reject(new Error("That image could not be opened. Try a screenshot.")); }
        finally { URL.revokeObjectURL(url); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("This browser could not open that file. Use a screenshot.")); };
      img.src = url;
    });
  }

  function legsList(ul, line){
    ul.replaceChildren();
    ((line && line.legs) || []).forEach(l => {
      const li = el("li", l.game ? null : "is-off");
      li.append(el("span", null, EX.legText(l)), el("em", null, has(l.fair) ? pct(l.fair) : ""));
      const bits = [];
      if (l.market === "player_prop" && l.player) bits.push(l.player + ", " + (STAT[l.stat] || "a stat Exile does not read") + (has(l.line) && l.ou ? ", " + (l.ou === "under" ? "under " + l.line : Number.isInteger(l.line + 0.5) ? (l.line + 0.5) + " or more" : "over " + l.line) : "") + ".");
      if (l.period && PERIOD[l.period]) bits.push("The " + PERIOD[l.period] + " only.");
      bits.push(l.game ? l.game + ". " + whenNY(l.starts) + (l.src === "feed" ? ". Priced by Exile." : ". Slip odds.") : "Game not found. Scored from the slip.");
      li.append(el("small", null, bits.join(" ")));
      if (!l.auto){ li.append(el("small", "is-manual", l.wait || "Your final slip settles this one.")); li.classList.add("is-off"); }
      ul.append(li);
    });
    const all = (line && line.legs) || [], auto = all.filter(l => l.auto).length;
    if (ul.id === "got-legs" && all.length && auto){
      const li = el("li", "legs__sum");
      li.append(el("small", "is-auto", auto === all.length ? (auto === 1 ? "Exile follows this live and grades it." : "Exile follows all " + auto + " live and grades them.") : "Exile follows " + auto + " of " + all.length + " live. The rest need your final slip."));
      ul.append(li);
    }
    ul.hidden = !ul.children.length;
  }

  /* What the pick is worth: the chance, a hit, and the range a miss lands in. Never a dollar. */
  function lineBox(chance, hit, parlay){
    const box = $("got-line"), worth = $("got-worth");
    if (chance === null || chance === undefined){ box.hidden = true; return; }
    const h = has(hit) ? Number(hit) : 100 - 50 * chance, top = missTop(chance);
    box.hidden = false;
    $("got-chance").textContent = pctShort(chance);
    worth.replaceChildren(el("b", null, "Hit: " + n1(h) + " points."), el("span", null, "Miss: 0 to " + top + (parlay ? " by how many legs hit." : " by how close.")));
  }
  function parseOdds(v){
    const m = String(v || "").trim().replace(/−/g, "-").match(/^([+-]?)(\d{3,6})$/);
    if (!m) return null;
    const n = Number(m[2]) * (m[1] === "-" ? -1 : 1);
    return Math.abs(n) >= 100 ? n : null;
  }
  const isParlay = () => !!(got && got.read && (got.read.kind === "parlay" || ((got.line && got.line.legs) || []).length > 1));
  function repaintLine(){
    if (got && got.math) return lineBox(got.math.chance, got.math.hit, isParlay());
    const r = got && got.read;
    if (r && !$("f-odds").hidden){
      const o = parseOdds($("in-odds").value);
      if (o !== null){
        const bookP = o < 0 ? -o / (-o + 100) : 100 / (o + 100), cuts = r.kind === "parlay" ? Math.max(2, (r.legs || []).length || 2) : 1;
        return lineBox(Math.min(0.99, Math.max(0.01, bookP / Math.pow(1.0476, cuts))), null, isParlay());
      }
    }
    lineBox(null);
  }
  $("in-odds").addEventListener("input", repaintLine);

  /* The first free slot of the three that week. Mirrors the server. */
  function landing(weekId){
    const key = weekId === board.weeks.live.id ? "live" : weekId === board.weeks.next.id ? "next" : null, slots = board.slots || 3;
    const taken = new Set(((key && board.plays[key]) || []).map(p => p.slot));
    for (let s = 1; s <= slots; s++) if (!taken.has(s)) return s;
    return 0;
  }

  function fill(out){
    const r = out.read, line = out.line, k = r.kind, LL = (line && line.legs) || [];
    $("got-kind").textContent = [KIND[k] || "Pick", r.platform].filter(Boolean).join(", ");
    $("got-label").textContent = (LL.length > 1 ? LL.length + " leg parlay" : EX.whole(r.label, 80)) || "Your pick";
    let src = "", where = "";
    const w = out.where, slot = landing(w ? w.week : board.weeks.live.id);
    if (line && line.price === "off") src = "The price on this slip does not fit the market right now, so it is scored at Exile's own line.";
    else if (line && line.source === "feed") src = "Priced by Exile from live sportsbook odds, with the house cut taken out.";
    else if (line && line.source === "mixed") src = "Game picks are priced by Exile. Picks the feed cannot price use the slip.";
    else if (r.odds_from === "payout") src = "Odds worked out from the slip, " + (r.odds_american > 0 ? "+" : "−") + Math.abs(r.odds_american) + ".";
    else if (has(r.odds_american)) src = "Scored from the slip, with the house cut taken out.";
    if (w) where = (slot ? "Goes in Pick " + slot : "No room: all three picks are taken that week. Take one off first") + ", week of " + weekName(w.week) + "." + (slot ? " You can take it back until " + whenNY(w.locks_at) + "." : "");
    /* exactly what needs a look before this counts */
    const attn = [];
    if (r.confidence && r.confidence !== "high") attn.push("This screenshot was hard to read. Check every line below against your slip.");
    if (!has(r.odds_american)) attn.push("The odds did not show. Type them in below.");
    if (!(line && line.starts_at)) attn.push("Exile could not find the start time. Type it in below.");
    const lost = LL.filter(l => !l.game).length, manual = LL.filter(l => l.game && !l.auto).length;
    if (lost) attn.push(lost === 1 ? "1 pick could not be matched to a game. It is scored from the slip." : lost + " picks could not be matched to a game. They are scored from the slip.");
    if (manual) attn.push(manual === 1 ? "1 pick is one Exile cannot grade itself. Your final slip settles it." : manual + " picks are ones Exile cannot grade itself. Your final slip settles them.");
    if (line && line.price === "off") attn.push("The price on the slip does not fit the market right now.");
    if (!r.has_id && (lost || manual)) attn.push("No bet ID shows on this screenshot. If you settle it with a slip later, your league sees it had no ID.");
    const al = $("got-attn-list"); al.replaceChildren(); attn.forEach(t => al.append(el("li", null, t)));
    if (LL.length) al.append(el("li", "attn__fix", "Something read wrong? Do not lock it. Use Different screenshot and try a sharper one."));
    $("got-attn").hidden = !attn.length;
    $("got-sub").textContent = r.side || ""; $("got-src").textContent = src;
    $("got-where").textContent = where; $("got-where").hidden = !where;
    legsList($("got-legs"), line);
    $("f-odds").hidden = has(r.odds_american);
    $("f-start").hidden = !!(line && line.starts_at);
    $("in-odds").value = ""; $("in-start").value = "";
    $("f-adult").hidden = !!board.adult21; $("in-adult").checked = false;
    $("add-status").textContent = ""; $("add-lock").disabled = !!w && !slot;
    repaintLine();
    step("add-form");
  }

  $("add-file").addEventListener("change", async ev => {
    const file = ev.target.files && ev.target.files[0];
    if (!file || busy) return;
    busy = true; step("add-wait");
    try {
      const img = await shrink(file);
      const out = await call({action:"read", image: img.data, media_type: img.type, tz: Intl.DateTimeFormat().resolvedOptions().timeZone});
      got = out;
      if (board && typeof out.reads_left === "number") board.reads_left = out.reads_left;
      if (!out.ok){ $("add-no-why").textContent = out.blocked || "That screenshot could not be used."; legsList($("add-no-legs"), out.line); step("add-no"); }
      else fill(out);
    } catch (e) { step("add-pick"); $("add-pick-status").textContent = e.message; }
    finally { busy = false; }
  });

  $("add-form").addEventListener("submit", async ev => {
    ev.preventDefault();
    if (busy || !got || !got.note) return;
    const r = got.read, status = $("add-status"), body = {action:"lock", note: got.note, play: {label: r.label}};
    status.textContent = "";
    if (!$("f-odds").hidden){ const o = parseOdds($("in-odds").value); if (o === null){ status.textContent = "Type the odds like -110 or +150."; return; } body.play.odds_american = o; }
    if (!$("f-start").hidden){ const t = new Date($("in-start").value); if (isNaN(t)){ status.textContent = "Add when the game starts."; return; } body.play.starts_at = t.toISOString(); }
    if (!$("f-adult").hidden){ if (!$("in-adult").checked){ status.textContent = "Confirm you are 21 or older to add a sportsbook slip."; return; } body.adult21 = true; }
    busy = true; $("add-lock").disabled = true;
    try {
      const out = await call(body);
      take(out.board); tab = out.week === board.weeks.live.id ? "live" : "next";
      fresh = (out.locked && out.locked[0]) || null;                    /* the new ticket gets its stamp once */
      save(); paint(); closeSheet(); say("");
      EX.toast("Locked in. Good luck.");
      const card = document.querySelector(".slot.is-new"); if (card && card.scrollIntoView) card.scrollIntoView({block:"center", behavior: EX.calm() ? "auto" : "smooth"});
      setTimeout(() => { fresh = null; document.querySelectorAll(".slot.is-new").forEach(n => n.classList.remove("is-new")); }, 1600);
    } catch (e) {
      if (e.status === 428) $("f-adult").hidden = false;
      status.textContent = e.message;
    } finally { busy = false; $("add-lock").disabled = false; }
  });

  /* ---------- who is here ---------- */
  async function enter(session){
    if (!session){ me = null; board = null; home = null; if (window.EXILE.setSignedIn) window.EXILE.setSignedIn(false); if (timer) clearInterval(timer); closeSheet(); show("b-out"); return; }
    if (me && me.id === session.user.id) return;
    me = session.user;
    if (window.EXILE.setSignedIn) window.EXILE.setSignedIn(true);
    const warm = restore();
    if (warm){ paint(); show("b-in"); }                                 /* what this session already knew, at once */
    try { await load(true); }
    catch (e) {
      if (e.status === 401){ me = null; show("b-out"); return; }
      if (!warm){ me = null; $("b-oops-d").textContent = EX.why(e); show("b-oops"); return; }
    }
    show("b-in");
    /* "Add a pick" on another page lands here with the sheet already open */
    if (EX.q.get("add") === "1"){ history.replaceState(null, "", "/play"); openSheet(); }
    schedule();
  }
  /* back in view: look again, but not more than once every few seconds */
  document.addEventListener("visibilitychange", () => { if (!document.hidden && me && !busy && !dlg.open && Date.now() - lastLoad > 8000) load(true).catch(() => {}); });
  sb.auth.onAuthStateChange((event, session) => { setTimeout(() => enter(session), 0); });
  sb.auth.getSession().then(({data}) => enter(data.session)).catch(() => show("b-oops"));
})();
