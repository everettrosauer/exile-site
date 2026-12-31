/* The jury. In the last round of a run whoever is out has one vote for a friend who is still in, and the island's favorite wins every tie. Secret until the first game starts, then everybody sees who voted for whom.
   The server does all of it and says so in group.jury. Nothing is decided in here: this file only reads that answer, and it has the words. jury.js draws. Both are loaded late, and only when there is a vote (WEEK.jury in week-brain.js).
     JURY.read(d, o)    d: the server's answer to "load" for one league. o: {now, seen: the pot was opened on this phone}. null: no vote in this round, or a server that does not know one. Else
                        {k, id, g, b, nba, me, out, fin, voted, yet, n, of, until, soon, mine, fav, robbed, champ, votes, count, tie, called, tonight}
                        k       "vote" I'm out and have not voted   "voted" my vote is in   "ask" I'm still in, the others vote   "pot" the votes are in, nobody opened the pot on this phone
                                "in" the pot is open, games are on   "none" nobody voted   "done" the round is counted
                        fin     the friends I can vote for: [{id, name, r, hits, tops, back, slept, say:"6 hits", more:"On top twice"}], what speaks for them comes from the rounds of this run
                        voted, yet   rows of those who are out: have voted, have not.   votes [{by, to}] rows, count [{r, n}] the most first: both only when the pot is open
                        fav     row of the island's favorite or null, robbed: who would have won it without the vote, champ: who did, stolen: somebody from the island did (they had more hits than everybody who was still in).   tie: rows on top with the same hits right now, the favorite among them
                        called  my friend won it all
     JURY.order(R)      {list, open}: the votes in the order they are read. It stays open as long as it can, and it is the same on every phone. open: the last one decides it
     JURY.beg(R)        lines for somebody who needs votes. JURY.say(R) the sentences that more than one page says: {pot, fav, sub, fate, tie, called}
   This file needs no page, node runs it (tests/jury/brain.mjs). */
