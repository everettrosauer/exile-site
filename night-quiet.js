/* "No game on tonight" on /party: a switch under the title, as long as somebody sits there alone. On: twelve calls about the people and the room and not one about a game (still and CALM in night-brain.js).
     It is on by itself on a phone that has said "No sports" (AR.nos). A tap counts for today: store "party_no" [the day, 0 or 1]. Whoever taps a game under "Other nights" wants that game, so it goes off.
     night.js draws the page and knows nothing about the switch. This file stands before it, puts the switch into its head after every drawing and throws the twelve calls again after a tap (NT.E, NT.draw) */
(function(){
  "use strict";
  const at = document.getElementById("nt"), B = window.NIGHT; if (!at || !B || !B.still || !window.AR || !window.EX) return;
  const {el} = EX, {btn, store} = AR, LINE = "Twelve calls. Everybody on their own phone.";
  const on = () => { const v = store.get("party_no"); return Array.isArray(v) && v[0] === AR.day() ? !!v[1] : AR.nos(); }, set = v => { store.set("party_no", [AR.day(), v ? 1 : 0]); B.still(v); };
  if (AR.nos()) document.querySelectorAll("[data-nos]").forEach(e => { e.textContent = e.dataset.nos; });      /* the words at the bottom of the page */
  /* the game that would be on without the switch, for the way back */
  let game = null; const fresh = B.fresh; B.fresh = (k, g, t, seed) => { if (g) game = {k, g}; return fresh(k, g, t, seed); };
  B.still(on());
  /* what goes into the chat with the link (night.js writes the sentence): without a game on nobody promises one */
  const said = o => { const e = window.NT && NT.E; if (o && typeof o.text === "string" && e && e.N && !e.N.r.g) o.text = o.text.replace("some about the game, half about us.", "half about us, half about the evening."); return o; }, share = AR.shareBtn;
  AR.shareBtn = (t, c, o) => share(t, c, said(o)); if (window.ROOM && ROOM.show){ const show = ROOM.show; ROOM.show = (y, o) => show(y, said(o)); }
  const alone = () => { const e = window.NT && NT.E; return !!e && !!e.who && at.classList.contains("is-solo") && at.dataset.view !== "end" ? e : null; };
  const sw = btn("", "nt-no", () => {
    const e = alone(); if (!e) return; const v = !!e.N.r.g, n = e.N; if (!v && !game) return AR.toast("No game found. Look under Other nights."); set(v); if (v) game = {k:n.r.k, g:n.r.g}; const mid = n.r.mid, w = v || !game ? {k:n.r.k === "nye" ? "nye" : "nfl", g:null} : game;
    n.r = B.round(w.k, w.g, n.r.n + (NT.Y ? 1 : 0)); if (mid) n.r.mid = mid;      /* New Year's Eve stays New Year's Eve, with its midnight */ e.seen = {}; e.mine.forEach(p => { const m = n.m[p]; if (m){ m.r = n.r.s; m.a = {}; m.at = Math.max(Math.round(AR.now()), m.at + 1); } }); AR.snd("tick"); AR.buzz(8); NT.draw(); if (NT.Y && NT.Y.push) NT.Y.push();
  }); sw.setAttribute("role", "switch"); sw.append(el("span", null, "No game on tonight"), el("i"));
  const put = head => { const e = alone(); if (!e) return void sw.remove(); const l = head.querySelector(".nt-line"), v = String(!e.N.r.g); if (l && l.textContent !== LINE) l.textContent = LINE; if (sw.getAttribute("aria-checked") !== v) sw.setAttribute("aria-checked", v); if (head.lastChild !== sw) head.append(sw); };
  const wait = new MutationObserver(() => { const head = at.querySelector(".nt-head"); if (!head || !window.NT) return; wait.disconnect(); new MutationObserver(() => put(head)).observe(head, {childList:true}); put(head); }); wait.observe(at, {childList:true});
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest(".nt-n:not(.is-sb), .btn"); if (b && B.still() && (b.matches(".nt-n") || /^Same couch, next game/.test(b.textContent.trim()))) set(false); }, true);
})();
