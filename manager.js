/* A player's page: who they are, how they play, their record and their recent picks. Only league mates can see it.
   Rule book 3: every pick scores 0 to 100, so points print as they are. */
(function(){
  "use strict";
  const {$, el, call, rec, avatar, weekName, KIND} = EX;
  const P = v => { const n = Math.round((Number(v) || 0) * 10) / 10; return (n < 0 ? "\u2212" : "") + Math.abs(n).toFixed(1).replace(/\.0$/, ""); };
  /* the streak chip counts weeks in a row with a pick on the board */
  const flame = n => { const c = EX.flame(n), t = n + " weeks in a row with a pick"; c.title = t; c.setAttribute("aria-label", t); return c; };
  const VIEWS = ["g-wait", "g-oops", "g-out", "g-in"], show = id => EX.show(VIEWS, id);
  /* not logged in: what this page is, a sample, and a way in that comes back to this very player */
  const signedOut = () => { const next = encodeURIComponent(location.pathname + location.search); $("g-login").href = "/account?in=1&next=" + next; $("g-signup").href = "/account?new=1&next=" + next; show("g-out"); };
  const WORD = {won:"Hit", lost:"Miss", push:"Push", void:"Void", final:"Final", locked:"Set"};
  const back = EX.q.get("back");
  if (back && /^\/[a-z]/.test(back) && !back.startsWith("//")) $("g-back").href = back;
  $("g-back").addEventListener("click", e => { if (!back && window.history.length > 1){ e.preventDefault(); window.history.back(); } });

  /* Every past week in the leagues you share: who they played, the score, and a link to that matchup.
     Also their Crowns, Blocks and escapes, their streak of weeks with a pick, and their season points. Read from the league view, so nothing new is stored. */
  /* The badge shelf. Earned badges in full color, with a count when there is more than one: tap one for its line and the weeks it was earned.
     Badges not earned yet are faint outlines with their rule, so everyone can see what to chase. */
  function openBadge(badge, when, many){
    $("pb-art").replaceChildren(EX.badge(badge.key)); $("pb-t").textContent = badge.name; $("pb-line").textContent = badge.line; $("pb-rule").textContent = "How it is earned: " + badge.rule;
    const ul = $("pb-when"); ul.replaceChildren();
    [...when].sort((x, y) => String(y.week).localeCompare(String(x.week))).forEach(x => { const li = el("li"); li.append(el("span", null, "Week " + x.round + ", " + weekName(String(x.week)) + (many && x.league ? ", " + x.league : "")), el("span", null, x.vsName ? "vs " + x.vsName : "")); ul.append(li); });
    const d = $("p-badge"); if (d.showModal && !d.open) d.showModal();
  }
  function shelf(p, earned, many){
    const got = $("g-got"), chase = $("g-chase"); got.replaceChildren(); chase.replaceChildren();
    EX.shelf(earned, p.user.id).forEach(({badge, n, got: when}) => {
      const li = el("li");
      if (n){
        const bt = el("button", "bs__b"); bt.type = "button"; bt.append(EX.badge(badge.key), el("b", null, badge.name)); if (n > 1) bt.append(el("span", "bs__n", "x" + n));
        bt.setAttribute("aria-label", badge.name + (n > 1 ? ", earned " + n + " times" : "") + ". See when.");
        bt.addEventListener("click", () => openBadge(badge, when, many));
        li.append(bt); got.append(li);
      } else { const t = el("div"); t.append(el("b", null, badge.name), el("span", null, badge.rule)); li.append(EX.badge(badge.key, false), t); chase.append(li); }
    });
    got.hidden = !got.children.length; $("g-got-none").hidden = !got.hidden;
    $("g-got-none").textContent = p.self ? "No badges yet. Here is what to chase." : "No badges yet.";
    $("g-chase-t").textContent = p.self ? "Still to chase" : "Not earned yet"; $("g-chase-t").hidden = chase.hidden = !chase.children.length;
    $("g-badges-wrap").hidden = false;
  }

  async function history(p){
    try {
      const lgs = p.leagues.filter(l => (l.shared || p.self) && l.status !== "open").slice(0, 3);
      if (!lgs.length){ if (p.self) shelf(p, [], false); return; }
      const views = (await Promise.all(lgs.map(l => call("league", {action:"league", id:l.id}).catch(() => null)))).filter(Boolean);
      const id = p.user.id, rows = [], earned = [], tot = {crown:0, block:0, escaped:0}; let streak = 0, pf = 0, played = 0, many = views.length > 1;
      if (views[0]) EX.display(views[0].display);                 /* the page scale, from the server when it says */
      views.forEach(V => {
        const nm = uid => { const x = V.members.find(y => y.id === uid); return x ? x.name.split(" ")[0] : "a former player"; };
        const t = EX.honors(V.weeks).tally.get(id); if (t){ tot.crown += t.crown; tot.block += t.block; tot.escaped += t.escaped; }
        const hz = EX.honors(V.weeks);
        const mineB = EX.badges(V.weeks, V.table).filter(x => x.id === id).map(x => Object.assign({}, x, {league: V.league.name, vsName: x.vs ? nm(x.vs) : ""}));
        earned.push(...mineB);
        const row = V.table.find(r => r.id === id); if (row){ pf += row.pf; played += row.played; }
        streak = Math.max(streak, Number((V.streaks || {})[id]) || 0);          /* weeks in a row with a pick on the board. The best run across shared leagues. */
        V.weeks.forEach(w => { if (w.state === "next") return; w.games.forEach(g => {
          if (g.a !== id && g.b !== id) return;
          const mine = g.a === id ? g.a_points : g.b_points, theirs = g.a === id ? g.b_points : g.a_points, opp = g.a === id ? g.b : g.a, hw = hz.weeks.find(x => x.week === w.week);
          rows.push({week: w.week, round: w.round, gid: g.id, lid: V.league.id, opp: opp ? nm(opp) : null, mine, theirs, final: g.status === "final", out: g.status !== "final" ? "" : !opp ? "" : g.winner === id ? "W" : g.winner ? "L" : "T", league: many ? V.league.name : "", block: hw && hw.block === id, badges: mineB.filter(x => x.week === w.week).map(x => EX.badgeOf(x.key).name)});
        }); });
      });
      const tl = $("g-titles");
      if (views.length || p.self) shelf(p, earned, many);            /* Crowns and escapes now sit on the shelf with the other badges */
      kept("Season points", rows.some(r => r.final && r.opp) ? P(pf) : ""); kept("Pick streak", streak >= 2 ? streak + " weeks" : "");
      if (streak >= 2){ const h = document.querySelector("#g-id .cap"); if (h && !h.querySelector(".flame")) h.append(flame(streak)); }
      rows.sort((x, y) => String(y.week).localeCompare(String(x.week)));
      const ul = $("g-weeks"); ul.replaceChildren();
      rows.forEach(r => {
        /* each week as a ticket stub: how it went and who it was against on the left, the score on the stub */
        const li = el("li"), a = el(r.opp ? "a" : "div", "mg__wk tk"), m = el("span", "tk__m"), st = el("span", "tk__s");
        if (r.opp) a.href = "/matchup?id=" + r.gid + "&league=" + r.lid + "&week=" + r.week;
        if (r.opp) m.append(el("small", "tk__k" + (r.out === "W" ? " is-pos" : r.out === "L" ? " is-neg" : r.out === "T" ? " is-flat" : ""), r.out === "W" ? "Won" : r.out === "L" ? "Lost" : r.out === "T" ? "Tie" : "Live"));
        m.append(el("b", "tk__name", "Week " + r.round + (r.opp ? " vs " + r.opp : ": week off")), el("small", "tk__sub", weekName(String(r.week)) + (r.league ? ", " + r.league : "") + r.badges.map(x => ". " + x).join("") + (r.block ? ". On the Block" : "")));
        if (r.opp) st.append(el("b", "tk__n d", P(r.mine)), el("small", "tk__l", "to " + P(r.theirs)));
        a.append(m, st); li.append(a); ul.append(li);
      });
      $("g-weeks-wrap").hidden = !rows.length;
    } catch (_) {} finally { LATER.forEach(k => { const d = later(k); if (d && !d.lastChild.textContent) d.remove(); }); }
  }
  /* two numbers come with that second answer. Their room is kept from the start (an empty dd, league-club.css), so nothing moves when they land. No number: the room goes */
  const LATER = ["Season points", "Pick streak"], later = k => [...$("g-stats").children].find(d => d.firstChild.textContent === k), kept = (k, v) => { const d = later(k); if (d && v) d.lastChild.textContent = v; else if (d) d.remove(); };

  async function load(){
    try {
      if (!(await EX.token())) return signedOut();
      const p = await call("league", {action:"profile", user: EX.q.get("user") || undefined});
      EX.display(p.display);
      document.title = p.user.name + " | Exile";
      const idb = $("g-id"); idb.replaceChildren();
      const t = el("div"); t.append(el("h1", null, p.user.name), el("p", "cap", p.user.handle ? "@" + p.user.handle : ""));
      idb.append(avatar(p.user, "avatar--xl"), t);
      const tl = $("g-titles"); tl.replaceChildren(); p.titles.forEach(x => tl.append(el("span", "pill pill--blue", x)));
      p.leagues.filter(l => l.champion).forEach(l => tl.append(el("span", "pill pill--pos", "Champion, " + l.name)));
      const st = $("g-stats"); st.replaceChildren();
      const stat = (k, v) => { const d = el("div"); d.append(el("dt", null, k), el("dd", "num", v)); st.append(d); };
      stat("Record", rec(p.record)); stat("Hit rate", p.stats.hit_rate === null ? "None yet" : p.stats.hit_rate + "%");
      stat("Average week", p.stats.avg_week === null ? "None yet" : P(p.stats.avg_week)); stat("Best week", p.stats.best_week === null ? "None yet" : P(p.stats.best_week));
      if (p.stats.best_play && p.stats.best_play.points > 0){ stat("Best pick", P(p.stats.best_play.points)); st.lastChild.classList.add("is-wide"); st.lastChild.lastChild.append(el("small", null, EX.playName({label: p.stats.best_play.label}))); }
      if (p.leagues.some(l => (l.shared || p.self) && l.status !== "open")) LATER.forEach(k => stat(k, ""));
      const vs = $("g-vs"); vs.hidden = !p.versus || !(p.versus.w + p.versus.l + p.versus.t);
      if (!vs.hidden) vs.textContent = "You are " + rec(p.versus) + " against " + p.user.name.split(" ")[0] + ".";
      $("g-acts").hidden = !p.self;
      const lg = $("g-leagues"); lg.replaceChildren();
      p.leagues.forEach(l => { const li = el("li"), a = el(l.shared || p.self ? "a" : "div", "glass"); if (l.shared || p.self) a.href = "/league?id=" + l.id; a.append(el("b", null, l.name), el("span", l.status === "live" ? "live" : "pill", l.status === "open" ? "Not started" : l.status === "done" ? "Done" : "Live")); li.append(a); lg.append(li); });
      const pk = $("g-picks"); pk.replaceChildren();
      p.recent.forEach(s => {
        const li = el("li", "glass"), a = el("div");
        a.append(el("b", null, EX.playName(s)), el("small", null, [s.spot, KIND[s.kind] || "Pick", "week of " + weekName(String(s.week))].filter(Boolean).filter((x, i, all) => all.indexOf(x) === i).join(", ")));
        const r = el("div", "mg__r"); r.append(el("span", "pill" + (s.status === "won" ? " pill--pos" : s.status === "lost" ? " pill--neg" : ""), WORD[s.status] || "Final"));
        if (s.points !== null && s.points !== undefined) r.append(el("b", "num " + (s.status === "won" ? "pos" : s.status === "lost" ? (s.points >= 40 ? "mid" : "neg") : ""), P(s.points)));
        li.append(a, r); pk.append(li);
      });
      $("g-none").hidden = !!p.recent.length;
      /* The top card shows now. Badges and the week by week list need one more answer, so the lists under the card wait for it
         (two and a half seconds at most, a quiet panel keeps their place) and land in one piece. Nothing jumps. */
      $("g-in").classList.add("is-wait"); show("g-in");
      await Promise.race([history(p), new Promise(r => setTimeout(r, 2500))]);
      $("g-in").classList.remove("is-wait");
    } catch (e) { $("g-oops-d").textContent = e instanceof TypeError ? "Something was missing in the answer. Give it another try in a minute." : e.message; show("g-oops"); }
  }
  load();
})();
