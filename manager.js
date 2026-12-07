/* A manager's page: who they are, how they play, their record and their recent picks. Only league mates can see it. */
(function(){
  "use strict";
  const {$, el, call, pts, score, rec, avatar, weekName, KIND} = EX;
  const VIEWS = ["g-wait", "g-oops", "g-in"], show = id => EX.show(VIEWS, id);
  const WORD = {won:"Hit", lost:"Miss", push:"Push", void:"Void", final:"Final", locked:"Set"};
  const back = EX.q.get("back");
  if (back && /^\/[a-z]/.test(back) && !back.startsWith("//")) $("g-back").href = back;
  $("g-back").addEventListener("click", e => { if (!back && history.length > 1){ e.preventDefault(); history.back(); } });

  /* Every past week in the leagues you share: who they played, the score, and a link to that matchup.
     Also their Crowns, Blocks and escapes, their streak and their season points. Read from the league view, so nothing new is stored. */
  async function history(p){
    try {
      const lgs = p.leagues.filter(l => (l.shared || p.self) && l.status !== "open").slice(0, 3);
      if (!lgs.length) return;
      const views = (await Promise.all(lgs.map(l => call("league", {action:"league", id:l.id}).catch(() => null)))).filter(Boolean);
      const id = p.user.id, rows = [], tot = {crown:0, block:0, escaped:0}; let streak = 0, pf = 0, played = 0, many = views.length > 1;
      views.forEach(V => {
        const nm = uid => { const x = V.members.find(y => y.id === uid); return x ? x.name.split(" ")[0] : "a former player"; };
        const t = EX.honors(V.weeks).tally.get(id); if (t){ tot.crown += t.crown; tot.block += t.block; tot.escaped += t.escaped; }
        const hz = EX.honors(V.weeks);
        const row = V.table.find(r => r.id === id); if (row){ pf += row.pf; played += row.played; }
        streak = Math.max(streak, EX.streaks(V.weeks).get(id) || 0);          /* wins in a row, worked out from the games. The best run across shared leagues. */
        V.weeks.forEach(w => { if (w.state === "next") return; w.games.forEach(g => {
          if (g.a !== id && g.b !== id) return;
          const mine = g.a === id ? g.a_points : g.b_points, theirs = g.a === id ? g.b_points : g.a_points, opp = g.a === id ? g.b : g.a, hw = hz.weeks.find(x => x.week === w.week);
          rows.push({week: w.week, round: w.round, gid: g.id, opp: opp ? nm(opp) : null, mine, theirs, final: g.status === "final", out: g.status !== "final" ? "" : !opp ? "" : g.winner === id ? "W" : g.winner ? "L" : "T", league: many ? V.league.name : "", crown: hw && hw.crown === id, block: hw && hw.block === id, escaped: hw && hw.escaped === id});
        }); });
      });
      const tl = $("g-titles");
      if (tot.crown) tl.prepend(el("span", "pill pill--pos", "Crown" + (tot.crown > 1 ? " x" + tot.crown : "")));
      if (tot.escaped) tl.append(el("span", "pill pill--blue", "Escaped" + (tot.escaped > 1 ? " x" + tot.escaped : "")));
      if (tot.block) tl.append(el("span", "pill", "On the Block" + (tot.block > 1 ? " x" + tot.block : "")));
      const st = $("g-stats"), stat = (k, v) => { const d = el("div"); d.append(el("dt", null, k), el("dd", "num", v)); st.append(d); };
      if (rows.some(r => r.final && r.opp)){ stat("Season points", EX.season(pf, played)); if (streak >= 2) stat("Win streak", streak + " weeks"); }
      if (streak >= 2){ const h = document.querySelector("#g-id h1"); if (h && !h.querySelector(".flame")) h.append(EX.flame(streak)); }
      rows.sort((x, y) => String(y.week).localeCompare(String(x.week)));
      const ul = $("g-weeks"); ul.replaceChildren();
      rows.forEach(r => {
        const li = el("li", "glass"), a = el(r.opp ? "a" : "div", "mg__wk");
        if (r.opp) a.href = "/matchup?id=" + r.gid;
        a.append(el("b", null, "Week " + r.round + (r.opp ? " vs " + r.opp : ": week off")), el("small", null, weekName(String(r.week)) + (r.league ? ", " + r.league : "") + (r.crown ? ". Crown" : "") + (r.block ? ". On the Block" : "") + (r.escaped ? ". Escaped" : "")));
        const d = el("div", "mg__r");
        if (r.opp){ d.append(el("span", "pill" + (r.out === "W" ? " pill--pos" : r.out === "L" ? " pill--neg" : ""), r.out === "W" ? "Won" : r.out === "L" ? "Lost" : r.out === "T" ? "Tie" : "Live")); d.append(el("b", "num", EX.week(r.mine) + " to " + EX.week(r.theirs))); }
        li.append(a, d); ul.append(li);
      });
      $("g-weeks-wrap").hidden = !rows.length;
    } catch (_) {}
  }

  async function load(){
    try {
      if (!(await EX.token())) return EX.login();
      const p = await call("league", {action:"profile", user: EX.q.get("user") || undefined});
      document.title = p.user.name + " | Exile";
      const idb = $("g-id"); idb.replaceChildren();
      const t = el("div"); t.append(el("h1", null, p.user.name), el("p", "cap", p.user.handle ? "@" + p.user.handle : ""));
      idb.append(avatar(p.user, "avatar--xl"), t);
      const tl = $("g-titles"); tl.replaceChildren(); p.titles.forEach(x => tl.append(el("span", "pill pill--blue", x)));
      p.leagues.filter(l => l.champion).forEach(l => tl.append(el("span", "pill pill--pos", "Champion, " + l.name)));
      p.leagues.filter(l => l.exiled).forEach(l => tl.append(el("span", "pill pill--neg", "Exiled from " + l.name)));
      const st = $("g-stats"); st.replaceChildren();
      const stat = (k, v) => { const d = el("div"); d.append(el("dt", null, k), el("dd", "num", v)); st.append(d); };
      stat("Record", rec(p.record)); stat("Hit rate", p.stats.hit_rate === null ? "None yet" : p.stats.hit_rate + "%");
      stat("Average week", p.stats.avg_week === null ? "None yet" : EX.week(p.stats.avg_week)); stat("Best week", p.stats.best_week === null ? "None yet" : EX.week(p.stats.best_week));
      if (p.stats.best_play && p.stats.best_play.points > 0){ stat("Best pick", pts(p.stats.best_play.points)); st.lastChild.classList.add("is-wide"); st.lastChild.lastChild.append(el("small", null, p.stats.best_play.label)); }
      const vs = $("g-vs"); vs.hidden = !p.versus || !(p.versus.w + p.versus.l + p.versus.t);
      if (!vs.hidden) vs.textContent = "You are " + rec(p.versus) + " against " + p.user.name.split(" ")[0] + ".";
      $("g-acts").hidden = !p.self;
      const lg = $("g-leagues"); lg.replaceChildren();
      p.leagues.forEach(l => { const li = el("li"), a = el(l.shared || p.self ? "a" : "div", "glass"); if (l.shared || p.self) a.href = "/league?id=" + l.id; a.append(el("b", null, l.name), el("span", l.status === "live" ? "live" : "pill", l.status === "open" ? "Not started" : l.status === "done" ? "Done" : "Live")); li.append(a); lg.append(li); });
      const pk = $("g-picks"); pk.replaceChildren();
      p.recent.forEach(s => {
        const li = el("li", "glass"), a = el("div");
        a.append(el("b", null, s.label), el("small", null, [s.spot, KIND[s.kind] || "Play", "week of " + weekName(String(s.week))].join(", ") + (s.captain ? ". Captain" : "")));
        const r = el("div", "mg__r"); r.append(el("span", "pill" + (s.status === "won" ? " pill--pos" : s.status === "lost" ? " pill--neg" : ""), WORD[s.status] || "Final"));
        if (s.points !== null) r.append(el("b", "num " + (s.points > 0 ? "pos" : s.points < 0 ? "neg" : ""), pts(s.points)));
        li.append(a, r); pk.append(li);
      });
      $("g-none").hidden = !!p.recent.length;
      show("g-in");
      history(p);
    } catch (e) { $("g-oops-d").textContent = e.message; show("g-oops"); }
  }
  load();
})();
