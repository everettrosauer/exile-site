/* The reseeding of the NFL playoffs, without a page. One conference: seven seeds, three Wild Card games, two Divisional games, the title game.
   The better seed is always first. After every round the lowest seed left goes to the 1 seed. /playoffs and /bracket both load this file, and so do the tests.
     PLAYOFFS.tree(seven, b)      seven: short names, the 1 seed first. b: {w:[winners], d:[winners], c:[winners]}, teams of the other conference may be in there too
                                  gives {wc:[3 games], D:[2 games], C:game, all}. A game is {a, b, win}, "" is not known yet. all: every Wild Card game has a winner
   The order of the seeds itself (tie breaks and all) is PLAYOFFS.brain in playoffs.js. */
(function(root){
  "use strict";
  function tree(seven, b){
    const s = t => seven.indexOf(t), won = (l, x, y) => l.includes(x) ? x : l.includes(y) ? y : "", wc = [[1, 6], [2, 5], [3, 4]].map(([i, j]) => ({a:seven[i], b:seven[j], win:won(b.w, seven[i], seven[j])})), thru = wc.map(g => g.win).filter(Boolean).sort((x, y) => s(x) - s(y)), open = wc.filter(g => !g.win), all = !open.length; let low = "", mid = [];
    if (all){ low = thru[2]; mid = [thru[0], thru[1]]; } else { const may = []; thru.forEach(t => { if (thru.every(u => u === t || s(u) < s(t)) && open.every(g => s(g.b) < s(t))) low = t; else if (thru.some(u => s(u) > s(t)) || open.some(g => s(g.a) > s(t))) mid.push(t); else may.push(t); }); may.forEach(t => { if (mid.length < 2) mid.push(t); else low = t; }); }
    const D = [{a:seven[0], b:low}, {a:mid[0] || "", b:mid[1] || ""}]; D.forEach(g => { g.win = all ? won(b.d, g.a, g.b) : ""; }); const C = {a:D[0].win, b:D[1].win}; if (C.a && C.b && s(C.b) < s(C.a)) [C.a, C.b] = [C.b, C.a]; C.win = C.a && C.b ? won(b.c, C.a, C.b) : ""; return {wc, D, C, all};
  }
  root.PLAYOFFS = Object.assign(root.PLAYOFFS || {}, {tree});
})(typeof window === "undefined" ? globalThis : window);
