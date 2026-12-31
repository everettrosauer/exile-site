/* NBA night on the front page (COURT), for somebody who picked the NBA while nothing of the NBA can be picked: the floor with the lights on, the best game of tonight on the cube above it,
   and one man of that game, drawn, who goes up for it again and again. Under it the other games of tonight. start.js asks for this file only then (courtside), everybody else never loads it.
     const n = COURT.show(node, {games, men, home})     draws into the node. games: the rows of the scoreboard, men: lines of tonight's board (who he is, his shirt), home: the small one for somebody who is back
     n.put(games)                                       the scores moved
   The floor is ART.court (art2.js), the man is FIG (figure.js). When one of them does not come, the cube and the games stand there alone. */
(function(){
  "use strict"; if (window.COURT) return;
  const {el} = EX, {h, ico} = AR, CALM = () => AR.CALM.matches, GAME = x => "/game?id=" + encodeURIComponent(x.id) + "&league=nba";
  const CSS = `.ct{position:relative;display:grid;gap:10px;min-width:0}
.ct__s{position:relative;display:block;height:var(--cth,262px);overflow:hidden;isolation:isolate;border-radius:18px;background:linear-gradient(#16241e,#223029 52%,#7d614c 53%,#604837);box-shadow:0 0 0 1px rgba(186,168,138,0.45),0 24px 44px -20px rgba(1,4,2,0.57);color:#fdf6e6;text-decoration:none;--mx:72%;--a-floor:#917f60;--a-paint:#293730;--a-line:#efebe3}
.ct__f{position:absolute;inset:0}.ct__f>svg{position:absolute;left:50%;bottom:-6%;width:max(100%,calc(var(--cth,262px)*2.05));height:auto;transform:translateX(-50%)}
.ct__l{position:absolute;top:-14%;width:34%;height:120%;background:linear-gradient(rgba(236,228,214,0.5),rgba(236,228,214,0.08) 62%,transparent);clip-path:polygon(42% 0,58% 0,100% 100%,0 100%);transform-origin:50% 0;mix-blend-mode:screen;pointer-events:none}.ct__l--a{left:4%;rotate:-13deg}.ct__l--b{right:4%;rotate:13deg}
.ct.mv .ct__l--a{animation:ct-l 5.6s ease-in-out infinite alternate}.ct.mv .ct__l--b{animation:ct-l 6.8s ease-in-out infinite alternate-reverse}@keyframes ct-l{to{rotate:0deg}}
.ct__s::after{content:"";position:absolute;left:0;right:0;bottom:0;height:46%;background:linear-gradient(transparent,rgba(14,33,25,0.72));pointer-events:none}.ct__sh{position:absolute;left:var(--mx,60%);bottom:5%;width:26%;height:7%;translate:-50% 0;border-radius:50%;background:radial-gradient(rgba(21,13,8,0.6),transparent 70%)}
.ct__m{position:absolute;left:var(--mx,60%);bottom:7%;height:80%;aspect-ratio:.86;translate:-50% 0;filter:drop-shadow(0 10px 14px rgba(1,4,2,0.27))}.ct__m svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.ct__h{position:absolute;left:calc(var(--mx,60%) - var(--hx,22%));top:var(--hy,-3%);height:47%;aspect-ratio:240/236;translate:-50% 0;filter:drop-shadow(0 8px 12px rgba(1,4,2,0.3))}.ct__h svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.ct__c{position:absolute;z-index:2;left:12px;top:12px;min-width:112px;padding:7px 11px 8px;border-radius:14px;background:#0e2119;box-shadow:inset 0 0 0 1px rgba(250,243,226,0.2),0 12px 22px rgba(3,15,9,0.4);font-family:"ExileHead",sans-serif;font-weight:800}
.ct__c small{display:flex;align-items:center;gap:9px;padding-left:3px;margin-bottom:3px;font-size:13px;letter-spacing:.02em;color:#c9b79b;white-space:nowrap}.ct__r{display:grid;grid-template-columns:26px 1fr auto;align-items:center;gap:7px;font-size:23px;line-height:1.12}.ct__r .art{width:24px;height:24px}.ct__r b{font-weight:800;text-align:right}.ct__r.is-low{opacity:.72}
.ct__w{position:absolute;z-index:2;left:12px;bottom:11px;max-width:52%;font:700 clamp(1.2rem,5.6vw,1.7rem)/.9 "ExileHead",sans-serif;text-transform:none;text-shadow:none}.ct__w small{display:block;margin-top:5px;font:600 13px/1.25 "ExileText",sans-serif;text-transform:none;letter-spacing:0}
.ct__g{display:flex;gap:8px;margin:0 calc(-1*var(--pad));padding:2px var(--pad);overflow-x:auto;scrollbar-width:none;scroll-snap-type:x proximity}.ct__g::-webkit-scrollbar{display:none}.ct--home .ct__g{margin:0;padding:2px 18px}
.ct__g a{flex:none;display:grid;grid-template-columns:22px auto 22px;align-items:center;gap:0 7px;min-height:50px;padding:5px 12px;border-radius:14px;background:rgba(20,51,38,0.82);box-shadow:inset 0 0 0 1px rgba(160,187,174,0.34);color:#fbf6eb;text-decoration:none;font:800 17px/1 "ExileHead",sans-serif;text-align:center;scroll-snap-align:center}.ct__g .art{width:22px;height:22px}.ct__g small{grid-column:1/-1;font:600 13px/1.1 "ExileText",sans-serif;color:#d4cec1;white-space:nowrap}.ct__g a:active{transform:translateY(1px)}
@media (min-width:1000px){.ct{gap:16px}.ct__s{border-radius:18px}.ct__c{left:22px;top:22px;min-width:176px;padding:11px 16px 12px}.ct__c small{font-size:16px}.ct__r{grid-template-columns:34px 1fr auto;font-size:32px}.ct__r .art{width:32px;height:32px}.ct__w{left:24px;bottom:20px;font-size:2.2rem}.ct__w small{font-size:15px}.ct__g{margin:0;padding:2px 0;flex-wrap:nowrap}}
@media (max-width:999px) and (max-height:719px){.ct{gap:8px}.ct__c{padding:5px 10px 6px}.ct__r{font-size:20px}}
@media (prefers-reduced-motion:reduce){.ct *{animation:none!important}}.calm .ct *{animation:none!important}`;
  const last = n => String(n || "").split(" ").slice(1).filter(x => !/^(Jr|Sr|I{2,3}|IV)\.?$/.test(x)).join(" ") || String(n || "");
  const get = (u, ok) => new Promise((yes, no) => { if (ok()) return yes(); const s = el("script"); s.src = u; s.onload = yes; s.onerror = no; document.head.append(s); });
  /* the game to look at: one that is on, late and close. Then the next one, then the last one that ended */
  const heat = x => { const q = Number((/(\d)(?:st|nd|rd|th)/.exec(x.clock || "") || [])[1]) || (/OT/.test(x.clock || "") ? 5 : 1); return q * 6 - Math.abs((x.home.score || 0) - (x.away.score || 0)); };
  const sort = l => { const on = l.filter(x => x.state === "in").sort((a, b) => heat(b) - heat(a)), pre = l.filter(x => x.state === "pre").sort((a, b) => Date.parse(a.starts) - Date.parse(b.starts)), end = l.filter(x => x.state === "post"); return on.concat(pre, end); };
  const when = x => x.state === "in" ? EX.clockShort(x.clock) : x.state === "post" ? "Final" : AR.time(x.starts);
  function show(n, o){
    if (!document.getElementById("ct-css")){ const s = el("style"); s.id = "ct-css"; s.textContent = CSS; document.head.append(s); }
    const floor = h("span", "ct__f"), cube = h("span", "ct__c"), man = h("span", "ct__m"), hoop = h("span", "ct__h"), who = h("b", "ct__w"), stage = h("a", "ct__s", floor, h("i", "ct__l ct__l--a"), h("i", "ct__l ct__l--b"), hoop, h("i", "ct__sh"), man, cube, who), rail = h("div", "ct__g"), box = h("div", "ct" + (o.home ? " ct--home" : ""), stage, rail); [floor, man, hoop].forEach(x => x.setAttribute("aria-hidden", "true")); rail.setAttribute("role", "group"); rail.setAttribute("aria-label", "NBA games tonight");
    try { floor.append(ART.court()); hoop.append(ART.hoop()); } catch (_) {}
    let star = "", fig = null, him = null;
    /* the best known man of the game on the cube: from the scoreboard, else from the board of tonight. Early in the morning nobody is known yet: a man without a name in the shirt of the home team */
    async function hero(x){
      const s = (x.stars || [])[0], up = s && (x.stars || []).find(q => (x.home.score || 0) > (x.away.score || 0) ? q.t === x.home.t : q.t === x.away.t) || s, l = (o.men || []).find(q => q.card && (q.card.t === x.home.t || q.card.t === x.away.t)), p = up ? {id:up.id, t:up.t, name:up.name} : l ? {id:l.pid, t:l.card.t, num:l.card.n, pos:l.card.pos, name:l.who} : {id:"nobody" + x.home.t, t:x.home.t, num:"1", pos:"F", name:""}, say = up && x.state !== "pre" ? up.line : "";
      who.replaceChildren(last(p.name), ...(say ? [el("small", null, say)] : [])); if (star === p.id) return; star = p.id;
      try { await get("/figure.js", () => window.FIG); if (!p.num){ const L = await FIG.learn([{id:p.id, lg:"nba", name:p.name}]), q = [].concat(L || [])[0]; if (q) Object.assign(p, q.p || q, {t:p.t, name:p.name}); } if (star !== p.id) return; him = p; fig = FIG.svg(p, {lg:"nba", pose:"dunk", key:"court"}); fig.setAttribute("preserveAspectRatio", "xMidYMax meet"); man.replaceChildren(fig); } catch (_) {}
    }
    function put(list){
      const L = sort(list || []), x = L[0]; if (!x) return; box.on = L.filter(g => g.state === "in").length; const row = (s, o_) => h("span", "ct__r" + (x.state === "post" && s.score < o_.score ? " is-low" : ""), ART.mark(s.t, "nba"), el("span", null, s.t), el("b", "n", x.state === "pre" ? s.rec || "" : String(s.score)));
      stage.href = GAME(x); stage.setAttribute("aria-label", ART.team(x.away.t, "nba").nick + " at " + ART.team(x.home.t, "nba").nick + ", " + (x.state === "pre" ? when(x) : x.away.score + " to " + x.home.score + ", " + when(x))); cube.replaceChildren(h("small", null, x.state === "in" ? el("i", "livedot") : ico("clock"), x.state === "in" ? when(x) : x.state === "post" ? "Final" : AR.near(x.starts)), row(x.away, x.home), row(x.home, x.away)); hero(x);
      const x0 = rail.scrollLeft; rail.replaceChildren(...L.slice(1).map(g => { const a = h("a", "", ART.mark(g.away.t, "nba"), el("span", "n", g.state === "pre" ? g.away.t + " " + g.home.t : g.away.score + " " + g.home.score), ART.mark(g.home.t, "nba"), el("small", null, when(g))); a.href = GAME(g); a.setAttribute("aria-label", ART.team(g.away.t, "nba").nick + " at " + ART.team(g.home.t, "nba").nick + ", " + (g.state === "pre" ? "" : g.away.score + " to " + g.home.score + ", ") + when(g)); return a; })); rail.hidden = L.length < 2; rail.scrollLeft = x0;
    }
    /* he goes up every four seconds while somebody looks, eight times, then he stands still: a phone on the table does no work */
    let left = 8, t = 0; const up = () => { clearTimeout(t); if (!box.classList.contains("mv") || !left) return; if (fig && window.FIG && !document.hidden){ left--; FIG.play(fig, him, {lg:"nba", pose:"dunk", key:"court"}); } t = setTimeout(up, 4200); };
    put(o.games); n.append(box); new IntersectionObserver(e => { box.classList.toggle("mv", e[e.length - 1].isIntersecting && !CALM()); clearTimeout(t); t = setTimeout(up, 1300); }, {threshold:.15}).observe(stage); box.put = put; return box;
  }
  window.COURT = {show, sort};
})();
