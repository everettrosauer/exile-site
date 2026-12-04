/* A manager's page: who they are, how they play, their record and their recent picks. Only league mates can see it. */
(function(){
  "use strict";
  const {$, el, call, pts, score, rec, avatar, weekName, KIND} = EX;
  const VIEWS = ["g-wait", "g-oops", "g-in"], show = id => EX.show(VIEWS, id);
  const WORD = {won:"Hit", lost:"Miss", push:"Push", void:"Void", final:"Final", locked:"Set"};
  const back = EX.q.get("back");
  if (back && /^\/[a-z]/.test(back) && !back.startsWith("//")) $("g-back").href = back;
  $("g-back").addEventListener("click", e => { if (!back && history.length > 1){ e.preventDefault(); history.back(); } });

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
      stat("Average week", p.stats.avg_week === null ? "None yet" : score(p.stats.avg_week)); stat("Best week", p.stats.best_week === null ? "None yet" : score(p.stats.best_week));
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
    } catch (e) { $("g-oops-d").textContent = e.message; show("g-oops"); }
  }
  load();
})();
