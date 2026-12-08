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

  /* ---- Home screen app ----
     Exile can sit on the phone's home screen and open full screen like an app. A page that has an empty
     <div id="install-slot"> gets one small card that says how, unless Exile is already open that way or the
     person closed the card. Nothing here ever runs for someone who is signed out. */
  var standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  if (standalone) root.classList.add("is-app");
  var ask = null;                                              /* Android and desktop Chrome hand over an install prompt */
  window.addEventListener("beforeinstallprompt", function(e){ e.preventDefault(); ask = e; paintInstall(); });
  window.addEventListener("appinstalled", function(){ ask = null; hideInstall(true); });
  function closed(){ try { return localStorage.getItem("exile_install_closed") === "1"; } catch (_) { return false; } }
  function hideInstall(forGood){ var s = document.getElementById("install-slot"); if (s) s.replaceChildren(); if (forGood){ try { localStorage.setItem("exile_install_closed", "1"); } catch (_) {} } }
  function paintInstall(){
    var slot = document.getElementById("install-slot");
    if (!slot || standalone || closed() || !root.classList.contains("signed-in")) return;
    var ua = navigator.userAgent || "", ios = /iphone|ipad|ipod/i.test(ua), phone = ios || /android/i.test(ua);
    if (!phone && !ask) return;
    var inSafari = ios && /safari/i.test(ua) && !/crios|fxios|edgios|opios|instagram|fban|fbav|snapchat|tiktok|line\//i.test(ua);
    if (!ios && !ask) return;                                  /* Android without a prompt yet: wait for it */
    var card = document.createElement("div"); card.className = "card install";
    var t = document.createElement("div"), b = document.createElement("b"), p = document.createElement("span");
    b.textContent = "Put Exile on your Home Screen";
    p.textContent = ask ? "It opens full screen, like an app." : inSafari ? "Tap the Share button, then Add to Home Screen. It opens like an app. You log in once more inside it." : "Open joinexile.com in Safari, tap Share, then Add to Home Screen.";
    t.append(b, p); card.append(t);
    var acts = document.createElement("div"); acts.className = "install__acts";
    if (ask){ var go = document.createElement("button"); go.type = "button"; go.className = "btn btn--small"; go.textContent = "Install"; go.addEventListener("click", function(){ var a = ask; ask = null; if (a && a.prompt) a.prompt(); hideInstall(false); }); acts.append(go); }
    var x = document.createElement("button"); x.type = "button"; x.className = "btn btn--ghost btn--small"; x.textContent = "Not now"; x.addEventListener("click", function(){ hideInstall(true); });
    acts.append(x); card.append(acts); slot.replaceChildren(card);
  }
  window.EXILE.paintInstall = paintInstall;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", paintInstall); else paintInstall();
})();
/* The week changes shape on December 14, 2026 (12:00 am New York). Copy that explains the changeover retires itself then:
   [data-old-week] goes away, [data-new-week] takes the sentence in that attribute, [data-new-week-show] appears. */
(function(){
  var AT = Date.parse("2026-12-14T05:00:00Z");
  function turn(){
    if (Date.now() < AT) return;
    document.querySelectorAll("[data-old-week]").forEach(function(e){ e.hidden = true; });
    document.querySelectorAll("[data-new-week]").forEach(function(e){ e.textContent = e.getAttribute("data-new-week"); });
    document.querySelectorAll("[data-new-week-show]").forEach(function(e){ e.hidden = false; });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", turn); else turn();
})();
