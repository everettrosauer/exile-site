/* The matchup: you against one league mate for the week. Both lineups side by side, slot by slot,
   the score, what changed it, and what could still change it. The server works all of that out.
   This page shows it, and checks again while games are on. */
(function(){
  "use strict";
  const {$, el, call, pts, whenNY, dayNY, weekName, move, rec, ord, avatar, KIND, clock, clockShort} = EX;
  const VIEWS = ["m-wait", "m-oops", "m-out", "m-none", "m-in"], show = id => EX.show(VIEWS, id);
  const demo = EX.q.get("demo") === "1";
  let M = null, timer = null, last = null, openPick = null;
  let V = null, viewFor = null;          /* the league view, for the win streaks. It loads after the first paint and may never arrive. */

  const WORD = {won:"Hit", lost:"Miss", push:"Push", void:"Void", final:"Final"};
  const sideOf = k => (k === "a" ? M.a : M.b);
  /* A lineup the viewer may not see yet: the server sends the name, the record and a count of picks, and nothing else. */
  const veiled = s => !!(s && s.hidden);
  const open2 = k => { const s = sideOf(k); return s && !veiled(s) ? s : null; };          /* a lineup that is there and can be read */
  const num = v => (v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v));
  const hiddenLine = () => (M.week && M.week.deadline ? "Hidden until you lock in, or " + EX.deadline(M.week.deadline) : "Hidden until you lock in, or the lineup deadline");
  /* Sentences the server wrote are already in page points. A server from before the doubled scale sends no `display`:
     only then are the point numbers in its outlook line brought up to the page scale. */
  const look = t => {
    if (M.display) return String(t || "");
    const exact = n => { const k = (M.keys || []).find(x => Math.abs(Number(x.pts)).toFixed(1) === Number(n).toFixed(1)); return EX.gap(k ? k.pts : Number(n)); };      /* from the stored number when there is one, so nothing is rounded twice */
    return String(t || "").replace(/\b(by )(\d+(?:\.\d+)?)/g, (_, w, n) => w + (num(M.gap) !== null && Math.abs(M.gap).toFixed(1) === Number(n).toFixed(1) ? EX.gap(M.gap) : EX.gap(Number(n)))).replace(/\(([+−-])(\d+(?:\.\d+)?)\)/g, (_, sg, n) => "(" + sg + exact(n) + ")");
  };
  /* You are always on the left. Watching someone else's matchup, the first player is. */
  const L = () => (M.me === "b" ? "b" : "a"), R = () => (M.me === "b" ? "a" : "b");
  const who = k => (M.me === k ? "You" : sideOf(k) ? sideOf(k).user.name.split(" ")[0] : "");

  /* ---------- one pick, in words ---------- */
  /* One leg's state, in one word. `key` is the mark it gets on a tile: hit, miss, live or wait. */
  function legState(l, p){
    if (l.out) return {word: WORD[l.out], cls: l.out === "won" ? "is-won" : l.out === "lost" ? "is-lost" : "is-flat", key: l.out === "won" ? "hit" : l.out === "lost" ? "miss" : "wait"};
    if (p && p.status !== "locked") return {word:"Not needed", cls:"is-wait", key:"wait"};
    const v = l.live;
    if (v && v.state !== "pre"){
      if (v.sure && v.now === "won") return {word:"Hit", cls:"is-won", key:"hit"};
      if (v.sure && v.now === "lost") return {word:"Miss", cls:"is-lost", key:"miss"};
      return {word:"Live", cls:"is-live", key:"live"};
    }
    if (!l.auto) return {word:"Needs the slip", cls:"is-wait", key:"wait"};
    return {word: l.wait ? "Waiting" : "Not started", cls:"is-wait", key:"wait"};
  }
  const n1 = v => String(Math.round(Number(v) * 10) / 10);
  /* One leg, drawn with numbers: what it has now, what it needs, a bar between them, and its state.
     A team pick shows the score. `withGame` is false when every leg is on the same game and the game is named once above. */
  function legRow(l, p, withGame){
    const st = legState(l, p), li = el("li", "lg " + st.cls), top = el("div", "lg__top"), v = l.live && l.live.state !== "pre" ? l.live : null;
    top.append(el("b", "lg__name", EX.legText(l)), el("span", "lg__state" + (st.cls === "is-live" ? " live" : ""), st.word));
    li.append(top);
    const nums = EX.legNums(l), idle = st.word === "Not started" || st.word === "Waiting";
    if (nums && (nums.now !== null || idle)){
      const row = el("div", "lg__nums"), now = nums.now === null ? 0 : nums.now;
      row.append(el("b", "lg__now num", n1(now)), el("span", "lg__need num", "/ " + (nums.dir === "under" ? "under " : "") + n1(nums.need)), el("span", "lg__unit", nums.unit));
      const bar = el("span", "lg__bar" + (nums.dir === "under" ? " is-under" : "")), fill = el("i"); fill.style.width = (nums.now === null ? 0 : Math.max(nums.now > 0 ? 4 : 0, nums.fill)) + "%";
      bar.setAttribute("role", "img"); bar.setAttribute("aria-label", n1(now) + " of " + (nums.dir === "under" ? "under " : "") + n1(nums.need) + " " + nums.unit);
      bar.append(fill); li.append(row, bar);
    } else if (v && v.text){
      const row = el("div", "lg__nums"); row.append(el("b", "lg__now lg__now--score num", v.text)); li.append(row);
    }
    const sub = [];
    if (withGame){                                       /* legs on different games: each says its own game, score and clock */
      if (EX.legGame(l)) sub.push(EX.legGame(l));
      if (nums && v && v.text) sub.push(v.text);
      if (v && v.clock) sub.push(clock(v.clock));
      else if (!l.out && l.starts && !(p && p.status !== "locked")) sub.push((Date.parse(l.starts) <= nowMs() ? "Started " : "Starts ") + shortNY(l.starts));
    }
    if (l.wait && !l.out) sub.push(l.wait);
    if (sub.length){ const sm = el("small", "lg__sub"); sub.forEach(t => sm.append(el("span", null, t))); li.append(sm); }
    return li;
  }
  /* The server's sentences carry stored labels. A parlay's long label becomes its short name, and a leg's label its own words. */
  function short(t){
    let out = String(t || ""); const pairs = [];
    ["a", "b"].forEach(k => { const sd = open2(k); if (sd) sd.slots.forEach(x => { if (x.empty) return;
      const nm = EX.playName(x); if (x.label && nm !== x.label) pairs.push([x.label, nm]);
      (x.legs || []).forEach(l => { const lt = EX.legText(l); if (l.label && lt && lt !== l.label) pairs.push([l.label, lt]); }); }); });
    pairs.sort((x, y) => y[0].length - x[0].length).forEach(([from, to]) => { out = out.split(from).join(to); });
    return out;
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
  const markWords = p => { const c = {hit:0, live:0, miss:0, wait:0}; p.legs.forEach(l => c[legState(l, p).key]++); return [[c.hit, "hit"], [c.live, "live"], [c.miss, "missed"], [c.wait, "waiting"]].filter(x => x[0]).map(x => x[0] + " " + x[1]).join(", "); };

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
      const n = num(s.picks);
      const slots = el("small", "sb__open", veiled(s) ? (n ? n + " pick" + (n > 1 ? "s" : "") + " in" : "No picks yet") : s.open ? s.open + " open slot" + (s.open > 1 ? "s" : "") : M.week.state === "over" ? "" : s.closed || s.locked_in ? "Locked" : "Lineup full");      /* short: three digit scores need the middle of the row */
      const run = el("small", "sb__run"); run.dataset.side = k; run.hidden = true;      /* the win streak flame lands here once the league view is in */
      t.append(slots, run);
      node.append(avatar(s.user), t);
    };
    const says = $("sb-says"); says.replaceChildren();
    [L(), R()].forEach(k => { const s = sideOf(k); if (s && s.callout){ const q = el("p", "sb__say"); q.append(el("b", null, who(k) + ": "), el("q", null, s.callout)); says.append(q); } });
    whoBox($("sb-l-who"), l, L()); whoBox($("sb-r-who"), r, R(), true);
    const lp = l ? num(l.points) : 0, rp = r ? num(r.points) : 0, both = lp !== null && rp !== null;      /* null: that lineup is hidden */
    counting++;                                              /* a fresh score ends any count that is still running */
    const set = (id, v, key) => {
      const n = $(id), was = last && last[key]; n.classList.toggle("is-veil", v === null);
      n.textContent = v === null ? "Hidden" : EX.week(v);
      if (v !== null && was !== undefined && was !== null && was !== v){ n.classList.remove("bump"); void n.offsetWidth; n.classList.add("bump"); }
    };
    set("sb-l-pts", lp, "lp"); set("sb-r-pts", rp, "rp");
    const winOn = paintWin();
    $("sb-score").classList.toggle("is-solo", !r); $("sb-bar").parentElement.hidden = !r || !both || winOn;      /* one bar at a time: the win chance bar replaces the score bar */
    $("sb-l-pts").classList.toggle("is-lead", both && lp > rp); $("sb-r-pts").classList.toggle("is-lead", both && rp > lp);
    if (both){ const span = Math.max(6, Math.abs(lp) + Math.abs(rp)), share = Math.max(8, Math.min(92, 50 + (lp - rp) / span * 42)); $("sb-bar").style.width = share + "%"; }
    const mine = M.me ? M.outlook[M.me] : M.outlook.a, theirs = M.me ? M.outlook[M.me === "a" ? "b" : "a"] : M.outlook.b;
    const hid = !!M.hidden || veiled(l) || veiled(r);         /* while a lineup is hidden its line sits on the hidden card, once */
    const mineT = hid ? "" : short(look(tidy(mine))), theirsT = hid || !r ? "" : short(look(tidy(theirs)));
    $("sb-look").textContent = mineT ? (M.me ? "" : who("a") + ": ") + mineT : ""; $("sb-look").hidden = !mineT;
    $("sb-look2").textContent = theirsT ? who(R()) + ": " + theirsT : ""; $("sb-look2").hidden = !theirsT;
    paintNext();
    const leader = !both ? "" : lp > rp ? "l" : rp > lp ? "r" : "";
    if (last && last.leader && leader && last.leader !== leader) EX.toast("Lead change. " + (leader === "l" ? who(L()) : who(R())) + (leader === "l" && M.me ? " are" : " is") + " in front.");
    last = {lp, rp, leader};
    const meSide = M.me ? sideOf(M.me) : null;
    $("m-add").hidden = !(meSide && meSide.open > 0 && !meSide.closed) || demo;
    paintLock();
  }

  /* ---------- head to head win chance ----------
     Everything here comes from the server's `win` block. The page works nothing out: it draws the split and prints the lines.
     Shown only when the server says so (both lineups closed). The notes sit behind a small button. */
  const pctWord = (c, final) => { const p = Math.round(c * 100); return final ? p + "%" : c > 0.99 ? "99%+" : c < 0.01 ? "under 1%" : Math.max(1, Math.min(99, p)) + "%"; };
  function paintWin(){
    const box = $("m-win"), w = M.win;
    const ok = !!(w && w.show && w.a && w.b && num(w.a.chance) !== null && num(w.b.chance) !== null && sideOf("b"));
    box.hidden = !ok; if (!ok) return false;
    const lk = L(), rk = R(), lc = num(w[lk].chance), rc = num(w[rk].chance), tie = num(w.tie) || 0, lines = w.lines || {};
    $("wc-line").textContent = lines.win || (who(lk) === "You" ? "Win chance " : who(lk) + ": win chance ") + pctWord(lc, w.final);
    const lseg = $("wc-l"), rseg = $("wc-r"), tseg = $("wc-t"), sum = lc + rc + tie || 1;
    /* the split is true to the numbers, but each side keeps room for its own percent */
    const tw = tie >= 0.005 ? Math.max(10, Math.min(64, tie / sum * 100)) : 0, room = 100 - tw;
    const lw = Math.max(18, Math.min(room - 18, lc / (lc + rc || 1) * room));
    lseg.style.flexBasis = lw + "%"; lseg.textContent = pctWord(lc, w.final);
    rseg.textContent = pctWord(rc, w.final);
    tseg.hidden = !tw; tseg.style.flexBasis = tw + "%"; tseg.textContent = tw ? "Tie" : "";
    box.classList.toggle("is-final", !!w.final); box.classList.toggle("is-behind", rc > lc);
    $("wc-ln").textContent = who(lk); $("wc-rn").textContent = who(rk);
    $("wc-bar").setAttribute("aria-label", who(lk) + " " + pctWord(lc, w.final) + ", " + who(rk) + " " + pctWord(rc, w.final) + (lines.tie ? ", " + lines.tie : ""));
    const proj = $("wc-proj"); proj.replaceChildren();
    [w[lk].proj_text, w[rk].proj_text, lines.tie].filter(Boolean).forEach(t => proj.append(el("span", null, t)));
    proj.hidden = !proj.children.length;
    $("wc-how").hidden = !((lines.notes || []).length || w.basis);
    return true;
  }
  function winNotes(){
    const w = M.win || {}, lines = w.lines || {}, out = [];
    out.push("Each side's chance to win this week, worked out from the picks that are locked and how their games are going right now.");
    if ((lines.notes || []).length){ const ul = el("ul", "ticks"); lines.notes.forEach(t => ul.append(el("li", null, t))); out.push(ul); }
    if (w.as_of) out.push("Worked out " + ago(w.as_of) + ".");
    return out;
  }

  /* ---------- lock in my lineup, and the deadline in plain words ---------- */
  function paintLock(){
    const row = $("m-lock"), btn = $("m-lockin"), d = $("m-deadline"), wk = M.week || {};
    const can = !!M.can_lock_in && !!M.me && !demo, before = wk.deadline && Date.parse(wk.deadline) > nowMs();
    btn.hidden = !can;
    d.textContent = M.locked_in && wk.state !== "over" ? "You locked in your lineup." : before && wk.state !== "over" ? "Lineups lock " + EX.deadline(wk.deadline) + "." : "";
    row.hidden = !can && !d.textContent;
  }

  /* What to come back for: the next game either lineup has a pick on. */
  function paintNext(){
    const n = $("sb-next"), now = nowMs(), games = new Map(), on = new Map();
    ["a", "b"].forEach(k => { const sd = open2(k); if (sd) sd.slots.forEach(x => { if (x.empty || x.status !== "locked") return; x.legs.forEach(l => {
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
      const shut = !!(sideOf(k) && sideOf(k).closed), isOpen = !!s.open && !shut;      /* a closed lineup: nothing can go in this slot any more */
      const mine = M.me === k && isOpen && !demo;
      const t = el(mine ? "a" : "div", "tile tile--empty" + (isOpen ? " is-open" : shut ? " is-shut" : ""));
      if (mine) t.href = "/play";
      t.append(el("b", null, isOpen ? "Open" : shut ? "Closed" : "Empty"));
      if (mine) t.append(el("small", null, "Tap to fill"));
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
    const multi = s.legs.length > 1, name = el("span", "tile__label", EX.playName(s));       /* a parlay is "4 leg parlay": its legs are the marks below */
    t.append(top, name);
    const one = s.legs.length === 1 ? s.legs[0] : null, lv = one && !one.out && one.live && one.live.state !== "pre" ? one.live : null;
    const waiting = s.status === "locked" && s.starts_at && Date.parse(s.starts_at) > nowMs();
    const onNow = !lv && multi && s.status === "locked" ? s.legs.filter(l => !l.out && l.live && l.live.state === "in") : [];
    const sub = [];
    if (lv){                                             /* one pick, game on: the number, the score, the clock */
      const nums = EX.legNums(one);
      if (nums && nums.now !== null) sub.push(n1(nums.now) + " / " + (nums.dir === "under" ? "under " : "") + n1(nums.need));
      if (lv.text) sub.push(lv.text); if (lv.clock) sub.push(clockShort(lv.clock));
    } else if (onNow.length){                            /* several picks, one of them on right now: its score comes first */
      const g = onNow[0].live, more = new Set(onNow.map(l => EX.legGame(l) || l.label)).size - 1;
      if (g.text) sub.push(g.text); if (g.clock) sub.push(clockShort(g.clock));
      if (more > 0) sub.push(more + " more live");
      const lc = legCount(s); if (lc) sub.push(lc);
    } else {
      if (!multi) sub.push(KIND[s.kind] || "Play");
      const lc = legCount(s); if (lc && !waiting) sub.push(lc);
      if (HOLD.has(s.kind) && s.move_pct !== null) sub.push(move(s.move_pct));
      if (waiting) sub.push("starts " + shortNY(s.starts_at));
    }
    const subEl = el("small", "tile__sub" + (lv || onNow.length ? " is-live" : ""));
    sub.forEach((x, i) => { subEl.append(el("span", x.length < 16 ? "nw" : null, x + (i < sub.length - 1 ? "," : ""))); if (i < sub.length - 1) subEl.append(" "); });
    if (sub.length) t.append(subEl);
    if (multi){
      /* one small mark for each leg: hit, miss, live or waiting */
      const dots = el("span", "tile__legs"); dots.setAttribute("role", "img"); dots.setAttribute("aria-label", markWords(s));
      s.legs.forEach(l => dots.append(el("i", "is-" + legState(l, s).key)));
      t.append(dots);
      /* wide screens have room to list the picks right on the card */
      const more = el("span", "tile__list");
      s.legs.slice(0, 6).forEach(l => { const st = legState(l, s), row = el("span", st.cls), nums = EX.legNums(l); row.append(el("span", null, EX.legText(l)), el("em", null, st.word === "Live" && nums && nums.now !== null ? "Live, " + n1(nums.now) : st.word)); more.append(row); });
      t.append(more);
    }
    if (key){ const lead = key.kind === "hit" ? k : other(k); t.append(el("small", "tile__key", (key.kind === "hit" ? "Hits, " : "Misses, ") + (M.me === lead ? "you lead" : first(lead) + " leads"))); }
    if (!s.counts) t.append(el("small", "tile__key", "Does not count in this league"));
    t.addEventListener("click", () => pick(s, k));
    return t;
  }
  /* A hidden lineup: who it is, their record, how many picks are in, and when it opens. Never a blank board. */
  function veilCard(s, k){
    const c = el("div", "veil glass"), t = el("div", "veil__t"), n = num(s.picks) || 0;
    c.dataset.side = k;
    t.append(el("b", "veil__name", s.user.name), el("small", "veil__rec", rec(s.record) + (s.record && s.record.rank ? ", " + ord(s.record.rank) : "")));
    const facts = el("div", "veil__facts");
    facts.append(el("span", "pill veil__picks", n ? n + " pick" + (n > 1 ? "s" : "") + " locked" : "No picks yet"));
    if (s.locked_in) facts.append(el("span", "pill", "Locked in"));
    c.append(avatar(s.user), t, facts, el("p", "veil__line", hiddenLine() + "."));
    return c;
  }
  function paintSlots(){
    const list = $("m-slots"); list.replaceChildren();
    const l = sideOf(L()), r = sideOf(R()), lv = veiled(l), rv = veiled(r);
    const veils = $("m-veil"); veils.replaceChildren();
    [[l, L()], [r, R()]].forEach(([s, k]) => { if (veiled(s)) veils.append(veilCard(s, k)); });
    veils.hidden = !veils.children.length;
    $("col-l").textContent = lv ? "" : who(L()); $("col-r").textContent = r && !rv ? who(R()) : "";
    document.querySelector(".mu__names").hidden = lv && (rv || !r);
    list.hidden = lv && (rv || !r);                /* every lineup here is hidden: the cards above say so */
    if (list.hidden) return;
    const one = !r || lv || rv, left = lv ? null : l, right = lv ? r : rv ? null : r;      /* one readable lineup: full width */
    list.classList.toggle("is-solo", one);
    M.lineup.forEach((spot, i) => {
      const li = el("li", "row"), a = left || right, ka = left ? L() : R();
      const slot = (sd, idx) => (sd.slots && sd.slots[idx]) || {slot: idx + 1, spot, empty: true, open: false};
      li.append(a ? tile(slot(a, i), ka) : el("div", "tile tile--empty"), el("span", "row__spot", spot));
      if (!one) li.append(tile(slot(right, i), R()));
      list.append(li);
    });
  }

  /* ---------- one pick, opened up ---------- */
  function pick(s, k){
    const b = $("p-pick-body"), keepOpen = !!(openPick && openPick.id === s.id && openPick.k === k && b.querySelector(".pk__more[open]"));      /* a refresh redraws an open popup: what was opened stays open */
    openPick = {id: s.id, k};
    b.replaceChildren();
    const owner = who(k), c = chip(s), legs = s.legs || [], multi = legs.length > 1, x = s.captain ? 2 : 1, pr = s.proof || {}, graded = s.status !== "locked";
    const h = el("h2", null, EX.playName(s)); h.id = "p-pick-t";
    b.append(el("p", "cap pk__kick", owner + (owner === "You" ? "r " : "'s ") + s.spot + " slot" + (s.captain ? ". Captain, counts double" : "")), h);
    const head = el("div", "pk__head");
    const pill = el("span", c.cls === "is-livepill" ? "pill live" : ("pill " + c.cls).trim(), c.word);
    head.append(pill, el("span", "cap", [KIND[s.kind] || "Play", s.platform].filter(Boolean).join(", ")));
    b.append(head);

    /* two big numbers: the points, and the chance to hit. Once it is graded the result stands where the chance was. */
    const box = el("div", "pk__score"), cell = (label, big, cls, small) => { const d = el("div", "pk__cell"); d.append(el("small", "pk__lab", label), el("b", ("pk__big num " + (cls || "")).trim(), big)); if (small) d.append(el("small", "pk__note", small)); box.append(d); return d; };
    if (s.points !== null) cell("Points", pts(s.points), s.points > 0 ? "pos" : s.points < 0 ? "neg" : "", HOLD.has(s.kind) && !graded ? "So far" : "").classList.add("pk__cell--pts");
    else if (s.hit !== null) cell("Points", pts(s.hit) + " or " + pts(s.miss), "", "").classList.add("pk__cell--pts");
    else {
      const begun = s.starts_at && Date.parse(s.starts_at) <= nowMs();
      cell("Points", s.kind === "option" ? "Waiting for the bell" : begun ? "Getting the first price" : "Not counting yet", "pk__big--word", (s.kind === "option" ? "Chance set " : begun ? "Counting since " : "Starts ") + whenNY(s.starts_at)).classList.add("pk__cell--pts");
    }
    const ch = EX.chanceOf(s);
    if (HOLD.has(s.kind)){ if (s.move_pct !== null) cell("Moved", move(s.move_pct), "", Math.abs(s.move_pct / (s.scale || 1)) > 10 ? "Capped at " + EX.capPts(x) : ""); }
    else if (graded) cell("Result", WORD[s.status] || "Final", s.status === "won" ? "pos" : s.status === "lost" ? "neg" : "").classList.add("pk__cell--res");
    else if (ch) cell("Chance to hit", EX.pct0(ch.p), "", ch.basis === "live" ? "Live" : "Set at lock").classList.add("pk__cell--chance");
    b.append(box);
    if (HOLD.has(s.kind) && EX.rate(s)) b.append(el("p", "pk__rate", EX.rate(s)));

    if (legs.length){
      b.append(el("h3", null, multi ? "Every pick in it" : "The pick"));
      /* every leg on one game: the game is named once, not on each leg */
      const games = legs.map(l => EX.legGame(l)), same = multi && !!games[0] && games.every(g => g === games[0]);
      if (same){                                           /* the game, its score and its clock, once for all of them */
        const g = el("p", "pk__game"), on = legs.map(l => l.live).find(v => v && v.state !== "pre" && (v.text || v.clock)), t0 = legs[0].starts;
        g.append(el("b", null, games[0]));
        if (on) g.append(el("span", null, [String(on.text || "").replace(/^.* in that part\. /, ""), on.clock ? clock(on.clock) : ""].filter(Boolean).join(". ") + "."));
        else if (t0 && !graded) g.append(el("span", null, (Date.parse(t0) <= nowMs() ? "Started " : "Starts ") + shortNY(t0) + "."));
        b.append(g);
      }
      const ul = el("ul", "pk__legs");
      legs.forEach(l => ul.append(legRow(l, s, !same)));
      b.append(ul);
    } else if (s.kind === "option"){
      b.append(el("p", null, "Hits if " + s.ticker + " closes " + (s.side === "put" ? "below " : "above ") + s.strike + " on " + dayNY(s.ends_at) + "."));
    } else if (s.ends_at){
      b.append(el("p", "pk__when", "Counts from " + whenNY(s.starts_at) + " to " + whenNY(s.ends_at) + "."));
    }
    if (s.tags.length){ const w = el("div", "pk__tags"); s.tags.forEach(t => w.append(el("span", "pill", t))); b.append(w); }

    /* what Exile checked: one tap away */
    const more = el("details", "pk__more"), sm = el("summary", "hint", "What Exile checked"); more.append(sm);
    const proof = el("ul", "pk__proof");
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
    else if (pr.result === "no_slip") step(false, "Result", "No final slip came in within 72 hours of the game, so it counts as a miss. A late slip can still settle it for a few days.");
    else step(null, "Result", YESNO.has(s.kind) && (s.legs.some(l => !l.auto) || !s.legs.length) ? "Exile cannot grade all of this. It needs the player's settled slip, or a ruling." : "Exile grades this itself when it ends.");
    more.append(proof, el("p", "cap", "A matching price shows the terms were real at that moment. It does not prove a bet was placed."));
    more.open = keepOpen;
    b.append(more);

    if (!demo){
      if (M.boss && s.can_rule){
        b.append(el("h3", null, "Commissioner"), el("p", null, (pr.result === "no_slip" ? "No final slip came in, so this counts as a miss for now." : "No public feed can grade this pick.") + " Check the player's settled slip, then rule on it. The ruling shows for the whole league."));
        const acts = el("div", "actions");
        [["won", "Rule it a hit"], ["lost", "Rule it a miss"], ["void", "Void it"]].forEach(([res, label]) => {
          const bt = el("button", "btn btn--ghost btn--small", label); bt.type = "button";
          bt.addEventListener("click", async () => { try { await call("league", {action:"settle", league:M.league.id, play:s.id, result:res}); EX.toast("Ruled."); await load(); } catch (err) { EX.toast(err.message, true); } });
          acts.append(bt);
        });
        b.append(acts);
      }
      if (M.me === k && s.status === "lost" && pr.result === "no_slip"){ const a = el("a", "btn btn--small", "Settle it with your final slip"); a.href = "/play"; b.append(el("div", "actions")); b.lastChild.append(a); }
      if (M.me === k && s.status === "locked"){ const ns = needsSlip(s), a = el("a", ns ? "btn btn--small" : "btn btn--ghost btn--small", ns ? "Settle it with your final slip" : "Open in your lineup"); a.href = "/play"; b.append(el("div", "actions")); b.lastChild.append(a); }
    }
    const d = $("p-pick"); if (!d.open) d.showModal();
  }

  function paintSum(){
    const b = $("p-sum-body"); b.replaceChildren();
    [L(), R()].forEach(k => {
      const s = sideOf(k); if (!s) return;
      if (veiled(s)){ b.append(el("h3", null, who(k) + ": hidden"), el("p", null, hiddenLine() + ".")); return; }
      b.append(el("h3", null, who(k) + ": " + EX.week(s.points)));
      const ul = el("ul", "rows");
      { const li = el("li"); li.append(el("span", null, "Every week starts at"), el("span", "num", EX.score(EX.DISPLAY.base))); ul.append(li); }
      s.slots.filter(x => !x.empty && x.counts).forEach(x => { const li = el("li"); li.append(el("span", null, EX.playName(x)), el("span", "num", x.points === null ? "Not scored yet" : pts(x.points))); ul.append(li); });
      if (ul.children.length < 2){ const li = el("li"); li.append(el("span", null, "Nothing on the board yet"), el("span", null, "0.0")); ul.append(li); }
      b.append(ul);
    });
    const half = EX.capPts() / 2;
    $("p-sum-d").textContent = "A score under " + EX.DISPLAY.base + " is normal: a miss loses a little, and a long shot that hits wins a lot. A coin flip pick is +" + half + " or −" + half + ". One slot can win or lose " + EX.capPts() + " at most, and the Captain counts double. Amounts never matter: Exile shows none.";
  }

  function paintStory(){
    const list = $("m-story"); list.replaceChildren();
    const singles = new Set(); ["a", "b"].forEach(k => { const sd = open2(k); if (sd) sd.slots.forEach(x => { if (!x.empty && x.legs.length === 1) singles.add(k + "|" + x.label); }); });
    const pa = Number(M.a && M.a.points) || 0, pb = Number(M.b && M.b.points) || 0, nowLead = M.hidden ? null : pa > pb ? "a" : pb > pa ? "b" : null;
    let flips = 0;                                            /* the list is newest first: only the newest lead change is still true */
    (M.story || []).forEach(e => {
      if (e.kind === "leg"){ const at = e.text.lastIndexOf("Part of "); if (at > -1 && singles.has(e.side + "|" + e.text.slice(at + 8))) return; }
      const li = el("li", (e.flip ? "is-flip " : "") + (e.out === "won" ? "is-won" : e.out === "lost" ? "is-lost" : ""));
      const tm = el("small", null, ago(e.at)); tm.title = whenNY(e.at);
      const t = el("div"); t.append(el("b", null, who(e.side)), tm, el("span", null, short(e.text)));
      li.append(t);
      const r = el("div", "mu__story-r");
      if (e.pts !== null) r.append(el("b", "num " + (e.pts > 0 ? "pos" : e.pts < 0 ? "neg" : ""), pts(e.pts)));
      if (e.flip && !M.hidden){ const lead = e.lead || (e.pts === null ? null : e.pts >= 0 ? e.side : other(e.side)); const was = flips++ > 0 || (!!lead && lead !== nowLead); r.append(el("span", "pill", !lead ? "Lead change" : M.me === lead ? (was ? "You led" : "You lead") : first(lead) + (was ? " led" : " leads"))); }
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
    if (!l || !r || veiled(l) || veiled(r) || M.hidden){ box.hidden = true; return; }        /* no word on who leads while a lineup is hidden */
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
      const label = short(e.text.replace(/:\s*(Hit|Miss|Missed|Won|Lost)\b.*$/i, ""));
      const mineE = M.me === e.side, did = e.out === "won" ? " hit" : " missed";
      const whose = e.kind === "leg" ? "A leg of " + (mineE ? "your" : first(e.side) + "'s") + " parlay" + did : (mineE ? "Your pick" : first(e.side) + "'s pick") + did;
      const madeLead = e.flip ? (e.lead || (e.pts === null ? null : e.pts >= 0 ? e.side : other(e.side))) : null;
      if (madeLead && madeLead === lead){
        kick = "Lead change";
        line = (M.me === lead ? "You lead " + first(other(lead)) : first(lead) + " leads " + (M.me ? "you" : first(other(lead)))) + " by " + EX.gap(lp - rp) + ".";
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
    if (!M || demo || M.status === "final" || M.week.state !== "live"){ n.hidden = true; n.textContent = ""; return; }
    const m = Math.floor((Date.now() - loadedAt) / 60000);
    n.textContent = "Checked " + (m < 1 ? "just now" : m + " min ago"); n.hidden = false;      /* what the refresh does sits behind this button */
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

  /* ---------- hit pop: the first look at one of your own picks that hit ----------
     Once per pick, remembered on this device. Only for the viewer's own picks, only for a hit, only on this page.
     The tile flips to green, the week score counts up from where it was, and one small burst plays for a second.
     With reduced motion there is no flip, count or burst: the tile is green and the score is right. */
  const hitIds = new Set(); let popping = false, counting = 0;
  const popKey = s => (demo ? "sample" : s.id);
  function hitsDue(){
    if (!M.me || !(Date.parse(M.week.end) + 7 * 864e5 > nowMs())) return [];          /* not for weeks long gone */
    const list = (sideOf(M.me).slots || []).filter(s => !s.empty && s.status === "won" && s.counts && s.points > 0 && !EX.seen("pop", popKey(s), demo));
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
    EX.toast(list.length === 1 ? "Hit. " + EX.playName(list[0]) + ", " + pts(gain) + "." : list.length + " picks hit. " + pts(gain) + ".");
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
  function paintFun(){ if (!M) return; paintStreak(); }
  function loadView(){
    const key = M.league.id + "|" + M.id + "|" + M.status;
    if (viewFor === key) return; viewFor = key;
    if (demo){ V = M.view || null; paintFun(); return; }
    call("league", {action:"league", id: M.league.id}).then(v => { if (v && v.weeks){ V = v; paintFun(); } }).catch(() => {});      /* not in this league, or offline: the page is fine without it */
  }

  function paint(m){
    EX.display(m.display);                                    /* the page scale, from the server when it says */
    M = m; loadedAt = Date.now();
    $("m-demo").hidden = !demo;
    const lg = $("m-league"); lg.textContent = M.league.name; lg.href = demo ? "#" : "/league?id=" + M.league.id;
    $("m-week").textContent = "Week " + M.round + " of " + M.of + ", " + weekName(M.week.id);
    const st = $("m-state");
    st.className = M.status === "final" ? "pill" : M.week.state === "live" ? "live" : "pill";
    st.textContent = M.status === "final" ? "Final" : M.week.state === "live" ? "Live" : M.week.state === "next" ? "Starts " + dayNY(M.week.start) : M.waiting ? "Waiting on " + M.waiting + " pick" + (M.waiting > 1 ? "s" : "") : "Wrapping up";
    paintScore(); paintSlots(); paintStory(); paintSum(); paintMoment(); paintStamp(); logOpen();
    paintFun(); setTimeout(loadView, 0); setTimeout(hitPop, 450);
    const rv = M.rivalry || {a:0, b:0}, mine = M.me ? rv[M.me] : 0, theirs = M.me ? rv[M.me === "a" ? "b" : "a"] : 0;
    $("m-foot").textContent = M.me && M.b && (mine || theirs) ? "You are " + mine + "–" + theirs + " against " + who(R()) + " all time." : "";
    $("m-demo-go").hidden = !demo;
    $("m-talk").hidden = !M.me || !M.b || demo || M.week.state === "over";
    $("m-share").hidden = demo || !!M.hidden;                 /* nothing to share while a score is hidden */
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
  ["p-pick", "p-sum"].forEach(id => $(id).addEventListener("close", () => setTimeout(hitPop, 250)));
  $("m-say").addEventListener("input", () => { $("m-say-n").textContent = $("m-say").value.length + "/80"; });
  $("m-say-go").addEventListener("click", async () => {
    try { await call("league", {action:"say", league:M.league.id, text:$("m-say").value}); EX.toast("Sent."); $("m-say").blur(); await load(); } catch (e) { EX.toast(e.message, true); }
  });
  $("m-share").addEventListener("click", () => {
    /* a short count of each lineup in words: no symbols */
    const sq = s => { const c = {hit:0, miss:0, live:0}; s.slots.forEach(x => { if (x.empty) return; if (x.status === "won" || (x.points !== null && x.points > 0 && x.status !== "locked")) c.hit++; else if (x.status === "lost" || (x.points !== null && x.points < 0 && x.status !== "locked")) c.miss++; else c.live++; });
      const bits = [[c.hit, "hit"], [c.miss, "missed"], [c.live, "still on"]].filter(z => z[0]).map(z => z[0] + " " + z[1]); return bits.length ? "(" + bits.join(", ") + ")" : "(no picks)"; };
    const l = sideOf(L()), r = sideOf(R());
    if (veiled(l) || veiled(r)) return;
    let text = M.league.name + ", week " + M.round + "\n" + first(L()) + " " + EX.week(l.points) + " " + sq(l) + (r ? "\n" + first(R()) + " " + EX.week(r.points) + " " + sq(r) : "");
    if (r && M.status === "final") text += "\nFinal. " + (M.winner ? first(M.winner === M.a.user.id ? "a" : "b") + " takes the week." : "A tie.");
    else if (r){
      const key = (M.keys || []).find(x => x.kind === "hit") || (M.keys || [])[0];
      if (key) text += "\n" + (key.kind === "hit" ? first(key.side) + " takes the lead if " + short(key.label) + " hits." : first(key.side) + " loses the lead if " + short(key.label) + " misses.");
    }
    EX.share({title:"Exile", text, url: location.origin + "/matchup?id=" + M.id});
  });
  $("m-lockin").addEventListener("click", () => EX.lockIn(M && M.week && M.week.deadline, () => load()));
  $("wc-how").addEventListener("click", () => EX.popup("How this is worked out", winNotes()));
  $("m-stamp").addEventListener("click", () => EX.popup("Live scores", ["Scores refresh every 2 minutes while games are on.", "This page checks again by itself while it is open, and every time you come back to it."]));
  $("m-say-how").addEventListener("click", () => EX.popup("Messages", ["Your message shows on the scoreboard for this week, for everyone in the league.", "Keep it about the picks, not the person. 80 letters at most."]));
  $("mo-send").addEventListener("click", () => { if (moment) EX.share({title:"Exile", text: moment.text, url: location.origin + (demo ? "/matchup?demo=1" : "/matchup?id=" + M.id)}); });
  setInterval(paintStamp, 20000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && M && !demo) load(); });
  timer = setInterval(() => { if (!document.hidden && M && !demo && M.week.state === "live") load(); }, 45000);
  load(true);
})();
