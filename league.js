/* Leagues: the list of yours, starting one, and one league's page with standings, this week's games,
   the schedule, the invite link and the commissioner's controls. */
(function(){
  "use strict";
  const {$, el, call, score, pts, pct, weekName, rec, ord, avatar} = EX;
  const VIEWS = ["l-wait", "l-oops", "l-out", "l-list", "l-in"], show = id => EX.show(VIEWS, id);
  const FORMAT = {everything:"Everything counts", bets:"Bets only", markets:"Stocks, crypto and options only"};
  const FORMAT_D = {everything:"Bets, parlays, prediction markets, stocks, crypto and options all score.", bets:"Only bets, parlays and prediction market picks score. Stocks and crypto on a lineup are ignored here.", markets:"Only stocks, funds, crypto and options score. Bets on a lineup are ignored here."};
  let V = null, home = null, id = EX.q.get("id"), justStarted = false;
  const say = (node, text, bad) => { node.textContent = text || ""; node.classList.toggle("is-error", !!bad); };
  const name = uid => { const m = V.members.find(x => x.id === uid); return m ? (uid === V.me.id ? "You" : m.name) : "Week off"; };
  const link = () => location.origin + "/join?code=" + V.league.code;

  /* ---------- the list ---------- */
  function paintList(){
    const list = $("l-mine"); list.replaceChildren();
    home.leagues.forEach(l => {
      const li = el("li"), a = el("a", "glass"); a.href = "/league?id=" + l.id;
      const t = el("span"); t.append(el("b", null, l.name), el("small", null, l.players + " player" + (l.players === 1 ? "" : "s") + (l.status === "open" ? ". Not started" : l.status === "done" ? ". Season over" : l.record ? ". You are " + rec(l.record) + ", " + ord(l.record.rank) : "")));
      a.append(t, el("span", l.status === "live" ? "live" : "pill", l.status === "open" ? "Not started" : l.status === "done" ? "Done" : "Live"));
      li.append(a); list.append(li);
    });
    $("l-list-d").textContent = home.leagues.length ? "Tap a league to see the standings and this week's games." : "A league is you and your friends, one matchup a week. Start one, then send the link to your group chat.";
    $("f-you").hidden = !!home.me.handle;
    if (EX.q.get("new") === "1" || !home.leagues.length) openForm();
    show("l-list");
  }
  function openForm(){ $("l-new").hidden = false; $("l-list-acts").hidden = true; ($("f-you").hidden ? $("in-name") : $("in-you")).focus({preventScroll:true}); }
  $("l-new-open").addEventListener("click", openForm);
  $("l-new-x").addEventListener("click", () => { $("l-new").hidden = true; $("l-list-acts").hidden = false; });
  document.querySelectorAll('input[name="format"]').forEach(r => r.addEventListener("change", () => { $("format-d").textContent = FORMAT_D[r.value]; }));
  $("l-new").addEventListener("submit", async e => {
    e.preventDefault();
    const st = $("l-new-status"), btn = $("l-new-go");
    if (!$("f-you").hidden && $("in-you").value.trim().length < 2){ say(st, "Add your name first.", true); $("in-you").focus(); return; }
    if ($("in-name").value.trim().length < 2){ say(st, "Give the league a name.", true); $("in-name").focus(); return; }
    try {
      btn.disabled = true; say(st, "Creating…");
      if (!$("f-you").hidden) await call("league", {action:"name", name:$("in-you").value});
      const out = await call("league", {action:"create", name:$("in-name").value, format:document.querySelector('input[name="format"]:checked').value, weeks:Number($("in-weeks").value), punishment:$("in-pun").value});
      history.replaceState(null, "", "/league?id=" + out.league.id); id = out.league.id; say(st, ""); paint(out);
    } catch (err) { say(st, err.message, true); }
    btn.disabled = false;
  });

  /* ---------- one league ---------- */
  function game(g, week){
    const li = el("li"), a = el(g.b ? "a" : "div", "glass lg__game" + ((g.a === V.me.id || g.b === V.me.id) ? " is-mine" : ""));
    if (g.b) a.href = "/matchup?id=" + g.id;
    const who = (uid, win, right) => el("span", "lg__n" + (right ? " lg__n--r" : "") + (win ? " is-win" : ""), name(uid));
    const known = v => v !== null && v !== undefined;
    const mid = el("span", "lg__pts num"), scored = g.b && known(g.a_points) && known(g.b_points);
    if (scored) mid.append(el("b", g.a_points > g.b_points ? "is-up" : "", EX.week(g.a_points)), el("i"), el("b", g.b_points > g.a_points ? "is-up" : "", EX.week(g.b_points)));
    else if (g.b && g.hidden){                               /* scores the viewer may not see yet: their own shows, the rest say so */
      const side = v => (known(v) ? el("b", "", EX.week(v)) : el("small", "lg__veil", "Hidden"));
      mid.classList.add("is-veil"); mid.append(side(g.a_points), el("i"), side(g.b_points));
    }
    else mid.append(el("small", null, g.b ? "vs" : ""));
    a.append(who(g.a, g.winner === g.a || (!g.winner && scored && g.a_points > g.b_points)), mid, who(g.b, g.b && (g.winner === g.b || (!g.winner && scored && g.b_points > g.a_points)), true));
    const tag = g.status === "final" ? "Final" : week.state === "live" ? "Live" : week.state === "past" ? (g.waiting ? "Waiting on " + g.waiting + " pick" + (g.waiting > 1 ? "s" : "") : "Wrapping up") : "";
    if (tag) a.append(el("span", (tag === "Live" ? "live" : "cap") + " lg__tag", tag));
    li.append(a); return li;
  }
  function paint(v){
    EX.display(v.display);                                    /* the page scale, from the server when it says */
    V = v;
    const L = V.league, boss = V.me.role === "commissioner", open = L.status === "open";
    document.title = L.name + " | Exile";
    $("l-name").textContent = L.name;
    const wk = V.weeks.find(w => w.state === "live") || null;
    $("l-meta").textContent = [FORMAT[L.format], open ? "Not started yet" : L.status === "done" ? "Season over" : wk ? "Week " + wk.round + " of " + L.season_weeks : "Starts " + weekName(L.first_week), V.members.length + " player" + (V.members.length === 1 ? "" : "s")].join(". ") + ".";

    const end = $("l-end"); end.hidden = !(L.status === "done" && L.final); end.replaceChildren();
    if (!end.hidden){
      end.append(el("h2", null, "Season over"), el("p", null, name(L.final.champion) + (L.final.champion === V.me.id ? " take" : " takes") + " the title." + (L.final.exiled ? " " + name(L.final.exiled) + (L.final.exiled === V.me.id ? " are" : " is") + " exiled." + (L.punishment ? " The sentence: " + L.punishment : "") : "")));
    }
    $("l-joined").hidden = EX.q.get("joined") !== "1" || boss;
    /* invite */
    $("l-invite").hidden = !open;
    if (open){ $("l-link").value = link(); $("l-invite-d").textContent = V.members.length + " of " + L.max_players + " spots taken. The link stops working once the season starts."; }
    /* start */
    $("l-start").hidden = !open;
    if (open){
      const ok = V.members.length >= 2;
      const bossName = (V.members.find(m => m.role === "commissioner") || {name:"The commissioner"}).name.split(" ")[0];
      $("l-start-t").textContent = boss ? "Start the season" : "Season not started";
      $("l-ask").hidden = boss;
      $("l-start-d").textContent = !boss ? bossName + " starts the season once everyone is in. Your lineup is open now, so you can already add plays." : ok ? "Everyone in? A " + L.season_weeks + " week season, one matchup a week. Starting this week counts every play of the week we are in." : "A league needs at least 2 players. Send the invite link first.";
      $("l-start-this").hidden = $("l-start-next").hidden = !boss; $("l-start-this").disabled = $("l-start-next").disabled = !ok;
    }
    /* the season just started: one tap to tell the chat, since Exile sends no notifications */
    $("l-started").hidden = !justStarted || open;
    /* this week */
    const cur = wk || V.weeks.find(w => w.state === "next") || null;
    $("l-now-wrap").hidden = !cur;
    const dl = $("l-deadline");
    if (dl){ const on = cur && cur.deadline && Date.parse(cur.deadline) > Date.now(); dl.hidden = !on; dl.textContent = on ? "Lineups lock " + EX.deadline(cur.deadline) + (cur.games.some(g => g.hidden) ? ". Other scores stay hidden until you lock in." : ".") : ""; }
    if (cur){ $("l-now-t").textContent = wk ? "This week" : "First up, week of " + weekName(cur.week); const n = $("l-now"); n.replaceChildren(); [...cur.games].sort((x, y) => (y.a === V.me.id || y.b === V.me.id) - (x.a === V.me.id || x.b === V.me.id)).forEach(g => n.append(game(g, cur))); }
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
      if (rc.top) row(hw && hw.crown === rc.top.user ? "Crown" : "Top score", rc.top.user, hw && hw.crown === rc.top.user ? "Top score of the week" : "", EX.week(rc.top.pts), "");
      if (hw && hw.escaped) row("Escaped", hw.escaped, "Was on the Block. Won the week.", "", "pos", "escaped");
      /* badges earned last week. The Crown and an escape already have their own rows. */
      earned.filter(x => x.week === rc.week && x.key !== "crown" && x.key !== "escaped" && V.members.some(m => m.id === x.id)).forEach(x => {
        const bd = EX.badgeOf(x.key);
        row("New: " + bd.name, x.id, bd.line, "", "", x.key);
        lines[lines.length - 1] = "New: " + bd.name + ", " + real(x.id);
      });
      const nm = label => EX.playName({label});              /* a parlay's long label is cut to its short front */
      if (rc.best) row("Pick of the week", rc.best.user, nm(rc.best.label), pts(rc.best.pts), "pos");
      if (rc.shot && !(rc.best && rc.shot.user === rc.best.user && rc.shot.label === rc.best.label)) row("Longest shot that hit", rc.shot.user, nm(rc.shot.label) + (rc.shot.chance !== null ? ", " + EX.an(pct(rc.shot.chance)) + " chance" : ""), pts(rc.shot.pts), "pos");
      if (rc.worst) row("Worst miss", rc.worst.user, nm(rc.worst.label), pts(rc.worst.pts), "neg");
      if (rc.low && rc.top && rc.low.user !== rc.top.user) row(hw && hw.block === rc.low.user ? "On the Block" : "Low score", rc.low.user, hw && hw.block === rc.low.user ? "Lowest score of the week" : "", EX.week(rc.low.pts), "");
      const sh = el("button", "btn btn--ghost btn--small", "Share the awards"); sh.type = "button";
      sh.addEventListener("click", () => EX.share({title:"Exile", text: L.name + ", week " + rc.round + " awards\n" + lines.join("\n"), url: location.origin + "/"}));
      const acts = el("div", "actions"); acts.append(sh); box.append(acts);
    }
    /* standings */
    $("l-table-wrap").hidden = open;
    const tb = $("l-table"), runs = EX.streaks(V.weeks); tb.replaceChildren();
    V.table.forEach((r, i) => {
      const tr = el("tr", r.id === V.me.id ? "is-me" : ""), last = !open && V.table.length > 1 && i === V.table.length - 1 && r.played > 0;
      const who = el("td"), a = el("a", null, r.id === V.me.id ? "You" : r.name); a.href = "/manager?user=" + r.id + "&back=" + encodeURIComponent("/league?id=" + L.id);
      who.className = "lg__who"; who.append(a);
      if (runs.get(r.id) >= 2) who.append(" ", EX.flame(runs.get(r.id)));            /* win streaks only, from 2 up */
      const crowned = !!(hz.last && hz.last.crown === r.id), nb = EX.newest(earned, r.id);
      if (nb && !(crowned && nb.key === "crown" && nb.week === hz.last.week)){      /* the newest badge, as a small mark by the name */
        const m = el("span", "lg__bdg"), label = "Newest badge: " + EX.badgeOf(nb.key).name + ", week " + nb.round;
        m.append(EX.mark(nb.key)); m.title = label; m.setAttribute("role", "img"); m.setAttribute("aria-label", label); who.append(" ", m);
      }
      if (last) who.append(el("span", "tag", "Hot seat"));
      if (crowned){ const t = el("span", "tag tag--crown"); t.append(EX.mark("crown"), "Crown"); who.append(t); }
      if (hz.last && hz.last.block === r.id) who.append(el("span", "tag tag--block", "On the Block"));
      tr.append(el("td", "num", String(r.rank)), who, el("td", "num", rec(r)), el("td", "num", EX.season(r.pf, r.played)));
      tb.append(tr);
    });
    $("l-note").hidden = !(V.weeks || []).some(w => w.state === "live");
    $("l-pun").textContent = L.punishment ? "Last place: " + L.punishment : "";
    /* schedule */
    $("l-sched-wrap").hidden = !V.weeks.length;
    const sc = $("l-sched"); sc.replaceChildren();
    V.weeks.forEach(w => {
      const d = el("details", "lg__week");
      const mine = w.games.find(g => g.a === V.me.id || g.b === V.me.id), opp = mine ? (mine.a === V.me.id ? mine.b : mine.a) : null;
      const s = el("summary"); s.append(el("b", null, "Week " + w.round), el("span", "cap", weekName(w.week) + (w.state === "live" ? ", this week" : "") + (mine ? (!opp ? ". Your week off." : mine.status === "final" ? (mine.winner === V.me.id ? ". You won " : mine.winner ? ". You lost " : ". You tied ") + EX.week(mine.a === V.me.id ? mine.a_points : mine.b_points) + " to " + EX.week(mine.a === V.me.id ? mine.b_points : mine.a_points) + " against " + name(opp) + "." : ". You play " + name(opp) + ".") : "")));
      const ul = el("ul", "lg__games"); w.games.forEach(g => ul.append(game(g, w)));
      d.append(s, ul); sc.append(d);
    });
    /* managers */
    $("l-mem-t").textContent = "Players (" + V.members.length + ")";
    const ml = $("l-members"); ml.replaceChildren();
    V.members.forEach(m => {
      const li = el("li", "glass"), a = el("a"); a.href = "/manager?user=" + m.id + "&back=" + encodeURIComponent("/league?id=" + L.id);
      const t = el("span"); t.append(el("b", null, m.id === V.me.id ? m.name + " (you)" : m.name), el("small", null, m.role === "commissioner" ? "Commissioner" : m.handle ? "@" + m.handle : ""));
      a.append(avatar(m), t); li.append(a);
      if (boss && open && m.id !== V.me.id){ const x = el("button", "mini mini--no", "Remove"); x.type = "button"; x.addEventListener("click", async () => { if (x.dataset.sure !== "1"){ x.dataset.sure = "1"; x.textContent = "Tap again"; return; } try { paint(await call("league", {action:"kick", id:L.id, user:m.id})); } catch (e) { EX.toast(e.message, true); } }); li.append(x); }
      ml.append(li);
    });
    /* commissioner */
    $("l-boss").hidden = !boss;
    if (boss){ $("b-name").value = L.name; $("b-pun").value = L.punishment || ""; $("b-pre").hidden = !open; $("b-weeks").value = String(L.season_weeks); $("b-format").value = L.format; $("b-code").hidden = !open; }
    $("l-leave-wrap").hidden = boss || !open;
    show("l-in");
  }

  const act = async (body, status, done) => { try { say(status, "Working…"); paint(await call("league", body)); say(status, done || ""); } catch (e) { say(status, e.message, true); } };
  $("l-copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(link()); EX.toast("Link copied."); } catch (_) { $("l-link").select(); EX.toast("Select the link and copy it."); } });
  $("l-share").addEventListener("click", () => EX.share({title:"Join my Exile league", text:"Join " + V.league.name + " on Exile. One matchup a week, scored from the bets and trades we already make.", url:link()}));
  $("l-link").addEventListener("focus", e => e.target.select());
  /* Starting closes the invite link for good, so it takes two taps. */
  const startBtn = (btn, when, label) => btn.addEventListener("click", async () => {
    if (btn.dataset.sure !== "1"){ btn.dataset.sure = "1"; btn.textContent = "Tap again. The invite link closes."; setTimeout(() => { btn.dataset.sure = ""; btn.textContent = label; }, 5000); return; }
    btn.dataset.sure = ""; btn.textContent = label; justStarted = true;
    await act({action:"start", id:V.league.id, when}, $("l-start-status"));
    if (V.league.status === "open") justStarted = false;
  });
  startBtn($("l-start-this"), "this", "Start this week"); startBtn($("l-start-next"), "next", "Start next week");
  $("l-started-go").addEventListener("click", () => EX.share({title:"Exile", text: V.league.name + " has started. Week 1 is on. Get your screenshots in before your games kick off.", url: location.origin + "/matchup"}));
  $("l-ask").addEventListener("click", () => EX.share({title:"Exile", text: "Everyone in for " + V.league.name + "? Start the season when you are ready.", url: location.origin + "/league?id=" + V.league.id}));
  $("l-post").addEventListener("click", () => {
    const wk = V.weeks.find(w => w.state === "live"), last = V.table.length - 1;
    const rows = V.table.map((r, i) => r.rank + ". " + r.name + "  " + rec(r) + "  " + EX.season(r.pf, r.played) + (i === last && V.table.length > 1 && r.played > 0 ? "  (hot seat)" : ""));
    EX.share({title:"Exile", text: V.league.name + (wk ? ", week " + wk.round : "") + " standings\n" + rows.join("\n") + (V.league.punishment ? "\nLast place: " + V.league.punishment : ""), url: location.origin + "/league?id=" + V.league.id});
  });
  $("b-save").addEventListener("click", () => {
    const body = {action:"update", id:V.league.id, name:$("b-name").value, punishment:$("b-pun").value};
    if (V.league.status === "open"){ body.weeks = Number($("b-weeks").value); body.format = $("b-format").value; }
    act(body, $("b-status"), "Saved.");
  });
  $("b-code").addEventListener("click", () => act({action:"new_code", id:V.league.id}, $("b-status"), "New link made. The old one no longer works."));
  $("l-leave").addEventListener("click", async e => {
    const b = e.currentTarget; if (b.dataset.sure !== "1"){ b.dataset.sure = "1"; b.textContent = "Tap again to leave"; return; }
    try { await call("league", {action:"leave", id:V.league.id}); location.href = "/league"; } catch (err) { EX.toast(err.message, true); }
  });

  async function load(){
    try {
      if (!(await EX.token())) return show("l-out");
      if (id) return paint(await call("league", {action:"league", id}));
      home = await call("league", {action:"home"});
      paintList();
    } catch (e) { if (e.status === 401) return show("l-out"); $("l-oops-d").textContent = e.message; show("l-oops"); }
  }
  $("l-reload").addEventListener("click", () => { show("l-wait"); load(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && V && id) load(); });
  load();
})();
