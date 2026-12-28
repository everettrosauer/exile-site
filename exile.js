/* Exile a friend (/exile): a name, a crime, a way out, and a film of it. exile-clip.js draws the film, films it and sends it, this file only asks the questions.
   No login, no server: nothing anybody types here goes anywhere. In a link it stands behind the #, the part of an address a browser keeps for itself.
     /exile#n=Marcus&r=2&w=gull&l=14      n the name, r which crime of ours or t their own words, w the way out, l the face */
(function(){
  "use strict";
  const $ = EX.$, el = EX.el, h = AR.h, ico = AR.ico, btn = AR.btn, main = $("xl"), IN = $("xl-name"), LONG = 12, MORE = 40;
  const WHY = ["Took the under on their own team", "0 for 3 again", "Still says it was a catch", "Left us on read", "Said it was a lock", "Drafted a kicker in round 3", "Blames the refs every week", "Typed GG at halftime", "Cheers for both teams", "Sent a 4 minute voice note", "Never brings the wings", "Has a system"], WAYS = XC.WAYS;
  const calm = () => AR.CALM.matches, sum = s => [...s].reduce((a, c) => (a * 31 + c.codePointAt(0)) % 9973, 7);
  const S = {n:"", r:0, t:"", w:"", l:null, got:false}; let z = 0, was = "";
  /* no name yet: the film runs with a sample, so everybody sees at once what this is */
  const SAMPLE = "Marcus", name = () => S.n || SAMPLE, face = () => S.l === null ? sum(name().toLowerCase()) % 90 : S.l, who = l => ({id:"toy " + l, name:name()}), why = () => S.t || WHY[S.r];
  const spec = () => ({kind:"toy", crew:[who(face())], out:[who(face()).id], why:why(), way:S.w || undefined});
  const link = () => { const q = new URLSearchParams(); q.set("n", name()); if (S.t) q.set("t", S.t); else q.set("r", S.r); const f = V.film; q.set("w", S.w || (f && f.way) || WAYS[0].k); q.set("l", face()); return location.origin + "/exile#" + q; }, tale = () => name() + " got exiled. " + why() + (/[.!?]$/.test(why()) ? "" : ".");
  /* it went out. Somebody alone here gets a group under the film (funnel.js), and the one who had to go falls out of it */
  const told = how => AR.fun.sent({k:"exile", text:tale(), url:link(), how, names:["", name()], faces:{[name()]:who(face())}, at:$("xl-acts")});
  const o = {text:tale, url:link, look:true, done:told}, V = XC.view(o);

  /* ---------- the film and what stands around it ---------- */
  const guy = (l, mood) => AR.guy(who(l), mood || "hope"), round = (art, t, fn, say) => { const b = h("button", "xl-r", h("i", null, art), el("span", null, t)); b.type = "button"; b.setAttribute("aria-label", say); b.onclick = fn; return b; }, soft = (icon, t, fn) => { const b = h("button", "xl-soft", ico(icon), el("span", null, t)); b.type = "button"; b.onclick = fn; return b; };
  const lookB = round(guy(face()), "New look", () => { AR.buzz(10); AR.snd("flip"); S.l = (face() + 1) % 90; page = -1; faces(); go(); }, "New look for them"), whyB = round(ico("dice"), "New crime", () => { AR.buzz(10); AR.snd("flip"); S.t = ""; own.value = ""; S.r = (S.r + 1) % WHY.length; chips(); go(); }, "New crime");
  const ask = AR.btnIco("send", "Send the video", "btn btn--wide is-go btn--loud", () => { AR.toast("First a name. Who is it?"); IN.focus(); const f = $("xl-field"); if (!calm() && f.animate) f.animate([{transform:"none"}, {transform:"translateX(-7px)"}, {transform:"translateX(7px)"}, {transform:"none"}], {duration:260}); }), mine = btn("Do it to somebody", "btn btn--wide is-go btn--loud", () => fresh()), other = soft("swap", "Another way out", () => { AR.buzz(10); AR.snd("flip"); const now = V.film ? V.film.way : "", i = WAYS.findIndex(w => w.k === now); S.w = WAYS[(i + 1) % WAYS.length].k; chips(); go(); }), next = soft("users", "Somebody else", () => { fresh(); }), copy = soft("link", "Just the link", () => EX.share({text:tale(), url:link()}).then(told)), plain = AR.btnIco("send", "Send it", "btn btn--wide is-go btn--loud", () => EX.share({text:tale(), url:link()}).then(told)), fine = el("p", "xl-fine", "A joke between friends. The name stays on your phones.");
  let drawn = ""; function acts(){ const none = V.state === "none", k = S.got ? "got" : S.n ? "mine" + none : "ask"; if (k === drawn) return; drawn = k; $("xl-acts").replaceChildren(...(S.got ? [mine, copy, fine] : S.n ? [none ? plain : V.go, h("div", "xl-two", other, next), none ? "" : copy, V.note, fine] : [ask, h("div", "xl-two", other, soft("dice", "Another crime", () => whyB.onclick())), fine])); }
  /* the same words again: the film that runs just goes on */
  function go(){ clearTimeout(z); o.look = !S.n || S.got; const k = JSON.stringify([spec(), o.look]); lookB.firstChild.replaceChildren(guy(face())); acts(); if (k === was) return; was = k; V.set(spec()).then(f => { if (f) AR.speak(f.words); }); }

  /* ---------- the name ---------- */
  const paintX = () => { $("xl-x").hidden = !IN.value; };
  IN.addEventListener("input", () => { const v = XC.letters(IN.value, LONG); if (v !== IN.value) IN.value = v; paintX(); S.n = XC.clean(v, LONG, "This guy"); clearTimeout(z); z = setTimeout(go, 650); }); IN.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); IN.blur(); go(); } }); IN.addEventListener("blur", () => { if (S.n) go(); });
  $("xl-x").append(ico("x")); $("xl-x").onclick = () => { IN.value = ""; S.n = ""; paintX(); go(); IN.focus(); };
  function fresh(){ S.got = false; S.n = ""; S.l = null; main.classList.remove("is-got"); title(); IN.value = ""; paintX(); lists(); go(); scrollTo({top:0, behavior:calm() ? "auto" : "smooth"}); IN.focus({preventScroll:true}); }
  const title = () => { const t = S.got ? name() + " got exiled" : ""; if (t){ $("xl-h").replaceChildren(); AR.loud($("xl-h"), t); } else if (!$("xl-h").querySelector("label")){ const l = el("label"); l.htmlFor = "xl-name"; AR.loud(l, "Who has to go?"); $("xl-h").replaceChildren(l); } };

  /* ---------- the lists: for somebody who knows exactly what he wants ---------- */
  const own = el("input"), left = el("span"), C = []; let page = 0;
  const chip = (t, on, fn) => { const b = btn(t, "xl-chip", () => { AR.buzz(8); AR.snd("tap"); fn(); chips(); go(); look(); }); b.on = on; C.push(b); return b; }, chips = () => { C.forEach(b => b.setAttribute("aria-pressed", String(b.on()))); left.textContent = own.value ? String(MORE - [...own.value].length) : ""; };
  /* on a phone the film is further up: go there, or nobody sees what the tap did */
  const look = () => { if (innerWidth > 899) return; const r = $("xl-film").getBoundingClientRect(); if (r.top < 40 || r.bottom > innerHeight) scrollTo({top:Math.max(0, scrollY + r.top - 76), behavior:calm() ? "auto" : "smooth"}); };
  const box = h("div", "xl-faces"); function faces(){ const l = face(), from = page < 0 ? l : page * 5, L = page < 1 && page > -1 ? [l, ...[7, 21, 38, 52].map(n => (l + n) % 90)] : page < 0 ? [l, ...[7, 21, 38, 52].map(n => (l + n) % 90)] : [0, 1, 2, 3, 4].map(i => (from + i * 7) % 90); const dice = h("button", "xl-f", ico("dice")); dice.type = "button"; dice.setAttribute("aria-label", "Five other looks"); dice.onclick = () => { AR.buzz(8); AR.snd("flip"); page = (page < 0 ? 0 : page) + 1; faces(); }; box.replaceChildren(...L.map((n, i) => { const b = h("button", "xl-f", guy(n)); b.type = "button"; b.setAttribute("aria-label", "Look " + (i + 1)); b.setAttribute("aria-pressed", String(n === l)); b.onclick = () => { AR.buzz(8); AR.snd("tap"); S.l = n; [...box.children].forEach(x => { if (x !== dice) x.setAttribute("aria-pressed", String(x === b)); }); go(); look(); }; return b; }), dice); }
  function lists(){
    if (!C.length){
      own.type = "text"; own.maxLength = MORE + 20; own.placeholder = "Or say it yourself"; own.autocomplete = "off"; own.enterKeyHint = "done"; own.setAttribute("aria-label", "Your own reason, 40 letters"); left.setAttribute("aria-hidden", "true"); own.oninput = () => { const v = XC.letters(own.value, MORE); if (v !== own.value) own.value = v; S.t = XC.clean(v, MORE, "We can not print it"); chips(); clearTimeout(z); z = setTimeout(go, 900); }; own.onkeydown = e => { if (e.key === "Enter"){ e.preventDefault(); own.blur(); go(); look(); } };
      const part = (t, ...kids) => h("section", null, AR.loud(el("h2"), t), ...kids);
      $("xl-opts").append(part("What did they do?", h("div", "xl-chips", ...WHY.map((t, i) => chip(t, () => !S.t && S.r === i, () => { S.t = ""; own.value = ""; S.r = i; }))), h("div", "xl-own", own, left)), part("How do they go?", h("div", "xl-chips", ...WAYS.map(w => chip(w.name, () => (S.w || (V.film && V.film.way)) === w.k, () => { S.w = w.k; })))), part("Which one is it?", box));
    }
    page = 0; faces(); chips();
  }

  /* somebody sent me one. The address forgets it at once: whoever copies it from here does not pass the name on by mistake */
  const came = () => { if (location.hash.length < 4) return false; const q = new URLSearchParams(location.hash.slice(1)), n = XC.clean(q.get("n"), LONG, "This guy"); if (!n) return false; history.replaceState(history.state, "", location.pathname + location.search); Object.assign(S, {n, t:XC.clean(q.get("t"), MORE, "We can not print it"), r:Math.min(WHY.length - 1, Math.max(0, parseInt(q.get("r"), 10) || 0)), w:WAYS.some(w => w.k === q.get("w")) ? q.get("w") : "", l:q.has("l") ? Math.min(89, Math.max(0, parseInt(q.get("l"), 10) || 0)) : null, got:true}); main.classList.add("is-got"); IN.value = ""; title(); return true; };

  /* ---------- go ---------- */
  ["click", "touchend", "keydown"].forEach(k => addEventListener(k, () => CLIP.wake(), {once:true, capture:true}));      /* Safari gives sound only to somebody who was woken by a finger */
  const side = h("div", "xl-side", whyB, lookB); V.see.classList.add("xc-big", "xc-tip"); $("xl-film").replaceChildren(V.see, side); const d = AR.day().split("-").join(""); S.r = +d % WHY.length;
  o.on = () => { acts(); if (V.film && !S.w) chips(); };
  if (!came()) main.classList.remove("is-got"); if (!S.got && IN.value){ IN.value = XC.letters(IN.value, LONG); S.n = XC.clean(IN.value, LONG, "This guy"); } paintX(); lists(); go();
  addEventListener("hashchange", () => { if (came()) go(); }); addEventListener("pagehide", e => { if (!e.persisted) V.stop(); });
  AR.fill("xl-end", el("h2", null, "Now do it for real"), el("p", null, "In Knockout everybody picks 3. The worst scores really go, and the film makes itself."), h("div", "tiles", ...["knockout", "roast"].map(k => AR.tile(AR.GAMES.find(g => g.k === k)))));
  window.XL = {V, S, link};
})();
