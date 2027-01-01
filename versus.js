/* Who you got? (/versus). Two players of the same kind on a fight poster. Somebody taps a side, that is the punch, then the numbers fight it out round by round, then the whole chat taps.
   Which numbers fight, who fights whom, the lines and the link are in versus-brain.js (VX). The search comes from players.js (PL). This file is the way through it and the look of the ring.
     F            the fight on the screen: {lg, men:[left, right], key, strap, side: whom I took (0, 1 or null), res: the rounds, state: "ask" "run" "done", chat}
     F.chat       a fight the chat is in: {id, lg, a, b, end, n, votes, my: which vote is mine}. What the phones share is VX.pack of it, nothing else
     The ring     two team colors and a crack between them. The crack is the rope of the tug of war: --cut moves with every round, and later with every friend who taps
     The address  /versus the fight of the day, ?a=&b=&league= these two, ?p=&league= him and the best opponent, #r= a live link (room.js), #v= the long one with everything in it
     Kept here    "versus": {me, line, mine:{fight: [whom I took, whom the paper took]}, seen, fights: the ones with the chat} */
(function(){
  "use strict";
  if (!window.EX || !window.AR || !window.VX || !window.PL || !document.getElementById("fx")) return;
  const {$, el} = EX, {h, btn, ico, store} = AR, main = $("fx"), ring = $("fx-ring"), NS = "http://www.w3.org/2000/svg", calm = () => AR.CALM.matches, nap = ms => new Promise(ok => setTimeout(ok, ms)), snd = (k, o) => { try { AR.snd(k, o); } catch (_) {} };
  const RM = window.ROOM && ROOM.on ? ROOM : null, svg = (vb, cls, inner) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", vb); s.setAttribute("class", cls); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.innerHTML = inner; return s; };      /* only our own drawings go in here, never a word from outside */
  const LOST = "That did not load. Check your internet.", why = e => PL.say(e) || LOST;

  /* ---------- what this phone keeps. Read again before every change: the same page can be open twice ---------- */
  const obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, okChat = c => { try { return /^[a-z0-9]{5}$/.test(c.id) && !!VX.open(VX.pack(c)); } catch (_) { return false; } };
  const fresh = () => { const s = obj(store.get("versus")), m = obj(s.mine), f = obj(s.fights), mine = {}, fights = {}; Object.keys(m).forEach(k => { if (Array.isArray(m[k])) mine[k] = m[k]; }); Object.keys(f).forEach(k => { if (okChat(f[k])) fights[k] = f[k]; }); return {v:1, me:VX.clean(s.me || AR.first(store.get("ko_name") || "")), line:VX.said(s.line) ? s.line : 0, mine, seen:(Array.isArray(s.seen) ? s.seen : []).slice(-120), fights}; };
  const trim = (o, n) => { const k = Object.keys(o); k.slice(0, Math.max(0, k.length - n)).forEach(x => delete o[x]); };
  let S = fresh(); const change = f => { S = fresh(); f(S); trim(S.mine, 400); const old = Object.keys(S.fights).sort((a, b) => (S.fights[b].at || 0) - (S.fights[a].at || 0)).slice(20); old.forEach(k => delete S.fights[k]); store.set("versus", S); };

  /* ---------- the men ---------- */
  const pool = lg => AR.api("pool", {league:lg}, 6e5).then(d => d.rows || []);
  async function man(lg, id){ let p = null; try { p = (await pool(lg)).find(r => r.id === String(id)); } catch (_) {} return p || (await PL.men(lg)).find(r => r.id === String(id)) || null; }
  const nick = (m, lg) => ART.team(m.t, lg).nick || "Free agent", job = (m, lg) => (nick(m, lg) + " " + (m.pos || "")).trim(), JOBS = {QB:"quarterback", RB:"running back", WR:"receiver", TE:"tight end", G:"guard", F:"forward", C:"center", K:"kicker"};
  const shirt = (m, lg) => ART.jersey(m.t || "", m.num || "", lg), own = n => n + (/s$/i.test(n) ? "'" : "'s");
  const make = (lg, a, b, o) => ({lg, men:[a, b], key:VX.key(lg, a.id, b.id), strap:"", side:null, state:"ask", chat:null, res:null, got:null, ...o});

  /* ---------- two colors that clash, whoever plays. The left one wears his first color. The right one too, if they are far enough apart, else one of them takes his second or third. If nothing helps, or a team only has black and white, the lights go out on his side: a wall at night, lit in his color ---------- */
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), hex = a => "#" + a.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join(""), mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * k)); }, lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  const lab = c => { const [r, g, b] = rgb(c).map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
  const apart = (a, b) => { const x = lab(a), y = lab(b); return Math.hypot((x[0] - y[0]) * .8, (x[1] - y[1]) * 1.7, (x[2] - y[2]) * 1.7); }, vivid = c => Math.hypot(lab(c)[1], lab(c)[2]);
  const tones = (t, lg) => { const c = ART.team(t || "", lg), out = []; [c.c1, c.c2, c.c3].forEach(x => { if (!x || vivid(x) < .05) return; let y = lab(x)[0] > .86 ? mix(x, "#000000", .1) : x; for (let i = 0; lab(y)[0] < .4 && i < 12; i++){ const q = rgb(y), top = Math.max(...q); y = hex(q.map(z => z * 1.09 + (top - z) * .012 + .006)); } if (!out.includes(y)) out.push(y); }); return out; };
  const light = c => { const q = rgb(c), top = Math.max(...q); return mix(hex(q.map(v => v / top)), "#fbf6eb", vivid(c) < .05 ? .35 : .2); };
  const dark = c => { const [, a, b] = lab(c); return b > .09 && Math.abs(a) < .09 ? mix(mix(c, "#b5573d", .62), "#19090b", .5) : mix(c, "#03100a", .62); };      /* the shadow of yellow is burnt orange. With navy in it, it would be mud */
  const wall = c => ({c, hi:light(c), lo:dark(c)}), night = c => ({c:"#23302a", hi:c ? light(c) : "#cdc8ba", lo:"#050e09"}), steel = {c:"#7f948a", hi:"#e8e2d4", lo:"#192b23"};
  const clash = (lg, a, b) => { const A = tones(a, lg), B = tones(b, lg), far = (x, l) => l.filter(c => apart(x, c) > .24).sort((p, q) => vivid(q) - vivid(p))[0]; if (!A.length && !B.length) return [night(), steel]; if (!A.length) return [night(), wall(B[0])]; if (!B.length) return [wall(A[0]), night()]; if (apart(A[0], B[0]) > .24) return [wall(A[0]), wall(B[0])]; const y = far(A[0], B), x = far(B[0], A); return y ? [wall(A[0]), wall(y)] : x ? [wall(x), wall(B[0])] : [wall(A[0]), night(B[0])]; };

  /* white letters must stay readable on it: the bright end of a ribbon gets darker until they are, and on yellow the numbers of the scorecard are written in dark blue */
  const white = c => { const [r, g, b] = rgb(c).map(lin); return .974 / (.2126 * r + .7152 * g + .0722 * b + .05); }, dress = w => { let k = .55; while (k > .05 && white(mix(w.lo, w.c, k)) < 5.2) k -= .05; const dark = white(w.c) < 3.03, on = c => dark ? white("#0a2117") / white(c) : white(c), knob = (c, to) => { for (let i = 0; i < 24 && on(c) < 4.7; i++) c = mix(c, to, .06); return c; }, pole = dark ? "#fbf6eb" : "#020f09"; return {...w, rib:mix(w.lo, w.c, k), ink:dark ? "#0a2117" : "#fbf6eb", top:knob(mix(w.c, w.hi, .46), pole), foot:knob(mix(w.c, "#020f09", .16), pole), shade:dark ? "rgba(251,246,235,0.4)" : "rgba(2,14,8,0.7)"}; };      /* top, foot: the two ends of the button with the name on it, as near to the team as white or navy letters can be read (4.5) */
  const paint = (n, T) => T.forEach((t, i) => Object.entries({"":t.c, h:t.hi, l:t.lo, r:t.rib, i:t.ink, t:t.top, f:t.foot, s:t.shade}).forEach(([k, v]) => n.style.setProperty("--" + "ab"[i] + k, v)));

  /* ---------- drawings of the ring ---------- */
  const NAVY = "#05150e", line_ = 'stroke="' + NAVY + '" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"';
  const pow = w => el("span", "fx-pow", w);      /* right or wrong about a round, on a small plate */
  const VSART = '<circle class="fx-vs__s" cx="100" cy="100" r="76" fill="#fbf6eb"/><circle cx="100" cy="100" r="73" fill="#10261d"/>';
  const vs = () => { const s = svg("0 0 200 200", "fx-vs__a", VSART), t = document.createElementNS(NS, "text"); Object.entries({x:100, y:128, "text-anchor":"middle"}).forEach(([k, v]) => t.setAttribute(k, v)); t.textContent = "or"; s.append(t); return s; };


  /* ---------- the ring ---------- */
  let F = null, R = null, turn = 0, tonight = 0, Y = null, skip = null;
  const alive = f => F === f, sideOf = f => f.side === null ? null : f.men[f.side];
  function stage(f){
    const n = {}; f.tone = clash(f.lg, f.men[0].t, f.men[1].t).map(dress); paint(ring, f.tone);
    n.strap = h("p", "fx-strap"); n.big = el("p", "fx-big"); n.big.setAttribute("aria-hidden", "true"); n.note = el("p", "fx-note"); n.line = el("p", "fx-line"); n.pips = h("ol", "fx-pips"); n.pips.setAttribute("aria-hidden", "true"); n.score = h("span", "fx-score", el("b", null, "0"), el("i"), el("b", null, "0"));
    n.vs = h("span", "fx-vs", vs(), n.score); n.vs.setAttribute("aria-hidden", "true"); n.man = f.men.map((m, i) => h("span", "fx-man fx-man--" + "ab"[i], h("span", "fx-man__in", shirt(m, f.lg)))); n.num = [0, 1].map(i => h("span", "fx-num fx-num--" + "ab"[i], el("small"), el("b")));
    n.hit = f.men.map((m, i) => { const b = btn("", "fx-hit fx-hit--" + "ab"[i], () => take(i)); b.setAttribute("aria-label", "I take " + m.name + ", " + nick(m, f.lg) + (JOBS[m.pos] ? " " + JOBS[m.pos] : "")); return b; });
    n.fan = [0, 1].map(() => { const s = h("span", "fx-fan"); s.setAttribute("aria-hidden", "true"); return s; }); n.name = f.men.map((m, i) => { const st = PL.st(m.st), r = h("div", "fx-name fx-name--" + "ab"[i], h("span", "fx-rib", h("small", "", job(m, f.lg), st ? el("i", "st" + (st.bad ? " st--bad" : ""), st.words) : null, n.fan[i]), h("span", "fx-nm", m.first ? m.first + " " : "", AR.big("", m.last || m.name)))); r.addEventListener("click", () => take(i)); return r; });
    n.corner = [0, 1].map(i => { const u = h("ul", "fx-corner fx-corner--" + "ab"[i]); u.setAttribute("aria-label", "In the corner of " + f.men[i].last); return u; }); n.men = h("div", "fx-men", n.man[0], n.man[1], n.vs, n.num[0], n.num[1], n.hit[0], n.hit[1]); n.sides = h("div", "fx-sides", n.corner[0], n.corner[1]);
    const bg = h("div", "fx-bg", el("i", "fx-half fx-half--a"), el("i", "fx-half fx-half--b"), h("span", "fx-boltw", el("i", "fx-bolt"))); bg.setAttribute("aria-hidden", "true");
    n.skip = btn("Skip", "fx-skip", () => { const keys = n.skip.matches(":focus-visible"); if (skip) skip(); if (keys) setTimeout(() => back(f), 300); }); R = n; ring.className = "fx-ring" + (calm() ? "" : " is-new") + (Object.keys(S.mine).length ? "" : " is-first"); ring.dataset.lg = f.lg; n.names = h("div", "fx-names", ...n.name); ring.replaceChildren(bg, h("div", "fx-top", n.strap, n.big, n.note), n.line, n.men, n.names, n.pips, n.sides, n.skip); ring.style.setProperty("--cut", "50%"); main.setAttribute("aria-busy", "false");
  }
  /* which words stand where. The h1 stands over the felt and stays, the words on the felt change */
  const words = (strap, big, note) => { R.strap.replaceChildren(...[].concat(strap || []).map(x => typeof x === "string" ? h("span", "fx-tag is-dark", x) : x)); R.big.textContent = big || ""; R.big.style.setProperty("--em", AR.big("", big || "x").style.getPropertyValue("--em")); R.note.textContent = note || ""; ring.classList.toggle("has-big", !!big); }, cut = v => ring.style.setProperty("--cut", Math.max(15, Math.min(85, v)).toFixed(1) + "%"), look = s => { ring.dataset.state = s; if (F) F.state = s; };

  /* ---------- a new fight comes in: the shirts fly at each other ---------- */
  function show(f, o){
    o = o || {}; const my = ++turn; skip = null; if (Y && !(f.chat && Y.id === f.chat.id)) untie(); F = f; tonight++; const m = S.mine[f.key]; if (f.side === null && m && !(f.chat && !mine(f))) f.side = f.men.findIndex(x => x.id === m[0]); if (f.side === -1) f.side = null;
    stage(f); f.got = f.got || Promise.all(f.men.map(x => AR.api("player", {league:f.lg, id:x.id}, 12e4))); f.got.then(d => { f.data = d; f.res = VX.fight(d[0], d[1], f.lg); }).catch(() => {}); change(s => { s.seen = s.seen.filter(k => k !== f.key).concat(f.key); });
    addr(f); $("fx-card").hidden = true; $("fx-cta").hidden = true; if (o.top !== false) scrollTo({top:0, behavior:"auto"}); if (!calm()) snd("flip");
    if (f.chat && VX.over(f.chat) || f.side !== null && !(f.chat && !mine(f))) return over_(my); ask(); more();      /* somebody who comes after the bell sees how it ended */
  }
  const mine = f => f.chat && f.chat.my ? f.chat.votes.find(v => v.id === f.chat.my) : null;
  const two = c => "/versus?a=" + c.a + "&b=" + c.b + "&league=" + c.lg;      /* the two stand in front of the #, so the picture in a chat can show their shirts (api/card.js) */
  const addr = f => { const c = f.chat, u = c ? two(c) + "#" + (Y && Y.live && Y.room ? "r=" + Y.room.code + Y.room.key : VX.long(c)) : f.day ? "/versus" : "/versus?a=" + f.men[0].id + "&b=" + f.men[1].id + "&league=" + f.lg; try { history.replaceState(null, "", u); } catch (_) {} was = location.hash; document.title = f.men[0].last + " or " + f.men[1].last + "? Who you got? | Exile"; };
  let was = "";
  function ask(){
    const f = F, c = f.chat, n = c ? c.votes.length : 0; look("ask"); if (c) words(h("span", "fx-tag", (c.votes[0] ? c.votes[0].by : "The chat") + " wants to know")); else words(h("span", "fx-tag" + (f.day ? " is-gold" : ""), f.strap || "Fight " + tonight));
    R.line.textContent = c && n ? (n === 1 ? "One tap is in." : n + " taps are in.") + " Take a side and you see who." : VX.intro(f.men[0], f.men[1], f.lg, f.strap); corners();
  }

  /* ---------- the tap is a punch ---------- */
  async function take(i){
    const f = F; if (f.state === "run"){ if (R.call) R.call(i); else f.want = true; return; } if (f.busy) return; if (f.chat && VX.over(f.chat)) return AR.toast(mine(f) ? "The bell rang. No take backs now." : "The bell rang. You are late, but you can still look."); if (f.side === i && f.state === "done"){ if (f.chat && !mine(f)) return name_(); return; }
    const first = f.state === "ask"; if (window.CNT) CNT.done("versus"); f.busy = true; f.side = i; change(s => { const o = s.mine[f.key]; delete s.mine[f.key]; s.mine[f.key] = [f.men[i].id, o ? o[1] : null]; }); AR.speak("You took " + f.men[i].name + "."); await punch(i); if (!alive(f)) return; f.busy = false;
    if (f.chat){ if (mine(f) || S.me) cast(i); else if (first){ name_(() => run()); return; } }
    corners(); if (first) run(); else done();
  }
  function punch(i){
    const win = R.man[i], out = R.man[1 - i], d = i ? -1 : 1; ring.dataset.side = "ab"[i]; cut(50 + d * 13); snd("stamp"); AR.buzz(16); if (calm() || !win.animate) return nap(80);
    win.animate([{transform:"none"}, {transform:"translateY(-2.5%) scale(1.07)", offset:.45}, {transform:"none"}], {duration:460, easing:"ease-out"}); out.animate([{transform:"none", opacity:1}, {transform:"scale(.95)", opacity:.6, offset:.45}, {transform:"none", opacity:1}], {duration:460, easing:"ease-out"});
    return nap(440);
  }

  /* ---------- the rounds ---------- */
  const wait = ms => new Promise(ok => { const t = setTimeout(ok, ms); skip = () => { clearTimeout(t); ok("skip"); }; });
  async function run(){
    const f = F, my = ++turn, on = () => alive(f) && my === turn; look("run"); words(h("span", "fx-tag", "The numbers"), "One moment", ""); R.pips.replaceChildren();
    try { await f.got; if (!f.res) throw new Error(LOST); } catch (e) { if (on()) sorry(f, e); return; } if (!on()) return; const r = f.res; if (!r.rounds.length) return over_(my);
    R.pips.replaceChildren(...r.rounds.map(() => el("li"))); if (calm()) return over_(my); let a = 0, b = 0, quick = false; cut(50); ring.classList.add("is-rounds"); f.call = [0, 0]; f.want = false; R.call = null;
    for (let i = 0; i < r.rounds.length && !quick; i++){
      const x = r.rounds[i]; words(["Round " + (i + 1) + " of " + r.rounds.length], x.word, x.note); snd("tick", {pitch:1.2, vol:.5}); ring.classList.remove("is-won-a", "is-won-b", "is-even");
      /* before the numbers a short look at you: who takes this one? A tap on a shirt is a call, no tap and it goes on by itself */
      let g = -1; if (!quick && (i < 2 || f.want || f.call[1])){ R.note.textContent = "Who takes it? Tap a shirt."; ring.classList.add("is-ask"); R.num.forEach(n => { n.children[0].textContent = ""; n.children[1].textContent = "?"; n.children[1].my = null; n.classList.remove("is-in", "is-call"); void n.offsetWidth; n.classList.add("is-in"); }); g = await new Promise(ok => { const t = setTimeout(() => ok(-1), f.call[1] ? 2200 : i ? 850 : 1300); R.call = j => { clearTimeout(t); ok(j); }; skip = () => { clearTimeout(t); ok("skip"); }; }); R.call = null; ring.classList.remove("is-ask"); if (!on()) return; if (g === "skip"){ quick = true; g = -1; } if (g >= 0){ R.num[g].classList.add("is-call"); snd("pop"); AR.buzz(12); } R.note.textContent = x.note || ""; }
      ring.classList.add("is-count");
      [x.a, x.b].forEach((v, j) => { const [s, n] = R.num[j].children; s.textContent = v.rank && !x.per ? EX.ord(v.rank) + " in the " + PL.LG[f.lg] : ""; s.classList.toggle("is-top", v.rank === 1); tickUp(n, v.say); R.num[j].classList.remove("is-in"); void R.num[j].offsetWidth; R.num[j].classList.add("is-in"); });
      if (quick || await wait(i > 1 ? 420 : 640) === "skip") quick = true; if (!on()) return; ring.classList.remove("is-count"); if (x.win === 1) a++; if (x.win === 2) b++; ring.classList.add(x.win === 1 ? "is-won-a" : x.win === 2 ? "is-won-b" : "is-even"); R.pips.children[i].className = x.win === 1 ? "is-a" : x.win === 2 ? "is-b" : "is-0"; [...R.score.querySelectorAll("b")].forEach((n, j) => { const v = String(j ? b : a); if (n.textContent !== v){ n.textContent = v; n.classList.remove("is-up"); void n.offsetWidth; n.classList.add("is-up"); } });
      if (g >= 0 && x.win){ const yes = x.win === g + 1; f.call[1]++; if (yes) f.call[0]++; const p = pow(yes ? "Yes" : "Nope"), t = h("span", "fx-hitme is-say fx-hitme--" + "ab"[g], p); p.style.setProperty("--gl", yes ? "#2f6b4f" : "#8e3121"); R.men.append(t); setTimeout(() => t.remove(), 640); snd(yes ? "coin" : "lose", {vol:.55}); }
      cut(50 + (a - b) * 5.5 + x.tug * 14); snd(x.win ? "stamp" : "tick", {pitch:1 + i * .04, vol:.55}); AR.buzz(10); if (quick || await wait(i < 2 ? 760 : 520) === "skip") quick = true; if (!on()) return;
    }
    over_(my, true);
  }
  /* a number runs up to what it is, with the same places behind the point. "9 and 5" just stands there */
  function tickUp(n, say){ const m = /^(−?)([\d,]+)(\.\d+)?(%?)$/.exec(say), my = n.my = {}; if (!m || calm()){ n.textContent = say; return; } const to = Number(m[2].replace(/,/g, "") + (m[3] || "")), dec = m[3] ? m[3].length - 1 : 0, t0 = performance.now(); const step = t => { if (n.my !== my) return; const k = Math.min(1, (t - t0) / 380), v = to * (1 - (1 - k) ** 3); n.textContent = k < 1 ? m[1] + v.toLocaleString("en-US", {minimumFractionDigits:dec, maximumFractionDigits:dec}) + m[4] : say; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }

  /* ---------- after the last bell ---------- */
  const paperOf = r => r && r.up ? (r.up > 0 ? 0 : 1) : null;
  function head(f){
    const r = f.res, me = sideOf(f), c = f.chat; if (c && VX.over(c) && c.votes.length){ const z = VX.final(c, f.men[0].last, f.men[1].last); return ["The chat has spoken", z.title, z.text]; }
    if (c && c.votes.length > 1){ const n = VX.count(c); return [chatTag(f), n.up ? f.men[n.up > 0 ? 0 : 1].last + " leads" : "Dead even", n.a.length + " to " + n.b.length + " in the chat"]; }
    if (!r) return ["", "You took " + (me ? me.last : ""), ""]; if (!r.rounds.length) return ["No numbers", "You took " + me.last, "The paper has no idea. You do."]; const w = paperOf(r); if (w === null) return ["On paper", "A draw, " + r.A + " to " + r.B, "So it is all on you."]; const hi = Math.max(r.A, r.B), lo = Math.min(r.A, r.B);
    return ["On paper", f.men[w].last + ", " + hi + " to " + lo, me ? w === f.side ? "You and the paper agree." : "Your heart says " + me.last + "." : ""];
  }
  const chatTag = f => Y && Y.live ? "Live from the chat" : "From the chat";
  async function over_(my, slow){
    const f = F; try { await f.got; } catch (e) { if (alive(f) && my === turn) sorry(f, e); return; } if (!alive(f) || my !== turn || !f.res) return; skip = null; const r = f.res, w = paperOf(r); if (f.side !== null) change(s => { s.mine[f.key] = [f.men[f.side].id, w === null ? 0 : f.men[w].id]; }); R.pips.replaceChildren(...r.rounds.map(x => el("li", x.win === 1 ? "is-a" : x.win === 2 ? "is-b" : "is-0")));
    ring.classList.remove("is-count", "is-won-a", "is-won-b", "is-even", "is-rounds"); done(slow); if (slow && !calm()){ ["", "", ""].forEach((_, i) => setTimeout(() => { if (alive(f)) snd("coin", {pitch:1.5, vol:.7}); }, i * 190)); }
  }
  function done(slow){
    const f = F, r = f.res, c = f.chat, w = paperOf(r), end = c && VX.over(c); look("done"); if (f.side !== null) ring.dataset.side = "ab"[f.side]; const [t, b, n_] = head(f), [c0, c1] = f.call || [0, 0], n = !c1 ? n_ : "You called " + c0 + " of " + c1 + "." + (c1 < 3 ? "" : c0 / c1 >= .8 ? " Get this one a headset." : c0 / c1 <= .34 ? " Next time say the opposite." : c0 * 2 === c1 ? " A coin does that too." : ""); words(t, b, n); AR.speak(t + ": " + b + ". " + n);
    [...R.score.querySelectorAll("b")].forEach((x, j) => { x.textContent = String(c && c.votes.length > 1 ? VX.count(c)["ab"[j]].length : r ? j ? r.B : r.A : 0); }); crown(f);
    lean(); R.line.textContent = ""; corners(); card(slow); foot(); more();
  }
  /* the belt: from the paper, or from the chat once the bell rang. While they still argue nobody wears it */
  function crown(f){
    const c = f.chat, n = c && c.votes.length > 1 ? VX.count(c) : null, w = n ? VX.over(c) && n.up ? n.up > 0 ? 0 : 1 : null : paperOf(f.res); R.strap.classList.toggle("is-live", !!(n && Y && Y.live && !VX.over(c)));
    R.man.forEach((m, i) => { const on = m.querySelector(".fx-belt"); if (on) on.remove(); m.classList.toggle("is-champ", i === w); }); ring.classList.toggle("has-champ", w !== null);
  }
  /* where the crack stands: the chat counts more than the paper */
  function lean(){ const f = F, c = f.chat, n = c && VX.count(c); if (n && n.of > 1) return cut(50 + (n.a.length / n.of - .5) * 56); const r = f.res; cut(r && r.rounds.length ? 50 + (r.A - r.B) / r.rounds.length * 40 : 50); }
  function sorry(f, e){ look("done"); words("Hold on", "No numbers yet", "Your pick still counts."); lean(); corners(); const c = $("fx-card"); c.hidden = false; c.replaceChildren(h("section", "pan none fx-oops", STK.empty("oops"), el("p", null, why(e)), btn("Try again", "btn is-go", () => { f.got = null; if (alive(f)) show(f, {top:false}); }))); foot(); more(); }

  /* ---------- the corners: who stands behind whom ---------- */
  function corners(){
    const f = F, c = f.chat, seen = c && VX.over(c) || f.side !== null && (!c || mine(f)), up = c && VX.over(c) ? VX.count(c).up : null; [0, 1].forEach(i => {
      const u = R.corner[i], list = c && seen ? c.votes.filter(v => v.s === i).map(v => ({id:v.id, by:v.by, q:v.q, me:v.id === c.my})) : [], fan = f.side === i && !(c && seen), had = new Map([...u.children].filter(n => n.dataset.id).map(n => [n.dataset.id, n]));
      const kids = list.map(v => { const mood = up === null ? v.me ? "smug" : ["happy", "smug", "hope"][VX.hash(v.id) % 3] : up === 0 ? "hope" : (up > 0) === (i === 0) ? "happy" : "sad", k = v.by + "|" + v.q + "|" + mood, o = had.get(v.id); if (o && o.dataset.k === k) return o; const n = h("li", "fx-p" + (v.me ? " is-me" : "") + (calm() || f.quiet ? "" : " is-new"), AR.guy(v.me ? {me:true, id:"fx" + v.id} : {id:"fx" + v.id}, mood), h("span", "", el("b", null, v.by), VX.said(v.q) ? el("small", null, VX.said(v.q)) : null)); n.dataset.id = v.id; n.dataset.k = k; if (o) n.classList.remove("is-new"); if (v.me && c){ n.tabIndex = 0; n.setAttribute("role", "button"); n.setAttribute("aria-label", v.by + ". Change your line"); const go = () => name_(); n.addEventListener("click", go); n.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " "){ e.preventDefault(); go(); } }); } return n; });
      if (fan !== !!R.fan[i].firstChild) R.fan[i].replaceChildren(...fan ? [AR.guy({me:true, id:"you"}, "smug"), el("b", null, "You")] : []);      /* alone: my guy stands on the name of the one I took */
      const fact = !list.length && !(c && seen) ? facts(f.men[i]) : []; u.replaceChildren(...kids, ...fact); u.classList.toggle("is-many", list.length > 6);
    }); ring.classList.toggle("has-crew", !!(c && seen && c.votes.length)); ring.classList.toggle("has-me", f.side !== null); R.name.forEach((x, i) => x.classList.toggle("is-mine", f.side === i));
  }
  /* on a laptop the sides are never empty: three facts about the man until friends stand there */
  const facts = m => [m.age ? [m.age, "years old"] : null, m.exp ? [m.exp === 1 ? "1st" : EX.ord(m.exp), "season"] : null, m.draft ? ["Pick " + m.draft.pick, String(m.draft.year) + " draft"] : m.exp ? ["Undrafted", "and still here"] : null, (m.won || []).includes("MVP") ? ["MVP", "has been one"] : null].filter(Boolean).slice(0, 4).map(([a, b]) => h("li", "fx-f", el("b", "n", String(a)), el("small", null, b)));

  /* ---------- the card under the ring ---------- */
  const hd = (t, more) => h("div", "hd", el("h2", null, t), more || null), pan = (cls, ...k) => h("section", "pan " + cls, ...k);
  function card(slow){
    const f = F, box = $("fx-card"), r = f.res, d = f.data; if (!d || !r) return; const [x, y] = d, L = f.men.map(m => m.last); paint(box, f.tone);
    const key = f.key + r.A + r.B; if (box.dataset.k === key && !box.hidden){ const t = box.querySelector(".fx-taken"); if (t) t.replaceWith(taken(f)); return; } box.dataset.k = key; box.hidden = false; const top = h("div", "fx-vsrow", h("span", "fx-vsrow__a", ART.mark(f.men[0].t, f.lg), el("b", null, L[0])), h("span", "fx-vsrow__b", el("b", null, L[1]), ART.mark(f.men[1].t, f.lg, true)));
    const rows = r.rounds.map((q, i) => { const rank = v => v.rank ? el("i", "fx-rk" + (v.rank === 1 ? " is-top" : ""), EX.ord(v.rank)) : null, n = h("li", "fx-r" + (q.win === 1 ? " is-a" : q.win === 2 ? " is-b" : " is-0"), h("span", "fx-r__a", el("b", "n", q.a.say), rank(q.a)), h("span", "fx-r__w", el("b", null, q.word), el("small", null, q.note)), h("span", "fx-r__b", rank(q.b), el("b", "n", q.b.say)), h("span", "fx-tug", el("i", "fx-tug__a"), el("i", "fx-tug__k"))); n.style.setProperty("--at", (50 + q.tug * 100).toFixed(1) + "%"); n.style.setProperty("--i", i); n.setAttribute("aria-label", q.word + ", " + q.note + ". " + L[0] + " " + q.a.say + ", " + L[1] + " " + q.b.say + ". " + (q.win ? L[q.win - 1] + " takes the round" : "Even")); return n; });
    const left = [r.rounds.length ? h("section", "", hd("The scorecard", el("span", "fx-tot", r.A + " to " + r.B)), pan("fx-sc", top, h("ol", "fx-rs", ...rows), r.notes.length ? h("p", "fx-fair", ico("info"), el("span", null, r.notes.join(" "))) : null)) : r.notes.length ? pan("fx-sc", top, h("p", "fx-fair", ico("info"), el("span", null, r.notes.join(" ")))) : null], right = [last5(f, x, y), tape(f, x, y), shelf(f, x, y)]; (matchMedia("(min-width:900px)").matches ? left : right).push(tonight_(f, x, y));      /* on a laptop it fills the hole under the scorecard */
    box.replaceChildren(taken(f), h("div", "fx-cols" + (slow && !calm() ? " is-in" : ""), h("div", "fx-col", ...left.filter(Boolean)), h("div", "fx-col", ...right.filter(Boolean))));
  }
  /* what I said before, counted over every fight he was in */
  function taken(f){
    const me = sideOf(f), n = h("div", "fx-taken"); if (!me || f.chat) return n; const l = Object.entries(S.mine).filter(([k]) => k.startsWith(f.lg + ":") && k.slice(4).split("-").includes(me.id)), t = l.filter(([, v]) => v[0] === me.id).length, all = Object.values(S.mine).filter(v => v[1]), ok = all.filter(v => v[0] === v[1]).length;
    n.append(...[h("span", "tag2", ico("check"), l.length > 1 ? "You took " + me.last + " in " + t + " of " + l.length : "You took " + me.last), all.length > 1 ? h("span", "tag2", ico("slip"), "You and the paper agree in " + ok + " of " + all.length) : null].filter(Boolean)); return n;
  }
  const MAIN = {nba:["PTS", "points"], QB:["PASS YDS", "passing yards"], RB:["RUSH YDS", "rushing yards"], WR:["REC YDS", "receiving yards"], DEF:["TKL", "tackles"], K:["KICK PTS", "points"], P:["PUNTS", "punts"]};
  const who = (f, i) => el("b", "fx-who fx-who--" + "ab"[i], f.men[i].last);
  function last5(f, x, y){
    const k = MAIN[f.res.kind]; if (!k) return null; const v = [x, y].map(d => (d.last || []).filter(g => typeof (g.s || {})[k[0]] === "number").slice(0, 5)); if (v.some(l => l.length < 2)) return null; const top = Math.max(1, ...v.flat().map(g => g.s[k[0]]));
    const col = (l, i) => h("ol", "fx-l5 fx-l5--" + "ab"[i], ...l.map(g => { const q = g.s[k[0]], bar = el("i"), w = /^W/.test(g.res || ""), n = h("li", "", h("span", "fx-l5__b", bar, el("b", "n", PL.n(q))), el("small", null, String(g.opp || "").replace("@", "at ")), el("em", w ? "is-w" : "", w ? "W" : /^L/.test(g.res || "") ? "L" : "T")); bar.style.width = Math.max(3, Math.max(0, q) / top * 100) + "%"; n.setAttribute("aria-label", (String(g.opp || "")[0] === "@" ? "At " : "Against ") + ART.team(String(g.opp || "").replace("@", ""), f.lg).nick + ": " + q + " " + k[1] + ", " + (w ? "won" : "lost")); return n; }));
    return h("section", "", hd("Last five games", el("span", "fx-tot", k[1])), pan("fx-l5s", h("div", "", who(f, 0), col(v[0], 0)), h("div", "", who(f, 1), col(v[1], 1))));
  }
  function tape(f, x, y){
    const d = p => p.draft ? "Pick " + p.draft.pick + ", " + p.draft.year : p.exp ? "Undrafted" : "", tall = v => /^\d+$/.test(v) ? Math.floor(v / 12) + "'" + v % 12 + "\"" : v /* some lists say 77, not 6'5" */, rows = [["Age", x.p.age, y.p.age], ["Height", tall(x.p.ht), tall(y.p.ht)], ["Season", x.p.exp ? x.p.exp === 1 ? "Rookie" : EX.ord(x.p.exp) : "", y.p.exp ? y.p.exp === 1 ? "Rookie" : EX.ord(y.p.exp) : ""], ["Draft", d(x.p), d(y.p)], ["Team", x.team ? x.team.w + " and " + x.team.l : "", y.team ? y.team.w + " and " + y.team.l : ""]].filter(r => r[1] && r[2]);
    return rows.length ? h("section", "", hd("Tale of the tape"), pan("fx-tape", h("div", "fx-whos", who(f, 0), who(f, 1)), h("dl", "", ...rows.map(([w, a, b]) => h("div", "", el("dd", "n", String(a)), el("dt", null, w), el("dd", "n", String(b))))))) : null;
  }
  const PRIZE = n => /finals mvp|super bowl mvp/i.test(n) ? STK.trophy() : /^mvp$/i.test(n) ? STK.medal(1) : /rookie/i.test(n) ? STK.place(1) : /all-|team/i.test(n) ? STK.shield() : STK.trophy();
  function shelf(f, x, y){
    if (!(x.honors || []).length && !(y.honors || []).length) return null; const side = (d, i) => { const l = d.honors || []; return h("div", "fx-sh fx-sh--" + "ab"[i], who(f, i), l.length ? h("ul", "", ...l.slice(0, 4).map(o => h("li", "", h("span", "fx-sh__a", PRIZE(o.name), o.n > 1 ? el("b", "n", "x" + o.n) : null), el("span", null, o.name.replace(/-/g, " ").replace("of the Year", "of the year"))))) : el("p", "sub", "Room on the shelf.")); };
    return h("section", "", hd("Trophies"), pan("fx-shs", side(x, 0), side(y, 1)));
  }
  function tonight_(f, x, y){
    const one = (d, i) => { const n = d.next, l = (d.lines || [])[0]; if (!n || n.tbd || !n.starts || n.state !== "pre" || Date.parse(n.starts) < AR.now()) return null; const open = l && typeof l.line === "number", a = h("a", "fx-nx", h("span", "fx-nx__m", ART.mark(n.opp, f.lg)), h("span", "", el("b", null, f.men[i].last + (n.home ? " against " : " at ") + (ART.team(n.opp, f.lg).nick || n.opp)), el("small", null, AR.whenZ(n.starts))), open ? h("span", "fx-nx__l", el("b", "n", PL.n(l.line)), el("small", null, PL.unit(l.k, 2))) : ico("next")); a.href = PL.url({id:f.men[i].id, g:f.lg}); return a; }, l = [one(x, 0), one(y, 1)].filter(Boolean); return l.length ? h("section", "", hd("Next up"), h("div", "fx-nxs", ...l)) : null;
  }

  /* ---------- the two buttons at the bottom ---------- */
  const big = (t, cls, fn, i) => { const b = i ? AR.btnIco(i, t, "btn btn--loud " + cls, fn) : btn(t, "btn btn--loud " + cls, fn); return b; }, urls = f => Y && Y.id === f.chat.id ? Y.url() : location.origin + two(f.chat) + "#" + VX.long(f.chat);
  let sent = null;
  /* who uses a keyboard does not have to start at the top again when a button was drawn anew */
  const back = f => { const b = $("fx-cta").querySelector("button"), a = document.activeElement; if (b && alive(f) && (!a || a === document.body || a.closest("dialog:not([open])"))) b.focus({preventScroll:true}); };
  function foot(){
    const f = F, c = f.chat, box = $("fx-cta"), nx = big("Next fight", "", () => next(), "next"); nx.classList.add("fx-next"); let l; const k = JSON.stringify([tonight, f.side, c && [c.id, c.n, c.votes.length, !!VX.over(c), !!mine(f)], Y && [Y.id, !!Y.live]]); if (!box.hidden && box.dataset.k === k) return; box.dataset.k = k; box.hidden = false;      /* the same buttons stay, so that a keyboard comes back to where it was */
    if (!c) l = [big("Ask the chat", "is-go", ask_, "users"), nx];
    else if (VX.over(c)) l = [AR.shareBtn("Send the result", "btn btn--loud is-go", {text:() => { const z = VX.final(f.chat, f.men[0].last, f.men[1].last); return z.title + ". " + z.text; }, get url(){ return urls(f); }, pic:() => picture(f, "end")}), nx];
    else if (!mine(f)) l = [big(f.side === null ? "Pick one first" : "Put your name on it", "is-go", () => f.side === null ? scrollTo({top:0, behavior:calm() ? "auto" : "smooth"}) : name_(), "pen"), nx];
    else l = [AR.shareBtn(c.votes.length > 1 ? "Send it on" : "Send the link", "btn btn--loud" + (c.votes.length > 1 ? "" : " is-go"), {text:() => asks(f), get url(){ return urls(f); }, pic:() => picture(f, "ask"), done:() => { sent = c.id; }}), c.votes.length > 1 ? big("Ring the bell", "is-go", end_, "bolt") : nx];
    const bar = h("div", "fx-cta__in", ...l), live = c && Y && Y.id === c.id && !VX.over(c) ? h("p", "fx-live", RM.chip(Y), el("span", null, c.n ? c.votes.length + " of " + c.n + " are in" : c.votes.length > 1 ? AR.plural(c.votes.length, "tap") + " so far" : "Waiting for the chat")) : null; box.replaceChildren(...[live, bar].filter(Boolean));
  }
  AR.stuck($("fx-cta"));
  const asks = f => f.men[0].last + " or " + f.men[1].last + "? " + (mine(f) ? "I took one. " : "") + "Who you got?";

  /* ---------- the chat ---------- */
  const untie = () => { if (Y) Y.stop(); Y = null; }, keep = f => change(s => { s.fights[f.chat.id] = Object.assign({}, f.chat, {at:AR.now()}); }), newId = n => { let s = ""; const b = crypto.getRandomValues(new Uint8Array(n)); b.forEach(x => { s += (x % 36).toString(36); }); return s; };
  function tie(f, r, got){
    if (!RM) return; untie(); const c = f.chat, id = c.id, y = Y = RM.sync({kind:"versus", id, path:two(c), room:r, got, read:() => VX.pack(f.chat), merge:t => { const g = VX.open(t); if (!g || g.id !== id) return; f.chat = Object.assign({}, f.chat, VX.join(g, f.chat)); keep(f); }, news:() => { if (Y === y && alive(f)) news(f); }, long:() => location.origin + two(f.chat) + "#" + VX.long(f.chat)}); let live = y.live; y.watch(() => { if (Y !== y || live === y.live) return; live = y.live; if (alive(f)){ addr(f); if (f.state === "done") foot(); } });
  }
  /* somebody tapped on another phone: he lands in his corner, the crack moves, nothing else jumps */
  let had = 0;
  function news(f){
    const c = f.chat, n = c.votes.length; if (f.state === "ask"){ ask(); had = n; return; } if (f.state !== "done"){ had = n; return corners(); } const nu = n > had && c.votes[n - 1]; if (VX.over(c)){ had = n; return finale(f); }
    const [t, b, m] = head(f); words(t, b, m); done_(f); if (nu && nu.id !== c.my){ snd("pop"); AR.buzz(12); AR.speak(nu.by + " took " + f.men[nu.s].last + "."); ring.classList.remove("is-hit"); if (!calm()){ void ring.offsetWidth; ring.classList.add("is-hit"); } } had = n;
  }
  const done_ = f => { const n = VX.count(f.chat); if (n.of > 1) [...R.score.querySelectorAll("b")].forEach((x, j) => { x.textContent = String(j ? n.b.length : n.a.length); }); crown(f); lean(); corners(); foot(); };
  function cast(i, q){ const f = F, c = f.chat; if (!c || !S.me) return; const o = mine(f), v = {id:o ? o.id : newId(5), by:S.me, s:i, q:q === undefined ? o ? o.q : S.line || 0 : q, r:o ? o.r + 1 : 1}; if (o && o.s === v.s && o.q === v.q && o.by === v.by) return; if (!o && VX.over(c)) return; f.chat = Object.assign({}, c, {my:v.id, votes:o ? c.votes.map(x => x.id === v.id ? v : x) : c.votes.concat(v).slice(0, VX.MOST)}); had = f.chat.votes.length; keep(f); if (Y) Y.push(); addr(f); }
  /* the line somebody shouts: a bubble, and a dice for another one */
  function liner(){ let k = VX.said(S.line) ? S.line : VX.SAY[Math.floor(Math.random() * VX.SAY.length)].k; const t = el("b"), b = btn("", "fx-say", () => { let n = k; while (n === k) n = VX.SAY[Math.floor(Math.random() * VX.SAY.length)].k; k = n; t.textContent = VX.said(k); snd("flip"); AR.buzz(8); if (!calm()) t.animate([{transform:"translateY(9px) rotate(-3deg)", opacity:0}, {}], {duration:220, easing:"cubic-bezier(.3,1.5,.5,1)"}); }); t.textContent = VX.said(k); b.append(t, ico("dice")); b.setAttribute("aria-label", "What you say. Tap for another line"); return {n:b, get k(){ return k; }}; }
  const nameField = () => { const f = AR.field("Your name", {type:"text", maxlength:String(VX.LONG), autocomplete:"given-name", autocapitalize:"words", spellcheck:"false", id:"fx-me", enterkeyhint:"done", placeholder:"What the chat calls you"}); f.i.value = S.me; return f; };
  /* who are you? Also: another line, another side */
  function name_(then){
    const f = F, m = sideOf(f), n = nameField(), L = liner(), st = AR.status(), go = btn(m ? "I got " + m.last : "That's me", "btn is-go btn--wide btn--loud"), form = h("form", "fx-form", n.f, el("p", "fx-lab", "What you say"), L.n, st, go); go.type = "submit"; let ok = false;
    form.addEventListener("submit", e => { e.preventDefault(); const v = VX.clean(n.i.value); if (!v){ st.say("Letters, please.", true); return n.i.focus(); } ok = true; change(s => { s.me = v; s.line = L.k; }); AR.shut(); if (!alive(f)) return; cast(f.side, L.k); if (then) then(); else if (f.state === "done") done(); }); const top = h("div", "kart fx-kart", m ? shirt(m, f.lg) : null, h("span", "fx-kart__g", AR.guy({me:true, id:"you"}, "smug"))), T = f.tone && f.side !== null ? f.tone[f.side] : null; if (T) [["--x", T.c], ["--xh", T.hi], ["--xl", T.lo]].forEach(([k, v]) => top.style.setProperty(k, v)); const D = AR.sheet("Put your name on it", top, form); D.onclose = () => { D.onclose = null; if (!ok && then && alive(f)) then(); }; if (!S.me) setTimeout(() => n.i.focus(), 60);
  }
  /* ask the chat: the room is made while the pop out opens, so the link is there when somebody taps Send */
  function ask_(){
    const f = F, keys = document.activeElement.matches(":focus-visible"); if (!f.chat){ f.chat = f.draft || {id:newId(5), lg:f.lg, a:f.men[0].id, b:f.men[1].id, end:false, n:0, votes:[], my:null}; if (S.me) cast(f.side); } if (!f.chat.votes.length) keep(f); tie(f); const making = Y ? Y.make() : Promise.resolve(false); let made = false, D;
    const n = nameField(), L = liner(), hold = h("div", "fx-send"), pic = h("div", "kart fx-post"), many = h("div", "fx-many"), st = AR.status(); pic.style.setProperty("--a", f.tone[0].c); pic.style.setProperty("--b", f.tone[1].c); const say = () => { const v = VX.clean(n.i.value); if (v){ change(s => { s.me = v; s.line = L.k; }); cast(f.side, L.k); } return v; };
    many.append(...[0, 3, 4, 5, 6, 8].map(k => { const b = btn(k ? String(k) : "I say so", "pchip", () => { f.chat = Object.assign({}, f.chat, {n:k}); keep(f); if (Y) Y.push(); [...many.children].forEach(x => x.setAttribute("aria-pressed", String(x === b))); snd("tick"); }); b.setAttribute("aria-pressed", String((f.chat.n || 0) === k)); return b; })); many.setAttribute("role", "group"); many.setAttribute("aria-label", "When does the bell ring?");
    let share = null; const draw = () => { const v = VX.clean(n.i.value); if (!made || !v){ hold.replaceChildren(Object.assign(btn(v ? "Tying the gloves" : "Type your name first", "btn btn--wide btn--loud", () => n.i.focus()), {disabled:!!v})); share = null; return; } if (!share){ say(); share = AR.shareBtn("Send it to the chat", "btn is-go btn--wide btn--loud", {text:() => asks(f), get url(){ say(); return urls(f); }, pic:() => picture(f, "ask"), done:() => { say(); sent = f.chat.id; setTimeout(() => AR.shut(), 400); }}); hold.replaceChildren(share); } };
    n.i.addEventListener("input", draw); n.i.addEventListener("change", () => { if (say() && share) share.redraw(); }); making.then(() => { made = true; if (alive(f)) addr(f); draw(); }); draw();
    D = AR.sheet("Ask the chat", pic, AR.dare({ask:[f.men[0].last, f.men[1].last]}), h("div", "fx-form", n.f, el("p", "fx-lab", "What you say"), L.n, el("p", "fx-lab", "The bell rings after this many"), many, st, hold, h("p", "fx-secret", ico("lock"), "The names stay in your link. We never see them."))); D.onclose = () => { D.onclose = null; if (!alive(f)) return; say(); if (!f.chat.votes.length){ f.draft = f.chat; f.chat = null; untie(); change(s => { delete s.fights[f.draft.id]; }); } done(); addr(f); if (keys) back(f); };
    picture(f, "ask").then(async b => { if (!pic.isConnected) return; const im = el("img"); im.alt = "The poster your chat will see"; im.src = URL.createObjectURL(b); pic.replaceChildren(im); if (!calm()) im.animate([{transform:"translateX(-50%) translateY(-30%) rotate(-16deg) scale(1.2)", opacity:0}, {}], {duration:420, easing:"cubic-bezier(.2,1.4,.4,1)"}); }).catch(() => pic.remove());
  }
  function end_(){ const f = F, c = f.chat; AR.sheet("Ring the bell?", el("p", "sub", "Then it is over and everybody sees who won. " + (c.votes.length === 1 ? "Only one tap" : c.votes.length + " taps") + " so far."), h("div", "fx-form", btn("Ring it", "btn is-go btn--wide btn--loud", () => { f.chat = Object.assign({}, f.chat, {end:true}); keep(f); if (Y) Y.push(); AR.shut(); finale(f); }), btn("Wait for the slow ones", "btn btn--ghost btn--wide", () => AR.shut()))); }
  function finale(f){
    if (!alive(f)) return; const first = !f.belled; f.belled = true; done(); addr(f); if (!first || calm()) return; const z = VX.final(f.chat, f.men[0].last, f.men[1].last), n = VX.count(f.chat); [0, 220, 440].forEach(t => setTimeout(() => snd("coin", {pitch:1.5, vol:.8}), t)); if (n.up && f.side !== null && (n.up > 0) === (f.side === 0)) AR.confetti(90, ["#d8b779", "#fbf6eb", "#8bdbb1"]);      /* only for somebody who was right */ ring.classList.remove("is-hit"); void ring.offsetWidth; ring.classList.add("is-hit"); if (z.alone) R.corner.forEach(u => [...u.children].forEach(x => { if ((x.querySelector("b") || {}).textContent === z.alone) x.classList.add("is-alone"); }));
  }

  /* ---------- the picture for the chat: the same poster as on the screen, 1080 by 1350. mode "ask": who you got? "end": who stood where. wide: 1200 by 630, for a preview of the link ---------- */
  async function picture(f, mode, wide){
    const W = wide ? 1200 : 1080, H = wide ? 630 : 1350, cv = el("canvas"), x = cv.getContext("2d"), end = mode === "end", c = f.chat, n = c ? VX.count(c) : null, T = f.tone || clash(f.lg, f.men[0].t, f.men[1].t); cv.width = W; cv.height = H; await Promise.all(["700 100px ExileHead", "800 100px 'ExileHead'", "700 40px ExileText", "600 40px ExileText"].map(q => document.fonts.load(q)));
    const big_ = f.lg === "nba" ? 1.16 : 1, J = wide ? {w:330 * big_, y:330, x:[300, 900]} : end ? {w:330 * big_, y:440, x:[270, 810]} : {w:430 * big_, y:600, x:[280, 800]};      /* a shirt without sleeves is a smaller drawing */
    x.fillStyle = "#0e2119"; x.fillRect(0, 0, W, H); const m0 = wide ? 28 : 40, foot = wide ? 0 : 88, panel = () => box_(x, m0, m0, W - m0 * 2, H - m0 * 2 - foot, 40); panel(); const felt = x.createLinearGradient(0, 0, 0, H); felt.addColorStop(0, "#1f4838"); felt.addColorStop(1, "#163428"); x.fillStyle = felt; x.fill();
    x.save(); panel(); x.clip(); J.x.forEach((X, i) => { const r = J.w * (wide ? .95 : 1.05), g = x.createRadialGradient(X, J.y, 10, X, J.y, r), k = "#f3dfb4"; g.addColorStop(0, k + "38"); g.addColorStop(.55, k + "14"); g.addColorStop(1, k + "00"); x.fillStyle = g; x.fillRect(X - r, J.y - r, r * 2, r * 2); }); x.restore();
    panel(); x.lineWidth = 2; x.strokeStyle = "rgba(216,183,121,.4)"; x.stroke();
    const pics = await Promise.all(f.men.map(m => STK.image(PL.whole(shirt(m, f.lg)), J.w))), win = end && n && n.up ? n.up > 0 ? 0 : 1 : -1;
    pics.forEach((im, i) => { const w = J.w, hh = w * im.height / im.width; x.save(); if (win > -1 && win !== i) x.globalAlpha = .5; x.shadowColor = "rgba(2,12,7,0.5)"; x.shadowBlur = 30; x.shadowOffsetY = 18; x.drawImage(im, J.x[i] - w / 2, J.y - hh / 2, w, hh); x.restore(); });
    const size = (t, face, max, w, low) => { let s = max; for (; s > (low || 18); s -= low ? 1 : 3){ x.font = face.replace("$", s + "px"); if (x.measureText(t).width <= w) break; } return s; }, D = "700 $ ExileHead", fat = (t, X, Y, s, col, a) => { x.font = D.replace("$", s + "px"); x.textAlign = a || "center"; x.fillStyle = col; x.fillText(t, X, Y); };
    const tag = (t, X, Y) => { x.font = "700 34px ExileText"; x.textAlign = "center"; x.fillStyle = "#d8b779"; x.fillText(t, X, Y + 12); };
    /* the round between the two: "or", and at the end how many stand where */
    const between = (X, Y, s) => { x.save(); x.beginPath(); x.arc(X, Y, s / 2, 0, 7); x.fillStyle = "#132a20"; x.shadowColor = "rgba(2,12,7,0.5)"; x.shadowBlur = 20; x.shadowOffsetY = 8; x.fill(); x.shadowColor = "transparent"; x.lineWidth = 3; x.strokeStyle = "#c09b54"; x.stroke(); x.restore(); const t = end && n ? n.a.length + ":" + n.b.length : "or", k = end && n ? s * .36 : s * .44; fat(t, X, Y + k * .33, k, "#fbf6eb"); };
    /* under his shirt: "Bills QB", then his name */
    const name = (i, y, w, k = 1) => { const m = f.men[i], t = m.last || m.name, X = J.x[i]; x.textAlign = "center"; x.fillStyle = "#c8c1b1"; size(job(m, f.lg), "700 $ ExileText", Math.round(30 * k), w); x.fillText(job(m, f.lg), X, y); if (m.first){ size(m.first, "600 $ ExileText", Math.round(38 * k), w); x.fillStyle = "#fbf6eb"; x.fillText(m.first, X, y + 52 * k); } fat(t, X, y + 136 * k, size(t, D, Math.round(88 * k), w), "#fbf6eb"); };
    if (wide){ const s = size("Who you got?", D, 88, 900); fat("Who you got?", 600, 124, s, "#fbf6eb"); name(0, 508, 500, .62); name(1, 508, 500, .62); between(600, 330, 110); }
    else if (end){ const z = VX.final(c, f.men[0].last, f.men[1].last); tag("The chat has spoken", 540, 100); const q = z.title, s = size(q, D, 110, 900); fat(q, 540, 140 + s * .86, s, "#fbf6eb"); between(540, 440, 170); name(0, 664, 440, .82); name(1, 664, 440, .82);
      const most = Math.min(6, Math.max(n.a.length, n.b.length, 1)), K = Math.min(2, 348 / (most * 66)), rowH = 66 * K, col = async (l, i) => { const X = i ? 552 : 72, W2 = 456, cutAt = l.length > 6 ? 5 : 6; for (let k = 0; k < Math.min(l.length, cutAt); k++){ const v = l[k], y = 816 + k * rowH, g = await STK.image(STK.guy(i === win ? "happy" : win < 0 ? "hope" : "sad", "fx" + v.id), 120), gw = 54 * K, t = VX.said(v.q), two = K > 1.15, bx = X + gw + 22; x.fillStyle = "#132a20"; box_(x, X, y, W2, rowH - 9, 18); x.fill(); x.drawImage(g, X + 10, y + (rowH - 9 - gw * g.height / g.width) / 2, gw, gw * g.height / g.width); x.textAlign = "left"; x.fillStyle = "#fbf6eb"; size(v.by, "700 $ ExileText", two ? Math.round(26 * K) : 29, W2 - gw - 40); const w = x.measureText(v.by).width; if (two && t){ x.fillText(v.by, bx, y + rowH * .4); size(t, "600 $ ExileText", Math.round(18 * K), W2 - gw - 40); x.fillStyle = "#dcd6c8"; x.fillText(t, bx, y + rowH * .73); } else { x.fillText(v.by, bx, y + (rowH - 9) / 2 + 11); if (t && W2 - gw - w - 60 > 90){ size(t, "600 $ ExileText", 22, W2 - gw - w - 52, 13); x.fillStyle = "#dcd6c8"; x.fillText(t, bx + w + 14, y + (rowH - 9) / 2 + 9); } } } if (l.length > cutAt){ x.fillStyle = "#fbf6eb"; x.font = "700 30px ExileText"; x.textAlign = "left"; x.fillText("and " + (l.length - cutAt) + " more", X + 22, 816 + cutAt * rowH + 34); } if (!l.length){ x.fillStyle = "#c8c1b1"; x.font = "700 30px ExileText"; x.textAlign = "center"; x.fillText("Nobody. Not one.", X + W2 / 2, 870); } }; await col(n.a, 0); await col(n.b, 1); x.textAlign = "center"; size(z.text, "700 $ ExileText", 32, 900); x.fillStyle = "#d8b779"; x.fillText(z.text, 540, 1194); }
    else { const by = c && mine(f) ? mine(f).by + " wants to know" : f.day ? "Fight of the day" : f.strap || "Settle it"; tag(by, 540, 116); const s = size("Who you got?", D, 140, 900); fat("Who you got?", 540, 150 + s * .86, s, "#fbf6eb"); between(540, 600, 130); name(0, 950, 440); name(1, 950, 440); }
    if (!wide){ x.textAlign = "left"; x.fillStyle = "#c8c1b1"; x.font = "700 32px ExileText"; x.fillText(end ? "joinexile.com/versus" : "Tap a side: joinexile.com/versus", 48, 1300); x.textAlign = "right"; x.fillStyle = "#fbf6eb"; x.font = "700 56px ExileHead"; x.fillText("Exile.", W - 48, 1304); }
    return new Promise((ok, no) => cv.toBlob(b => b ? ok(new File([b], "exile-" + PL.plain(f.men[0].last + " or " + f.men[1].last).replace(/ /g, "-") + ".jpg", {type:"image/jpeg"})) : no(new Error("no picture")), "image/jpeg", wide ? .84 : .9));
  }
  const box_ = (x, X, Y, w, hh, r) => { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, hh, r); else x.rect(X, Y, w, hh); };

  /* ---------- the next one, your own one, the old arguments ---------- */
  let going = false;
  async function next(){ if (going) return; going = true; const lg = F ? F.lg : AR.league(); snd("flip"); try { const P = await pool(lg), p = VX.next(P, lg, S.seen) || VX.next(P, lg, S.seen.slice(-20)); if (!p) throw new Error(LOST); show(make(lg, p[0], p[1], {strap:VX.tell(p[0], p[1])})); } catch (e) { AR.toast(why(e), true); } finally { going = false; } }
  async function day(lg, my = ++door){ const P = await pool(lg), p = VX.today(P, lg, AR.day()); if (my !== door) return; if (!p) throw new Error("No fight today. That never happened before."); show(make(lg, p[0], p[1], {day:true, strap:"Fight of the day"})); }
  const mini = (a, b, lg, title, fn) => { const n = btn("", "fx-mini", fn); n.append(h("span", "fx-mini__p", shirt(a, lg), shirt(b, lg)), h("span", "fx-mini__n", el("b", null, a.last + " or " + b.last), title ? el("span", "fx-mini__t", title) : null), ico("next")); return AR.spoken(n, (title ? title + ". " : "") + a.name + " or " + b.name); };
  let mine_ = [null, null], drawn = "";
  function more(){
    const f = F, box = $("fx-more"), done_ = f.state === "done", key = f.lg + AR.day(); if (drawn !== key){ drawn = key; mine_ = [null, null]; const row = h("div", "fx-row", AR.leagues(f.lg, lg => day(lg).catch(e => AR.toast(why(e), true))), AR.btnIco("dice", "Surprise me", "btn fx-dice", () => next())), old = h("div", "rail fx-old", ...Array.from({length:6}, () => el("i", "skel fx-mini"))), own = h("section", "fx-own"), chats = h("section", "fx-chats"), H = hd("Old arguments"); chats.id = "fx-chats";
      $("fx-bar").replaceChildren(row); box.replaceChildren(h("section", "", H, old), own, chats); box.own = own; draw2(); pool(f.lg).then(P => { const l = VX.classics(P, f.lg, AR.day()).slice(0, 6); old.replaceChildren(...l.map(c => mini(c.a, c.b, f.lg, c.title, () => show(make(f.lg, c.a, c.b, {strap:c.title}))))); }).catch(() => old.parentNode.remove()); }
    chats_();
  }
  const chats_ = () => { const n = $("fx-chats"), l = Object.values(S.fights).filter(c => c.votes.length && !(F.chat && F.chat.id === c.id)).sort((a, b) => b.at - a.at).slice(0, 4); if (!n) return; n.hidden = !l.length; if (!l.length) return n.replaceChildren(); Promise.all(l.map(c => Promise.all([man(c.lg, c.a), man(c.lg, c.b)]).then(m => m[0] && m[1] ? [c, m] : null).catch(() => null))).then(r => { r = r.filter(Boolean); n.hidden = !r.length; n.replaceChildren(hd("Fights with the chat"), h("ul", "fx-cl", ...r.map(([c, m]) => { const k = VX.count(c), b = btn("", "fx-cr", () => { const f = make(c.lg, m[0], m[1], {chat:c, side:null}); again(f); }); b.append(h("span", "fx-cr__p", shirt(m[0], c.lg), shirt(m[1], c.lg)), h("span", "", el("b", null, m[0].last + " or " + m[1].last), el("small", null, VX.over(c) ? VX.final(c, m[0].last, m[1].last).title : AR.plural(c.votes.length, "tap") + " so far")), el("span", "n", k.a.length + ":" + k.b.length)); return h("li", "", b); }))); }); };
  const again = f => { const v = mine(f); f.side = v ? v.s : null; f.belled = VX.over(f.chat); had = f.chat.votes.length; if (RM && RM.has("versus", f.chat.id)) tie(f); show(f); };
  /* two boxes. The second one only takes men with the same job as the first */
  function draw2(){
    const f = F, box = $("fx-more").own; if (!box) return; const slot = i => { const m = mine_[i], b = btn("", "fx-slot" + (m ? " is-on" : "") + (!m && mine_[1 - i] ? " is-next" : ""), () => seek(i)); b.append(shirt(m || {t:"", num:""}, f.lg), m ? AR.big("", m.last) : el("b", "fx-slot__q", "Pick one"), h("span", "fx-slot__s", ico("search"))); return AR.spoken(b, m ? m.name + ". Pick somebody else" : i ? "Pick the right side" : "Pick the left side"); };
    box.replaceChildren(hd("Your own fight"), h("div", "fx-two", slot(0), el("em", null, "or"), slot(1)));
  }
  function seek(i){
    const lg = F.lg, other = mine_[1 - i], fld = AR.field(other ? "Who fights " + other.last + "?" : "Who fights?", {type:"search", placeholder:"Name or team", autocomplete:"off", autocapitalize:"off", spellcheck:"false", id:"fx-q", enterkeyhint:"search"}), res = h("div", "fx-hits", ...Array.from({length:5}, () => el("i", "skel fx-hit1"))); let men = [];
    const pick = m => { mine_[i] = m; AR.buzz(12); snd("stamp"); if (mine_[0] && mine_[1]){ AR.shut(); const two = mine_; mine_ = [null, null]; Promise.all(two.map(x => man(lg, x.id))).then(([a, b]) => { a = a || two[0]; b = b || two[1]; show(make(lg, Object.assign({}, a, {st:two[0].st}), Object.assign({}, b, {st:two[1].st}), {strap:VX.tell(a, b) || "Your fight"})); draw2(); }); return; } draw2(); seek(1 - i); };
    const draw = () => { const w = fld.i.value.trim(), ok = m => !other || m.id !== other.id && VX.kind(lg, m.pos) === VX.kind(lg, other.pos), base = w ? PL.find(w, [lg]) : men.filter(m => !other || ok(m)).slice().sort((a, b) => other ? Math.abs(a.fame - other.fame) - Math.abs(b.fame - other.fame) : b.fame - a.fame), l = (base.length || !w ? base : PL.near(w, [lg])).filter(m => m.t || w), good = l.filter(ok).slice(0, 14), no = w && !good.length && l.length;
      res.replaceChildren(...(good.length ? good.map(m => { const b = btn("", "fx-hit1", () => pick(m)), st = PL.st(m.st); b.append(shirt(m, lg), h("span", "", el("b", null, m.name), h("small", "", job(m, lg), st ? el("i", "st" + (st.bad ? " st--bad" : ""), st.s) : null)), m.v1 ? h("span", "fx-hit1__v", el("b", "n", PL.n(m.v1)), el("small", null, PL.unit(m.k1, m.v1))) : ico("plus")); return b; }) : [el("p", "sub", no ? l[0].last + " does a different job. That would not be a fight." : "Nobody by that name.")])); };
    AR.sheet(other ? "And who against him?" : "Pick a fighter", fld.f, res); PL.men(lg).then(m => { men = m; PL.index(lg, m); draw(); }).catch(e => res.replaceChildren(el("p", "sub", why(e)))); fld.i.addEventListener("input", () => { if (men.length) draw(); }); fld.i.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); const b = res.querySelector("button"); if (b) b.click(); } }); if (matchMedia("(hover:hover)").matches) setTimeout(() => fld.i.focus(), 60);
  }

  /* ---------- how somebody comes in ---------- */
  const note = (t, s) => AR.sheet(t, el("p", "sub", s), h("div", "fx-form", btn("Show me today's fight", "btn is-go btn--wide", () => AR.shut())));
  function dead(e){ if (!$("fx-bar").firstChild) $("fx-bar").replaceChildren(h("div", "fx-row", AR.leagues(AR.league(), lg => { AR.league(lg); boot(); }))); main.setAttribute("aria-busy", "false"); ring.className = "fx-ring is-dead"; ring.replaceChildren(h("div", "fx-dead", STK.empty("oops"), el("p", null, why(e)), btn("Try again", "btn is-go", () => boot()))); }
  async function chat_(g, r, got, my = ++door){
    const w = S.fights[g.id], c = Object.assign({my:null}, w || {}, w ? VX.join(g, w) : g), [a, b] = await Promise.all([man(g.lg, g.a), man(g.lg, g.b)]); if (my !== door) return; if (!a || !b) throw new Error("One of the two is not on the list any more. Pick another fight."); const f = make(g.lg, a, b, {chat:c}), v = mine(f); if (v) f.side = v.s; f.belled = false; had = c.votes.length; AR.league(g.lg); keep(f); if (r) tie(f, r, got); show(f);
  }
  let door = 0;
  async function boot(){
    const my = ++door, q = EX.q, lg = AR.league(), hash = location.hash, r = window.ROOM ? ROOM.at(hash) : null, bad = async (t, s) => { await day(lg, my); if (my === door) note(t, s); }; was = hash;
    try {
      if (r){ if (r.cut) return await bad(...ROOM.why("cut")); const got = await ROOM.open(r, "versus"); if (my !== door) return; const g = got.no ? null : VX.open(got.text), old = !g && RM && Object.values(S.fights).find(c => { const a = RM.has("versus", c.id); return a && a.code === r.code; }); if (g) return await chat_(g, r, got, my); if (old) return await chat_(old, r, null, my); if (got.no === "net") throw new Error(ROOM.why("net")[1]); return await bad(...ROOM.why(got.no || "cut")); }
      if (/[#&]v=/.test(hash)){ const g = VX.fromLong(hash); if (g) return await chat_(g, null, null, my); return await bad(...(window.ROOM ? ROOM.why("cut") : ["Half of that link is missing", "Ask for it again and tap the whole thing."])); }
      const a = q.get("a"), b = q.get("b"), p = q.get("p"); if (a && b && a !== b){ const [x, y] = await Promise.all([man(lg, a), man(lg, b)]); if (my !== door) return; if (x && y) return show(make(lg, x, y, {strap:VX.tell(x, y)})); }
      if (p){ const P = await pool(lg), x = await man(lg, p), y = x && (VX.foe(P, lg, x.id) || VX.foe(P.concat(Object.assign({s:{}}, x)), lg, x.id)); if (my !== door) return; if (x && y) return show(make(lg, x, y, {strap:VX.tell(x, y)})); }
      await day(lg, my);
    } catch (e) { if (my === door) dead(e); }
  }
  addEventListener("hashchange", e => { const h = (/#.*/.exec(e.newURL || location.href) || [""])[0]; if (h === was || h.length < 4) return; if (location.hash !== h) try { history.replaceState(null, "", h); } catch (_) {} boot(); });      /* the address of the event counts: a fight that was still on its way may have written its own over it */
  boot(); if (window.__test || /[?&]og\b/.test(location.search)) window.FX = {picture, get F(){ return F; }, show, make, man};
})();
