/* The crew: what a group is worth as a group, not who is winning in it. This is the part that thinks, no page in here (node runs it: tests/crew/brain.mjs).
   It reads the answer of the function knockout to "load", asks for nothing and stores nothing, so every phone of a group counts the same.
     CREW.level(n)       how many frames the crest of n friends has earned, 0 to 5. CREW.LEVELS[i] = {n, k, name}
     CREW.next(n)        the frame after this one: {i, n, k, name, left}. null: nothing above it
     CREW.way(n)         "One more and your crest turns gold."
     CREW.house(d, o)    the full house. null when the server does not send the past rounds, or the group is one person
       {n, plus, now, weeks, broke}
       n      full houses in a row, the fire on the crest. The one that runs now counts from the second everybody is in
       plus   the server only sends the last 24 nights: all of them were full, so it may be more than n
       now    the round that runs: {key, name, of, in:[id], out:[id], full, can, lost, was, board}. can: there is still time to pick. lost: there is not, and somebody is missing. was: the fire before it
              board: the same {of, in, out, full} for the board of now alone. For the NFL that is the round, for the NBA it is tonight, and CREW.count wants that one
       weeks  the ones before: {key, name, at, full, out:[id], n}
       broke  the last thing that happened was that a fire went out: {n, out:[id], name, at}
     CREW.tree(g)        who brought whom: {roots:[{id, d, gone, kids}], by, n(id), size, known}, null when the server does not know it yet
     CREW.recruiter(g)   who brought the most, at least two: {id, n}
     CREW.plate(g)       "Group No. 7 of the first 100" for the first hundred groups, else ""
   The rules of a full house in words: everybody who could pick did, before there was no time left. NFL: one board is one round. NBA: one week is one round, and it is full when everybody picked on
   at least one of its nights (four nights a week, eight friends: every night would be 32 times remembering, nobody keeps that up). Friends in exile count, they play to come back.
   A friend who came too late for a round does not count in it, from the next one on they do (as long as they still can pick, everybody waits for them too). Whoever left stays in the rounds they were in. A round that nobody in the group picked puts the fire out,
   unless there was none before it: then the group is just new. */
