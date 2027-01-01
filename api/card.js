/* Exile: a link in the chat shows what is behind it. /reel?p=... is Denzel Ward's shirt and "53 yards", /player?id=... the next number on him and his last ten games, /higher?beat=14 is "14. Beat it."

   People never see this and never wait for it. vercel.json sends only the apps that draw a preview (iMessage, WhatsApp, Discord, _in/apps.js knows them) from the page to here. It is a redirect,
   because the page itself is a file and Vercel looks at files before it rewrites anything. Search engines get the page.

   /api/card?page=reel&p=401772970.4&league=nfl          the small page with the words
   /api/card?pic=play-nfl-401772970-4-83711.jpg          the picture, 1200 by 630, drawn by _in/pics.js. The last number changes when the picture would: chat apps keep a picture for weeks.
                                                         All in one word, so there is no & in it that an old app could trip over

   From the address come only ids, a league and a number, never a word. Names and scores come from our own /api/sports, the same answer everybody gets. A name in the address (from=Maya) is not read, not kept, not passed on.
   Nothing there, a wrong id, a slow server: the words and the picture the page always had (_in/pages.js), never an error. A person who ends up here is sent on to the page, three ways like in in.js,
   with what stands behind the #: that is the room of a live fight. There is no og:url: it would name the page, the page sends the app here again, and Facebook calls that a circle and shows nothing. */
import RB from "../reel-brain.js";
import TNB from "../tonight-brain.js";
import ROB from "../robbed-brain.js";
import LGS from "../legs-brain.js";
import {MEN} from "./_in/who.js";
import {isChat, CHAT} from "./_in/apps.js";
import {PAGES} from "./_in/pages.js";
import * as P from "./_in/pics.js";
import {safe, THIN} from "./_in/safe.js";
const SITE = "https://www.joinexile.com", LOOK = 4;      /* LOOK: one more when a drawing changes */
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]), number = (...a) => { let h = 2166136261; for (const c of JSON.stringify(a)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h % 89999 + 10000; };
const one = s => String(s === null || s === undefined ? "" : s).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60), list = x => Array.isArray(x) ? x : [], num = v => v === null || v === "" || v === undefined ? NaN : Number(v), cap = t => t.charAt(0).toUpperCase() + t.slice(1), n1 = v => (Math.round(v * 10) / 10).toLocaleString("en-US");
const last = n => RB.last(n), dot = s => s + (/[.?!]$/.test(s) ? "" : "."), nth = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"), NO = Symbol("nothing to show");

/* one question to our own answers, letter for letter the one the pages ask (first the league, then the id), so everybody shares the kept one. A slow answer is no reason to let a chat wait */
async function ask(q){ const r = await fetch(SITE + "/api/sports?" + new URLSearchParams(q), {signal:AbortSignal.timeout(4000), headers:{"User-Agent":"exile-card"}}); if (r.status !== 200) throw NO; const d = await r.json(); if (!d || typeof d !== "object") throw NO; return d; }
const club = (t, lg) => { const c = P.club(String(t || ""), lg); if (!c.nick) throw NO; return c; }, nick = (t, lg) => club(t, lg).nick, WEEK = 604800;

/* ---------- when a game starts, the way we say it, in New York ---------- */
export function when(iso, tbd, now = Date.now()){
  const t = Date.parse(iso); if (!Number.isFinite(t)) throw NO; const f = o => new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", ...o}).format(t), far = t - now > 6 * 864e5 || t < now - 864e5, day = far ? f({month:"short", day:"numeric"}) : f({weekday:"long"}); if (tbd) return [day, ""];
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", hour:"numeric", minute:"2-digit", hour12:true}).formatToParts(t).map(x => [x.type, x.value])); return [day, p.hour + (p.minute === "00" ? "" : ":" + p.minute) + " " + String(p.dayPeriod).toUpperCase() + " ET"];
}

