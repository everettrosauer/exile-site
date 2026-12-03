/* Popups. Any button with data-pop opens the dialog with that id. Shared by the home page, the board and the rules page.
   A click on the dim area around a popup closes it, and so does the Escape key (the browser does that part). */
(function(){
  "use strict";
  document.addEventListener("click", function(e){
    var t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    var opener = t.closest("[data-pop]");
    if (opener){
      var d = document.getElementById(opener.getAttribute("data-pop"));
      if (d && d.showModal && !d.open){ e.preventDefault(); d.showModal(); }
      return;
    }
    if (t.closest("[data-close]")){ var own = t.closest("dialog"); if (own) own.close(); return; }
    if (t instanceof HTMLDialogElement && t.classList.contains("pop")){
      var r = t.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) t.close();
    }
  });
})();
