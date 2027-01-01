/* The boost: a battery with three cells. Every daily game somebody finishes fills one, three are a bolt, and the bolt goes on a slip of the same day: double for every pick.
     BST.cell(n, of, o)     the battery alone, an <svg>. o.fresh: the last cell fills while you look. o.small: without the fine lines, good from 30 px
     BST.bolt()             the bolt alone, an <svg>
     BST.row(b, {where})    one row of 72 px. b is `boost` from the answer of "me", "slips" or "score". null when there is nothing to say, also without b
          "card"   under the punch card of /games
          "prize"  in the box that every daily game shows at its end: the cell of this game fills, and the game that charged it opens the big moment by itself
          "slip"   on /slips while it is not charged yet
     BST.full(b)            the big moment, once a day (store "boost_seen", nobody else writes it). It waits for whatever else is open. Says false when it was there today already
     BST.next(b)            the next daily game that is still open today, from AR.GAMES, or null. b.next (its key) wins
   Loaded late, by whoever has a `boost` in the answer. It brings boost.css along: a row keeps its place until that is there. Store "boost_in": {day, keys}, what this phone finished today */
(function(){
  "use strict";
  const {el} = EX, h = AR.h, ico = AR.ico, nap = ms => new Promise(z => setTimeout(z, ms));
  const SEVEN = AR.GAMES.filter(g => g.kind === "daily" && g.k !== "cards").map(g => g.k), NINE = SEVEN.concat("perfect", "blind"), SHORT = {mystery:"Mystery", wrongguy:"Wrong Guy", grid:"The grid", higher:"Higher", path:"Career path", huddle:"Huddle", five:"15 coins", perfect:"Perfect season", blind:"Blind rank"};
  const UPS = [1, 1, 4, 8, 16, 32, 64], OLD = [1, 1, 3, 6, 10, 20, 40], WORD = ["No", "One", "Two", "Three", "Four", "Five", "Six"], word = n => WORD[n] || String(n);
  const up = (b, n) => (b && b.pays && b.pays[n]) || (AR.UPS || UPS)[n], was = n => (AR.PAYS || OLD)[n], until = b => AR.time((b && b.until) || AR.nextDay());
  let css = false; { const c = el("link"); c.rel = "stylesheet"; c.href = "/boost.css"; c.onload = c.onerror = () => { css = true; document.querySelectorAll(".btr.is-wait").forEach(n => { n.classList.remove("is-wait"); n.removeAttribute("style"); }); }; document.head.append(c); }

  /* ---------- the drawing. Like every picture of the site: one shape three times (STK.show.it), a light edge up left, a dark side down right, no outline. The colors come along in every one of them, so it can also go on a picture ---------- */
  const {it} = STK.show, bx = STK.kit.box;
  const svg = (box, inner, cls) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", box); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.setAttribute("class", cls); s.innerHTML = inner; return s; };
  const ZAP = "M43 5 11 45Q9 48 13 48H29L20 73Q18 80 24 75L56 34Q59 30 54 30H37L48 8Q50 0 43 5Z", bolt = () => svg("-7 -7 79 95", it(ZAP, "brass", 1.1), "btrz");
  function cell(n, of, o){
    of = of || 3; o = o || {}; n = Math.max(0, Math.min(of, Number(n) || 0)); const gap = 4, w = (80 - gap * (of - 1)) / of, late = i => o.fresh && i === n - 1, one = i => bx(21 + i * (w + gap), 29, w, 34, 5), none = i => `<path d="${one(i)}" fill="#2f6049" opacity=".6"/>`;
    return svg("0 0 134 92", it(bx(104, 34, 21, 24, 5), "brass", .8) + it(bx(9, 17, 104, 58, 15), n < of ? "cream" : "brass", .8) + `<path d="${bx(16, 24, 90, 44, 9)}" fill="#12291f"/>`
      + Array.from({length:of}, (_, i) => i < n ? (late(i) ? none(i) : "") + `<g class="btrc__on${late(i) ? " is-new" : ""}">${it(one(i), "brass", .5)}</g>` : none(i)).join("")
      + (n >= of ? `<g class="btrc__z${o.fresh ? " is-new" : ""}"><g transform="translate(29 3) scale(1.03)">${it(ZAP, "cream")}</g></g>` : ""), "btrc" + (o.small ? " btrc--s" : ""));
  }

  /* ---------- which one is next ---------- */
  const here = () => { const k = location.pathname.replace(/\/$/, "").slice(1); return NINE.includes(k) ? k : ""; };
  const mark = k => { const day = AR.day(), s = AR.store.get("boost_in") || {}, keys = s.day === day ? s.keys || [] : []; if (k && !keys.includes(k)) AR.store.set("boost_in", {day, keys:keys.concat(k)}); };
  const in_ = () => { const day = AR.day(), of = s => s && s.day === day && s.keys || [], p = AR.store.get("pocket") || {}; return new Set([].concat(of(AR.store.get("punched")), of(AR.store.get("boost_in")), Object.keys((p.days || {})[day] || {}), here())); };
  /* the same order as the bar under a result (today.js), so the two never name different games */
  const next = b => { const k = b && b.next && (b.next.k || b.next), g = k && AR.GAMES.find(x => x.k === k); if (g) return g; const have = in_(), i = SEVEN.indexOf(here()), to = (AR.three ? AR.three() : []).concat(SEVEN.slice(i + 1).concat(SEVEN.slice(0, i + 1), "perfect", "blind")).find(x => !have.has(x)); return AR.GAMES.find(x => x.k === to) || null; };
  const way = g => g.path + (g.k === "blind" ? "" : "?league=" + AR.league());

  /* ---------- the row ---------- */
  const link = (href, cls, ...kids) => { const a = h("a", cls, ...kids); a.href = href; return a; };
  const gold = t => el("em", null, t), use = () => link("/slips?boost=1", "btn btn--small btr__go", "Use it");
  function row(b, o){
    if (!b || typeof b !== "object") return null; const where = o && o.where || "card", need = Number(b.need) || 3, n = Math.max(0, Math.min(need, Number(b.done) || 0)), left = need - n, prize = where === "prize", pay = ["pays ", gold(up(b, 3) + "x"), ", not " + was(3) + "x."];
    if (prize) mark(here()); const draw = (tag, cls, ...kids) => { const x = tag === "a" ? link(...kids.splice(0, 1), "btr " + cls, ...kids) : h("div", "btr " + cls, ...kids); if (!css){ x.classList.add("is-wait"); x.style.cssText = "height:" + (/is-used/.test(cls) ? 44 : 72) + "px;overflow:hidden;visibility:hidden"; } return x; }, art = x => h("span", "btr__a", x), text = (t, s) => h("span", "btr__t", h("b", null, ...t), s ? " " : null, s ? h("small", null, ...s) : null);
    if (b.have){ const x = draw("div", "is-full" + (prize ? " btr--in" : ""), art(cell(need, need, {fresh:prize})), text([prize ? "Boost charged." : "Boost ready."], ["Use it before " + until(b) + "."]), where === "slip" ? null : use()); if (prize){ eye(x); setTimeout(() => x.isConnected && full(b), 1900); } return x; }
    if (b.used) return prize ? null : draw("div", "is-used", art(cell(0, need, {small:true})), text(["Boost used. Next one tomorrow."]));
    if (!left) return null;      /* a fourth game: this one did not charge it, and the answer of "score" does not say what became of the boost */
    if (where === "slip"){ const a = draw("a", "", "/games", art(cell(n, need)), text(["Charge a boost."], [left + " more daily " + (left === 1 ? "game" : "games") + "."]), ico("next")); a.setAttribute("aria-label", "Charge a boost. " + left + " more daily " + (left === 1 ? "game" : "games") + ". " + n + " of " + need + " are in"); return a; }
    const g = next(b), lead = [gold(n + " of " + need + "."), " "], more = n ? word(left) + " more " + (left === 1 ? "game" : "games") : "Any " + word(left).toLowerCase() + " games";
    if (prize){ const go = link(g ? way(g) : "/games", "btn btn--small btr__n", h("span", "btr__ns", AR.sticker(g ? g.k : "mystery")), el("i", null, "Next"), h("span", "btr__nt", el("small", null, "Next game"), el("b", null, g ? SHORT[g.k] || g.name : "Pick one")));      /* a phone: the sticker and one word. Where there is room: its name (boost.css) */ go.setAttribute("aria-label", "Next game: " + (g ? g.name : "pick one")); const x = draw("div", "btr--in", art(cell(n, need, {fresh:n > 0})), text([...lead, more], ["and your next slip ", ...pay]), go); eye(x); return x; }
    const a = draw("a", "", g ? way(g) : "/games", art(cell(n, need)), text([...lead, more + (left === 1 ? " charges" : " charge") + " your boost."], ["Your next slip ", ...pay]), ico("next")); a.setAttribute("aria-label", a.textContent.trim() + (g ? " Next up: " + g.name : "")); return a;
  }
  /* the cell fills when somebody sees it, not far below the screen */
  function eye(x){ if (AR.CALM.matches || !window.IntersectionObserver) return x.classList.add("is-seen"); const w = new IntersectionObserver(([e]) => { if (!e.isIntersecting || x.classList.contains("is-wait")) return; w.disconnect(); setTimeout(() => { x.classList.add("is-seen"); AR.snd("coin", {pitch:1.1, vol:.5}); AR.buzz(12); }, 380); }, {threshold:.6}); w.observe(x); }

  /* ---------- the moment: the last cell, a shake, the bolt, and the ladder turns ---------- */
  let busy = false; const clear = () => !document.querySelector("dialog[open],.boom");
  async function full(b, o){
    const day = AR.day(); if (busy || (!(o && o.again) && AR.store.get("boost_seen") === day)) return false; busy = true;
    for (let i = 0; i < 60 && !(css && clear()); i++) await nap(300); if (!clear()){ busy = false; return false; } AR.store.set("boost_seen", day);
    let fast = AR.CALM.matches; const rest = async ms => { const t0 = performance.now(); while (!fast && performance.now() - t0 < ms) await nap(Math.min(40, ms)); }, need = Number(b && b.need) || 3, art = cell(need, need, {fresh:!fast}), z = bolt(), picks = [2, 3, 4, 5, 6];
    const steps = picks.map(n => h("span", "btrf__c", el("small", null, n + " picks"), h("span", "btrf__n", el("i", null, was(n) + "x"), el("b", null, up(b, n) + "x")), el("s", null, was(n) + "x"))), box = h("dialog", "btrf" + (fast ? " is-end" : "")), x = AR.btnIco("x", "", "btrf__x", () => box.close()), t = AR.loud(el("h2", "btrf__t"), "Boost charged"); x.setAttribute("aria-label", "Close"); t.id = "btrf-t"; box.setAttribute("aria-labelledby", t.id);
    const go = link("/slips?boost=1", "btn btn--loud btn--wide btrf__go", "Use it on a slip"), later = AR.btn("Later", "btn btn--ghost btn--wide", () => box.close()), ladder = h("div", "btrf__l", ...steps); ladder.setAttribute("aria-hidden", "true");
    box.append(h("div", "btrf__in", x, h("div", "btrf__s", el("i", "btrf__r"), h("span", "btrf__b", art), h("span", "btrf__z", z), ...Array.from({length:10}, (_, i) => { const s = el("i", "btrf__k"); s.style.setProperty("--a", i * 36 + 12 + "deg"); return s; })), t, el("p", "btrf__p", "Double for every pick. One slip, today only."), ladder, el("p", "sr", picks.map(n => n + " right pays " + up(b, n) + "x, not " + was(n) + "x").join(". ") + "."), h("div", "btrf__a", go, later)), el("i", "btrf__f"));
    document.body.append(box); box.addEventListener("close", () => { fast = true; box.remove(); busy = false; }); box.showModal(); box.tabIndex = -1; box.focus({preventScroll:true}); AR.speak("Boost charged. Double for every pick. One slip, today only."); const at = c => { if (box.open) box.classList.add(c); };
    if (fast) return true; box.addEventListener("pointerdown", e => { if (!e.target.closest("a,button")) fast = true; });      /* a tap goes to the end */
    await rest(520); if (!box.open) return true; at("is-fill"); AR.snd("coin", {pitch:1.2, vol:.8}); AR.buzz(16); await rest(460); at("is-shake"); for (let i = 0; i < 4 && !fast; i++){ AR.snd("tick", {pitch:.8 + i * .22, vol:.8}); AR.buzz(10); await rest(110); }
    if (!box.open) return true; at("is-zap"); AR.snd("win"); AR.buzz([30, 40, 70]); await rest(760);
    for (const [i, s] of steps.entries()){ if (!box.open) return true; s.classList.add("is-on"); if (!fast){ AR.snd("tick", {pitch:.9 + i * .16, vol:.9}); AR.buzz(8); } await rest(210); } await rest(240); at("is-end"); return true;
  }
  window.BST = {cell, bolt, row, full, next, NINE};
})();
