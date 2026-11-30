/* Shared by every page.
   The account button: a line in the head of each page has already set "has-acct" and "signed-in" on <html>
   from what this browser remembers, so the label is right before the first paint. This file points it at the right page. */
(function(){
  "use strict";
  var root = document.documentElement;
  function point(){
    var signedIn = root.classList.contains("signed-in");
    document.querySelectorAll("[data-acct]").forEach(function(a){ a.setAttribute("href", signedIn ? "/dashboard" : "/account"); });
  }
  point();
  /* Signing in or out in another tab changes the button here too. */
  window.addEventListener("storage", function(e){
    if (!e.key || e.key.indexOf("-auth-token") < 0) return;
    var on = !!e.newValue;
    root.classList.toggle("signed-in", on);
    if (on) root.classList.add("has-acct");
    point();
  });
  window.EXILE = window.EXILE || {};
  /* Pages that sign people in or out call this so the button follows without a reload. */
  window.EXILE.setSignedIn = function(on){
    root.classList.toggle("signed-in", !!on);
    if (on){ root.classList.add("has-acct"); try { localStorage.setItem("exile_has_account", "1"); } catch (_) {} }
    point();
  };
})();
