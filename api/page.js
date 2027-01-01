/* Exile: a page of his own for every player and every club, written here and not in the browser, so that somebody who asks Google for "trey mcbride last 10 games" finds one that answers.

   /nfl/patrick-mahomes  /nba/nikola-jokic       a player: his season, his last ten games as a table, how often he gets to a number, who is next
   /nfl/teams/kansas-city-chiefs                 a club: record, next game, last results, who leads it, everybody on it
   /nfl/players  /nba/players                    everybody with a page, by club. Never asks the server
   /sitemap-players.xml                          the same as a list for search engines
   vercel.json leads all of them here (?lg=nfl&who=patrick-mahomes, ?lg=nfl&club=..., ?map=1).

   Who exists stands in a file (_in/who.js). An address that is not in it is a real 404 and costs no question. Every number is out of our own /api/sports, the answer everybody gets, or worked out from it here.
   No answer? Then the page is made from the file, says less, and is only kept for five minutes. Robots read everything and our server counts every question, so a page stays with Vercel for a day,
   and until his game is over when he plays today. The pages have almost no script: one line turns New York time into the time of the reader. Looks: pages.css, shirts: the real art.js (_in/look.js). */
import {AT, MEN, CLUBS, slug} from "./_in/who.js";
import {SHELL, ART, pieces} from "./_in/look.js";
import {safe, FULL} from "./_in/safe.js";
const SITE = "https://www.joinexile.com", MADE = "2026-12-28";      /* MADE: the day this file last changed what stands on the pages (for the sitemap) */
const DAY = 86400, WEEK = 604800, XML = "application/xml; charset=utf-8", LG = {nfl:"NFL", nba:"NBA"}, SPORT = {nfl:"American football", nba:"Basketball"};

/* ---------- small things ---------- */
const esc = s => String(s === null || s === undefined ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]), one = s => String(s === null || s === undefined ? "" : s).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ").replace(/\s*[\u2013\u2014]\s*/g, ", ").replace(/\s+/g, " ").trim().slice(0, 80);
const full = o => Object.fromEntries(Object.entries(o || {}).filter(q => q[1] !== null && q[1] !== undefined && q[1] !== "")), whole = s => `<span class="nb">${esc(s)}</span>`, list = x => Array.isArray(x) ? x : [], num = v => v === null || v === "" || v === undefined ? NaN : Number(v), ok = Number.isFinite, n1 = v => (Math.round(v * 10) / 10).toLocaleString("en-US"), nth = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"), cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const sum = a => a.reduce((x, y) => x + y, 0), mean = a => a.length ? sum(a) / a.length : 0, and = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1], WORD = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"], plural = (n, w, m) => n1(n) + " " + (n === 1 ? w : m || w + "s");
const NY = o => new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", ...o}), date = (d, o) => new Intl.DateTimeFormat("en-US", {timeZone:"UTC", ...o}).format(Date.parse(d + "T12:00:00Z")), short = d => date(d, {month:"short", day:"numeric"}), long = d => date(d, {month:"long", day:"numeric"});
/* a start the way we say it, in New York. The script at the end of the page says it again for the zone of the reader */
const nyday = t => new Intl.DateTimeFormat("en-CA", {timeZone:"America/New_York"}).format(t), clock = t => NY({hour:"numeric", minute:"2-digit"}).format(t).replace(":00", "").replace(/\s?([AP])M/, (_, x) => " " + x.toLowerCase() + "m"), when = g => { const t = Date.parse(g.starts), day = NY({weekday:"long", month:"long", day:"numeric"}).format(t); return {day, hour:g.tbd ? "" : clock(t) + " ET", all:g.tbd ? day : day + ", " + clock(t) + " ET"}; };
/* the same start in two sizes: the day big, the date and the hour under it. The script knows both forms */
const time = g => { const w = when(g), [d, ...m] = w.day.split(", "); return g.tbd ? `<span><b>${esc(d)}</b> <small>${esc(m.join(", "))}, time not set</small></span>` : g.state === "in" ? "<span><b>On right now</b> <small>Watch it</small></span>" : `<time datetime="${esc(g.starts)}" data-z><b>${esc(d)}</b> <small>${esc(m.join(", ").replace(" ", "\u00a0"))}, ${esc(w.hour.replace(/ /g, "\u00a0"))}</small></time>`; };
const club = (t, lg) => { const c = ART.team(String(t || ""), lg), k = c.k && CLUBS[lg][c.k]; return {...c, url:k ? "/" + lg + "/teams/" + k[0] : "", full:(c.city + " " + c.nick).trim(), row:k || null}; }, rec = r => r && ok(num(r.w)) && ok(num(r.l)) ? r.w + " and " + r.l + (r.d ? " and " + r.d : "") : "";
const dye = c => `--c1:${c.c1};--c2:${c.c2};--c3:${c.c3};--g:${c.g};--h:${c.h || c.c1};--m:${c.m || c.c2}`;
const POS = {QB:"quarterback", RB:"running back", FB:"fullback", WR:"receiver", TE:"tight end", K:"kicker", P:"punter", LB:"linebacker", DE:"defensive end", DT:"defensive tackle", CB:"cornerback", S:"safety", DB:"defensive back"}, HOOP = {G:"guard", F:"forward", C:"center"}, job = (pos, lg) => (lg === "nba" ? HOOP : POS)[pos] || "player";
const kind = (lg, pos) => lg === "nba" ? "nba" : /^(QB|K|P)$/.test(pos) ? pos : /^(RB|FB)$/.test(pos) ? "RB" : /^(WR|TE)$/.test(pos) ? "WR" : "DEF";

/* ---------- who is who ---------- */
const row = (r, lg) => ({lg, id:r[0], name:r[1], t:r[2], num:r[3], pos:r[4], fame:r[5], k1:r[6], v1:r[7], slug:r[8] || slug(r[1]), more:r[9] || null}), BY = {}, IDS = {}, CLUB = {};
for (const lg of ["nfl", "nba"]){ const all = MEN[lg].map(r => row(r, lg)); BY[lg] = new Map(all.map(m => [m.slug, m])); IDS[lg] = new Map(all.map(m => [m.id, m])); CLUB[lg] = new Map(Object.entries(CLUBS[lg]).map(([t, c]) => [c[0], t])); }
const path = m => "/" + m.lg + "/" + m.slug, same = m => [...BY[m.lg].values()].filter(o => o !== m && o.name === m.name);
/* four men with the same job and about the same season, so nobody is compared with a man on another planet */
const alike = m => { const far = o => Math.abs(Math.log((o.v1 + 1) / (m.v1 + 1))) * 3 + Math.abs(o.fame - m.fame) / 45, all = [...BY[m.lg].values()].filter(o => o !== m && o.t && kind(m.lg, o.pos) === kind(m.lg, m.pos)), near = all.filter(o => o.pos === m.pos && o.k1 === m.k1); return (near.length > 3 ? near : all.filter(o => o.k1 === m.k1).length > 3 ? all.filter(o => o.k1 === m.k1) : all).sort((a, b) => far(a) - far(b)).slice(0, 4); };

