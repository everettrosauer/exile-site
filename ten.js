/* Penny's top ten, on /games and on the front page: 67 games are too many to choose from. The ten that are fun within three seconds; each of the 62 was played from the first tap to the end screen
   and scored for it (round sixteen, Dec 2026). A number as tall as the tile, the tile stands in front of it (ten.css).
   TEN.draw(node, {boards:[...] or nothing, day:"capsule"}): while a game of a board is on, the couch is number three, else the game of the day is, if there is one. */
(function(){
  "use strict";
  const h = AR.h, el = EX.el, SAY = {tonight:"Last one does the dishes", legs:"Which leg breaks?", scramble:"Five seconds. My record is two", trade:"Tap the team that hangs up", kick:"Get hot, the ball burns", trapdoor:"Wrong answer, long way down", imposter:"Six friends. One is lying", reel:"Every score as a cartoon", walkout:"Your chat gets an intro", versus:"Two players. One tap", slips:"Free coins. Up to 40x", dance:"Any player does the worm", vote:"Somebody has to go", flame:"Keep the fire awake", couch:"Every quarter one flies off"}, BEST = ["scramble", "trade", "kick", "trapdoor", "walkout", "imposter", "versus", "slips", "reel", "vote", "flame"];
  function draw(at, o){
    if (!at) return; o = o || {}; const now = AR.now(), on = (o.boards || []).some(b => Date.parse(b.first_at) <= now && now < Date.parse(b.last_at) + 3 * 36e5), extra = on ? "couch" : o.day, L = (AR.chose() === "nba" ? BEST.map(k => k === "kick" ? "threes" : k) : BEST).filter(k => k !== extra); if (extra && AR.GAMES.some(g => g.k === extra)) L.splice(2, 0, extra);
    const key = L.slice(0, 10).join(); if (at.dataset.ten === key) return; at.dataset.ten = key;
    at.replaceChildren(...L.slice(0, 10).map((k, i) => { const g = AR.GAMES.find(x => x.k === k), say = SAY[k] || g.text, n = el("i", "", String(i + 1)), a = h("a", "t10" + (i ? i > 8 ? " is-ten" : "" : " is-one"), n, h("span", "t10__a tile--" + k, AR.sticker(k, true)), h("span", "t10__t", el("b", null, g.name), el("small", null, say))); n.setAttribute("aria-hidden", "true"); a.href = g.path; a.dataset.g = k; a.setAttribute("aria-label", "Number " + (i + 1) + ". " + g.name + ". " + say); return a; }));
  }
  window.TEN = {draw};
})();
