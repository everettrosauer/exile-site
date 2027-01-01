/* Prove it, as a video: whoever lost films it, Exile lays a show over it. For /proof and the pop out of proof.js, loaded when somebody picks a video.
     PROOFV.open(file, S)      a promise of a node with the film, four shows to choose from, the button that sends it. .stop() when it goes away. Throws {say:"..."} when the video does not open here
     PROOFV.film(src, o)       only the film, the shape of XC.film. src from PROOFV.load(file), o: {k: "news"|"game"|"wild"|"cam", from, S}
   The video plays in a hidden element, every picture of it is drawn on our canvas with the show on top, and clip.js films that canvas. The person in it is never changed, only what lies around them. Its own sound stays in.
   Nothing is uploaded and nothing is kept. 15 seconds at most, whoever has a longer one picks where it starts. */
(function(){
  "use strict"; if (window.PROOFV || !window.PROOF || !window.AR) return;
  const {el} = EX, {h} = AR, {rr, lg, shade, fit, put, ink, mark, say, who} = PROOF.kit, W = 1080, H = 1920, MAX = 15, END = 1.7, TAU = Math.PI * 2, RED = "#cd5f4e", CLAY = "#a8402f", GOLD = "#d8b779", NAVY = "#0b1d15", up = s => { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }, low = s => s.charAt(0) + s.slice(1).toLowerCase();
  const {sin, abs, min, max, floor, exp} = Math, clamp = (v, a, b) => max(a, min(b, v)), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), out3 = k => 1 - Math.pow(1 - k, 3), over = k => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
  const D = "700 $ ExileHead", C = "800 $ 'ExileHead'", T = "600 $ ExileText", OLD = "700 $ ExileHead";
  const need = src => new Promise((ok, no) => { const s = el("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("no " + src)); document.head.append(s); });

  /* what it is about, by the number of the sign (tonight-brain.js): who the other team is, where the camera hangs, what Penny says, what the nature film says. {N} is the name */
  const ABOUT = [
    ["DISHES", "KITCHEN", ["{N} goes for the big pan!", "Is that the soft side of the sponge?", "There is still cheese on it."], "The dishes had been waiting for days."],
    ["MICROPHONE", "LIVING ROOM", ["That is the chorus already!", "Somewhere a dog joins in.", "The neighbors are on their feet."], "A call so rare that others turn away."],
    ["STOVE", "KITCHEN", ["A pinch of salt. A big pinch!", "Smoke alarm: still quiet.", "Everybody is hungry, nobody helps."], "The herd is hungry. One has to cook."],
    ["BACK SEAT", "GARAGE", ["Both hands on the wheel. Textbook!", "Somebody in the back wants fries.", "Five stops, no tip."], "One drives. The others sing."],
    ["GRANDMA", "HALLWAY", ["It rings. It rings again!", "She asks about dinner.", "Nobody hangs up on Grandma."], "The call of Grandma carries for miles."],
    ["FLOOR", "GYM", ["Down. And up. That is one!", "The arms say no, the chat says yes.", "Was that a half?"], "Fifty. The ground does not forgive."],
    ["LEMON", "KITCHEN", ["First bite. Here it comes!", "The lemon looks fine.", "Seeds and all."], "The lemon had no natural enemies. Until today."],
    ["MESS", "LIVING ROOM", ["One bag. Then another bag!", "What is under the couch? Do not look.", "The broom gets some minutes."], "After the feast, one stays behind."],
    ["CAMERA", "HALLWAY", ["New picture. No take backs!", "Grandma already liked it.", "That one stays up."], "A new look, to be left alone. It will not help."],
    ["PARROT", "DECK", ["Arrr! And again, louder!", "Still no ship in sight.", "The parrot is impressed."], "Far from the sea, a pirate calls."],
    ["TISSUES", "BATHROOM", ["One tear. Good light!", "And it is posted.", "Eleven likes already."], "Tears in the wild. The others take screenshots."],
    ["BAGS", "PARKING LOT", ["Two in each hand. No second trip!", "The milk is slipping.", "Nobody gets the door."], "Every bag, one trip. A question of honor."],
    ["COUCH", "LIVING ROOM", ["The feet hang over the edge!", "Somebody took the blanket.", "One spring, right in the back."], "Night falls. Only the couch is free."],
    ["DOG", "FRONT YARD", ["The dog picks the way!", "That is the third tree.", "Who is walking who?"], "Two wander. Only one carries the little bag."],
    ["PINK", "CLOSET", ["Pink from head to toe!", "It is a good color on {N}.", "All day. In public."], "Pink, to blend in. No luck."],
    ["LAST PLACE", "BACKYARD", ["Here we go. {N} steps up!", "The whole chat is watching.", "No excuses left."], "Somebody had to do it."]];
  const about = S => { const i = window.PAY ? PAY.of(S.sign) : 15; return ABOUT[i >= 0 && i < 15 ? i : 15]; }, NUM = ["none", "one", "two", "three"];

  /* ==================== the video ==================== */
  let count = 0;
  async function load(file){
    const v = el("video"), url = URL.createObjectURL(file), bad = say => { URL.revokeObjectURL(url); v.remove(); return Object.assign(new Error(say), {say}); };
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("muted", ""); v.preload = "auto"; v.setAttribute("aria-hidden", "true"); v.tabIndex = -1; v.style.cssText = "position:absolute;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none";
    document.body.append(v); v.src = url;      /* in the page and not only in the air: some iPhones only move a video that they have to show */
    const ok = await new Promise(done => { const t = setTimeout(() => done(false), 12000), end = k => { clearTimeout(t); done(k); }; v.addEventListener("loadeddata", () => end(true), {once:true}); v.addEventListener("error", () => end(false), {once:true}); v.load(); });
    if (!ok || !v.videoWidth) throw bad("This video does not open here. Try another one.");
    /* some browsers say Infinity for a film they made themselves: a jump to the end finds it out */
    if (!isFinite(v.duration)){ await new Promise(done => { const t = setTimeout(done, 2500); v.addEventListener("durationchange", () => { if (isFinite(v.duration)){ clearTimeout(t); done(); } }); v.currentTime = 1e7; }); }
    const len = isFinite(v.duration) ? v.duration : MAX; if (len < 1) throw bad("That one is too short. Two seconds at least.");
    const src = {id:++count, el:v, len, w:v.videoWidth, h:v.videoHeight, audio:null, first:new Map(), gone:false, free:() => { src.gone = true; v.pause(); v.removeAttribute("src"); v.load(); v.remove(); URL.revokeObjectURL(url); src.audio = null; src.first.clear(); }};
    /* its own sound. A phone that does not find the sound in a .mov finds it when the file says mp4 */
    if (len < 200 && file.size < 16e7) try { const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext, un = b => new Promise((ok, no) => { const p = new AC(1, 44100, 44100).decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }), b = await file.arrayBuffer(); src.audio = await un(b.slice(0)).catch(() => { const u = new Uint8Array(b); if (u[4] !== 102 || u[5] !== 116) throw new Error("none"); u.set([109, 112, 52, 50], 8); return un(b); }); if (src.audio && !src.audio.length) src.audio = null; } catch (_) {}
    return src;
  }
  const seek = (v, t) => new Promise(ok => { if (abs(v.currentTime - t) < .01 && v.readyState > 1) return ok(); const q = setTimeout(ok, 1500); v.addEventListener("seeked", () => { clearTimeout(q); ok(); }, {once:true}); v.currentTime = t; });
  /* the first picture of the part, kept: it stands there while the video jumps */
  async function first(src, from){ if (src.first.has(from)) return src.first.get(from); await seek(src.el, from); const k = min(1, 960 / max(src.w, src.h)), c = el("canvas"); c.width = max(2, Math.round(src.w * k)); c.height = max(2, Math.round(src.h * k)); await new Promise(ok => setTimeout(ok, 40)); try { c.getContext("2d").drawImage(src.el, 0, 0, c.width, c.height); } catch (_) {} src.first.set(from, c); return c; }

  /* ==================== the four shows ==================== */
  const SHOWS = [{k:"news", n:"News", i:"tv"}, {k:"game", n:"Live game", i:"cup"}, {k:"wild", n:"Nature", i:"star"}, {k:"cam", n:"Security", i:"cam"}];
  const pop = (x, X, Y, k, r, fn) => { x.save(); x.translate(X, Y); x.rotate(r || 0); x.scale(k, k); fn(); x.restore(); };
  const lines = (x, t, face, size, width) => { x.font = face.replace("$", size + "px"); const L = [""]; t.split(" ").forEach(w => { const a = L[L.length - 1]; if (a && x.measureText(a + " " + w).width > width) L.push(w); else L[L.length - 1] = a ? a + " " + w : w; }); return L; };
  /* the words of the running band, written once */
  const strip = t => { const c = el("canvas"), x = c.getContext("2d"), f = T.replace("$", "40px"); x.font = f; c.width = Math.ceil(x.measureText(t).width) + 90; c.height = 70; x.font = f; x.fillStyle = NAVY; x.textBaseline = "alphabetic"; x.fillText(t, 0, 49); return c; };
  const DRAW = {
    news(x, t, F){
      const {S, NAME, secs} = F, live = min(1, .6 + .4 * abs(sin(t * 3))), H_ = F.heads, turn = 3.1, i = floor(t / turn) % H_.length, u = t % turn, y0 = 1130;
      x.fillStyle = lg(x, 0, 760, 0, 1920, "rgba(4,19,12,0)", "rgba(4,19,12,0.5)", "rgba(4,19,12,0.86)"); x.fillRect(0, 760, W, H - 760);
      shade(x, 20, 6, .4); x.fillStyle = CLAY; rr(x, 60, 150, 204, 76, 14); x.fill(); shade(x); x.globalAlpha = live; x.fillStyle = "#fbf6eb"; x.beginPath(); x.arc(102, 188, 13, 0, TAU); x.fill(); x.globalAlpha = 1; put(x, "Live", 130, 206, D, 52, 120, "#fbf6eb"); x.fillStyle = "rgba(4,18,12,0.8)"; rr(x, 276, 150, 204, 76, 14); x.fill(); put(x, PROOF.kit.clock(new Date(F.at + t * 1000)), 378, 205, C, 46, 180, "#fbf6eb", "center");
      /* a clay tab, the cream field that turns, the brass band that runs. All of it straight */
      shade(x, 34, 12, .5); x.fillStyle = "#fbf6eb"; x.fillRect(44, y0 + 88, W - 88, 206); shade(x); x.fillStyle = CLAY; rr(x, 44, y0, 484, 89, [16, 16, 0, 0]); x.fill(); put(x, "Breaking news", 84, y0 + 63, D, 58, 410, "#fbf6eb");
      const k = i || t > turn ? out3(seg(u, 0, .22)) : 1; x.save(); x.beginPath(); x.rect(44, y0 + 89, W - 88, 205); x.clip(); x.translate(0, (1 - k) * 170); const L = H_[i], R = PROOF.kit.rows(x, L, D, 112, 900, 172); x.fillStyle = "#1f4736"; x.font = D.replace("$", R.s + "px"); x.textAlign = "center"; R.R.forEach((r, j) => x.fillText(r, 540, y0 + 190 + (R.R.length > 1 ? (j - .5) * R.s * .98 : 0) + R.s * .33)); x.restore();
      x.fillStyle = GOLD; x.fillRect(44, y0 + 294, W - 88, 70); x.save(); x.beginPath(); x.rect(44, y0 + 294, W - 88, 70); x.clip(); const B = F.strip || (F.strip = strip(F.band)); for (let X = 70 - t * 150 % B.width; X < W; X += B.width) x.drawImage(B, X, y0 + 294); x.restore();
    },
    game(x, t, F){
      const {S, NAME, A, secs, heads} = F, left = max(0, Math.ceil(secs - t)), done = t >= secs - .05; x.fillStyle = lg(x, 0, 1000, 0, 1920, "rgba(4,19,12,0)", "rgba(4,19,12,0.62)"); x.fillRect(0, 1000, W, H - 1000);
      /* the board: two teams, the clock. The loser never scores */
      const y = 150, w = 900, X = 90; shade(x, 30, 10, .45); rr(x, X, y, w, 128, 24); x.fillStyle = "#132a20"; x.fill(); shade(x); x.save(); rr(x, X, y, w, 128, 24); x.clip(); x.fillStyle = "#27523f"; x.fillRect(X, y, 350, 128); x.fillStyle = "#5e2a24"; x.fillRect(X + 550, y, 350, 128); x.restore(); x.lineWidth = 3; x.strokeStyle = "rgba(216,183,121,0.7)"; rr(x, X, y, w, 128, 24); x.stroke();
      if (S.head) x.drawImage(S.head.i, X - 34, y - 8, 140, 140 * S.head.i.height / S.head.i.width || 140); put(x, NAME, X + 116, y + 84, D, 62, 150, "#fbf6eb"); put(x, "0", X + 322, y + 92, D, 86, 60, GOLD, "right"); put(x, low(A[0]), X + w - 26, y + 84, D, 62, 214, "#fbf6eb", "right"); put(x, "21", X + 574, y + 92, D, 86, 90, GOLD);
      x.textAlign = "center"; if (done) put(x, "Final", X + 450, y + 82, D, 58, 180, "#fbf6eb", "center"); else { put(x, "4th", X + 450, y + 50, C, 40, 120, "#d0cabc", "center"); put(x, "0:" + String(left).padStart(2, "0"), X + 450, y + 108, D, 60, 170, left < 4 ? "#e2a097" : "#fbf6eb", "center"); }
      /* Penny has the microphone */
      const turn = max(2.4, secs / F.says.length), i = min(F.says.length - 1, floor(t / turn)), u = t - i * turn, k = over(seg(u, 0, .2)); const L = lines(x, F.says[i], T, 54, 640), hh = 76 + L.length * 66; if (F.penny) pop(x, 176, 1430 + abs(sin(t * 7)) * -6 * (u < 1.2 ? 1 : 0), 1, 0, () => x.drawImage(F.penny.i, -130, -130, 260, 260 * (F.penny.i.height / F.penny.i.width || 1)));
      pop(x, 316, 1430, k, 0, () => { shade(x, 26, 8, .4); x.fillStyle = "#27523f"; rr(x, 0, -hh / 2, 716, hh, 34); x.fill(); shade(x); x.beginPath(); x.moveTo(6, -26); x.lineTo(-40, 6); x.lineTo(6, 26); x.fill(); x.fillStyle = "#fbf6eb"; x.font = T.replace("$", "54px"); x.textAlign = "left"; L.forEach((l, j) => x.fillText(l, 38, -hh / 2 + 38 + 48 + j * 66)); });
    },
    wild(x, t, F){
      const {S, A, secs} = F; x.fillStyle = "#030a06"; x.fillRect(0, 0, W, 168); x.fillRect(0, 1470, W, 450); x.fillStyle = "rgba(226,195,143,0.07)"; x.fillRect(0, 168, W, 1302);
      const a = 1 - seg(t, 2.3, 2.9); if (a > 0){ x.globalAlpha = a; x.fillStyle = lg(x, 0, 168, 0, 620, "rgba(3,10,6,0.72)", "rgba(3,10,6,0)"); x.fillRect(0, 168, W, 460); shade(x, 18, 4, .7); put(x, "The group chat", 540, 296, T, 46, 800, "#f2dfc1", "center"); put(x, "In the wild", 540, 412, OLD, 124, 900, "#fbf6eb", "center"); shade(x); x.globalAlpha = 1; }
      const n = F.tale.length, turn = secs / n, i = min(n - 1, floor(t / turn)), u = t - i * turn, L = lines(x, F.tale[i], OLD, 62, 900); x.globalAlpha = seg(u, 0, .25) * (i === n - 1 ? 1 : 1 - seg(u, turn - .18, turn)); x.fillStyle = "#f4ecde"; x.font = OLD.replace("$", "62px"); x.textAlign = "center"; L.forEach((l, j) => x.fillText(l, 540, 1470 + 66 + 56 + j * 78 - (L.length > 2 ? 26 : 0))); x.globalAlpha = 1;
    },
    cam(x, t, F){
      const {S, NAME, A, secs} = F, k = seg(t, .4, secs - .4); x.fillStyle = "rgba(44,82,62,0.2)"; x.fillRect(0, 0, W, H); x.fillStyle = "rgba(0,0,0,0.13)"; for (let y = floor(t * 60 % 8); y < H; y += 8) x.fillRect(0, y, W, 3); const by = t * 330 % (H + 500) - 250; x.fillStyle = lg(x, 0, by, 0, by + 220, "rgba(251,246,235,0)", "rgba(251,246,235,0.07)", "rgba(251,246,235,0)"); x.fillRect(0, by, W, 220);
      const g = x.createRadialGradient(540, 960, 500, 540, 960, 1150); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.62)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.strokeStyle = "rgba(251,246,235,0.9)"; x.lineWidth = 7; [[60, 150, 1, 1], [1020, 150, -1, 1], [60, 1540, 1, -1], [1020, 1540, -1, -1]].forEach(([X, Y, a, b]) => { x.beginPath(); x.moveTo(X, Y + b * 90); x.lineTo(X, Y); x.lineTo(X + a * 90, Y); x.stroke(); });
      shade(x, 12, 2, .8); if (sin(t * 5.2) > -.3){ x.fillStyle = RED; x.beginPath(); x.arc(118, 214, 17, 0, TAU); x.fill(); } put(x, "REC", 150, 234, C, 60, 200, "#fbf6eb"); put(x, "Cam 04  " + low(A[1]), 962, 234, C, 56, 560, "#fbf6eb", "right"); const d = new Date(F.at + t * 1000); put(x, d.toLocaleDateString("en-US", {month:"2-digit", day:"2-digit", year:"numeric"}) + "  " + d.toLocaleTimeString("en-US", {hour12:false}), 100, 1300, C, 56, 860, "#fbf6eb");
      put(x, F.found, 100, 1376, C, 56, 880, "#a7edcb"); shade(x); x.fillStyle = "rgba(0,0,0,0.55)"; x.fillRect(100, 1408, 880, 54); x.fillStyle = "#7bd5a7"; x.fillRect(106, 1414, 868 * k, 42); [["#fbf6eb", 106 + 868 * k, 980], ["#0e211a", 100, 106 + 868 * k]].forEach(([c, a, b]) => { x.save(); x.beginPath(); x.rect(a, 1400, b - a, 70); x.clip(); put(x, k < 1 ? "Debt paid " + floor(k * 100) + "%" : "Debt paid", 540, 1449, C, 40, 700, c, "center"); x.restore(); });
    }
  };

  /* ==================== the sound: the video's own, and a few notes of the show ==================== */
  /* the sound is turned on in the middle of the film: a note that is over stays silent (a time before now is an error), the video's own sound comes in where the picture is */
  const gone = (ac, t) => t < Math.max(0, ac.currentTime - .001);
  const note = (ac, to, t, f, d, type, vol, f2) => { if (gone(ac, t)) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(to); o.start(t); o.stop(t + d + .03); };
  const hiss = (ac, to, t, d, vol, f) => { if (gone(ac, t)) return; const n = floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), q = b.getChannelData(0), s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); let r = 7; for (let i = 0; i < n; i++){ r = (r * 16807) % 2147483647; q[i] = (r / 1073741823 - 1) * (1 - i / n); } s.buffer = b; l.type = "bandpass"; l.frequency.value = f; l.Q.value = .8; g.gain.value = vol; s.connect(l); l.connect(g); g.connect(to); s.start(t); };
  const TUNE = {
    news:(ac, o, t0, v) => [[0, 392], [.12, 392], [.24, 392], [.4, 523], [.62, 494], [.76, 523], [.92, 784]].forEach(([d, f]) => { note(ac, o, t0 + d, f, .3, "sawtooth", .16 * v); note(ac, o, t0 + d, f / 2, .32, "square", .09 * v); hiss(ac, o, t0 + d, .06, .22 * v, 5200); }),
    game:(ac, o, t0, v) => [[0, 262], [.16, 349], [.32, 440], [.48, 523], [.76, 440], [.92, 523]].forEach(([d, f], i) => [1, 1.26, 1.5].forEach(m => note(ac, o, t0 + d, f * m, i === 5 ? .7 : .2, "square", .06 * v))),
    wild:(ac, o, t0, v) => [[0, 196], [0, 247], [0, 294], [.9, 220], [.9, 262], [.9, 330], [1.8, 196], [1.8, 294], [1.8, 392]].forEach(([d, f]) => { note(ac, o, t0 + d, f, 1.5, "triangle", .13 * v); note(ac, o, t0 + d, f * 2.003, 1.4, "sine", .05 * v); }),
    cam:(ac, o, t0, v) => { note(ac, o, t0, 1180, .09, "square", .1 * v); note(ac, o, t0 + .16, 1180, .09, "square", .1 * v); hiss(ac, o, t0, .5, .1 * v, 900); }};
  const BEAT = {news:[1.24, 98], game:[1.92, 131], wild:[2.7, 147], cam:[2, 880]};
  function score(ac, out, at, F){
    const {src, from, secs, k} = F, own = !!src.audio; const skip = max(0, ac.currentTime - at), left = secs + .1 - skip; if (own && left > .1){ const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = src.audio; g.gain.setValueAtTime(1, at + skip); if (left > .36) g.gain.setValueAtTime(1, at + secs - .25); g.gain.linearRampToValueAtTime(.0001, at + secs + .1); s.connect(g); g.connect(out); s.start(at + skip, min(from + skip, max(0, src.audio.duration - .1)), left); }
    TUNE[k](ac, out, at + .02, own ? .55 : 1); const [step, f] = BEAT[k]; for (let q = step, i = 0; q < secs - .5; q += step, i++){ if (k === "wild"){ if (!own) TUNE.wild(ac, out, at + q, .7); else if (i % 2) note(ac, out, at + q, f, 1.6, "triangle", .05); } else if (k === "cam") note(ac, out, at + q, f, .05, "square", own ? .025 : .06); else for (let j = 0; j < 4; j++) if (at + q + j * step / 4 < at + secs) { note(ac, out, at + q + j * step / 4, j % 2 ? f * 1.5 : f, .16, "triangle", own ? .05 : .22); hiss(ac, out, at + q + (j + .5) * step / 4, .03, own ? .03 : .1, 7000); } }
    const e = at + secs; hiss(ac, out, e, .16, .9, 240); note(ac, out, e, 150, .3, "sine", .8, 52); [523, 659, 784, 1047].forEach((f, i) => note(ac, out, e + .16 + i * .07, f, .5, "triangle", .2));
  }

  /* ==================== the film ==================== */
  async function film(src, o){
    const S = o.S, k = DRAW[o.k] ? o.k : "news", secs = Math.round(min(MAX, src.len - (o.from || 0)) * 100) / 100, from = o.from || 0, A = about(S), N = S.name || "The loser", NAME = up(S.name || "Loser"), hits = S.of ? S.hits || 0 : null, top = S.max || 3, full = up(say(S.name, S.sign)), fill = t => t.split("{N}").join(N);
    const F = {src, S, k, secs, from, A, NAME, at:AR.now(), penny:null, heads:[full, hits === null ? "Last place. No excuses." : `Picked ${top}. Hit ${hits}.`, S.by ? up(S.by) + " wins the night" : "The chat is watching"], band:["Last place pays", hits === null ? null : hits + " of " + top + " picks hit", "Helpers: 0", "Excuses: 12", "Weather: salty", "More at joinexile.com"].filter(Boolean).join("          "),
      says:[fill(A[2][0]), ...(secs > 5 ? [fill(A[2][1])] : []), ...(secs > 8 ? [fill(A[2][2])] : []), ...(secs > 11 ? ["That is how you pay up!"] : [])], tale:[`Here we see ${N}. Last of the table.`, ...(secs > 5 ? [hits === null || !hits ? "Three picks went out. None came back.".replace("Three", top === 3 ? "Three" : String(top)) : `${top === 3 ? "Three" : top} picks went out. Only ${NUM[hits] || hits} came back.`] : []), A[3], ...(secs > 11 ? ["The others watch from a safe distance."] : []), ...(secs > 7 ? ["Nature is cruel. The group chat is worse."] : [])], found:"Subject: " + NAME};
    try { if (k === "game" && window.STK && window.TNPIC) F.penny = await TNPIC.face(STK.penny("happy", true), 260); } catch (_) {}
    const poster = await first(src, from), wide = src.w / src.h > .78, tiny = el("canvas"); tiny.width = 27; tiny.height = 48; const tx = tiny.getContext("2d"); let last = 9e9, wait = 0;
    /* the video runs beside our clock: a little faster or slower when it drifts, a jump when it is lost */
    const sync = t => { const v = src.el, want = from + min(t, secs - .03), late = performance.now(); if (src.gone) return; if (t < .02 || t < last - .25){ if (abs(v.currentTime - want) > .05) v.currentTime = want; v.playbackRate = 1; if (v.paused) v.play().catch(() => {}); wait = late + 350; } else if (t >= secs){ if (!v.paused) v.pause(); } else { if (v.paused) v.play().catch(() => {}); const d = v.currentTime - want; if (late > wait && abs(d) > .5){ v.currentTime = want; wait = late + 500; } else v.playbackRate = abs(d) < .04 ? 1 : clamp(1 - d * .7, .75, 1.3); } last = t; };
    const picture = x => { const v = src.el, ok = !src.gone && v.readyState > 1 && !v.seeking, i = ok ? v : poster, iw = ok ? src.w : poster.width, ih = ok ? src.h : poster.height, put_ = (q, X, Y, w, h, mode) => { const z = mode(w / iw, h / ih), a = iw * z, b = ih * z; q.drawImage(i, X + (w - a) / 2, Y + (h - b) / 2, a, b); }; x.fillStyle = "#030a06"; x.fillRect(0, 0, W, H);
      if (!wide) return put_(x, 0, 0, W, H, max); put_(tx, 0, 0, 27, 48, max); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(tiny, -40, -70, W + 80, H + 140); x.fillStyle = "rgba(3,12,7,0.45)"; x.fillRect(0, 0, W, H); const h_ = min(1000, W * ih / iw), y = k === "wild" ? 819 : 700; shade(x, 40, 10, .6); x.fillStyle = "#000000"; x.fillRect(0, y - h_ / 2, W, h_); shade(x); x.save(); x.beginPath(); x.rect(0, y - h_ / 2, W, h_); x.clip(); put_(x, 0, y - h_ / 2, W, h_, max); x.restore(); };
    const draw = (t, x) => { const K = x.canvas.width / W; x.setTransform(K, 0, 0, K, 0, 0); x.globalAlpha = 1; x.textBaseline = "alphabetic"; shade(x); sync(t); const u = t - secs, q = u > 0 ? 18 * exp(-u * 9) * sin(u * 70) : 0; x.save(); if (q) x.translate(q, -q * .6); picture(x); if (u < .1) DRAW[k](x, min(t, secs), F); x.restore();
      if (u < .1 && k !== "news" && k !== "cam"){ shade(x, 12, 2, .7); mark(x, 846, k === "wild" ? 140 : 340, 54); shade(x); }
      if (u > 0){ x.fillStyle = "rgba(3,17,11," + .62 * seg(u, 0, .16) + ")"; x.fillRect(0, 0, W, H); pop(x, 540, 800, 1 + .3 * (1 - out3(seg(u, 0, .16))), 0, () => { shade(x, 44, 16, .5); rr(x, -360, -140, 720, 280, 40); x.fillStyle = "#27523f"; x.fill(); shade(x); x.lineWidth = 8; x.strokeStyle = GOLD; x.stroke(); ink(x, "Paid.", 0, 74, D, 216, "#fbf6eb", "", 0, "center"); });
        if (u > .22){ x.globalAlpha = seg(u, .22, .4); const R = PROOF.kit.rows(x, full, D, 92, 900, 180); shade(x, 14, 2, .6); R.R.forEach((r, j) => ink(x, r, 540, 1086 + j * R.s * .98, D, R.s, "#fbf6eb", "", 0, "center")); shade(x); rr(x, 230, 1268, 620, 96, 48); x.fillStyle = "#fbf6eb"; x.fill(); put(x, "joinexile.com/proof", 540, 1332, "800 $ ExileText", 50, 560, NAVY, "center"); x.globalAlpha = 1; } } };
    return {kind:"proof", ms:Math.round((secs + END) * 1000), draw, sound:(ac, out, at) => score(ac, out, at, F), still:min(1, secs / 2), cuts:[["film", 0, secs], ["paid", secs, END]], words:say(S.name, S.sign) + ". Here is the proof.", name:"exile-proof-" + k, free:() => {}};
  }

  const CSS = `.prv{display:grid;gap:12px;justify-items:center;width:min(100%,460px);margin-inline:auto}.ar .prv .xc-see{width:auto;height:min(54svh,600px);min-height:300px;transform:none;border-radius:18px}.prv>.btn,.prv>.prf__two{width:100%}.prv__f{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;width:100%}.ar .prv__k{display:grid;justify-items:center;align-content:center;gap:5px;min-width:0;min-height:62px;margin:0;padding:8px 3px;border:0;border-radius:12px;background:var(--track,#132a20);box-shadow:var(--ring);color:#c8c1b1;font:700 .82rem/1.05 var(--ui);text-align:center;cursor:pointer;transition:background .12s}.prv__k svg{width:22px;height:22px}@media (hover:hover){.ar .prv__k:hover{background:#1a3529;color:#fdf6e6}}.ar .prv__k[aria-checked=true]{background:var(--felt,#27523f);box-shadow:var(--picked);color:#fdf6e6}.prv__c{display:grid;gap:4px;width:100%;color:#d6d0c7;font:600 .94rem/1.3 var(--ui)}.prv__c b{color:#f2ece2}.prv__c input{width:100%;height:44px;margin:0;accent-color:#cbb38c}.prv>.prf__n:empty{display:none}
@media (min-width:640px) and (max-height:520px){.prv{grid-template-columns:auto minmax(0,1fr);width:100%;align-items:center}.ar .prv .xc-see{grid-row:1/7;height:min(82svh,420px);min-height:0}}`;
  const dress = () => { if (document.getElementById("prv-css")) return; const s = el("style"); s.id = "prv-css"; s.textContent = CSS; document.head.append(s); };

  /* ==================== the node ==================== */
  async function open(file, S){
    if (!window.CLIP) await need("/clip.js"); if (!window.XC) await need("/exile-clip.js"); if (!XC.can()) throw Object.assign(new Error("no"), {say:"This browser can not make videos. A photo works."});
    dress(); const src = await load(file), M = {k:"news", from:0}, n = h("div", "prv"); let v = null; try { if (window.STK && !window.TNPIC) await need("/tonight-pic.js"); } catch (_) {}
    v = XC.view({film:q => film(src, {k:q.k, from:q.from, S}), text:() => typeof S.text === "function" ? S.text(S) : S.text || say(S.name, S.sign) + ". Here is the proof.", url:() => S.url || location.origin + "/proof", words:"Making the video", done:how => { if (S.sent) S.sent(how); }});
    const aim = () => v.set({proof:src.id, k:M.k, from:M.from, name:S.name, sign:S.sign}), B = SHOWS.map(s => { const b = AR.btn("", "prv__k", () => pick(s.k, true)); b.append(AR.ico(s.i), el("span", null, s.n)); b.setAttribute("role", "radio"); b.dataset.k = s.k; return b; });
    const pick = (k, by) => { M.k = k; B.forEach(b => { const on = b.dataset.k === k; b.setAttribute("aria-checked", String(on)); b.tabIndex = on ? 0 : -1; }); if (by){ if (AR.snd) AR.snd("tap"); AR.buzz(8); } aim(); };
    const row = h("div", "prv__f", ...B); row.setAttribute("role", "radiogroup"); row.setAttribute("aria-label", "Show"); row.addEventListener("keydown", e => { const d = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1}[e.key]; if (!d) return; e.preventDefault(); const i = (SHOWS.findIndex(s => s.k === M.k) + d + SHOWS.length) % SHOWS.length; pick(SHOWS[i].k, true); B[i].focus(); });
    /* a longer video: which 15 seconds */
    let cut = null; const mmss = s => floor(s / 60) + ":" + String(floor(s % 60)).padStart(2, "0"); if (src.len > MAX + .6){ const r = el("input"), t = el("b", "n"), say_ = () => { t.textContent = mmss(+r.value) + " to " + mmss(+r.value + MAX); r.setAttribute("aria-valuetext", t.textContent); }; r.type = "range"; r.min = 0; r.max = (src.len - MAX).toFixed(1); r.step = .5; r.value = 0; r.setAttribute("aria-label", "Which 15 seconds"); r.addEventListener("input", say_); r.addEventListener("change", () => { M.from = +r.value; aim(); }); say_(); cut = h("label", "prv__c", h("span", null, "Which 15 seconds? ", t), r); }
    v.see.classList.add("xc-big"); n.append(...[v.see, row, cut, v.go, v.note, src.audio ? null : el("p", "prf__n", "Your video came without sound, so it gets ours.")].filter(Boolean)); pick("news");
    return Object.assign(n, {src, view:v, pick, again:aim, stop:() => { v.stop(); src.free(); }});
  }
  window.PROOFV = {open, load, film, SHOWS, MAX};
})();
