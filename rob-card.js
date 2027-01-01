/* The worst beat of last night on the front page, for somebody new: one question, two buttons. A tap opens /robbed, the same case is the first one there, the tap already counts and Judge Penny rules at once (#say= in rob-court.js).
   start.js asks for this file when the block comes near. The case is the first one of the court (RCT.docket), so it is the one in the video of the day, too. Fewer than three cases or a bad line: the block goes away while nobody sees it. When somebody is looking at it nothing may jump, so it says what the court is and has one button.
   Its room and its light are in start.css */
(async function(){
  "use strict"; const at = document.getElementById("kase"); if (!at || !window.AR || window.KASE) return; window.KASE = 1;
  const {el} = EX, {h} = AR, late = (k, src) => window[k] ? Promise.resolve() : new Promise((ok, no) => { const s = el("script"); s.src = src; s.onload = () => window[k] ? ok() : no(new Error(k)); s.onerror = () => { s.remove(); no(new Error("late")); }; document.head.append(s); });
  const J = async u => { const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); try { const r = await fetch(u, {signal:c.signal}); return r.ok ? await r.json() : null; } catch (_) { return null; } finally { clearTimeout(t); } };
  /* the same question as on /robbed: the finished boards of both leagues, near by first */
  const near = /(^|\.)joinexile\.com$/.test(location.hostname) && (window.EXILE || {}).near, one = async lg => { const q = "a=rewind&league=" + lg; let d = near ? await J(near + "?" + q) : null; if (!d || !(d.boards || []).length) d = await J(EX.cfg.url + "/functions/v1/sports?" + q + "&forceFunctionRegion=us-east-1"); return (d && d.boards || []).filter(b => b && Array.isArray(b.lines)); };
  const css = el("style", null, `
.st .night .kase{display:grid;grid-template-rows:auto minmax(0,1fr) auto auto auto}.kase__in{display:contents}
.kase__s{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;min-height:0;margin:0}
.kase__j{position:relative;justify-self:start;width:112px;margin:0 0 6px 12px} .kase__j>svg{display:block;width:100%;height:auto}
.kase__n{position:absolute;right:-22px;bottom:0;display:grid;justify-items:center;min-width:58px;padding:7px 9px 6px;border-radius:10px;background:#132a20;color:#f3ecda;box-shadow:inset 0 0 0 1px rgba(216,183,121,.55)} .kase__n b{font:700 1.9rem/.9 var(--num)} .ar .kase__n small{font:600 .78rem/1.1 var(--ui);letter-spacing:0;color:#d8d0bd}
.kase__b svg{display:block;width:168px;height:auto;overflow:visible} .kase .rct-x{opacity:0}
.ar .kase__q{min-height:2.7em;margin:14px 0 12px;font:500 1rem/1.35 var(--ui);color:#f3ecda;text-wrap:pretty}
.kase__v{display:grid;grid-template-columns:1fr 1fr;gap:10px} .ar .kase__v a{display:flex;align-items:center;justify-content:center;gap:8px;min-height:60px;border-radius:12px;background:#27523f;box-shadow:inset 0 0 0 1px rgba(243,236,218,.14);color:#f3ecda;text-decoration:none;font:700 1.15rem/1 var(--disp);letter-spacing:-.015em;transition:background .12s}
.ar .kase__v a:active{transform:translateY(1px)} .kase__v svg{display:block;width:26px;height:auto}
.is-plain .kase__s{grid-template-columns:1fr;justify-items:center}.is-plain .kase__v{grid-template-columns:1fr} .ar .kase__f{margin:12px 0 0;font:500 .82rem/1.3 var(--ui);color:#c8c1b1}
@media (hover:hover){.ar .kase__v a:hover{background:#2f6049}}
@media (max-width:359px){.kase__j{width:104px}.kase__b svg{width:146px}.ar .kase__v a{font-size:1.02rem;gap:6px}.kase__v svg{width:22px}}
@media (min-width:1000px){.kase__j{justify-self:center;width:168px;margin-left:0}.kase__b svg{width:250px}.ar .kase__q{min-height:0;margin:18px 0 16px;font-size:1.08rem}.ar .kase__v{grid-template-columns:repeat(2,minmax(0,200px))}}
@media (prefers-reduced-motion:no-preference){.kase.is-in .kase__j{animation:kase-j .4s cubic-bezier(.2,.8,.3,1) backwards}@keyframes kase-j{from{transform:translateY(-24px);opacity:0}}}`);
  const art = n => { const p = new Promise(ok => { let k = 0; const go = () => { if (window.STK && window.ART || ++k > n) ok(); else setTimeout(go, 100); }; go(); }); return p; };
  const fill = (stage, words, acts, foot) => { stage.setAttribute("aria-hidden", "true"); at.append(css, h("div", "kase__in", stage, el("p", "kase__q", words), h("div", "kase__v", ...acts), el("p", "kase__f", foot))); at.classList.add("is-in"); };
  try {
    const code = late("ROB", "/robbed-brain.js").then(() => late("ROBT", "/rob-tape.js")).then(() => late("RCT", "/rob-court.js")), end = b => String(b.last_at || b.first_at || "");
    const first = (await Promise.all([one("nba"), one("nfl")])).map(l => l.sort((a, b) => end(b).localeCompare(end(a)))[0]).filter(Boolean); await code; if (!first.length) throw new Error("no board");
    const all = await EX.call("knockout", {action:"lines", boards:first.map(b => b.id)}, true).then(d => (d.boards || []).filter(b => first.some(x => x.id === b.id))).catch(() => []), L = RCT.docket(ROB.list(all.length ? all : first), AR.now()), c = L[0]; if (L.length < RCT.FEW) throw new Error("no case");
    await art(80);

    const over = c.over, night = new Date(c.day + "T12:00:00Z").toLocaleDateString("en-US", {weekday:"long", timeZone:"UTC"}), tag = ROB.tag(c);
    const go = s => { const a = el("a"); a.href = "/robbed" + (tag ? "#say=" + s + ":" + tag : ""); a.append(RCT.MASK(s), el("b", null, s ? "Robbed" : "Deserved")); a.addEventListener("click", () => { try { AR.buzz([18, 40, 30]); AR.snd("stamp"); } catch (_) {} }); return a; };
    const shirt = h("div", "kase__j", RCT.mark(c), c.team ? null : h("div", "kase__n", el("b", null, String(c.got)), el("small", null, over ? "of " + ROB.need(c) : "limit " + ROB.need(c)))), stage = h("div", "kase__s", shirt, h("div", "kase__b", RCT.bench({mood:"smug"})));
    fill(stage, RCT.needs(c), [go(1), go(0)], night + " night. Tap one, Judge Penny rules.");
  } catch (_) {
    if (at.getBoundingClientRect().top >= innerHeight){ at.hidden = true; return; }
    await art(30); const a = el("a", null), P = window.RCT && window.STK ? RCT.bench({mood:"smug"}) : null; a.href = "/robbed"; a.append(el("b", null, "Open the court")); at.classList.add("is-plain"); fill(h("div", "kase__s", h("div", "kase__b", P)), "Five bad beats, five rulings. You against Judge Penny.", [a], "Five new cases every day.");
  }
})();
