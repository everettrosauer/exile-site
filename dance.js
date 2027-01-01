/* MAKE HIM DANCE (/dance). Somebody dances from the first second on: last night's hottest man, or whoever came with the link. Under him three words to tap (who, which move, where), each opens its own sheet, and one button makes the video.
   What dances is a function of the beat (dance-brain.js), how it looks is dance-art.js, the man is figure.js. The page keeps one small thing, `o`, and that is also the link: {p, lg, d, s, t, n, more}.
   No server of ours sees any of it: the video is made by the phone (clip.js, loaded when somebody is about to want it).
   ?p=<id>&league=nfl&d=worm&s=kitchen&t=<words>&w=<id>-b.<id>-f (who dances with him). p=me&n=Jake is a round guy with that name on his shirt. */
(function(){
  "use strict";
  const {h, btn, ico} = AR, {el, $} = EX, store = AR.store, box = $("dn-stage"), cv = $("dn-cv"), x = cv.getContext("2d"), CALM = AR.CALM, nap = ms => new Promise(ok => setTimeout(ok, ms));
  /* faces everybody knows, so nobody waits for a server. [id, name, last, team, number, position, inches, pounds] */
  const STARS = [["3139477", "Patrick Mahomes", "Mahomes", "KC", "15", "QB", 74, 225], ["5104157", "Victor Wembanyama", "Wembanyama", "SA", "1", "F", 88, 240], ["3112335", "Nikola Jokic", "Jokic", "DEN", "15", "C", 83, 284], ["3043078", "Derrick Henry", "Henry", "BAL", "22", "RB", 74, 252], ["3975", "Stephen Curry", "Curry", "GS", "30", "G", 74, 185], ["3918298", "Josh Allen", "Allen", "BUF", "17", "QB", 77, 237], ["3945274", "Luka Doncic", "Doncic", "LAL", "77", "G", 80, 230], ["4362628", "Ja'Marr Chase", "Chase", "CIN", "1", "WR", 72, 205]]
    .map((r, i) => ({id:r[0], name:r[1], last:r[2], t:r[3], num:r[4], pos:r[5], ht:r[6], wt:r[7], lg:[1, 2, 4, 6].includes(i) ? "nba" : "nfl"}));
  const cut = n => String(n || "").replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, "").split(" ").slice(1).join(" ") || String(n || ""), guy = n => ({id:"me", name:n, last:n, num:n.toUpperCase(), t:"", pos:"", ht:72, wt:215, lg:"man"}), keyOf = m => m.lg + m.id + (m.id === "me" ? m.name : "");
  const today = new Intl.DateTimeFormat("en-US", {weekday:"long"}).format(new Date(AR.now())), lines = () => DB.words(today);
  const link0 = DB.read(location.search), came = !!(link0.p || link0.d), nameOf = () => link0.n || DB.name(AR.first(store.get("ko_name") || "")) || "Me";
  const o = {d:link0.d || DB.DANCES[AR.rng("dance " + AR.day())() * 3 | 0].k, s:link0.s || "", t:link0.t, men:[], who:[]}; let words = [], touched = false, hot = [];
  if (!o.s) o.s = "kitchen"; if (!o.t && !link0.quiet) o.t = "";

  /* ---------- the stage ---------- */
  let show = null, t0 = performance.now(), last = 0, seen = true, V = {k:1, high:900, bar:0, get top(){ return 1010 + Math.max(o.men.length > 1 ? 124 : 108, Math.min(150, V.high * .18)) - V.high; }}, drop = 0, film = null, made = null, ctl = null;
  const fit = () => { const w = box.clientWidth, hh = box.clientHeight; if (!w || !hh) return; const q = Math.min(w * Math.min(devicePixelRatio || 1, 2), 900); if (cv.width === Math.round(q) && cv.height === Math.round(q * hh / w)) return; cv.width = Math.round(q); cv.height = Math.round(q * hh / w); V.k = cv.width / 720; V.high = cv.height / V.k;  V.bar = Math.max(0, document.querySelector(".top").offsetHeight - box.getBoundingClientRect().top - scrollY) * 720 / w; build(); };
  const setup = () => ({men:o.men, d:o.d, s:o.s, t:o.t, who:whoSays(), calm:CALM.matches, bar:V.bar});
  const whoSays = () => o.men.length > 1 ? AR.names(o.men.map(m => m.last)) : o.men[0] ? o.men[0].name : "";
  const bub = el("p", "dn-bub"); bub.hidden = true; bub.setAttribute("aria-hidden", "true");      /* his line stands under him like in a film, here in html, in the video it is drawn. The picture itself says it to whoever does not see it */
  function build(){ if (show) show.free(); bub.hidden = !o.t; if (bub.textContent !== (o.t || "")) bub.textContent = o.t || ""; bub.classList.toggle("is-long", (o.t || "").length > 30); show = o.men.length ? DA.show(setup(), V.k) : null; if (CALM.matches) one(); }
  const beatNow = () => (performance.now() - t0) / 500;
  function one(b){ if (!show || !cv.width) return; x.setTransform(V.k, 0, 0, V.k, 0, 0); const u = (performance.now() - drop) / 340; show.o.air = u < 1 && !CALM.matches ? (1 - u * u) * 900 : 0; show.draw(x, b === undefined ? CALM.matches ? ({worm:.1, cart:2.4, mower:4.6, stomp:.6, baby:6.6}[o.d] || 2.6) : beatNow() : b, V.top, V.high); }
  function tick(ts){ AR.frame(tick); if (CALM.matches || film || !seen || document.hidden || ts - last < 30) return; last = ts; one(); }
  const again = () => { t0 = performance.now(); if (tune.on) tune.start(); };      /* the first beat is now: dance and music begin together */

  /* ---------- the music, off until somebody taps ---------- */
  const need = src => need[src] || (need[src] = new Promise((ok, no) => { if (src === "/clip.js" && window.CLIP) return ok(); const s = el("script"); s.src = src; s.onload = () => ok(); s.onerror = () => { need[src] = null; no(new Error("load")); }; document.head.append(s); }));
  const tune = {on:false, z:0, now:null,
    start(){ tune.stop(); const ac = window.CLIP && CLIP.wake(); if (!ac) return; const d = DB.of(o.d), at = ac.currentTime + .06; let n = 0; const next = () => { if (!tune.on) return; tune.old = tune.now; tune.now = DA.music(ac, ac.destination, at + n * 8, d.mood, d.hits); n++; tune.z = setTimeout(next, Math.max(200, (at + n * 8 - ac.currentTime - .4) * 1000)); }; t0 = performance.now() + 60; next(); },
    stop(){ clearTimeout(tune.z); [tune.now, tune.old].forEach(m => { if (m) m.stop(); }); tune.now = tune.old = null; }};
  const spk = btn("", "dn-ib", async () => { try { await need("/clip.js"); } catch (_) { return; } tune.on = !tune.on; if (tune.on) tune.start(); else tune.stop(); paintSpk(); AR.buzz(8); });
  const paintSpk = () => { spk.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.500V6.200l10-2.200v11.500"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>' + (tune.on ? "" : '<path d="M4 4l16.500 16.500"/>') + "</svg>"; spk.setAttribute("aria-label", tune.on ? "Music off" : "Music on"); spk.setAttribute("aria-pressed", String(tune.on)); }; paintSpk();
  document.addEventListener("visibilitychange", () => { if (document.hidden) tune.stop(); else if (tune.on) again(); });
  addEventListener("exile-sound", e => { if (!e.detail && tune.on){ tune.on = false; tune.stop(); paintSpk(); } });      /* the speaker in the top bar is the boss */

  /* ---------- three words under the stage. Each opens a sheet with its box. Closed, the boxes wait in the page, unseen ---------- */
  const keep = $("dn-keep"), moves = $("dn-moves"), whos = $("dn-who"), spots = $("dn-places"), home = () => keep.append(moves, whos, spots), SHORT = {baby:"The baby", cart:"The cart"}, short = d => SHORT[d.k] || d.name.replace(/^The (big )?/, "").replace(/^./, z => z.toUpperCase());
  const shows = (t, ...n) => { const D = AR.sheet(t, ...n); if (!D.dataset.dn){ D.dataset.dn = 1; D.addEventListener("close", home); } return D; };
  const word = (k, f) => { const b = btn("", "dn-c", f), s = el("span"); b.dataset.c = k; b.append(s); b.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>'); b.say = (t, l) => { s.textContent = t; b.setAttribute("aria-label", l); }; return b; };
  const cWho = word("who", () => search()), cMove = word("move", () => { shows("Which move?", moves); faces(); }), cSpot = word("place", () => { shows("Where?", spots); sights(); }); $("dn-say").replaceChildren(cWho, cMove, cSpot);
  const wordsNow = () => { const m = o.men, d = DB.of(o.d), p = DA.PLACES[o.s].name; cWho.say(!m.length ? "" : m.length === 1 ? m[0].last : m.length === 2 ? m[0].last + ", " + m[1].last : m[0].last + " and " + (m.length - 1) + " more", "Who dances: " + whoSays()); cMove.say(short(d), "The move: " + d.name); cSpot.say(p, "The place: " + p); };

  /* ---------- whatever changes ends up here ---------- */
  const url = () => { const m = o.men[0] || STARS[0]; return DB.link({p:m.id, lg:m.lg, d:o.d, s:o.s, t:o.t, n:m.id === "me" ? m.name : "", more:o.men.slice(1).filter(w => w.id !== "me")}); }, full = () => location.origin + url(), says = () => whoSays() + (o.men.length > 1 ? " do " : " does ") + DB.of(o.d).name.replace(/^The /, "the ").replace(/^Rock/, "rock").replace(/^Bedtime/, "bedtime") + ".";
  function change(what){
    halt(); if (what !== "init"){ touched = true; try { history.replaceState(history.state, "", url()); } catch (_) {} } if (what === "man" || what === "init") drop = performance.now(); if (what !== "words" && what !== "place") again(); build(); paint(what); soon(); cv.setAttribute("aria-label", says() + (o.t ? " Over it: " + o.t : ""));
  }
  const paint = what => { [...moves.children].forEach(n => n.dataset && n.setAttribute("aria-pressed", String(n.dataset.k === o.d))); if (what === "man" || what === "init"){ rowWho(); stale = true; if (moves.closest("dialog[open]")) faces(); wordsBox(); } [...document.querySelectorAll(".dn-p")].forEach(n => n.setAttribute("aria-pressed", String(n.dataset.k === o.s))); [...document.querySelectorAll(".dn-t")].forEach(n => n.setAttribute("aria-pressed", String((n.dataset.t || "") === o.t))); go_(); wordsNow(); };
  const dance = k => { o.d = k; AR.buzz(10); change("dance"); }, up = () => { if (box.getBoundingClientRect().bottom < innerHeight * .45) scrollTo({top:0, behavior:CALM.matches ? "auto" : "smooth"}); };      /* what somebody picked below the button has to be seen */

  /* ---------- the moves: the man himself, small, in every one of them. Drawn when somebody opens the sheet ---------- */
  const POSE = {sprinkler:2.7, worm:.05, stomp:.62, chicken:.25, robot:0, baby:6.6, mower:4.6, runner:1, cart:2.4, bedtime:1.2};
  let turn = 0, stale = true; const faces = async () => { if (!stale) return; stale = false; const my = ++turn, m = o.men[0]; for (const n of [...moves.children]){ if (my !== turn || !m) return; const c = n.firstChild; if (!c || !c.getContext) continue; DA.thumb(c, m, n.dataset.k, POSE[n.dataset.k], {baby:1.3, robot:1.14, cart:1.1, stomp:1.12}[n.dataset.k]); await new Promise(ok => requestAnimationFrame(ok)); } };
  const rowMoves = () => moves.replaceChildren(...DB.DANCES.map(d => { const c = el("canvas"), b = btn("", "dn-m", () => { AR.shut(); dance(d.k); }); c.width = c.height = 208; b.dataset.k = d.k; b.append(c, el("span", null, short(d))); b.setAttribute("aria-label", d.name); return b; }));

  /* ---------- the men: head and shirt in front of a round light, which cuts him off at the bottom ---------- */
  const small = m => { const c = el("canvas"), q = c.getContext("2d"), g = q.createRadialGradient(44, 52, 4, 64, 76, 62); c.width = c.height = 128; try { g.addColorStop(0, "#7aa98f"); g.addColorStop(1, "#467560"); q.fillStyle = g; q.beginPath(); q.arc(64, 72, 54, 0, 7); q.fill(); q.beginPath(); q.rect(0, 0, 128, 72); q.arc(64, 72, 54, 0, Math.PI); q.clip(); const k = 252 / FIG.body(m, m.lg).H; FIG.draw(q, m, "stand", {lg:m.lg, size:120, x:62, y:FIG.body(m, m.lg).H * k + 8, k}); } catch (_) {} return c; };
  const pick = async m => { AR.buzz(10); if (m.id !== "me" && !m.ht){ const [q] = await FIG.learn([m]).catch(() => [m]); m = Object.assign({}, q, {name:m.name || q.name}); } o.men = [m].concat(o.men.slice(1).filter(w => keyOf(w) !== keyOf(m))); if (!STARS.concat(hot, o.who).some(q => keyOf(q) === keyOf(m))) o.who.unshift(m); change("man"); };
  function rowWho(){
    const most = 14, cur = o.men[0], had = new Set(), list = o.who.concat(hot, STARS).filter(m => m && !had.has(keyOf(m)) && had.add(keyOf(m))).slice(0, most), any = btn("", "dn-w dn-w--any", () => search()); any.append(ico("search"), el("span", null, "Anybody"));      /* in the sheet the field above it does that */
    if (cur && !list.some(m => keyOf(m) === keyOf(cur))){ list.unshift(cur); list.length = Math.min(list.length, most); }      /* the order stays: a row that jumps under the thumb is no row */
    if (whos.dataset.k === list.map(keyOf).join()) { [...whos.children].forEach(n => n.dataset.k && n.setAttribute("aria-pressed", String(n.dataset.k === keyOf(cur)))); return; } whos.dataset.k = list.map(keyOf).join();
    const me = btn("", "dn-w", () => { const n = nameOf(); if (n === "Me") return search("friend"); AR.shut(); pick(guy(n)); }); me.append(small(guy("ME")), el("span", null, "A friend")); me.setAttribute("aria-label", "A friend with his name on the shirt");
    whos.replaceChildren(any, ...list.map(m => { const b = btn("", "dn-w", () => { AR.shut(); pick(m); }); b.dataset.k = keyOf(m); b.append(small(m), el("span", null, m.last)); b.setAttribute("aria-label", m.name + (m.hot ? ", " + m.hot : "")); b.setAttribute("aria-pressed", String(m === cur || keyOf(m) === keyOf(cur))); return b; }), me);
  }
  let lists = null; const all = () => lists || (lists = Promise.all(["nfl", "nba"].map(g => AR.api("players", {league:g}, 36e5).then(d => d.rows.map(r => ({id:String(r[0]), name:r[1], last:cut(r[1]), t:r[2] || "", num:r[3], pos:r[4], fame:r[5] || 0, lg:g}))).catch(() => []))).then(a => { const l = a[0].concat(a[1]).sort((p, q) => q.fame - p.fame); if (!l.length) lists = null; return l; }));
  const plain = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, "");
  function search(kind, done){
    const take = done || pick, i = el("input", "dn-in"), out = h("div", "dn-found"); i.type = "text"; i.autocomplete = "off"; i.autocapitalize = "words"; i.spellcheck = false; i.enterKeyHint = "go"; i.maxLength = 30; i.placeholder = kind === "friend" ? "Your friend's name" : "Kelce, Wemby, or a friend"; i.setAttribute("aria-label", "A player or a friend's name"); let turn_ = 0;
    const row = (m, sub) => { const b = btn("", "dn-f", () => { AR.shut(); take(m); }); b.append(small(m), h("span", null, el("b", null, m.lg === "man" ? m.name : m.name), el("small", null, sub))); return b; };
    const draw = async () => { const my = ++turn_, q = plain(i.value).trim(); if (!done && kind !== "friend" && !q){ out.replaceChildren(whos); return; } home(); const n = DB.name(i.value), f = n && n.length > 1 ? row(guy(n), "A friend, with his name on the shirt") : null; if (kind === "friend" && !q){ out.replaceChildren(...["Jake", "Maya", "Grandma"].map(z => row(guy(z), "On a white shirt"))); return; }
      if (!lists) out.replaceChildren(...[1, 2, 3].map(() => el("div", "dn-f skel"))); const L = kind === "friend" ? [] : await all(); if (my !== turn_) return; const w = q.split(" ").filter(Boolean), hit = (q ? L.filter(m => { const z = plain(m.name).split(" "); return w.every(a => z.some(b => b.startsWith(a))); }) : L).slice(0, 7);
      const rows = hit.map(m => row(m, (m.t ? ART.team(m.t, m.lg).nick || m.t : "No team") + (m.num ? ", number " + m.num : ""))); if (f) rows.splice(3, 0, f);      /* the friend has to be in sight, however many Drews there are */
      out.replaceChildren(...rows, ...(!hit.length && !f ? [h("div", "none", STK.empty("search"), el("h3", null, "Nobody by that name"), el("p", null, "Check the letters. Or type a friend."))] : [])); };
    i.oninput = draw; i.onkeydown = e => { if (e.key === "Enter"){ e.preventDefault(); const b = out.querySelector("button"); if (b) b.click(); } }; shows(kind === "friend" ? "Which friend?" : "Who dances?", h("div", "dn-q", ico("search"), i), out); draw(); if (matchMedia("(pointer:fine)").matches || kind === "friend") i.focus();
  }

  /* ---------- the words and who dances with him, the places ---------- */
  function wordsBox(){
    words = lines(); const i = el("input", "dn-in"), chips = h("div", "dn-ts", ...words.concat("").map(t => { const b = btn(t || "No words", "dn-t", () => { o.t = t; i.value = ""; AR.buzz(8); change("words"); up(); }); b.dataset.t = t; b.setAttribute("aria-pressed", String(t === o.t)); return b; }));
    i.type = "text"; i.maxLength = DB.LINE; i.placeholder = "Your own line"; i.autocomplete = "off"; i.enterKeyHint = "done"; i.setAttribute("aria-label", "Your own line over his head, 44 letters"); if (o.t && !words.includes(o.t)) i.value = o.t; let z = 0; i.oninput = () => { clearTimeout(z); z = setTimeout(() => { const t = DB.line(i.value); if (i.value.trim() && !t) return AR.toast("Grandma reads this too.", true); o.t = t; change("words"); }, 350); }; i.onkeydown = e => { if (e.key === "Enter"){ i.blur(); setTimeout(up, 380); } };
    const men = h("div", "dn-men", ...o.men.map((m, j) => { const b = btn("", "dn-w" + (j ? "" : " is-first"), () => { if (!j) return; o.men.splice(j, 1); change("man"); }); b.append(small(m), el("span", null, m.last), j ? ico("x") : ""); b.setAttribute("aria-label", j ? "Send " + m.name + " home" : m.name); return b; }), o.men.length < 5 ? (b => { b.append(ico("plus"), el("span", null, "Add one")); return b; })(btn("", "dn-w dn-w--any", () => search("", async m => { if (o.men.some(w => keyOf(w) === keyOf(m))) return AR.toast("He is on the stage already."); if (m.id !== "me" && !m.ht) [m] = await FIG.learn([m]).catch(() => [m]); o.men = o.men.concat(m).slice(0, 5); change("man"); up(); }))) : null);
    $("dn-more").replaceChildren(h("div", "dn-b", el("h2", null, "The words"), chips, i), h("div", "dn-b", el("h2", null, "Who else?"), el("p", "sub", "Up to five in one row. One of them is always late."), men));
  }
  const rowSpots = () => spots.replaceChildren(...DB.SPOTS.map(k => { const c = el("canvas"), b = btn("", "dn-p", () => { AR.shut(); o.s = k; AR.buzz(8); change("place"); }); c.width = 348; c.height = 244; b.dataset.k = k; b.append(c, el("span", null, DA.PLACES[k].name)); b.setAttribute("aria-pressed", String(k === o.s)); return b; }));
  let seenAll = false; const sights = () => { if (seenAll) return; seenAll = true; [...spots.children].forEach((b, j) => setTimeout(() => DA.spot(b.firstChild, DB.SPOTS[j]), j * 20)); };

  /* ---------- the button: it makes the video, then it sends it ---------- */
  const takes = f => { try { return !!navigator.canShare && navigator.canShare({files:[f]}); } catch (_) { return false; } }, R = 2 * Math.PI * 15;
  const main = btn("", "btn is-go btn--loud btn--wide dn-main", () => main.go()), side = h("div", "dn-side2"), chat = h("div", "dn-dare"); let sent = null;
  const halt = () => { if (ctl) ctl.abort(); ctl = null; film = null; made = null; box.classList.remove("is-film"); };
  const poster = async () => { const c = el("canvas"); c.width = 720; c.height = 1280; const s = DA.show(setup(), 1); s.draw(c.getContext("2d"), POSE[o.d], 0, 1280, true); s.free(); const q = el("canvas"); q.width = 720; q.height = 1280; q.getContext("2d").drawImage(c, 0, 0); return q; };
  /* one button for the link, the whole time. Its picture is drawn when nothing changed for a second and a half */
  let calmZ = 0, ripe = false; const link = AR.shareBtn("", "btn dn-link", {text:() => says() + (o.t ? " " + o.t : ""), get url(){ return full(); }, pic:async () => ripe && o.men.length ? poster() : null}); link.setAttribute("aria-label", "Send the link"); const soon = () => { ripe = false; clearTimeout(calmZ); calmZ = setTimeout(() => { ripe = true; if (!film) link.redraw(); }, 1500); };
  function go_(){
    if (!main.isConnected) $("dn-go").replaceChildren(main, side, chat); chat.replaceChildren(); main.classList.remove("is-new"); main.setAttribute("aria-disabled", "false");
    if (came && !touched && !made){ main.replaceChildren(ico("dice"), "Make your own"); main.go = () => search(); side.replaceChildren(); return; }
    if (made){ const f = made, ok = /mp4$/.test(f.name) && takes(f), save = () => { const a = el("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); AR.toast("Saved. Drop it in the chat."); };
      main.replaceChildren(ico(ok ? "send" : "out"), ok ? "Send the video" : "Save the video"); main.classList.add("is-new"); main.go = async () => { if (!ok) return save(); try { await navigator.share({files:[f], text:says() + "\n" + full()}); AR.snd("fly"); AR.toast("He is in the chat."); } catch (e) { if (e && e.name !== "AbortError") save(); } };
      const s2 = btn("", "btn dn-link", save); s2.append(ico("out")); s2.setAttribute("aria-label", "Save the video"); side.replaceChildren(...(ok ? [s2] : []), link); const D = AR.dare({k:"dance", say:says(), to:url().slice(6)}); if (D) chat.append(D); return; }
    const can = window.CLIP ? CLIP.can() : "?"; main.replaceChildren(ico(can ? "tv" : "send"), can ? "Make the video" : "Send the picture"); main.go = () => can ? record() : link.click(); side.replaceChildren(link);
  }
  async function record(){
    if (film) return; if (window.CLIP) CLIP.wake(); const my = ctl = new AbortController(); film = {}; touched = true; const ring = el("span", "dn-ring"); main.replaceChildren(ring, el("span", null, "Making it")); main.setAttribute("aria-disabled", "true"); AR.buzz(14); AR.speak && AR.speak("Making the video. Eight seconds.");
    try {
      await need("/clip.js"); CLIP.wake(); if (!CLIP.can()) throw new Error("NoFilm"); tune.stop(); box.classList.add("is-film"); await Promise.all(["700 100px ExileHead", "700 30px ExileText"].map(f => document.fonts.load(f)));
      const c = el("canvas"), s = DA.show(Object.assign(setup(), {calm:false}), 1), d = DB.of(o.d), m = o.men[0]; c.width = 720; c.height = 1280; let left = "";
      const f = await CLIP.make({canvas:null, w:720, h:1280, ms:DB.SECS * 1000, bits:4e6, signal:my.signal, name:"exile-" + plain(m.last).replace(/ /g, "-") + "-" + o.d, draw:(t, q) => { q.setTransform(1, 0, 0, 1, 0, 0); s.draw(q, t * 2, 0, 1280, true); blit(q.canvas); }, sound:(ac, out, at) => DA.music(ac, out, at, d.mood, d.hits), on:k => { ring.style.setProperty("--k", k.toFixed(3)); const n = String(Math.max(1, Math.ceil(DB.SECS * (1 - k)))); if (n !== left) ring.textContent = left = n; }});
      s.free(); if (my !== ctl) return; film = null; made = f; if (window.CNT) CNT.done("dance"); box.classList.remove("is-film"); AR.buzz(25); AR.snd("coin"); AR.speak && AR.speak("Your video is ready"); go_(); again(); PAGE.file = f;
    } catch (e) { if (my !== ctl || e.name === "AbortError") return; film = null; ctl = null; box.classList.remove("is-film"); go_(); again(); AR.toast("No video on this phone right now. The picture and the link work.", true); main.replaceChildren(ico("send"), "Send the picture"); main.go = () => link.click(); }
  }
  /* what is being made stands in the middle of the stage, all of it, on plain dark green */
  const blit = c => { const W = cv.width, H = cv.height, y = Math.round(V.bar * V.k), h_ = H - y, w = Math.min(W, h_ * 9 / 16), q = w * 16 / 9; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = "#0e2119"; x.fillRect(0, 0, W, H); x.drawImage(c, (W - w) / 2, y + (h_ - q) / 2, w, q); };

  /* ---------- the buttons on the stage ---------- */
  const dice = btn("", "dn-ib", () => { const L = DB.DANCES.filter(d => d.k !== o.d), P = DB.SPOTS.filter(s => s !== o.s), W = words.filter(t => t !== o.t); o.d = L[Math.random() * L.length | 0].k; o.s = P[Math.random() * P.length | 0]; o.t = W[Math.random() * W.length | 0] || ""; AR.snd("coin"); AR.buzz(16); change("dance"); }); dice.append(ico("dice")); dice.setAttribute("aria-label", "Surprise me");
  $("dn-over").append(h("div", "dn-ibs", spk, dice)); const step = n => { const L = DB.DANCES, i = L.findIndex(d => d.k === o.d); dance(L[(i + n + L.length) % L.length].k); }; 
  /* ---------- on the beat. A tap on him is the next dance; whoever taps in time cuts the show like a pro, and the row gets hot. It talks where his line stands ---------- */
  const pulse = el("i", "dn-pulse"), shout = h("p", "dn-shout"), HEAT = {4:"Heating up", 8:"On fire", 12:"Real DJ stuff", 16:"Who are you?", 24:"Get an agent"}; let row = 0, miss = 0, taps = 0, cryZ = 0, idleZ = 0, top = store.get("dance_beat") || 0; pulse.setAttribute("aria-hidden", "true"); shout.setAttribute("role", "status"); $("dn-over").append(el("i", "dn-glow"), pulse, shout, bub);
  const cry = (t, sub, cls, ms, n) => { clearTimeout(cryZ); shout.className = "dn-shout"; shout.replaceChildren(el("b", null, t), n ? el("i", null, n) : "", sub ? el("small", null, sub) : ""); void shout.offsetWidth; shout.className = "dn-shout is-on" + (cls ? " " + cls : ""); cryZ = setTimeout(() => { shout.className = "dn-shout"; }, ms || 900); };
  /* the ring at his feet closes on every beat (a beat is half a second), so it works without the music too */
  const ring = () => { if (CALM.matches) return; pulse.classList.remove("is-on"); pulse.style.top = Math.round((1010 - V.top) * box.clientWidth / 720) + "px"; void pulse.offsetWidth; pulse.style.animationDelay = Math.round(-((performance.now() - t0 + 5000) % 500)) + "ms"; pulse.classList.add("is-on"); };
  const over_ = () => { clearTimeout(idleZ); if (row > 2){ const rec = row > top; if (rec){ top = row; store.set("dance_beat", top); AR.snd("win", {vol:.6}); AR.confetti(50); } cry(rec ? "New best" : "Row over", rec ? "in a row. Beat that." : "in a row. Your best is " + top + ".", rec ? "is-hot" : "", 2000, row); } row = 0; box.classList.remove("is-hot"); };
  const onHim = () => {
    if (film) return; if (CALM.matches) return step(1);      /* he stands still, so there is no beat to hit */
    const b = beatNow() - .08, n = Math.round(b), off = b - n, first = !taps++; step(1); ring(); if (first || n < 1 || n > 8){ row = 0; if (top < 4) cry("Now on the beat", "Tap when the ring closes.", "", 1600); return; }      /* the first tap, or a long break: from here on it counts */
    clearTimeout(idleZ); if (Math.abs(off) > .27){ if (row > 2) return over_(); row = 0; box.classList.remove("is-hot"); if (miss++ < 2) cry(off > 0 ? "A bit late" : "A bit early", "", "is-off", 700); return; }      /* whoever only looks through the dances hears that twice and then never again */
    row++; miss = 0; const hot = row >= 4; box.classList.toggle("is-hot", hot); AR.snd(row in HEAT ? "crowd" : "pop", {pitch:row in HEAT ? 1 : .9 + Math.min(12, row) * .05}); AR.buzz(row in HEAT ? [16, 30, 30] : 14); cry(HEAT[row] || (Math.abs(off) < .12 ? "Perfect" : "On the beat"), row > 1 ? "in a row" : "", hot ? "is-hot" : "", 0, row > 1 ? row : 0); idleZ = setTimeout(over_, 2600);
  };
  if (!top) setTimeout(() => { if (!taps && !film && !document.hidden && !CALM.matches){ ring(); cry("Tap him", "On the beat.", "", 2400); } }, 3200);      /* nobody finds a beat game that nobody mentions: once, on the first visit */
  cv.addEventListener("click", onHim);

  /* ---------- the first second ---------- */
  const PAGE = window.DANCE = {get o(){ return o; }, get url(){ return full(); }, get made(){ return made; }, change, one, beat:beatNow, record, file:null, set clock(b){ t0 = performance.now() - b * 500; }};
  async function begin(){
    rowMoves(); rowSpots(); const day = AR.day(), born = performance.now(), kept = store.get("dance_hot"), same = !!kept && kept.day === day, learnHot = () => AR.api("hot", {league:AR.league()}, 300e3).then(d => { hot = (d.over || []).slice().sort((a, b) => b.run - a.run).slice(0, 5).map(r => ({id:String(r.pid), name:r.name, last:cut(r.name), t:r.t || "", num:r.num, pos:r.pos, lg:d.league || AR.league(), hot:AR.plural(r.run, "good night") + " in a row"})); }).catch(() => {});
    let first = null; if (link0.p === "me") first = guy(link0.n || nameOf()); else if (link0.p){ first = STARS.find(m => m.id === link0.p && m.lg === link0.lg); if (!first) [first] = await FIG.learn([{id:link0.p, lg:link0.lg}]).catch(() => []); if (!first || !first.name) first = null; }
    if (same){ hot = kept.l || []; if (!first && kept.m) first = kept.m; } if (!first) first = STARS[Math.floor(AR.rng("dance man " + day)() * STARS.length)];
    let more = []; if (link0.more.length){ more = (await FIG.learn(link0.more).catch(() => [])).filter(m => m.name); }
    if (!STARS.some(m => keyOf(m) === keyOf(first))) o.who.push(first); o.men = [first].concat(more); o.t = o.t || (link0.quiet ? "" : lines()[more.length > 1 ? 1 : AR.rng("dance words " + day)() * 4 | 0]);
    try { await Promise.race([document.fonts.load("700 100px ExileHead"), nap(900)]); } catch (_) {} fit(); change("init"); $("dn").removeAttribute("aria-busy"); requestAnimationFrame(tick);
    if (window.ResizeObserver) new ResizeObserver(() => { fit(); one(); }).observe(box); if (window.IntersectionObserver) new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }, {threshold:.05}).observe(box);
    /* who was the hottest last night: he opens the page next time, today he stands first in the row */
    const later = window.requestIdleCallback ? f => requestIdleCallback(f, {timeout:1500}) : f => setTimeout(f, 600); later(() => { const mine = (store.get("stars") || []).filter(m => m && m.id).slice(0, 5); if (mine.length) FIG.learn(mine.map(m => ({id:m.id, lg:m.league, name:m.name}))).then(L => { o.who = L.filter(m => m.name && m.t).concat(o.who); rowWho(); }).catch(() => {});      /* the men somebody follows stand first */
      need("/clip.js").then(() => { if (!made && !film) go_(); }).catch(() => {}); if (!same && !came) learnHot().then(async () => { if (!hot.length) return; const [m] = await FIG.learn([hot[0]]).catch(() => []); if (m && m.ht){ hot[0] = Object.assign({}, hot[0], m, {name:hot[0].name, last:hot[0].last}); store.set("dance_hot", {day, m:Object.assign({}, hot[0], {B:undefined}), l:hot.map(z => Object.assign({}, z, {B:undefined}))}); if (!touched && !film && performance.now() - born < 4000){ o.men = [hot[0]]; change("init"); return; } } rowWho(); }); });
  }
  addEventListener("keydown", e => { if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || document.querySelector("dialog[open]") || (e.target.closest && e.target.closest(".about,.top"))) return; if (film) return; if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1); else return; e.preventDefault(); });
  begin();
})();
