/* The matchup: you against one league mate for the week. Both lineups side by side, slot by slot,
   the score, what changed it, and what could still change it. The server works all of that out.
   This page shows it, and checks again while games are on. */
(function(){
  "use strict";
  const {$, el, call, pts, score, pct, whenNY, dayNY, weekName, move, rec, ord, avatar, KIND, STAT, PERIOD, clock, clockShort, an} = EX;
  const VIEWS = ["m-wait", "m-oops", "m-out", "m-none", "m-in"], show = id => EX.show(VIEWS, id);
  const demo = EX.q.get("demo") === "1";
  let M = null, timer = null, last = null, openPick = null;
  let V = null, viewFor = null;          /* the league view, for streaks and the tale of the tape. It loads after the first paint and may never arrive. */

  const WORD = {won:"Hit", lost:"Miss", push:"Push", void:"Void", final:"Final"};
  const sideOf = k => (k === "a" ? M.a : M.b);
  /* You are always on the left. Watching someone else's matchup, the first player is. */
  const L = () => (M.me === "b" ? "b" : "a"), R = () => (M.me === "b" ? "a" : "b");
  const who = k => (M.me === k ? "You" : sideOf(k) ? sideOf(k).user.name.split(" ")[0] : "");

  /* ---------- one pick, in words ---------- */
  function legState(l, p){
    if (l.out) return {word: WORD[l.out], cls: l.out === "won" ? "is-won" : l.out === "lost" ? "is-lost" : "is-flat"};
    if (p && p.status !== "locked") return {word:"Not needed", cls:"is-wait"};
    const v = l.live;
    if (v && v.state !== "pre"){
      if (v.sure && v.now === "won") return {word:"Hit", cls:"is-won"};
      if (v.sure && v.now === "lost") return {word:"Miss", cls:"is-lost"};
      return {word:"Live", cls:"is-live"};
    }
    if (!l.auto) return {word:"Needs the slip", cls:"is-wait"};
    return {word: l.wait ? "Waiting" : "Not started", cls:"is-wait"};
  }
  function legLine(l){
    const v = l.live, bits = [];
    if (l.market === "player_prop" && l.stat && STAT[l.stat] && l.line !== null){
      const need = l.ou === "under" ? "under " + l.line : (Number.isInteger(l.line + 0.5) ? (l.line + 0.5) + " or more" : "over " + l.line);
      bits.push((v && v.v !== null && v.v !== undefined ? v.v + " so far. Needs " : "Needs ") + need + " " + STAT[l.stat] + ".");
    } else if (l.market === "total" && v && v.v !== null && l.line !== null) bits.push("Total " + v.v + ". The line is " + l.line + ".");
    if (l.period && PERIOD[l.period]) bits.push("Counts the " + PERIOD[l.period] + " only.");
    if (v && v.text) bits.push(v.text + (v.clock ? ", " + clock(v.clock) : "") + ".");
    else if (l.starts && !l.out) bits.push((l.game ? l.game + ". " : "") + (Date.parse(l.starts) <= nowMs() ? "Started " : "Starts ") + whenNY(l.starts) + ".");
    if (l.wait) bits.push(l.wait);
    return bits.join(" ");
  }
  function chip(p){
    if (p.status !== "locked") return {word: WORD[p.status] || "Final", cls: p.status === "won" || (p.status === "final" && p.points > 0) ? "pill--pos" : p.status === "lost" || (p.status === "final" && p.points < 0) ? "pill--neg" : ""};
    if (needsSlip(p)) return {word:"Needs the slip", cls:""};
    if (p.state === "live" && HOLD.has(p.kind) && p.points === null) return {word:"Starting", cls:""};
    if (p.state === "live") return {word:"Live", cls:"is-livepill"};
    if (p.state === "open") return {word:"Can change", cls:""};
    return {word:"Set", cls:""};
  }
  const HOLD = new Set(["stock", "etf", "crypto"]);
  /* every pick still undecided is one Exile cannot grade itself, and its game has started */
  const YESNO = new Set(["bet", "parlay", "contract"]);
  const needsSlip = p => { const left = (p.legs || []).filter(l => !l.out); return p.status === "locked" && p.state === "live" && YESNO.has(p.kind) && left.every(l => !l.auto) && (left.length > 0 || !(p.legs || []).length); };
  const other = k => (k === "a" ? "b" : "a");
  const first = k => (sideOf(k) ? sideOf(k).user.name.split(" ")[0] : "");
  const nowMs = () => Date.parse((M && M.now) || new Date().toISOString());
  const dayT = new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", weekday:"short"}), hourT = new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", hour:"numeric", minute:"2-digit"});
  const shortNY = iso => { const d = new Date(iso); return dayT.format(d) + " " + hourT.format(d).toLowerCase() + " ET"; };
  const ago = iso => { const m = Math.round((nowMs() - Date.parse(iso)) / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " hr ago" : dayNY(iso); };
  const tidy = t => String(t || "").replace(/\s?\d+ open slots? left\./, "").trim();      /* the open slot count already sits under each name */
  const legCount = p => { const t = p.legs.length, hit = p.legs.filter(l => legState(l).word === "Hit").length; return t > 1 ? hit + " of " + t + " hit" : ""; };

  /* ---------- the score ---------- */
  function paintScore(){
    const l = sideOf(L()), r = sideOf(R());
    const whoBox = (node, s, k, right) => {
      node.replaceChildren();
      if (!s){ node.append(el("b", null, "Week off")); node.removeAttribute("href"); return; }
      node.href = demo ? "#" : "/manager?user=" + s.user.id + "&back=" + encodeURIComponent(location.pathname + location.search);
      const t = el("span", "sb__name");
      const nm = el("b"); if (M.me === k) nm.textContent = "You"; else { const parts = s.user.name.split(" "); nm.append(parts[0]); if (parts.length > 1) nm.append(el("span", "sb__rest", " " + parts.slice(1).join(" "))); }
      t.append(nm, el("small", null, rec(s.record) + (s.record.rank ? ", " + ord(s.record.rank) : "")));
      const slots = el("small", "sb__open", s.open ? s.open + " open slot" + (s.open > 1 ? "s" : "") : M.week.state === "over" ? "" : "Lineup full");
      const run = el("small", "sb__run"); run.dataset.side = k; run.hidden = true;      /* the win streak flame lands here once the league view is in */
      t.append(slots, run);
      node.append(avatar(s.user), t);
    };
    const says = $("sb-says"); says.replaceChildren();
    [L(), R()].forEach(k => { const s = sideOf(k); if (s && s.callout){ const q = el("p", "sb__say"); q.append(el("b", null, who(k) + ": "), el("q", null, s.callout)); says.append(q); } });
    whoBox($("sb-l-who"), l, L()); whoBox($("sb-r-who"), r, R(), true);
    const lp = l ? l.points : 0, rp = r ? r.points : 0;
    counting++;                                              /* a fresh score ends any count that is still running */
    const set = (id, v, key) => { const n = $(id); const was = last && last[key]; n.textContent = EX.week(v); if (was !== undefined && was !== null && was !== v){ n.classList.remove("bump"); void n.offsetWidth; n.classList.add("bump"); } };
    set("sb-l-pts", lp, "lp"); set("sb-r-pts", rp, "rp");
    $("sb-score").classList.toggle("is-solo", !r); $("sb-bar").parentElement.hidden = !r;
    $("sb-l-pts").classList.toggle("is-lead", lp > rp); $("sb-r-pts").classList.toggle("is-lead", rp > lp);
    const span = Math.max(6, Math.abs(lp) + Math.abs(rp)), share = Math.max(8, Math.min(92, 50 + (lp - rp) / span * 42));
    $("sb-bar").style.width = share + "%";
    const mine = M.me ? M.outlook[M.me] : M.outlook.a, theirs = M.me ? M.outlook[M.me === "a" ? "b" : "a"] : M.outlook.b;
    $("sb-look").textContent = (M.me ? "" : who("a") + ": ") + tidy(mine);
    $("sb-look2").textContent = r ? who(R()) + ": " + tidy(theirs) : "";
    paintNext();
    const leader = lp > rp ? "l" : rp > lp ? "r" : "";
    if (last && last.leader && leader && last.leader !== leader) EX.toast("Lead change. " + (leader === "l" ? who(L()) : who(R())) + (leader === "l" && M.me ? " are" : " is") + " in front.");
    last = {lp, rp, leader};
    $("m-add").hidden = !(M.me && sideOf(M.me).open > 0) || demo;
  }

  /* What to come back for: the next game either lineup has a pick on. */
  function paintNext(){
    const n = $("sb-next"), now = nowMs(), games = new Map(), on = new Map();
    ["a", "b"].forEach(k => { const sd = sideOf(k); if (sd) sd.slots.forEach(x => { if (x.empty || x.status !== "locked") return; x.legs.forEach(l => {
      if (l.out) return;
      const key = (l.game || l.label) + "|" + l.starts;
      if (l.live && l.live.state === "in"){ const g = on.get(key) || {name: l.game || l.label, text: l.live.text || "", clock: l.live.clock || "", a:0, b:0}; g[k]++; on.set(key, g); return; }
      const t = l.starts ? Date.parse(l.starts) : NaN; if (!(t > now)) return;
      const g = games.get(key) || {name: l.game || l.label, at: l.starts, t, a:0, b:0}; g[k]++; games.set(key, g);
    }); }); });
    const me = M.me, whoHas = g => { const mine = me ? g[me] : 0, theirs = me ? g[other(me)] : 0; return !me ? "" : mine && theirs ? " You both have a pick on it." : mine ? " You have a pick on it." : " " + first(other(me)) + " has a pick on it."; };
    const live = [...on.values()].sort((x, y) => (me ? (y[me] > 0) - (x[me] > 0) : 0));   /* a game you have a pick on comes first */
    n.classList.toggle("is-live", live.length > 0);
    if (live.length){                                    /* a game is on: the score first, short enough for a phone */
      const g = live[0], mine = me ? g[me] : 0, theirs = me ? g[other(me)] : 0;
      const whose = !me ? "" : mine && theirs ? " You both have a pick." : mine ? " Your pick." : " " + first(other(me)) + "'s pick.";
      n.textContent = "";
      n.append(el("b", null, "Live now"), ": " + (g.text ? g.text.replace(/^.* in that part\. /, "") + (g.clock ? ". " + clock(g.clock) : "") : g.name) + "." + whose + (live.length > 1 ? " " + (live.length - 1) + " more live." : ""));
      n.hidden = false; return;
    }
    const next = [...games.values()].sort((x, y) => x.t - y.t)[0];
    if (!next){ n.hidden = true; return; }
    n.textContent = "Next: " + next.name + ", " + shortNY(next.at) + "." + whoHas(next); n.hidden = false;
  }

  /* ---------- the slots, side by side ---------- */
  function tile(s, k){
    const key = (M.keys || []).find(x => !s.empty && x.side === k && x.id === s.id);
    if (s.empty){
      const mine = M.me === k && s.open && !demo;
      const t = el(mine ? "a" : "div", "tile tile--empty" + (s.open ? " is-open" : ""));
      if (mine) t.href = "/play";
      t.append(el("b", null, s.open ? "Open" : "Empty"), el("small", null, s.open ? (mine ? "Tap to add a play" : "Still has a move here") : "Not used"));
      return t;
    }
    const t = el("button", "tile" + (s.captain ? " is-cpt" : "") + (s.counts ? "" : " is-off") + (key ? " is-key" : "")), c = chip(s);
    t.type = "button"; t.dataset.pick = s.id; t.dataset.side = k;
    if (M.me === k && hitIds.has(s.id)) t.classList.add("is-hit");
    const top = el("span", "tile__top"), pill = el("span", ("pill " + c.cls).trim(), c.word);
    if (c.cls === "is-livepill"){ pill.className = "pill live"; }
    top.append(pill);
    if (s.captain){ const cb = el("span", "tile__c", "C"); cb.title = "Captain, counts double"; cb.setAttribute("aria-label", "Captain, counts double"); t.append(cb); }
    const n = el("b", "tile__pts num");
    if (s.points !== null){ n.textContent = pts(s.points); if (s.points) n.classList.add(s.points > 0 ? "pos" : "neg"); }
    else if (s.hit !== null) n.textContent = pts(s.hit);
    else n.textContent = "";
    if (s.points === null && s.hit !== null) n.classList.add("is-maybe");
    top.append(n);
    const cut = s.legs.length > 1 ? s.label.indexOf(": ") : -1, name = el("span", "tile__label", cut > 0 ? s.label.slice(0, cut) : s.label); name.title = s.label;
    t.append(top, name);
    const one = s.legs.length === 1 ? s.legs[0] : null, lv = one && !one.out && one.live && one.live.state !== "pre" ? one.live : null;
    const waiting = s.status === "locked" && s.starts_at && Date.parse(s.starts_at) > nowMs();
    const onNow = !lv && s.legs.length > 1 && s.status === "locked" ? s.legs.filter(l => !l.out && l.live && l.live.state === "in") : [];
    const sub = [];
    if (lv){                                             /* one pick, game on: the number, the score, the clock */
      if (lv.v !== null && lv.v !== undefined && (one.market === "player_prop" || one.market === "total")) sub.push(lv.v + " so far");
      if (lv.text) sub.push(lv.text); if (lv.clock) sub.push(clockShort(lv.clock));
    } else if (onNow.length){                            /* several picks, one of them on right now: its score comes first */
      const g = onNow[0].live, more = new Set(onNow.map(l => l.game || l.label)).size - 1;
      if (g.text) sub.push(g.text); if (g.clock) sub.push(clockShort(g.clock));
      if (more > 0) sub.push(more + " more live");
      const lc = legCount(s); if (lc) sub.push(lc);
    } else {
      sub.push(KIND[s.kind] || "Play");
      const lc = legCount(s); if (lc && !waiting) sub.push(lc); else if (s.legs.length > 1) sub.push(s.legs.length + " picks");
      if (HOLD.has(s.kind) && s.move_pct !== null) sub.push(move(s.move_pct));
      if (waiting) sub.push("starts " + shortNY(s.starts_at));
    }
    const subEl = el("small", "tile__sub" + (lv || onNow.length ? " is-live" : ""));
    sub.forEach((x, i) => { subEl.append(el("span", x.length < 16 ? "nw" : null, x + (i < sub.length - 1 ? "," : ""))); if (i < sub.length - 1) subEl.append(" "); });
    t.append(subEl);
    if (s.legs.length > 1){
      const dots = el("span", "tile__legs"); dots.setAttribute("aria-hidden", "true");
      s.legs.forEach(l => dots.append(el("i", legState(l, s).cls)));
      t.append(dots);
      /* wide screens have room to list the picks right on the card */
      const more = el("span", "tile__list");
      s.legs.slice(0, 6).forEach(l => { const st = legState(l, s), row = el("span", st.cls); row.append(el("span", null, l.label), el("em", null, st.word === "Live" && l.live && l.live.v !== null && l.live.v !== undefined ? "Live, " + l.live.v : st.word)); more.append(row); });
      t.append(more);
    }
    if (key){ const lead = key.kind === "hit" ? k : other(k); t.append(el("small", "tile__key", (key.kind === "hit" ? "Hits, " : "Misses, ") + (M.me === lead ? "you lead" : first(lead) + " leads"))); }
    if (!s.counts) t.append(el("small", "tile__key", "Does not count in this league"));
    const rx = Object.entries(s.reactions || {});
    if (rx.length){ const r = el("span", "tile__rx"); rx.forEach(([e, c2]) => r.append(el("span", null, e + (c2 > 1 ? " " + c2 : "")))); t.append(r); }
    t.addEventListener("click", () => pick(s, k));
    return t;
  }
  function paintSlots(){
    const list = $("m-slots"); list.replaceChildren();
    const l = sideOf(L()), r = sideOf(R());
    $("col-l").textContent = who(L()); $("col-r").textContent = r ? who(R()) : "";
    list.classList.toggle("is-solo", !r);          /* a week off: one lineup, full width */
    M.lineup.forEach((spot, i) => {
      const li = el("li", "row");
      li.append(l ? tile(l.slots[i], L()) : el("div", "tile tile--empty"), el("span", "row__spot", spot));
      if (r) li.append(tile(r.slots[i], R()));
      list.append(li);
    });
  }

  /* ---------- one pick, opened up ---------- */
  function pick(s, k){
    openPick = {id: s.id, k};
    const b = $("p-pick-body"); b.replaceChildren();
    const owner = who(k), c = chip(s);
    const h = el("h2", null, s.label); h.id = "p-pick-t";
    b.append(el("p", "cap pk__kick", owner + (owner === "You" ? "r " : "'s ") + s.spot + " slot" + (s.captain ? ". Captain, counts double" : "")), h);
    const head = el("div", "pk__head");
    const pill = el("span", c.cls === "is-livepill" ? "pill live" : ("pill " + c.cls).trim(), c.word);
    head.append(pill, el("span", "cap", [KIND[s.kind] || "Play", s.platform].filter(Boolean).join(", ")));
    b.append(head);

    /* the score, and how it was worked out */
    const box = el("div", "pk__score"), x = s.captain ? 2 : 1;
    if (s.points !== null){
      const big = el("b", "num " + (s.points > 0 ? "pos" : s.points < 0 ? "neg" : ""), pts(s.points)); box.append(big);
      let how = "";
      if (s.chance !== null && (s.status === "won" || s.status === "lost")){
        const won = s.status === "won", base = s.points / x, two = v => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2), ch = String(+s.chance.toFixed(4));
        how = "Exile gave this " + an(pct(s.chance)) + " chance. A " + (won ? "hit" : "miss") + " at " + pct(s.chance) + " scores " + two(base) + "." + (x > 1 ? " Captain doubles it to " + two(s.points) + "." : "") + " The math: 10 × (" + (won ? "1" : "0") + " − " + ch + ") = " + two(base) + (x > 1 ? ", times 2 = " + two(s.points) : "") + ".";
      }
      else if (s.move_pct !== null) how = "Moved " + move(s.move_pct) + ". " + (s.scale === 1 ? "1 point for each 1%" : "1 point for each " + s.scale + "%") + (x > 1 ? ", doubled for Captain" : "") + "." + (Math.abs(s.move_pct / (s.scale || 1)) > 10 ? " Capped at " + (10 * x) + "." : "") + (s.status === "locked" ? " Still counting." : "");
      else if (s.status === "push" || s.status === "void") how = s.status === "push" ? "A push hands the pick back. No points either way." : "Void. No points either way.";
      box.append(el("p", null, how));
    } else if (s.hit !== null){
      box.append(el("b", "num", pts(s.hit) + " or " + pts(s.miss)));
      box.append(el("p", null, "Exile gave this " + an(pct(s.chance)) + " chance. Hit: " + pts(s.hit) + ". Miss: " + pts(s.miss) + "." + (x > 1 ? " Captain is already counted." : "")));
      box.append(el("p", "cap", "The math: 10 × (1 − " + String(+s.chance.toFixed(4)) + ") for a hit, 10 × (0 − " + String(+s.chance.toFixed(4)) + ") for a miss" + (x > 1 ? ", times 2." : ".")));
    } else {
      const begun = s.starts_at && Date.parse(s.starts_at) <= Date.parse(M.now || new Date().toISOString());
      box.append(el("b", "num", s.kind === "option" ? "Waiting for the bell" : begun ? "Getting the first price" : "Not counting yet"));
      box.append(el("p", null, s.kind === "option" ? "The chance is set at " + whenNY(s.starts_at) + ", from that day's closing price." : begun ? "It counts from " + whenNY(s.starts_at) + ". The first public price lands about 20 minutes after that." : "Starts counting " + whenNY(s.starts_at) + "."));
    }
    b.append(box);
    const rxSpot = el("div"); b.append(rxSpot);

    if (s.legs.length){
      b.append(el("h3", null, s.legs.length > 1 ? "Every pick in it" : "The pick"));
      const ul = el("ul", "pk__legs");
      s.legs.forEach(l => {
        const st = legState(l, s), li = el("li", st.cls), top = el("div");
        top.append(el("b", null, l.label), el("span", st.cls === "is-live" ? "live" : null, st.word));
        li.append(top);
        const line = legLine(l); if (line) li.append(el("p", null, line));
        const v = l.live;
        if (v && v.v !== null && v.v !== undefined && l.line && l.market === "player_prop" && !l.out){
          const bar = el("span", "pk__bar"), fill = el("i"); fill.style.width = Math.max(4, Math.min(100, v.v / (l.line + 0.5) * 100)) + "%"; bar.append(fill); li.append(bar);
        }
        ul.append(li);
      });
      b.append(ul);
    } else if (s.kind === "option"){
      b.append(el("p", null, "Hits if " + s.ticker + " closes " + (s.side === "put" ? "below " : "above ") + s.strike + " on " + dayNY(s.ends_at) + "."));
    } else if (s.ends_at){
      b.append(el("p", null, "Counts from " + whenNY(s.starts_at) + " to " + whenNY(s.ends_at) + "."));
    }

    /* what Exile checked */
    b.append(el("h3", null, "What Exile checked"));
    const proof = el("ul", "pk__proof"), pr = s.proof || {};
    const step = (ok, t, d) => { const li = el("li", ok === true ? "is-ok" : ok === false ? "is-no" : "is-wait"); li.append(el("b", null, t), el("span", null, d)); proof.append(li); };
    if (pr.read === "rolled") step(true, "Read", "Carried over from last week's lineup. It was read from a screenshot then.");
    else step(true, "Read", "Read from the screenshot" + (s.received_at ? ", received " + whenNY(s.received_at) : "") + ".");
    if (s.kind === "stock" || s.kind === "etf" || s.kind === "crypto") step(true, "Price", "Scored from public market prices, not from the screenshot.");
    else if (s.kind === "option") step(true, "Price", "The chance is set from the stock's public closing price. The price paid does not change the score.");
    else if (pr.price === "match") step(true, "Price", pr.part ? "The picks Exile could price fit the market when the slip reached Exile. The rest use the slip." : "The slip's price fit the market when it reached Exile.");
    else if (pr.price === "off") step(false, "Price", "The slip's price did not fit the market. It is scored at Exile's own line.");
    else step(null, "Price", "No market price to compare with. Scored from the slip, with the house cut taken out.");
    if (pr.result === "feed") step(true, "Result", "Confirmed from public scores and stats.");
    else if (pr.result === "receipt") step(null, "Result", "From the player's settled slip.");
    else if (pr.result === "commissioner") step(null, "Result", "Ruled by the commissioner.");
    else step(null, "Result", YESNO.has(s.kind) && (s.legs.some(l => !l.auto) || !s.legs.length) ? "Exile cannot grade all of this. It needs the player's settled slip, or a ruling." : "Exile grades this itself when it ends.");
    b.append(proof, el("p", "cap", "A matching price shows the terms were real at that moment. It does not prove a bet was placed."));
    if (s.tags.length){ const w = el("div", "pk__tags"); s.tags.forEach(t => w.append(el("span", "pill", t))); b.append(w); }

    if (!demo){
      const rx = el("div", "pk__rx");
      (M.emoji || []).forEach(e => {
        const n = (s.reactions || {})[e] || 0, bt = el("button", "rx" + (s.my_reaction === e ? " is-on" : ""), e + (n ? " " + n : "")); bt.type = "button"; bt.setAttribute("aria-label", "React " + e);
        bt.addEventListener("click", async () => { try { await call("league", {action:"react", play:s.id, emoji:e}); await load(); } catch (err) { EX.toast(err.message, true); } });
        rx.append(bt);
      });
      rxSpot.append(rx);
      if (M.boss && s.can_rule){
        b.append(el("h3", null, "Commissioner"), el("p", null, "No public feed can grade this pick. Check the player's settled slip, then rule on it. The ruling shows for the whole league."));
        const acts = el("div", "actions");
        [["won", "Rule it a hit"], ["lost", "Rule it a miss"], ["void", "Void it"]].forEach(([res, label]) => {
          const bt = el("button", "btn btn--ghost btn--small", label); bt.type = "button";
          bt.addEventListener("click", async () => { try { await call("league", {action:"settle", league:M.league.id, play:s.id, result:res}); EX.toast("Ruled."); await load(); } catch (err) { EX.toast(err.message, true); } });
          acts.append(bt);
        });
        b.append(acts);
      }
      if (M.me === k && s.status === "locked"){ const ns = needsSlip(s), a = el("a", ns ? "btn btn--small" : "btn btn--ghost btn--small", ns ? "Settle it with your final slip" : "Open in your lineup"); a.href = "/play"; if (ns) b.append(el("p", "cap", "Screenshot the settled slip from your app and add it on your lineup. Or ask your commissioner to rule on it.")); b.append(el("div", "actions")); b.lastChild.append(a); }
    }
    const d = $("p-pick"); if (!d.open) d.showModal();
  }

  function paintSum(){
    const b = $("p-sum-body"); b.replaceChildren();
    [L(), R()].forEach(k => {
      const s = sideOf(k); if (!s) return;
      b.append(el("h3", null, who(k) + ": " + EX.week(s.points)));
      const ul = el("ul", "rows");
      { const li = el("li"); li.append(el("span", null, "Every week starts at"), el("span", "num", "100.0")); ul.append(li); }
      s.slots.filter(x => !x.empty && x.counts).forEach(x => { const li = el("li"); li.append(el("span", null, x.label), el("span", "num", x.points === null ? "Not scored yet" : pts(x.points))); ul.append(li); });
      if (ul.children.length < 2){ const li = el("li"); li.append(el("span", null, "Nothing on the board yet"), el("span", null, "0.0")); ul.append(li); }
      b.append(ul);
    });
  }

  function paintStory(){
    const list = $("m-story"); list.replaceChildren();
    const singles = new Set(); ["a", "b"].forEach(k => { const sd = sideOf(k); if (sd) sd.slots.forEach(x => { if (!x.empty && x.legs.length === 1) singles.add(k + "|" + x.label); }); });
    const pa = Number(M.a && M.a.points) || 0, pb = Number(M.b && M.b.points) || 0, nowLead = pa > pb ? "a" : pb > pa ? "b" : null;
    let flips = 0;                                            /* the list is newest first: only the newest lead change is still true */
    (M.story || []).forEach(e => {
      if (e.kind === "leg"){ const at = e.text.lastIndexOf("Part of "); if (at > -1 && singles.has(e.side + "|" + e.text.slice(at + 8))) return; }
      const li = el("li", (e.flip ? "is-flip " : "") + (e.out === "won" ? "is-won" : e.out === "lost" ? "is-lost" : ""));
      const tm = el("small", null, ago(e.at)); tm.title = whenNY(e.at);
      const t = el("div"); t.append(el("b", null, who(e.side)), tm, el("span", null, e.text));
      li.append(t);
      const r = el("div", "mu__story-r");
      if (e.pts !== null) r.append(el("b", "num " + (e.pts > 0 ? "pos" : e.pts < 0 ? "neg" : ""), pts(e.pts)));
      if (e.flip){ const lead = e.lead || (e.pts === null ? null : e.pts >= 0 ? e.side : other(e.side)); const was = flips++ > 0 || (!!lead && lead !== nowLead); r.append(el("span", "pill", !lead ? "Lead change" : M.me === lead ? (was ? "You led" : "You lead") : first(lead) + (was ? " led" : " leads"))); }
      li.append(r); list.append(li);
    });
    $("m-story-none").hidden = !!(M.story || []).length;
  }

  /* ---------- the moment: the newest thing that happened, ready to send to the group chat ----------
     Only things that already happened to locked picks. Points only. Never a hint to add a pick. */
  let moment = null, loadedAt = 0, logged = false;
  function paintMoment(){
    const box = $("m-moment"), l = sideOf(L()), r = sideOf(R());
    moment = null;
    if (!l || !r){ box.hidden = true; return; }
    const lp = Number(l.points) || 0, rp = Number(r.points) || 0, lead = lp > rp ? L() : rp > lp ? R() : null;
    const board = first(L()) + " " + EX.week(lp) + ", " + first(R()) + " " + EX.week(rp) + ".";
    let kick, line, sub = board;
    if (M.status === "final"){
      const w = M.winner ? (M.winner === M.a.user.id ? "a" : "b") : null;
      kick = "Final";
      line = !w ? "A tie at " + EX.week(lp) + "."
        : (M.me === w ? "You beat " + first(other(w)) : M.me ? first(w) + " beat you" : first(w) + " beat " + first(other(w))) + ", " + EX.week(sideOf(w).points) + " to " + EX.week(sideOf(other(w)).points) + ".";
      sub = M.league.name + ", week " + M.round + ".";
    } else {
      const singles = new Set(); ["a", "b"].forEach(k => { const sd = sideOf(k); if (sd) sd.slots.forEach(x => { if (!x.empty && x.legs.length === 1) singles.add(k + "|" + x.label); }); });
      const e = (M.story || []).find(x => { if (x.kind === "locked" || !x.out) return false; if (x.kind === "leg"){ const at = x.text.lastIndexOf("Part of "); if (at > -1 && singles.has(x.side + "|" + x.text.slice(at + 8))) return false; } return true; });
      if (!e){ box.hidden = true; return; }
      const label = e.text.replace(/:\s*(Hit|Miss|Missed|Won|Lost)\b.*$/i, "");
      const mineE = M.me === e.side, did = e.out === "won" ? " hit" : " missed";
      const whose = e.kind === "leg" ? "A leg of " + (mineE ? "your" : first(e.side) + "'s") + " parlay" + did : (mineE ? "Your pick" : first(e.side) + "'s pick") + did;
      const madeLead = e.flip ? (e.lead || (e.pts === null ? null : e.pts >= 0 ? e.side : other(e.side))) : null;
      if (madeLead && madeLead === lead){
        kick = "Lead change";
        line = (M.me === lead ? "You lead " + first(other(lead)) : first(lead) + " leads " + (M.me ? "you" : first(other(lead)))) + " by " + Math.abs(lp - rp).toFixed(1) + ".";
        sub = whose + ": " + label + (e.pts !== null ? ", " + pts(e.pts) : "") + ". " + board;
      } else {
        kick = whose;
        line = label + (e.pts !== null ? ", " + pts(e.pts) : "") + ".";
      }
    }
    $("mo-kick").textContent = kick; $("mo-line").textContent = line; $("mo-sub").textContent = sub;
    moment = {text: kick + ". " + line + "\n" + sub};
    box.hidden = false;
  }
  const paintStamp = () => {
    const n = $("m-stamp");
    if (!M || demo || M.status === "final" || M.week.state !== "live"){ n.textContent = ""; return; }
    const m = Math.floor((Date.now() - loadedAt) / 60000);
    n.textContent = "Scores refresh every 2 minutes. Checked " + (m < 1 ? "just now" : m + " min ago") + ".";
  };
  /* One quiet row per visit, so we can count how many days a week people come back. No device details. */
  const logOpen = () => {
    if (logged || demo || !M || !M.me || !EX.sb) return; logged = true;
    try { EX.sb.from("page_opens").insert({page: "matchup"}).then(() => {}, () => {}); } catch (_) {}
  };

  /* ---------- win streaks: from the league view, so they wait for it ---------- */
  const runOf = k => { const s = sideOf(k); return (V && s && EX.streaks(V.weeks).get(s.user.id)) || 0; };
  function paintStreak(){
    document.querySelectorAll(".sb__run").forEach(n => { const c = runOf(n.dataset.side); n.replaceChildren(); n.hidden = c < 2; if (c >= 2) n.append(EX.flame(c)); });
    const line = $("sb-streak"), text = streakLine();
    line.hidden = !text; if (text) line.replaceChildren(EX.mark("heater"), el("span", null, text));
  }
  const streakLine = () => {
    const l = L(), r = R(), ln = runOf(l), rn = runOf(r);
    if (!M.b || M.status === "final" || M.week.state === "next" || (ln < 2 && rn < 2)) return "";
    const run = (k, c) => (M.me === k ? "Your " : first(k) + "'s ") + c + " week streak";
    return ln >= 2 && rn >= 2 ? run(l, ln) + " and " + run(r, rn).replace(/^Your /, "your ") + " are on the line." : (ln >= 2 ? run(l, ln) : run(r, rn)) + " is on the line.";
  };

  /* ---------- tale of the tape: the face off card ----------
     Shown by itself the first time a player opens their matchup in a live week, and from the link under the scoreboard after that.
     It starts with what the matchup already knows. The streaks, the last meeting and the Crown fill in when the league view lands. */
  function paintTape(){
    const l = sideOf(L()), r = sideOf(R()); if (!l || !r) return;
    $("tp-sub").textContent = M.league.name + ", week " + M.round + " of " + M.of + (demo ? ". A sample." : ".");
    const hz = V ? EX.honors(V.weeks).last : null;
    const face = (node, s, k) => {
      node.replaceChildren(avatar(s.user, "avatar--lg"), el("b", "tape__name", M.me === k ? "You" : s.user.name.split(" ")[0]));
      if (hz && hz.crown === s.user.id){ const t = el("span", "tag tag--crown"); t.append(EX.mark("crown"), "Crown"); node.append(t); }
      if (hz && hz.block === s.user.id) node.append(el("span", "tag tag--block", "On the Block"));
    };
    face($("tp-l"), l, L()); face($("tp-r"), r, R());
    const rows = $("tp-rows"); rows.replaceChildren();
    const row = (label, a, b) => { const li = el("li"), x = el("b", "num"), y = el("b", "num"); x.append(a); y.append(b); li.append(x, el("span", null, label), y); rows.append(li); };
    row("Record", rec(l.record), rec(r.record));
    const ln = runOf(L()), rn = runOf(R());
    if (ln >= 2 || rn >= 2) row("Win streak", ln >= 2 ? EX.flame(ln) : "", rn >= 2 ? EX.flame(rn) : "");
    const rv = M.rivalry || {a:0, b:0}, met = rv.a + rv.b > 0;
    if (met) row("All time wins", String(rv[L()]), String(rv[R()]));
    const notes = $("tp-notes"); notes.replaceChildren();
    const note = (t, mark) => { const li = el("li"); if (mark) li.append(EX.mark(mark)); li.append(el("span", null, t)); notes.append(li); };
    /* the last finished game between these two in this league, from the league view */
    let lastG = null, lastW = null;
    if (V) [...V.weeks].sort((x, y) => String(x.week).localeCompare(String(y.week))).forEach(w => { if (String(w.week) >= String(M.week.id)) return; w.games.forEach(g => { if (g.status === "final" && g.b && [g.a, g.b].includes(l.user.id) && [g.a, g.b].includes(r.user.id)){ lastG = g; lastW = w; } }); });
    if (lastG){
      const lp = lastG.a === l.user.id ? lastG.a_points : lastG.b_points, rp = lastG.a === l.user.id ? lastG.b_points : lastG.a_points, k = lastG.winner === l.user.id ? L() : lastG.winner === r.user.id ? R() : null;
      note("Last time, week " + lastW.round + ": " + (!k ? "a tie at " + EX.week(lp) + "." : (M.me === k ? "you" : first(k)) + " won " + EX.week(Math.max(lp, rp)) + " to " + EX.week(Math.min(lp, rp)) + "."));
    } else if (!met && (V || M.round === 1)) note("First time these two play each other.");
    const sl = streakLine(); if (sl) note(sl, "heater");
    notes.hidden = !notes.children.length;
  }
  function openTape(){ const d = $("p-tape"); if (!M || !M.b || !d.showModal || document.querySelector("dialog[open]")) return false; paintTape(); d.showModal(); return true; }
  let tapeTried = null;
  function tapeFirst(){
    if (tapeTried === M.id) return; tapeTried = M.id;
    if (!M.me || !M.b || M.status === "final" || M.week.state !== "live") return;
    const id = demo ? "sample" : M.id;
    if (EX.seen("tape", id, demo)) return;
    if (openTape()) EX.remember("tape", id, demo);
  }

  /* ---------- hit pop: the first look at one of your own picks that hit ----------
     Once per pick, remembered on this device. Only for the viewer's own picks, only for a hit, only on this page.
     The tile flips to green, the week score counts up from where it was, and one small burst plays for a second.
     With reduced motion there is no flip, count or burst: the tile is green and the score is right. */
  const hitIds = new Set(); let popping = false, counting = 0;
  const popKey = s => (demo ? "sample" : s.id);
  function hitsDue(){
    if (!M.me || !(Date.parse(M.week.end) + 7 * 864e5 > nowMs())) return [];          /* not for weeks long gone */
    const list = sideOf(M.me).slots.filter(s => !s.empty && s.status === "won" && s.counts && s.points > 0 && !EX.seen("pop", popKey(s), demo));
    return demo ? list.slice(0, 1) : list;
  }
  function countUp(node, from, to, ms){
    const mine = ++counting, t0 = performance.now();
    const step = now => {
      if (mine !== counting) return;
      const t = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - t, 3);
      node.textContent = EX.week(t < 1 ? from + (to - from) * e : to);
      if (t < 1) requestAnimationFrame(step); else { node.classList.remove("bump"); void node.offsetWidth; node.classList.add("bump"); }
    };
    node.textContent = EX.week(from); requestAnimationFrame(step);
    setTimeout(() => { if (mine === counting) node.textContent = EX.week(to); }, ms + 400);      /* a hidden tab pauses frames: the score still ends right */
  }
  function burst(from){
    const r = from.getBoundingClientRect(), x0 = r.left + r.width / 2, y0 = r.top + r.height / 2, w = window.innerWidth, h = window.innerHeight;
    const c = document.createElement("canvas"), dpr = Math.min(2, window.devicePixelRatio || 1), g = c.getContext && c.getContext("2d"); if (!g) return;
    c.className = "burst"; c.width = w * dpr; c.height = h * dpr; c.setAttribute("aria-hidden", "true"); document.body.append(c); g.scale(dpr, dpr);
    const css = getComputedStyle(document.documentElement), col = ["--blue", "--pos", "--blue-2", "--ink"].map(v => css.getPropertyValue(v).trim() || "#2437C9").concat("#FFFFFF");
    const bits = Array.from({length: 28}, (_, i) => { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = 140 + Math.random() * 240; return {vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: 5 + Math.random() * 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, c: col[i % col.length], dot: i % 3 === 0}; });
    const t0 = performance.now(), LIFE = 1000;
    const step = now => {
      const t = Math.min(1, (now - t0) / LIFE), dt = t * LIFE / 1000; g.clearRect(0, 0, w, h);
      if (t >= 1){ c.remove(); return; }
      bits.forEach(b => { g.save(); g.globalAlpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4; g.translate(x0 + b.vx * dt, y0 + b.vy * dt + 430 * dt * dt); g.rotate(b.r + b.vr * dt); g.fillStyle = b.c;
        if (b.dot){ g.beginPath(); g.arc(0, 0, b.s / 2, 0, 6.3); g.fill(); } else g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.66); g.restore(); });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step); setTimeout(() => c.remove(), LIFE + 120);
  }
  function hitPop(){
    if (popping || !M || document.querySelector("dialog[open]")) return;       /* a popup is in the way: this runs again when it closes */
    const list = hitsDue(); if (!list.length) return;
    popping = true;
    list.forEach(s => { EX.remember("pop", popKey(s), demo); hitIds.add(s.id); });
    const tiles = list.map(s => document.querySelector('#m-slots .tile[data-side="' + M.me + '"][data-pick="' + s.id + '"]')).filter(Boolean);
    tiles.forEach(t => t.classList.add("is-hit"));
    const gain = list.reduce((n, s) => n + s.points, 0);
    EX.toast(list.length === 1 ? "Hit. " + list[0].label + ", " + pts(gain) + "." : list.length + " picks hit. " + pts(gain) + ".");
    if (EX.calm()){ popping = false; return; }
    const inView = t => { const r = t.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; };
    const flip = t => { t.classList.add("is-pop"); setTimeout(() => t.classList.remove("is-pop"), 900); };
    const seenTile = tiles.find(inView), total = Number(sideOf(M.me).points) || 0;
    tiles.forEach(t => {                                   /* a tile below the fold flips when it is scrolled to, so the flip is seen */
      if (inView(t) || !window.IntersectionObserver) return flip(t);
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)){ io.disconnect(); flip(t); } }, {threshold: 0.6}); io.observe(t);
    });
    countUp($("sb-l-pts"), total - gain, total, 900);
    burst(seenTile || $("sb-l-pts"));                       /* from the tile if it is on screen, from the score if not */
    try { if (navigator.vibrate) navigator.vibrate(20); } catch (_) {}
    setTimeout(() => { popping = false; }, 1200);
  }

  /* Everything that needs the league view. Called on every paint, and once more when the view lands. */
  function paintFun(){ if (!M) return; paintStreak(); $("m-tape").hidden = !M.b; if ($("p-tape").open) paintTape(); }
  function loadView(){
    const key = M.league.id + "|" + M.id + "|" + M.status;
    if (viewFor === key) return; viewFor = key;
    if (demo){ V = M.view || null; paintFun(); return; }
    call("league", {action:"league", id: M.league.id}).then(v => { if (v && v.weeks){ V = v; paintFun(); } }).catch(() => {});      /* not in this league, or offline: the page is fine without it */
  }

  function paint(m){
    M = m; loadedAt = Date.now();
    $("m-demo").hidden = !demo;
    const lg = $("m-league"); lg.textContent = M.league.name; lg.href = demo ? "#" : "/league?id=" + M.league.id;
    $("m-week").textContent = "Week " + M.round + " of " + M.of + ", " + weekName(M.week.id);
    const st = $("m-state");
    st.className = M.status === "final" ? "pill" : M.week.state === "live" ? "live" : "pill";
    st.textContent = M.status === "final" ? "Final" : M.week.state === "live" ? "Live" : M.week.state === "next" ? "Starts " + dayNY(M.week.start) : M.waiting ? "Waiting on " + M.waiting + " pick" + (M.waiting > 1 ? "s" : "") : "Wrapping up";
    paintScore(); paintSlots(); paintStory(); paintSum(); paintMoment(); paintStamp(); logOpen();
    paintFun(); tapeFirst(); setTimeout(loadView, 0); setTimeout(hitPop, 450);
    const rv = M.rivalry || {a:0, b:0}, mine = M.me ? rv[M.me] : 0, theirs = M.me ? rv[M.me === "a" ? "b" : "a"] : 0;
    $("m-foot").textContent = M.me && M.b && (mine || theirs) ? "You are " + mine + "–" + theirs + " against " + who(R()) + " all time." : "";
    $("m-share").hidden = demo; $("m-demo-go").hidden = !demo;
    $("m-talk").hidden = !M.me || !M.b || demo || M.week.state === "over";
    if (M.me && document.activeElement !== $("m-say")){ $("m-say").value = sideOf(M.me).callout || ""; $("m-say-n").textContent = $("m-say").value.length + "/80"; }
    show("m-in");
    if (openPick && $("p-pick").open){ const s = sideOf(openPick.k); const again = s && s.slots.find(x => !x.empty && x.id === openPick.id); if (again) pick(again, openPick.k); }
  }

  function none(h){
    const list = $("m-none-leagues"); list.replaceChildren();
    if (h.leagues.length){
      const waitingToStart = h.leagues.some(l => l.status === "open");
      $("m-none-d").textContent = waitingToStart ? "Your league has not started yet. Your lineup is open, so you can add plays now. They count if the season starts this week." : "No matchup this week.";
      $("m-none-new").hidden = true; $("m-none-fill").className = "btn";
      h.leagues.forEach(l => { const li = el("li"), a = el("a", "glass", null); a.href = "/league?id=" + l.id; a.append(el("b", null, l.name), el("small", null, l.players + " player" + (l.players === 1 ? "" : "s") + (l.status === "open" ? ", waiting to start" : l.status === "done" ? ", season over" : ""))); li.append(a); list.append(li); });
    }
    show("m-none");
  }

  async function load(first){
    try {
      if (demo) return paint(window.EXILE_DEMO());
      if (!(await EX.token())) return show("m-out");
      let m;
      if (EX.q.get("id")) m = await call("league", {action:"matchup", id:Number(EX.q.get("id"))});
      else if (EX.q.get("league")) m = await call("league", {action:"matchup", league:EX.q.get("league"), week:EX.q.get("week") || undefined});
      else { const h = await call("league", {action:"home"}); if (!h.matchup) return none(h); m = h.matchup; }
      paint(m);
    } catch (e) {
      if (e.status === 401) return show("m-out");
      if (!first && M) return;                       /* a failed refresh keeps the last good view */
      $("m-oops-d").textContent = e.message; show("m-oops");
    }
  }

  $("m-login").href = "/account?in=1&next=" + encodeURIComponent(location.pathname + location.search);
  $("m-reload").addEventListener("click", () => { show("m-wait"); load(true); });
  $("sb-score").addEventListener("click", () => $("p-sum").showModal());
  $("p-pick").addEventListener("close", () => { openPick = null; });
  $("m-tape").addEventListener("click", openTape);
  ["p-tape", "p-pick", "p-sum"].forEach(id => $(id).addEventListener("close", () => setTimeout(hitPop, 250)));
  $("m-say").addEventListener("input", () => { $("m-say-n").textContent = $("m-say").value.length + "/80"; });
  $("m-say-go").addEventListener("click", async () => {
    try { await call("league", {action:"say", league:M.league.id, text:$("m-say").value}); EX.toast("Posted."); $("m-say").blur(); await load(); } catch (e) { EX.toast(e.message, true); }
  });
  $("m-share").addEventListener("click", () => {
    const sq = s => s.slots.map(x => x.empty ? "⬜" : x.status === "won" || (x.points !== null && x.points > 0 && x.status !== "locked") ? "🟩" : x.status === "lost" || (x.points !== null && x.points < 0 && x.status !== "locked") ? "🟥" : "🟦").join("");
    const l = sideOf(L()), r = sideOf(R());
    let text = M.league.name + ", week " + M.round + "\n" + first(L()) + " " + EX.week(l.points) + "  " + sq(l) + (r ? "\n" + first(R()) + " " + EX.week(r.points) + "  " + sq(r) : "");
    if (r && M.status === "final") text += "\nFinal. " + (M.winner ? first(M.winner === M.a.user.id ? "a" : "b") + " takes the week." : "A tie.");
    else if (r){
      const key = (M.keys || []).find(x => x.kind === "hit") || (M.keys || [])[0];
      if (key) text += "\n" + (key.kind === "hit" ? first(key.side) + " takes the lead if " + key.label + " hits." : first(key.side) + " loses the lead if " + key.label + " misses.");
    }
    EX.share({title:"Exile", text, url: location.origin + "/matchup?id=" + M.id});
  });
  $("mo-send").addEventListener("click", () => { if (moment) EX.share({title:"Exile", text: moment.text, url: location.origin + (demo ? "/matchup?demo=1" : "/matchup?id=" + M.id)}); });
  setInterval(paintStamp, 20000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && M && !demo) load(); });
  timer = setInterval(() => { if (!document.hidden && M && !demo && M.week.state === "live") load(); }, 45000);
  load(true);
})();
