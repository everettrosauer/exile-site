/* House wars, what is painted: the wall at night, the torches, the chains, the sea and the pictures for the chat. Everything by hand, no file is loaded.
     WART.wall(canvas, w, h, {top, sea, stone, torches:[[x, y]], seed, dpr})   the whole scene behind the crests, painted once per size: sky, battlements, stones lit by the torches, water
     WART.stones(ctx, x, y, w, h, o)          only the stones, for the film (wars-show.js) and the pictures
     WART.chain(kind) wave(k)   svg nodes that CSS moves. chain: "two", "one" (the other one is torn), "none"
     WART.torch(ctx, x, y, size, t) links(ctx, x1, y1, x2, y2, w)   a lantern and the same chain on a canvas
     WART.poster({war, R, kind:"call" | "fall" | "win" | "live", me, e})        a promise of a canvas, 1080 by 1350, for Instagram and the chat */
(function(){
  "use strict";
  const PI = Math.PI, TAU = PI * 2, NAVY = "#05150e", min = Math.min, max = Math.max, clamp = (v, a, b) => max(a, min(b, v)), NS = "http://www.w3.org/2000/svg";
  const dice = s => { let a = 2166136261 ^ s; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const svg = (vb, cls, inner) => { const n = document.createElementNS(NS, "svg"); n.setAttribute("viewBox", vb); n.setAttribute("class", cls); n.setAttribute("aria-hidden", "true"); n.setAttribute("focusable", "false"); n.innerHTML = inner; return n; };

  /* ---------- stones. Every one is one flat tone with a light edge on top and a dark one below. Warm near a torch, bottle green in the dark ---------- */
  const tone = (l, warm) => { const c = [24, 43, 35], d = [64, 90, 78], w = [190, 148, 94], a = clamp(l, 0, 1.15), b = clamp(warm, 0, 1); return [0, 1, 2].map(i => Math.round(clamp((c[i] * (.42 + a * .4) + d[i] * a * .5) * (1 - b * .5) + w[i] * b * .62 * (.35 + a * .65), 0, 255))); };
  const rgb = (c, a) => "rgba(" + c.join() + "," + (a === undefined ? 1 : a) + ")";
  function stones(x, X, Y, W, H, o){
    const u = o.stone || 40, R = dice(o.seed || 7), T = o.torches || []; x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.fillStyle = "#071811"; x.fillRect(X, Y, W, H); let y = Y - (o.shift || 0) % (u * 100), row = 0;
    const light = (cx, cy) => { let l = .3 + (o.ambient || 0), w = 0; T.forEach(([tx, ty, z]) => { const d = Math.hypot(cx - tx, (cy - ty) * 1.05) / (u * 4.3 * (z || 1)), f = 1 / (1 + d * d * 2.7); l += f * .82; w += f * f * .5; }); return [l, w]; };
    while (y < Y + H){
      const hh = u * (.94 + R() * .12); let sx = X - u * R() * 1.6; while (sx < X + W){
        const ww = u * (1.7 + R() * 1.1), g = u * .035, bx = sx + g, by = y + g, bw = ww - g * 2, bh = hh - g * 2, [l, w] = light(sx + ww / 2, y + hh / 2), k = [0, 0, .05, -.05][R() * 4 | 0], c = tone(l + k, w), r = u * .05, e = u * .035, j = () => (R() - .5) * u * .02;
        const p = [[bx + j(), by + j()], [bx + bw + j(), by + j()], [bx + bw + j(), by + bh + j()], [bx + j(), by + bh + j()]]; x.beginPath(); x.moveTo(p[0][0] + r, p[0][1]); x.arcTo(p[1][0], p[1][1], p[2][0], p[2][1], r); x.arcTo(p[2][0], p[2][1], p[3][0], p[3][1], r); x.arcTo(p[3][0], p[3][1], p[0][0], p[0][1], r); x.arcTo(p[0][0], p[0][1], p[1][0], p[1][1], r); x.closePath();
        x.fillStyle = rgb(tone(l + k + .42, w * 1.1)); x.fill(); x.save(); x.clip(); x.fillStyle = rgb(tone(l + k - .24, w * .6)); x.fillRect(bx + e, by + e, bw, bh); x.fillStyle = rgb(c); x.fillRect(bx + e, by + e, bw - e * 2.4, bh - e * 2.4);
        x.restore(); sx += ww;
      } y += hh; row++;
    } x.restore();
  }
  const glow = (x, cx, cy, r, c, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, rgb(c, a)); g.addColorStop(.35, rgb(c, a * .42)); g.addColorStop(1, rgb(c, 0)); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
  function sky(x, W, top, o){
    const g = x.createLinearGradient(0, 0, 0, top + 40), R = dice(31); g.addColorStop(0, "#10271d"); g.addColorStop(.55, "#153025"); g.addColorStop(1, "#234838"); x.fillStyle = g; x.fillRect(0, 0, W, top + 60); const n = o.stars === 0 ? 0 : Math.round(W * top / 5200); for (let i = 0; i < n; i++){ const s = R(); x.fillStyle = "rgba(223,218,204," + (.15 + s * .35) + ")"; x.beginPath(); x.arc(R() * W, R() * top * .8, .5 + s * .6, 0, TAU); x.fill(); }
  }
  /* the teeth on top of the wall */
  function teeth(x, W, top, u, o){
    const n = Math.max(5, Math.round(W / (u * 1.15)) | 1), w = W / n, h = u * .92; for (let i = 0; i < n; i++) if (i % 2 === 0) stones(x, i * w - 1, top - h, w + 2, h + 2, Object.assign({}, o, {stone:u * .5, seed:40 + i, ambient:.3})); x.fillStyle = "rgba(221,215,201,0.16)"; for (let i = 0; i < n; i++) x.fillRect(i * w, i % 2 ? top - 1 : top - h, w, max(1.5, u * .05)); x.fillStyle = "rgba(2,14,8,0.5)"; x.fillRect(0, top + u * .02, W, u * .16);
  }
  function water(x, W, y, H, T, u){
    const g = x.createLinearGradient(0, y, 0, y + H); g.addColorStop(0, "#2b5342"); g.addColorStop(.3, "#163629"); g.addColorStop(1, "#05160e"); x.fillStyle = g; x.fillRect(0, y, W, H); const R = dice(5); T.forEach(([tx]) => { for (let i = 0; i < 16; i++){ const yy = y + 5 + i * H / 17, w = u * (.5 + R() * 1.3) * (1 + i / 13); x.fillStyle = "rgba(216,183,121," + (.3 - i * .016) + ")"; x.beginPath(); x.ellipse(tx + (R() - .5) * u * .9, yy, w / 2, max(1, H * .012), 0, 0, TAU); x.fill(); } });
    for (let i = 0; i < W / 26; i++){ x.fillStyle = "rgba(165,190,178," + (.1 + R() * .2) + ")"; const yy = y + 8 + R() * H; x.beginPath(); x.ellipse(R() * W, yy, u * (.3 + R() * .7), 1 + (yy - y) / H, 0, 0, TAU); x.fill(); } x.fillStyle = "rgba(2,11,6,0.55)"; x.fillRect(0, y - 6, W, 6); x.fillStyle = "rgba(217,228,201,0.34)"; x.fillRect(0, y, W, max(1.5, u * .045));
  }
  function wall(cv, W, H, o){
    const d = o.dpr || min(2, window.devicePixelRatio || 1), x = cv.getContext("2d"), u = o.stone || 40, top = o.top, sea = o.sea || 0, T = o.torches || []; cv.width = Math.round(W * d); cv.height = Math.round(H * d); x.setTransform(d, 0, 0, d, 0, 0); if (top > 0) sky(x, W, top, o); const Q = {stone:u, torches:T, seed:o.seed || 7}; if (top > 0) teeth(x, W, top, u, Q); stones(x, 0, max(0, top), W, H - max(0, top) - sea + 8, Q);
    x.save(); x.beginPath(); x.rect(0, max(0, top - u), W, H); x.clip(); x.globalCompositeOperation = "screen"; T.forEach(([tx, ty, z]) => glow(x, tx, ty, u * 6 * (z || 1), [216, 183, 121], .16)); x.globalCompositeOperation = "source-over"; if (o.lead) glow(x, o.lead[0], o.lead[1], o.lead[2], [222, 206, 168], .2);
    const v = x.createLinearGradient(0, H - sea - u * 4, 0, H - sea); v.addColorStop(0, "rgba(2,13,8,0)"); v.addColorStop(1, "rgba(2,13,8,0.62)"); x.fillStyle = v; x.fillRect(0, H - sea - u * 4, W, u * 4 + 8); [[0, 1], [W, -1]].forEach(([e, s]) => { const g = x.createLinearGradient(e, 0, e + s * W * .16, 0); g.addColorStop(0, "rgba(2,13,8,0.5)"); g.addColorStop(1, "rgba(2,13,8,0)"); x.fillStyle = g; x.fillRect(s > 0 ? 0 : W - W * .16, max(0, top - u), W * .16, H); }); x.restore(); if (sea) water(x, W, H - sea, sea, T, u);
  }

  /* ---------- the pieces that move ---------- */
  const FL = ["M20 58C6 58 0 47 3 36C5 27 12 25 12 14C17 18 19 22 19 27C22 21 23 12 19 2C31 9 38 22 37 35C37 48 32 58 20 58Z", "M20 57C10 57 6 49 8 41C10 34 15 32 16 24C20 28 21 31 21 35C24 31 25 26 24 20C31 26 33 34 32 42C31 51 27 57 20 57Z", "M20 56C14 56 12 51 13 46C14 42 18 40 18 35C22 38 23 41 23 43C25 41 26 39 26 36C29 40 29 45 28 48C27 53 24 56 20 56Z"];
  /* a chain is a thin line with links of brass on it */
  const link_ = (d, cls) => `<g class="${cls || ""}" fill="none" stroke-linecap="round"><path d="${d}" stroke="#8c7040" stroke-width="1.800"/><path d="${d}" stroke="#d2b076" stroke-width="4.800" stroke-dasharray="4 6.600"/><path d="${d}" stroke="#1c2b20" stroke-width="1.900" stroke-dasharray="4 6.600"/></g>`;
  const nail = '<circle cx="61.400" cy="10.600" r="6.500" fill="#7a582b"/><circle cx="59.200" cy="8" r="6.500" fill="#f8e9bf"/><circle cx="60" cy="9" r="6.400" fill="#c9a05a"/>';
  const chain = k => svg("0 0 120 52", "wr-ch is-" + k, k === "none" ? nail : link_("M58 14L28 50", "l") + (k === "one" ? link_("M64 14Q74 26 72 44", "r is-torn") : link_("M62 14L92 50", "r")) + nail);
  const wave = i => svg("0 0 400 40", "wr-wave is-" + i, `<path d="M0 ${[16, 13, 11][i]}Q25 ${[2, 24, 0][i]} 50 ${[16, 13, 11][i]}T100 ${[16, 13, 11][i]}T150 ${[16, 13, 11][i]}T200 ${[16, 13, 11][i]}T250 ${[16, 13, 11][i]}T300 ${[16, 13, 11][i]}T350 ${[16, 13, 11][i]}T400 ${[16, 13, 11][i]}V90H0Z" fill="${["#37614f", "#294f3e", "#17372a"][i]}"/><path d="M0 ${[16, 13, 11][i]}Q25 ${[2, 24, 0][i]} 50 ${[16, 13, 11][i]}T100 ${[16, 13, 11][i]}T150 ${[16, 13, 11][i]}T200 ${[16, 13, 11][i]}T250 ${[16, 13, 11][i]}T300 ${[16, 13, 11][i]}T350 ${[16, 13, 11][i]}T400 ${[16, 13, 11][i]}" fill="none" stroke="${["#c1bbad", "#779989", "#567a69"][i]}" stroke-width="1.600" vector-effect="non-scaling-stroke"/>`); const flat = i => { const n = wave(i); n.setAttribute("preserveAspectRatio", "none"); return n; };

  /* ---------- the same on a canvas ---------- */
  const PD = FL.map(d => window.Path2D ? new Path2D(d) : null), CO = ["#d99c55", "#f0cd8c", "#fffaf0"];
  function fire(x, cx, cy, s, t){ x.save(); x.translate(cx, cy); const k = s / 60; PD.forEach((p, i) => { if (!p) return; const a = Math.sin(t * (4 + i * 1.3) + i * 2) * .04, b = 1 + Math.sin(t * (5 + i * 1.1) + i) * .05; x.save(); x.scale(k, k * b); x.transform(1, 0, a, 1, 0, 0); x.translate(-20, -57); x.fillStyle = CO[i]; x.fill(p); x.restore(); }); x.restore(); }
  /* a shape three times: in the light, in the dark, as itself */
  const BRASS = ["#f8e9bf", "#7a582b", "#c9a05a"], lit = (x, d, c) => { const p = new Path2D(d); [[-1.3, c[0]], [1.5, c[1]], [0, c[2]]].forEach(([v, f]) => { x.translate(v, v * 1.18); x.fillStyle = f; x.fill(p); x.translate(-v, -v * 1.18); }); };
  function torch(x, cx, cy, s, t){
    const k = s / 60; x.save(); x.translate(cx, cy); x.scale(k, k); x.lineWidth = 3.2; [["#7a582b", 1.2], ["#c9a05a", 0]].forEach(([c, v]) => { x.strokeStyle = c; x.beginPath(); x.arc(v, -41 + v, 5, 0, TAU); x.stroke(); }); x.fillStyle = "#6d4f2a"; x.fill(new Path2D("M-15 -20H15L11 28H-11Z")); x.fillStyle = "#e9c98d"; x.fill(new Path2D("M-12 -17H12L8.500 26H-8.500Z")); x.restore(); fire(x, cx, cy + 25 * k, s * .5, t);
    x.save(); x.translate(cx, cy); x.scale(k, k); lit(x, "M-17 -20H-13L-9 28H-13ZM17 -20H13L9 28H13Z", BRASS); lit(x, "M-21 -19L-8 -35H8L21 -19Z", BRASS); lit(x, "M-14 27H14L11 35H-11Z", BRASS); x.restore();
  }
  function links(x, x1, y1, x2, y2, w){ const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1), n = max(1, Math.round(L / (w * 1.55))), s = L / n; x.save(); x.translate(x1, y1); x.rotate(a); for (let i = 0; i < n; i++){ x.save(); x.translate((i + .5) * s, 0); if (i % 2) x.scale(1, .5); x.lineWidth = w * .5; x.strokeStyle = "rgba(5,21,14,0.7)"; x.beginPath(); x.ellipse(0, 0, s * .6, w * .4, 0, 0, TAU); x.stroke(); x.lineWidth = w * .28; x.strokeStyle = "#cda96b"; x.stroke(); x.lineWidth = w * .08; x.strokeStyle = "#f1deb2"; x.beginPath(); x.ellipse(0, -w * .05, s * .56, w * .38, 0, PI * 1.1, PI * 1.7); x.stroke(); x.restore(); } x.restore(); }
  function bolt(x, cx, cy, r){ [["#7a582b", .2], ["#f8e9bf", -.14], ["#c9a05a", 0]].forEach(([c, v]) => { x.fillStyle = c; x.beginPath(); x.arc(cx + r * v, cy + r * v * 1.18, r, 0, TAU); x.fill(); }); }

  /* ---------- pictures of crests, made once ---------- */
  const IM = new Map(), pic = s => { const k = [s.c, s.m > 19 ? 20 : s.m, s.g || 0].join(); if (!IM.has(k)) IM.set(k, STK.image(window.CREST.svg(s.c, {n:s.m, fire:s.g || 0}), 620)); return IM.get(k); };
  /* how much bigger than the bare crest the picture is: a frame and a fire stand around it */
  const span = s => { const n = window.CREST.svg(s.c, {n:s.m, fire:s.g || 0}); return (Number(n.getAttribute("viewBox").split(" ")[2]) + 20) / 120; };
  const shade = (x, on, b) => { x.shadowColor = on ? "rgba(2,12,7,0.7)" : "transparent"; x.shadowBlur = on ? b || 26 : 0; x.shadowOffsetY = on ? (b || 26) * .5 : 0; };
  const fit = (x, t, face, big, w, low) => { let s = big; for (; s > (low || 34); s -= 3){ x.font = face.replace("$", s + "px"); if (x.measureText(t).width <= w) break; } return s; };
  /* a headline in as many lines as it needs, as big as it can be */
  const head = (x, t, cx, y, w, h, big) => {
    const q = String(t).split(" "), n = q.length; let L = [q.join(" ")], s = big; x.font = "700 100px ExileHead"; const wide = l => max(...l.map(a => x.measureText(a).width));
    const cut = k => { let best = null; const go = (i, left, a) => { if (left === 1){ const b = a.concat(q.slice(i).join(" ")), m = wide(b); if (!best || m < best.m) best = {m, b}; return; } for (let e = i + 1; e <= n - left + 1; e++) go(e, left - 1, a.concat(q.slice(i, e).join(" "))); }; if (n >= k) go(0, k, []); return best; }, C = [1, 2, 3].map(cut).filter(Boolean);
    for (; s > 44; s -= 4){ const k = C.find(a => a.b.length * s * 1.02 <= h && a.m * s / 100 <= w); if (k){ L = k.b; break; } } if (s <= 44) L = C[C.length - 1].b; x.font = "700 " + s + "px ExileHead"; const y0 = y + (h - L.length * s * 1.02) / 2; L.forEach((a, i) => x.fillText(a, cx, y0 + s * .84 + i * s * 1.02)); return y0 + L.length * s * 1.02;
  };
  const rr = (x, X, Y, W, H, r) => { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, W, H, r); else x.rect(X, Y, W, H); };
  async function poster(o){
    const W = 1080, H = 1350, c = document.createElement("canvas"), w = o.war, S = h => w.H[h], one = o.kind === "win" ? o.e.win : o.kind === "fall" ? o.e.out[0] : null; await Promise.all(["700 100px ExileHead", "800 100px 'ExileHead'", "600 40px ExileText"].map(f => document.fonts.load(f)));
    const win = o.kind === "win", sea = win ? 250 : o.kind === "fall" ? 500 : 0, T = win ? [[130, 560, 1.5], [950, 560, 1.5]] : [[110, 420, 1.4], [970, 420, 1.4]]; wall(c, W, H, {top:win ? 210 : 250, sea, stone:86, torches:T, seed:3, dpr:1, lead:[W / 2, win ? 640 : 560, 620]}); const x = c.getContext("2d"); x.textAlign = "center"; T.forEach(([a, b]) => torch(x, a, b, 150, .4));
    const hang = async (h, cx, cy, z, r, o2) => { const s = S(h) || h, im = await pic(s), k = span(s), d = z * k; o2 = o2 || {}; if (!o2.loose){ links(x, cx, cy - z * .82, cx - z * .3, cy - z * .4, z * .07); links(x, cx, cy - z * .82, cx + z * .3, cy - z * .4, z * .07); bolt(x, cx, cy - z * .82, z * .055); } x.save(); x.translate(cx, cy); x.rotate(r || 0); shade(x, true, z * .12); x.drawImage(im, -d / 2, -d / 2, d, d * im.height / im.width); shade(x, false); x.restore(); };
    const foot = () => { x.fillStyle = "rgba(2,13,8,0.72)"; x.fillRect(0, H - 104, W, 104); x.textAlign = "left"; x.fillStyle = "#d5cfc1"; x.font = "600 36px ExileText"; x.fillText("joinexile.com/wars", 56, H - 40); x.textAlign = "right"; x.fillStyle = "#fbf6eb"; x.font = "700 54px ExileHead"; x.fillText("Exile.", W - 56, H - 36); x.textAlign = "center"; };
    const plate = (cx, y, big, small, f) => { x.font = "800 " + f + "px 'ExileHead'"; const a = x.measureText(big).width; x.font = "600 " + f * .3 + "px ExileText"; const b = x.measureText(small).width, w1 = max(a, b) + f * .7, h1 = f * 1.42; x.fillStyle = "#14302a"; rr(x, cx - w1 / 2, y, w1, h1, f * .22); x.fill(); x.lineWidth = 3; x.strokeStyle = "#d8b779"; x.stroke(); x.fillStyle = "#e3c48b"; x.font = "800 " + f + "px 'ExileHead'"; x.fillText(big, cx, y + f * .88); x.fillStyle = "#ece6d8"; x.font = "600 " + f * .3 + "px ExileText"; x.fillText(small, cx, y + f * 1.22); };
    if (win){
      const s = S(one), n = w.H[one] ? RV.num(o.e.few ? o.e.sum[one] : o.e.v[one].avg) : ""; glow(x, W / 2, 600, 560, [216, 183, 121], .4); await hang(one, W / 2, 620, 450); shade(x, true, 24); x.fillStyle = "#fbf6eb"; x.font = "600 42px ExileText"; x.fillText(w.nm, W / 2, 80); x.fillStyle = "#d8b779"; const k = fit(x, "Last house standing", "700 $ ExileHead", 112, 930); x.fillText("Last house standing", W / 2, 92 + k); shade(x, false); plate(W / 2, 812, n, "right picks per person", 124); shade(x, true, 24); x.fillStyle = "#fbf6eb"; head(x, s.n, W / 2, 1008, 980, 160, 160); x.fillStyle = "#eae4d6"; x.font = "600 40px ExileText"; x.fillText(o.houses > 1 ? o.houses + " houses, one left." : "Nobody else is left.", W / 2, 1214); shade(x, false); foot(); return c;
    }
    if (o.kind === "fall"){
      const F = o.e.out, n = F.length, zz = n > 2 ? 290 : n > 1 ? 350 : 440, cy = n > 1 ? 770 : 750, edge = (y, a, l, ph) => { x.beginPath(); for (let X = -10; X <= W + 10; X += 10) x.lineTo(X, y + Math.sin(X / l * TAU + ph) * a); }, sheet = (y, a, l, ph, tone, line) => { edge(y, a, l, ph); x.lineTo(W + 10, H); x.lineTo(-10, H); x.fillStyle = tone; x.fill(); edge(y, a, l, ph); x.strokeStyle = line; x.lineWidth = 4; x.stroke(); };
      sheet(cy + 70, 12, 330, 1, "rgba(57,101,81,0.9)", "#c1bbad"); for (let i = n - 1; i >= 0; i--) await hang(F[i], W / 2 + (n > 1 ? (i - (n - 1) / 2) * min(330, 930 / n) : 0), cy + (i % 2) * 40, zz, [-.3, .32, -.2, .36, -.28][i % 5], {loose:true});
      const g = x.createLinearGradient(0, cy + 100, 0, H); g.addColorStop(0, "rgba(39,79,62,0.94)"); g.addColorStop(.6, "rgba(16,43,32,0.97)"); g.addColorStop(1, "#04150e"); sheet(cy + zz * .27 + 20, 15, 390, 3, g, "#d7d1c3");
      /* the stamp, across the water line */
      x.save(); x.translate(W / 2, 1000); x.font = "700 132px ExileHead"; const ww = x.measureText("Exiled").width + 110; rr(x, -ww / 2, -86, ww, 168, 30); x.fillStyle = "#6b2c23"; x.fill(); x.fillStyle = "#f6cdc1"; x.fillText("Exiled", 0, 42); x.restore();
      shade(x, true, 24); x.fillStyle = "#fbf6eb"; x.font = "600 42px ExileText"; x.fillText(w.nm + ", " + o.e.name, W / 2, 86); const t = n > 1 ? ["", "", "Two", "Three", "Four", "Five", "Six"][n] + " houses fell" : S(F[0]).n + " fell"; head(x, t, W / 2, n > 1 ? 290 : 250, 730, 240, 190); x.fillStyle = "#eae4d6"; const s1 = n > 1 ? window.WAR.names(w, F, 3) + "." : RV.num(o.e.v[F[0]].avg) + " right picks per person. " + (o.e.v[F[0]].p < o.e.v[F[0]].m ? (o.e.v[F[0]].m - o.e.v[F[0]].p) + " of them never picked." : ""), k = fit(x, s1, "600 $ ExileText", 42, 980, 26); x.font = "600 " + k + "px ExileText"; x.fillText(s1, W / 2, 1154); const left = o.e.rank.length - n + (o.e.back ? 1 : 0); x.fillText(left + " houses left.", W / 2, 1212); shade(x, false); foot(); return c;
    }
    /* "call": everybody who is there already, and one empty hook. "live": the wall as it stands */
    const L = (o.R ? o.R.on.concat(o.R.late) : Object.keys(w.H)).slice(0, o.kind === "call" ? 7 : 8), me = o.me && S(o.me); if (o.me && o.kind === "call"){ const i = L.indexOf(o.me); if (i > 0){ L.splice(i, 1); L.unshift(o.me); } } const small = L.slice(1, 5), open = o.kind === "call"; shade(x, true, 24); x.fillStyle = "#fbf6eb"; x.font = "600 40px ExileText"; x.fillText(w.nm, W / 2, 92); shade(x, false);
    await hang(L[0], open && L.length < 2 ? W / 2 - 200 : W / 2, open && L.length < 2 ? 640 : 520, L.length < 2 ? 340 : 316); const row = open ? small.slice(0, 3).concat(null) : small; if (L.length < 2 && open){ hole(x, W / 2 + 200, 640, 340); } else for (let i = 0; i < row.length; i++){ const cx = W / 2 + (i - (row.length - 1) / 2) * 246; if (row[i]) await hang(row[i], cx, 836, 178, !open && i === row.length - 1 ? .2 : 0); else hole(x, cx, 836, 178); }
    shade(x, true, 24); x.fillStyle = "#fbf6eb"; const t = open ? (me ? me.n : S(L[0]).n) + " calls out your house" : o.line || "Who falls next?"; head(x, t, W / 2, 974, 980, 200, 118); x.fillStyle = "#e3ddcf"; const s2 = open ? "Bring your chat. The worst house falls off the wall." : o.sub || "", k = fit(x, s2, "600 $ ExileText", 40, 960, 26); x.font = "600 " + k + "px ExileText"; x.fillText(s2, W / 2, 1218); shade(x, false); foot(); return c;
  }
  /* an empty hook with the shadow of a crest */
  function hole(x, cx, cy, z){ links(x, cx, cy - z * .82, cx - z * .3, cy - z * .4, z * .07); links(x, cx, cy - z * .82, cx + z * .3, cy - z * .4, z * .07); bolt(x, cx, cy - z * .82, z * .055); x.save(); x.translate(cx - z / 2, cy - z / 2); x.scale(z / 120, z / 120); const p = new Path2D("M60 7Q82 19 106 18V58C106 88 86 105 60 114C34 105 14 88 14 58V18Q38 19 60 7Z"); x.fillStyle = "rgba(4,17,11,0.8)"; x.fill(p); x.lineWidth = 3; x.strokeStyle = "rgba(238,232,218,0.7)"; x.setLineDash([9, 8]); x.stroke(p); x.setLineDash([]); x.fillStyle = "#fbf6eb"; x.font = "700 72px ExileHead"; x.textAlign = "center"; x.fillText("?", 58, 86); x.restore(); }
  window.WART = {wall, stones, sky, water, glow, chain, wave:flat, fire, torch, links, bolt, pic, span, head, fit, shade, poster, hole, dice};
})();
