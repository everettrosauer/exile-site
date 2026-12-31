/* The door to "Robbed" (/robbed) on other pages: one of my picks missed by a hair, so there is a movie of it. AR.robbed(list, o) in arena.js makes an empty node and loads this file only when a number was close.
     ROBD(at, list, o)   at: that node. list: [[line, side], ...], only picks that lost, in any shape a page keeps them (ROB.mine). o.legs: how many other picks of the same slip hit. o.by: it happened to a friend, here is the name. o.small: one line, for the foot of a ticket
   Nobody was robbed: the node goes away by itself. */
(function(){
  "use strict"; if (window.ROBD) return; const {h} = AR, {el} = EX;
  const CSS = `.robd{margin-block:14px 0}
.robd__a{position:relative;display:grid;grid-template-columns:84px minmax(0,1fr) auto;align-items:center;gap:4px 13px;padding:12px 14px 12px 9px;border-radius:16px;overflow:hidden;color:#fdf6e6;text-decoration:none;text-align:left;background:#5e2a24;box-shadow:inset 0 0 0 1px rgba(250,243,226,0.14),0 10px 18px -14px rgba(1,4,2,0.4);transition:transform .16s,box-shadow .16s}
.robd__a:active{transform:translateY(1px);box-shadow:inset 0 0 0 1px rgba(250,243,226,0.14)}
.robd__s{display:block;width:84px;margin:-4px 0 -8px}.robd__s svg{display:block;width:100%;height:auto;overflow:visible}
.robd__t{display:grid;gap:3px;min-width:0}.robd__t b{font:700 22px/1.05 ExileHead,serif;text-transform:none;letter-spacing:-.01em}.robd__t span{font:500 14.5px/1.3 ExileText,sans-serif;color:#efdcd8;text-wrap:pretty}
.robd__g{display:inline-flex;align-items:center;gap:7px;padding:10px 14px 11px;border-radius:12px;background:#27523f;color:#fdf6e6;font:800 15px/1 ExileText,sans-serif;white-space:nowrap;box-shadow:inset 0 0 0 1px rgba(243,236,218,.14)}.robd__g i{width:0;height:0;border-left:11px solid currentColor;border-block:7px solid transparent}
.robd--m{flex:1 0 100%;margin:0}.robd__m{display:flex;align-items:center;justify-content:center;gap:9px;min-height:44px;padding:0 14px 2px;border-radius:10px;background:#5e2a24;color:#fdf6e6;font:700 15px/1.1 ExileText,sans-serif;text-decoration:none;box-shadow:none}.robd__m .robd__s{width:34px;margin:-6px 0 -4px}
@media (hover:hover){.robd__a:hover{transform:translateY(-3px)}.robd__a:hover .robd__s{animation:robd-run .5s ease-in-out infinite alternate}}
@media (max-width:359px){.robd__a{grid-template-columns:66px minmax(0,1fr) auto;gap:4px 9px}.robd__s{width:66px}.robd__t b{font-size:20px}.robd__t span{font-size:14px}.robd__g{padding:9px 11px}}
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