(function(root){
  "use strict"; if (root.JURY) return;
  const T = Date.parse, all = g => ((g && g.rows) || []).concat((g && g.exile) || []), one = n => String(n || "").split(" ")[0], names = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1], s_ = (n, w) => n + " " + w + (n === 1 ? "" : "s"), poss = n => n + "'s";
  /* first names, and one letter more when two of them share it: the same as WEEK.nick */
  const nick = (g, n) => { const w = String(n || "").split(" "); return w[1] && all(g).filter(r => one(r.name) === w[0]).length > 1 ? w[0] + " " + w[1].charAt(0).toUpperCase() : w[0]; };
  const half = v => String(v).replace(/^0?\.5$/, "½").replace(/\.5$/, "½"), times = n => n === 1 ? "once" : n === 2 ? "twice" : n + " times";
  /* the same dice on every phone */
  const dice = words => { let a = 2166136261; for (const c of String(words)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* the rounds of this run that are over, newest first. A row is [id, picks, hits, off, how, place, 1 when Penny picked] */
  function run(g, b){
    const L = ((g && g.rounds) || []).filter(r => r.b !== b.id && Array.isArray(r.rows)).sort((x, y) => T(y.first_at) - T(x.first_at)), out = [];
    for (const r of L){ if (r.champion || (out.length && r.run !== out[0].run) || (b.no && r.no >= b.no) || (b.run && r.run !== b.run)) break; out.push(r); } return out;
  }
  function speaks(r, L){
    let hits = 0, tops = 0, back = 0, slept = 0, n = 0; L.forEach(x => { const q = x.rows.find(y => y[0] === r.id); if (!q) return; n++; hits += Number(q[2]) || 0; if (q[4] === "stay" && q[5] === 1) tops++; if (q[4] === "back") back++; if (q[6]) slept++; });
    return {hits, tops, back, slept, say:n ? half(hits) + (hits === 1 || hits === .5 ? " hit" : " hits") : "", more:!n ? "New here" : tops ? "On top " + times(tops) : back ? "Been to the island" : slept ? "Slept once" : "Never exiled"};
  }

  function read(d, o){
    const g = d && d.group, b = d && d.board, J = g && g.jury; if (!J || !b) return null; o = o || {}; const now = o.now || Date.now(), A = all(g), by = id => A.find(r => r.id === id) || null, me = A.find(r => r.me) || null, nba = d.sport === "nba";
    /* who was in this round and who was out. Once it is counted the rows have moved, "was" has not */
    const inn = r => r.was ? r.was === "in" : (g.rows || []).includes(r), F = A.filter(inn), X = A.filter(r => !inn(r)), L = run(g, b), over = b.status === "final" && !!g.counted, voted = (J.voted || []).map(by).filter(Boolean);
    const fin = F.map(r => Object.assign({id:r.id, name:nick(g, r.name), r}, speaks(r, L))).sort((x, y) => y.hits - x.hits || y.tops - x.tops || (x.name < y.name ? -1 : 1)), votes = J.open ? [] : (J.votes || []).map(([v, f]) => ({by:by(v), to:by(f)})).filter(v => v.by && v.to), N = new Map(); votes.forEach(v => N.set(v.to, (N.get(v.to) || 0) + 1));
    const R = {id:b.id + (g.id || ""), g, b, nba, me, out:!!me && !inn(me), fin, voted, yet:X.filter(r => !voted.includes(r)), n:J.open ? voted.length : votes.length, of:Math.max(J.of || X.length, voted.length), until:J.until || b.first_at, mine:J.mine ? by(J.mine) : null, votes, count:[...N].map(([r, n]) => ({r, n})).sort((x, y) => y.n - x.n || (x.r.name < y.r.name ? -1 : 1)),
      fav:!J.open && J.fav ? by(J.fav) : null, robbed:!J.open && over && J.robbed ? by(J.robbed) : null, champ:over ? A.find(r => r.how === "win") || null : null, stolen:over && !!g.stolen, over, tonight:nba || /bowl/i.test(b.name || "") ? "tonight" : "this week"};
    R.left = T(R.until) - now; R.soon = R.left > 0 && R.left < 2 * 36e5; R.called = !!(R.champ && R.out && R.mine === R.champ);
    /* games are on, and nobody is ahead of the favorite: that is when the vote counts */
    const top = !R.over && !J.open ? Math.max(0, ...F.filter(r => r.picked && !r.penny).map(r => r.hits || 0)) : 0, up = top ? F.filter(r => r.picked && !r.penny && (r.hits || 0) === top) : [], sea = b.steal ? Math.max(0, ...X.filter(r => r.picked).map(r => r.hits || 0)) : 0 /* somebody on the island has more than all of them: then no vote helps */; R.tie = R.fav && up.length > 1 && up.includes(R.fav) && sea <= top ? up : null;
    R.k = J.open ? R.out && J.can !== false ? R.mine ? "voted" : "vote" : "ask" : R.over ? "done" : !votes.length ? "none" : o.seen ? "in" : "pot"; return R;
  }

  /* Read in the order they came in, half of all counts would be over after two. So whoever is behind comes first, and the favorite's last vote (or the one that makes it a tie) comes at the very end */
  function order(R){
    const rnd = dice(R.id), L = R.votes.map(v => ({v, q:rnd()})).sort((a, b) => a.q - b.q).map(x => x.v), N = new Map(), C = R.count, a = C[0] && C[0].r, z = C[1] && C[1].r; if (L.length < 2) return {list:L, open:true};
    const hero = R.fav || z || a, pull = r => { for (let i = L.length - 1; i >= 0; i--) if (L[i].to === r) return L.splice(i, 1)[0]; return L.pop(); }, last = pull(hero), list = [], n = r => N.get(r) || 0, best = x => Math.max(0, ...C.filter(c => c.r !== hero).map(c => n(c.r) + (x === c.r ? 1 : 0)));
    while (L.length){ let k = 0, m = 1e9; L.forEach((v, i) => { const w = Math.abs(n(hero) + (v.to === hero ? 1 : 0) - best(v.to) + .5) + (list.length && list[list.length - 1].to === v.to ? .3 : 0); if (w < m - 1e-9){ m = w; k = i; } }); const v = L.splice(k, 1)[0]; N.set(v.to, n(v.to) + 1); list.push(v); }
    const open = n(hero) <= best(null); list.push(last); return {list, open};
  }

  /* ---------- the words ---------- */
  const people = R => { const g = R.g, N = r => nick(g, r.name); return R.count.filter(c => c.n === R.count[0].n).map(c => N(c.r)); };
  function say(R){
    const g = R.g, N = r => r.me ? "you" : nick(g, r.name), Nn = r => nick(g, r.name), top = R.count[0] ? R.count[0].n : 0, f = R.fav, mine_ = !!f && f.me, w = {};
    w.pot = R.n === 1 ? "One vote in the pot." : R.n + " votes in the pot.";
    w.fav = f ? (mine_ ? "You are the island's favorite" : Nn(f) + " is the island's favorite") : R.n ? "The island is split" : "Nobody voted";
    w.sub = f ? (mine_ ? "You win" : "Wins") + " every tie " + R.tonight + "." : R.n ? names(people(R)) + " got " + (top === 1 ? "one" : top) + " each. Nobody gets it." : "So there is no favorite " + R.tonight + ".";
    w.how = !R.n ? "" : R.n === 1 ? "One vote was enough." : f ? top === R.n ? "Every single vote." : top + " of " + R.n + " votes." : "";
    w.tie = R.tie && f ? "Tied. The island is on " + (mine_ ? "your" : poss(Nn(f))) + " side." : "";
    /* the vote made the difference */
    const L = R.robbed && R.champ ? [R.robbed, R.champ] : null; w.fate = !L ? "" : (() => { const [r, c] = L, a = r.me ? "You" : Nn(r), z = c.me ? "you" : Nn(c); return a + " and " + z + " were tied. The island had voted for " + z + "."; })();
    w.called = R.called ? R.robbed ? "You called it. Your vote did that." : "You called it." : R.stolen && R.champ && R.champ.me && R.mine ? "You voted for " + Nn(R.mine) + ". Then you took it yourself." : ""; return w;
  }
  /* ten ways to ask for a vote. Never mean about a real friend, and never about money */
  function beg(R){
    const rnd = dice(R.id + (R.me ? R.me.id : "")), foe = R.fin.filter(f => !f.r.me), rival = foe.length ? foe[Math.floor(rnd() * foe.length)].name : "", L = [
      "Dear island, I think about you every day. Vote for me.",
      "Vote for me and I will bring sunscreen.",
      "I'm not begging. This is how I always stand.",
      "One vote. That's all I ask. And snacks.",
      "Exile looks good on you. So would voting for me.",
      "I always liked you best. All of you. Equally.",
      "If I win this, I'm naming my next fish after you.",
      rival ? "A vote for me is a vote against " + rival + ". Think about it." : "A vote for me is a vote for peace.",
      "I never said anything bad about you. Do not check the chat.",
      "Remember who laughed at your joke in 2024. That was me."];
    for (let i = L.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L;
  }
  root.JURY = {read, order, say, beg, nick, names, half, poss, s_, run};
})(typeof window === "undefined" ? globalThis : window);
