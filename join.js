/* An invite link. It shows which league this is before anyone signs in, then joins and lands on the lineup with the next step.
   The link keeps working through a season's first week (the server says so with `open` and `late`). */
(function(){
  "use strict";
  const {$, el, call} = EX;
  const VIEWS = ["j-wait", "j-oops", "j-in"], show = id => EX.show(VIEWS, id);
  const code = (EX.q.get("code") || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const here = "/join?code=" + code;
  const say = (text, bad) => { const s = $("j-status"); s.textContent = text || ""; s.classList.toggle("is-error", !!bad); };

  async function load(){
    try {
      if (!code){ $("j-oops-d").textContent = "This link has no invite code in it. Ask your friend to send it again."; return show("j-oops"); }
      const [p, token] = await Promise.all([call("league", {action:"peek", code}, true), EX.token()]);
      const L = p.league, acts = $("j-acts"); acts.replaceChildren();
      document.title = "Join " + L.name + " | Exile";
      $("j-by").textContent = (L.commissioner ? L.commissioner + " invited you to" : "You are invited to");
      $("j-name").textContent = L.name;
      const f = $("j-facts"); f.replaceChildren();
      const host = (L.commissioner || "").split(" ")[0];
      const whoIn = !host ? L.players + " in so far" : L.players <= 1 ? host + " is in. You would be second." : host + " and " + (L.players - 1) + " more are in.";
      [whoIn, L.season_weeks + " week season, one matchup a week", "3 sports picks a week, each scored 0 to 100", p.late && !p.member ? "The season just started. You can still join this week." : ""].filter(Boolean).forEach(t => f.append(el("li", null, t)));
      $("j-pun").hidden = !L.punishment; $("j-pun").textContent = L.punishment ? "Last place: " + L.punishment : "";
      const btn = (text, href, ghost) => { const a = el("a", "btn" + (ghost ? " btn--ghost" : ""), text); a.href = href; acts.append(a); return a; };
      if (p.member){ say("You are already in this league."); btn("Add your picks", "/play"); btn("Open the league", "/league?id=" + p.id, true); }
      else if (!p.open){ say(L.players >= L.max_players && (L.status === "open" || p.late) ? "This league is full." : "This league is past its first week. Ask about the next season.", true); btn("Start your own league", "/league?new=1", true); }
      else if (!token){
        const tail = "&next=" + encodeURIComponent(here) + "&for=" + encodeURIComponent(L.name);
        btn("Sign up to join", "/account?new=1" + tail); btn("I have an account", "/account?in=1" + tail, true); btn("See a sample matchup", "/matchup?demo=1", true);
        say(window.EXILE && window.EXILE.phoneAuth ? "Free. Your phone number and a text code. Nothing to install." : "Free. An email and a password. Nothing to install.");
      }
      else {
        const h = await call("league", {action:"home"});
        $("j-you-f").hidden = !!h.me.handle; $("j-how").hidden = !!h.leagues.length;
        const b = el("button", "btn", "Join " + L.name); b.type = "button";
        b.addEventListener("click", async () => {
          if (!$("j-you-f").hidden && $("j-you").value.trim().length < 2){ say("Add your name first. Your friends need to know who you are.", true); $("j-you").focus(); return; }
          try {
            b.disabled = true; say("Joining…");
            if (!$("j-you-f").hidden) await call("league", {action:"name", name:$("j-you").value});
            const out = await call("league", {action:"join", code});
            try { sessionStorage.removeItem("exile_play_" + h.me.id); } catch (_) {}      /* the lineup page must ask again: there is a league now */
            location.href = "/play?joined=1&league=" + encodeURIComponent(out.league.id);
          } catch (e) { say(e.message, true); b.disabled = false; }
        });
        acts.append(b);
      }
      show("j-in");
    } catch (e) { $("j-oops-d").textContent = e.message; show("j-oops"); }
  }
  load();
})();
