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
    if (on){ root.classList.add("has-acct"); root.classList.remove("no-grp"); }
  });
  window.EXILE = window.EXILE || {};
  /* Pages that log people in or out call this so the buttons follow without a reload. */
  window.EXILE.setSignedIn = function(on){
    root.classList.toggle("signed-in", !!on);
    if (on){ root.classList.add("has-acct"); root.classList.remove("no-grp"); try { localStorage.setItem("exile_has_account", "1"); } catch (_) {} }
  };

  /* ---- Home screen app ----
     Exile can sit on the phone's home screen and open full screen like an app. A page that has an empty
     <div id="install-slot"> gets one slim bar that says how, on phones only, unless Exile is already open that way or the
     person closed the card. Nothing here ever runs for someone who is signed out. */
  var standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  if (standalone) root.classList.add("is-app");
  var ask = null;                                              /* Android and desktop Chrome hand over an install prompt */
  window.addEventListener("beforeinstallprompt", function(e){ e.preventDefault(); ask = e; paintInstall(); });
  window.addEventListener("appinstalled", function(){ ask = null; hideInstall(true); });
  var CLOSED_KEY = "exile_a2hs_closed";
  function closed(){ try { return localStorage.getItem(CLOSED_KEY) === "1"; } catch (_) { return false; } }
  function hideInstall(forGood){ var s = document.getElementById("install-slot"); if (s) s.replaceChildren(); root.classList.remove("want-a2hs"); if (forGood){ try { localStorage.setItem(CLOSED_KEY, "1"); } catch (_) {} } }
  var SVGNS = "http://www.w3.org/2000/svg";
  function shareIcon(){                                         /* the iPhone Share mark: a box with an arrow going up */
    var v = document.createElementNS(SVGNS, "svg"), p = document.createElementNS(SVGNS, "path");
    v.setAttribute("viewBox", "0 0 20 20"); v.setAttribute("aria-hidden", "true"); v.setAttribute("focusable", "false"); v.setAttribute("class", "a2hs__share");
    p.setAttribute("d", "M10 12.4V2.6M6.7 5.6 10 2.3l3.3 3.3M6.4 8.4H5.2a1.7 1.7 0 0 0-1.7 1.7v5.8a1.7 1.7 0 0 0 1.7 1.7h9.6a1.7 1.7 0 0 0 1.7-1.7v-5.8a1.7 1.7 0 0 0-1.7-1.7h-1.2");
    v.append(p); return v;
  }
  function mk(tag, cls, text){ var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  /* Phones only: nobody puts a site on a laptop's home screen. iPhone gets the Share steps, Android the browser's own install prompt
     (or the menu steps until that prompt shows up). */
  function paintInstall(){
    var slot = document.getElementById("install-slot");
    var ua = navigator.userAgent || "", ios = /iphone|ipod/i.test(ua), android = /android/i.test(ua) && /mobile/i.test(ua);
    /* the matchup page holds the bar's room from its first paint (html.want-a2hs), so nothing jumps. No bar: give the room back. */
    if (!slot || standalone || closed() || !root.classList.contains("signed-in") || (!ios && !android)){ root.classList.remove("want-a2hs"); return; }
    var inApp = /instagram|fban|fbav|snapchat|tiktok|line\//i.test(ua);      /* an app's own browser cannot add to the Home Screen */
    var bar = mk("div", "a2hs"); bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Put Exile on your Home Screen");
    var ico = mk("img", "a2hs__ico"); ico.src = "/favicon.svg"; ico.alt = ""; ico.width = 38; ico.height = 38; ico.decoding = "async";
    var t = mk("div", "a2hs__t"), how = mk("span", "a2hs__how");
    t.append(mk("b", null, "Put Exile on your Home Screen"));
    if (android && ask) how.append("Opens full screen, like an app.");
    else if (android) how.append("Tap the ", mk("b", null, "menu"), " (three dots), then ", mk("b", null, "Add to Home screen"), ".");
    else if (inApp) how.append("Open joinexile.com in ", mk("b", null, "Safari"), " first. Then tap ", shareIcon(), mk("b", null, "Share"), " and ", mk("b", null, "Add to Home Screen"), ".");
    else how.append("Tap ", shareIcon(), mk("b", null, "Share"), ", then ", mk("b", null, "Add to Home Screen"));
    t.append(how);
    if (ios && !inApp) t.append(mk("small", "a2hs__tip", "No Share button? Tap the 3 dots first."));
    bar.append(ico, t);
    if (android && ask){ var go = mk("button", "btn btn--small a2hs__go", "Install"); go.type = "button"; go.addEventListener("click", function(){ var a = ask; ask = null; if (a && a.prompt) a.prompt(); hideInstall(false); }); bar.append(go); }
    var x = mk("button", "a2hs__x", "\u00d7"); x.type = "button"; x.setAttribute("aria-label", "Close. Do not show this again"); x.addEventListener("click", function(){ hideInstall(true); });
    bar.append(x); slot.replaceChildren(bar);
  }
  window.EXILE.paintInstall = paintInstall;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", paintInstall); else paintInstall();
})();
/* ---- the end of every page ----
   The same on all of them: a hairline, one line, four links (.foot2 in arena.css). It stands behind <main>, so the grid of no page touches it. Where the text at the end (.about) lies out of the flow, under a game that
   fills the screen, it is the last thing in there. It always begins below the first screen, so nothing moves while a page loads.
   A page that has to add a sentence says it in its html: <footer class="foot2" data-add="Not part of the NFL or the NBA."></footer>. Pages that are one full screen have none: <body data-foot="none">.
   And: a game that takes the text at the end away takes the foot and the row for the group chat (.gotn) with it, html.no-end says so. A page does nothing for it. */
