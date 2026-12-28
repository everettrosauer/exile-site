/* House wars (/wars), the brain: up to 16 group chats on one wall. It stands on the brain of /rivals (rivals-brain.js, RV): a house is a side, with the same fair number (hits divided by heads, no picks is a zero, who
   was in at kickoff counts to the end) and the same rule of what a phone writes: only its own house, only numbers, never a person, an id or an invite code.
     A war     {id, sp:"nfl" | "nba", t, nm: its name, end: the last day of an NBA war (seconds), u: when name and end were written, H:{hash: house}, X:{hash: when it was thrown out}, bd:{board:[name, first, shut, last]}}
     A house   a side of RV plus g: full houses in a row, for the fire on the crest
     WAR.pack(w) open(text) join(mine, theirs) link(w) unlink(hash)       one war, one text. 16 houses and 22 boards stay under 11,000 letters, a room takes 16,000 when they are locked
     WAR.start(o) enter(w, me, t) report(w, h, rep) leave(w, h, t) throw_(w, h, t)      the few things that can be changed
     WAR.run(w, now)      the whole war, worked out from the start every time, so every phone comes to the same end:
       on    the houses on the wall, the best first      sea   the exiled ones, still playing      late   starts with the next board      off   took their crest down, or thrown out
       cur   the board that is open or running: {id, name, first, shut, last, left, v:{hash: numbers}, low:[who would fall right now], pre, live, wait, few}
       log   the boards that are done: {id, name, rank, v, out:[who fell], back: who climbed up again, win, before:[who was on the wall], few} or {none:true} when nobody picked
       win   the one that is left
     WAR.say(w, R, me, now)   the one sentence under the wall      WAR.row(w, me, now)   the same for /group and /knockout
   The rules: four houses or more: the worst one falls after every board. A long wall loses more than one, so that three are left for the last board. Even? More people who picked, then who was here first.
   Three or fewer: nobody falls, all boards count together. Once, when only three are left or right before the last board, the best one in the water climbs up again. After the last board one house is left.
   A house that comes after the kickoff starts with the next board. A board nobody picked does not count. A board closes 36 hours after its last game: after that nobody can change it.
   The second half is what pages share: the store and the live link (RV.shelf) and the row on /group and /knockout (RV.door asks for it). */
