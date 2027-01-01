/* What the two pages with a sheet to print share (/print-bracket and /print-squares): a small set of pens to draw a sheet as one svg, the paper on the page,
   the same sheet for the printer, and a closer look. One drawing for all three, so what you see is what comes out.
     PS.pad(w, h, label)     {svg, rect, line, path, text, field, helmet, icon, code}. 100 units are one inch on paper
     PS.show(svg)            puts it on the paper (#ps-paper) and, as a copy, into the part that only the printer sees (#ps-print)
     PS.wide(text, font)     how wide a text is at size 1
     PS.own = true           this sheet has something on it that the ready made PDF has not
   Dark green for what is big (title, bars, strong frames: PS.G), pure black for what is thin or small, so that a black and white printer draws it clean. White paper, no filters. Nothing on these pages is ever sent anywhere. */
(function(){
  "use strict";
  const {$, el} = EX, {h, btn, ico} = AR, NS = "http://www.w3.org/2000/svg", DISP = "ExileHead,Georgia,'Times New Roman',serif", NUM = DISP, UI = "ExileText,Arial,sans-serif", G = "#12382A";
  const node = (k, a, t) => { const n = document.createElementNS(NS, k); Object.entries(a || {}).forEach(([q, v]) => { if (v !== undefined && v !== null) n.setAttribute(q, v); }); if (t !== undefined) n.textContent = t; return n; };
  const pen = el("canvas").getContext("2d"), wide = (t, font) => { pen.font = font.replace("$", "100px"); return pen.measureText(t).width / 100; };
  const F = {disp:"700 $ ExileHead", num:"700 $ ExileHead", ui:"500 $ ExileText"}, FACE = {disp:{"font-family":DISP, "font-weight":700, "letter-spacing":"-.012em", fill:G}, num:{"font-family":NUM, "font-weight":700}, ui:{"font-family":UI, "font-weight":500}};
  /* our own helmet as a line drawing, to color in. The same outline as the ones in art.js */
  const SHELL = "M40 126C25 114 14 92 15 68 17 31 53 5 103 5 146 5 177 27 185 58 186.500 64 183.500 67.500 178 67.500L146 68C134 68.500 128.500 74 129.500 84L133 113C135 128 127 137 112 138 86 140 56 138 40 126Z", BARS = "M133 92C158 94 184 94 206 91M134 109C158 113 182 114 203 110M131 125C148 133 168 136 187 133M181 57C196 66 206 80 206 93 206 111 198 126 187 133M168 94C171 108 170 122 164 134", TOP = "M49 134C34 116 26.500 98 27 76 29 40 59 16 104 16 144 16 172 34 182.500 62";

  function pad(w, hh, label){
    const svg = node("svg", {viewBox:"0 0 " + w + " " + hh, role:"img", "aria-label":label, class:"ps-svg"}), put = (k, a, t) => { const n = node(k, a, t); svg.append(n); return n; };
    const P = {svg, w, h:hh, put,
      rect:(x, y, W, H, o) => put("rect", Object.assign({x, y, width:W, height:H, fill:"#ffffff", stroke:"#000000", "stroke-width":1.2}, o)),
      line:(x1, y1, x2, y2, o) => put("path", Object.assign({d:"M" + x1 + " " + y1 + "L" + x2 + " " + y2, stroke:"#000000", "stroke-width":1.2, fill:"none"}, o)),
      path:(d, o) => put("path", Object.assign({d, fill:"none", stroke:"#000000", "stroke-width":1.4, "stroke-linejoin":"round"}, o)),
      /* the end of a head: a strong green line and a thin black one under it, like on the card of a club */
      rule:y => { put("rect", {x:0, y:y - 2, width:w, height:3, fill:G}); put("rect", {x:0, y:y + 3.4, width:w, height:.8, fill:"#000000"}); },
      text:(x, y, t, size, face, o) => put("text", Object.assign({x, y, "font-size":size, fill:"#000000"}, FACE[face || "ui"], o), t),
      /* a word that has to fit: as big as max, never wider than W */
      fit:(x, y, t, max, W, face, o) => P.text(x, y, t, Math.min(max, W / Math.max(.1, wide(t, F[face]))).toFixed(1), face, o),
      helmet:(x, y, W, flip) => { const k = W / 214, g = put("g", {transform:"translate(" + (flip ? x + W : x) + " " + y + ") scale(" + (flip ? -k : k) + " " + k + ")", fill:"none", stroke:"#000000", "stroke-linecap":"round", "stroke-linejoin":"round"}); g.append(node("path", {d:BARS, "stroke-width":5}), node("path", {d:SHELL, "stroke-width":5, fill:"#ffffff"}), node("path", {d:TOP, "stroke-width":2}), node("circle", {cx:96, cy:112, r:7, "stroke-width":3.4})); return g; },
      icon:(k, x, y, W, sw) => { const g = put("g", {transform:"translate(" + x + " " + y + ") scale(" + W / 24 + ")", fill:"none", stroke:"#000000", "stroke-width":sw || 1.3, "stroke-linecap":"round", "stroke-linejoin":"round"}); g.innerHTML = AR.INK[k]; return g; },
      code:(x, y, W, url) => { const q = QR.make(url), k = W / q.size; let d = ""; for (let r = 0; r < q.size; r++) for (let c = 0; c < q.size; c++) if (q.at(r, c)){ let e = c + 1; while (e < q.size && q.at(r, e)) e++; d += "M" + c + " " + r + "h" + (e - c) + "v1h-" + (e - c) + "z"; c = e; } return put("path", {d, fill:"#000000", transform:"translate(" + x + " " + y + ") scale(" + k.toFixed(4) + ")", "shape-rendering":"crispEdges"}); }};
    return P;
  }

  let now = null;
  function show(svg){ now = svg; $("ps-paper").replaceChildren(svg, h("i", "ps-look", ico("search"))); const c = svg.cloneNode(true); c.removeAttribute("role"); c.removeAttribute("aria-label"); $("ps-print").replaceChildren(c); }
  /* the closer look: the sheet as big as on paper, to push around with a finger */
  function look(){
    if (!now) return; const d = el("dialog", "ps-zoom"), c = now.cloneNode(true), x = btn("", "ps-zoom__x", () => d.close()), box = h("div", "ps-zoom__in", c); x.append(ico("x")); x.setAttribute("aria-label", "Close"); d.setAttribute("aria-label", "The sheet up close"); box.tabIndex = 0; d.append(box, x); document.body.append(d);
    d.addEventListener("close", () => { d.remove(); $("ps-paper").focus({preventScroll:true}); }); d.addEventListener("click", e => { if (e.target === d) d.close(); }); d.showModal(); box.scrollLeft = 0; try { AR.snd("open"); } catch (_) {}
  }
  const fonts = () => Promise.race([Promise.all(Object.values(F).map(f => document.fonts.load(f.replace("$", "40px")))), new Promise(ok => setTimeout(ok, 1600))]).catch(() => {});
  /* The Google app, Instagram and friends open pages in a small browser of their own that can not print: there the button opens the ready made PDF, from which a phone can print.
     A sheet with your own names is not in that file (PS.own), so then we say where it works. */
  const APP = /GSA\/|FBA[NV]|FB_IAB|Instagram|TikTok|musical_ly|Bytedance|Snapchat|Line\/|Twitter|; wv\)/i.test(navigator.userAgent || "");
  function go(){ try { AR.snd("tap"); } catch (_) {} if (!APP && typeof window.print === "function") return window.print(); if (PS.own) return AR.toast("This app can't print. Open the page in Safari or Chrome.", true); location.href = $("ps-pdf").href; }
  /* two helmets run into each other: the loud way to the live one */
  function crash(a, b){ const box = $("ps-crash"); if (box) box.replaceChildren(h("i", "ps-cr ps-cr--a", ART.mark(a, "nfl")), h("i", "ps-cr ps-cr--b", ART.mark(b, "nfl", true))); }
  /* on a phone the fat button rides over the paper until its own place comes up: only then it needs the night behind it */
  const ride = $("ps-ride"), low = Math.max(0, (parseFloat(getComputedStyle(ride).bottom) || 0) - 14);
  if (window.IntersectionObserver) new IntersectionObserver(([e]) => ride.classList.toggle("is-on", !e.isIntersecting && e.boundingClientRect.top > 0), {rootMargin:"0px 0px -" + Math.round(low) + "px 0px"}).observe($("ps-do"));
  $("ps-paper").addEventListener("click", look); $("ps-go").addEventListener("click", go);
  const PS = window.PS = {own:false, G, pad, node, show, look, wide:(t, f) => wide(t, F[f]), fonts, crash, print:go};
})();
