/* The day of the seven daily games. Two things:
   1. The bar under every result: how many of the seven are in, and one button to the next one. Nobody scrolls through three screens to find it.
   2. After the seventh: the day itself. The sun comes up a little with every game, the points are counted, and there is a picture for the chat.
        TODAY.show()          opens it again (the punch card on /games does)
        TODAY.worth(k, p)     what a result counts here, 0 to 100: the same rule as S7.worth in seven-brain.js, so 512 here is 512 at the table of /seven
   What is left stands under it: the worst one can still be fixed (the other league is open and the better one counts), the pack, the pick for tonight, the table.
   Loads after pocket.js and before the page's own script: it sits on AR.next, which each of the seven calls when it is over, also after a reload.
   Store "perfects": {last:"2026-12-28", run:3, n:12, best:541, was:498}  days with all seven, in a row, all of them, the best one and the best one before it. */
(function(){
  "use strict";
  const {el} = EX, h = AR.h, ico = AR.ico, SEVEN = AR.GAMES.filter(g => g.kind === "daily" && g.k !== "cards"), LG = ["nfl", "nba"], nap = ms => new Promise(z => setTimeout(z, ms));
  const link = (href, cls, ...kids) => { const a = h("a", cls, ...kids); a.href = href; return a; }, SHORT = {mystery:"Mystery", wrongguy:"Wrong Guy", grid:"The grid", higher:"Higher", path:"Career path", huddle:"Huddle", five:"15 coins"};
  const worth = (g, p) => Math.max(0, Math.min(100, Math.round(g === "grid" ? p / 9 : g === "higher" ? p / 2 : Number(p) || 0)));
  /* the day so far. The better league counts. k: the game that was over a second ago, its result may still be on the way */
  const read = async k => { let me = null; try { me = await AR.arcade("me"); } catch (_) {} const p = me && me.played || {}, list = SEVEN.map(g => { const v = LG.map(l => (p[g.k] || {})[l]).filter(x => x !== undefined && x !== null); return {g, lg:LG.filter(l => (p[g.k] || {})[l] !== undefined && (p[g.k] || {})[l] !== null), in:v.length > 0 || g.k === k, late:!v.length && g.k === k, pts:v.length ? Math.max(...v.map(x => worth(g.k, x))) : 0}; }); return {me, list, n:list.filter(x => x.in).length, sum:list.reduce((a, x) => a + x.pts, 0)}; };

  /* ---------- the bar ---------- */
  const ring = (n, all) => { const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 48 48"); s.setAttribute("aria-hidden", "true"); for (let i = 0; i < all; i++){ const a = i / all * 2 * Math.PI - Math.PI / 2 + .1, b = (i + 1) / all * 2 * Math.PI - Math.PI / 2 - .1, q = document.createElementNS(NS, "path"), at = x => (24 + 20 * Math.cos(x)).toFixed(2) + " " + (24 + 20 * Math.sin(x)).toFixed(2); q.setAttribute("d", "M" + at(a) + "A20 20 0 0 1 " + at(b)); if (i < n) q.setAttribute("class", i === n - 1 ? "is-on is-now" : "is-on"); s.append(q); } return s; };
  let up = null;      /* the bar that is on now, and the result it belongs to */
  const down = () => { if (!up) return; up.n.remove(); up.eye.disconnect(); if (up.low) up.low.disconnect(); clearTimeout(up.t); up = null; document.body.classList.remove("has-tdb"); };
  async function bar(k, at){
    const d = await read(k); if (!at.isConnected) return; down(); const all = d.n >= SEVEN.length, i = SEVEN.findIndex(g => g.k === k), to = all ? null : SEVEN.slice(i + 1).concat(SEVEN.slice(0, i)).find(g => !d.list.find(x => x.g === g).in);
    const go = all ? h("button", "btn tdb__go is-gold", h("span", "tdb__s", STK.trophy()), h("span", "tdb__t", el("small", null, "Seven for seven"), el("b", null, "See your day")), ico("next")) : link(to.path + "?league=" + AR.league(), "btn is-go tdb__go", h("span", "tdb__s", AR.sticker(to.k)), h("span", "tdb__t", el("small", null, SEVEN.length - d.n === 1 ? "The last one" : "Next up"), el("b", null, SHORT[to.k] || to.name)), ico("next"));
    if (all){ go.type = "button"; go.addEventListener("click", () => show()); } else go.setAttribute("aria-label", "Next up: " + to.name);
    const n = h("div", "tdb" + (all ? " is-all" : ""), h("div", "tdb__in", h("span", "tdb__n", ring(d.n, SEVEN.length), el("b", null, String(d.n))), go)); n.setAttribute("role", "region"); n.setAttribute("aria-label", d.n + " of " + SEVEN.length + " daily games played"); n.querySelector(".tdb__n").setAttribute("aria-hidden", "true");
    document.body.append(n); document.body.classList.add("has-tdb");
    /* it goes when the result goes (another round of Higher, a new league), and hides while the tiles that say the same are on the screen */
    const eye = new ResizeObserver(() => { if (!at.isConnected || !at.offsetWidth) down(); }); eye.observe(at); let low = null; if (window.IntersectionObserver){ low = new IntersectionObserver(([e]) => n.classList.toggle("is-off", e.isIntersecting && !all), {threshold:.55}); low.observe(at); } up = {n, eye, low, t:0};
    if (all && AR.store.get("perfect_day") !== AR.day()) wait(3400);
  }
  /* The seventh is in: the day opens by itself. Whoever is busy with the result opens it with the button */
  const wait = ms => { if (!up) return; const mine = up, stop = () => { clearTimeout(mine.t); }, on = {passive:true, once:true, capture:true}; mine.t = setTimeout(() => { ["pointerdown", "keydown", "wheel"].forEach(t => removeEventListener(t, stop, {capture:true})); if (up === mine && !document.querySelector("dialog[open],.boom")) show(); }, ms); ["pointerdown", "keydown", "wheel"].forEach(t => addEventListener(t, stop, on)); };
  const was = AR.next; AR.next = (k, o) => { const n = was(k, o); if (SEVEN.some(g => g.k === k)){ down(); setTimeout(() => bar(k, n), 700); } return n; };

  /* ---------- the day ---------- */
  const SAY = [[640, "Unfair. Somebody check that phone."], [540, "Smarter than the whole group chat."], [440, "Good " + (H => H < 12 ? "morning" : H < 18 ? "afternoon" : "night")(new Date(AR.now()).getHours()) + " to you and nobody else."], [330, "Solid. The coffee did most of it."], [200, "Seven for seven. We never said seven good ones."], [0, "You showed up. That was the hard part."]];
  const words = d => { const s = d.list.slice().sort((a, b) => b.pts - a.pts), top = s[0], low = s[s.length - 1]; return {verdict:SAY.find(x => d.sum >= x[0])[1], best:low.pts >= 80 ? ["Not one bad one in there."] : ["Best one: " + SHORT[top.g.k] + ".", "We do not talk about " + SHORT[low.g.k] + "."]}; };
  const book = sum => { const day = AR.day(), p = AR.store.get("perfects") || {}, eve = AR.day(Date.parse(day + "T17:00:00Z") - 864e5); if (p.last === day){ if (sum > (p.best || 0)) AR.store.set("perfects", Object.assign(p, {best:sum})); return p; } const q = {last:day, run:p.last === eve ? (p.run || 0) + 1 : 1, n:(p.n || 0) + 1, best:Math.max(p.best || 0, sum), was:p.best || 0}; AR.store.set("perfects", q); return q; };
  const packs = () => { const l = AR.store.get("locker") || {}; return (l.day >= AR.day() ? 0 : 1) + (Number(l.extra) || 0); };      /* the shape is on top of cards.js */
  let open = false;
  async function show(){
    if (open) return; open = true; let d = await read(); for (let i = 0; i < 3 && d.n < SEVEN.length; i++){ await nap(500); d = await read(); }      /* the last result may still be on its way */
    if (d.n < SEVEN.length){ open = false; AR.toast(d.me ? "One of the seven is still on its way." : "Your day did not load. Look again in a minute."); return; }
    const first = AR.store.get("perfect_day") !== AR.day(), p = book(d.sum), w = words(d), me = d.me || {}, calm = AR.CALM.matches, flame = me.flame && me.flame.days || 1, better = p.was && d.sum > p.was; AR.store.set("perfect_day", AR.day());
    const date = new Date(AR.day() + "T12:00:00Z").toLocaleDateString("en-US", {weekday:"long", month:"long", day:"numeric", timeZone:"UTC"}), num = el("b", null, calm ? String(d.sum) : "0"), stops = d.list.map((x, i) => { const n = h("span", "tdy__g", AR.sticker(x.g.k), el("b", null, String(x.pts))); const t = Math.PI * (1 - i / 6); n.style.setProperty("--x", Math.cos(t).toFixed(4)); n.style.setProperty("--y", Math.sin(t).toFixed(4)); if (x.pts >= 80) n.classList.add("is-top"); return n; });
    const guy = h("span", "tdy__guy", AR.guy({id:me.me && me.me.id || "x", me:true}, "smug")), sky = h("div", "tdy__sky", h("div", "tdy__w", h("i", "tdy__rays"), h("i", "tdy__sun")), ...stops, guy); sky.setAttribute("role", "img"); sky.setAttribute("aria-label", d.list.map(x => x.g.name + " " + x.pts).join(", "));
    const fact = (art, n, t) => h("span", "tdy__f", art, h("span", null, el("b", null, n), el("small", null, t)));
    const facts = h("div", "tdy__fs", flame > 1 ? fact(STK.flame(flame), String(flame), "days in a row") : null, p.run > 1 ? fact(STK.trophy(), String(p.run), "perfect in a row") : fact(STK.trophy(), p.n === 1 ? "The first" : String(p.n), p.n === 1 ? "of many" : "perfect days"), me.level ? fact(STK.level(me.level.n), "Level " + me.level.n, me.level.name) : null);
    const cells = [d.list.map(x => x.pts >= 80 ? "g" : x.pts >= 40 ? "y" : "x")], send = AR.shareBtn("Show the chat", "btn btn--loud btn--wide tdy__go is-go", {url:location.origin + "/games", text:() => "All seven today. " + d.sum + " of 700.\n" + d.list.map(x => x.pts >= 80 ? "\u{1F7E9}" : x.pts >= 40 ? "\u{1F7E8}" : "\u2B1B").join("") + "\n" + w.verdict, poster:{over:date, sticker:STK.trophy(), stickerH:250, cells, title:"Perfect day", sub:d.sum + " of 700. " + w.verdict, tone:"gold"}});
    const T = AR.store.get("seven"), sits = !!(T && T.T && Object.keys(T.T).length), low = d.list.slice().sort((a, b) => a.pts - b.pts)[0], other = low.pts < 80 && LG.find(l => !low.lg.includes(l)), left = [other ? [low.g.path + "?league=" + other, AR.sticker(low.g.k), "Fix " + SHORT[low.g.k], "The " + other.toUpperCase() + " one is open"] : null, sits ? ["/seven", AR.sticker("seven"), "Your table", "Who goes on the raft?"] : null, packs() ? ["/cards", AR.sticker("cards"), "Free pack", "Rip it"] : null, !((AR.store.get("pocket") || {}).turns || []).some(t => !t.result) ? ["/streak", AR.sticker("streak"), "Tonight's pick", "Call one"] : null, sits ? null : ["/seven", AR.sticker("seven"), "The table", "Beat the chat"]].filter(Boolean).slice(0, 3);
    const clock = el("b"), box = h("dialog", "tdy" + (first && !calm ? " is-new" : " is-calm")), x = AR.btnIco("x", "", "tdy__x", () => box.close()); x.setAttribute("aria-label", "Close");
    box.append(h("div", "tdy__in", x, el("p", "tdy__d", date), AR.loud(el("h2", "tdy__t"), "Perfect day"), sky, h("p", "tdy__n", num, el("small", null, "of 700"), better ? el("em", null, "Your best day") : null), h("p", "tdy__v", el("b", null, w.verdict), ...w.best.flatMap(t => [" ", el("span", null, t)])), facts, h("div", "tdy__a", send, h("div", "tdy__l", ...left.map(([to, art, a, b]) => link(to, "tdy__k", art, h("span", null, el("b", null, a), el("small", null, b))))), h("p", "tdy__c", "New seven in ", clock))));
    box.setAttribute("aria-label", "Perfect day. " + d.sum + " of 700. " + w.verdict); document.body.append(box); AR.count(clock, AR.nextDay()); box.addEventListener("close", () => { box.remove(); open = false; }); box.showModal(); box.focus(); AR.speak("Perfect day. " + d.sum + " of 700. " + w.verdict);
    if (!first || calm){ num.textContent = String(d.sum); sky.style.setProperty("--up", 7); return; }
    /* seven notes up, the sun a step with each */
    let sum = 0; sky.style.setProperty("--up", 0); await nap(620); for (const [i, g] of d.list.entries()){ if (!box.open) return; stops[i].classList.add("is-on"); sky.style.setProperty("--up", i + 1); AR.snd("coin", {pitch:.8 + i * .1, vol:.7}); AR.buzz(12); const a = sum; sum += g.pts; AR.roll(num, a, sum); await nap(235); }
    await nap(420); if (!box.open) return; box.classList.add("is-full"); AR.snd("win"); AR.buzz([20, 40, 30, 40, 60]); AR.confetti(190, ["#FFD25E", "#FFFFFF", "#FF9F68", "#A9BAFF", "#45E7A2"]);
  }
  window.TODAY = {show, worth, read, SHORT};
})();
