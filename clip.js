/* CLIP: what somebody draws on a canvas becomes a real video file, with sound, made by the phone itself. No page in here: the reel uses it, any page with something that moves can.
     CLIP.can()       "mp4" (every chat plays it), "webm" (a few do) or "" (this browser makes none)
     CLIP.wake()      call it on the tap that leads here: without a finger Safari gives no sound
     CLIP.speed(cv, draw)   how many milliseconds one picture takes on this phone, the slow half of a few tries
     CLIP.make({canvas, w, h, ms, draw(t, ctx), sound(ac, out, at), on(k), name, bits, signal})      a promise of a File
        canvas  one that stands on the page, so people see it being made. Without one it makes its own, w times h
        draw    t in seconds from the start. About 30 times a second, the last time with t = ms / 1000
        sound   everything at once, on the sound's own clock: the clip's first moment is `at`. It only goes into the file, nobody in the room hears it. It is made once in front of the film and mastered (see below), so give the same function again for the same film
        on      0 to 1, for a ring
        signal  an AbortSignal: stops and throws everything away
     CLIP.master(sound, secs)   a promise of the finished track of a film, an AudioBuffer. Every film goes through it: equally loud, clear on a phone, never over the edge
     CLIP.hear(sound, ac, t0)   the same for somebody who watches it on the page: gives back what stops it
     file.loud        did the sound get into the file?
     The page goes to the back: it stops, and starts from the beginning when it is back. A kind of file that fails makes room for the next kind.
     A file that is far too short (iPhones on iOS 26.0 lost the end of some) is made once more, then the promise fails, so the page can send a picture instead */
