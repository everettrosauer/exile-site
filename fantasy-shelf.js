/* The end of fantasy football, the way in: a shelf on top of /games and one strip on the front page. From Friday, January 1, 2027, 6 am (that minute the shelf of New Year's Eve goes) until Saturday, January 16, 1 pm, always on the reader's own clock. Two times:
     finals   until Monday, January 4, midnight: the last weekend is on, the league can vote already
     after    from Tuesday, January 5: it is over, and the chat needs something to play. From Friday, January 8, last place has to prove that it paid
     FTS.shelf(node)   the shelf: the headline and five tiles
     FTS.strip(node)   the strip on the front page: the winner and last place side by side, it leads to the shelf
   games.html and index.html open the node before the first picture (one line of script next to it), only for people whose pictures are football, so nothing jumps when this file comes in. Asks no server. */
(() => {
  "use strict"; if (window.FTS || !window.AR) return;
  const {el} = EX, {h} = AR;
  const FROM = () => new Date(2027, 0, 1, 6).getTime(), OVER = () => new Date(2027, 0, 5).getTime(), END = () => new Date(2027, 0, 16, 13).getTime(), PROVE = () => new Date(2027, 0, 8).getTime();
  /* the same minute for everybody: the last game of the finals, the playoff board, the 14 teams are known, the first playoff kickoff */
  const MONDAY = Date.parse("2027-01-05T01:15:00Z"), BOARD = Date.parse("2027-01-13T23:00:00Z"), TEAMS = Date.parse("2027-01-11T06:00:00Z"), LOCK = Date.parse("2027-01-16T21:30:00Z");
  const CSS = `.fts__h{position:relative;z-index:1;padding:0 16px}.ar .fts__q{margin:9px 0 0;color:#fdf6e6;font-size:clamp(1.7rem,9.500vw,2.9rem);line-height:.88;text-shadow:none}.fts__q span{display:block}.fts__q span+span{color:#c8b18b}.fts__p{margin:7px 0 0;font:600 1rem/1.3 var(--ui);color:#ece5d4}.fts__p span+span{display:none}.fts::after{content:"";position:absolute;inset:0;z-index:2;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(240,201,136,0.75);pointer-events:none}
.fts__r{position:relative;z-index:1;display:flex;gap:11px;margin:0;padding:32px 14px 20px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;scroll-snap-type:x proximity;scroll-padding-left:14px;align-items:stretch}.fts__r::-webkit-scrollbar{display:none}
.ftt{position:relative;flex:none;display:grid;grid-template:auto 1fr/minmax(0,1fr);width:146px;padding:0 11px 13px;border-radius:18px;background:radial-gradient(90% 60% at 50% 0,rgba(239,233,223,0.38),transparent 72%),linear-gradient(170deg,var(--t1),var(--t2));box-shadow:inset 0 0 0 1px rgba(239,233,223,0.26);color:#fdf6e6;text-decoration:none;scroll-snap-align:start;transition:transform .1s,box-shadow .1s;-webkit-tap-highlight-color:transparent}.ftt:active{transform:translateY(1px);box-shadow:inset 0 0 0 1px rgba(239,233,223,0.26)}.ftt:focus-visible{outline:3px solid #faf3e2;outline-offset:3px}
.ftt.is-one{width:178px;background:radial-gradient(90% 46% at 50% 0,rgba(239,233,223,0.6),transparent 72%),linear-gradient(172deg,#c8b18b,#ab9268 36%,#75463b 60%,#532e25);box-shadow:inset 0 0 0 3px #c8b18b}.ftt__s{justify-self:center;width:84px;margin:-24px 0 -5px}.is-one .ftt__s{width:96px;margin-top:-26px}.ftt__s svg{display:block;width:100%;height:auto;overflow:visible;filter:drop-shadow(0 7px 5px rgba(1,4,2,0.27))}.ftt__t{align-self:end}
.ftt em{position:relative;display:inline-block;padding:5px 8px;border-radius:99px;background:#15231d;color:#cfc1aa;font:800 .82rem/1 var(--ui);font-style:normal;white-space:nowrap}.ftt em.is-on{background:#c8b18b;color:#1e190f}.ftt b{display:block;margin-top:7px;font:700 1.32rem/.92 var(--disp);text-transform:none;text-wrap:balance;text-shadow:none}.ftt.is-one b{font-size:1.62rem}.ftt small{display:block;margin-top:5px;font:600 .86rem/1.25 var(--ui);color:#fdf6e6;text-wrap:pretty}
.fts.is-off *,.fyd.is-off *{animation-play-state:paused!important}
@media (min-width:600px){.fts{display:grid;grid-template-columns:1.06fr 1fr;align-items:center}.fts__r{grid-column:1/-1}.ar .fts__q{margin:0;font-size:clamp(2.200rem,5.700vw,3.500rem)}.fts__h{padding:0 18px 0 12px}.fts__p{font-size:1.08rem;text-wrap:balance}.fts__p span{display:none}.fts__p span+span{display:inline}.ftt{flex:1 0 128px;width:auto}.ftt b{font-size:1.18rem;line-height:1}.ftt.is-one b{font-size:1.44rem}.ftt.is-one{flex:1.25 0 164px}}
@media (min-width:1200px){.fts{grid-template-columns:minmax(0,45fr) minmax(0,55fr);grid-template-rows:auto auto;align-content:center}.fts__h{padding:20px 24px 0 6px;align-self:end}.ar .fts__q{font-size:3.5rem}.fts__r{grid-column:2;gap:12px;padding:38px 24px 26px 6px;overflow:visible}.ftt,.ftt.is-one{flex:1 1 0;min-width:0;padding-inline:9px}.ftt.is-one{flex-grow:1.3;padding-inline:12px}.ftt b{font-size:1.1rem;letter-spacing:-.01em}.ftt.is-one b{font-size:1.36rem}.ftt small{font-size:.82rem}}@media (min-width:1200px) and (max-width:1279px){.ftt{padding-inline:7px}.ftt b{font-size:1.02rem}}
@media (hover:hover) and (pointer:fine){.ftt:hover{transform:translateY(-5px)}.ftt:hover:active{transform:translateY(1px)}}
.fyd{grid-template-columns:86px minmax(0,1fr) auto;gap:4px 14px;align-items:center;padding:8px 16px 8px 12px;color:#fdf6e6;text-decoration:none;contain:paint;transition:background .12s}@media (hover:hover){.fyd:hover{background:#224637}}.fyd:active{transform:translateY(1px)}.fyd:focus-visible{outline:3px solid #faf3e2;outline-offset:3px}.fyd__s{position:relative;width:86px;height:56px}.fyd__s span{position:absolute;bottom:0;width:52px}.fyd__s span:first-child{left:-4px}.fyd__s span+span{right:-4px;width:48px}.fyd__s svg{display:block;width:100%;height:auto;overflow:visible}.fyd__t{position:relative;display:grid;gap:4px;min-width:0}.fyd__t b{font:700 1.22rem/1.12 var(--disp);letter-spacing:-.015em;text-transform:none;text-shadow:none;text-wrap:balance}.fyd__t b i{font-style:inherit}.fyd__t>span{font:500 .9rem/1.3 var(--ui);color:#c8c1b1;text-wrap:balance}.fyd__f{display:none}.fyd>.ico{position:relative;width:20px;height:20px;opacity:.75}
@media (min-width:1000px){.fyd{grid-template-columns:92px minmax(0,1fr) auto auto;gap:4px 18px;padding:8px 16px 8px 18px}.fyd__f{display:flex;gap:10px;margin-right:14px}.fyd__f svg{display:block;width:52px;height:auto}.back .fyd{grid-template-columns:86px minmax(0,1fr) auto}.back .fyd__f{display:none}}
@media (max-width:359px){.fts__h{padding:0 13px}.fyd{grid-template-columns:70px minmax(0,1fr) auto;gap:4px 8px;padding:8px 10px 8px 8px}.fyd__s{width:70px}.fyd__s span{width:44px}.fyd__s span+span{width:40px}.fyd__t b{font-size:1.08rem}.fyd__t>span{font-size:.82rem}}.big-text .ftt{width:9.500rem}.big-text .ftt.is-one{width:11.500rem}.big-text .ftt em{white-space:normal}.big-text .fyd{grid-template-columns:minmax(0,1fr) auto}.big-text .fyd__s{display:none}`;
  const dress = () => { if (document.getElementById("fts-css")) return; const s = el("style"); s.id = "fts-css"; s.textContent = CSS; document.head.append(s); };


  const LAP = () => matchMedia("(min-width:1200px)").matches;

  /* ---------- the five. What stands on the flag hangs on the day ---------- */
  function five(now){
    const name = k => AR.GAMES.find(g => g.k === k) || {}, T = (k, flag, say, on) => ({k, flag, say, on, g:name(k)}), done = now >= OVER(), today = t => new Date(t).toDateString() === new Date(now).toDateString();
    return (done ? [T("awards", "First up", "Hand out the trophies. And the toilet.", 1),
        T("knockout", now >= BOARD ? "Open now" : today(BOARD) ? "Today" : "Jan 13", "Everybody gets a seat in the playoffs run.", now >= BOARD),
        T("picksix", now >= LOCK ? "Locked" : today(LOCK) ? "Locks today" : "Till Jan 16", "Playoff fantasy. Six guys, no draft."),
        now < PROVE() ? T("punishments", "Last place", "A deal is a deal. Pick one of 100.") : T("proof", "Paid up?", "The loser's photo, as breaking news."),
        now >= TEAMS && now < LOCK ? T("bracket", "14 teams", "13 picks. One link for the chat.") : T("walkout", "The champ", "A tunnel, a name, a lot of fire.")]
      : [T("awards", "Vote now", new Date(now).getDate() === 4 ? "The envelopes open tonight." : "The envelopes open Monday night.", 1),
        T("punishments", "Last place", "The chat votes. The loser signs."), T("wheel", "Spin it", "It stops where it stops. No mercy."), T("roast", "Trash talk", "Your opponent on 16 posters."),
        now < MONDAY ? T("sit", "Last lineup", "Two guys, one spot. Who starts?") : T("walkout", "The champ", "A tunnel, a name, a lot of fire.")]).filter(x => x.g.k);
  }
  const tile = (x, i) => { const s = h("span", "ftt__s", AR.sticker(x.k, true)), a = h("a", "ftt tile--" + x.k + (i ? "" : " is-one"), s, h("span", "ftt__t", el("em", x.on ? "is-on" : "", x.flag), el("b", null, x.g.name), el("small", null, x.say))); a.href = x.g.path; a.dataset.g = x.k; s.setAttribute("aria-hidden", "true"); return a; };
  const say = done => done ? ["Fantasy is over.", "The chat isn't.", "One of you has a new throne.", "One of you won it all. One of you has a new throne."] : ["Fantasy finals", "weekend.", "One ring. One toilet. You vote.", "Somebody gets a ring. Somebody gets the toilet."];
  const gone = n => { n.replaceChildren(); n.hidden = true; if (n.id === "fyd") document.documentElement.classList.remove("has-nyd"); }, out = now => now < FROM() || now >= END(), watch = n => { if (window.IntersectionObserver) new IntersectionObserver(l => n.classList.toggle("is-off", !l[l.length - 1].isIntersecting)).observe(n); };

  function shelf(node){
    if (!node) return; if (out(AR.now())) return gone(node); dress(); node.style.setProperty("--s-play", "paused"); let key = "";
    const fill = () => {
      const now = AR.now(); if (out(now)){ clearInterval(iv); return gone(node); } const L = five(now), done = now >= OVER(), k = done + L.map(x => x.k + x.flag + x.say).join(); if (k === key) return; key = k;
      const old = node.querySelector(".fts__r"), x = old ? old.scrollLeft : 0, [a, b, p, q] = say(done), H = h("h2", "fts__q", el("span", null, a), " ", el("span", null, b)), row = h("div", "fts__r", ...L.map(tile)); node.replaceChildren(h("div", "fts__h", H, h("p", "fts__p", el("span", null, p), el("span", null, q))), row); row.scrollLeft = x; node.setAttribute("aria-label", a + " " + b);
    };
    const iv = setInterval(() => { if (!document.hidden) fill(); }, 5000); fill(); document.addEventListener("visibilitychange", () => { if (!document.hidden && !node.hidden) fill(); }); watch(node);
  }

  /* ---------- the strip on the front page ---------- */
  function strip(node){
    if (!node) return; const now = AR.now(); if (out(now)) return gone(node); dress(); node.style.setProperty("--s-play", "paused"); const done = now >= OVER(), [a, b] = say(done), s = el("span", "fyd__s"), f = el("span", "fyd__f"), box = n => { const q = el("span"); q.append(n); return q; };
    const put = k => { if (window.STK){ s.replaceChildren(box(STK.guy("happy", "Priya", "leaf")), box(STK.guy("sad", "Theo", "none"))); if (LAP() && !node.closest(".back")) f.replaceChildren(...five(now).slice(0, 4).map(x => h("span", "tile--" + x.k, AR.sticker(x.k, true)))); } else if (k) setTimeout(() => { if (node.isConnected) put(k - 1); }, 400); }; s.setAttribute("aria-hidden", "true"); f.setAttribute("aria-hidden", "true"); put(40);
    node.replaceChildren(s, h("span", "fyd__t", h("b", null, a + " ", el("i", null, b)), el("span", null, done ? "Trophies, a toilet, and what to play now." : "Somebody gets a ring. Somebody gets the toilet.")), f, AR.ico("next")); watch(node);
  }
  window.FTS = {shelf, strip};
})();