/* ---------- what is behind each address. Each one gives {title, text, alt, id, pic: what pics.js needs, keep: seconds} ---------- */
const VERB = {pass:p => "Caught it from " + p.from, run:() => "Ran it in", fg:() => "Right down the middle", int:() => "Took an interception back", fum:() => "Took a fumble back", punt:() => "Took a punt back", kickoff:() => "Took the kickoff back", block:() => "Took a blocked kick back", recover:() => "Fell on it in the end zone", safety:() => "Got him in his own end zone", twoback:() => "Took the try for two all the way back", any:() => "Found a way in"};
const HOOP = {three:["Three", "A three"], dunk:["Dunk", "A dunk"], alley:["Alley oop", "An alley oop"], layup:["Layup", "A layup"], jumper:["Jumper", "A jumper"], ft:["Ice cold", "At the line"], block:["Block", "A block"], steal:["Steal", "A steal"]};
async function play(q){
  const lg = q.lg, d = await ask({a:"game", league:lg, id:q.game}), g = d.game; if (!g || !g.away || !g.home) throw NO; const key = q.game + "." + q.n, find = x => (lg === "nba" ? RB.nba(d, x) : RB.nfl(d, x)).find(p => p.key === key); let p = find(null); if (!p) throw NO;
  if (p.who && !p.num) try { p = find(await ask({a:"players", league:lg})) || p; } catch (_) {}      /* the box score of the game does not have everybody's number */
  const c = club(p.t, lg), foe = club(p.o, lg), who = one(p.who) || c.city, [a, h] = p.now, us = p.t === p.away ? a : h, them = p.t === p.away ? h : a, score = us >= them ? c.nick + " " + us + ", " + foe.nick + " " + them : foe.nick + " " + them + ", " + c.nick + " " + us, clock = p.k === "star" ? (p.final ? "Final" : one(g.clock)) : p.c && p.c.t ? p.c.t + " " + p.c.name : one(p.clock), late = p.c && p.c.say ? ", " + p.c.say.replace(/^\w/, x => x.toLowerCase()) : "";
  const men = [{t:p.away, score:a, on:p.t === p.away}, {t:p.home, score:h, on:p.t === p.home}], hot = !!(p.c && p.c.q >= 4 && p.c.left !== null && p.c.left <= 300 && Math.abs(p.d1) <= 8); let title, text, big, unit, tag = p.tag ? p.tag.t : p.td ? "Touchdown" : "";
  if (lg === "nba"){
    if (p.k === "star"){ const [f, ...more] = p.nums; big = String(f[0]); unit = "points"; tag = more.slice(0, 2).map(x => x[0] + " " + x[1]).join(", ") || p.tag.t; title = dot(who) + " " + f[0] + " points."; text = (more.length ? cap(more.map(x => x[0] + " " + x[1]).join(", ")) + ". " : "") + score + ". Watch it."; }
    else { const w = HOOP[p.k], end = p.won ? "for the win" : p.took ? "for the lead" : p.tied ? "to tie it" : p.feet > 2 ? "from " + p.feet + " feet" : ""; big = w[0]; unit = end || (p.c.left !== null && p.c.left < 60 ? p.c.left + " seconds left" : "in the 4th"); tag = p.tag && !end ? "" : p.feet > 2 && !/feet/.test(end) ? "From " + p.feet + " feet" : ""; title = dot(who) + " " + w[1] + (end ? " " + end : "") + "."; text = cap(late.slice(2)) + ". " + score + ". Watch it."; }
  } else {
    const y = p.yards, n = y + (y === 1 ? " yard" : " yards"); title = dot(who) + " " + (y ? n + "." : p.k === "safety" ? "Safety." : "Touchdown."); text = VERB[p.k](p) + late + ". " + score + ". Watch it.";
    if (p.td && y < 10){ big = "TD"; unit = y ? "from the " + y : p.k === "recover" ? "Fell on it" : "All the way"; if (tag === "Touchdown") tag = ""; } else if (y){ big = String(y); unit = "yards"; if (p.k === "fg" && !tag) tag = "It's good"; } else { big = p.k === "safety" ? "Safety" : "TD"; unit = p.k === "safety" ? "two points" : "All the way"; }
  }
  return {title, text, alt:"The jersey of " + who + ", " + c.city + " " + c.nick + (p.num ? ", number " + p.num : "") + ". " + (lg === "nba" ? big + " " + unit : p.yards ? p.yards + " yards" : big) + ". " + score + ".", id:"play-" + lg + "-" + q.game + "-" + q.n, pic:{t:p.t, lg, num:p.num, who:p.who ? who : "", big, unit, tag, men, clock, hot}, keep:g.state === "post" ? WEEK : 300};
}
const UNIT = {"PASS YDS":"pass yards", "PASS TD":"TD passes", "RUSH YDS":"rush yards", "RUSH TD":"rush TDs", "REC YDS":"rec yards", REC:"catches", "REC TD":"TD catches", TGT:"targets", TKL:"tackles", SACK:"sacks", INT:"picks", CMP:"completions", ATT:"throws", CAR:"carries", FG:"field goals", PTS:"points", REB:"rebounds", AST:"assists", "3PM":"threes", STL:"steals", BLK:"blocks", MIN:"minutes"};
async function player(q){
  const lg = q.lg, d = await ask({a:"player", league:lg, id:q.id}), p = d.p; if (!p || String(p.id) !== q.id || !one(p.name)) throw NO; const c = P.club(String(p.t || ""), lg), name = one(p.name), now = Date.now(), runs = k => list(d.last).map(x => num(x && x.s && x.s[k])).filter(Number.isFinite).slice(0, 10).reverse(), him = c.nick ? c.nick + (p.pos ? " " + one(p.pos) : "") : one(p.pos);
  const pic = {t:p.t, lg, num:one(p.num), name}, base = {id:"player-" + lg + "-" + q.id, keep:1800}, L = list(d.lines).find(l => l && Number.isFinite(num(l.line)) && UNIT[l.k] && runs(l.k).length >= 3 && !(Date.parse(l.starts) < now - 6 * 36e5));
  if (L){ const v = runs(L.k), n = v.length, line = num(L.line), over = v.filter(x => x > line).length, w = d.next && d.next.id && d.next.starts ? when(d.next.starts, d.next.tbd, now) : null, foe = d.next ? P.club(String(d.next.opp || "").replace(/^@/, ""), lg).nick : "";
    return {...base, title:name + ". Over in " + over + " of his last " + n + ".", text:"The number: " + n1(line) + " " + UNIT[L.k] + (w ? ", " + w[0] + (foe ? " against the " + foe : "") : "") + ". More or less?", alt:"The jersey of " + name + ", " + him + ". The number is " + n1(line) + " " + UNIT[L.k] + ", he went over in " + over + " of his last " + n + " games.", pic:{...pic, big:n1(line), unit:UNIT[L.k], line, vals:v, label:"Over in " + over + " of " + n, good:over * 2 > n}}; }
  const K = list(d.keys).concat(p.k1 || []).find(k => UNIT[k] && runs(k).length >= 3); if (K){ const v = runs(K), a = v.reduce((x, y) => x + y, 0) / v.length; return {...base, title:dot(name) + " " + n1(a) + " " + UNIT[K] + " a game.", text:him + ". That is over his last " + v.length + " games. See every one of them.", alt:"The jersey of " + name + ", " + him + ". " + n1(a) + " " + UNIT[K] + " a game over his last " + v.length + ".", pic:{...pic, big:n1(a), unit:UNIT[K] + " a game", line:a, vals:v, label:"His last " + v.length}}; }
  const s = list(d.season).find(x => x && Number.isFinite(num(x.v)) && UNIT[x.k]); if (s) return {...base, title:dot(name) + " " + n1(num(s.v)) + " " + UNIT[s.k] + ".", text:him + ". The whole season on one card.", alt:"The jersey of " + name + ", " + dot(him), pic:{...pic, big:n1(num(s.v)), unit:UNIT[s.k]}};
  return {...base, title:dot(name), text:him ? him + ". " + PAGES.player[1] : PAGES.player[1], alt:"The jersey of " + dot(name), pic:{...pic, big:last(name), unit:him}};
}
async function game(q){
  const lg = q.lg, d = await ask({a:"game", league:lg, id:q.id}), g = d.game; if (!g || String(g.id) !== q.id || !g.away || !g.home) throw NO; const a = club(g.away.t, lg), h = club(g.home.t, lg), x = num(g.away.score), y = num(g.home.score), base = {id:"game-" + lg + "-" + q.id}, both = a.nick + " at " + h.nick, pic = {lg, away:{t:g.away.t, score:x}, home:{t:g.home.t, score:y}};
  if (g.state === "pre" || !Number.isFinite(x) || !Number.isFinite(y)){ if (g.state !== "pre") throw NO; const w = when(g.starts, g.tbd), soon = Date.parse(g.starts) - Date.now(); return {...base, title:both + ". " + w.join(" ").trim() + ".", text:"Who you got? The lines, the numbers and the live score.", alt:"A " + a.nick + " and a " + h.nick + (lg === "nba" ? " ball" : " helmet") + " side by side. " + w.join(" ").trim() + ".", pic:{...pic, when:w}, keep:soon < 36e5 ? 60 : 1800}; }
  const over = g.state === "post", say = one(g.clock).replace(/\s*-\s*/g, " "), c = RB.clock(say), gap = Math.abs(x - y), hot = !over && c.q >= 4 && gap <= 8 && (c.left === null || c.left <= 480), clock = say || (over ? "Final" : "Live"), score = x > y ? a.nick + " " + x + ", " + h.nick + " " + y : h.nick + " " + y + ", " + a.nick + " " + x;
  return {...base, title:score + ". " + (over ? clock.replace("/", ", ") + "." : (c.say && c.left ? c.say : clock) + "."), text:over ? "How it went, play by play. Who called it?" : hot ? "This one is close. Get in here." : "It is on right now. Every play, live.", alt:"A " + a.nick + " and a " + h.nick + (lg === "nba" ? " ball" : " helmet") + " side by side. " + score + ".", pic:{...pic, score:true, clock, hot}, keep:over ? 86400 : 60};
}
/* One man in one game (/game?...&man=..., the link that goes with his film): his number and every shot he took, out of the same answer the film room asks for. Nothing there: the game */
async function night(q){
  const lg = q.lg, d = await ask({a:"film", league:lg, id:q.id}).catch(() => ({})), i = list(d.men).findIndex(m => String(list(m)[0]) === q.man), m = i < 0 ? null : d.men[i], T = [d.a, d.h], us = m ? num(list(d.s)[m[4]]) : NaN, them = m ? num(list(d.s)[1 - m[4]]) : NaN, usual = () => { q.f = game; return game(q); };
  if (!m || !one(m[1]) || !Number.isFinite(us) || !Number.isFinite(them)) return usual(); const c = club(T[m[4]], lg), foe = club(T[1 - m[4]], lg), who = one(m[1]), on = d.state !== "post", far = on ? " so far" : "", clock = one(d.clock).replace("/", " "), score = us >= them ? c.nick + " " + us + ", " + foe.nick + " " + them : foe.nick + " " + them + ", " + c.nick + " " + us, some = (n, a, b) => n + " " + (n === 1 ? a : b || a + "s"); let big, unit, tag, text, shots;
  if (lg === "nba"){
    const his = list(d.x).filter(r => r[0] === i + 1), fg = his.filter(r => r.length > 3), sum = his.reduce((n, r) => n + Math.max(0, num(r[2]) || 0), 0), good = fg.filter(r => r[2] > 0), deep = good.filter(r => r[2] === 3).length; shots = fg.filter(r => num(r[3]) >= 0 && Number.isFinite(num(r[4]))).map(r => [r[3] - 25, r[4], r[2]]).slice(0, 60); if (!shots.length) return usual();
    const cold = fg.length > 9 && good.length < fg.length * .3 && sum < 16; big = cold ? good.length + " of " + fg.length : String(sum); unit = cold ? "shots" : sum === 1 ? "point" : "points"; tag = cold ? some(sum, "point") : good.length + " of " + fg.length + (deep ? ", " + some(deep, "three") : ""); text = (cold ? some(sum, "point") : good.length + " of " + some(fg.length, "shot")) + (deep ? ", " + some(deep, "three") : "") + ". " + score + ". Every shot, from where he took it.";
  } else {
    const line = one(m[5]), n = x => { const y = x.exec(line); return y ? Number(y[1]) : 0; }, td = n(/(\d+) TD/), pass = /^(\d+)\/(\d+), (\d+) yds/.exec(line), y = /^(\d+) (carries|carry|catches|catch), (\d+) yds/.exec(line), hit = n(/(\d+(?:\.5)?) sacks?/i); if (pass){ big = pass[3]; unit = "passing yards"; tag = pass[1] + " of " + pass[2]; } else if (y){ big = y[3]; unit = /^ca[rt]r/.test(y[2]) ? "rushing yards" : "receiving yards"; tag = y[1] + " " + y[2]; } else if (hit > 1){ big = String(hit); unit = "sacks"; tag = ""; } else return usual();
    text = (tag ? cap(tag) + (td ? ", " + some(td, "touchdown") : "") + ". " : "") + score + ". Every play, drawn."; if (td) tag = some(td, "touchdown");
  }
  return {title:dot(who) + " " + big + " " + unit + far + ".", text:cap(text), alt:"The jersey of " + who + ", " + c.city + " " + c.nick + (m[2] ? ", number " + one(m[2]) : "") + ". " + big + " " + unit + far + ". " + score + ".", id:"night-" + lg + "-" + q.id + "-" + q.man, pic:shots ? {t:T[m[4]], lg, num:one(m[2]), name:who, big, unit:unit + far, tag, shots} : {t:T[m[4]], lg, num:one(m[2]), who, big, unit:unit.replace(/^(\w+) yards$/, "yards"), tag, men:[0, 1].map(s => ({t:T[s], score:num(d.s[s]), on:s === m[4]})), clock:on ? clock : "Final", hot:false}, keep:on ? 60 : WEEK};
}
async function team(q){
  const lg = q.lg, c = club(q.t, lg), all = list((await ask({a:"teams", league:lg})).teams), m = all.find(x => x && x.t === q.t); if (!m || !Number.isFinite(num(m.w)) || !Number.isFinite(num(m.l))) throw NO; const rec = m.w + " and " + m.l + (m.d ? " and " + m.d : ""), div = all.filter(x => x.div === m.div).sort((a, b) => (a.rank || 99) - (b.rank || 99)), k = div.findIndex(x => x.t === m.t) + 1, played = m.w + m.l > 0, place = played && one(m.div) ? nth(k) + " in the " + one(m.div) : "";      /* the same sum as on the page */
  return {title:c.city + " " + c.nick + ". " + rec + ".", text:(place ? cap(place) + ". " : "") + "The roster, the schedule and who leads the team.", alt:"The " + (lg === "nba" ? "ball" : "helmet") + " of " + c.city + " " + c.nick + ", " + rec + (place ? ", " + place : "") + ".", id:"team-" + lg + "-" + q.t, pic:{t:q.t, lg, rec, place}, keep:1800};
}
async function fight(q){
  const lg = q.lg, d = await ask({a:"players", league:lg}), i = k => list(d.cols).indexOf(k), men = [q.a, q.b].map(id => { const r = list(d.rows).find(r => String(r[i("id")]) === id); if (!r) throw NO; return {t:String(r[i("t")] || ""), num:one(r[i("num")]), name:one(r[i("name")])}; }), [m, n] = men;
  return {title:m.name + " or " + n.name + "?", text:"Who you got? One tap, then the whole chat finds out who is wrong.", alt:"The jerseys of " + m.name + " and " + n.name + " side by side. Who you got?", id:"fight-" + lg + "-" + q.a + "-" + q.b, pic:{lg, men}, keep:86400};
}
/* What a number means in a game: [the big word, the small one], and one line about the game. name is the one in arena.js. top: a link that says more is a joke */
const DARES = {
  higher:{name:"Higher", top:100, say:(n, q) => [n, q.fast ? "in 30 seconds" : "in a row"], text:"Same questions for you. Who has more? One miss and you are out."}, streak:{name:"Streak", top:200, say:n => [n, "in a row"], text:"One pick at a time on real games. Miss and you start over."}, mystery:{name:"Mystery player", top:100, say:n => [n, "points"], text:"8 tries to name him."}, wrongguy:{name:"Wrong Guy", top:5, say:n => [n + " of 5", ""], text:"Two stat lines. One is him, one is the wrong guy."}, robbed:{name:"Robbed", top:5, say:n => [n + " of 5", ""], text:"Five bad beats of last night, robbed or deserved. You against Judge Penny."},
  grid:{name:"Grid", top:900, say:n => [n, "points"], text:"Nine boxes, nine players. The less famous, the better."}, path:{name:"Career path", top:100, say:n => [n, "of 100"], text:"His teams, in order. Who is it?"}, huddle:{name:"Huddle", top:100, say:n => [n, "of 100"], text:"16 players. Find the four groups."}, five:{name:"15 coin five", top:100, say:n => [n, "of 100"], text:"15 coins. Build a better five."}, blind:{name:"Blind rank", top:15, say:n => [n + " of 15", ""], text:"Rank five players before you know who is next."},
  perfect:{name:"Perfect season", top:82, say:(n, q) => q.lg === "nfl" ? n > 17 ? null : [n + " and " + (17 - n), ""] : [n + " and " + (82 - n), ""], text:"Same spins for everybody. Draft a better team."}, threes:{name:"Three point contest", top:34, say:n => [n, n === 1 ? "point" : "points"], text:"25 balls. 60 seconds. Flick to shoot."}, kick:{name:"The kick", top:99, say:n => [n, "yards"], text:"One finger, three misses and a lot of wind."}, island:{name:"The island", top:999, say:n => [n, "dodged"], text:"Coconuts are falling. You have one life."}, iq:{name:"Ball IQ", top:200, say:n => ["IQ " + n, ""], text:"15 questions. One number. Prove it."},
  drill:{name:"Two minute drill", top:999, say:n => [n, "points"], text:"Down 4. Two minutes. 75 yards. Same drives for you."}, lines:{name:"Set the line", top:100, say:n => [n, "of 100"], text:"Guess the number before the books show it."}, call:{name:"Call it", top:999, say:n => [n, ""], text:"Same game, same drives. What happens next?"}, scramble:{name:"Scramble", top:200, say:n => [n, n === 1 ? "tiny game" : "tiny games"], text:"Five seconds each, three lives. You get the same games."}, trapdoor:{name:"Trapdoor", top:13, say:n => n > 12 ? ["All twelve", "right"] : ["Question " + n, ""], text:"Twelve on the floor. Wrong answer, long way down."}
};
/* The name of the game stands in front of the number: iMessage and Google Messages show no text under the title. An IQ explains itself */
function dare(q){
  const g = DARES[q.k], n = q.beat, s = g && P.has(q.k) && n > 0 && n <= g.top ? g.say(n, q) : null; if (!s) throw NO; const t = (s[0] + " " + s[1]).trim();
  return {title:(q.k === "iq" ? "" : g.name + ": ") + t.replace("Question", "I made it to question").replace("All", "all") + ". Beat it.", text:(q.k === "iq" ? g.name + ". " : "") + g.text, alt:g.name + ". " + t + ". Beat it.", id:"dare-" + (q.lg || "any") + "-" + q.k + "-" + n + (q.fast ? "f" : ""), pic:{k:q.k, name:g.name, big:String(s[0]), unit:s[1], lg:q.lg}, keep:WEEK};
}

