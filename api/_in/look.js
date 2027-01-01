/* What our pages for search engines (api/page.js) are made of. Made by exile-server/tools/site/tests/pages/gen.mjs out of 404.html and art.js: do not edit by hand, tests/pages/unit.mjs says when it is old.
   SHELL: the head, the top bar, the tabs and the foot of every page, and the page for an address that is not there. ART is the real art.js, drawing without a browser: String(ART.jersey("KC", "15")) is an svg. pieces(html) are the shapes and colors a page points at, and only those. */
export const SHELL = {
 "head": "<meta name=\"theme-color\" content=\"#183A2C\">\n<link rel=\"icon\" href=\"/favicon.ico\" sizes=\"32x32\">\n<link rel=\"icon\" href=\"/favicon.svg\" type=\"image/svg+xml\">\n<link rel=\"apple-touch-icon\" href=\"/app/icon-180.png\">\n<link rel=\"manifest\" href=\"/app.webmanifest\">\n<meta name=\"mobile-web-app-capable\" content=\"yes\">\n<meta name=\"apple-mobile-web-app-capable\" content=\"yes\">\n<meta name=\"apple-mobile-web-app-title\" content=\"Exile\">\n<meta name=\"apple-mobile-web-app-status-bar-style\" content=\"black-translucent\">\n<script>(function(d){d.classList.add(\"js\");try{[\"exile_has_account\",\"sb-vyjgpqpinjgxgyseasdq-auth-token\",\"exile_ko_group\"].some(function(k){return localStorage.getItem(k)})||d.classList.add(\"no-grp\");if(localStorage.getItem(\"sb-vyjgpqpinjgxgyseasdq-auth-token\")){d.classList.add(\"has-acct\",\"signed-in\");localStorage.setItem(\"exile_has_account\",\"1\")}else if(localStorage.getItem(\"exile_has_account\"))d.classList.add(\"has-acct\")}catch(e){}})(document.documentElement);[\"pageswap\",\"pagereveal\"].forEach(function(k){addEventListener(k,function(e){var v=e.viewTransition;if(!v)return;v.ready.catch(Object);v.finished.catch(Object);if(k==\"pageswap\")return;try{if(localStorage.exile_calm==\"true\")v.skipTransition();var a=navigation.activation,T=[\"/\",\"/games\",\"/knockout\",\"/scores\",\"/me\"],f=T.indexOf(new URL(a.from.url).pathname),t=T.indexOf(location.pathname);v.types.add(f>-1&&t>-1?f<t?\"next\":\"prev\":t>-1||a.navigationType==\"traverse\"&&a.entry.index<a.from.index?\"back\":\"deep\")}catch(x){}})})</script>\n<link rel=\"preload\" href=\"/fonts/exile-serif.woff2\" as=\"font\" type=\"font/woff2\" crossorigin>\n<link rel=\"preload\" href=\"/fonts/exile-text-500.woff2\" as=\"font\" type=\"font/woff2\" crossorigin>\n<link rel=\"preload\" href=\"/fonts/exile-text-600.woff2\" as=\"font\" type=\"font/woff2\" crossorigin>\n<link rel=\"stylesheet\" href=\"/site.css\">\n<link rel=\"stylesheet\" href=\"/arena.css\">",
 "top": "<div class=\"arena\" aria-hidden=\"true\"><i class=\"arena__beams\"></i><i class=\"arena__floor\"></i></div>\n\n<header class=\"top\">\n  <div class=\"top__in\">\n    <a class=\"wordmark\" href=\"/\" aria-label=\"Exile home\">Exile</a>\n    <nav aria-label=\"Main\">\n      <a class=\"link only-lap nav-tn\" href=\"/tonight\">Tonight</a>\n      <a class=\"link only-lap nav-ko\" href=\"/knockout\">Knockout</a>\n      <a class=\"link only-lap\" href=\"/slips\">Slips</a>\n      <a class=\"link only-lap\" href=\"/games\">Games</a>\n      <a class=\"link only-lap\" href=\"/scores\">Scores</a>\n      <a class=\"link only-lap\" href=\"/lines\">Lines</a>\n      <a class=\"link only-lap\" href=\"/players\">Players</a>\n      <a class=\"link only-lap\" href=\"/ranks\">Ranks</a>\n      <a class=\"btn btn--small when-out\" href=\"/me\">Log in</a>\n      <a class=\"top__guy only-in\" href=\"/me\" aria-label=\"Me\"><svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"8\" r=\"4.300\"/><path d=\"M4 20.500c.8-4.300 3.700-6.500 8-6.500s7.200 2.200 8 6.500\"/></svg></a>\n    </nav>\n  </div>\n</header>",
 "tab": "<nav class=\"tab\" aria-label=\"Pages\">\n  <a href=\"/\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 11.500 12 4.500l8 7V19a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19zM9.500 20.500V14h5v6.500\"/></svg>Home</a>\n  <a href=\"/games\" aria-current=\"page\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3.500\" y=\"3.500\" width=\"7\" height=\"7\" rx=\"2\"/><rect x=\"13.500\" y=\"3.500\" width=\"7\" height=\"7\" rx=\"2\"/><rect x=\"3.500\" y=\"13.500\" width=\"7\" height=\"7\" rx=\"2\"/><path d=\"M17 13.500v7M13.500 17h7\"/></svg>Games</a>\n  <a class=\"tab__ko nav-tn\" href=\"/tonight\"><span><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M20 14.300A8.400 8.400 0 1 1 9.700 4a6.700 6.700 0 0 0 10.300 10.300z\"/></svg></span>Tonight</a>\n  <a class=\"tab__ko nav-ko\" href=\"/knockout\"><span><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M7 4h10v5.500a5 5 0 0 1-10 0zM7 5.500H3.800C3.800 9 5 11 7.600 11.200M17 5.500h3.200c0 3.500-1.200 5.500-3.800 5.700M12 14.500V18M8 20.500h8M9.500 18h5\"/></svg></span>Knockout</a>\n  <a href=\"/scores\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 12h4l2.500-6.500 4.500 13L16.500 12H21\"/></svg>Live</a>\n  <a href=\"/me\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"8\" r=\"4.300\"/><path d=\"M4 20.500c.8-4.300 3.700-6.500 8-6.500s7.200 2.200 8 6.500\"/></svg>Me</a>\n</nav>",
 "foot": "<footer class=\"foot2\" data-add=\"If betting stops being fun: 1-800-GAMBLER.\"><div class=\"foot2__in\"><p>Free to play. No money, no prizes. 18 and over. If betting stops being fun: 1-800-GAMBLER.</p><nav aria-label=\"More pages\"><a href=\"/games\">All games</a><a href=\"/support\">Help</a><a href=\"/privacy\">Privacy</a><a href=\"/terms\">Terms</a></nav></div></footer>",
 "lost": "<!DOCTYPE html>\n<html lang=\"en\" data-theme=\"night\">\n<head>\n<meta charset=\"utf-8\">\n<style>@view-transition{navigation:auto}</style>\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<title>Page not found | Exile</title>\n<meta name=\"description\" content=\"That page does not exist on Exile.\">\n<meta name=\"robots\" content=\"noindex\">\n<meta name=\"theme-color\" content=\"#183A2C\">\n<link rel=\"icon\" href=\"/favicon.ico\" sizes=\"32x32\">\n<link rel=\"icon\" href=\"/favicon.svg\" type=\"image/svg+xml\">\n<link rel=\"apple-touch-icon\" href=\"/app/icon-180.png\">\n<link rel=\"manifest\" href=\"/app.webmanifest\">\n<meta name=\"mobile-web-app-capable\" content=\"yes\">\n<meta name=\"apple-mobile-web-app-capable\" content=\"yes\">\n<meta name=\"apple-mobile-web-app-title\" content=\"Exile\">\n<meta name=\"apple-mobile-web-app-status-bar-style\" content=\"black-translucent\">\n<script>(function(d){d.classList.add(\"js\");try{[\"exile_has_account\",\"sb-vyjgpqpinjgxgyseasdq-auth-token\",\"exile_ko_group\"].some(function(k){return localStorage.getItem(k)})||d.classList.add(\"no-grp\");if(localStorage.getItem(\"sb-vyjgpqpinjgxgyseasdq-auth-token\")){d.classList.add(\"has-acct\",\"signed-in\");localStorage.setItem(\"exile_has_account\",\"1\")}else if(localStorage.getItem(\"exile_has_account\"))d.classList.add(\"has-acct\")}catch(e){}})(document.documentElement);[\"pageswap\",\"pagereveal\"].forEach(function(k){addEventListener(k,function(e){var v=e.viewTransition;if(!v)return;v.ready.catch(Object);v.finished.catch(Object);if(k==\"pageswap\")return;try{if(localStorage.exile_calm==\"true\")v.skipTransition();var a=navigation.activation,T=[\"/\",\"/games\",\"/knockout\",\"/scores\",\"/me\"],f=T.indexOf(new URL(a.from.url).pathname),t=T.indexOf(location.pathname);v.types.add(f>-1&&t>-1?f<t?\"next\":\"prev\":t>-1||a.navigationType==\"traverse\"&&a.entry.index<a.from.index?\"back\":\"deep\")}catch(x){}})})</script>\n<link rel=\"preload\" href=\"/fonts/exile-serif.woff2\" as=\"font\" type=\"font/woff2\" crossorigin>\n<link rel=\"preload\" href=\"/fonts/exile-text-500.woff2\" as=\"font\" type=\"font/woff2\" crossorigin>\n<link rel=\"preload\" href=\"/fonts/exile-text-600.woff2\" as=\"font\" type=\"font/woff2\" crossorigin>\n<link rel=\"preconnect\" href=\"https://vyjgpqpinjgxgyseasdq.supabase.co\" crossorigin>\n<link rel=\"stylesheet\" href=\"/site.css\">\n<link rel=\"stylesheet\" href=\"/arena.css\">\n<link rel=\"stylesheet\" href=\"/lost.css\">\n</head>\n<body class=\"ar\">\n<a class=\"skip\" href=\"#main\">Skip to the page</a>\n<div class=\"arena\" aria-hidden=\"true\"><i class=\"arena__beams\"></i><i class=\"arena__floor\"></i></div>\n\n<header class=\"top\">\n  <div class=\"top__in\">\n    <a class=\"wordmark\" href=\"/\" aria-label=\"Exile home\">Exile</a>\n    <nav aria-label=\"Main\">\n      <a class=\"link only-lap nav-tn\" href=\"/tonight\">Tonight</a>\n      <a class=\"link only-lap nav-ko\" href=\"/knockout\">Knockout</a>\n      <a class=\"link only-lap\" href=\"/slips\">Slips</a>\n      <a class=\"link only-lap\" href=\"/games\">Games</a>\n      <a class=\"link only-lap\" href=\"/scores\">Scores</a>\n      <a class=\"link only-lap\" href=\"/lines\">Lines</a>\n      <a class=\"link only-lap\" href=\"/players\">Players</a>\n      <a class=\"link only-lap\" href=\"/ranks\">Ranks</a>\n      <button class=\"btn btn--small when-out\" type=\"button\" data-login>Log in</button>\n      <a class=\"top__guy only-in\" href=\"/me\" aria-label=\"Me\" data-guy></a>\n    </nav>\n  </div>\n</header>\n\n<main id=\"main\" class=\"ar-main lost\">\n  <div class=\"lost__pic\" id=\"lost-pic\" aria-hidden=\"true\"></div>\n  <h1><span class=\"sr\">404. </span>This page got <em>exiled.</em></h1>\n  <p class=\"sub\">The link is old, or it has a typo. Everything else is still standing.</p>\n  <div class=\"lost__b\"><a class=\"btn is-go btn--loud\" href=\"/\">Go home</a></div>\n  <div class=\"lost__more\" id=\"lost-more\"></div>\n</main>\n<footer class=\"foot2\" data-add=\"If betting stops being fun: 1-800-GAMBLER.\"><div class=\"foot2__in\"><p>Free to play. No money, no prizes. 18 and over. If betting stops being fun: 1-800-GAMBLER.</p><nav aria-label=\"More pages\"><a href=\"/games\">All games</a><a href=\"/support\">Help</a><a href=\"/privacy\">Privacy</a><a href=\"/terms\">Terms</a></nav></div></footer>\n\n<nav class=\"tab\" aria-label=\"Pages\">\n  <a href=\"/\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 11.500 12 4.500l8 7V19a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19zM9.500 20.500V14h5v6.500\"/></svg>Home</a>\n  <a href=\"/games\" aria-current=\"page\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3.500\" y=\"3.500\" width=\"7\" height=\"7\" rx=\"2\"/><rect x=\"13.500\" y=\"3.500\" width=\"7\" height=\"7\" rx=\"2\"/><rect x=\"3.500\" y=\"13.500\" width=\"7\" height=\"7\" rx=\"2\"/><path d=\"M17 13.500v7M13.500 17h7\"/></svg>Games</a>\n  <a class=\"tab__ko nav-tn\" href=\"/tonight\"><span><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M20 14.300A8.400 8.400 0 1 1 9.700 4a6.700 6.700 0 0 0 10.300 10.300z\"/></svg></span>Tonight</a>\n  <a class=\"tab__ko nav-ko\" href=\"/knockout\"><span><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M7 4h10v5.500a5 5 0 0 1-10 0zM7 5.500H3.800C3.800 9 5 11 7.600 11.200M17 5.500h3.200c0 3.500-1.200 5.500-3.800 5.700M12 14.500V18M8 20.500h8M9.500 18h5\"/></svg></span>Knockout</a>\n  <a href=\"/scores\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 12h4l2.500-6.500 4.500 13L16.500 12H21\"/></svg>Live</a>\n  <a href=\"/me\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"8\" r=\"4.300\"/><path d=\"M4 20.500c.8-4.300 3.700-6.500 8-6.500s7.200 2.200 8 6.500\"/></svg>Me</a>\n</nav>\n\n<script defer src=\"/config.js\"></script>\n<script defer src=\"/site.js\"></script>\n<script>/* the login, for somebody who has one. Everybody else gets it a moment later (AR.lib in arena.js) */if(/has-acct/.test(document.documentElement.className)||/access_token/.test(location.hash))document.write('<script defer src=\"/vendor/supabase-2.119.2.js\"><\\/script>')</script>\n<script defer src=\"/app.js\"></script>\n<script defer src=\"/art.js\"></script>\n<script defer src=\"/stickers.js\"></script>\n<script defer src=\"/arena.js\"></script>\n<script defer src=\"/pocket.js\"></script>\n<script defer src=\"/lost.js\"></script>\n</body>\n</html>\n"
};

