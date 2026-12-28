/* WATCH, the part that thinks: takes one game as film.js unpacks it (FILM.open) and turns every play into a scene for the stage, with its words, its place in the short version and the line of your man.
   No page, no drawing, no questions to anybody: tools/site/tests/watch/brain.mjs runs it alone.
     WB.list(film)             every play as a scene: {i, q, k, t, o, home, who, num, by, bnum, from, fnum, yards, w, scene, plain, was, now, say, v, secs}
     WB.short(list, secs)      what decided it, in the order it happened, not longer than secs (180)
     WB.his(film, list, ids)   only the plays these men were in
     WB.count(film, man, what, i)   how much he has after play i ("rushing yards"), null when nobody can count that from the plays
     WB.men(film)              the men worth a tap, the busiest first
   The yards of the stage: x to the right of the team that has the ball, y up the field, 0 is the goal line they walk to (watch-art.js says the rest) */
(function(root){
  "use strict";
  const RB = root.RB, FILM = root.FILM, K = FILM.K, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), abs = Math.abs, rnd = n => { const x = Math.sin(n * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); }, last = m => m ? m.last : "", pick = (n, L) => L[Math.floor(rnd(n) * L.length)], yd = n => abs(n) + (abs(n) === 1 ? " yard" : " yards"), up1 = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const own = n => n + (/s$/.test(n) ? "'" : "'s"), ORD = ["", "1st", "2nd", "3rd", "4th"], FT = .4333;

  /* ---------- one play, one scene ---------- */
  const nums = (f, s, not) => f.men.filter(m => m.s === s && m.num && !not.includes(m)).map(m => String(m.num));
  function base(f, q, i, me, them, off){
    const side = off === undefined ? q.s : off, seed = f.id + "." + i, r = rnd(i * 3.1 + 5);
    return {i, q, lg:f.lg, key:seed, g:f.id, t:f.T[side], o:f.T[1 - side], s:side, home:f.T[1], away:f.T[0], kits:true, who:me ? me.name : "", num:me ? String(me.num) : "", by:them ? them.name : "", bnum:them ? String(them.num) : "", from:"", fnum:"", me, them, mates:nums(f, side, [me]), foes:nums(f, 1 - side, [them]), yards:q.y || 0, was:q.was, now:q.after, plain:true, scene:{s:"", side:r < .5 ? -1 : 1, seed:"watch " + seed, dance:pick(i * 1.7, RB.DANCE)}, c:{left:q.sec}, hold:.2};
  }
  /* what stops him, when the feed only says how far he came */
  function how(q, r){ return q.out ? "out" : q.who && q.who.pos === "QB" && q.k === K.RUN && q.y > 3 && r < .7 ? "slide" : q.y <= 1 && q.k === K.RUN ? (r < .6 ? "pile" : "boom") : r < .34 ? "wrap" : r < .55 ? "boom" : r < .78 ? "gang" : "trip"; }
  function play(f, q){
    const i = q.i, d = q.dir, X = v => clamp(v * d, -25.5, 25.5), Y = v => d > 0 ? v - 100 : -v, L = Y(q.x1), r = rnd(i * 5.3 + 2), V = z => [X(z[0]), Y(z[1])], foe = 1 - q.s, loud = p => { p.plain = false; p.hold = 2.3; return p; }, td = (k, who, by, side, yards, from) => { const p = base(f, q, i, who, by, side); p.k = k; p.yards = Math.max(1, Math.round(yards)); if (from){ p.from = from.name; p.fnum = String(from.num); } const dance = p.scene.dance; p.scene = Object.assign(RB.scene({key:p.key, who:p.who, k, yards:p.yards}), {dance}); return loud(p); };
    let p; const w = {L};
    if (q.void || q.k === K.FLAG){ const g = q.pen; if (!g){ p = base(f, q, i, q.who, null); p.k = "flag"; p.w = w; p.scene.s = "huddle"; w.secs = p.secs = 2.5; return p; } const mine = g.s === q.s; p = base(f, q, i, mine ? g.who : null, mine ? null : g.who); p.k = "flag"; w.mine = mine; p.w = w; p.scene.s = "flag"; return p; }
    const got = q.after[foe] - q.was[foe];
    if (got === 2 && !q.td && (q.k === K.SACK || q.k === K.RUN || q.k === K.CATCH)) return td("safety", q.by, q.who, foe, 1);
    if (q.k === K.RUN || q.k === K.CATCH || q.k === K.SACK){
      if (q.td && q.lost) return td("fum", q.by, q.k === K.CATCH ? q.to : q.who, foe, d > 0 ? q.more : 100 - q.more); const c = q.k === K.CATCH, me = c ? q.to : q.who;
      if (q.td) return td(c ? "pass" : "run", me, null, q.s, q.y || abs(100 - (d > 0 ? q.x1 : 100 - q.x1)), c ? q.who : null);
      p = base(f, q, i, me, q.by); p.w = w; w.lose = q.fumble ? q.lost ? "theirs" : "ours" : ""; w.how = w.lose ? "boom" : how(q, r); const far = clamp(L + q.y, -109, -.4), x = X(q.end[0]);
      if (q.k === K.SACK){ p.k = p.scene.s = "sack"; w.e = [clamp(x, -4.5, 4.5), Math.min(far, L - 1.5)]; p.hold = .3; return p; }
      if (c){ p.k = p.scene.s = "catch"; p.from = q.who ? q.who.name : ""; p.fnum = q.who ? String(q.who.num) : ""; w.b = V(q.cut); w.b[1] = clamp(w.b[1], L - 4, 3); w.e = [q.out ? (x < 0 ? -26.4 : 26.4) : x, far]; if (q.out) w.b[0] = clamp(w.b[0], -24, 24); w.air = w.b[1] - L; if (far - w.b[1] < -2 && !w.lose) w.e[1] = Math.max(far, w.b[1] - 4); return p; }
      p.k = p.scene.s = "run"; w.qb = !!q.who && q.who.pos === "QB"; w.b = [clamp(X(q.gap[0]), -11, 11), L]; w.e = [q.out ? (x < 0 ? -26.4 : 26.4) : q.y < 6 ? clamp(x, w.b[0] - 3.5, w.b[0] + 3.5) : x, far]; return p;
    }
    if (q.k === K.MISS){ const away = !q.to; p = base(f, q, i, away ? q.who : q.to, q.by); p.w = w; p.k = p.scene.s = "miss"; if (!away && q.who){ p.from = q.who.name; p.fnum = String(q.who.num); } w.b = V(q.cut); w.b[1] = clamp(w.b[1], L + 1, 6); w.kind = away ? "away" : q.by ? "swat" : "far"; return p; }
    if (q.k === K.PICK){ if (q.td) return td("int", q.by, q.who, foe, q.ret || 1); p = base(f, q, i, q.to, q.by); p.w = w; p.k = p.scene.s = "pickoff"; p.from = q.who ? q.who.name : ""; p.fnum = q.who ? String(q.who.num) : ""; w.b = V(q.cut); w.b[1] = clamp(w.b[1], L + 1, 8); w.e = [clamp(X(q.end[0]), -24, 24), clamp(Y(q.x2), -108, 8)]; w.air = w.b[1] - L; w.how = how(Object.assign({}, q, {k:-1, y:9, out:false}), r); p.hold = .4; return p; }
    if (q.k === K.KICK || q.k === K.PUNT){
      if (q.td) return td(q.k === K.KICK ? "kickoff" : "punt", q.to || q.by, q.who, foe, Math.max(q.ret, 1)); p = base(f, q, i, q.who, q.to); p.w = w; p.k = q.k === K.KICK ? "kickoff" : "punt"; p.scene.s = q.bad && q.k === K.PUNT ? "blocked" : "boot"; w.tee = q.k === K.KICK; w.b = V(q.cut); w.b = [clamp(w.b[0], -20, 20), clamp(w.b[1], L + 8, 7)]; w.end = q.bad ? "block" : q.touch ? "touch" : q.fair ? "fair" : q.to && q.ret > 0 ? "run" : q.out ? "out" : q.to ? "fair" : "touch";
      if (w.end === "out") w.b[0] = w.b[0] < 0 ? -27 : 27; w.e = w.end === "run" ? [q.out ? (X(q.end[0]) < 0 ? -26.4 : 26.4) : clamp(X(q.end[0]), -24, 24), clamp(w.b[1] - q.ret, -108, 8)] : w.b.slice(); w.how = how(Object.assign({}, q, {k:-1, y:9}), r); return p;
    }
    if (q.k === K.GOAL){ p = base(f, q, i, q.who, null); p.k = "fg"; p.w = w; p.yards = q.y; p.scene.s = "kick"; p.bad = q.bad; if (!q.bad){ p.plain = false; p.hold = 1.15; } return p; }
    p = base(f, q, i, q.who, null); p.w = w; p.k = q.k === K.SPIKE ? "spike" : "knee"; p.scene.s = q.k === K.SPIKE ? "spiked" : "knee"; return p;
  }
  function shot(f, s){
    const block = !s.good && s.by, p = block ? base(f, s, s.i, s.by, s.who, s.by.s) : base(f, s, s.i, s.who, s.by && s.by.s !== s.s ? s.by : null, s.s), far = Math.hypot(s.x, s.y); p.yards = 0; p.feet = s.feet; p.miss = !s.good && !block; p.k = block ? "block" : s.free ? "ft" : s.pts === 3 ? "three" : s.kind === 2 ? "dunk" : s.kind === 1 || s.kind === 4 ? "layup" : "jumper"; if (s.good && s.by) p.from = s.by.name; p.scene.s = p.k;
    if (s.seen && (p.k === "three" || p.k === "jumper")){ let x = s.x * FT, y = -Math.max(s.y, 1) * FT; const D = Math.hypot(x, y), least = p.k === "three" ? 10.2 : 3.6; if (D < least){ x *= least / D; y *= least / D; } p.at = [clamp(x, -10.4, 10.4), clamp(y, -30, -.5)]; } p.far = far; p.hold = .15; return p;
  }

  /* ---------- the words: one line under the picture, true first, funny when it earned it ---------- */
  const WAY = {1:"around the left side", 2:"to the left", 3:"up the middle", 4:"up the middle", 5:"up the middle", 6:"to the right", 7:"around the right side"};
  function words(f, p){
    const q = p.q, i = p.i, w = last(q.who), t = last(q.to), b = last(q.by), y = q.y;
    if (f.lg === "nba"){
      const n = last(q.who) || "Somebody"; if (p.k === "block") return pick(i, [b + " says no to " + n + ".", b + " sends it back on " + n + ".", "Not today, " + n + ". " + b + " with the block."]); if (p.k === "ft") return n + (q.good ? pick(i, [" makes the free throw.", " at the line. Good."]) : pick(i, [" misses the free throw.", " at the line. No."])); const from = q.feet > 4 ? " from " + q.feet + " feet" : "", help = q.good && b ? " " + b + " with the pass." : "";
      if (q.sec === 0 && q.good) return n + " at the buzzer. Good!" + help; if (!q.good) return p.k === "dunk" ? n + " goes up to dunk it. The rim says no." : p.k === "layup" ? n + " at the rim. Rolls out." : p.k === "three" ? n + " for three" + from + ". " + pick(i, ["No.", "Off the rim.", "Not that one."]) : n + from + ". " + pick(i, ["No good.", "Off the rim.", "Misses."]);
      return (p.k === "dunk" ? pick(i, [n + " slams it.", n + " dunks it. Hard.", "Mind your head. " + n + " dunks it."]) : p.k === "layup" ? pick(i, [n + " gets all the way there.", n + " lays it in.", n + " at the rim. Good."]) : p.k === "three" ? (q.feet >= 28 ? n + " from " + q.feet + " feet. That is a long walk." : pick(i, [n + " for three" + from + ". Good.", "Three for " + n + from + "."])) : pick(i, [n + from + ". Good.", n + " hits it" + from + "."])) + help;
    }
    const sure = FILM.say(q); if (q.void || q.k === K.FLAG){ const g = q.pen; return g ? "Flag. " + up1(g.what.toLowerCase()) + (g.who ? " on " + g.who.last : " on " + g.t) + (g.y ? ", " + yd(g.y) : "") + "." + (q.void && q.k !== K.FLAG ? " That one does not count." : "") : sure; } if (q.td || q.fumble || p.k === "safety") return sure; const first = q.first ? pick(i * 2.3, [" First down.", " Move the sticks.", " First down."]) : "", stop = q.down >= 3 && !q.first ? " Not enough." : "";
    if (q.k === K.RUN) return y < 0 ? pick(i, [w + " runs into a wall. " + yd(y) + " back.", w + " goes the wrong way. Loses " + yd(y) + "."]) : y === 0 ? pick(i, [w + " runs into a wall. Nothing.", w + " finds no way through. No gain."]) : y >= 20 ? pick(i, [w + " is loose! " + yd(y) + ".", "Goodbye. " + w + " for " + yd(y) + "."]) + first : (p.w && p.w.qb && y > 2 ? w + " keeps it himself. " + yd(y) + "." : w + " " + (WAY[q.lane] || "with the ball") + ", " + yd(y) + ".") + (first || stop);
    if (q.k === K.CATCH) return y < 0 ? w + " to " + (t || "somebody") + ", and it loses " + yd(y) + "." : y === 0 ? w + " to " + (t || "somebody") + ". Nowhere to go." : (y >= 25 ? pick(i, [w + " goes deep. " + (t || "He") + " has it! " + yd(y) + ".", t + " is all alone back there. " + yd(y) + "."].slice(0, t ? 2 : 1)) : w + " to " + (t || "somebody") + ", " + yd(y) + ".") + (first || stop);
    if (q.k === K.MISS) return !t ? pick(i, [w + " throws it away.", w + " to nobody."]) : b ? pick(i, [b + " gets a hand on it.", b + " swats it away from " + t + "."]) : pick(i, [w + " and " + t + " do not find each other.", "Too far for " + t + ".", w + " to " + t + ". Incomplete."]); if (q.k === K.SPIKE) return w + " spikes it to stop the clock."; if (q.k === K.KNEEL) return w + " takes a knee.";
    if (q.k === K.SACK) return b ? pick(i, [b + " gets " + w + ". " + yd(y) + " back.", w + " never saw " + b + ". " + yd(y) + " lost.", b + " sacks " + w + ", " + yd(y) + " lost."]) : w + " goes down, " + yd(y) + " lost.";
    if (q.k === K.PICK) return pick(i, ["Wrong shirt! " + (b || "Somebody") + " picks off " + w + ".", (b || "Somebody") + " says thank you. Picked off!"]) + (q.ret > 9 ? " He takes it back " + yd(q.ret) + "." : "");
    if (q.k === K.GOAL) return w + " from " + yd(y) + (q.bad ? pick(i, [". Wide. No good.", ". No good."]) : y >= 50 ? ". That is a long way. Good!" : ". Good!"); return sure;
  }
  /* the lead is only talked about when it changes hands. A touchdown whose kick turns it again says nothing: nobody knows yet */
  const flip = (f, p) => { const sg = n => Math.sign(n[0] - n[1]), a = sg(p.was), b = sg(p.now); if (!(p.was[0] + p.was[1]) || a === b || (p.now2 && sg(p.now2) !== b)) return ""; if (!b) return " All even."; const t = f.T[b > 0 ? 0 : 1], c = window.ART && ART.team(t, f.lg); return " " + ((c && c.nick) || t) + (a ? " take the lead." : " are in front."); };
  /* "3rd and 8 at the BAL 35" */
  const yard = (f, x) => x === 50 ? "midfield" : x < 50 ? "the " + f.T[1] + " " + x : "the " + f.T[0] + " " + (100 - x), spot = (f, q) => q.down ? ORD[q.down] + " and " + ((q.dir > 0 ? 100 - q.x1 : q.x1) <= q.dist ? "goal" : q.dist) : q.k === K.KICK ? "Kickoff" : "";

  /* ---------- how much a play counts, and how long it runs ---------- */
  const SECS = {run:4, catch:4.6, miss:3.9, sack:4.6, pickoff:5.4, kickoff:6, punt:6, fg:5.4, flag:3.1, knee:2.5, spike:2.4, three:3.4, jumper:3.2, layup:3.1, dunk:3.9, ft:3.2, block:3.4, safety:5.5};
  function weigh(f, p, n){
    const q = p.q, gap = abs(q.was[0] - q.was[1]), late = q.q >= 4, close = gap <= (f.lg === "nba" ? 6 : 8);
    if (f.lg === "nba"){ const lead = q.was[0] - q.was[1], after = q.after[0] - q.after[1], turn = lead * after < 0 || (after === 0) !== (lead === 0); let v = {dunk:46, block:27, three:28, layup:12, jumper:12, ft:3}[p.k] || 10; if (p.miss) v = 3; if (q.good && turn) v += late ? 60 : 14; if (late && close) v += (q.sec <= 120 ? 48 : 16) * (p.miss ? .6 : 1); if (q.sec <= 2 && q.good && p.k !== "ft") v += 50; if (q.feet >= 28 && q.good) v += 14; if (p.i === n - 1 && !p.miss) v += 60; if (p.i === 0) v += 40; return v + rnd(p.i) * 6; }
    if (p.k === "xp") return 0; let v = {run:6, catch:9, miss:3, sack:30, pickoff:130, punt:4, kickoff:3, fg:60, flag:2, knee:1, spike:2}[p.k] || 160; if (q.pts) v = 200; if (q.lost) v = Math.max(v, 130); if (q.k === K.GOAL && q.bad) v = 120; if (!q.void && q.k <= K.CATCH) v += Math.max(0, q.y - 8) * 2.2 + (q.first && q.down >= 3 ? 14 : 0); if (q.down === 4 && q.k <= K.SACK && !q.void) v += 70; if (q.k === K.SACK && q.down >= 3) v += 16; if ((q.k === K.KICK || q.k === K.PUNT) && q.ret >= 30) v += q.ret * 1.4; if (late && close) v += q.sec <= 180 ? 34 : 10; if (p.i === 0) v += 90; return v + rnd(p.i) * 4;
  }
  function list(f, o){
    const L = []; (f.lg === "nba" ? f.shots : f.plays).forEach((q, i, all) => { const p = f.lg === "nba" ? shot(f, q) : play(f, q); p.say = up1(words(f, p)); p.v = weigh(f, p, all.length); if (f.lg === "nba") p.plain = !!p.miss || !(/^(three|dunk|block)$/.test(p.k) || p.v >= 26); p.secs = p.secs || (p.plain || f.lg === "nba" ? (SECS[p.k] || 4) + (p.w && p.w.lose ? 1 : 0) + clamp((abs(q.y || 0) - 12) * .05, 0, 1.4) : p.k === "fg" ? 5.6 : 7.6); L.push(p);
      /* the kick after a touchdown is a picture of its own, when somebody wants every play */
      if (f.lg !== "nba" && q.td && q.pts === 7 && !(o && o.xp === false)){ const s = q.after[0] - q.was[0] > 0 ? 0 : 1, x = base(f, q, i, null, null, s), mid = q.was.slice(); mid[s] += 6; p.now2 = mid; x.k = "xp"; x.extra = true; x.key += "x"; x.scene.s = "kick"; x.scene.seed += "x"; x.yards = 33; x.w = {L:-15}; x.was = mid; x.now = q.after; x.say = pick(i, ["The kick is good.", "And the kick. Good."]); x.v = 0; x.secs = 3.6; x.plain = true; L.push(x); } }); L.forEach(p => { p.say += flip(f, p); }); return L;
  }
  function short(L, secs){
    const all = L.filter(p => !p.extra); let left = secs || 180; const take = new Set(); if (!all.length) return []; const must = all.filter(p => f_(p)); (must.length ? must : []).sort((a, b) => b.v - a.v).forEach(p => { if (left - p.secs > 0){ take.add(p); left -= p.secs; } });
    all.slice().sort((a, b) => b.v - a.v).forEach(p => { if (!take.has(p) && p.v > 8 && left - p.secs > 0){ take.add(p); left -= p.secs; } }); const last_ = all[all.length - 1]; if (last_.lg !== "nba") take.add(last_); return all.filter(p => take.has(p));
  }
  const f_ = p => p.lg === "nba" ? false : p.q.pts > 0 || p.i === 0;

  /* ---------- your men ---------- */
  const fold = s => RB.key(s), same = (m, x) => !!m && !!x && ((x.id && String(m.id) === String(x.id)) || fold(m.name) === fold(x.name));
  const find = (f, x) => f.men.find(m => same(m, x)) || null;
  function his(f, L, men){ const set = men.map(x => find(f, x)).filter(Boolean), S = new Set(); set.forEach(m => (f.lg === "nba" ? f.shots.filter(s => s.who === m || s.by === m) : FILM.his(f, m)).forEach(q => S.add(q.i))); return L.filter(p => !p.extra && S.has(p.i)); }
  /* What a line counts, in the words of the board. Only what the plays really say: no rebounds, no fantasy points */
  const COUNT = [[/^(?:rushing|rush) (?:yards|yds)$/, s => s.runY], [/^(?:receiving|rec) (?:yards|yds)$/, s => s.recY], [/^(?:passing|pass) (?:yards|yds)$/, s => s.passY], [/^(?:catches|receptions|recs)$/, s => s.rec], [/^(?:completions)$/, s => s.cmp], [/^(?:pass(?:ing)? attempts|throws)$/, s => s.att], [/^(?:rush(?:ing)? attempts|carries|runs)$/, s => s.car], [/^(?:passing|pass) (?:tds|touchdowns)$/, s => s.passTD], [/^(?:rush(?:ing)? (?:\+|and|&) rec(?:eiving)? (?:yards|yds)|total yards|scrimmage yards)$/, s => s.runY + s.recY], [/^(?:tds|touchdowns|rush(?:ing)? (?:\+|and|&) rec(?:eiving)? (?:tds|touchdowns))$/, s => s.runTD + s.recTD], [/^(?:interceptions|picks thrown|ints)$/, s => s.int], [/^(?:sacks)$/, s => s.sacks], [/^(?:field goals|field goals made)$/, s => s.fg]],
    HOOP = [[/^(?:points|pts)$/, s => s.pts], [/^(?:threes|3s|3 pointers|threes made|3 pointers made)$/, s => s.tp], [/^(?:assists|asts?)$/, s => s.ast], [/^(?:blocks|blks?)$/, s => s.blk], [/^(?:points (?:\+|and|&) assists|pts (?:\+|and|&) asts?)$/, s => s.pts + s.ast], [/^(?:free throws|free throws made)$/, s => s.ft]];
  function count(f, x, what, i){ const m = find(f, x), k = String(what || "").toLowerCase().replace(/-/g, " ").replace(/\s+/g, " ").trim(), r = (f.lg === "nba" ? HOOP : COUNT).find(c => c[0].test(k)); if (!m || !r) return null; const cut = i === undefined ? {} : f.lg === "nba" ? {shots:f.shots.slice(0, i + 1)} : {plays:f.plays.slice(0, i + 1)}; return r[1](FILM.sum(Object.assign({}, f, cut), m)); }
  function men(f){ return f.men.map(m => ({m, n:f.lg === "nba" ? f.shots.filter(s => s.who === m).length : FILM.his(f, m).filter(q => q.k !== K.PUNT && q.k !== K.GOAL).length})).filter(x => x.n > 1 && x.m.num).sort((a, b) => b.n - a.n).map(x => x.m); }
  root.WB = {list, short, his, count, men, find, words, spot, yard, base, rnd, SECS, own}; if (typeof module !== "undefined" && module.exports) module.exports = root.WB;
})(typeof window !== "undefined" ? window : globalThis);
