/* The door back to tonight's table (/tonight) and to the couch (/party) on the front page. Loaded only when this phone sits at one of them (the stores "tonight" and "night"), and it asks nobody anything: what it knows is the text tonight.js and night.js kept.
     TND.couch(node)  the same strip for the couch, until the night is over. TND.sofa() has its words
     TND.pier(node)   the same strip for the pier of /legs with a real parlay, until the next morning. TND.legs() has its words
     TND.door(node)   fills the node with one strip, or hides it. Gives back true when something stands there
     TND.words()      [the loud line, the quiet one, does it shake] or null. The first one that fits: a night of mine is over and I have not seen who it was, a table for today, a bill nobody paid, no table today */
(() => {
  "use strict"; if (window.TND || !window.AR) return;
  const el = EX.el, h = AR.h, obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  const CSS = `.tnd{position:relative;isolation:isolate;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 12px;align-items:center;min-height:96px;margin:14px 0;padding:14px 14px 14px 10px;overflow:hidden;border-radius:14px;color:#fdf6e6;text-decoration:none;background:#1b3a2d;box-shadow:inset 0 0 0 1px rgba(216,183,121,.45);transition:background .12s}
@media (hover:hover){.tnd:hover{background:#234838}}
.tnd:active{transform:translateY(1px)} .tnd:focus-visible{outline:3px solid #faf3e2;outline-offset:3px} .tnd__s{width:86px;height:82px} .tnd__s svg{display:block;width:100%;height:100%} .tnd__s.is-isle{width:98px;margin-left:-2px} .tnd.is-due .tnd__s{animation:tnd 2.6s ease-in-out infinite} @keyframes tnd{0%,56%,100%{transform:none}64%{transform:translateY(-8px) rotate(-5deg)}72%{transform:none}80%{transform:translateY(-4px) rotate(4deg)}88%{transform:none}}
.tnd__t{min-width:0;display:grid;gap:4px} .tnd__t b{font:700 1.3rem/1.08 var(--disp);text-transform:none;text-wrap:balance} .tnd__t span{color:#e3ddcd;font:600 .94rem/1.3 var(--ui);text-wrap:pretty} .tnd .ico{width:20px;height:20px;stroke:#c8c1b1} @media (min-width:900px){.tnd{padding:10px 18px 10px 14px;gap:4px 16px} .tnd__s{height:76px} .tnd__t b{font-size:1.4rem}} @media (prefers-reduced-motion:reduce){.tnd__s{animation:none!important}} html.calm .tnd__s{animation:none!important} html.big-text .tnd{grid-template-columns:minmax(0,1fr) auto} html.big-text .tnd__s{display:none}`;
  const dayOf = ms => new Intl.DateTimeFormat("en-CA", {timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit"}).format(new Date(ms - 4 * 36e5));      /* the same day as in tonight-brain.js */
  function words(){
    const m = obj(AR.store.get("tonight")), t = obj(obj(m.t)[m.last]); let T; try { T = JSON.parse(t.t); } catch (_) { return null; } const N = obj(T.n), M = obj(T.m), L = Object.keys(N).filter(x => !(obj(N[x]).o && !obj(N[x]).g)).sort() /* a quick round that nobody started is no night: whoever asked for it sits alone, the last night counts */, today = dayOf(AR.now()), me = obj(m.as)[m.last] || m.me, d = L[L.length - 1];
    const name = k => k === me ? "you" : k === "penny" ? "Penny" : obj(M[k]).n || "somebody", sign = "last one " + (String(obj(T.w)[0] || (T.w || [])[0] || "") || "gets exiled") + ".", cap = s => s.charAt(0).toUpperCase() + s.slice(1), late = L.filter(x => x < today && obj(obj(N[x]).p)[me] && !(t.saw || []).includes(x)).pop();
    if (!d){ /* seats only, saved at night: the cards come at 10 in the morning in New York */
      const men = Object.keys(M).filter(k => !obj(M[k]).g), rest = men.filter(k => k !== me && k !== "penny"), old = t.at > 1e12 && AR.now() - t.at > 4 * 864e5, hr = +new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", hour:"numeric", hourCycle:"h23"}).format(new Date(AR.now())), up = hr > 9 && hr < 22; if (!men.length || old) return null;
      return [rest.length ? cap(AR.names(rest.map(name), 2)) + (rest.length > 1 ? " have seats." : " has a seat.") : "Your table is waiting.", (up ? "Cards are up. Pick your 3. " : "Cards come up at " + AR.time(today + "T15:00:00Z") + ". ") + cap(sign), up]; }
    if (late) return ["Who was last?", "All cards are done. " + cap(sign), true];
    const p = obj(N[d].p), men = Object.keys(p).filter(k => M[k] && !M[k].g).sort((a, b) => p[a][1] - p[b][1]), day = d === today ? "tonight" : new Date(d + "T17:00:00Z").toLocaleDateString("en-US", {weekday:"long", timeZone:"UTC"});
    /* three strikes and out, home with a win or after three nights in a row without last place (strikes in tonight-brain.js, this small file comes without it). exiled: {who: nights still to go}. The words are shorter than at the table: two lines, so the page under them does not move */
    const W = obj(T.h), V = obj(T.s), at = q => q[0] === "q" ? +q.slice(1) * 1e4 : Date.parse(q + "T17:00:00Z") + 432e5, n_ = {}, exiled = {}, free = k => { n_[k] = 0; delete exiled[k]; }; Object.keys(W).filter(q => Array.isArray(W[q])).sort((a, b) => at(a) - at(b)).forEach(q => { const [z, a] = W[q], s = obj(V[q]); free(a); Object.keys(s).filter(k => k !== z).forEach(k => { if (s[k] > 2) free(k); else if (exiled[k]) exiled[k] = 3 - s[k]; }); if (z !== "penny" && z !== a && (exiled[z] || (n_[z] = (n_[z] || 0) + 1) > 2)) exiled[z] = 3; });
    const way = n => (n > 2 ? "Three nights" : n > 1 ? "Two more nights" : "One more night") + " without last place, then home.", isle_ = k => M[k] || {x:k};
    if (d >= today){ if ((t.saw || []).includes(d)) return ["Same table tomorrow?", "The link stays the same. New cards at " + AR.time(today + "T15:00:00Z") + "."]; if (p[me]) return ["Your table " + (d === today ? "tonight" : "for " + day), (men.length > 1 ? men.length + " are in. " : "Only you are in. ") + cap(sign)]; return [men.length ? cap(AR.names(men.map(name), 2)) + (men.length > 1 ? " are in." : " is in.") : "Your table is open.", exiled[me] ? way(exiled[me]) : "Pick your 3. " + cap(sign), true, exiled[me] ? isle_(me) : null]; }
    /* no table for today. Somebody may still owe one (the bills, tonight-brain.js): mine first */
    if (today > dayOf(Math.max(Date.parse(d + "T17:00:00Z"), ...L.map(x => (N[x].t || 0) * 6e4)) + 4 * 864e5)) return null; const H_ = obj(T.h), was = H_[d], owes = Object.keys(obj(T.b)).filter(k => H_[k] && Array.isArray(T.b[k]) && !T.b[k][1]).map(k => ({k:T.b[k][4] || H_[k][0], w:cap(String(T.b[k][0])) + (T.b[k][3] > 1 ? ", " + (T.b[k][3] === 2 ? "twice" : T.b[k][3] + " times") : "") + ". "})), mine = owes.filter(o => o.k === me).pop(), his = owes.filter(o => o.k !== me && M[o.k]).pop();
    if (exiled[me]) return ["You are exiled.", way(exiled[me]), true, isle_(me)]; if (mine) return ["You still owe one.", mine.w + "Prove it, or double or nothing.", true]; if (his) return [name(his.k) + " still owes one.", his.w + "Same table tonight?"];
    const gone = Object.keys(exiled).find(k => M[k] && !M[k].g); if (gone) return [name(gone) + " is exiled.", way(exiled[gone]), false, M[gone]];
    return ["Same table tonight?", (was ? "Last time it was " + name(was[0]) + ". " : "") + "The link stays the same."];
  }
  /* who is in exile sits on the island, everybody else gets the crane */
  const isle = m => { const s = STK.island([m.l ? Object.assign({id:m.x}, m.l) : m.x], 1); s.setAttribute("viewBox", "44 22 304 206"); return s; };
  const draw = (n, k, m, art) => { if (window.STK){ n.classList.toggle("is-isle", !!m); return n.replaceChildren(m ? isle(m) : AR.sticker(art || "tonight")); } if (k) setTimeout(() => { if (n.isConnected) draw(n, k - 1, m, art); }, 400); };      /* on the front page the stickers come after the first man (start.js, "ink"): wait for them, do not ask for them */
  /* the couch: whose it is, when it starts, who sits there, and what this phone has not called yet */
  function sofa(){
    const m = obj(AR.store.get("night")), e = obj(obj(m.list)[m.cur]), N = obj(e.N), R = obj(N.r), M = obj(N.m), me = e.who, t = AR.now(), g = obj(R.g), st = Date.parse(g.st), I = obj(M[me]), nye = R.k === "nye"; if (!I.n || I.z || !st) return null;
    const men = Object.keys(M).filter(k => obj(M[k]).n && !M[k].z).sort((a, b) => M[a].j - M[b].j), b = men.includes((N.b || [])[0]) ? N.b[0] : men[0], own = b === me ? "Your couch" : M[b].n + (/s$/i.test(M[b].n) ? "'" : "'s") + " couch", Q = Array.isArray(R.q) ? R.q : [], A = I.r === R.s ? obj(I.a) : {}, left = Q.filter((k, i) => A[i] === undefined && (men.length > 1 || k[0] !== "w")).length, end = nye ? R.mid || st + 6 * 36e5 : st + 4.5 * 36e5;
    if (t > end + 12 * 36e5 || !nye && t - (e.t || 0) > 72e6) return null; if (men.length < 2 && !Object.keys(A).length) return null;
    /* midnight, and calls are still open: nobody has won yet */ const X = obj(R.x), open = nye && !(X.e && X.e[0]) ? Q.filter((k, i) => !(Array.isArray(X[i]) && X[i][0] !== null)).length : 0; if (t > end && open && t < end + 6 * 36e5) return ["Who wins the night?", own + ". " + (open > 1 ? open + " calls are" : "One call is") + " still open.", true];
    if (t > end || obj(R.x).e && R.x.e[0]) return ["Who won the night?", own + ". Somebody wears the crown.", true];
    const n = men.length > 1 ? men.length + " are in." : "Only you are in.", more = left ? " " + left + (left > 1 ? " calls" : " call") + " left for you." : ""; return t < st ? [own, AR.near(g.st) + ". " + n + more, !!left] : [own + " is on", men.length > 1 ? "Tap what happens. " + n : "Get the room in.", true];
  }
  /* the days after: the season goes on under the same link. w: my place in the week k, cap: I wear the hat, at: when something happened last */
  function week(w, t){
    if (!(w.n > 0) || t - w.at > 10 * 864e5) return null; const k = Math.floor((Math.floor((t - 324e5) / 864e5) - 5) / 7); const v = obj(w.m); if (w.k === k - 1 && w.n > 1) return ["The week is over", v.n ? "Did you beat " + v.n + "?" : "Who wears the captain's hat?", true]; if (w.k !== k) return ["Who goes next?", "Your group's pier is empty.", false];
    const th = "You are " + w.i + (w.i % 10 === 1 && w.i !== 11 ? "st" : w.i % 10 === 2 && w.i !== 12 ? "nd" : w.i % 10 === 3 && w.i !== 13 ? "rd" : "th") + " of " + w.n;
    /* head to head. m: n the friend, x my points, y theirs, w: 1 I lead, -1 they do, s: somebody has begun */
    if (v.n){ const p = Math.round(Math.abs(v.x - v.y) * 10) / 10, by = p > 0 ? " by " + p : "", d = (k + 1) * 7 + 5 - Math.floor((t - 324e5) / 864e5); return [v.w > 0 ? "You lead " + v.n + by : v.w < 0 ? v.n + " leads you" + by : v.s ? "You and " + v.n + " are level" : "This week you play " + v.n, (d < 2 ? "It ends tonight." : d + " nights to go.") + (w.cap || w.i ? " " + ((w.cap ? "You are the captain" : th) + ".").replace(/ /g, "\u00a0") : ""), v.w < 0]; }
    return ["Who goes next?", w.cap ? "You are the captain this week." : w.i ? th + " this week." : "The saws are ready.", false];
  }
  /* the pier: legs.js writes down what it saw last (exile_legs.door). me: is it mine, st: "wet", "dry" or nothing yet */
  function legs(){
    const d = obj(obj(AR.store.get("legs")).door), t = AR.now(); if (!d.n || !(d.last + 14 * 36e5 > t)) return week(obj(d.w), t) || (d.e > t - 3 * 864e5 ? ["Who goes first?", "Your group's pier is empty.", false] : null); const who = d.who || "Your friend", own = d.me ? "Your" : who + (/s$/i.test(who) ? "'" : "'s"), l = d.n === 1 ? " leg" : " " + d.n + " legs";
    if (d.st === "dry") return [d.me ? "You stay dry" : who + " stays dry", d.why || (d.n === 1 ? "The leg held." : "All " + d.n + " legs held."), false]; if (d.st === "wet") return [d.me ? "You are in the water" : who + " is in the water", d.why || "One leg broke.", false];
    if (d.out) return [d.me ? "You are out" : who + " is out", (d.out === "0" ? "" : d.out + " points. ") + (d.me ? "Would it have hit?" : "Too early?"), false]; if (d.one) return [own + " last leg", "Cash out or let it ride?", true];
    if (t >= d.first) return [own + l, "It is on. See which one shakes.", true]; return [own + l, AR.near(new Date(d.first).toISOString()) + ". " + (d.saws ? AR.plural(d.saws, "friend is", "friends are") + " sawing." : d.me ? "Nobody saws yet." : "Which one breaks?"), false];
  }
  /* for the panel on the front page: who sits at the table of tonight, and who has picked. null when there is none for today */
  function men(){
    const m = obj(AR.store.get("tonight")), t = obj(obj(m.t)[m.last]); let T; try { T = JSON.parse(t.t); } catch (_) { return null; } const N = obj(T.n), M = obj(T.m), d = Object.keys(N).filter(x => !(obj(N[x]).o && !obj(N[x]).g)).sort().pop(), me = obj(m.as)[m.last] || m.me; if (!d || d !== dayOf(AR.now())) return null; const p = obj(N[d].p);
    return {men:Object.keys(M).filter(k => !obj(M[k]).g).map(k => ({k, me:k === me, inn:!!p[k], n:k === "penny" ? "Penny" : obj(M[k]).n || "Somebody", face:obj(M[k]).l ? Object.assign({id:M[k].x || k}, M[k].l) : obj(M[k]).x || k}))};
  }
  /* the link of that table, the same as on /tonight. It needs the rules of the table (tonight-brain.js) */
  const url = () => { const m = obj(AR.store.get("tonight")), t = obj(obj(m.t)[m.last]), T = (window.TNB && TNB.open(t.t)) || JSON.parse(t.t), r = (obj(AR.store.get("rooms"))["tonight " + m.last] || [])[0], i = window.TNB ? TNB.SIGNS.indexOf((T.w || [])[0] || "") + 1 : 0; return location.origin + "/tonight" + (i ? "?last=" + i : "") + (r ? "#r=" + r : window.TNB ? "#g=" + TNB.link(T, AR.now()) : ""); };
  const pier = node => fill(node, legs(), "/legs", "legs"), couch = node => fill(node, sofa(), "/party", "party"), door = node => fill(node, words(), "/tonight");
  function fill(node, w, to, art){
    if (!node) return false; if (!w){ node.remove(); return false; }
    if (!document.getElementById("tnd-css")){ const s = el("style"); s.id = "tnd-css"; s.textContent = CSS; document.head.append(s); }
    const a = h("a", "tnd" + (w[2] ? " is-due" : ""), h("span", "tnd__s" + (w[3] ? " is-isle" : "")), h("span", "tnd__t", el("b", null, w[0]), el("span", null, w[1])), AR.ico("next")); a.href = to; a.firstChild.setAttribute("aria-hidden", "true"); node.replaceChildren(a); draw(a.firstChild, 40, w[3], art); return true;
  }
  window.TND = {door, words, couch, sofa, pier, legs, men, link:url};
})();
