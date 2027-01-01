/* A page that is not there. Two shirts, somebody between them, and three things that do work */
(function(){
  "use strict";
  const {h} = AR, $ = EX.$, pic = $("lost-pic"), shirt = () => h("span", "lost__s", ART.jersey("", "4", "nfl", "Exile"));
  /* 4 0 4: the zero is the light, and somebody did stand in it. Only his hat is left */
  const {spot, lit, pos, hatOf, P, ell} = STK.kit, zero = h("span", "lost__0"); zero.innerHTML = `<svg viewBox="0 0 120 120">${spot(60, 60, 58, "hot")}${P(ell(62, 92, 30, 4), "#123a2c", 'opacity=".4"')}${hatOf(["fedora", "cream"]).map(q => lit(pos(q[0], 60, 98, -9, 1.12), q[1], 1.9)).join("")}</svg>`;
  pic.replaceChildren(shirt(), zero, shirt(), h("i", "lost__line"));
  if (AR.next) try { const n = AR.next("", {max:3}); if (n) $("lost-more").replaceChildren(n); } catch (_) {}
})();
