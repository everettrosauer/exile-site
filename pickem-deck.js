/* Beat the books, one game at a time (/pickem). A button over the list opens every game without a pick as a stack of cards: throw one left and the team on the left wins, throw it right and the other one does. The guy of the books has a word about each pick, and the list behind it fills up.
   This file only taps the halves of the cards in the list. Saving, points and his words are the work of pickem.js, so without this file the page is what it always was. */
(function(){
  "use strict";
  const side = document.getElementById("pk-side"), D = document;
  if (!window.AR || !window.EX || !side || typeof HTMLDialogElement !== "function") return;
  const {h, btn, ico} = AR, {el} = EX, $ = k => D.getElementById(k), snd = (k, o) => { try { AR.snd(k, o); } catch (_) {} }, wait = ms => AR.CALM.matches ? 0 : ms;
  const todo = () => [...D.querySelectorAll("#pk-games .mx.is-open:not(.is-a):not(.is-h)")].filter(c => c.id), nick = (c, s) => c.querySelector(".mx__half--" + s + " .mx__nick").textContent;
  const words = () => [$("pk-say"), ...D.querySelectorAll(".pk-pop")].map(n => n ? n.textContent : "");      /* he talks in one of these */
  let on = false;

  function open(){
    const q = todo().map(c => c.id), all = q.length, past = [], made = new Map(); if (on || !all) return; on = true;
    let d = null, lock = 0; const busy = () => performance.now() < lock;      /* two taps on one button are one pick */
    const box = D.createElement("dialog"), n = el("p", "pkd__n"), pips = h("div", "pkd__p", ...q.map(() => el("i"))), man = h("div", "pkd__m"), say = el("p", "pkd__say"), stage = h("div", "pkd__s"), foot = h("div", "pkd__f"), x = btn("", "iconbtn pkd__x", () => box.close()), back = btn("Back", "linkbtn pkd__u", () => undo());
    x.append(ico("x")); x.setAttribute("aria-label", "Back to the list"); say.setAttribute("role", "status"); pips.setAttribute("aria-hidden", "true"); man.setAttribute("aria-hidden", "true"); box.className = "pkd"; box.setAttribute("aria-label", "Pick one by one");
    const face = () => { const b = $("pk-boss"); man.replaceChildren(...(b ? [...b.childNodes].map(k => k.cloneNode(true)) : [])); }, tell = t => { if (!t) return; say.textContent = t; [say, man].forEach(k => { k.classList.remove("is-new"); void k.offsetWidth; k.classList.add("is-new"); }); };
    const two = ["a", "h"].map(s => { const b = btn("", "pkd__b pkd__b--" + s, () => toss(s)), t = el("b"); b.append(ico("next"), t); b.t = t; return b; }), later = btn("Not sure. Later", "linkbtn pkd__l", () => { if (q.length < 2 || busy()) return; const w = made.get(q[0]); q.push(q.shift()); snd("flip"); w.style.transform = ""; delete w.dataset.at; w.remove(); deal(); });
    const make = id => { let w = made.get(id); if (w) return w; const c = $(id).cloneNode(true); w = h("div", "pkd__c", c, el("b", "pkd__st")); c.removeAttribute("id"); c.classList.remove("go-a", "go-h"); c.inert = true; w.c = c; w.st = w.lastChild; made.set(id, w); return w; };
    const pose = (w, s) => { w.c.classList.toggle("is-a", s === "a"); w.c.classList.toggle("is-h", s === "h"); w.st.textContent = s ? nick(w.c, s) : ""; w.st.className = "pkd__st" + (s ? " is-" + s : ""); };
    function deal(){
      while (q.length && !(($(q[0]) || x).classList.contains("is-open"))) q.shift();      /* it kicked off while you were thinking */
      if (!q.length) return end();
      q.slice(0, 3).forEach((id, i) => { const w = make(id); if (!w.isConnected) stage.prepend(w); w.style.transform = ""; w.dataset.at = i; }); const c = made.get(q[0]).c; n.textContent = Math.min(all, past.length + 1) + " of " + all; back.hidden = !past.length; later.hidden = q.length < 2;
      two.forEach((b, i) => { const s = i ? "h" : "a"; b.t.textContent = nick(c, s); b.classList.toggle("is-long", nick(c, s).length > 9); b.setAttribute("aria-label", nick(c, s) + " win"); }); row();
    }
    function toss(s, v){
      if (busy() || !q.length) return; const id = q[0], w = made.get(id), o = $(id); if (!o || !o.classList.contains("is-open")){ w.remove(); return deal(); }
      const was = words(); if (!o.classList.contains("is-" + s)) o.querySelector(".mx__half--" + s).click(); const t = words().find(k => k && !was.includes(k)), to = s === "a" ? -1 : 1, pip = pips.children[past.length]; q.shift(); past.push({id, s}); if (pip) pip.className = "is-on";
      pose(w, s); delete w.dataset.at; w.classList.add("is-off"); w.style.transform = `translate(${to * (innerWidth * .5 + 330)}px, ${v ? v.dy * 1.6 : -30}px) rotate(${to * 24}deg)`; snd("flip"); setTimeout(() => snd("stamp", {vol:.7}), wait(110)); AR.buzz(14); setTimeout(() => { if (w.classList.contains("is-off")) w.remove(); }, wait(460)); lock = performance.now() + wait(170); face(); tell(t); deal();
    }
    function undo(){
      if (busy()) return; const p = past.pop(); if (!p) return; const w = made.get(p.id), pip = pips.children[past.length], fly = w.style.transform; if (pip) pip.className = ""; q.unshift(p.id); if (q[3] && made.get(q[3])) made.get(q[3]).remove();
      if (stage.querySelector(".pkd__e")){ stage.replaceChildren(); foot.replaceChildren(...two, later); } w.classList.remove("is-off"); w.style.transition = "none"; stage.append(w); w.style.transform = fly; void w.offsetWidth; w.style.transition = ""; pose(w, ""); snd("flip", {pitch:.8}); deal();
    }
    /* everybody you took, side by side */
    const wall = () => h("div", "pkd__w" + (past.length > 10 ? " is-many" : ""), ...past.map((p, i) => { const a = made.get(p.id).c.querySelector(".hm--" + p.s + " .art"), k = h("span", null, a ? a.cloneNode(true) : null); k.style.setProperty("--i", i); return k; }));
    function end(){
      n.textContent = "Done"; back.hidden = !past.length; row(); const list = btn("See my list", "btn btn--wide btn--ghost", () => box.close()), dare = D.querySelector("#pk-side .btn--loud"), s = $("pk-side").querySelector(".btn--loud") ? AR.btnIco("send", "Dare a friend", "btn btn--wide is-go", () => { box.close(); dare.click(); }) : null;
      setTimeout(() => { if (!box.open || q.length) return; stage.replaceChildren(h("div", "pkd__e", el("h2", null, past.length === 1 ? "That is your pick" : "All " + past.length + " picked"), wall(), el("p", null, "Now put your star on one game. It counts 3."))); foot.replaceChildren(...[s, list].filter(Boolean)); (s || list).focus({preventScroll:true}); snd("coin"); }, wait(380));
      const was = words(); setTimeout(() => { if (box.open && !q.length){ tell(words().find(k => k && !was.includes(k))); face(); } }, 1050);
    }
    /* a laptop has room for the whole list: who plays, whose turn it is and who you took. Only for the eyes, the words above say the same */
    const rows = new Map(q.map(id => { const c = $(id), r = h("li", "", el("b", null, nick(c, "a")), el("i", null, "at"), el("b", null, nick(c, "h"))); return [id, r]; })), all_ = h("ol", "pkd__all" + (all > 13 ? " is-long" : ""), ...rows.values()); all_.setAttribute("aria-hidden", "true");
    const row = () => rows.forEach((r, id) => { const p = past.find(y => y.id === id); r.className = p ? "is-" + p.s : q[0] === id ? "is-now" : ""; });
    /* the finger: past a third of the way, or fast, and it flies */
    const lean = (dx, dy) => { d.dx = dx; d.dy = dy; d.w.style.transform = `translate(${dx}px, ${dy * .4}px) rotate(${(dx / 24).toFixed(2)}deg)`; const s = Math.abs(dx) < 26 ? "" : dx < 0 ? "a" : "h"; if (s !== d.s){ d.s = s; pose(d.w, s); if (s) snd("tick", {vol:.5}); } d.w.st.style.opacity = Math.min(1, Math.abs(dx) / 90); };
    const drop = e => { if (!d || e.pointerId !== d.id) return; const k = d, w = k.w, far = Math.abs(k.dx), tap = far < 8 && Math.abs(k.dy) < 8, r = w.getBoundingClientRect(); w.classList.remove("is-held"); w.st.style.opacity = ""; d = null; if (e.type === "pointerup" && tap) return toss(e.clientX < r.left + r.width / 2 ? "a" : "h"); if (e.type === "pointerup" && (far > 84 || far > 26 && Math.abs(k.v) > .5 && k.v * k.dx > 0)) return toss(k.dx < 0 ? "a" : "h", k); pose(w, ""); w.style.transform = ""; };
    stage.addEventListener("pointerdown", e => { const w = q.length && made.get(q[0]); if (d || busy() || e.button || !w || !w.contains(e.target)) return; d = {id:e.pointerId, x:e.clientX, y:e.clientY, at:e.timeStamp, lx:e.clientX, v:0, dx:0, dy:0, s:"", w}; w.classList.add("is-held"); try { w.setPointerCapture(e.pointerId); } catch (_) {} });
    stage.addEventListener("pointermove", e => { if (!d || e.pointerId !== d.id) return; const dt = Math.max(1, e.timeStamp - d.at); d.v = d.v * .5 + (e.clientX - d.lx) / dt * .5; d.at = e.timeStamp; d.lx = e.clientX; lean(e.clientX - d.x, e.clientY - d.y); }); stage.addEventListener("pointerup", drop); stage.addEventListener("pointercancel", drop);
    box.addEventListener("keydown", e => { if (e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === "ArrowLeft" || e.key === "ArrowRight"){ e.preventDefault(); toss(e.key === "ArrowLeft" ? "a" : "h"); } });
    box.addEventListener("close", () => { on = false; box.remove(); D.documentElement.classList.remove("pkd-on"); const go = side.querySelector(".pkd-go") || side.querySelector(".btn"); if (go) go.focus({preventScroll:true}); });
    foot.append(...two, later); box.append(h("div", "pkd__in", h("div", "pkd__h", x, n, back), pips, h("div", "pkd__t", man, say), stage, foot, all_)); (D.querySelector("main") || D.body).append(box); D.documentElement.classList.add("pkd-on"); face(); say.textContent = "Left or right. I take the favorite. Always."; box.showModal(); deal(); two[0].focus({preventScroll:true}); snd("flip");
  }

  /* the button lives in the scoreboard, over "Surprise me", as long as two games or more wait for a pick. The page fills that box anew when something changes, so this looks after it */
  const put = () => { const t = side.querySelector(".pk-tools"), two = t && t.querySelector(".pk-tools__two"), had = t && t.querySelector(".pkd-go"), k = todo().length; if (!two || k < 2){ if (had) had.remove(); return; } const say = "Throw " + k + " games left or right"; if (had){ const s = had.querySelector("small"); if (s.textContent !== say) s.textContent = say; return; } const b = btn("", "btn btn--wide is-go pkd-go", open); b.append(ico("swap"), h("span", null, "One by one", el("small", null, say))); t.insertBefore(b, two); const s = t.closest(".pk-sb"); try { if (s) localStorage.setItem("exile_pk_h", String(Math.round(s.offsetHeight))); } catch (_) {} };      /* the page keeps the height of the box for the next visit, it measured before the button came */
  const look = new MutationObserver(put); look.observe(side, {childList:true, subtree:true}); const list = $("pk-games"); if (list) look.observe(list, {childList:true, subtree:true, attributes:true, attributeFilter:["class"]}); put();
})();
