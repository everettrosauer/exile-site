/* The door back to tonight's table (/tonight) on the front page. Loaded only when this phone sits at one (the store "tonight"), and it asks nobody anything: what it knows is the text tonight.js kept.
     TND.door(node)   fills the node with one strip, or hides it. Gives back true when something stands there
     TND.words()      [the loud line, the quiet one, does it shake] or null. The first one that fits: a night of mine is over and I have not seen who it was, a table for today, no table today */
(() => {
  "use strict"; if (window.TND || !window.AR) return;
  const el = EX.el, h = AR.h, obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  const CSS = `.tnd{position:relative;isolation:isolate;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 12px;align-items:center;min-height:96px;margin:14px 0;padding:14px 14px 14px 10px;overflow:hidden;border-radius:24px;color:#fff;text-decoration:none;background:radial-gradient(2px 2px at 44% 26%,#fff,transparent),radial-gradient(1.5px 1.5px at 62% 14%,#cfe0ff,transparent),radial-gradient(1.5px 1.5px at 83% 30%,#fff,transparent),linear-gradient(180deg,#060C3C 0,#1728A8 62%,#3F5DF6 100%);box-shadow:inset 0 0 0 2px rgba(142,164,255,.45),inset 0 2px 0 rgba(255,255,255,.45),0 6px 0 #070D42,0 16px 30px rgba(2,5,30,.45)}
.tnd:active{transform:translateY(3px)} .tnd:focus-visible{outline:3px solid #fff;outline-offset:3px} .tnd__s{width:86px;height:82px} .tnd__s svg{display:block;width:100%;height:100%} .tnd.is-due .tnd__s{animation:tnd 2.6s ease-in-out infinite} @keyframes tnd{0%,56%,100%{transform:none}64%{transform:translateY(-8px) rotate(-5deg)}72%{transform:none}80%{transform:translateY(-4px) rotate(4deg)}88%{transform:none}}
.tnd__t{min-width:0;display:grid;gap:4px} .tnd__t b{font:italic 900 1.4rem/1 var(--disp);text-transform:uppercase;text-wrap:balance} .tnd__t span{color:#E3EAFF;font:600 .94rem/1.3 var(--ui);text-wrap:pretty} .tnd .ico{width:22px;height:22px} @media (min-width:900px){.tnd{min-height:112px;padding:14px 22px 14px 18px;gap:4px 22px} .tnd__s{width:104px;height:96px} .tnd__t b{font-size:1.8rem} .tnd__t span{font-size:1.04rem}} @media (prefers-reduced-motion:reduce){.tnd__s{animation:none!important}} html.calm .tnd__s{animation:none!important} html.big-text .tnd{grid-template-columns:minmax(0,1fr) auto} html.big-text .tnd__s{display:none}`;
  const dayOf = ms => new Intl.DateTimeFormat("en-CA", {timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit"}).format(new Date(ms - 4 * 36e5));      /* the same day as in tonight-brain.js */
  function words(){
    const m = obj(AR.store.get("tonight")), t = obj(obj(m.t)[m.last]); let T; try { T = JSON.parse(t.t); } catch (_) { return null; } const N = obj(T.n), M = obj(T.m), L = Object.keys(N).sort(), today = dayOf(AR.now()), me = obj(m.as)[m.last] || m.me, d = L[L.length - 1];
    const name = k => k === me ? "you" : k === "penny" ? "Penny" : obj(M[k]).n || "somebody", sign = "last one " + (String(obj(T.w)[0] || (T.w || [])[0] || "") || "gets exiled") + ".", cap = s => s.charAt(0).toUpperCase() + s.slice(1), late = L.filter(x => x < today && obj(obj(N[x]).p)[me] && !(t.saw || []).includes(x)).pop();
    if (!d){ /* seats only, saved at night: the cards come at 10 in the morning in New York */
      const men = Object.keys(M).filter(k => !obj(M[k]).g), rest = men.filter(k => k !== me && k !== "penny"), old = t.at > 1e12 && AR.now() - t.at > 4 * 864e5, hr = +new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", hour:"numeric", hourCycle:"h23"}).format(new Date(AR.now())), up = hr > 9 && hr < 22; if (!men.length || old) return null;
      return [rest.length ? cap(AR.names(rest.map(name), 2)) + (rest.length > 1 ? " have seats." : " has a seat.") : "Your table is waiting.", (up ? "Cards are up. Pick your 3. " : "Cards come up at " + AR.time(today + "T15:00:00Z") + ". ") + cap(sign), up]; }
    if (late) return ["Who was last?", "All cards are done. " + cap(sign), true];
    const p = obj(N[d].p), men = Object.keys(p).filter(k => M[k] && !M[k].g).sort((a, b) => p[a][1] - p[b][1]), day = d === today ? "tonight" : new Date(d + "T17:00:00Z").toLocaleDateString("en-US", {weekday:"long", timeZone:"UTC"});
    if (d >= today){ if ((t.saw || []).includes(d)) return ["Same table tomorrow?", "The link stays the same. New cards at " + AR.time(today + "T15:00:00Z") + "."]; if (p[me]) return ["Your table " + (d === today ? "tonight" : "for " + day), (men.length > 1 ? men.length + " are in. " : "Only you are in. ") + cap(sign)]; return [men.length ? cap(AR.names(men.map(name), 2)) + (men.length > 1 ? " are in." : " is in.") : "Your table is open.", "Pick your 3. " + cap(sign), true]; }
    const was = obj(T.h)[d]; return today <= dayOf(Date.parse(d + "T17:00:00Z") + 4 * 864e5) ? ["Same table tonight?", (was ? "Last time it was " + name(was[0]) + ". " : "") + "The link stays the same."] : null;
  }
  const draw = (n, k) => { if (window.STK) return n.replaceChildren(AR.sticker("tonight")); if (k) setTimeout(() => { if (n.isConnected) draw(n, k - 1); }, 400); };      /* on the front page the stickers come after the first man (start.js, "ink"): wait for them, do not ask for them */
  function door(node){
    if (!node) return false; const w = words(); if (!w){ node.remove(); return false; }
    if (!document.getElementById("tnd-css")){ const s = el("style"); s.id = "tnd-css"; s.textContent = CSS; document.head.append(s); }
    const a = h("a", "tnd" + (w[2] ? " is-due" : ""), h("span", "tnd__s"), h("span", "tnd__t", el("b", null, w[0]), el("span", null, w[1])), AR.ico("next")); a.href = "/tonight"; a.firstChild.setAttribute("aria-hidden", "true"); node.replaceChildren(a); draw(a.firstChild, 40); return true;
  }
  window.TND = {door, words};
})();
