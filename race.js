/* Race a friend: two to six phones play the same round at the same moment and see each other's score move. Loaded late, by a tap on "Race a friend" or by a link with a race in it. The rules are in race-brain.js (RB), the live link in room.js.
   A game takes part with one object, made by its page (threes.js and kick.js have it, about ten lines):
     AR.race = {k:"threes", name, path:"/threes", secs:60, step: the smallest number of points, best(), run:null,
       start(seed)   get the round ready, but nobody can play yet (3, 2, 1 runs on top of it). The same seed is the same round on every phone
       go()          the clock runs from now on
       home()}       back to the first screen of the game
   While a race is on AR.race.run is there: {left() seconds on the clock, score(n) every time the points change, done(n) instead of the page's own end screen}. The rivals of the page keep quiet that long.
   The page calls RACE.open(). This file is one layer over the game: lobby, count (3 2 1), play (only the bar on top), wait (I am done, the others still play), end.
     T       where we are: {view, N the room, me, Y the live link, solo: a round against Penny (its own small room, nobody else hears of it), n the round I am in, go when it began on this phone's own clock, mine}
     look()  after every word from the link and ten times a second in a round: decides what comes next. Everything on the screen comes from T and the room */
(function(){
  "use strict";
  const A = window.AR, G = A && A.race; if (!G || window.RACE) return;
  const {el} = EX, {h, btn, ico, store} = A, calm = () => A.CALM.matches, perf = () => performance.now(), nap = ms => new Promise(ok => setTimeout(ok, ms)), snd = (k, o) => { try { A.snd(k, o); } catch (_) {} };
  const WORDS = {threes:{title:"Threes", rule:"25 balls. 60 seconds. Same clock.", say:"1v1 me in threes. Same clock, no excuses."}, kick:{title:"The kick", rule:"60 seconds. 3 points a kick, double on fire.", say:"1v1 me in field goals. Same wind, same clock, no excuses."}, scramble:{title:"Scramble", rule:"Same tiny games. Three lives. Last one standing wins.", say:"1v1 me in Scramble. Same tiny games, three lives, no excuses."}}, W0 = WORDS[G.k] || {title:G.name, rule:G.secs + " seconds. Same clock.", say:"Race me. Same clock, no excuses."};
  const load = src => new Promise((ok, no) => { const css = /\.css(\?|$)/.test(src), n = el(css ? "link" : "script"); if (css){ n.rel = "stylesheet"; n.href = src; } else n.src = src; n.onload = ok; n.onerror = () => { n.remove(); no(new Error("no " + src)); }; document.head.append(n); });
  let B = null, ready = null; const need = () => ready = ready || Promise.all([load("/race.css"), window.RB ? 0 : load("/race-brain.js"), window.ROOM ? 0 : load("/room.js")]).then(() => { B = RB; }, e => { ready = null; throw e; });

  const T = {view:"", N:null, me:"", Y:null, solo:null, n:0, go:0, mine:null, saw:{}, seen:0, sent:0, had:null, sig:"", iv:0, was:{}}; let L = null;
  const world = () => T.solo ? T.solo.N : T.N, id = () => { const s = store.get("race") || {}; if (!/^[a-z0-9]{6}$/.test(s.me || "")){ s.me = B.code(6); store.set("race", s); } return s.me; }, myName = () => B.clean(A.first(store.get("ko_name") || ""));
  const myFace = () => { let f = store.get("call_face"); if (!f){ f = "f" + Math.floor(Math.random() * 46655).toString(36); store.set("call_face", f); } return f; }, myLook = () => { const l = A.look(); return Object.keys(l).length ? l : null; };
  const nm = p => p === T.me ? "You" : p === "penny" ? "Penny" : (world().m[p] || T.N.m[p] || {}).n || "Somebody", real = p => p === "penny" ? "Penny" : p === T.me ? myName() || "I" : nm(p), leads = p => p === T.me ? "You lead" : nm(p) + " leads", wins = p => p === T.me ? "You win" : nm(p) + " wins";
  const seats = () => B.seated(T.N).slice(0, B.MAX), meIn = () => seats().includes(T.me), friends = () => seats().filter(p => p !== T.me);

  /* ---------- who stands there ---------- */
  const PEN = {cheer:"smug", point:"smug", run:"flip", cry:"sad", dizzy:"panic", shrug:"sad", sleep:"sleep"}, HEAD = {cheer:[120.2, 92.800, -5], point:[112.8, 92.800, 5], run:[136.7, 94.600, 0], cry:[120.2, 100.100, -4], dizzy:[116.500, 100.100, -10], shrug:[120.2, 97.400, 7], sleep:[123.800, 135, 12]};
  const face = (p, mood) => { if (p === "penny") return h("span", "guy", A.botFace ? A.botFace("penny", /sad|panic|dead/.test(mood || "") ? "sad" : undefined) : STK.penny("happy", true)); const m = T.N.m[p] || {x:p}; return A.guy({id:m.x, name:m.n, look:m.l}, mood || "happy"); };
  /* things from the closet on a body: the head with the hat lies on top, what hangs behind him lies behind the body. A tall hat makes the face in its drawing smaller, so the drawing
     grows until its face is as big as the one it covers. And the body takes its own hat off first, or two hats look out */
  const seat = f => { const u = f.querySelector("use"), d = u && document.getElementById((u.getAttribute("href") || "").slice(1)), m = d && /translate\((-?[\d.]+) (-?[\d.]+)\)(?: rotate\(0\))? scale\(([\d.]+)/.exec(d.innerHTML); return m ? m.slice(1).map(Number) : [100, 117, 1.625]; };
  const rise = f => { const [, y, s] = seat(f); return Math.max(0, Math.min(30, (y - 12) * 1.2395 / s - HEAD[f.dataset.pose][1])); };      /* how far a tall hat looks out above the body */
  const wear = f => { const [hx, hy, a] = HEAD[f.dataset.pose], [x, y, s] = seat(f), up = rise(f); f.style.cssText = `left:${(hx / 2.4).toFixed(2)}%;top:${(hy / 2.8).toFixed(2)}%;width:${(103.3 / s).toFixed(2)}%;transform-origin:${x / 2}% ${y / 2}%;transform:translate(${-x / 2}%,${-y / 2}%) rotate(${a}deg)`;
    if (f.parentNode && !f.classList.contains("is-behind")) f.parentNode.style.marginTop = up ? "calc(var(--rm)*" + (up / 280).toFixed(3) + ")" : ""; };
  const bald_ = id => { const to = id + "-bald", g = document.getElementById(id); if (!g || document.getElementById(to)) return g ? to : id; const c = g.cloneNode(true); c.id = to; c.querySelectorAll('g[transform^="rotate("]>g[transform$="scale(1.35)"]:last-child').forEach(q => q.remove());
    c.querySelectorAll('use[href^="#s-i-big-"]').forEach(u => u.setAttribute("href", "#" + bald_(u.getAttribute("href").slice(1)))); g.after(c); return to; };
  const bald = s => { const u = s.querySelector('use[href^="#s-big-"]'); if (u) u.setAttribute("href", "#" + bald_(u.getAttribute("href").slice(1))); return s; };
  const body = (p, pose) => { if (p === "penny") return h("span", "rc-body is-penny is-" + pose, STK.penny(PEN[pose] || "happy")); const m = T.N.m[p] || {x:p}, l = pose !== "sleep" && m.l && Object.keys(m.l).length ? m.l : null, big = STK.big(pose, m.x), n = h("span", "rc-body is-" + pose, l ? bald(big) : big);
    if (l){ const lay = (look, cls) => { const f = A.guy({id:m.x, name:m.n, look}, {cry:"sad", dizzy:"dead", shrug:"sad"}[pose] || "happy"); f.className = "guy rc-head" + cls; f.dataset.pose = pose; n.append(f); wear(f); }, top = Object.assign({}, l); delete top.b; lay(top, ""); if (l.b && l.b !== "none") lay({h:"none", x:"none", b:l.b}, " is-behind"); }
    return n; };
  document.addEventListener("exile:closet", () => { if (L) L.root.querySelectorAll(".rc-head").forEach(wear); });      /* the wardrobe came a moment later: the faces are drawn anew, so they are measured anew */
  const CHAIR = '<svg viewBox="0 0 200 240" aria-hidden="true"><g stroke-linejoin="round" stroke-linecap="round"><path d="M52 222 74 132M148 222 126 132M60 222 140 166M140 222 60 166" stroke="#0b1d15" stroke-width="19"/><path d="M52 222 74 132M148 222 126 132M60 222 140 166M140 222 60 166" stroke="#d5cfc1" stroke-width="9"/><path d="M40 122h120q10 0 9 11l-2 13q-1 9-11 9H44q-10 0-11-9l-2-13q-1-11 9-11z" fill="#f3efe3" stroke="#0b1d15" stroke-width="7"/><path d="M48 26q52-15 104 0 9 3 9 13v52q0 11-10 13-51 9-102 0-10-2-10-13V39q0-10 9-13z" fill="#fbf6eb" stroke="#0b1d15" stroke-width="7"/><path d="M57 38q43-11 86 0 5 1 5 7v41q0 6-6 7-42 7-84 0-6-1-6-7V45q0-6 5-7z" fill="#e3decf"/></g><text x="100" y="86" text-anchor="middle" font-family="ExileHead" font-weight="900" font-size="54" fill="#2e5a47">?</text></svg>';

  /* ---------- the layer ---------- */
  const mainBox = document.getElementById("main"), say = t => { if (L && L.say.textContent !== t) L.say.textContent = t; };
  function shell(){
    if (L) return; const x = btn("", "rc-ib", () => out()); x.append(ico("x")); x.setAttribute("aria-label", "Leave the race"); const sp = btn("", "rc-ib rc-spk", () => { if (window.SHELL && SHELL.sound){ SHELL.sound(!SHELL.sound()); lit(); } }), lit = () => { const on = !!(window.SHELL && SHELL.sound && SHELL.sound()); sp.setAttribute("aria-pressed", String(on)); sp.setAttribute("aria-label", "Sounds"); sp.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.700h3.200L11.600 6v12l-4.400-3.700H4z" fill="currentColor"/>' + (on ? '<path d="M14.900 9.300a4 4 0 0 1 0 5.400M17.500 6.900a7.400 7.400 0 0 1 0 10.200"/>' : '<path d="M15.300 9.800l4.500 4.500M19.800 9.800l-4.500 4.500"/>') + "</svg>"; }; lit();
    L = {chip:h("span", "rc-chip"), head:h("div", "rc-t"), stage:h("div", "rc-stage"), low:h("div", "rc-low"), bar:h("div", "rc-bar"), count:h("div", "rc-count"), hit:h("div", "rc-hit"), say:el("p", "sr")}; L.say.setAttribute("role", "status"); L.bar.hidden = L.count.hidden = true; L.hit.setAttribute("aria-hidden", "true"); L.count.setAttribute("aria-hidden", "true");
    L.page = h("div", "rc-page", h("div", "rc-bg", el("i", "rc-wall rc-wall--a"), el("i", "rc-wall rc-wall--b"), el("i", "rc-floor")), h("header", "rc-hd", x, L.chip, sp), L.head, L.stage, L.low); L.root = h("div", "rc", L.page, L.bar, L.count, L.hit, L.say); L.root.setAttribute("role", "dialog"); L.root.setAttribute("aria-label", "Race a friend"); document.body.append(L.root); document.body.classList.add("rc-on");
  }
  const view = v => { T.view = v; T.sig = ""; T.touch = perf(); if (!L) return; L.root.dataset.view = v; const play = v === "count" || v === "play"; if (!play) L.hit.className = "rc-hit"; L.page.hidden = play; L.bar.hidden = !play; L.count.hidden = !play; if (mainBox) mainBox.inert = v !== "play" && v !== "count"; document.body.classList.toggle("rc-play", play); };
  /* one part is only drawn again when its words changed, so nothing blinks and nobody loses the button under the thumb */
  const once = (node, key, make) => { if (node.dataset.k === key) return false; node.dataset.k = key; const at = document.activeElement, had = at && node.contains(at), typed = had && at.matches("input") ? at.value : null; node.replaceChildren(...[].concat(make()).filter(Boolean)); if (had){ const f = node.querySelector("input"), b = typed !== null && f || node.querySelector("button,input"); if (b){ if (b === f && typed !== null) f.value = typed; b.focus({preventScroll:true}); } } return true; };
  const loud = (t, fn, small) => { const b = btn("", "btn is-go btn--loud btn--wide rc-go", fn); b.append(el("span", null, t)); if (small) b.append(el("small", null, small)); return b; }, title = (big, small) => [el("h2", "rc-h", big), small ? el("p", "rc-sub", small) : null];
  const person = (p, pose, o) => { const n = h("div", "rc-p" + (p === T.me ? " is-me" : "") + (o && o.cls ? " " + o.cls : ""), el("i", "rc-disc"), body(p, pose), el("b", "rc-name", nm(p))); n.dataset.p = p; if (o && o.num !== undefined) n.prepend(h("b", "rc-num", String(o.num))); return n; }, chair = who => { const n = h("div", "rc-p is-chair", el("i", "rc-disc")), c = el("span", "rc-body"); c.innerHTML = CHAIR; n.append(c, el("b", "rc-name", who || "Your friend")); return n; };

  /* ---------- the link ---------- */
  const addr = u => { try { history.replaceState(history.state, "", u); } catch (_) {} }, link = () => { if (T.Y && T.Y.live) return T.Y.url(); const b = G.best ? G.best() : 0; return b ? A.dareUrl(b) : location.origin + G.path; };
  const push = () => { T.sent = perf(); if (T.Y) T.Y.push(); };
  function tie(room, got){
    if (T.Y) T.Y.stop(); T.Y = ROOM.sync({kind:"race", id:T.N.id, path:G.path, room, got, read:() => B.pack(T.N), long:link, news:() => { if (T.view) look(); },
      merge:t => { const x = B.unpack(t); if (!x || x.id !== T.N.id) return; const n = B.last(T.N), had = seats(); T.N = B.merge(T.N, x); const n2 = B.last(T.N); if (n2 > n) T.saw[n2] = perf(); friends().filter(p => !had.includes(p)).forEach(arrived); }});
    L.chip.replaceChildren(ROOM.chip(T.Y)); most();
  }
  /* how often this phone asks: every 1.2 seconds while a race runs, every 2.4 while two sit there and wait for GO, else the usual rhythm */
  const most = () => { if (T.Y) T.Y.most = /count|play|wait/.test(T.view) && !T.solo ? 1200 : T.N && (friends().length || T.solo) && perf() - T.touch < 6e5 ? 2400 : undefined; };
  const arrived = p => { T.new_ = T.new_ || new Set(); T.new_.add(p); snd("boom", {vol:.7}); setTimeout(() => snd("crowd"), 160); A.buzz([18, 40, 26]); if (T.view === "play" || T.view === "count") flash(nm(p) + " is in!", "gold"); else say(nm(p) + " is in."); };

  /* ---------- in and out ---------- */
  async function open(){
    if (T.view || T.busy) return; T.busy = true; const slow = setTimeout(() => A.toast("One second."), 700); try { await need(); } catch (_) { T.busy = false; clearTimeout(slow); return A.toast("No connection. One more tap.", true); } clearTimeout(slow); T.busy = false; T.me = id(); A.shut(); shell(); T.iv = T.iv || setInterval(tick, 100);
    const at = ROOM.at(); if (at) return comeIn(at); fresh();
  }
  function fresh(){ T.N = B.room(B.code(6), G.k); T.solo = null; T.saw = {}; T.over = T.rn = 0; T.ask = false; B.join(T.N, T.me, {n:myName(), x:myFace(), l:myLook()}, sec()); tie(); lobby(); make(); }
  const sec = () => Math.max(1, Math.round(A.now() / 1000));
  async function make(){ const y = T.Y; if (!ROOM.on){ T.off = true; return lobby(); } T.off = false; const ok = await y.make(); if (T.Y !== y) return; T.off = !ok; if (ok) addr(y.url()); L.chip.replaceChildren(ok ? ROOM.chip(y) : ""); if (T.view === "lobby") lobby(); }
  async function comeIn(at){
    view("lobby"); once(L.head, "come", () => title("Hold on", "Finding your friend.")); once(L.stage, "come", () => [chair(), chair("You")]); once(L.low, "come", () => []); shape(1);
    const got = await ROOM.open(at, "race"), x = got.text && B.unpack(got.text); if (T.view !== "lobby") return;
    if (!x){ const [t, s] = got.no ? ROOM.why(got.no) : ["That link is not for a race", "Ask for it again."]; once(L.head, "no", () => title(t, s)); once(L.stage, "no", () => [person0("shrug")]); once(L.low, "no", () => [got.no === "net" ? btn("Try again", "btn is-go btn--loud btn--wide", () => comeIn(at)) : loud("Start a new race", () => { addr(G.path); fresh(); }), btn("Just play", "btn btn--ghost btn--wide", bye)]); return; }
    if (x.k !== G.k && WORDS[x.k]){ location.replace("/" + x.k + location.hash); return; } T.N = x; T.solo = null; T.saw = {}; T.off = T.ask = false; T.over = T.rn = 0; const m = x.m[T.me]; tie(at, got);
    if (m && !m.o || myName()) return sit(myName() || m.n); lobby();
  }
  const beaten = seed => B.fool(seed) === "sleep" ? "sleep" : "shrug";      /* who lost shrugs or sleeps. No tears, no stars */
  const person0 = pose => h("div", "rc-p", el("i", "rc-disc"), h("span", "rc-body", STK.big(pose)));
  function sit(n){ if (n && !store.get("ko_name")) store.set("ko_name", n); if (B.join(T.N, T.me, {n:n || myName(), x:myFace(), l:myLook()}, sec())){ (T.new_ = T.new_ || new Set()).add(T.me); push(); snd("pop"); A.buzz(20); } else if (B.full(T.N, T.me)) A.toast("All six chairs are taken. You can watch."); T.view = "lobby"; look(true); }
  /* X. In the middle of a round it takes two taps: what counts then is the score so far */
  function out(){ if (T.view === "play" || T.view === "count"){ if (perf() - (T.x || -9e9) > 3000){ T.x = perf(); return flash("Tap X again to give up", "bad"); } if (T.mine && !T.solo && T.view === "play"){ T.mine.d = true; put(); } } bye(); }
  function bye(){
    const y = T.Y, N = T.N; if (N && y && y.live && B.leave(N, T.me)){ y.push(); setTimeout(() => { if (T.Y !== y) y.stop(); }, 4000); } else if (y) y.stop(); clearInterval(T.iv); T.iv = 0; T.Y = null; T.solo = null; G.run = null; T.view = ""; T.n = 0; T.new_ = null; if (L){ L.root.remove(); L = null; } if (mainBox) mainBox.inert = false; document.body.classList.remove("rc-on", "rc-play"); addr(G.path); G.home(); }

  /* two stand face to face, three to six on one stage, one waits for company */
  const shape = (n, more) => { L.root.dataset.n = Math.max(1, n + (more ? 1 : 0)); L.root.classList.toggle("is-duo", n === 2 && !more); L.root.classList.toggle("is-alone", n < 2); L.root.classList.toggle("is-many", n > 2 || n === 2 && !!more); };
  /* ---------- the lobby ---------- */
  const share = (t, cls) => A.shareBtn(t, cls, {text:() => W0.say, get url(){ return link(); }});
  function stand(l, more){ const key = l.join() + "|" + more + "|" + l.map(p => JSON.stringify(T.N.m[p] || p)).join(); once(L.stage, "lobby" + key, () => { const new_ = T.new_ || new Set(), k = l.map((p, i) => { const n = person(p, i ? "cheer" : "point", {cls:new_.has(p) ? "is-new" : ""}); return n; }); T.new_ = null; if (more) k.push(chair(l.includes(T.me) ? "" : "You"));      /* somebody who only opened the link: the empty one is his own */ return k; }); shape(l.length, more); }
  function lobby(){
    if (T.view !== "lobby") view("lobby"); most(); const N = T.N, l = seats(), n = B.last(N), on = n > (T.over || 0) && !!N.r[n] && !B.shut(N, n), mine = l.includes(T.me), order = mine ? [T.me].concat(l.filter(p => p !== T.me)) : l; stand(order, l.length < 2 || !mine && l.length < B.MAX); L.root.classList.remove("is-end");
    if (!mine){      /* somebody came through the link: a name, nothing else */
      const who = l.map(nm), full = B.full(N, T.me); once(L.head, "door" + who.join() + full + on, () => title(who.length ? A.names(who, 3) + (who.length > 1 ? " are" : " is") + (on ? " racing" : " waiting") : "Take a chair", on ? "Sit down. You're in the next one." : W0.rule)); once(L.low, "door" + full, () => { if (full) return [el("p", "rc-sub", "All six chairs are taken. You can watch."), btn("Just play", "btn btn--ghost btn--wide", bye)]; const i = el("input", "rc-in"), f = el("form", "rc-form"), b = loud("Race " + (who.length === 1 ? who[0] : "them")); b.type = "submit"; i.maxLength = 12; i.placeholder = "Your first name"; i.autocomplete = "given-name"; i.setAttribute("aria-label", "Your first name"); i.enterKeyHint = "go"; i.value = myName(); f.append(i, b); f.addEventListener("submit", e => { e.preventDefault(); const v = B.clean(i.value); if (!v){ i.focus(); return A.toast("A first name is enough.", true); } i.blur(); sit(v); }); return f; }); return; }
    const alone = l.length < 2, score = tallyLine(N, l), need_ = T.ask = T.ask || !myName();
    once(L.head, "in" + l.map(nm).join() + on + score + T.off, () => on ? title("They're already on", "You're in the next one. It starts by itself.") : alone ? title("Race a friend", W0.rule) : title(l.length === 2 ? "You vs " + nm(friends()[0]) : l.length + " in the race", score || W0.rule));
    once(L.low, ["in", alone, on, T.off, need_, !!(T.Y && T.Y.live), l.length >= B.MAX].join(), () => {
      if (on) return [h("div", "rc-live")]; const penny = btn("", "btn btn--wide rc-pen" + (T.off ? " is-go btn--loud" : ""), solo); penny.append(face("penny"), el("span", null, alone ? "Race Penny right now" : "Race Penny"));
      if (T.off) return [penny, share("Send it as a dare", "btn btn--ghost btn--wide"), el("p", "rc-note", "Live races are resting. Penny never does.")];
      const send = share(alone ? "Send the link" : "Bring more friends", "btn btn--wide" + (alone ? " is-go btn--loud" : " btn--ghost")); let form = null;
      if (need_){ const i = el("input", "rc-in"); i.maxLength = 12; i.placeholder = "Your first name"; i.autocomplete = "given-name"; i.setAttribute("aria-label", "Your first name, so your friend knows who it is"); i.value = myName(); const keep = () => { const v = B.clean(i.value); if (v && v !== myName()){ store.set("ko_name", v); if (B.join(T.N, T.me, {n:v, x:myFace(), l:myLook()}, sec())) push(); } }; i.addEventListener("change", keep); i.addEventListener("input", keep); send.addEventListener("click", e => { if (!B.clean(i.value)){ e.stopImmediatePropagation(); e.preventDefault(); i.focus(); i.classList.remove("is-no"); void i.offsetWidth; i.classList.add("is-no"); A.toast("Your first name, so they know who it is.", true); } }, true); form = i; }
      return alone ? [form, send, penny] : [loud("Go", () => start()), form, l.length < B.MAX ? send : null];
    });
    if (!on){ T.watch = null; return; } const box = L.low.querySelector(".rc-live"); if (box) chips(box, B.order(N, n)); if (!T.watch || T.watch.n !== n) T.watch = {n, at:perf()}; if (perf() - T.watch.at > (G.secs + B.GRACE) * 1000 || A.now() - N.r[n].s > 9e5){ B.close(N, n); T.over = n; push(); lobby(); }      /* a round everybody walked away from does not keep the room shut */
  }
  const tallyLine = (N, l) => { const w = B.tally(N), t = l.filter(p => w[p]); return t.length ? "Tonight: " + (l.length === 2 ? l : t).slice().sort((a, b) => (w[b] || 0) - (w[a] || 0)).map(p => nm(p) + " " + (w[p] || 0)).join(", ") : ""; };
  const chips = (box, l) => { const k = l.map(o => o.p).join(); if (box.dataset.w !== k){ box.dataset.w = k; box.replaceChildren(...l.map(o => { const n = h("span", "rc-c", face(o.p), el("b", null, "0"), el("small", null, nm(o.p))); n.dataset.p = o.p; return n; })); } l.forEach(o => roll(box.querySelector('[data-p="' + o.p + '"] b'), o.sc)); };
  const roll = (n, to) => { if (!n) return; const was = Number(n.dataset.v || 0); if (was === to) return; n.dataset.v = to; A.roll(n, was, to); n.classList.remove("is-up"); void n.offsetWidth; n.classList.add("is-up"); };

  /* ---------- a round ---------- */
  const start = () => { if (T.view !== "lobby" && T.view !== "end") return; if (!T.N || !meIn()) return; const n = B.go(T.N, A.now() + B.LEAD); T.saw[n] = perf(); push(); A.buzz(16); look(true); };
  function solo(){ const s = T.solo || {N:B.room("solo", G.k)}; if (!s.N.m.penny){ s.N.m[T.me] = Object.assign({}, T.N.m[T.me]); s.N.m.penny = {c:1, n:"Penny", x:"penny", o:0, j:1}; } s.H = B.house(G.step, G.secs); T.solo = s; const n = B.go(s.N, A.now() + 2500); begin(n); }
  /* is this round for me? It just came in over the link, or the clock says it is about to start. Not when somebody is far into it already */
  const forMe = n => { const N = T.N, r = N.r[n]; if (!r || !meIn() || B.shut(N, n) || r.p[T.me] || B.far(N, n, T.me) > 6 || n <= (T.over || 0)) return false; const d = r.s - A.now(), just = T.saw[n] !== undefined && perf() - T.saw[n] < 2500 && !(T.woke && T.saw[n] - T.woke < 2500); return just || d > -2000 && d < 9000; };
  function begin(n){
    const r = world().r[n], d = r.s - A.now(); T.n = n; if (!T.solo) T.rn = n; T.ask = false; T.go = perf() + (d > 1300 && d < 9000 ? d : 2600); T.mine = {sc:0, w:0, d:false}; T.was = {}; T.late = 0; T.shown = ""; T.sent = 0; T.had = -1; T.res = null; T.end = null; A.shut(); view("count"); most(); L.bar.dataset.k = ""; L.hit.className = "rc-hit";
    G.run = {left:() => Math.max(0, G.secs - (perf() - T.go) / 1000), score(v){ const m = T.mine; if (!m || m.d || v === m.sc) return; m.sc = v; m.w = Math.max(.1, (perf() - T.go) / 1000); bar(); send(); }, done(v){ const m = T.mine; if (!m || m.d) return; if (v !== m.sc){ m.sc = v; m.w = (perf() - T.go) / 1000; } m.d = true; G.run = null; put(); T.doneAt = perf(); setTimeout(() => { if (T.view === "play") waiting(); }, 350); }};
    G.start((T.solo ? "penny" + Math.random() : T.N.id) + " " + n); bar(); say("Get ready."); tick();
  }
  /* what I did so far, into the room. Not more often than the link can take from all of us together: 90 a minute, so every 2.5 seconds for two and slower for more. The end goes out at once */
  const put = () => { const m = T.mine, N = world(); if (!m) return; B.play(N, T.n, T.me, {d:m.d, t:Math.max(0, (perf() - T.go) / 1000), sc:m.sc, w:m.w}); T.had = m.sc; if (!T.solo) push(); }, send = () => { const m = T.mine; if (!m || T.view !== "play" || m.d) return; const q = perf() - T.sent, gap = Math.max(2500, B.inn(world(), T.n).length * 900); if (T.solo ? T.had !== m.sc : T.had !== m.sc && q > gap || q > 1e4) put(); };
  /* everybody in this round with the newest numbers: mine from here, the others from the link. Who sits there but has not written yet stands at 0 */
  const table = () => { const N = world(), l = B.order(N, T.n).filter(o => o.p !== T.me), m = T.mine; if (!T.solo && T.view !== "wait" && T.view !== "end") friends().forEach(p => { if (!l.some(o => o.p === p)) l.push({p, d:false, t:0, sc:0, w:0, none:true}); }); if (T.solo && !l.length) l.push({p:"penny", d:false, t:0, sc:0, w:0}); if (m) l.push({p:T.me, d:m.d, t:0, sc:m.sc, w:m.w}); return l.sort(B.rank); };

  /* the bar: faces and numbers that roll. Two: me, the clock, you. More: everybody in order, the clock on the right */
  function bar(){
    if (!L || L.bar.hidden) return; const l = table(), duo = l.length === 2, me = l.find(o => o.p === T.me), them = l.filter(o => o.p !== T.me), key = duo ? "2" + them[0].p : l.map(o => o.p).join(); L.bar.classList.toggle("is-duo", duo);
    if (L.bar.dataset.k !== key){ const old = {}; L.bar.querySelectorAll("[data-p]").forEach(n => { old[n.dataset.p] = n; }); L.bar.dataset.k = key; L.bar.dataset.n = l.length; const x = L.bar.querySelector(".rc-ib") || btn("", "rc-ib", out); if (!x.firstChild){ x.append(ico("x")); x.setAttribute("aria-label", "Give up"); } const c = L.clk = L.bar.querySelector(".rc-clk") || el("b", "rc-clk", String(G.secs)), one = o => { if (old[o.p] && old[o.p].classList.contains("rc-c--duo") === duo) return old[o.p]; const v = el("b", null, String(o.sc)); v.dataset.v = o.sc; const n = h("span", "rc-c" + (duo ? " rc-c--duo" : "") + (o.p === T.me ? " is-me" : ""), face(o.p), v, el("small", null, nm(o.p))); n.dataset.p = o.p; return n; };
      const row = duo ? [x, one(me || l[0]), c, one(me ? them[0] : l[1])] : [x, h("span", "rc-cs", ...l.map(one)), c]; L.bar.replaceChildren(...row, h("i", "rc-rope", el("u"))); }
    l.forEach(o => { const n = L.bar.querySelector('[data-p="' + o.p + '"]'); if (!n) return; roll(n.querySelector("b"), o.sc); n.classList.toggle("is-top", o === l[0] && l[0].sc > (l[1] ? l[1].sc : 0)); }); if (duo && me){ const s = me.sc + them[0].sc; L.bar.style.setProperty("--rp", (s ? Math.max(12, Math.min(88, me.sc / s * 100)) : 50) + "%"); }
    if (me) them.forEach(o => { const was = T.was[o.p] || 0, now = Math.sign(o.sc - me.sc); if (now === 1 && was < 1 && o.sc > 0 && !me.d){ T.was[o.p] = 1; const d = l[0].sc - (l[1] ? l[1].sc : 0); if (T.view === "play"){ flash(o === l[0] ? nm(o.p) + " leads by " + (o.sc - me.sc) : nm(o.p) + " passed you", "bad"); snd("horn", {vol:.6}); A.buzz([40, 30, 40]); } void d; } else if (now === -1 && was > -1 && me.sc > 0){ T.was[o.p] = -1; if (T.view === "play" && (was === 1 || !T.first)){ T.first = true; flash(l[0] === me ? "You lead by " + (me.sc - o.sc) : "You passed " + nm(o.p), "good"); snd("coin", {pitch:1.2}); } } });
  }
  function flash(t, cls){ if (!L) return; clearTimeout(T.fz); L.hit.className = "rc-hit"; void L.hit.offsetWidth; L.hit.replaceChildren(el("b", null, t)); L.hit.className = "rc-hit is-on is-" + cls; say(t); T.fz = setTimeout(() => { if (L) L.hit.className = "rc-hit"; }, 1500); }

  /* ten times a second */
  function tick(){
    if (!L || !T.view) return; const v = T.view, t = (perf() - T.go) / 1000;
    if (v === "count"){ const s = -t; if (s > 0){ const w = s > 3 ? "Get set" : String(Math.ceil(s)); if (w !== T.shown){ T.shown = w; count(w); if (s <= 3){ snd("tick", {pitch:.8 + (3 - Math.ceil(s)) * .15}); A.buzz(12); } } } else { T.first = false; view("play"); G.go(); count("Go!"); setTimeout(() => { if (L && T.view === "play") L.count.replaceChildren(); }, 650); snd("whistle"); A.buzz([30, 30, 60]); put(); bar(); } }
    if (v === "play" || v === "wait"){ if (T.solo){ const H = T.solo.H; if (v === "wait") T.fast = (T.fast || t) + .9; const at = Math.min(G.secs, v === "wait" ? T.fast : t); H.tick(at, T.mine.sc); B.play(T.solo.N, T.n, "penny", {d:at >= G.secs, t:at, sc:H.sc, w:H.w}); } if (v === "play"){ const left = Math.max(0, G.secs - t), c = left > 10 || !left ? String(Math.ceil(left)) : left.toFixed(1); if (L.clk && L.clk.textContent !== c){ L.clk.textContent = c; L.clk.classList.toggle("is-late", left <= 10); } bar(); send(); } if (t > G.secs + B.GRACE && !T.solo){ if (T.mine && !T.mine.d){ T.mine.d = true; put(); } if (!B.shut(T.N, T.n)){ B.close(T.N, T.n); push(); } } }
    if (v === "wait") waiting(); if (v !== "play" || (T.k = (T.k || 0) + 1) % 5 === 0) look(); if (T.k % 300 === 0) most();
  }
  const count = w => { const n = el("b", /\d/.test(w) ? "" : "is-word", w); L.count.replaceChildren(n); };
  /* what comes next? */
  function look(){
    if (!L || !T.N) return; const N = T.N, n = B.last(N), v = T.view; if (n && n !== T.rn && forMe(n)){ if (T.solo){ if (T.solo.N.r[T.n] && !B.shut(T.solo.N, T.n)) delete T.solo.N.r[T.n]; T.solo = null; } T.fast = 0; return begin(n); }
    if (v === "count" && !T.solo && N.r[T.n]){ const d = N.r[T.n].s - A.now(), g = perf() + d; if (d > 500 && d < 9000 && g < T.go - 60) T.go = g; }      /* two of us tapped GO in the same second: the earlier one counts */
    if (v === "wait"){ if (B.shut(world(), T.n) && perf() - T.doneAt > 700) final(); return; } if (v === "lobby") lobby(); else if (v === "end") endLow();
  }

  /* ---------- I am done, somebody else still plays ---------- */
  function waiting(){
    if (T.view !== "wait"){ view("wait"); most(); T.fast = 0; L.root.classList.add("is-end"); if (B.shut(world(), T.n)) return final(); snd("crowd", {vol:.5}); }
    const l = table(), on = l.filter(o => !o.d), t = Math.max(0, Math.ceil(G.secs - (T.solo ? T.fast || 0 : (perf() - T.go) / 1000))), order = [T.me].concat(l.map(o => o.p).filter(p => p !== T.me)), who = on.length === 1 ? nm(on[0].p) + " has" : on.length + " still have"; shape(l.length);
    once(L.head, "wait", () => title("Pencils down", " ")); const sub = L.head.querySelector(".rc-sub"), w = !on.length ? "And that is it." : t ? who + " " + A.plural(t, "second") + " left" : on.length === 1 ? "Last one is in the air" : "The last ones are in the air"; if (sub && sub.textContent !== w) sub.textContent = w;
    once(L.stage, "wait" + order.join(), () => order.map(p => person(p, p === T.me ? "point" : "run", {num:0}))); l.forEach(o => { const n = L.stage.querySelector('[data-p="' + o.p + '"]'); if (!n) return; const b = n.querySelector(".rc-num"), up = Number(b.dataset.v || 0) !== o.sc; roll(b, o.sc); n.classList.toggle("is-top", o === l[0]); if (up && o.p !== T.me && b.dataset.go) snd("pop", {vol:.6}); b.dataset.go = 1; }); once(L.low, "wait", () => []);
  }

  /* ---------- the end: everybody's number climbs together, the last points slowly, and one goes on alone ---------- */
  async function final(){
    const N = world(), n = T.n, my = T.end = {}, l = B.order(N, n), solo_ = !!T.solo, order = [T.me].concat(l.map(o => o.p).filter(p => p !== T.me)).filter(p => l.some(o => o.p === p)); G.run = null; if (!solo_) T.over = Math.max(T.over || 0, n); view("end"); most(); L.root.classList.add("is-end"); shape(l.length); L.root.classList.remove("is-won");
    const top = l[0] ? l[0].sc : 0, win = B.winner(N, n), second = l[1] ? l[1].sc : 0, d = top - second, seed = N.id + n, won = win === T.me, step = G.step; L.stage.dataset.k = ""; L.low.dataset.k = ""; once(L.head, "end0" + seed, () => title("And the winner is", " ")); once(L.stage, "end" + seed, () => order.map(p => person(p, "shrug", {num:0}))); once(L.low, "end0", () => []);
    const num = p => L && L.stage.querySelector('[data-p="' + p + '"] .rc-num'), set = v => l.forEach(o => { const b = num(o.p), x = String(Math.min(v, o.sc)); if (b && b.textContent !== x){ b.textContent = x; b.classList.remove("is-up"); void b.offsetWidth; b.classList.add("is-up"); } });
    if (calm() || document.hidden || top < step * 2) set(top); else { const from = Math.max(0, Math.min(second, top) - step * 3), t0 = perf(); while (perf() - t0 < 620 && T.end === my){ set(Math.round(from * Math.min(1, (perf() - t0) / 620))); await nap(40); } const jump = Math.max(step, Math.ceil((top - from) / step / 10) * step); let i = 0; for (let v = from; v <= top && T.end === my; v = v < top ? Math.min(top, v + jump) : top + 1){ set(v); snd("tick", {pitch:.8 + i * .05}); A.buzz(8); await nap(Math.min(330, 90 + i++ * 26 + (v >= second ? 70 : 0))); } }
    if (T.end !== my || !L) return; await nap(calm() ? 0 : 260); if (T.end !== my || !L) return;
    const lone = l.length < 2, tie_ = l.length > 1 && !d; L.root.classList.toggle("is-won", won); order.forEach((p, i) => { const n1 = L.stage.querySelector('[data-p="' + p + '"]'), w = p === win; if (!n1) return; n1.classList.toggle("is-win", w); n1.classList.toggle("is-lost", !w && !lone); n1.querySelector(".rc-body").replaceWith(body(p, w || lone ? "cheer" : beaten(seed + p))); if (w && !lone) n1.append(h("span", "rc-crown", STK.crown())); void i; });
    once(L.head, "end" + seed, () => lone ? title(top ? "Nobody else showed up" : "Quiet in here", "Send the link again, or take Penny.") : !win ? title("Nobody scored", "That was art. Do it over.") : title(wins(win), won || l.some(o => o.p === T.me) ? B.line(won, d, step, seed, tie_).replace(/^(Same score\. )They/, "$1" + nm(win)) : "By " + d + ".")); say((win ? wins(win) + ". " : "") + l.map(o => nm(o.p) + " " + o.sc).join(", "));
    if (won){ A.confetti(90); snd("win"); setTimeout(() => snd("crowd"), 220); } else if (win){ snd("lose"); if (!l.some(o => o.p === T.me)) A.confetti(50); } A.buzz(won ? [30, 40, 60] : 60); T.res = {l, win, seed, solo:solo_, order}; endLow(true);
  }
  function endLow(first){
    const r = T.res; if (!r || !L || T.view !== "end" || !L.low) return; if (!first && L.low.dataset.k === "end0") return; const N = r.solo ? T.solo ? T.solo.N : T.N : T.N, w = B.tally(N), fr = friends(), ps = (r.solo ? [T.me, "penny"] : r.order.length > 1 ? r.order : seats()), new_ = r.solo && fr.length ? fr : [];
    once(L.low, ["end", r.seed, r.solo, ps.map(p => w[p] || 0).join(), new_.join(), fr.length, !!(T.Y && T.Y.live)].join("|"), () => {
      const sum = ps.length > 1 ? h("p", "rc-sum", el("span", null, r.solo ? "You and Penny" : "Tonight"), ...(ps.length > 3 ? ps.filter(p => w[p]).slice(0, 4) : ps).map(p => h("span", "rc-w" + (p === r.win ? " is-win" : ""), face(p, "happy"), el("b", null, String(w[p] || 0))))) : null;
      const send = A.shareBtn(r.solo && !fr.length ? "Race a friend" : "Send it", "btn btn--wide", {text:() => r.solo && !fr.length ? W0.say : words(r), get url(){ return link(); }, pic:() => poster(r)});
      if (new_.length) return [loud("Race " + nm(new_[0]), () => { T.solo = null; start(); }, nm(new_[0]) + " just sat down"), sum, btn("Penny again", "btn btn--ghost btn--wide", solo)]; return [loud("Again", () => r.solo ? solo() : start(), !r.solo && ps.length > 1 ? "Starts it for everybody" : ""), sum, h("div", "rc-two", send, r.solo || ps.length < 2 ? r.solo ? btn("Back", "btn btn--ghost", bye) : btn("Race Penny", "btn btn--ghost", solo) : btn("Lobby", "btn btn--ghost", () => { T.res = null; lobby(); }))]; });
    if (first){ const b = L.low.querySelector(".rc-go"); if (b) b.focus({preventScroll:true}); }
  }
  const words = r => { const a = r.l[0], b = r.l[1]; return a && b ? (real(a.p) + " " + a.sc + ", " + (real(b.p) === "I" ? "me" : real(b.p)) + " " + b.sc + ". " + W0.title + ", live. Who wants next?").replace(/^I /, "Me ") : W0.say; };

  /* the picture for the chat: the dark room, two players, the light on the one who won, the score as big as it gets */
  async function poster(r){
    const l = r.l.slice(0, 2); if (l.length < 2) return A.poster ? null : null; if (l[1].p === T.me) l.reverse(); await Promise.all(["700 100px ExileHead", "800 100px 'ExileHead'", "600 40px ExileText"].map(f => document.fonts.load(f)));
    const c = el("canvas"), P = c.width = c.height = 1080, x = c.getContext("2d"), AT = [290, 790], seed = r.seed, won = o => o.p === r.win, fade = (g, k) => { k.forEach(([a, b]) => g.addColorStop(a, b)); return g; }, fill = g => { x.fillStyle = g; x.fillRect(0, 0, P, P); };
    fill(fade(x.createLinearGradient(0, 0, 0, P), [[0, "#1f4534"], [.7, "#153126"], [1, "#0e2018"]])); l.forEach((o, i) => fill(fade(x.createRadialGradient(AT[i], 640, 0, AT[i], 640, 430), won(o) ? [[0, "rgba(216,183,121,0.36)"], [1, "rgba(216,183,121,0)"]] : [[0, "rgba(250,243,226,0.1)"], [1, "rgba(250,243,226,0)"]])));
    x.fillStyle = fade(x.createLinearGradient(0, 250, 0, 950), [[0, "rgba(216,183,121,0)"], [.3, "rgba(216,183,121,0.7)"], [.7, "rgba(216,183,121,0.7)"], [1, "rgba(216,183,121,0)"]]); x.fillRect(539, 250, 2, 700);
    /* the body, and on top of it the head with everything from the closet, in the same place as on the screen */
    const tall = [0, 0], shot = n => n ? STK.image(n, 620).catch(() => null) : null; for (let i = 0; i < 2; i++){ const o = l[i], w = won(o), pose = w ? "cheer" : beaten(seed + o.p), b = body(o.p, pose), top = b.querySelector(".rc-head:not(.is-behind)"), low = b.querySelector(".rc-head.is-behind"), [im, hd, bk] = await Promise.all([shot(b.querySelector("svg")), shot(top && top.querySelector("svg")), shot(low && low.querySelector("svg"))]); if (!im) continue; const W = w ? 384 : 340, H = W * im.height / im.width, k = W / 260, x0 = AT[i] - W / 2, y0 = 884 - H; if (hd) tall[i] = rise(top) * k;
      const lay = (f, pic) => { const [hx, hy, a] = HEAD[pose], [fx, fy, s] = seat(f), hw = 247.9 / s * k * 1.1; x.save(); x.translate(x0 + (10 + hx) * k, y0 + (10 + hy) * k); x.rotate(a * Math.PI / 180); x.drawImage(pic, -(10 + fx) / 220 * hw, -(10 + fy) / 220 * hw, hw, hw); x.restore(); }; if (bk) lay(low, bk); x.drawImage(im, x0, y0, W, H); if (hd) lay(top, hd); }
    x.textAlign = "center"; x.shadowColor = "rgba(2,12,7,0.6)"; x.shadowBlur = 26; x.shadowOffsetY = 8; l.forEach((o, i) => { x.font = "800 " + (won(o) ? 250 : 200) + "px 'ExileHead'"; x.fillStyle = won(o) ? "#d8b779" : "#fbf6eb"; x.fillText(String(o.sc), AT[i], 440 - tall[i]); });
    const t = r.win ? real(r.win) === "I" ? "I win" : real(r.win) + " wins" : "Nobody wins"; let s = 104; x.fillStyle = "#fbf6eb"; do { x.font = "700 " + s + "px ExileHead"; s -= 6; } while (x.measureText(t).width > 960 && s > 40); x.fillText(t, 540, 156); x.shadowColor = "transparent"; x.font = "700 46px ExileHead"; l.forEach((o, i) => x.fillText(real(o.p) === "I" ? "Me" : real(o.p), AT[i], 950));
    x.textAlign = "left"; x.fillStyle = "#d5cfc1"; x.font = "600 36px ExileText"; x.fillText("joinexile.com" + G.path, 60, 1024); x.textAlign = "right"; x.fillStyle = "#fbf6eb"; x.font = "700 62px ExileHead"; x.fillText("Exile.", 1022, 1030); return c;
  }

  addEventListener("visibilitychange", () => { if (!document.hidden) T.woke = perf(); }); addEventListener("hashchange", () => { const r = window.ROOM && ROOM.at(); if (r && !r.cut && !(T.Y && T.Y.room && T.Y.room.code === r.code)) location.reload(); });
  window.RACE = {open, T, look, start, solo, bye};      /* T for the tests */
})();
