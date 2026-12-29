/* "The reel" on the TV: the best plays of the day as cartoons, as big as the stage, one after the other, with the score like on TV and a code that puts exactly this play on a phone.
   tv.js asks for this file once the show runs and somebody has scored. REELTV.load(games) gets the plays (a few games at a time, the ones that are on first, a game again only when its score has moved) and says how many are brand new, REELTV.make() gives the scene.
   One canvas for the whole day, it goes from scene to scene, so nothing piles up. New plays come first, and nothing comes twice before everything was on.
   A laptop that does not keep up gets a softer picture, then stills. Less motion: stills */
(function(){
  "use strict";
  const {h} = AR, {el} = EX, N = 3, HEAD = 4.4, SLOT = 7.6, GAMES = new Map(), shown = new Set(), late = new Set(); let S = null, cv = null, all = [], men = null, soft = 1, weak = false, now = null, turn = 0;
  const bring = src => new Promise((ok, no) => { const s = el("script"); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(src)); }; document.head.append(s); });
  /* ---------- the plays ---------- */
  async function load(list){
    if (!window.RB) await bring("/reel-brain.js"); const sum = g => g.state + (g.away.score || 0) + "," + (g.home.score || 0), L = list.filter(g => RB.promise(g) >= 0), old = g => GAMES.has(g.id) ? 1 : 0; for (const id of [...GAMES.keys()]) if (!L.some(g => g.id === id)) GAMES.delete(id);
    const ask = L.filter(g => !old(g) || GAMES.get(g.id).sum !== sum(g)).sort((a, b) => (b.state === "in") - (a.state === "in") || old(a) - old(b) || RB.promise(b) - RB.promise(a)).slice(0, S ? 3 : 5); if (!ask.length && S) return late.size; if (!men && L.some(g => g.lg === "nfl")) men = await AR.api("players", {league:"nfl"}, 36e5).catch(() => null);
    await Promise.all(ask.map(async g => { const d = await AR.api("game", {league:g.lg, id:g.id}, 9e3).catch(() => null); if (!d || !d.game) return; let P = []; try { P = RB[g.lg](d, g.lg === "nfl" ? men : null).filter(p => p.who); } catch (_) {} const was = GAMES.get(g.id); if (was) P.forEach(p => { if (p.k !== "star" && !was.keys.has(p.key)) late.add(p.key); }); GAMES.set(g.id, {sum:sum(d.game), plays:P, keys:new Set(P.map(p => p.key))}); }));
    all = RB.order([...GAMES.values()].flatMap(x => x.plays), {}).filter((p, i) => i < 30 || late.has(p.key)); for (const k of late) if (!all.some(p => p.key === k)) late.delete(k);      /* the thirty best, and whatever has just happened */
    if (!all.length || S) return late.size;
    if (!window.REELART) await bring("/reel-art.js"); await Promise.all(["italic 900 100px Saira", "800 100px 'Saira Condensed'"].map(f => document.fonts.load(f))).catch(() => {}); cv = el("canvas", "rtv__cv"); cv.setAttribute("aria-hidden", "true"); S = REELART.stage(cv); return 0;
  }
  function pick(N){ let L = all.filter(p => !shown.has(p.key)); if (L.length < Math.min(N, all.length)){ shown.clear(); L = L.concat(all.filter(p => !L.includes(p))); } L = L.sort((a, b) => late.has(b.key) - late.has(a.key)).slice(0, N); L.forEach(p => { shown.add(p.key); p.fresh = late.delete(p.key); }); return L; }

  /* ---------- the scene. box: the stage. hold(): the show stands still (pause, a touchdown breaks in). had(p): who on this couch has the man ---------- */
  function make(o){
    const my = ++turn, L = pick(o.n || N), n = h("div", "rtv"), head = h("div", "rtv__h"), bar = h("div", "rtv__bar"), who = h("div", "rtv__who"), code = h("div", "rtv__qr"), x = cv.getContext("2d"), how = {mid:.5, zoom:.94, lift:.015, big:.9}; let still = AR.CALM.matches || weak, i = -1, t = 0, was = 0, from = 0, cue = 0, told = false, done = false, on = false, slow = 0, w = 0, b = 0, f = 0; const born = performance.now();
    const half = (p, a, j) => { const T = ART.team(a, p.lg), up = p.was[j] !== p.now[j], s = h("span", "rtv__tm" + (up ? " is-up" : ""), ART.mark(a, p.lg, !j), el("small", "", a), h("b", "", up ? [el("i", "is-old", p.was[j]), el("i", "is-new", p.now[j])] : el("i", "", p.now[j]))); s.style.setProperty("--c1", T.c1); s.style.setProperty("--n", T.n); return s; };
    const paint = p => {
      now = p; const nba = p.lg === "nba", c = p.who.indexOf(" "), first = c > 0 ? p.who.slice(0, c) : "", last = c > 0 ? p.who.slice(c + 1) : p.who, mates = o.had ? o.had(p) : [], say = p.k === "star" && p.nums && p.nums.length ? p.nums.slice(0, 3).map(v => v[0] + " " + v[1]).join(", ") : p.say; S.set(p, {gold:mates.length > 0});
      head.replaceChildren(h("h2", "", el("span", "", nba ? "Every big shot." : "Every touchdown."), el("b", "", "Drawn."))); bar.replaceChildren(half(p, p.away, 0), h("span", "rtv__ck", el("b", "", p.c.t || (p.final ? "Final" : "Live")), p.c.name ? el("small", "", p.c.name) : null), half(p, p.home, 1));
      who.replaceChildren(...[h("span", "rtv__tags", p.fresh ? el("span", "is-red", "Just now") : null, mates.length ? el("span", "is-gold", AR.names(mates, 2) + (mates.length > 1 ? " have him" : " has him")) : null, p.tag ? el("span", p.tag.k === "gold" && !mates.length ? "is-gold" : "", p.tag.t) : null), first ? el("span", "rtv__f", first) : null, AR.big("rtv__n", last), el("span", "rtv__s", say)].filter(Boolean));
      const q = h("div", "rtv__q"); try { q.append(QR.svg("https://www.joinexile.com/reel?p=" + encodeURIComponent(p.key) + "&league=" + p.lg, {quiet:3, dark:"#0A1440", label:"QR code for this play"})); } catch (_) {} code.replaceChildren(q, h("p", "", el("b", "", "Want this one?"), "Scan it. Send it.")); n.classList.toggle("is-td", still); [bar, who, code].forEach(z => { z.classList.remove("is-in"); void z.offsetWidth; z.classList.add("is-in"); });
    };
    const size = () => { w = o.box.clientWidth; b = o.box.clientHeight; S.size(w, b, Math.min(devicePixelRatio || 1, w < 1000 ? 1.5 : 2, Math.sqrt(1.9e6 / Math.max(1, w * b))) * soft); done = false; };
    const next = () => { i++; paint(L[i]); from = Math.max(0, S.end - HEAD); cue = S.cues.findIndex(c => c[0] > from); if (cue < 0) cue = 1e3; t = 0; told = done = false; };
    const tick = ts => {
      if (my !== turn || (!n.isConnected && (on || ts - born > 5e3))) return; requestAnimationFrame(tick); if (!n.isConnected) return; on = true; const dt = was ? Math.min(.1, (ts - was) / 1000) : 0; was = ts; if (++f % 40 === 0 && (o.box.clientWidth !== w || o.box.clientHeight !== b)) size(); if (o.hold()) return;      /* it waits under the wipe, and stops by itself when the next scene is on */
      t += dt; if (t >= SLOT && i < L.length - 1) next(); const u = from + Math.max(0, t - (i ? 0 : .5)); if (still){ if (!done){ done = true; S.draw(S.pic, Object.assign({bare:true}, how)); } return; }
      S.draw(u, how); if (i && t < .2){ x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = "rgba(255,255,255," + (.95 * (1 - t / .2)).toFixed(3) + ")"; x.fillRect(0, 0, cv.width, cv.height); } while (cue < S.cues.length && S.cues[cue][0] <= u){ const q = S.cues[cue++]; AR.snd(q[1], q[2]); } if (!told && u >= S.td){ told = true; n.classList.add("is-td"); }
      if (dt > .042) slow++; else if (slow > 0) slow -= .3; if (slow > 26){ slow = 0; if (soft > .5){ soft = soft > .8 ? .7 : .5; size(); } else if (dt > .07){ weak = still = true; n.classList.add("is-td"); done = false; } }
    };
    n.append(cv, head, bar, who, code); size(); next(); S.draw(still ? S.pic : from, still ? Object.assign({bare:true}, how) : how); requestAnimationFrame(tick); return {node:n, secs:Math.round(L.length * SLOT + .4)};
  }
  window.REELTV = {load, make, ok:() => !!S && all.length > 1, get play(){ return now; }, get plays(){ return all; }, get weak(){ return weak; }, get news(){ return late.size; }};
})();
