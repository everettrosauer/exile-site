/* Robbed: what a robbery is. A man needed one more and did not get it, or one too many went in. No page here, node can run it (tests/robbed/brain.mjs).
     ROB.crime(l, o)     out of a finished line of the knockout: {who, t, no, lg, what, line, got, over, day, off}, or null when it is none. o: {side: "a" | "b" the side somebody had, max: how many steps away still counts}
     ROB.mine(l, side, legs)   the same out of one of my own lost picks, in the shape of any page (robbed-door.js)
     ROB.list(boards)    every robbery of these boards, the cruelest first. A board does not have to be finished, a game does
     ROB.night(ms)       which evening that is, in New York ("2026-12-29")
     ROB.need(c)         the number it took: 8 for over 7.5, 7 for under 7.5 ("stop at 7")
     ROB.miss(c)         {n, unit, short: "one rebound short", big: "ONE REBOUND SHORT"}
     ROB.ok(c)           a crime somebody typed, cleaned up, or null: the numbers have to say that it was a robbery
     ROB.pack(c, by) / ROB.open(text)      the link. Everything stands behind the #, so no name ever reaches a server
     ROB.bet(c)          what stood on the slip: "Over 20.5", for a team "-3.5", "+3.5" or "to win"      ROB.lead(l)  by how much the team of a spread won, out of the two scores
     ROB.say(c, by, more)   one sentence for the chat. more: what the tape says (rob-tape.js)
     c.legs              how many other picks of the same slip hit (0: nobody asked). "5 of 6 hit" hurts more
   The jury: one case, the same on every phone (room.js keeps it, locked). k = {id, c, by, x, l, v:{key: {n, x, l, s:1 robbed | 0 deserved, q, r}}}
     ROB.file(id, c, who)      a new case. who: {n, x, l}, whoever got robbed
     ROB.vote(k, key, o)       one vote, or another one instead. o: {n, x, l, s, q}
     ROB.shut(k) / ROB.look(text) / ROB.join(theirs, mine)      as text and back, and two phones become one
     ROB.count(k)              {robbed:[…], deserved:[…], of, up}      ROB.final(k)  {title, text, stamp}
   c.team: 1 both teams together (a total), 2 one team that had to win by some points, or could lose by some. Then what is "win by" (over) or "lose by" (under), got is by how much they did, and under .5 is a bet that they win.
   "over" is what the robbed one had. Over is robbed when he got less than the line, under when he got more. */