/* the chat's board of today's Scramble (/scramble?b=1#r=...): who is on it stands behind the # and never comes here, so everybody gets the same words and one finished picture (exile-server/tools/site/og/board.mjs) */
const board = () => ({title:"Today's Scramble. Who is still asleep?", text:"Same tiny games for the whole chat. One try a day. The last one sleeps on the island.", alt:"Three friends stand on posts in the sea in front of a big moon, one sleeps in a hammock with his hat on his face, under the words Who is still asleep?", img:SITE + "/og/scramble-board.jpg?v=4", keep:3600});

/* a table for one night (/tonight?last=1#r=...): the number is one of the signs in tonight-brain.js, never a word from the address. Who sits there stands behind the #. One finished picture for every sign (exile-server/tools/site/og/tonight.mjs) */
const tonight = q => ({title:"Pick 3. Last one " + TNB.SIGNS[q.last - 1] + ".", text:"Tonight's games, three taps, nobody signs up. You in?", alt:"A drawing of the friend who was last tonight. Last one " + TNB.SIGNS[q.last - 1] + ".", img:SITE + "/og/tonight/" + q.last + ".jpg?v=4", keep:WEEK});

/* own words on the sign (/tonight?i=1#r=...): what they say stands behind the #, so the preview says nothing about it, and above all not "the dishes" */
const pays = () => ({title:"Pick 3. Last one pays up.", text:"Tonight's games, three taps, nobody signs up. You in?", alt:"Two friends point at the one in the middle who stands in the spotlight, under the words Who gets exiled first?", img:SITE + "/og/start.jpg?v=4", keep:WEEK});
/* a couch for New Year's Eve (/party?n=y#r=...): the link goes out a day early, so "tonight" would be wrong. One finished picture (exile-server/tools/site/og/nye.mjs) */
const nye = () => ({title:"Who makes it to midnight?", text:"New Year's Eve, same couch. Twelve calls, one tap each, nobody signs up. There is a seat for you.", alt:"Four friends with party hats sit on one couch in front of a big clock just before midnight, two of them are asleep already.", img:SITE + "/og/nye.jpg?v=3", keep:WEEK});
/* an empty pier for a whole group chat (/legs?go=1#r=...): nobody put anything in yet, so there is no slip to draw. One finished picture (exile-server/tools/site/og/pier.mjs) */
const pier = () => ({title:"We brought saws. Who has a parlay?", text:"Put your parlay in, real or not. The chat saws at the leg that breaks, live on every phone. Nobody signs up.", alt:"An empty pier in the sea at night with three signs that ask: You? Two hats float in the water.", img:SITE + "/og/pier.jpg?v=4", keep:WEEK});
/* one robbery (/robbed?c=nba-SA-2-0-205-20-o): a club, the number on a shirt, a line and what it was (ROB.tag). Who had the bet stands behind the # and never comes here. The words are the ones of the page itself */
function robbed(q){
  const c = {...q.of}, k = club(c.t, c.lg); if (/\+/.test(c.what)) c.what = c.what.replace("points", "pts").replace("rebounds", "reb").replace("assists", "ast").replace("receiving", "rec").replace(/ing\b/g, ""); const man = c.team ? [] : MEN[c.lg].filter(m => m[2] === c.t && m[3] === c.no), need = ROB.need(c), it = /\+/.test(c.what) ? c.what : ROB.unit(c.what, c.over ? need : c.got) || c.what; c.who = c.team ? k.nick : man.length === 1 ? man[0][1] : "Number " + c.no + " of the " + k.nick; const say = o => ROB.say(o, "").replace(/ ?I was robbed\.$/, ""), title = [c, {...c, who:last(c.who)}].map(say).find(t => t.length < 71) || say(c);
  const [big, unit] = c.team ? c.over ? c.got ? ["Won by " + c.got, "had to win by " + need] : ["A tie", "had to win by " + need] : ["Lost by " + c.got, need ? "by " + need + " was fine" : "had to win"] : c.over ? [String(c.got), "of " + need + " " + it] : [String(c.got), it + ", max " + need];
  return {title, text:"Robbed or deserved? You are the jury. Nobody signs up.", alt:title + " Robbed or deserved?", id:"robbed-" + q.c, pic:{lg:c.lg, t:c.t, num:c.no, name:man.length === 1 ? man[0][1] : "", team:!!c.team, big, unit}, keep:WEEK};
}

