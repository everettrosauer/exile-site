/* The brass plate: whoever wins a night gets one with the name and the date, and it hangs on the wall of the table for good.
     PLATE.cut(el, {name, line, done})   it is cut in front of your eyes: an empty plate on dark wood, a graver, curls of brass, a cloth, four screws. 2.5 seconds, a tap shows the end at once. Less motion: only the end. Gives back {skip}
     PLATE.wall(el, list, {title, count, most, none, url})   the wall. list, newest first: [{name, line, me}]. none: what stands there when nobody has won yet, [words, words]. A plate of mine (me) is a button: show. url(): the link that goes to the chat with it. text, top on a plate: other words for the chat and for the picture
     PLATE.one(el, {name, line} or null, [words, words], {bare})   only one plate on its piece of wood, or the empty place for it. bare: without the wood (the desk of /me)
     PLATE.show({name, line}, {url})   a plate of mine, big: it is cut once more, one button sends it to the chat
     PLATE.image({name, line, top, foot})   1080 square for the chat, a promise of a canvas
     PLATE.of(T, {won, saw, me})   the plates of a table of /tonight, newest first: [{q, k, name, line, me}]. Only nights with real games that somebody of them won and that this phone has seen the end of
     PLATE.mine()   my own ones from all tables on this phone, newest first
     PLATE.note(id, q, "3 of 3")   how many were right is not on the wall of a table. The phone that saw the end keeps it (true: that was new): "tonight" {t:{<table>:{won:{<night>: "3 of 3"}}}}
   Loads plate.css by itself. Nothing is invented: no hits known, then only the date stands there. */