(function(){
  "use strict";
  var main = document.querySelector("body>main"), end = document.querySelector("main>.about,main~.about"), root = document.documentElement; if (!main || !document.body.classList.contains("ar") || document.body.dataset.foot === "none") return;
  document.querySelectorAll("main>footer.foot2,body>footer:not(.foot2)").forEach(function(n){ n.remove(); });      /* the feet from before */
  var foot = document.querySelector("body>footer.foot2") || document.createElement("footer"), box = document.createElement("div"), say = document.createElement("p"), nav = document.createElement("nav");
  foot.className = "foot2"; box.className = "foot2__in"; nav.setAttribute("aria-label", "More pages");
  say.textContent = "Free to play. No money, no prizes. 18 and over." + (foot.dataset.add ? " " + foot.dataset.add : "");
  [["All games", "/games"], ["Help", "/support"], ["Privacy", "/privacy"], ["Terms", "/terms"]].forEach(function(x){ var a = document.createElement("a"); a.href = x[1]; a.textContent = x[0]; nav.append(a); });
  box.append(say, nav); foot.replaceChildren(box);
  if (end && end.parentNode !== main) end.after(foot); else if (end && (getComputedStyle(end).position === "absolute" || main.matches(".dr:not(.ar-main)"))) end.append(foot); else main.after(foot);
  if (end && window.ResizeObserver) new ResizeObserver(function(){ root.classList.toggle("no-end", !end.getClientRects().length); }).observe(end);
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
/* The football season turns on the morning after the Super Bowl (February 15, 2027, 4 am New York): [data-next] takes the sentence in that attribute, [data-next-hide] goes,
   [data-next-show] appears, and a 2027 in the title of the page becomes 2028. Not on the pages with a sheet to print: their file still says 2027. When the days of January 2028
   stand in the pages, AT and the years move on by one. */
(function(){
  var AT = Date.parse("2027-02-15T09:00:00Z");
  function turn(){
    if (Date.now() < AT) return;
    document.querySelectorAll("[data-next]").forEach(function(e){ e.textContent = e.getAttribute("data-next"); });
    document.querySelectorAll("[data-next-hide]").forEach(function(e){ e.hidden = true; });
    document.querySelectorAll("[data-next-show]").forEach(function(e){ e.hidden = false; });
    if (!/^\/print/.test(location.pathname)) document.title = document.title.replace("2027", "2028");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", turn); else turn();
})();
