/* The reel: every touchdown of the day as a cartoon, one a screen, swipe for the next.
   reel-brain.js reads the words of a play and says how good it is, reel-art.js draws it. This file is the rest: asks for the games, keeps the order, the swipe, the live drops, the buttons.
     deck    what comes, in order: {p} a play, {ad} a card of our own after every eight, {end}. Everything up to `at` stays as it is, only what is still to come gets sorted again
     A card  is one of three sections that go round (before, now, after), each with its own canvas
   On the phone (store "reel"): seen, fire, on (the last day somebody was here, for the ring on the front page), pts (the points of the games that were on then, so /scores knows what is new without asking) */
(async function(){
  "use strict";
  const {h, btn, ico, store, CALM} = AR, $ = id => document.getElementById(id), stage = $("rl-stage"), track = $("rl-track"), row = $("rl-row"), dayBox = $("rl-day"), side = $("rl-side"), pill = $("rl-new"), listBox = $("rl-list");
  const kept = store.get("reel") || {}, before = new Set(kept.seen || []), seen = new Set(before), fire = kept.fire || {}, WIDE = matchMedia("(min-width:900px)"), idle = window.requestIdleCallback ? f => requestIdleCallback(f, {timeout:400}) : f => setTimeout(f, 60);
  const save = () => store.set("reel", {seen:[...seen].slice(-300), fire:Object.fromEntries(Object.entries(fire).slice(-120)), swiped:kept.swiped || null, on:AR.day(), pts:week ? Object.fromEntries(week.games.filter(g => g.state === "in").map(g => [g.id, g.away.score + g.home.score])) : kept.pts}), el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; }, svg = (box, inner, cls) => { const n = document.createElementNS("http://www.w3.org/2000/svg", "svg"); n.setAttribute("viewBox", box); n.setAttribute("class", cls); n.setAttribute("aria-hidden", "true"); n.innerHTML = inner; return n; };
  const FL = '<path d="M17 1c.6 6.500 10 9.500 10 19.500a11 11 0 0 1-22 0c0-5.200 3.300-7.300 4.200-11.500 2.300 1.200 3.500 3.300 3.600 5.600C15.400 11.300 17.900 7.300 17 1z" fill="#FF8A1E"/><path d="M16.500 14.500c.9 3.300 5.300 5 5.300 9.700a5.800 5.800 0 0 1-11.600 0c0-3 2-4.300 2.500-6.600 1.300.7 1.900 1.700 2 2.900 1.300-1.700 2.200-3.500 1.800-6z" fill="#FFE27A"/>', flame = cls => svg("0 0 32 36", FL, cls);
  const SPK = '<path d="M4 9.700h3.200L11.600 6v12l-4.400-3.700H4z"/>', later = ms => new Promise(ok => setTimeout(ok, ms)), city = (t, lg) => { const x = ART.team(t, lg); return x.city || x.nick || t; };
  await Promise.all(["italic 900 100px Saira", "800 100px 'Saira Condensed'", "600 40px Sora"].map(f => document.fonts.load(f))).catch(() => {});

  let lg = AR.league(), week = null, games = new Map(), queue = [], busy = 0, ready = false, deck = [], at = -1, fresh = new Map(), mineSet = new Set(), mineAt = new Set(), people = null, turn = 0, t0 = 0, clockT = 0, held = false, stopped = false, polls = 0, done = false;
  const now = () => deck[at], isMine = p => mineSet.has(p.pid) || mineSet.has(RB.key(p.who)), plays = () => [...games.values()].flatMap(g => g.plays);

  /* ---------- three cards that go round ---------- */
  const make = () => { const cv = el("canvas"), n = h("section", "rl-card", cv); track.append(n); return {n, cv, st:REELART.stage(cv), it:null, k:0}; };
  const T = {}; let pool = null, k = 1;
  const sharp = () => Math.min(WIDE.matches ? 1.500 : 2, Math.max(1, devicePixelRatio || 1));
  const fitCard = c => { const w = stage.clientWidth, b = stage.clientHeight; c.k = k; c.st.size(w, b, k); };
  /* what lies on the picture: the score like on TV, who it was, how far, when */
  function bug(p){
    const tm = (t, i) => { const c = ART.team(t, p.lg), n = h("div", "rl-tm" + (p.was[i] !== p.now[i] ? " is-up" : ""), ART.mark(t, p.lg, i === 0), el("small", "", t)), b = el("b"); n.style.setProperty("--c1", c.c1); n.style.setProperty("--n", c.n); b.append(...(p.was[i] === p.now[i] ? [el("span", "", p.now[i])] : [el("span", "is-old", p.was[i]), el("span", "is-new", p.now[i])])); n.append(b); return n; };
    const c = p.c, n = h("div", "rl-bug", tm(p.away, 0), h("div", "rl-clk", el("b", "", c.t || (p.final ? "Final" : "Live")), c.name ? el("small", "", c.name) : null), tm(p.home, 1)); n.setAttribute("aria-hidden", "true"); return n;
  }
  const lead = p => { const [a, b] = p.now, A = ART.team(p.away, p.lg).nick, H = ART.team(p.home, p.lg).nick; return a === b ? "All square at " + a : (a > b ? A : H) + " up " + Math.max(a, b) + " to " + Math.min(a, b); }, ago = ms => { const s = Math.max(0, Math.round((Date.now() - ms) / 1000)); return s < 8 ? "just now" : s < 60 ? s + " seconds ago" : s < 120 ? "a minute ago" : Math.floor(s / 60) + " minutes ago"; };
  const words = p => p.who + ", " + p.say + ". " + (p.k === "star" ? "" : p.c.say + ". " + lead(p) + ".");
  function low(p, first){
    const i = p.who.indexOf(" "), team = !p.who, f = team || i < 0 ? "" : p.who.slice(0, i), last = team ? ART.team(p.t, p.lg).nick : i < 0 ? p.who : p.who.slice(i + 1), tags = [], hot = fresh.get(p.key); if (hot) tags.push(["New. " + city(p.t, p.lg) + ", " + ago(hot), "ice"]); if (isMine(p)) tags.push(["Your guy", "gold"]); if (p.tag && tags.length < 2) tags.push([p.tag.t, p.tag.k]);
    const name = h("h2", "rl-name", f ? el("small", "", f) : null, AR.big("", last)); return h("div", "rl-low", h("div", "rl-tags", ...tags.map(([t, k]) => el("span", "rl-tag" + (k ? " is-" + k : ""), t))), name, el("p", "rl-say", p.say), p.k === "star" ? nums(p) : el("p", "rl-when", p.c.say + (p.c.say ? ". " : "") + lead(p) + "."), first ? el("p", "rl-true", "Drawn by us. The plays are real.") : null);
  }
  const nums = p => h("ul", "rl-nums", ...(p.nums || []).slice(0, 4).map((x, i) => { const n = h("li", "", el("b", "", x[0]), el("small", "", x[1])); n.style.setProperty("--i", (.7 + i * .55) + "s"); return n; }));
  function fill(c, it){
    c.it = it; c.n.className = "rl-card"; c.n.removeAttribute("aria-hidden"); [...c.n.children].forEach(x => { if (x !== c.cv) x.remove(); }); c.cv.hidden = !it.p; if (it.p){ const p = it.p, m = isMine(p); if (m) c.n.classList.add("is-mine"); c.n.setAttribute("aria-label", words(p)); fitCard(c); c.st.set(p, {gold:m}); c.still = CALM.matches; c.st.draw(c.still ? c.st.end + 1.100 : 0); c.n.append(bug(p), low(p, it === deck[0]), h("i", "rl-hold")); if (c.still) c.n.classList.add("is-still"); } else own(c, it); return c;
  }
  const blank = c => { c.it = null; c.n.className = "rl-card"; c.cv.hidden = true; [...c.n.children].forEach(x => { if (x !== c.cv) x.remove(); }); c.n.setAttribute("aria-hidden", "true"); };

  /* a card of our own */
  const go = (path, text, cls) => { const a = el("a", cls || "btn is-go", text); a.href = path; return a; }, liveNow = () => week ? week.games.filter(g => g.state === "in").length : 0;
  function own(c, it){
    const on = liveNow(), other = lg === "nfl" ? "nba" : "nfl", kids = []; c.n.classList.add("rl-ad"); c.n.setAttribute("aria-label", "Exile");
    const art = k => h("div", "rl-ad__s", AR.sticker(k)), dye = (a, b) => { c.n.style.setProperty("--a1", a); c.n.style.setProperty("--a2", b); }; dye("#4C67F8", "#1A2BB0");
    if (it.end){ const n = plays().length; kids.push(art("reel"), AR.big("", "That's all of them"), el("p", "", on ? n + " plays. " + (on === 1 ? "One game is" : on + " games are") + " still on, a new one drops in right here." : n + " plays, all seen. Now you can talk about it.")); const again = btn("Watch the best again", "btn is-go", () => restart()); kids.push(h("div", "actions", again, on ? go("/call", "Call the next one", "btn") : go("/knockout", "Pick your 3", "btn"), AR.off(other) ? null : btn("The " + other.toUpperCase() + " reel", "linkbtn", () => league(other)))); }
    else if (it.ad === "call"){ kids.push(art("call"), AR.big("", "Call the next one"), el("p", "", (on === 1 ? "A game is" : on + " games are") + " still on. Who scores next? Say it before it happens."), h("div", "actions", go("/call", "Call it"), btn("Keep watching", "linkbtn", () => step(1)))); }
    else { dye("#5B72F6", "#1A2BB0"); kids.push(art("knockout"), AR.big("", "Pick your 3"), el("p", "", "One of these guys is good for you next week. Pick three. Don't finish last."), h("div", "actions", go("/knockout", "Pick your 3"), btn("Keep watching", "linkbtn", () => step(1)))); }
    const t = kids[1], head = el("h2"); head.append(t.textContent); kids[1] = head; c.n.append(...kids);
  }

  /* ---------- the order ---------- */
  const EVERY = 8;
  function sort(){
    const end = now() && now().end, keep = deck.slice(0, end ? at : at + 1), have = new Set(keep.filter(x => x.p).map(x => x.p.key)), rest = plays().filter(p => !have.has(p.key)), hot = rest.filter(p => fresh.has(p.key)).sort((a, b) => fresh.get(b.key) - fresh.get(a.key) || b.n - a.n), here = keep.slice().reverse().find(x => x.p); let n = 0; keep.forEach(x => { n = x.ad ? 0 : n + 1; });
    const out = keep.slice(), used = new Map(deck.slice(at + 1).filter(x => x.p).map(x => [x.p.key, x])), ads = deck.slice(at + 1).filter(x => x.ad), add = p => { if (n >= EVERY){ out.push(ads.shift() || {ad:liveNow() ? "call" : "pick"}); n = 0; } out.push(used.get(p.key) || {p}); n++; }; hot.forEach(add); RB.order(rest.filter(p => !fresh.has(p.key)), {seen:before, mine:isMine, after:here && here.p}).forEach(add); if (out.length) out.push(deck.find(x => x.end) || {end:true}); deck = out;
  }
  const left = () => deck.slice(at + 1).filter(x => x.p && !seen.has(x.p.key)).length, loading = () => busy > 0 || queue.length > 0;
  function paint(){      /* the row on top, the words beside it, the pill, the list */
    const P = deck.filter(x => x.p), c = now(), n = left(); if (row.childElementCount !== P.length || row.dataset.k !== P.map(x => x.p.key).join()){ row.replaceChildren(...P.map(() => el("i"))); row.dataset.k = P.map(x => x.p.key).join(); }
    P.forEach((x, i) => { const s = row.children[i], on = x === c, d = deck.indexOf(x) < at || (!on && seen.has(x.p.key)); s.className = on ? "is-now" : (d ? "is-done" : "") + (fire[x.p.key] ? " is-hot" : isMine(x.p) ? " is-gold" : ""); if (on !== !!s.firstChild) s.replaceChildren(...(on ? [el("b")] : [])); }); row.style.setProperty("--grow", Math.max(4, P.length / 6).toFixed(1));
    dayBox.textContent = !week ? "" : week.label + (loading() || !ready || (c && c.end) ? "" : n ? ", " + n + " left" : ", all seen"); const hot = deck.slice(at + 1).filter(x => x.p && fresh.has(x.p.key) && !seen.has(x.p.key)).length; pill.hidden = !hot; if (hot && pill.dataset.n !== String(hot)){ pill.dataset.n = hot; pill.replaceChildren(ico("up"), hot + " new"); pill.setAttribute("aria-label", hot + (hot === 1 ? " new play" : " new plays") + ". Watch now"); } if (!hot) delete pill.dataset.n; list();
  }
  let listed = "";
  function list(){
    if (!WIDE.matches || !week) return; const P = deck.filter(x => x.p), key = P.map(x => x.p.key + (isMine(x.p) ? "m" : "") + x.p.num).join() + lg + loading();
    if (key !== listed){ listed = key; const ul = el("ul", "rl-ls"); ul.append(...P.map(x => { const p = x.p, b = h("button", "rl-it" + (isMine(p) ? " is-gold" : ""), p.who ? ART.jersey(p.t, p.num || "", p.lg) : ART.mark(p.t, p.lg), h("span", "", el("b", "", p.who ? RB.last(p.who) : ART.team(p.t, p.lg).nick), el("small", "", p.say)), h("em", "", p.now[0] + " to " + p.now[1], el("small", "", p.c.t ? p.c.t + " " + p.c.name : p.c.say))); b.type = "button"; b.firstChild.setAttribute("aria-hidden", "true"); b.onclick = e => { const i = deck.indexOf(x); if (e.detail) stage.focus({preventScroll:true}); if (i !== at) jump(i, i > at ? 1 : -1); else replay(); }; const li = el("li"); li.append(b); x.b = b; return li; }));
      const keys = h("div", "rl-keys", ...[["↓", "next"], ["↑", "before"], ["←", "again"], ["Space", "pause"], ["F", "fire"]].map(([a, b]) => h("span", "", el("kbd", "", a), b))); keys.setAttribute("aria-hidden", "true"); const old = listBox.querySelector(".rl-ls"), y = old ? old.scrollTop : 0; listBox.replaceChildren(h("div", "rl-lh", el("h2", "", "All plays"), el("p", "", week.label + ". " + P.length + " so far, the best on top."), AR.leagues(lg, league)), ul, keys); ul.scrollTop = y; }
    P.forEach(x => { if (!x.b) return; const on = x === now(); x.b.classList.toggle("is-seen", seen.has(x.p.key) && !on); if (on){ if (x.b.getAttribute("aria-current") !== "true"){ x.b.setAttribute("aria-current", "true"); const u = x.b.closest(".rl-ls"), a = x.b.offsetTop - u.offsetTop; if (a < u.scrollTop + 8 || a > u.scrollTop + u.clientHeight - 70) u.scrollTop = a - u.clientHeight * .35; } } else x.b.removeAttribute("aria-current"); });
  }

  /* ---------- from one to the next ---------- */
  const place = (dy, soft) => { [[T.prev, -1], [T.now, 0], [T.next, 1]].forEach(([c, i]) => { const st = c.n.style, was = c.slot; c.slot = i; st.transition = soft && !CALM.matches && was !== undefined && Math.abs(was - i) < 2 ? "transform .34s cubic-bezier(.22,.9,.3,1)" : "none"; st.transform = "translate3d(0,calc(" + i * 100 + "% + " + (dy || 0) + "px),0)"; }); };
  const around = () => { if (dragging) return; const a = deck[at + 1], b = deck[at - 1]; if (a && T.next.it !== a) fill(T.next, a); else if (!a && T.next.it) blank(T.next); if (b && T.prev.it !== b) fill(T.prev, b); else if (!b && T.prev.it) blank(T.prev); };
  function start(){      /* the card that is on screen now runs from the beginning */
    const c = T.now, it = now(); T.prev.n.classList.remove("is-on"); T.next.n.classList.remove("is-on"); [T.prev, T.next].forEach(x => { x.n.inert = true; }); c.n.inert = false; c.n.classList.remove("is-td", "is-held"); void c.n.offsetWidth; c.n.classList.add("is-on"); clockT = 0; t0 = 0; stopped = false; c.cue = 0; c.told = false; stage.classList.remove("is-held"); side.hidden = !it.p; if (it.p) buttons(it.p); if (it.p && c.still){ c.n.classList.add("is-td"); mark(it.p); } else if (it.p && fresh.has(it.p.key)){ const tag = c.n.querySelector(".rl-tag.is-ice"); if (tag) tag.textContent = "New. " + city(it.p.t, it.p.lg) + ", " + ago(fresh.get(it.p.key)); }
    clearTimeout(start.z); start.z = setTimeout(() => { if (now() === it) $("rl-say").textContent = it.p ? words(it.p) : ""; }, 500); paint(); more(); if (it.end) wait(); run();
  }
  const mark = p => { if (seen.has(p.key)) return; seen.add(p.key); save(); paint(); };
  function jump(i, dir){
    const it = deck[i]; if (!it || !ready) return; const inn = dir > 0 ? T.next : T.prev; if (inn.it !== it) fill(inn, it); else if (it.p && inn.k !== k){ fitCard(inn); inn.st.draw(inn.still ? inn.st.end + 1.100 : 0); } at = i; if (dir > 0){ const s = T.prev; T.prev = T.now; T.now = inn; T.next = s; } else { const s = T.next; T.next = T.now; T.now = inn; T.prev = s; }
    place(0, true); start(); hint(false); if (!kept.swiped){ kept.swiped = 1; save(); } clearTimeout(jump.z); jump.z = setTimeout(() => idle(around), CALM.matches ? 0 : 360); AR.snd("flip", {vol:.35});
  }
  function step(d){ if (!ready) return; if (d > 0 && !deck[at + 1]){ const a = document.querySelector(".about"); if (a) a.scrollIntoView({behavior:CALM.matches ? "auto" : "smooth"}); return; } if (d < 0 && at < 1){ place(0, true); return; } jump(at + d, d); }
  function replay(){ if (!ready || !now() || !now().p) return; start(); }
  function restart(){ before.clear(); fresh.clear(); deck = []; at = -1; sort(); if (!deck.length) return; at = 0; const c = T.next; fill(c, deck[0]); T.next = T.now; T.now = c; place(0, true); start(); setTimeout(() => idle(around), 380); }
  const pause = v => { if (!now() || !now().p || T.now.still) return; stopped = v; stage.classList.toggle("is-held", v); T.now.n.classList.toggle("is-held", v); if (!v){ t0 = 0; run(); } };

  /* ---------- the loop: only the card on screen moves ---------- */
  let raf = 0, slow = 0;
  function run(){ if (!raf) raf = requestAnimationFrame(tick); }
  function tick(ts){
    raf = 0; const c = T.now, it = now(); if (!it || !it.p || c.it !== it || c.still || stopped || document.hidden){ t0 = 0; return; } const dt = t0 ? Math.min(.1, (ts - t0) / 1000) : 0; t0 = ts; clockT += dt; c.st.draw(clockT);
    while (c.cue < c.st.cues.length && c.st.cues[c.cue][0] <= clockT){ const q = c.st.cues[c.cue++]; AR.snd(q[1], q[2]); } if (!c.told && clockT >= c.st.td){ c.told = true; c.n.classList.add("is-td"); AR.buzz(30); mark(it.p); idle(() => { if (now() === it && T.send) T.send.redraw(); }); if (!kept.swiped && at === 0) setTimeout(() => { if (now() === it && !kept.swiped) hint(true); }, 2200); }
    const b = row.querySelector(".is-now b"); if (b) b.style.transform = "scaleX(" + Math.min(1, clockT / (c.st.end + 1.800)).toFixed(3) + ")";
    /* a phone that does not keep up gets a softer picture, not a slower one */
    if (dt > .024) slow++; else if (slow > 0) slow -= .25; if (slow > 26 && k > 1){ slow = 0; k = Math.max(1, k - .25); fitCard(c); } raf = requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", () => { t0 = 0; if (!document.hidden){ run(); look(); } });

  /* ---------- the round buttons ---------- */
  const round = (label, icon, fn, cls) => { const b = h("button", "rl-b" + (cls ? " " + cls : ""), icon, el("span", "", label)); b.type = "button"; b.onclick = fn; return b; };
  function buttons(p){
    if (!T.fire){ T.fire = round("Fire", h("i", "", flame("rl-fl")), e => burn(e.detail ? e : null)); T.guy = el("a", "rl-b"); T.send = AR.shareBtn("Send", "rl-b rl-send", {text:() => shareText(now() && now().p), get url(){ const q = now() && now().p; return location.origin + "/reel" + (q ? "?p=" + encodeURIComponent(q.key) + "&league=" + q.lg : ""); }, pic:() => now() && now().p ? picture(now().p) : null}); side.append(T.fire, T.send, T.guy); }
    const n = fire[p.key] || 0; T.fire.classList.toggle("is-lit", n > 0); T.fire.lastChild.textContent = n || "Fire"; T.fire.setAttribute("aria-label", n ? "Fire, " + n + " from you" : "Set it on fire"); T.guy.hidden = !p.pid; if (p.pid){ T.guy.href = "/player?id=" + encodeURIComponent(p.pid) + "&league=" + p.lg; T.guy.replaceChildren(h("i", "", ART.jersey(p.t, p.num || "", p.lg)), el("span", "", "His page")); T.guy.setAttribute("aria-label", p.who + ", his page"); }
  }
  function burn(e){
    const it = now(); if (!it || !it.p) return; const key = it.p.key, first = !Object.keys(fire).length; fire[key] = (fire[key] || 0) + 1; save(); buttons(it.p); T.fire.classList.remove("is-pop"); void T.fire.offsetWidth; T.fire.classList.add("is-pop"); AR.buzz(12); AR.snd("pop", {pitch:.8 + Math.min(6, fire[key]) * .08}); if (first) AR.toast("Only you see your fires. They stay on this phone."); else AR.speak(fire[key] + (fire[key] === 1 ? " fire" : " fires")); paint(); if (CALM.matches) return;
    const r = stage.getBoundingClientRect(), b = T.fire.getBoundingClientRect(), x = e && e.x ? e.x - r.left : b.left + b.width / 2 - r.left, y = e && e.y ? e.y - r.top : b.top - r.top;
    for (let i = 0; i < 7; i++){ const f = flame("rl-fly"), z = .7 + Math.random() * 1.100, dx = (Math.random() - .5) * 150, up = 190 + Math.random() * 230, a = (Math.random() - .5) * 40; stage.append(f); const m = (X, Y, s, q) => "translate(" + (x - 22 + X) + "px," + (y - 30 + Y) + "px) rotate(" + q + "deg) scale(" + s + ")"; f.animate([{transform:m(0, 0, .2, 0), opacity:0}, {transform:m(dx * .3, -up * .22, z, a), opacity:1, offset:.2}, {transform:m(dx, -up, z * .6, -a), opacity:0}], {duration:800 + Math.random() * 600, delay:i * 45, easing:"cubic-bezier(.2,.6,.4,1)", fill:"both"}).onfinish = () => f.remove(); }
  }
  const shareText = p => !p ? "Every touchdown, drawn. Swipe." : (p.k === "star" ? p.who + ": " + (p.nums || []).slice(0, 3).map(x => x[0] + " " + x[1]).join(", ") + "." : (p.who || city(p.t, p.lg)) + ". " + p.say + ", " + p.c.say.replace(/^\w/, x => x.toLowerCase()) + ".") + " Watch it as a cartoon.";
  /* the picture for the chat: the best moment, his name, the score. Its own canvas, so nobody sees it being made */
  let pen = null;
  async function picture(p){
    const W = 1080, c = el("canvas"), x = c.getContext("2d"); c.width = c.height = W; if (!pen){ pen = el("canvas"); pen.st = REELART.stage(pen); } pen.st.size(W / 2, W / 2, 2); pen.st.set(p, {gold:isMine(p)}); pen.st.draw(pen.st.pic, {bare:true, mid:.4, poster:true}); x.drawImage(pen, 0, 0, W, W);
    let g = x.createLinearGradient(0, 0, 0, 260); g.addColorStop(0, "rgba(5,10,46,.8)"); g.addColorStop(1, "rgba(5,10,46,0)"); x.fillStyle = g; x.fillRect(0, 0, W, 260); g = x.createLinearGradient(0, 560, 0, W); g.addColorStop(0, "rgba(5,10,46,0)"); g.addColorStop(.6, "rgba(5,10,46,.86)"); g.addColorStop(1, "rgba(5,10,46,.97)"); x.fillStyle = g; x.fillRect(0, 560, W, W - 560);
    const fit = (t, face, max, w) => { let s = max; for (; s > 30; s -= 4){ x.font = face.replace("$", s + "px"); if (x.measureText(t).width <= w) break; } return s; }, A = ART.team(p.away, p.lg), H = ART.team(p.home, p.lg), box = (X, w, col) => { x.fillStyle = col; x.fillRect(X, 46, w, 92); };
    x.save(); x.beginPath(); x.roundRect ? x.roundRect(W / 2 - 330, 46, 660, 92, 26) : x.rect(W / 2 - 330, 46, 660, 92); x.clip(); box(W / 2 - 330, 240, A.c1); box(W / 2 - 90, 180, "#070D38"); box(W / 2 + 90, 240, H.c1); x.textBaseline = "middle"; x.textAlign = "center"; [[A, p.away, p.now[0], -210], [H, p.home, p.now[1], 210]].forEach(([t, a, s, d]) => { x.fillStyle = t.n; x.font = (a.length > 3 ? "700 30px" : "700 38px") + " Sora"; x.fillText(a, W / 2 + d - (a.length > 3 ? 60 : 50), 95); x.font = "800 74px 'Saira Condensed'"; x.fillText(s, W / 2 + d + 50, 97); }); x.fillStyle = "#fff"; x.font = "800 50px 'Saira Condensed'"; x.fillText(p.c.t ? p.c.t + " " + p.c.name : p.final ? "Final" : "Live", W / 2, 95); x.restore();
    x.textBaseline = "alphabetic"; x.textAlign = "left"; x.fillStyle = "#fff"; const n = (p.who ? RB.last(p.who) : ART.team(p.t, p.lg).nick).toUpperCase(), s = fit(n, "italic 900 $ Saira", 210, 960); x.shadowColor = "rgba(3,6,34,.7)"; x.shadowBlur = 30; x.fillText(n, 58, 868); x.font = "italic 900 60px Saira"; if (p.who && p.who.includes(" ")) x.fillText(p.who.slice(0, p.who.indexOf(" ")).toUpperCase(), 62, 868 - s * .8); x.shadowBlur = 0; x.fillStyle = "#EAF0FF"; const line = p.k === "star" && p.nums && p.nums.length ? p.nums.slice(0, 3).map(q => q[0] + " " + q[1]).join(", ") : p.say; fit(line, "700 $ Sora", 50, 960); x.fillText(line, 62, 938);
    x.fillStyle = "#C9D5FF"; x.font = "600 34px Sora"; x.fillText("The reel, joinexile.com", 62, W - 44); x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "italic 900 62px Saira"; x.fillText("EXILE.", W - 58, W - 40); return c;
  }
  const hint = v => { let n = $("rl-hint"); if (!v){ if (n) n.remove(); return; } if (n) return; n = h("div", "rl-hint", ico("chev"), "Next"); n.id = "rl-hint"; n.setAttribute("aria-hidden", "true"); stage.append(n); };

  /* ---------- fingers, wheel, keys ---------- */
  let dragging = false, d = null, tapAt = 0, tapZ = 0, kill = false;
  stage.addEventListener("pointerdown", e => { if (e.button || !e.isPrimary) return; kill = false; const free = !e.target.closest("button,a,summary"); d = {x:e.clientX, y:e.clientY, t:performance.now(), free, id:e.pointerId, ly:e.clientY, lt:performance.now(), v:0}; if (free && now() && now().p) d.z = setTimeout(() => { if (d && !dragging){ d.hold = true; d.was = stopped; pause(true); } }, 220); });
  addEventListener("pointermove", e => { if (!d || e.pointerId !== d.id || !ready) return; const dy = e.clientY - d.y, tm = performance.now(); if (!dragging && !d.hold && Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(e.clientX - d.x)){ dragging = true; clearTimeout(d.z); kill = true; around0(); } if (dragging){ if (tm > d.lt) d.v = d.v * .6 + (e.clientY - d.ly) / (tm - d.lt) * .4; d.ly = e.clientY; d.lt = tm; const none = dy > 0 ? !deck[at - 1] : !deck[at + 1]; place(none ? dy * .28 : dy); } });
  const around0 = () => { const a = deck[at + 1], b = deck[at - 1]; if (a && T.next.it !== a) fill(T.next, a); if (b && T.prev.it !== b) fill(T.prev, b); };
  const up = e => {
    if (!d || e.pointerId !== d.id) return; const o = d, dy = e.clientY - o.y, stage_ = stage.clientHeight; d = null; clearTimeout(o.z); if (o.hold){ if (!o.was) pause(false); return; }
    if (dragging){ dragging = false; const v = performance.now() - o.lt < 90 ? o.v : 0, far = Math.abs(dy) > stage_ * .16 || Math.abs(v) > .4; if (far && (dy < 0 ? v < .2 : v > -.2)){ step(dy < 0 ? 1 : -1); if (dy < 0 && !deck[at + 1]) place(0, true); } else place(0, true); return; }
    if (e.type === "pointercancel" || !o.free || !now() || !now().p) return; const r = stage.getBoundingClientRect(), tm = performance.now(), leftSide = e.clientX - r.left < r.width / 3; if (tm - tapAt < 300){ clearTimeout(tapZ); tapAt = 0; burn({x:e.clientX, y:e.clientY}); return; } tapAt = tm; clearTimeout(tapZ); tapZ = setTimeout(() => { if (leftSide) replay(); else pause(!stopped); }, 290);
  };
  addEventListener("pointerup", up); addEventListener("pointercancel", up); stage.addEventListener("click", e => { if (kill){ kill = false; e.preventDefault(); e.stopPropagation(); } }, true); stage.addEventListener("dragstart", e => e.preventDefault()); stage.addEventListener("contextmenu", e => { if (!WIDE.matches) e.preventDefault(); });
  let acc = 0, quiet = 0, rested = 0; stage.addEventListener("wheel", e => { if (e.ctrlKey || scrollY > 4 || (e.deltaY > 0 && ready && !deck[at + 1])) return; e.preventDefault(); const tm = performance.now(); if (tm - quiet > 180) acc = 0; quiet = tm; if (tm < rested) return; acc += e.deltaY; if (Math.abs(acc) > 34){ rested = tm + 620; const s = acc > 0 ? 1 : -1; acc = 0; step(s); } }, {passive:false});
  addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey || !ready || (AR.open && AR.open()) || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || (e.target.closest && e.target.closest(".about,.top"))) return; const on = e.target.closest && e.target.closest("button,a"), K = e.key; if (K === "ArrowDown" || K === "PageDown" || K === "j") step(1); else if (K === "ArrowUp" || K === "PageUp" || K === "k") step(-1); else if (K === "ArrowLeft" || K === "r") replay(); else if (K === "f") burn(null); else if (K === " " && !on) pause(!stopped); else if (K === "Home") jump(0, -1); else return; e.preventDefault();
  });
  pill.onclick = () => { const i = deck.findIndex((x, n) => n > at && x.p && fresh.has(x.p.key) && !seen.has(x.p.key)); if (i > -1) jump(i, 1); };
  $("rl-close").append(ico("x")); $("rl-close").onclick = () => { let mine = false; try { mine = document.referrer && new URL(document.referrer).origin === location.origin && !/\/reel/.test(document.referrer) && history.length > 1; } catch (_) {} if (mine) history.back(); else location.href = "/scores"; };
  /* the speaker: off until somebody wants it, like everywhere */
  const spk = el("button", "rl-ib rl-spk"), loud = () => !!store.get("sound"), paintSpk = () => { spk.replaceChildren(svg("0 0 24 24", SPK + (loud() ? '<path d="M14.900 9.300a4 4 0 0 1 0 5.400"/><path d="M17.500 6.900a7.400 7.400 0 0 1 0 10.200"/>' : '<path d="M15.300 9.800l4.500 4.500M19.800 9.800l-4.500 4.500"/>'), "ico")); spk.setAttribute("aria-label", loud() ? "Sound off" : "Sound on"); spk.setAttribute("aria-pressed", String(loud())); }; spk.type = "button"; paintSpk();
  spk.onclick = async () => { for (let i = 0; i < 30 && !window.SHELL; i++) await later(100); if (window.SHELL && SHELL.sound) SHELL.sound(!SHELL.sound()); paintSpk(); }; addEventListener("storage", paintSpk);
  const segBox = $("rl-lg"), seg = () => { segBox.replaceChildren(...[["nfl", "NFL"], ["nba", "NBA"]].map(([k_, t]) => { const b = btn(t, "", () => league(k_)); b.setAttribute("aria-pressed", String(k_ === lg)); return b; })); segBox.setAttribute("role", "group"); segBox.setAttribute("aria-label", "League"); }; seg(); segBox.after(spk);
  function league(x){ if (x === lg && ready) return; AR.league(x); lg = x; seg(); EX.q.delete && EX.q.delete("p"); load(); }

  /* ---------- the plays ---------- */
  const ask = (a, p, f) => AR.api(a, Object.assign({league:lg}, p), f);
  function put(id, d_, quiet_){      /* one game's answer. What we did not know before and what happened while you were here is new */
    const old = games.get(id), P = (lg === "nba" ? RB.nba : RB.nfl)(d_, people); if (old){ const had = new Map(old.plays.map(p => [p.key, p])); P.forEach((p, i) => { const o = had.get(p.key); if (o){ Object.assign(o, p); P[i] = o; } else if (!quiet_ && p.k !== "star") fresh.set(p.key, Date.now()); }); } games.set(id, {plays:P, d:d_, sum:(d_.game.away.score || 0) + (d_.game.home.score || 0), state:d_.game.state}); return P;
  }
  async function next(n){ const my = turn, l = queue.splice(0, n); if (!l.length) return; busy += l.length; await Promise.all(l.map(id => ask("game", {id}).then(x => { if (my === turn && x && x.game) put(id, x, true); }).catch(() => {}).finally(() => { if (my === turn) busy--; }))); }
  /* three ahead at most: with every card you watch the next games come in, on a laptop the list wants them all */
  let feeding = false; async function more(){ if (!ready || feeding || !queue.length) return; feeding = true; const my = turn; await later(WIDE.matches ? 150 : 700); while (my === turn && queue.length){ await next(3); if (my !== turn) break; sort(); paint(); await faces(); if (!dragging) idle(around); if (!WIDE.matches && at + 4 < deck.length && queue.length) await later(1500); } feeding = false; if (my === turn){ sort(); paint(); around(); } }
  /* a shirt without a number: the box did not know him. The list of all players does, but it is long, so it is only asked for then */
  async function faces(){ if (people || lg === "nba" || !plays().some(p => p.who && !p.num)) return; const my = turn, l = await ask("players", {}).catch(() => null); if (my !== turn || !l || !l.rows) return; people = l; games.forEach((g, id) => put(id, g.d, true)); [T.prev, T.next].forEach(c => { if (c.it && c.it.p) c.it = null; }); }
  async function mine(){      /* the men on your slips, your streak and your three. Same places as on /scores */
    mineAt = new Set(); const s = new Set(), put_ = p => { if (!p || !p.who || p.kind === "spread" || p.kind === "win") return; if (p.pid) s.add(String(p.pid)); s.add(RB.key(p.who)); if (Array.isArray(p.teams) && (p.league || "nfl") === lg) mineAt.add(p.teams.slice().sort().join()); }, dev = store.get("pocket") || {}; (dev.slips || []).filter(x => x.status === "open" || !x.status).forEach(x => (x.picks || []).forEach(put_)); ["ko_mine", "ko_mine_nba"].forEach(x => { const o = store.get(x); if (o && Array.isArray(o.picks) && Date.now() - o.at < 8 * 864e5) o.picks.forEach(put_); }); mineSet = s;
    try { if (AR.arcadeUp && AR.arcadeUp() && await EX.token()){ const [a, b] = await Promise.all([AR.arcade("slips").catch(() => null), AR.arcade("streak").catch(() => null)]); ((a && a.open) || []).forEach(x => (x.picks || []).forEach(put_)); if (b && b.live) put_(b.live); if (ready){ sort(); paint(); } } } catch (_) {}
  }
  /* new ones: every 20 seconds the scores, and only the game whose score moved */
  async function look(now_){
    clearTimeout(look.z); if (!ready || document.hidden) return; const my = turn, on = week.games.some(g => g.state === "in" || (g.state === "pre" && Date.parse(g.starts) < AR.now() + 6e5)); if (!on || week.old) return; look.z = setTimeout(() => look(), 20e3); if (now_ !== true && (!look.at || Date.now() - look.at < 9e3)){ look.at = look.at || Date.now(); return; } look.at = Date.now();
    const s = await ask("scores", {}, now_ === true ? 1 : 5e3).catch(() => null); if (!s || my !== turn || !s.games) return; const L = s.games.filter(g => { const o = games.get(g.id); return RB.promise(g) >= 0 && !queue.includes(g.id) && (!o || o.sum !== (g.away.score || 0) + (g.home.score || 0) || o.state !== g.state); }); Object.assign(week, {games:s.games}); if (!L.length) return;
    const n = fresh.size; await Promise.all(L.slice(0, 6).map(g => ask("game", {id:g.id}, now_ === true ? 1 : 2e3).then(x => { if (my === turn && x && x.game){ if (!games.has(g.id)) games.set(g.id, {plays:[], d:x}); put(g.id, x); } }).catch(() => {}))); if (my !== turn) return; const got = fresh.size - n; if (!got) return; await faces(); const end = now() && now().end; sort();
    if (end){ at--; const c = T.now; T.now = T.prev; T.prev = T.next; T.next = c; jump(at + 1, 1); AR.snd("whistle"); return; } paint(); around(); AR.snd("tick"); AR.speak(got + (got === 1 ? " new play" : " new plays")); if (now() && !now().p) around();
  }
  const wait = () => { look(); };

  /* ---------- the beginning ---------- */
  function sorry(title, text, acts, pic){ ready = false; side.hidden = true; pill.hidden = true; row.replaceChildren(); delete row.dataset.k; [T.prev, T.next].forEach(blank); const c = T.now; blank(c); c.n.removeAttribute("aria-hidden"); c.n.inert = false; c.n.classList.add("rl-ad"); c.n.style.setProperty("--a1", "#4C67F8"); c.n.style.setProperty("--a2", "#1A2BB0"); c.n.append(h("div", "rl-ad__s", AR.sticker(pic || "reel")), el("h2", "", title), el("p", "", text), h("div", "actions", ...acts)); place(0); listBox.replaceChildren(); listed = ""; }
  const hope = g => RB.promise(g) + (mineAt.has([g.away.t, g.home.t].sort().join()) ? 60 : 0);      /* his game first */
  async function load(){
    const my = ++turn; clearTimeout(look.z); look.at = 0; ready = false; done = false; week = null; games = new Map(); fresh = new Map(); people = null; queue = []; busy = 0; deck = []; at = -1; feeding = false; hint(false); if (!T.now){ T.prev = make(); T.now = make(); T.next = make(); k = sharp(); place(0); } [T.prev, T.now, T.next].forEach(blank); side.hidden = true; dayBox.textContent = "Every touchdown"; row.replaceChildren(); delete row.dataset.k; if (!track.querySelector(".rl-wait")) track.append(h("div", "rl-wait", el("i"), el("b", "", "The reel"))); const veil = track.querySelector(".rl-wait");
    const want = /^([\w-]+)\.([\w]+)$/.exec(EX.q.get("p") || ""), other = lg === "nfl" ? "nba" : "nfl", gone = () => my !== turn, fail = e => { veil.remove(); sorry("Fumble.", (e && e.message) || "That did not load.", [btn("Try again", "btn is-go", load)]); }; mine();
    let s, first = null; try { const w = want ? ask("game", {id:want[1]}).catch(() => null) : null; s = await ask("scores", {}); first = w ? await w : null; } catch (e) { if (!gone()) fail(e); return; } if (gone()) return;
    if (first && first.game){ week = s; put(want[1], first, true); }
    /* nobody has played yet: the last day somebody did */
    for (let i = 0; i < 4; i++){
      week = s; queue = (s.games || []).filter(g => RB.promise(g) >= 0 && !games.has(g.id)).sort((a, b) => hope(b) - hope(a)).map(g => g.id); while (queue.length && !(want && games.has(want[1]) && plays().length)){ await Promise.race([next(3), new Promise(ok => setTimeout(ok, 6000))]); if (gone()) return; if (plays().length) break; } if (plays().length || !s.prev) break; try { s = await ask("scores", lg === "nba" ? {day:s.prev} : {week:s.prev}); s.old = true; } catch (e) { if (!gone()) fail(e); return; } if (gone()) return;
    }
    if (!plays().length){ veil.remove(); const off = AR.off(lg); sorry(off ? "Quiet right now" : "Nothing to show yet", off || (lg === "nba" ? "No close game so far. This one is for the last minutes." : "Nobody has scored yet. Come back when they do."), [AR.off(other) ? go("/games", "Play something") : btn("The " + other.toUpperCase() + " reel", "btn is-go", () => league(other))]); dayBox.textContent = week.label || ""; return; }
    if (plays().some(p => p.who && !p.num)) await Promise.race([faces(), later(1200)]); if (gone()) return; const w = want && plays().find(p => p.key === want[0]); if (want && !w) AR.toast("That play is not here. This one is good too."); if (w){ deck = [{p:w}]; at = 0; } sort(); at = 0; ready = true; T.now.it = null; fill(T.now, deck[0]); veil.remove(); place(0); start(); setTimeout(() => idle(around), 250); look.z = setTimeout(() => look(), 20e3); look.at = Date.now();
  }
  let sz = 0; addEventListener("resize", () => { clearTimeout(sz); sz = setTimeout(() => { if (!T.now) return; [T.prev, T.now, T.next].forEach(c => { if (c.it && c.it.p){ fitCard(c); c.st.draw(c === T.now && !c.still ? clockT : c.still ? c.st.end + 1.100 : 0); } }); listed = ""; if (ready) paint(); }, 120); });
  window.REEL = {get deck(){ return deck; }, get at(){ return at; }, get t(){ return clockT; }, look, step, jump, get st(){ return T.now.st; }, get card(){ return T.now; }, pause, get fresh(){ return fresh; }, picture};
  load();
})();