/* a real parlay on the pier (/legs?s=...#r=...): clubs, shirt numbers, kinds and lines, nothing else (LGS.code). Who put it in and who saws stands behind the # and never comes here. His looks are four numbers, so the little guy in the picture is the one on the page */
function legs(q){
  const {n, who, legs:L} = q.of, say = l => { const k = club(l.k === "o" ? l.o.split("@")[1] : l.t, l.g), m = l.k === "p" ? MEN[l.g].filter(m => m[2] === l.t && m[3] === l.no) : [], bet = LGS.bet(l).replace("\u2212", "-").replace(/^1\+ /, "a ").replace(/^a (?=[aeiou])/, "an ").replace(/^an? /, "gets $&"); return l.k === "p" ? (m.length === 1 ? last(m[0][1]) : k.nick + (l.no ? " No. " + l.no : "")) + " " + bet : l.k === "o" ? nick(l.o.split("@")[0], l.g) + " at " + k.nick + " " + bet : k.nick + " " + bet; }, all = L.map(say);
  let text = "", i = all.length; for (; i; i--){ const more = all.length - i; text = all.slice(0, i).join(", ") + (more ? " and " + more + " more" : "") + "."; if (text.length < 136) break; } const title = n > 1 ? n + " legs. Which one breaks?" : "One leg. Does it hold?";
  return {title, text:cap(text), alt:title + " A pier in the sea by night. " + all.join(", ") + ".", img:SITE + LGS.shot(q.s), pic:{who, legs:L.map(l => ({lg:l.g, k:l.k, t:l.t, o:l.o, no:l.no, cap:LGS.cap(l), unit:LGS.unit(l)}))}, keep:WEEK};
}

