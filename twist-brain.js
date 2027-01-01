/* The twist of the week on /tonight: one small new rule, from Monday to Sunday. Everybody hears about it on Monday, and a week later it is gone. This is the brain: which rule it is, what it says and how it counts.
   No page in here, so a test runs it with node (twist.test.mjs). tonight-brain.js asks it while it counts a night (score), tonight.js says it and draws it. Without this file every night is an ordinary one.
     TWIST.of(day)          the twist of a night by its date ("2027-01-11"), or null: an ordinary night. Nothing about it stands in a link. Every phone knows it by the date, so a night that has begun can not change its rule, and an old one counts
                            the way it was played. That is why a week that has begun is never changed in here. New ones go to the end of the list, one for every Monday. null in the list is an ordinary week:
                            put it in place of a twist that was not on the site before its Monday, 10 in the morning in New York, or the nights before that are counted again by a rule nobody knew
     TWIST.at(T, d)         the same for a night at a table of tonight-brain.js, or for the next one there. null for a table that has not had a real night before this one (or no table yet: T null): the first night has the plain rules. null as well for a quick round (n.o)
                            and for a night somebody plays again alone ("again1"): the cards are old ones, so the rule is the ordinary one
     TWIST.first(T, d)      the first night of this week at this table that has the rule. Then the chat gets its line. The page always says it in the small line under the headline, the headline is the punishment
     TWIST.end(T, d, S, me) one sentence for the result, or "". S: what TNB.score gives. me: that one is "you"
     TWIST.line(T, d)       the rule for the small line under the headline. In the week of the coin with the number so far, from the second night on
     TWIST.count(X, T, d, men)      the rule on a whole table, called by TNB.score and nobody else. What it writes stands above it
     TWIST.WEEKS            all of them in their order, each with from: the Monday it begins
   A twist {id, kind, from, name, line, chat, end, and its rule}
     kind   what it turns: never the same kind two weeks in a row
     name   less than 28 letters: the tag beside the clock on a wide window
     line   the rule in one sentence that somebody understands who has never heard of it, small, under the headline
     chat   for the group chat on the first night, 90 letters at most
   Its rule, only what it needs:
     guest  Penny sits there, too, and flips the first three cards on the table. She is outside of the order (coin and lost in TNB.score): she never wins, she is never last, and nobody waits for her. How many lost to her stands on the wall (T.g)
     flip   a miss counts, a hit does not
     times(p, m, men, c)    what a card counts, 1 or 2. p: the pick, m: whose it is, c: the cards of the night in their order
     dark(men, c)           how many doubles somebody may still have face down, as far as the others know. Without it there is no secret about them
     two(c, picks)          the cards that wear a times two while somebody picks. picks: the ones that are taken already, both without their side
     plus(T, d)             who starts with half a hit
     back   after a miss the next hit counts double
     does(n)                how many do what the sign says when n friends are in. Without it: one
   What a friend has taken stays a secret until the card turns: nothing in here, not the order and not "safe", may tell. */
