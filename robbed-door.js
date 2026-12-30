/* The door to "Robbed" (/robbed) on other pages: one of my picks missed by a hair, so there is a movie of it. AR.robbed(list, o) in arena.js makes an empty node and loads this file only when a number was close.
     ROBD(at, list, o)   at: that node. list: [[line, side], ...], only picks that lost, in any shape a page keeps them (ROB.mine). o.legs: how many other picks of the same slip hit. o.by: it happened to a friend, here is the name. o.small: one line, for the foot of a ticket
   Nobody was robbed: the node goes away by itself. */
(function(){
  "use strict"; if (window.ROBD) return; const {h} = AR, {el} = EX;
  const CSS = `.robd{margin-block:14px 0}
.robd__a{position:relative;display:grid;grid-template-columns:84px minmax(0,1fr) auto;align-items:center;gap:4px 13px;padding:12px 14px 24px 9px;border-radius:22px;overflow:hidden;color:#fff;text-decoration:none;text-align:left;background:radial-gradient(70% 130% at 0 0,rgba(255,190,120,.42),transparent 62%),linear-gradient(105deg,#E5371F,#A5163B 58%,#4A1068);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.2),0 5px 0 #4C0A22,0 16px 26px -12px rgba(0,0,0,.6);transition:transform .16s,box-shadow .16s}
.robd__a::after{content:"";position:absolute;left:-8px;right:-8px;bottom:0;height:13px;background:repeating-linear-gradient(118deg,#15120A 0 13px,#FFD62E 13px 27px);box-shadow:0 -2px 0 rgba(0,0,0,.3)}
.robd__a:active{transform:translateY(3px);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.2),0 2px 0 #4C0A22}
.robd__s{display:block;width:84px;margin:-4px 0 -8px}.robd__s svg{display:block;width:100%;height:auto;overflow:visible}
.robd__t{display:grid;gap:3px;min-width:0}.robd__t b{font:italic 900 27px/.95 Saira,sans-serif;text-transform:uppercase;letter-spacing:-.01em}.robd__t span{font:700 17px/1.12 "Saira Condensed",sans-serif;color:#FFE3DC;text-wrap:balance}
.robd__g{display:inline-flex;align-items:center;gap:7px;padding:10px 14px 11px;border-radius:99px;background:#fff;color:#A3122F;font:800 15px/1 Sora,sans-serif;white-space:nowrap;box-shadow:0 3px 0 rgba(60,4,20,.55)}.robd__g i{width:0;height:0;border-left:11px solid currentColor;border-block:7px solid transparent}
.robd--m{flex:1 0 100%;margin:0}.robd__m{display:flex;align-items:center;justify-content:center;gap:9px;min-height:44px;padding:0 14px 2px;border-radius:13px;background:linear-gradient(100deg,#E5371F,#A5163B 70%,#6A1258);color:#fff;font:700 15px/1.1 Sora,sans-serif;text-decoration:none;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.35),0 3px 0 #5A0B22}.robd__m .robd__s{width:34px;margin:-6px 0 -4px}
@media (hover:hover){.robd__a:hover{transform:translateY(-3px)}.robd__a:hover .robd__s{animation:robd-run .5s ease-in-out infinite alternate}}
@media (max-width:359px){.robd__a{grid-template-columns:66px minmax(0,1fr) auto;gap:4px 9px}.robd__s{width:66px}.robd__t b{font-size:23px}.robd__t span{font-size:15px}.robd__g{padding:9px 11px}}
@keyframes robd-run{from{transform:rotate(-4deg)}to{transform:translate(3px,-3px) rotate(4deg)}}
@media (prefers-reduced-motion:reduce){.robd__a:hover .robd__s{animation:none}}`;
  const style = () => { if (document.getElementById("robd-css")) return; const s = el("style", null, CSS); s.id = "robd-css"; document.head.append(s); };
  window.ROBD = (at, list, o) => {
    o = o || {}; const c = (list || []).map(([l, s]) => ROB.mine(l, s, o.legs)).filter(Boolean).sort((a, b) => a.off - b.off || b.line - a.line)[0]; if (!c) return at.remove(); style();
    const m = ROB.miss(c), last = c.team === 2 ? c.who + " " + ROB.bet(c) : c.team ? c.who : c.who.split(" ").slice(1).join(" ") || c.who, cap = t => t.charAt(0).toUpperCase() + t.slice(1), a = el("a", o.small ? "robd__m" : "robd__a"); a.href = "/robbed#m=" + ROB.pack(c, o.by || "");
    if (o.small){ at.classList.add("robd--m"); at.parentNode.style.flexWrap = "wrap"; for (const n of at.parentNode.children) if (n.tagName === "P") n.style.flex = "1 1 0"; a.append(h("span", "robd__s", STK.game("robbed")), el("span", null, "Robbed? Make the movie")); } else a.append(h("span", "robd__s", STK.game("robbed")), h("span", "robd__t", el("b", null, o.by ? o.by + " got robbed" : "You got robbed"), el("span", null, last + ", " + m.short + "." + (c.legs ? " " + ROB.hit(c) + "." : ""))), h("span", "robd__g", el("i"), el("span", null, "Movie")));
    if (!o.small) AR.spoken(a, (o.by ? o.by : "You") + " got robbed. " + last + ", " + m.short + ". Make a movie of it"); at.replaceChildren(a); at.hidden = false; return at;
  };
})();