/* ---------- which one is asked for. Everything that is not exactly an id, a league or a number is nothing ---------- */
const ID = /^\d{1,12}$/, LG = /^(nfl|nba)$/, WHAT = {reel:play, player, game, team, versus:fight};
function wanted(q){
  const page = q.get("page") || "", lg = LG.test(q.get("league")) ? q.get("league") : "", id = q.get("id") || "", on = o => ({page, lg:lg || "nfl", ...o});
  if (page === "reel"){ const m = /^(\d{1,12})\.(\d{1,4}[bs]?|star)$/.exec(q.get("p") || ""); return m ? on({f:play, game:m[1], n:m[2], go:{p:m[0], league:lg || "nfl"}}) : null; }
  if (page === "player" && ID.test(id)) return ID.test(q.get("vs") || "") ? on({f:fight, a:id, b:q.get("vs"), go:{id, league:lg || "nfl", vs:q.get("vs")}}) : on({f:player, id, go:{id, league:lg || "nfl"}}); if (page === "game" && ID.test(id)) return ID.test(q.get("man") || "") ? on({f:night, id, man:q.get("man"), go:{id, league:lg || "nfl", man:q.get("man")}}) : on({f:game, id, go:{id, league:lg || "nfl"}});
  if (page === "team" && /^[A-Za-z]{2,5}$/.test(q.get("t") || "")){ const t = q.get("t").toUpperCase(); return on({f:team, t, go:{t, league:lg || "nfl"}}); } if (page === "versus" && ID.test(q.get("a") || "") && ID.test(q.get("b") || "")) return on({f:fight, a:q.get("a"), b:q.get("b"), go:{a:q.get("a"), b:q.get("b"), league:lg || "nfl"}});
  if (page === "scramble" && q.has("b")) return {page, f:board, go:{b:"1"}};
  if (page === "tonight" && /^\d{1,2}$/.test(q.get("last") || "") && TNB.SIGNS[q.get("last") - 1]) return {page, f:tonight, last:Number(q.get("last")), go:{last:Number(q.get("last"))}}; if (page === "tonight" && !q.has("last") && q.get("i") === "1") return {page, f:pays, go:{i:"1"}};
  if (page === "party" && q.get("n") === "y") return {page, f:nye, go:{n:"y"}};
  if (page === "robbed" && q.has("c")){ const c = q.get("c"), of = ROB.untag(c); return of ? {page, f:robbed, c, of, go:{c}} : null; }
  if (page === "legs" && q.get("go") === "1") return {page, f:pier, go:{go:"1"}};
  if (page === "legs"){ const s = q.get("s") || "", of = LGS.uncode(s); return of ? {page, f:legs, s, of, go:{s}} : null; }
  if (Object.hasOwn(DARES, page) && /^\d{1,4}$/.test(q.get("beat") || "")){ const fast = page === "higher" && q.get("m") === "fast"; return {page, f:dare, k:page, lg, fast, beat:Number(q.get("beat")), go:{...(lg ? {league:lg} : {}), ...(fast ? {m:"fast"} : {}), beat:Number(q.get("beat"))}}; } return null;
}
/* the same out of the name of a picture */
function pictured(s){
  const m = /^(play|player|game|night|team|fight|dare|robbed|legs)-(nfl|nba|any)-([A-Za-z0-9-]{1,63}?)(?:-\d{5})?(?:\.jpg)?$/.exec(s || ""); if (!m) return null; const lg = m[2] === "any" ? "" : m[2], a = m[3].split("-"), Q = o => { const w = wanted(new URLSearchParams({...(lg ? {league:lg} : {}), ...o})); return w; };
  return m[1] === "play" ? Q({page:"reel", p:a.join(".")}) : m[1] === "night" ? a.length === 2 ? Q({page:"game", id:a[0], man:a[1]}) : null : m[1] === "player" || m[1] === "game" ? a.length === 1 ? Q({page:m[1], id:a[0]}) : null : m[1] === "team" ? Q({page:"team", t:a[0]}) : m[1] === "robbed" ? wanted(new URLSearchParams({page:"robbed", c:lg + "-" + m[3]})) : m[1] === "legs" ? wanted(new URLSearchParams({page:"legs", s:m[3]})) : m[1] === "fight" ? Q({page:"versus", a:a[0], b:a[1] || ""}) : Q({page:a[0], beat:String(a[1] || "").replace(/f$/, ""), ...(/f$/.test(a[1] || "") ? {m:"fast"} : {})});
}
/* One picture, one address: the one that stands in our own heads. api/page.js writes it without the number */
const named = c => c.img ? c.img.split("?pic=")[1] || "" : c.id + "-" + number(LOOK, c.pic) + ".jpg";
const DRAW = new Map([[play, P.play], [player, P.player], [game, P.game], [night, P.night], [team, P.team], [fight, P.fight], [dare, P.dare], [robbed, P.robbed], [legs, P.slip]]);