(function(){
  "use strict";
  const MR = window.MediaRecorder, OK = t => { try { return !!MR && !!MR.isTypeSupported && MR.isTypeSupported(t); } catch (_) { return false; } }, now = () => performance.now(), nap = ms => new Promise(ok => setTimeout(ok, ms));
  const HAS = !!MR && typeof MR.isTypeSupported === "function" && typeof HTMLCanvasElement.prototype.captureStream === "function";
  /* The kinds, the best first. The level has to fit the size (4.0 for 1080 x 1920, 3.1 for 720 x 1280), some phones refuse else. An mp4 whose sound is not aac stays silent in most chats or does not open at all:
     then rather one without sound. An mp4 without h264 in it plays nowhere but here, so it does not count as one */
  const kinds = big => [["mp4", 'video/mp4;codecs="avc1.42E0' + (big ? "28" : "1F") + ',mp4a.40.2"', true], ["mp4", 'video/mp4;codecs="avc1.42E01E,mp4a.40.2"', true], ["mp4", "video/mp4;codecs=avc1.42E0" + (big ? "28" : "1F"), false], ["mp4", "video/mp4;codecs=avc1", false],
    ["webm", 'video/webm;codecs="vp9,opus"', true], ["webm", 'video/webm;codecs="vp8,opus"', true], ["webm", "video/webm", true]].filter(k => OK(k[1])).map(([ext, type, loud]) => ({ext, type, loud}));
  const can = () => !HAS ? "" : (kinds(false)[0] || {ext:""}).ext;

  /* ---------- the sound: one context, awake after a tap ---------- */
  let AC = null; const wake = () => { try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; if (!AC || AC.state === "closed"){ if (navigator.audioSession) navigator.audioSession.type = "ambient"; AC = new A(); } if (AC.state !== "running") AC.resume().catch(() => {}); } catch (_) { AC = null; } return AC; };
  const rest = () => { const a = AC; AC = null; if (a) try { a.close().catch(() => {}); } catch (_) {} };

  /* ---------- the master: the one place where every film gets its loudness ----------
     The whole track is made once before the camera runs, faster than anybody can hear it, and measured the way TV does it (BS.1770). Then -16 over the whole film, what a chat is used to, and no peak over -1.5 dB.
     The little speaker of a phone has nothing under 400 Hz: a low hit gets its own overtones there, so a thud is still a thud, and a track that is mostly bass gives some of it away.
     The limiter looks 5 ms ahead and lets go in 60, so it holds a hit down and nothing around it: no pumping */
  const RATE = 48000, LOUD = -16, TOP = .84, TAPES = new WeakMap(); let LINE = Promise.resolve();      /* one track at a time: nobody can stop one that is being made, and somebody who taps through ten films must not start ten */
 
  const bi = (d, b0, b1, b2, a1, a2) => { const n = d.length, o = new Float32Array(n); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < n; i++){ const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y; } return o; };
  const pass = (d, f, q, high) => { const w = 2 * Math.PI * f / RATE, c = Math.cos(w), a = Math.sin(w) / 2 / q, n = 1 + a, k = high ? 1 + c : 1 - c; return bi(d, k / 2 / n, (high ? -k : k) / n, k / 2 / n, -2 * c / n, (1 - a) / n); };
  const shelf = (d, f, dB) => { const A = Math.pow(10, dB / 40), w = 2 * Math.PI * f / RATE, c = Math.cos(w), b = 2 * Math.sqrt(A) * Math.sin(w) / 2 * Math.SQRT2, n = A + 1 + (A - 1) * c + b; return bi(d, A * (A + 1 - (A - 1) * c + b) / n, 2 * A * (A - 1 - (A + 1) * c) / n, A * (A + 1 - (A - 1) * c - b) / n, -2 * (A - 1 + (A + 1) * c) / n, (A + 1 + (A - 1) * c - b) / n); };
  const level = d => { const k = bi(bi(d, 1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, .73248077421585), 1, -2, 1, -1.99004745483398, .99007225036621), L = [], dB = p => 2.319 + 10 * Math.log10(p + 1e-12), mean = a => a.reduce((x, y) => x + y, 0) / a.length;      /* 2.319: the same on both ears */
    for (let i = 0; i + 19200 <= k.length; i += 4800){ let e = 0; for (let j = i; j < i + 19200; j++) e += k[j] * k[j]; L.push(e / 19200); } let A = L.filter(p => dB(p) > -70); if (!A.length) return -99; const g = dB(mean(A)) - 10; A = A.filter(p => dB(p) > g); return dB(mean(A)); };
  const small = d => pass(pass(d, 400, .54, true), 400, 1.3, true);
  const over = d => { const l = pass(d, 170, .7), n = l.length, back = Math.exp(-1 / (.02 * RATE)); let e = 0; for (let i = 0; i < n; i++){ const a = Math.abs(l[i]); e = a > e ? a : e * back; l[i] = Math.tanh(l[i] / (e + .004) * 2.6) * e; } return pass(pass(l, 380, .7, true), 1900, .7); };
  const limit = (d, k) => { const n = d.length, W = 240, o = new Float32Array(n), Q = new Int32Array(n), up = 1 - Math.exp(-1 / (.06 * RATE)), E = new Float32Array(W).fill(1), N = new Float32Array(n), need = i => N[i]; for (let i = 0; i < n; i++){ const a = Math.abs(d[i]) * k; N[i] = a > TOP ? TOP / a : 1; } let a = 0, b = 0, e = 1, sum = W; for (let i = 0; i < W; i++){ const v = need(i); while (b > a && need(Q[b - 1]) >= v) b--; Q[b++] = i; }
    for (let i = 0; i < n; i++){ const j = i + W; if (j < n){ const v = need(j); while (b > a && need(Q[b - 1]) >= v) b--; Q[b++] = j; } while (a < b && Q[a] < i) a++; const m = a < b ? need(Q[a]) : 1; e = Math.min(m, e + (1 - e) * up); sum += e - E[i % W]; E[i % W] = e; o[i] = d[i] * k * Math.min(1, sum / W); } return o; };
  const master = (sound, secs, signal) => { const had = TAPES.get(sound); if (had) return had; const rest_ = async () => { await nap(0); if (signal && signal.aborted) throw stop("AbortError"); }, p = (async () => {      /* rest_: a breath between two steps, so a finger is never kept waiting, and nobody works on a film that nobody wants any more */
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!O) return null; const was = LINE; let free; LINE = new Promise(ok => { free = ok; }); try { await was; if (signal) await nap(150); await rest_(); const c = new O(1, Math.ceil((secs + .1) * RATE), RATE); await sound(c, c.destination, 0); const b = await c.startRendering(); await rest_(); let d = b.getChannelData(0); const n = d.length, end = Math.min(n, Math.round(secs * RATE)); if (level(d) < -60) return null; await rest_();
    d = pass(d, 32, .7, true); { const h = over(d); for (let i = 0; i < n; i++) d[i] += h[i] * 1.2; } await rest_(); const all = level(d); await rest_(); const lack = all - level(small(d)) - 2.5; await rest_(); if (lack > 0) d = shelf(d, 260, -Math.min(7, lack * 1.3));
    let k = Math.pow(10, Math.min(16, LOUD - level(d)) / 20); await rest_(); let o = limit(d, k); await rest_(); for (let i = 0; i < 2; i++){ const miss = LOUD - level(o); if (Math.abs(miss) < .3) break; k *= Math.pow(10, Math.max(-4, Math.min(3, miss * 1.15)) / 20); await rest_(); o = limit(d, k); await rest_(); }
    for (let i = 0; i < 240; i++) o[i] *= i / 240; for (let i = Math.max(0, end - 2880); i < n; i++) o[i] *= Math.max(0, (end - i) / 2880); b.copyToChannel(o, 0); return b; } finally { free(); }
  })().catch(() => { TAPES.delete(sound); return null; }); TAPES.set(sound, p); p.then(b => { p.tape = b; }); return p; };
  /* one piece of tape. t0: when the film began, so it can start in the middle */
  const roll = (ac, out, b, t0) => { const n = ac.createBufferSource(), at = Math.max(t0, ac.currentTime + .005); n.buffer = b; n.connect(out); if (at - t0 < b.duration) n.start(at, at - t0); return () => { try { n.stop(); } catch (_) {} try { n.disconnect(); } catch (_) {} }; };
  const hear = (sound, ac, t0) => { const p = TAPES.get(sound); if (p && p.tape) return roll(ac, ac.destination, p.tape, t0); const g = ac.createGain(), k = ac.createDynamicsCompressor(); g.gain.value = 1.4; k.threshold.value = -6; k.ratio.value = 12; k.attack.value = .002; k.release.value = .08; g.connect(k); k.connect(ac.destination); const off = sound(ac, g, t0); return () => { if (typeof off === "function") off(); else if (off && off.stop) off.stop(); try { g.disconnect(); k.disconnect(); } catch (_) {} }; };

  /* nobody looks: not a sound. A picture that stands still does not stop a tape that runs */
  document.addEventListener("visibilitychange", () => { const a = AC; if (a && a.state !== "closed") try { (document.hidden ? a.suspend() : a.resume()).catch(() => {}); } catch (_) {} });

  /* a file made live does not always know how long it is: then we go to its very end and ask where that is. null: nobody can say */
  const length = file => new Promise(ok => {
    const v = document.createElement("video"), url = URL.createObjectURL(file); let z = 0, over = false; const end = x => { if (over) return; over = true; clearTimeout(z); v.onloadedmetadata = v.ondurationchange = v.onseeked = v.onerror = null; v.removeAttribute("src"); try { v.load(); } catch (_) {} URL.revokeObjectURL(url); ok(x); };
    z = setTimeout(() => end(null), 2500); v.muted = true; v.playsInline = true; v.preload = "metadata"; v.onerror = () => end(null);
    v.onloadedmetadata = () => { if (isFinite(v.duration)) return end(v.duration); v.ondurationchange = () => { if (isFinite(v.duration)) end(v.duration); }; v.onseeked = () => end(isFinite(v.duration) ? v.duration : v.currentTime || null); v.currentTime = 1e6; }; v.src = url; v.load();
  });
  /* the picture is only really there when somebody asks for a dot of it, so we ask, on a small canvas of our own */
  const speed = (cv, draw) => { const s = document.createElement("canvas"), x = s.getContext("2d", {willReadFrequently:true}), L = []; s.width = s.height = 2; for (let i = 0; i < 4; i++){ const a = now(); draw(i); x.drawImage(cv, 0, 0, 2, 2); x.getImageData(0, 0, 1, 1); L.push(now() - a); } return L.slice(1).sort((a, b) => a - b)[1]; };

  const stop = (name, text) => { const e = new Error(text || name); e.name = name; return e; };
  /* one try with one kind of file */
  function take(cv, k, o){
    return new Promise((ok, no) => {
      const parts = []; let rec = null, stream = null, bus = null, raf = 0, z = 0, t0 = 0, due = 0, over = false, done = false;
      const clean = () => { over = true; cancelAnimationFrame(raf); clearTimeout(z); document.removeEventListener("visibilitychange", away); if (o.signal) o.signal.removeEventListener("abort", drop); try { if (rec && rec.state !== "inactive") rec.stop(); } catch (_) {} try { stream.getTracks().forEach(t => t.stop()); } catch (_) {} try { if (bus) bus.disconnect(); } catch (_) {} };
      const fail = e => { if (over) return; clean(); no(e); }, away = () => { if (document.hidden) fail(stop("Away")); }, drop = () => fail(stop("AbortError"));
      document.addEventListener("visibilitychange", away); if (o.signal) o.signal.addEventListener("abort", drop); if (document.hidden) return fail(stop("Away")); if (o.signal && o.signal.aborted) return drop();
      try {
        stream = cv.captureStream();      /* no number: every picture we draw is one in the film, so none gets lost between two clocks */
        const ac = k.loud && o.sound && AC && AC.state === "running" ? AC : null; if (ac){ const to = ac.createMediaStreamDestination(); bus = ac.createGain(); bus.connect(to); to.stream.getAudioTracks().forEach(t => stream.addTrack(t)); }      /* a sound that sleeps would hold up the whole film */
        rec = new MR(stream, {mimeType:k.type, videoBitsPerSecond:o.bits, audioBitsPerSecond:128000});
        rec.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); }; rec.onerror = e => fail((e && e.error) || stop("NoFilm")); rec.onstop = () => { if (over) return; if (!done) return fail(stop("NoFilm")); clean(); ok(new Blob(parts, {type:"video/" + k.ext})); };
        const step = 1000 / 30, tick = ts => {
          if (over || done) return; if (o.canvas && !cv.isConnected) return drop(); raf = requestAnimationFrame(tick);
          if (!t0){ t0 = ts; if (ac) try { o.tape ? roll(ac, bus, o.tape, ac.currentTime + .015) : o.sound(ac, bus, ac.currentTime + .02); k.on = true; } catch (_) {} } const t = ts - t0; if (t < due - 5) return; due = Math.max(due + step, t);
          try { o.draw(Math.min(t, o.ms) / 1000, o.x); } catch (e) { return fail(e); } if (o.on) o.on(Math.min(1, t / o.ms));
          if (t >= o.ms){ done = true; cancelAnimationFrame(raf); setTimeout(() => { try { rec.stop(); } catch (e) { done = false; fail(e); } }, 60); z = setTimeout(() => { done = false; fail(stop("NoFilm")); }, 4000); }
        };
        z = setTimeout(() => fail(stop("NoFilm")), o.ms * 3 + 5000); o.draw(0, o.x); rec.start(); raf = requestAnimationFrame(tick);
      } catch (e) { fail(e); }
    });
  }
  const back = signal => new Promise((ok, no) => { if (!document.hidden) return ok(); const end = f => { document.removeEventListener("visibilitychange", look); if (signal) signal.removeEventListener("abort", drop); f(); }, look = () => { if (!document.hidden) end(ok); }, drop = () => end(() => no(stop("AbortError"))); document.addEventListener("visibilitychange", look); if (signal) signal.addEventListener("abort", drop); });

  async function make(o){
    if (!HAS) throw stop("NoFilm"); const cv = o.canvas || document.createElement("canvas"); if (!o.canvas){ cv.width = o.w; cv.height = o.h; } const px = cv.width * cv.height, L = kinds(px > 921600), P = Object.assign({}, o, {x:cv.getContext("2d"), bits:o.bits || Math.round(px * 4.4)}); let short = 0, err = null; if (o.sound && L.some(k => k.loud)) P.tape = await master(o.sound, o.ms / 1000, o.signal);
    for (let i = 0; AC && AC.state !== "running" && i < 6; i++) await nap(50);
    for (let i = 0; i < L.length;){
      if (o.signal && o.signal.aborted) throw stop("AbortError");
      try {
        const k = L[i]; k.on = false; const b = await take(cv, k, P); if (b.size < 9000) throw stop("NoFilm"); const file = new File([b], (o.name || "exile") + "." + k.ext, {type:"video/" + k.ext}), s = await length(file); if (o.signal && o.signal.aborted) throw stop("AbortError");
        if (s !== null && s * 1000 < o.ms * .72){ if (short++) throw stop("TooShort"); continue; } file.seconds = s; file.loud = !!k.on; return file;
      } catch (e) { if (e.name === "AbortError" || e.name === "TooShort") throw e; if (e.name === "Away"){ await back(o.signal); await nap(250); if (AC) wake(); for (let j = 0; AC && AC.state !== "running" && j < 8; j++) await nap(50); continue; } err = e; i++; }
    }
    throw err || stop("NoFilm");
  }
  window.CLIP = {can, make, wake, rest, speed, length, kinds, master, hear, level};
})();
