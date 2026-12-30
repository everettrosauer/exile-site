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
.kase__t{position:absolute;z-index:-1;left:-40px;right:-40px;top:14px;padding:5px 0 4px;background:#FFD62E;color:#17120A;font:800 .92rem/1 "Saira Condensed",var(--disp);letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;overflow:hidden;box-shadow:0 3px 0 rgba(0,0,0,.28);transform:rotate(-5deg)} .kase__t+.kase__t{top:auto;bottom:-8px;transform:rotate(3deg)}
.kase__s{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;height:176px;margin:12px 0 0}
.kase__j{position:relative;justify-self:center;width:142px;margin-bottom:4px;transform:rotate(-7deg)} .kase__j>svg{display:block;width:100%;height:auto;filter:drop-shadow(0 9px 0 rgba(6,3,30,.34))}
.kase__n{position:absolute;right:-20px;bottom:-4px;display:grid;justify-items:center;min-width:66px;padding:7px 10px 6px;border-radius:12px;background:#FFD62E;color:#17120A;box-shadow:0 0 0 3px #17120A,0 7px 0 2px rgba(6,3,30,.4);transform:rotate(11deg)} .kase__n b{font:italic 900 2.3rem/.86 var(--disp)} .ar .kase__n small{font:800 .82rem/1.1 "Saira Condensed",var(--disp);letter-spacing:.03em;text-transform:uppercase}
.kase__b svg{display:block;width:196px;height:auto;overflow:visible} .kase .rct-x{opacity:0}
.kase__q{min-height:2.7em;margin:24px auto 16px;max-width:19em;font:600 1.12rem/1.32 var(--body,Sora,sans-serif);text-wrap:balance}
.kase__v{display:grid;grid-template-columns:1fr 1fr;gap:12px} .ar .kase__v a{display:flex;align-items:center;justify-content:center;gap:9px;min-height:66px;border-radius:20px;color:#fff;text-decoration:none;font:italic 900 1.5rem/1 var(--disp);text-transform:uppercase;background:linear-gradient(180deg,#FF6A55,#E22C16);box-shadow:inset 0 2px 0 rgba(255,255,255,.42),0 6px 0 #8C1408,0 16px 22px -10px rgba(2,5,30,.8);transition:transform .12s,box-shadow .12s}
.ar .kase__v a+a{background:linear-gradient(180deg,#7C95FF,#3A55EC);box-shadow:inset 0 2px 0 rgba(255,255,255,.42),0 6px 0 #1B2C9C,0 16px 22px -10px rgba(2,5,30,.8)} .ar .kase__v a:active{transform:translateY(5px);box-shadow:inset 0 2px 0 rgba(255,255,255,.42),0 1px 0 #1B1257} .kase__v svg{display:block;width:34px;height:auto}
.is-plain .kase__s{grid-template-columns:1fr;justify-items:center}.is-plain .kase__v{grid-template-columns:1fr} .ar .kase__f{margin:18px 0 0;font-size:.94rem;color:#E4D6F4}
@media (hover:hover){.ar .kase__v a:hover{filter:brightness(1.08);transform:translateY(-2px)}}
@media (max-width:359px){.kase__j{width:116px}.kase__b svg{width:164px}.kase__s{height:150px}.ar .kase__v a{font-size:1.28rem}.kase__v svg{width:28px}}
@media (min-width:700px){.kase__in{display:contents}.kase__s{grid-area:1/1/5/2;align-self:center;height:auto;margin:0}.kase__j{width:min(17vw,206px)}.kase__b svg{width:min(26vw,318px)}.kase__q{grid-area:2/2;min-height:0;margin:14px auto 20px;font-size:1.3rem}.kase__v{grid-area:3/2}.ar .kase__v a{min-height:74px;font-size:clamp(1.3rem,2.1vw,1.9rem)}.kase__f{grid-area:4/2;align-self:start}.kase__t{left:-90px;right:-60px;top:3%;-webkit-mask:linear-gradient(90deg,#000 84%,transparent);mask:linear-gradient(90deg,#000 84%,transparent)}.kase__t+.kase__t{bottom:42%}}
@media (prefers-reduced-motion:no-preference){.kase.is-in .kase__j{animation:kase-j .5s cubic-bezier(.3,1.5,.5,1) both}.kase.is-in .kase__n{animation:kase-n .42s .34s cubic-bezier(.3,1.6,.5,1) both}@keyframes kase-j{from{transform:translateY(-60px) rotate(9deg);opacity:0}}@keyframes kase-n{from{transform:scale(2.1) rotate(-14deg);opacity:0}}}`);
  const art = n => { const p = new Promise(ok => { let k = 0; const go = () => { if (window.STK && window.ART || ++k > n) ok(); else setTimeout(go, 100); }; go(); }); return p; };
  const fill = (stage, words, acts, foot) => { stage.setAttribute("aria-hidden", "true"); at.append(css, h("div", "kase__in", stage, el("p", "kase__q", words), h("div", "kase__v", ...acts), el("p", "kase__f", foot))); at.classList.add("is-in"); }, tape = () => el("i", "kase__t", Array(9).fill("Crime scene  \u00b7  Do not cross").join("  \u00b7  "));
  try {
    const code = late("ROB", "/robbed-brain.js").then(() => late("ROBT", "/rob-tape.js")).then(() => late("RCT", "/rob-court.js")), end = b => String(b.last_at || b.first_at || "");
    const first = (await Promise.all([one("nba"), one("nfl")])).map(l => l.sort((a, b) => end(b).localeCompare(end(a)))[0]).filter(Boolean); await code; if (!first.length) throw new Error("no board");
    const all = await EX.call("knockout", {action:"lines", boards:first.map(b => b.id)}, true).then(d => (d.boards || []).filter(b => first.some(x => x.id === b.id))).catch(() => []), L = RCT.docket(ROB.list(all.length ? all : first), AR.now()), c = L[0]; if (L.length < RCT.FEW) throw new Error("no case");
    await art(80);

    const over = c.over, night = new Date(c.day + "T12:00:00Z").toLocaleDateString("en-US", {weekday:"long", timeZone:"UTC"}), tag = ROB.tag(c);
    const go = s => { const a = el("a"); a.href = "/robbed" + (tag ? "#say=" + s + ":" + tag : ""); a.append(RCT.MASK(s), el("b", null, s ? "Robbed" : "Deserved")); a.addEventListener("click", () => { try { AR.buzz([18, 40, 30]); AR.snd("stamp"); } catch (_) {} }); return a; };
    const shirt = h("div", "kase__j", RCT.mark(c), c.team ? null : h("div", "kase__n", el("b", null, String(c.got)), el("small", null, over ? "of " + ROB.need(c) : "limit " + ROB.need(c)))), stage = h("div", "kase__s", tape(), tape(), shirt, h("div", "kase__b", RCT.bench({mood:"smug"})));
    fill(stage, RCT.needs(c), [go(1), go(0)], night + " night. Tap one, Judge Penny rules.");
  } catch (_) {
    if (at.getBoundingClientRect().top >= innerHeight){ at.hidden = true; return; }
    await art(30); const a = el("a", null), P = window.RCT && window.STK ? RCT.bench({mood:"smug"}) : null; a.href = "/robbed"; a.append(el("b", null, "Open the court")); at.classList.add("is-plain"); fill(h("div", "kase__s", tape(), tape(), h("div", "kase__b", P)), "Five bad beats, five rulings. You against Judge Penny.", [a], "Five new cases every day.");
  }
})();
