/* Leagues: the list of yours, starting one, and one league's page: this week's leaderboard, the standings, the games,
   the special event, the invite link while friends can still join, and the commissioner's controls.
   Rule book 3: sports only, up to three picks a week, every pick scores 0 to 100, so a week is out of 300 (500 with a special event: two bets).
   Par: in a week where the server sends V.par, a slot a player skips scores that much, so nobody has to fill all three. */
(function(){
  "use strict";
  const {$, el, call, weekName, rec, ord, avatar} = EX;
  const VIEWS = ["l-wait", "l-oops", "l-out", "l-list", "l-in"], show = id => EX.show(VIEWS, id);
  /* points as printed: one decimal at most, never a plus sign */
  const P = v => { const n = Math.round((Number(v) || 0) * 10) / 10; return (n < 0 ? "−" : "") + Math.abs(n).toFixed(1).replace(/\.0$/, ""); };
  const pct = p => Math.round((Number(p) || 0) * 100) + "%";
  const SIZES = [2, 4, 6, 8, 10, 12, 16, 20, 24, 30, 40];
  /* a season's length: a number of weeks, or through the Super Bowl (the server then counts the weeks itself) */
  const lenOf = v => v === "superbowl" ? "superbowl" : Number(v);
  const seasonSays = L => L.through === "superbowl" ? "Runs through the Super Bowl" : L.season_weeks + " week season";
  let V = null, home = null, id = EX.q.get("id"), justStarted = false, timer = null, ticker = null, sig = "", dirty = false;
  const seenPts = new Map();                                 /* each player's week score at the last paint, to pulse the row that moved */
  const say = (node, text, bad) => { node.textContent = text || ""; node.classList.toggle("is-error", !!bad); };
  const name = uid => { const m = V.members.find(x => x.id === uid); return m ? (uid === V.me.id ? "You" : m.name) : "Week off"; };
  const link = () => location.origin + "/join?code=" + V.league.code;
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  /* a select of league sizes: the usual steps, the value it has now, and never fewer than are already in */
  function sizes(sel, value, least){
    sel.replaceChildren();
    [...new Set([...SIZES, value])].filter(n => n >= least).sort((a, b) => a - b).forEach(n => { const o = el("option", null, n + " players"); o.value = String(n); sel.append(o); });
    sel.value = String(value);
  }
  /* the streak chip counts weeks in a row with a pick on the board. Showing up, never winning or losing. */
  const flame = n => { const c = EX.flame(n), t = n + " weeks in a row with a pick"; c.title = t; c.setAttribute("aria-label", t); return c; };
  /* time left, short: 2d 4h, 4h 12m, 9m */
  const left = iso => { const ms = Date.parse(iso) - Date.now(); if (!(ms > 0)) return ""; const m = Math.ceil(ms / 60000), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60; return d ? d + "d " + h + "h" : h ? h + "h " + mm + "m" : mm + "m"; };
  const lockSvg = () => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("viewBox", "0 0 16 16"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "lg__lock"); p.setAttribute("d", "M4.2 7.2h7.6v6H4.2zM5.8 7.2V5.4a2.2 2.2 0 0 1 4.4 0v1.8"); s.append(p); return s; };

  /* ---------- the list ---------- */
  function paintList(){
    const list = $("l-mine"); list.replaceChildren();
    home.leagues.forEach(l => {
      const li = el("li"), a = el("a", "glass"); a.href = "/league?id=" + l.id;
      const t = el("span"); t.append(el("b", null, l.name), el("small", null, plural(l.players, "player") + (l.status === "open" ? ". Not started" : l.status === "done" ? ". Season over" : l.record ? ". You are " + rec(l.record) + ", " + ord(l.record.rank) : "")));
      a.append(t, el("span", l.status === "live" ? "live" : "pill", l.status === "open" ? "Not started" : l.status === "done" ? "Done" : "Live"));
      li.append(a); list.append(li);
    });
    $("l-list-d").textContent = home.leagues.length ? "Tap a league for the leaderboard, the standings and this week's games." : "A league is you and your friends. One matchup a week. Start one, then send the link to the group chat.";
    $("f-you").hidden = !!home.me.handle;
    if (EX.q.get("new") === "1" || !home.leagues.length) openForm();
    show("l-list");
  }
  function openForm(){ $("l-new").hidden = false; $("l-list-acts").hidden = true; ($("f-you").hidden ? $("in-name") : $("in-you")).focus({preventScroll:true}); }
  sizes($("in-max"), 30, 2);
  $("l-new-open").addEventListener("click", openForm);
  $("l-new-x").addEventListener("click", () => { $("l-new").hidden = true; $("l-list-acts").hidden = false; });
  $("l-new").addEventListener("submit", async e => {
    e.preventDefault();
    const st = $("l-new-status"), btn = $("l-new-go");
    if (!$("f-you").hidden && $("in-you").value.trim().length < 2){ say(st, "Add your name first.", true); $("in-you").focus(); return; }
    if ($("in-name").value.trim().length < 2){ say(st, "Give the league a name.", true); $("in-name").focus(); return; }
    try {
      btn.disabled = true; say(st, "Creating…");
      if (!$("f-you").hidden) await call("league", {action:"name", name:$("in-you").value});
      const out = await call("league", {action:"create", name:$("in-name").value, weeks:lenOf($("in-weeks").value), max_players:Number($("in-max").value)});
      history.replaceState(null, "", "/league?id=" + out.league.id); id = out.league.id; say(st, ""); paint(out);
    } catch (err) { say(st, err.message, true); }
    btn.disabled = false;
  });

  /* ---------- one league ---------- */
  /* a matchup's link carries the league and the week too: a late join remakes the schedule, and the old number is gone */
  const gameUrl = (g, week) => "/matchup?id=" + g.id + "&league=" + V.league.id + "&week=" + week.week;
  function game(g, week){
    const li = el("li"), a = el(g.b ? "a" : "div", "glass lg__game" + ((g.a === V.me.id || g.b === V.me.id) ? " is-mine" : ""));
    if (g.b) a.href = gameUrl(g, week);
    const who = (uid, win, right) => el("span", "lg__n" + (right ? " lg__n--r" : "") + (win ? " is-win" : ""), name(uid));
    const known = v => v !== null && v !== undefined;
    const mid = el("span", "lg__pts num"), scored = g.b && known(g.a_points) && known(g.b_points);
    if (scored) mid.append(el("b", g.a_points > g.b_points ? "is-up" : "", P(g.a_points)), el("i"), el("b", g.b_points > g.a_points ? "is-up" : "", P(g.b_points)));
    else if (g.b && g.hidden){                               /* scores the viewer may not see yet: their own shows, the rest say so */
      const side = v => (known(v) ? el("b", "", P(v)) : el("small", "lg__veil", "Hidden"));
      mid.classList.add("is-veil"); mid.append(side(g.a_points), el("i"), side(g.b_points));
    }
    else mid.append(el("small", null, g.b ? "vs" : ""));
    a.append(who(g.a, g.winner === g.a || (!g.winner && scored && g.a_points > g.b_points)), mid, who(g.b, g.b && (g.winner === g.b || (!g.winner && scored && g.b_points > g.a_points)), true));
    const tag = g.status === "final" ? "Final" : week.state === "live" ? "Live" : week.state === "past" ? (g.waiting ? "Waiting on " + plural(g.waiting, "pick") : "Wrapping up") : "";
    if (tag) a.append(el("span", (tag === "Live" ? "live" : "cap") + " lg__tag", tag));
    li.append(a); return li;
  }

  /* The special event: this week's, or next week's once the house has set it up. A player with house powers who has none yet gets the way in. */
  function paintSpecial(){
    const L = V.league, box = $("l-special"), now = V.special || null, sp = now || V.special_next || null;
    clearInterval(ticker); ticker = null;
    const offer = !sp && V.me.house && L.status !== "done";
    box.hidden = !sp && !offer; if (box.hidden) return;
    box.classList.toggle("is-offer", offer);
    const go = $("l-sp-go"), when = $("l-sp-when");
    if (offer){
      $("l-sp-k").textContent = "Special event";
      $("l-sp-t").textContent = "A game of your own?";
      $("l-sp-d").textContent = "You have house powers. Set the lines for a game your friends are playing, and everyone gets up to 2 extra bets on it.";
      when.textContent = ""; when.hidden = true;
      go.textContent = "Set up a special event"; go.href = "/special?league=" + L.id;
      return;
    }
    $("l-sp-k").textContent = "Special event, " + (now ? "this week" : "next week");
    $("l-sp-t").textContent = sp.title || "Special event";
    $("l-sp-d").textContent = (sp.blurb ? sp.blurb + ". " : "").replace(/\.\. $/, ". ") + "Up to 2 extra bets, each scored 0 to 100 like the rest. Points only.";
    go.href = "/special?league=" + L.id + (now ? "" : "&week=" + sp.week);
    when.hidden = false;
    const line = () => {
      const t = sp.status === "final" ? "" : left(sp.locks_at);
      when.textContent = sp.status === "final" ? "Final. The points are in." : t ? "Locks in " + t + ". " + EX.whenNY(sp.locks_at) + "." : "Locked. The house enters the results.";
      when.classList.toggle("is-shut", !t);
      go.textContent = sp.status === "final" ? "See how it went" : t ? "Make your pick" : V.me.house ? "Enter the results" : "See the picks";
      return !!t;
    };
    if (line()) ticker = setInterval(() => { if (!line()){ clearInterval(ticker); ticker = null; load(true); } }, 30000);
  }

  /* This week's leaderboard: everyone's score this week, high first. A score the viewer may not see yet shows as locked. */
  function paintBoard(cur){
    const L = V.league, B = V.board || [], wrap = $("l-board-wrap"), list = $("l-board");
    wrap.hidden = !B.length || L.status !== "live"; if (wrap.hidden){ list.replaceChildren(); return; }
    const known = r => r.points !== null && r.points !== undefined, top = (B[0].of || V.slots || 3) * 100, veiled = B.some(r => !known(r));
    const first = !seenPts.size;
    list.replaceChildren();
    B.forEach(r => {
      const mine = r.user === V.me.id, g = cur ? cur.games.find(x => x.a === r.user || x.b === r.user) : null;
      const li = el("li"), a = el("a", "glass lg__row" + (mine ? " is-me" : ""));
      a.href = g && g.b ? gameUrl(g, cur) : "/manager?user=" + r.user + "&back=" + encodeURIComponent("/league?id=" + L.id);
      const rk = el("span", "lg__rk num"), w = el("span", "lg__rw"), nm = el("b", null, mine ? "You" : r.name);
      if (known(r)) rk.append(el("span", "sr", "Rank "), String(1 + B.filter(x => known(x) && x.points > r.points).length), el("span", "sr", ". ")); else rk.append(lockSvg());
      const top1 = el("span", "lg__rn"); top1.append(nm); if (r.streak >= 2) top1.append(flame(r.streak));
      /* par: nobody has to fill every slot, so the count stands on its own there ("1 pick in", not "1 of 3") */
      w.append(top1, el("small", null, !r.picks ? "No picks in yet" : typeof V.par === "number" ? r.picks + (r.picks === 1 ? " pick in" : " picks in") : r.picks + " of " + r.of + " picks in"));
      const pt = known(r) ? el("b", "lg__rp num", P(r.points)) : el("small", "lg__rp lg__rp--veil", "Locked");
      pt.prepend(el("span", "sr", known(r) ? ". " : ". Score ")); if (known(r)) pt.append(el("span", "sr", " points"));      /* read out the way it looks, so voice control can name a row by its words */
      const bar = el("i", "lg__rbar"); bar.style.width = known(r) ? Math.max(0, Math.min(100, r.points / top * 100)).toFixed(1) + "%" : "0%";
      a.append(rk, w, pt, bar);
      if (!first && known(r) && seenPts.has(r.user) && seenPts.get(r.user) !== r.points && !EX.calm()) a.classList.add("is-new");
      li.append(a); list.append(li);
    });
    seenPts.clear(); B.forEach(r => seenPts.set(r.user, known(r) ? r.points : null));
    $("l-board-d").textContent = "A week is out of " + top + (top > 300 ? " with the special event" : "") + "." + (veiled ? " Locked scores open when you lock in your lineup, or at the deadline." : "");
  }

  function paint(v){
    EX.display(v.display);                                    /* badge rules go by printed points, so the page scale follows the server */
    V = v;
    const L = V.league, boss = V.me.role === "commissioner", open = L.status === "open", back = "&back=" + encodeURIComponent("/league?id=" + L.id);
    document.title = L.name + " | Exile";
    $("l-name").textContent = L.name;
    const wk = V.weeks.find(w => w.state === "live") || null;
    $("l-meta").textContent = ["Sports only", "Up to 3 picks a week", open ? "Not started yet" : L.status === "done" ? "Season over" : wk ? "Week " + wk.round + " of " + L.season_weeks : "Starts " + weekName(L.first_week), L.through === "superbowl" && L.status !== "done" ? "Runs through the Super Bowl" : "", plural(V.members.length, "player")].filter(Boolean).join(". ") + ".";

    const end = $("l-end"); end.hidden = !(L.status === "done" && L.final); end.replaceChildren();
    if (!end.hidden){
      end.append(el("h2", null, "Season over"), el("p", null, name(L.final.champion) + (L.final.champion === V.me.id ? " take" : " takes") + " the title."));
    }
    $("l-joined").hidden = EX.q.get("joined") !== "1" || boss;
    /* invite: the link and the code stay up for as long as a friend can still join */
    const canJoin = !!L.joinable && !!L.code;
    $("l-invite").hidden = !canJoin;
    (open ? $("l-start") : $("l-sched-wrap")).before($("l-invite"));      /* once the season is on, this week comes first and the invite sits lower */
    if (canJoin){
      const full = V.members.length >= L.max_players;
      $("l-invite-t").textContent = open ? "Invite your friends" : "Friends can still join this week.";
      $("l-invite-p").textContent = open ? "Send this link to the group chat. Anyone who opens it sees the league and can join." : "The season is on, and the link still works through week 1. Send it to the group chat.";
      $("l-link").value = link(); $("l-code").textContent = L.code;
      $("l-invite-d").textContent = V.members.length + " of " + L.max_players + " spots taken." + (full ? (boss ? " The league is full. Raise the limit in the commissioner box." : " The league is full.") : open ? " Friends can also join during week 1." : "");
    }
    /* start */
    $("l-start").hidden = !open;
    if (open){
      const ok = V.members.length >= 2;
      const bossName = (V.members.find(m => m.role === "commissioner") || {name:"The commissioner"}).name.split(" ")[0];
      $("l-start-t").textContent = boss ? "Start the season" : "Season not started";
      $("l-ask").hidden = boss;
      $("l-start-d").textContent = !boss ? bossName + " starts the season once everyone is in. Your lineup is open now, so you can already add picks." : ok ? seasonSays(L) + ", one matchup a week. Start this week and every pick from this week counts. Friends can still join during week 1." : "A league needs at least 2 players. Send the invite link first.";
      $("l-start-this").hidden = $("l-start-next").hidden = !boss; $("l-start-this").disabled = $("l-start-next").disabled = !ok;
    }
    /* the season just started: one tap to tell the chat, since Exile sends no notifications */
    $("l-started").hidden = !justStarted || open;
    paintSpecial();
    /* this week */
    const cur = wk || V.weeks.find(w => w.state === "next") || null;
    $("l-now-wrap").hidden = !cur;
    const dl = $("l-deadline"), on = !!(cur && cur.deadline && Date.parse(cur.deadline) > Date.now());
    dl.hidden = !on; dl.textContent = on ? "Lineups lock " + EX.deadline(cur.deadline) + (cur.games.some(g => g.hidden) ? ". Other scores stay hidden until you lock in." : ".") : "";
    if (cur){ $("l-now-t").textContent = wk ? "This week's games" : "First up, week of " + weekName(cur.week); const n = $("l-now"); n.replaceChildren(); [...cur.games].sort((x, y) => (y.a === V.me.id || y.b === V.me.id) - (x.a === V.me.id || x.b === V.me.id)).forEach(g => n.append(game(g, cur))); }
    /* last week, wrapped up */
    const rc = V.recap, hz = EX.honors(V.weeks), hw = rc ? hz.weeks.find(x => x.week === rc.week) : null; $("l-recap-wrap").hidden = !rc;
    const earned = EX.badges(V.weeks, V.table);            /* every badge earned this season, worked out from the finished games */
    if (rc){
      const real = uid => { const m = V.members.find(x => x.id === uid); return m ? m.name : "A former player"; };
      const box = $("l-recap"), lines = []; box.replaceChildren();
      $("l-recap-t").textContent = "Week " + rc.round + " awards";
      const row = (title, uid, what, num, cls, art) => {
        const d = el("div", "lg__aw" + (art ? " lg__aw--new" : "")), t = el("span");
        t.append(el("small", null, title), el("b", null, name(uid)));
        if (what) t.append(el("span", null, what));
        d.append(t, art ? EX.badge(art) : el("em", "num " + cls, num)); box.append(d);
        lines.push(title + ": " + real(uid) + (what ? ", " + what : "") + (num ? " (" + num + ")" : ""));
      };
      if (rc.top) row(hw && hw.crown === rc.top.user ? "Crown" : "Top score", rc.top.user, hw && hw.crown === rc.top.user ? "Top score of the week" : "", P(rc.top.pts), "");
      if (hw && hw.escaped) row("Escaped", hw.escaped, "Was on the Block. Won the week.", "", "pos", "escaped");
      /* badges earned last week. The Crown and an escape already have their own rows. */
      earned.filter(x => x.week === rc.week && x.key !== "crown" && x.key !== "escaped" && V.members.some(m => m.id === x.id)).forEach(x => {
        const bd = EX.badgeOf(x.key);
        row("New: " + bd.name, x.id, bd.line, "", "", x.key);
        lines[lines.length - 1] = "New: " + bd.name + ", " + real(x.id);
      });
      const nm = label => EX.playName({label});              /* a parlay's long label is cut to its short front */
      if (rc.best) row("Pick of the week", rc.best.user, nm(rc.best.label), P(rc.best.pts), "pos");
      if (rc.shot && !(rc.best && rc.shot.user === rc.best.user && rc.shot.label === rc.best.label)) row("Longest shot that hit", rc.shot.user, nm(rc.shot.label) + (rc.shot.chance !== null && rc.shot.chance !== undefined ? ", " + EX.an(pct(rc.shot.chance)) + " chance" : ""), P(rc.shot.pts), "pos");
      if (rc.worst) row("Coldest miss", rc.worst.user, nm(rc.worst.label), P(rc.worst.pts), "neg");
      if (rc.low && rc.top && rc.low.user !== rc.top.user) row(hw && hw.block === rc.low.user ? "On the Block" : "Low score", rc.low.user, hw && hw.block === rc.low.user ? "Lowest score of the week" : "", P(rc.low.pts), "");
      const sh = el("button", "btn btn--ghost btn--small", "Share the awards"); sh.type = "button";
      sh.addEventListener("click", () => EX.share({title:"Exile", text: L.name + ", week " + rc.round + " awards\n" + lines.join("\n"), url: location.origin + "/"}));
      const acts = el("div", "actions"); acts.append(sh); box.append(acts);
    }
    /* this week's leaderboard, next to the standings */
    paintBoard(wk);
    $("l-table-wrap").hidden = open;
    $("l-duo").classList.toggle("is-two", !$("l-board-wrap").hidden && !open);
    const tb = $("l-table"); tb.replaceChildren();
    V.table.forEach(r => {
      const tr = el("tr", r.id === V.me.id ? "is-me" : "");
      const who = el("td"), a = el("a", null, r.id === V.me.id ? "You" : r.name); a.href = "/manager?user=" + r.id + back;
      who.className = "lg__who"; who.append(a);
      const crowned = !!(hz.last && hz.last.crown === r.id), nb = EX.newest(earned, r.id);
      if (nb && !(crowned && nb.key === "crown" && nb.week === hz.last.week)){      /* the newest badge, as a small mark by the name */
        const m = el("span", "lg__bdg"), label = "Newest badge: " + EX.badgeOf(nb.key).name + ", week " + nb.round;
        m.append(EX.mark(nb.key)); m.title = label; m.setAttribute("role", "img"); m.setAttribute("aria-label", label); who.append(" ", m);
      }
      if (crowned){ const t = el("span", "tag tag--crown"); t.append(EX.mark("crown"), "Crown"); who.append(t); }
      if (hz.last && hz.last.block === r.id) who.append(el("span", "tag tag--block", "On the Block"));
      tr.append(el("td", "num", String(r.rank)), who, el("td", "num", rec(r)), el("td", "num", P(r.pf)));
      tb.append(tr);
    });
    $("l-note").hidden = !wk;
    /* schedule: a week that was open stays open across a refresh */
    $("l-sched-wrap").hidden = !V.weeks.length;
    const sc = $("l-sched"), wasOpen = new Set([...sc.querySelectorAll("details[open]")].map(d => d.dataset.week)); sc.replaceChildren();
    V.weeks.forEach(w => {
      const d = el("details", "lg__week"); d.dataset.week = w.week; d.open = wasOpen.has(w.week);
      const mine = w.games.find(g => g.a === V.me.id || g.b === V.me.id), opp = mine ? (mine.a === V.me.id ? mine.b : mine.a) : null;
      const s = el("summary"); s.append(el("b", null, "Week " + w.round), el("span", "cap", weekName(w.week) + (w.state === "live" ? ", this week" : "") + (mine ? (!opp ? ". Your week off." : mine.status === "final" ? (mine.winner === V.me.id ? ". You won " : mine.winner ? ". You lost " : ". You tied ") + P(mine.a === V.me.id ? mine.a_points : mine.b_points) + " to " + P(mine.a === V.me.id ? mine.b_points : mine.a_points) + " against " + name(opp) + "." : ". You play " + name(opp) + ".") : "")));
      const ul = el("ul", "lg__games"); w.games.forEach(g => ul.append(game(g, w)));
      d.append(s, ul); sc.append(d);
    });
    /* players: who has house powers, who keeps showing up, and the commissioner's way to manage each one */
    $("l-mem-t").textContent = "Players (" + V.members.length + ")";
    const ml = $("l-members"); ml.replaceChildren();
    V.members.forEach(m => {
      const li = el("li", "glass"), a = el("a"); a.href = "/manager?user=" + m.id + back;
      const t = el("span"), top = el("span", "lg__mn"); top.append(el("b", null, m.id === V.me.id ? m.name + " (you)" : m.name));
      if (m.house) top.append(el("span", "tag tag--house", "House"));
      if (m.streak >= 2) top.append(flame(m.streak));
      t.append(top, el("small", null, m.role === "commissioner" ? "Commissioner" : m.handle ? "@" + m.handle : ""));
      a.append(avatar(m), t); li.append(a);
      if (boss && m.id !== V.me.id && L.status !== "done"){ const x = el("button", "mini", "Manage"); x.type = "button"; x.setAttribute("aria-label", "Manage " + m.name); x.addEventListener("click", () => manage(m.id)); li.append(x); }
      ml.append(li);
    });
    /* commissioner */
    $("l-boss").hidden = !boss;
    if (boss && !dirty){
      $("b-name").value = L.name; $("b-pre").hidden = !open; $("b-weeks").value = L.through === "superbowl" ? "superbowl" : String(L.season_weeks);
      sizes($("b-max"), L.max_players, Math.max(2, V.members.length));
    }
    $("b-code").hidden = !L.joinable; $("b-special").hidden = L.status === "done"; $("b-special").href = "/special?league=" + L.id;
    $("l-leave-wrap").hidden = boss || !L.joinable;
    paintChat();
    show("l-in"); seats();
    if (!chatSeen && location.hash === "#chat" && !$("chat").hidden){ chatSeen = true; setTimeout(() => $("chat").scrollIntoView({block: "start"}), 60); }
    plan();
  }

  /* The Knockout wants all of them: whoever runs the league takes everybody over with one tap, everybody else finds a seat with their name on it (chairs.js). Asked once a visit, after the league itself is there */
  let seated = ""; const seats = () => { if (seated === V.league.id) return; seated = V.league.id; const go = () => window.CHAIRS && CHAIRS.ready.then(() => CHAIRS.league($("l-chairs"), V)); if (window.CHAIRS) return go(); const s = document.createElement("script"); s.src = "/chairs.js"; s.onload = go; document.head.append(s); };

  /* The chat. "Everyone" is the league chat. A name is a private thread with that league mate: only the two of them can read it
     (the server checks). The thread is built once and left alone when the page refreshes, so what is being typed stays. */
  let chat = null, chatWith = EX.q.get("dm") || "", chatKey = "", unread = {league: 0, direct: []}, headsT = null, chatSeen = false;
  const mates = () => V.members.filter(m => m.id !== V.me.id);
  function paintChat(){
    const on = !!EX.chat && !!V.me && V.members.some(m => m.id === V.me.id);
    $("chat").hidden = !on;
    if (!on) return;
    if (chatWith && !mates().some(m => m.id === chatWith)) chatWith = "";
    const key = V.league.id + ":" + chatWith;
    if (key !== chatKey){
      if (chat) chat.stop();
      const m = mates().find(x => x.id === chatWith), mine = chatWith;
      chatKey = key;
      chat = EX.chat($("l-chat"), {league: V.league.id, withId: chatWith || null, withName: m ? String(m.name).split(" ")[0] : "", onRead: () => {
        if (mine) unread.direct = (unread.direct || []).filter(d => d.user !== mine); else unread.league = 0;
        paintWho();
      }});
    }
    paintWho();
    if (!headsT){ heads(); headsT = setInterval(heads, 60000); }
  }
  function paintWho(){
    const box = $("l-chat-who"), list = mates();
    box.hidden = !list.length;
    const chip = (uid, label, n) => {
      const b = el("button", "chatwho__b" + (chatWith === uid ? " is-on" : ""), label); b.type = "button"; b.setAttribute("aria-pressed", chatWith === uid ? "true" : "false");
      if (n > 0 && chatWith !== uid){ const c = el("span", "chatwho__n", String(n)); c.setAttribute("aria-label", n + " new"); b.append(c); }
      b.addEventListener("click", () => { if (chatWith === uid) return; chatWith = uid; paintChat(); });
      return b;
    };
    const from = uid => { const d = (unread.direct || []).find(x => x.user === uid); return d ? d.n : 0; };
    /* league mates who wrote to you come first */
    const sorted = list.slice().sort((a, b) => from(b.id) - from(a.id));
    box.replaceChildren(chip("", "Everyone", unread.league || 0), ...sorted.map(m => chip(m.id, String(m.name).split(" ")[0], from(m.id))));
  }
  async function heads(){
    if (document.hidden || !V || $("chat").hidden) return;
    try { unread = await EX.chatHeads(V.league.id) || unread; paintWho(); } catch (_) {}
  }

  /* The commissioner's controls for one player: house powers, and taking them out while the league can still be joined. */
  function manage(uid){
    const m = V.members.find(x => x.id === uid); if (!m) return;
    const L = V.league, house = el("button", "btn btn--small", m.house ? "Remove house powers" : "Give house powers"), acts = [house];
    house.type = "button";
    const run = async (btn, body, done) => {
      btn.disabled = true;
      try { const out = await call("league", body); const d = $("p-info"); if (d && d.open) d.close(); if (out && out.league) paint(out); else load(true); EX.toast(done); }
      catch (e) { btn.disabled = false; EX.toast(e.message, true); }
    };
    house.addEventListener("click", () => run(house, {action:"house", id:L.id, user:m.id, on:!m.house}, m.house ? m.name + " no longer has house powers." : m.name + " has house powers now."));
    if (L.joinable){
      const out = el("button", "btn btn--ghost btn--small btn--danger", "Remove from the league"); out.type = "button";
      out.addEventListener("click", () => { if (out.dataset.sure !== "1"){ out.dataset.sure = "1"; out.textContent = "Tap again to remove"; return; } run(out, {action:"kick", id:L.id, user:m.id}, m.name + " is out of the league."); });
      acts.push(out);
    }
    EX.popup(m.name, [
      m.role === "commissioner" ? "" : m.house ? "Has house powers. Sets the lines for a special event and enters the results." : "House powers let a player set the lines for a special event and enter the results. Give them to whoever runs the game.",
      L.joinable ? "" : "The season is past week 1, so the list of players is set.",
    ], acts);
  }

  const act = async (body, status, done) => { try { say(status, "Working…"); paint(await call("league", body)); say(status, done || ""); return true; } catch (e) { say(status, e.message, true); return false; } };
  $("l-copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(link()); EX.toast("Link copied."); } catch (_) { $("l-link").select(); EX.toast("Select the link and copy it."); } });
  $("l-share").addEventListener("click", () => EX.share({title:"Join my Exile league", text:"Join " + V.league.name + " on Exile. One matchup a week, scored from the sports picks we already make. Points only.", url:link()}));
  $("l-link").addEventListener("focus", e => e.target.select());
  /* A season cannot be taken back once it starts, so it takes two taps. Friends can still join during week 1. */
  const startBtn = (btn, when, label) => btn.addEventListener("click", async () => {
    if (btn.dataset.sure !== "1"){ btn.dataset.sure = "1"; btn.textContent = "Tap again to start"; setTimeout(() => { btn.dataset.sure = ""; btn.textContent = label; }, 5000); return; }
    btn.dataset.sure = ""; btn.textContent = label; justStarted = true;
    await act({action:"start", id:V.league.id, when}, $("l-start-status"));
    if (V.league.status === "open") justStarted = false;
  });
  startBtn($("l-start-this"), "this", "Start this week"); startBtn($("l-start-next"), "next", "Start next week");
  $("l-started-go").addEventListener("click", () => EX.share({title:"Exile", text: V.league.name + " has started. Week 1 is on. Get your screenshots in before your games kick off.", url: location.origin + "/matchup"}));
  $("l-ask").addEventListener("click", () => EX.share({title:"Exile", text: "Everyone in for " + V.league.name + "? Start the season when you are ready.", url: location.origin + "/league?id=" + V.league.id}));
  $("l-post").addEventListener("click", () => {
    const wk = V.weeks.find(w => w.state === "live");
    const rows = V.table.map((r, i) => r.rank + ". " + r.name + "  " + rec(r) + "  " + P(r.pf));
    EX.share({title:"Exile", text: V.league.name + (wk ? ", week " + wk.round : "") + " standings\n" + rows.join("\n"), url: location.origin + "/league?id=" + V.league.id});
  });
  ["b-name", "b-weeks", "b-max"].forEach(k => $(k).addEventListener("input", () => { dirty = true; }));
  $("b-save").addEventListener("click", async () => {
    const body = {action:"update", id:V.league.id, name:$("b-name").value};
    if (V.league.status === "open") body.weeks = lenOf($("b-weeks").value);
    if (Number($("b-max").value) !== V.league.max_players) body.max_players = Number($("b-max").value);
    const was = dirty; dirty = false;
    if (!(await act(body, $("b-status"), "Saved."))) dirty = was;
  });
  $("b-code").addEventListener("click", () => act({action:"new_code", id:V.league.id}, $("b-status"), "New link made. The old one no longer works."));
  $("l-leave").addEventListener("click", async e => {
    const b = e.currentTarget; if (b.dataset.sure !== "1"){ b.dataset.sure = "1"; b.textContent = "Tap again to leave"; return; }
    try { await call("league", {action:"leave", id:V.league.id}); location.href = "/league"; } catch (err) { EX.toast(err.message, true); }
  });

  /* Look again once a minute while a week is on and the tab is showing. Nothing is redrawn when nothing changed. */
  function plan(){
    clearTimeout(timer); timer = null;
    if (!V || !id || document.hidden || V.league.status !== "live" || !V.weeks.some(w => w.state === "live")) return;
    timer = setTimeout(() => load(true), 60000);
  }
  async function load(quiet){
    try {
      if (!(await EX.token())) return show("l-out");
      if (id){
        const v = await call("league", {action:"league", id}), s = JSON.stringify(v);
        if (quiet && s === sig) return plan();
        sig = s; return paint(v);
      }
      home = await call("league", {action:"home"});
      paintList();
    } catch (e) {
      if (quiet && V) return plan();                           /* a refresh that failed keeps what is on screen */
      if (e.status === 401) return show("l-out");
      $("l-oops-d").textContent = e.message; show("l-oops");
    }
  }
  $("l-reload").addEventListener("click", () => { show("l-wait"); load(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden){ clearTimeout(timer); timer = null; } else if (V && id) load(true); });
  load();
})();
