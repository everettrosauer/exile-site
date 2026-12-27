/* A page that is not there. Two shirts, somebody between them, and three things that do work */
(function(){
  "use strict";
  const {h} = AR, $ = EX.$, pic = $("lost-pic"), who = STK.guy("panic", "jake"), shirt = () => h("span", "lost__s", ART.jersey("", "4", "nfl", "Exile"));
  pic.replaceChildren(shirt(), h("span", "lost__hole", h("span", "lost__guy", who)), shirt(), h("span", "lost__line", h("i", "hazard"), h("i"), h("i", "hazard")));
  if (AR.next) try { const n = AR.next("", {max:3}); if (n) $("lost-more").replaceChildren(n); } catch (_) {}
})();