/* ---------- the numbers: how we call them, and the steps somebody asks about ---------- */
const yards = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 125, 150, 175, 200, 250], few = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20];
const ST = {
  "PASS YDS":{n:"passing yards", s:"pass yards", steps:[100, 125, 150, 175, 200, 225, 250, 275, 300, 325, 350, 400, 450], ask:x => "throw for " + x + " yards"}, "PASS TD":{n:"touchdown passes", o:"touchdown pass", s:"TD passes", steps:few, ask:x => "throw " + (x > 1 ? x + " touchdowns" : "a touchdown")}, "RUSH YDS":{n:"rushing yards", s:"rush yards", steps:yards, ask:x => "run for " + x + " yards"},
  "REC YDS":{n:"receiving yards", s:"rec yards", steps:yards, ask:x => "get to " + x + " receiving yards"}, REC:{n:"catches", o:"catch", s:"catches", steps:few, ask:x => "catch " + (x > 1 ? x + " passes" : "a pass")}, TD:{n:"touchdowns", o:"touchdown", s:"touchdowns", steps:few, ask:x => "score " + (x > 1 ? x + " touchdowns" : "a touchdown")},
  TKL:{n:"tackles", o:"tackle", s:"tackles", steps:few, ask:x => "make " + (x > 1 ? x + " tackles" : "a tackle")}, SACK:{n:"sacks", o:"sack", s:"sacks", steps:few, ask:x => "get " + (x > 1 ? x + " sacks" : "a sack")}, FGM:{n:"field goals", o:"field goal", s:"field goals", steps:few, ask:x => "make " + (x > 1 ? x + " field goals" : "a field goal")}, "KICK PTS":{n:"kicking points", o:"kicking point", s:"kicking points", steps:few, ask:x => "score " + x + " points"}, PUNTS:{n:"punts", o:"punt", s:"punts", steps:few, ask:x => "punt " + x + " times"},
  PTS:{n:"points", o:"point", s:"points", steps:[2, 4, 6, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60], ask:x => "score " + x + " points"}, REB:{n:"rebounds", o:"rebound", s:"rebounds", steps:few, ask:x => "get " + (x > 1 ? x + " rebounds" : "a rebound")}, AST:{n:"assists", o:"assist", s:"assists", steps:few, ask:x => "hand out " + (x > 1 ? x + " assists" : "an assist")}, "3PM":{n:"threes", o:"three", s:"threes", steps:few, ask:x => "hit " + (x > 1 ? x + " threes" : "a three")}, BLK:{n:"blocks", o:"block", s:"blocks", steps:few, ask:x => "block " + (x > 1 ? x + " shots" : "a shot")}
};
const val = (g, k) => { const s = g.s || {}, n = x => num(s[x]); if (k === "TD") return ok(n("RUSH TD")) || ok(n("REC TD")) ? (n("RUSH TD") || 0) + (n("REC TD") || 0) : NaN; if (k === "FGM") return /^\d+\//.test(s.FG || "") ? parseInt(s.FG, 10) : NaN; return n(k); };
const MAIN = {QB:["PASS YDS", "PASS TD", "RUSH YDS"], RB:["RUSH YDS", "TD", "REC"], WR:["REC YDS", "REC", "TD"], K:["KICK PTS", "FGM"], P:["PUNTS"], DEF:["TKL", "SACK"], nba:["PTS", "REB", "AST", "3PM"]};
/* the columns of his table: the head, the whole word, what stands in it, and 1 when a small phone can live without it */
const COLS = {
  QB:[["C/A", "Completions and attempts", s => ok(num(s.CMP)) && ok(num(s.ATT)) ? s.CMP + "/" + s.ATT : "", 1], ["Yds", "Passing yards", "PASS YDS"], ["TD", "Touchdown passes", "PASS TD"], ["Int", "Interceptions", "INT"], ["Rush", "Rushing yards", "RUSH YDS"]],
  RB:[["Car", "Carries", "CAR", 1], ["Yds", "Rushing yards", "RUSH YDS"], ["TD", "Touchdowns", "TD"], ["Rec", "Catches", "REC"], ["Yds", "Receiving yards", "REC YDS"]], WR:[["Tgt", "Targets", "TGT"], ["Rec", "Catches", "REC"], ["Yds", "Receiving yards", "REC YDS"], ["TD", "Touchdowns", "TD"]],
  K:[["FG", "Field goals", s => s.FG], ["XP", "Extra points", s => s.XP], ["Pts", "Points", "KICK PTS"]], P:[["Punts", "Punts", "PUNTS"], ["Avg", "Yards a punt", "AVG"]], DEF:[["Tkl", "Tackles", "TKL"], ["Sack", "Sacks", "SACK"], ["Int", "Interceptions", "INT"], ["PD", "Passes broken up", "PD"]],
  nba:[["Min", "Minutes", "MIN", 1], ["Pts", "Points", "PTS"], ["Reb", "Rebounds", "REB"], ["Ast", "Assists", "AST"], ["3s", "Threes made", "3PM"], ["Stl", "Steals", "STL", 1], ["Blk", "Blocks", "BLK", 1]]
};
/* his season in five numbers: [what the answer calls it, what we call it]. And the order in who.js, for when there is no answer */
const NUMS = {QB:[["PASS YDS", "passing yards"], ["PASS TD", "touchdown passes"], ["INT", "interceptions"], ["RTG", "passer rating"], ["RUSH YDS", "rushing yards"]], RB:[["RUSH YDS", "rushing yards"], ["RUSH TD", "rushing touchdowns"], ["YPC", "yards a carry"], ["REC", "catches"], ["REC YDS", "receiving yards"]], WR:[["REC YDS", "receiving yards"], ["REC", "catches"], ["REC TD", "touchdowns"], ["TGT", "targets"], ["YPR", "yards a catch"]],
  K:[["FG", "field goals"], ["LONG", "yards, his longest"], ["XP", "extra points"]], P:[["PUNTS", "punts"], ["AVG", "yards a punt"], ["IN 20", "inside the 20"]], DEF:[["TKL", "tackles"], ["SACK", "sacks"], ["INT", "interceptions"], ["PD", "passes broken up"], ["TFL", "tackles for loss"]], nba:[["PTS", "points a game"], ["REB", "rebounds a game"], ["AST", "assists a game"], ["3PM", "threes a game"], ["FG%", "shooting %"]]};
const SEASON = {QB:["PASS YDS", "PASS TD", "INT", "RUSH YDS"], RB:["RUSH YDS", "RUSH TD", "REC", "REC YDS"], WR:["REC YDS", "REC", "REC TD"], K:["FG"], P:[], DEF:["TKL", "SACK", "INT"], nba:["PTS", "REB", "AST", "3PM", "STL", "BLK"]};

/* ---------- drawings ---------- */
const jersey = (t, n, lg) => String(ART.jersey(t || "", n || "", lg)), mark = (t, lg, flip) => String(ART.mark(t, lg, flip));
const STRIPE = "M0 130V-4H200V62L186 64C176 32 146 13 104 13 56 13 25 38 24 76 24 98 32 116 46 134Z", BARS = "M133 92C158 94 184 94 206 91M134 109C158 113 182 114 203 110M131 125C148 133 168 136 187 133M181 57C196 66 206 80 206 93 206 111 198 126 187 133M168 94C171 108 170 122 164 134";
/* the small ones, flat and light: the shape once on the page, the colors at every use */
const SIGN = {nfl:`<symbol id="pg-h" viewBox="0 0 214 160"><use href="#a-shell" fill="var(--h)"/><path d="${STRIPE}" fill="var(--s,transparent)" clip-path="url(#a-dome)"/><path d="M47 60C56 38 84 24 112 27" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="9" stroke-linecap="round"/><use href="#a-hedge"/><path d="${BARS}" fill="none" stroke="var(--m)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></symbol>`, nba:`<symbol id="pg-h" viewBox="24 -3 166 166"><use href="#a-bball"/><use href="#a-bshine"/></symbol>`};
const sign = (c, lg) => `<svg class="pg-m${lg === "nba" ? " pg-m--b" : ""}" viewBox="${lg === "nba" ? "0 0 166 166" : "0 0 214 160"}" aria-hidden="true" style="${lg === "nba" ? `--c1:${c.c1};--c2:${c.c2};--c3:${c.c3}` : `--h:${c.h || c.c1};--m:${c.m || c.c2}${c.s1 && c.s1[0] === "#" ? ";--s:" + c.s1 : ""}`}"><use href="#pg-h"/></svg>`;
const mini = (c, n, lg) => { const p = lg === "nba" ? "tank" : "pads", s = lg === "nba" ? "t" : "p", cut = c.cut && !/^(plain|classic)$/.test(c.cut) ? `<use href="#a-${s}-${c.cut}"/>` : ""; return `<svg class="pg-j" viewBox="0 0 200 178" aria-hidden="true" style="${dye(c)}"><g clip-path="url(#a-${p}c)"><use href="#a-${p}" fill="var(--c1)"/>${cut}${n ? `<path d="${ART.word(n, 100, lg === "nba" ? 74 : 62, 74, 92, null, 9)}" fill="${c.n}"${c.o ? ` stroke="${c.o}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"` : ""} fill-rule="evenodd"/>` : ""}<use href="#${lg === "nba" ? "a-n-" + (c.neck || "vee") : "a-pneck"}"/><use href="#a-${s}edge"/></g></svg>`; };
const WIDE = {A:55,B:53,C:46,D:56,E:47,F:45,G:49,H:60,I:30,J:29,K:57,L:45,M:71,N:58,O:54,P:50,Q:54,R:54,S:40,T:49,U:58,V:53,W:81,X:52,Y:49,Z:47,a:44,b:48,c:38,d:48,e:43,f:28,g:43,h:50,i:26,j:25,k:49,l:26,m:75,n:51,o:45,p:48,q:47,r:38,s:37,t:31,u:51,v:44,w:65,x:44,y:44,z:39," ":18,".":19,"-":26,"'":21,"\u2019":20,"@":77,"+":50,"&":62,",":19,"/":42,0:45,1:38,2:43,3:43,4:46,5:44,6:45,7:42,8:47,9:45}, em = t => (Math.max(1, [...String(t)].reduce((s, c) => s + (WIDE[c] || 42), 0) / 100)).toFixed(2);      /* how wide a headline name is (AR.big in arena.js), so it always fits its box */

/* ---------- asking. One question a page, and every ten minutes one for how good the other clubs are. Ten seconds, because sports.js itself waits nine for a man nobody has asked about today: a robot has the time, and a person mostly gets the page that is already there ---------- */
const kept = new Map(), NO = Symbol("no answer"), quiet = e => { if (e !== NO && e.name !== "TimeoutError" && e.name !== "AbortError") console.warn("page: no answer. " + e.message); return null; };
async function ask(q, ms = 10000, keep = 0){
  const k = new URLSearchParams(q).toString(), had = kept.get(k); if (had && had.till > Date.now()) return had.d;
  const r = await fetch(SITE + "/api/sports?" + k, {signal:AbortSignal.timeout(ms), headers:{"User-Agent":"exile-page"}}); if (r.status !== 200) throw NO; const d = await r.json(); if (!d || typeof d !== "object") throw NO;
  if (keep){ if (kept.size > 20) kept.clear(); kept.set(k, {d, till:Date.now() + keep}); } return d;
}
const teams = lg => ask({a:"teams", league:lg}, 4000, 6e5).then(d => list(d.teams)).catch(() => []);
/* how long is a page good? A day, or until the game that changes it is over. Then a robot that comes twice a day does not cost us two questions, and nobody reads about "next" what was yesterday */
const LONG = {nfl:3.75 * 36e5, nba:3 * 36e5}, good = (g, lg, now) => { if (!g || !g.starts) return DAY; const end = Date.parse(g.starts) + LONG[lg]; return !ok(end) || end - now > DAY * 1e3 ? DAY : end < now ? 1800 : Math.max(1800, Math.round((end - now) / 1e3)); };

/* ---------- the frame every page stands in ---------- */
/* The only script of these pages. New York time becomes the time of whoever reads this, and a game that has begun says so. Is the next game over? Then this is an old copy, and the edge is fetching a new one at this very moment:
   take that a few seconds later, unless the reader is already further down or on a link with the Tab key (nothing may move under a finger) */
const CLOCK = lg => `<script>(function z(more){var old="",$=function(q,n){return(n||document).querySelector(q)},all=function(n){return[].slice.call(n.querySelectorAll("body>svg"))};document.querySelectorAll("time[data-z]").forEach(function(t){var d=new Date(t.dateTime),b=$("b",t),s=$("small",t),w=t.dataset.z||"long",p={},o,h,q;if(isNaN(d))return;try{new Intl.DateTimeFormat("en-US",{weekday:w,month:w,day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"}).formatToParts(d).forEach(function(x){p[x.type]=x.value});h=p.month+"\u00a0"+p.day+", "+p.hour+(p.minute=="00"?"":":"+p.minute)+"\u00a0"+p.dayPeriod.toLowerCase()+"\u00a0"+p.timeZoneName.replace(/^([ECMP])[SD]T$/,"$1T");if(b){b.textContent=p.weekday;s.textContent=h}else t.textContent=p.weekday+", "+h}catch(e){}if(b&&Date.now()>+d){o=Date.now()-d>${LONG[lg]};b.textContent=o?"It is over":"On right now";s.textContent=o?"See how it went":"Watch it";if(h=$("#h-next"))h.textContent=h.textContent.replace("Next",o?"Played":"Now");if(o){old=t.dateTime;if(q=$("[data-n]"))q.remove()}}});
if(old&&more)setTimeout(function(){fetch(location.href).then(function(r){return r.text()}).then(function(h){var n=new DOMParser().parseFromString(h,"text/html"),m=$("main.pg",n),t=$(".pg-nx time",n),me=$("main");if(!m||scrollY>innerHeight||me.contains(document.activeElement))return;if(t&&t.dateTime==old)return z(more-1);all(document).forEach(function(e){e.remove()});all(n).reverse().forEach(function(e){document.body.prepend(e)});me.replaceWith(m);z(0)}).catch(Object)},5000)})(2)</script>
`;
const FRAME = ({title, desc, url, pic, alt, ld, body, lg, robots, type}) => { const small = body.includes('"#pg-h"') ? SIGN[lg] : "", top = SHELL.top.replace('href="/players">', 'href="/players" aria-current="page">'), tab = SHELL.tab.replace('href="/scores">', 'href="/scores" aria-current="page">'); return `<!DOCTYPE html>
<html lang="en" data-theme="night">
<head>
<meta charset="utf-8">
<style>@view-transition{navigation:auto}</style>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE + url}">${robots ? `\n<meta name="robots" content="${robots}">` : ""}
<meta property="og:site_name" content="Exile">
<meta property="og:type" content="${type || "website"}">
<meta property="og:url" content="${SITE + url}">
<meta property="og:title" content="${esc(title.replace(/ \| Exile$/, ""))}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(pic)}">
<meta property="og:image:alt" content="${esc(alt)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${SHELL.head}
<link rel="stylesheet" href="/pages.css">
<script type="application/ld+json">${JSON.stringify({"@context":"https://schema.org", "@graph":ld}).replace(/</g, "\\u003c")}</script>
</head>
<body class="ar">
<a class="skip" href="#main">Skip to the page</a>
${pieces(body + small)}${small ? `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${small}</svg>` : ""}
${top}

<main id="main" class="ar-main pg">
${body}
${SHELL.foot.replace("Exile is a free game.", "Exile is a free game and not part of the " + LG[lg] + ".").replace("1-800-GAMBLER", '<span class="nb">1-800-GAMBLER</span>')}
</main>

${tab}
${body.includes("data-z") ? CLOCK(lg) : ""}</body>
</html>
`; };
const trail = steps => ({"@type":"BreadcrumbList", itemListElement:steps.map(([name, url], i) => ({"@type":"ListItem", position:i + 1, name, item:SITE + url}))}), crumbs = (steps, jump) => `<div class="pg-trail"><nav aria-label="You are here">${steps.map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join("")}</nav>${jump ? `<a class="pg-jmp" href="#h-last" aria-label="${jump} games, further down">${jump}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></a>` : ""}</div>`;
const orgOf = lg => ({"@type":"SportsOrganization", name:lg === "nba" ? "National Basketball Association" : "National Football League"}), go = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
/* the one way into the game */
const play = lg => `<section class="pg-go" aria-labelledby="h-go"><div class="pg-go__a" aria-hidden="true"><i></i><i></i><i></i></div><div><h2 id="h-go">Over or under?</h2><p>Pick 3 and get your group in. The worst score gets <em>exiled.</em></p><a class="btn is-go btn--loud" href="/knockout${lg === "nba" ? "?league=nba" : ""}">Pick my 3</a><small>Free. No money. No app.</small></div></section>`;

/* ---------- the next game: two helmets, when, and what the books say ---------- */
function nextGame(g, c, o, lg, more){
  const url = "/game?id=" + encodeURIComponent(g.id) + "&league=" + lg, foe = (g.home ? "vs " : "at ") + "the " + o.nick;
  return `<section class="pg-s pg-next" aria-labelledby="h-next"><h2 id="h-next">Next: ${esc(foe)}</h2>
<div class="pan pg-nx" style="--d1:${o.c1};--c1:${c.c1}"><a class="pg-nx__v" href="${url}"><span>${mark(c.k, lg)}<b>${esc(c.nick)}</b></span><span class="pg-nx__t">${time(g)}</span><span>${mark(o.k, lg, true)}<b>${esc(o.nick)}</b></span></a>${more}</div></section>`;
}

/* ---------- a player ---------- */
const HURT = {Out:"out", "Injured reserve":"on injured reserve", Questionable:"questionable", Doubtful:"doubtful", "Day to day":"day to day", Suspended:"suspended", "Practice squad":"on the practice squad"};
async function player(m){
  const lg = m.lg, now = Date.now(), [a, T] = await Promise.all([ask({a:"player", league:lg, id:m.id}).catch(quiet), teams(lg)]), d = a && a.p && String(a.p.id) === m.id && one(a.p.name) ? a : null;
  const x = m.more, p = d ? d.p : {id:m.id, name:m.name, t:m.t, num:m.num, pos:m.pos, age:x && x[0], ht:x && x[1] ? Math.floor(x[1] / 12) + "'" + x[1] % 12 + '"' : "", wt:x && x[2]}, name = one(p.name), t = String(p.t || ""), c = club(t, lg), K = kind(lg, p.pos || m.pos), jobs = job(p.pos || m.pos, lg), day = d && Date.parse(d.now) ? nyday(Date.parse(d.now)) : AT;
  const g = d && d.next && d.next.id && Date.parse(d.next.starts) && !(Date.parse(d.next.starts) < now - 6 * 36e5) && d.next.state !== "post" ? d.next : null, o = g ? club(String(g.opp || "").replace(/^@/, ""), lg) : null;
  /* the season */
  const S = new Map(d ? list(d.season).filter(s => s && ok(num(s.v))).map(s => [s.k, s]) : x ? [["GP", {k:"GP", v:x[3]}], ...SEASON[K].map((k, i) => [k, {k, v:x[4 + i]}])] : [[m.k1, {k:m.k1, v:m.v1}]]), gp = S.has("GP") ? num(S.get("GP").v) : 0;
  const nums = NUMS[K].filter(([k]) => S.has(k)).map(([k, w]) => ({k, w:k === "FG" && S.has("FGA") ? "field goals in " + n1(num(S.get("FGA").v)) + " tries" : w, v:num(S.get(k).v), rank:num(S.get(k).rank)})).sort((a, b) => (b.k === m.k1) - (a.k === m.k1)).slice(0, 5);      /* a man known for his sacks, or his rebounds, starts with those */
  /* his last ten, newest first */
  const rows = d ? list(d.last).filter(r => r && r.s && r.id && r.opp && /^\d{4}-\d\d-\d\d$/.test(r.day)).slice(0, 10) : [], many = k => rows.map(r => val(r, k)).filter(ok), n = rows.length, keys = MAIN[K].filter(k => many(k).length === n && n), k0 = [K === "nba" || K === "RB" ? m.k1 : "", ...keys].find(k => ST[k] && many(k).length === n && sum(many(k)) > 0), v = k0 ? many(k0) : [], s0 = ST[k0], avg = v.length ? mean(v) : 0;
  const lines = d ? list(d.lines).filter(l => l && ST[l.k] && ok(num(l.line)) && !(Date.parse(l.starts) < now)) : [], L = lines.find(l => l.k === k0) || null, over = L ? v.filter(z => z > num(L.line)).length : 0;
  const foe = r => club(String(r.opp || "").replace(/^@/, ""), lg), at = r => String(r.opp || "")[0] === "@", won = rows.filter(r => /^W/.test(r.res || "")).length, his = c.nick ? "the " + c.nick : "his team";

  /* what a friend would say about these ten games */
  const say = []; if (n > 2 && s0){
    if (L) say.push(over === n ? `He went over ${n1(num(L.line))} ${s0.n} in every one of his last ${n}.` : over === 0 ? `He has not gone over ${n1(num(L.line))} ${s0.n} in any of his last ${n}.` : `He went over ${n1(num(L.line))} ${s0.n} in ${over} of his last ${n}.`); else say.push(`He is at ${n1(avg)} ${s0.n} a game over his last ${n}.`);
    const a = mean(v.slice(0, 3)), b = mean(v.slice(3)); if (n > 6 && b > 0 && a >= b * 1.3 && a - b >= 1.5) say.push(`He is hot: ${n1(a)} a game over the last three, ${n1(b)} before that.`); else if (n > 6 && b > 0 && a <= b * .7 && b - a >= 1.5) say.push(`Quiet lately: ${n1(a)} a game over the last three, ${n1(b)} before that.`);
    const top = Math.max(...v), i = v.indexOf(top), f = foe(rows[i]); if (top > 0 && f.nick) say.push(`The big one was ${n1(top)} ${at(rows[i]) ? "at" : "against"} the ${f.nick} on ${long(rows[i].day)}.`); if (won && c.nick) say.push(`${cap(his)} won ${won === n ? "all" : won} of those ${n}.`);
  }
  /* the ladder: for each number up to four steps, from the one he always gets to up to the one he got to once */
  const rungs = k => { const z = many(k), hit = q => z.filter(y => y >= q).length; let s = ST[k].steps.map(q => [q, hit(q)]).filter(q => q[1]); s = s.filter((q, i) => !s[i + 1] || s[i + 1][1] !== q[1]); if (s.length > 2 && s[0][1] === z.length && s[0][0] < mean(z) / 3) s.shift(); if (s.length > 4){ const keep = [0, Math.round((s.length - 1) / 3), Math.round((s.length - 1) * 2 / 3), s.length - 1]; s = s.filter((_, i) => keep.includes(i)); } return s; };
  const ladders = [...new Set([k0, ...keys])].filter(k => k && (k === k0 || mean(many(k)) >= ({nba:k === "3PM" ? 1 : 2.5, QB:k === "RUSH YDS" ? 15 : 0, RB:k === "REC" ? 1.5 : 0}[K] || 0))).map(k => [k, rungs(k)]).filter(q => q[1].length > 1 || /^(TD|SACK)$/.test(q[0]) && q[1].length).slice(0, 3);
  /* what people ask */
  const QA = [], main = nums.find(q => /^(PASS YDS|RUSH YDS|REC YDS|REC|TKL|SACK|INT|FG|PUNTS|PTS|REB|AST|BLK)$/.test(q.k)); if (main){
    const r = main.rank > 0 && main.rank < 51 ? (main.rank === 1 ? ", the most" : ", " + nth(main.rank)) + " in the " + LG[lg] : "", w = K === "K" ? "field goals" : main.w.replace(" a game", "");
    if (K === "nba"){ const rest = nums.filter(q => q !== main && /^(PTS|REB|AST)$/.test(q.k)).slice(0, 2).map(q => n1(q.v) + " " + q.w.replace(" a game", "")); QA.push([`How many ${w} does ${name} average?`, `${n1(main.v)} ${w} a game this season${r}.${rest.length ? " With " + and(rest) + (gp ? ", over " + plural(gp, "game") : "") + "." : ""}`]); }
    else QA.push([`How many ${w} does ${name} have this season?`, `${n1(main.v)}${gp ? " in " + plural(gp, "game") : ""}${r}.${gp && main.v / gp >= 1 && K !== "K" ? " That is " + n1(main.v / gp) + " a game." : ""}`]);
  }
  const step = ladders.length ? ladders[0][1].slice().sort((a, b) => Math.abs(a[1] - n * .5) - Math.abs(b[1] - n * .5))[0] : null; if (step && n > 2) QA.push([`How often does ${name} ${ST[ladders[0][0]].ask(step[0])}?`, `He got to ${step[0]} or more in ${step[1] === n ? "every one" : step[1]} of his last ${n}. The best one was ${n1(Math.max(...many(ladders[0][0])))}, the worst ${n1(Math.min(...many(ladders[0][0])))}.`]);
  if (g && o.nick && c.nick) QA.push([`Who do the ${c.nick} play next?`, `The ${o.nick}, ${g.home ? "at home" : "on the road"}. That is ${when(g).all.replace(/ ET$/, " in New York")}.`, 1]);
  const hurt = d && HURT[p.status], H = rows.map((r, i) => [at(r), v[i]]), inn = H.filter(q => !q[0]).map(q => q[1]), out = H.filter(q => q[0]).map(q => q[1]); if (!hurt && /^(QB|RB|WR|nba)$/.test(K) && s0 && inn.length > 2 && out.length > 2) QA.push([`Is ${name} better at home?`, `${mean(inn) > mean(out) * 1.08 ? "Lately, yes." : mean(out) > mean(inn) * 1.08 ? "Lately it is the other way around." : "Lately it makes no difference."} In these ${n} he is at ${n1(mean(inn))} ${s0.n} a game at home and ${n1(mean(out))} on the road.`]); if (hurt) QA.push([`Is ${name} playing?`, `He is listed as ${hurt}. That was on ${long(day)}, and it can change right up to the start.`]); if (QA.length < 3 && p.age && p.born) QA.push([`How old is ${name}?`, `${p.age}. He was born on ${date(String(p.born).slice(0, 10), {month:"long", day:"numeric", year:"numeric"})}.`]);

  /* and now all of it on one page */
  const url = path(m), app = "/player?id=" + m.id + "&league=" + lg, men = alike(m), rival = men[0], twin = same(m), cut = name.indexOf(" "), first = one(p.first) || name.slice(0, cut), last = one(p.last) || name.slice(cut + 1), fits = first + " " + last === name;
  const fact = (b, w) => b ? `<li><b>${esc(b)}</b>${w}</li>` : "", exp = num(p.exp), dr = p.draft;
  const story = [p.born ? "Born " + date(String(p.born).slice(0, 10), {month:"long", day:"numeric", year:"numeric"}) + (p.from ? " in " + one(p.from) : "") : "", p.college ? "College: " + one(p.college) : "", dr && dr.pick && dr.round && dr.year ? "Pick " + dr.pick + " in round " + dr.round + ", " + dr.year : d && !dr && exp > 0 ? "Undrafted" : ""].filter(Boolean);
  const tile = q => `<li${q.rank > 0 && q.rank < 11 ? ` class="${q.rank === 1 ? "is-first" : "is-top"}"` : ""}><b>${n1(q.v)}</b><span>${esc(q.w)}</span>${q.rank > 0 && q.rank < 51 ? `<em>${q.rank === 1 ? "Best" : nth(q.rank)} in the ${LG[lg]}</em>` : ""}</li>`;
  const cols = COLS[K].filter(q => rows.some(r => String(typeof q[2] === "string" ? (ok(val(r, q[2])) ? 1 : "") : q[2](r.s) || ""))), edge = cols.filter(q => !q[3]).pop(), cls = (q, more) => { const c = [q[3] && "w", q === edge && "z", more].filter(Boolean).join(" "); return c ? ` class="${c}"` : ""; }, cell = (r, q) => { const z = typeof q[2] === "string" ? val(r, q[2]) : q[2](r.s); return typeof q[2] === "string" ? (ok(z) ? n1(z) : "0") : esc(z || "0/0"); };
  const max = Math.max(1, ...v, L ? num(L.line) : 0), bar = L ? num(L.line) : avg;
  const table = n ? `<div class="pan pg-tab"><table><caption class="sr">The last ${n} games of ${esc(name)}, newest first</caption><thead><tr><th scope="col">Date</th><th scope="col">Game</th><th scope="col">Result</th>${cols.map(q => `<th scope="col"${cls(q)}><abbr title="${q[1]}">${q[0]}</abbr></th>`).join("")}</tr></thead><tbody>
${rows.map(r => { const f = foe(r), res = /^([WLT])\s*(\d+)-(\d+)/.exec(r.res || ""); return `<tr><th scope="row">${short(r.day)}</th><td class="o"><a href="/game?id=${encodeURIComponent(r.id)}&amp;league=${lg}">${f.k ? sign(f, lg) : ""}<span>${at(r) ? "at" : "vs"} ${esc(f.k || one(r.opp).replace("@", ""))}</span></a></td><td class="r${res && res[1] === "W" ? " is-w" : ""}">${res ? res[1] + " " + res[2] + "-" + res[3] : ""}</td>${cols.map(q => `<td${cls(q, q[2] === k0 ? "k" + (L && val(r, k0) > num(L.line) ? " is-hit" : "") : "")}>${cell(r, q)}</td>`).join("")}</tr>`; }).join("\n")}
</tbody><tfoot><tr><th scope="row" colspan="3">Average of these ${n}</th>${cols.map(q => { const z = typeof q[2] === "string" ? many(q[2]) : []; return `<td${cls(q)}>${z.length ? n1(mean(z)) : ""}</td>`; }).join("")}</tr></tfoot></table></div>` : "";
  const bars = n > 2 && s0 ? `<div class="pg-bars${n < 6 ? " is-few" : ""}" aria-hidden="true" style="--at:${(bar / max).toFixed(3)}">${rows.map((r, i) => `<span${L && v[i] > num(L.line) ? ' class="is-hit"' : ""} style="--v:${Math.max(.02, v[i] / max).toFixed(3)}"><b>${n1(v[i])}</b><i></i><small>${esc(foe(r).k || "")}</small></span>`).reverse().join("")}<em><span><b>${n1(bar)}</b>${L ? "line" : "avg"}</span></em></div>` : "";
  const books = lines.slice(0, 3).map(l => { const z = many(l.k), h = z.filter(y => y > num(l.line)).length; return `<li><b>${n1(num(l.line))}</b><span>${ST[l.k].n}<small>${esc(one(l.book) || "The books")}, ${short(day)}</small></span>${z.length > 2 ? `<em${h * 2 > z.length ? ' class="is-hit"' : ""}>Over in ${h} of ${z.length}</em>` : ""}</li>`; }).join("");
  const tr = o && T.find(q => q.t === o.k), N = T.length, tough = tr && rec(tr) ? `<p class="pg-nx__p">The ${esc(o.nick)} are ${rec(tr)}${tr.defRank > 0 && N ? `, with ${tr.defRank === 1 ? "the best defense" : tr.defRank * 2 <= N ? "the " + nth(tr.defRank) + " best defense" : tr.defRank === N ? "the worst defense" : "the " + nth(N - tr.defRank + 1) + " worst defense"} in the ${LG[lg]}` : ""}.</p>` : "";
  const body = `<section class="pg-top pg-top--${lg}" style="${dye(c)}"><div class="pg-bg" aria-hidden="true"></div>${crumbs([[LG[lg] + " players", "/" + lg + "/players"], ...(c.url ? [[c.nick, c.url]] : [])], n > 1 ? "Last " + n : "")}
<div class="pg-in"><div class="pg-shirt">${jersey(t, one(p.num), lg)}</div><div class="pg-id">
<h1>${fits ? `<span class="pg-first">${esc(first)}</span> <span class="pg-last big" style="--em:${em(last)}">${esc(last)}</span>` : `<span class="pg-last big" style="--em:${em(name)}">${esc(name)}</span>`}</h1>
<p class="pg-who">${cap(jobs)}${c.url ? ` for the <a href="${c.url}">${esc(c.full)}</a>` : d && !t ? ", free agent" : ""}</p>${hurt ? `<p class="pg-hurt">${esc(cap(hurt.replace("on ", "")))}</p>` : ""}
</div>
${nums.length ? `<div class="pg-sea"><h2>This season${gp ? `<small>${plural(gp, "game")}</small>` : ""}</h2><ul class="pg-nums">${nums.map(tile).join("")}</ul></div>` : ""}
<ul class="pg-facts">${fact(p.num ? "#" + one(p.num) : "", "number")}${fact(p.age, "years old")}${fact(p.ht, "tall")}${fact(p.wt, "pounds")}${fact(exp === 1 ? "Rookie" : exp > 1 ? nth(exp) : "", exp === 1 ? "first year" : "season")}</ul>
</div></section>
<div class="pg-cols"><div>
${n ? `<section class="pg-s" aria-labelledby="h-last"><h2 id="h-last">${n > 1 ? "Last " + n + " games" : "His only game"}</h2>${say.length ? `<p class="pg-say">${say.map((s, i) => i ? esc(s) : `<b>${esc(s)}</b>`).join(" ")}</p>` : ""}${bars}${table}</section>` : `<section class="pg-s" aria-labelledby="h-last"><h2 id="h-last">Last 10 games</h2><p class="pg-say">${d ? "No games with numbers yet this season." : "His games are not here this minute. Come back in a few, or look at his card in the game."}</p><a class="btn" href="${app}">Open his card</a></section>`}
${ladders.length ? `<section class="pg-s" aria-labelledby="h-often"><h2 id="h-often">How often does he get there?</h2><div class="pg-lads">${ladders.map(([k, s]) => `<div class="pan pg-lad"><h3>${cap(ST[k].n)}</h3><ol>${s.map(([q, h]) => `<li style="--n:${h};--of:${n}"><b>${q}+</b><i aria-hidden="true"></i><span>${h} of ${n}</span></li>`).join("")}</ol></div>`).join("")}</div></section>` : ""}
</div><div>
${g && o.k && c.k ? nextGame(g, c, o, lg, `${tough}${books ? `<ul class="pg-books" aria-label="What the sportsbooks say">${books}</ul>` : ""}`) : ""}
${play(lg)}
${QA.length ? `<section class="pg-s" aria-labelledby="h-ask"><h2 id="h-ask">People ask</h2><div class="pan pg-qa">${QA.slice(0, 4).map(([q, a, n]) => `<div${n ? " data-n" : ""}><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join("")}</div></section>` : ""}
${story.length ? `<ul class="pg-story">${story.map(s => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
</div></div>
${men.length > 2 ? `<section class="pg-s" aria-labelledby="h-men"><h2 id="h-men">Men like him</h2><div class="pg-men">${men.map(q => { const h = club(q.t, lg), i = q.name.indexOf(" "); return `<a href="${path(q)}" style="${dye(h)}">${mini(h, q.num, lg)}<span><small>${esc(q.name.slice(0, i))}</small><b class="big" style="--em:${em(q.name.slice(i + 1))}">${esc(q.name.slice(i + 1))}</b></span><em><b>${n1(q.v1)}</b> ${esc((ST[q.k1] || {s:{FG:"field goals", INT:"interceptions"}[q.k1] || ""}).s)}${lg === "nba" ? " a game" : ""}</em></a>`; }).join("")}</div></section>` : ""}
${rival && t ? `<div class="pg-more"><a class="pg-vs" href="/versus?a=${m.id}&amp;b=${rival.id}&amp;league=${lg}" style="--c1:${c.c1};--d1:${club(rival.t, lg).c1}">${mini(c, one(p.num), lg)}<span><b>Who you got?</b><small>${whole(last)} or ${whole(rival.name.slice(rival.name.indexOf(" ") + 1))}. One tap.</small></span>${mini(club(rival.t, lg), rival.num, lg)}</a>
<ul class="pg-links"><li><a href="${app}"><span><b>His full card</b><small>Move the number, see every year</small></span>${go}</a></li>${c.url ? `<li><a href="${c.url}"><span><b>The ${esc(c.nick)}</b><small>Record, next game, everybody on it</small></span>${go}</a></li>` : ""}<li><a href="/mystery?league=${lg}"><span><b>Game of the day</b><small>One hidden player, 8 tries</small></span>${go}</a></li>${twin.map(q => `<li><a href="${path(q)}"><span><b>The other ${esc(q.name)}</b><small>${esc(cap(job(q.pos, lg)))}${club(q.t, lg).nick ? ", " + esc(club(q.t, lg).nick) : ""}</small></span>${go}</a></li>`).join("")}</ul></div>` : ""}
<p class="pg-as">Numbers from ${date(day, {month:"long", day:"numeric", year:"numeric"})}. They change after every game.</p>`;
  const best = n > 2 && s0 ? n1(avg) + " " + s0.n + " a game in his last " + n : nums.length ? n1(nums[0].v) + " " + nums[0].w + (K === "nba" ? "" : " this season") : "", role = (c.nick ? c.nick + " " : "") + jobs, long_ = name + ": last 10 games, stats and next game | Exile";
  const desc = `${name}, ${role}: ${best}. Every game in a table, how often he gets to each number${g && o.nick ? " and who is next" : ""}.`;
  const feet = /^(\d)'\s?(\d+)/.exec(p.ht || ""), size = (value, unitCode) => ({"@type":"QuantitativeValue", value, unitCode}), him = {"@type":"Person", "@id":SITE + url + "#him", name, url:SITE + url, jobTitle:LG[lg] + " " + jobs, ...(feet ? {height:size(feet[1] * 12 + Number(feet[2]), "INH")} : {}), ...(num(p.wt) > 0 ? {weight:size(num(p.wt), "LBR")} : {}), ...(p.born ? {birthDate:String(p.born).slice(0, 10)} : {}), ...(c.url ? {memberOf:{"@type":"SportsTeam", name:c.full, sport:SPORT[lg], url:SITE + c.url}} : {})};
  return {html:FRAME({title:long_.length < 62 ? long_ : name + ": last 10 games and stats | Exile", desc, url, lg, type:"profile", pic:SITE + "/api/card?pic=player-" + lg + "-" + m.id + ".jpg", alt:"The jersey of " + name + (c.nick ? ", " + c.nick : "") + ", with his numbers.", ld:[trail([["Exile", "/"], [LG[lg] + " players", "/" + lg + "/players"], ...(c.url ? [[c.full, c.url]] : []), [name, url]]), him], body, robots:d && n < 3 ? "noindex, follow" : ""}), keep:d ? good(g, lg, now) : 300};
}

/* ---------- a club ---------- */
async function team(t, lg){
  const now = Date.now(), c = club(t, lg), F = c.row; let d = null; const [a, T] = await Promise.all([ask({a:"team", league:lg, t}).catch(quiet), teams(lg)]); if (a && a.team && a.team.t === t) d = a;
  const S = {w:F[5], l:F[6], d:F[7], conf:F[3], div:F[4], ...full(T.find(q => q.t === t)), ...full(d && d.team)}, day = d && Date.parse(d.now) ? nyday(Date.parse(d.now)) : AT, url = c.url, gp = num(S.w) + num(S.l) + (num(S.d) || 0), record = rec(S), rows = T.filter(q => q.div === S.div).sort((x, y) => (x.rank || 99) - (y.rank || 99)), place = gp && rows.length > 1 ? rows.findIndex(q => q.t === t) + 1 : 0;
  const games = d ? list(d.games).filter(g => g && g.id && Date.parse(g.starts) && club(g.opp, lg).k).map(g => ({...g, day:nyday(Date.parse(g.starts))})) : [], done = games.filter(g => g.state === "post" && ok(num(g.us)) && ok(num(g.them))).sort((x, y) => Date.parse(y.starts) - Date.parse(x.starts)), ahead = games.filter(g => (g.state === "pre" || g.state === "in") && Date.parse(g.starts) > now - 6 * 36e5).sort((x, y) => Date.parse(x.starts) - Date.parse(y.starts)), g = ahead[0] || null, o = g ? club(g.opp, lg) : null, ten = done.slice(0, 10), won = ten.filter(q => num(q.us) > num(q.them)).length;
  const men = d ? list(d.roster).map(r => ({...(IDS[lg].get(String(r.id)) || {}), num:one(r.num), pos:r.pos, name:one(r.name), status:r.status})).filter(r => r.id) : [...IDS[lg].values()].filter(m => m.t === t), lead = d ? list(d.leaders).filter(l => l && ok(num(l.v)) && num(l.v) > 0) : [], SAY = {"PASS YDS":"passing yards", "PASS TD":"touchdown passes", "RUSH YDS":"rushing yards", "RUSH TD":"rushing touchdowns", "REC YDS":"receiving yards", REC:"catches", "REC TD":"touchdown catches", SACK:"sacks", INT:"interceptions", TKL:"tackles", FG:"field goals", PTS:"points a game", REB:"rebounds a game", AST:"assists a game", "3PM":"threes a game", STL:"steals a game", BLK:"blocks a game"};
  const streak = /^([WL])(\d+)$/.exec(S.streak || ""), per = v => lg === "nba" ? num(v) : num(v) / gp, tiles = [[record, "record"], place ? [nth(place), "in the " + one(S.div)] : null, streak ? [streak[2], (streak[1] === "W" ? "win" : "loss") + (streak[2] === "1" ? "" : streak[1] === "W" ? "s" : "es") + " in a row"] : null, ok(num(S.pf)) && gp ? [n1(per(S.pf)), "points a game", num(S.offRank)] : null, ok(num(S.pa)) && gp ? [n1(per(S.pa)), "points allowed", num(S.defRank)] : null].filter(Boolean);
  const say = []; if (ten.length > 2){ say.push(`The ${c.nick} won ${won === ten.length ? "all" : won || "none"} of their last ${ten.length}.`); const gap = q => num(q.us) - num(q.them), b = ten.slice().sort((x, y) => gap(y) - gap(x)), top = b[0], low = b[b.length - 1]; if (gap(top) > 0) say.push(`The best one was ${top.us} to ${top.them} ${top.home ? "against" : "at"} the ${club(top.opp, lg).nick}.`); if (gap(low) < 0) say.push(`The one that hurt was ${low.us} to ${low.them} ${low.home ? "against" : "at"} the ${club(low.opp, lg).nick}.`); }
  const QA = []; QA.push([`What is the ${c.nick} record?`, `${record}${place ? ", " + nth(place) + " in the " + one(S.div) : ""}.${S.home && S.away ? ` At home they are ${String(S.home).replace(/-/g, " and ")}, on the road ${String(S.away).replace(/-/g, " and ")}.` : ""}`]); if (g && o.nick) QA.push([`Who do the ${c.nick} play next?`, `The ${o.nick}, ${g.home ? "at home" : "on the road"}. That is ${when(g).all.replace(/ ET$/, " in New York")}.${ahead[1] ? ` After that the ${club(ahead[1].opp, lg).nick} on ${NY({month:"long", day:"numeric"}).format(Date.parse(ahead[1].starts))}.` : ""}`, 1]); if (lead[0]) QA.push([`Who leads the ${c.nick} in ${lg === "nba" ? "points" : "passing yards"}?`, `${one(lead[0].name)}, with ${n1(num(lead[0].v))} ${SAY[lead[0].k] || ""} in ${plural(num(lead[0].gp) || 0, "game")}.`]);
  const groups = lg === "nba" ? [["Guards", ["G"]], ["Forwards", ["F"]], ["Centers", ["C"]]] : [["Quarterbacks", ["QB"]], ["Running backs", ["RB", "FB"]], ["Receivers", ["WR"]], ["Tight ends", ["TE"]], ["Defensive line", ["DE", "DT"]], ["Linebackers", ["LB"]], ["Secondary", ["CB", "S", "DB"]], ["Kickers and punters", ["K", "P"]]];
  const best = new Map(); for (const l of lead) if (IDS[lg].has(String(l.id)) && SAY[l.k]) best.set(String(l.id), [...(best.get(String(l.id)) || []), l]); const tops = [...best].slice(0, 6), near = ahead.slice(1, 4);
  const body = `<section class="pg-top pg-top--${lg} pg-top--club" style="${dye(c)}"><div class="pg-bg" aria-hidden="true"></div>${crumbs([[LG[lg] + " teams", "/" + lg + "/players"]])}
<div class="pg-in"><div class="pg-shirt pg-shirt--mark">${mark(t, lg)}</div><div class="pg-id"><h1><span class="pg-first">${esc(c.city)}</span> <span class="pg-last big" style="--em:${em(c.nick)}">${esc(c.nick)}</span></h1><p class="pg-who">${String(S.div || "").startsWith(S.conf) ? esc(one(S.div)) : esc(one(S.div)) + " division, " + esc(one(S.conf))}</p></div>
<div class="pg-sea"><h2>This season<small>${plural(gp, "game")}</small></h2><ul class="pg-nums">${tiles.map(([b, w, r]) => `<li${r > 0 && r < 11 ? ` class="${r === 1 ? "is-first" : "is-top"}"` : ""}><b>${esc(b)}</b><span>${esc(w)}</span>${r > 0 ? `<em>${r === 1 ? "Best" : nth(r)} in the ${LG[lg]}</em>` : ""}</li>`).join("")}</ul></div></div></section>
<div class="pg-cols"><div>
${ten.length ? `<section class="pg-s" aria-labelledby="h-last"><h2 id="h-last">Last ${ten.length > 1 ? ten.length + " games" : "game"}</h2>${say.length ? `<p class="pg-say">${say.map((s, i) => i ? esc(s) : `<b>${esc(s)}</b>`).join(" ")}</p>` : ""}<div class="pan pg-tab"><table><caption class="sr">The last ${ten.length} games of the ${esc(c.full)}, newest first</caption><thead><tr><th scope="col">Date</th><th scope="col">Game</th><th scope="col">Result</th><th scope="col"><abbr title="Points for the ${esc(c.nick)}">Us</abbr></th><th scope="col"><abbr title="Points for the other team">Them</abbr></th></tr></thead><tbody>
${ten.map(q => { const f = club(q.opp, lg), w = num(q.us) > num(q.them); return `<tr><th scope="row">${short(q.day)}</th><td class="o"><a href="/game?id=${encodeURIComponent(q.id)}&amp;league=${lg}">${f.k ? sign(f, lg) : ""}<span>${q.home ? "vs" : "at"} ${esc(f.nick || one(q.opp))}</span></a></td><td class="r${w ? " is-w" : ""}">${w ? "Won" : num(q.us) === num(q.them) ? "Tied" : "Lost"}</td><td class="k">${n1(num(q.us))}</td><td>${n1(num(q.them))}</td></tr>`; }).join("\n")}
</tbody></table></div></section>` : ""}
${tops.length ? `<section class="pg-s" aria-labelledby="h-lead"><h2 id="h-lead">Who does the work</h2><div class="pg-men">${tops.map(([id, ls]) => { const q = IDS[lg].get(id), i = q.name.indexOf(" "); return `<a href="${path(q)}" style="${dye(c)}">${mini(c, one(ls[0].num), lg)}<span><small>${esc(q.name.slice(0, i))}</small><b class="big" style="--em:${em(q.name.slice(i + 1))}">${esc(q.name.slice(i + 1))}</b></span>${ls.slice(0, 2).map(l => `<em><b>${n1(num(l.v))}</b> ${esc(SAY[l.k])}</em>`).join("")}</a>`; }).join("")}</div></section>` : ""}
</div><div>
${g && o.k ? nextGame(g, c, o, lg, near.length ? `<ul class="pg-then" aria-label="After that">${near.map(q => { const f = club(q.opp, lg); return `<li><a href="/game?id=${encodeURIComponent(q.id)}&amp;league=${lg}">${sign(f, lg)}<b>${q.home ? "vs" : "at"} ${esc(f.nick)}</b><small>${q.tbd ? esc(when(q).day) : `<time datetime="${esc(q.starts)}" data-z="short">${esc(when(q).all)}</time>`}</small></a></li>`; }).join("")}</ul>` : "") : ""}
${play(lg)}
<section class="pg-s" aria-labelledby="h-ask"><h2 id="h-ask">People ask</h2><div class="pan pg-qa">${QA.map(([q, a, n]) => `<div${n ? " data-n" : ""}><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join("")}</div></section>
</div></div>
${men.length ? `<section class="pg-s" aria-labelledby="h-all"><h2 id="h-all">Everybody with numbers</h2><div class="pg-all">${groups.map(([w, ps]) => { const l = men.filter(q => ps.includes(q.pos)); return l.length ? `<div><h3>${w}</h3><ul>${l.map(q => `<li><a href="${path(q)}"><i>${esc(q.num || "")}</i>${esc(q.name)}</a></li>`).join("")}</ul></div>` : ""; }).join("")}</div></section>` : ""}
<ul class="pg-links pg-links--row"><li><a href="/team?t=${t}&amp;league=${lg}"><span><b>The full club page</b><small>Lineup, schedule, the mood of the fans</small></span>${go}</a></li><li><a href="/wrapped?t=${t}${lg === "nba" ? "&amp;league=nba" : ""}"><span><b>The ${esc(c.nick)}, wrapped</b><small>The season in ten cards. Some hurt</small></span>${go}</a></li><li><a href="/${lg}/players"><span><b>Every ${LG[lg]} team</b><small>And everybody on it</small></span>${go}</a></li></ul>
<p class="pg-as">Numbers from ${date(day, {month:"long", day:"numeric", year:"numeric"})}. They change after every game.</p>`;
  const title = c.full + ": record, next game, players | Exile", desc = `The ${c.full} are ${record}${place ? ", " + nth(place) + " in the " + one(S.div) : ""}. ${g && o.nick ? "Next up: the " + o.nick + ". " : ""}Last ten results, who leads the team, and every player with his numbers.`;
  const it = {"@type":"SportsTeam", "@id":SITE + url + "#club", name:c.full, sport:SPORT[lg], url:SITE + url, memberOf:orgOf(lg), ...(tops.length ? {athlete:tops.map(([id]) => IDS[lg].get(id)).map(q => ({"@type":"Person", name:q.name, url:SITE + path(q)}))} : {})};
  return {html:FRAME({title:title.length < 62 ? title : c.full + ": record and players | Exile", desc, url, lg, pic:SITE + "/api/card?pic=team-" + lg + "-" + t + ".jpg", alt:"The " + (lg === "nba" ? "ball" : "helmet") + " of the " + c.full + ", with their record.", ld:[trail([["Exile", "/"], [LG[lg] + " players", "/" + lg + "/players"], [c.full, url]]), it], body}), keep:d ? good(g, lg, now) : 300};
}

/* ---------- everybody, by club ---------- */
function everybody(lg){
  const url = "/" + lg + "/players", other = lg === "nba" ? "nfl" : "nba", clubs = Object.keys(CLUBS[lg]).map(t => club(t, lg)).sort((a, b) => (a.full < b.full ? -1 : 1)), all = [...BY[lg].values()], none = all.filter(m => !m.t || !CLUBS[lg][m.t]), li = m => `<li><a href=${m.slug}>${esc(m.name)}</a>`;      /* short address (this page stands at /nfl/players, next to them), no quotes, no end tags, all allowed: a thousand names add up */
  const body = `<section class="pg-head"><h1>${LG[lg]} players</h1><p class="sub">${n1(all.length)} men with real numbers this season, by team. Tap one: his last ten games, how often he gets there, who is next.</p><nav class="seg" aria-label="League"><a href="/nfl/players"${lg === "nfl" ? ' aria-current="page"' : ""}>NFL</a><a href="/nba/players"${lg === "nba" ? ' aria-current="page"' : ""}>NBA</a></nav></section>
<h2 class="sr">Jump to a team</h2><ul class="pg-jump">${clubs.map(c => `<li><a href="#${c.k.toLowerCase()}">${sign(c, lg)}<span>${esc(c.k)}</span></a></li>`).join("")}</ul>
<div class="pg-every">${clubs.map(c => `<section id="${c.k.toLowerCase()}" style="--c1:${c.c1};--g:${c.g}"><h2><a href="${c.url}">${sign(c, lg)}<span><small>${esc(c.city)}</small>${esc(c.nick)}</span></a></h2><ul>${all.filter(m => m.t === c.k).map(li).join("")}</ul></section>`).join("\n")}${none.length ? `<section><h2>No team right now</h2><ul>${none.map(li).join("")}</ul></section>` : ""}</div>
${play(lg)}`;
  return {html:FRAME({title:`${LG[lg]} players by team: stats and last 10 games | Exile`, desc:`${n1(all.length)} ${LG[lg]} players with real numbers this season, by team. Tap a name for his last ten games, his season and who he plays next. Free, no login.`, url, lg, pic:SITE + "/og/players.jpg?v=3", alt:"Jerseys of NFL and NBA players stand in rows.", ld:[trail([["Exile", "/"], [LG[lg] + " players", url]])], body}), keep:DAY};
}

/* ---------- the list for search engines. A page changes when the club has played, so its date is the day of its last final (or the day these pages were made, when that is later). Nobody knows that day? Then no date: a wrong one costs more than none ---------- */
async function sitemap(){
  const last = {nfl:{}, nba:{}}, note = (lg, d) => { for (const g of list(d.games)) if (g.state === "post" && Date.parse(g.starts)){ const day = nyday(Date.parse(g.starts)); for (const s of [g.away, g.home]) if (s && s.t && !(last[lg][s.t] > day)) last[lg][s.t] = day; } return d; };
  const weeks = async () => { let q = {}; for (let i = 0; i < 3; i++){ const d = note("nfl", await ask({a:"scores", league:"nfl", ...q}, 4000)); if (!d.prev) break; q = {week:String(d.prev)}; } return true; }, day = back => ask({a:"scores", league:"nba", day:nyday(Date.now() - back * 864e5)}, 6000).then(d => note("nba", d)), no = () => false;
  const got = await Promise.all([weeks().catch(no), ...[0, 1, 2, 3, 4].map(i => day(i).catch(no))]), when = (lg, t) => { const d = last[lg][t]; return d ? (d > MADE ? d : MADE) : ""; }, line = (u, d) => `<url><loc>${SITE + u}</loc>${d ? `<lastmod>${d}</lastmod>` : ""}</url>`;
  const rows = ["nfl", "nba"].flatMap(lg => [line("/" + lg + "/players", AT > MADE ? AT : MADE), ...Object.keys(CLUBS[lg]).map(t => line("/" + lg + "/teams/" + CLUBS[lg][t][0], when(lg, t))), ...[...BY[lg].values()].map(m => line(path(m), when(lg, m.t)))]);
  return {html:`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>\n`, keep:got.every(Boolean) ? DAY : 300, type:XML};
}

/* ---------- which page? The address as Vercel hands it over (?lg=&who=, ?lg=&club=, ?map=1), or as the reader typed it ---------- */
export function wanted(u){
  const q = u.searchParams, p = /^\/(nfl|nba)(?:\/(teams)\/([^/]+)|\/([^/]+))?$/.exec(u.pathname), lg = p ? p[1] : q.get("lg"), low = s => { try { return decodeURIComponent(String(s || "")).toLowerCase().slice(0, 80); } catch (_) { return ""; } };
  if (u.pathname === "/sitemap-players.xml" || q.get("map") === "1") return {f:sitemap}; if (lg !== "nfl" && lg !== "nba") return null; const who = p ? p[4] : q.get("who"), of = p ? p[3] : q.get("club");
  if (of){ const t = CLUB[lg].get(low(of)); return t ? {f:() => team(t, lg), to:low(of) !== of ? "/" + lg + "/teams/" + low(of) : ""} : null; }
  if (!who || low(who) === "teams") return {to:"/" + lg + "/players"}; if (low(who) === "players") return {f:() => everybody(lg), to:who !== "players" ? "/" + lg + "/players" : ""};
  const m = BY[lg].get(low(who)); return m ? {f:() => player(m), to:low(who) !== who ? path(m) : ""} : null;
}
export default { async fetch(request){ return safe(await answer(request), FULL); } };
async function answer(request){
    const head = request.method === "HEAD", HTML = "text/html; charset=utf-8"; if (request.method !== "GET" && !head) return new Response("Use GET.", {status:405, headers:{"Cache-Control":"no-store"}});
    const w = wanted(new URL(request.url)), edge = (s, more) => ({"Cache-Control":"public, max-age=0, must-revalidate", "Vercel-CDN-Cache-Control":"max-age=" + s + (more ? ", stale-while-revalidate=" + WEEK + ", stale-if-error=" + WEEK : "")});
    if (!w) return new Response(head ? null : SHELL.lost, {status:404, headers:{"Content-Type":HTML, ...edge(3600)}}); if (w.to) return new Response(null, {status:308, headers:{Location:w.to, ...edge(DAY)}});
    if (head) return new Response(null, {headers:{"Content-Type":w.f === sitemap ? XML : HTML, "Cache-Control":"public, max-age=0, must-revalidate"}});
    try { const r = await w.f(); return new Response(r.html, {headers:{"Content-Type":r.type || HTML, ...edge(r.keep, r.keep > 300)}}); }
    catch (e) { console.error("page " + request.url + ": " + (e && e.stack || e)); return new Response(SHELL.lost, {status:500, headers:{"Content-Type":HTML, "Cache-Control":"no-store"}}); }
}
export const _ = {player, team, everybody, sitemap, alike, BY, IDS, path};
