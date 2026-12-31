/* The tape of a robbery: when each one of them really fell. "He had 20 with 2:52 left. Then nothing." The film (rob-film.js) runs its clock by it, /robbed lays it out as evidence.
   It comes out of the film room (sports, a=film: every shot of an NBA game, every play of an NFL game), so nothing in it is a guess. When it does not add up to what he had, there is no tape.
     ROB.taped(c)          is it a number the film room writes down? Points, assists, threes, yards, catches. Rebounds are not in it
     ROB.tape(c, d)        d: the answer of the film room. {l: [[second of the game, how many, what it was]…], end, per}, or null
     ROB.fall(c, tp, 12)   for a film that drops at most twelve balls: {had, at: [the second of every ball], x: the second it went over the line (an under), end, per}
     ROB.clue(c, tp)       ["He had 20 with 2:52 left.", "Then nothing."]
     ROB.clock(lg, s, end) {q: 4, sign: "4th", t: "2:52", left: 172}
     ROB.ride(c, tp)       for a team that had to win by some points: {pts: [[second, lead]…], x: the second the bet died for good, was, to, how, held: how many seconds it was winning}. The lead of "lose by" is what they are behind
     ROB.judge(c, tp)      what Judge Penny says (rob-court.js): {v: 1 robbed or 0 deserved, due, want, why}
     await ROBT.last(t, lg)  the last finished game of a team: {by, all, name, line: "Ravens 24, Bengals 21", day, when}
     await ROBT.of(c)      looks for his game and brings the tape, or null. Asks once for the same case
     ROBT.strip(c, tp)     the evidence as a piece of the page: four quarters, a ball for every one of them, a finger runs over it
   c is a crime (robbed-brain.js, loaded first). tests/robbed/tape.mjs reads the first half in node */
