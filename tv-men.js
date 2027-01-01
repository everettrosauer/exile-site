/* Exile TV, the second half of the show: the men of the night as drawn men (figure.js), two of them face to face, a question for the room with the real fans in front (fans.js),
   the next board with its clock, and the couch of this TV: a room of /couch that the code in the corner leads into. Whoever sits down on his phone shows up here with his face.
   tv.js loads this when the show runs and hands over what it knows: TVX(kit) gives {ready, scenes, sofa, facts}. Nothing in here asks for scores.
   Everything that is said about a man comes out of his own line of tonight. */
(function(){
  "use strict";
  const {el} = EX, {h} = AR, MIN = 60e3, NICE = {yds:"yards", pts:"points", reb:"rebounds", ast:"assists", TD:"touchdowns", INT:"picked off"}, ONE = {yds:"yard", pts:"point", reb:"rebound", ast:"assist", TD:"touchdown"};
  const got = {}, bring = src => got[src] = got[src] || new Promise((ok, no) => { const s = el("script"); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); delete got[src]; no(new Error(src)); }; document.head.append(s); });
  const last = n => { const w = String(n || "").replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, "").split(" "); return w.slice(1).join(" ") || w[0]; }, first = n => String(n || "").split(" ")[0];
  /* the one number everybody will talk about, and what is left of his line */
  const split = (line, lg) => { const L = String(line || "").split(", ").map(b => { const m = /^([\d/.]+)\s*(.*)$/.exec(b); return m ? {v:m[1], w:m[2]} : null; }).filter(Boolean), i = Math.max(0, L.findIndex(x => /^(yds|pts|points)$/.test(x.w))), a = L[i]; return a ? {v:Number(a.v) || 0, w:/yds/.test(a.w) ? "yds" : /p(oin)?ts/.test(a.w) ? "pts" : a.w, more:L.filter((_, j) => j !== i).slice(0, 3).map(x => [x.v, x.w ? (Number(x.v) === 1 ? ONE[x.w] : NICE[x.w]) || (Number(x.v) === 1 ? x.w.replace(/ies$/, "y").replace(/(ch)es$/, "$1").replace(/s$/, "") : x.w) : "passes"])} : null; };
  const kind = m => m.lg === "nba" ? "points" : m.pos === "QB" || /^\d+\/\d+/.test(m.line) ? "passing yards" : /carr/.test(m.line) ? "rushing yards" : /catch|rec/.test(m.line) ? "receiving yards" : "yards";
  /* What the number means, in things everybody knows. A football field is 100 yards, a school bus is about 40 feet */
  const means = m => { const n = m.n.v; if (m.lg === "nba"){ const mine = m.g[m.t === m.g.away.t ? "away" : "home"].score || 0, one = mine && n ? Math.ceil(mine / n) : 0; return n >= 10 && one > 1 && one < 6 ? "That is " + (one * n > mine ? "more than " : "") + "one of every " + one + " points his team has." : n >= 30 ? "Thirty and counting. Somebody guard him." : ""; } if (m.n.w !== "yds") return ""; const f = Math.floor(n / 100), r = n % 100, bus = Math.floor(n * 3 / 40); return n >= 200 ? "That is " + (f === 1 ? "a whole football field" : f + " football fields") + (r > 4 ? " and " + r + " yards more." : ".") : bus > 1 ? "That is " + bus + " school buses, nose to tail." : ""; };

  window.TVX = K => {
    const {D, live, soon, done, big, all, at, team, nick, mark, num, deep, duo, dye, clock, parts, once, again, calm, rest, crunch, lined, worth, heat} = K, ON = {men:false, fans:false}, seen = [];
    const ready = Promise.all([bring("/figure.js").then(() => { ON.men = true; }).catch(() => {}), bring("/fans.js").then(() => { ON.fans = true; }).catch(() => {})]);
    /* a man as tall as the picture. He does his move when he comes in, and once more before he leaves */
    const stand = (m, cls, key, turned) => { const box = h("div", "fig " + (cls || "")), p = {id:m.id, t:m.t, num:m.num, pos:m.pos, ht:m.ht, wt:m.wt, name:m.name, last:last(m.name)}; try { const o = {lg:m.lg, key, seed:String(m.id), pose:FIG.pose(p, m.lg)}; if (turned){ const k = FIG.KNOWN[m.id] || {}; p.id = m.id + "m"; FIG.KNOWN[p.id] = Object.assign({}, k, {l:k.l ? 0 : 1}); }      /* turned: the same man looks the other way, his number stays readable */
      const f = FIG.svg(p, o); f.removeAttribute("style"); box.append(f); if (!calm()) [900, 4600].forEach(t => setTimeout(() => { if (f.isConnected) try { FIG.play(f, p, o); } catch (_) {} }, t)); } catch (_) { box.append(ART.jersey(m.t, m.num || "", m.lg, last(m.name))); } return box; };

    /* ---------- the men of tonight, the best line first. Everybody is on once before somebody comes twice ---------- */
    const known = new Map(); const who = (id, g) => { const d = D.det[g.id], x = d && (d.leaders || []).concat((d.box && d.box.away) || [], (d.box && d.box.home) || []).find(p => p.id === id); return x || known.get(id) || {}; };
    function men(){ const L = live().length ? live() : done(), out = new Map(); L.forEach(g => { const d = D.det[g.id]; (g.stars || []).concat((d && d.leaders || []).filter(x => /yds|points|pts/.test(x.line))).forEach(s => { if (out.has(s.id) || !s.id) return; const x = who(s.id, g), m = {id:s.id, name:s.name, t:s.t, line:s.line, num:x.num, pos:x.pos, lg:g.lg, g, w:worth(s, g.lg) * (g.lg === "nba" ? .55 : 1)}; m.n = split(s.line, g.lg); if (m.n && m.n.v > 0 && /^(yds|pts)$/.test(m.n.w)) out.set(s.id, m); }); }); return [...out.values()].sort((a, b) => b.w - a.w).slice(0, 8); }
    const next = () => { const L = men(); if (!L.length) return null; const m = L.find(x => !seen.includes(x.id)); if (m) return m; seen.length = 0; return L[0]; }, learned = async m => { if (!m || m.ht || known.has(m.id)) return; try { const [x] = await FIG.learn([{id:m.id, lg:m.lg, name:m.name, t:m.t, num:m.num, pos:m.pos}]); known.set(m.id, {num:x.num, pos:x.pos, ht:x.ht, wt:x.wt}); } catch (_) {} };
    const full = m => { const x = known.get(m.id) || {}; return Object.assign(m, {num:m.num || x.num, pos:m.pos || x.pos, ht:x.ht, wt:x.wt}); };
    /* two men with the same job, one of each team */
    function pairs(){ const out = []; [big()].concat(live()).forEach(g => { const d = g && D.det[g.id]; if (!d || out.some(p => p.g.id === g.id)) return; const L = d.leaders || []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++){ const a = L[i], b = L[j]; if (a.what !== b.what || a.t === b.t) continue; const A = a.t === g.away.t ? a : b, B = A === a ? b : a, man = x => { const m = {id:x.id, name:x.name, t:x.t, num:x.num, pos:x.pos, line:x.line, lg:g.lg, g}; m.n = split(x.line, g.lg); return m; }, p = {g, what:a.what, a:man(A), b:man(B)}; if (p.a.n && p.b.n && p.a.n.v + p.b.n.v > 0) out.push(p); } }); return out; }
    const paired = []; const pair = () => { const L = pairs(), key = p => p.g.id + p.what, p = L.find(x => !paired.includes(key(x))) || L[0]; return p ? Object.assign(p, {key:key(p)}) : null; };
    const TITLE = {Passing:"Passing yards", Rushing:"Rushing yards", Receiving:"Receiving yards"};

    /* ---------- a question for the room. Only things everybody can see on this TV later ---------- */
    let asked = -1; const said = [];
    function asks(){
      const out = [], L = live().filter(g => !rest(g)).sort((a, b) => heat(b) - heat(a)).slice(0, 3); L.forEach(g => {
        const late = /4th|OT/.test(g.clock || ""), d = Math.abs((g.away.score || 0) - (g.home.score || 0)); if (late && d <= (g.lg === "nba" ? 6 : 8)) out.push({k:"ot" + g.id, g, t:g.home.t, q:"Does this one go to overtime?", y:"Hands up for overtime", s:nick(g.away.t, g.lg) + " " + (g.away.score || 0) + ", " + nick(g.home.t, g.lg) + " " + (g.home.score || 0) + ", " + clock(g)}); });
      if (live().length) men().slice(0, 6).forEach(m => { const n = m.n.v, qb = kind(m) === "passing yards", to = m.lg === "nba" ? Math.ceil((n + 4) / 5) * 5 : qb ? Math.ceil((n + 15) / 50) * 50 : Math.ceil((n + 8) / 25) * 25; if (m.g.state !== "in") return; const td = (/(\d+) TD/.exec(m.line) || [])[1]; if (qb && td) out.push({k:"td" + m.id + td, g:m.g, t:m.t, m, q:"Will " + last(m.name) + " throw another one?", y:"Hands up for a touchdown", s:(td === "1" ? "One touchdown" : td + " touchdowns") + " so far"}); out.push({k:"to" + m.id + to, g:m.g, t:m.t, m, q:"Does " + last(m.name) + " get to " + to + "?", y:"Hands up if he does", s:n + " " + kind(m) + " so far"}); });
      if (!live().length) soon().slice(0, 4).forEach(g => out.push({k:"win" + g.id, g, t:g.home.t, q:nick(g.away.t, g.lg) + " or " + nick(g.home.t, g.lg) + "?", y:"Hands up for the " + nick(g.home.t, g.lg), s:AR.near ? AR.near(g.starts) : AR.short(g.starts)})); return out;
    }
    const ask = () => { const L = asks(); return L.find(x => !said.includes(x.k)) || L[0] || null; };

    const crowd = (g, t, n, mood) => { try { return ON.fans && window.FANS ? FANS.crowd(g.lg, t, {n, mood, seed:g.id + t}) : null; } catch (_) { return null; } };
    const strip = g => { const n = h("div", "bar3"); n.up = () => once(n, [g.away.score, g.home.score, clock(g)], () => g.state === "pre" ? [mark(g.away.t, g.lg), el("b", null, nick(g.away.t, g.lg)), el("span", null, AR.near ? AR.near(g.starts) : AR.short(g.starts)), el("b", null, nick(g.home.t, g.lg)), mark(g.home.t, g.lg, true)] : [mark(g.away.t, g.lg), num("", g.away.score || 0), el("span", null, clock(g)), num("", g.home.score || 0), mark(g.home.t, g.lg, true)]); n.up(); return n; }, now = g => all().find(x => x.id === g.id) || g;

    const scenes = [
      /* one man, one number */
      {k:"man", soft:true, host:false, name:() => live().length ? "Man of the hour" : "Man of the night", secs:8, ok:() => ON.men && men().length > 0, before:() => learned(next()), dye:() => { const m = next(); return m ? [deep(team(m.t, m.lg).c1), "#122a20"] : ["#487762", "#122a20"]; },
        make(){
          const m = full(next()), T = team(m.t, m.lg), n = h("div", "man"); seen.push(m.id); n.style.setProperty("--a", deep(T.c1)); n.style.setProperty("--b", T.c2 || "#fbf6eb"); const v = num("man__v", calm() ? m.n.v : 0), bar = strip(m.g), say = means(m);
          n.append(h("i", "man__bg"), el("b", "man__w", T.nick || m.t), stand(m, "man__f", "tvm"), h("div", "man__t", h("div", "man__n", el("span", null, first(m.name)), AR.big("man__k", last(m.name))), h("div", "man__x", v, el("span", null, kind(m)), h("div", "man__m", ...m.n.more.map(([a, b]) => h("span", null, num("", a), el("small", null, b))))), say ? el("p", "man__s", say) : null), bar);
          if (!calm()) setTimeout(() => AR.roll(v, 0, m.n.v), 700); n.up = first => { if (first) return; const L = men().find(x => x.id === m.id); if (L && L.n.v !== m.n.v && v.isConnected){ const was = m.n.v; m.n = L.n; AR.roll(v, was, m.n.v); again(v, "is-up"); } bar.up(); }; return n;
        }},
      /* two men, the same job */
      {k:"duo", soft:true, name:() => "Face to face", secs:8, ok:() => ON.men && !!pair(), before:() => { const p = pair(); return p && Promise.all([learned(p.a), learned(p.b)]); }, dye:() => { const p = pair(); return p ? duo(p.g.away.t, p.g.home.t, p.g.lg) : ["#487762", "#122a20"]; },
        make(){
          const p = pair(); paired.unshift(p.key); paired.splice(5); full(p.a); full(p.b); const n = dye(h("div", "vs"), p.g.away.t, p.g.home.t, p.g.lg), va = num("vs__v vs__v--a", calm() ? p.a.n.v : 0), vb = num("vs__v vs__v--b", calm() ? p.b.n.v : 0), bar = strip(p.g), name = (m, c) => h("div", "vs__n vs__n--" + c, el("span", null, first(m.name)), AR.big("", last(m.name)));
          n.append(h("i", "duel__bg"), stand(p.a, "vs__m vs__m--a", "tva"), stand(p.b, "vs__m vs__m--b", "tvb", true), h("div", "vs__c", el("h2", null, TITLE[p.what] || p.what), h("div", "vs__vv", va, vb), h("div", "vs__nn", name(p.a, "a"), name(p.b, "b"))), bar);
          setTimeout(() => { if (!calm()){ AR.roll(va, 0, p.a.n.v); AR.roll(vb, 0, p.b.n.v); } setTimeout(() => (p.a.n.v === p.b.n.v ? [] : p.a.n.v > p.b.n.v ? [va] : [vb]).forEach(x => x.classList.add("is-top")), calm() ? 0 : 1100); }, 700); n.up = first => { if (!first) bar.up(); }; return n;
        }},
      /* hands up */
      {k:"hands", name:() => "Hands up", secs:8, ok:() => (ON.fans || ON.men) && !!ask(), before:() => { const a = ask(); return a && learned(a.m); }, dye:() => { const a = ask(); return a ? [deep(team(a.t, a.g.lg).c1), "#122a20"] : ["#509b70", "#122a20"]; },
        make(){
          const a = ask(); said.unshift(a.k); said.splice(10); const n = h("div", "hnd" + (a.m ? " has-man" : "")), C = crowd(a.g, a.t, 7, "hope"), bar = strip(a.g); n.style.setProperty("--a", deep(team(a.t, a.g.lg).c1)); n.style.setProperty("--b", team(a.t, a.g.lg).c2 || "#fbf6eb");
          n.append(h("i", "hnd__bg"), a.m ? stand(full(a.m), "hnd__m", "tvh") : h("div", "hnd__k", mark(a.g.away.t, a.g.lg), mark(a.g.home.t, a.g.lg, true)), h("div", "hnd__t", el("p", "hnd__o", a.s), AR.loud(el("h2"), a.q), h("p", "hnd__y", el("span", null, a.y)))); if (C){ const box = h("div", "hnd__c", C); n.append(box); if (!calm() && C.hit) setTimeout(() => { if (C.isConnected) C.hit("goal"); }, 2600); } n.append(bar); n.up = first => { if (!first) bar.up(); }; return n;
        }},
      /* the next board: three men from it, and the clock that runs until it locks */
      {k:"next", soft:true, host:true, name:() => "The next board", secs:8, ok:() => ON.men && board().length > 1, before:() => Promise.all(board().slice(0, 3).map(l => learned({id:l.pid, lg:l.league || AR.view(l).g, name:l.who, t:l.card.t, num:l.card.n, pos:l.card.pos}))), dye:() => ["#cd5f4e", "#234c3b"],
        make(){
          const L = board().slice(0, 3), n = h("div", "nxt"), t = num("nxt__t", ""), end = Math.min(...board().map(l => Date.parse(l.starts))); n.append(h("div", "nxt__h", AR.loud(el("h2"), "Pick 3. Don't get exiled."), h("p", null, el("span", null, "Locks in"), t)), h("div", "nxt__g", ...L.map((l, i) => { const v = AR.view(l), T = team(l.card.t, v.g), c = h("article", "nxt__c", h("i"), stand(full({id:l.pid, lg:v.g, name:l.who, t:l.card.t, num:l.card.n, pos:l.card.pos, line:"", g:null}), "nxt__m", "tvn" + i), h("div", "nxt__b", AR.big("nxt__n", last(l.who)), h("p", null, num("", l.line), el("span", null, l.what)), h("div", "nxt__o", el("b", null, "Over"), el("b", null, "Under")))); c.style.setProperty("--a", deep(T.c1)); c.style.setProperty("--i", i); return c; })));
          n.up = () => { const s = end - AR.now() > 0 ? AR.left(end - AR.now()) : "a moment"; if (t.textContent !== s) t.textContent = s; }; n.up(); return n;
        }},
      /* the evening of December 31: how long until the ball drops on this screen */
      {k:"eve", name:() => "Midnight", secs:8, ok:() => { const m = till(); return m > 0 && m < 6 * 60 * MIN; }, dye:() => ["#d6ab60", "#234c3b"], make(){ const t = num("eve__t", ""), n = h("div", "eve", AR.loud(el("h2"), "2027 in"), t, el("p", null, "The ball drops right here. Nobody goes home.")); n.up = () => { const s = AR.left(Math.max(0, till())); if (t.textContent !== s){ t.textContent = s; if (!calm()) again(t, "is-tick"); } }; n.up(); return n; }},
      /* who is in: everybody on the couch of this TV */
      {k:"sofa", soft:true, name:() => "On the couch", secs:8, ok:() => S.men().length > 1, dye:() => ["#cd5f4e", "#234c3b"],
        make(){ const n = h("div", "sfa"), hd = el("div", "sfa__h"), row = el("div", "sfa__r"); n.append(hd, h("div", "sfa__s", h("i"), h("i"), h("i")), row); n.up = first => { const M = S.men().slice(0, 9), g = S.game(); AR.cast(M.map(m => m.n)); once(hd, [M.length, g && g.id], () => [AR.loud(el("h2"), M.length + " on the couch. One stays."), el("p", null, "Three calls a quarter, on your phone. The worst one flies off.")]); n.style.setProperty("--n", Math.max(4, M.length)); once(row, M.map(m => [m.p, m.n, m.on, m.calls]), () => M.map(m => { const c = h("div", "sfa__m" + (m.on ? "" : " is-out"), AR.guy({id:m.x, name:m.n, look:Object.keys(m.l || {}).length ? m.l : undefined}, m.on ? m.calls ? "smug" : "happy" : "dead"), el("b", null, m.n), el("small", null, m.on ? m.calls ? "Called it" : "Still thinking" : "On the floor")); return c; })); }; n.up(true); return n; }},
    ];
    const till = () => { const d = new Date(AR.now()); return d.getMonth() === 11 && d.getDate() === 31 ? new Date(d.getFullYear() + 1, 0, 1) - d : 0; };
    const board = () => { const n = AR.now(), L = lined().filter(l => l.main && !l.now && !l.result && l.pid && Date.parse(l.starts) > n), s = new Set(); return L.filter(l => !s.has(l.pid) && s.add(l.pid)).sort((a, b) => Date.parse(a.starts) - Date.parse(b.starts)); };

    /* ---------- the couch of this TV: a live link of /couch for the game that is on. The TV has no seat, it only opens the room and looks who comes ---------- */
    const S = (() => {
      let N = null, Y = null, busy = false, off = false, here = null, ended = 0; const KEY = "tv_sofa", g_ = () => N && all().find(x => x.id === N.on.g), list = () => { if (!N) return []; let R = null; try { R = CB.run(N); } catch (_) {} const q = Math.max(1, Math.min(4, Number((/(\d)(?:st|nd|rd|th)/.exec((g_() || {}).clock || "") || [])[1]) || 1)); return Object.values(N.men).filter(m => !m.off && m.k === N.on.k).map(m => ({p:m.p, n:m.n, x:m.x, l:m.l, on:!R || R.couch.includes(m.p), calls:!!m.c[q]})); };
      const save = () => { try { AR.store.set(KEY, {t:CB.pack(N), at:Date.now()}); } catch (_) {} };
      const news = () => { const L = list(); save(); if (here) L.filter(m => !here.has(m.p)).slice(0, 3).forEach((m, i) => setTimeout(() => K.hello(m, list().length), i * 5200)); here = new Set(L.map(m => m.p)); K.redraw(); };
      async function open(){
        if (busy || off) return; const g = N && g_(); if (N && (!g || g.state !== "post")) return; const want = live().sort((a, b) => heat(b) - heat(a))[0] || soon().filter(x => at(x) - AR.now() < 45 * MIN)[0]; if (!want || (N && N.on.g === want.id)) return; const fav_ = w => (/^([A-Z]{2,3})\b/.exec(w.spread || "") || [])[1] === w.away.t ? "a" : "h", on = {lg:want.lg, g:want.id, a:want.away.t, h:want.home.t, tot:want.total, fav:fav_(want), st:want.starts, tv:want.tv};
        /* the next game of the evening keeps the same couch: nobody scans twice. The end of the old one stays on the phones for five minutes first */
        if (N && Y && Y.live){ if (!ended) ended = Date.now(); if (Date.now() - ended < 5 * MIN) return; ended = 0; CB.again(N, on, AR.now()); here = new Set(); save(); Y.push(); K.redraw(); return; } busy = true;
        try { await bring("/room.js"); await bring("/couch-brain.js"); if (!window.ROOM || !ROOM.on) throw new Error("off"); if (Y) Y.stop(); const old = AR.store.get(KEY), had = old && Date.now() - old.at < 5 * 36e5 ? CB.unpack(old.t) : null;
          N = had || CB.room(AR.now(), on); if (had && !all().some(x => x.id === had.on.g && x.state !== "post")) CB.again(N, on, AR.now()); here = new Set(list().map(m => m.p));
          Y = ROOM.sync({kind:"couch", id:N.id, path:"/couch", read:() => CB.pack(N), long:() => location.origin + "/couch", merge:t => { const o = CB.unpack(t); if (o && o.id === N.id) N = CB.merge(N, o); }, news}); Y.most = 15e3; if (!Y.live) await Y.make(); else Y.push(); if (!Y.live){ off = true; } save();
        } catch (_) { off = true; } busy = false; K.redraw(); }
      return {open, men:list, game:g_, get url(){ return Y && Y.live && g_() && g_().state !== "post" ? Y.url() : ""; }, stop:() => { if (Y) Y.stop(); }};
    })();
    return {ready, scenes, sofa:S, men, means, split, asks, stand:(m, cls, key, turned) => ON.men ? stand(full(m), cls, key, turned) : null};
  };
})();
