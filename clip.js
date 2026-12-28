/* CLIP: what somebody draws on a canvas becomes a real video file, with sound, made by the phone itself. No page in here: the reel uses it, any page with something that moves can.
     CLIP.can()       "mp4" (every chat plays it), "webm" (a few do) or "" (this browser makes none)
     CLIP.wake()      call it on the tap that leads here: without a finger Safari gives no sound
     CLIP.speed(cv, draw)   how many milliseconds one picture takes on this phone, the slow half of a few tries
     CLIP.make({canvas, w, h, ms, draw(t, ctx), sound(ac, out, at), on(k), name, bits, signal})      a promise of a File
        canvas  one that stands on the page, so people see it being made. Without one it makes its own, w times h
        draw    t in seconds from the start. About 30 times a second, the last time with t = ms / 1000
        sound   everything at once, on the sound's own clock: the clip's first moment is `at`. It only goes into the file, nobody in the room hears it
        on      0 to 1, for a ring
        signal  an AbortSignal: stops and throws everything away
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
          if (!t0){ t0 = ts; if (ac) try { o.sound(ac, bus, ac.currentTime + .02); } catch (_) {} } const t = ts - t0; if (t < due - 5) return; due = Math.max(due + step, t);
          try { o.draw(Math.min(t, o.ms) / 1000, o.x); } catch (e) { return fail(e); } if (o.on) o.on(Math.min(1, t / o.ms));
          if (t >= o.ms){ done = true; cancelAnimationFrame(raf); setTimeout(() => { try { rec.stop(); } catch (e) { done = false; fail(e); } }, 60); z = setTimeout(() => { done = false; fail(stop("NoFilm")); }, 4000); }
        };
        z = setTimeout(() => fail(stop("NoFilm")), o.ms * 3 + 5000); o.draw(0, o.x); rec.start(); raf = requestAnimationFrame(tick);
      } catch (e) { fail(e); }
    });
  }
  const back = signal => new Promise((ok, no) => { if (!document.hidden) return ok(); const end = f => { document.removeEventListener("visibilitychange", look); if (signal) signal.removeEventListener("abort", drop); f(); }, look = () => { if (!document.hidden) end(ok); }, drop = () => end(() => no(stop("AbortError"))); document.addEventListener("visibilitychange", look); if (signal) signal.addEventListener("abort", drop); });

  async function make(o){
    if (!HAS) throw stop("NoFilm"); const cv = o.canvas || document.createElement("canvas"); if (!o.canvas){ cv.width = o.w; cv.height = o.h; } const px = cv.width * cv.height, L = kinds(px > 921600), P = Object.assign({}, o, {x:cv.getContext("2d"), bits:o.bits || Math.round(px * 4.4)}); let short = 0, err = null;
    for (let i = 0; AC && AC.state !== "running" && i < 6; i++) await nap(50);
    for (let i = 0; i < L.length;){
      if (o.signal && o.signal.aborted) throw stop("AbortError");
      try {
        const k = L[i], b = await take(cv, k, P); if (b.size < 9000) throw stop("NoFilm"); const file = new File([b], (o.name || "exile") + "." + k.ext, {type:"video/" + k.ext}), s = await length(file); if (o.signal && o.signal.aborted) throw stop("AbortError");
        if (s !== null && s * 1000 < o.ms * .72){ if (short++) throw stop("TooShort"); continue; } file.seconds = s; return file;
      } catch (e) { if (e.name === "AbortError" || e.name === "TooShort") throw e; if (e.name === "Away"){ await back(o.signal); await nap(250); continue; } err = e; i++; }
    }
    throw err || stop("NoFilm");
  }
  window.CLIP = {can, make, wake, rest, speed, length, kinds};
})();