(function(root){
  "use strict"; const B = root.ROB; if (!B || B.tape) return;
  const flat = w => String(w || "").normalize("NFD").replace(/[\s,]+(jr|sr|ii|iii|iv|v)\.?\s*$/i, "").replace(/[^a-z]/gi, "").toLowerCase(), lastOf = w => { const x = String(w || "").replace(/[\s,]+(Jr|Sr|II|III|IV|V)\.?\s*$/, ""), i = x.indexOf(" "); return i < 0 ? x : x.slice(i + 1); }, plural = (n, w) => n + " " + w + (n === 1 ? "" : "s"), pad = n => String(n).padStart(2, "0"), sum = l => l.reduce((a, x) => a + x[1], 0);
  const SAME = {pts:"points", ast:"assists", reb:"rebounds", blk:"blocks", "pass yards":"passing yards", "rec yards":"receiving yards", "rush yards":"rushing yards", receptions:"catches", "passing touchdowns":"td passes"}, parts = w => String(w || "").toLowerCase().split(/\s*\+\s*/).map(x => SAME[x] || x);
  /* a basket: [who, time, points, x, y, helped or blocked by, kind], points below zero: missed. A play: [kind, from, yards, time, down, who, to whom, by whom, lane, more, to, flags], flag 1 a touchdown, 2 the ball was lost, 8 it did not count, 32 no good */
  const HOW = ["jumper", "layup", "dunk", "hook", "tip in", "floater", "step back", "fade away", "pull up"], td = p => (p[11] & 1) && !(p[11] & 2), made = r => r[2] === 3 ? "a three" : r.length < 4 ? "a free throw" : "a " + (HOW[r[6]] || "bucket"), yd = p => p[2] < 0 ? "lost " + plural(-p[2], "yard") : plural(p[2], "yard");
  const COUNT = {
    nba:{points:(r, m) => r[0] === m && r[2] > 0 && [r[2], made(r)], threes:(r, m) => r[0] === m && r[2] === 3 && [1, "a three"], assists:(r, m, w) => r[5] === m && r[2] > 0 && [1, w(r[0]) + (r[2] === 3 ? ", a three" : r[6] === 2 ? ", a dunk" : r[6] === 1 ? ", a layup" : ", two points")], blocks:(r, m, w) => r[5] === m && r[2] < 0 && [1, w(r[0]) + " is blocked"], "total points":(r, m, w) => r[2] > 0 && [r[2], w(r[0]) + ", " + made(r)]},
    nfl:{"passing yards":(p, m, w) => p[0] === 1 && p[5] === m && [p[2], yd(p) + " to " + w(p[6])], completions:(p, m, w) => p[0] === 1 && p[5] === m && [1, yd(p) + " to " + w(p[6])], "td passes":(p, m, w) => p[0] === 1 && p[5] === m && td(p) && [1, yd(p) + " to " + w(p[6])], "receiving yards":(p, m, w) => p[0] === 1 && p[6] === m && [p[2], yd(p) + " from " + w(p[5])], catches:(p, m, w) => p[0] === 1 && p[6] === m && [1, yd(p) + " from " + w(p[5])], "rushing yards":(p, m) => (p[0] === 0 || p[0] === 9) && p[5] === m && [p[2], "a run, " + yd(p)], touchdowns:(p, m) => (p[0] === 1 && p[6] === m || p[0] === 0 && p[5] === m) && td(p) && [1, "a touchdown"], "field goals":(p, m) => p[0] === 7 && p[5] === m && !(p[11] & 32) && [1, "from " + plural(p[2], "yard")]}
  };
  const long = lg => lg === "nfl" ? [900, 600] : [720, 300], second = (lg, t) => { const [Q, O] = long(lg), q = Math.floor(t / 1000), left = t % 1000; return q < 5 ? q * Q - left : 4 * Q + (q - 4) * O - left; };
  const both = c => !!c.team && c.team !== 2 && c.lg === "nfl" && /^total points$/i.test(c.what), taped = c => !!c && (c.team === 2 ? !!c.t : both(c) || parts(c.what).every(w => COUNT[c.lg] && COUNT[c.lg][w]));
  const clock = (lg, s, end) => { const [Q, O] = long(lg), k = end !== undefined && s >= end ? Math.max(0, end - 1) : s, q = k < 4 * Q ? 1 + Math.floor(k / Q) : 5 + Math.floor((k - 4 * Q) / O), left = Math.max(0, Math.ceil((q < 5 ? q * Q : 4 * Q + (q - 4) * O) - s - 1e-6)); return {q, left, sign:["", "1st", "2nd", "3rd", "4th", "OT"][q] || q - 4 + "OT", t:Math.floor(left / 60) + ":" + pad(left % 60)}; };
  /* one team: every score of the game, from the side of whoever had the bet. Both together (a football total): every score counts up */
  const SCORE = {1:"the extra point", 2:"two points", 3:"a field goal", 6:"a touchdown", 7:"a touchdown", 8:"a touchdown and two"};
  function race(c, d){
    const nba = c.lg === "nba", men = d.men || [], all = c.team !== 2, me = [d.a, d.h].indexOf(c.t), k = all || c.over ? 1 : -1, l = []; let per = 4; if (me < 0 && !all) return null;
    if (nba) (d.x || []).forEach(r => { per = Math.max(per, Math.floor(r[1] / 1000)); const m = men[r[0] - 1]; if (r[2] > 0 && m) l.push([second("nba", r[1]), (m[4] === me ? k : -k) * r[2], made(r)]); });
    else { let was = [0, 0], t = 1900; const now = s => { if (!s) return; [0, 1].forEach(i => { const n = s[i] - was[i]; if (n) l.push([second("nfl", t), (all || i === me ? k : -k) * n, SCORE[n] || n + " points"]); }); was = s; }; (d.d || []).forEach(D => { (D[8] || []).forEach(p => { t = p[3]; per = Math.max(per, Math.floor(t / 1000)); now(p[13]); }); now(D[7]); }); }
    if (!l.length || sum(l) !== c.got) return null; const [Q, O] = long(c.lg); return {l:l.map((x, i) => [x, i]).sort((a, b) => a[0][0] - b[0][0] || a[1] - b[1]).map(x => x[0]), end:4 * Q + (per - 4) * O, per};
  }
  function ride(c, tp){
    const n = B.need(c), good = v => c.over ? v >= n : v <= n, o = {pts:[[0, 0]], x:null, was:0, to:0, how:"", held:0, end:tp.end, per:tp.per}; let v = 0, on = good(0), at = 0;
    tp.l.forEach(([t, d, w]) => { if (on) o.held += t - at; at = t; const y = good(v + d); if (on && !y) Object.assign(o, {x:t, was:v, to:v + d, how:w}); on = y; v += d; const p = o.pts[o.pts.length - 1]; if (p[0] === t) p[1] = v; else o.pts.push([t, v]); }); return o;
  }
  function tape(c, d){
    if (!taped(c) || !d || d.state !== "post" || d.league !== c.lg) return null; if (c.team === 2 || both(c)) return race(c, d); const nba = c.lg === "nba", rows = nba ? d.x || [] : (d.d || []).flatMap(D => D[8] || []), men = d.men || [], T = [d.a, d.h], w = i => i > 0 && men[i - 1] ? lastOf(men[i - 1][1]) : "somebody"; if (!rows.length) return null;
    let i = men.findIndex(m => flat(m[1]) === flat(c.who) && (!c.t || T[m[4]] === c.t)); if (i < 0) i = men.findIndex(m => c.no && String(m[2]) === c.no && T[m[4]] === c.t && flat(lastOf(m[1])) === flat(lastOf(c.who))); if (i < 0 && !c.team && c.got) return null;
    const how = parts(c.what).map(k => COUNT[c.lg][k]), l = []; let per = 4; rows.forEach((r, k) => { const t = r[nba ? 1 : 3]; per = Math.max(per, Math.floor(t / 1000)); if (!nba && (r[11] || 0) & 8) return; if (i >= 0 || c.team) how.forEach(f => { const g = f(r, i + 1, w); if (g && g[0]) l.push([second(c.lg, t), g[0], g[1], k]); }); });
    if (sum(l) !== c.got) return null; const [Q, O] = long(c.lg); return {l:l.sort((a, b) => a[0] - b[0] || a[3] - b[3]).map(x => x.slice(0, 3)), end:4 * Q + (per - 4) * O, per};
  }
  /* the moment he got there for good: yards can go down again */
  const upTo = (l, v) => { let s = 0, t = 0, was = 0, n_ = 0, how = ""; l.forEach(([at, n, w]) => { if (s < v && s + n >= v){ t = at; was = s; n_ = n; how = w; } s += n; }); return {t, was, n:n_, how}; };
  const fall = (c, tp, most) => { const o = c.over ? null : upTo(tp.l, B.need(c) + 1), had = o ? o.was : c.got, N = Math.max(0, Math.min(most, had)); return {had, x:o ? o.t : null, at:Array.from({length:N}, (_, i) => upTo(tp.l, Math.round(had * (i + 1) / N)).t), end:tp.end, per:tp.per}; };
  function clue(c, tp){
    const he = c.team ? "They" : "He", at = s => clock(c.lg, s, tp.end), left = s => { const k = at(s); return "with " + (k.left < 60 ? plural(k.left, "second") : k.t) + " left" + (k.q > 4 ? " in overtime" : ""); }, IN = ["", "in the first quarter", "before the half", "in the third", "in the fourth"];
    if (c.team === 2){ const r = ride(c, tp), n = c.over ? r.was : -r.was, k = r.x === null ? 0 : at(r.x).q; return !k ? ["They never had it.", "Not for one second."] : [(n > 0 ? "They led by " + n : n ? "They were down by " + -n : "It was tied") + " " + (k === tp.per ? left(r.x) : k === 4 ? left(r.x) + " in the fourth" : IN[k]) + ".", k > 3 ? "Then " + r.how + "." : "Then never again."]; }
    if (!c.over){ const o = upTo(tp.l, B.need(c) + 1), q = at(o.t).q; if (q > 4) return ["Safe after four quarters.", "Then came overtime."]; if (q < tp.per) return [he + " had " + (o.was + o.n) + " " + IN[q] + " already.", "You watched the rest anyway."]; return [he + " had " + o.was + " " + left(o.t) + ".", /^(a|the|two) /.test(o.how) && (c.lg === "nba" || c.team) ? "Then " + o.how + "." : "Then " + (o.n === 1 ? "one" : o.n) + " more."]; }
    if (!c.got) return ["Not one.", "All game long."]; let s = 0, top = 0, when = 0, end = 0; tp.l.forEach(([t, n]) => { s += n; if (s >= top){ top = s; when = t; } if (n > 0) end = t; });
    if (top >= B.need(c)) return [he + " had " + top + " " + (at(when).q === tp.per ? left(when) : IN[at(when).q]) + ".", "Then " + he.toLowerCase() + " lost " + (top - c.got) + " of them."];      /* the cruelest of all: he was there, and then he lost two yards */
    const k = at(end); return k.q === tp.per ? [he + " had " + c.got + " " + left(end) + ".", k.left < 45 ? "Then the horn." : "Then nothing."] : [he + " had " + c.got + " " + ["", "after one quarter", "at the half", "after three quarters", "before overtime"][k.q] + ".", "Then nothing for " + Math.round((tp.end - end) / 60) + " minutes."];
  }
  /* Judge Penny goes by the clock alone. Up to then he had a pace: how many more were coming in the time that was left?
     Over: the one he needed was due and never came, that is robbery. Under: one more was not due and came anyway, that is robbery too. {v: 1 robbed or 0 deserved, due: 1.3 or null, want: 1, why: "one or two short sentences"} */
  function judge(c, tp){
    const [He, his] = c.team ? ["They", "their"] : ["He", "his"], w = n => c.team ? "points" : B.unit(c.what, n), one = n => Math.round(n * 10) / 10, says = (v, due, want, why) => ({v:v ? 1 : 0, due, want, why}), pace = d => "At " + his + " pace " + (!d ? "no" : d < 1 ? "only " + d : d) + " more " + w(d === 1 ? 1 : 2) + (d === 1 ? " was" : " were") + " coming. ";
    if (!tp){ const m = B.miss(c), ok = m.n <= (B.yards(c.what) ? 3 : 1); return says(ok, null, m.n, "Nobody wrote the clock down. " + m.short[0].toUpperCase() + m.short.slice(1) + (ok ? ". That is enough for me." : ". That is not even close.")); }
    /* a team: how long was the bet winning? */
    if (c.team === 2){ const r = ride(c, tp), m = Math.round(r.held / 60), all = Math.round(tp.end / 60), left = r.x === null ? 0 : tp.end - r.x, k = r.x === null ? null : clock(c.lg, r.x, tp.end); return r.x === null ? says(0, null, 1, "They never had it. Not for one second.") : left <= (c.lg === "nfl" ? 120 : 60) ? says(1, null, 1, "The bet was winning with " + (k.left < 60 ? plural(k.left, "second") : k.t) + " left. Then this.") : says(r.held / tp.end >= .5, null, 1, "They had it for " + (r.held < 60 ? plural(r.held, "second") : m + " of " + all + " minutes") + ". " + (r.held / tp.end >= .5 ? "That was yours." : "That is not a robbery.")); }
    if (c.over){
      const want = B.need(c) - c.got; let s = 0, top = 0, t = 0; tp.l.forEach(([at, n]) => { s += n; top = Math.max(top, s); if (n > 0) t = at; }); if (top >= B.need(c)) return says(1, null, want, He + " had it already. Then they took it back.");
      if (!c.got) return says(0, 0, want, "Not one in the whole game. There is nothing to steal here."); const due = one(c.got / Math.max(1, t) * (tp.end - t)); return says(due >= want, due, want, pace(due) + He + " needed " + want + ".");
    }
    const o = upTo(tp.l, B.need(c) + 1), Q4 = 4 * long(c.lg)[0], late = Q4 - o.t; if (o.t >= Q4) return says(1, null, 1, "It was safe after four quarters. Overtime does not count in my court.");
    if (!o.was) return says(late <= 300, null, 1, late <= 300 ? "Nothing at all until " + clock(c.lg, o.t, tp.end).t + " before the end. Who does that?" : "It was gone " + ["", "in the first quarter", "before the half", "in the third", "in the fourth"][clock(c.lg, o.t, tp.end).q] + ". You had time to say goodbye.");
    const want = B.need(c) + 1 - o.was, due = one(o.was / Math.max(1, o.t) * (tp.end - o.t)); return says(due < want, due, want, pace(due) + (due < want ? "This had to hold." : "This was never safe."));
  }
  Object.assign(B, {taped, tape, fall, ride, clue, clock, judge});
  if (typeof document === "undefined" || !root.AR) return;

  /* ---------- his game, out of the league's own list ---------- */
  const {el} = EX, {h} = AR, DAY = 864e5, noon = d => Date.parse(d + "T12:00:00Z"), kept = new Map();
  async function find(c){
    if (!taped(c) || !/^\d{4}-\d\d-\d\d$/.test(c.day || "") || !(c.t || c.team)) return null; const nba = c.lg === "nba", nick = t => { try { return ART.team(t, c.lg).nick; } catch (_) { return t; } }, ago = g => Math.round((noon(c.day) - noon(B.night(Date.parse(g.starts)))) / DAY);
    const his = g => g.state === "post" && (c.team && !c.t ? c.who === nick(g.away.t) + " at " + nick(g.home.t) || c.who === g.away.t + " at " + g.home.t : g.away.t === c.t || g.home.t === c.t), pick = (d, most) => (d && d.games || []).filter(g => his(g) && ago(g) >= 0 && ago(g) <= most).sort((x, y) => ago(x) - ago(y))[0], ask = k => AR.api("scores", Object.assign({league:c.lg}, k), 6e5).catch(() => null);
    /* a bet that somebody typed in the next morning has the day of today on it: then it was his game of the night before */
    let g; if (nba) g = pick(await ask({day:c.day}), 0) || pick(await ask({day:new Date(noon(c.day) - DAY).toISOString().slice(0, 10)}), 1); else { const d = await ask(); g = pick(d, 6); if (!g && d && d.prev) g = pick(await ask({week:d.prev}), 6); }
    return g ? tape(c, await AR.api("film", {league:c.lg, id:g.id}, 36e5)) : null;
  }
  /* the last game of a team that is over: by how much, both scores together, when. For whoever types a bet on it */
  async function last(t, lg){
    const ask = k => AR.api("scores", Object.assign({league:lg}, k), 6e5).catch(() => null), nick = t => { try { return ART.team(t, lg).nick || t; } catch (_) { return t; } }; let d = await ask(), g = null;
    for (let i = 0; i < 4 && d && !g; i++){ g = (d.games || []).filter(g => g.state === "post" && (g.away.t === t || g.home.t === t)).sort((a, b) => Date.parse(b.starts) - Date.parse(a.starts))[0]; if (!g) d = d.prev ? await ask(lg === "nba" ? {day:d.prev} : {week:d.prev}) : null; } if (!g) return null;
    const a = Number(g.away.score), z = Number(g.home.score), day = B.night(Date.parse(g.starts)), ago = Math.round((noon(B.night(AR.now())) - noon(day)) / DAY); if (!Number.isFinite(a) || !Number.isFinite(z)) return null;
    return {by:(g.home.t === t ? 1 : -1) * (z - a), all:a + z, name:nick(g.away.t) + " at " + nick(g.home.t), line:nick(g.away.t) + " " + a + ", " + nick(g.home.t) + " " + z, day, when:ago < 1 ? "Today" : ago < 2 ? "Yesterday" : ago < 7 ? new Date(noon(day)).toLocaleDateString("en-US", {weekday:"long", timeZone:"UTC"}) : new Date(noon(day)).toLocaleDateString("en-US", {month:"short", day:"numeric", timeZone:"UTC"})};
  }
  const of = c => { const k = B.pack(c, ""); if (!kept.has(k)) kept.set(k, find(c).catch(() => null)); return kept.get(k); };

  /* ---------- the evidence ---------- */
  /* a finger or the arrow keys go from one to the next. xs: where they are, in percent. show(i) says one, show(-1) none, now() is the one that is said */
  const slide = (bar, xs, label, text, show, now) => {
    let back = 0; const N = xs.length, go = i => { clearTimeout(back); show(i); }, near = e => { const r = bar.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100; let n = 0; xs.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(xs[n] - x) - .01) n = i; }); return n; };
    Object.entries({role:"slider", tabindex:"0", "aria-label":label, "aria-valuemin":"1", "aria-valuemax":String(N), "aria-valuenow":String(N), "aria-valuetext":text}).forEach(([k, v]) => bar.setAttribute(k, v));
    bar.addEventListener("pointerdown", e => { go(near(e)); if (e.pointerType !== "mouse") try { bar.setPointerCapture(e.pointerId); } catch (_) {} }); bar.addEventListener("pointermove", e => { if (e.pointerType === "mouse" || e.buttons) go(near(e)); }); ["pointerleave", "pointerup", "pointercancel"].forEach(k => bar.addEventListener(k, e => { if (k === "pointerup" && e.pointerType === "mouse") return; clearTimeout(back); back = setTimeout(() => show(-1), e.pointerType === "mouse" ? 500 : 2600); })); bar.addEventListener("blur", () => show(-1));
    bar.addEventListener("keydown", e => { const d = {ArrowRight:1, ArrowUp:1, ArrowLeft:-1, ArrowDown:-1}[e.key], at = now(); if (!d && e.key !== "Home" && e.key !== "End") return; e.preventDefault(); go(e.key === "Home" ? 0 : e.key === "End" ? N - 1 : Math.max(0, Math.min(N - 1, at < 0 ? d > 0 ? 0 : N - 1 : at + d))); });
  };
  const quarters = (bar, c, tp) => { const [Q, O] = long(c.lg); for (let i = 0; i < tp.per; i++){ const q = el("i", "rbt__q", i < 4 ? ["1st", "2nd", "3rd", "4th"][i] : i > 4 ? i - 3 + "OT" : "OT"); q.style.flexGrow = i < 4 ? Q : O; bar.append(q); } };
  const when_ = (c, tp, t) => { const k = clock(c.lg, t, tp.end); return k.t + " left in " + (k.q > 4 ? "overtime" : "the " + k.sign) + "."; };
  /* a team: the lead is a mountain, green where the bet was winning and red where it was not. The dashed line is the bet */
  function hill(c, tp){
    const r = ride(c, tp), [a, b] = clue(c, tp), k = c.over ? 1 : -1, bet = k * c.line, V = r.pts.map(p => p[1] * k), hi = Math.max(bet + 2, ...V) + 1, lo = Math.min(bet - 2, ...V) - 1, X = t => t / tp.end * 1000, Y = v => (hi - v) / (hi - lo) * 100, side = ["", ""]; let line = "M0 " + Y(0).toFixed(1); r.pts.forEach(([t], i) => { const x0 = X(t).toFixed(1), x1 = X(i + 1 < r.pts.length ? r.pts[i + 1][0] : tp.end).toFixed(1), y = Y(V[i]).toFixed(1); if (x0 !== x1) side[V[i] > bet ? 0 : 1] += "M" + x0 + " " + Y(bet).toFixed(1) + "V" + y + "H" + x1 + "V" + Y(bet).toFixed(1) + "z"; line += "H" + x0 + "V" + y; }); line += "H1000";
    const say = el("p", "rbt__s"), put = (x, y) => say.replaceChildren(el("b", "", x), " ", el("span", "", y)), box = h("div", "rbt__hill"), bar = h("div", "rbt__b is-hill" + (c.lg === "nfl" ? " is-nfl" : ""), box); put(a, b); box.innerHTML = '<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d="' + side[0] + '" fill="#61b991"/><path d="' + side[1] + '" fill="#bf5b4a"/><path d="' + line + '" fill="none" stroke="#fbf6eb" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><path d="M0 ' + Y(bet).toFixed(1) + 'H1000" stroke="#f4cc89" stroke-width="2.500" stroke-dasharray="7 6" vector-effect="non-scaling-stroke"/></svg>';
    const tag = el("b", "rbt__bet", B.bet(c)), pin = (t, y, cls) => { const n = el("i", "rbt__pin" + (cls || "")); n.style.cssText = "left:" + (X(t) / 10).toFixed(2) + "%;top:" + y.toFixed(1) + "%"; return n; }; tag.style.top = Y(bet).toFixed(1) + "%"; box.append(tag); if (r.x !== null) box.append(pin(r.x, Y(bet), " is-x")); const me = pin(0, 0, " is-me"); me.hidden = true; box.append(me); quarters(bar, c, tp);
    const L = tp.l, run = L.map((_, i) => sum(L.slice(0, i + 1)) * k), won = Math.round(r.held / 60), all = Math.round(tp.end / 60); let at = -1; const lead = n => n > 0 ? "Up by " + n + "." : n ? "Down by " + -n + "." : "Tied.";
    slide(bar, L.map(x => X(x[0]) / 10), "The lead, score by score", a + " " + b, i => { if (i === at) return; at = i; me.hidden = i < 0; if (i < 0) return put(a, b); me.style.left = (X(L[i][0]) / 10).toFixed(2) + "%"; me.style.top = Y(run[i]).toFixed(1) + "%"; const t = L[i][2].charAt(0).toUpperCase() + L[i][2].slice(1) + ". " + when_(c, tp, L[i][0]); put(lead(run[i]), t); bar.setAttribute("aria-valuenow", i + 1); bar.setAttribute("aria-valuetext", lead(run[i]) + " " + t); try { AR.snd("tick"); } catch (_) {} AR.buzz(5); }, () => at);
    return h("div", "rbt", say, bar, h("p", "rbt__k", h("span", "is-w", el("b", "", won || r.held < 30 ? String(won) : "1"), " min winning"), h("span", "is-l", el("b", "", String(all - won)), " min losing")));
  }
  function strip(c, tp){
    if (c.team === 2) return hill(c, tp);
    const [a, b] = clue(c, tp), F = fall(c, tp, 12), L = tp.l, X = s => Math.max(1.6, Math.min(98.4, s / tp.end * 100)), end = L.reduce((t, x) => x[1] > 0 ? x[0] : t, 0), word = n => n + " " + (c.team ? "points" : /\+/.test(c.what) ? c.what : B.unit(c.what, n)), many = L.length > 46;
    const say = el("p", "rbt__s"), bar = h("div", "rbt__b" + (c.lg === "nfl" ? " is-nfl" : "") + (many ? " is-many" : "")), put = (x, y) => say.replaceChildren(el("b", "", x), " ", el("span", "", y)); put(a, b);
    quarters(bar, c, tp);
    if (c.over && c.got && tp.end - end > 20){ const d = el("i", "rbt__dry"), k = Math.round((tp.end - end) / 60); d.style.left = X(end) + "%"; if ((tp.end - end) / tp.end > .3) d.append(el("span", "", k + " minutes of nothing")); bar.append(d); }
    let s = 0, crossed = false; const lane = [], O_ = L.map(([t, n], i) => { const x = X(t), o = el("i", "rbt__o"); let u = 0; while (u < 3 && lane[u] !== undefined && x - lane[u] < 4.6) u++; lane[u] = x; s += n; if (n < 0) o.classList.add("is-less"); if (!c.over && !crossed && t === F.x && s > c.line){ crossed = true; o.classList.add("is-x"); } o.style.cssText = "left:" + x.toFixed(2) + "%;--u:" + u + ";--i:" + i; bar.append(o); return o; }), run = L.map((_, i) => sum(L.slice(0, i + 1))); bar.style.setProperty("--l", many ? 1 : Math.max(0, lane.length - 1));
    if (!L.length) return h("div", "rbt", say, bar); let at = -1;
    slide(bar, L.map(x => X(x[0])), "One by one", a + " " + b, i => { if (i === at) return; if (at >= 0) O_[at].classList.remove("is-on"); at = i; if (i < 0){ put(a, b); return; } O_[i].classList.add("is-on"); const t = L[i][2].charAt(0).toUpperCase() + L[i][2].slice(1) + ". " + when_(c, tp, L[i][0]); put(word(run[i]), t); bar.setAttribute("aria-valuenow", i + 1); bar.setAttribute("aria-valuetext", word(run[i]) + ". " + t); try { AR.snd("tick"); } catch (_) {} AR.buzz(5); }, () => at);
    return h("div", "rbt", say, bar);
  }
  root.ROBT = {of, strip, find, last};
})(typeof window === "undefined" ? globalThis : window);
if (typeof module !== "undefined" && module.exports) module.exports = globalThis.ROB;
