/* The door to somebody's time capsule (/capsule) on the front page. Loaded only when this phone has one (the store "capsules"), and it asks nobody anything: capsule.js wrote down the days.
     CAPD.door(node)   fills the node with one strip, or hides it. Gives back true when something stands there. What it says, the first one that fits:
                       an envelope is due and nobody opened it here, the lid went on while nobody looked, the lid is still off. On every other day: nothing at all
   The store: {list:{id:{d:[[which, when it opens (ms), what it is called]], shut: when the lid goes on (ms), n: how many are in, me: which one is me, seen:{shut, me, sb, nba, last}, at}}} */
(() => {
  "use strict"; if (window.CAPD || !window.AR) return;
  const el = EX.el, h = AR.h, obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  const CSS = `.capd{position:relative;isolation:isolate;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 14px;align-items:center;min-height:96px;margin:14px 0;padding:12px 14px 12px 12px;overflow:hidden;border-radius:16px;color:#fdf6e6;text-decoration:none;background:linear-gradient(180deg,#17241f 0,#27523f 58%,#b7a992 58.5%,#7e6b5d 100%);box-shadow:inset 0 0 0 1px rgba(161,155,145,0.45),0 16px 30px rgba(1,4,2,0.27)}
.capd::before{content:"";position:absolute;z-index:-1;inset:0;background:linear-gradient(90deg,transparent 56px,rgba(9,32,22,0.9) 124px,#0d251b 170px)} .capd:active{transform:translateY(1px)} .capd:focus-visible{outline:3px solid #faf3e2;outline-offset:3px} .capd__s{width:84px;height:76px} .capd__s svg{display:block;width:100%;height:100%} .capd.is-due .capd__s{animation:capd 2.4s ease-in-out infinite} @keyframes capd{0%,56%,100%{transform:none}62%{transform:rotate(-7deg)}70%{transform:rotate(7deg)}78%{transform:rotate(-4deg)}86%{transform:rotate(3deg)}}
.capd__t{min-width:0;display:grid;gap:4px} .capd__t b{font:700 1.32rem/1 var(--disp);text-transform:none;text-wrap:balance} .capd__t span{color:#e3ddcd;font:600 .92rem/1.3 var(--ui);text-wrap:pretty} .capd .ic,.capd .ico{width:22px;height:22px} @media (min-width:900px){.capd{min-height:112px;padding:14px 22px 14px 18px;gap:4px 22px} .capd__s{width:104px;height:90px} .capd__t b{font-size:1.7rem} .capd__t span{font-size:1rem}} @media (prefers-reduced-motion:reduce){.capd__s{animation:none!important}} html.big-text .capd{grid-template-columns:minmax(0,1fr) auto} html.big-text .capd__s{display:none}`;
  const till = ms => { const m = Math.max(1, Math.floor(ms / 6e4)), d = Math.floor(m / 1440), t = Math.floor(m % 1440 / 60); return d ? AR.plural(d, "day") + (t ? " " + AR.plural(t, "hour") : "") : t ? AR.plural(t, "hour") : AR.plural(m, "minute"); };      /* the same words as on the page */
  /* [the loud line, the quiet one, which capsule, does it shake] */
  function words(){
    const now = AR.now(), L = Object.entries(obj(obj(AR.store.get("capsules")).list)).map(([id, e]) => ({id, e:obj(e)})).filter(x => /^[a-z2-9]{8}$/.test(x.id) && Number(x.e.shut) > 0 && Array.isArray(x.e.d)).sort((a, b) => (Number(b.e.at) || 0) - (Number(a.e.at) || 0));
    for (const {id, e} of L){ if (e.shut > now) continue; const due = e.d.find(x => Array.isArray(x) && Number(x[1]) <= now && now - x[1] < 45 * 864e5 && !obj(e.seen)[x[0]]); if (due) return [now - due[1] < 864e5 ? "An envelope opens today." : "An envelope is ready.", String(due[2] || "It").slice(0, 30) + ". Go and rip it open.", id, true]; }
    const s = L.find(x => x.e.shut <= now && now - x.e.shut < 7 * 864e5 && !obj(x.e.seen).shut); if (s) return ["The lid is on.", "Come and see how it went under.", s.id];
    const o = L.find(x => x.e.shut > now && x.e.me), n = o ? Number(o.e.n) || 1 : 0; if (o) return ["Your capsule is still open.", (n > 1 ? n + " are in." : "Only you are in.") + " The lid goes on in " + till(o.e.shut - now) + ".", o.id];
    return null;
  }
  /* on the front page the stickers come after the first man (start.js, "ink"): wait for them, do not ask for them */
  const draw = (n, k) => { if (window.STK) return n.replaceChildren(AR.sticker("capsule")); if (k) setTimeout(() => { if (n.isConnected) draw(n, k - 1); }, 400); };
  function door(node){
    if (!node) return false; const w = words(); if (!w){ node.replaceChildren(); node.hidden = true; return false; }
    if (!document.getElementById("capd-css")){ const s = el("style"); s.id = "capd-css"; s.textContent = CSS; document.head.append(s); }
    const a = h("a", "capd" + (w[3] ? " is-due" : ""), h("span", "capd__s"), h("span", "capd__t", el("b", null, w[0]), el("span", null, w[1])), AR.ico("next")); a.href = "/capsule#my=" + w[2]; a.firstChild.setAttribute("aria-hidden", "true"); node.hidden = false; node.replaceChildren(a); draw(a.firstChild, 40); return true;
  }
  window.CAPD = {door, words};
})();
