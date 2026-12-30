/* The tape of a robbery: when each one of them really fell. "He had 20 with 2:52 left. Then nothing." The film (rob-film.js) runs its clock by it, /robbed lays it out as evidence.
   It comes out of the film room (sports, a=film: every shot of an NBA game, every play of an NFL game), so nothing in it is a guess. When it does not add up to what he had, there is no tape.
     ROB.taped(c)          is it a number the film room writes down? Points, assists, threes, yards, catches. Rebounds are not in it
     ROB.tape(c, d)        d: the answer of the film room. {l: [[second of the game, how many, what it was]…], end, per}, or null
     ROB.fall(c, tp, 12)   for a film that drops at most twelve balls: {had, at: [the second of every ball], x: the second it went over the line (an under), end, per}
     ROB.clue(c, tp)       ["He had 20 with 2:52 left.", "Then nothing."]
     ROB.clock(lg, s, end) {q: 4, sign: "4th", t: "2:52", left: 172}
     ROB.judge(c, tp)      what Judge Penny says (rob-court.js): {v: 1 robbed or 0 deserved, due, want, why}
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
  const taped = c => !!c && parts(c.what).every(w => COUNT[c.lg] && COUNT[c.lg][w]);
  const clock = (lg, s, end) => { const [Q, O] = long(lg), k = end !== undefined && s >= end ? Math.max(0, end - 1) : s, q = k < 4 * Q ? 1 + Math.floor(k / Q) : 5 + Math.floor((k - 4 * Q) / O), left = Math.max(0, Math.ceil((q < 5 ? q * Q : 4 * Q + (q - 4) * O) - s - 1e-6)); return {q, left, sign:["", "1st", "2nd", "3rd", "4th", "OT"][q] || q - 4 + "OT", t:Math.floor(left / 60) + ":" + pad(left % 60)}; };
  function tape(c, d){
    if (!taped(c) || !d || d.state !== "post" || d.league !== c.lg) return null; const nba = c.lg === "nba", rows = nba ? d.x || [] : (d.d || []).flatMap(D => D[8] || []), men = d.men || [], T = [d.a, d.h], w = i => i > 0 && men[i - 1] ? lastOf(men[i - 1][1]) : "somebody"; if (!rows.length) return null;
    let i = men.findIndex(m => flat(m[1]) === flat(c.who) && (!c.t || T[m[4]] === c.t)); if (i < 0) i = men.findIndex(m => c.no && String(m[2]) === c.no && T[m[4]] === c.t && flat(lastOf(m[1])) === flat(lastOf(c.who))); if (i < 0 && !c.team && c.got) return null;
    const how = parts(c.what).map(k => COUNT[c.lg][k]), l = []; let per = 4; rows.forEach((r, k) => { const t = r[nba ? 1 : 3]; per = Math.max(per, Math.floor(t / 1000)); if (!nba && (r[11] || 0) & 8) return; if (i >= 0 || c.team) how.forEach(f => { const g = f(r, i + 1, w); if (g && g[0]) l.push([second(c.lg, t), g[0], g[1], k]); }); });
    if (sum(l) !== c.got) return null; const [Q, O] = long(c.lg); return {l:l.sort((a, b) => a[0] - b[0] || a[3] - b[3]).map(x => x.slice(0, 3)), end:4 * Q + (per - 4) * O, per};
  }
  /* the moment he got there for good: yards can go down again */
  const upTo = (l, v) => { let s = 0, t = 0, was = 0, n_ = 0, how = ""; l.forEach(([at, n, w]) => { if (s < v && s + n >= v){ t = at; was = s; n_ = n; how = w; } s += n; }); return {t, was, n:n_, how}; };
  const fall = (c, tp, most) => { const o = c.over ? null : upTo(tp.l, B.need(c) + 1), had = o ? o.was : c.got, N = Math.max(0, Math.min(most, had)); return {had, x:o ? o.t : null, at:Array.from({length:N}, (_, i) => upTo(tp.l, Math.round(had * (i + 1) / N)).t), end:tp.end, per:tp.per}; };
  function clue(c, tp){
    const he = c.team ? "They" : "He", at = s => clock(c.lg, s, tp.end), left = s => { const k = at(s); return "with " + (k.left < 60 ? plural(k.left, "second") : k.t) + " left" + (k.q > 4 ? " in overtime" : ""); }, IN = ["", "in the first quarter", "before the half", "in the third", "in the fourth"];
    if (!c.over){ const o = upTo(tp.l, B.need(c) + 1), q = at(o.t).q; if (q > 4) return ["Safe after four quarters.", "Then came overtime."]; if (q < tp.per) return [he + " had " + (o.was + o.n) + " " + IN[q] + " already.", "You watched the rest anyway."]; return [he + " had " + o.was + " " + left(o.t) + ".", /^a /.test(o.how) && c.lg === "nba" ? "Then " + o.how + "." : "Then " + (o.n === 1 ? "one" : o.n) + " more."]; }
    if (!c.got) return ["Not one.", "All game long."]; let s = 0, top = 0, when = 0, end = 0; tp.l.forEach(([t, n]) => { s += n; if (s >= top){ top = s; when = t; } if (n > 0) end = t; });
    if (top >= B.need(c)) return [he + " had " + top + " " + (at(when).q === tp.per ? left(when) : IN[at(when).q]) + ".", "Then " + he.toLowerCase() + " lost " + (top - c.got) + " of them."];      /* the cruelest of all: he was there, and then he lost two yards */
    const k = at(end); return k.q === tp.per ? [he + " had " + c.got + " " + left(end) + ".", k.left < 45 ? "Then the horn." : "Then nothing."] : [he + " had " + c.got + " " + ["", "after one quarter", "at the half", "after three quarters", "before overtime"][k.q] + ".", "Then nothing for " + Math.round((tp.end - end) / 60) + " minutes."];
  }
  /* Judge Penny goes by the clock alone. Up to then he had a pace: how many more were coming in the time that was left?
     Over: the one he needed was due and never came, that is robbery. Under: one more was not due and came anyway, that is robbery too. {v: 1 robbed or 0 deserved, due: 1.3 or null, want: 1, why: "one or two short sentences"} */
  function judge(c, tp){
    const [He, his] = c.team ? ["They", "their"] : ["He", "his"], w = n => c.team ? "points" : B.unit(c.what, n), one = n => Math.round(n * 10) / 10, says = (v, due, want, why) => ({v:v ? 1 : 0, due, want, why}), pace = d => "At " + his + " pace " + (!d ? "no" : d < 1 ? "only " + d : d) + " more " + w(d === 1 ? 1 : 2) + (d === 1 ? " was" : " were") + " coming. ";
    if (!tp){ const m = B.miss(c), ok = m.n <= (B.yards(c.what) ? 3 : 1); return says(ok, null, m.n, "Nobody wrote the clock down. " + m.short[0].toUpperCase() + m.short.slice(1) + (ok ? ". That is enough for me." : ". That is not even close.")); }
    if (c.over){
      const want = B.need(c) - c.got; let s = 0, top = 0, t = 0; tp.l.forEach(([at, n]) => { s += n; top = Math.max(top, s); if (n > 0) t = at; }); if (top >= B.need(c)) return says(1, null, want, He + " had it already. Then they took it back.");
      if (!c.got) return says(0, 0, want, "Not one in the whole game. There is nothing to steal here."); const due = one(c.got / Math.max(1, t) * (tp.end - t)); return says(due >= want, due, want, pace(due) + He + " needed " + want + ".");
    }
    const o = upTo(tp.l, B.need(c) + 1), Q4 = 4 * long(c.lg)[0], late = Q4 - o.t; if (o.t >= Q4) return says(1, null, 1, "It was safe after four quarters. Overtime does not count in my court.");
    if (!o.was) return says(late <= 300, null, 1, late <= 300 ? "Nothing at all until " + clock(c.lg, o.t, tp.end).t + " before the end. Who does that?" : "It was gone " + ["", "in the first quarter", "before the half", "in the third", "in the fourth"][clock(c.lg, o.t, tp.end).q] + ". You had time to say goodbye.");
    const want = B.need(c) + 1 - o.was, due = one(o.was / Math.max(1, o.t) * (tp.end - o.t)); return says(due < want, due, want, pace(due) + (due < want ? "This had to hold." : "This was never safe."));
  }
  Object.assign(B, {taped, tape, fall, clue, clock, judge});
  if (typeof document === "undefined" || !root.AR) return;

  /* ---------- his game, out of the league's own list ---------- */
  const {el} = EX, {h} = AR, DAY = 864e5, noon = d => Date.parse(d + "T12:00:00Z"), kept = new Map();
  async function find(c){
    if (!taped(c) || !/^\d{4}-\d\d-\d\d$/.test(c.day || "") || !(c.t || c.team)) return null; const nba = c.lg === "nba", nick = t => { try { return ART.team(t, c.lg).nick; } catch (_) { return t; } }, ago = g => Math.round((noon(c.day) - noon(B.night(Date.parse(g.starts)))) / DAY);
    const his = g => g.state === "post" && (c.team ? c.who === nick(g.away.t) + " at " + nick(g.home.t) || c.who === g.away.t + " at " + g.home.t : g.away.t === c.t || g.home.t === c.t), pick = (d, most) => (d && d.games || []).filter(g => his(g) && ago(g) >= 0 && ago(g) <= most).sort((x, y) => ago(x) - ago(y))[0], ask = k => AR.api("scores", Object.assign({league:c.lg}, k), 6e5).catch(() => null);
    /* a bet that somebody typed in the next morning has the day of today on it: then it was his game of the night before */
    let g; if (nba) g = pick(await ask({day:c.day}), 0) || pick(await ask({day:new Date(noon(c.day) - DAY).toISOString().slice(0, 10)}), 1); else { const d = await ask(); g = pick(d, 6); if (!g && d && d.prev) g = pick(await ask({week:d.prev}), 6); }
    return g ? tape(c, await AR.api("film", {league:c.lg, id:g.id}, 36e5)) : null;
  }
  const of = c => { const k = B.pack(c, ""); if (!kept.has(k)) kept.set(k, find(c).catch(() => null)); return kept.get(k); };

  /* ---------- the evidence ---------- */
  function strip(c, tp){
    const [a, b] = clue(c, tp), F = fall(c, tp, 12), L = tp.l, [Q, O] = long(c.lg), X = s => Math.max(1.6, Math.min(98.4, s / tp.end * 100)), end = L.reduce((t, x) => x[1] > 0 ? x[0] : t, 0), word = n => n + " " + (c.team ? "points" : /\+/.test(c.what) ? c.what : B.unit(c.what, n)), many = L.length > 46;
    const say = el("p", "rbt__s"), bar = h("div", "rbt__b" + (c.lg === "nfl" ? " is-nfl" : "") + (many ? " is-many" : "")), put = (x, y) => say.replaceChildren(el("b", "", x), " ", el("span", "", y)); put(a, b);
    for (let i = 0; i < tp.per; i++){ const q = el("i", "rbt__q", i < 4 ? ["1st", "2nd", "3rd", "4th"][i] : i > 4 ? i - 3 + "OT" : "OT"); q.style.flexGrow = i < 4 ? Q : O; bar.append(q); }
    if (c.over && c.got && tp.end - end > 20){ const d = el("i", "rbt__dry"), k = Math.round((tp.end - end) / 60); d.style.left = X(end) + "%"; if ((tp.end - end) / tp.end > .3) d.append(el("span", "", k + " minutes of nothing")); bar.append(d); }
    let s = 0, crossed = false; const lane = [], O_ = L.map(([t, n], i) => { const x = X(t), o = el("i", "rbt__o"); let u = 0; while (u < 3 && lane[u] !== undefined && x - lane[u] < 4.6) u++; lane[u] = x; s += n; if (n < 0) o.classList.add("is-less"); if (!c.over && !crossed && t === F.x && s > c.line){ crossed = true; o.classList.add("is-x"); } o.style.cssText = "left:" + x.toFixed(2) + "%;--u:" + u + ";--i:" + i; bar.append(o); return o; }), run = L.map((_, i) => sum(L.slice(0, i + 1))); bar.style.setProperty("--l", many ? 1 : Math.max(0, lane.length - 1));
    if (!L.length) return h("div", "rbt", say, bar); let at = -1, back = 0;
    /* a finger or the arrow keys go from ball to ball */
    const show = i => { if (i === at) return; if (at >= 0) O_[at].classList.remove("is-on"); at = i; clearTimeout(back); if (i < 0){ put(a, b); return; } O_[i].classList.add("is-on"); const k = clock(c.lg, L[i][0], tp.end), t = L[i][2].charAt(0).toUpperCase() + L[i][2].slice(1) + ". " + k.t + " left in " + (k.q > 4 ? "overtime" : "the " + k.sign) + "."; put(word(run[i]), t); bar.setAttribute("aria-valuenow", i + 1); bar.setAttribute("aria-valuetext", word(run[i]) + ". " + t); try { AR.snd("tick"); } catch (_) {} AR.buzz(5); }, near = e => { const r = bar.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100; let n = 0; O_.forEach((_, i) => { if (Math.abs(X(L[i][0]) - x) < Math.abs(X(L[n][0]) - x) - .01) n = i; }); return n; };
    Object.entries({role:"slider", tabindex:"0", "aria-label":"One by one", "aria-valuemin":"1", "aria-valuemax":String(L.length), "aria-valuenow":String(L.length), "aria-valuetext":a + " " + b}).forEach(([k, v]) => bar.setAttribute(k, v));
    bar.addEventListener("pointerdown", e => { show(near(e)); if (e.pointerType !== "mouse") try { bar.setPointerCapture(e.pointerId); } catch (_) {} }); bar.addEventListener("pointermove", e => { if (e.pointerType === "mouse" || e.buttons) show(near(e)); }); ["pointerleave", "pointerup", "pointercancel"].forEach(k => bar.addEventListener(k, e => { if (k === "pointerup" && e.pointerType === "mouse") return; clearTimeout(back); back = setTimeout(() => show(-1), e.pointerType === "mouse" ? 500 : 2600); })); bar.addEventListener("blur", () => show(-1));
    bar.addEventListener("keydown", e => { const d = {ArrowRight:1, ArrowUp:1, ArrowLeft:-1, ArrowDown:-1}[e.key]; if (!d && e.key !== "Home" && e.key !== "End") return; e.preventDefault(); show(e.key === "Home" ? 0 : e.key === "End" ? L.length - 1 : Math.max(0, Math.min(L.length - 1, at < 0 ? d > 0 ? 0 : L.length - 1 : at + d))); });
    return h("div", "rbt", say, bar);
  }
  root.ROBT = {of, strip, find};
})(typeof window === "undefined" ? globalThis : window);
if (typeof module !== "undefined" && module.exports) module.exports = globalThis.ROB;