(function(root){
  "use strict";
  const T = Date.parse, DAY = 864e5, LEVELS = [{n:1, k:"", name:""}, {n:3, k:"wood", name:"Wood"}, {n:5, k:"bronze", name:"Bronze"}, {n:8, k:"silver", name:"Silver"}, {n:12, k:"gold", name:"Gold"}, {n:20, k:"diamond", name:"Diamond"}], TOP = LEVELS.length - 1, FOUNDERS = 100;
  const WORDS = "Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve".split(" "), num = n => WORDS[n] || String(n), low = t => t.charAt(0).toLowerCase() + t.slice(1), cap = t => t.charAt(0).toUpperCase() + t.slice(1), and = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1];
  const level = n => { let i = 0; while (i < TOP && n >= LEVELS[i + 1].n) i++; return i; }, next = n => { const i = level(n) + 1; return i > TOP ? null : Object.assign({i, left:LEVELS[i].n - n}, LEVELS[i]); };
  const turn = i => i === 1 ? "gets its first frame" : i === TOP ? "turns into diamond" : "turns " + LEVELS[i].k, way = n => { const x = next(Math.max(1, n || 1)); return x ? num(x.left) + " more and your crest " + turn(x.i) + "." : "The best frame there is."; };

  /* ---------- the rounds in order ---------- */
  const NFL = {wc:19, div:20, conf:21, sb:22}, nth = b => { const m = /^nfl(\d\d)-(w?)(\w+)$/.exec(b) || [0, 26, "w", 0]; return +m[1] * 100 + (m[2] && +m[3] ? +m[3] : NFL[m[2] + m[3]] || 0); };      /* where a football round stands in its season: the ones that nobody picked come as a bare id */
  const plus = (day, n) => new Date(T(day + "T12:00:00Z") + n * DAY).toISOString().slice(0, 10), monday = day => plus(day, -((new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7)), MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "), weekOf = run => { const m = /(\d{4})-(\d\d)-(\d\d)$/.exec(run); return m ? "Week of " + MON[+m[2] - 1] + " " + +m[3] : "This week"; };
  const late = (how, n, id, before) => how === "exile" && !n && !(before && before.rows.some(q => q[0] === id));      /* the same rule as in table-brain.js: came too late, did not pick and never was in this run */
  function house(d, o){
    o = o || {}; const g = d && d.group; if (!g || !Array.isArray(g.rounds)) return null; const nba = d.sport === "nba", b = d.board || d.early || null, mem = d.crew || (g.rows || []).concat(g.exile || []); if (Math.max(g.players || 0, mem.length) < 2) return null;
    /* a counted board this person has not seen the show of yet (hush) is read like one that still runs, from who has picked: that is no secret since the lock, who went home is */
    const R = g.rounds.filter(r => !(o.hush && b && r.b === b.id)).sort((x, y) => T(x.first_at) - T(y.first_at)), counted = !!b && !o.hush && g.rounds.some(r => r.b === b.id), W = new Map(), put = (key, name, at, pos) => { if (!W.has(key)) W.set(key, {key, name, at, pos, S:new Map()}); return W.get(key); };
    const keyOf = r => nba ? r.run : r.b, posOf = k => nba ? T((/(\d{4}-\d\d-\d\d)$/.exec(k) || [0, "2026-01-05"])[1]) : nth(k);
    R.forEach((r, i) => { const k = keyOf(r), w = put(k, nba ? weekOf(r.run) : r.name, r.first_at, posOf(k)), before = R.slice(0, i).reverse().find(x => x.run === r.run); if (r.rows.length > 1) r.rows.forEach(q => { if (!late(q[4], q[1], q[0], before)) w.S.set(q[0], w.S.get(q[0]) || q[1] > 0); }); });
    /* a board that nobody in here picked. For an NBA night the week it was in goes on, it only counts when there is nothing else of that week */
    (g.slept || []).forEach(id => { if (b && id === b.id) return; const day = id.slice(4), k = nba ? "nba-week-" + monday(day) : id; if (!W.has(k)) Object.assign(put(k, nba ? weekOf(k) : "", nba ? day + "T23:00:00Z" : null, posOf(k)), {dead:true}); });
    let now = null; if (b){
      const k = nba ? b.run : b.id, can = b.status === "open" && (b.lines || []).filter(l => !(l.starts && T(l.starts) <= (o.now || Date.now())) && !l.result).length >= 3, x = d.next, rest = nba && !!x && !x.new_run && (b.no || 1) < (b.of || 1), before = R.filter(r => r.run === b.run && r.b !== b.id).pop(), w = put(k, nba ? weekOf(b.run) : b.name, b.first_at, posOf(k));
      const dead = !counted && !can && !mem.some(r => r.was !== "out" && r.picked && !r.penny);      /* nobody who was still in picked: the server throws such a board away, so it does here (nba: the week goes on without that night) */
      if (!counted && !(nba && dead)) mem.forEach(r => { const n = r.picked && !r.penny ? 1 : 0; if (can || !(r.was === "out" && !n && !(before && before.rows.some(q => q[0] === r.id)))) w.S.set(r.id, w.S.get(r.id) || n > 0); });
      if (nba) [...w.S.keys()].forEach(id => { if (!w.S.get(id) && !mem.some(r => r.id === id)) w.S.delete(id); });      /* left in the middle of the week, without a pick: nobody has to wait for them */
      const S = [...w.S], out = S.filter(q => !q[1]).map(q => q[0]), in_ = S.filter(q => q[1]).map(q => q[0]), open = can || rest; w.now = true; now = {key:k, name:w.name, of:S.length, in:in_, out, full:S.length > 1 && !out.length, can, open, lost:!open && !!out.length && S.length > 1, none:!nba && dead, at:b.first_at};
      const M = mem.filter(r => can || r.picked || !(r.was === "out" && !(before && before.rows.some(q => q[0] === r.id)))), inn = M.filter(r => r.picked && !r.penny).map(r => r.id); now.board = {of:M.length, in:inn, out:M.filter(r => !r.picked || r.penny).map(r => r.id), full:M.length > 1 && inn.length === M.length};
    }
    /* and now the counting. A round with less than two people in it is not there at all */
    const L = [...W.values()].sort((x, y) => x.pos - y.pos), weeks = []; let n = 0, broke = null, cut = nba && g.rounds.length + (g.slept || []).length >= 24, first = true, plus_ = false;
    L.filter(w => !w.now).forEach(w => {
      if (first && cut && (w.S.size || w.dead)){ first = false; const r = R.find(q => q.run === w.key); if (w.dead || (r && r.no > 1)) return; }      /* the oldest week of a long list has lost its first nights: nobody can tell any more whether it was full */
      if (!w.dead && w.S.size < 2) return; first = false; const out = [...w.S].filter(q => !q[1]).map(q => q[0]), full = !w.dead && !out.length; if (full){ n++; broke = null; } else { broke = n ? {n, out, name:w.name, at:w.at, key:w.key} : null; n = 0; } weeks.push({key:w.key, name:w.name, at:w.at, full, out, n});
    });
    if (cut && weeks.length && weeks.every(w => w.full)) plus_ = true;
    if (now){ now.was = n; if (now.full){ n++; broke = null; } else if (now.lost){ broke = n ? {n, out:now.none ? [] : now.out, name:now.name, at:now.at, key:now.key, now:true} : null; n = 0; plus_ = false; } }
    return {n, plus:plus_ && n > 0, now, weeks, broke, best:Math.max(n, 0, ...weeks.map(w => w.n)), nba, hush:!!o.hush};
  }

  /* ---------- the words. who(id): a first name, "you", or "" when that one has left ---------- */
  const weeks = n => num(n) + (n === 1 ? " week" : " weeks"), some = (ids, who) => { const L = ids.map(who), me = L.indexOf("you"); if (me > 0) L.unshift(L.splice(me, 1)[0]); return !ids.length ? "everybody" : L.length > 2 ? low(num(L.length)) + " of you" : L.some(x => !x) ? L.length > 1 ? "two of you" : "somebody" : and(L); };
  const broken = (x, who) => (x.n === 1 ? "The fire burned for one week." : weeks(x.n) + ".") + " Then " + some(x.out, who) + " forgot.";
  function count(w, who){
    if (!w || w.of < 2) return ""; if (w.full) return w.of === 2 ? "Full house. You are both in." : "Full house. All " + w.of + " are in."; const i = w.in.length, o = w.out, a = !i ? "Nobody is in yet." : i + " of " + w.of + (i === 1 ? " is in." : " are in."), L = o.map(who), n = o.length;
    if (!i) return a; if (n > 2 || L.some(x => !x)) return a + " " + num(n) + " to go."; const s = some(o, who); return a + " " + cap(s) + (n > 1 || s === "you" ? " are" : " is") + " holding it up.";
  }

  /* ---------- who brought whom ---------- */
  function tree(g){
    const L = g && Array.isArray(g.tree) ? g.tree.filter(x => Array.isArray(x) && x[0]) : null; if (!L) return null; const by = new Map(L.map(x => [x[0], x[1] || null])), kids = new Map(), roots = [];
    L.forEach(([id]) => { let up = by.get(id), n = 0; if (up && !by.has(up)) up = null; for (let x = up; x && n <= L.length; n++){ if (x === id){ up = null; break; } x = by.get(x); } if (n > L.length) up = null; if (up !== by.get(id)) by.set(id, up); if (!up) roots.push(id); else kids.set(up, (kids.get(up) || []).concat(id)); });
    const node = (id, d) => ({id, d, gone:/^gone /.test(id), kids:(kids.get(id) || []).map(k => node(k, d + 1))}), here = id => !/^gone /.test(id); return {roots:roots.map(id => node(id, 0)), by, n:id => (kids.get(id) || []).filter(here).length, size:L.filter(x => here(x[0])).length, known:L.filter(x => here(x[0]) && by.get(x[0])).length, kids:id => kids.get(id) || []};
  }
  /* the list comes in the order they joined, so with the same number it is the one who got there first */
  function recruiter(g){ const t = tree(g); if (!t) return null; const n = new Map(); let best = null; t.by.forEach((up, id) => { if (!up || /^gone /.test(id) || /^gone /.test(up)) return; const c = (n.get(up) || 0) + 1; n.set(up, c); if (c > 1 && (!best || c > best.n)) best = {id:up, n:c}; }); return best; }
  /* "You brought Jake. Jake brought Theo and Maya." */
  function told(t, who){ if (!t) return ""; const out = [], go = L => { L.forEach(x => { const k = x.kids.filter(y => !y.gone); if (k.length) out.push((x.gone ? "Someone who left" : cap(who(x.id) || "Somebody")) + " brought " + and(k.map(y => who(y.id) || "somebody")) + "."); }); L.forEach(x => go(x.kids)); }; go(t.roots); return out.join(" "); }

  const founder = g => !!g && Number.isInteger(g.number) && g.number > 0 && g.number <= FOUNDERS, plate = g => founder(g) ? "Group No. " + g.number + " of the first 100" : "", left = d => { const n = d && d.founding && d.founding.left; return Number.isInteger(n) && n > 0 && n <= FOUNDERS ? (n > 50 ? "Be one of the first 100 groups." : "First 100 groups: " + n + " left.") : ""; };
  const CREW = {LEVELS, level, next, way, turn, num, weeks, house, broken, count, some, tree, recruiter, told, plate, left};
  root.CREW = Object.assign(root.CREW || {}, CREW); if (typeof module !== "undefined" && module.exports) module.exports = CREW;
})(typeof window !== "undefined" ? window : globalThis);
