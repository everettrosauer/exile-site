/* The kick: flick a field goal through the wind. Every hit moves you back, three misses and you are out.
   One canvas, our own little 3D: the posts stand still at z 0, the ball and the camera move. The flight (PH) knows nothing about the screen, so a script can test it: /tmp/kick/phys.test.mjs.
   Today: the same distances, winds and weather for everybody (AR.rng("kick " + day)). Endless: your own luck. The run stays on this device: AR.store "kick" {best, day, dayBest, runs}.
   A dare link: ?beat=57&from=Maya puts Maya's mark on the grass. */
(function(){
  "use strict";
  const {$, el} = EX, {h, btn, ico} = AR, root = $("main"), C = $("kk-c"), calm = () => AR.CALM.matches, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  let X = C.getContext("2d", {alpha:false});
  const NFL = 68, ICE = "#EAF0FF", NAVY = "#0A1440", FROM = 25;      /* the longest field goal in NFL history: Jaguars, November 2, 2025. Still standing in December 2026 */

  /* ---------- the flight. Meters and seconds. The posts stand at z 0, the ball starts at z minus the distance. Nothing in here knows about the screen, so a script can test it ---------- */
  const PH = (() => {
    const YD = .9144, MPH = .44704, HALF = 2.82, BAR = 3.05, TOP = 13.7, R = .21, G = 9.81, DRAG = .0062, DT = 1 / 240, HASH = 2.82, MID = .62;
    const loft = d => (28 + 10 * Math.min(1, Math.max(0, (d - 25) / 40))) * Math.PI / 180, speed = p => 11 + 27 * Math.pow(Math.max(0, Math.min(1, p)), .82);
    /* k: {d yards, h hash -1 0 1, w wind mph, a its angle: 0 blows to the right, up is with the kick}, s: {az where it starts to, p power 0 to 1, bend} */
    const flat = (d, p) => (.2 + .2 * Math.min(1, (d - 25) / 25)) * Math.max(0, p - .3 - (d - 25) * .0098);      /* more power than it takes makes the ball fly flatter and faster, not higher */
    const start = (k, s) => { const e = loft(k.d) - flat(k.d, s.p), v = speed(s.p), D = k.d * YD; return {x:k.h * HASH, y:.16, z:-D, vx:v * Math.cos(e) * Math.sin(s.az), vy:v * Math.sin(e), vz:v * Math.cos(e) * Math.cos(s.az), wx:k.w * MPH * Math.cos(k.a), wz:k.w * MPH * Math.sin(k.a), curl:.744 * (s.bend || 0) / D, t:0, hit:"", res:null}; };
    const knock = (b, nx, ny, nz, e) => { const q = b.vx * nx + b.vy * ny + b.vz * nz; if (q >= 0) return false; b.vx -= (1 + e) * q * nx; b.vy -= (1 + e) * q * ny; b.vz -= (1 + e) * q * nz; b.curl = 0; return true; };
    const step = b => {
      const rx = b.vx - b.wx, rz = b.vz - b.wz, s = Math.hypot(rx, b.vy, rz) * DRAG, sp = Math.hypot(b.vx, b.vz), c = b.curl * sp, was = b.z;
      const ax = -s * rx + c * b.vz, ay = -G - s * b.vy, az = -s * rz - c * b.vx; b.vx += ax * DT; b.vy += ay * DT; b.vz += az * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT; b.t += DT;
      if (b.z > -.5 && b.z < .5 && b.y > BAR - .3 && b.y < TOP + .2) for (const sx of [-1, 1]){ const dx = b.x - sx * (HALF + .06), r = Math.hypot(dx, b.z); if (r < R && r > 0 && knock(b, dx / r, 0, b.z / r, .5)){ b.hit = "post"; b.side = sx; b.bang = (b.bang || 0) + 1; } }
      if (b.z > -.5 && b.z < .5 && Math.abs(b.x) < HALF){ const dy = b.y - BAR, r = Math.hypot(dy, b.z); if (r < R && r > 0 && knock(b, 0, dy / r, b.z / r, .5)){ b.hit = "bar"; b.bang = (b.bang || 0) + 1; } }
      if (!b.res){
        if (b.cross === undefined && was < 0 && b.z >= 0) b.cross = {x:b.x, y:b.y};
        if (was < .3 && b.z >= .3){ const ok = Math.abs(b.x) < HALF && b.y > BAR; b.res = ok ? {good:true, mid:!b.hit && Math.abs(b.x) < MID, x:b.x} : miss(b); }
        else if (b.z < .3 && (b.y < .12 || (b.y < BAR - .3 && b.vy < 0 && b.z < -.6))) b.res = b.hit ? miss(b) : {good:false, how:"short", by:Math.max(1, Math.round((-b.z) / YD)), x:b.x};
        else if (b.hit && b.vz <= 0 && b.z < -.4) b.res = miss(b);
      }
      if (b.y < .12 && b.vy < 0){ b.y = .12; b.vy *= -.48; b.vx *= .62; b.vz *= .62; b.floor = true; }
    };
    const miss = b => { if (b.hit) return {good:false, how:"doink", on:b.hit, x:b.x}; const ft = (Math.abs(b.x) - HALF) / .3048; if (ft <= 0) return {good:false, how:"under", x:b.x}; return {good:false, how:"wide", side:b.x < 0 ? "left" : "right", ft, low:b.y < BAR, x:b.x}; };
    const fly = (k, s) => { const b = start(k, s); for (let i = 0; i < 240 * 8 && !b.res; i++) step(b); return b; };
    const need = k => { for (let p = .05; p <= 1; p += .02){ const b = fly(Object.assign({}, k, {h:0, w:k.w * Math.sin(k.a), a:Math.PI / 2}), {az:0, p}); if (b.res && b.res.good) return p; } return 1; };
    return {YD, MPH, HALF, BAR, TOP, HASH, MID, DT, start, step, fly, need, speed, loft};
  })();

  /* ---------- the kicks. A list, thrown from words, so today is the same for everybody ---------- */
  const series = words => {
    const r = AR.rng(words), sky = r(), out = []; let d = FROM;
    const wind = i => { const w = Math.round(Math.min(20, 4 + i * 1.7) * (.35 + .65 * r())), side = r() < .5, lean = (r() - .5) * 1.1; return {w, a:side ? Math.PI - lean : lean}; };
    for (let i = 0; i < 40; i++){ const w = wind(i), k = {d, h:i ? [-1, 0, 1][Math.floor(r() * 3)] : 0, w:w.w, a:w.a, big:i % 5 === 4}; const ice = wind(i + 1); if (k.big) k.ice = ice; out.push(k); d += 3 + Math.floor(r() * 3); }
    out.sky = sky < .5 ? "clear" : sky < .74 ? "rain" : "snow"; return out;
  };

  /* ---------- what is kept ---------- */
  const day = AR.day(), dare = (d => d && d.score <= 110 ? d : null)(AR.dare()), who = dare ? dare.name.split(" ")[0].slice(0, 14) : "", more = Object.assign({team:"", seen:false, pts:0}, AR.store.get("kick_more") || {});
  let kept = Object.assign({best:0, day, dayBest:0, runs:0}, AR.store.get("kick") || {}); if (kept.day !== day){ kept.day = day; kept.dayBest = 0; }
  const keep = () => { AR.store.set("kick", kept); AR.store.set("kick_more", more); };
  /* somebody to chase in every run: a friend's dare, or the next house bot. Their kicks move a yard or so from day to day */
  const BOTS = [["Sal", 33], ["Penny", 39], ["Chalk", 46], ["Boomer", 53], ["Nana", 61]].map(([name, n]) => ({name, n:n + Math.floor(AR.rng("kick " + name + day)() * 3) - 1})).concat({name:"The NFL record", n:NFL}), chase = d => dare ? {name:who, n:dare.score} : BOTS.find(b => b.n > d) || null;
  const S = {st:"tee", mode:"day", list:series("kick " + day), i:0, miss:0, pts:0, shots:[], t:0, hype:0, hush:0, trail:[], ball:null, spin:0, shake:0, sway:null, pose:"hold", keys:0, face:0, board:["", ""], taps:0};
  const V = {W:0, H:0, k:1, f:600, hy:300, cx:200, m:0, tilt:0, tab:0}, cam = {x:0, y:2.4, z:-26}, EYE = 2.4;
  let team = null, look = null; const cur = () => S.list[S.i];

  /* ---------- sounds of our own: the post, the foot, the heart, the crowd that holds its breath. Only when the speaker is on ---------- */
  const A = {c:null, bed:null}, loud = () => !!(window.SHELL && SHELL.sound && SHELL.sound());
  const ac = () => { if (!loud()) return null; try { if (!A.c) A.c = new (window.AudioContext || window.webkitAudioContext)(); if (A.c.state !== "running") A.c.resume().catch(() => {}); } catch (_) { return null; } return A.c; };
  const ring = (f, to, d, v, at, type) => { const c = ac(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (at || 0); o.type = type || "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .02); };
  const snd = {
    doink:() => { ring(612, 588, .85, .3); ring(1487, 1460, .5, .13); ring(2390, 2350, .28, .08); ring(180, 90, .09, .3); },
    foot:() => { ring(150, 46, .15, .5); ring(420, 120, .05, .16, 0, "triangle"); },
    heart:() => { ring(66, 40, .16, .5); ring(58, 36, .18, .36, .2); },
    bed(v){ const c = ac(); if (!c) return; if (!A.bed){ const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let w = 0; for (let i = 0; i < n; i++){ w = w * .9 + (Math.random() * 2 - 1) * .1; d[i] = w * 3; } const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; q.type = "bandpass"; q.frequency.value = 620; q.Q.value = .5; g.gain.value = .0001; s.connect(q); q.connect(g); g.connect(c.destination); s.start(); A.bed = g; } A.bed.gain.cancelScheduledValues(c.currentTime); A.bed.gain.setTargetAtTime(Math.max(.0001, v), c.currentTime, .16); },
  };
  document.addEventListener("visibilitychange", () => { if (A.c) (document.hidden ? A.c.suspend() : A.c.resume()).catch(() => {}); last = 0; });

  /* ---------- colors ---------- */
  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, blend = (a, b, k) => { const p = hex(a), q = hex(b); return "rgb(" + p.map((v, i) => Math.round(mix(v, q[i], k))).join(",") + ")"; }, lum = c => { const [r, g, b] = hex(c); return (r * .3 + g * .59 + b * .11) / 255; };
  const WORDS = {}, rings = t => WORDS[t] || (WORDS[t] = ART.word(t, 0, 0, 100, 1e5, null, 12).split("Z").filter(Boolean).map(r => { const n = r.replace(/[A-Za-z]/g, " ").trim().split(/[ ,]+/).map(Number), o = []; for (let i = 0; i + 1 < n.length; i += 2) o.push([n[i], n[i + 1]]); return o; }));

  /* ---------- the ball: a real football, lit pixel by pixel once, 24 pictures of one turn end over end ---------- */
  const TURN = 24, BALL = []; let bigBall = null;
  const paintBall = (n, a) => {
    const c = el("canvas"); c.width = c.height = n; const x = c.getContext("2d"), im = x.createImageData(n, n), d = im.data, ca = Math.cos(a), sa = Math.sin(a), RW = .6, prof = u => { const q = 1 - u * u; return q <= 0 ? -1 : RW * Math.pow(q, .74); };
    const inside = (px, py, pz) => { const u = py * ca + pz * sa, v = -py * sa + pz * ca; return Math.abs(u) < 1 && Math.hypot(px, v) < prof(u); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){
      const px = (i + .5 - n / 2) / (n / 2) * 1.03, py = -(j + .5 - n / 2) / (n / 2) * 1.03; if (Math.abs(px) > RW + .02) continue; let z = -1.05, hit = false;
      for (let s = 0; s < 15; s++){ if (inside(px, py, z)){ hit = true; break; } z += .14; } if (!hit) continue; let lo = z - .14, hi = z; for (let s = 0; s < 6; s++){ const m = (lo + hi) / 2; if (inside(px, py, m)) hi = m; else lo = m; } z = hi;
      const u = py * ca + z * sa, v = -py * sa + z * ca, r = Math.hypot(px, v), dr = -2 * u * RW * .74 * Math.pow(Math.max(.02, 1 - u * u), -.26); let nu = -dr, nv = v / (r || 1), nx = px / (r || 1), L = Math.hypot(nu, 1); nu /= L; nv /= L; nx /= L; const ny = nu * ca - nv * sa, nz = nu * sa + nv * ca;
      const lit = Math.max(0, nx * -.42 + ny * .72 + nz * -.55), rim = Math.pow(1 - Math.min(1, Math.abs(nz)), 2.6), sp = Math.pow(Math.max(0, nx * -.3 + ny * .55 + nz * -.78), 22), ang = Math.atan2(px, v), au = Math.abs(u);
      let R = 150, G = 78, B = 36; const peb = ((i * 7 + j * 13) % 5 - 2) * 3; if (au > .6 && au < .73){ R = 244; G = 246; B = 255; } const lace = Math.abs(ang) < .085 && au < .36 || Math.abs(ang) < .3 && au < .36 && ((u + 2) * 9) % 1 < .34; if (lace){ R = 250; G = 250; B = 255; } else if (Math.abs(Math.sin(ang * 2)) < .03 && au < .97){ R *= .62; G *= .6; B *= .6; }
      const k = .3 + lit * .98, o = (j * n + i) * 4; d[o] = Math.min(255, R * k + sp * 150 + rim * 60 + peb); d[o + 1] = Math.min(255, G * k + sp * 150 + rim * 84 + peb); d[o + 2] = Math.min(255, B * k + sp * 150 + rim * 190 + peb); d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0); return c;
  };
  const smooth = (c, n) => { const o = el("canvas"); o.width = o.height = n; const x = o.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, n, n); return o; };
  const makeBalls = () => { bigBall = smooth(paintBall(300, 0), 200); BALL[0] = smooth(paintBall(160, 0), 112); let i = 1; const go = () => { const t0 = performance.now(); while (i < TURN && performance.now() - t0 < 9){ BALL[i] = smooth(paintBall(160, i / TURN * TAU), 112); i++; } if (i < TURN) setTimeout(go, 12); }; setTimeout(go, 60); };
  const frame = a => { const i = ((Math.round(a / TAU * TURN) % TURN) + TURN) % TURN; for (let k = 0; k < TURN; k++){ const f = BALL[(i + k) % TURN]; if (f) return f; } return bigBall; };

  /* ---------- the stadium behind the posts, painted once: two tiers of people, the lights, the big board. In meters ---------- */
  const WALL = 13, BY = 46; let back = null, BX = 40, BQ = 20, seats = [], glow = null;
  const makeGlow = () => { glow = el("canvas"); glow.width = glow.height = 128; const x = glow.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.12, "rgba(235,242,255,.85)"); g.addColorStop(.4, "rgba(150,175,255,.26)"); g.addColorStop(1, "rgba(110,140,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); };
  const bowl = x => (V.W > V.H ? .0013 : .0042) * x * x;
  function makeBack(){
    const wide = V.W > V.H; BX = wide ? 92 : 38; BQ = wide ? 11 : 24; back = el("canvas"); back.width = BX * 2 * BQ; back.height = BY * BQ; const x = back.getContext("2d"), r = AR.rng("crowd"), q = BQ, U = v => (v + BX) * q, Y = v => (BY - v) * q; seats = [];
    const c1 = look.c1, pale = lum(c1) < .16 ? look.g || "#6C86FF" : c1, shirts = [c1, c1, pale, pale, "#FFFFFF", ICE, look.c2 && look.c2 !== "#111111" ? look.c2 : "#8EA4FF", "#3C57F3", "#2438C8", "#8EA4FF"], skin = ["#F3C9A5", "#D99A6C", "#A9683F", "#6E4226", "#FFE0C2"];
    let g = x.createRadialGradient(U(0), Y(12), 0, U(0), Y(12), 46 * q); g.addColorStop(0, "rgba(96,124,255,.75)"); g.addColorStop(.5, "rgba(60,87,243,.32)"); g.addColorStop(1, "rgba(60,87,243,0)"); x.fillStyle = g; x.fillRect(0, 0, back.width, back.height);
    const shape = (y0, y1, fill) => { x.beginPath(); for (let i = -BX; i <= BX; i += 2) x.lineTo(U(i), Y(y1 + bowl(i))); for (let i = BX; i >= -BX; i -= 2) x.lineTo(U(i), Y(y0 + bowl(i) * (y0 < 2 ? 0 : 1))); x.closePath(); x.fillStyle = fill; x.fill(); };
    const tier = (y0, rows, dark, up) => { const top = y0 + rows * .74; g = x.createLinearGradient(0, Y(top + 4), 0, Y(y0)); g.addColorStop(0, up ? "#0B1450" : "#101C66"); g.addColorStop(1, up ? "#15237E" : "#1D2F9C"); shape(y0, top + .3, g);
      for (let n = rows - 1; n >= (up ? 0 : -Math.ceil(bowl(BX) / .74)); n--) for (let i = -BX; i < BX; i += .56){ const sx = i + (n % 2) * .28 + (r() - .5) * .12, lane = ((sx + 200.2) % 9.4) < .8; if (lane || r() < .05) continue; const sy = y0 + n * .74 + bowl(sx); if (sy < 2) continue; const c = shirts[Math.floor(r() * shirts.length)], sk = skin[Math.floor(r() * 5)], sh = dark + Math.max(0, n) / rows * .26, a = U(sx), b = Y(sy);
        x.fillStyle = blend(c, "#0A1246", sh); x.fillRect(a - .22 * q, b - .42 * q, .44 * q, .46 * q); x.fillStyle = blend(sk, "#0A1246", sh * .9); x.fillRect(a - .12 * q, b - .68 * q, .24 * q, .27 * q); if (r() < (wide ? .045 : .075) && Math.abs(sx) < BX - 1 && !(Math.abs(sx) < 7.2 && sy > 14.4 && sy < 22.6)) seats.push({x:sx, y:sy, c:blend(c, "#0A1246", sh * .55), s:blend(sk, "#0A1246", sh * .4), p:r() * TAU, v:.8 + r() * .7}); }
      for (let i = -BX; i < BX; i += 9.4){ const sx = i + ((BX - 200.2 % 9.4) % 9.4) * 0 + .4; x.fillStyle = "rgba(160,180,255,.07)"; x.fillRect(U(sx), Y(top + bowl(sx)), .5 * q, rows * .74 * q); } return top; };
    const led = (y0, y1, bg, words, ink) => { shape(y0, y1, bg); x.save(); x.font = "italic 900 " + (y1 - y0) * q * .78 + "px Saira, sans-serif"; x.fillStyle = ink; x.textBaseline = "middle"; x.textAlign = "center"; for (let i = -BX + 4; i < BX; i += 11) x.fillText(words[Math.abs(Math.round(i / 11)) % words.length], U(i), Y((y0 + y1) / 2 + bowl(i) * (y0 < 1 ? 0 : 1))); x.restore(); };
    const strip = lum(c1) > .7 || !more.team ? "#0A1440" : blend(c1, "#0A1440", .25), top2 = tier(11.6, 13, .5, true); tier(1.9, 11, .34, false); led(10.1, 11.7, strip, ["LOUDER", "EXILE", "NOISE"], "#fff"); led(0, 1.9, strip, ["EXILE", "NO PRESSURE", "EXILE", "KICK IT"], "#fff");
    shape(top2 + .2, top2 + 1.3, "#0A1246"); shape(top2 + 1.15, top2 + 1.35, "rgba(190,206,255,.8)");
    x.globalCompositeOperation = "lighter"; for (let i = -BX + 1; i < BX; i += 1.9) x.drawImage(glow, U(i) - 1.1 * q, Y(top2 + .8 + bowl(i)) - 1.1 * q, 2.2 * q, 2.2 * q); x.globalCompositeOperation = "source-over";
    (wide ? [-74, -46, -20, 20, 46, 74] : [-28, -11.5, 11.5, 28]).forEach(p => { const b0 = top2 + 1 + bowl(p), t = b0 + 5.2; x.strokeStyle = "#16227C"; x.lineWidth = .34 * q; x.beginPath(); x.moveTo(U(p - .8), Y(b0)); x.lineTo(U(p - .8), Y(t)); x.moveTo(U(p + .8), Y(b0)); x.lineTo(U(p + .8), Y(t)); x.stroke(); x.fillStyle = "#0B1450"; x.fillRect(U(p - 3.1), Y(t + 3), 6.2 * q, 3.2 * q); x.globalCompositeOperation = "lighter";
      const gb = x.createLinearGradient(0, Y(t), 0, Y(0)); gb.addColorStop(0, "rgba(170,192,255,.2)"); gb.addColorStop(1, "rgba(170,192,255,0)"); x.fillStyle = gb; x.beginPath(); x.moveTo(U(p - 3), Y(t + 1)); x.lineTo(U(p + 3), Y(t + 1)); x.lineTo(U(p * .55 + 11), Y(0)); x.lineTo(U(p * .55 - 11), Y(0)); x.fill();
      for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) x.drawImage(glow, U(p - 2.5 + a * 1.25) - .95 * q, Y(t + 2.4 - b * .95) - .95 * q, 1.9 * q, 1.9 * q); x.globalAlpha = .8; x.drawImage(glow, U(p) - 9 * q, Y(t + 1.4) - 9 * q, 18 * q, 18 * q); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; });
  }

  /* ---------- our guy, who holds the ball: a few round lines, drawn once for each mood ---------- */
  const GUY = {}; const POSE = {
    hold:{face:"hope", back:[[78, 146], [62, 178], [92, 196]], legs:[[[92, 206], [70, 236], [26, 240]], [[112, 206], [160, 190], [160, 240]]], front:[[142, 146], [190, 158], [236, 166]], feet:[[20, 236], [172, 240]], head:[120, 74], lean:6},
    good:{face:"happy", back:[[80, 146], [36, 112], [30, 56]], legs:[[[94, 200], [72, 226], [66, 240]], [[122, 200], [150, 220], [158, 240]]], front:[[142, 146], [190, 112], [196, 56]], feet:[[60, 240], [170, 240]], head:[112, 72], lean:0},
    bad:{face:"panic", back:[[80, 146], [34, 128], [62, 74]], legs:[[[96, 200], [88, 224], [84, 240]], [[120, 200], [130, 224], [134, 240]]], front:[[142, 146], [190, 128], [164, 74]], feet:[[76, 240], [146, 240]], head:[112, 78], lean:0},
  };
  const makeGuy = async () => { for (const k in POSE){ const p = POSE[k], c = el("canvas"), q = 2; c.width = 270 * q; c.height = 262 * q; const x = c.getContext("2d"); x.scale(q, q); x.lineCap = x.lineJoin = "round"; const l = (pts, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); pts.forEach((a, i) => i ? x.lineTo(...a) : x.moveTo(...a)); x.stroke(); };
      const c1 = more.team ? look.c1 : "#F4F6FF", c2 = more.team ? look.c2 || "#fff" : "#3C57F3", pants = more.team ? (lum(look.c1) > .75 ? "#3C57F3" : "#F4F6FF") : "#2438C8", arm = "#3C57F3", tx = 110 + p.lean, body = [[tx - 4, 196], [tx, 158]], shoe = p.feet.map(([a, b]) => [[a - 6, b], [a + 12, b]]), hand = [p.back[2], p.front[2]].map(a => [a, [a[0] + .1, a[1]]]);
      const parts = [[p.back, 20, arm], [hand[0], 28, "#fff"], [p.legs[0], 30, pants], [shoe[0], 20, "#FF8A1E"], [body, 78, c1], [p.legs[1], 30, pants], [shoe[1], 20, "#FF8A1E"], [[p.back[0], [mix(p.back[0][0], p.back[1][0], .42), mix(p.back[0][1], p.back[1][1], .42)]], 30, c1], [p.front, 20, arm], [[p.front[0], [mix(p.front[0][0], p.front[1][0], .42), mix(p.front[0][1], p.front[1][1], .42)]], 30, c1], [hand[1], 28, "#fff"]];
      parts.forEach(a => l(a[0], a[1] + 17, ICE)); parts.forEach(a => l(a[0], a[1] + 8, NAVY)); parts.forEach((a, i) => { l(a[0], a[1] + 5, NAVY); l(a[0], a[1], a[2]); if (i === 4){ x.save(); x.globalAlpha = .16; l([[tx + 26, 192], [tx + 28, 164]], 20, "#050A30"); x.restore(); x.font = "italic 900 46px Saira, sans-serif"; x.textAlign = "center"; x.fillStyle = more.team ? look.n || "#fff" : "#2438C8"; x.save(); x.translate(tx, 200); x.fillText("0", 0, 0); x.restore(); l([[tx - 36, 218], [tx + 32, 218]], 7, c2); } });
      try { const im = await STK.image(STK.guy(p.face, "kick", HAT()), 260); x.drawImage(im, p.head[0] - 66, p.head[1] - 66, 132, 132 * im.height / im.width); } catch (_) {} GUY[k] = c; } };
  const HAT = () => (STK.hats || []).includes("none") ? "none" : (STK.hats || []).includes("helmet") ? "helmet" : undefined;

  /* ---------- the camera: stands behind the ball, runs after it ---------- */
  const lens = () => { const wide = V.W > V.H, m = V.m, Hv = V.H - V.tab * (1 - m); V.f = wide ? mix(.7, .92, m) * Hv : Math.min(mix(.64, .8, m) * Hv, 1.75 * V.W); V.back = wide ? 5.4 : 4.5; V.hy = (wide ? mix(.58, .45, m) : mix(.555, .43, m)) * Hv; V.cx = V.W / 2; };
  const P = (x, y, z) => { const d = Math.max(.35, z - cam.z), s = V.f / d; return [V.cx + (x - cam.x) * s, V.hy + V.tilt + (cam.y - y) * s, s]; };
  const rest = k => ({x:k.h * PH.HASH, y:EYE, z:-k.d * PH.YD - V.back});
  const spot = () => { const k = cur(); return P(k.h * PH.HASH, .16, -k.d * PH.YD); };

  /* ---------- drawing ---------- */
  const quad = (x0, x1, z0, z1) => { z0 = Math.max(z0, cam.z + .5); if (z1 <= z0) return; const a = P(x0, 0, z0), b = P(x1, 0, z0), c = P(x1, 0, z1), d = P(x0, 0, z1); X.moveTo(a[0], a[1]); X.lineTo(b[0], b[1]); X.lineTo(c[0], c[1]); X.lineTo(d[0], d[1]); X.closePath(); };
  const stripe = (z, x0, x1, thick, low) => { if (z < cam.z + .6) return; const a = P(x0, 0, z), b = P(x1, 0, z), t = Math.max(low || 1, V.f * cam.y / Math.pow(z - cam.z, 2) * thick); X.rect(a[0], a[1] - t / 2, b[0] - a[0], t); };
  const paint = (t, x, z, w, deep, fill, edge) => { if (z + deep / 2 < cam.z + 1.2) return; const R = rings(t); if (R.b === undefined){ R.a = 1e9; R.b = -1e9; R.forEach(r => r.forEach(p => { R.a = Math.min(R.a, p[0]); R.b = Math.max(R.b, p[0]); })); } const a = R.a, b = R.b, k = w / (b - a), m = (a + b) / 2; X.beginPath(); R.forEach(r => { r.forEach((p, i) => { const q = P(x + (p[0] - m) * k, 0, Math.max(cam.z + .5, z + (50 - p[1]) / 100 * deep)); i ? X.lineTo(q[0], q[1]) : X.moveTo(q[0], q[1]); }); X.closePath(); }); if (edge){ X.strokeStyle = edge; X.lineWidth = 3; X.lineJoin = "round"; X.stroke(); } X.fillStyle = fill; X.fill("evenodd"); };
  const line = (pts, w, c) => { X.strokeStyle = c; X.lineWidth = w; X.beginPath(); pts.forEach((p, i) => i ? X.lineTo(p[0], p[1]) : X.moveTo(p[0], p[1])); X.stroke(); };
  const wide = () => V.W > V.H;

  function sky(){ const top = V.hy + V.tilt, g = X.createLinearGradient(0, Math.min(0, top - V.H * .6), 0, top); const s = S.list.sky; g.addColorStop(0, s === "snow" ? "#0D1A62" : "#050B36"); g.addColorStop(.55, s === "snow" ? "#22389E" : "#13217E"); g.addColorStop(1, "#3550E6"); X.fillStyle = g; X.fillRect(0, 0, V.W, Math.max(1, top + 60)); }
  function stands(){
    const s = V.f / (WALL - cam.z), q = s / BQ, x = V.cx + (-BX - cam.x) * s, y = V.hy + V.tilt + (cam.y - BY) * s; X.drawImage(back, x, y, back.width * q, back.height * q);
    /* the big board */
    const bx = V.cx + (0 - cam.x) * s, b0 = V.hy + V.tilt + (cam.y - 21.9) * s, w = 13.2 * s, hh = 6.4 * s; const room = V.poster ? 0 : clamp((b0 - (wide() ? 104 : 116)) / 26, 0, 1) * clamp(V.m * 2 - .6, 0, 1); if (room > .02){ X.globalAlpha = room; X.fillStyle = "#070D38"; X.fillRect(bx - w / 2, b0, w, hh); X.strokeStyle = "#8EA4FF"; X.lineWidth = Math.max(1.5, .2 * s); X.strokeRect(bx - w / 2, b0, w, hh); X.textAlign = "center"; X.textBaseline = "middle"; const [a, b] = S.board; X.fillStyle = S.boardHot ? "#FFD25E" : "#FFFFFF"; const fit = (t, z, face) => { X.font = face.replace("$", z + "px"); const k = X.measureText(t).width; if (k > w * .9) X.font = face.replace("$", z * w * .9 / k + "px"); };
    if (a){ fit(a, hh * (b ? .5 : .62), "italic 900 $ Saira, sans-serif"); X.fillText(a, bx, b0 + hh * (b ? .34 : .54)); } if (b){ fit(b, hh * .3, "800 $ 'Saira Condensed', sans-serif"); X.fillStyle = "#A9BAFF"; X.fillText(b, bx, b0 + hh * .76); } X.globalAlpha = 1; }
    /* some of the people move: a little all the time, a wave now and then, all of them when it is good */
    if (calm()) return; const t = S.t, front = ((t * 11) % (BX * 2 + 90)) - BX - 20, jump = S.hype, u = s; for (const p of seats){ const sx = V.cx + (p.x - cam.x) * s; if (sx < -12 || sx > V.W + 12) continue; const wv = Math.max(0, 1 - Math.abs(p.x - front) / 4), j = Math.max(jump * Math.abs(Math.sin(t * 7 * p.v + p.p)), wv * .9) * .75 + .07 * Math.max(0, Math.sin(t * 2.2 * p.v + p.p)) * (S.hush > .5 ? 0 : 1), sy = V.hy + V.tilt + (cam.y - p.y - j) * s; X.fillStyle = p.c; X.fillRect(sx - .24 * u, sy - .42 * u, .48 * u, .62 * u); X.fillStyle = p.s; X.fillRect(sx - .13 * u, sy - .7 * u, .26 * u, .29 * u); if (j > .3){ X.fillRect(sx - .34 * u, sy - .98 * u, .12 * u, .6 * u); X.fillRect(sx + .22 * u, sy - .98 * u, .12 * u, .6 * u); } }
    if (jump > .15){ X.globalCompositeOperation = "lighter"; for (let i = 0; i < 5; i++){ const p = seats[Math.floor(Math.random() * seats.length)], z = (1.4 + Math.random() * 2.4) * s; X.drawImage(glow, V.cx + (p.x - cam.x) * s - z / 2, V.hy + V.tilt + (cam.y - p.y) * s - z / 2, z, z); } X.globalCompositeOperation = "source-over"; }
  }
  function field(){
    const hz = P(0, 0, WALL)[1], snow = S.list.sky === "snow", g = X.createLinearGradient(0, hz, 0, V.H); g.addColorStop(0, "#3F5BFA"); g.addColorStop(.12, "#2C46E2"); g.addColorStop(.5, "#1F36C2"); g.addColorStop(1, "#121F86"); X.fillStyle = g; X.fillRect(0, hz - .5, V.W, V.H - hz + 1);
    const far = 9.144, y5 = 4.572, n0 = Math.min(24, Math.ceil((-cam.z - far) / y5) + 1); X.beginPath(); for (let i = 0; i <= n0; i += 2) quad(-24.4, 24.4, -far - (i + 1) * y5, -far - i * y5); X.fillStyle = "rgba(170,192,255,.15)"; X.fill();
    if (wide()){ X.beginPath(); quad(-70, -26.4, -130, WALL); quad(26.4, 70, -130, WALL); X.fillStyle = "rgba(8,14,62,.5)"; X.fill(); }
    if (snow){ X.beginPath(); quad(-26, 26, -130, WALL); X.fillStyle = "rgba(226,235,255,.34)"; X.fill(); }
    /* the end zone wears the team */
    const c1 = more.team ? look.c1 : "#0C1650"; X.beginPath(); quad(-24.4, 24.4, -far, 0); X.fillStyle = c1; X.fill(); X.beginPath(); for (let i = -24; i < 24; i += 3){ const a = P(i, 0, -far), b = P(i + 1.5, 0, -far), c = P(i + 1.5 + 2.2, 0, 0), d = P(i + 2.2, 0, 0); X.moveTo(a[0], a[1]); X.lineTo(b[0], b[1]); X.lineTo(c[0], c[1]); X.lineTo(d[0], d[1]); X.closePath(); } X.fillStyle = "rgba(255,255,255,.055)"; X.fill();
    const w = (more.team ? look.city : "Exile").toUpperCase(), ink = more.team ? (lum(look.c1) > .6 ? look.c2 : look.n && look.n !== look.c1 ? look.n : "#fff") : ICE; paint(w, 0, -4.5, Math.min(wide() ? 34 : 13.4, w.length * 2.5), 6.2, ink); if (snow){ X.beginPath(); quad(-24.4, 24.4, -far, 0); X.fillStyle = "rgba(226,235,255,.22)"; X.fill(); }
    X.beginPath(); quad(-24.6, 24.6, 0, 1.6); quad(-26.4, -24.4, -118, 1.6); quad(24.4, 26.4, -118, 1.6); stripe(-far, -24.4, 24.4, .3, 1.6); for (let i = 1; i <= n0; i++) stripe(-far - i * y5, -24.4, 24.4, .16, 1); X.fillStyle = "rgba(240,244,255,.86)"; X.fill();
    X.beginPath(); for (let i = 1; i < n0 * 5; i++){ if (i % 5 === 0) continue; const z = -far - i * .9144; if (z < cam.z + .8) break; if (z - cam.z > 46) continue; stripe(z, -PH.HASH - .32, -PH.HASH + .32, .1, .7); stripe(z, PH.HASH - .32, PH.HASH + .32, .1, .7); } X.fillStyle = "rgba(240,244,255,.62)"; X.fill();
    const nx = wide() ? 13 : 5.9; for (let i = 1; i <= 10; i++){ const z = -far - i * 9.144, n = i <= 5 ? i * 10 : (10 - i) * 10; if (z < cam.z - 2 || !n) continue; paint(String(n), -nx, z, 3.6, 4.4, "rgba(240,244,255,.8)"); paint(String(n), nx, z, 3.6, 4.4, "rgba(240,244,255,.8)"); }
    /* the marks: the friend who dared you, your own best, the record of the whole league */
    const mark = (d, t, c) => { const x = cur().h * PH.HASH * .8 + .35; const z = -d * PH.YD; if (z < cam.z + 1) return; X.beginPath(); stripe(z, -24.4, 24.4, .34, 2); X.fillStyle = c; X.fill(); paint(t, x, z + 1.3, Math.min(wide() ? 5 : 3.1, t.length * .46), 1.7, c, "rgba(8,14,62,.7)"); };
    if (cur()){ if (dare && dare.score >= 20 && dare.score <= 110) mark(dare.score, who + " " + dare.score, "#FFFFFF"); if (kept.best > FROM && kept.best < cur().d && (!dare || Math.abs(dare.score - kept.best) > 1)) mark(kept.best, "YOU " + kept.best, "#A9BAFF"); if (cur().d > NFL && !(dare && Math.abs(dare.score - NFL) < 2)) mark(NFL, "NFL RECORD", "#FFD25E"); }
    /* the light that falls on the spot where the ball stands */
    const k = cur(); if (k){ const p = P(k.h * PH.HASH, 0, -k.d * PH.YD), r = 2.3 * p[2]; if (p[1] < V.H + r && -k.d * PH.YD > cam.z + .6){ X.save(); X.translate(p[0], p[1]); X.scale(1, .34); X.globalCompositeOperation = "lighter"; X.globalAlpha = .3; X.drawImage(glow, -r, -r, r * 2, r * 2); X.restore(); } }
  }
  /* two men in stripes under the posts, and a ball boy in the team's colors */
  function man(x, z, c, up, no, ref, i){
    const [px, py, s] = P(x, 0, z); if (px < -40 || px > V.W + 40 || s < 2) return; const hop = !calm() && up && !ref ? Math.abs(Math.sin(S.t * 8 + i)) * .3 * s : 0, y = py - hop, H1 = ref ? 1 : .8; X.lineCap = "round";
    X.fillStyle = "rgba(4,8,38,.4)"; X.beginPath(); X.ellipse(px, py, .42 * s, .1 * s, 0, 0, TAU); X.fill(); line([[px - .13 * s, y - .05 * s], [px - .1 * s, y - .85 * s * H1]], .2 * s, ref ? "#F4F6FF" : "#0A1440"); line([[px + .13 * s, y - .05 * s], [px + .1 * s, y - .85 * s * H1]], .2 * s, ref ? "#F4F6FF" : "#0A1440");
    const sh = y - 1.32 * s * H1, sw = no && !calm() ? Math.sin(S.t * 9) * .35 : 0, arm = up ? [[-.2, 0], [-.27, -.42], [-.22, -.9]] : no ? [[-.2, 0], [-.42 + sw, .12], [-.1 + sw * 1.6, .2]] : [[-.2, 0], [-.3, .3], [-.24, .58]]; [1, -1].forEach(f => line(arm.map(a => [px + a[0] * f * s, sh + a[1] * s]), .14 * s, ref ? "#F4F6FF" : c));
    X.fillStyle = ref ? "#F4F6FF" : c; X.beginPath(); X.rect(px - .25 * s, sh - .06 * s, .5 * s, .66 * s * H1); X.fill(); if (ref && s > 5){ X.fillStyle = "#0A1440"; for (let a = 0; a < 3; a++) X.fillRect(px - .19 * s + a * .155 * s, sh - .06 * s, .075 * s, .66 * s * H1); }
    X.fillStyle = "#4C67F8"; X.beginPath(); X.arc(px, sh - .3 * s, .25 * s, 0, TAU); X.fill(); X.fillStyle = ref ? "#fff" : c; X.beginPath(); X.arc(px, sh - .34 * s, .255 * s, Math.PI, 0); X.fill(); if (s > 9){ X.fillStyle = "#fff"; X.beginPath(); X.arc(px - .08 * s, sh - .24 * s, .055 * s, 0, TAU); X.arc(px + .09 * s, sh - .24 * s, .055 * s, 0, TAU); X.fill(); }
  }
  function posts(){
    const w = S.sway, sw = y => w && !calm() ? w.a * Math.sin(w.t * 34) * Math.exp(-w.t * 2.6) * (y / 13.7) : 0, bend = (x, y, z) => P(x + sw(y) * (w && w.side && Math.sign(x) !== w.side ? .35 : 1), y, z), s = P(0, 3, 0)[2], U = PH.HALF + .06; X.lineCap = "round"; X.lineJoin = "round";
    const pole = [P(0, 0, 1.9), P(0, 2.1, 1.9), P(0, 2.7, 1.6), P(0, 3, .9), P(0, 3.05, 0)], bar = [bend(-U, 3.05, 0), bend(U, 3.05, 0)], up = [-U, U].map(x => [bend(x, 3.05, 0), bend(x, 8, 0), bend(x, 13.7, 0)]), t = Math.max(2.4, .2 * s);
    [[t * 3.4, "rgba(255,214,60,.13)"], [t + 2, "#6B4300"], [t, "#F2B60A"]].forEach(([a, c]) => { line(pole, a * 1.25, c); [bar, ...up].forEach(l => line(l, a, c)); }); [bar, ...up].forEach((l, i) => line(l.map(p => i ? [p[0] - t * .18, p[1]] : [p[0], p[1] - t * .2]), t * .36, "#FFEB85"));
    const a = P(-.32, 1.95, 1.7), b = P(.32, 0, 1.7); X.fillStyle = more.team ? look.c1 : "#2438C8"; X.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); X.strokeStyle = ICE; X.lineWidth = Math.max(1, .05 * s); X.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
    /* the ribbons tell the wind */
    const k = cur(), W = S.wind || k, str = Math.min(1, W.w / 13), dir = Math.cos(W.a), run = Math.abs(dir) < .25 ? .25 * Math.sign(dir || 1) : dir; [-U, U].forEach((x, j) => { const pts = []; let rx = x + sw(13.7), ry = 13.6; for (let i = 0; i <= 9; i++){ pts.push(P(rx, ry, 0)); const flap = calm() ? 0 : Math.sin(S.t * (5 + str * 7) - i * .8 + j * 1.7) * (.05 + .06 * str) * (i / 3); rx += run * .27 * (.22 + str * .8); ry += -.25 * (1 - str * .92) + flap * .6; } line(pts, Math.max(3.4, .24 * s), "#8A3300"); line(pts, Math.max(2.2, .16 * s), "#FF8A1E"); });
  }
  function ballAt(b, spin, big){
    const [x, y, s] = P(b.x, b.y, b.z), len = big ? .4 * s : Math.max(V.poster ? 150 : 21, mix(.4, .66, clamp(b.t * 3, 0, 1)) * s); const sh = P(b.x, 0, b.z), hi = Math.max(0, b.y); if (b.z > cam.z + .4 && b.z < WALL){ X.fillStyle = "rgba(3,6,34," + (.5 / (1 + hi * .16)).toFixed(3) + ")"; X.beginPath(); X.ellipse(sh[0], sh[1] + (big ? len * .02 : 0), .16 * sh[2] * (1 + hi * .05), .055 * sh[2] * (1 + hi * .05) + .5, 0, 0, TAU); X.fill(); }
    if (!big){ X.globalCompositeOperation = "lighter"; X.globalAlpha = .62; X.drawImage(glow, x - len * 1.5, y - len * 1.5, len * 3, len * 3); X.globalAlpha = 1; X.globalCompositeOperation = "source-over"; } X.save(); X.translate(x, y); if (b.roll) X.rotate(b.roll); const f = big ? bigBall : frame(spin); X.drawImage(f, -len * .515, -len * .515, len * 1.03, len * 1.03); X.restore();
  }
  function trail(){ const T = S.trail; if (T.length < 2) return; X.lineCap = "round"; const n = T.length; for (let i = 1; i < n; i++){ const a = T[i - 1], b = T[i]; if (a[2] < cam.z + .8) continue; const p = P(...a), q = P(...b), k = i / n, w = clamp(.2 * q[2], 2.4, V.poster ? 16 : 9) * (.25 + .75 * k); X.strokeStyle = "rgba(240,245,255," + (.16 + .74 * k).toFixed(2) + ")"; X.lineWidth = w; X.beginPath(); X.moveTo(p[0], p[1]); X.lineTo(q[0], q[1]); X.stroke(); } }
  function guy(){
    const k = cur(); if (!k) return; const g = GUY[S.pose] || GUY.hold; if (!g) return; const [x, y, s] = P(k.h * PH.HASH - .015, 0, -k.d * PH.YD + .06); if (-k.d * PH.YD < cam.z + 1.4) return; const q = (wide() ? .0056 : .0047) * s, W = 270 * q, H1 = 262 * q, hop = S.pose === "good" && !calm() ? Math.abs(Math.sin(S.t * 7)) * .16 * s : 0, sh = S.pose === "bad" && !calm() ? Math.sin(S.t * 16) * .012 * s : 0;
    X.fillStyle = "rgba(3,6,34,.42)"; X.beginPath(); X.ellipse(x - W * .54, y + H1 * .005, W * .4, H1 * .05, 0, 0, TAU); X.fill(); X.drawImage(g, x - W * .895 + sh, y - H1 * .945 - hop, W, H1);
  }
  const DROPS = Array.from({length:90}, () => [Math.random(), Math.random(), .4 + Math.random() * .6]);
  function weather(){ const s = S.list.sky; if (s === "clear") return; const w = S.wind || cur(), push = w.w * Math.cos(w.a) / 20, t = calm() ? 0 : S.t; X.lineCap = "round"; if (s === "rain"){ X.strokeStyle = "rgba(190,208,255,.34)"; X.lineWidth = 1.2; X.beginPath(); for (const d of DROPS){ const y = (d[1] + t * 1.5 * d[2]) % 1, x = (((d[0] + t * push * .5 * d[2]) % 1) + 1) % 1; X.moveTo(x * V.W, y * V.H); X.lineTo(x * V.W + push * 13, y * V.H + 17 * d[2]); } X.stroke(); } else { X.fillStyle = "rgba(255,255,255,.85)"; X.beginPath(); for (const d of DROPS){ const y = (d[1] + t * .1 * d[2]) % 1, x = (((d[0] + t * push * .16 * d[2] + Math.sin(t * d[2] + d[1] * 9) * .012) % 1) + 1) % 1, r = d[2] * 2.3; X.moveTo(x * V.W + r, y * V.H); X.arc(x * V.W, y * V.H, r, 0, TAU); } X.fill(); } }
  /* with keys: an arrow on the grass that swings, then a bar that fills */
  function meter(){ if (!S.keys) return; const k = cur(), a = S.keys === 1 ? S.aim = Math.sin(S.kt * 1.9) * .42 : S.aim, bx = k.h * PH.HASH, z0 = -k.d * PH.YD, len = 5.2, tip = P(bx + Math.tan(a) * len, 0, z0 + len), l = P(bx + Math.tan(a) * .5 - .16, 0, z0 + .5), r = P(bx + Math.tan(a) * .5 + .16, 0, z0 + .5), e = P(bx + Math.tan(a) * len * .8 - .5, 0, z0 + len * .8), f = P(bx + Math.tan(a) * len * .8 + .5, 0, z0 + len * .8); X.fillStyle = ICE; X.beginPath(); X.moveTo(l[0], l[1]); X.lineTo(mix(e[0], f[0], .28), e[1]); X.lineTo(e[0], e[1]); X.lineTo(tip[0], tip[1]); X.lineTo(f[0], f[1]); X.lineTo(mix(e[0], f[0], .72), f[1]); X.lineTo(r[0], r[1]); X.closePath(); X.fill();
    if (S.keys === 2){ S.pow = .5 - .5 * Math.cos(S.kt * 2.4); const p = spot(), x = p[0] + 58, H1 = Math.min(170, V.H * .25), y = p[1] + 28; X.fillStyle = "rgba(6,12,52,.85)"; X.beginPath(); X.rect(x - 5, y - H1 - 5, 30, H1 + 10); X.fill(); const g = X.createLinearGradient(0, y, 0, y - H1); g.addColorStop(0, "#3C57F3"); g.addColorStop(1, ICE); X.fillStyle = g; X.fillRect(x, y - H1 * S.pow, 20, H1 * S.pow); const nd = S.need = S.need || PH.need(k); X.fillStyle = "#FFD25E"; X.fillRect(x - 8, y - H1 * nd - 1.5, 36, 3); } }

  function draw(){
    lens(); const k = V.k, q = S.shake > 0 && !calm() ? S.shake * 7 : 0; X.setTransform(k, 0, 0, k, (Math.random() - .5) * q * k, (Math.random() - .5) * q * k); sky(); stands(); field(); const b = S.ball, res = b && b.res, up = res && res.good && S.st !== "aim", no = res && !res.good && S.st !== "aim";
    if (b && b.z > 0) { man(-2.4, 1.2, "", up, no, true, 0); man(2.4, 1.2, "", up, no, true, 1); man(wide() ? 8 : 5.4, 4, more.team ? look.c1 : "#3C57F3", up, false, false, 2); trail(); ballAt(b, S.spin); posts(); }
    else { man(wide() ? 8 : 5.4, 4, more.team ? look.c1 : "#3C57F3", up, false, false, 2); man(-2.4, 1.2, "", up, no, true, 0); man(2.4, 1.2, "", up, no, true, 1); posts(); if (b){ trail(); } }
    meter(); if (!b || S.st === "move"){ const g = cur(); if (g){ const r = {x:g.h * PH.HASH, y:.19, z:-g.d * PH.YD}; if (r.z > cam.z + .5){ if ((S.st === "aim" || S.st === "tee") && !S.keys){ const p = P(r.x, 0, r.z), a = calm() ? .4 : (S.t * .7) % 1; X.strokeStyle = "rgba(234,240,255," + (.75 * (1 - a)).toFixed(2) + ")"; X.lineWidth = 3; X.beginPath(); X.ellipse(p[0], p[1], (.2 + a * .42) * p[2], (.07 + a * .15) * p[2], 0, 0, TAU); X.stroke(); } r.roll = S.nudge ? Math.sin(S.nudge * 40) * S.nudge * .5 : 0; ballAt(r, 0, true); } } } guy(); if (b && b.z <= 0 && S.st !== "move") ballAt(b, S.spin); weather();
    if (S.press > 0){ const a = (S.press * (calm() ? .5 : .55 + .45 * Math.pow(Math.max(0, Math.sin(S.t * 7.2)), 3))).toFixed(3), g = X.createRadialGradient(V.W / 2, V.H * .5, Math.min(V.W, V.H) * .42, V.W / 2, V.H * .5, Math.hypot(V.W, V.H) * .56); g.addColorStop(0, "rgba(4,7,34,0)"); g.addColorStop(1, "rgba(4,7,34," + a + ")"); X.setTransform(k, 0, 0, k, 0, 0); X.fillStyle = g; X.fillRect(0, 0, V.W, V.H); }
  }

  /* ---------- time. The flight goes in fixed steps, the picture whenever the screen wants one. Stands still while the page is hidden ---------- */
  let last = 0, raf = 0, acc = 0, slow = 0; const COST = [];
  function tick(now){
    raf = requestAnimationFrame(tick); if (document.hidden){ last = 0; return; } const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; if (S.rest) return;
    const t0 = performance.now(); update(dt); draw(); const ms = performance.now() - t0; COST.push(ms); if (COST.length > 240) COST.shift();
    slow = dt > .024 ? slow + 1 : Math.max(0, slow - .5); if (slow > 50 && V.k > 1.25){ slow = 0; V.cap = V.k * .8; size(); }      /* a phone that can not keep up gets fewer dots */
  }
  function update(dt){
    S.t += dt; if (S.hush > 0) S.hush = Math.max(0, S.hush - dt * .6); S.hype = Math.max(0, S.hype - dt * .3); S.shake = Math.max(0, S.shake - dt * 3.2); if (S.sway) S.sway.t += dt; if (S.nudge) S.nudge = Math.max(0, S.nudge - dt * 1.6); S.kt = (S.kt || 0) + dt; const k = cur(), b = S.ball;
    const m = S.st === "tee" ? 0 : 1; V.m = calm() ? m : V.m + (m - V.m) * Math.min(1, dt * 5); S.press = S.press + ((k && k.big && (S.st === "aim" || S.st === "ice" || S.st === "fly") ? .8 : 0) - (S.press || 0)) * Math.min(1, dt * 4) || 0;
    if (k && k.big && S.st === "aim"){ S.beat = (S.beat || 0) - dt; if (S.beat <= 0){ S.beat = .86; snd.heart(); if (!calm()) AR.buzz(9); } }
    if (b){ acc += dt * 1.06; while (acc >= PH.DT){ acc -= PH.DT; const bang = b.bang; PH.step(b); if (b.bang !== bang) clang(b); if (b.z > WALL - .4){ b.vz *= -.12; b.vx *= .2; b.z = WALL - .4; } if (++S.n % 8 === 0 && !b.floor){ S.trail.push([b.x, b.y, b.z]); if (S.trail.length > 42) S.trail.shift(); } if (b.res && S.st === "fly") finish(b.res); } if (!b.floor) S.spin += dt * (15 - (b.hit ? 7 : 0)); else S.spin += dt * Math.max(0, 9 - b.t); if (b.floor && S.trail.length && Math.random() < .5) S.trail.shift(); }
    const r = k && rest(k); if (!r) return; let to = r, sp = 1;
    if (S.st === "fly" || S.st === "call"){ if (b && !calm()){ const D = k.d * PH.YD; const z = Math.min(b.z, 3); to = {x:mix(r.x, b.x, .45), y:EYE + clamp(b.y * .22, 0, 3.4), z:Math.max(r.z, Math.min(-D + (z + D) * .7 - V.back, -(wide() ? 15 : 17.5)))}; sp = Math.min(1, dt * 7.5); } }
    else if (S.st === "move" && S.from){ S.mt += dt; const e = ease(Math.min(1, S.mt / .8)); to = {x:mix(S.from.x, r.x, e), y:mix(S.from.y, r.y, e) + Math.sin(e * Math.PI) * 1.2, z:mix(S.from.z, r.z, e)}; if (S.mt >= .8 || calm()) ready(); }
    cam.x += (to.x - cam.x) * sp; cam.y += (to.y - cam.y) * sp; cam.z += (to.z - cam.z) * sp;
    let tl = 0; if (b && (S.st === "fly" || S.st === "call") && !calm()){ V.tilt0 = V.tilt; const y = P(b.x, b.y, b.z)[1] - V.tilt; tl = clamp(V.H * .24 - y, 0, V.H * .42); } V.tilt += (tl - V.tilt) * Math.min(1, dt * 7);
    if (S.st === "call"){ S.ct += dt; if (S.ct > S.wait) next(); } if (S.st === "ice"){ S.it -= dt; const n = String(Math.max(1, Math.ceil(S.it))); if (S.in !== n){ S.in = n; AR.snd("tick"); } if (S.it <= 0) thaw(); } if (S.st === "aim" && k.big && !S.iced && S.at + 1.9 < S.t && !S.down) freeze();
  }
  function size(){
    const r = root.getBoundingClientRect(); V.W = Math.max(280, Math.round(r.width)); V.H = Math.max(320, Math.round(r.height)); V.k = Math.min(devicePixelRatio || 1, V.cap || 9, Math.max(1, Math.sqrt(2.5e6 / (V.W * V.H)))); C.width = Math.round(V.W * V.k); C.height = Math.round(V.H * V.k); const t = document.querySelector(".tab"); V.tab = t && getComputedStyle(t).display !== "none" ? t.offsetHeight : 0;
    if (!back || V.wasWide !== (V.W > V.H)){ V.wasWide = V.W > V.H; if (look) makeBack(); } lens(); place();
  }
  const place = () => { const k = cur(); if (!k || !ghost) return; const c = Object.assign({}, cam); Object.assign(cam, rest(k)); lens(); const p = spot(); Object.assign(cam, c); ghost.style.transform = "translate(" + Math.round(p[0]) + "px," + Math.round(p[1]) + "px)"; };

  /* ---------- the finger ---------- */
  let path = [], pid = null;
  const at = e => { const r = C.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.timeStamp || performance.now()]; };
  C.addEventListener("pointerdown", e => { if (S.st === "call" && S.ct > .45){ next(); return; } if (e.button > 0 || pid !== null) return; if (S.st !== "aim" && S.st !== "tee") return; if (S.st === "aim" && cur().big && !S.iced){ freeze(); return; } if (S.keys) S.keys = 0; pid = e.pointerId; S.down = true; try { C.setPointerCapture(pid); } catch (_) {} path = [at(e)]; });
  C.addEventListener("pointermove", e => { if (e.pointerId !== pid) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (l.length ? l : [e]).forEach(x => path.push(at(x))); const a = path[0], b = path[path.length - 1]; if (a[1] - b[1] > V.H * .44) let_go(); });
  C.addEventListener("pointerup", e => { if (e.pointerId !== pid) return; path.push(at(e)); let_go(); });
  C.addEventListener("pointercancel", e => { if (e.pointerId !== pid) return; if (path.length > 3) let_go(); else { pid = null; S.down = false; } });
  ["touchstart", "touchmove"].forEach(k => C.addEventListener(k, e => { if (e.cancelable) e.preventDefault(); }, {passive:false})); C.addEventListener("contextmenu", e => e.preventDefault()); addEventListener("gesturestart", e => e.preventDefault());
  /* Only the last quick part of the way counts, so a finger may rest on the ball, or push it around, before it flicks. */
  function read(p){
    const pts = p.filter((q, i) => !i || q[2] > p[i - 1][2] || i === p.length - 1); let e = pts.length - 1; while (e > 1 && pts[e][2] - pts[e - 1][2] > 90) e--; if (e < 1) return null; let s = e, top = pts[e][1]; while (s > 0 && pts[e][2] - pts[s - 1][2] < 260 && pts[s - 1][1] >= top - 3){ s--; top = Math.max(top, pts[s][1]); if (pts[e][2] - pts[s][2] > 70 && s > 1 && Math.hypot(pts[s][0] - pts[s - 1][0], pts[s][1] - pts[s - 1][1]) / Math.max(1, pts[s][2] - pts[s - 1][2]) < .12) break; }
    const a = pts[s], b = pts[e], dx = b[0] - a[0], up = a[1] - b[1], way = Math.hypot(dx, up); if (up < 26 || way < 30 || Math.abs(dx) > up * 2) return null; let v = way / Math.max(16, b[2] - a[2]) * 1000;
    for (let i = s; i < e; i++) for (let j = i + 1; j <= e; j++){ const t = pts[j][2] - pts[i][2]; if (t < 40) continue; v = Math.max(v, Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]) / t * 1000); break; }
    const cut = f => { const want = way * f; for (let i = s; i <= e; i++) if (Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]) >= want) return pts[i]; return b; }, m1 = cut(.42), m2 = cut(.58), ang = (p1, p2) => Math.atan2(p2[0] - p1[0], Math.max(1, p1[1] - p2[1])); let bend = e - s > 3 && way > 70 ? ang(m2, b) - ang(a, m1) : 0; bend = clamp(bend, -1, 1); bend = Math.sign(bend) * Math.max(0, Math.abs(bend) - .13);
    return {ang:Math.atan2(dx, up), v, bend};
  }
  function let_go(){ const f = read(path); pid = null; S.down = false; if (!f || f.v < 260){ tap(); return; } shoot(f.ang, clamp((f.v - 250) / 1750, .03, 1), f.bend); }
  function tap(){ if (S.st !== "aim" && S.st !== "tee") return; S.nudge = .5; S.taps++; if (S.taps > 1){ ghost.hidden = false; call("Flick it up", "Finger on the ball. Then up, fast.", "tip"); } }
  /* where the flick points on the screen is where the ball wants to go: up to the height of the bar, then back into the field */
  function shoot(ang, p, bend){
    const k = cur(), s = spot(), D = k.d * PH.YD, bar = P(0, PH.BAR, 0), sx = s[0] + Math.tan(clamp(ang, -1.1, 1.1)) * (s[1] - bar[1]), wx = cam.x + (sx - V.cx) / bar[2], az = Math.atan2(wx - k.h * PH.HASH, D) + .06 * bend; kick(az, p, bend || 0);
  }
  function kick(az, p, bend){
    if (S.st === "tee") begin(); const k = cur(), wind = S.wind || k; S.keys = 0; S.st = "fly"; root.dataset.s = "fly"; S.shot = {az:az - .38 * bend, p, bend}; S.ball = PH.start(Object.assign({}, k, {w:wind.w, a:wind.a}), S.shot); S.ball.roll = 0; S.trail = [[S.ball.x, S.ball.y, S.ball.z]]; S.n = 0; S.spin = 0; acc = 0; S.hush = 1; S.hype = 0; S.pose = "hold"; S.taps = 0; ghost.hidden = true; call(""); if (!more.seen){ more.seen = true; keep(); }
    snd.foot(); AR.snd("fly", {vol:.7}); snd.bed(.012); AR.buzz(14);
  }
  /* space stops the aim, space again stops the power */
  addEventListener("keydown", () => { S.byKey = true; }, true); addEventListener("pointerdown", () => { S.byKey = false; }, true);
  addEventListener("keydown", e => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || AR.open() || (e.key !== " " && e.key !== "Enter")) return; const t = e.target; if (t && t !== document.body && t !== C && t.closest && t.closest("a,button,input,[role=button]")) return; if (S.st === "call"){ e.preventDefault(); next(); return; } if (S.st !== "aim" && S.st !== "tee") return; e.preventDefault(); if (S.st === "aim" && cur().big && !S.iced){ freeze(); return; }
    ghost.hidden = true; if (!S.keys){ S.keys = 1; S.kt = 0; S.need = 0; say("The arrow swings. Press space to stop it."); } else if (S.keys === 1){ S.keys = 2; S.kt = 0; say("Now the power. Press space."); } else { const k = cur(); kick(S.aim, Math.max(.03, S.pow), 0); } });

  /* ---------- the run ---------- */
  const deck = {}; const say = t => { deck.say.textContent = t; };
  function call(big, small, cls){ const n = $("kk-call"); clearTimeout(S.cz); if (!big){ n.replaceChildren(); n.className = "kk-call"; return; } n.className = "kk-call"; n.replaceChildren(el("strong", null, big), small ? el("span", null, small) : ""); void n.offsetWidth; n.className = "kk-call is-on" + (cls ? " is-" + cls : ""); const st = n.firstChild; for (let f = 1; f > .4 && st.scrollWidth > n.clientWidth - 20; f -= .06) st.style.fontSize = "calc(var(--big) * " + f.toFixed(2) + ")"; if (cls === "tip") S.cz = setTimeout(() => call(""), 2600); }
  function begin(){ S.i = 0; S.miss = 0; S.pts = 0; S.shots = []; S.wind = null; S.iced = false; S.sway = null; S.over = false; S.passed = false; S.icedAt = -1; S.newBest = kept.best; S.foe = chase(S.mode === "day" ? kept.dayBest : 0); root.dataset.s = "aim"; document.body.classList.add("kk-on"); hud(); AR.snd("whistle"); snd.bed(.03); }
  function hud(){
    const k = cur(), w = S.wind || k; deck.yd.textContent = k.d; deck.side.textContent = k.h ? (k.h < 0 ? "Left hash" : "Right hash") : "Middle"; deck.mph.textContent = w.w; deck.arr.style.transform = "rotate(" + (90 - w.a * 180 / Math.PI) + "deg) scale(" + (.62 + w.w / 20 * .5).toFixed(2) + ")"; deck.wind.setAttribute("aria-label", "Wind " + w.w + " miles an hour to the " + (Math.cos(w.a) < 0 ? "left" : "right")); deck.wind.classList.toggle("is-hot", w.w >= 13);
    deck.pts.textContent = AR.num(S.pts); deck.lives.replaceChildren(...[0, 1, 2].map(i => { const n = el("i", i < S.miss ? "is-x" : ""); n.append(i < S.miss ? ico("x") : STK.ball("nfl")); return n; })); deck.lives.setAttribute("aria-label", AR.plural(3 - S.miss, "miss", "misses") + " left");
    const foe = S.foe, max = Math.max(75, k.d + 4, dare ? dare.score + 4 : 0), at = d => clamp((d - FROM) / (max - FROM), 0, 1) * 100 + "%"; const pin = (d, cls, t) => { const n = el("i", cls); n.style.left = at(d); if (t) n.append(el("b", null, t)); return n; }; deck.road.replaceChildren(...[pin(NFL, "is-nfl", "NFL 68"), foe && foe.n !== NFL ? pin(Math.max(FROM, foe.n), "is-dare" + (Math.abs(foe.n - NFL) < 15 ? " is-up" : ""), foe.name + " " + foe.n) : null, kept.best > FROM && (!foe || Math.abs(foe.n - kept.best) > 9) && Math.abs(kept.best - NFL) > 6 ? pin(kept.best, "is-you", "You " + kept.best) : null, ...S.shots.filter(s => s.good).map(s => pin(s.d, "is-hit")), pin(k.d, "is-ball")].filter(Boolean)); deck.fill.style.width = at(k.d);
    S.board = k.big ? ["DOWN BY 2", "0:00"] : [k.d + " YARDS", w.w + " MPH WIND"]; S.boardHot = false;
  }
  function ready(){
    const k = cur(); S.st = "aim"; root.dataset.s = "aim"; S.ball = null; S.trail = []; S.at = S.t; S.keys = 0; S.pose = "hold"; S.iced = !k.big || S.iced === S.i + 1; S.sway = null; if (!k.big) S.iced = true; Object.assign(cam, rest(k)); hud(); if (k.big && S.icedAt !== S.i){ S.iced = false; S.beat = .2; call("Down by 2", "No time left. This is for the win.", "big"); say("Down by 2. No time left. " + k.d + " yards."); snd.bed(.05); } else { call(""); say(k.d + " yards. Wind " + (S.wind || k).w + " miles an hour to the " + (Math.cos((S.wind || k).a) < 0 ? "left" : "right") + "."); snd.bed(.03); } if (!more.seen) ghost.hidden = false; place();
  }
  /* the other team calls a timeout, and the wind has another idea */
  function freeze(){ const k = cur(); S.st = "ice"; root.dataset.s = "ice"; S.it = calm() ? 1.4 : 2.6; S.in = ""; S.keys = 0; AR.snd("whistle"); AR.buzz([20, 60, 20]); call("Timeout", "They're icing you. Don't think about it.", "ice"); S.board = ["TIMEOUT", "THEY ARE ICING YOU"]; S.pose = "bad"; }
  function thaw(){ const k = cur(); S.iced = true; S.icedAt = S.i; S.wind = k.ice; S.st = "aim"; root.dataset.s = "aim"; S.at = S.t; S.pose = "hold"; hud(); call("Kick it", k.ice.w === k.w ? "Same wind. Same nerves." : "The wind changed. " + k.ice.w + " now.", "tip"); deck.wind.classList.remove("is-new"); void deck.wind.offsetWidth; deck.wind.classList.add("is-new"); }
  function clang(b){ S.shake = 1; S.sway = {t:0, a:b.hit === "bar" ? .3 : .75, side:b.side || 0}; snd.doink(); AR.buzz([26, 24, 40]); if (S.st === "fly") call("Doink", "", "doink"); S.board = ["DOINK", ""]; }
  const feet = ft => ft < .8 ? "By inches." : ft < 9.5 ? "By " + AR.plural(Math.max(1, Math.round(ft)), "foot", "feet") + "." : "By " + Math.round(ft / 3) + " yards.";
  function finish(r){
    const k = cur(), w = S.wind || k; S.st = "call"; root.dataset.s = "call"; S.ct = 0; S.hush = 0; const shot = {d:k.d, h:k.h, good:r.good, mid:!!r.mid, how:r.how || "", path:null}; S.shots.push(shot);
    if (r.good){
      const p = k.d * (r.mid ? 2 : 1); S.pts += p; S.hype = k.big || r.mid ? 1.5 : 1.1; S.pose = "good"; S.wait = 1.35; S.board = [r.mid ? "DEAD MIDDLE" : "GOOD", "+" + p]; S.boardHot = true; AR.snd("crowd", {vol:k.big ? 1.3 : 1}); snd.bed(.08); AR.buzz([12, 30, 18]); deck.pts.textContent = AR.num(S.pts);
      S.best3 = {k:Object.assign({}, k, {w:w.w, a:w.a}), s:S.shot}; const foe = S.foe, pass = foe && !S.passed && k.d > foe.n, rec = k.d > NFL && !S.shots.slice(0, -1).some(s => s.good && s.d > NFL); if (k.d > kept.best) kept.best = k.d; if (S.mode === "day" && k.d > kept.dayBest) kept.dayBest = k.d; keep();
      if (rec){ S.wait = 2.6; call(""); AR.snd("win"); AR.boom({title:"NFL record", text:k.d + " yards. The longest one ever in a game is 68, by Cam Little in 2025.", art:[h("span", "kk-cup", STK.trophy())], confetti:170, ms:2500}); }
      else if (pass){ S.passed = !!dare; if (!dare) S.foe = chase(k.d); S.wait = 2; call(foe.name + " is done", k.d + " beats " + foe.n + ". " + (S.foe && !dare ? S.foe.name + " is next." : "Keep going."), "gold"); AR.confetti(120, ["#FFD25E", "#FFF1BF", "#EAF0FF", "#6C86FF"]); }
      else if (k.big){ S.wait = 1.8; call("Ball game!", "Ice in your veins. +" + p, "gold"); AR.confetti(110, more.team ? [look.c1, look.c2 || "#fff", "#fff", look.g] : undefined); }
      else call(r.mid ? "Right down the middle" : S.ball.hit ? "Off the " + S.ball.hit + ". In!" : ["It's good!", "Split them!", "Pure!", "Through!"][S.i % 4], r.mid ? "Double. +" + p : "+" + p, r.mid ? "gold" : "good");
    } else {
      S.miss++; S.hype = 0; S.pose = "bad"; S.wait = 1.7; snd.bed(.02); if (r.how !== "doink") AR.snd("lose"); AR.buzz(40); const left = 3 - S.miss; let big = "No good", small = "";
      if (r.how === "wide"){ big = "Wide " + r.side; const calmDay = PH.fly(Object.assign({}, k, {w:0, a:0}), S.shot).res; small = feet(r.ft) + (calmDay.good && w.w > 2 ? " The wind did that." : r.low ? " And low." : ""); }
      else if (r.how === "short"){ big = "Short"; small = AR.plural(r.by, "yard") + " short. Flick it faster."; } else if (r.how === "under"){ big = "Too low"; small = "Under the bar. Flick it faster."; } else { big = "Doink"; small = r.on === "bar" ? "Off the bar. Inches." : "Off the " + (S.ball.side < 0 ? "left" : "right") + " post. Inches."; }
      if (k.big) small += " They win."; S.board = [r.how === "doink" ? "DOINK" : "NO GOOD", left ? left + (left === 1 ? " MISS LEFT" : " MISSES LEFT") : "THAT IS THREE"]; call(big, small + (left === 1 ? " Last chance." : ""), "bad"); const li = deck.lives.children[S.miss - 1]; if (li){ li.className = "is-x is-new"; li.replaceChildren(ico("x")); }
    }
    say("");
  }
  function next(){
    if (S.st !== "call") return; const r = S.shots[S.shots.length - 1]; if (S.miss >= 3){ over(); return; } if (r.good){ S.i++; S.wind = null; S.icedAt = -1; if (S.i >= S.list.length){ over(); return; } }
    call(""); S.st = "move"; root.dataset.s = "move"; S.mt = 0; S.from = Object.assign({}, cam); S.ball = null; S.trail = []; const k = cur(); if (r.good) deck.yd.textContent = k.d; hud();
  }

  /* ---------- the end: how far, where from, and the link that dares a friend ---------- */
  const longest = () => S.shots.reduce((m, s) => s.good ? Math.max(m, s.d) : m, 0);
  function map(){      /* the field from above, posts on the right, every kick of the run */
    const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), top = Math.max(72, longest() + 5, dare ? dare.score + 4 : 0, S.shots.length ? S.shots[S.shots.length - 1].d + 4 : 0), X0 = d => 336 - (d - 10) / (top - 10) * 322, a = [], c1 = more.team ? look.c1 : "#0C1650"; s.setAttribute("viewBox", "0 0 360 128"); s.setAttribute("role", "img"); s.setAttribute("aria-label", "All kicks: " + S.shots.map(q => q.d + (q.good ? " good" : " missed")).join(", ")); s.setAttribute("class", "kk-map");
    a.push('<rect x="0" y="6" width="360" height="100" rx="14" fill="#2239CC"/><path d="M336 6H346a14 14 0 0 1 14 14V92a14 14 0 0 1-14 14H336z" fill="' + c1 + '"/>'); for (let d = 10, i = 0; d < top; d += 5, i++){ const x = X0(d); if (x < 4) break; a.push('<path d="M' + x.toFixed(1) + ' 6V106" stroke="#fff" stroke-opacity="' + (d % 10 ? .16 : .42) + '" stroke-width="1.500"/>'); if (d % 10 === 0 && d > 10) a.push('<text x="' + x.toFixed(1) + '" y="122" text-anchor="middle" class="t">' + d + "</text>"); }
    a.push('<path d="M352 38V74M345 38H352M345 74H352" stroke="#FFD21F" stroke-width="4" stroke-linecap="round" fill="none"/>'); if (dare && dare.score > 12 && dare.score < top) a.push('<path d="M' + X0(dare.score) + ' 6V106" stroke="#FFD25E" stroke-width="3" stroke-dasharray="5 4"/>'); const L = longest(); S.shots.forEach((q, i) => { const x = X0(q.d), y = 56 + q.h * 17 + (i % 2 ? 4 : -4) * (q.good ? 0 : 1); if (q.good) a.push('<path d="M' + x + " " + y + "Q" + (x + 340) / 2 + " " + (y - 30 - q.d * .28) + ' 348 56" fill="none" stroke="#fff" stroke-opacity="' + (q.d === L ? .95 : .2) + '" stroke-width="' + (q.d === L ? 2.6 : 1.3) + '"/>'); a.push(q.good ? '<circle cx="' + x + '" cy="' + y + '" r="' + (q.d === L ? 7.500 : 5) + '" fill="#45E7A2" stroke="#0A1440" stroke-width="2"/>' : '<path d="M' + (x - 5) + " " + (y + 15) + "l10 10m0-10l-10 10" + '" stroke="#0A1440" stroke-width="7" stroke-linecap="round"/><path d="M' + (x - 5) + " " + (y + 15) + "l10 10m0-10l-10 10" + '" stroke="#FF6A55" stroke-width="3.500" stroke-linecap="round"/>'); });
    s.innerHTML = a.join(""); return s; }      /* only our own numbers go in here */
  function over(){
    S.st = "over"; root.dataset.s = "over"; call(""); const L = longest(), before = S.newBest || 0, rec = L > before && L > 0; kept.runs++; more.pts = Math.max(more.pts, S.pts); keep(); snd.bed(.0001); if (window.SHELL && SHELL.finished) try { SHELL.finished(); } catch (_) {}
    const line = !L ? "Zero for three. Art, really." : L < 38 ? "The ball boy is laughing." : L < 48 ? "Solid leg. Shy toes." : L < 58 ? "Big leg. Scouts are here." : L <= NFL ? "Pro range. Somebody call a team." : "Longer than any kick in NFL history.", next = dare ? null : BOTS.find(b => b.n > L), beat = BOTS.filter(b => b.n < L).pop(), goal = next && L ? (beat ? "You beat " + beat.name + ". " : "") + next.name + " is next with " + next.n + "." : ""; let duel = null;
    if (dare) duel = h("p", "kk-duel" + (L > dare.score ? " is-won" : ""), L > dare.score ? "You beat " + who + " by " + AR.plural(L - dare.score, "yard") + "." : L === dare.score ? "Dead even with " + who + "." : who + " still has you by " + AR.plural(dare.score - L, "yard") + ".");
    const num = el("b", "kk-n", String(L)), again = btn(dare && L <= dare.score ? "Run it back" : "Kick again", "btn is-go btn--loud btn--wide", () => restart()), send = shareBtn(L), stat = (a, b) => h("span", "", el("b", null, String(a)), el("small", null, b));
    const face = STK.guy(!L ? "dead" : L < 38 ? "sad" : L < 48 ? "hope" : L < 58 ? "happy" : "smug", "kicker" + L, L > NFL ? "crown" : undefined); face.setAttribute("aria-hidden", "true");
    const card = h("div", "kk-card", h("p", "kk-tags", rec ? AR.tag(L > NFL ? "New best. Past the NFL" : "New best", "gold") : S.mode === "day" ? null : AR.tag("Endless"), S.mode === "day" ? h("span", "tag2", "New kicks in ", AR.count(el("b"), AR.nextDay())) : null), h("div", "kk-top", h("span", "kk-guy", face), h("h2", "kk-h", h("span", "sr", "Your longest kick: "), num, el("i", null, L ? " yards" : " yards. Yes, zero"))), h("p", "kk-line", el("b", null, line), goal ? el("span", null, goal) : null), duel, map(), h("div", "kk-stats", stat(AR.num(S.pts), "points"), S.mode === "day" ? stat(kept.dayBest, "best today") : stat(S.shots.filter(s => s.good).length + " of " + S.shots.length, "made"), stat(kept.best, "your best")), S.mode === "day" ? AR.dare({k:"kick", n:L ? L + " yards" : 0}) : null, again, h("div", "kk-two", send, btn(S.mode === "day" ? "Endless" : "Today's kicks", "btn btn--ghost", () => { mode(S.mode === "day" ? "endless" : "day"); restart(); })), Object.assign(el("a", "linkbtn kk-all", "All games"), {href:"/games"}));
    const o = $("kk-over"); o.replaceChildren(card); o.hidden = false; document.body.classList.remove("kk-on"); requestAnimationFrame(() => o.classList.add("is-on")); o.scrollTop = 0; if (S.byKey) again.focus({preventScroll:true}); if (L) AR.roll(num, 0, L); if (rec) setTimeout(() => { AR.confetti(130); AR.snd("win"); }, 350); setTimeout(() => { if (S.st === "over") S.rest = true; }, 900); say("Your longest kick: " + L + " yards. " + line);
  }
  function restart(){ const o = $("kk-over"); o.hidden = true; o.classList.remove("is-on"); S.rest = false; last = 0; if (S.mode === "endless") S.list = series("endless " + Math.random() + Date.now()); begin(); V.m = 1; S.ball = null; S.trail = []; S.from = Object.assign({}, cam); S.mt = 0; S.st = "move"; root.dataset.s = "move"; C.focus({preventScroll:true}); }
  function mode(m){ S.mode = m; S.list = series(m === "day" ? "kick " + day : "endless " + Math.random() + Date.now()); S.i = 0; sub(); if (S.st === "tee"){ Object.assign(cam, rest(cur())); hud(); makeGuy(); } }
  function quit(){ if (S.shots.length){ S.miss = 3; over(); } else home(); }
  function home(){ S.st = "tee"; root.dataset.s = "tee"; S.i = 0; S.ball = null; S.trail = []; S.wind = null; S.keys = 0; document.body.classList.remove("kk-on"); call(""); Object.assign(cam, rest(cur())); hud(); place(); snd.bed(.0001); }

  /* the picture for the group chat: the real field from the spot of the longest kick, with the ball on its way, and the number as big as it gets */
  async function poster(L){
    const c = el("canvas"); c.width = c.height = 1080; await Promise.all(["italic 900 100px Saira", "800 100px 'Saira Condensed'", "600 40px Sora"].map(f => document.fonts.load(f)));
    const hold = {V:Object.assign({}, V), cam:Object.assign({}, cam), ball:S.ball, trail:S.trail, st:S.st, i:S.i, wind:S.wind, board:S.board, hot:S.boardHot, hype:S.hype, press:S.press, sway:S.sway, back, BX, BQ, seats}, was = X; let x;
    try { x = c.getContext("2d"); PX(x); Object.assign(V, {W:1080, H:1080, k:1, m:1, tilt:210, tab:0, poster:true}); const b3 = S.best3, k = b3 ? b3.k : S.list[0], D = k.d * PH.YD; const j = S.list.findIndex(q => q.d === k.d); S.i = Math.max(0, j); S.st = "call"; S.wind = k; S.sway = null; S.press = 0; S.hype = .9; S.board = [L ? "GOOD" : "NO GOOD", ""]; S.trail = []; S.ball = null;
      if (b3){ const b = PH.start(k, b3.s); let n = 0; while (b.z < -2.4 && n++ < 3000){ PH.step(b); if (n % 6 === 0) S.trail.push([b.x, b.y, b.z]); } b.res = {good:true}; b.roll = .5; S.ball = b; S.spin = .5; }
      Object.assign(cam, {x:S.ball ? S.ball.x * .3 : 0, y:2.6, z:-Math.min(D + 3, 27)}); draw(); }
    finally { PX(was); Object.assign(V, {poster:false}, hold.V); Object.assign(cam, hold.cam); S.ball = hold.ball; S.trail = hold.trail; S.st = hold.st; S.i = hold.i; S.wind = hold.wind; S.board = hold.board; S.boardHot = hold.hot; S.hype = hold.hype; S.press = hold.press; S.sway = hold.sway; }
    x.setTransform(1, 0, 0, 1, 0, 0); let g = x.createLinearGradient(0, 430, 0, 1080); g.addColorStop(0, "rgba(6,11,52,0)"); g.addColorStop(.42, "rgba(6,11,52,.62)"); g.addColorStop(1, "rgba(6,11,52,.96)"); x.fillStyle = g; x.fillRect(0, 430, 1080, 650); x.textBaseline = "alphabetic"; x.shadowColor = "rgba(3,6,34,.8)"; x.shadowBlur = 40; x.shadowOffsetY = 14; x.textAlign = "left"; x.fillStyle = "#fff"; x.font = "800 460px 'Saira Condensed'"; const n = String(L), w = x.measureText(n).width; x.fillText(n, 54, 920); x.font = "italic 900 118px Saira"; x.fillText("YARDS", 84 + w, 790); x.fillStyle = "#FFD25E"; x.font = "italic 900 96px Saira"; x.fillText(L > NFL ? "PAST THE NFL" : L ? "BEAT THAT" : "DO WORSE", 84 + w, 918); x.shadowColor = "transparent"; x.fillStyle = "#C9D5FF"; x.font = "600 36px Sora"; x.fillText("joinexile.com/kick", 60, 1024); x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "italic 900 62px Saira"; x.fillText("EXILE.", 1022, 1030);
    return new Promise((ok, no) => c.toBlob(b => b ? ok(new File([b], "exile-kick.png", {type:"image/png"})) : no(new Error("no picture")), "image/png"));
  }
  function shareBtn(L){ let file = null; setTimeout(() => poster(L).then(f => { file = f; S.file = f; }).catch(() => {}), 60); return AR.btnIco("send", "Dare a friend", "btn", async () => { const url = AR.dareUrl(L), text = L ? "I hit from " + L + " yards. Beat that." : "I went zero for three. You can't do worse."; try { if (file && navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], text:text + "\n" + url}); return; } } catch (e) { if (e && e.name === "AbortError") return; } EX.share({text, url}); }); }

  /* ---------- the first screen: the ball is there, flick it ---------- */
  let ghost = null;
  function sub(){ const t = $("kk-sub"); t.textContent = dare ? who + " hit from " + dare.score + ". Beat it." : S.mode === "endless" ? "Your own luck. New wind every time." : kept.dayBest ? "Your best today is " + kept.dayBest + ". " + (chase(kept.dayBest) ? chase(kept.dayBest).name + " is next with " + chase(kept.dayBest).n + "." : "Beat it.") : kept.best ? "New kicks today. Your record is " + kept.best + "." : "Flick it through. Every hit moves you back."; t.classList.toggle("is-dare", !!dare); }
  function dress(){ look = ART.team(more.team, "nfl"); makeBack(); makeGuy(); AR.fill(deck.team, more.team ? ART.mark(more.team, "nfl") : STK.ball("nfl"), el("span", null, more.team ? more.team : "Team")); deck.team.setAttribute("aria-label", "Pick your team. Now: " + (more.team ? look.city : "Exile")); S.rest = false; }
  function teams(){ const g = h("div", "kk-teams", ...[""].concat(ART.all.nfl).map(t => { const b = btn("", "kk-t" + (t === more.team ? " is-on" : ""), () => { more.team = t; keep(); AR.shut(); dress(); hud(); AR.buzz(9); }); b.append(t ? ART.mark(t, "nfl") : STK.ball("nfl"), el("span", null, t || "Exile")); b.setAttribute("aria-label", t ? ART.team(t, "nfl").city + " " + ART.team(t, "nfl").nick : "Exile"); b.setAttribute("aria-pressed", String(t === more.team)); return b; })); AR.sheet("Whose field is it?", g); }
  function build(){
    deck.lives = el("div", "kk-lives"); deck.lives.setAttribute("role", "img"); deck.yd = el("b", null, "25"); deck.side = el("small", null, ""); deck.pts = el("b", null, "0"); deck.mph = el("b", null, "0"); deck.arr = h("span", "kk-arr"); deck.arr.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 34 20H26V37H14V20H6z"/></svg>'; deck.wind = h("div", "kk-wind", deck.arr, h("span", null, deck.mph, el("small", null, "mph"))); deck.wind.setAttribute("role", "img"); deck.fill = el("u"); deck.road = el("span", "kk-pins"); deck.say = el("p", "sr"); deck.say.setAttribute("role", "status");
    const x = btn("", "kk-x", quit), sp = btn("", "kk-x kk-spk", () => { if (window.SHELL && SHELL.sound){ SHELL.sound(!SHELL.sound()); sp.classList.toggle("is-on", !!SHELL.sound()); snd.bed(SHELL.sound() ? .03 : .0001); } }); x.append(ico("x")); x.setAttribute("aria-label", "Stop this run"); sp.innerHTML = '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M4 9.700h3.200L11.600 6v12l-4.400-3.700H4z" fill="currentColor"/><path class="on" d="M14.900 9.300a4 4 0 0 1 0 5.400M17.500 6.900a7.400 7.400 0 0 1 0 10.200"/><path class="off" d="M15.300 9.800l4.500 4.500M19.800 9.800l-4.500 4.500"/></svg>'; sp.setAttribute("aria-label", "Sound"); sp.classList.toggle("is-on", !!AR.store.get("sound"));
    $("kk-hud").append(h("div", "kk-row", x, deck.lives, sp), h("div", "kk-row kk-row--2", h("div", "kk-yd", h("span", null, deck.yd, el("i", null, "yd")), deck.side), h("div", "kk-pts", deck.pts, el("small", null, "points")), deck.wind), h("div", "kk-road", h("span", "kk-bar", deck.fill), deck.road), deck.say);
    deck.team = btn("", "kk-team", teams); const seg = h("div", "seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Which kicks"); [["day", "Today"], ["endless", "Endless"]].forEach(([k, t]) => { const b = btn(t, "", () => { if (S.mode === k) return; seg.querySelectorAll("button").forEach(z => z.setAttribute("aria-pressed", String(z === b))); AR.buzz(8); mode(k); place(); }); b.setAttribute("aria-pressed", String(k === S.mode)); seg.append(b); }); $("kk-pick").replaceChildren(seg, deck.team);
    ghost = h("div", "kk-ghost"); ghost.setAttribute("aria-hidden", "true"); ghost.innerHTML = '<i></i><svg viewBox="0 0 60 72"><path d="M22 34V12a6 6 0 0 1 12 0v18l14 4c5 1.500 7 5 6 10l-3 14c-1 6-5 10-11 10H29c-4 0-7-2-9-5L8 45c-2-4 3-9 7-6z" fill="#fff" stroke="#0A1440" stroke-width="4" stroke-linejoin="round"/></svg>'; root.append(ghost);
  }
  const PX = x => { X = x; };
  build(); S.i = 0; look = ART.team(more.team, "nfl"); makeGlow(); size(); Object.assign(cam, rest(cur())); dress(); hud(); sub(); makeBalls(); place(); root.classList.add("is-live"); const pre = $("kk-pre"); if (pre) pre.remove(); draw(); raf = requestAnimationFrame(tick);
  let rz = 0; const re = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { size(); if (S.st === "tee" || S.st === "aim") Object.assign(cam, rest(cur())); if (S.rest) draw(); }); }; addEventListener("resize", re); if (window.ResizeObserver) new ResizeObserver(re).observe(root); document.fonts.ready.then(() => { makeBack(); makeGuy(); });
  window.KICK = {PH, S, V, cam, series, read, shoot, kick, spot, P, need:PH.need, cost:() => COST.slice(), draw, poster, over, rest};
})();
