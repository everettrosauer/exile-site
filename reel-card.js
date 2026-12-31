/* The play of the day on the front page, for somebody who is new: the best touchdown of today runs as a cartoon, silent, again and again, but only while somebody looks at it.
   start.js asks for this file once the block comes near and the page has been quiet for a second. First come the light parts, a still: the stadium, his shirt, the score, his name. Then reel-art.js (118 KB) and the play.
   A phone that is slow, saves data or wants less motion keeps the still. Nobody has scored today: the best of the last night, and it says so. Nothing at all: the block goes away.
   Looks: reel-card.css (start.css keeps the room free). The same words and the same choice as on /reel (reel-brain.js), and a tap opens exactly this play there */
(async function(){
  "use strict";
  const box = document.getElementById("potd"); if (!box || !window.AR || !window.ART) return; const {h} = AR, {el} = EX, $ = k => box.querySelector(".potd__" + k), net = navigator.connection || {}, CALM = AR.CALM.matches, THIN = !!net.saveData || /2g|3g/.test(net.effectiveType || ""), SLOW = CALM || THIN || (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) < 2, DAY = 864e5;
  const bring = src => new Promise((ok, no) => { const s = el("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }), dress = new Promise(ok => { const l = el("link"); l.rel = "stylesheet"; l.href = "/reel-card.css"; l.onload = l.onerror = ok; document.head.append(l); }), away = () => { if (box.getBoundingClientRect().top > innerHeight) box.hidden = true; /* somebody looks at it already: the empty stage stays, the button works */ }, wait = ms => new Promise(ok => setTimeout(ok, ms));
  const get = (a, p) => AR.api(a, p, 6e4).catch(() => null), day = iso => AR.day(Date.parse(iso)), today = AR.day(), mine = AR.store.get("league");
  try { if (!window.RB) await bring("/reel-brain.js"); } catch (_) { return away(); }

  /* the newest day somebody has played on. Football first, it has the touchdowns */
  const on = (s, lg) => (s && s.games || []).filter(g => RB.promise(g) >= 0).map(g => ({g, lg, d:day(g.starts)})), S0 = await Promise.all(["nfl", "nba"].map(lg => get("scores", {league:lg}))); let L = [...on(S0[0], "nfl"), ...on(S0[1], "nba")];
  if (!L.some(x => x.d === today)){ if (S0[1] && S0[1].prev) L.push(...on(await get("scores", {league:"nba", day:S0[1].prev}), "nba")); if (!L.length && S0[0] && S0[0].prev) L.push(...on(await get("scores", {league:"nfl", week:S0[0].prev}), "nfl")); }
  let play = null, all = []; for (const d of [...new Set(L.map(x => x.d))].sort().reverse().slice(0, 3)){
    const D = L.filter(x => x.d === d), two = ["nfl", "nba"].sort((a, b) => mine ? (b === mine) - (a === mine) : 0);
    for (const lg of two){ const G = D.filter(x => x.lg === lg).sort((a, b) => RB.promise(b.g) - RB.promise(a.g)).slice(0, THIN ? 1 : 3); if (!G.length) continue; all = (await Promise.all(G.map(x => get("game", {league:lg, id:x.g.id})))).filter(x => x && x.game).flatMap(x => { try { return RB[lg](x).map(p => Object.assign(p, {game_:x})); } catch (_) { return []; } }); play = RB.order(all.filter(p => p.who && p.k !== "star"), {})[0] || null; if (play) break; }
    if (play){ play.day = d; break; }
  }
  await dress; if (!play) return away(); const p = play;
  if (p.lg === "nfl" && !p.num && !THIN){ const l = await Promise.race([get("players", {league:"nfl"}), wait(2500)]); if (l && l.rows){ const q = RB.nfl(p.game_, l).find(x => x.key === p.key); if (q) Object.assign(p, q); } }

  /* ---------- the still ---------- */
  const A = ART.team(p.away, p.lg), H = ART.team(p.home, p.lg), me = ART.team(p.t, p.lg), late = Date.parse(today) - Date.parse(p.day), when = p.day === today ? "Best of today" : late < 1.5 * DAY ? "Best of last night" : "Best of " + new Date(Date.parse(p.starts || p.day + "T18:00:00Z")).toLocaleDateString("en-US", {weekday:"long", timeZone:"America/New_York"});
  /* the best one can be of this very evening: then the headline above does not say last night */
  const hd = document.querySelector("#chp-1 b"), kase = document.getElementById("kase"); if (hd && p.day === today){ const say = () => { hd.textContent = kase && !kase.hidden ? "Last night and today" : "Today"; }; say(); if (kase) new MutationObserver(say).observe(kase, {attributes:true, attributeFilter:["hidden"]}); }
  const half = (t, a, i) => { const n = h("span", "potd__tm" + (p.was[i] !== p.now[i] ? " is-up" : ""), ART.mark(a, p.lg, !i), el("small", "", a), h("b", "", p.was[i] === p.now[i] ? el("i", "", p.now[i]) : [el("i", "is-old", p.was[i]), el("i", "is-new", p.now[i])])); n.style.setProperty("--c1", t.c1); n.style.setProperty("--n", t.n); return n; };
  AR.dye(box, p.t, p.lg); if (p.lg === "nba") $("t").firstElementChild.firstElementChild.textContent = "Every big shot."; $("a").href = "/reel?p=" + encodeURIComponent(p.key) + "&league=" + p.lg;
  $("bug").replaceChildren(half(A, p.away, 0), h("span", "potd__clk", el("b", "", p.c.t || "Final"), p.c.name ? el("small", "", p.c.name) : null), half(H, p.home, 1)); $("who").replaceChildren(h("span", "potd__tags", el("span", "", when), p.tag && p.tag.k === "gold" ? el("span", "is-gold", p.tag.t) : null), AR.big("potd__n", p.who), el("span", "potd__w", p.say));
  const still = $("s"); still.replaceChildren(h("i", "potd__lamps"), h("i", "potd__crowd"), h("i", "potd__grass"), ART.jersey(p.t, p.num || "", p.lg, RB.last(p.who)), STK.ball(p.lg)); box.classList.add("is-set", "is-td"); $("a").setAttribute("aria-label", (p.lg === "nba" ? "Every big shot. Drawn. " : "Every touchdown. Drawn. ") + when + ": " + p.who + ", " + p.say + ". Watch the reel"); if (SLOW) return;

  /* ---------- the play itself ---------- */
  let near = false, seen = false, S = null, raf = 0, t = 0, was = 0, slow = 0, k = Math.min(1.5, Math.max(1, devicePixelRatio || 1)), told = false; const cv = el("canvas"), how = {};
  const size = () => { const w = box.clientWidth, b = box.clientHeight, wide = w > b * 1.15; Object.assign(how, wide ? {mid:.5, zoom:1, lift:.05} : {mid:.455, zoom:1.1, lift:.052, big:.82}); S.size(w, b, k); };
  const tick = ts => {
    raf = 0; if (!seen || document.hidden || !S){ was = 0; return; } const dt = was ? Math.min(.1, (ts - was) / 1000) : 0; was = ts; t += dt; S.draw(t, how); if (!told && t >= S.td){ told = true; box.classList.add("is-td"); } if (t > S.end + 3.4){ t = 0; told = false; box.classList.remove("is-td"); cv.animate([{opacity:.0}, {opacity:1}], {duration:380}); }
    /* it does not keep up: a softer picture first, then none that moves. The best moment stays */
    if (dt > .03) slow++; else if (slow > 0) slow -= .3; if (slow > 24){ slow = 0; if (k > 1){ k = 1; size(); } else if (dt > .05){ S.draw(S.pic, Object.assign({bare:true}, how)); box.classList.add("is-td"); S = null; return; } } raf = requestAnimationFrame(tick);
  }, run = () => { if (!raf && seen && !document.hidden && S) raf = requestAnimationFrame(tick); };
  const go = async () => { if (near) return; near = true; try { if (!window.REELART) await bring("/reel-art.js"); await Promise.all(["700 100px ExileHead", "800 100px 'ExileHead'"].map(f => document.fonts.load(f))).catch(() => {}); } catch (_) { return; } S = REELART.stage(cv); size(); S.set(p); S.draw(0, how); still.after(cv); box.classList.remove("is-td"); requestAnimationFrame(() => box.classList.add("is-run")); run(); };
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) run(); }, {threshold:.3}).observe(box); new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)){ o.disconnect(); (window.requestIdleCallback || setTimeout)(go, window.requestIdleCallback ? {timeout:2500} : 200); } }, {rootMargin:"60px 0px"}).observe(box);
  document.addEventListener("visibilitychange", run); let z = 0, w0 = box.clientWidth; addEventListener("resize", () => { clearTimeout(z); z = setTimeout(() => { if (S && box.clientWidth !== w0){ w0 = box.clientWidth; size(); S.draw(t, how); } }, 150); }); window.POTD = {get t(){ return t; }, get st(){ return S; }, play:p, get seen(){ return seen; }};
})();
