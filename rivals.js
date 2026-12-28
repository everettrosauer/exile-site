/* Chat against chat (/rivals), the page: two groups, one scoreboard, a fight night. The match, who leads and all the sentences are in rivals-brain.js (RV), together with the store and the live link.
     The way through    start (pick your group) > sent (the link is out) > called (the other chat opens it) > fight (picks, live, counted, the island), and back to fight with the next board, by itself
     Links              /rivals#r=<code><key> is live (room.js). No server, or a phone that can not do it: /rivals#1<everything>, and people send it back
     Which side I am on   the match holds a short hash of each group, my phone compares it with the groups of my login. Neither? Then you watch
     My numbers         come from my own answer of the function knockout (load), go into the match (RV.tell) and nowhere else. The names in "your corner" never leave this phone
     ring(f) is drawn once per screen, then set() changes only what is new: digits flip, the bar moves, a crest gets hit. So nothing jumps while games are on */
(function(){
  "use strict";
  if (!window.EX || !window.AR || !window.RV || !document.getElementById("rv")) return;
  const {$, el, call} = EX, {h, btn, ico, store, plural} = AR, KEY = "rivals", main = $("rv"), box = $("rv-box"), nap = ms => new Promise(ok => setTimeout(ok, ms)), calm = () => AR.CALM.matches, snd = (k, o) => { try { AR.snd(k, o); } catch (_) {} }, now = () => RV.sec(), RM = window.ROOM && ROOM.on ? ROOM : null, iso = s => new Date(s * 1000).toISOString();
  const svg = RV.svg, SAMPLE = [{n:"Sunday Crew", c:"4f"}, {n:"The Basement", c:"28"}];

  /* ---------- crests ---------- */
  const {quest:Q, bang, crest} = RV;
  const flag = () => svg("0 0 60 78", "rv-flag", '<path d="M10 4V76" stroke="#0A1440" stroke-width="10" stroke-linecap="round"/><path d="M10 4V76" stroke="#E0A566" stroke-width="5" stroke-linecap="round"/><path class="rv-flag__c" d="M13 7Q26 0 36 7T57 6V35Q46 42 36 35T13 36Z" fill="#fff" stroke="#0A1440" stroke-width="4.500" stroke-linejoin="round"/>');
  /* both of them in one picture, for the chat */
  function duo(a, b, sad){
    const s = svg("0 0 320 160", "rv-duo", ""), at = (n, x, y, w, r, more) => { n.setAttribute("x", 0); n.setAttribute("y", 0); n.setAttribute("width", w); n.setAttribute("height", w); const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("transform", `translate(${x} ${y}) rotate(${r} ${w / 2} ${w / 2})`); if (more) g.setAttribute("opacity", more); g.append(n); s.append(g); };
    if (sad){ const f = flag(); at(a, 38, 0, 150, -4); at(b, 206, 52, 92, 14); f.setAttribute("x", 268); f.setAttribute("y", 8); f.setAttribute("width", 48); f.setAttribute("height", 62); s.append(f); } else { at(a, 14, 8, 142, -8); at(b, 164, 8, 142, 8); at(bang(), 121, 41, 78, 0); } return s;
  }

  /* ---------- who holds this phone: the login, the groups, and my own answers of the function knockout ---------- */
  const W = {known:false, inn:false, groups:[], me:null, S:{}, at:{}, err:null}, ask = (sp, body) => call("knockout", Object.assign({action:"load"}, sp === "nba" ? {sport:"nba"} : {}, body || {}), true);
  async function load(sp, gid){
    const inn = !!(await EX.token().catch(() => null)); let s; try { s = await ask(sp, inn && gid ? {group:gid} : {}); } catch (e) { W.err = e; if (!inn){ W.known = true; W.inn = false; } throw e; }
    W.err = null; W.known = true; W.inn = !!s.me; W.me = s.me; W.groups = s.groups && s.groups.length ? s.groups : s.group ? [{id:s.group.id, name:s.group.name, players:s.group.players}] : []; if (s.now) AR.skew = Date.parse(s.now) - Date.now(); W.S[sp] = Object.assign(W.S[sp] || {}, {board:s.board, next:s.next}); if (s.group){ W.S[sp][s.group.id] = s; W.at[sp + s.group.id] = Date.now(); RV.tell(s); }
    if (window.EXILE.setSignedIn && s.me) window.EXILE.setSignedIn(true); return s;
  }
  const mine = (sp, gid) => gid && W.S[sp] && W.S[sp][gid] || null, board = sp => W.S[sp] && W.S[sp].board || null, next = sp => W.S[sp] && W.S[sp].next || null;
  /* my group in this match, or null */
  const sideOf = f => { const r = RV.rec(f.id) || {}, k = RV.side(f, r.gid); if (k) return {k, gid:r.gid}; const g = W.groups.find(g => RV.side(f, g.id)); if (!g) return {k:null, gid:null}; RV.put(f.id, {gid:g.id}); return {k:RV.side(f, g.id), gid:g.id}; };
  const meIn = gid => { const g = W.groups.find(x => x.id === gid); return g && {gid:g.id, name:g.name, seed:RV.seedOf(g.id), m:g.players}; };

  /* ---------- the screen ---------- */
  let turn = 0, at = null, up = null, timer = 0, R = null;      /* at: the match that stands there. up: takes in what is new. R: its ring */
  let stand = ""; const addr = (url, push) => { try { history[push ? "pushState" : "replaceState"]({rv:1}, "", url); } catch (_) {} stand = location.href; };
  function show(view, ...kids){
    if (at && (view === "start" || view === "wall")){ RV.untie(at); at = null; } up = null; clearTimeout(timer); const my = ++turn; main.dataset.view = view; main.setAttribute("aria-busy", "false"); AR.fill("rv-note"); const held = box.contains(document.activeElement); box.replaceChildren(...kids.flat().filter(Boolean)); if (my > 1) scrollTo(0, 0); const t = box.querySelector("h1"); if (t && (my > 2 || held)){ t.tabIndex = -1; t.focus({preventScroll:true}); } return () => my === turn;
  }
  const big = (label, small, fn, i) => { const b = btn("", "btn btn--loud is-go rv-go", fn); b.append(h("span", "", i ? ico(i) : null, label)); if (small) b.append(el("small", null, small)); return b; }, ctl = (...k) => h("div", "rv-ctl", ...k);
  const goTo = (label, small, href, i) => { const a = h("a", "btn btn--loud is-go rv-go", h("span", "", i ? ico(i) : null, label), small ? el("small", null, small) : null); a.href = href; return a; };
  const note = (t, s) => { const x = btn("", "rv-x", () => AR.fill("rv-note")); x.setAttribute("aria-label", "Close"); x.append(ico("x")); AR.fill("rv-note", h("div", "pan rv-note", STK.empty("oops"), h("div", "", el("h2", null, t), el("p", null, s)), x)); AR.speak(t + ". " + s); };

  /* ---------- the ring: two halves in the colors of the crests, two crests that crash, two scoreboards ---------- */
  function digits(){
    const n = h("b", "rv-dig"), cells = []; let had = null; n.setAttribute("aria-hidden", "true");
    return {n, set(t){ t = t === null ? "" : String(t); if (t === had) return false; const first = had === null, was = had; had = t; if (!t){ n.replaceChildren(el("i", "is-q", "?")); cells.length = 0; return false; }
      if (cells.length !== t.length){ cells.length = 0; n.replaceChildren(...[...t].map(c => { const i = el("i", c === "." ? "is-dot" : c === "/" ? "is-of" : "", c); cells.push(i); return i; })); return false; }
      let k = 0; [...t].forEach((c, i) => { const x = cells[i]; if (x.textContent === c) return; if (first || calm() || document.hidden || !x.animate){ x.textContent = c; return; } const a = x.animate([{transform:"rotateX(0)"}, {transform:"rotateX(-90deg)"}], {duration:120, delay:70 * k++, easing:"ease-in"}); a.onfinish = a.oncancel = () => { x.textContent = c; x.animate([{transform:"rotateX(90deg)", filter:"brightness(1.9)"}, {transform:"rotateX(-16deg)", offset:.65}, {transform:"none", filter:"none"}], {duration:260, easing:"ease-out"}); }; });
      if (k) snd("flip", {vol:.4}); return !first && parseFloat(t) > parseFloat(was); }};
  }
  const lit = (p, m) => { const n = h("span", "rv-pips"); n.setAttribute("aria-hidden", "true"); if (m > 12){ n.classList.add("is-bar"); n.style.setProperty("--v", p / m * 100 + "%"); return n; } for (let i = 0; i < m; i++) n.append(el("i", i < p ? "is-in" : "")); return n; };
  /* f: the match, k: the side that stands on the left (mine, or the one that asked) */
  function ring(f, k, o){
    o = o || {}; const L = k || "a", O = RV.foe(L), S = {l:f[L], r:f[O]}, top = h("div", "rv-tags"), one = x => { const s = S[x], d = digits(), say = el("span", "sr"), inn = h("span", "rv-in"), nm = names(s ? s.n : "Your chat?"); return {d, say, inn, nm, n:h("div", "rv-cor is-" + x, nm, d.n, say, inn)}; }, l = one("l"), r = one("r");
    const cl = h("span", "rv-c is-l", crest(S.l)), cr = h("span", "rv-c is-r", crest(S.r)), pit = h("div", "rv-pit", h("div", "rv-air", h("div", "rv-air__in", h("i", "rv-rays"), cl, cr, bang(), h("span", "rv-white", flag())))), tug = h("div", "rv-tug", el("i"), el("b")), n = h("section", "rv-ring", el("i", "rv-ring__l"), el("i", "rv-ring__r"), el("i", "rv-ring__z"), top, pit, h("div", "rv-cors", l.n, r.n), tug); [pit, tug].forEach(x => x.setAttribute("aria-hidden", "true"));
    RV.dye(main, S.l && S.l.c, S.r && S.r.c); if (o.big) n.classList.add("is-big");
    const hit = x => { const c = x === "l" ? cl : cr; if (calm()) return; c.classList.remove("is-hit"); void c.offsetWidth; c.classList.add("is-hit"); n.classList.remove("is-bump"); void n.offsetWidth; n.classList.add("is-bump"); };
    /* v: RV.view turned so that l is on the left. t: tags */
    return {n, S, pit, hit, set(v, tags, still){ const a = v ? v[L] : null, b = v ? v[O] : null; if (tags) top.replaceChildren(...tags.filter(Boolean)); const pre = !!v && v.pre, txt = x => !x ? null : pre ? x.p + "/" + x.m : RV.num(x.avg), got = [l.d.set(txt(a)), r.d.set(txt(b))];      /* before kickoff the scoreboard counts who has picked */ if (!still){ if (got[0]) hit("r"); if (got[1]) hit("l"); }
      [[l, a, S.l], [r, b, S.r]].forEach(([c, x, s]) => { const m = x ? x.m : s ? s.m : 0, p = x ? x.p : 0; c.say.textContent = x && !pre ? RV.num(x.avg) + " right picks per person" : ""; c.inn.replaceChildren(...(!s ? [el("small", null, "Who dares?")] : !v ? [el("small", null, plural(m, "friend"))] : [...(x && !pre ? [Object.assign(el("small", "rv-per", "right picks per person"), {ariaHidden:"true"})] : []), lit(p, m), h("small", "", el("b", null, String(p)), " of " + m + (pre ? " in" : " picked"))])); });
      const w = x => x ? pre ? x.p / x.m : x.avg : 0, s = w(a) + w(b), z = s ? Math.max(.12, Math.min(.88, w(a) / s)) : .5; tug.style.setProperty("--x", z * 100 + "%"); n.classList.toggle("is-l-up", w(a) > w(b) + 1e-9); n.classList.toggle("is-r-up", w(b) > w(a) + 1e-9); }};
  }
  /* a name in one line, or in two of about the same length when it is a long one */
  function names(t){ const w = t.split(" "), cut = t.length > 12 && w.length > 1 ? w.slice(1).map((_, i) => [w.slice(0, i + 1).join(" "), w.slice(i + 1).join(" ")]).sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length))[0] : [t], L = cut.map(x => AR.big("", x)), em = Math.max(...L.map(x => Number(x.style.getPropertyValue("--em")))); L.forEach(x => x.style.setProperty("--em", em)); return h("span", "rv-nm" + (L.length > 1 ? " is-two" : ""), ...L.flatMap((x, i) => i ? [" ", x] : [x])); }

  /* ---------- the start ---------- */
  const steps = () => h("ol", "rv-steps", ...[["Call them out", "One link to a friend over there", STK.megaphone()], ["Everybody picks 3", "Forget it and you get 0", STK.guy("panic", "rv7")], ["Losers get the island", "Until the next board", isle(SAMPLE[1])]].map(([a, b, x]) => h("li", "", h("span", "rv-steps__a", x), el("b", null, a), el("small", null, b))));
  /* the island with a crest on it, and the white flag */
  function isle(s){ const n = h("span", "rv-isle", STK.island([], 1), h("span", "rv-isle__c", crest(s)), flag()); n.setAttribute("aria-hidden", "true"); return n; }
  const demo = [[7, 6, 6], [8, 6, 6], [8, 6, 9], [9, 6, 10], [10, 6, 10]].map(([a, , b]) => [a, b]);
  function sampleOf(i){ const T = 1.79e9, f = {id:"sample", sp:"nfl", t:T, a:Object.assign({h:"aaaa", m:6, at:T, u:T, r:[0, 0], w:{x16:{k:null, r:[T + 9, 6, 5, demo[i][0] * 2, 3, 0]}}}, SAMPLE[0]), b:Object.assign({h:"bbbb", m:7, at:T, u:T, r:[0, 0], w:{x16:{k:null, r:[T + 9, 7, 7, demo[i][1] * 2, 4, 0]}}}, SAMPLE[1]), bd:{x16:["Week 16", T, T + 9e3, T + 9e4]}}; return {f, v:RV.view(f, "x16", T + 99)}; }
  function start(){
    const sp0 = AR.league(), P = {sp:sp0, gid:EX.q.get("g") || store.get("ko_group") || ""}, s = sampleOf(0), rg = ring(s.f, "a"); rg.set(s.v, [AR.tag([el("i", "livedot"), "Sample fight"])], true); const hero = h("header", "rv-hero", el("h1", null, "Your chat vs theirs"), h("p", "sub", "Most right picks per person wins.", el("span", null, " Forgot to pick? You get 0."))); rg.n.prepend(hero); rg.n.classList.add("is-demo");
    const who = h("div", "rv-who"), go = big("Challenge another chat", "One link. They bring their group", () => pick()), list = h("div", ""), on = RV.all().some(x => x.f.b && x.r.gid), here = show("start", rg.n, on ? ctl(list, go, who, wars(), steps(), fine()) : ctl(go, who, list, wars(), steps(), fine())); let i = 0; rg.n.classList.toggle("is-short", on);      /* fights of your own? Then those, not the sample */
    if (!calm() && !on) (async () => { while (here()){ await nap(2600); if (document.hidden || scrollY > innerHeight * .8) continue; i = (i + 1) % demo.length; if (here()) rg.set(sampleOf(i).v); } })();
    const pick = async () => { if (!W.known){ go.disabled = true; await load(P.sp, P.gid).catch(() => {}); go.disabled = false; } if (W.err && !W.groups.length) return AR.toast(oops(W.err), true); if (!W.inn) return pop(null); if (!W.groups.length) return pop(true); make(P.sp, W.groups.some(g => g.id === P.gid) ? P.gid : W.groups[0].id); };
    const draw = () => { if (!here()) return; const G = W.groups; if (G.length && !G.some(g => g.id === P.gid)) P.gid = G[0].id; AR.fill(list, fights(P.gid)); if (!G.length) return AR.fill(who); AR.fill(who, h("div", "rv-pick", ...G.map(g => { const b = btn("", "rv-chip", () => { P.gid = g.id; store.set("ko_group", g.id); draw(); snd("tick"); }); b.append(CREST.svg(g.id, {n:g.players}), el("span", null, g.name)); b.setAttribute("aria-pressed", String(g.id === P.gid)); return b; })), AR.leagues(P.sp, k => { P.sp = k; })); };
    draw(); load(P.sp, P.gid).then(draw, draw); if (EX.q.get("go") && !start.gone){ start.gone = true; pick(); }
  }
  /* more than two chats is another page */
  const wars = () => { const a = h("a", "rv-wars", h("span", "rv-wars__c", ...["9z", "28", "c3"].map(c => crest({c}))), h("span", "", el("b", null, "More than two? House wars"), el("small", null, "Up to 16 chats on one wall")), ico("next")); a.href = "/wars"; return a; };
  const fine = () => h("p", "rv-fine", ico("lock"), "They see your group's name and four numbers. Never who you are.");
  const oops = e => String(e && e.message || "That did not load.").replace(/^Could not reach the server\. /, "");
  /* no login, or no group: both ways lead to a group, and back here */
  function pop(inn, wait){
    wait = wait || {u:"#go", n:"", sp:AR.league(), had:W.groups.map(g => g.id)}; const away = btn("", "btn btn--wide btn--loud is-go rv-go", () => { RV.wait(wait); location.href = "/knockout?start=1" + (wait.sp === "nba" ? "&league=nba" : ""); }); away.append(h("span", "", ico("bolt"), "Start a group"), el("small", null, "20 seconds. Then you come back here"));
    AR.sheet(inn ? "You need a chat first" : "Who are you fighting for?", h("div", "kart rv-kart", duo(crest(SAMPLE[0]), Q())), el("p", "sub", inn ? "A group is your chat on Exile. Everybody picks 3. Your score is the right picks per person." : "In a group already? Log in, and your crest is in the ring."), h("div", "rv-two", away, inn ? null : btn("I'm in a group. Log in", "btn btn--wide btn--ghost", () => AR.login({title:"Log in", fresh:false, done:() => location.reload()}))));
  }
  /* the match is made on the tap, and the live link right after it, before anybody needs the share button */
  function make(sp, gid){
    const old = RV.mine(gid, sp), idle = old.find(x => !x.f.b && !x.r.sent && x.r.boss); if (!idle && RV.mine(gid).length >= RV.MOST) return AR.toast("Six fights at once is enough. Finish one first.", true); let id = idle && idle.id;
    if (!id){ const me = meIn(gid), f = RV.start(sp, me, now()); id = f.id; RV.put(id, {t:RV.pack(f), gid, boss:true, at:Date.now()}); if (mine(sp, gid)) RV.tell(mine(sp, gid)); } if ((RV.wait() || {}).u === "#go") RV.wait(null); AR.league(sp); snd("horn"); addr(RV.url(id), true); open_(id);
  }
  const fights = (gid, not) => { const L = RV.all().filter(x => x.id !== not && (x.r.gid || x.f.b)).slice(0, 8); if (!L.length) return null; return h("section", "rv-list", el("h2", null, not ? "Your other fights" : "Your fights"), ...L.map(x => row(x))); };
  function row({id, r, f}){
    const k = RV.side(f, r.gid) || "a", v = RV.cur(f) && RV.view(f, RV.cur(f), now()), L = RV.line(f, RV.side(f, r.gid), now()), a = h("a", "rv-row", h("span", "rv-row__c", crest(f[k]), crest(f[RV.foe(k)])), h("span", "rv-row__t", el("b", null, f.b ? f[k].n + " vs " + f[RV.foe(k)].n : f.a.n + " vs ?"), el("small", null, L.t)), f.b && v ? h("span", "rv-row__n n", RV.num(v[k].avg), el("i", null, ":"), RV.num(v[RV.foe(k)].avg)) : ico("next")); a.href = RV.url(id); return a;
  }

  /* ---------- one match ---------- */
  const tried = new Set(), dry = id => { const Y = RV.tied(id); return !(Y && Y.live) && (!Y || tried.has(id) || !(RV.rec(id) || {}).boss); };      /* dry: no live link, so the address has to carry it */
  function open_(id, room, got){
    const f = RV.of(id); if (!f) return start(); at = id; RV.put(id, {at:Date.now()}); const Y = RV.tie(id, () => { if (at === id) draw(true); }, room, got);
    if (Y){ Y.most = 8000; if (!Y.live && (RV.rec(id) || {}).boss) Y.make().then(ok => { tried.add(id); if (at !== id) return; if (ok) addr(RV.url(id)); draw(); }); }
    draw(); if (!W.known || !mine(f.sp, (RV.rec(id) || {}).gid)) look(id).then(() => { if (at === id) draw(); }); else pace();
  }
  /* my own side again: with the login, my group in this match */
  async function look(id){ const f = RV.of(id); if (!f) return; try { if (!W.known) await load(f.sp, (RV.rec(id) || {}).gid); const s = sideOf(f); if (s.gid && (!mine(f.sp, s.gid) || Date.now() - (W.at[f.sp + s.gid] || 0) > 12e3)) await load(f.sp, s.gid); else if (!s.gid && !board(f.sp)) await load(f.sp); const o = s.k && W.groups.find(g => RV.side(f, g.id) === RV.foe(s.k)); if (o && Date.now() - (W.at[f.sp + o.id] || 0) > 12e3) await load(f.sp, o.id);      /* in both chats? Then this phone brings both numbers */ } catch (_) {} pace(); }
  function pace(){ clearTimeout(timer); const id = at, f = id && RV.of(id); if (!f || document.hidden) return; const b = board(f.sp), live = b && b.status === "open" && AR.now() >= Date.parse(b.first_at), due = !b || b.status === "final"; timer = setTimeout(async () => { if (AR.busy || AR.open()) return pace(); await look(id); if (at === id) draw(true); }, live ? 40e3 : due ? 6e4 : 15e4); }
  document.addEventListener("visibilitychange", () => { if (document.hidden) return clearTimeout(timer); if (at) look(at).then(() => { if (at) draw(true); }); });

  /* which screen: drawn again only when it is another one, otherwise what stands there takes in the news */
  let stood = "", mineWas = ""; function draw(news){
    const f = RV.of(at); if (!f) return start(); const s = sideOf(f), lost = mineWas === f.id + "b" && !s.k && f.b; mineWas = f.id + (s.k || ""); if (lost){ RV.put(f.id, {gid:null}); stood = ""; setTimeout(faster, 60, f); } const view = !f.b ? (s.k === "a" ? "sent" : "called") : "fight", key = [f.id, view, s.k, f.b && f.b.h, f.a.c, f.b && f.b.c].join(); if (up && stood === key) return up(f, s, news); stood = key; ({sent, called, fight})[view](f, s, news);
  }
  const link = f => RV.url(f.id), dare = f => f.a.n + " says your chat is worse at " + RV.ball(f) + ". Prove it.", poster = f => ({over:"Fight night", title:"Your chat is worse at " + RV.ball(f), sub:f.a.n + " says so. Prove it.", sticker:duo(crest(f.a), Q()), tone:"blue"});
  const sharer = (label, cls, f, text, pic, done) => { const o = {text, get url(){ return link(RV.of(f.id) || f); }, poster:pic, done}, b = AR.shareBtn(label, cls, o); return b; };
  const lightOf = () => { const Y = RV.tied(at); return Y && Y.live ? ROOM.chip(Y, {live:"", saving:""}) : null; };

  function sent(f, s){
    const rg = R = ring(f, "a", {big:true}), cap = el("p", "sub"), b = sharer("Send the challenge", "btn btn--wide btn--loud is-go rv-send", f, () => dare(RV.of(f.id) || f), poster(f), () => { RV.put(f.id, {sent:true}); setTimeout(() => up && up(), 900); }), wait = h("div", "rv-wait"), both = h("div", "rv-yours"), here = show("sent", rg.n, ctl(h("header", "rv-head", el("h1", null, "Pick your victims"), cap), bubble(f), b, wait, h("div", "acts", act("cal", RV.unit(f) === "week" ? "One fight a week" : "Four nights a week", () => how(f)), act("x", "Take it back", () => away(f))), both, fights(s.gid, f.id)));
    rg.set(null, [AR.tag([STK.ball(f.sp), f.sp === "nba" ? "NBA" : "NFL"]), lightOf()], true); up = g => { const r = RV.rec(f.id) || {}; cap.textContent = r.sent ? "It is out. The moment they say yes, it starts right here." : "Send it to one friend in the other chat."; wait.replaceChildren(...(r.sent ? [el("i"), el("i"), el("i"), el("span", null, "Waiting for their answer")] : [])); wait.hidden = !r.sent; const G = W.groups.filter(x => RV.side(f, x.id) !== "a"); AR.fill(both, G.length ? btn("Are you in the other chat too?", "linkbtn", () => AR.sheet("Which one fights them?", el("p", "sub", "You are in both. Say yes for the other chat, and it starts now."), h("div", "rv-two", ...G.map(x => yes_(RV.of(f.id) || f, x))))) : null); }; up(f);
  }
  const act = (i, t, fn) => { const b = btn("", "act", fn); b.append(ico(i), el("span", null, t)); return b; };
  const bubble = f => { const n = h("figure", "rv-say_", h("span", "rv-say_c", crest(f.a)), h("blockquote", "", el("b", null, dare(f)), el("small", null, "joinexile.com"))); n.setAttribute("aria-label", "What they will see"); return n; };
  const how = f => AR.how("How it goes", [["users", "Your score is the right picks per person. Forgot to pick? You get 0."], ["cal", f.sp === "nba" ? "One fight a night: Monday, Wednesday, Friday and Sunday." : "One fight a week, with the knockout board."], ["send", "Everybody who opens the link sees both numbers move."], [STK.stamp("Exiled"), "The losing chat sits on the island until the next board."]]);
  const away = f => AR.sheet("Take it back?", el("p", "sub", "The link stops working for them, and you were never here."), h("div", "actions", btn("Take it back", "btn btn--danger", () => { RV.edit(f.id, g => { g.a.r = [now(), 1]; }); const id = f.id; AR.shut(); setTimeout(() => RV.drop(id), 1500); at = null; addr("/rivals"); start(); }), btn("Never mind", "btn btn--ghost", AR.shut)));

  /* the button of one group that can say yes, and what happens then */
  function yes_(f, g){
    const b = btn("", "rv-yes", () => { b.disabled = true; const me = meIn(g.id); let got = ""; if (AR.open()) AR.shut(); RV.put(f.id, {gid:g.id}); RV.edit(f.id, x => { got = RV.accept(x, me, now()); }); const s = mine(f.sp, g.id); if (s) RV.tell(s); store.set("ko_group", g.id); RV.wait(null); if (got === "late"){ RV.put(f.id, {gid:null}); draw(); return faster(f); } draw(); on_(f.id); if (!s) load(f.sp, g.id).then(() => { if (at === f.id) draw(true); }, () => {}); });
    b.append(CREST.svg(g.id, {n:g.players}), h("span", "", el("b", null, g.name), el("small", null, plural(g.players, "friend"))), h("i", "rv-yes__go", "It's on")); return b;
  }
  /* the other side opens the link */
  function called(f, s){
    const rg = R = ring(f, "a", {big:true}), who = h("div", "rv-yours"), here = show("called", rg.n, ctl(h("header", "rv-head", el("h1", "rv-dare", f.a.n + " says your chat is worse at " + RV.ball(f) + "."), el("p", "sub", "Prove it. Most right picks per person wins. Forgot to pick? You get 0.")), who, steps(), fine()));
    const tags = [AR.tag([ico("bolt"), "You got called out"], "ice"), AR.tag([STK.ball(f.sp), f.sp === "nba" ? "NBA" : "NFL"])]; if (RV.ran(f)){ rg.set(null, tags, true); up = () => {}; return AR.fill(who, el("h2", null, "They took it back."), el("p", "sub", "Cold feet. Now it is your turn."), goTo("Challenge another chat", "One link", "/rivals", "bolt")); }
    rg.set(null, tags, true); 
    up = () => { const wait = {id:f.id, u:location.hash, n:f.a.n, c:f.a.c, sp:f.sp, had:W.groups.map(g => g.id)};
      if (!W.known && !W.err) return AR.fill(who, el("div", "skel rv-sk"), el("div", "skel rv-sk")); const G = W.groups.filter(g => RV.side(f, g.id) !== "a"); if (!G.length){ if (!W.inn) return AR.fill(who, away_(wait), btn("I'm in a group. Log in", "btn btn--wide btn--ghost rv-in2", () => { RV.wait(wait); AR.login({title:"Log in", done:() => location.reload()}); })); return AR.fill(who, away_(wait)); }
      AR.fill(who, el("h2", null, "Which chat is yours?"), ...G.map(g => yes_(f, g)), btn("Another chat? Start a group", "linkbtn", () => { RV.wait(wait); location.href = "/knockout?start=1" + (f.sp === "nba" ? "&league=nba" : ""); })); }; up();
  }
  const away_ = wait => { const b = big("No group yet? 20 seconds", "Name your chat, then you come back here", () => { RV.wait(wait); location.href = "/knockout?start=1" + (wait.sp === "nba" ? "&league=nba" : ""); }, "bolt"); return b; };
  const faster = f => note("Another chat was faster", "One link, one fight. Watch this one, or call them out yourself.");
  function on_(id){ const f = RV.of(id); if (!f || !f.b) return; const s = sideOf(f), a = f[s.k || "a"], b = f[RV.foe(s.k || "a")]; AR.boom({title:"It's on", text:a.n + " vs " + b.n, art:[duo(crest(a), crest(b))], confetti:70}); }

  /* ---------- the fight ---------- */
  function fight(f, s, news){
    const k = s.k, L = k || "a", O = RV.foe(L), rg = R = ring(f, L), say = h("header", "rv-head", el("h1", "rv-line"), el("p", "sub")), cta = h("div", "rv-cta"), back = h("div", "rv-long"), clock = h("div", "rv-clock"), corner = h("section", "rv-corner"), tape = h("section", "rv-tape"), season = h("section", "rv-season"), acts_ = h("div", "acts"), more = h("div", "rv-more"), parts = new Map(); let had = null, ended = "", hold = "";
    const here = show("fight", rg.n, ctl(say, clock, cta, back, corner, tape, season, acts_, more)); const part = (n, sig, make) => { const t = JSON.stringify(sig); if (parts.get(n) === t) return; parts.set(n, t); if (sig === null){ n.hidden = true; n.replaceChildren(); return; } n.hidden = false; n.replaceChildren(...make().flat().filter(Boolean)); };
    up = (f, s, news) => {
      const b = RV.cur(f), v = b ? RV.view(f, b, now()) : null, ran = RV.ran(f), S = RV.season(f, now()), old = v && v.over && v.last < f.b.at, my = mine(f.sp, s.gid), g = my && my.group, C = g && v && my.board && my.board.id === b ? RV.corner(g) : null, me = my && my.me, nx = next(f.sp), win = v && v.over && !old ? (v.lead > 0 ? "a" : v.lead < 0 ? "b" : "") : "", shown = !!win && ((RV.rec(f.id) || {}).seen || []).includes(v.id); if (win && !ran && !shown && ended !== v.id && !calm()) hold = v.id;      /* the words wait until the floor has opened */
      const line = win && !ran && hold === v.id ? {t:"It's all counted.", s:"Watch the floor.", mood:""} : RV.line(f, k, now());
      const tally = S.a + S.b + S.ties > (v && v.over ? 1 : 0) ? S[L] + " to " + S[O] : ""; rg.set(old ? null : v || null, [v && !old ? AR.tag(v.name, "ice") : AR.tag("Next board", "ice"), v && v.on ? AR.tag([el("i", "livedot"), "Live"]) : v && v.over && !old ? AR.tag("Final") : null, tally ? AR.tag([ico("cup"), el("b", null, tally)]) : null, lightOf()], !news);
      const T = say.firstChild; if (T.textContent !== line.t){ T.replaceChildren(); AR.loud(T, line.t); if (news && had !== null) $("rv-voice").textContent = f[L].n + " " + (v ? RV.num(v[L].avg) : "0") + ", " + f[O].n + " " + (v ? RV.num(v[O].avg) : "0") + ". " + line.t; } say.lastChild.textContent = line.s; say.lastChild.hidden = !line.s; say.dataset.mood = line.mood; say.parentNode.classList.toggle("is-over", !!(v && v.over && !old)); rg.n.classList.toggle("is-ran", !!ran); rg.n.dataset.ran = ran ? (ran === L ? "l" : "r") : "";
      if (news && had && v && had.id === v.id){ const d = v[O].h - had[O].h, d2 = v[O].p - had[O].p; if (d > 0) AR.toast(f[O].n + (d === 1 ? " just hit." : " hit " + (Math.round(d * 10) / 10) + " more.")); else if (d2 > 0 && v.pre) AR.toast(plural(d2, "more pick", "more picks") + " over at " + f[O].n + "."); } had = v ? {id:v.id, a:v.a, b:v.b} : {id:""};
      /* the clock: until the picks lock, or until the next board */
      const lock = v && v.pre ? v.first : 0, open = (!v || old || v.over) && nx && Date.parse(nx.opens) > AR.now() ? nx : null; part(clock, ran || (!lock && !open) ? null : [lock, open && open.opens, !!v], () => lock ? [ico("clock"), el("span", null, "Picks lock in"), AR.count(el("b", "n"), iso(lock), () => setTimeout(() => at && draw(true), 1200))] : [ico("cal"), el("span", null, (v && v.over && !old ? "Again: " : "") + open.name + " opens in"), AR.count(el("b", "n"), open.opens, () => look(at))]);
      /* what to do now */
      const bd = my && my.board, canPick = !!(bd && bd.status === "open" && bd.lines.filter(l => !AR.shut_(l)).length >= 3), lazy = me && canPick && !me.picks.length, zz = C ? C.sleep.filter(r => !r.me) : []; part(cta, ran ? ["ran", ran === k] : [k, !!lazy, canPick && zz.map(r => r.name), !!(v && v.over && !old), v && v.over ? [v.a.avg, v.b.avg] : 0, W.known && W.inn, f.b.n], () => {
        if (ran) return ran === k ? [big("No wait, we are back", "Take the flag down", () => { RV.edit(f.id, g => { g[k].r = [now(), 0]; }); draw(); }), btn("Challenge another chat", "btn btn--wide btn--ghost", () => { addr("/rivals", true); start(); })] : [k ? again() : null];
        if (!k) return [W.known && !W.inn ? btn("I'm in one of these. Log in", "btn btn--wide btn--loud is-go rv-send", () => AR.login({title:"Log in", done:() => location.reload()})) : null, big("Start your own fight", "Your chat against another one", () => { addr("/rivals", true); start(); }, "bolt")];
        const pickIt = lazy ? (() => { const a = goTo("Pick your 3", "Right now you are a zero for everybody", "/knockout" + (f.sp === "nba" ? "?league=nba" : ""), "cup"); a.addEventListener("click", () => store.set("ko_group", s.gid)); return a; })() : null, wake = canPick && zz.length ? nudge(f, g, zz, lazy) : null;
        if (v && v.over && !old) return [sharer("Send the result", "btn btn--wide btn--loud is-go rv-send", f, () => resultText(RV.of(f.id) || f, k), resultPic(f, k, v), null)]; return [pickIt, wake, !pickIt && !wake ? tell(f, k, true) : null]; });
      part(back, k && !ran && dry(f.id) ? [k, RV.link(f)] : null, () => [el("p", null, "This link is not live right now. Send it over after every change, then they see your number."), sharer("Send it to " + f[O].n, "btn btn--wide btn--ghost rv-back", f, () => { const g = RV.of(f.id) || f, b = RV.cur(g), v = b && RV.view(g, b, now()); return g[k].n + (v && v.on ? " is at " + RV.num(v[k].avg) + ". And you?" : " says it is on."); }, {over:"Fight night", title:f.a.n + " vs " + f.b.n, sub:"Most right picks per person wins.", sticker:duo(crest(f.a), crest(f.b)), tone:"blue"})]);
      part(corner, !C || ran || (v && v.pre && !C.sleep.length) ? null : [C.best && [C.best.r.id, RV.num(C.best.by)], C.worst && [C.worst.r.id, RV.num(C.worst.by)], C.sleep.map(r => r.id), v && v.pre, v && v.over], () => corner_(C, v));
      part(tape, !v || old ? null : [v.a, v.b, S.avg, S.best, L].map(x => typeof x === "object" && x ? JSON.stringify(x, (q, z) => q === "t" ? 0 : z) : x), () => tape_(f, v, S, L));
      part(season, S.L.length ? [S.L.map(x => [x.id, x.w, x.a.avg, x.b.avg]), L] : null, () => season_(f, S, L));
      part(acts_, ran ? null : [k], () => k ? [act("users", "Show the code", () => { const Y = RV.tied(f.id); if (window.ROOM && Y) ROOM.show(Y, {title:f.a.n + " vs " + f.b.n, line:"Point a phone at it and watch the fight."}); else EX.share({url:link(f)}); }), act("info", "How it works", () => how(f)), act("door", "Run away", () => run(f, k))] : [act("info", "How it works", () => how(f)), act("send", "Send it on", () => EX.share({text:f.a.n + " vs " + f.b.n + ". " + RV.line(f, null, now()).t, url:link(f)}))]);
      part(more, [f.id, RV.all().map(x => x.id + x.r.at + x.r.t.length)], () => [stale(f, v, O, k), fights(s.gid, f.id)]);
      if (win && !ran){ const mark = v.id; if (ended !== mark){ ended = mark; end(rg, f, L, win, shown, v, k, here).then(() => { if (!hold) return; hold = ""; if (here()) up(RV.of(f.id) || f, s); }); if (!shown) RV.put(f.id, {seen:((RV.rec(f.id) || {}).seen || []).concat(mark).slice(-6)}); } } else if (ended){ ended = ""; stood = ""; draw(); }
    }; up(f, s);
  }
  const again = () => big("Find somebody braver", "Challenge another chat", () => { addr("/rivals", true); start(); }, "bolt");
  const tell = (f, k, loud) => sharer("Tell your chat", loud ? "btn btn--wide btn--loud is-go rv-send" : "btn btn--wide btn--ghost", f, () => { const g = RV.of(f.id) || f, y = g[RV.foe(k)].n; return "We are fighting " + y + ". " + RV.line(g, k, now()).t + " Forgot to pick? That is a 0 for all of us."; }, {over:"Fight night", title:f.a.n + " vs " + f.b.n, sub:"Forgot to pick? That is a 0 for all of us.", sticker:duo(crest(f[k]), crest(f[RV.foe(k)])), tone:"blue"});
  /* the ones of ours who have not picked. The link goes to our own group, not to the match */
  function nudge(f, g, zz, soft){ const n = zz.map(r => AR.first(r.name)), b = btn("", "btn btn--wide btn--loud rv-wake" + (soft ? " btn--ghost" : " is-go"), () => EX.share({text:AR.names(n, 4) + ". " + (n.length > 1 ? "You are zeros" : "You are a zero") + " for all of us, and " + f[RV.foe(RV.side(f, g.id))].n + " is laughing. Pick 3.", url:AR.invite(g.code, f.sp === "nba")})); b.append(h("span", "guys", ...zz.slice(0, 3).map(r => AR.guy(r, "sleep"))), n.length === 1 ? "Wake up " + n[0] : "Wake up " + n.length + " sleepers"); return b; }
  function corner_(C, v){
    const one = (x, cls, mood, t) => { const n = h("div", "rv-man " + cls, AR.guy(x.r, mood), h("div", "", el("b", null, x.r.me ? "You" : AR.first(x.r.name)), el("small", null, t)), h("span", "n", (x.by > 0 ? "+" : "−") + RV.num(Math.abs(x.by)))); return n; }, you = x => x.r.me, z = C.sleep, L = [];
    if (C.best) L.push(one(C.best, "is-up", "smug", you(C.best) ? "are carrying this" : "is carrying you")); if (C.worst) L.push(one(C.worst, "is-low", C.worst.r.picked ? "sad" : "sleep", (you(C.worst) ? "are" : "is") + (C.worst.r.picked ? " costing " + (you(C.worst) ? "them" : "you") : " asleep. That costs"))); if (!L.length && !z.length) return [el("p", "rv-fine", "Nobody has hit or missed yet. Everybody is a genius.")];
    return [el("h2", null, "Your corner"), h("div", "rv-men", ...L), z.length && !(z.length === 1 && C.worst && C.worst.r.id === z[0].id) ? h("div", "rv-zz", h("span", "guys", ...z.slice(0, 5).map(r => AR.guy(r, "sleep"))), h("p", "", el("b", null, AR.names(z.map(r => r.me ? "You" : AR.first(r.name)), 4)), v && v.pre ? (z.length > 1 || z[0].me ? " have" : " has") + " not picked yet." : (z.length > 1 || z[0].me ? " are" : " is") + " a zero.")) : null];
  }
  function tape_(f, v, S, L){
    const O = RV.foe(L), A = v[L], B = v[O], many = S.L.length > 1, rows = [["Friends", A.m, B.m], ["Picked", A.p, B.p], ["Hits", A.h, B.h], v.over ? null : ["Still open", A.o, B.o], many ? ["Average, all " + RV.unit(f) + "s", S.avg[L], S.avg[O], 1] : null, many ? ["Best " + RV.unit(f), S.best[L] && S.best[L].avg, S.best[O] && S.best[O].avg, 1] : null].filter(Boolean), t = (x, d) => d ? RV.num(x || 0) : String(Math.round(x * 10) / 10);
    return [el("h2", null, "Tale of the tape"), h("dl", "rv-tp", ...rows.map(([n, a, b, d]) => { const m = Math.max(a, b, d ? .5 : 1), r = h("div", "", el("dt", null, n), h("dd", "is-l" + (a > b ? " is-up" : ""), el("i"), el("b", "n", t(a, d))), h("dd", "is-r" + (b > a ? " is-up" : ""), el("i"), el("b", "n", t(b, d)))); r.style.setProperty("--a", a / m); r.style.setProperty("--b", b / m); return r; }))];
  }
  function season_(f, S, L){
    const O = RV.foe(L), a = S[L], b = S[O], t = a === b ? "All even, " + a + " to " + b : Math.max(a, b) + " to " + Math.min(a, b) + " for " + f[a > b ? L : O].n; return [el("h2", null, t), h("ol", "rail rv-weeks", ...S.L.slice().reverse().map(x => h("li", x.w === L ? "is-won" : x.w ? "is-lost" : "", x.w ? crest(f[x.w]) : bang("rv-tie"), el("small", null, x.name), h("b", "n", RV.num(x[L].avg) + " : " + RV.num(x[O].avg)))))];
  }
  /* how old their numbers are. Said out loud, because only their own phones can bring new ones */
  function stale(f, v, O, k){ if (!k || !v || !v.on) return null; const t = v[O].t, m = Math.round((now() - t) / 60); return v[O].seen && m < 15 ? null : h("p", "rv-fine", ico("clock"), v[O].seen ? f[O].n + " last looked " + (m < 90 ? m + " minutes" : Math.round(m / 60) + " hours") + " ago. Their number moves when they do." : "Their number comes as soon as somebody over there looks."); }
  const run = (f, k) => { RV.edit(f.id, g => { g[k].r = [now(), 1]; }); snd("whistle"); draw(); scrollTo({top:0, behavior:calm() ? "auto" : "smooth"}); AR.toast("You ran. " + f[RV.foe(k)].n + " can see it."); };
  const resultText = (f, k) => { const b = RV.cur(f), v = RV.view(f, b, now()), w = v.lead > 0 ? "a" : v.lead < 0 ? "b" : ""; return !w ? "Dead even: " + RV.num(v.a.avg) + " each. Again next " + RV.unit(f) + "." : f[w].n + " beats " + f[RV.foe(w)].n + ", " + RV.num(v[w].avg) + " to " + RV.num(v[RV.foe(w)].avg) + ". Enjoy the island."; };
  const resultPic = (f, k, v) => { const w = v.lead > 0 ? "a" : v.lead < 0 ? "b" : ""; return w ? {over:v.name, title:f[w].n + " wins", big:RV.num(v[w].avg) + " : " + RV.num(v[RV.foe(w)].avg), sub:f[RV.foe(w)].n + " sits on the island.", sticker:duo(crest(f[w]), crest(f[RV.foe(w)]), true), tone:"gold"} : {over:v.name, title:"Dead even", big:RV.num(v.a.avg) + " : " + RV.num(v.b.avg), sub:f.a.n + " and " + f.b.n + ", again next " + RV.unit(f) + ".", sticker:duo(crest(f.a), crest(f.b)), tone:"blue"}; };

  /* ---------- the end of a board: the floor opens under the losers. After that they sit on the island, with the flag, until the next board ---------- */
  async function end(rg, f, L, win, seen, v, k, here){
    const lose = RV.foe(win), side = win === L ? "r" : "l", n = rg.n, sea = h("div", "rv-sea", isle(f[lose]), h("p", "", AR.loud(el("b"), f[lose].n + (k === lose ? ", you got exiled." : " got exiled.")), el("small", null, "Until the next board"))), crown = h("span", "rv-crown", STK.crown()), doors = h("i", "rv-doors", el("i"), el("i")); rg.pit.append(doors); n.dataset.lost = side; rg.pit.querySelector(side === "l" ? ".is-r" : ".is-l").append(crown);
    if (seen || calm()){ n.classList.add("is-end", "is-drop", "is-isle"); n.append(sea); return; }
    n.classList.add("is-end"); await nap(900); if (!here()) return; snd("whistle"); n.classList.add("is-shake"); await nap(900); if (!here()) return; n.classList.add("is-drop"); snd("lose"); AR.buzz([30, 50, 90]); await nap(1150); if (!here()) return; n.append(sea); n.classList.add("is-isle"); snd("stamp"); if (win === k || !k) AR.confetti(130); await nap(300); if (here()) AR.speak(f[win].n + " wins. " + f[lose].n + " got exiled.");
  }

  /* ---------- the ways in ---------- */
  const wall = (t, s, ...b) => show("wall", h("div", "pan none rv-wall", STK.empty("oops"), el("h1", null, t), el("p", null, s), h("div", "actions", ...b))), fresh = () => btn("Start a fight", "btn is-go btn--loud", () => { addr("/rivals"); start(); });
  async function through(r){
    const known = RM && !r.cut && RV.all().find(x => { const q = RM.has(KEY, x.id); return q && q.code === r.code && q.key === r.key; }); if (known) return open_(known.id); const got = window.ROOM ? await ROOM.open(r, KEY) : {no:"off"}, f = got.text ? RV.open(got.text) : null;
    if (!f){ const no = got.no || "cut", w = RV.wait(); if (w && w.u === location.hash && no !== "net" && no !== "many") RV.wait(null); const [a, b] = window.ROOM ? ROOM.why(no) : ["This phone can not open it", "Open the link in Safari or Chrome."]; return wall(a, b, no === "net" || no === "many" ? btn("Try again", "btn is-go", () => through(r)) : fresh()); }
    const had = RV.of(f.id); RV.put(f.id, {t:RV.pack(had ? RV.join(had, f) : f)}); open_(f.id, r, got);
  }
  function route(){
    const r = window.ROOM && ROOM.at(), u = location.hash; stand = location.href; if (at){ RV.untie(at); at = null; } stood = ""; if (r) return through(r);
    if (/^#1/.test(u)){ const f = RV.unlink(u); if (!f) return wall("Half a link", "It got cut off on the way. Ask for it again and tap the whole thing.", fresh()); const had = RV.of(f.id), both = had ? RV.join(had, f, true) : f, nu = had && !had.b && both.b; RV.put(f.id, {t:RV.pack(both)}); open_(f.id); if (nu) on_(f.id); return; }
    const w = RV.wait(); if (w && w.u !== "#go" && w.p !== "/wars" && !EX.q.get("g")){ if (RV.of(w.id) && RV.of(w.id).b) RV.wait(null); else { addr("/rivals" + w.u); return route(); } } start();
  }
  ["popstate", "hashchange"].forEach(e => addEventListener(e, () => { if (!AR.open() && location.href !== stand) route(); }));      /* one tap on a link fires both */
  let looked = 0; addEventListener("pointerdown", () => { const Y = at && RV.tied(at); if (Y && Y.live && Date.now() - looked > 2e4){ looked = Date.now(); Y.look(); } }, {passive:true});
  route();
})();
