/* THE WALK OUT, the doors (WDOOR): who is in the group, kept on this phone, and the small ways to /walkout on other pages. Loaded late, never before the first screen stands.
     WDOOR.learn(answer)       what the function knockout said about a group (action load), written down on this phone: names, looks, who is still in. That is all /walkout needs, so it asks nobody
     WDOOR.have(id)            that crew, or null: {id, g: name, p: friends, at, L:[[id, first name, look, still in]]}. Without an id the group this phone looked at last. Older than ten days counts as nothing
     WDOOR.all()               every group this phone knows: [[id, name, friends], ...]
     WDOOR.ask(id)             one question to the server, and learn(). A promise of the crew or null
     WDOOR.group({board, men, id, after})   the card on /group in the hours before a round starts      WDOOR.team(node, lg, team)   WDOOR.game(node, lg, away, home)   "Watch them walk out"
   Names never go into an address from here. The page takes them out of the store of this phone (key walk_crew). */
(function(){
  "use strict";
  const {h} = AR, {el} = EX, KEY = "walk_crew", OLD = 10 * 864e5, first = n => AR.first(n), S = () => { const s = AR.store.get(KEY); return s && s.c ? s : {now:null, all:[], c:{}}; };
  /* two of them are called Jake: then it is Jake M */
  const short = L => { const n = L.map(r => first(r.name)); return L.map((r, i) => { const l = String(r.name || "").trim().split(/\s+/), two = n.filter(x => x === n[i]).length > 1 && l[1]; return (two ? n[i] + " " + l[1][0].toUpperCase() : n[i]).slice(0, 14); }); };
  function learn(d){
    const g = d && d.group, s = S(); if (d && d.groups && d.groups.length) s.all = d.groups.map(x => [x.id, x.name, x.players]).slice(0, 12); if (!g || !g.id){ if (d) AR.store.set(KEY, s); return null; }
    const back = r => r.how === "back" || r.how === "win" || r.how === "stay", gone = r => /^(cut|ghost|lost|exile)$/.test(r.how || ""), X = (g.exile || []).filter(r => !back(r)), R = (g.rows || []).concat((g.exile || []).filter(back)), all = R.filter(r => !gone(r)).concat(R.filter(gone), X); if (!all.length) return have(g.id);      /* who is still in first. No board in this league right now: what was known stays */
    const b = d.board, was = s.c[g.id]; if (b && b.status === "final" && g.counted && g.result && AR.store.get("ko_over" + (/^nba/.test(b.id) ? "_nba" : "")) !== b.id + g.id){ if (was) return was; all.sort((x, y) => x.name < y.name ? -1 : 1).forEach((r, i) => { all[i] = Object.assign({}, r, {how:"stay"}); }); R.splice(0, R.length, ...all); }      /* counted, and the show was not seen yet: the order of the names tells nobody who went home */
    const n = short(all), c = {id:g.id, g:String(g.name || "The group chat").slice(0, 22), p:g.players || all.length, at:Date.now(), L:all.map((r, i) => { const o = was && was.L.find(q => q[0] === r.id), l = r.look || (r.me ? AR.look() : AR.looks.get(r.id)); return [r.id, n[i], l && Object.keys(l).length ? l : o && !AR.looks.has(r.id) ? o[2] : null, R.includes(r) && !gone(r) ? 1 : 0]; }).slice(0, 20)};
    if (was && s.now === g.id && was.g === c.g && Date.now() - was.at < 36e5 && JSON.stringify(was.L) === JSON.stringify(c.L)) return was;      /* the same as a moment ago */
    s.c[g.id] = c; s.now = g.id; if (!s.all.some(x => x[0] === g.id)) s.all.unshift([g.id, g.name, g.players]); Object.keys(s.c).sort((a, b) => s.c[b].at - s.c[a].at).slice(6).forEach(k => delete s.c[k]); AR.store.set(KEY, s); return c;
  }
  const have = id => { const s = S(), c = s.c[id || AR.store.get("ko_group") || s.now]; return c && Date.now() - c.at < OLD && c.L.length ? c : null; };
  /* the names first. What everybody wears is asked for once, when the group is not known here at all */
  async function ask(id){
    id = id || AR.store.get("ko_group") || undefined; const get = (g, lg) => EX.call("knockout", Object.assign({action:"load"}, lg === "nba" ? {sport:"nba"} : null, g ? {group:g} : null), true); let d = await get(id, AR.league()); if (d && !d.group && (d.groups || []).length) d = await get(d.groups[0].id, AR.league()); let c = learn(d); if (!d || !d.group) return null;
    if (!c && d.group){ d = await get(d.group.id, AR.league() === "nba" ? "nfl" : "nba").catch(() => null); c = d && learn(d); }
    if (c && window.EXILE.closet && AR.arcade){ const ids = c.L.slice(0, 8).map(q => q[0]).filter(i => !AR.looks.has(i)); if (ids.length) await Promise.race([AR.arcade("looks", {ids}).then(r => { ids.forEach(i => AR.looks.set(i, (r.looks || {})[i] || null)); c = learn(d) || c; }).catch(() => {}), new Promise(ok => setTimeout(ok, 1500))]); }
    return c;
  }

  /* ---------- the ways in ---------- */
  let css = 0; const dress = () => { if (css) return; css = 1; const s = document.createElement("style"); s.textContent = CSS; document.head.append(s); };
  const CSS = `.wkd{--da:#8f7743;--db:#d8b779;position:relative;display:block;overflow:hidden;border-radius:18px;background:radial-gradient(60% 90% at 50% 62%,rgba(216,183,121,.2),rgba(216,183,121,.08) 46%,transparent 74%),linear-gradient(180deg,#112a20,#1a3a2d);box-shadow:inset 0 0 0 1px rgba(243,236,218,.14);color:#fdf6e6;text-decoration:none;isolation:isolate;-webkit-tap-highlight-color:transparent}
.wkd:focus-visible{outline:3px solid #faf3e2;outline-offset:3px} .wkd[hidden]{display:none} .wkd__in{display:grid;gap:2px;padding:16px 18px 14px;text-align:center}
.wkd__k{font:800 1rem/1.2 'ExileHead',sans-serif;letter-spacing:.06em;text-transform:none;color:var(--db)} .wkd__t{font:700 clamp(1.7rem,8vw,2.5rem)/1 ExileHead,sans-serif;text-transform:none;text-wrap:balance;text-shadow:none}
.wkd__s{position:relative;display:flex;justify-content:center;align-items:flex-end;height:112px;margin-top:8px} .wkd__s::before{content:"";position:absolute;left:50%;bottom:0;width:200px;height:116px;transform:translateX(-50%);border-radius:96px 96px 0 0;box-shadow:inset 0 0 0 3px var(--da),inset 0 0 0 14px #0c2118,inset 0 0 0 17px var(--db),inset 0 0 0 28px #0c2118;background:radial-gradient(70% 90% at 50% 100%,#f0e2bd,#c9a865 55%,#6f5c34);opacity:.85}
.wkd__s::after{content:"";position:absolute;inset:auto -18px -14px;height:16px;background:linear-gradient(180deg,rgba(251,246,235,0.2),transparent)}
.wkd__s .guy{position:relative;flex:0 1 64px;width:64px;height:64px;margin:0 -5px;transform-origin:50% 100%;animation:wkdout .4s ease-out backwards;animation-delay:calc(var(--i)*.1s + .2s);filter:drop-shadow(0 6px 5px rgba(1,4,2,0.33))} .wkd__s .guy svg{width:100%;height:auto;display:block} .wkd__s .guy:nth-child(even){margin-bottom:9px;z-index:-0}
@keyframes wkdout{from{transform:translateY(6px) scale(.8);opacity:0}}
.wkd__b{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;margin-top:12px;border-radius:11px;background:#27523f;box-shadow:inset 0 0 0 1px rgba(243,236,218,.14);color:#fdf6e6;font:800 1rem ExileText,sans-serif} .wkd__b svg{width:14px;height:14px;fill:currentColor}
.wkd--two{display:grid;grid-template-columns:1fr 1fr} .wkd--one,.wkd--two{border-radius:18px} .wkd__g{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;min-height:72px;padding:8px 14px 8px 10px;color:#fdf6e6;text-align:left;text-decoration:none} .wkd--two .wkd__g+.wkd__g{box-shadow:inset 1.500px 0 rgba(239,233,223,0.16)} .wkd__g:focus-visible{outline:3px solid #faf3e2;outline-offset:-3px;border-radius:16px}
.wkd__h{grid-column:1/-1;margin:0;padding:12px 14px 0;font:700 1.3rem/1.05 ExileHead,sans-serif;text-transform:none} .wkd__g>svg:first-child{width:46px;height:auto} .wkd__g b{display:block;font:700 1.2rem/1.1 ExileHead,sans-serif;text-transform:none;overflow-wrap:anywhere} .wkd__g small{display:block;font:600 .9rem/1.3 ExileText,sans-serif;color:#e5ddd1} .wkd__p{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#27523f;box-shadow:inset 0 0 0 1px rgba(243,236,218,.22);color:#fdf6e6} .wkd__p svg{width:12px;height:12px;margin-left:2px;fill:currentColor}
.wkd--two .wkd__g{grid-template-columns:auto auto;justify-content:space-between;gap:4px 8px;padding:8px 14px 12px} .wkd--two .wkd__g>span:nth-child(2){grid-column:1/-1;grid-row:2} .wkd--two .wkd__g b{white-space:nowrap;font-size:clamp(1rem,4.700vw,1.3rem)}
@media (hover:hover) and (pointer:fine){a.wkd:hover .wkd__b,.wkd__g:hover .wkd__p{background:#336a52}}
html.big-text .wkd--two{grid-template-columns:1fr} html.big-text .wkd--two .wkd__g+.wkd__g{box-shadow:none}
@media (min-width:900px){.wkd--one .wkd__g{grid-template-columns:auto auto auto;justify-content:center;gap:24px} .wkd--one .wkd__g>svg:first-child{width:58px} .wkd--one .wkd__g b{font-size:1.5rem}}
@media (min-width:1000px){.wkd__s{height:136px} .wkd__s .guy{flex-basis:88px;width:88px;height:88px} .wkd__s::before{width:300px;height:138px;border-radius:150px 150px 0 0}}
@media (prefers-reduced-motion:reduce){.wkd__s .guy{animation:none}}`;
  const play = () => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 12 12"); s.setAttribute("aria-hidden", "true"); s.innerHTML = '<path d="M2 .8v10.400a.6.6 0 0 0 .9.500l8.400-5.200a.6.6 0 0 0 0-1L2.900.300A.6.6 0 0 0 2 .8z"/>'; return s; };
  /* /group: from eight hours before the first game until it starts. Under the stage, so it never pushes the picks down */
  function group(o){
    let n = document.getElementById("g-walk"); const b = o.board, at = b && Date.parse(b.first_at), now = AR.now(), on = b && b.status === "open" && at > now && at - now < 8 * 36e5 && o.men.length > 1; if (!on){ if (n) n.hidden = true; return; }
    dress(); if (!n){ n = el("a", "wkd"); n.id = "g-walk"; n.href = "/walkout"; o.after.after(n); } n.hidden = false; const M = o.men.slice(0, 6), sig = JSON.stringify([o.id, b.id, M.map(m => [m.id, m.look])]); if (n.dataset.sig === sig) return; n.dataset.sig = sig; const left = o.men.length - M.length, f = M.slice(0, 2).map(m => m.me ? "you" : first(m.name)), words = f.join(", ") + (o.men.length > 2 ? " and " + (o.men.length - 2) + " more" : ""), t = words.charAt(0).toUpperCase() + words.slice(1);
    const near = AR.near ? AR.near(b.first_at) : "Tonight", name = (/^today/i.test(near) ? "Today" : "Tonight") + "'s lineup", s = h("span", "wkd__s", ...M.map((m, i) => { const g = AR.guy(m, i % 3 === 1 ? "smug" : "happy"); g.style.setProperty("--i", i); return g; })); n.replaceChildren(h("span", "wkd__in", el("span", "wkd__k", near), el("b", "wkd__t", name), s, h("span", "wkd__b", play(), "Watch the walk out"))); n.setAttribute("aria-label", name + ": " + t + ". Watch them walk out");
  }
  const one = (lg, t, small) => { const T = ART.team(t, lg), a = h("a", "wkd__g", ART.mark(t, lg), h("span", null, el("b", null, small ? T.nick : "Watch them walk out"), small ? null : el("small", null, "Lights, smoke, fire")), h("span", "wkd__p", play())); a.href = "/walkout#t=" + lg + "." + t; if (small) a.setAttribute("aria-label", "Watch the " + T.nick + " walk out"); return a; };
  const ok = (lg, t) => !!(window.ART && ART.all && ART.all[lg] && ART.all[lg].includes(t));
  const team = (lg, t) => { if (!ok(lg, t)) return null; dress(); return h("div", "wkd wkd--one", one(lg, t)); };
  const game = (lg, a, b) => { if (!ok(lg, a) || !ok(lg, b)) return null; dress(); return h("div", "wkd wkd--two", el("p", "wkd__h", "Watch them walk out"), one(lg, a, 1), one(lg, b, 1)); };
  window.WDOOR = {learn, have, all:() => S().all, ask, group, team, game};
})();