(function(root){
  "use strict";
  const clean = (t, n) => [...String(t === null || t === undefined ? "" : t).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff<>~]/g, "").replace(/[\u2013\u2014]/g, "-").replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "").replace(/\s+/g, " ").trim()].slice(0, n).join("").trim();      /* by whole letters: half an emoji would break the link */
  const num = v => { const n = typeof v === "number" ? v : parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) ? n : null; }, yards = w => /yards?$/i.test(w || "");
  const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"], word = n => Number.isInteger(n) && n < 11 ? WORDS[n] : String(n);
  /* "rec yards" becomes yard, "threes" three, "points + rebounds" has no word of its own */
  const ONE = {__proto__:null, passes:"pass", points:"point", rebounds:"rebound", assists:"assist", threes:"three", catches:"catch", yards:"yard", touchdowns:"touchdown", tds:"TD", steals:"steal", blocks:"block", interceptions:"pick", sacks:"sack", tackles:"tackle", completions:"completion", kicks:"kick", carries:"carry", goals:"field goal"};
  const unit = (w, n) => { w = String(w || ""); if (!w || /\+/.test(w) && !yards(w)) return ""; const last = w.split(" ").pop().toLowerCase(), one = /^td passes$/i.test(w) ? "TD pass" : ONE[last] || last.replace(/s$/, ""); return n === 1 ? one : one.replace(/(ch|ss)$/, "$1e").replace(/rry$/, "rrie") + "s"; };
  const need = c => c.over ? Math.floor(c.line) + 1 : Math.ceil(c.line) - 1, steps = c => c.over ? need(c) - c.got : c.got - need(c), limit = c => c.team === 2 ? (c.line > 9 ? 2 : 1) : yards(c.what) ? Math.max(3, Math.round(c.line * .04)) : c.line >= 200 ? 3 : c.line >= 15 ? 2 : 1;
  const miss = c => { const n = steps(c), u = unit(c.team === 2 ? "points" : c.what, n), t = c.team === 2 && !need(c) ? "lost by " + word(n) + " " + u : word(n) + (u ? " " + u : "") + (c.over ? " short" : " too many"); return {n, unit:u, short:t, big:t.toUpperCase()}; };

  /* the evening a game belongs to, in New York: until 4 in the morning it is still the night before */
  const night = ms => Number.isFinite(ms) ? new Date(ms - 9 * 36e5).toISOString().slice(0, 10) : "";
  /* "MIL 101, ORL 115" and "Magic win by 3 or more": the Magic, by 14 */
  const lead = l => { const s = (l && Array.isArray(l.score) && l.score.length === 2 ? l.score : (String(l && l.now && l.now.text || "").match(/[A-Z]{2,4} \d+/g) || []).map(x => x.split(" "))).map(x => [x[0], num(x[1])]); if (s.length !== 2 || s.some(x => x[1] === null)) return null; const N = String(l.game || "").split(" at "), T = l.teams && l.teams.length === 2 ? l.teams : s.map(x => x[0]); let i = N.length === 2 ? N.indexOf(l.who) : -1; if (i < 0) i = T.indexOf(l.t || (l.card && l.card.t) || "?"); return i < 0 ? null : {by:s[i][1] - s[1 - i][1], who:N[i], t:T[i], no:N[1 - i], nt:T[1 - i]}; };
  /* a spread: whoever laid the points won by too little, or whoever got them lost by too much */
  function cover(l, o){
    const g = lead(l), L = Math.abs(num(l.line)); if (!g || !(L > 0) || !l.result || l.result === "void" || g.by === L || g.by < 0 || (l.now && (l.now.state === "in" || l.now.state === "pre"))) return null; const over = g.by < L; if (o.side && (o.side === "a") !== over) return null;
    const c = {who:over ? g.who : g.no, t:(over ? g.t : g.nt) || "", no:"", lg:l.league === "nfl" ? "nfl" : "nba", what:over ? "win by" : "lose by", line:L, got:g.by, over, day:night(Date.parse(l.starts)), team:2}; if (!c.who) return null; c.off = steps(c); return c.off > (o.max || limit(c)) ? null : c;
  }
  function crime(l, o){
    o = o || {}; if (l && l.kind === "spread") return cover(l, o); const v = l && l.now && num(l.now.v), line = l && num(l.line); if (!l || v === null || v === undefined || line === null || !l.result || l.result === "void" || v === line || l.now.state === "in" || l.now.state === "pre") return null;      /* under 7.5 with 8 after three quarters is lost, but nobody knows yet by how much */
    const over = v < line; if (o.side && (o.side === "a") !== over) return null;
    const card = l.card || {}, c = {who:l.kind === "total" ? (l.game || l.label || "").split(/ total/i)[0] : l.who, t:card.t || "", no:card.n === 0 || card.n ? String(card.n) : "", lg:l.league === "nfl" ? "nfl" : "nba", what:l.kind === "total" ? "total points" : l.what, line, got:v, over, day:night(Date.parse(l.starts)), team:l.kind === "total"}; if (!c.who || !c.what) return null;
    c.off = steps(c); return c.off > (o.max || limit(c)) ? null : c;
  }
  /* one of my own lost picks, in whatever shape a page keeps it: a line of the knockout, a leg of a slip, a row of /sweat. side: a is over, b is under. legs: how many others of the same slip hit */
  const mine = (l, side, legs) => {
    if (!l || (side !== "a" && side !== "b")) return null; const k = l.card || {}, n = k.n === 0 || k.n ? k.n : l.num, c = crime(Object.assign({}, l, {card:{t:k.t || l.t || "", n}, game:l.game || (l.teams || []).join(" at "), result:side === "a" ? "b" : "a"}), {side}); if (c && legs > 0) c.legs = Math.min(9, legs); return c;
  };
  /* how much it hurts: one step is worse than two, a big number worse than a small one, and people have the over */
  const pain = (c, first) => (c.off === 1 ? 40 : 0) - c.off * 6 + Math.min(16, Math.sqrt(c.line) * 2.4) + (c.over ? 9 : 0) + (first ? 7 : 0) + (c.team === 2 ? 3 : c.team ? -8 : 0) + (yards(c.what) ? 4 : 0);
  const list = boards => { const out = [], seen = new Set(); (boards || []).forEach(b => [["lines", 1], ["more", 0]].forEach(([k, first]) => (b[k] || []).forEach(l => { const c = crime(Object.assign({league:b.league || (/^nfl/.test(b.id || "") ? "nfl" : "nba")}, l)); if (!c || seen.has(c.who + c.what)) return; seen.add(c.who + c.what); c.board = b.id; c.pain = pain(c, first); out.push(c); }))); const men = {}; return out.sort((a, b) => b.pain - a.pain || (a.who < b.who ? -1 : 1)).filter(c => (men[c.who] = (men[c.who] || 0) + 1) < 2); };

  function ok(c){
    if (!c) return null; const d = {who:clean(c.who, 28), t:clean(c.t, 4).toUpperCase().replace(/[^A-Z]/g, ""), no:clean(c.no, 3).replace(/\D/g, ""), lg:c.lg === "nfl" ? "nfl" : "nba", what:clean(c.what, 30), line:num(c.line), got:num(c.got), over:!!c.over, day:/^\d{4}-\d\d-\d\d$/.test(c.day || "") ? c.day : "", team:c.team === 2 ? 2 : !!c.team, legs:Math.max(0, Math.min(14, Math.round(num(c.legs) || 0)))};
    if (d.team === 2) d.what = d.over ? "win by" : "lose by"; if (!d.who || !d.what || d.line === null || d.got === null || d.line < 0 || d.line > 999.5 || d.got < 0 || d.got > 1500) return null; d.line = Math.round(d.line * 2) / 2; d.got = Math.round(d.got); if (d.over ? d.got >= d.line : d.got <= d.line) return null; d.off = steps(d); return d;
  }
  const pack = (c, by) => [c.who, c.t, c.no, c.lg, c.what, c.line, c.got, c.over ? "o" : "u", c.day || "", clean(by, 14), c.team === 2 ? 2 : c.team ? 1 : "", c.legs || ""].map(x => encodeURIComponent(String(x).replace(/~/g, " "))).join("~");
  const open = text => { let a = []; try { a = String(text || "").split("~").map(x => decodeURIComponent(x.replace(/\+/g, "%20"))); } catch (_) { return null; } const c = ok({who:a[0], t:a[1], no:a[2], lg:a[3], what:a[4], line:a[5], got:a[6], over:a[7] !== "u", day:a[8], team:a[10] === "2" ? 2 : a[10] === "1", legs:a[11]}); return c ? {c, by:clean(a[9], 14)} : null; };
  /* a case in seven ids and numbers, for the address a chat sees (/robbed?c=nba-SA-2-0-205-20-o): league, club, number on the shirt (t: the whole team), which stat, ten times the line, what it was, over or under. api/card.js draws the preview from it.
     No word in it, and not who had the bet: that stays behind the #. A new stat goes to the end of the list, the place in it is what stands in old links */
  const STATS = ["points", "rebounds", "assists", "threes", "points + rebounds + assists", "steals", "blocks", "points + rebounds", "points + assists", "rebounds + assists", "passing yards", "rushing yards", "receiving yards", "rushing + receiving yards", "passing + rushing yards", "catches", "completions", "carries", "TD passes", "touchdowns", "interceptions", "sacks", "tackles", "field goals", "kicking points", "pass yards", "rush yards", "rec yards"], LOW = STATS.map(w => w.toLowerCase());
  const tag = c => { const team = !!c && c.team === 2, i = !c ? -1 : team ? 0 : c.team ? -1 : LOW.indexOf(String(c.what).toLowerCase()); return i < 0 || !/^[A-Z]{2,4}$/.test(c.t) || !team && !/^\d{1,2}$/.test(c.no) || c.got > 999 ? "" : [c.lg, c.t, team ? "t" : c.no, i, Math.round(c.line * 10), c.got, c.over ? "o" : "u"].join("-"); };
  const untag = s => { const m = /^(nba|nfl)-([A-Z]{2,4})-(\d{1,2}|t)-(\d{1,2})-(\d{1,4})-(\d{1,3})-([ou])$/.exec(s || ""), team = !!m && m[3] === "t"; return m && STATS[m[4]] ? ok({who:"x", t:m[2], no:team ? "" : m[3], lg:m[1], what:STATS[m[4]], line:m[5] / 10, got:m[6], over:m[7] === "o", team:team ? 2 : false}) : null; };
  const of = c => { const n = need(c), u = unit(c.what, n); return n + " " + (u && !/ /.test(c.what) ? u : c.what); };
  const bet = c => c.team === 2 ? c.over ? "-" + c.line : need(c) ? "+" + c.line : "to win" : (c.over ? "Over " : "Under ") + c.line;
  const side = c => "The " + c.who + (c.over ? " had to win by " + need(c) + " and " + (c.got ? "won by " + c.got : "it ended in a tie") : need(c) ? " could lose by " + need(c) + " and lost by " + c.got : " had to win and lost by " + c.got) + ". ";
  /* an over is a number he needed. An under has to say that it is a bet: "had to stop at 2" leaves people asking why he had to stop */
  const say = (c, by, more) => (c.team === 2 ? side(c) : c.team ? c.who + ": " + (c.over ? "over " : "under ") + c.line + " points, it ended with " + c.got + ". " : c.over ? c.who + " needed " + of(c) + " and stopped at " + c.got + ". " : "The bet: " + c.who + " under " + c.line + " " + c.what + ". It ended with " + c.got + ". ") + (more ? more + " " : "") + (c.legs ? hit(c) + ". " : "") + (by ? by + " was robbed." : "I was robbed.");
  const hit = c => c.legs + " of " + (c.legs + 1) + " hit";

  /* ---------- the jury ---------- */
  const MOST = 40, obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, isKey = k => /^[a-z0-9]{4,8}$/.test(k), face = x => /^[a-z0-9]{1,8}$/.test(x || "") ? x : "", look = l => { const o = obj(l), out = {}; Object.keys(o).sort().forEach(k => { if (/^[a-z]$/.test(k) && typeof o[k] === "string" && /^[a-z0-9_]{1,16}$/.test(o[k])) out[k] = o[k]; }); return Object.keys(out).length ? out : null; };
  const SAY = [["Cope.", "Skill issue.", "Case closed.", "You took the over. That is on you.", "Even Grandma saw that coming.", "Cry about it.", "I told you. Twice.", "Next time ask Penny.", "The rim did nothing wrong.", "Take the L and go to bed."], ["Call the police.", "I felt that.", "The rim did it.", "We ride at dawn.", "One more minute, man.", "I would have thrown my phone.", "Somebody has to pay for this.", "Say no more. Robbed.", "I need a minute.", "This is why I have trust issues."]];
  const said = (s, q) => { const l = SAY[s ? 1 : 0]; return l[(Number.isInteger(q) && q >= 0 ? q : 0) % l.length]; };
  const one = m => { m = obj(m); return m.s !== 0 && m.s !== 1 ? null : {n:clean(m.n, 14), x:face(m.x), l:look(m.l), s:m.s, q:Number.isInteger(m.q) && m.q >= 0 && m.q < 10 ? m.q : 0, r:Number.isInteger(m.r) && m.r >= 0 ? Math.min(m.r, 9999) : 0}; };
  const file = (id, c, who) => ({id, c, by:clean(who && who.n, 14), x:face(who && who.x), l:look(who && who.l), v:{}});
  const vote = (k, key, o) => { const was = k.v[key]; if (!isKey(key) || (!was && Object.keys(k.v).length >= MOST)) return false; const m = one(Object.assign({}, was || {}, o, {r:was ? was.r + 1 : 0})); if (!m) return false; if (was && JSON.stringify([was.n, was.x, was.l, was.s, was.q]) === JSON.stringify([m.n, m.x, m.l, m.s, m.q])) return false; k.v[key] = m; return true; };
  const shut = k => JSON.stringify({i:k.id, c:pack(k.c, k.by), x:k.x, l:k.l, v:Object.keys(k.v).sort().map(w => { const m = k.v[w]; return [w, m.n, m.x, m.l, m.s, m.q, m.r]; })});
  const look_ = text => { let o; try { o = obj(JSON.parse(text)); } catch (_) { return null; } const c = open(o.c); if (!c || !/^[a-z0-9]{5}$/.test(o.i || "")) return null; const k = file(o.i, c.c, {n:c.by, x:o.x, l:o.l}); (Array.isArray(o.v) ? o.v : []).slice(0, MOST).forEach(a => { if (!Array.isArray(a) || !isKey(a[0])) return; const m = one({n:a[1], x:a[2], l:a[3], s:a[4], q:a[5], r:a[6]}); if (m) k.v[a[0]] = m; }); return k; };
  const join = (a, b) => { const k = Object.assign({}, a, {v:Object.assign({}, a.v)}); Object.keys(b.v).sort().forEach(w => { const t = k.v[w], m = b.v[w]; if (!t ? Object.keys(k.v).length < MOST : m.r > t.r || (m.r === t.r && JSON.stringify(m) > JSON.stringify(t))) k.v[w] = m; }); return k; };
  const count = k => { const l = Object.keys(k.v).sort().map(w => Object.assign({k:w}, k.v[w])), robbed = l.filter(m => m.s === 1), deserved = l.filter(m => m.s === 0); return {robbed, deserved, of:l.length, up:Math.sign(robbed.length - deserved.length)}; };
  const hash = s => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.codePointAt(0), 16777619); return (a ^ a >>> 13) >>> 0; };
  const final = k => {
    const c = count(k), hi = Math.max(c.robbed.length, c.deserved.length), lo = Math.min(c.robbed.length, c.deserved.length), by = k.by || "The victim", p = l => l[hash(k.id + c.of + hi) % l.length]; if (!c.of) return {title:"No verdict yet", text:"The jury is still eating.", stamp:""}; const to = hi + " to " + lo;
    if (c.of === 1){ const m = c.robbed[0] || c.deserved[0]; return {title:(m.n || "Somebody") + " says " + (m.s ? "robbed" : "deserved"), text:"One vote is not a jury. Get the others in here.", stamp:m.s ? "ROBBED" : "DESERVED"}; }
    if (!c.up) return {title:"Hung jury, " + to, text:p(["Nobody goes home until somebody switches.", "One more vote settles it. Who is still asleep?"]), stamp:"HUNG JURY"};
    if (c.up > 0) return {title:"Robbed, " + to, text:lo ? p(["The rest of the jury has no heart.", "It hurts, but it is official.", "Somebody call the police."]) : p(["Nobody argues with this one.", "All of them. Put the rim in jail."]), stamp:"ROBBED"};
    return {title:"Deserved, " + to, text:lo ? p([by + " has to live with it.", "Case closed. Move along.", "The jury has seen worse. Last week, from " + by + "."]) : p(["Not one vote for " + by + ". Not one.", "All of them. Cold world."]), stamp:"DESERVED"};
  };
  root.ROB = {clean, unit, word, need, miss, crime, lead, bet, night, mine, list, ok, pack, open, say, of, yards, hit, MOST, SAY, said, file, vote, shut, look:look_, join, count, final, side, tag, untag, STATS};
})(typeof window === "undefined" ? globalThis : window);
if (typeof module !== "undefined" && module.exports) module.exports = globalThis.ROB;