(function(){
  "use strict";
  const RV = window.RV, WAR = window.WAR = {MOST:16, BOARDS:24, NAME:22, CLOSE:36 * 3600, BEAT:3600 /* the same numbers again are only worth a letter once an hour: a room takes 6,000 changes */}, J = JSON.stringify, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, when = v => int(v, 1.6e9, 4e9), DAY = 86400, n36 = n => Math.round(n).toString(36), p36 = s => /^-?[0-9a-z]{1,8}$/.test(s) ? parseInt(s, 36) : NaN;
  const first = (a, b) => a.at - b.at || (a.h < b.h ? -1 : 1), HASH = /^[0-9a-z]{4,12}$/, ROUND = {wc:19, div:20, conf:21, sb:22}, num = RV.num, W10 = "No,One,Two,Three,Four,Five,Six,Seven,Eight,Nine,Ten".split(","), word = n => W10[n] || String(n), low = t => t.charAt(0).toLowerCase() + t.slice(1), many = (n, one, more) => n + " " + (n === 1 ? one : more || one + "s");
  WAR.names = (w, L, max) => { const a = L.map(h => WAR.nameOf(w, h)), k = max && a.length > max ? a.slice(0, max - 1).concat((a.length - max + 1) + " more") : a; return k.length < 2 ? k.join("") : k.slice(0, -1).join(", ") + " and " + k[k.length - 1]; };
  WAR.nameOf = (w, h) => w.X[h] ? "A thrown out house" : w.H[h] ? w.H[h].n : "A house"; WAR.ord = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");

  /* ---------- the text all phones share ----------
     [1, id, sp, t, name, end, u, [house...], [[hash, when]...], [[board, name, first, shut, last]...]]      times count from t, the numbers of a board are one short word: "board.k.members.r.m.p.h.o.f", all in base 36 */
  const goneAt = WAR.goneAt = (w, h) => { const s = w.H[h], a = s && s.r[1] ? s.r[0] : 0, b = w.X[h] || 0; return a && b ? Math.min(a, b) : a || b; };
  /* only what every phone would keep: 16 houses, the first ones to come. A thrown out one stays without its name when it has played, or an old board would end differently */
  const tidy = w => { const L = Object.values(w.H).sort(first), keep = L.filter(s => !w.X[s.h]).slice(0, WAR.MOST).concat(L.filter(s => w.X[s.h] && Object.keys(s.w).length).slice(0, 8)), B = RV.ids(w); w.H = {}; keep.sort(first).forEach(s => { if (w.X[s.h]) s.n = "?"; w.H[s.h] = s; }); B.slice(0, -WAR.BOARDS).forEach(b => { delete w.bd[b]; });
    /* boards from long ago only need their numbers, not when they were written */ B.slice(-WAR.BOARDS, -4).forEach(b => keep.forEach(s => { const o = s.w[b]; if (o && o.r){ o.r = [w.bd[b][1], Math.max(o.k ? o.k[1] : o.r[1], o.r[2])].concat(o.r.slice(2)); o.k = null; } })); return w; };
  WAR.pack = w0 => {
    const w = tidy(Object.assign({}, w0, {H:Object.assign({}, w0.H), bd:Object.assign({}, w0.bd)})), B = RV.ids(w), at = x => x ? x - w.t : 0;
    const one = s => [s.h, s.n, s.c, s.m, at(s.at), at(s.u), at(s.r[0]), s.r[1], s.g || 0, ...B.map((b, i) => { const o = s.w[b]; return o && (o.k || o.r) ? [i, o.k ? at(o.k[0]) : 0, o.k ? o.k[1] : 0].concat(o.r ? [at(o.r[0])].concat(o.r.slice(1)) : []).map(n36).join(".") : ""; }).filter(Boolean)];
    return J([1, w.id, w.sp, w.t, w.nm, w.end || 0, w.u, Object.values(w.H).sort(first).map(one), Object.keys(w.X).sort().slice(0, 40).map(h => [h, w.X[h]]), B.map(b => [b, w.bd[b][0], at(w.bd[b][1]), at(w.bd[b][2]), at(w.bd[b][3])])]);
  };
  WAR.open = text => {
    if (typeof text !== "string" || text.length > 40000) return null; let x; try { x = JSON.parse(text); } catch (_) { return null; } if (!Array.isArray(x) || x[0] !== 1 || typeof x[1] !== "string" || !/^[0-9a-z]{6}$/.test(x[1]) || (x[2] !== "nfl" && x[2] !== "nba") || !when(x[3]) || !when(x[6]) || ![7, 8, 9].every(i => Array.isArray(x[i]))) return null;
    const T = x[3], w = {id:x[1], sp:x[2], t:T, nm:RV.clean(x[4], 24) || "House wars", end:when(x[5]) ? x[5] : 0, u:x[6], H:{}, X:{}, bd:{}}, B = x[9].map(b => Array.isArray(b) && b.length === 5 && RV.okB([b[0], b[1], b[2] + T, b[3] + T, b[4] + T]) ? b : null); B.forEach(b => { if (b) w.bd[b[0]] = [RV.clean(b[1], 24), b[2] + T, b[3] + T, b[4] + T]; });
    x[8].slice(0, 40).forEach(q => { if (Array.isArray(q) && HASH.test(q[0]) && when(q[1])) w.X[q[0]] = q[1]; });
    x[7].slice(0, 40).forEach(q => {
      if (!Array.isArray(q) || q.length < 9) return; const [h, n, c, m, at, u, rt, ro, g, ...R] = q, nm = RV.clean(n, WAR.NAME); if (!HASH.test(h) || !nm || typeof c !== "string" || !/^[0-9a-z]{1,8}$/.test(c) || !int(m, 1, 999) || !int(at, -9e8, 9e8) || !int(u, -9e8, 9e8) || !when(at + T) || !when(u + T)) return; const s = {h, n:nm, c, m, at:at + T, u:u + T, r:rt && when(rt + T) ? [rt + T, ro ? 1 : 0] : [0, 0], g:int(g, 0, 99) ? g : 0, w:{}};
      R.slice(0, WAR.BOARDS).forEach(t => { const v = String(t).split(".").map(p36), b = B[v[0]]; if (!b || v.some(isNaN) || (v.length !== 3 && v.length !== 9)) return; const o = {k:v[2] ? [v[1] + T, v[2]] : null, r:null}; if (v.length === 9){ const r = [v[3] + T].concat(v.slice(4)); if (RV.okR(r)) o.r = r; } if (o.k && !(when(o.k[0]) && int(o.k[1], 1, 999))) o.k = null; if (o.k || o.r) s.w[b[0]] = o; }); w.H[h] = s;
    }); return Object.keys(w.H).length ? tidy(w) : null;
  };
  WAR.start = o => ({id:RV.newId(), sp:o.sp === "nba" ? "nba" : "nfl", t:o.t, nm:RV.clean(o.name, 24) || "House wars", end:o.sp === "nba" ? o.end || 0 : 0, u:o.t, H:{}, X:{}, bd:{}});
  WAR.live = w => Object.values(w.H).filter(s => !goneAt(w, s.h)); WAR.tag = (w, gid) => gid ? RV.tag(w.id, gid) : "";
  /* hangs a crest on the wall. "in": it hangs there already. "back": it was taken down and hangs again. "full" and "no": no room, or thrown out */
  WAR.enter = (w, me, t) => { const h = WAR.tag(w, me.gid), had = w.H[h]; if (w.X[h]) return "no"; if (had){ if (!had.r[1]) return "in"; had.r = [Math.max(t, had.r[0] + 1), 0]; return "back"; } if (WAR.live(w).length >= WAR.MOST) return "full"; const s = RV.fresh(w.id, me, t); s.n = RV.clean(s.n, WAR.NAME); s.g = me.g || 0; w.H[h] = s; return "ok"; };
  WAR.leave = (w, h, t) => { if (w.H[h]) w.H[h].r = [Math.max(t, w.H[h].r[0] + 1), 1]; }; WAR.throw_ = (w, h, t) => { if (w.H[h] && !w.X[h]) w.X[h] = t; }; WAR.call = (w, name, t) => { const n = RV.clean(name, 24); if (n && n !== w.nm){ w.nm = n; w.u = Math.max(t, w.u + 1); } };

  /* ---------- two phones know something different: together, in any order, any number of times, they come to the same text ---------- */
  const bigger = (x, y) => J(x) > J(y) ? x : y;
  WAR.join = (mine, theirs) => {
    if (!theirs || !mine || mine.id !== theirs.id) return mine || theirs; const w = {id:mine.id, sp:theirs.sp, t:Math.min(mine.t, theirs.t), H:{}, X:{}, bd:{}}; const hd = x => ({nm:x.nm, end:x.end, u:x.u}), a = hd(mine), b = hd(theirs); Object.assign(w, a.u === b.u ? bigger(a, b) : a.u > b.u ? a : b);
    [mine, theirs].forEach(f => { Object.keys(f.bd).forEach(b => { w.bd[b] = w.bd[b] ? bigger(w.bd[b], f.bd[b]) : f.bd[b]; }); Object.keys(f.X).forEach(h => { w.X[h] = w.X[h] ? Math.min(w.X[h], f.X[h]) : f.X[h]; }); });
    new Set(Object.keys(mine.H).concat(Object.keys(theirs.H))).forEach(h => { const a = mine.H[h], b = theirs.H[h]; w.H[h] = a && b ? Object.assign(RV.both(a, b), {g:a.u === b.u ? Math.max(a.g, b.g) : a.u > b.u ? a.g : b.g}) : a || b; }); return WAR.open(WAR.pack(w)) || mine;
  };

  /* ---------- the calendar: how many boards come after this one. All phones have to agree, so it only looks at the name of the board. Football has 22 rounds with the Super Bowl, basketball plays Monday, Wednesday, Friday and Sunday ---------- */
  const nth = b => { const m = /^nfl\d\d-(w?)(\w+)$/.exec(b); return !m ? 0 : m[1] && +m[2] ? +m[2] : ROUND[m[1] + m[2]] || 0; }, noon = d => Date.parse(d + "T12:00:00Z") / 1000, dayOf = b => { const m = /(\d{4}-\d\d-\d\d)$/.exec(b); return m ? noon(m[1]) : 0; }, plays = t => [0, 1, 3, 5].includes(new Date(t * 1000).getUTCDay());
  WAR.left = (w, b) => { if (w.sp === "nfl"){ const n = nth(b); return n ? Math.max(0, 22 - n) : 1; } let n = 0; for (let t = dayOf(b) + DAY; t && t <= w.end; t += DAY) if (plays(t)) n++; return n; };
  WAR.sunday = d => { let t = noon(d); while (new Date(t * 1000).getUTCDay()) t += DAY; return t; };      /* "This week" ends with this Sunday */
  /* how many crests come down after a board. n on the wall, left boards after it. Never more than a third of them in one night */
  WAR.falls = (n, left) => n < 4 || !left ? 0 : Math.min(n - 3, Math.max(1, Math.min(Math.ceil((n - 3) / left), Math.floor(n / 3))));
  WAR.closes = (w, b) => { const B = w.bd[b], next = RV.ids(w).map(x => w.bd[x][1]).filter(t => t > B[1]); return Math.min(B[3] + WAR.CLOSE, ...next); };

  /* ---------- the war from its first board to now ---------- */
  WAR.run = (w, now) => {
    const all = Object.values(w.H).sort(first), R = {on:[], sea:[], late:[], off:all.filter(s => goneAt(w, s.h)).map(s => s.h), log:[], cur:null, win:null, sum:{}, used:false}, seen = new Set(); let on = [], sea = [];
    const S = h => w.H[h], sum = (h, x) => { const a = R.sum[h] || [0, 0]; return x ? [a[0] + x.h, a[1] + x.m] : a; }, avg = a => a[1] ? a[0] / a[1] : 0, order = (L, val, v) => L.slice().sort((a, b) => { const d = Math.round((val(b) - val(a)) * 1e6); return d || (v ? v[b].p - v[a].p : 0) || first(S(a), S(b)); });
    for (const b of RV.ids(w)){
      const [name, start, shut, last] = w.bd[b], here = h => { const g = goneAt(w, h); return !g || g > last; }, left = WAR.left(w, b), closed = now > WAR.closes(w, b);
      all.forEach(s => { if (!seen.has(s.h) && s.at < start){ seen.add(s.h); on.push(s.h); } }); on = on.filter(here); sea = sea.filter(here); const play = on.concat(sea); if (!play.length) continue;
      const v = {}; play.forEach(h => { v[h] = RV.tally(S(h), b, closed, shut, now); }); if (closed && !play.some(h => v[h].p)){ R.log.push({id:b, name, none:true, last}); continue; }
      const few = on.length < 4, val = few ? h => avg(sum(h, v[h])) : h => v[h].avg, pre = now < start && !play.some(h => v[h].f), rank = pre ? order(on, h => v[h].p / v[h].m) : order(on, val, v), n = WAR.falls(on.length, left), out = n ? rank.slice(-n) : [], done = h => v[h].f, looked = h => done(h) || !!(S(h).w[b] && S(h).w[b].k);
      /* Decided before everybody has looked: hits only go up. Whoever is last with everything counted stays last. The best one of the water, or of the last night, has to be out of reach */
      const best = few ? h => avg(sum(h, Object.assign({}, v[h], {h:v[h].h + v[h].o}))) : h => (v[h].h + v[h].o) / v[h].m, top = (L, f, g) => !L.length || (done(L[0]) && L.slice(1).every(h => done(h) || (looked(h) && g(h) < f(L[0]) - 1e-9))), swim = order(sea.filter(h => v[h].p), h => v[h].avg, v), climb = left && !R.used && sea.length && (on.length - n === 3 || left === 1);
      const sure = play.some(done) && (!left ? top(rank, val, best) : (n ? out.every(done) && rank.every(looked) : rank.every(done)) && (!climb || top(swim, h => v[h].avg, h => (v[h].h + v[h].o) / v[h].m) && sea.every(looked)));
      if (!closed && !sure){ R.cur = {id:b, name, first:start, shut, last, left, v, low:pre ? [] : out, falls:n, pre, live:!pre && now < last + 4 * 3600 && !play.some(done), wait:play.some(done), few, rank}; on = rank; break; }
      const e = {id:b, name, last, left, rank, v, out, back:null, win:null, before:on.slice(), few, sum:{}}; play.forEach(h => { R.sum[h] = sum(h, v[h]); }); play.forEach(h => { e.sum[h] = avg(R.sum[h]); }); on = rank.filter(h => !out.includes(h));
      if (climb && swim.length){ R.used = true; e.back = swim[0]; sea = sea.filter(h => h !== e.back); on.push(e.back); } sea = out.slice().reverse().concat(sea); R.log.push(e); if (!left){ e.win = R.win = rank[0] || null; break; }
    }
    const off = h => goneAt(w, h); R.on = on.filter(h => !off(h)); R.sea = sea.filter(h => !off(h)); R.late = all.filter(s => !seen.has(s.h) && !off(s.h)).map(s => s.h); R.few = R.on.length < 4; R.last = R.log.filter(e => !e.none).pop() || null; if (R.cur){ R.cur.rank = R.cur.rank.filter(h => !off(h)); R.cur.low = R.cur.low.filter(h => !off(h)); } return R;
  };
  /* what stands under a crest right now: {n: the number, k: "in" (picks) | "avg" | "", p, m} */
  WAR.score = (w, R, h) => { const c = R.cur, v = c && c.v[h], e = R.last; if (v && c.pre) return {k:"in", n:v.p + "/" + v.m, p:v.p, m:v.m}; if (v) return {k:"avg", n:num(c.few && R.on.includes(h) && R.sum[h] ? (R.sum[h][0] + v.h) / (R.sum[h][1] + v.m) : v.avg), p:v.p, m:v.m}; if (e && e.v[h]) return {k:"avg", n:num(e.few ? e.sum[h] : e.v[h].avg), p:e.v[h].p, m:e.v[h].m}; return {k:"", n:"", p:0, m:w.H[h] ? w.H[h].m : 0}; };
  WAR.val = (R, h) => { const c = R.cur, v = c && c.v[h]; return !v ? 0 : c.few && R.on.includes(h) && R.sum[h] ? (R.sum[h][0] + v.h) / (R.sum[h][1] + v.m) : v.avg; };

  /* ---------- in words. {t: loud, s: under it, mood:"up" | "down" | ""}. me: my house, or null for somebody who only watches. next: "Week 17", the board that opens next ---------- */
  WAR.say = (w, R, me, now, next) => {
    const X = (t, s, mood) => ({t, s:s || "", mood:mood || ""}), N = h => WAR.nameOf(w, h), c = R.cur, i = me ? R.on.indexOf(me) : -1, v = c && me && c.v[me], sea = me && R.sea.includes(me), n = R.on.length, all = n + R.late.length;
    if (R.win) return R.win === me ? X("The wall is yours.", w.nm + " is over. Nobody knows ball like " + N(me) + ".", "up") : X(N(R.win) + " won.", w.nm + " is over. One house is left, and it is " + (me ? "not yours." : "theirs."), me ? "down" : "");
    if (me && goneAt(w, me)) return w.X[me] ? X("You got thrown out.", "Whoever started this war took your crest down.", "down") : X("Your crest is down.", "You left. The others are still at it.", "down");
    if (all < 2 && !R.log.length) return X(me ? "Your crest is up." : "One crest is up.", "Now it needs somebody to beat."); if (!c) return R.log.length ? X(sea ? "You are in the water." : me ? "Still on the wall." : many(n, "house") + " left.", (next || "The next board") + " decides who falls next.", sea ? "down" : me ? "up" : "") : X(many(all, "house") + " on the wall.", "It starts with " + (next || "the next board") + ".");
    if (me && R.late.includes(me)) return X("You start with the next board.", c.name + " was already on when you came.");
    if (c.pre){ if (!me) return X(many(n, "house") + " on the wall.", c.left ? c.falls ? (c.falls === 1 ? "The worst one falls" : "The worst " + low(word(c.falls)) + " fall") + " after " + c.name + "." : "All boards count together." : "After this one, one house is left."); const z = v ? v.m - v.p : 0; if (v && v.m === 1 && z) return X("Your house is empty.", "It is only you so far, and your 3 are missing.", "down"); return z ? X(z === v.m ? "Nobody in your house has picked." : z === 1 ? "One of you is costing you." : word(z) + " of you are costing you.", v.p + " of " + v.m + " are in. No picks is a zero for the whole house.", "down") : X("Your house is ready.", c.falls ? "Now hope " + (c.falls === 1 ? "somebody else is" : "others are") + " worse." : "Now it is on the players.", "up"); }
    if (c.wait) return X("Counting.", "Waiting for the last numbers of " + WAR.names(w, R.on.concat(R.sea).filter(h => c.v[h] && !c.v[h].f), 3) + "."); const V = h => WAR.val(R, h), gap = (a, b) => num(Math.abs(V(a) - V(b))), top = R.on[0];
    if (sea) return X("You are in the water.", R.used ? "Keep picking. The others can see your number." : "Keep picking. Before it ends, the best house down here climbs up again.", "down"); if (!me || i < 0) return X(N(top) + " leads by " + (R.on[1] ? gap(top, R.on[1]) : "a lot") + ".", c.low.length ? WAR.names(w, c.low, 3) + (c.low.length === 1 ? " hangs" : " hang") + " by a thread." : "");
    if (c.low.includes(me)){ const safe = R.on[R.on.length - c.low.length - 1]; return X("You hang by a thread.", safe ? (V(safe) - V(me) > .004 ? gap(safe, me) + " behind " + N(safe) + "." : "Same number as " + N(safe) + ", but they were faster.") : "", "down"); }
    if (!i) return X("Top of the wall.", R.on[1] ? (V(me) - V(R.on[1]) > .004 ? gap(me, R.on[1]) + " ahead of " + N(R.on[1]) + "." : "Even with " + N(R.on[1]) + ". The next hit leads.") : "", "up"); return X(WAR.ord(i + 1) + " of " + n + ".", V(top) - V(me) > .004 ? N(top) + " leads by " + gap(top, me) + "." : "Even with " + N(top) + ". The next hit leads.", "");
  };
  /* one line for other pages. hush: a result nobody has seen on this phone yet is not told here */
  WAR.row = (w, me, now, o) => { const R = WAR.run(w, now), e = R.last, hush = e && !((o || {}).seen || []).includes(e.id) && now < e.last + 7 * DAY, s = WAR.say(w, R, me, now, (o || {}).next), c = R.cur, i = R.on.indexOf(me); return {R, hush:!!hush, on:!!(c && c.live), pre:!!(c && c.pre), t:hush ? (e.win ? "One house is left" : e.few ? e.name + " is counted" : "A crest is about to fall") : c && !c.pre && i >= 0 && !c.wait ? WAR.ord(i + 1) + " of " + R.on.length + " houses" : s.t, s:hush ? "Watch the wall." : s.s, mood:hush ? "" : s.mood}; };

  /* ---------- what my own phone knows goes into my house. q: RV.rep(...) with seed and g ---------- */
  WAR.report = (w, h, q) => {
    const s = w.H[h]; if (!s || !q || goneAt(w, h)) return false; const b = q.b, old = b && (s.at >= b[2] || (w.sp === "nba" && w.end && dayOf(b[0]) > w.end) || (w.bd[b[0]] && q.t > WAR.closes(w, b[0]) && !!(s.w[b[0]] || {}).r) || q.t > b[4] + WAR.CLOSE), was = J([s, w.bd]), name = RV.clean(q.name, WAR.NAME) || s.n;
    if (q.g !== undefined && q.g !== s.g && q.t > s.u){ s.g = q.g; s.u = q.t; } RV.report({id:w.id, sp:w.sp, t:w.t, a:s, b:null, bd:w.bd}, "a", Object.assign({}, q, {name, b:old ? null : b}), WAR.BEAT); return J([s, w.bd]) !== was;
  };

  /* ---------- the long link: the whole war in the address, for when there is no live one ---------- */
  WAR.link = w => RV.sealed(WAR.pack(w)); WAR.unlink = u => { const t = RV.unsealed(u); return t && WAR.open(t); };

  /* ================================================================ what the pages share ================================================================ */
  if (!window.AR || !window.EX || !RV.shelf) return;
  const {el} = EX, {h, ico, store} = AR; Object.assign(WAR, RV.shelf("wars", "/wars", WAR));
  WAR.sec = RV.sec; WAR.fire = gid => window.CREST ? Math.min(99, (CREST.known(gid) || {}).fire || 0) : 0; WAR.me = g => ({gid:g.id, name:g.name, seed:RV.seedOf(g.id), m:g.players, g:WAR.fire(g.id)});
  WAR.house = (w, gid) => { const k = WAR.tag(w, gid); return gid && w.H[k] ? k : null; }; WAR.mine = (gid, sp) => WAR.all().filter(x => (!sp || x.f.sp === sp) && WAR.house(x.f, gid) && !goneAt(x.f, WAR.tag(x.f, gid)));
  /* my own answer of the function knockout goes into every war this group is in */
  WAR.tell = s => { const q = RV.rep(s, RV.sec()); if (!q) return false; let any = false; WAR.all().forEach(({id, r, f}) => { const k = f.sp === q.sp && WAR.house(f, q.gid); if (!k || goneAt(f, k)) return; if (!WAR.house(f, r.gid)) WAR.put(id, {gid:q.gid}); if (window.CREST){ q.seed = RV.seedOf(q.gid); q.g = WAR.fire(q.gid); } const was = r.t; WAR.edit(id, w => WAR.report(w, k, q)); if (WAR.rec(id).t !== was) any = true; }); return any; };
  /* a crest of a house, with its frame and its fire */
  WAR.crest = s => { const n = CREST.svg(s.c, {n:s.m, fire:s.g || 0}); n.style.setProperty("--k", (Number(n.getAttribute("viewBox").split(" ")[2]) / 120).toFixed(3)); return n; };
  /* the row on /group and /knockout, null when this group is in no war. RV.door puts it next to the fights of /rivals */
  WAR.rows = (gid, sp, next) => WAR.mine(gid, sp).filter(x => { const R = WAR.run(x.f, RV.sec()), e = R.last; return !R.win || (e && !(x.r.seen || []).includes(e.id)) || (e && RV.sec() < e.last + 3 * DAY); }).slice(0, 2).map(({id, r, f}) => { const k = WAR.house(f, gid), x = WAR.row(f, k, RV.sec(), {seen:r.seen, next:next && next[f.sp]}); return {id, url:WAR.url(id), c:f.H[k].c, m:f.H[k].m, g:f.H[k].g, others:x.R.on.filter(q => q !== k).slice(0, 2).map(q => [f.H[q].c, f.H[q].m]), t:x.t, s:x.s, nm:f.nm, on:x.on, mood:x.mood, hush:x.hush}; });
  const CSS = ".rvd-m.wrd{position:relative;isolation:isolate;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:0 11px;overflow:hidden;min-height:68px;padding:9px 14px 9px 10px;border-radius:22px;background:linear-gradient(100deg,rgba(255,138,43,.34),transparent 46%),repeating-linear-gradient(0deg,rgba(5,9,42,.55) 0 2px,transparent 2px 23px),repeating-linear-gradient(90deg,rgba(5,9,42,.5) 0 2px,transparent 2px 47px),linear-gradient(180deg,#2B3C9C,#19246B);box-shadow:inset 0 0 0 1px rgba(255,255,255,.18),0 4px 0 rgba(3,8,40,.8);color:#fff;text-decoration:none;transition:transform .1s}.wrd .rvd-t{padding:0}.wrd:active{transform:translateY(3px)}.wrd:focus-visible{outline:3px solid #fff;outline-offset:3px}.wrd__c{display:flex;align-items:center}.wrd__c svg{width:50px;height:50px;filter:drop-shadow(0 5px 4px rgba(3,7,40,.6))}.wrd__c svg+svg{width:32px;height:32px;margin-left:-12px}.wrd b{display:block;font:italic 900 1.2rem/1 var(--disp);text-transform:uppercase;overflow-wrap:anywhere}.wrd small{display:block;margin-top:4px;color:#E6ECFF;font:600 .86rem/1.3 var(--ui,Sora)}.wrd em{color:#FFD968;font-style:normal}.wrd .rvd-t{display:block;grid-column:auto;padding:0;background:none}.wrd .ico{width:22px;height:22px;stroke-width:3}.wrd.is-hush{animation:wrd-in 1.6s ease-in-out infinite alternate}@keyframes wrd-in{to{box-shadow:inset 0 0 0 2px #FFD25E,0 4px 0 rgba(3,8,40,.8)}}html.calm .wrd{animation:none!important}@media (prefers-reduced-motion:reduce){.wrd{animation:none!important}}";
  WAR.card = x => { if (!document.getElementById("wrd-css")){ const c = el("style", null, CSS); c.id = "wrd-css"; document.head.append(c); } const a = h("a", "rvd-m wrd" + (x.hush ? " is-hush" : ""), h("span", "wrd__c", CREST.svg(x.c, {n:x.m, fire:x.g}), ...x.others.map(([c, m]) => CREST.svg(c, {n:m, fire:0}))), h("span", "rvd-t", el("b", null, x.nm + ": " + low(x.t).replace(/^you\b/, "you").replace(/\.$/, "")), el("small", null, x.s)), ico("next")); a.href = x.url; return a; };
})();