/* just enough of a page for art.js to draw on: a node knows its name, its attributes and its kids, and can say itself as text */
const esc = v => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"), PIECES = new Map(), first = s => (/^<[a-zA-Z]+[^>]*? id="([^"]+)"/.exec(s) || [])[1];
/* <defs> come as one long text: cut it into its pieces, each one under its own id */
function shelve(text){ const s = text.replace(/^<svg[^>]*><defs>/, "").replace(/<\/defs><\/svg>$/, ""), re = /<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g; let m, deep = 0, from = 0; while ((m = re.exec(s))){ if (m[1]) deep--; else if (!m[3]){ if (!deep) from = m.index; deep++; } else if (!deep) from = m.index; if (!deep){ const p = s.slice(from, re.lastIndex), id = first(p); if (id) PIECES.set(id, p); } } }
class Node_ {
  constructor(name){ this.name = name; this.at = {}; this.kids = []; this.css = {}; const me = this; this.style = {setProperty(k, v){ me.css[k] = v; }}; this.classList = {add(...c){ me.at.class = [me.at.class, ...c].filter(Boolean).join(" "); }}; }
  setAttribute(k, v){ this.at[k] = String(v); } getAttribute(k){ return k in this.at ? this.at[k] : null; } append(...n){ this.kids.push(...n); } prepend(...n){ this.kids.unshift(...n); }
  cloneNode(){ const n = new Node_(this.name); Object.assign(n.at, this.at); Object.assign(n.css, this.css); n.kids = this.kids.map(k => k.cloneNode ? k.cloneNode() : k); return n; }
  set innerHTML(t){ shelve(t); } get firstChild(){ return ""; }
  toString(){ const css = Object.entries(this.css).map(([k, v]) => k + ":" + v).join(";"); return "<" + this.name + Object.entries(this.at).map(([k, v]) => " " + k + '="' + esc(v) + '"').join("") + (css ? ' style="' + esc(css) + '"' : "") + (this.kids.length ? ">" + this.kids.join("") + "</" + this.name + ">" : "/>"); }
}
const page = {}, paper = {createElement:t => new Node_(t), createElementNS:(_, t) => new Node_(t), body:new Node_("body"), head:new Node_("head"), currentScript:null};
(function(window, document){
/* ==================== art.js, letter for letter ==================== */
/* Exile art: the shirts, helmets and balls, drawn here in code. Team colors and city names only: no logos, no photos, no player faces.
   A shape is written into the page once and every card points at it, so sixty shirts cost about as much as one.
   ART.jersey("SF", "23")                  the front of a football shirt. Give "nba" as the third word for a basketball shirt. ("", "") is Exile's own cream one.
   ART.jersey("LAL", "77", "nba", "Doncic") the back of the shirt, with the player's last name over the number. Best for a player card.
   ART.mark("LAL", "nba", flip)            the team's sign: a helmet for football, a ball for basketball. flip looks the other way. ART.helmet(t, flip) is the helmet alone.
   ART.team(t, league)                     city, nick, c1 c2 c3 (shirt and trim), n o (number and outline), g (a light glow for behind the shirt).
   ART.abbr("Trail Blazers", "nba")        "POR". ART.all.nfl and ART.all.nba list the teams. ART.paint(el, team) puts --c1 --c2 --c3 --g on any box.
   ART.field() court() stadium() ball("nba") hoop() post() whistle() foam()   are in art2.js, which loads by itself on the first call. */
(function(){
  "use strict";
  const NS = "http://www.w3.org/2000/svg";

  /* our own block letters and numbers, 100 high and cut with straight edges like twill, so a word can be bent over a chest or a ball */
  const G = {
    0:"15 0 53 0 68 15 68 85 53 100 15 100 0 85 0 15M26 20 21 25 21 75 26 80 42 80 47 75 47 25 42 20",
    1:"14 0 37 0 37 81 50 81 50 100 0 100 0 81 14 81 14 27 0 27 0 13",
    2:"0 32 0 15 15 0 53 0 68 15 68 43 28 80 68 80 68 100 0 100 0 74 47 34 47 25 42 20 26 20 21 25 21 32",
    3:"0 15 15 0 53 0 68 15 68 41 58 50 68 59 68 85 53 100 15 100 0 85 0 68 21 68 21 75 26 80 42 80 47 75 47 64 42 59 24 59 24 41 42 41 47 36 47 25 42 20 26 20 21 25 21 32 0 32",
    4:"30 0 58 0 58 60 70 60 70 79 58 79 58 100 37 100 37 79 0 79 0 60M37 27 19 60 37 60",
    5:"1 0 64 0 64 20 21 20 21 38 53 38 68 53 68 85 53 100 15 100 0 85 0 68 21 68 21 75 26 80 42 80 47 75 47 63 42 58 1 58",
    6:"15 0 53 0 68 15 68 31 47 31 47 25 42 20 26 20 21 25 21 39 53 39 68 54 68 85 53 100 15 100 0 85 0 15M21 59 21 75 26 80 42 80 47 75 47 64 42 59",
    7:"0 0 68 0 68 20 36 100 12 100 44 20 21 20 21 33 0 33",
    8:"15 0 53 0 68 15 68 40 59 49 68 58 68 85 53 100 15 100 0 85 0 58 9 49 0 40 0 15M26 19 21 24 21 35 26 40 42 40 47 35 47 24 42 19M26 59 21 64 21 76 26 81 42 81 47 76 47 64 42 59",
    9:"53 100 15 100 0 85 0 69 21 69 21 75 26 80 42 80 47 75 47 61 15 61 0 46 0 15 15 0 53 0 68 15 68 85M47 41 47 25 42 20 26 20 21 25 21 36 26 41",
    A:"22 0 46 0 68 100 45 100 41 80 27 80 23 100 0 100M34 27 30 61 38 61",
    B:"0 0 50 0 64 14 64 39 56 49 66 59 66 86 52 100 0 100M22 19 22 40 38 40 42 36 42 23 38 19M22 59 22 81 40 81 44 77 44 63 40 59",
    C:"15 0 50 0 65 15 65 35 43 35 43 25 38 20 27 20 22 25 22 75 27 80 38 80 43 75 43 65 65 65 65 85 50 100 15 100 0 85 0 15",
    D:"0 0 50 0 65 15 65 85 50 100 0 100M22 20 22 80 38 80 43 75 43 25 38 20",
    E:"0 0 56 0 56 20 22 20 22 40 50 40 50 59 22 59 22 80 57 80 57 100 0 100",
    F:"0 0 56 0 56 20 22 20 22 42 50 42 50 61 22 61 22 100 0 100",
    G:"15 0 50 0 65 15 65 33 43 33 43 25 38 20 27 20 22 25 22 75 27 80 43 80 43 64 34 64 34 46 65 46 65 100 15 100 0 85 0 15",
    H:"0 0 22 0 22 39 43 39 43 0 65 0 65 100 43 100 43 59 22 59 22 100 0 100",
    I:"0 0 22 0 22 100 0 100",
    J:"30 0 52 0 52 85 37 100 15 100 0 85 0 66 21 66 21 75 26 80 30 76",
    K:"0 0 22 0 22 38 42 0 67 0 42 47 68 100 43 100 22 58 22 100 0 100",
    L:"0 0 22 0 22 80 54 80 54 100 0 100",
    M:"0 0 27 0 43 46 59 0 86 0 86 100 65 100 65 44 50 82 36 82 21 44 21 100 0 100",
    N:"0 0 23 0 46 53 46 0 67 0 67 100 44 100 21 47 21 100 0 100",
    O:"15 0 52 0 67 15 67 85 52 100 15 100 0 85 0 15M27 20 22 25 22 75 27 80 40 80 45 75 45 25 40 20",
    Q:"15 0 52 0 67 15 67 79 61 88 70 98 57 110 47 100 15 100 0 85 0 15M27 20 22 25 22 75 27 80 34 80 28 73 40 61 45 66 45 25 40 20",
    P:"0 0 51 0 66 15 66 48 51 63 22 63 22 100 0 100M22 20 22 44 39 44 44 39 44 25 39 20",
    R:"0 0 51 0 66 15 66 45 54 57 69 100 46 100 33 62 22 62 22 100 0 100M22 20 22 43 39 43 44 38 44 25 39 20",
    S:"15 0 50 0 65 15 65 32 43 32 43 25 38 20 27 20 22 25 22 34 27 39 50 39 65 54 65 85 50 100 15 100 0 85 0 68 22 68 22 75 27 80 38 80 43 75 43 65 38 60 15 60 0 45 0 15",
    T:"0 0 64 0 64 20 43 20 43 100 21 100 21 20 0 20",
    U:"0 0 22 0 22 75 27 80 38 80 43 75 43 0 65 0 65 85 50 100 15 100 0 85",
    V:"0 0 23 0 34 66 45 0 68 0 46 100 22 100",
    W:"0 0 22 0 30 62 40 14 56 14 66 62 74 0 96 0 81 100 58 100 48 52 38 100 15 100",
    X:"0 0 25 0 35 28 45 0 70 0 48 49 71 100 46 100 35 70 24 100 -1 100 22 49",
    Y:"0 0 25 0 35 35 45 0 70 0 46 62 46 100 24 100 24 62",
    Z:"0 0 60 0 60 20 26 80 61 80 61 100 -1 100 -1 80 34 20 0 20",
    "-":"0 41 32 41 32 60 0 60", ".":"0 79 21 79 21 100 0 100", "'":"0 0 21 0 15 36 4 36",
  };
  const cut = {};       /* the glyphs as points, worked out once */
  const glyph = c => cut[c] || (cut[c] = G[c].split("M").map(r => { const p = r.split(" ").map(Number), out = []; for (let i = 0; i < p.length; i += 2) out.push([p[i], p[i + 1]]); return out; }));
  /* a word as one path: centered on x, y is the top, h the height, w the most room there is, bend moves every corner */
  function word(s, x, y, h, w, bend, gap){
    s = String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/Ø/g, "O").replace(/Đ/g, "D").replace(/Ł/g, "L").replace(/[’‘`]/g, "'"); gap = gap || 11; let at = 0; const rings = [];
    for (let i = 0; i < s.length; i++) {
      if (!G[s[i]]) { at += s[i] === " " ? 26 : 0; continue; }
      if (i && /A[TVY]|[TVY]A|L[TVY]|LA|RT|FA|PA/.test(s[i - 1] + s[i])) at -= 9;
      const g = glyph(s[i]); let wide = 0;
      g.forEach(r => rings.push(r.map(p => { wide = Math.max(wide, p[0]); return [at + p[0], p[1]]; }))); at += wide + gap;
    }
    const W = at - gap, k = h / 100, kx = Math.min(k, w / W), f = v => Math.round(v * 100) / 100;
    return rings.map(r => "M" + r.map(p => { let a = x + (p[0] - W / 2) * kx, b = y + p[1] * k; if (bend) [a, b] = bend(a, b); return f(a) + " " + f(b); }).join(" ") + "Z").join("");
  }

  /* ---------- basketball ---------- */
  /* city, nickname, the word on the chest, c1 the shirt, c2 and c3 the trim, n the number, o its outline, g the light behind the shirt, the cut, the neck, how the word bends */
  const NBA = {
    ATL:["Atlanta","Hawks","ATLANTA","#C8102E","#FDB927","#FFFFFF","#FFFFFF","","#FF5C6E","blade","round","arch"],
    BOS:["Boston","Celtics","BOSTON","#007A33","#FFFFFF","#007A33","#FFFFFF","","#3FD07F","classic","round","arch"],
    BKN:["Brooklyn","Nets","BROOKLYN","#141416","#FFFFFF","#8C8F94","#FFFFFF","","#C9CDD4","rail","round","arch"],
    CHA:["Charlotte","Hornets","CHARLOTTE","#00788C","#1D1160","#9FE3EA","#FFFFFF","#1D1160","#35D3E6","pin","round","arch"],
    CHI:["Chicago","Bulls","CHICAGO","#CE1141","#0B0B0D","#FFFFFF","#FFFFFF","#0B0B0D","#FF5C7C","classic","round","arch"],
    CLE:["Cleveland","Cavaliers","CLEVELAND","#7A1F3D","#FFB81C","#FFFFFF","#FFB81C","","#FF7A9A","yoke","round","flat"],
    DAL:["Dallas","Mavericks","DALLAS","#0A5AB4","#002B5E","#B8C4CA","#FFFFFF","#002B5E","#5CA4FF","panel","round","arch"],
    DEN:["Denver","Nuggets","DENVER","#0E2240","#FEC524","#B4232F","#FEC524","","#FFD866","curve","round","arch"],
    DET:["Detroit","Pistons","DETROIT","#1D42BA","#C8102E","#FFFFFF","#FFFFFF","#C8102E","#6C8CFF","panel","vee","flat"],
    GS:["Golden State","Warriors","GOLDEN STATE","#1D428A","#FFC72C","#FFC72C","#FFC72C","","#FFD25E","ring","round","arch"],
    HOU:["Houston","Rockets","HOUSTON","#CE1141","#FFC72C","#FFFFFF","#FFFFFF","#FFC72C","#FF5C7C","rail","vee","slant"],
    IND:["Indiana","Pacers","INDIANA","#FDBB30","#002D62","#1F4577","#002D62","","#FFD25E","pin","round","flat"],
    LAC:["Los Angeles","Clippers","LA","#10294F","#C8102E","#FFFFFF","#FFFFFF","#C8102E","#6EA0FF","curve","vee","flat"],
    LAL:["Los Angeles","Lakers","LOS ANGELES","#FDB927","#552583","#FFFFFF","#552583","#FFFFFF","#FFD25E","classic","vee","arch"],
    MEM:["Memphis","Grizzlies","MEMPHIS","#4F6AA3","#12173F","#F5B112","#FFFFFF","#12173F","#8FB0F0","yoke","round","flat"],
    MIA:["Miami","Heat","MIAMI","#121214","#C8102E","#FFFFFF","#FFFFFF","#C8102E","#FF5C6E","classic","vee","arch"],
    MIL:["Milwaukee","Bucks","MILWAUKEE","#00471B","#EEE1C6","#0077C0","#EEE1C6","","#4FC27A","panel","round","flat"],
    MIN:["Minnesota","Timberwolves","MINNESOTA","#1553A8","#FFFFFF","#2FAE54","#FFFFFF","#0B1F45","#5CA4FF","pines","vee","flat"],
    NO:["New Orleans","Pelicans","NEW ORLEANS","#0C2340","#C8A366","#C8102E","#FFFFFF","#A98548","#E8CB92","curve","round","arch"],
    NY:["New York","Knicks","NEW YORK","#006BB6","#F58426","#FFFFFF","#FFFFFF","#F58426","#FFA85C","panel","round","arch"],
    OKC:["Oklahoma City","Thunder","OKC","#007AC1","#0A2A5C","#EF6A24","#FFFFFF","#0A2A5C","#5CC2FF","curve","vee","flat"],
    ORL:["Orlando","Magic","ORLANDO","#0B5AC2","#0B0B0D","#C9D3DC","#FFFFFF","#0B0B0D","#6CA8FF","pin","vee","flat"],
    PHI:["Philadelphia","76ers","PHILA","#006BB6","#ED174C","#FFFFFF","#FFFFFF","#ED174C","#5CB4FF","stars","round","arch"],
    PHX:["Phoenix","Suns","PHOENIX","#2A1770","#E56020","#F9AD1B","#FFFFFF","#E56020","#FF9A5C","burst","vee","flat"],
    POR:["Portland","Trail Blazers","PORTLAND","#121214","#E03A3E","#FFFFFF","#FFFFFF","#121214","#FF6B6E","sash","round","flat"],
    SAC:["Sacramento","Kings","SACRAMENTO","#5A2D81","#C4CED4","#121214","#FFFFFF","","#B084E8","blade","vee","arch"],
    SA:["San Antonio","Spurs","SAN ANTONIO","#121214","#C4CED4","#121214","#E6EBEF","","#C9D3DC","classic","round","flat"],
    TOR:["Toronto","Raptors","TORONTO","#CE1141","#121214","#FFFFFF","#FFFFFF","#121214","#FF5C7C","chevron","round","flat"],
    UTAH:["Utah","Jazz","UTAH","#4B2A8C","#7CCBEF","#FFFFFF","#FFFFFF","#24104F","#A98CFF","peaks","vee","flat"],
    WSH:["Washington","Wizards","WASHINGTON","#D8152F","#002B5C","#FFFFFF","#FFFFFF","#002B5C","#FF5C6E","hoops","round","flat"],
  };

  /* ---------- football ---------- */
  /* city, c1 the shirt, c2 and c3 the trim, n the number, o its outline, g the light behind the shirt, how the sleeve is striped, h the helmet, m its face mask, then the stripe on top and the lines beside it */
  const NFL = {
    ARI:["Arizona","#A40227","#FFFFFF","#111111","#FFFFFF","#111111","#FF4D6D","band","#F4F4F6","#AEB6BE","",""],
    ATL:["Atlanta","#A71930","#111111","#C9CED2","#FFFFFF","#111111","#FF5470","side","#17171B","#8F9AA3","",""],
    BAL:["Baltimore","#3A1D8A","#111111","#C9A24A","#FFFFFF","#150A38","#8D6BFF","band","#15131C","#2B2738","",""],
    BUF:["Buffalo","#0B4BC0","#FFFFFF","#D50A0A","#FFFFFF","#D50A0A","#5C93FF","band","#F6F7FB","#E3E8F2","#D50A0A","#0B4BC0"],
    CAR:["Carolina","#0085CA","#111111","#C6CBD0","#FFFFFF","#111111","#4CC4FF","loop","#C6CBD0","#17171B","#17171B","#0085CA"],
    CHI:["Chicago","#13295A","#F26522","#FFFFFF","#FFFFFF","#F26522","#FF8A4C","band3","#13295A","#1D3A78","",""],
    CIN:["Cincinnati","#FB4F14","#111111","#FFFFFF","#FFFFFF","#111111","#FF9A6B","tiger","#FB4F14","#17171B","tiger",""],
    CLE:["Cleveland","#4A2812","#FF5A1F","#FFFFFF","#FFFFFF","#FF5A1F","#FF8A4C","band3","#FF5A1F","#6B4A32","#FFFFFF","#4A2812"],
    DAL:["Dallas","#0A3166","#FFFFFF","#B9C2CB","#FFFFFF","#5E7A9C","#7FB0FF","band","#C3CBD3","#C9D0D8","#FFFFFF","#0A3166"],
    DEN:["Denver","#FC5A14","#12305E","#FFFFFF","#FFFFFF","#12305E","#FFA06B","summit","#12305E","#1E4482","#FC5A14","#FFFFFF"],
    DET:["Detroit","#0C82C8","#C9D0D6","#FFFFFF","#FFFFFF","#C9D0D6","#5CC2FF","band3","#C9D0D6","#0C82C8","#0C82C8","#FFFFFF"],
    GB:["Green Bay","#1F5A38","#FFB612","#FFFFFF","#FFFFFF","#FFB612","#FFD25E","band3","#FFB612","#1F5A38","#FFFFFF","#1F5A38"],
    HOU:["Houston","#0B2B47","#EB1436","#FFFFFF","#FFFFFF","#EB1436","#FF6B82","horn","#0B2B47","#EB1436","#EB1436","#FFFFFF"],
    IND:["Indianapolis","#0B4C93","#FFFFFF","#FFFFFF","#FFFFFF","#0B4C93","#6FB1FF","loop","#F6F7FB","#B9C2CB","#0B4C93","#0B4C93"],
    JAX:["Jacksonville","#00798C","#D7A22A","#111111","#FFFFFF","#D7A22A","#3FD3E6","cuff","#17171B","#17171B","",""],
    KC:["Kansas City","#D9152F","#FFB612","#FFFFFF","#FFFFFF","#FFB612","#FF6078","band3","#D9152F","#EDEFF3","",""],
    LV:["Las Vegas","#1B1C21","#C3CBD3","#FFFFFF","#E8ECF0","#5D646C","#C3CBD3","plain","#C3CBD3","#AEB6BE","#17171B","#17171B"],
    LAC:["Los Angeles","#1590DA","#FFC20E","#FFFFFF","#FFFFFF","#FFC20E","#7CD0FF","zig","#F6F7FB","#FFC20E","",""],
    LAR:["Los Angeles","#0A44B8","#FFD100","#FFFFFF","#FFD100","#0A2C78","#FFD95C","horn","#0A44B8","#2458C8","#FFD100","#FFFFFF"],
    MIA:["Miami","#00969F","#FC5A14","#FFFFFF","#FFFFFF","#FC5A14","#46DDE6","band","#F6F7FB","#E3E8F2","#00969F","#FC5A14"],
    MIN:["Minnesota","#57299A","#FFC62F","#FFFFFF","#FFFFFF","#FFC62F","#A878FF","side","#57299A","#17171B","#FFC62F","#FFFFFF"],
    NE:["New England","#0D2F63","#D11238","#C3CBD3","#FFFFFF","#D11238","#7FA8FF","loop","#C3CBD3","#D11238","#0D2F63","#D11238"],
    NO:["New Orleans","#1B1B1F","#D3BC8D","#FFFFFF","#D3BC8D","#5B4C2C","#E9D6AD","cuff","#D3BC8D","#17171B","#17171B","#FFFFFF"],
    NYG:["New York","#113F96","#C9243F","#FFFFFF","#FFFFFF","#C9243F","#6E9BFF","cuff","#113F96","#C3CBD3","#C9243F","#FFFFFF"],
    NYJ:["New York","#146548","#FFFFFF","#111111","#FFFFFF","#111111","#4FD39B","loop","#146548","#17171B","#FFFFFF","#FFFFFF"],
    PHI:["Philadelphia","#0A5560","#111111","#C3CBD3","#FFFFFF","#111111","#4FC3CF","side","#0A5560","#17171B","#C3CBD3","#111111"],
    PIT:["Pittsburgh","#1B1B1F","#FFB612","#FFFFFF","#FFFFFF","#FFB612","#FFD25E","band3","#17171B","#17171B","#FFB612","#FFB612"],
    SF:["San Francisco","#B3121D","#FFFFFF","#C4A664","#FFFFFF","#7E0A12","#FF6B6B","tri","#C4A664","#8F9AA3","#B3121D","#FFFFFF"],
    SEA:["Seattle","#0D2F63","#69BE28","#A5ACAF","#FFFFFF","#69BE28","#9BE65C","side","#0D2F63","#1E4585","#69BE28","#A5ACAF"],
    TB:["Tampa Bay","#C4142F","#FF7A1A","#3E3A35","#FFFFFF","#FF7A1A","#FF6B78","cuff","#8C8780","#17171B","#C4142F","#FF7A1A"],
    TEN:["Tennessee","#4495D2","#0F2A52","#FFFFFF","#FFFFFF","#0F2A52","#9AD2FF","strings","#F6F7FB","#E3E8F2","#4495D2","#0F2A52"],
    WSH:["Washington","#6E1A1A","#FFB612","#FFFFFF","#FFFFFF","#FFB612","#FFC95C","band3","#6E1A1A","#FFB612","#FFB612","#FFFFFF"],
  };
  const PLAIN = ["", "#F1E8D5", "#1F4D3A", "#C9A55C", "#1B4634", "#FFFBF1", "#C9A55C", "band", "#F1E8D5", "#1F4D3A", "#1F4D3A", "#C9A55C"];      /* nobody's shirt: Exile's own, cream and club green */
  const NICK = {Cardinals:"ARI",Falcons:"ATL",Ravens:"BAL",Bills:"BUF",Panthers:"CAR",Bears:"CHI",Bengals:"CIN",Browns:"CLE",Cowboys:"DAL",Broncos:"DEN",Lions:"DET",Packers:"GB",Texans:"HOU",Colts:"IND",Jaguars:"JAX",Chiefs:"KC",Raiders:"LV",Chargers:"LAC",Rams:"LAR",Dolphins:"MIA",Vikings:"MIN",Patriots:"NE",Saints:"NO",Giants:"NYG",Jets:"NYJ",Eagles:"PHI",Steelers:"PIT","49ers":"SF",Seahawks:"SEA",Buccaneers:"TB",Titans:"TEN",Commanders:"WSH"};



  /* ---------- how the football shirt is drawn: worn over pads, short sleeves ---------- */
  const PADS = "M78 10C86 17 114 17 122 10L148 14C169 16.5 183 27 188.5 45 192.5 58 194.5 72 196.5 86 197 89.5 195.5 91.5 192.5 92.5 183 96 175 99 167 101 164 101.8 162.3 100.5 161.5 97.5L158.5 86C157 106 156.5 136 159 166 152 170 146 171 139 170.5 131 170 126 173.5 118 174.5 110 175.5 106 173 99 173.5 91 174 85 176 77 174.5 69 173 64 170 57 170.5 50 171 45 169.5 41 166 43.5 136 43 106 41.5 86L38.5 97.5C37.7 100.5 36 101.8 33 101 25 99 17 96 7.5 92.5 4.5 91.5 3 89.5 3.5 86 5.5 72 7.5 58 11.5 45 17 27 31 16.5 52 14Z";

  /* ---------- how the basketball shirt is drawn ---------- */
  const TANK = "M76 9C84 15 116 15 124 9L143 15C140 36 143 59 166 74 163 100 162.5 132 165 166 158 170 152 171 145 170.5 137 170 131 173.5 122 174.5 112 175.5 107 173 99 173.5 90 174 84 176 75 174.5 66 173 61 170 53 170.5 46 171 40 169.5 35 166 37.5 132 37 100 34 74 57 59 60 36 57 15Z";
  const ARMS = "M57 13C60 36 57 59 33 74.5M143 13C140 36 143 59 167 74.5";
  const BACK = "M75 7C80 17 90 20 100 20 110 20 120 17 125 7";      /* the collar seen from behind */
  const NECKS = {round:"M75 7C76 28 85 44 100 44 115 44 124 28 125 7", vee:"M75 7C78 23 88 38 100 50 112 38 122 23 125 7"};
  const lin = (id, x1, y1, x2, y2, stops) => '<linearGradient id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' + stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] === undefined ? "" : ' stop-opacity="' + s[2] + '"') + '/>').join("") + '</linearGradient>';
  const g = (id, more, inner) => '<g id="a-' + id + '"' + (more ? " " + more : "") + '>' + inner + '</g>';
  const p = (d, more) => '<path d="' + d + '"' + (more ? " " + more : "") + '/>';
  const both = (d, a, wa, b, wb) => p(d, 'stroke="' + a + '" stroke-width="' + wa + '"') + p(d, 'stroke="' + b + '" stroke-width="' + wb + '"');
  const C2 = "var(--c2)", C3 = "var(--c3)";
  const star = (x, y, r) => "M" + Array.from({length:10}, (_, i) => { const a = Math.PI * (i / 5 - .5), k = i % 2 ? r * .42 : r; return (x + k * Math.cos(a)).toFixed(1) + " " + (y + k * Math.sin(a)).toFixed(1); }).join(" ") + "Z";
  const pine = (x, h) => { const f = (a, b) => (x + a * h).toFixed(1) + " " + (180 - b * h).toFixed(1); return "M" + f(0, 1) + "L" + f(.17, .68) + " " + f(.08, .68) + " " + f(.25, .38) + " " + f(.12, .38) + " " + f(.32, 0) + " " + f(-.32, 0) + " " + f(-.12, .38) + " " + f(-.25, .38) + " " + f(-.08, .68) + " " + f(-.17, .68) + "Z"; };
  const flip = d => p(d) + '<g transform="translate(200 0) scale(-1 1)">' + p(d) + '</g>';      /* the same shape on the other side */
  /* the trim cuts of the basketball shirt: they come in the card's own colors */
  const soft = (x, y, rx, ry, turn) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"' + (turn ? ' transform="rotate(' + turn + " " + x + " " + y + ')"' : "") + '/>';      /* a soft patch of light or shade */
  /* Exile's own mark, on the neck label of every shirt */
  const E = "M8 8H94L98 41H88Q83 21 64 20H51V50H56Q67 49 69 38H77V74H69Q67 63 56 62H51V95H66Q88 93 94 70H104L98 107H8V98L22 95V20L8 17ZM140 93A15 15 0 1 1 110 93A15 15 0 1 1 140 93Z";      /* E. */
  const CUTS = {
    panel:'<g fill="var(--c2)">' + flip("M28 66C45 82 51 104 51 130 51 150 49 164 46 180H28Z") + '</g><g fill="none" stroke="var(--c3)" stroke-width="2.6">' + flip("M36 72C47 86 51 106 51 130 51 150 49 164 46 180") + '</g>',
    blade:'<g fill="var(--c2)">' + flip("M28 70L46 92 40 122 60 180H28Z") + '</g><g fill="none" stroke="var(--c3)" stroke-width="2.6">' + flip("M35 74L48.5 92 42.5 122 62.5 180") + '</g>',
    curve:'<g fill="var(--c2)">' + flip("M28 70C42 98 42 134 84 180H28Z") + '</g><g fill="none" stroke="var(--c3)" stroke-width="3">' + flip("M35 72C46 98 47 134 89 180") + '</g>',
    rail:'<g fill="none" stroke="var(--c2)" stroke-width="4.4">' + flip("M42 66C49 90 51 130 47 180") + '</g><g fill="none" stroke="var(--c3)" stroke-width="2.4">' + flip("M35.5 70C41.5 92 43.5 130 40 180") + '</g>',
    pin:'<path d="M46 0V180M55 0V180M64 0V180M73 0V180M82 0V180M91 0V180M100 0V180M109 0V180M118 0V180M127 0V180M136 0V180M145 0V180M154 0V180" fill="none" stroke="var(--c3)" stroke-width="1.1" opacity=".62"/><g fill="var(--c2)">' + flip("M28 70C40 84 43 110 41 180H28Z") + '</g>',
    yoke:p("M30 0H170V34C150 41 122 48 100 54 78 48 50 41 30 34Z", 'fill="var(--c2)"') + p("M30 36C50 43 78 50 100 56 122 50 150 43 170 36", 'fill="none" stroke="var(--c3)" stroke-width="2.6"') + '<g fill="var(--c2)">' + flip("M28 70C40 84 43 110 41 180H28Z") + '</g>',
    sash:'<g fill="none"><path d="M20 183L182 87" stroke="var(--c2)" stroke-width="17"/><path d="M13 171L175 75M27 195L189 99" stroke="var(--c3)" stroke-width="4.5"/><path d="M31 203L193 107" stroke="var(--c2)" stroke-width="4"/></g>',
    chevron:p("M28 146L100 92 172 146V172L100 118 28 172Z", 'fill="var(--c2)"') + '<path d="M28 143L100 89 172 143M28 175L100 121 172 175" fill="none" stroke="var(--c3)" stroke-width="2.6"/>',
    hoops:'<path d="M28 94H172V142H28Z" fill="var(--c2)"/><path d="M28 91H172M28 145H172" stroke="var(--c3)" stroke-width="5"/><path d="M28 151.5H172" stroke="var(--c2)" stroke-width="3"/>',
    peaks:p("M28 138L46 118 58 130 78 104 92 122 104 110 122 134 140 112 154 128 172 114V180H28Z", 'fill="var(--c2)"') + p("M28 156L44 142 60 154 80 134 98 152 116 138 134 154 152 138 172 154V180H28Z", 'fill="var(--c3)"'),
    burst:'<path d="' + [-78, -58, -38, -19, 0, 19, 38, 58, 78].map(a => { const r = q => (100 + 104 * Math.sin(q * Math.PI / 180)).toFixed(1) + " " + (186 - 104 * Math.cos(q * Math.PI / 180)).toFixed(1); return "M100 186L" + r(a - 5) + " " + r(a + 5) + "Z"; }).join("") + '" fill="var(--c2)"/><circle cx="100" cy="186" r="42" fill="var(--c2)"/><circle cx="100" cy="186" r="33" fill="var(--c3)"/>',
    stars:'<g fill="var(--c2)">' + flip("M28 66C45 82 51 104 51 130 51 150 49 164 46 180H28Z") + '</g><g fill="var(--c3)">' + flip([90, 107, 124, 141, 158].map((y, i) => star([39, 42.5, 43.5, 43, 42][i], y, 4.6)).join("")) + '</g>',
    pines:p([[30, 40], [52, 52], [76, 36], [101, 48], [127, 38], [149, 54], [170, 42]].map(([x, h]) => pine(x, h + 8)).join(""), 'fill="#0B1F45"') + p([[40, 30], [63, 38], [88, 28], [114, 34], [138, 28], [160, 36]].map(([x, h]) => pine(x, h)).join("") + "M28 168H172V180H28Z", 'fill="var(--c3)"'),
    ring:'<circle cx="100" cy="118" r="43" fill="none" stroke="var(--c2)" stroke-width="4"/>',
  };
  /* the seams of a real ball turned in space, worked out once */
  const SEAMS = "M123.9 153.1C120.5 151.4 110.3 150.4 103.8 143 97.4 135.6 89.9 122 85 108.8 80.2 95.6 76 77.9 74.6 63.9 73.2 49.9 73.9 34.4 76.5 24.9 79.1 15.4 87.8 9.9 90.1 6.9M36.5 105.7C39.5 106.8 45 112.1 54.2 112.2 63.5 112.3 78.6 110 92.1 106.4 105.6 102.8 122.8 96.5 135.4 90.6 148.1 84.6 161.1 76.7 168.1 70.7 175.1 64.7 175.9 57.1 177.5 54.4M174.9 111.7C171.7 113.9 164.2 125.6 155.3 124.6 146.4 123.7 127.8 117.7 121.6 106.3 115.4 94.8 115.4 69.6 117.9 56.1 120.5 42.6 132.6 31.9 137.1 25.2 141.7 18.4 143.9 17.1 145.2 15.5M68.7 144.5C68 142.9 66.6 140.4 64.5 134.8 62.4 129.2 59.4 119.7 56.3 111 53.1 102.3 48.4 90.9 45.4 82.5 42.5 74.1 39.5 66.3 38.4 60.6 37.3 54.9 38.9 50.4 39 48.3";
  const DEFS_B = lin("a-rim", 0, 0, 0, 1, [[0, "#fff", .9], [.3, "#fff", .4], [.75, "#fff", .14], [1, "#fff", .34]])
    + '<radialGradient id="a-soft"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".4" stop-color="#fff" stop-opacity=".17"/><stop offset=".75" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
    + '<pattern id="a-net" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M.4 .7h.8M1.9 2.2h.8" stroke="#000" stroke-width=".6" opacity=".2"/></pattern>'
    + '<clipPath id="a-tankc"><path d="' + TANK + '"/></clipPath>' + p(TANK, 'id="a-tank"')
    + Object.keys(CUTS).map(k => g("t-" + k, "", CUTS[k])).join("")
    + g("holes", "", p("M58 15.5C56 34 48 57 34.5 73L46 78 70 60ZM142 15.5C144 34 152 57 165.5 73L154 78 130 60Z", 'fill="var(--d)"') + p("M58 15.5C56 34 48 57 34.5 73M142 15.5C144 34 152 57 165.5 73", 'fill="none" stroke="var(--c2)" stroke-width="2"') + p("M58 15.5C56 34 48 57 34.5 73M142 15.5C144 34 152 57 165.5 73", 'fill="none" stroke="#050f0b" stroke-opacity=".45" stroke-width="2"'))
    + g("tag", "", '<rect x="92.5" y="15.5" width="15" height="10" rx="1.8" fill="#EFE6D3"/>' + p(E, 'transform="translate(95.6 17) scale(.0615)" fill="#0E2D20"'))
    + g("tseam", 'fill="none"', p(ARMS, 'stroke="#000" stroke-opacity=".2" stroke-width="18"') + both(ARMS, C2, 14, C3, 5))
    + Object.keys(NECKS).map(k => g("n-" + k, 'fill="none"', p(NECKS[k] + "V0H75Z", 'fill="var(--d)"') + p("M75 8C84 16 116 16 125 8", 'stroke="var(--c2)" stroke-width="7"') + p("M75 8C84 16 116 16 125 8", 'stroke="#050f0b" stroke-opacity=".45" stroke-width="7"') + '<use href="#a-tag"/>' + p(NECKS[k], 'stroke="#000" stroke-opacity=".22" stroke-width="11"') + both(NECKS[k], C2, 7.4, C3, 2.6))).join("")
    + g("tback", 'fill="none"', p(BACK, 'stroke="#000" stroke-opacity=".22" stroke-width="11"') + both(BACK, C2, 7.4, C3, 2.6))
    /* folds: dark leaves with a soft side and a hard side, light next to them */
    + g("tf1", "", p("M36 77C48 82 60 92 70 107 56 100 46 94 36 92ZM36 92C48 100 57 114 62 132 52 118 44 110 36 108ZM60 40C62 52 60 60 53 68 58 58 59 50 57 40Z"))
    + g("tf2", "", p("M164 77C152 82 140 92 131 106 145 100 154 94 164 92ZM164 90C153 99 145 112 140 130 150 117 157 109 164 106ZM140 40C138 52 140 60 147 68 142 58 141 50 143 40Z"))
    + g("tf3", "", p("M54 118C60 134 63 152 61 176L47 176C52 156 55 138 54 118Z") + p("M80 136C87 148 90 162 89 178L74 178C79 164 81 150 80 136Z") + p("M118 130C122 146 123 160 120 178L105 178C111 162 117 148 118 130Z") + p("M146 114C151 134 152 154 149 176L135 176C142 156 146 136 146 114Z"))
    + g("tshade", "", soft(30, 128, 7, 50, 0) + soft(170, 128, 7, 50, 0) + soft(48, 92, 24, 7, 30) + soft(152, 92, 24, 7, -30))
    + g("tlight", 'fill="url(#a-soft)"', soft(72, 62, 34, 40, 14) + soft(52, 84, 24, 4.5, 33) + soft(148, 84, 24, 4.5, -33) + soft(49, 146, 5, 36, 4) + soft(72, 160, 5.5, 26, 6) + soft(104, 164, 5, 22, 5) + soft(131, 156, 5.5, 30, 8) + soft(158, 142, 3, 34, 3))
    + g("tover", "", p("M54 118C60 134 63 152 61 176L47 176C52 156 55 138 54 118Z") + p("M80 128C87 144 90 160 89 178L74 178C79 164 81 148 80 128Z") + p("M118 122C122 142 123 158 120 178L105 178C111 162 117 144 118 122Z") + p("M146 114C151 134 152 154 149 176L135 176C142 156 146 136 146 114Z"))
    + p("M165 166C158 170 152 171 145 170.5 137 170 131 173.5 122 174.5 112 175.5 107 173 99 173.5 90 174 84 176 75 174.5 66 173 61 170 53 170.5 46 171 40 169.5 35 166", 'id="a-them" transform="translate(0 -6)" fill="none" stroke="#000" stroke-opacity=".34" stroke-width=".9" stroke-dasharray="2 1.2"')
    + p(TANK, 'id="a-tedge" fill="none" stroke="url(#a-rim)" stroke-width="2.6"')
    /* the ball for a basketball team: seams turned a little, two panels in the second color, a wet shine */
    + '<clipPath id="a-ballc"><circle cx="107" cy="80" r="75"/></clipPath>'
    + '<radialGradient id="a-bs" cx=".36" cy=".28" r=".78"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".34" stop-color="#fff" stop-opacity=".04"/><stop offset=".62" stop-color="#050f0b" stop-opacity=".1"/><stop offset="1" stop-color="#050f0b" stop-opacity=".72"/></radialGradient>'
    + '<radialGradient id="a-bg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".6" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
    + lin("a-br", .2, .2, .9, .9, [[.72, "#CFDACB", 0], [1, "#E6EBDD", .7]])
    + '<pattern id="a-peb" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#000" opacity=".2"/><circle cx="3" cy="3" r=".8" fill="#000" opacity=".2"/></pattern>'
    + g("bball", 'clip-path="url(#a-ballc)"', '<circle cx="107" cy="80" r="76" fill="var(--c1)"/>' + p("M174.9 111.7C171.7 113.9 164.2 125.6 155.3 124.6 146.4 123.7 127.8 117.7 121.6 106.3 115.4 94.8 115.4 69.6 117.9 56.1 120.5 42.6 132.6 31.9 137.1 25.2 141.7 18.4 143.9 17.1 145.2 15.5A75 75 0 0 1 174.9 111.7ZM68.7 144.5C68 142.9 66.6 140.4 64.5 134.8 62.4 129.2 59.4 119.7 56.3 111 53.1 102.3 48.4 90.9 45.4 82.5 42.5 74.1 39.5 66.3 38.4 60.6 37.3 54.9 38.9 50.4 39 48.3A75 75 0 0 0 68.7 144.5Z", 'fill="var(--c2)"')
      + '<circle cx="107" cy="80" r="76" fill="url(#a-peb)"/><g fill="none">' + p(SEAMS, 'stroke="#fff" stroke-opacity=".3" stroke-width="5.4"') + p(SEAMS, 'stroke="#0a1712" stroke-width="3.4"') + '</g>')
    + g("bshine", "", '<circle cx="107" cy="80" r="75" fill="url(#a-bs)"/><ellipse cx="80" cy="36" rx="38" ry="22" transform="rotate(-28 80 36)" fill="url(#a-bg)"/><circle cx="107" cy="80" r="73.6" fill="none" stroke="url(#a-br)" stroke-width="2.8"/><circle cx="107" cy="80" r="74.5" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="1.2"/>');


  /* ---------- the football shirt ---------- */
  const STRIPE = "M-4 68Q18 81.5 41.5 86", at = (y, w, c) => '<g transform="translate(0 ' + y + ')" fill="none" stroke="var(--c' + c + ')" stroke-width="' + w + '">' + flip(STRIPE) + '</g>';
  const SLEEVES = {
    band:at(-2, 13, 2) + at(-2, 4.6, 3),
    band3:at(-9, 5.6, 2) + at(-3, 5.6, 3) + at(3, 5.6, 2),
    tri:at(-10, 4, 2) + at(-2.5, 4, 2) + at(5, 4, 2),
    cuff:at(12, 9, 2) + at(5, 2.6, 3),
    loop:'<g fill="none" stroke="var(--c2)" stroke-width="6.5">' + flip("M66 4C46 22 37 46 36 92M53 4C32 24 23 50 21 94") + '</g><g fill="none" stroke="var(--c3)" stroke-width="2.6">' + flip("M59.5 4C39 23 30 48 28.5 93") + '</g>',
    strings:'<g fill="none" stroke="var(--c2)" stroke-width="1.7">' + flip([0, 1, 2, 3, 4, 5].map(i => "M" + (67 - i * 3.6) + " 4C" + (47 - i * 4) + " " + (22 + i * .6) + " " + (38.5 - i * 3.7) + " " + (46 + i * .8) + " " + (37.5 - i * 3.6) + " 94").join("")) + '</g>' + at(13, 7, 2),
    side:at(12, 9, 2) + '<g fill="var(--c2)">' + flip("M40 84C54 106 58 134 53 180H36Z") + '</g><g fill="none" stroke="var(--c3)" stroke-width="2.2">' + flip("M42 84C56 106 60 134 55 180") + '</g>',
    tiger:'<g fill="var(--c2)">' + flip("M64 13C54 26 40 32 22 31 38 38 54 36 66 24ZM48 14C38 22 28 24 18 24 28 12 40 12 50 10ZM56 40C44 50 28 52 8 46 22 58 42 60 55 50ZM48 60C38 68 22 70 4 62 16 76 34 78 47 70ZM42 80C32 86 16 86 0 78 12 92 28 94 41 88ZM41 104C50 108 58 107 66 101 60 114 51 118 41 116ZM42 130C52 135 60 134 68 128 62 141 53 145 42 143ZM41 154C50 159 59 158 67 152 61 164 52 168 41 167Z") + '</g>',
    zig:'<g fill="var(--c2)" stroke="var(--c3)" stroke-width="2.6">' + flip("M60 6L30 36 40 41 6 82 24 56 14 51 40 14Z") + '</g>',
    summit:'<g fill="none" stroke="var(--c2)" stroke-width="4.6">' + flip("M-6 80L9 58 20 76 30 62 41.5 81M-6 92L9 70 20 88 30 74 41.5 93") + '</g><g fill="none" stroke="var(--c3)" stroke-width="2">' + flip("M-6 86L9 64 20 82 30 68 41.5 87") + '</g>',
    horn:'<g fill="var(--c2)">' + flip("M90 -6C24 -8 -8 24 -6 94L23 101C21 62 48 33 90 30Z") + '</g><g fill="none" stroke="var(--c3)" stroke-width="2.6">' + flip("M90 32.5C50 36 24.5 64 26.5 101") + '</g>',
    hornb:'<g fill="var(--c2)">' + flip("M86 -6C24 -8 -8 24 -6 94L23 101C21 60 38 26 86 10Z") + '</g><g fill="none" stroke="var(--c3)" stroke-width="2.6">' + flip("M88 12C42 28 24.5 61 26.5 101") + '</g>',      /* the same horn from behind */
  };
  const VEE = "M77 9C79 21 88 33 100 41 112 33 121 21 123 9";
  const DEFS_P = '<clipPath id="a-padsc"><path d="' + PADS + '"/></clipPath>' + p(PADS, 'id="a-pads"') + Object.keys(SLEEVES).map(k => g("p-" + k, "", SLEEVES[k])).join("")
    /* the sleeve is its own piece: a seam from the collar to the arm, darker under the arm */
    + g("pseam", 'fill="none" stroke-linecap="round"', '<g stroke="#000" stroke-opacity=".3" stroke-width="1.5">' + flip("M56 14C48 34 42 58 41.5 87") + '</g><g stroke="#fff" stroke-opacity=".2" stroke-width="1.2">' + flip("M54.4 14C46.4 34 40.4 58 39.9 87") + '</g>')
    + g("pshade", "", soft(36, 100, 13, 22, 8) + soft(164, 100, 13, 22, -8) + soft(41, 136, 11, 52, 0) + soft(159, 136, 11, 52, 0) + soft(48, 78, 9, 26, 14) + soft(152, 78, 9, 26, -14) + soft(100, 178, 70, 14, 0))
    + g("pf1", "", p("M43 88C54 92 64 100 72 114 60 108 51 104 43 104ZM43 106C53 112 61 124 65 142 56 130 49 122 43 120ZM14 72C24 75 33 84 38.5 98 30 88 22 80 14 72Z"))
    + g("pf2", "", p("M157 88C146 92 136 100 128 114 140 108 149 104 157 104ZM157 106C147 112 139 124 135 142 144 130 151 122 157 120ZM186 72C176 75 167 84 161.5 98 170 88 178 80 186 72Z"))
    + g("pf3", "", p("M58 126C64 142 67 158 65 178L51 178C56 162 59 146 58 126Z") + p("M82 138C89 150 92 164 91 180L76 180C81 166 83 152 82 138Z") + p("M118 134C122 148 123 162 120 180L105 180C111 164 117 150 118 134Z") + p("M142 122C147 140 148 158 145 178L131 178C138 160 142 142 142 122Z"))
    + g("pover", "", '<use href="#a-pf3"/>') + g("plight", 'fill="url(#a-soft)" opacity=".86"', soft(42, 27, 34, 11, -27) + soft(156, 25, 30, 8, 24) + soft(74, 62, 28, 32, 16) + soft(134, 58, 20, 24, -10) + soft(59, 92, 20, 4, 32) + soft(141, 92, 20, 4, -32) + soft(17, 62, 6, 22, 16) + soft(54, 148, 5, 32, 3) + soft(74, 162, 5.5, 22, 6) + soft(103, 164, 5, 20, 4) + soft(128, 154, 5.5, 28, 6) + soft(151, 142, 3, 32, 2))
    + p("M159 166C152 170 146 171 139 170.5 131 170 126 173.5 118 174.5 110 175.5 106 173 99 173.5 91 174 85 176 77 174.5 69 173 64 170 57 170.5 50 171 45 169.5 41 166", 'id="a-phem" transform="translate(0 -6)" fill="none" stroke="#000" stroke-opacity=".34" stroke-width=".9" stroke-dasharray="2 1.2"')
    + g("pneck", 'fill="none"', p(VEE + "V0H77Z", 'fill="var(--d)"') + p("M77 9C86 18 114 18 123 9", 'stroke="var(--c2)" stroke-width="7"') + p("M77 9C86 18 114 18 123 9", 'stroke="#050f0b" stroke-opacity=".45" stroke-width="7"') + '<use href="#a-tag" transform="translate(0 2)"/>' + p(VEE, 'stroke="#000" stroke-opacity=".24" stroke-width="12.5"') + p(VEE, 'stroke="var(--c2)" stroke-width="8"') + p(VEE, 'stroke="#fff" stroke-opacity=".22" stroke-width="1" transform="translate(0 -2.4)"') + p(VEE, 'stroke="#000" stroke-opacity=".2" stroke-width="1" transform="translate(0 2.6)"'))
    + g("pback", 'fill="none"', p(BACK, 'stroke="#000" stroke-opacity=".24" stroke-width="12"') + p(BACK, 'stroke="var(--c2)" stroke-width="8"') + p(BACK, 'stroke="#fff" stroke-opacity=".22" stroke-width="1" transform="translate(0 -2.4)"'))
    + p(PADS, 'id="a-pedge" fill="none" stroke="url(#a-rim)" stroke-width="2.6"');

  /* ---------- the helmet, facing right ---------- */
  const SHELL = "M40 126C25 114 14 92 15 68 17 31 53 5 103 5 146 5 177 27 185 58 186.5 64 183.5 67.5 178 67.5L146 68C134 68.5 128.5 74 129.5 84L133 113C135 128 127 137 112 138 86 140 56 138 40 126Z";
  const BARS = "M133 92C158 94 184 94 206 91M134 109C158 113 182 114 203 110M131 125C148 133 168 136 187 133M181 57C196 66 206 80 206 93 206 111 198 126 187 133M168 94C171 108 170 122 164 134";
  const DEFS_H = lin("a-gloss", .1, 1, .8, 0, [[0, "#fff", .02], [.5, "#fff", .34], [1, "#fff", .1]]) + '<clipPath id="a-dome"><path d="' + SHELL + '"/></clipPath>' + p(SHELL, 'id="a-shell"')
    + g("inside", "", p("M124 66H182C186 80 184 98 176 112L150 132H124Z", 'fill="#07140e"') + p("M130 70H176C178 82 174 92 164 98 150 104 138 100 130 92Z", 'fill="#1d3328"') + p("M132 74H170C171 82 167 88 159 92 148 96 138 94 132 88Z", 'fill="#0d2018"')
      + '<g fill="none" stroke="#20382c" stroke-width="5.5" stroke-linecap="round" transform="translate(-9 -5) scale(1.02 1)">' + p("M176 62C192 70 200 82 200 94 200 110 194 122 184 129M140 92C160 95 182 95 199 92M140 109C160 113 180 114 197 110") + '</g>')
    + g("hstripe", 'clip-path="url(#a-dome)"', p("M0 130V-4H200V62L186 64C176 32 146 13 104 13 56 13 25 38 24 76 24 98 32 116 46 134Z", 'fill="var(--c2)"') + p("M49 134C34 116 26.5 98 27 76 29 40 59 16 104 16 144 16 172 34 182.5 62", 'fill="none" stroke="var(--c3)" stroke-width="3"'))
    + g("htiger", 'clip-path="url(#a-dome)" fill="var(--c1)"', p("M60 0C62 22 58 36 46 48 66 44 78 28 80 0ZM100 0C104 18 100 30 90 42 110 36 120 20 118 0ZM138 0C144 20 142 32 134 44 152 38 160 24 156 6ZM174 22C174 36 170 46 162 54 176 52 184 44 188 34ZM30 24C34 40 32 52 24 64 40 58 50 42 46 14ZM10 60C22 68 26 80 22 96 34 84 36 64 20 50ZM12 98C28 100 36 108 38 122 46 108 38 92 14 86ZM44 142C46 126 54 118 68 114 54 108 38 112 32 126ZM84 142C84 130 90 124 100 122 88 114 74 120 70 140Z"))
    + g("hlines", 'fill="none" stroke-linecap="round"', '<g stroke="#000" stroke-opacity=".3" stroke-width="2.2">' + p("M52 134C40 120 34 100 36 82M176 74C160 72 146 72 138 78 133 82 133 88 134 96") + '</g><g stroke="#fff" stroke-opacity=".28" stroke-width="1.3">' + p("M54.5 134C42.5 120 36.5 100 38.5 82") + '</g><g stroke="#050f0b" stroke-opacity=".62" stroke-width="4">' + p("M66 27L84 21M121 21L139 26") + '</g><g stroke="#fff" stroke-opacity=".25" stroke-width="1">' + p("M66 30L85 23.5M121 23.5L139 29") + '</g>')
    + g("hshade", "", soft(100, 146, 92, 30, 0) + soft(14, 92, 24, 58, 8) + soft(132, 112, 20, 40, 0))
    + g("hlight", 'fill="url(#a-soft)"', soft(84, 34, 58, 24, -10) + soft(76, 28, 34, 11, -14) + soft(152, 44, 24, 12, 30) + soft(48, 116, 22, 9, 30) + p("M32 66C36 38 62 21 98 20 74 27 54 40 47 62 43 74 31 78 32 66Z", 'fill="url(#a-gloss)"'))
    + p(SHELL, 'id="a-hedge" fill="none" stroke="url(#a-rim)" stroke-width="2.8"')
    + g("mask", 'fill="none" stroke-linecap="round" stroke-linejoin="round"', p(BARS, 'stroke="#050f0b" stroke-opacity=".6" stroke-width="10.5"') + p(BARS, 'stroke="var(--m)" stroke-width="7"') + p(BARS, 'stroke="#000" stroke-opacity=".2" stroke-width="2.4" transform="translate(.5 2)"') + p(BARS, 'stroke="#fff" stroke-opacity=".55" stroke-width="1.7" transform="translate(-.4 -1.7)"'))
    + g("ear", "", '<circle cx="96" cy="112" r="10" fill="#000" opacity=".42"/><circle cx="96" cy="112" r="6.2" fill="#06110c"/><path d="M87 116A10 10 0 0 0 105 116" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1.3"/><g fill="#E6E0D0" stroke="#050f0b" stroke-opacity=".5"><circle cx="132" cy="92" r="4.6"/><circle cx="131" cy="124" r="4.6"/></g><g fill="#fff"><circle cx="130.8" cy="90.6" r="1.4"/><circle cx="129.8" cy="122.6" r="1.4"/></g>');

  /* ---------- colors ---------- */
  const NIGHT = "#050f0b";
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { a = rgb(a); b = rgb(b); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
  const lite = h => { const v = rgb(h).map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const contrast = (a, b) => { a = lite(a) + .05; b = lite(b) + .05; return a > b ? a / b : b / a; };
  const lum = h => { const v = rgb(h); return (.299 * v[0] + .587 * v[1] + .114 * v[2]) / 255; };
  const made = {};
  /* the light and the shade that belong to one shirt color: yellow goes to burnt orange in the shade, white to green, the rest to night */
  function tone(c){
    const id = "a-" + c.slice(1).toLowerCase(); if (made[id]) return id; made[id] = 1;
    const v = rgb(c), warm = v[0] > 200 && v[1] > 120 && v[2] < 110, pale = Math.min(...v) > 170, dark = warm ? "#8F4300" : pale ? "#33453C" : mix(c, NIGHT, .86), lit = mix(c, warm ? "#FFF2B8" : "#FFFFFF", lum(c) < .12 ? .16 : .2);
    add(lin(id + "b", .3, 0, .5, 1, [[0, lit], [.3, c], [.62, c], [1, mix(c, dark, .5)]])
      + lin(id + "x", 0, 0, 1, 0, [[0, dark, .44], [.1, dark, .12], [.28, dark, 0], [.7, dark, 0], [.9, dark, .16], [1, dark, .52]])
      + lin(id + "y", 0, 0, 1, 0, [[0, dark, .32], [.09, dark, .05], [.2, dark, 0], [.8, dark, 0], [.91, dark, .08], [1, dark, .4]])
      + lin(id + "s", 1, 0, 0, 1, [[.42, dark, 0], [.62, dark, .5]]) + lin(id + "z", 0, 0, 1, 1, [[.42, dark, 0], [.62, dark, .5]]) + lin(id + "v", 0, 0, 1, 0, [[0, dark, 0], [1, dark, .42]])
      + '<radialGradient id="' + id + 'o"><stop offset="0" stop-color="' + dark + '" stop-opacity=".5"/><stop offset=".5" stop-color="' + dark + '" stop-opacity=".2"/><stop offset="1" stop-color="' + dark + '" stop-opacity="0"/></radialGradient>');
    return id;
  }

  /* ---------- putting it on the page ---------- */
  let box;
  function add(html){ ready(); const d = document.createElement("div"); d.innerHTML = '<svg xmlns="' + NS + '" width="0" height="0"><defs>' + html + '</defs></svg>'; box.append(d.firstChild); }
  function ready(){
    if (box) return;
    box = document.createElement("div"); box.id = "a-art"; box.setAttribute("aria-hidden", "true"); box.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; document.body.prepend(box); add(DEFS_B + DEFS_P + DEFS_H);
  }
  const node = (tag, at, kids) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); if (kids) n.append(...kids); return n; };
  const use = (id, fill) => node("use", fill ? {href:"#" + id, fill:"url(#" + fill + ")"} : {href:"#" + id});
  /* a word or a number in the block letters: shadow first, then the outline and the fill */
  function print(cls, d, fill, line, w, drop){
    const out = [], at = {class:cls, d, fill, "fill-rule":"evenodd"};
    if (line) Object.assign(at, {stroke:line, "stroke-width":w, "stroke-linejoin":"round", "paint-order":"stroke"});
    if (drop) out.push(node("path", {d, fill:NIGHT, stroke:NIGHT, "stroke-width":line ? w : .6, opacity:.36, "fill-rule":"evenodd", transform:"translate(" + drop + ")"}));
    out.push(node("path", at)); return out;
  }

  /* ---------- teams ---------- */
  const ALSO = {nfl:{ARZ:"ARI", BLT:"BAL", GNB:"GB", JAC:"JAX", KAN:"KC", LVR:"LV", OAK:"LV", LA:"LAR", NWE:"NE", NOR:"NO", SFO:"SF", TAM:"TB", WAS:"WSH", NINERS:"SF", BUCS:"TB", PATS:"NE", JAGS:"JAX"},
    nba:{BRK:"BKN", CHO:"CHA", GSW:"GS", NOP:"NO", NOLA:"NO", NYK:"NY", PHO:"PHX", SAS:"SA", UTA:"UTAH", WAS:"WSH", CAVS:"CLE", MAVS:"DAL", SIXERS:"PHI", BLAZERS:"POR", WOLVES:"MIN"}};
  const LIST = {nfl:NFL, nba:NBA}, FIND = {nfl:{}, nba:{}};
  for (const l in LIST) for (const k in LIST[l]) { const a = LIST[l][k], nick = l === "nba" ? a[1] : Object.keys(NICK).find(n => NICK[n] === k); FIND[l][nick.toUpperCase()] = FIND[l][(a[0] + " " + nick).toUpperCase()] = FIND[l][k] = k; const c = a[0].toUpperCase(); FIND[l][c] = c in FIND[l] && FIND[l][c] !== k ? "" : k; }
  for (const l in ALSO) Object.assign(FIND[l], ALSO[l]);
  /* "Lakers", "Los Angeles Lakers", "LAL" or "lal" to the key. Without a league it looks in the NFL first. */
  function abbr(t, l){
    const s = String(t || "").trim().toUpperCase(), look = m => s && (FIND[m][s] || FIND[m][s.split(" ").pop()] || "");
    return l ? look(l) : look("nfl") || look("nba");
  }
  function team(t, l){
    const k = abbr(t, l); l = l || (k && !NFL[k] ? "nba" : "nfl");
    if (l === "nba") { const a = NBA[k] || ["", /^[A-Z]{4,12}$/.test(t) ? t[0] + t.slice(1).toLowerCase() : "", "", "#F1E8D5", "#1F4D3A", "#C9A55C", "#1B4634", "#FFFBF1", "#C9A55C", "panel", "vee", "flat"]; return {k, league:l, city:a[0], nick:a[1], chest:a[2], c1:a[3], c2:a[4], c3:a[5], n:a[6], o:a[7], g:a[8], cut:a[9], neck:a[10], bend:a[11], h:a[3], m:a[4]}; }
    const a = NFL[k] || PLAIN; return {k, league:l, city:a[0], nick:Object.keys(NICK).find(n => NICK[n] === k) || "", chest:a[0].toUpperCase(), c1:a[1], c2:a[2], c3:a[3], n:a[4], o:a[5], g:a[6], cut:a[7], h:a[8], m:a[9], s1:a[10], s2:a[11]};
  }
  function paint(el, c){ [["c1", c.c1], ["c2", c.c2], ["c3", c.c3], ["g", c.g], ["h", c.h], ["m", c.m]].forEach(([k, v]) => v && el.style.setProperty("--" + k, v)); return el; }
  function svg(w, h, cls){ ready(); return node("svg", {viewBox:"0 0 " + w + " " + h, class:"art " + (cls || ""), "aria-hidden":"true", focusable:"false"}); }

  /* ---------- what the pages call ---------- */
  const BEND = {brow:(x, y) => [x, y + 2.6 * ((x - 100) / 52) ** 2 - 1], slant:(x, y) => [x - (y - 68) * .2, y], arch:(x, y) => [x, y + 4.5 * ((x - 100) / 44) ** 2 - 2], ring:(x, y) => { const r = 118 - y, a = (x - 100) / 52; return [100 + r * Math.sin(a), 118 - r * Math.cos(a)]; }};
  const chests = {}, some = v => v !== undefined && v !== null && v !== "";
  const BARE = {loop:1, strings:1, horn:1, zig:1, tiger:1};      /* these sleeves have no room for the small number */
  const PALE = {panel:1, blade:1, curve:1, yoke:1, side:1};      /* a bright panel under the arm of a dark shirt: the folds stay gentle there, or it looks dirty */
  const tilt = (cx, cy, deg) => (x, y) => { const r = deg * Math.PI / 180, u = x - cx, v = y - cy; return [cx + u * Math.cos(r) - v * Math.sin(r), cy + u * Math.sin(r) + v * Math.cos(r)]; };
  /* One shirt, from the cloth up: color, trim, shade, folds, light, then what is printed on it, then a hint of the same folds over the print.
     k is t for the tank top and p for the pads. A name turns the shirt around: the back of the collar, the name on top, a bigger number. */
  function shirt(c, num, k, name){
    const tank = k === "t", id = tone(c.c1), body = tank ? "a-tank" : "a-pads", ring = tank && c.cut === "ring", s = paint(svg(200, 178, "art--jersey art--" + (tank ? "nba" : "nfl") + (name ? " art--back" : "")), c);
    s.style.setProperty("--d", mix(c.c1, NIGHT, .66));
    const kids = [use(body, id + "b")]; if ((tank ? CUTS : SLEEVES)[c.cut] && !(ring && name)) kids.push(use("a-" + k + "-" + c.cut + (name && c.cut === "horn" ? "b" : "")));
    kids.push(use(body, "a-net"), use(body, id + (tank ? "x" : "y")), use("a-" + k + "shade", id + "o"), use("a-" + k + "seam"), use("a-" + k + "f1", id + "s"), use("a-" + k + "f2", id + "z"), use("a-" + k + "f3", id + "v"), use("a-" + k + "light"), use("a-" + k + "hem"));
    if (PALE[c.cut] && lum(c.c2) - lum(c.c1) > .2) for (const f of ["f1", "f2", "shade"]) kids.find(n => n.getAttribute("href") === "#a-" + k + f).setAttribute("opacity", ".42");
    if (some(num)) {
      if (!tank && !BARE[c.cut]) kids.push(...print("art__tv", word(num, 27, 39, 14, 20, tilt(27, 46, -14), 9) + word(num, 173, 39, 14, 20, tilt(173, 46, 14), 9), c.n, c.o, 2, ".5 .9"));
      const [y, h, w] = name ? (tank ? [59, 80, 96] : [57, 84, 100]) : ring ? [95, 46, 62] : tank ? [86, 62, 92] : [69, 70, 86];
      kids.push(...print("art__num", word(num, 100, y, h, w, null, 9), c.n, c.o, 6.2, "1 2.5"));
    }
    if (name || c.chest) {
      const key = k + c.k, n = (c.chest || "").length, d = name ? (tank ? word(name, 100, 37, 13, 63, BEND.arch) : word(name, 100, 36, 12.5, 98, BEND.brow)) : chests[key] || (chests[key] = !tank ? word(c.chest, 100, 53, 9.6, 80, null, 13) : ring ? word(c.chest, 100, 60, 11, 150, BEND.ring, 13) : word(c.chest, 100, 60, n < 5 ? 19 : n > 9 ? 13 : 15.5, 81, BEND[c.bend]));
      const bare = name && tank && c.cut === "yoke" && contrast(c.n, c.c2) < 3;      /* the yoke has the color of the letters (Cleveland): print them in the color of the shirt */
      if (bare) kids.push(...print("art__city", d, c.c1, "", 2.6, ".5 1.1")); else kids.push(...print("art__city", d, c.n, contrast(c.n, c.c1) < 4.6 ? mix(c.c1, NIGHT, .62) : tank && c.o && contrast(c.n, c.o) > 3 ? c.o : "", 2.6, ".5 1.1"));
    }
    const over = use("a-" + k + "over", id + "v"); over.setAttribute("opacity", ".34");
    kids.push(over, use(name ? "a-" + k + "back" : tank ? "a-n-" + (NECKS[c.neck] ? c.neck : "vee") : "a-pneck"), use("a-" + k + "edge"));
    if (tank) s.append(use("a-holes")); s.append(node("g", {"clip-path":"url(#" + body + "c)"}, kids)); return s;
  }
  /* ART.jersey(team, number, "nfl" or "nba", name): with a name you see the back of the shirt */
  const jersey = (t, num, l, name) => t && typeof t === "object" ? shirt(t, num, (l || t.league) === "nba" ? "t" : "p", name) : again("j|" + [t, num, l, name].join("|"), () => { const c = team(t, l || "nfl"); return shirt(c, num, (l || c.league) === "nba" ? "t" : "p", name); });
  /* A list that is painted again asks for the same drawings again. The second time one is drawn a copy stays here, from then on it is copied: a fifth of the work. */
  const shelf = new Map(), again = (k, draw) => { const had = shelf.get(k); if (had) return had.cloneNode(true); const n = draw(); if (shelf.size > 400) shelf.clear(); shelf.set(k, had === null ? n.cloneNode(true) : null); return n; };
  /* the letters on a helmet follow the shell: a little uphill, a little round */
  function helmet(t, flip){
    const c = t && typeof t === "object" ? t : team(t, "nfl"), id = tone(c.h), tiger = c.s1 === "tiger", s = paint(svg(214, 160, "art--helmet art--mark"), {c1:tiger ? "#141416" : c.c1, c2:c.s1, c3:c.s2, h:c.h, m:c.m}), k = c.k || "E", x = flip ? 134 : 80, side = flip ? -1 : 1, pale = lum(c.h) > .5;
    const bend = (a, b) => { const u = (a - x) / 50, v = b - 80; return [x + (a - x) * (1 - .05 * u * u), 80 + v * (1 - .12 * u * u) - side * (a - x) * .1 + 2.5 * u * u]; };
    const fill = pale ? contrast(c.c1, c.h) < 1.5 ? c.n : c.c1 : c.n === c.h || c.n === c.c1 ? c.c2 : "#FFFFFF", line = pale ? "#FFFFFF" : mix(c.h, NIGHT, .7), h = k.length > 2 ? 38 : 45;
    s.append(node("g", flip ? {transform:"translate(214 0) scale(-1 1)"} : {}, [use("a-inside"), use("a-shell", id + "b"), ...(c.s1 ? [use(tiger ? "a-htiger" : "a-hstripe")] : []), use("a-hlines"), node("g", {"clip-path":"url(#a-dome)"}, [use("a-hshade", id + "o"), use("a-hlight")]), use("a-hedge"), use("a-ear"), use("a-mask")]),
      ...print("art__num", word(k, x, 80 - h / 2, h, 82, bend, 10), fill, line, 7, "1 2.2")); return s;
  }
  /* the letters on a ball bulge with it */
  const BULGE = (x, y) => { const u = (x - 107) / 75, v = (y - 80) / 75, k = 1.14 - .3 * (u * u + v * v); return [107 + (x - 107) * k, 80 + (y - 80) * k]; };
  function ball(c, flip){
    const s = paint(svg(214, 160, "art--helmet art--mark art--bball"), c), k = c.k || "E", b = use("a-bball"); if (flip) b.setAttribute("transform", "translate(214 0) scale(-1 1)");
    s.append(b, ...print("art__num", word(k, 107, k.length > 3 ? 62 : 57, k.length > 3 ? 36 : 46, 112, BULGE, 10), c.n, lum(c.n) > .5 ? mix(c.c1, NIGHT, .72) : "#FFFFFF", 9, "1 2.6"), use("a-bshine")); return s;
  }
  const sign = (c, l, flip) => (l || c.league) === "nba" ? ball(c, flip) : helmet(c, flip), mark = (t, l, flip) => t && typeof t === "object" ? sign(t, l, flip) : again("m|" + [t, l, flip ? 1 : 0].join("|"), () => sign(team(t, l || "nfl"), l, flip));

  const ART = window.ART = Object.assign(window.ART || {}, {jersey, helmet, mark, team, abbr, paint, word, teams:Object.keys(NFL), all:{nfl:Object.keys(NFL), nba:Object.keys(NBA)}, kit:{lin, p, g, soft, flip, node, use, svg, add, mix, tone, print, star, SEAMS, E}});

  /* The scenes and the things (field, court, stadium, ball, hoop, post, whistle, foam) live in art2.js. A page can load it itself.
     If it does not, the first call fetches it and the picture fills itself in a moment later. */
  const MORE = {field:"1200 675", court:"1200 675", stadium:"1200 675", ball:"160 160", hoop:"240 236", post:"200 250", whistle:"220 176", foam:"184 244"};
  const me = document.currentScript && document.currentScript.src, two = me ? me.replace(/art\.js/, "art2.js") : "/art2.js"; let wait;
  Object.keys(MORE).forEach(k => ART[k] || (ART[k] = (...a) => {
    const s = svg(...MORE[k].split(" "), "art--" + k), mine = ART[k];
    if (!wait) wait = new Promise(ok => { const n = document.createElement("script"); n.src = two; n.onload = ok; document.head.append(n); });
    wait.then(() => { if (ART[k] === mine) return; const n = ART[k](...a); ["viewBox", "preserveAspectRatio"].forEach(x => n.hasAttribute(x) && s.setAttribute(x, n.getAttribute(x))); s.classList.add(...n.classList); s.append(...n.childNodes); });
    return s;
  }));
})();

/* ==================== the end of art.js ==================== */
})(page, paper);
export const ART = page.ART;
const needs = (s, got) => { for (const m of s.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) if (!got.has(m[1]) && PIECES.has(m[1])){ got.set(m[1], PIECES.get(m[1])); needs(PIECES.get(m[1]), got); } return got; };
/* the pieces that a finished page points at, and the pieces those point at. Goes in front of everything else in the body */
export function pieces(html){ if (!PIECES.size) String(ART.mark("KC", "nfl")) + ART.mark("LAL", "nba");      /* art.js brings its shapes with the first drawing */
  const got = needs(html, new Map()); return got.size ? '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' + [...got.values()].join("") + "</defs></svg>" : ""; }