const rest = s => s.replace(/([?&])page=[^&]*&?/, "$1").replace(/[?&]$/, "");      /* what stood in the address, without our own word. It also goes into the page as it is */

export default { async fetch(request){ return safe(await answer(request), THIN); } };
async function answer(request){
    const url = new URL(request.url), q = url.searchParams, head = request.method === "HEAD", H = {"X-Robots-Tag":"noindex"}; if (request.method !== "GET" && !head) return new Response("Use GET.", {status:405, headers:{"Cache-Control":"no-store"}});
    if (!q.has("page") && /^\/[a-z]+$/.test(url.pathname)) q.set("page", url.pathname.slice(1));      /* the address of the page itself, should Vercel ever hand it over like that */
    const w = q.has("pic") ? pictured(q.get("pic")) : wanted(q), page = w ? w.page : Object.hasOwn(PAGES, q.get("page") || "") ? q.get("page") : "", usual = PAGES[page] || PAGES.games, path = page ? "/" + page : "/games", to = path + (w ? "?" + new URLSearchParams(w.go) : "");
    if (!q.has("pic") && !isChat(request.headers.get("user-agent"))) return new Response(null, {status:307, headers:{...H, Location:page ? path + rest(url.search) : path, "Cache-Control":"no-store"}});      /* a person does not wait for our facts, and nothing of the address gets lost: the five of a friend (f=), the row of the sender (t=) */
    let c = null; if (w) try { c = await w.f(w); } catch (e) { if (e !== NO && e && e.name !== "TimeoutError" && e.name !== "AbortError") console.warn("card " + page + ": " + (e && e.message)); }

    if (q.has("pic")){
      /* an old number, a made up one, something behind it: nothing is drawn, one step on to the address that Vercel keeps. Else anybody could have the same picture drawn again and again, 0.3 seconds each. Not longer than the picture itself, so a live game never makes a chain of them */
      const said = q.get("pic"), home = c && !head ? named(c) : ""; if (home && ([...q.keys()].length > 1 || said !== home && said !== c.id + ".jpg")){ const s = Math.min(300, c.keep); return new Response(null, {status:302, headers:{...H, Location:"/api/card?pic=" + home, "Cache-Control":"public, max-age=" + s, "Vercel-CDN-Cache-Control":"max-age=" + s}}); }
      let jpg = null; if (c && !head) try { jpg = DRAW.get(w.f)(c.pic); } catch (e) { console.warn("card, drawing " + page + ": " + (e && e.message)); }
      if (!jpg && !(c && head)) return new Response(null, {status:302, headers:{...H, Location:usual[2], "Cache-Control":"public, max-age=30", "Vercel-CDN-Cache-Control":"max-age=30"}});
      return new Response(jpg, {headers:{...H, "Content-Type":"image/jpeg", "Cache-Control":"public, max-age=" + c.keep, "Vercel-CDN-Cache-Control":"max-age=" + c.keep}});
    }
    const [title, text, pic, alt] = c ? [c.title, c.text, c.img || SITE + "/api/card?pic=" + named(c), c.alt] : usual, keep = !c ? 15 : Math.min(c.keep, 3600);
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(text)}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#183A2C">
<meta property="og:site_name" content="Exile">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(text)}">
<meta property="og:image" content="${esc(pic)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/app/icon-180.png">
<script>if(!/${CHAT}/i.test(navigator.userAgent))location.replace(${JSON.stringify(path)}+(${rest})(location.search)+location.hash)</script>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0E2119;font:600 1.1rem system-ui,sans-serif}a{padding:18px 28px;border-radius:16px;background:#FAF3E2;color:#0E2D20}</style>
</head>
<body><a href="${esc(to)}">Go to Exile</a></body>
</html>
`;
    return new Response(head ? null : html, {headers:{...H, "Content-Type":"text/html; charset=utf-8", "Cache-Control":"public, max-age=0, must-revalidate", "Vercel-CDN-Cache-Control":"max-age=" + keep}});
}
export const _ = {wanted, pictured, DARES};
