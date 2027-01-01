/* The lamp decides: a dark table seen from above, a match, a lamp, and its light goes around from name to name, slower and slower, and stops. window.LAMP, loaded when it is needed (/imposter: who starts, who of the level ones. /vote: the same).
     LAMP.turn(el, names, winner, done, {ask, says, me, own}) -> {stop()}
       el       the stage is laid over it (document.body: over everything)
       winner   the number in names. Chosen by the one who calls, before the light moves: the lamp only shows it. So every phone that knows the round shows the same person
       done     called once, when the light has stopped and the name was there long enough to read
       ask, says    the words at the top, before and after: "Who starts?", name => name + " starts"
       me       number of the one who holds this phone: he sits at the near side and no name stands on its head. Without it the phone lies on the table and every name is turned to its seat
   A tap goes to the end, a second tap goes on. "Less motion" shows who it is at once. Nothing here is random but the place where the light begins. */
(function(){
  "use strict";
  const PI = Math.PI, clamp = (v, a, z) => Math.max(a, Math.min(z, v)), ease = q => q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2, DARK = 420, MATCH = 760, ROUND = 2750, HUSH = 850, READ = 1500, FACE = "ExileHead, Georgia, serif";
  const put = (n, o) => { Object.assign(n.style, o); return n; }, node = (t, o, ...kids) => { const n = put(document.createElement(t), o || {}); n.append(...kids); return n; };

  /* the steps: which name the light is at and how long it stays. First faster, then slower, at least two times around, the last step is the longest */
  function steps(n, from, to){ let N = ((to - from) % n + n) % n; while (N < Math.max(13, n * 1.6)) N += n; const d = Array.from({length:N}, (_, i) => { const u = (i + 1) / N; return u < .22 ? 62 + 150 * Math.pow(1 - u / .22, 2) : 62 + 430 * Math.pow((u - .22) / .78, 3.4); }), sum = d.reduce((a, b) => a + b, 0); return d.map(x => x * ROUND / sum); }

  /* the light: everything between the lamp and a round on the table */
  const cone = (c, x0, y0, r0, x1, y1, r1) => { const d = Math.max(1, Math.hypot(x1 - x0, y1 - y0)), a = Math.atan2(y1 - y0, x1 - x0), q = Math.acos(clamp((r0 - r1) / d, -1, 1)); c.beginPath(); c.arc(x1, y1, r1, a - q, a + q); c.arc(x0, y0, r0, a + q, a - q + 2 * PI); c.closePath(); };
  const round = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

  function turn(el, names, winner, done, o){
    o = o || {}; names = names.map(String); const n = names.length, calm = o.calm === undefined ? !!(window.AR && AR.CALM && AR.CALM.matches) : o.calm, snd = (k, q) => { if (window.AR && AR.snd) AR.snd(k, q); }, buzz = v => { if (window.AR && AR.buzz) AR.buzz(v); };
    const ask = o.ask || "Who starts?", says = o.says || (x => x + " starts"); let over = false, shown = false, raf = 0, tz = 0, now = 0, was = 0, click = 0, lit = false, struck = false, W = 0, H = 0, V = null;
    const cv = node("canvas", {position:"absolute", display:"block"}), t = node("p", {position:"absolute", left:"0", right:"0", margin:"0", padding:"0 20px", textAlign:"center", font:"700 2.4rem/1.05 " + FACE, color:"#fdf6e6", whiteSpace:"nowrap"}, ask), skip = node("button", {position:"absolute", top:"calc(8px + env(safe-area-inset-top, 0px))", right:"8px", minWidth:"64px", minHeight:"44px", padding:"0 14px", border:"0", background:"none", color:"#a9bdb0", font:"inherit", cursor:"pointer"}, "Skip");
    const body = el === document.body, root = node("section", {position:body ? "fixed" : "absolute", inset:"0", zIndex:body ? "84" : "9", overflow:"hidden", background:"#050f0a", cursor:"pointer", userSelect:"none", webkitUserSelect:"none", touchAction:"manipulation", overscrollBehavior:"contain", opacity:"1"}, cv, t, skip); root.className = "lamp"; root.setAttribute("aria-label", ask); cv.setAttribute("aria-hidden", "true"); skip.type = "button";
    const from = Math.floor(Math.random() * n), D = steps(n, from, winner), T0 = DARK + MATCH, at_ = D.reduce((a, d) => a.concat(a[a.length - 1] + d), [T0 + 160]), END = at_[at_.length - 1];
    const first = o.me >= 0 ? o.me : 0;      /* he sits at the near side */

    /* ---------- the table: once in the dark, once in full light ---------- */
    function build(){
      W = root.clientWidth; H = root.clientHeight; if (!W || !H) return; const wide = W > 620, top = body ? wide ? H * .15 : 158 : 0, room = H - top - (wide ? H * .07 : 30), a = Math.min(W / 2 - 25, room / 2 - 22, 330), b = Math.min(wide ? a : a * (n > 6 ? 1.26 : 1.16), room / 2 - 22), cw = Math.ceil(Math.min(W, 2 * a + 90)), ch = Math.ceil(2 * b + 90), k = Math.min(2, window.devicePixelRatio || 1), cx = cw / 2, cy = ch / 2, z = clamp(a / 170, .8, 1.7), inn = 31 * z;
      cv.width = cw * k; cv.height = ch * k; put(cv, {width:cw + "px", height:ch + "px", left:(W - cw) / 2 + "px", top:top + (room - ch) / 2 + "px"}); put(t, {top:body ? wide ? H * .055 + "px" : "84px" : "10px"}); fit();
      /* equal steps along the edge, whatever the table looks like */
      const on = (q, r) => [cx + (a - r) * Math.cos(q), cy + (b - r) * Math.sin(q)], M = 720, L = [0]; for (let i = 1; i <= M; i++){ const p = on(PI / 2 + i * 2 * PI / M, inn), q = on(PI / 2 + (i - 1) * 2 * PI / M, inn); L.push(L[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
      const turnAt = s => { s = ((s % n) + n) % n; const want = s / n * L[M]; let i = L.findIndex(x => x >= want); i = Math.max(1, i); return PI / 2 + (i - 1 + (want - L[i - 1]) / (L[i] - L[i - 1] || 1)) * 2 * PI / M; }, gap = L[M] / n;
      V = {cx, cy, a, b, z, k, cw, ch, gap, inn, on, turnAt, pool:clamp(gap * .5, 38 * z, 66 * z)};
      const x0 = document.createElement("canvas").getContext("2d"), seats = names.map((name, i) => { const q = turnAt(i - first), p = on(q, inn), nx = Math.cos(q) / (a - inn), ny = Math.sin(q) / (b - inn); let r = Math.atan2(ny, nx) - PI / 2; if (o.me >= 0 && Math.cos(r) < -.05) r += PI; const most = Math.min(gap - 9 * z, 150 * z); let px = 18 * z, s = name; x0.font = `700 ${px}px ${FACE}`; while (px > 11.5 && x0.measureText(s).width > most - 16 * z){ px -= .5; x0.font = `700 ${px}px ${FACE}`; } while (s.length > 2 && x0.measureText(s).width > most - 10 * z) s = s.replace(/…$/, "").slice(0, -1) + "…"; return {q, p, r, s, px, w:Math.max(46 * z, x0.measureText(s).width + 18 * z), out:Math.atan2(ny, nx)}; });
      V.seats = seats; V.dark = sheet(false); V.lit = sheet(true); V.mix = document.createElement("canvas"); V.mix.width = cv.width; V.mix.height = cv.height;
    }
    const oval = (c, x, y, a, b, f) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 2 * PI); c.fillStyle = f; c.fill(); };
    function card(c, s, light, big){ const z = V.z, w = s.w, h = s.px * 1.72; c.save(); c.translate(s.p[0], s.p[1]); c.rotate(s.r); c.scale(big || 1, big || 1); if (light){ round(c, -w / 2 + 1.5 * z, -h / 2 + 3 * z, w, h, 5 * z); c.fillStyle = "rgba(5,20,13,.5)"; c.fill(); if (big > 1){ round(c, -w / 2 - 3.5 * z, -h / 2 - 3.5 * z, w + 7 * z, h + 7 * z, 8 * z); c.fillStyle = "#d0a860"; c.fill(); } } round(c, -w / 2, -h / 2, w, h, 5 * z); c.fillStyle = light ? "#eae0c8" : "#173527"; c.fill(); if (light){ round(c, -w / 2, -h / 2, w - 1.4 * z, h - 1.4 * z, 5 * z); c.fillStyle = "#fffaf0"; c.fill(); } c.fillStyle = light ? "#17392b" : "#7f9c8c"; c.font = `700 ${s.px}px ${FACE}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s.s, 0, s.px * .06); c.restore(); }
    function sheet(light){
      const {cx, cy, a, b, z, k, seats} = V, c_ = document.createElement("canvas"); c_.width = cv.width; c_.height = cv.height; const c = c_.getContext("2d"); c.scale(k, k);
      if (light) oval(c, cx, cy, a + 44, b + 44, "#1b3d2e");
      /* an empty chair at every seat */
      seats.forEach(s => { const e = V.on(s.q, 0), r = 30 * z, x = e[0] - Math.cos(s.out) * (r - 9 * z), y = e[1] - Math.sin(s.out) * (r - 9 * z); c.lineCap = "round"; [[0, 0, 8.5, light ? "#35231a" : "#10271c"], [-.9, -1.1, 6, light ? "#8d6544" : "#16301f"]].forEach(([dx, dy, w, f]) => { c.beginPath(); c.arc(x + dx * z, y + dy * z, r, s.out - .62, s.out + .62); c.lineWidth = w * z; c.strokeStyle = f; c.stroke(); }); });
      if (light){ oval(c, cx + 2, cy + 5, a + 1, b + 1, "#061510"); oval(c, cx, cy, a, b, "#35231a"); oval(c, cx - 1, cy - 1.4, a - 1, b - 1, "#c49a69"); oval(c, cx + .6, cy + .8, a - 2.2, b - 2.2, "#7d5838"); oval(c, cx, cy, a - 9 * z, b - 9 * z, "#35231a"); const g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(a, b)); g.addColorStop(0, "#9cc7af"); g.addColorStop(.45, "#5a9076"); g.addColorStop(1, "#34694f"); oval(c, cx + .8, cy + 1.4, a - 10 * z, b - 10 * z, g); }
      else { oval(c, cx, cy, a, b, "#1a2a1e"); oval(c, cx, cy, a - 9 * z, b - 9 * z, "#0b2117"); }
      seats.forEach(s => card(c, s, light)); return c_;
    }

    /* the lamp seen from above: a brass shade that leans to where the light goes */
    function shade(c, q, on){ const {cx, cy, z} = V, r = 25 * z, dx = Math.cos(q), dy = Math.sin(q), lx = cx - dx * 3 * z, ly = cy - dy * 3 * z; if (on){ c.beginPath(); c.arc(cx + dx * 7 * z, cy + dy * 7 * z, r * .93, 0, 2 * PI); c.fillStyle = "#fff6e2"; c.fill(); } const g = on ? ["#7a582b", "#d0a860", "#f8e9bf"] : ["#0e2017", "#1f3a29", "#3b5a42"], cap = (e, w) => { oval(c, lx, ly, e, e, g[0]); oval(c, lx - w * z, ly - w * 1.2 * z, e - w * .7 * z, e - w * .7 * z, g[2]); oval(c, lx - w * .1 * z, ly + w * .1 * z, e - w * 1.5 * z, e - w * 1.5 * z, g[1]); }; cap(r, 1.3); cap(r * .36, .9); oval(c, lx, ly, r * .1, r * .1, "#0b1d15"); }

    /* one picture. ms: how far we are, end: how long the name is there already (0 to 1) */
    function paint(ms, end){
      if (!V) return; const {cx, cy, z, k, dark, mix} = V, c = cv.getContext("2d"), m = mix.getContext("2d"); let s = from, i = 0; if (shown || ms >= END) s = from + D.length; else if (ms > at_[0]){ while (i < D.length - 1 && ms >= at_[i + 1]) i++; const d = D[i], go = Math.min(d, 250); s = from + i + (d > 250 ? ease(clamp((ms - at_[i] - (d - go)) / go, 0, 1)) : (ms - at_[i]) / d); }
      const q = V.turnAt(s - first), p = V.on(q, V.inn * 1.02), fire = clamp((ms - DARK) / 160, 0, 1) * clamp((T0 + 260 - ms) / 260, 0, 1), lamp = shown ? 1 : clamp((ms - T0) / 110, 0, 1) * (ms < T0 + 190 && ms > T0 + 110 ? .7 : 1);
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, cv.width, cv.height); c.globalAlpha = shown ? 1 - .45 * end : .25 + .75 * Math.max(fire, lamp); c.drawImage(dark, 0, 0); c.globalAlpha = 1; c.setTransform(k, 0, 0, k, 0, 0);
      const way = clamp((ms - DARK) / MATCH, 0, 1), fx = cx + 62 * z - 34 * z * ease(way), fy = cy + 104 * z - 74 * z * ease(way), shake = Math.sin(ms * .031) + Math.sin(ms * .047);
      if (fire > 0 || lamp > 0){ m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = "source-over"; m.globalAlpha = 1; m.clearRect(0, 0, mix.width, mix.height); m.setTransform(k, 0, 0, k, 0, 0);
        if (fire > 0 && !shown){ const r = (74 + 5 * shake) * z * fire, g = m.createRadialGradient(fx, fy, 0, fx, fy, Math.max(1, r)); g.addColorStop(0, "rgba(0,0,0,.95)"); g.addColorStop(.4, "rgba(0,0,0,.6)"); g.addColorStop(1, "rgba(0,0,0,0)"); m.fillStyle = g; m.fillRect(0, 0, V.cw, V.ch); }
        if (lamp > 0){ const big = V.pool * (1 + .16 * end); m.fillStyle = "#000"; for (let j = 15; j >= 0; j--){ m.globalAlpha = lamp * (.055 + (15 - j) * .0135); cone(m, cx, cy, (11 + j * 1.05) * z, p[0], p[1], big * (.74 + j * .04)); m.fill(); } m.globalAlpha = 1; }
        m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = "source-in"; m.drawImage(V.lit, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(mix, 0, 0); c.setTransform(k, 0, 0, k, 0, 0);
        if (lamp > 0){ const g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(p[0] - cx, p[1] - cy) + V.pool * .5); g.addColorStop(0, `rgba(250,232,186,${.3 * lamp})`); g.addColorStop(.45, `rgba(248,226,170,${.13 * lamp})`); g.addColorStop(1, "rgba(248,222,160,0)"); c.fillStyle = g; [1.06, .9, .74].forEach(e => { cone(c, cx, cy, 17 * e * z, p[0], p[1], V.pool * e * .9); c.fill(); }); }
        if (fire > 0 && !shown){ const g = c.createRadialGradient(fx, fy, 0, fx, fy, Math.max(1, 58 * z * fire)); g.addColorStop(0, "rgba(248,222,160,.5)"); g.addColorStop(.35, "rgba(240,200,130,.2)"); g.addColorStop(1, "rgba(240,200,130,0)"); c.fillStyle = g; c.fillRect(0, 0, V.cw, V.ch); } }
      if (end > 0){ const w = V.seats[winner], e = ease(end); card(c, Object.assign({}, w, {p:[w.p[0] + (cx - w.p[0]) * .03 * e, w.p[1] + (cy - w.p[1]) * .03 * e]}), true, 1 + .3 * e); }
      c.globalAlpha = lamp > 0 ? 1 : .3 + .7 * fire; shade(c, q, lamp > 0); c.globalAlpha = 1;
      if (!shown && fire > 0) flame(c, fx, fy, shake, fire, clamp((ms - T0) / 260, 0, 1));
    }
    /* the match: one stick of wood, one flame */
    function flame(c, x, y, shake, v, gone){ const z = V.z; c.save(); c.globalAlpha = 1 - gone; c.translate(x, y); c.lineCap = "round"; c.beginPath(); c.moveTo(1.5 * z, 2 * z); c.lineTo(27 * z, 54 * z); c.lineWidth = 5 * z; c.strokeStyle = "#6c4a30"; c.stroke(); c.beginPath(); c.moveTo(.8 * z, 1.4 * z); c.lineTo(25.4 * z, 52.6 * z); c.lineWidth = 2.1 * z; c.strokeStyle = "#e0bd8f"; c.stroke(); const f = (w, h, col) => { const e = shake * 1.3 * z; c.beginPath(); c.moveTo(0, 5 * z); c.bezierCurveTo(-w * z, 3 * z, -w * .9 * z, -h * .42 * z, e, -h * z); c.bezierCurveTo(w * .8 * z, -h * .42 * z, w * z, 3 * z, 0, 5 * z); c.fillStyle = col; c.fill(); }; c.scale(v, v); f(10.5, 34, "#d0a860"); f(7, 23, "#f8e9bf"); f(3.6, 12, "#fffaf0"); c.restore(); }

    function fit(){ let px = W > 620 ? clamp(H * .07, 40, 62) : 38; t.style.fontSize = px + "px"; while (px > 20 && t.scrollWidth > W + 1){ px -= 1; t.style.fontSize = px + "px"; } }
    function show(){ if (shown) return; shown = true; clearTimeout(tz); t.textContent = says(names[winner]); fit(); if (window.AR && AR.speak) AR.speak(t.textContent); snd("stamp", {vol:.55, pitch:.9}); buzz([18, 40, 34]); skip.textContent = "Go on"; was = 0; now = END + HUSH; const t0 = performance.now(); if (calm){ paint(now, 1); tz = setTimeout(bye, READ + 300); return; } cancelAnimationFrame(raf); const up = q => { if (over) return; const e = clamp((q - t0) / 300, 0, 1); paint(now, e); if (e < 1) raf = requestAnimationFrame(up); }; raf = requestAnimationFrame(up); tz = setTimeout(bye, READ); }
    function frame(q){ if (over || shown) return; now += was ? Math.min(60, q - was) : 0; was = q; if (!struck && now >= DARK){ struck = true; snd("rip", {pitch:1.9, vol:.3}); } if (!lit && now >= T0){ lit = true; snd("tap", {pitch:.6, vol:.9}); buzz(8); } while (click < D.length && now >= at_[click + 1]){ click++; const u = click / D.length; snd("tick", {pitch:1.45 - .6 * u, vol:.45 + .4 * u}); if (D[click - 1] > 190) buzz(8); } paint(now, 0); if (now >= END + HUSH) return show(); raf = requestAnimationFrame(frame); }
    function off(){ cancelAnimationFrame(raf); clearTimeout(tz); removeEventListener("keydown", key, true); removeEventListener("resize", size); held.forEach(x => { x.inert = false; }); }
    function bye(){ if (over) return; over = true; off(); if (calm) root.remove(); else { root.style.transition = "opacity .26s"; root.style.opacity = "0"; root.style.pointerEvents = "none"; setTimeout(() => root.remove(), 280); } if (done) done(winner); }
    const next = e => { if (e){ e.stopPropagation(); e.preventDefault(); } if (over) return; if (shown) bye(); else show(); }, key = e => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") next(e); }, size = () => { build(); paint(now, shown ? 1 : 0); };
    const held = body && !o.at ? [...document.querySelectorAll("main,.top,.tab")].filter(x => !x.inert) : []; held.forEach(x => { x.inert = true; });
    el.append(root); root.addEventListener("click", next); addEventListener("keydown", key, true); addEventListener("resize", size); build(); try { skip.focus({preventScroll:true}); } catch (_) {}
    if (o.at){ now = o.at; if (o.at > END + HUSH){ shown = true; t.textContent = says(names[winner]); fit(); } paint(now, shown ? 1 : 0); return {stop:() => { off(); root.remove(); }, end:END}; }
    if (n < 2){ tz = setTimeout(bye, 0); return {stop(){ over = true; off(); root.remove(); }}; }
    if (calm) show(); else raf = requestAnimationFrame(frame);
    return {stop(){ if (over) return; over = true; off(); root.remove(); }};
  }
  window.LAMP = {turn, steps};
})();
