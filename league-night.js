/* The drawings of the weekly league: the round guy instead of a letter, a helmet or a ball on a pick.
   Only pictures. Every number, word and button is there without this file, and nothing in here asks for anything over the network.
   app.js comes first, then this, then the page's own script, and the two drawing files (stickers.js, art.js) last: they are big, so a
   page never waits for them. What was painted before they arrived is dressed the moment they do. */
(function(){
  "use strict";
  const EX = window.EX; if (!EX) return;
  const safe = fn => { try { fn(); } catch (_) {} };            /* a drawing that fails is a drawing that is missing, never a broken page */
  const look = () => { try { return JSON.parse(localStorage.getItem("exile_guy_look") || "null") || {}; } catch (_) { return {}; } };
  let mine = null;                                             /* my own guy wears the hat I picked on the Me page */

  /* ---------- people ---------- */
  const guy = (id, mood) => { const l = mine && id === mine ? look() : {}; return window.STK.guy(mood || l.mood || "happy", id, l.hat || undefined); };
  const dress = a => { if (!window.STK || a.dataset.guy !== "1") return; a.dataset.guy = "2"; safe(() => { const g = guy(a.dataset.who, a.dataset.mood); a.replaceChildren(g); a.classList.add("is-guy"); }); };
  const letter = EX.avatar;
  /* the same call as before: a photo stays a photo, a friend without one gets a guy. The third word is a mood, only the scoreboard has one */
  EX.avatar = (p, cls, mood) => {
    const a = letter(p, cls), id = p && (p.id || p.user);
    if (id && !a.style.backgroundImage && !/--xs/.test(cls || "")){ a.dataset.guy = "1"; a.dataset.who = String(id); if (mood) a.dataset.mood = mood; dress(a); }
    return a;
  };

  /* ---------- picks ---------- */
  /* "Cowboys" or "Dallas Cowboys" is the team. "Boise State Broncos" is somebody else, and gets no helmet of Denver's */
  const team = (name, l) => { const n = String(name || "").trim().toUpperCase(), k = n && window.ART.abbr(n, l); if (!k) return ""; const t = window.ART.team(k, l), nick = t.nick.toUpperCase(); return n === nick || n === (t.city + " " + t.nick).toUpperCase() ? k : ""; };
  const pair = g => { const p = String(g || "").split(/ (?:at|vs\.?|@) /i); if (p.length !== 2) return null; for (const l of ["nfl", "nba"]){ const a = team(p[0], l), h = team(p[1], l); if (a && h) return {l, a, h}; } return null; };
  /* which of the two teams the pick is on. The words on the ticket come first, they are what you read. "x" is a pick that names a third team: no drawing at all */
  const sideOf = (leg, g, says) => {
    for (const words of [says, leg.pick || leg.label]){
      const w = String(words || "").toUpperCase(), has = k => w.includes(window.ART.team(k, g.l).nick.toUpperCase()), a = has(g.a), h = has(g.h);
      if (a !== h) return a ? "a" : "h";
      if (!a && w.split(/[^A-Z0-9]+/).some(x => { const k = x && team(x, g.l); return k && k !== g.a && k !== g.h; })) return "x";
    }
    return leg.on === "away" || leg.side === "away" ? "a" : leg.on === "home" || leg.side === "home" ? "h" : "";
  };
  function art(s){
    const legs = (s.legs || []).filter(l => !(l.sport && !/_(nfl|nba)$/.test(l.sport))), out = [], seen = new Set(); let both = null;
    const put = (k, l) => { if (!seen.has(l + k)){ seen.add(l + k); out.push([k, l]); } };
    legs.forEach(l => {
      const g = pair(EX.legGame(l)); if (!g) return;
      const on = l.market === "total" || l.market === "player_prop" ? "" : sideOf(l, g, legs.length === 1 ? s.label : "");      /* a total or a player is not on a team we are sure about */
      if (on === "a" || on === "h") put(g[on], g.l); else if (!on && !both) both = g;
    });
    if (!out.length && both){ put(both.a, both.l); put(both.h, both.l); }
    return out.slice(0, 3);
  }
  const wait = [];
  const draw = (t, s) => safe(() => {
    if (t.querySelector(".tk__art")) return;
    const list = art(s); if (!list.length) return;
    const box = EX.el("span", "tk__art is-" + list.length); box.setAttribute("aria-hidden", "true");
    list.forEach(([k, l]) => box.append(window.ART.mark(k, l))); t.prepend(box); t.classList.add("has-art");
  });
  /* one ticket and the pick on it. Called by matchup.js and play.js after they built the ticket */
  EX.deco = (t, s) => { if (!s || !s.legs || !s.legs.length || s.special) return; if (window.ART && window.ART.mark) draw(t, s); else wait.push([t, s]); };

  /* ---------- once the drawings are here ---------- */
  addEventListener("load", () => {
    if (window.ART && window.ART.mark) wait.splice(0).forEach(([t, s]) => draw(t, s));
    if (!window.STK) return;
    document.querySelectorAll('.avatar[data-guy="1"]').forEach(dress);
    /* the closed door of a page has a picture. Its room is there from the start (league-night.css), so nothing moves when it comes */
    [["l-out", "empty", "friends"], ["b-out", "empty", "slips"], ["m-out", "big", "point"], ["s-out", "big", "cheer"], ["j-oops", "big", "shrug"], ["l-oops", "empty", "oops"], ["m-oops", "empty", "oops"], ["s-oops", "empty", "oops"], ["b-oops", "empty", "oops"]].forEach(([id, kind, k]) => { const box = document.getElementById(id); if (box) safe(() => { const n = EX.el("span", "ln-pic"); n.setAttribute("aria-hidden", "true"); n.append(window.STK[kind](k)); box.prepend(n); }); });
    if (EX.me) EX.me().then(u => { if (!u) return; mine = u.id; const at = document.querySelector(".top__guy"); if (at) safe(() => { const n = EX.el("span", "guy is-me"); n.setAttribute("aria-hidden", "true"); n.append(guy(u.id)); at.replaceChildren(n); }); }).catch(() => {});
  });
})();
