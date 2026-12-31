/* The door back to tonight's table (/tonight) and to the couch (/party) on the front page. Loaded only when this phone sits at one of them (the stores "tonight" and "night"), and it asks nobody anything: what it knows is the text tonight.js and night.js kept.
     TND.couch(node)  the same strip for the couch, until the night is over. TND.sofa() has its words
     TND.pier(node)   the same strip for the pier of /legs with a real parlay, until the next morning. TND.legs() has its words
     TND.door(node)   fills the node with one strip, or hides it. Gives back true when something stands there
     TND.words()      [the loud line, the quiet one, does it shake] or null. The first one that fits: a night of mine is over and I have not seen who it was, a table for today, a bill nobody paid, no table today */
(() => {
  "use strict"; if (window.TND || !window.AR) return;
  const el = EX.el, h = AR.h, obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  const CSS = `.tnd{position:relative;isolation:isolate;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 12px;align-items:center;min-height:96px;margin:14px 0;padding:14px 14px 14px 10px;overflow:hidden;border-radius:24px;color:#fff;text-decoration:none;background:radial-gradient(2px 2px at 44% 26%,#fff,transparent),radial-gradient(1.5px 1.5px at 62% 14%,#cfe0ff,transparent),radial-gradient(1.5px 1.5px at 83% 30%,#fff,transparent),linear-gradient(180deg,#060C3C 0,#1728A8 62%,#3F5DF6 100%);box-shadow:inset 0 0 0 2px rgba(142,164,255,.45),inset 0 2px 0 rgba(255,255,255,.45),0 6px 0 #070D42,0 16px 30px rgba(2,5,30,.45)}
.tnd:active{transform:translateY(3px)} .tnd:focus-visible{outline:3px solid #fff;outline-offset:3px} .tnd__s{width:86px;height:82px} .tnd__s svg{display:block;width:100%;height:100%} .tnd__s.is-isle{width:98px;margin-left:-2px} .tnd.is-due .tnd__s{animation:tnd 2.6s ease-in-out infinite} @keyframes tnd{0%,56%,100%{transform:none}64%{transform:translateY(-8px) rotate(-5deg)}72%{transform:none}80%{transform:translateY(-4px) rotate(4deg)}88%{transform:none}}
.tnd__t{min-width:0;display:grid;gap:4px} .tnd__t b{font:italic 900 1.4rem/1 var(--disp);text-transform:uppercase;text-wrap:balance} .tnd__t span{color:#E3EAFF;font:600 .94rem/1.3 var(--ui);text-wrap:pretty} .tnd .ico{width:22px;height:22px} @media (min-width:900px){.tnd{min-height:112px;padding:14px 22px 14px 18px;gap:4px 22px} .tnd__s{width:104px;height:96px} .tnd__s.is-isle{width:128px;margin-left:-6px} .tnd__t b{font-size:1.8rem} .tnd__t span{font-size:1.04rem}} @media (prefers-reduced-motion:reduce){.tnd__s{animation:none!important}} html.calm .tnd__s{animation:none!important} html.big-text .tnd{grid-template-columns:minmax(0,1fr) auto} html.big-text .tnd__s{display:none}`;
  const dayOf = ms => new Intl.DateTimeFormat("en-CA", {timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit"}).format(new Date(ms - 4 * 36e5));      /* the same day as in tonight-brain.js */
  function words(){
    const m = obj(AR.store.get("tonight")), t = obj(obj(m.t)[m.last]); let T; try { T = JSON.parse(t.t); } catch (_) { return null; } const N = obj(T.n), M = obj(T.m), L = Object.keys(N).sort(), today = dayOf(AR.now()), me = obj(m.as)[m.last] || m.me, d = L[L.length - 1];
    const name = k => k === me ? "you" : k === "penny" ? "Penny" : obj(M[k]).n || "somebody", sign = "last one " + (String(obj(T.w)[0] || (T.w || [])[0] || "") || "gets exiled") + ".", cap = s => s.charAt(0).toUpperCase() + s.slice(1), late = L.filter(x => x < today && obj(obj(N[x]).p)[me] && !(t.saw || []).includes(x)).pop();
    if (!d){ /* seats only, saved at night: the cards come at 10 in the morning in New York */
      const men = Object.keys(M).filter(k => !obj(M[k]).g), rest = men.filter(k => k !== me && k !== "penny"), old = t.at > 1e12 && AR.now() - t.at > 4 * 864e5, hr = +new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", hour:"numeric", hourCycle:"h23"}).format(new Date(AR.now())), up = hr > 9 && hr < 22; if (!men.length || old) return null;
      return [rest.length ? cap(AR.names(rest.map(name), 2)) + (rest.length > 1 ? " have seats." : " has a seat.") : "Your table is waiting.", (up ? "Cards are up. Pick your 3. " : "Cards come up at " + AR.time(today + "T15:00:00Z") + ". ") + cap(sign), up]; }
    if (late) return ["Who was last?", "All cards are done. " + cap(sign), true];
    const p = obj(N[d].p), men = Object.keys(p).filter(k => M[k] && !M[k].g).sort((a, b) => p[a][1] - p[b][1]), day = d === today ? "tonight" : new Date(d + "T17:00:00Z").toLocaleDateString("en-US", {weekday:"long", timeZone:"UTC"});
    /* three strikes since the last win: exiled (strikes in tonight-brain.js, this small file comes without it) */
    const W = obj(T.h), at = q => q[0] === "q" ? +q.slice(1) * 1e4 : Date.parse(q + "T17:00:00Z") + 432e5, n_ = {}, exiled = {}; Object.keys(W).filter(q => Array.isArray(W[q])).sort((a, b) => at(a) - at(b)).forEach(q => { const [z, a] = W[q]; n_[a] = 0; delete exiled[a]; if (z !== "penny" && z !== a && !exiled[z] && (n_[z] = (n_[z] || 0) + 1) > 2) exiled[z] = 1; }); const home = "Win it and you are home.";
    if (d >= today){ if ((t.saw || []).includes(d)) return ["Same table tomorrow?", "The link stays the same. New cards at " + AR.time(today + "T15:00:00Z") + "."]; if (p[me]) return ["Your table " + (d === today ? "tonight" : "for " + day), (men.length > 1 ? men.length + " are in. " : "Only you are in. ") + cap(sign)]; return [men.length ? cap(AR.names(men.map(name), 2)) + (men.length > 1 ? " are in." : " is in.") : "Your table is open.", exiled[me] ? "You are exiled. " + home : "Pick your 3. " + cap(sign), true]; }
    /* no table for today. Somebody may still owe one (the bills, tonight-brain.js): mine first */
    if (today > dayOf(Math.max(Date.parse(d + "T17:00:00Z"), ...L.map(x => (N[x].t || 0) * 6e4)) + 4 * 864e5)) return null; const H_ = obj(T.h), was = H_[d], owes = Object.keys(obj(T.b)).filter(k => H_[k] && Array.isArray(T.b[k]) && !T.b[k][1]).map(k => ({k:T.b[k][4] || H_[k][0], w:cap(String(T.b[k][0])) + (T.b[k][3] > 1 ? ", " + (T.b[k][3] === 2 ? "twice" : T.b[k][3] + " times") : "") + ". "})), mine = owes.filter(o => o.k === me).pop(), his = owes.filter(o => o.k !== me && M[o.k]).pop();
    if (exiled[me]) return ["You are exiled.", "Same table tonight? " + home, true, M[me] || {x:me}]; if (mine) return ["You still owe one.", mine.w + "Prove it, or double or nothing.", true]; if (his) return [name(his.k) + " still owes one.", his.w + "Same table tonight?"];
    const gone = Object.keys(exiled).find(k => M[k] && !M[k].g); if (gone) return [name(gone) + " is exiled.", "Only a win brings them home. Same table tonight?", false, M[gone]];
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
    if (d.st === "dry") return [d.me ? "You stay dry" : who + " stays dry", d.n === 1 ? "The leg held." : "All " + d.n + " legs held.", false]; if (d.st === "wet") return [d.me ? "You are in the water" : who + " is in the water", d.why || "One leg broke.", false];
    if (d.out) return [d.me ? "You are out" : who + " is out", (d.out === "0" ? "" : d.out + " points. ") + (d.me ? "Would it have hit?" : "Too early?"), false]; if (d.one) return [own + " last leg", "Cash out or let it ride?", true];
    if (t >= d.first) return [own + l, "It is on. See which one shakes.", true]; return [own + l, AR.near(new Date(d.first).toISOString()) + ". " + (d.saws ? AR.plural(d.saws, "friend is", "friends are") + " sawing." : d.me ? "Nobody saws yet." : "Which one breaks?"), false];
  }
  const pier = node => fill(node, legs(), "/legs", "legs"), couch = node => fill(node, sofa(), "/party", "party"), door = node => fill(node, words(), "/tonight");
  function fill(node, w, to, art){
    if (!node) return false; if (!w){ node.remove(); return false; }
    if (!document.getElementById("tnd-css")){ const s = el("style"); s.id = "tnd-css"; s.textContent = CSS; document.head.append(s); }
    const a = h("a", "tnd" + (w[2] ? " is-due" : ""), h("span", "tnd__s" + (w[3] ? " is-isle" : "")), h("span", "tnd__t", el("b", null, w[0]), el("span", null, w[1])), AR.ico("next")); a.href = to; a.firstChild.setAttribute("aria-hidden", "true"); node.replaceChildren(a); draw(a.firstChild, 40, w[3], art); return true;
  }
  window.TND = {door, words, couch, sofa, pier, legs};
})();
