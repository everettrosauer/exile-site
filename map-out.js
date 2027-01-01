/* Lights out (/map). A game is over, and the town of the loser goes to bed: the camera falls to it, its lights flicker three times and go out street by street, from the outside in. One window stays on. Then it goes too, and the score stands there.
   Three seconds, once for every game on every phone. A tap skips it, and whoever asked for less motion only finds a dark town on the map. The town is its own skyline (city.js) cut out of one piece, in front of one round light; when the light goes out the ring stays and the stars come out.
   TMAP.out(game) plays it, TMAP.night(game) is the picture for the chat (1080 by 1350). map.js loads this file when the first game is over */
(function(){
  "use strict";
  const TM = window.TMAP, S = TM.S, {$, el} = EX, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
  /* the story in seconds. We land at 0: three flickers, street by street, one window, dark, and a moment to read the score */
  const FALL = .9, OUT0 = .56, OUT1 = 1.46, ONE = 2.1, REST = 3.6, RISE = .55, DIPS = [[.06, .14], [.23, .31], [.4, .5]], flick = t => DIPS.some(([a, b]) => t >= a && t < b) ? .2 : 1;

  /* ---------- the town: where its windows are (the same language as in city.js), and the streets in front of it ---------- */
  const walls = text => { const o = []; text.split(";").forEach(s => { const t = s.trim(), k = t[0], a = t.slice(1).trim().split(/[ ,]+/).map(Number), [x, y, w, h] = a; if (k === "b") o.push([x, 0, y, w]); else if (k === "R" || k === "W") o.push([x, y, w, h]); else if (k === "s"){ let b = 0; for (let i = 1; i < a.length; i += 2){ o.push([x - a[i] / 2, b, a[i], a[i + 1] - b]); b = a[i + 1]; } } else if (k === "p") o.push([x - y / 2, 0, y, w]); }); return o; };
  const PLAN = {};
  function plan(k){
    if (PLAN[k]) return PLAN[k]; const q = AR.rng("town" + k), win = [], rows = [1, 1.27, 1.62, 2.1, 2.75, 3.65, 5, 7, 10, 15], lamp = [], road = [];
    [8, 9].forEach((layer, hero) => walls(CITY.raw[k][layer]).forEach(([x, y, w, h]) => { const nx = Math.max(1, Math.floor((w - 2.4) / 4.6)), ny = Math.floor((h - 4) / 6), gx = (w - nx * 4.6) / 2 + 1.35; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) win.push({x:x + gx + i * 4.6, y:y + h - 6.4 - j * 6, c:x + w / 2, hero, on:q() < .48, w:q()}); }));
    /* the one who stays up lives near the middle, above the roofs */
    const top = Math.max(40, ...win.map(w => w.y)), last = win.slice().sort((a, b) => Math.abs(a.x - 199) + Math.abs(a.y - top * .6) * .6 - a.hero * 16 - Math.abs(b.x - 199) - Math.abs(b.y - top * .6) * .6 + b.hero * 16)[0] || {x:199, y:34, c:199, hero:1, on:true};
    win.forEach(w => { w.t = mix(OUT1, OUT0 + .1, clamp(Math.abs(w.c - last.x) / 170, 0, 1)) - w.w * .05; }); last.on = true; last.t = ONE;
    /* streets that run across and streets that run away from us. A street goes out as one */
    rows.forEach((z, r) => { const t = mix(OUT1 - .1, OUT0, 1 - r / (rows.length - 1)) + .03 * (r % 2); road.push({z, t}); for (let x = -14; x <= 14; x++) lamp.push({X:x, z, t}); });
    for (let x = -14; x < 14; x++){ const X = x + .5, t = mix(OUT1 - .04, OUT0 + .05, clamp((Math.abs(X) - .5) / 5, 0, 1)); road.push({X, t}); rows.forEach((z, r) => { lamp.push({X, z:z * 1.12, t}); if (r < 6) lamp.push({X, z:z * 1.005, t}); }); }
    return PLAN[k] = {win, last, lamp, road, half:0};
  }
  const canvas = (w, h) => { const n = document.createElement("canvas"); n.width = Math.max(1, Math.round(w)); n.height = Math.max(1, Math.round(h)); return n; };
  const shape = (k, part, w, h) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("no town")); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(CITY.svg(k, {part, black:1, size:` width="${Math.round(w)}" height="${Math.round(h)}"`})); });
  const dye = (img, w, h, a, b) => { const n = canvas(w, h), c = n.getContext("2d"); c.drawImage(img, 0, 0, n.width, n.height); c.globalCompositeOperation = "source-in"; const g = c.createLinearGradient(0, 0, w * .5, h); g.addColorStop(0, a); g.addColorStop(1, b || a); c.fillStyle = g; c.fillRect(0, 0, n.width, n.height); return n; };
  const glow = () => { const n = canvas(64, 64), c = n.getContext("2d"), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(246,206,136,0.8)"); g.addColorStop(.25, "rgba(226,164,92,0.34)"); g.addColorStop(1, "rgba(206,140,70,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return n; };

  /* ---------- the skyline twice, with its lights on and off, painted once ---------- */
  const SETS = new Map();
  async function set(k, u, d){
    const id = k + u.toFixed(2) + d; if (SETS.has(id)) return SETS.get(id); if (SETS.size > 3) SETS.clear(); const w = 400 * u * d, h = 172 * u * d, [far, city, front] = await Promise.all(["far", "city", "front"].map(p => shape(k, p, w, h))), two = on => { const n = canvas(w, h), c = n.getContext("2d"), r = .8 * u * d;
      if (on){ c.globalAlpha = .85; c.drawImage(dye(city, w, h, "#b9d3bd", "#7aa98f"), -r, -r); c.globalAlpha = 1; } c.drawImage(dye(city, w, h, on ? "#245743" : "#0f2c21", on ? "#123a2c" : "#0b241a"), 0, 0); if (on){ c.globalAlpha = .5; c.drawImage(dye(front, w, h, "#4f8068"), -r * .7, -r * .7); c.globalAlpha = 1; } c.drawImage(dye(front, w, h, on ? "#17402f" : "#0c261c", on ? "#0c2b20" : "#091f16"), 0, 0); c.globalCompositeOperation = "destination-in"; const g = c.createLinearGradient(0, 0, w, 0); [[0, 0], [.06, 1], [.94, 1], [1, 0]].forEach(([at, o]) => g.addColorStop(at, "rgba(0,0,0," + o + ")")); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalCompositeOperation = "source-over"; return n; };
    const on = two(true), off = two(false), m = on.getContext("2d").getImageData(Math.round(192 * u * d), 0, Math.max(1, Math.round(16 * u * d)), Math.round(150 * u * d)), W = m.width; let top = 0; find: for (let y = 0; y < m.height; y++) for (let x = 0; x < W; x++) if (m.data[(y * W + x) * 4 + 3] > 120){ top = y; break find; }
    const o = {on, off, far:dye(far, w, h, "#3c6d58", "#2b5543"), farOff:dye(far, w, h, "#143527", "#102c21"), top:150 - top / u / d}; SETS.set(id, o); return o;
  }

  /* ---------- one picture of the town at a time of the story. b: {W, H, d, x, y (the ground), u (how big)} ---------- */
  function town(c, k, t, b, A, o){
    const P = plan(k), {W, H, x:cx, y:yG, u} = b, half = o && o.half, F = t < 0 ? 1 : flick(t), is = (T, X) => t < T || half && X >= 0, share = half ? .6 : 0, L = F * mix(1, Math.max(share, .16), ease(clamp((t - OUT0) / (OUT1 - OUT0), 0, 1))) * (half ? 1 : 1 - clamp((t - ONE) / .1, 0, 1)), q = S.glow || (S.glow = glow()), px = Math.max(1, W / 520), lp = Math.min(px, 1.5), soft = W / u > 420 ? .62 : 1;
    /* the round light. Out: only the ring is left */
    const X = cx, Y = yG - 70 * u, R = 98 * u; c.save(); c.beginPath(); c.rect(0, 0, W, yG + 1); c.clip(); c.lineWidth = 1.5 * px; c.strokeStyle = "rgba(122,169,143,0.42)"; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fillStyle = "#15382a"; c.fill(); c.stroke(); if (L > .01){ c.globalAlpha = L; const g = c.createRadialGradient(X - R * .34, Y - R * .42, R * .08, X, Y, R * 1.02); g.addColorStop(0, "#84b299"); g.addColorStop(1, "#467560"); c.fillStyle = g; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill(); }
    /* the stars come out */
    if (L < .9){ const r = AR.rng("out"); for (let i = 0; i < 90; i++){ const a = r(), x = r() * W, y = r() * yG, s = (.7 + r() * 1.1) * px; c.globalAlpha = (1 - L) * (.25 + a * .6); c.fillStyle = "#e4ded0"; c.fillRect(x, y, s, s); } } c.restore(); c.globalAlpha = 1;
    /* the ground and its streets */
    const g = c.createLinearGradient(0, yG, 0, H); g.addColorStop(0, "#1b4535"); g.addColorStop(1, "#0b2419"); c.fillStyle = "#0a2118"; c.fillRect(0, yG, W, H - yG); c.globalAlpha = L; c.fillStyle = g; c.fillRect(0, yG, W, H - yG); c.globalAlpha = 1;
    const G = H - yG + 26 * px, gx = b.g || W * .3, at = (X, z) => [cx + X * gx / z, yG + G / z]; c.lineCap = "round"; P.road.forEach(r => { const on = is(r.t, r.X === undefined ? -1 : r.X), a = on ? .17 * F * soft : .035; c.strokeStyle = on ? "rgba(233,190,120," + a + ")" : "rgba(160,190,172," + a + ")"; c.lineWidth = lp * (r.z ? clamp(5 / r.z, .8, 5) : 1.6); c.beginPath(); if (r.z){ const y = yG + G / r.z; c.moveTo(0, y); c.lineTo(W, y); } else { const [x0, y0] = at(r.X, 15), [x1, y1] = at(r.X, 1); c.moveTo(x0, y0); c.lineTo(x1, y1); } c.stroke(); });
    /* the skyline */
    const w = 400 * u, h = 150 * u, x0 = cx - 200 * u, y0 = yG - h, put = (n, x, w_) => c.drawImage(n, 0, 0, n.width, Math.round(n.height * 150 / 172), x, y0, w_, h), wide = Math.max(1, W / w * 1.02); put(A.farOff, cx - w * wide / 2, w * wide); if (L > .01){ c.globalAlpha = L; put(A.far, cx - w * wide / 2, w * wide); } c.globalAlpha = 1; put(A.off, x0, w); if (L > .01){ c.globalAlpha = L; put(A.on, x0, w); } c.globalAlpha = 1;
    const ww = 1.9 * u, wh = 2.9 * u; P.win.forEach(n => { const on = n.on && n !== P.last && is(n.t, n.x - 199), x = x0 + n.x * u, y = yG - (n.y + 2.9) * u; if (on){ c.globalAlpha = F < 1 ? .25 : 1; c.fillStyle = n.w < .3 ? "#fdf0d2" : "#f0cf98"; } else { c.globalAlpha = .1 + .12 * L; c.fillStyle = "#9fc0ad"; } c.fillRect(x, y, ww, wh); }); c.globalAlpha = 1;
    /* the lamps */
    c.globalCompositeOperation = "lighter"; P.lamp.forEach(l => { const [x, y] = at(l.X, l.z); if (x < -20 || x > W + 20 || y > H + 20) return; const on = is(l.t, l.X); if (!on) return; const r = lp * clamp(20 / Math.pow(l.z, .72), 3.2, 20); c.globalAlpha = F * soft; c.drawImage(q, x - r, y - r * .8, 2 * r, 1.6 * r); }); c.globalCompositeOperation = "source-over"; P.lamp.forEach(l => { const [x, y] = at(l.X, l.z); if (x < -4 || x > W + 4 || y > H + 4) return; const on = is(l.t, l.X), r = lp * clamp(2.1 / Math.pow(l.z, .5), .75, 2.1); c.globalAlpha = on ? F < 1 ? .3 : 1 : .22; c.fillStyle = on ? "#fbe3b4" : "#86a594"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }); c.globalAlpha = 1;
    /* the one who stays up */
    if (t < ONE + .1){ const n = P.last, a = (F < 1 ? .25 : 1) * (1 - clamp((t - ONE) / .1, 0, 1)), one = ease(clamp((t - OUT1 + .25) / .3, 0, 1)), s = 1 + one * .75, x = x0 + (n.x + .95) * u, y = yG - (n.y + 1.45) * u, r = mix(5, 30, one) * u; c.globalAlpha = a; c.globalCompositeOperation = "lighter"; c.drawImage(q, x - r, y - r, 2 * r, 2 * r); c.globalCompositeOperation = "source-over"; c.fillStyle = "#fff3d6"; c.fillRect(x - ww * s / 2, y - wh * s / 2, ww * s, wh * s); if (one > .5){ c.fillStyle = "#123a2c"; c.globalAlpha = a * .8; c.fillRect(x - .22 * u * s / 2, y - wh * s / 2, .22 * u * s, wh * s); c.fillRect(x - ww * s / 2, y - .1 * u, ww * s, .22 * u * s); } c.globalAlpha = 1; }
    /* the pin over the town: brass, then ash */
    if (!o || !o.bare) pin(c, cx, yG - A.top * u - 5 * px, px * 1.25, half ? 0 : ease(clamp((t - ONE - .05) / .35, 0, 1)));
  }
  const BR = [208, 168, 96], ASH = [132, 152, 141], LT = [248, 233, 191], LA = [184, 200, 190], rgb = (a, b, k) => "rgb(" + a.map((v, i) => Math.round(mix(v, b[i], k))).join(",") + ")";
  const pin = TM.pin = (c, x, y, z, ash) => { const r = 7.6 * z, Y = y - 18 * z; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - 2.6 * z, y - 7 * z, x - r, Y + 6.4 * z, x - r, Y); c.arc(x, Y, r, Math.PI, 0); c.bezierCurveTo(x + r, Y + 6.4 * z, x + 2.6 * z, y - 7 * z, x, y); c.closePath(); c.fillStyle = rgb(BR, ASH, ash); c.fill(); c.beginPath(); c.arc(x, Y, r - .6 * z, Math.PI * .98, Math.PI * 1.62); c.lineWidth = 1.3 * z; c.strokeStyle = rgb(LT, LA, ash); c.stroke(); c.beginPath(); c.arc(x, Y, 2.9 * z, 0, 7); c.fillStyle = "#123a2c"; c.fill(); };

  /* ---------- the moment ---------- */
  const box = () => { const W = S.W, H = S.H, wide = W > 760, u = wide ? Math.min(W / 400, H * .47 / 150) : Math.min(W / 302, H * .41 / 141); return {W, H, d:S.d, x:W / 2, y:H * (wide ? .78 : .79), u, g:wide ? W * .12 : W * .3}; };
  const names = x => { const A = ART.team(x.g.away.t, x.lg), B = ART.team(x.g.home.t, x.lg), a = [A.nick, x.g.away.score], b = [B.nick, x.g.home.score]; return x.lost === "away" ? [a, b] : [b, a]; };
  TM.outSays = x => ({title:"Lights out in " + (x.half ? "half of " : "") + CITY.name(x.lo), score:names(x).map(q => q.join(" ")).join(", ")});
  TM.out = async function(x){
    if (S.out || !S.W) return false; const k = x.lo, b = box(), job = S.out = {x, t0:0, v0:Object.assign({}, S.v), ready:false, off:false}; let A; try { A = await set(k, b.u, S.d); } catch (e) { if (S.out === job) S.out = null; return false; } if (S.out !== job) return false;
    const T = TM.outSays(x), n = $("tm-o"), stage = $("tm"), [la, lo] = CITY.at(k), now0 = performance.now(); n.replaceChildren(el("b", null, T.title), el("span", "n", T.score)); job.t0 = now0; stage.classList.add("is-out"); $("tm-say").textContent = T.title + ". " + T.score + ".";
    const time = now => (now - job.t0) / 1e3 - FALL; job.skip = () => { if (job.end) return; job.end = performance.now(); job.skipped = time(job.end) < ONE; finish(); };
    const finish = () => { stage.classList.remove("is-out", "is-dark"); const to = S.to || S.v; S.v = Object.assign({}, to, {lat:mix(to.lat, la, .6), lon:mix(to.lon, lo, .6), s:to.s * 1.9}); S.base = null; TM.rest(x, job.skipped); };
    /* true: this frame is all mine */
    job.draw = (c, now) => {
      if (job.end) return false; const t = time(now), e = clamp(t / FALL + 1, 0, 1), d = S.d; if (t > REST){ job.skip(); return false; } if (t > ONE + .1 && !job.off){ job.off = true; stage.classList.add("is-dark"); }
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; if (S.sky) c.drawImage(S.sky, 0, 0); const a = ease(clamp((e - .52) / .4, 0, 1)); if (a < 1){ c.setTransform(d, 0, 0, d, 0, 0); const v0 = job.v0, q = ease(e); TM.scene(c, Object.assign({}, v0, {lat:mix(v0.lat, la, q), lon:mix(v0.lon, lo, q), tilt:mix(v0.tilt, 44, q), s:v0.s * Math.pow(12, e * e), x:mix(v0.x, b.x, q), y:mix(v0.y, b.y - 20, q)}), {W:b.W, H:b.H, part:"earth"}); }
      if (a > 0){ const z = e < 1 ? mix(1.55, 1, 1 - Math.pow(1 - clamp((e - .52) / .48, 0, 1), 2)) : 1 + .035 * clamp(t / REST, 0, 1); c.setTransform(d * z, 0, 0, d * z, b.x * d * (1 - z), b.y * d * (1 - z)); if (a < 1){ const n = job.buf || (job.buf = canvas(b.W * d, b.H * d)), m = n.getContext("2d"); m.setTransform(1, 0, 0, 1, 0, 0); m.globalAlpha = 1; if (S.sky) m.drawImage(S.sky, 0, 0); m.setTransform(d, 0, 0, d, 0, 0); town(m, k, t, b, A, x); c.globalAlpha = a; c.drawImage(n, 0, 0, b.W, b.H); c.globalAlpha = 1; } else town(c, k, t, b, A, x); }
      S.drawn = (S.drawn || 0) + 1; return true; };
    /* we rise: the dark town stays behind under us */
    job.over = (c, now) => { const q = clamp((now - job.end) / 1e3 / RISE, 0, 1), d = S.d; if (q >= 1){ S.out = null; if (TM.done) TM.done(); return; } const z = mix(1, .5, ease(q)), n = job.buf || (job.buf = canvas(b.W * d, b.H * d)); if (!job.still){ job.still = true; const m = n.getContext("2d"); m.setTransform(1, 0, 0, 1, 0, 0); m.globalAlpha = 1; if (S.sky) m.drawImage(S.sky, 0, 0); m.setTransform(d, 0, 0, d, 0, 0); town(m, k, 99, b, A, x); const g = m.createRadialGradient(0, 0, 0, 0, 0, 1); [[0, 1], [.55, .9], [1, 0]].forEach(([at, o]) => g.addColorStop(at, "rgba(0,0,0," + o + ")")); m.globalCompositeOperation = "destination-in"; m.translate(b.x, b.y - b.u * 40); m.scale(Math.min(b.W * .5, b.u * 190), b.u * 130); m.fillStyle = g; m.beginPath(); m.rect(-9, -9, 18, 18); m.fill(); m.globalCompositeOperation = "source-over"; } c.setTransform(d * z, 0, 0, d * z, b.x * d * (1 - z), b.y * d * (1 - z)); c.globalAlpha = 1 - ease(q); c.drawImage(n, 0, 0, b.W, b.H); c.globalAlpha = 1; };
    return true;
  };
  /* the picture for the chat: everything is dark, one window is on */
  TM.night = async function(x){
    await document.fonts.ready; const W = 1080, H = 1350, n = canvas(W, H), c = n.getContext("2d"), b = {W, H, d:1, x:W / 2, y:1060, u:2.72, g:300}, A = await set(x.lo, b.u, 1), T = TM.outSays(x), g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#092016"); g.addColorStop(.6, "#0e2a1f"); g.addColorStop(1, "#061710"); c.fillStyle = g; c.fillRect(0, 0, W, H); town(c, x.lo, (OUT1 + ONE) / 2, b, A, Object.assign({bare:true}, x));
    const line = (t, y, face, max) => { let s = max; for (; s > 30; s -= 2){ c.font = face.replace("$", s + "px"); if (c.measureText(t).width <= W - 120) break; } c.fillText(t, 60, y); }; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = "#fbf6eb"; line("Lights out in", 162, "700 $ ExileHead", 118); line((x.half ? "half of " : "") + CITY.name(x.lo), 282, "700 $ ExileHead", 118); c.fillStyle = "#ded7c6"; line(T.score, 356, "600 $ ExileText", 44); c.fillStyle = "#fbf6eb"; c.font = "600 38px ExileText"; c.fillText("joinexile.com/map", 60, H - 60); return n;
  };
  TM.town = (c, k, t, b, o) => set(k, b.u, b.d).then(A => town(c, k, t, b, A, o)); TM.story = {FALL, OUT0, OUT1, ONE, REST};
})();