(root => {
  "use strict"; if (root.PLATE) return; const AR = root.AR, EX = root.EX, {h} = AR, {el} = EX, calm = () => AR.CALM.matches, obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, arr = v => Array.isArray(v) ? v : [], isDay = d => /^20\d\d-\d\d-\d\d$/.test(d), HITS = /^(\d|\d?\u00bd) (of \d|hits?|wrong)$/, snd = (k, o) => { try { AR.snd(k, o); } catch (_) {} };
  const css = document.querySelector('link[href^="/plate.css"]') ? Promise.resolve() : new Promise(ok => { const l = el("link"); l.rel = "stylesheet"; l.href = "/plate.css"; l.onload = l.onerror = ok; document.head.append(l); });
  const em = t => parseFloat(AR.big("", t).style.getPropertyValue("--em")) || 4, date = d => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", {month:"long", day:"numeric", timeZone:"UTC"}), K = () => root.STK.kit;
  const NS = "http://www.w3.org/2000/svg", pic = (cls, box, inner) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", box); s.setAttribute("class", cls); s.setAttribute("aria-hidden", "true"); s.innerHTML = inner; return s; };
  /* the cut line around the words, it makes room for the screws */
  const RIM = "M26 9.500L274 9.500C274 19 281 26 290.500 26L290.500 78C281 78 274 85 274 94.500L26 94.500C26 85 19 78 9.500 78L9.500 26C19 26 26 19 26 9.500Z", rim = () => pic("plt__f", "0 0 300 104", '<path d="' + RIM + '" transform="translate(.8 .9)" fill="none" stroke="#fbeecb" stroke-opacity=".7" stroke-width="1.100"/><path d="' + RIM + '" fill="none" stroke="#6b4a20" stroke-width="1.100"/>');
  const plate = (o, no) => { const n = el("span", "plt__n", o.name), p = h("span", "plt" + (no ? " is-no" : ""), no ? null : rim(), ...(no ? [] : [0, 1, 2, 3].map(() => el("i", "plt__s"))), n, o.line ? el("span", "plt__l", o.line) : null); n.style.setProperty("--em", em(o.name).toFixed(2)); return p; };

  /* ---------- it gets cut ---------- */
  const at = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), ease = k => 1 - Math.pow(1 - k, 3);
  const tool = () => { const k = K(); return pic("pltc__t", "0 0 96 96", k.lit("M6 90L30 62L37 69L10 93Z", "slate", 1.2) + k.lit(k.pos(k.box(-7, -9, 14, 12, 2), 37, 58, 42), "brass", 1.2) + k.lit("M40 46C46 36 56 22 68 15C80 9 91 18 87 30C82 43 65 53 54 60C48 62 38 54 40 46Z", "wood", 1.6)); };
  const cloth = () => { const k = K(); return pic("pltc__w", "0 0 112 150", k.lit("M16 10C42 15 72 5 98 12C95 44 103 76 97 112C96 124 99 134 97 142C70 149 44 139 16 145C18 120 11 92 17 62C19 44 14 26 16 10Z", "cream", 2) + k.P("M15 112C44 107 70 117 98 110L97 118C70 125 44 115 15 120ZM15 125C44 120 70 130 97 123L97 126C70 133 44 123 15 128Z", "#8c4336") + k.L("M44 13C39 44 50 74 43 106M73 9C79 42 66 78 75 108", "#bfb598", 2)); };
  function cut(box, o){
    const p = plate(o), dull = el("span", "pltc__d"), n = h("span", "pltc", p), end = () => { if (over) return; over = true; cancelAnimationFrame(raf); clearTimeout(late); [dull, T, W, ...chips].forEach(x => x && x.remove()); [N, L].forEach(x => { if (x) x.style.clipPath = ""; }); n.classList.remove("is-cut"); S.forEach(s => { s.style.opacity = s.style.transform = ""; }); if (o.done) o.done(); };
    const N = p.querySelector(".plt__n"), L = p.querySelector(".plt__l"), S = [...p.querySelectorAll(".plt__s")], chips = []; let over = false, raf = 0, late = 0, T = null, W = null; n.setAttribute("role", "img"); n.setAttribute("aria-label", "A brass plate: " + o.name + (o.line ? ", " + o.line : "")); box.replaceChildren(n);
    if (calm() || document.hidden){ css.then(end); return {skip:end}; }
    n.classList.add("is-cut"); p.append(dull); T = tool(); W = cloth(); n.append(T, W); n.addEventListener("click", e => { if (over) return; e.stopPropagation(); end(); }); W.style.visibility = T.style.visibility = "hidden"; [N, L].forEach(x => { if (x) x.style.clipPath = "inset(-10% 100% -20% 0)"; });
    let t0 = 0, B = null, chip = 0, away = 0; const where = x => { const b = x.getBoundingClientRect(), a = n.getBoundingClientRect(); return {x:b.left - a.left, y:b.top - a.top, w:b.width, h:b.height}; };
    /* a curl of brass jumps off the point and falls */
    const curl = (x, y, i) => { const c = pic("pltc__c", "0 0 14 14", '<path d="M1 11C2 3 11 1 12 6C12.500 10 6 10.500 6.500 7" fill="none" stroke="#f0d392" stroke-width="1.700" stroke-linecap="round"/>'); n.append(c); chips.push(c); const d = (i % 2 ? 1 : -.4) * (7 + i * 5 % 11); c.animate([{transform:`translate(${x}px,${y}px) rotate(0)`, opacity:1}, {transform:`translate(${x + d}px,${y - 9}px) rotate(120deg)`, opacity:1, offset:.25}, {transform:`translate(${x + d * 2.2}px,${y + 74}px) rotate(430deg)`, opacity:0}], {duration:640, easing:"ease-in", fill:"forwards"}); };
    const step = now => {
      if (over) return; if (!n.isConnected){ if (away++ > 120) return end(); raf = requestAnimationFrame(step); return; } if (!t0){ t0 = now; } if (!B) B = {n:where(N), l:L && where(L), p:where(p)}; const t = now - t0, a = at(t, 140, L ? 1080 : 1400), b = L ? at(t, 1120, 1480) : 0, c = at(t, 1540, 2040), on = a < 1 ? [B.n, a, N] : L && b < 1 ? [B.l, b, L] : null;
      N.style.clipPath = a < 1 ? `inset(-10% ${(100 - a * 100).toFixed(1)}% -20% 0)` : ""; if (L) L.style.clipPath = b < 1 ? `inset(-10% ${(100 - b * 100).toFixed(1)}% -20% 0)` : "";
      if (on && t > 60){ const [q, k] = on, x = q.x + q.w * k, y = q.y + q.h * (.56 + .24 * Math.sin(t / 27)); T.style.visibility = ""; T.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(Math.sin(t / 27) * 4).toFixed(1)}deg)`; if (k > 0 && k < 1 && t > chip){ chip = t + (on[2] === N ? 150 : 210); curl(x, y, chips.length); } } else if (T) { T.style.transform += ""; T.style.opacity = 1 - at(t, 1480, 1580); }
      if (c > 0){ const k = c < .5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2, x = B.p.x - 60 + (B.p.w + 200) * k; W.style.visibility = c < 1 ? "" : "hidden"; W.style.transform = `translate(${x.toFixed(1)}px,${(B.p.y + Math.sin(c * 9) * 7).toFixed(1)}px) rotate(${(-8 + 14 * k).toFixed(1)}deg)`; dull.style.clipPath = `inset(0 0 0 ${Math.max(0, Math.min(100, (x - B.p.x) / B.p.w * 100)).toFixed(1)}%)`; }
      S.forEach((s, i) => { const k = ease(at(t, 2060 + i * 50, 2340 + i * 50)); s.style.opacity = k > 0 ? 1 : 0; s.style.transform = `scale(${(1.9 - .9 * k).toFixed(2)}) rotate(${Math.round((k - 1) * 420)}deg)`; });
      if (t >= 2500){ snd("stamp", {vol:.5}); AR.buzz([14, 40, 14]); return end(); } raf = requestAnimationFrame(step);
    };
    css.then(() => { if (!over) raf = requestAnimationFrame(step); }); late = setTimeout(end, 4200); return {skip:end};      /* late: a phone that gives this page no pictures (it lies in another tab) has the end anyway */
  }

  /* ---------- the walls ---------- */
  const face = (p, o) => { if (!p.me) return plate(p); const b = el("button", "pltb"); b.type = "button"; b.setAttribute("aria-label", "Your plate, " + p.line + ". Send it"); b.append(plate(p)); b.addEventListener("click", () => show(p, o)); return b; }, li = (p, o) => h("li", "", face(p, o));
  const show = (p, o) => { snd("tap"); const e = el("div", "pltz"); AR.sheet("Your plate", e, AR.shareBtn("Send it to the chat", "btn btn--loud is-go btn--wide", {lead:"pic", text:p.text || "I won a night. " + p.line + ". It is on the wall now.", url:o && o.url ? o.url(p) : location.origin + "/tonight", pic:() => image({name:p.name, line:p.line, top:p.top || p.name + " won the night."})})); cut(e, {name:p.name, line:p.line}); };
  function wall(box, list, o){
    o = o || {}; const most = o.most || 6, L = list.slice(0, most), free = n => Math.ceil(L.length / n) * n + (L.length === 2 && n === 2 ? 2 : 0) /* the row that is begun gets free places up to its end: two in a row on a phone, four where there is room */, more = list.length - L.length; if (!L.length && !o.none) return box.replaceChildren();
    const b = h("ol", "pltw__b", ...L.map(p => li(p, o)), ...(L.length ? Array.from({length:Math.max(free(2), free(4)) - L.length}, (_, i) => { const n = el("li", "pltw__o" + [2, 4].map(c => L.length + i < free(c) ? " in-" + c : "").join("")); n.setAttribute("aria-hidden", "true"); return n; }) : [h("li", "", plate({name:o.none[0], line:o.none[1]}, true))]));
    box.replaceChildren(h("section", "pltw" + (L.length ? "" : " pltw--1"), h("div", "hd pltw__h", el("h2", "", o.title || "The plates"), o.count ? el("span", "pltw__c", o.count) : null), b, more > 0 ? el("p", "pltw__m", "And " + AR.plural(more, "older one") + ".") : null)); return box;
  }
  const one = (box, p, none, o) => box.replaceChildren(o && o.bare ? p ? face(p, o) : plate({name:none[0], line:none[1]}, true) : h("div", "pltw pltw--1", h("ol", "pltw__b", p ? li(p, o) : h("li", "", plate({name:none[0], line:none[1]}, true)))));

  /* ---------- who won what ---------- */
  const line = (q, hits) => date(q) + (HITS.test(hits || "") ? ", " + hits : "");
  function of(T, o){
    o = o || {}; const H = obj(T && T.h), won = obj(o.won), saw = arr(o.saw); return Object.keys(H).filter(isDay).sort().reverse().map(q => { const [z, a] = arr(H[q]), N = obj(T.n)[q], m = obj(T.m)[a]; return !a || z === a || !m || !m.n || N && !N.o && !saw.includes(q) ? null : {q, k:a, name:String(m.n).slice(0, 24), line:line(q, won[q]), me:a === o.me}; }).filter(Boolean);
  }
  const book = () => obj(AR.store.get("tonight")), open_ = t => { try { return JSON.parse(t); } catch (_) { return null; } };
  function mine(){
    const s = book(), as = obj(s.as), out = []; Object.keys(obj(s.t)).forEach(id => { const e = obj(s.t[id]), T = open_(e.t), me = as[id] || s.me; if (T && me) of(T, {won:e.won, saw:e.saw, me}).forEach(p => { if (p.me) out.push(Object.assign(p, {id})); }); });
    /* a table this phone has no more room for: the small book of /me still knows that night (me-brain.js) */
    const N = obj(obj(AR.store.get("me_book")).n), name = String(AR.store.get("ko_name") || "").trim(); Object.keys(N).forEach(k => { const [id, q] = k.split(" "); if (N[k] === 2 && isDay(q || "") && !out.some(p => p.id === id && p.q === q) && !obj(s.t)[id]) out.push({id, q, k:"", name:name || "You", line:line(q), me:true}); });
    return out.sort((a, b) => a.q < b.q ? 1 : a.q > b.q ? -1 : 0);
  }
  const note = (id, q, hits) => { const s = book(), e = obj(s.t)[id]; if (!e || !HITS.test(hits) || obj(e.won)[q] === hits) return; const w = Object.assign({}, obj(e.won), {[q]:hits}); Object.keys(w).sort().slice(0, -40).forEach(k => delete w[k]); e.won = w; AR.store.set("tonight", s); return true; };

  /* ---------- for the chat: dark wood, one lamp, the plate ---------- */
  async function image(o){
    const S = 1080, c = el("canvas"); c.width = c.height = S; const x = c.getContext("2d"); await Promise.all(["700 100px ExileHead", "600 40px ExileText"].map(f => document.fonts.load(f).catch(() => 0))); const rnd = AR.rng("plate");
    const g = x.createRadialGradient(330, 120, 40, 420, 380, 1050); g.addColorStop(0, "#6b4c33"); g.addColorStop(.5, "#412d1e"); g.addColorStop(1, "#22170f"); x.fillStyle = g; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 46; i++){ const y = i * 24 + rnd() * 16; x.strokeStyle = i % 9 === 4 ? "rgba(0,0,0,.34)" : i % 2 ? "rgba(0,0,0,.13)" : "rgba(255,236,200,.04)"; x.lineWidth = i % 9 === 4 ? 3 : 1.5; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(300, y + rnd() * 18 - 9, 700, y + rnd() * 18 - 9, S, y + rnd() * 8); x.stroke(); }
    const X = 100, Y = 372, W = 880, H = 305, rr = (a, b, w, h_, r) => { x.beginPath(); x.moveTo(a + r, b); x.lineTo(a + w - r, b); x.quadraticCurveTo(a + w, b, a + w, b + r); x.lineTo(a + w, b + h_ - r); x.quadraticCurveTo(a + w, b + h_, a + w - r, b + h_); x.lineTo(a + r, b + h_); x.quadraticCurveTo(a, b + h_, a, b + h_ - r); x.lineTo(a, b + r); x.quadraticCurveTo(a, b, a + r, b); x.closePath(); };
    x.save(); x.shadowColor = "rgba(5,8,4,.6)"; x.shadowBlur = 46; x.shadowOffsetX = 18; x.shadowOffsetY = 30; x.fillStyle = "#7a582b"; rr(X + 6, Y + 6, W, H, 14); x.fill(); x.restore(); x.fillStyle = "#f8e9bf"; rr(X - 3.5, Y - 3.5, W, H, 14); x.fill(); const b = x.createLinearGradient(X, Y, X + W, Y + H); b.addColorStop(0, "#e3c384"); b.addColorStop(.42, "#d0a860"); b.addColorStop(1, "#bd9250"); x.fillStyle = b; rr(X, Y, W, H, 14); x.fill();
    if (root.Path2D){ const p = new Path2D(RIM), k = W / 300; [[.8, .9, "rgba(251,238,203,.7)"], [0, 0, "#6b4a20"]].forEach(([u, v, s]) => { x.save(); x.translate(X + u * k, Y + v * k); x.scale(k, H / 104); x.strokeStyle = s; x.lineWidth = 1.100; x.stroke(p); x.restore(); }); }
    [[X + 42, Y + 42, .42], [X + W - 42, Y + 42, -.66], [X + 42, Y + H - 42, 1.24], [X + W - 42, Y + H - 42, .14]].forEach(([u, v, a]) => { const dot = (r, du, s) => { x.fillStyle = s; x.beginPath(); x.arc(u + du, v + du, r, 0, 7); x.fill(); }; dot(19, 2.5, "#6a4b24"); dot(19, -1.5, "#f8e9bf"); dot(18.5, 0, "#c39a54"); x.save(); x.translate(u, v); x.rotate(a); x.fillStyle = "#54391a"; x.fillRect(-2.8, -16, 5.600, 32); x.restore(); });
    const carve = (t, f, y, max, size, min) => { let s = size; for (; s > min; s -= 3){ x.font = f.replace("$", s + "px"); if (x.measureText(t).width <= max) break; } x.textAlign = "center"; x.fillStyle = "rgba(255,243,210,.75)"; x.fillText(t, S / 2 + 2.6, y + 3); x.fillStyle = "#4b3316"; x.fillText(t, S / 2, y); }; const low = !!o.line; carve(o.name, "700 $ ExileHead", Y + (low ? 160 : 198), 690, 142, 40); if (low) carve(o.line, "600 $ ExileText", Y + 244, 690, 45, 24);
    x.textAlign = "center"; x.fillStyle = "#f3ecda"; if (o.top){ let s = 76; for (; s > 36; s -= 3){ x.font = "700 " + s + "px ExileHead"; if (x.measureText(o.top).width < 920) break; } x.fillText(o.top, S / 2, 250); } if (o.foot){ x.fillStyle = "#d8cdb6"; let s = 42; for (; s > 24; s -= 2){ x.font = "600 " + s + "px ExileText"; if (x.measureText(o.foot).width < 920) break; } x.fillText(o.foot, S / 2, 812); }
    x.textAlign = "left"; x.fillStyle = "#d5cfc1"; x.font = "600 36px ExileText"; x.fillText("joinexile.com", 60, S - 54); x.textAlign = "right"; x.fillStyle = "#fbf6eb"; x.font = "700 62px ExileHead"; x.fillText("Exile.", S - 60, S - 48); return c;
  }
  root.PLATE = {cut, wall, one, show, image, of, mine, note, line, css};
})(window);