(root => {
  "use strict";
  const FROM = "2027-01-04", DAY = 864e5, noon = d => Date.parse(d + "T12:00:00Z"), isDay = d => typeof d === "string" && /^20\d\d-\d\d-\d\d$/.test(d), week = d => isDay(d) ? Math.floor((noon(d) - noon(FROM)) / (7 * DAY)) : -1, seen = p => p.on || p.res !== null, card = p => p.r.slice(0, -1), end_ = c => c[c.length - 1];
  /* the last night before this one that stands on the wall. Only nights that were over when tonight's cards were laid out (n.t, in minutes): so it is the same one all evening */
  const eve = (T, d) => { const t = T.n[d] ? T.n[d].t * 6e4 : 0; return Object.keys(T.h || {}).filter(q => isDay(q) && (noon(q) + 17 * 36e5 <= t || q < d && T.n[q] && T.n[q].t < T.n[d].t)).sort().pop() || ""; };

  /* "Jake, Cole and Wes", "Jake, Cole and 3 more". You first */
  const names = L => { const M = L.slice().sort((a, b) => (b === "you") - (a === "you")), n = M.length; return n < 2 ? M[0] || "" : n < 4 ? M.slice(0, -1).join(", ") + " and " + M[n - 1] : M.slice(0, 2).join(", ") + " and " + (n - 2) + " more"; };

  /* y(m): the name of somebody, or "you". u: who would have been last with the same picks in any other week, or null when it is the same one */
  const WEEKS = [
    /* January 4. Nobody has to learn anything: one more at the table, and a line that nobody wants to read about themselves. Somebody always wins and somebody always does it. Until January 1 she played for real: "Penny wins with 3 hits" and "Nobody does it" ruined both evenings of a table that tried it */
    {id:"penny", kind:"guest", name:"Penny plays too", line:"Penny the coin plays too this week. Don't lose to a coin.", chat:"This week Penny plays too. She is a coin. Don't lose to a coin.",
      guest:true, end:(S, y) => !S.coin ? "" : S.lost.length ? (S.in > 2 && S.lost.length === S.in ? "everybody" : names(S.men.filter(m => S.lost.includes(m.k)).map(y))) + " lost to a coin." : S.coin.left ? "" /* one of hers is still out, nobody waits for it */ : "Nobody lost to a coin. She is not angry."},
    /* January 11, the wild card games. The last card on the table, by its place and not by the clock: it belongs to the games that start last, and a game that is moved takes the double along */
    {id:"wild", kind:"double", name:"Wild card week", line:"This week the card with the \u00d72 counts double.", chat:"This week one card counts double. Try not to fight over it.",
      times:(p, m, men, c) => card(p) === end_(c) ? 2 : 1, dark:(men, c) => men.some(m => m.picks.some(p => card(p) === end_(c) && seen(p))) ? 0 : 1, two:c => [end_(c)],
      end:(S, y, u) => { const p = S.last.picks.find(p => p.n === 2); return u ? "Without the \u00d72 it would be " + y(u) + "." : !p ? y(S.last) + " left the \u00d72 on the table." : p.res ? "Not even the \u00d72 could save " + y(S.last) + "." : "The \u00d72 let " + y(S.last) + " down."; }},
    /* January 18. The same night upside down, for everybody who never gets one right */
    {id:"wrong", kind:"mirror", name:"Wrong is right", line:"This week misses win, so pick 3 that fail.", chat:"This week wrong is right. Pick 3 that fail. Bad week to know ball.",
      flip:true, end:(S, y) => y(S.last) + " knew too much."},
    /* January 25. Four weeks in, somebody is tired of being last */
    {id:"second", kind:"start", name:"Second chance", line:"Whoever was last starts with half a hit.", chat:"This week whoever was last starts the next night with half a hit. Mercy exists.",
      plus:(T, d) => { const [z, a] = T.h[eve(T, d)] || []; return z === "penny" && a === z ? "" /* only one came */ : z || ""; },
      end:(S, y, u) => { const h = S.men.find(m => m.plus); return h && u && u.k === h.k ? "Half a hit saved " + y(h) + "." : !h ? "" : h === S.last ? "Not even half a hit could save " + y(h) + "." : y(h) + " did not even need the half hit."; }},
    /* February 1, no football. The late games out west are worth staying up for */
    {id:"last", kind:"double", name:"Save the best for last", line:"This week your last card counts double.", chat:"This week your last card of the night counts double. Nobody goes to bed early.",
      times:(p, m) => p === m.row[m.row.length - 1] ? 2 : 1, two:(c, picks) => picks.slice().sort((a, b) => c.indexOf(a) - c.indexOf(b)).slice(-1),
      end:(S, y, u) => { const p = (S.last.row || []).slice(-1)[0]; return u ? "Any other week it would be " + y(u) + "." : !p ? "" : p.res ? "Not even a double could save " + y(S.last) + "." : "The last card let " + y(S.last) + " down."; }},
    /* February 8. The Super Bowl and Valentine's Day are on the same Sunday */
    {id:"pair", kind:"stakes", name:"Nobody does it alone", line:"Four or more? The last two do it together.", chat:"This week the last two do it together. We need four. Happy Valentine's Day.",
      does:n => n > 3 ? 2 : 1, end:(S, y) => S.does.length < 2 ? "" : S.men.filter(m => S.does.includes(m.k)).map(y).sort((a, b) => (b === "you") - (a === "you")).join(" and ") + " do it together."},
    /* February 15, the All Star break. What the others took is a secret until the card turns, so before that nobody is told that they are alone with it */
    {id:"lone", kind:"others", name:"Lone star week", line:"A hit nobody else has counts double.", chat:"This week a hit nobody else has counts double. So stop copying.",
      times:(p, m, men) => seen(p) && !men.some(o => o !== m && o.picks.some(q => q.r === p.r)) ? 2 : 1, dark:() => 3,
      end:(S, y, u) => { const n = m => m.picks.filter(p => p.n === 2 && p.res === 1).length, m = S.men.reduce((a, b) => n(b) > n(a) ? b : a); return u ? "Any other week it would be " + y(u) + "." : n(m) ? y(m) + " had " + (n(m) > 1 ? n(m) + " hits" : "a hit") + " nobody else had." : "Nobody had a hit alone tonight."; }},
    /* February 22. The NBA comes back on Thursday */
    {id:"back", kind:"comeback", name:"Comeback week", line:"After a miss your next hit counts double.", chat:"Comeback week. After a miss your next hit counts double. So stay.",
      back:true, end:(S, y, u) => { const m = S.men.find(m => m.picks.some(p => p.n === 2 && p.res === 1)); return u ? "Any other week it would be " + y(u) + "." : m ? y(m) + " missed and came back." : "Nobody came back tonight."; }}
  ].map((X, i) => X && Object.assign({from:new Date(noon(FROM) + i * 7 * DAY).toISOString().slice(0, 10)}, X));

  /* been: this table had a real night before this one, somebody picked three or it hangs on the wall. The very first night of a table has the plain rules: nobody learns two things at once */
  const nights = T => [...new Set([...Object.keys(T.h || {}).filter(isDay), ...Object.keys(T.n || {}).filter(q => !T.n[q].o && Object.keys(T.n[q].p || {}).length)])], been = (T, d) => nights(T).some(q => q < d);
  const of = d => WEEKS[week(d)] || null, at = (T, d) => !T || T.id === "again1" || ((T.n || {})[d] || {}).o || !been(T, d) ? null : of(d);
  const first = (T, d) => !!T && !!at(T, d) && !nights(T).some(q => q < d && week(q) === week(d) && at(T, q));

  /* ---------- how it counts ----------
     Every pick has its result already (res: 1 hit, 0 miss, .5 half, null open) and its chance while it is open (up, 0 to 1). This writes
       p.n          what the card counts, 1 or 2. A card that lies face down says 1
       m.row        the picks in the order they start: by their place on the table, never by the clock. A game that is moved changes nothing
       m.plus       half a hit to begin with, or 0
       m.hits m.up  what somebody has, and how much more to expect
       m.lo m.hi    what they end with at least and at most, whatever the open cards do. Safe and lost are worked out with these two */
  function count(X, T, d, men){
    const c = T.n[d].c, lucky = X.plus ? X.plus(T, d) : "", sum = (L, f) => L.reduce((n, p) => n + f(p), 0);
    men.forEach(m => { m.row = m.picks.slice().sort((a, b) => c.indexOf(card(a)) - c.indexOf(card(b))); m.plus = lucky && m.k === lucky ? .5 : 0; }); const secret = X.dark ? X.dark(men, c) : 0;
    men.forEach(m => {
      if (X.back) return comeback(m); const w = p => X.times ? X.times(p, m, men, c) : 1, known = p => X.dark && !seen(p) ? 1 : w(p), open = m.row.filter(p => p.res === null); m.row.forEach(p => { p.n = p.hid ? 1 : w(p); });
      m.hits = m.lo = m.plus + sum(m.row, p => (p.res || 0) * known(p)); m.up = sum(open, p => p.up * known(p)); m.hi = m.hits + sum(open, known) + Math.min(secret, open.filter(p => !seen(p)).length);
    });
  }
  /* after a miss the next hit counts double. A half counts half and the double waits for the next one. A card that is still open is passed over: the first one after a miss wears the times two, until a later hit has it */
  const walk = (row, res) => { const n = row.map(() => 1); let two = false, next = -1, sum = 0; res.forEach((r, i) => { if (r === null){ if (two && next < 0) n[next = i] = 2; } else if (r === 0){ two = true; next = -1; } else if (r === 1){ sum += two ? 2 : 1; if (two){ n[i] = 2; if (next >= 0) n[next] = 1; } two = false; next = -1; } else sum += r; }); return {sum, n}; };
  function comeback(m){
    const now = m.row.map(p => p.res), open = now.map((r, i) => i).filter(i => now[i] === null), W = walk(m.row, now); m.row.forEach((p, i) => { p.n = p.hid ? 1 : W.n[i]; }); let lo = Infinity, hi = 0, mean = 0;
    /* every way the open cards can fall: a miss, a hit, or a game without a result (it counts for the least and the most, nobody expects it) */
    for (let i = 0; i < 3 ** open.length; i++){ const r = now.slice(); let q = 1, z = i; open.forEach(j => { r[j] = [0, 1, .5][z % 3]; q *= [1 - m.row[j].up, m.row[j].up, 0][z % 3]; z = Math.floor(z / 3); }); const s = walk(m.row, r).sum; lo = Math.min(lo, s); hi = Math.max(hi, s); mean += q * s; }
    m.hits = W.sum; m.lo = lo; m.hi = hi; m.up = mean - W.sum;
  }

  /* ---------- the sentence for the result ---------- */
  const usual = (X, S) => { const hits = m => m.picks.reduce((n, p) => n + (p.res === null ? 0 : X.flip ? 1 - p.res : p.res), 0), far = m => X.flip ? -m.far : m.far; return S.men.filter(m => !m.house || S.in < 2).sort((a, b) => hits(b) - hits(a) || far(b) - far(a) || a.t - b.t || (a.k < b.k ? -1 : 1)).pop(); };
  const end = (T, d, S, me) => { const X = at(T, d); if (!X || !S || !S.over || !S.last) return ""; const u = usual(X, S), t = X.end(S, m => m.k === me ? "you" : m.n, u && u.k !== S.last.k ? u : null, d); return t.charAt(0).toUpperCase() + t.slice(1); };

  /* how the coin does in this week at this table, before the night d: {won, of}, or null. Every night that is over left two numbers on the wall (T.g, TNB.ended), so it is the same on every phone */
  const tally = (T, d) => { const X = at(T, d), G = T && T.g || {}, L = X && X.guest ? Object.keys(G).filter(q => isDay(q) && q < d && week(q) === week(d)).map(q => G[q]) : []; return L.length ? {won:L.reduce((n, x) => n + x[0], 0), of:L.reduce((n, x) => n + x[1], 0)} : null; };
  const line = (T, d) => { const X = at(T, d), n = tally(T, d); return !X ? "" : !n ? X.line : n.won ? "Penny beat " + n.won + " of " + n.of + " so far. Don't lose to a coin." : "Penny beat nobody so far. Don't be the first."; };

  const TWIST = {WEEKS, of, at, first, end, count, eve, line, tally};
  if (typeof module !== "undefined" && module.exports) module.exports = TWIST; else root.TWIST = TWIST;
})(typeof globalThis !== "undefined" ? globalThis : this);
