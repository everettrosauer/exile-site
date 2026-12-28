/* The reel, the part that thinks: reads the words of a scoring play ("Mike Gesicki 11 yard pass from Joe Burrow (Evan McPherson kick)"), says how good a play it is,
   which cartoon it gets and in which order they come. No page, no drawing, no questions to anybody, so a test can run it alone (tools/site/tests/reel/brain.mjs).
     RB.read(text)                      {k, who, from, yards, kick, two}. k: pass run fg int fum punt kickoff block recover safety twoback, or "any" when nobody knows the words
     RB.nfl(answer, players)            every play of one game's answer that is worth a card
     RB.nba(answer, players)            the last baskets of a game that was close, and a card for the star of the night
     RB.order(list, {seen, mine})       the best first, what you have seen last, never the same thing twice in a row */
(function(root){
  "use strict";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), last = n => { const x = String(n || "").replace(/\s+(Jr\.?|Sr\.?|I{2,3}|IV|V)$/, ""), i = x.indexOf(" "); return i < 0 ? x : x.slice(i + 1); };
  const hash = s => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* "9:49 1st", "0:06 OT", "22.2 4th", "1:12 2OT": the quarter, the seconds left, and how a person says it */
  const ORD = ["", "1st", "2nd", "3rd", "4th"];
  function clock(s){
    const m = /^\s*(?:(\d+):)?(\d+(?:\.\d+)?)\s*(?:-\s*)?(\d)?\s*(st|nd|rd|th|OT)/i.exec(String(s || "")); if (!m) return {q:0, left:null, say:"", ot:false};
    const ot = /OT/i.test(m[4]), q = ot ? 4 + (Number(m[3]) || 1) : Number(m[3]) || 0, left = Math.round((Number(m[1]) || 0) * 60 + Number(m[2])), t = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"), name = ot ? "overtime" : "the " + ORD[q];
    return {q, left, ot, t, name:ot ? "OT" : ORD[q], say:left === 0 ? (q === 2 ? "Last play of the half" : "Last play of " + name) : left < 60 ? left + (left === 1 ? " second" : " seconds") + " left in " + name : t + " left in " + name};
  }

  /* ---------- the words ---------- */
  const YD = "(?:yards?|yds?)\\.?", RX = {
    pass:new RegExp("^(.+?) (\\d+) " + YD + " (?:td )?(?:touchdown )?(?:pass|reception|catch) from (.+)$", "i"), run:new RegExp("^(.+?) (\\d+) " + YD + " (?:td )?(?:run|rush|scramble|sneak)\\b", "i"), fg:new RegExp("^(.+?) (\\d+) " + YD + " (?:field goal|fg)\\b", "i"),
    back:new RegExp("^(.+?)(?: (\\d+) " + YD + ")? (?:return of (?:an? )?)?(interception|pick|fumble|punt|kickoff|kick|blocked punt|blocked field goal|blocked kick|blocked fg|missed field goal|missed fg|lateral)(?: return)?(?:ed)?(?: for a touchdown)?\\s*(.*)$", "i"), any:new RegExp("^(.+?) (\\d+) " + YD + "\\b", "i"),
  };
  function extra(s){      /* what stands in the brackets: the kick or the try for two */
    const o = {kick:null, two:null}, l = String(s || "").match(/\(([^()]*)\)/g) || []; for (const b of l){ const t = b.slice(1, -1).trim(), bad = /no good|fail|block|miss|incomplete|intercept/i.test(t); if (/two.?point|for two|2.?pt|conversion/i.test(t)){ if (!o.two){ const w = /^(.+?) (?:pass|run|rush)\b/i.exec(t); o.two = {ok:!bad, who:w && !/two/i.test(w[1]) ? w[1] : ""}; } } else if (/kick|pat|extra point/i.test(t) && !o.kick){ const w = /^(.+?) (?:kick|pat|extra)/i.exec(t); o.kick = {ok:!bad, who:w ? w[1] : ""}; } } return o;
  }
  function read(text){
    const all = String(text || "").replace(/\s+/g, " ").trim(), t = all.replace(/\s*\([^()]*\)/g, "").trim(), o = Object.assign({k:"any", who:"", from:"", yards:0, text:t}, extra(all)); let m;
    if (/safety/i.test(t)){ const w = /\bby (.+?)(?: for| in |$)/i.exec(t) || /^(?!team|safety)([A-Z][\w.'’-]+(?: [A-Z][\w.'’-]+)+) (?:\d+ yards? )?safety/.exec(t); return Object.assign(o, {k:"safety", who:w ? w[1].trim() : ""}); }
    if (/two.?point|2.?pt|conversion/i.test(t)){ const w = /^(?!two|def)(.+?) (?:\d+ yards? )?(?:defensive|two|2)/i.exec(t) || /\bby (.+)$/i.exec(t); return Object.assign(o, {k:"twoback", who:w ? w[1].trim() : ""}); }
    if ((m = RX.fg.exec(t)) && !/block|miss|return/i.test(t)) return Object.assign(o, {k:"fg", who:m[1], yards:Number(m[2])});
    if (m = RX.pass.exec(t)) return Object.assign(o, {k:"pass", who:m[1], yards:Number(m[2]), from:m[3].replace(/,$/, "").replace(/([a-z]{3,})\.$/, "$1")});
    if (m = RX.run.exec(t)) return Object.assign(o, {k:"run", who:m[1], yards:Number(m[2])});
    if (/recover/i.test(t) && !/return/i.test(t)){ m = /^(.+?)(?: (\d+) \S+)? (?:fumble|blocked|offensive|kick|onside|end zone|recover)/i.exec(t); return Object.assign(o, {k:"recover", who:m ? m[1] : "", yards:m && m[2] ? Number(m[2]) : 0}); }
    if (m = RX.back.exec(t)){ const w = m[3].toLowerCase(), k = /block|miss/.test(w) || /block/i.test(t) ? "block" : /inter|pick/.test(w) ? "int" : /fumb/.test(w) ? "fum" : /punt/.test(w) ? "punt" : /kick/.test(w) ? "kickoff" : "run"; return Object.assign(o, {k, who:m[1].replace(/ (?:return|recover).*$/i, ""), yards:Number(m[2]) || 0}); }
    if (m = RX.any.exec(t)) return Object.assign(o, {who:m[1], yards:Number(m[2])});
    m = /^([A-Z][\w.'’-]+(?: [A-Z][\w.'’-]+){1,3})/.exec(t); return Object.assign(o, {who:m ? m[1] : ""});
  }
  /* "46 yards from Josh Allen", the line under his name */
  const N = (n, w) => n + " " + w + (n === 1 ? "" : "s"), BACK = {int:"interception", fum:"fumble", punt:"punt", kickoff:"kickoff", block:"blocked kick"};
  const say = p => p.k === "pass" ? N(p.yards, "yard") + " from " + p.from : p.k === "run" ? (p.yards < 2 ? "In from the " + (p.yards || 1) : N(p.yards, "yard") + " on the ground") : p.k === "fg" ? "Good from " + p.yards : BACK[p.k] ? (p.yards ? "Took a" + (p.k === "int" ? "n " : " ") + BACK[p.k] + " back " + N(p.yards, "yard") : "Took a" + (p.k === "int" ? "n " : " ") + BACK[p.k] + " all the way") : p.k === "recover" ? "Fell on it in the end zone" : p.k === "safety" ? "Got him in his own end zone" : p.k === "twoback" ? "Took the try for two all the way back" : p.yards ? "From " + N(p.yards, "yard") + " out" : "Found a way in";

  /* ---------- the plays of one game ---------- */
  const TD = p => !/^(fg|safety|twoback)$/.test(p.k);
  /* the man behind a name: his shirt, his page, how famous. From the box of the game, else from the list of all players */
  const key = n => String(n || "").toLowerCase().replace(/[^a-z]/g, "").replace(/(jr|sr|iii|ii|iv)$/, "");
  function men(d, players){
    const m = new Map(), put = (n, t, o) => { const k = key(n) + "|" + t, h = m.get(k); m.set(k, h ? Object.assign(h, {num:h.num || o.num, id:h.id || o.id, pos:h.pos || o.pos, fame:Math.max(h.fame || 0, o.fame || 0)}) : o); };
    if (d && d.game){ (d.leaders || []).forEach(x => put(x.name, x.t, {id:x.id, num:x.num, pos:x.pos})); [["away", d.game.away], ["home", d.game.home]].forEach(([s, g]) => ((d.box && d.box[s]) || []).forEach(x => put(x.name, g.t, {id:x.id, num:x.num, pos:x.pos, line:x.line}))); }
    if (players && players.cols){ const c = players.cols, i = k => c.indexOf(k), n = i("name"), t = i("t"), a = i("id"), u = i("num"), p = i("pos"), f = i("fame"); players.rows.forEach(r => put(r[n], r[t], {id:r[a], num:r[u], pos:r[p], fame:Number(r[f]) || 0})); } const all = {}; return Object.assign((name, t) => m.get(key(name) + "|" + t) || null, {team:t => all[t] || (all[t] = [...m].filter(([k, x]) => k.endsWith("|" + t) && x.num).map(([, x]) => String(x.num)))});
  }
  function nfl(d, players){
    const g = d && d.game, L = (d && d.scoring) || [], out = []; if (!g || !L.length) return out; const who = men(d, players), A = g.away.t, H = g.home.t, over = g.state === "post", had = {}; let a = 0, h = 0, turn = -1;
    L.forEach((x, i) => {      /* first the facts, in the order they happened */
      const p = read(x.text), c = clock(x.clock), mine = x.t === A ? 0 : 1, was = [a, h], now = [Number(x.a) || 0, Number(x.h) || 0]; a = now[0]; h = now[1]; const d0 = was[mine] - was[1 - mine], d1 = now[mine] - now[1 - mine], m = p.who ? who(p.who, x.t) : null, f = p.from ? who(p.from, x.t) : null, nm = key(p.who);
      if (TD(p) && nm) had[nm] = (had[nm] || 0) + 1; if (d0 <= 0 && d1 > 0) turn = i;
      out.push(Object.assign(p, {lg:"nfl", key:g.id + "." + (i + 1), g:g.id, n:i + 1, t:x.t || H, o:mine ? A : H, home:H, away:A, was, now, d0, d1, c, clock:x.clock, num:m ? String(m.num || "") : "", pid:m ? m.id : "", pos:m ? m.pos || "" : "", fame:m ? m.fame || 0 : 0, fnum:f ? String(f.num || "") : "", td:TD(p), took:d0 <= 0 && d1 > 0, tied:d0 < 0 && d1 === 0, nth:TD(p) && nm ? had[nm] : 1, final:over, live:g.state === "in", starts:g.starts}));
    });
    out.forEach((p, i) => { p.mates = who.team(p.t).filter(n => n !== p.num); p.foes = who.team(p.o); p.won = over && i === turn && p.c.q >= 4; p.say = say(p); p.v = value(p); p.tag = tag(p); p.scene = scene(p); }); return out.filter(keep);
  }
  /* every touchdown, and of the kicks only those somebody jumped up for */
  const keep = p => p.k !== "fg" || p.yards >= 54 || p.won || (p.c.q > 4) || (p.c.q === 4 && p.c.left <= 180 && (p.took || p.tied));

  /* How good is it? Late, close, long, a new leader, a famous man, his second or third */
  function value(p){
    const c = p.c, late = c.q > 4 ? 1 : c.q === 4 && c.left !== null ? 1 - c.left / 900 : 0; let v = p.k === "fg" ? 8 + Math.max(0, p.yards - 48) * 2.6 : p.td ? 34 + Math.min(p.yards, 99) * .5 : 44; if (/^(int|fum|punt|kickoff|block)$/.test(p.k)) v += 30;
    if (late){ const near = p.d1 <= 8 && p.d0 >= -8; v += near ? late * 22 : 0; if (c.left <= 120 && near) v += 18; if (c.left <= 20 && near) v += 14; if (p.took) v += 24; else if (p.tied) v += 18; } else if (p.took) v += 5; if (p.won) v += 26; if (Math.abs(p.d0) >= 17) v -= 14;
    return Math.round((v + Math.min(12, p.fame * .12) + (p.nth > 1 ? 7 * (p.nth - 1) : 0)) * 10) / 10;
  }
  const NTH = ["", "", "second", "third", "fourth", "fifth", "sixth"];
  /* one true thing about it, on a small label */
  function tag(p){
    const c = p.c; if (p.won && (c.left <= 180 || c.q > 4)) return {t:"The winner", k:"gold"}; if (c.q >= 4 && c.left <= 300 && p.took) return {t:p.final ? "Took the lead" : "Takes the lead", k:"gold"}; if (c.q >= 4 && c.left <= 300 && p.tied) return {t:p.final ? "Tied it up" : "Ties it up", k:"gold"};
    if (p.nth > 1) return {t:"His " + (NTH[p.nth] || p.nth + "th") + " today", k:"ice"}; if (p.k === "fg" && p.yards >= 54) return {t:"From " + p.yards + " yards", k:"ice"}; if (c.left !== null && c.left <= 60 && c.q === 2) return {t:"Right before the half", k:""}; if (p.took && p.was[0] + p.was[1] === 0) return {t:"First points", k:""}; if (p.took) return {t:"New leader", k:""}; if (p.tied) return {t:"All tied up", k:""}; return null;
  }
  /* The cartoon for these words. Thrown from the play's own key, so the same play always looks the same */
  const DANCE = ["spike", "griddy", "roof", "campfire", "angel", "rock", "flex"];
  function scene(p){
    const r = hash("reel " + p.key + " " + p.who), y = p.yards, pick = l => l[Math.floor(r() * l.length)]; let s = "hero";
    if (p.k === "pass") s = y >= 36 ? "bomb" : y >= 16 ? pick(["post", "post", "layout"]) : y >= 6 ? pick(["fade", "toe", "slant"]) : pick(["fade", "slant", "toe"]); else if (p.k === "run") s = y <= 3 ? pick(["leap", "pile", "leap"]) : y < 10 ? pick(["power", "zigzag"]) : "zigzag"; else if (p.k === "fg") s = "kick"; else if (p.k === "int") s = "pick"; else if (/^(fum|block)$/.test(p.k)) s = "scoop"; else if (/^(punt|kickoff)$/.test(p.k)) s = "house"; else if (p.k === "recover") s = "pile"; else if (p.k === "safety") s = "safety";
    return {s, dance:p.k === "fg" ? "roof" : pick(DANCE), side:r() < .5 ? -1 : 1, seed:"reel " + p.key};
  }

  /* ---------- the NBA: only the last fifteen plays are told, so this is crunch time ---------- */
  const FT = /free throw/i;
  function readNba(t){
    let m; const s = String(t || ""); if (m = /^(.+?) blocks (.+?)['’]s/i.exec(s)) return {k:"block", who:m[1], from:m[2]}; if (m = /\((.+?) steals\)/i.exec(s)) return {k:"steal", who:m[1], from:""};
    m = /^(.+?) makes (?:(\d+)-?\s?(?:foot|ft) )?(.+?)(?: \((.+?) assists?\))?$/i.exec(s); if (!m) return null; const w = m[3].toLowerCase(), ft = Number(m[2]) || 0;
    return {k:FT.test(w) ? "ft" : /dunk/.test(w) ? (/alley/.test(w) ? "alley" : "dunk") : /three/.test(w) ? "three" : /layup|finger|tip/.test(w) ? "layup" : "jumper", who:m[1], from:m[4] || "", feet:ft, last:/1 of 1|2 of 2|3 of 3/.test(w)};
  }
  const sayNba = p => p.k === "three" ? "Three" + (p.feet ? " from " + p.feet + " feet" : "") : p.k === "dunk" ? "Slams it home" : p.k === "alley" ? "Alley oop" + (p.from ? " from " + p.from : "") : p.k === "layup" ? "All the way to the rim" : p.k === "jumper" ? "Jumper" + (p.feet ? " from " + p.feet + " feet" : "") : p.k === "ft" ? "Ice cold at the line" : p.k === "block" ? "Sends it back on " + p.from : p.k === "steal" ? "Takes it away" : "";
  function nba(d, players){
    const g = d && d.game, out = []; if (!g || g.away.score === null) return out; const who = men(d, players), A = g.away.t, H = g.home.t, over = g.state === "post", L = ((d && d.plays) || []).slice().reverse(), base = {lg:"nba", g:g.id, home:H, away:A, final:over, live:g.state === "in", starts:g.starts, yards:0, kick:null, two:null, nth:1, won:false};
    const gap = Math.abs(g.away.score - g.home.score); let turn = -1, a = null, h = null;
    if (gap <= 8 || L.some(x => Math.abs(x.a - x.h) <= 5 && clock(x.clock).q >= 4)) L.forEach((x, i) => {
      const now = [Number(x.a) || 0, Number(x.h) || 0], was = a === null ? now : [a, h]; a = now[0]; h = now[1]; const p = readNba(x.text), c = clock(x.clock); if (!p || c.q < 4 || (p.k === "ft" && !p.last)) return; const t = p.k === "block" || p.k === "steal" ? (p.k === "block" ? (who(p.who, A) ? A : H) : x.t === A ? H : A) : x.t, mine = t === A ? 0 : 1, pts = now[mine] - was[mine], before = p.k === "block" || p.k === "steal" || pts > 0 ? was : now.map((v, j) => j === mine ? v - (p.k === "three" ? 3 : p.k === "ft" ? 1 : 2) : v), d0 = before[mine] - before[1 - mine], d1 = now[mine] - now[1 - mine], m = who(p.who, t);
      if (p.k === "ft" && !(Math.abs(d0) <= 3 && c.left <= 60)) return; if (d0 <= 0 && d1 > 0) turn = out.length;
      out.push(Object.assign(p, base, {key:g.id + "." + (now[0] + now[1]) + (p.k === "block" ? "b" : p.k === "steal" ? "s" : ""), n:now[0] + now[1], t, o:mine ? A : H, was:before, now, d0, d1, c, clock:x.clock, num:m ? String(m.num || "") : "", pid:m ? m.id : "", pos:m ? m.pos || "" : "", fame:m ? m.fame || 0 : 0, td:pts > 0 || !/^(block|steal)$/.test(p.k), took:d0 <= 0 && d1 > 0, tied:d0 < 0 && d1 === 0}));
    });
    out.forEach((p, i) => { p.mates = who.team(p.t).filter(n => n !== p.num); p.foes = who.team(p.o); p.won = over && i === turn && p.c.left <= 120; const near = Math.max(0, 9 - Math.abs(p.d1)); p.v = ({dunk:34, alley:40, three:36, block:34, steal:24, layup:24, jumper:24, ft:14})[p.k] + near * 2.4 + (p.c.left <= 60 ? 14 : 0) + (p.took ? 22 : p.tied ? 14 : 0) + (p.won ? 26 : 0) + Math.min(12, p.fame * .12) + (p.feet > 26 ? 6 : 0); p.say = sayNba(p); p.tag = p.won ? {t:"The winner", k:"gold"} : p.took ? {t:"Takes the lead", k:"gold"} : p.tied ? {t:"Ties it up", k:"gold"} : p.c.left <= 60 ? {t:p.c.left + " seconds left", k:""} : null; const r = hash("reel " + p.key); p.scene = {s:p.k === "alley" ? "dunk" : p.k === "steal" ? "steal" : p.k, dance:["roof", "flex", "rock", "griddy"][Math.floor(r() * 4)], side:r() < .5 ? -1 : 1, seed:"reel " + p.key}; });
    /* the star of the night: his numbers land one after the other. We do not know his shots, so we do not draw them */
    const men_ = [["away", A, H], ["home", H, A]].flatMap(([s, t, o]) => ((d.box && d.box[s]) || []).map(x => ({x, t, o, pts:x.stats && Number(x.stats.PTS) || 0}))).sort((p, q) => q.pts - p.pts)[0];
    if (men_ && (men_.pts >= 30 || (over && men_.pts >= 25)) && g.state !== "pre"){ const x = men_.x, s = x.stats, m = who(x.name, men_.t), nums = [[Number(s.PTS) || 0, "points"], [Number(s.REB) || 0, "rebounds"], [Number(s.AST) || 0, "assists"], [parseInt(s["3PT"], 10) || 0, "threes"], [Number(s.STL) || 0, "steals"], [Number(s.BLK) || 0, "blocks"]].filter((n, i) => i < 1 || n[0] >= [0, 5, 4, 3, 3, 3][i]).slice(0, 4), now = [g.away.score, g.home.score];
      out.push(Object.assign({}, base, {k:"star", who:x.name, from:"", key:g.id + ".star", n:"star", t:men_.t, o:men_.o, was:now, now, d0:0, d1:0, c:{q:0, left:null, say:over ? "Final" : g.clock || "", t:"", name:""}, clock:g.clock || "", num:String(x.num || ""), pid:x.id, pos:x.pos || "", fame:m ? m.fame || 0 : 0, td:false, took:false, tied:false, nums, say:over ? "His whole night" : "His night so far", tag:{t:men_.pts >= 40 ? "What a night" : "Star of the night", k:"gold"}, v:26 + men_.pts * .9, scene:{s:"star", dance:"flex", side:1, seed:"reel " + g.id}})); }
    return out;
  }

  /* ---------- the order ---------- */
  /* The best first, but the same game or the same kind of play right after itself counts less. seen: a Set of keys, they go to the end. mine(p): is he one of yours? */
  function order(list, o){
    o = o || {}; const seen = o.seen || new Set(), mine = o.mine || (() => false), left = list.map(p => ({p, v:p.v + (mine(p) ? 90 : 0) - (seen.has(p.key) ? 1000 : 0)})), out = []; let a = o.after || null, b = null;
    while (left.length){ let best = 0, top = -1e9; left.forEach((x, i) => { const v = x.v - (a && a.g === x.p.g ? 26 : 0) - (b && b.g === x.p.g ? 9 : 0) - (a && a.scene && a.scene.s === x.p.scene.s ? 14 : 0) - (a && a.k === x.p.k ? 6 : 0) - (b && b.scene && b.scene.s === x.p.scene.s ? 6 : 0) - (a && a.scene && a.scene.dance === x.p.scene.dance ? 4 : 0); if (v > top){ top = v; best = i; } }); const x = left.splice(best, 1)[0].p; out.push(x); b = a; a = x; } return out;
  }
  /* which game to ask for first: on right now and late, then the ones that ended close. The scores alone say that much */
  const promise = g => { if (!g || g.state === "pre" || typeof g.away.score !== "number") return -1; const gap = Math.abs(g.away.score - g.home.score), c = clock(String(g.clock || "").replace(/\s*-\s*/, " ")); return (g.state === "in" ? 14 + c.q * 2 : 0) + Math.max(0, 24 - gap * 2.2) + (/OT/.test(g.clock || "") ? 12 : 0) + Math.min(14, (g.away.score + g.home.score) * .2); };

  const RB = {read, clock, nfl, nba, readNba, order, value, scene, promise, last, key, men, hash, say, clamp, DANCE}; root.RB = RB; if (typeof module !== "undefined" && module.exports) module.exports = RB;
})(typeof window !== "undefined" ? window : globalThis);
