/* Shared by every page.
   The top right buttons: a line in the head of each page has already set "signed-in" on <html> from what this
   browser remembers, so "Log in" and "Sign up", or "Dashboard", are right before the first paint.
   This file keeps that in step when someone logs in or out. */
(function(){
  "use strict";
  var root = document.documentElement;
  /* Logging in or out in another tab changes the buttons here too. */
  window.addEventListener("storage", function(e){
    if (!e.key || e.key.indexOf("-auth-token") < 0) return;
    var on = !!e.newValue;
    root.classList.toggle("signed-in", on);
    if (on) root.classList.add("has-acct");
  });
  window.EXILE = window.EXILE || {};
  /* Pages that log people in or out call this so the buttons follow without a reload. */
  window.EXILE.setSignedIn = function(on){
    root.classList.toggle("signed-in", !!on);
    if (on){ root.classList.add("has-acct"); try { localStorage.setItem("exile_has_account", "1"); } catch (_) {} }
  };
})();
