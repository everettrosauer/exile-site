/* The deck: the board one man at a time. A big card with him on it, Over to the left, Under to the right, a tap or a push with the thumb does it and the next one jumps up. Three and done.
     DECK.make(o)      the node for #k-board. o: {lines, need, mine() -> [{l, s}], pick(line, side, card), drop(line), all(), dice(), lock(), own, nudge}      pick and drop change the three, the page calls sync() after it. own: no slip bar on the page, the three seats and the loud button are in here
                       a page with its own slip (/slips, 2 to 6 picks) says more: key(line) its own name for a line, taken() -> Set of what may not come up again, sorted: the lines come in the right order already, end(why) -> the last card instead of the hand, why is "full" or "dry" (no more lines)
                       the front page (own) says more, too: word, what the loud button says, and hand(box), called when the three stand in the hand
     node.sync(id)     the three changed: the pile follows. id: this line was given back, it lies on top again
     node.hey()        the loud button was tapped too early: the card waves
     DECK.fame(line)   how much of a star line it is. Stars come first
   For somebody on a phone who has never locked a three, and for whoever likes it better. It draws at most three cards, the drawn man himself (figure.js) comes a moment later. */
(function(){
  "use strict";
  const {h, btn, ico} = AR, {el} = EX, D = window.DECK = {}, calm = () => AR.CALM.matches, FAR = 84;
  const STAR = {points:25, rebounds:10.5, assists:7.5, threes:3.6, "pts + reb + ast":42, "pass yards":255, "rush yards":78, "rec yards":72, catches:6, receptions:6, "pass TDs":1.9, "rush + rec yards":95, "kick points":8.5};
  D.fame = l => l.kind === "prop" ? l.line / (STAR[AR.stat(l.what)] || l.line * 1.5) : l.kind === "total" ? .5 : .62;
  /* what Penny thinks of a hand. The same three get the same line, so it can be told to a friend */
  const SAY = {over:["Three overs. You believe in people.", "Three overs. Big night or long night.", "All gas, no brakes. Three overs."], under:["Three unders. Who hurt you?", "Three unders. You came to watch people fail.", "Three unders. Grumpy. I like it."], up:["Two up, one down. Sounds like a plan.", "Two overs and an escape plan.", "Mostly brave. One doubt."], down:["Two unders, one dreamer.", "Careful, with one wild one.", "Two brakes, one gas pedal."], any:["I would change one. I won't say which.", "Bold. Or random. Hard to tell.", "Looks good from here. I'm a coin."]};
  D.word = L => { const T = L.filter(x => x.l.kind === "prop" && x.l.card && x.l.card.t).map(x => x.l), two = T.find((l, i) => T.some((m, j) => j < i && m.card.t === l.card.t)); if (two){ const t = ART.team(two.card.t, AR.view(two).g); if (t && t.nick) return T.filter(l => l.card.t === two.card.t).length > 2 ? "Three " + t.nick + ". One bad night and you're gone." : "Two " + t.nick + "? Somebody is a fan."; } const n = L.filter(x => x.l.kind !== "spread"), a = n.filter(x => x.s === "a").length, k = n.length < 3 ? "any" : ["under", "down", "up", "over"][a]; return SAY[k][[...L.map(x => x.l.id + x.s).join("")].reduce((s, c) => s + c.charCodeAt(0), 0) % 3]; };
  let figs = null; const men = () => window.FIG ? Promise.resolve() : figs || (figs = new Promise((ok, no) => { const s = el("script"); s.src = "/figure.js"; s.onload = ok; s.onerror = no; document.head.append(s); }));

  /* ---------- one card ---------- */
  function face(l, id){
    const v = AR.view(l), spr = l.kind === "spread", vs = l.kind === "total" ? "" : spr ? (v.mine === v.t[1] ? "vs " + v.t[0] : "@ " + v.t[1]) : v.vs, unit = spr ? (/\d/.test(v.num) ? "points" : "") : v.stat, last = (l.card && l.card.last) || [], ups = last.filter(x => x.v > l.line).length, c = h("article", "dkc" + (l.kind === "prop" ? "" : l.kind === "total" ? " is-two" : " is-team")), go = Math.floor(+l.line) + 1; c.dataset.l = id; { const w = String(v.num).length; c.style.setProperty("--nw", w > 4 ? 27 : w > 3 ? 33 : 40); c.style.setProperty("--nt", w > 4 ? 46 : w > 3 ? 54 : 62); }      /* how much room the number needs, small and tall */ AR.dye(c, v.mine || v.t[0], v.g, l.kind === "total" ? v.t[1] : undefined);
    const rule = l.kind === "total" ? go + " or more is over." : spr ? (/\d/.test(v.num) ? "By " + (parseInt(v.num, 10) - 1) + "? That's a no." : "Any win counts.") : "", more = btn("", "dkc__i", () => D.peek(l)); more.append(ico("info")); more.setAttribute("aria-label", "More about " + l.who);
    const bg = el("span", "dkc__bg"); bg.dataset.t = l.kind === "total" ? "" : v.mine; c.append(bg, h("span", "dkc__man", AR.pic(l)),
      h("span", "dkc__t", h("span", "dkc__at", vs ? el("span", "dkc__vs", vs) : null, el("span", null, v.at)), el("span", "dkc__f", v.first), AR.big("dkc__l", v.last), h("span", "dkc__n", v.pre ? el("small", null, v.pre) : null, el("b", null, v.num), unit ? el("small", null, unit) : null), last.length ? h("span", "dkc__s", AR.spark(last, l.line), el("span", null, ups + " of " + last.length + " over")) : rule ? el("span", "dkc__r", rule) : null),
      h("span", "dkc__st dkc__st--a", AR.word(l, "a"), AR.mark(l, "a")), h("span", "dkc__st dkc__st--b", AR.word(l, "b"), AR.mark(l, "b")), more); return c;
  }
  /* the shirt becomes the man. He is as tall as the card and his head looks over its edge */
  const man = (c, l) => { if (c.dataset.man || l.kind !== "prop" || !l.card || !l.card.t) return; c.dataset.man = 1; men().then(() => { if (!c.isConnected) return; const v = AR.view(l), s = FIG.svg({id:l.pid, t:l.card.t, num:l.card.n, pos:l.card.pos, name:l.who}, {lg:v.g, key:"dk" + String(c.dataset.l).replace(/\W/g, "_")}), p = c.querySelector(".pic"); s.setAttribute("preserveAspectRatio", "xMidYMax meet"); p.replaceChildren(s); c.classList.add("has-man"); }).catch(() => {}); };

  D.make = o => {
    const K = o.key || (l => l.id), lines = o.lines.filter(l => !AR.shut_(l)), by = new Map(o.lines.map(l => [K(l), l])), pile = el("div", "dk__pile"), say = el("p", "sr"), go = el("div", "dk__go"), foot = el("div", "dk__foot"), seats = el("div", "kslots dk__slots"), n = h("div", "dk" + (o.own ? " is-own" : ""), pile, go, foot, say); n.own = !!o.own; say.setAttribute("role", "status"); n.setAttribute("role", "group"); n.setAttribute("aria-label", "One at a time");
    const taken = () => o.taken ? o.taken() : new Set(o.mine().map(p => p.l)), full = () => o.mine().length >= o.need; let Q = (o.sorted ? lines : lines.slice().sort((a, b) => D.fame(b) - D.fame(a))).map(K).filter(id => !taken().has(id)), quiet = false, seen = 1, hand = false; const total = lines.length;
    const top = () => pile.querySelector(".dkc:not(.is-2):not(.is-3):not(.is-gone)"), line = () => by.get(Q[0]);
    const keys = ["a", "b"].map(s => { const k = btn("", "kb kb--xl dk__b", () => choose(s, true)); k.dataset.s = s; return k; }), skip = btn("", "dk__skip", () => pass()); skip.append(ico("next"), el("small", null, "Skip")); go.append(keys[0], skip, keys[1]);
    const dice = btn("", "dk__f", () => o.dice()), all = btn("", "dk__f", () => o.all()), at = el("span", "dk__at"); dice.append(ico("dice"), "Random"); all.append(ico("games"), "All " + o.lines.length); foot.append(dice, o.own ? seats : at, all);
    /* the three seats of the slip, when the page has no bar for them */
    const sit = fresh => { if (!o.own) return; const M = o.mine(); seats.replaceChildren(...Array.from({length:o.need}, (_, i) => { const p = M[i], l = p && by.get(p.l); if (!l) return h("span", "kslot", el("b", null, String(i + 1))); const v = AR.view(l), b = btn("", "kslot is-on" + (fresh === l.id ? " is-in" : ""), () => { if (!AR.shut_(l)) o.drop(l); }); AR.dye(b, v.mine || v.t[0], v.g); b.append(l.kind === "prop" && v.mine ? ART.jersey(v.mine, v.no, v.g) : ART.mark(v.mine || v.t[0], v.g), h("span", "kslot__s", AR.mark(l, p.s))); AR.spoken(b, AR.say(l, p.s) + ". Take it off"); return b; })); };

    /* ---------- the pile: the first three of Q. A card that is there stays the same node and only moves up ---------- */
    function deal(first){
      const want = Q.slice(0, 3), old = new Map([...pile.querySelectorAll(".dkc:not(.is-gone)")].map(c => [+c.dataset.l || c.dataset.l, c])); hand = false; n.classList.remove("is-hand", "is-end"); pile.querySelectorAll(".dk__hand").forEach(x => x.remove());
      old.forEach((c, id) => { if (!want.some(w => String(w) === String(id))) c.remove(); });
      want.forEach((id, i) => { let c = old.get(+id || id); if (!c){ c = face(by.get(id), id); c.classList.add("is-new"); requestAnimationFrame(() => requestAnimationFrame(() => c.classList.remove("is-new"))); grab(c); pile.append(c); } c.classList.toggle("is-2", i === 1); c.classList.toggle("is-3", i === 2); c.style.zIndex = 5 - i; c.toggleAttribute("inert", i > 0); if (i) c.setAttribute("aria-hidden", "true"); else c.removeAttribute("aria-hidden"); ["--dx", "--dr", "--dk"].forEach(k => c.style.removeProperty(k)); c.classList.remove("is-drag", "to-a", "to-b"); });
      const l = line(); if (!l){ if (o.end) rest("dry"); return; } keys.forEach(k => { const s = k.dataset.s; k.replaceChildren(AR.word(l, s), AR.mark(l, s)); k.setAttribute("aria-label", l.label + ". " + l[s]); k.setAttribute("aria-pressed", "false"); }); at.textContent = seen + " of " + total; if (!first) say.textContent = (l.kind === "prop" ? l.who + ", " + l.line + " " + l.what : l.label) + ". " + seen + " of " + total;
      const later = window.requestIdleCallback ? f => requestIdleCallback(f, {timeout:900}) : f => setTimeout(f, 250); later(() => want.forEach(id => { const c = pile.querySelector('.dkc[data-l="' + id + '"]'); if (c) man(c, by.get(id)); }));
    }
    const lock_ = () => { const b = btn(o.word || "Lock it in", "btn btn--wide btn--loud is-go dk__lock", () => o.lock()); b.id = "k-lock"; return b; };
    /* a page with its own slip: no hand, the page says what lies there when nobody is left to pick */
    const rest = why => { hand = true; n.classList.add("is-hand", "is-end"); pile.querySelectorAll(".dkc:not(.is-gone),.dk__hand").forEach(x => x.remove()); pile.append(h("div", "dk__hand", o.end(why))); at.textContent = ""; };
    /* ---------- that's your three ---------- */
    function fan(){
      if (o.end) return rest("full");
      hand = true; n.classList.add("is-hand"); pile.querySelectorAll(".dkc:not(.is-gone)").forEach(c => c.remove()); pile.querySelectorAll(".dk__hand").forEach(x => x.remove());
      const L = o.mine().map(p => ({l:by.get(p.l), s:p.s})).filter(x => x.l), box = h("div", "dk__hand", h("div", "dk__fan", ...L.map(({l, s}, i) => { const v = AR.view(l), b = btn("", "dkm", () => { if (AR.shut_(l)) return; AR.snd("flip"); o.drop(l); }); b.style.setProperty("--i", i); b.style.setProperty("--n", i - (L.length - 1) / 2); AR.dye(b, v.mine || v.t[0], v.g); b.append(AR.pic(l), h("span", "dkm__s", AR.word(l, s), AR.mark(l, s)), h("span", "dkm__t", el("b", null, l.kind === "prop" ? v.last : v.last), h("small", null, (v.pre ? v.pre + " " : "") + v.num, el("span", "dkm__u", " " + (l.kind === "spread" ? (/\d/.test(v.num) ? "points" : "") : v.stat))))); AR.spoken(b, AR.say(l, s) + ". Swap it"); return b; })), h("p", "dk__p" + (window.STK && STK.penny ? " is-penny" : ""), window.STK && STK.penny ? STK.penny("happy", true) : null, h("span", null, el("b", null, L.length === 3 ? D.word(L) : "That's your " + L.length + "."), el("small", null, "Tap one to swap it."))), o.own ? lock_() : null); pile.append(box); sit(); at.textContent = ""; say.textContent = "That's your " + L.length + "."; if (o.hand) o.hand(box);
    }
    /* ---------- a choice: the stamp slams down, the card leaves to its side, the shirt flies onto the slip ---------- */
    function choose(s, stamp){
      const l = line(), c = top(); if (!l || !c || full() || quiet) return; quiet = true; const flat = calm(); c.classList.add("to-" + s); if (stamp) c.classList.add("is-stamp");
      const off = () => { quiet = true; Q.shift(); seen = Math.min(total, seen + 1); o.pick(l, s, c); quiet = false; if (o.taken){ const T = taken(); Q = Q.filter(id => !T.has(id)); } if (!flat) c.querySelector(".pic").style.visibility = "hidden"; const x = parseFloat(c.style.getPropertyValue("--dx")) || 0, r = parseFloat(c.style.getPropertyValue("--dr")) || 0, k = s === "a" ? -1 : 1; c.classList.add("is-gone"); c.setAttribute("inert", ""); if (flat || !c.animate) c.remove(); else c.animate([{transform:`translateX(${x}px) rotate(${r}deg)`, opacity:1}, {transform:`translate(${k * (innerWidth * .5 + c.offsetWidth * .6)}px,${stamp ? 26 : 10}px) rotate(${k * 24}deg)`, opacity:1}], {duration:stamp ? 300 : 240, easing:"cubic-bezier(.4,0,.9,.7)", fill:"forwards"}).finished.then(() => c.remove(), () => c.remove()); AR.snd("fly"); if (full()) setTimeout(() => { if (full()) fan(); }, flat ? 0 : 210); else deal(); };
      if (stamp && !flat){ AR.snd("stamp"); AR.buzz(16); setTimeout(off, 190); } else off();
    }
    /* not him: he goes under the pile and comes around again */
    function pass(){
      const c = top(), l = line(); if (!l || !c || quiet) return; if (Q.length < 2){ c.classList.remove("is-hey"); void c.offsetWidth; c.classList.add("is-hey"); return; } AR.snd("flip"); AR.buzz(8); Q.push(Q.shift()); seen = seen % total + 1; c.classList.add("is-gone"); if (calm() || !c.animate) c.remove(); else c.animate([{transform:"none", opacity:1}, {transform:"translateY(34px) scale(.86)", opacity:0}], {duration:200, easing:"ease-in", fill:"forwards"}).finished.then(() => c.remove(), () => c.remove()); deal();
    }
    /* ---------- the thumb. Sideways moves the card, up and down still scrolls the page ---------- */
    function grab(c){
      let g = null; const put = x => { c.style.setProperty("--dx", x.toFixed(1) + "px"); c.style.setProperty("--dr", (x / 17).toFixed(2) + "deg"); c.style.setProperty("--dk", Math.min(1, Math.abs(x) / FAR).toFixed(2)); const s = x < 0 ? "a" : "b"; c.classList.toggle("to-a", s === "a"); c.classList.toggle("to-b", s === "b"); keys.forEach(k => k.classList.toggle("is-hot", k.dataset.s === s && Math.abs(x) > FAR * .6)); };
      const home = () => { c.classList.remove("is-drag", "to-a", "to-b"); ["--dx", "--dr", "--dk"].forEach(k => c.style.removeProperty(k)); keys.forEach(k => k.classList.remove("is-hot")); };
      c.addEventListener("pointerdown", e => { if (e.button || quiet || c !== top() || e.target.closest(".dkc__i")) return; g = {x:e.clientX, y:e.clientY, t:performance.now(), id:e.pointerId, on:false, dx:0}; stop(); });
      c.addEventListener("pointermove", e => { if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.on){ if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)){ g = null; return; } if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return; g.on = true; try { c.setPointerCapture(e.pointerId); } catch (_) {} c.classList.add("is-drag"); } const was = Math.abs(g.dx) > FAR; g.dx = dx; put(dx); if (Math.abs(dx) > FAR && !was) AR.buzz(9); });
      const end = e => { if (!g || e.pointerId !== g.id) return; const {on, dx, t} = g; g = null; if (!on){ if (e.type === "pointerup") D.peek(line()); return; } const v = Math.abs(dx) / Math.max(1, performance.now() - t); keys.forEach(k => k.classList.remove("is-hot")); if (e.type === "pointerup" && (Math.abs(dx) > FAR || (v > .5 && Math.abs(dx) > 34))) choose(dx < 0 ? "a" : "b", false); else home(); };
      c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end);
    }
    /* "See more" has the same two buttons: what is tapped there counts here */
    D.peek = l => l && AR.peek(l, {pick:(x, s) => { if (String(K(x)) === String(Q[0])) choose(s, true); }, sideOf:() => null});
    /* ---------- once in a phone's life: the card shows by itself where it can go ---------- */
    let hint = 0; const stop = () => { clearTimeout(hint); hint = 0; n.classList.remove("is-hint"); };
    if (o.nudge && !calm()) hint = setTimeout(() => { if (n.isConnected && !document.hidden && !hand) n.classList.add("is-hint"); hint = setTimeout(stop, 2600); }, 1300);
    n.addEventListener("keydown", e => { if (e.altKey || e.ctrlKey || e.metaKey || hand) return; const k = {ArrowLeft:() => choose("a", true), ArrowRight:() => choose("b", true), ArrowDown:pass}[e.key]; if (!k) return; e.preventDefault(); stop(); k(); });

    n.sync = (back, fresh) => { sit(fresh); if (quiet) return; const T = taken(); if (full()){ Q = Q.filter(id => !T.has(id)); fan(); return; } const gone = lines.map(K).filter(id => !T.has(id) && !Q.includes(id)), less = L => L.filter(id => id !== back); Q = (back !== undefined && back !== null && !T.has(back) ? [back] : []).concat(...(o.taken ? [less(Q), less(gone)] : [less(gone), less(Q)])).filter(id => !T.has(id)); if (hand && window.AR) AR.snd("flip"); deal(); };
    n.hey = () => { const c = top(); if (!c) return; c.classList.remove("is-hey"); void c.offsetWidth; c.classList.add("is-hey"); AR.buzz(12); say.textContent = ""; setTimeout(() => { say.textContent = "Tap over or under."; }, 60); };
    sit(); full() ? fan() : deal(true); return n;
  };
})();
