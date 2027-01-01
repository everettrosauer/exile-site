/* The page of the weekly league for somebody who is not logged in (.lo, league-club.css): the heads in the sample and the picture of Tonight.
   Everything else on it is plain html. The drawings are the last and biggest file of the page (stickers.js), their room is kept, so nothing moves when they come. */
(function(){
  "use strict";
  const box = document.querySelector(".lo"); if (!box) return;
  const put = (n, make) => { try { n.replaceChildren(make()); } catch (_) {} };      /* a drawing that fails is a drawing that is missing, never a broken page */
  const draw = () => {
    if (!window.STK || !box.getClientRects().length) return;
    eye.disconnect();
    box.querySelectorAll("[data-w]").forEach(n => put(n, () => window.STK.guy(n.dataset.mood || "happy", n.dataset.w)));
    box.querySelectorAll("[data-g]").forEach(n => put(n, () => window.STK.game(n.dataset.g)));
  };
  /* a login that ran out: the page only finds out later, and shows this part then. From that moment on the whole page is the one of a stranger, with "Log in" in its head */
  const eye = new MutationObserver(() => { if (!box.hidden && window.EXILE && window.EXILE.setSignedIn) window.EXILE.setSignedIn(false); draw(); }); eye.observe(box, {attributes:true, attributeFilter:["hidden"]});
  addEventListener("load", draw);
})();
