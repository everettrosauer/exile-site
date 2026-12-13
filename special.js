/* The special event page: up to two extra bets a week on a game the league runs itself. Each bet is its own pick, scored 0 to 100.
   No sportsbook, no slip, no money. A league mate with house powers sets the lines and enters the results.
   The server decides everything that matters: who is the house, what a pick is worth, when picks lock, what a result scores.
   This file shows that, builds the slip, and for the house collects the lines and the results. */
(function(){
  "use strict";
  const EX = window.EX, $ = id => document.getElementById(id);
  const VIEWS = ["s-wait", "s-oops", "s-out", "s-pick-league", "s-in"];
  const show = id => VIEWS.forEach(v => { $(v).hidden = v !== id; });
  const oops = msg => { $("s-oops-d").textContent = msg || "Check your connection and try again."; show("s-oops"); };
  $("s-reload").addEventListener("click", () => location.reload());
  if (!EX || !EX.sb){ oops("A file this page needs did not load. Reload the page, or write to hello@joinexile.com."); return; }
  const el = EX.el;

  const MINUS = "−";
  const fmt = n => { const v = Math.round(Number(n) * 10) / 10; return Number.isInteger(v) ? String(v) : v.toFixed(1); };
  const odds = o => (Number(o) > 0 ? "+" : MINUS) + Math.abs(Number(o));
  const pct = p => EX.pct0(p);
  const hitPts = p => Math.round((100 - 50 * p) * 100) / 100;
  const clampP = p => Math.min(0.99, Math.max(0.01, p));
  /* The total price of a pick: every line's odds multiplied together, written the way a sportsbook writes it (+1000).
     A label only. It never moves the points, which come from the chance. */
  const dec = a => a > 0 ? 1 + a / 100 : 1 + 100 / -a;
  const totalOdds = list => {
    if (!list.length || list.some(a => !Number.isFinite(a) || Math.abs(a) < 100)) return null;
    const d = list.reduce((x, a) => x * dec(a), 1);
    return d >= 2 ? Math.round((d - 1) * 100) : -Math.round(100 / (d - 1));
  };
  const boardOdds = (mid, oid) => { const m = market(mid), o = m && m.options.find(x => x.id === oid); return o ? Number(o.odds) : NaN; };
  /* a pick already made carries the total it was made at; an older answer without one is worked out from the board */
  const pickOdds = p => Number.isFinite(p.odds) && Math.abs(p.odds) >= 100 ? p.odds : totalOdds((p.legs || []).map(l => boardOdds(l.m, l.o)));
  const DONE = {won: "Hit", lost: "Miss", push: "Push"};
  /* the preset's own lock time: Friday December 11, 2026, 5:00 pm in New York */
  const PRESET = {title: "DKE cabbage finals, game 3", blurb: "Everett and Bos vs Mills and Stizza. Winner takes the series.", lock: Date.UTC(2026, 11, 11, 22, 0)};

  let L = EX.q.get("league") || EX.q.get("id") || "", WEEK = /^\d{4}-\d{2}-\d{2}$/.test(EX.q.get("week") || "") ? EX.q.get("week") : null;
  let V = null, skew = 0, busy = false, timer = null, poll = null;
  let sel = new Map();                 /* the slip: line id to choice id */
  let bet = EX.q.get("bet") === "2" ? 2 : 1;      /* which of my bets the slip is building: a player gets up to two on one event */
  const maxBets = () => Math.max(1, Math.min(2, Number(V && V.max_bets) || 1));
  /* Par: in a week where the server says so (event.par), a bet a player skips scores that much, the same as the average pick. */
  const parOn = () => !!(V && V.event && typeof V.event.par === "number");
  /* my bets, one place for each (null where none is made). An older answer carries one pick only. */
  const myPicks = () => { const a = (V && V.my_picks) || [(V && V.my_pick) || null], out = []; for (let i = 0; i < maxBets(); i++) out.push(a[i] || null); return out; };
  const myBet = n => myPicks()[n - 1] || null;
  let draft = null, draftIsPreset = false, formOpen = false, gradeDirty = false;
  let another = false;                 /* the house is setting up a new event while the one on screen is locked */
  /* A blank board to start from: one winner line. The DKE cabbage preset is only for that game, until it locks. */
  const starter = () => [{id: "winner", fresh: true, group: "Winner", label: "Winner", kind: "pick", line: null, options: [{id: "c1", label: "", odds: -110}, {id: "c2", label: "", odds: -110}]}];
  const cabbage = () => /^dke$/i.test(String(V.league.name).trim()) && now() < PRESET.lock && (V.preset || []).length > 0;
  const now = () => Date.now() + skew;
  const here = () => "/special" + (L ? "?league=" + encodeURIComponent(L) + (WEEK ? "&week=" + WEEK : "") : "");

  /* ---------- times ---------- */
  const localDay = new Intl.DateTimeFormat(undefined, {weekday: "short", month: "short", day: "numeric"});
  const localTime = new Intl.DateTimeFormat(undefined, {hour: "numeric", minute: "2-digit", timeZoneName: "short"});
  const whenLocal = iso => { const d = new Date(iso); return localDay.format(d) + " at " + localTime.format(d); };
  const pad = n => String(n).padStart(2, "0");
  const toInput = ms => { const d = new Date(ms); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes()); };
  const fromInput = v => { const t = new Date(v).getTime(); return Number.isFinite(t) ? t : null; };
  const left = ms => {
    if (ms <= 0) return "0:00";
    const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    if (d >= 2) return d + "d " + h + "h";
    if (s >= 3600) return (d * 24 + h) + "h " + pad(m) + "m";
    return m + ":" + pad(s % 60);
  };

  /* ---------- the server ---------- */
  const call = (action, body) => EX.call("special", Object.assign({action, league: L}, V && V.event ? {week: V.event.week} : WEEK ? {week: WEEK} : {}, body || {}));
  async function load(quiet){
    try {
      const out = await EX.call("special", Object.assign({action: "get", league: L}, WEEK ? {week: WEEK} : {}));
      take(out);
    } catch (e) {
      if (quiet) return;
      if (e.status === 401) return signedOut();
      oops(e.status === 404 ? "That league was not found, or you are not in it. Open it from your leagues." : e.message);
    }
  }
  function take(out){
    const keep = !!V && slipDirty();      /* a slip someone is building is never thrown away by a refresh */
    V = out; skew = Date.parse(out.now) - Date.now() || 0;
    if (bet > maxBets()) bet = 1;
    /* the slip starts from the pick already made, and follows it after every save */
    if (!keep) sel = mineMap();
    paint(); show("s-in");
  }
  const mineMap = () => new Map((((V && myBet(bet)) || {}).legs || []).map(l => [l.m, l.o]));
  const slipDirty = () => { const a = mineMap(); if (a.size !== sel.size) return true; for (const [k, v] of sel) if (a.get(k) !== v) return true; return false; };

  function signedOut(){
    const next = encodeURIComponent(here());
    $("s-login").href = "/account?in=1&next=" + next; $("s-signup").href = "/account?new=1&next=" + next; $("top-login").href = "/account?in=1&next=" + next;
    show("s-out");
  }

  /* ---------- painting ---------- */
  const market = id => ((V.event && V.event.markets) || []).find(m => m.id === id) || null;
  const choiceText = (m, o) => m.kind === "ou" ? o.label + " " + m.line : o.label;
  const pickText = (m, o) => (m.kind === "ou" || m.label !== m.group || m.kind === "yesno" ? m.label + ": " : "") + choiceText(m, o);

  function paint(){
    const ev = V.event;
    document.title = (ev ? ev.title : "Special event") + " | Exile";
    $("s-league").textContent = V.league.name; $("s-league").href = "/league?id=" + encodeURIComponent(V.league.id);
    $("s-none-league").href = "/league?id=" + encodeURIComponent(V.league.id);
    $("s-head").classList.toggle("is-bare", !ev);
    $("s-title").textContent = ev ? ev.title : "No special event yet";
    $("s-blurb").textContent = ev ? ev.blurb : ""; $("s-blurb").hidden = !ev || !ev.blurb;
    const st = $("s-state"); st.hidden = !ev;
    if (ev){ st.textContent = ev.status === "final" ? "Final" : ev.locked ? "Locked" : "Open"; st.classList.toggle("is-live", !ev.locked); }
    $("s-in-n").textContent = V.picked || 0; $("s-in-of").textContent = " of " + V.members;
    $("s-when").textContent = ev ? (ev.locked ? "Picks locked " : "Picks lock ") + whenLocal(ev.locks_at) + "." : "";
    $("s-none").hidden = !!ev || V.house;
    paintCount(); paintMine(); paintBoard(); paintAll(); paintSlip(); paintHouse();
    clearInterval(timer); clearInterval(poll);
    if (ev && !ev.locked) timer = setInterval(() => { paintCount(); if (now() >= Date.parse(ev.locks_at)){ clearInterval(timer); load(true); } }, 1000);
    /* results come in while the game is on: look again every half minute until the event is final */
    if (ev && ev.status !== "final") poll = setInterval(() => { if (!document.hidden && !busy && !document.querySelector("dialog[open]")) load(true); }, ev.locked ? 30000 : 60000);
  }
  function paintCount(){
    const ev = V.event;
    if (!ev){ $("s-count").textContent = ""; $("s-count-l").textContent = ""; return; }
    if (!ev.locked){ $("s-count").textContent = left(Date.parse(ev.locks_at) - now()); $("s-count-l").textContent = "until picks lock"; return; }
    $("s-count").textContent = ev.graded + "/" + ev.markets.length; $("s-count-l").textContent = ev.status === "final" ? "results in. Final." : "results in";
  }

  /* one pick as a ticket stub, with its legs underneath */
  function ticket(p, mine){
    const box = el("div", "sp__tk"), tk = el("div", "tk"), m = el("div", "tk__m"), s = el("div", "tk__s");
    const graded = p.status !== "locked", k = el("span", "tk__k" + (p.status === "won" ? " is-pos" : p.status === "lost" ? " is-neg" : p.status === "push" ? " is-flat" : ""));
    k.textContent = graded ? DONE[p.status] || "Final" : (p.legs.length > 1 ? p.legs.length + " pick parlay" : "Single pick") + (mine && V.event && !V.event.locked ? " · open until lock" : "");
    const name = el("h3", "tk__name", p.legs.length > 1 ? p.legs.length + " pick parlay" : p.legs[0] ? p.legs[0].label : p.label);
    const hitN = p.legs.filter(l => l.out === "won").length, inN = p.legs.filter(l => l.out).length;
    const sub = el("span", "tk__sub", graded && p.legs.length > 1 ? hitN + " of " + p.legs.length + " picks hit" : pct(p.chance) + " chance at lock" + (!graded && inN ? " · " + hitN + " of " + inN + " in so far" : ""));
    const total = pickOdds(p);
    if (total !== null){ const o = el("span", "tk__odds", odds(total)); o.title = p.legs.length > 1 ? "Total odds: every line multiplied together" : "The odds on this pick"; k.append(o); }
    m.append(k, name, sub);
    const n = el("b", "d tk__n" + (graded ? "" : " is-blue"), graded && p.points !== null ? fmt(p.points) : fmt(p.hit));
    s.append(n, el("span", "tk__l", graded ? "points" : "if it hits"));
    tk.append(m, s); box.append(tk);
    if (p.legs.length > 1){
      const ul = el("ul", "sp__legs");
      p.legs.forEach(l => { const li = el("li", l.out ? "is-" + l.out : ""); li.append(el("b", null, l.label), el("span", null, l.out ? DONE[l.out] : pct(l.fair))); ul.append(li); });
      box.append(ul);
    }
    return box;
  }
  function paintMine(){
    const ev = V.event, list = myPicks(), any = list.some(Boolean), open = !!ev && !ev.locked, two = maxBets() > 1;
    $("s-mine").hidden = !any;
    if (!any) return;
    $("s-mine-t").textContent = two ? "Your bets" : "Your pick";
    $("s-ticket").replaceChildren(...list.map((p, i) => {
      const n = i + 1, tag = n === 1 ? "" : "-" + n, box = el("div", "mybet" + (two && open && bet === n ? " is-on" : ""));
      if (two) box.append(el("h3", "mybet__h", "Bet " + n));
      if (p){
        box.append(ticket(p, true));
        if (open){
          const acts = el("div", "sp__acts"), ch = el("button", "btn btn--ghost btn--small", "Change it"), rm = el("button", "btn btn--danger btn--small", "Remove it");
          ch.type = "button"; ch.id = "s-change" + tag; rm.type = "button"; rm.id = "s-remove" + tag;
          ch.addEventListener("click", () => { build(n); EX.toast("Tap the lines you want. Then press Change " + (two ? "bet " + n : "my pick") + "."); });
          rm.addEventListener("click", () => remove(n, rm));
          acts.append(ch, rm); box.append(acts);
        }
      } else if (open){
        const add = el("button", "mybet__add"); add.type = "button"; add.id = "s-add" + tag;
        add.append(el("b", null, "Add bet " + n), el("span", null, "Optional. A single or a parlay. It scores on its own, 0 to 100." + (parOn() ? " Skip it and it scores " + V.event.par + "." : "")));
        add.addEventListener("click", () => { build(n); EX.toast("Tap the lines for bet " + n + ". Then press Lock in bet " + n + "."); });
        box.append(add);
      } else box.append(el("p", "sp__hint mybet__none", "No bet " + n + ". " + (parOn() ? "A skipped bet scores " + V.event.par + ", the same as the average pick, if you have a pick in this week." : "An empty bet scores 0.")));
      return box;
    }));
  }
  /* point the slip at one of my bets and go to the board */
  function build(n){
    bet = n; sel = mineMap(); paintMine(); paintBoard(); paintSlip();
    $("s-board-box").scrollIntoView({behavior: "smooth", block: "start"});
  }
  async function remove(n, btn){
    if (busy) return;
    busy = true; btn.disabled = true;
    try { const out = await call("unpick", {bet: n}); sel = new Map(); V = null; take(out); EX.toast(maxBets() > 1 ? "Bet " + n + " is off." : "Your pick is off."); }
    catch (e) { EX.toast(e.message, true); btn.disabled = false; }
    busy = false;
  }

  function paintBoard(){
    const ev = V.event, box = $("s-board");
    $("s-board-box").hidden = !ev;
    if (!ev) return;
    const open = !ev.locked, two = maxBets() > 1, cur = myBet(bet), key = (m, o) => m + ":" + o;
    /* every line I am on, in either bet, with its result. And while picks are open: the lines my other bet already holds. */
    const myOut = new Map(), other = new Map();
    myPicks().forEach((p, i) => ((p && p.legs) || []).forEach(l => { myOut.set(key(l.m, l.o), l.out || null); if (i + 1 !== bet) other.set(key(l.m, l.o), i + 1); }));
    $("s-board-d").textContent = open ? (two ? "Building bet " + bet + " of 2. " : "") + (cur ? "Tap to build a new one. It replaces " + (two ? "bet " + bet : "yours") + " when you lock it in." : "Tap one line for a single pick, or up to " + V.max_picks + " for a parlay.") : ev.status === "final" ? "Every result is in." : "Picks are locked. Results show here as the house enters them.";
    const tabs = $("s-bets"); tabs.hidden = !(open && two);
    if (!tabs.hidden) tabs.replaceChildren(...myPicks().map((p, i) => {
      const b = el("button", "sbet" + (bet === i + 1 ? " is-on" : ""), "Bet " + (i + 1) + (p ? ": in" : ": empty")); b.type = "button"; b.id = "s-bet-" + (i + 1); b.setAttribute("aria-pressed", bet === i + 1 ? "true" : "false");
      b.addEventListener("click", () => { if (busy || bet === i + 1) return; bet = i + 1; sel = mineMap(); paintMine(); paintBoard(); paintSlip(); });
      return b;
    }));
    const groups = [];
    ev.markets.forEach(m => { let g = groups.find(x => x.name === m.group); if (!g){ g = {name: m.group, list: []}; groups.push(g); } g.list.push(m); });
    box.replaceChildren(...groups.map(g => {
      const sec = el("section", "grp"); sec.append(el("h3", "grp__h", g.name));
      g.list.forEach(m => {
        const card = el("div", "smk" + (m.result ? " is-done" : "")), head = el("div", "smk__h");
        if (m.label !== g.name || g.list.length > 1) head.append(el("b", "smk__l", m.label));
        if (m.kind === "ou") head.append(el("span", "smk__line", "Line " + m.line));
        if (m.result === "void") head.append(el("span", "smk__res", "Void. Picks on it push."));
        else if (m.result && m.kind === "ou" && m.actual !== null) head.append(el("span", "smk__res", "Final: " + fmt(m.actual)));
        else if (m.result) head.append(el("span", "smk__res", "Result in"));
        if (head.childNodes.length) card.append(head);
        const opts = el("div", "smk__o smk__o--" + (m.options.length > 2 ? "many" : "two"));
        m.options.forEach(o => {
          const on = open ? sel.get(m.id) === o.id : myOut.has(key(m.id, o.id));
          const b = el(open ? "button" : "div", "opt" + (on ? " is-on" : "") + (m.result === o.id ? " is-result" : "") + (m.result && m.result !== o.id ? " is-out" : ""));
          if (open){ b.type = "button"; b.setAttribute("aria-pressed", on ? "true" : "false"); b.addEventListener("click", () => tap(m, o)); }
          const l = el("span", "opt__l", choiceText(m, o));
          const meta = el("span", "opt__m"); meta.append(el("span", "opt__odds", odds(o.odds)), el("span", "opt__p", fmt(o.hit) + " pts"));
          b.append(l, meta);
          if (open && two && other.has(key(m.id, o.id))) b.append(el("span", "opt__tag", "In bet " + other.get(key(m.id, o.id))));
          else if (!open && on){ const out = myOut.get(key(m.id, o.id)); b.append(el("span", "opt__tag" + (out === "won" ? " is-pos" : out === "lost" ? " is-neg" : ""), out ? "Your pick: " + DONE[out].toLowerCase() : "Your pick")); }
          else if (m.result === o.id) b.append(el("span", "opt__tag is-pos", "Result"));
          opts.append(b);
        });
        card.append(opts); sec.append(card);
      });
      return sec;
    }));
  }
  function tap(m, o){
    if (busy) return;
    if (sel.get(m.id) === o.id) sel.delete(m.id);
    else {
      if (!sel.has(m.id) && sel.size >= V.max_picks){ EX.toast(V.max_picks + " picks at most. Tap one to drop it.", true); return; }
      sel.set(m.id, o.id);
    }
    paintBoard(); paintSlip();
  }

  function paintSlip(){
    const ev = V.event, slip = $("slip"), on = !!ev && !ev.locked && sel.size > 0 && slipDirty();
    slip.hidden = !on; document.documentElement.classList.toggle("has-slip", on);
    if (!on) return;
    let p = 1; const names = [], prices = [];
    for (const [mid, oid] of sel){ const m = market(mid), o = m && m.options.find(x => x.id === oid); if (!o){ sel.delete(mid); continue; } p *= o.fair; names.push(pickText(m, o)); prices.push(Number(o.odds)); }
    if (!names.length){ slip.hidden = true; document.documentElement.classList.remove("has-slip"); return; }
    p = clampP(p);
    const total = totalOdds(prices);
    $("slip-n").textContent = names.length === 1 ? names[0] : names.length + " pick parlay";
    $("slip-odds").textContent = total === null ? "" : odds(total); $("slip-odds").hidden = total === null;
    $("slip-d").textContent = pct(p) + " chance" + (names.length > 1 ? ". Miss one and you still score for the ones that hit." : ". No money. Points only.");
    $("slip-pts").textContent = fmt(hitPts(p));
    $("slip-go").textContent = maxBets() > 1 ? (myBet(bet) ? "Change bet " + bet : "Lock in bet " + bet) : myBet(1) ? "Change my pick" : "Lock in";
  }
  $("slip-clear").addEventListener("click", () => { sel = mineMap(); paintBoard(); paintSlip(); });
  $("slip-go").addEventListener("click", async () => {
    if (busy || !sel.size) return;
    /* the two bets may share lines, but they cannot be the very same bet (the server refuses it too) */
    const twin = myBet(bet === 1 ? 2 : 1), same = !!twin && twin.legs.length === sel.size && twin.legs.every(l => sel.get(l.m) === l.o);
    if (same){ EX.toast("That is the same as your other bet. Change at least one line.", true); return; }
    busy = true; $("slip-go").disabled = true;
    try {
      const n = bet, out = await call("pick", {bet: n, selections: [...sel].map(([m, o]) => ({m, o}))});
      sel = new Map(); V = null; take(out);
      EX.toast((maxBets() > 1 ? "Bet " + n : "Your pick") + " is in. You can change it until picks lock.");
      $("s-mine").scrollIntoView({behavior: "smooth", block: "center"});
    } catch (e) { EX.toast(e.message, true); if (e.status === 400) load(true); }
    busy = false; $("slip-go").disabled = false;
  });

  function paintAll(){
    const ev = V.event, list = V.picks;
    $("s-all").hidden = !ev || !list || (!ev.locked && !ev.open_picks);      /* once it locks, or from the start in a league that shows picks early */
    if ($("s-all").hidden) return;
    $("s-picks").replaceChildren(...list.map(p => {
      const li = el("li", "pk" + (p.mine ? " is-mine" : "")), who = el("div", "pk__who");
      who.append(EX.avatar(p.user), el("b", null, p.user.name + (p.mine ? " (you)" : "")));
      if (maxBets() > 1 && list.filter(x => x.user.id === p.user.id).length > 1) who.append(el("span", "pk__bet", "Bet " + (p.bet || 1)));
      li.append(who, ticket(p, false));
      return li;
    }));
    const none = V.members - new Set(list.map(p => p.user.id)).size;
    $("s-all-d").textContent = !ev.locked ? (!list.length ? "Nobody has picked yet. Picks show here as they come in." : none > 0 ? none + (none === 1 ? " league mate has" : " league mates have") + " not picked yet." : "Everyone has a pick in.")
      : !list.length ? "Nobody made a pick on this one." : none > 0 ? none + (none === 1 ? " league mate" : " league mates") + " did not pick. " + (parOn() ? "A skipped bet scores " + ev.par + " for anyone with a pick in this week." : "An empty slot scores 0.") : "";
    $("s-all-d").hidden = !$("s-all-d").textContent;
  }

  /* ---------- the house ---------- */
  const strip = list => list.map(m => ({id: m.id, group: m.group, label: m.label, kind: m.kind, line: m.kind === "ou" ? m.line : null, options: m.options.map(o => ({id: o.id, label: o.label, odds: o.odds}))}));
  function paintHouse(){
    const ev = V.event, box = $("s-house");
    box.hidden = !V.house;
    if (!V.house) return;
    const d = $("s-house-d");
    if (!ev){
      d.textContent = "You are the house. Set the lines and the lock time. When you save, everyone in " + V.league.name + " gets up to 2 extra bets on it.";
      if (!formOpen){
        const soon = Math.ceil((now() + 3600e3) / 3600e3) * 3600e3;
        if (cabbage()){ draft = strip(V.preset); draftIsPreset = true; fillForm(PRESET.title, PRESET.blurb, Math.max(PRESET.lock, soon)); }
        else { draft = starter(); draftIsPreset = false; fillForm("", "", soon + 23 * 3600e3); }
        formOpen = true;
      }
      $("h-form").hidden = false; $("h-open").hidden = true; $("h-grade").hidden = true; $("h-cancel").hidden = true; $("h-new").hidden = true;
      return;
    }
    if (!ev.locked){
      d.textContent = "Picks are open. You can change lines, odds and the lock time until it locks. After that the lines are frozen and you enter results here.";
      another = false;
      $("h-form").hidden = !formOpen; $("h-open").hidden = formOpen; $("h-grade").hidden = true; $("h-cancel").hidden = false; $("h-new").hidden = true;
      return;
    }
    /* locked: results go in here. And the next event can be set up: one a week, in a week that has none yet. */
    if (!another) formOpen = false;
    $("h-form").hidden = !another; $("h-open").hidden = true; $("h-cancel").hidden = !another;
    $("h-new").hidden = another;
    $("h-new-go").textContent = ev.week === V.this_week ? "Set up next week's event" : "Set up a new event";
    $("h-grade").hidden = !ev.can_grade;
    d.textContent = ev.can_grade ? "Picks are locked. Enter each result as it is settled, then press Grade." : "This event is closed. Its results can no longer change.";
    if (ev.can_grade && !gradeDirty) fillGrade();
  }
  $("h-edit").addEventListener("click", () => {
    const ev = V.event; if (!ev) return;
    draft = strip(ev.markets); draftIsPreset = false; fillForm(ev.title, ev.blurb, Date.parse(ev.locks_at)); formOpen = true; paintHouse();
    $("h-form").scrollIntoView({behavior: "smooth", block: "start"});
  });
  $("h-cancel").addEventListener("click", () => { formOpen = false; another = false; paintHouse(); });
  $("h-new-go").addEventListener("click", () => {
    const ev = V.event; if (!ev) return;
    /* this week's event: the same day and time next week. An older one: about a day from now. */
    const lock = ev.week === V.this_week ? Date.parse(ev.locks_at) + 7 * 864e5 : Math.ceil((now() + 3600e3) / 3600e3) * 3600e3 + 23 * 3600e3;
    another = true; formOpen = true; draft = starter(); draftIsPreset = false; fillForm("", "", lock); paintHouse();
    $("h-form").scrollIntoView({behavior: "smooth", block: "start"});
  });

  function fillForm(title, blurb, lockMs){
    $("h-title").value = title || ""; $("h-blurb").value = blurb || ""; $("h-lock").value = toInput(lockMs);
    $("h-err").hidden = true; lockNote(); paintDraft();
  }
  function lockNote(){
    const t = fromInput($("h-lock").value);
    $("h-lock-d").textContent = t === null ? "" : "That is " + EX.whenNY(new Date(t).toISOString()) + (t <= now() ? ". That time has passed." : ".");
  }
  $("h-lock").addEventListener("input", lockNote);

  const parseOdds = v => { const s = String(v).trim().replace(/−/g, "-").replace(/\s+/g, ""); if (/^(even|ev)$/i.test(s)) return 100; return /^[+-]?\d{3,6}$/.test(s) ? parseInt(s, 10) : NaN; };
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 14) || "line";
  const freshId = (base, taken) => { let id = base, i = 2; while (taken.includes(id)) id = base.slice(0, 20) + "_" + i++; return id; };
  function paintDraft(){
    $("h-ph").hidden = !draftIsPreset;
    $("h-save").textContent = V.event && !another ? "Save changes" : "Save lines and open picks";
    $("h-markets").replaceChildren(...draft.map((m, i) => {
      const fs = el("fieldset", "hm"), top = el("div", "hm__top");
      const lg = el("legend", "sr", m.label || "Line " + (i + 1)); fs.append(lg);
      top.append(el("span", "hm__kind", m.kind === "ou" ? "Over/under" : m.kind === "yesno" ? "Yes or no" : "Pick a winner"));
      if (draftIsPreset) top.append(el("span", "hm__ph", "Placeholder"));
      const rm = el("button", "hm__x", "Remove"); rm.type = "button"; rm.setAttribute("aria-label", "Remove the line " + (m.label || i + 1));
      rm.addEventListener("click", () => { draft.splice(i, 1); paintDraft(); });
      top.append(rm); fs.append(top);
      const row = el("div", "hm__row");
      row.append(input("Name", m.label, 60, v => { m.label = v; }), input("Group", m.group, 30, v => { m.group = v; }, "hm__f--s"));
      if (m.kind === "ou") row.append(input("Line", m.line === null || m.line === undefined ? "" : String(m.line), 8, v => { const n = parseFloat(v); m.line = Number.isFinite(n) ? n : null; }, "hm__f--n", "decimal"));
      fs.append(row);
      const ol = el("div", "hm__opts");
      m.options.forEach((o, j) => {
        const r = el("div", "hm__opt");
        const fixed = m.kind !== "pick";
        r.append(fixed ? el("b", "hm__fixed", o.label) : input("Choice " + (j + 1), o.label, 40, v => { o.label = v; }), input("Odds", o.odds === null || Number.isNaN(o.odds) ? "" : (o.odds > 0 ? "+" : "") + o.odds, 7, v => { o.odds = parseOdds(v); }, "hm__f--n"));
        if (!fixed && m.options.length > 2){ const x = el("button", "hm__x", "×"); x.type = "button"; x.setAttribute("aria-label", "Remove the choice " + (o.label || j + 1)); x.addEventListener("click", () => { m.options.splice(j, 1); paintDraft(); }); r.append(x); }
        ol.append(r);
      });
      fs.append(ol);
      if (m.kind === "pick" && m.options.length < 8){ const add = el("button", "chip hm__more", "Add a choice"); add.type = "button"; add.addEventListener("click", () => { m.options.push({id: freshId("c" + (m.options.length + 1), m.options.map(o => o.id)), label: "", odds: 100}); paintDraft(); }); fs.append(add); }
      return fs;
    }));
  }
  function input(label, value, max, set, cls, mode){
    const l = el("label", "hm__f" + (cls ? " " + cls : "")), i = el("input");
    i.type = "text"; i.value = value === null || value === undefined ? "" : value; i.maxLength = max; i.autocomplete = "off"; i.autocapitalize = "off"; i.spellcheck = false;
    if (mode) i.inputMode = mode;
    i.addEventListener("input", () => set(i.value));
    l.append(el("span", null, label), i);
    return l;
  }
  document.querySelectorAll("[data-add]").forEach(b => b.addEventListener("click", () => {
    const kind = b.getAttribute("data-add"), ids = draft.map(m => m.id), id = freshId(kind === "ou" ? "ou" : kind === "yesno" ? "yn" : "pick", ids);
    if (draft.length >= 40){ EX.toast("40 lines at most.", true); return; }
    draft.push(kind === "ou" ? {id, fresh: true, group: "Over/under", label: "", kind, line: null, options: [{id: "over", label: "Over", odds: -110}, {id: "under", label: "Under", odds: -110}]}
      : kind === "yesno" ? {id, fresh: true, group: "Yes or no", label: "", kind, line: null, options: [{id: "yes", label: "Yes", odds: 100}, {id: "no", label: "No", odds: -120}]}
      : {id, fresh: true, group: "Winner", label: "", kind, line: null, options: [{id: "c1", label: "", odds: -110}, {id: "c2", label: "", odds: -110}]});
    paintDraft();
    const last = $("h-markets").lastElementChild; if (last){ last.scrollIntoView({behavior: "smooth", block: "center"}); const f = last.querySelector("input"); if (f) f.focus({preventScroll: true}); }
  }));
  function checkDraft(){
    if ($("h-title").value.trim().length < 2) return "Give the event a name.";
    const t = fromInput($("h-lock").value);
    if (t === null) return "Set when picks lock.";
    if (t <= now()) return "The lock time has to be in the future.";
    if (!draft.length) return "Add at least one line.";
    for (const m of draft){
      const name = m.label.trim() || "A line";
      if (!m.label.trim()) return "Every line needs a name.";
      if (!m.group.trim()) return name + ": add a group, like Hits or Moneyline.";
      if (m.kind === "ou" && !(typeof m.line === "number" && m.line >= 0)) return name + ": add the over/under number.";
      for (const o of m.options){
        if (!String(o.label).trim()) return name + ": every choice needs a name.";
        if (!Number.isInteger(o.odds) || Math.abs(o.odds) < 100) return name + ", " + o.label + ": odds look like -110 or +250.";
      }
    }
    return null;
  }
  $("h-form").addEventListener("submit", async e => {
    e.preventDefault();
    if (busy) return;
    const err = $("h-err"), bad = checkDraft();
    err.hidden = !bad; err.textContent = bad || "";
    if (bad){ err.scrollIntoView({behavior: "smooth", block: "center"}); return; }
    /* a line added by hand gets its id from its name when it is first saved */
    draft.forEach(m => { if (m.fresh) m.id = freshId(slug(m.label), draft.filter(x => x !== m).map(x => x.id)); });
    busy = true; $("h-save").disabled = true;
    try {
      const body = {title: $("h-title").value.trim(), blurb: $("h-blurb").value.trim(), locks_at: new Date(fromInput($("h-lock").value)).toISOString(), markets: strip(draft)};
      /* a new event while another is on screen: no week is named, so the server files it under the week of its lock time */
      const out = another ? await EX.call("special", Object.assign({action: "save", league: L}, body)) : await call("save", body);
      if (another && out && out.event){ WEEK = out.event.week; sel = new Map(); history.replaceState(null, "", here()); }
      formOpen = false; draftIsPreset = false; another = false; gradeDirty = false; take(out);
      EX.toast("Saved. Picks are open until the lock.");
      $("s-head").scrollIntoView({behavior: "smooth", block: "start"});
    } catch (e2) { err.hidden = false; err.textContent = another && /has locked|same week/.test(e2.message) ? "One special event a week, and this week already has one. Pick a lock time in a week that has none." : e2.message; }
    busy = false; $("h-save").disabled = false;
  });

  /* results: one row for each line. A winner (or void) for a pick, the final number for an over/under. */
  function fillGrade(){
    const ev = V.event;
    $("h-grade-err").hidden = true;
    $("h-results").replaceChildren(...ev.markets.map(m => {
      const fs = el("fieldset", "hr" + (m.result ? " is-done" : "")); fs.dataset.m = m.id;
      fs.append(el("legend", "hr__l", m.label + (m.kind === "ou" ? " (line " + m.line + ")" : "")));
      const row = el("div", "hr__row");
      const radio = (value, text, on) => { const l = el("label", "chip"), i = el("input"); i.type = "radio"; i.name = "r-" + m.id; i.value = value; i.checked = on; i.addEventListener("change", () => { gradeDirty = true; }); l.append(i, el("span", null, text)); return l; };
      if (m.kind === "ou"){
        const l = el("label", "hr__num"), i = el("input"); i.type = "text"; i.inputMode = "decimal"; i.maxLength = 7; i.autocomplete = "off"; i.placeholder = "Final number"; i.dataset.role = "actual";
        i.value = m.actual === null || m.actual === undefined ? "" : String(m.actual);
        i.addEventListener("input", () => { gradeDirty = true; const v = fs.querySelector('input[value="void"]'); if (v && i.value.trim()) v.checked = false; });
        l.append(el("span", "sr", "Final number for " + m.label), i); row.append(l);
        const v = el("label", "chip"), c = el("input"); c.type = "checkbox"; c.value = "void"; c.checked = m.result === "void"; c.addEventListener("change", () => { gradeDirty = true; if (c.checked) i.value = ""; });
        v.append(c, el("span", null, "Void")); row.append(v);
      } else {
        m.options.forEach(o => row.append(radio(o.id, o.label, m.result === o.id)));
        row.append(radio("void", "Void", m.result === "void"), radio("", "Not yet", !m.result));
      }
      fs.append(row);
      return fs;
    }));
  }
  function gradeChanges(){
    const out = [], words = [];
    for (const fs of $("h-results").children){
      const m = market(fs.dataset.m); if (!m) continue;
      if (m.kind === "ou"){
        const isVoid = fs.querySelector('input[type="checkbox"]').checked, raw = fs.querySelector('[data-role="actual"]').value.trim().replace(",", ".");
        if (isVoid){ if (m.result !== "void"){ out.push({m: m.id, result: "void"}); words.push(m.label + ": void"); } continue; }
        if (!raw){ if (m.result !== null){ out.push({m: m.id, result: null}); words.push(m.label + ": cleared"); } continue; }
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 0) return {error: m.label + ": the final number could not be read."};
        if (m.actual !== n || m.result === "void"){ out.push({m: m.id, actual: n}); words.push(m.label + ": " + fmt(n) + (n === m.line ? " (push, it landed on the line)" : n > m.line ? " (over " + m.line + ")" : " (under " + m.line + ")")); }
      } else {
        const c = fs.querySelector("input:checked"), v = c ? c.value : "";
        if ((v || null) === (m.result || null)) continue;
        out.push({m: m.id, result: v || null});
        const o = m.options.find(x => x.id === v);
        words.push(m.label + ": " + (v === "void" ? "void" : o ? o.label : "cleared"));
      }
    }
    return {out, words};
  }
  let pending = null;
  $("h-grade").addEventListener("submit", e => {
    e.preventDefault();
    const err = $("h-grade-err"), g = gradeChanges();
    err.hidden = !g.error; err.textContent = g.error || "";
    if (g.error) return;
    if (!g.out.length){ EX.toast("Nothing changed. Enter a result first."); return; }
    pending = g.out;
    $("p-sure-d").textContent = "This scores every pick on " + (g.out.length === 1 ? "this line" : "these " + g.out.length + " lines") + " for the whole league. You can fix a wrong result later.";
    $("p-sure-list").replaceChildren(...g.words.map(w => el("li", null, w)));
    $("p-sure").showModal();
  });
  $("p-sure-go").addEventListener("click", async () => {
    if (busy || !pending) return;
    busy = true; $("p-sure-go").disabled = true;
    try {
      const out = await call("grade", {results: pending});
      gradeDirty = false; pending = null; $("p-sure").close(); take(out);
      EX.toast(out.changed ? "Graded. " + out.changed + (out.changed === 1 ? " pick" : " picks") + " updated." : "Saved. No pick changed.");
    } catch (e) { $("p-sure").close(); $("h-grade-err").hidden = false; $("h-grade-err").textContent = e.message; }
    busy = false; $("p-sure-go").disabled = false;
  });

  /* ---------- start ---------- */
  (async function boot(){
    let me = null;
    try { me = await EX.me(); } catch (_) {}
    if (!me) return signedOut();
    if (window.EXILE && window.EXILE.setSignedIn) window.EXILE.setSignedIn(true);
    if (!L){
      /* no league in the address: one league opens straight away, several ask which */
      try {
        const home = await EX.call("league", {action: "home"}), list = (home && home.leagues) || [];
        if (list.length === 1){ L = list[0].id; history.replaceState(null, "", here()); }
        else {
          $("s-leagues-d").textContent = list.length ? "A special event belongs to one league. Pick yours." : "You are not in a league yet. Join one from an invite link, or start your own.";
          $("s-leagues").replaceChildren(...list.map(l => { const li = el("li"), a = el("a", "btn btn--ghost", l.name); a.href = "/special?league=" + encodeURIComponent(l.id); li.append(a); return li; }));
          return show("s-pick-league");
        }
      } catch (e) { if (e.status === 401) return signedOut(); return oops(e.message); }
    }
    await load(false);
  })();
  document.addEventListener("visibilitychange", () => { if (!document.hidden && V && !busy && !document.querySelector("dialog[open]")) load(true); });
})();
