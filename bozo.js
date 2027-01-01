/* /bozo: the door of the bozo parlay. Everything happens on /parlay (parlay.js). This page only knows which ones this phone has, and who was the bozo most often.
   A live link of one (/bozo#r=…, so that the chat shows the crown) never gets here: the first line of bozo.html sends it on. */
(function(){
  "use strict";
  const A = window.AR, EX = window.EX; if (!A || !EX) return; const {h, store} = A, el = EX.el, $ = id => document.getElementById(id), key = n => String(n || "").trim().toLowerCase();
  const S = store.get("parlay") || {}, L = Object.values(S.all || {}).filter(p => p && p.z && Array.isArray(p.list) && (p.list.length || p.g)).sort((a, b) => (b.made || 0) - (a.made || 0));
  /* which one the game opens: the one that was tapped */
  const open = p => { const s = store.get("parlay") || {}; if (s.all && s.all[p.id]){ s.cur = p.id; store.set("parlay", s); } };
  const go = $("bz-go"), box = $("bz-mine"); addEventListener("hashchange", () => { if (/^#[rp]=/.test(location.hash)) location.replace("/parlay?bozo=1" + location.hash); });
  if (!L.length) return; go.href = "/parlay"; go.addEventListener("click", () => open(L[0]));
  /* whoever was it most often on this link, out of the rounds of this season that are over: one name a round, the biggest miss (count() in parlay.js) */
  const now = new Date(A.now()), from = Date.UTC(now.getUTCFullYear() - (now.getUTCMonth() < 7 ? 1 : 0), 7, 1);
  const most = p => { const by = new Map(); (p.past || []).filter(r => r.r && r.r.length > 1 && r.at >= from).forEach(r => { const z = r.r.filter(x => x[1] === 0).sort((a, b) => b[2] - a[2])[0]; if (!z) return; const o = by.get(key(z[0])) || {c:0}; o.n = z[0]; o.c++; by.set(key(z[0]), o); }); return [...by.values()].sort((a, b) => b.c - a.c)[0]; };
  /* his head under the paper crown, the same two pieces of paper as on the ticket (PAPER in parlay.js) */
  const PAPER = [["M-30 -10L-35 -43L-20.5 -31L-9 -51L3 -32L18 -47L24 -15C6 -21 -13 -20 -30 -10Z", "cream"], ["M-31.5 -19.5C-13 -29.5 6 -30 23.300 -24L24 -15C6 -21 -13 -20 -30 -10Z", "ox"]];
  const crowned = n => { const q = STK.base(key(n)), s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 200 200"); s.setAttribute("aria-hidden", "true"); s.innerHTML = key(n) === "penny" ? STK.kit.bust(100, 104, 90, {hat:PAPER, how:"low", shirt:"copper"}) : STK.kit.bust(100, 104, 90, {hat:PAPER, how:"low", hair:q.hair, shirt:q.c}); return s; };
  const title = p => { const n = (p.list.find(m => m.boss) || p.list[0] || {}).n; return p.title || (n ? n + (/s$/i.test(n) ? "'" : "'s") + " ticket" : "Your ticket"); };
  box.replaceChildren(el("h2", "", L.length > 1 ? "Your bozo parlays" : "Your bozo parlay"), h("ol", "bz-l", ...L.slice(0, 4).map(p => { const o = most(p), n = p.g ? p.g[0] : 1, a = h("a", "bz-r", h("span", "", o ? crowned(o.n) : STK.guy("smug", key(p.me || title(p)))), h("span", "", el("b", "", title(p)), el("small", "", "Round " + n + (o ? ". " + o.n + " was it " + (o.c === 1 ? "once" : o.c === 2 ? "twice" : o.c + " times") : p.list.length ? ", " + A.plural(p.list.length, "leg") : ""))), A.ico("next")); a.href = "/parlay"; a.addEventListener("click", () => open(p)); return h("li", "", a); }))); box.hidden = false;
})();
