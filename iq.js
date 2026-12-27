/* Ball IQ: 15 questions, one number, a head that grows. The oldest idea of the house: do you know ball?
   Your guy stands in a spotlight. Every right answer blows his head up a little, every miss lets some air out. The size of the head IS the number, all the time.
   The test adapts like a real one: right makes the next question harder, a miss makes it easier (level 1 to 10). number() works out how much somebody knows from how hard the ones
   were that he got right, 60 to 160 with 100 in the middle, plus up to 5 points for being fast.
   Every question comes from the pool of the day and from finals of this season: make() throws it with the dice "iq nfl 2026-12-27 q3 l5", so friends who are at the same place get the same one.
   No question is asked unless exactly one answer is right: every maker checks that itself, and judge() checks it again.
   The first test of the day is the official one and stays for the day. After that it is practice. All of it stays on this device. */
(function(){
  "use strict";
  const {h, btn, ico} = AR, {$, el} = EX, calm = () => AR.CALM.matches, root = $("iq"), say = t => { $("iq-say").textContent = t; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ALL = 15, SECS = 12;
  const lap = matchMedia("(min-width:900px)");

  /* ---------- the number ---------- */
  const HARD = L => 64 + 8.8 * L;      /* how hard a question of a level is, on the scale of the number itself. A lucky guess counts for little, and one slip (8 in 100) sinks nobody */
  function number(marks){
    let s = 0, w = 0; for (let t = 30; t <= 190; t += 2){ let p = Math.exp(-((t - 100) ** 2) / 450); for (const m of marks){ const c = 1 / m.n, q = c + (.92 - c) / (1 + Math.exp((HARD(m.L) - t) / 10)); p *= m.ok ? q : 1 - q; } s += p * t; w += p; }
    const fast = marks.reduce((a, m) => a + (m.ok ? m.left : 0), 0) / ALL * 5; const d = s / w - 100; return clamp(Math.round(100 + d * (d > 0 ? 1.16 : .95) + fast), 60, 160);
  }
  const TITLES = [[69, "Watches for the commercials", "Came for the halftime show. Stayed for the ads."], [78, "Here for the snacks", "The dip is great. The takes are not."], [87, "Knows the mascots", "Every one of them. By first name."], [95, "Nods along", "Says \"good defense\" and hopes it was."], [103, "Certified fan", "Right in the middle. The couch is proud."],
    [111, "Armchair coach", "Yells \"run it\" and is right half the time."], [120, "Group chat professor", "Sends stats nobody asked for."], [130, "Film room rat", "Watches the replay of the replay."], [143, "Should be on the broadcast", "Turn the sound off. Let this one talk."], [999, "Give this person a front office", "Somebody call the owner. Any owner."]];
  const rankOf = n => TITLES.find(t => n <= t[0]);

  /* ---------- the questions ---------- */
  const val = (r, k) => { const v = ["ht", "age"].includes(k) ? r[k] : r.s ? r.s[k] : null; return v === undefined || v === null || !isFinite(v) ? null : Number(v); };
  const whole = v => AR.num(v), one = v => Number(v).toFixed(1), feet = v => Math.floor(v / 12) + "'" + v % 12 + '"', D = /^(LB|DE|DT)$/;
  const CATS = {
    nfl:[{k:"passYds", ask:"passing yards", min:600, pos:/QB/, w:4}, {k:"passTD", ask:"touchdown passes", min:4, pos:/QB/, w:3}, {k:"int", ask:"picks thrown", min:2, pos:/QB/, w:1.5}, {k:"rushYds", ask:"rushing yards", min:120, pos:/RB|QB/, w:4}, {k:"rushTD", ask:"rushing touchdowns", min:1, pos:/QB|RB/, w:2}, {k:"recYds", ask:"receiving yards", min:180, w:4}, {k:"rec", ask:"catches", min:16, w:3}, {k:"recTD", ask:"touchdown catches", min:1, w:2}, {k:"sacks", ask:"sacks", min:1, pos:D, w:2.5, show:v => String(v)}, {k:"tkl", ask:"tackles", min:20, pos:/LB|DE|DT|S|CB/, w:1}],
    nba:[{k:"pts", ask:"points a game", min:6, w:4, show:one}, {k:"reb", ask:"rebounds a game", min:2.5, w:3, show:one}, {k:"ast", ask:"assists a game", min:1.5, w:3, show:one}, {k:"tpm", ask:"threes a game", min:.8, w:3, show:one}, {k:"blk", ask:"blocks a game", min:.4, w:1.5, show:one}, {k:"stl", ask:"steals a game", min:.6, w:1.5, show:one}],
  };
  const LINES = {QB:[["passYds", "pass yards"], ["passTD", "pass TDs"], ["int", "picks"]], RB:[["rushYds", "rush yards"], ["rushTD", "rush TDs"], ["rec", "catches"]], WR:[["rec", "catches"], ["recYds", "rec yards"], ["recTD", "TDs"]], TE:[["rec", "catches"], ["recYds", "rec yards"], ["recTD", "TDs"]], nba:[["pts", "points"], ["reb", "rebounds"], ["ast", "assists"]]};
  const PRIZES = {nfl:["MVP", "Super Bowl MVP", "Heisman Trophy", "Offensive Player of the Year", "Defensive Player of the Year", "Offensive Rookie of the Year", "Defensive Rookie of the Year", "Comeback Player of the Year"], nba:["MVP", "Finals MVP", "Defensive Player of the Year", "Rookie of the Year", "Sixth Man of the Year", "Most Improved Player", "All-Star MVP"]};
  const dot = t => t.endsWith(".") ? t : t + ".", last = r => String(r.last || r.name).replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, ""), club = (t, g) => { const c = ART.team(t, g); return c.city + " " + c.nick; }, born = r => Date.parse(r.born);
  const pick = (a, dice) => a[Math.floor(dice() * a.length)], some = (a, n, dice) => AR.shuffle(a, dice).slice(0, n), lone = (a, f) => a.filter(f).length === 1;
  /* who can be asked about: the stars on level 1, deep into the bench on level 10 */
  const deep = (P, L, g) => P.slice(L > 4 ? (L - 4) * 8 : 0, Math.round(g === "nfl" ? 14 + 3.3 * L * L : 12 + 2.3 * L * L));
  const ring = (right, wrong, dice) => { const o = AR.shuffle([right].concat(wrong), dice); return {o, right:o.indexOf(right)}; };

  /* Every maker gets {P: the pool, L: level, g: league, dice, G: finals, not: men already asked about} and gives back a question, or null when the dice were bad (it is asked again). */
  const KINDS = {
    more:{sub:"stats", make({P, L, g, dice, not}){
      let x = dice() * CATS[g].reduce((s, c) => s + c.w, 0); const c = CATS[g].find(q => (x -= q.w) <= 0) || CATS[g][0], ok = r => { const v = val(r, c.k); return (!c.pos || c.pos.test(r.pos)) && v !== null && v >= c.min; }, all = P.filter(ok), show = c.show || whole; if (all.length < 8) return null;
      const m = all.reduce((s, r) => s + val(r, c.k), 0) / all.length, sd = Math.sqrt(all.reduce((s, r) => s + (val(r, c.k) - m) ** 2, 0) / all.length) || 1, B = deep(P, Math.max(3, L), g).filter(ok), a = B.length > 4 ? pick(B, dice) : null; if (!a || not.has(a.id)) return null;
      const lo = 1.5 * Math.pow(.8, L - 1), v = val(a, c.k), b = pick(B.filter(r => { const z = Math.abs(val(r, c.k) - v) / sd; return r.id !== a.id && last(r) !== last(a) && z >= lo && z <= lo * 2.4 + .1 && show(val(r, c.k)) !== show(v); }), dice); if (!b) return null;
      const o = AR.shuffle([a, b], dice), right = val(o[0], c.k) > val(o[1], c.k) ? 0 : 1; return {lay:"duel", ask:"Who has more *" + c.ask + "*?", men:o, right, key:c.k, tell:o.map(r => show(val(r, c.k))), fact:last(o[right]) + ", " + show(val(o[right], c.k)) + " to " + show(val(o[1 - right], c.k)) + "."}; }},
    line:{sub:"stats", make({P, L, g, dice, not}){
      const r = pick(deep(P, L, g).filter(q => g === "nba" || LINES[q.pos]), dice); if (!r || not.has(r.id)) return null; const K = LINES[g === "nba" ? "nba" : r.pos], v = q => K.map(k => val(q, k[0])), mine = v(r); if (mine.some(q => q === null) || !mine[0] || mine[0] < (g === "nba" ? 6 : 14)) return null;
      const near = P.filter(q => q.id !== r.id && last(q) !== last(r) && q.pos === r.pos && v(q).every(z => z !== null) && v(q).join() !== mine.join() && Math.abs(v(q)[0] - mine[0]) > (L > 6 ? .02 : .08) * mine[0]).sort((a, b) => Math.abs(P.indexOf(a) - P.indexOf(r)) - Math.abs(P.indexOf(b) - P.indexOf(r))).slice(0, 26 - L), w = some(near, 3, dice); if (w.length < 3) return null;
      const {o, right} = ring(r, w, dice); return {lay:"names", ask:"Whose season is this?", men:o, right, pic:{tiles:K.map((k, i) => [g === "nba" ? one(mine[i]) : whole(mine[i]), k[1]]), pos:r.pos}, tell:o.map(q => (g === "nba" ? one : whole)(v(q)[0]) + " " + K[0][1]), fact:"That is " + dot(r.name)}; }},
    tape:{sub:"shirts", make({P, L, g, dice, not}){
      const r = pick(deep(P, L, g), dice); if (!r || not.has(r.id) || r.num === "" || r.num === null) return null; const mates = P.filter(q => q.t === r.t && q.id !== r.id); if (mates.some(q => String(q.num) === String(r.num))) return null;
      const w = some(L > 5 && mates.filter(q => q.pos === r.pos).length > 2 ? mates.filter(q => q.pos === r.pos) : mates, 3, dice); if (w.length < 3 || new Set(w.concat(r).map(last)).size < 4) return null; const {o, right} = ring(r, w, dice);
      return {lay:"names", ask:"*Who* wears this one?", men:o, right, pic:{t:r.t, num:String(r.num)}, tell:o.map(q => "#" + q.num), fact:"Number " + r.num + " is " + dot(r.name)}; }},
    number:{sub:"shirts", make({P, L, g, dice, not}){
      const r = pick(deep(P, Math.max(1, L - 1), g), dice); if (!r || not.has(r.id) || r.num === "" || r.num === null) return null; const seen = [String(r.num)], w = [];
      for (const q of AR.shuffle(P.filter(q => q.pos === r.pos), dice)){ const n = String(q.num); if (n && !seen.includes(n) && (L < 6 || Math.abs(Number(n) - Number(r.num)) < 16)){ seen.push(n); w.push(n); } if (w.length === 3) break; } if (w.length < 3) return null;
      const {o, right} = ring(String(r.num), w, dice); return {lay:"shirts", ask:"What *number* does he wear?", nums:o, t:r.t, who:r, right, fact:last(r) + " wears " + r.num + "."}; }},
    paint:{sub:"teams", make({L, g, dice}){
      const T = ART.all[g], t = pick(T, dice), far = u => gap(t, u, g), w = L < 4 ? some(T.filter(u => u !== t && far(u) > 95), 3, dice) : some(T.filter(u => u !== t && far(u) > 34).sort((a, b) => far(a) - far(b)).slice(0, 15 - L), 3, dice); if (w.length < 3) return null;
      const {o, right} = ring(t, w, dice); return {lay:"clubs", ask:"*Whose* colors are these?", clubs:o, right, pic:{t}, fact:"The " + club(t, g) + "."}; }},
    where:{sub:"teams", make({P, L, g, dice, not}){
      const r = pick(deep(P, L, g), dice); if (!r || not.has(r.id)) return null; const T = ART.all[g].filter(u => u !== r.t), old = r.clubs.filter(u => u !== r.t && T.includes(u)), mates = [...new Set(P.filter(q => q.div === r.div && q.t !== r.t).map(q => q.t))]; let w = L > 3 ? some(old, 2, dice) : []; w = w.concat(some((L > 6 ? mates : T).filter(u => !w.includes(u)), 3 - w.length, dice)); if (w.length < 3) return null;
      const {o, right} = ring(r.t, w, dice); return {lay:"marks", ask:"*Where* does he play?", clubs:o, right, who:r, fact:last(r) + " plays for the " + ART.team(r.t, g).nick + "."}; }},
    never:{sub:"history", make({P, L, g, dice, not}){
      const t = pick(ART.all[g], dice), wore = P.slice(0, 90 + L * 26).filter(r => r.clubs.includes(t)), old = wore.filter(r => r.t !== t), now = wore.filter(r => r.t === t); let w = L < 4 ? some(now.slice(0, 6), 2, dice).concat(some(old, 1, dice)) : some(old, 3, dice); if (w.length < 3) w = w.concat(some(now, 3 - w.length, dice)).slice(0, 3);
      const r = pick(deep(P, Math.max(2, L), g).filter(q => !q.clubs.includes(t) && !(q.draft && q.draft.t === t) && !not.has(q.id) && (L < 6 || q.clubs.length > 1)), dice); if (w.length < 3 || !r || new Set(w.concat(r).map(last)).size < 4) return null; const {o, right} = ring(r, w, dice);
      return {lay:"names", ask:"Three played for the " + ART.team(t, g).nick + ". Who *never* did?", men:o, right, pic:{mark:t}, tell:o.map(q => q === r ? "Never" : "Yes"), fact:r.name + " never did."}; }},
    draft:{sub:"draft", make({P, L, g, dice}){
      const n = L < 5 ? 2 : 3, gap = [0, 45, 36, 26, 18, 13, 9, 7, 5, 3, 1][L], B = deep(P, Math.max(4, L), g).filter(r => r.draft && r.draft.pick && r.draft.year), y = pick([...new Set(B.map(r => r.draft.year))].filter(q => B.filter(r => r.draft.year === q).length > n + 1), dice); if (!y) return null;
      const o = some(B.filter(r => r.draft.year === y), n, dice), s = o.slice().sort((a, b) => a.draft.pick - b.draft.pick); if (o.length < n || s[1].draft.pick - s[0].draft.pick < (g === "nba" ? Math.ceil(gap / 3) : gap) || new Set(o.map(last)).size < n) return null;
      return {lay:"duel", ask:"Same draft, " + y + ". Who went *first*?", men:o, right:o.indexOf(s[0]), pic:{draft:y}, tell:o.map(r => "Pick " + r.draft.pick), fact:last(s[0]) + " went at pick " + s[0].draft.pick + "."}; }},
    college:{sub:"draft", make({P, L, g, dice, not}){
      const r = pick(deep(P, Math.max(2, L), g).filter(q => q.college && q.draft), dice); if (!r || not.has(r.id)) return null; const C = [...new Set(P.filter(q => q.college).map(q => q.college))], big = C.filter(c => P.filter(q => q.college === c).length > 4), w = some((L < 7 ? big : C).filter(c => c !== r.college), 3, dice); if (w.length < 3) return null;
      const {o, right} = ring(r.college, w, dice); return {lay:"flags", ask:"Drafted out of *which college*?", flags:o, right, who:r, fact:last(r) + " came out of " + r.college + "."}; }},
    taller:{sub:"bodies", make({P, L, g, dice}){ return body({P, L, g, dice}, r => r.ht, [0, 7, 6, 5, 4, 4, 3, 2, 2, 1, 1][L], "Who is *taller*?", r => feet(r.ht), "ruler"); }},
    older:{sub:"bodies", make({P, L, g, dice}){ return body({P, L, g, dice}, r => -born(r) / 864e5, [0, 9, 8, 6, 5, 4, 3, 2.5, 2, 1.5, 1.1][L] * 365, "Who is *older*?", r => r.age + " years old", "cake"); }},
    prize:{sub:"history", make({P, L, g, dice, not}){
      const z = pick(PRIZES[g].slice(0, L < 4 ? 3 : 8), dice), W = P.slice(0, 60 + L * 30).filter(r => r.won.includes(z) && !not.has(r.id)), r = pick(W, dice), B = deep(P, Math.max(3, L), g).filter(q => !q.won.includes(z) && (z.startsWith("Def") ? !/QB|RB|WR|TE|K/.test(q.pos) : z.startsWith("Off") || z === "MVP" ? !D.test(q.pos) && q.pos !== "K" : true)), w = some(L > 5 && B.filter(q => q.won.length).length > 5 ? B.filter(q => q.won.length) : B, 3, dice); if (!r || w.length < 3 || new Set(w.concat(r).map(last)).size < 4) return null;
      const {o, right} = ring(r, w, dice); return {lay:"names", ask:"Who has won *" + (z === "Heisman Trophy" ? "the Heisman" : z) + "*?", men:o, right, pic:{cup:z}, key:z, tell:o.map(q => q === r ? "Won it" : "Not yet"), fact:r.name + " has one at home."}; }},
    tf:{sub:"takes", secs:6, make({P, L, g, dice, not}){
      const B = deep(P, Math.max(2, L), g), r = pick(B, dice), yes = dice() < .5, n = Math.floor(dice() * 4); if (!r || not.has(r.id)) return null; let t = "", fact = "", what = null;
      if (n === 0){ const first = !!(r.draft && r.draft.round === 1); if (first !== yes) return null; t = r.name + " was a *first round pick*."; what = {is:"first"}; fact = !r.draft ? "Nobody drafted him." : "Round " + r.draft.round + ", pick " + r.draft.pick + "."; }
      else if (n === 1){ const old = r.clubs.filter(u => u !== r.t); if (r.clubs.length < 2) return null; const u = yes ? pick(old, dice) : pick(ART.all[g].filter(x => !r.clubs.includes(x) && !(r.draft && r.draft.t === x)), dice); t = r.name + " used to play for the *" + ART.team(u, g).nick + "*."; what = {is:"club", t:u}; fact = yes ? "He really did." : "He never did."; }
      else { const tall = n === 2, q = pick(B.filter(x => x.id !== r.id && last(x) !== last(r) && (tall ? Math.abs(x.ht - r.ht) >= Math.max(1, 5 - L / 2) : Math.abs(born(x) - born(r)) > (L < 5 ? 3 : 1.2) * 365 * 864e5)), dice); if (!q) return null; const is = tall ? r.ht > q.ht : born(r) < born(q); if (is !== yes) return null; t = r.name + " is *" + (tall ? "taller" : "older") + "* than " + q.name + "."; what = {is:tall ? "taller" : "older", than:q.id}; fact = tall ? feet(r.ht) + " against " + feet(q.ht) + "." : "One is " + r.age + ", the other " + q.age + "."; }
      return {lay:"tf", ask:t, who:r, what, right:yes ? 0 : 1, fact}; }},
    final:{sub:"scores", make({L, g, dice, G}){
      const x = pick(G.filter(q => q.a !== q.h), dice); if (!x) return null; const at = (a, b) => x.at + " " + b + ", " + a; if (L < 4){ const o = [x.away, x.home]; return {lay:"marks", ask:"*Who won* this one?", clubs:o, right:x.a > x.h ? 0 : 1, game:x, fact:(x.a > x.h ? at(x.h, x.a) : at(x.a, x.h)).replace(x.at + " ", "It ended ").replace(",", " to") + "."}; }
      const seen = [x.a + ":" + x.h], w = []; for (const q of AR.shuffle(G, dice)){ const s = dice() < .5 ? [q.a, q.h] : [q.h, q.a], k = s.join(":"); if (q.id !== x.id && s[0] !== s[1] && !seen.includes(k)){ seen.push(k); w.push(k); } if (w.length === 3) break; } if (w.length < 3) return null;
      const {o, right} = ring(seen[0], w, dice); return {lay:"score", ask:"What was the *final*?", scores:o.map(s => s.split(":").map(Number)), right, game:x, fact:"It really ended " + Math.max(x.a, x.h) + " to " + Math.min(x.a, x.h) + "."}; }},
  };
  function body({P, L, g, dice}, of, gap, ask, tell, pic){
    const n = L > 6 ? 3 : 2, B = deep(P, Math.max(3, L), g), a = pick(B, dice); if (!a) return null; const w = some(B.filter(r => r.id !== a.id && of(a) - of(r) >= gap && of(a) - of(r) <= gap * 3 + (pic === "cake" ? 400 : 1)), n - 1, dice); if (w.length < n - 1 || new Set(w.concat(a).map(last)).size < n) return null;
    const {o, right} = ring(a, w, dice); return {lay:"duel", ask:n > 2 ? ask.replace("*taller*", "the *tallest*").replace("*older*", "the *oldest*") : ask, men:o, right, pic:{[pic]:true}, tell:o.map(tell), fact:last(a) + ", " + tell(a) + "."};
  }
  /* how different two teams look, so a shirt is never asked about next to its twin */
  const rgb = c => [1, 3, 5].map(i => parseInt(String(c).slice(i, i + 2), 16)), dist = (a, b) => { const x = rgb(a), y = rgb(b); return Math.sqrt(.3 * (x[0] - y[0]) ** 2 + .59 * (x[1] - y[1]) ** 2 + .11 * (x[2] - y[2]) ** 2) || 0; }, gap = (t, u, g) => { const a = ART.team(t, g), b = ART.team(u, g); return dist(a.c1, b.c1) + .6 * dist(a.c2, b.c2); };

  /* The plan of a test: what kind comes when. Every test has all of them, thrown by the dice of the test, so everybody sees the same order. */
  function plan(words, mode){
    const dice = AR.rng(words + " plan"), k = AR.shuffle(["more", "line", "tape", "number", "paint", "where", "never", "draft", "college", dice() < .5 ? "taller" : "older", "prize", "final", "tf", "tf"], dice); while (k.indexOf("tf") + 1 === k.lastIndexOf("tf")) k.splice(0, 14, ...AR.shuffle(k, dice)); k.unshift("more");
    const lg = mode === "both" ? AR.shuffle(k.map((_, i) => i % 2 ? "nba" : "nfl"), dice) : k.map(() => mode); return k.map((x, i) => ({k:x, g:lg[i]}));
  }
  function make(words, i, slot, L, D, not){
    const d = D[slot.g], dice = AR.rng(words + " q" + i + " l" + L), tries = [slot.k, slot.k === "more" ? "line" : "more", "where"];
    for (const k of tries) for (let n = 0; n < 160; n++){ if (k === "final" && !d.G.length) break; const q = KINDS[k].make({P:d.P, G:d.G, L, g:slot.g, dice, not}); if (q){ Object.assign(q, {k, g:slot.g, L, sub:KINDS[k].sub, secs:KINDS[k].secs || SECS, n:q.lay === "tf" ? 2 : (q.men || q.nums || q.clubs || q.flags || q.scores).length}); if (judge(q, d.P) === 1) return q; } }
    return null;
  }
  /* How many of the answers are right, counted again from the raw rows. Has to be one. */
  function judge(q, P){
    const M = q.men || [], max = f => { const v = M.map(f), m = Math.max(...v); return v.filter(x => x === m).length === 1 && v[q.right] === m ? 1 : 0; }, only = a => a.filter(Boolean).length === 1 && a[q.right] ? 1 : 0;
    switch (q.k){
      case "more": return max(r => val(r, q.key)); case "taller": return max(r => r.ht); case "older": return max(r => -born(r)); case "draft": return max(r => -r.draft.pick);
      case "line": { const K = LINES[q.g === "nba" ? "nba" : q.pic.pos]; return only(M.map(r => K.every((k, i) => (q.g === "nba" ? one : whole)(val(r, k[0])) === q.pic.tiles[i][0]))); }
      case "tape": return only(M.map(r => r.t === q.pic.t && String(r.num) === q.pic.num)); case "number": return only(q.nums.map(n => n === String(q.who.num))); case "paint": return only(q.clubs.map(t => t === q.pic.t)); case "where": return only(q.clubs.map(t => t === q.who.t));
      case "never": return only(M.map(r => !r.clubs.includes(q.pic.mark))); case "college": return only(q.flags.map(c => c === q.who.college)); case "prize": return only(M.map(r => r.won.includes(q.key))); case "final": return q.lay === "marks" ? only([q.game.a > q.game.h, q.game.h > q.game.a]) : only(q.scores.map(s => s[0] === q.game.a && s[1] === q.game.h));
      case "tf": { const r = q.who, x = q.what.than && P.find(p => p.id === q.what.than), is = q.what.is === "first" ? !!(r.draft && r.draft.round === 1) : q.what.is === "club" ? r.clubs.includes(q.what.t) : q.what.is === "taller" ? r.ht > x.ht : born(r) < born(x); return (is ? 0 : 1) === q.right ? 1 : 0; }
    } return 0;
  }
  window.BALLIQ = {plan, make, judge, number, KINDS};      /* for the test script */

  /* ---------- the data: the pool of the day, and finals of this season ---------- */
  const kept = {};
  const data = g => kept[g] = kept[g] || (async () => {
    const P = (await AR.api("pool", {league:g}, 36e5)).rows.filter(r => r.id && r.name && r.ht && r.born && ART.all[g].includes(r.t)); let G = [];
    try {
      const dice = AR.rng("iq finals " + g + " " + AR.day()); let ask;
      if (g === "nfl"){ const now = await AR.api("scores", {league:g}), w = clamp((Number(now.key) || 2) - 1, 1, 18); ask = some(Array.from({length:w}, (_, i) => i + 1), 3, dice).map(week => ({league:g, week})); }
      else { const t = Date.parse(AR.day() + "T12:00:00Z"); ask = some([1, 2, 3, 4, 5, 6, 8, 9, 10], 3, dice).map(n => ({league:g, day:new Date(t - n * 864e5).toISOString().slice(0, 10)})); }
      const got = await Promise.all(ask.map(p => AR.api("scores", p, 36e5).catch(() => null))), ids = new Set();
      got.filter(Boolean).forEach(s => s.games.forEach(x => { if (x.state !== "post" || ids.has(x.id) || typeof x.away.score !== "number" || !ART.all[g].includes(x.away.t) || !ART.all[g].includes(x.home.t)) return; ids.add(x.id); const star = (x.stars || [])[0]; G.push({id:x.id, away:x.away.t, home:x.home.t, a:x.away.score, h:x.home.score, at:(g === "nfl" && /week|wild|divis|conf|super/i.test(s.label) ? s.label + ", " : "") + AR.date(x.starts), star:star ? star.name + ": " + star.line : ""}); }));
    } catch (_) {}
    return {P, G};
  })().catch(e => { delete kept[g]; throw e; });

  /* ---------- your guy. One picture made of parts, 400 by 420: rays, body, head, a hat that stays the size it was bought in, and arms that hold the head up when it gets heavy ---------- */
  const NAVY = "#0A1440", SKIN = {cob:["#8CA1FF", "#3C57F3"], sky:["#D5DEFF", "#7F97FF"], vio:["#C6B1FF", "#7A52EC"], teal:["#9DE8FF", "#2A9BD8"], ice:["#FFFFFF", "#C3D0FF"], red:["#FF8D78", "#E03A24"]}; let made = 0;
  const pen = (d, c, w) => `<path d="${d}" fill="none" stroke="${NAVY}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const BASE = 56, UP = 2.4, LOW = .42, sizeOf = n => n >= 100 ? BASE * Math.pow(UP, (n - 100) / 60) : BASE * Math.pow(LOW, (100 - n) / 40);      /* the number as the radius of a head: 60 is a pea, 100 is normal, 160 fills the room */
  const HATS = ["cap", "back", "beanie", "spin", "west", "party", "crown", "hawk", "leaf"];
  function Guy(who, hat, start){
    const id = "iqg" + (++made), s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), G = {n:start || 100, node:s, mood:"", low:420}; s.setAttribute("preserveAspectRatio", "xMidYMax meet"); s.setAttribute("class", "bg"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    const probe = STK.guy("happy", who, "none"), key = (((probe.querySelector("use") || probe).getAttribute("href") || "").split("-")[3]) || "cob", [lite, skin] = SKIN[key] || SKIN.cob;
    const rays = Array.from({length:14}, (_, i) => `<path d="M0 0L-${i % 2 ? 26 : 40} -420H${i % 2 ? 26 : 40}Z" transform="rotate(${i * 360 / 14})" fill="url(#${id}r)"/>`).join("");
    s.innerHTML = `<defs><radialGradient id="${id}h"><stop offset="0" stop-color="#FFF7D6"/><stop offset=".5" stop-color="#FFD25E" stop-opacity=".62"/><stop offset="1" stop-color="#FFB02E" stop-opacity="0"/></radialGradient><radialGradient id="${id}r" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="400"><stop offset=".1" stop-color="#FFF3BF" stop-opacity=".85"/><stop offset=".55" stop-color="#FFD25E" stop-opacity=".28"/><stop offset="1" stop-color="#FFD25E" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}b" x1=".2" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#FFE1EC"/><stop offset=".5" stop-color="#FF9DBE"/><stop offset="1" stop-color="#E0598F"/></linearGradient><linearGradient id="${id}s" x1=".2" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="${lite}"/><stop offset="1" stop-color="${skin}"/></linearGradient></defs>
      <g data-p="rays" opacity="0"><g class="bg-spin">${rays}</g></g><circle data-p="halo" r="100" fill="url(#${id}h)" opacity="0"/>
      <ellipse cx="200" cy="405" rx="86" ry="11" fill="#030720" opacity=".5"/><g data-p="legs"></g><g data-p="low"></g><g data-p="shirt"></g>
      <g data-p="head"><g class="bg-bob"><g data-p="brain" opacity="0"><path d="M44 84C28 70 36 44 58 46 56 26 82 16 96 28 108 12 140 20 142 42 164 40 174 68 156 84Z" fill="${NAVY}" stroke="#EAF0FF" stroke-width="15" stroke-linejoin="round"/><path d="M44 84C28 70 36 44 58 46 56 26 82 16 96 28 108 12 140 20 142 42 164 40 174 68 156 84Z" fill="url(#${id}b)" stroke="${NAVY}" stroke-width="7" stroke-linejoin="round"/><path d="M98 30Q92 42 100 52T98 78M58 48Q70 46 74 56T66 72M76 28Q72 40 84 42M142 44Q128 42 124 54T134 72M122 26Q126 36 114 42" fill="none" stroke="#A92E66" stroke-width="4.500" stroke-linecap="round"/><path d="M48 60Q50 52 58 52M108 26Q116 22 124 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/></g>
        <g data-p="face"></g><g data-p="cracks" opacity="0" transform="translate(0 17) scale(1 .68)"><path d="M64 62L77 55 80 67 74 73 82 81 73 99 75 84 67 76 71 69ZM123 55L136 62 130 71 138 79 128 98 129 83 121 75 126 67ZM95 51L107 51 103 62 109 69 101 84 101 71 95 63Z" fill="#FFB02E" stroke="#FFB02E" stroke-width="12" stroke-linejoin="round" opacity=".38"/><path d="M64 62L77 55 80 67 74 73 82 81 73 99 75 84 67 76 71 69ZM123 55L136 62 130 71 138 79 128 98 129 83 121 75 126 67ZM95 51L107 51 103 62 109 69 101 84 101 71 95 63Z" fill="#FFF9DC" stroke="${NAVY}" stroke-width="3.200" stroke-linejoin="round"/><path d="M70 63L76 60 77 66 72 72M129 60L132 63 127 70M99 54H103L100 62" fill="none" stroke="#FFD25E" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>
        <g data-p="sweat" opacity="0"><path d="M42 92C36 102 35 107 40 110 46 111 48 105 42 92ZM161 84C156 95 156 100 161 102 167 102 168 96 161 84Z" fill="#CFEFFF" stroke="${NAVY}" stroke-width="3.500" stroke-linejoin="round"/></g></g></g>
      <g data-p="hat"></g><g data-p="arms"></g>`;
    const p = {}; s.querySelectorAll("[data-p]").forEach(n => { p[n.dataset.p] = n; n.removeAttribute("data-p"); });
    const shirt = ART.jersey(Object.assign({}, ART.team("", "nfl"), {chest:"I KNOW BALL", c1:"#F3F6FF", c2:"#3C57F3", c3:"#0A1440", n:"#2B44E0", o:"#C9D5FF"}), "1", "nfl"); [["x", 122], ["y", 258], ["width", 156], ["height", 139]].forEach(a => shirt.setAttribute(...a)); p.shirt.append(shirt);
    /* the hat of his own look, cut out of the sticker, on its own so it can stay small. No luck? He goes without */
    const usual = who === "x" ? "" : (((STK.guy("happy", who).querySelector("use") || probe).getAttribute("href") || "").split("-")[4] || ""), has = [hat, usual].find(k => HATS.includes(k)) || "cap"; try { const w = STK.guy("happy", who, has), d = document.querySelector(w.querySelector("use").getAttribute("href")), o = document.querySelector(d.querySelector("use").getAttribute("href")), top = [...d.children].pop(), rim = [...o.firstElementChild.children].pop(); if (top.tagName === "g" && rim !== o.firstElementChild.firstElementChild){ const cut = rim.cloneNode(true), ink = top.cloneNode(true); [cut, ink].forEach(n => n.removeAttribute("transform")); cut.setAttribute("stroke-width", 9.5); cut.setAttribute("fill", "#EAF0FF"); cut.setAttribute("stroke", "#EAF0FF"); cut.setAttribute("stroke-linejoin", "round"); p.hat.append(cut, ink); } } catch (_) {}
    const faces = {}; G.face = m => { if (G.mood === m) return; G.mood = m; if (!faces[m]){ faces[m] = STK.guy(m, who, "none"); [["x", 0], ["y", 0], ["width", 200], ["height", 200]].forEach(a => faces[m].setAttribute(...a)); } p.face.replaceChildren(faces[m]); };
    let r = sizeOf(G.n), v = 0, hy = null, hv = 0, tilt = 0, run = 0, seen = "";
    const ramp = (n, a, b) => clamp((n - a) / (b - a), 0, 1), f1 = x => x.toFixed(1);
    function set(){
      const n = r >= BASE ? 100 + 60 * Math.log(r / BASE) / Math.log(UP) : 100 - 40 * Math.log(r / BASE) / Math.log(LOW), q = clamp(v / 900, -.16, .16), sx = 1 - q * .7, sy = 1 + q, cy = 276 - r * .93 * sy, z = r / 65, b = ramp(n, 107, 124), up = ramp(n, 110, 128), glow = ramp(n, 104, 150), bend = ramp(n, 118, 156);
      p.head.setAttribute("transform", `translate(200 ${f1(cy)}) rotate(${f1(tilt)} 0 ${f1(r * .9)}) scale(${(z * sx).toFixed(4)} ${(z * sy).toFixed(4)}) translate(-100 -117)`);
      p.brain.setAttribute("opacity", b > .02 ? 1 : 0); p.brain.setAttribute("transform", `translate(100 ${f1(84 + (1 - b) * 24)}) scale(${(.72 + b * .28).toFixed(3)}) translate(-100 -84)`); p.cracks.setAttribute("opacity", f1(ramp(n, 123, 129))); p.sweat.setAttribute("opacity", n > 134 ? 1 : 0);
      p.rays.setAttribute("transform", `translate(200 ${f1(cy - r * .2)})`); p.rays.setAttribute("opacity", (glow * .95).toFixed(2)); p.halo.setAttribute("cx", 200); p.halo.setAttribute("cy", f1(cy - r * .35)); p.halo.setAttribute("r", f1(r * 1.75)); p.halo.setAttribute("opacity", (ramp(n, 101, 130) * .9).toFixed(2));
      /* the hat: 38 wide on a head of 40 when he bought it. On a bigger head it rides up, on a smaller one it drops over his eyes */
      const h0 = 1.42 - .42 * ramp(n, 104, 150), w = 37 * h0, rest = r > w ? cy - Math.sqrt(r * r - w * w) * sy + 14 * h0 - b * z * 25 : cy + 14 * h0 + (w - r) * .3; if (hy === null || calm()) hy = rest; G.rest = rest;
      p.hat.setAttribute("transform", `translate(${f1(200 + bend * r * .16)} ${f1(hy)}) rotate(${f1(tilt * 1.6 + bend * 9)}) scale(${h0})`);
      const mid = (a, z2) => a + (z2 - a) * up, hx = mid(131, 200 - r * .8), hY = mid(346, cy + r * .66), ex = mid(124, Math.min(128, 200 - r * .62)), ey = mid(326, 306), arm = m => { const X = x => f1(m ? 400 - x : x); return pen(`M${X(143)} 296Q${X(ex)} ${f1(ey)} ${X(hx)} ${f1(hY)}`, `url(#${id}s)`, 13) + `<circle cx="${X(hx)}" cy="${f1(hY)}" r="12.500" fill="#fff" stroke="${NAVY}" stroke-width="4.500"/>`; };
      const arms = arm(0) + arm(1); if (up > .35){ p.arms.innerHTML = arms; p.low.replaceChildren(); } else { p.low.innerHTML = arms; p.arms.replaceChildren(); }
      const k = bend * 13, legs = pen(`M182 376Q${f1(178 - k)} 388 180 398`, `url(#${id}s)`, 14) + pen(`M218 376Q${f1(222 + k)} 388 220 398`, `url(#${id}s)`, 14) + `<path d="M191 408H155Q152 396 166 394L188 392Q192 398 191 408ZM209 408H245Q248 396 234 394L212 392Q208 398 209 408Z" fill="#fff" stroke="${NAVY}" stroke-width="5" stroke-linejoin="round"/>`; if (legs !== seen){ seen = legs; p.legs.innerHTML = legs; }
      G.r = r; G.cy = cy; G.top = 40 - 135 * Math.max(0, n - 100) / 60; G.half = Math.max(128, r + 18); s.setAttribute("viewBox", `${f1(200 - G.half)} ${f1(G.top)} ${f1(G.half * 2)} ${f1(G.low - G.top)}`);      /* the camera pulls back while the head grows: he always fills the stage, and the hat stays in the picture */
    }
    /* the pop: a spring for the head and a slower one for the hat, so the hat hops */
    let how = 0; const step = (now, was) => { const d = Math.min(.03, (now - was) / 1000), a = sizeOf(G.n); if (how < 0){ v = (a - r) * 5; tilt = Math.sin(now / 34) * 9 * clamp((r - a) / Math.max(6, r * .1), 0, 1); } else { v += (-230 * (r - a) - 11 * v) * d; tilt = clamp(v / 60, -7, 7); } r = Math.max(8, r + v * d); hv += (-190 * (hy - G.rest) - 13 * hv) * d; hy += hv * d; set();
      if ((Math.abs(r - a) > .25 || Math.abs(v) > 2 || Math.abs(hv) > 3) && s.isConnected) run = requestAnimationFrame(t => step(t, now)); else { r = a; v = 0; tilt = 0; hv = 0; run = 0; set(); hy = G.rest; set(); } };
    G.desk = () => { G.low = 350; set(); };      /* in the test he stands behind the question like behind a desk: no legs, a bigger head */
    G.go = (n, fast) => { how = n < G.n ? -1 : 1; G.n = n; cancelAnimationFrame(run); if (fast || calm() || document.hidden){ r = sizeOf(n); v = 0; tilt = 0; set(); hy = G.rest; set(); return; } if (how > 0) v = Math.max(v, 90 + r * 2.2); run = requestAnimationFrame(t => step(t + 16, t)); };
    G.face("hope"); set(); hy = G.rest; set(); return G;
  }

  /* ---------- the pictures: every kind of question has its own ---------- */
  const art = (html, box, cls) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", box); if (cls) s.setAttribute("class", cls); s.setAttribute("aria-hidden", "true"); s.innerHTML = html; return s; };      /* our own drawings only, never words from outside */
  const hue = c => { const [r, g, b] = rgb(c), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; if (M < 58) return "black"; if (d < 34) return M > 215 ? "white" : M > 120 ? "silver" : "gray"; let a = M === r ? (g - b) / d : M === g ? 2 + (b - r) / d : 4 + (r - g) / d; a = (a * 60 + 360) % 360; return a < 14 || a > 340 ? (M < 150 ? "dark red" : "red") : a < 40 ? "orange" : a < 66 ? "gold" : a < 165 ? "green" : a < 200 ? "teal" : a < 255 ? (M < 110 ? "navy" : "blue") : a < 300 ? "purple" : "pink"; };
  const marked = t => t.split("*").map((x, i) => x ? el("span", i % 2 ? "is-key" : null, x) : null).filter(Boolean), plain = t => t.replace(/\*/g, "");
  const nameTag = (r, small) => h("div", "tagme", el("span", "tagme__h", "Hello, my name is"), h("span", "tagme__n", AR.big("", r.name)), el("span", "tagme__s", small));
  const board = x => h("div", "sb", h("span", "sb__t", ART.mark(x.away, x.g), el("small", null, ART.team(x.away, x.g).nick)), h("div", "sb__m", el("small", null, x.at), h("b", "n sb__n", "?", el("i", null, ":"), "?")), h("span", "sb__t", ART.mark(x.home, x.g, true), el("small", null, ART.team(x.home, x.g).nick)), x.star ? el("p", "sb__s", x.star) : null);
  function picture(q){
    const p = q.pic || {}, box = (cls, ...k) => h("div", "pic2 pic2--" + cls, ...k), sr = t => el("span", "sr", t);
    if (q.k === "line") return box("line", ...p.tiles.map(t => h("span", "led", el("b", "n", t[0]), el("small", null, t[1]))), h("span", "led led--who", el("b", "n", "?"), el("small", null, p.pos)));
    if (q.k === "tape") return AR.dye(box("tape", h("span", "hang", ART.jersey(p.t, p.num, q.g, "WHO"), h("i", "tape", "Who?")), sr(ART.team(p.t, q.g).city + ", number " + p.num)), p.t, q.g);
    if (q.k === "paint"){ const c = ART.team(p.t, q.g), n = AR.dye(box("paint", h("span", "hang", ART.jersey(Object.assign({}, c, {chest:""}), "", q.g)), h("span", "drips", el("i"), el("i"), el("i")), sr("A shirt in " + [...new Set([c.c1, c.c2, c.c3].map(hue))].join(", "))), p.t, q.g); return n; }
    if (q.k === "where" || q.k === "number") return box("tag", nameTag(q.who, (q.g === "nba" ? "NBA " : "NFL ") + ({QB:"quarterback", RB:"running back", WR:"receiver", TE:"tight end", K:"kicker", LB:"linebacker", DE:"defensive end", DT:"defensive tackle", CB:"cornerback", S:"safety", G:"guard", F:"forward", C:"center"}[q.who.pos] || q.who.pos)));
    if (q.k === "never") return AR.dye(box("never", ART.mark(p.mark, q.g), h("span", "never__c", ...[1, 1, 1, 0].map(x => h("i", x ? "" : "is-no", ico(x ? "check" : "x"))))), p.mark, q.g);
    if (q.k === "college") return AR.dye(box("college", ART.jersey(q.who.t, q.who.num, q.g, last(q.who)), art('<path d="M4 34 60 8 116 34 60 60Z" fill="#101C5C" stroke="#EAF0FF" stroke-width="5" stroke-linejoin="round"/><path d="M30 48V66Q60 84 90 66V48L60 62Z" fill="#2B44E0" stroke="#EAF0FF" stroke-width="5" stroke-linejoin="round"/><path d="M60 34 100 44V70" fill="none" stroke="#FFD25E" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="100" cy="74" r="7" fill="#FFD25E"/>', "0 0 120 90", "cap2"), sr(q.who.name)), q.who.t, q.g);
    if (q.k === "prize") return box("prize", STK.trophy(), h("span", "plate", AR.big("", p.cup)));
    if (q.k === "tf") return AR.dye(box("tf", ART.jersey(q.who.t, q.who.num, q.g, last(q.who)), h("p", "take", el("small", null, "Hot take"), h("b", null, ...marked(q.ask)))), q.who.t, q.g);
    if (q.k === "final") return box("final", board(Object.assign({g:q.g}, q.game)));
    return null;
  }
  const HOLD = {names:q => q.men.map(r => [h("span", "nm", el("small", null, r.first || " "), AR.big("", last(r))), r.name]), clubs:q => q.clubs.map(t => { const c = ART.team(t, q.g); return [h("span", "nm", el("small", null, c.city), AR.big("", c.nick)), c.city + " " + c.nick]; }),
    marks:q => q.clubs.map((t, i) => { const c = ART.team(t, q.g); return [h("span", "iqmk", ART.mark(t, q.g, q.k === "final" && i === 1), el("small", null, c.city === "New York" || c.city === "Los Angeles" ? c.nick : c.city)), c.city + " " + c.nick]; }), shirts:q => q.nums.map(n => [h("span", "sh", ART.jersey(q.t, n, q.g)), "Number " + n]),
    flags:q => q.flags.map(c => [h("span", "iqfl", AR.big("", c)), c]), tf:() => [[h("span", "tf", ico("check"), "True"), "True"], [h("span", "tf", ico("x"), "False"), "False"]],
    score:q => q.scores.map(s => [h("span", "sc", ...[[s[0], q.game.away], [s[1], q.game.home]].map((x, i) => h("span", x[0] > s[1 - i] ? "is-w" : "", el("small", null, x[1]), el("b", "n", String(x[0]))))), ART.team(q.game.away, q.g).nick + " " + s[0] + ", " + ART.team(q.game.home, q.g).nick + " " + s[1]]),
    duel:q => q.men.map(r => [AR.dye(h("span", "mn", h("span", "mn__a", ART.jersey(r.t, r.num, q.g, last(r))), h("span", "nm", el("small", null, r.first || " "), AR.big("", last(r)))), r.t, q.g), r.name])};

  /* ---------- what is kept on this device ---------- */
  const DAY = AR.day(), dare = AR.dare(), book = () => { const b = AR.store.get("iq") || {}; if (b.day !== DAY) Object.assign(b, {day:DAY, off:null, live:null, tries:0}); return b; }, keep = o => { const b = Object.assign(book(), o); AR.store.set("iq", b); return b; };
  const MODES = ["nfl", "nba", "both"], asked = EX.q.get("league"), S = {mode:MODES.includes(asked) ? asked : MODES.includes((AR.store.get("iq") || {}).mode) ? AR.store.get("iq").mode : AR.league(), phase:""}, levelOf = marks => marks.reduce((L, m) => clamp(L + (m.ok ? 1 : -1), 1, 10), 4);
  let who = "x", hat = (AR.store.get("guy_look") || {}).hat; const me = EX.me().then(u => { if (u) who = u.id; }).catch(() => {});
  const stage = (g, cls) => h("div", "iq-stage" + (cls ? " " + cls : ""), el("i", "beam"), el("i", "beam beam--2"), el("i", "pool"), h("div", "iq-guy", g.node)), test = on => { document.body.classList.toggle("is-test", on); };
  const words = l => l.practice ? "iq practice " + l.seed : "iq " + l.mode + " " + DAY;

  /* ---------- the door ---------- */
  function start(){
    let b = book(); if (b.off && b.live) b = keep({live:null});      /* a practice he walked out of is over. The official number is what stays */
    const live = b.live; test(false); clearInterval(S.beat); S.phase = "start"; if (b.off){ end(b.off, false); return; }
    const g = S.guy = Guy(who, hat, 100), go = btn(live ? "Go on, question " + Math.min(ALL, live.marks.length + 1) : "Start the test", "btn btn--wide btn--loud is-go", () => play(go));
    const seg = AR.leagues(S.mode, k => { S.mode = k; keep({mode:k}); }, [["both", "Both"]]); if (live) seg.hidden = true; g.face(dare ? "smug" : "hope");
    AR.fill(root, h("section", "iq-start", h("h1", "iq-h1", h("span", null, "Do you ", el("i", null, "know ")), el("b", null, "ball?")), stage(g), h("div", "iq-door", dare ? h("p", "iq-dare", el("b", "n", String(dare.score)), h("span", null, dare.name + " got " + dare.score + ". ", el("strong", null, "Beat it."))) : null, seg, go, h("p", "iq-line", dare ? "15 questions, 12 seconds each. " : "15 questions. 12 seconds each. One big head. ", el("span", null, "For fun. Not science.")))));
    if (!calm()) setTimeout(() => { if (S.phase === "start") g.go(107); }, 700); [S.mode === "nba" ? "nba" : "nfl"].concat(S.mode === "both" ? ["nba"] : []).forEach(x => data(x).catch(() => {}));
  }

  /* ---------- the test ---------- */
  async function play(from){
    if (S.phase === "load") return; const b = book(); let l = b.live; S.phase = "load"; if (from){ from.disabled = true; from.textContent = "Warming up"; }
    if (!l){ const practice = !!b.off; l = {mode:S.mode, practice, marks:[], ids:[], seed:practice ? Math.random().toString(36).slice(2, 9) : ""}; }
    try { const need = l.mode === "both" ? ["nfl", "nba"] : [l.mode], got = await Promise.all(need.map(data)); S.D = Object.fromEntries(need.map((g, i) => [g, got[i]])); if (need.some(g => S.D[g].P.length < 60)) throw new Error("The players did not show up. Try again."); }
    catch (e) { S.phase = "start"; AR.fill(root, h("section", "none", STK.empty("oops"), el("h2", null, "No players yet"), el("p", null, e.message), btn("Try again", "btn is-go", () => start()))); return; }
    if (l.open === l.marks.length){ const o = l.what || {}; l.marks.push({k:o.k || "more", s:o.s || "stats", g:o.g, L:levelOf(l.marks), n:o.n || 4, ok:false, left:0, gone:true}); }      /* he left while the clock was on: that one is gone, like in a real test */
    S.live = l; S.plan = plan(words(l), l.mode); S.not = new Set(l.ids); keep({live:l}); if (l.marks.length >= ALL){ finish(); return; }
    S.guy = Guy(who, hat, number(l.marks.length ? l.marks : []) || 100); test(true); scrollTo(0, 0);
    const quit = btn("", "iq-x", () => { clearInterval(S.beat); S.turn++; start(); }); quit.append(ico("x")); quit.setAttribute("aria-label", "Leave the test");
    S.pips = h("ol", "pips", ...Array.from({length:ALL}, (_, i) => el("li", i < l.marks.length ? (l.marks[i].ok ? "is-yes" : "is-no") : ""))); S.pips.setAttribute("aria-hidden", "true"); S.count = el("b", "n iq-count"); S.q = h("div", "iq-q"); S.turn = S.turn || 0;
    S.guy.desk(); AR.fill(root, h("section", "iq-play", h("div", "iq-hud", quit, S.pips, S.count), S.stage = stage(S.guy), S.q)); next();
  }
  const run = marks => { let n = 0; for (let i = marks.length - 1; i >= 0 && marks[i].ok; i--) n++; return n; };
  function next(){
    if (document.hidden){ document.addEventListener("visibilitychange", next, {once:true}); return; }
    const l = S.live, i = l.marks.length; if (i >= ALL){ finish(); return; } const q = S.ask = make(words(l), i, S.plan[i], levelOf(l.marks), S.D, S.not); if (!q){ l.marks.push({k:"more", s:"stats", L:1, n:2, ok:true, left:0}); next(); return; }
    [q.who, ...(q.men || [])].filter(Boolean).slice(0, q.who ? 1 : 9).forEach(r => { S.not.add(r.id); l.ids.push(r.id); }); l.open = i; l.what = {k:q.k, s:q.sub, g:q.g, n:q.n}; keep({live:l});
    S.count.textContent = i + 1 + "/" + ALL; S.pips.children[i].classList.add("is-now"); S.guy.face("hope"); S.stage.classList.remove("is-yes", "is-no", "is-hot");
    const T = S.fuse = h("div", "fuse", h("span", "fuse__t", h("i", "fuse__f", el("i", "fuse__s"))), el("b", "n fuse__n", String(q.secs))); T.setAttribute("aria-hidden", "true"); T.style.setProperty("--t", q.secs + "s");
    const inn = h("span", "iq-ask__t", ...(q.lay === "tf" ? ["True or false?"] : marked(q.ask))), ask = S.head = h("h2", "iq-ask" + (q.lay !== "tf" && plain(q.ask).length > 32 ? " is-long" : ""), inn), pic = picture(q), opts = HOLD[q.lay](q);
    ask.tabIndex = -1; if (l.mode === "both") inn.prepend(h("span", "lg", STK.ball(q.g))); inn.append(el("span", "sr", ". Question " + (i + 1) + " of 15" + (q.lay === "tf" ? ". " + plain(q.ask) : "")));
    S.btns = opts.map(([n, t], k) => { const b = btn("", "ans", () => answer(k)); b.append(n, h("span", "ans__k", String(k + 1)), h("span", "ans__m")); b.setAttribute("aria-label", t); b.style.setProperty("--i", k); return b; });
    const deco = q.k === "draft" ? h("span", "deco deco--draft", el("b", "n", String(q.pic.draft)), "draft") : q.k === "taller" ? h("span", "deco deco--ruler", ...["7", "6½", "6", "5½"].map(x => el("i", null, x))) : q.k === "older" ? h("span", "deco deco--cake", art('<path d="M20 60H140V96Q140 104 132 104H28Q20 104 20 96Z" fill="#FF9DBE" stroke="#0A1440" stroke-width="5"/><path d="M20 62Q30 78 40 66T60 66 80 66 100 66 120 66 140 62V54Q140 46 132 46H28Q20 46 20 54Z" fill="#fff" stroke="#0A1440" stroke-width="5" stroke-linejoin="round"/><g stroke="#0A1440" stroke-width="4"><rect x="42" y="24" width="10" height="24" rx="3" fill="#8EA4FF"/><rect x="75" y="24" width="10" height="24" rx="3" fill="#FFD25E"/><rect x="108" y="24" width="10" height="24" rx="3" fill="#8EA4FF"/></g><path d="M47 6Q56 16 47 21 38 16 47 6ZM80 6Q89 16 80 21 71 16 80 6ZM113 6Q122 16 113 21 104 16 113 6Z" fill="#FF8A2B"/>', "0 0 160 110")) : q.k === "more" ? h("span", "deco deco--vs", el("b", null, "VS")) : null; if (deco) deco.setAttribute("aria-hidden", "true");
    AR.fill(S.q, T, ask, h("div", "iq-body iq-body--" + q.lay + " is-" + q.k + (opts.length === 3 ? " is-three" : opts.length === 2 ? " is-duo" : ""), pic, h("div", "anss", deco, ...S.btns))); S.q.classList.remove("is-in"); void S.q.offsetWidth; S.q.classList.add("is-in");
    S.phase = "ask"; ask.focus({preventScroll:true}); const turn = ++S.turn; S.t0 = performance.now() + (calm() ? 0 : 260); clearInterval(S.beat); T.classList.add("is-lit");
    S.beat = setInterval(() => { if (S.turn !== turn || S.phase !== "ask"){ clearInterval(S.beat); return; } const left = q.secs - (performance.now() - S.t0) / 1000, n = String(Math.max(0, Math.ceil(Math.min(q.secs, left)))), t = T.lastChild; if (t.textContent !== n) t.textContent = n; if (left <= 3.05 && !T.classList.contains("is-hot")){ T.classList.add("is-hot"); S.stage.classList.add("is-hot"); S.guy.face("panic"); AR.snd("tick"); } if (left <= 0) answer(-1); }, 100);
  }
  const YES = ["Yes.", "Correct.", "Too easy.", "You know ball.", "Clean.", "That's right."], NO = ["Nope.", "Ouch.", "Not quite.", "Pffft.", "Nah."];
  function answer(k){
    if (S.phase === "tell"){ if (performance.now() - S.told > 320) S.skip && S.skip(); return; } if (S.phase !== "ask") return; const q = S.ask, l = S.live, ok = k === q.right, turn = S.turn, i = l.marks.length, left = clamp(1 - (performance.now() - S.t0) / 1000 / q.secs, 0, 1); S.phase = "tell"; S.told = performance.now(); clearInterval(S.beat);
    l.marks.push({k:q.k, s:q.sub, g:q.g, L:q.L, n:q.n, ok, left:Number(left.toFixed(2))}); l.open = null; keep({live:l}); const n = number(l.marks), hot = run(l.marks), T = S.fuse; T.style.setProperty("--at", left); T.classList.add("is-out");
    S.btns.forEach((b, j) => { b.classList.add(j === q.right ? "is-yes" : j === k ? "is-no" : "is-off"); if (j === k) b.classList.add("is-me"); b.querySelector(".ans__m").append(...(j === q.right ? [ico("check")] : j === k ? [ico("x")] : [])); if (q.tell){ const sm = b.querySelector(".nm small"); if (q.lay === "names" && sm){ sm.textContent = q.tell[j]; sm.classList.add("is-tell"); } else b.append(el("span", "ans__t", q.tell[j])); } }); if (k < 0 || !ok) S.btns[q.right].classList.add("is-show");
    const word = ok ? YES[i % YES.length] : k < 0 ? "Too slow." : NO[i % NO.length]; S.head.replaceChildren(h("span", "iq-ask__t", h("span", "tell " + (ok ? "is-yes" : "is-no"), word), " ", el("span", "tell__f", q.fact))); S.head.classList.toggle("is-long", (word + q.fact).length > 30); S.pips.children[i].className = ok ? "is-yes" : "is-no"; say((ok ? "Right. " : k < 0 ? "Time is up. " : "Wrong. ") + q.fact);
    if (q.k === "tape"){ const t = S.q.querySelector(".tape"), r = q.men[q.right], j = S.q.querySelector(".hang svg"); if (t) t.classList.add("is-off"); if (j) j.replaceWith(ART.jersey(r.t, r.num, q.g, last(r))); } if (q.k === "final"){ const s = S.q.querySelector(".sb__n"); if (s) s.replaceChildren(String(q.game.a), el("i", null, ":"), String(q.game.h)); }
    S.stage.classList.remove("is-hot"); S.stage.classList.add(ok ? "is-yes" : "is-no"); S.guy.face(ok ? (hot > 2 ? "smug" : "happy") : "sad"); S.guy.go(ok ? Math.max(n, S.guy.n + 1) : Math.min(n, S.guy.n - 1)); AR.buzz(ok ? 16 : [40, 40, 60]); if (ok) AR.snd("pop", {pitch:.8 + Math.min(10, hot) * .07}); else AR.snd("lose", {pitch:1.2}); air(ok);
    if (i === ALL - 1){ S.picOf = n; S.pic = poster(n, rankOf(n)[1]).catch(() => null); }      /* the share picture is painted while he reads the last answer */
    const big = ok && hot % 5 === 0; new Promise(done => { let t = setTimeout(done, ok ? (big ? 900 : calm() ? 1500 : 1250) : 2300); S.skip = () => { clearTimeout(t); S.skip = null; done(); }; }).then(async () => { if (S.turn !== turn) return; S.skip = null; if (big && hot < 15) await AR.boom({title:hot + " in a row", text:hot === 5 ? "That head is getting heavy." : "Somebody check for a second phone.", art:[STK.flame(hot === 5 ? 5 : 14)], confetti:130, ms:1500}); if (S.turn === turn && S.phase === "tell") next(); });
  }
  /* the air: puffs that shoot out of his ear on a miss, sparks around a head that grows */
  function air(ok){ if (calm()) return; const g = S.guy, b = g.node.getBoundingClientRect(), z = Math.min(b.width / g.half / 2, b.height / (g.low - g.top)), at = S.stage.getBoundingClientRect(), n = h("span", "air" + (ok ? " air--up" : ""), ...(ok ? Array.from({length:9}, () => el("i")) : [el("i"), el("i"), el("i"), el("i"), el("b", null, "pffft")])); n.setAttribute("aria-hidden", "true"); n.style.left = b.left + b.width / 2 - at.left + (ok ? 0 : g.r * z * .9) + "px"; n.style.top = b.bottom - at.top - (g.low - g.cy) * z + "px"; n.style.setProperty("--r", g.r * z + "px"); [...n.querySelectorAll("i")].forEach((x, i) => x.style.setProperty("--i", i)); S.stage.append(n); setTimeout(() => n.remove(), 1100); }
  document.addEventListener("keydown", e => { if (AR.open() || e.metaKey || e.ctrlKey || e.altKey || !/^[1-4]$/.test(e.key)) return; const b = S.phase === "ask" && S.btns[Number(e.key) - 1]; if (b){ e.preventDefault(); b.click(); } });
  document.addEventListener("click", e => { if (S.phase === "tell" && !e.target.closest(".ans,.iq-x,.boom")) answer(-2); });

  /* ---------- the end ---------- */
  function finish(){
    const l = S.live, n = number(l.marks), r = {iq:n, mode:l.mode, marks:l.marks.map(m => ({k:m.k, s:m.s, g:m.g, ok:m.ok, L:m.L})), practice:l.practice, day:DAY}, b = book(); clearInterval(S.beat); S.turn++;
    if (l.practice) keep({live:null, tries:(b.tries || 0) + 1}); else keep({live:null, off:r, hist:(b.hist || []).filter(x => x.d !== DAY).concat({d:DAY, iq:n, m:l.mode}).slice(-30)}); end(r, true);
  }
  const SUBS = {stats:"the numbers", shirts:"jerseys", teams:"teams", history:"history", draft:"draft picks", bodies:"who is taller and older", takes:"hot takes", scores:"final scores"};
  function verdict(marks){
    const t = {}; marks.forEach(m => { const x = t[m.s] = t[m.s] || {s:m.s, n:0, ok:0}; x.n++; if (m.ok) x.ok++; }); const a = Object.values(t).filter(x => SUBS[x.s]).sort((x, y) => y.ok / y.n - x.ok / x.n || y.ok - x.ok || y.n - x.n), top = a[0], low = a[a.length - 1], right = marks.filter(m => m.ok).length;
    if (right === marks.length) return ["You know everything.", "Stop it. It is getting weird."]; if (!right) return ["You know nothing.", "We love that for you."]; if (top.ok / top.n === low.ok / low.n) return ["You know a bit of everything.", "And miss a bit of everything."]; return ["You know " + SUBS[top.s] + ".", "You do not know " + SUBS[low.s] + "."];
  }
  function end(r, fresh){
    const T = rankOf(r.iq), n = r.iq, b = book(), marks = r.marks, right = marks.filter(m => m.ok).length, g = S.guy = Guy(who, hat, fresh && !calm() ? 100 : n), num = el("b", "n iq-num", String(fresh && !calm() ? 100 : n)), mood = n >= 121 ? "smug" : n >= 96 ? "happy" : n >= 80 ? "sad" : "sleep"; test(false); S.phase = "end"; g.face(fresh && !calm() ? "hope" : mood);
    const v = verdict(marks), share = shareBtn(r, T), again = btn(b.off && !r.practice ? "Practice" : "Again", "btn btn--wide btn--loud", () => { S.phase = ""; play(again); }), clock = el("b", "n"); AR.count(clock, AR.nextDay(), () => location.reload());
    const won = dare ? (n > dare.score ? ["You beat " + dare.name + ".", n + " to " + dare.score + ". Let them know.", "is-hit"] : n === dare.score ? ["Tied with " + dare.name + ".", "Both " + n + ". Awkward.", ""] : [dare.name + " wins.", dare.score + " to " + n + ". Bigger head, too.", "is-miss"]) : null;
    const strip = h("ol", "strip", ...marks.map((m, i) => { const li = h("li", m.ok ? "is-yes" : "is-no", ico(m.ok ? "check" : "x"), el("i")); li.style.setProperty("--i", i); li.style.setProperty("--l", m.L / 10); li.setAttribute("aria-label", "Question " + (i + 1) + ", " + (m.ok ? "right" : "wrong")); return li; }));
    const hist = (b.hist || []).slice(-7), chart = hist.length > 1 ? h("section", "pan iq-hist", h("div", "iq-hist__h", el("h3", null, "Your head so far"), el("small", null, "Official tests")), h("div", "hs", ...hist.map((x, i) => { const s = h("span", "hs__i" + (i === hist.length - 1 ? " is-now" : ""), h("span", "hs__g", STK.guy(x.iq >= 121 ? "smug" : x.iq >= 96 ? "happy" : "sad", who, "none")), el("b", "n", String(x.iq)), el("small", null, x.d === DAY ? "Today" : new Intl.DateTimeFormat("en-US", {weekday:"short", timeZone:"UTC"}).format(new Date(x.d + "T12:00:00Z")))); s.style.setProperty("--s", (sizeOf(x.iq) / 135).toFixed(2)); return s; }))) : null; if (chart) chart.setAttribute("aria-label", "Your last official numbers: " + hist.map(x => x.iq).join(", "));
    const rail = h("div", "rail iq-rail", ...["tiers", "wheel", "wrongguy", "higher", "mystery", "path", "grid", "knockout"].map(k => AR.GAMES.find(q => q.k === k)).filter(Boolean).map(q => AR.tile(q)));
    AR.fill(root, h("section", "iq-end" + (fresh && !calm() ? " is-fresh" : ""), h("div", "iq-end__l", h("div", "iq-badge", AR.tag((r.practice ? "Practice, " : "Official, ") + (r.mode === "both" ? "NFL and NBA" : r.mode.toUpperCase()), r.practice ? "" : "ice")), stage(g, "is-end"), h("p", "iq-is", el("span", null, "Ball IQ"), num)),
      h("div", "iq-end__r", el("h1", "iq-title", T[1]), el("p", "iq-joke", T[2]), won ? h("p", "iq-won " + won[2], STK.guy(n > dare.score ? "smug" : "happy", n > dare.score ? who : dare.name, n > dare.score ? "crown" : "cap"), h("span", null, el("b", null, won[0]), " ", won[1])) : null, h("div", "iq-acts", share, again),
        h("section", "pan iq-card", h("div", "iq-card__h", el("b", "n", right + " of 15"), h("p", null, el("strong", null, v[0]), " ", el("span", null, v[1]))), strip, h("p", "iq-fine", "100 is the middle. Hard ones count more, fast ones a little. ", el("b", null, "For fun. Not science."))), chart, r.practice && b.off ? h("p", "iq-next", "Today's official number is ", el("b", "n", String(b.off.iq)), ". Practice does not change it.") : h("p", "iq-next", "Next official test in ", clock)), h("div", "iq-more", h("div", "hd", el("h2", null, "Keep going"), Object.assign(el("a", null, "All games"), {href:"/games"})), rail)));
    say("Your Ball IQ is " + n + ". " + T[1] + ". " + right + " of 15 right. " + v.join(" ") + (won ? " " + won[0] : "")); scrollTo(0, 0); if (!fresh) return; share.focus({preventScroll:true}); if (calm()) return;
    setTimeout(() => { if (S.phase !== "end" || S.guy !== g) return; const t0 = performance.now(), ms = 1500 + Math.abs(n - 100) * 12, step = t => { const k = clamp((t - t0) / ms, 0, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, x = 100 + (n - 100) * e; num.textContent = String(Math.round(x)); if (k < 1){ g.go(x, true); requestAnimationFrame(step); } else { num.textContent = String(n); g.face(mood); g.n = n >= 100 ? n - 5 : n + 5; g.go(n); num.classList.add("is-pop"); root.firstChild.classList.add("is-told"); if (n >= 104) AR.confetti(n > 130 ? 200 : 110); AR.buzz([18, 40, 30]); } }; requestAnimationFrame(step); }, 420);
  }

  /* ---------- the picture for the group chat: his huge head and the number, 1080 square. Drawn ahead of time, so the share sheet opens on the tap itself ---------- */
  async function poster(n, title){
    const W = 1080, c = el("canvas"); c.width = c.height = W; const x = c.getContext("2d"), g = Guy(who, hat, n); g.face(n >= 121 ? "smug" : n >= 96 ? "happy" : n >= 80 ? "sad" : "sleep"); const top = n >= 125 ? g.top : n <= 100 ? 96 : g.top + (96 - 40) * (125 - n) / 25, H = Math.round(g.low - top), F = Math.round(H * W / 830), frame = art("", `0 0 ${F} ${H}`), room = h("div", null, frame); g.node.setAttribute("viewBox", `${200 - F / 2} ${top} ${F} ${H}`); [["x", 0], ["y", 0], ["width", F], ["height", H]].forEach(a => g.node.setAttribute(...a)); frame.append(g.node); room.style.cssText = "position:absolute;left:-9999px;width:10px;height:10px;overflow:hidden"; document.body.append(room);
    await Promise.all(["italic 900 100px Saira", "800 100px 'Saira Condensed'", "600 40px Sora"].map(f => document.fonts.load(f))); const bg = x.createRadialGradient(W / 2, 380, 40, W / 2, 420, 900); bg.addColorStop(0, "#5B78FF"); bg.addColorStop(.45, "#2438CC"); bg.addColorStop(1, "#070D35"); x.fillStyle = bg; x.fillRect(0, 0, W, W);
    x.save(); x.globalAlpha = .13; x.fillStyle = "#fff"; [[-.62, .1], [-.24, .07], [.24, .07], [.62, .1]].forEach(([d, w]) => { x.beginPath(); x.moveTo(W / 2 + d * 200, -40); x.lineTo(W / 2 + d * 1500 - w * 900, W); x.lineTo(W / 2 + d * 1500 + w * 900, W); x.fill(); }); x.restore(); const cone = x.createLinearGradient(0, 0, 0, 820); cone.addColorStop(0, "rgba(255,255,255,.42)"); cone.addColorStop(1, "rgba(255,255,255,.04)"); x.fillStyle = cone; x.beginPath(); x.moveTo(430, 0); x.lineTo(650, 0); x.lineTo(960, 800); x.lineTo(120, 800); x.fill(); x.fillStyle = "rgba(234,240,255,.26)"; x.beginPath(); x.ellipse(W / 2, 792, 420, 62, 0, 0, 7); x.fill();
    const im = await STK.image(frame, 1100); room.remove(); const w = W * (F + 20) / F; x.drawImage(im, (W - w) / 2, -8, w, w * im.height / im.width); const shade = x.createLinearGradient(0, 640, 0, W); shade.addColorStop(0, "rgba(5,10,46,0)"); shade.addColorStop(.42, "rgba(5,10,46,.86)"); shade.addColorStop(1, "rgba(5,10,46,1)"); x.fillStyle = shade; x.fillRect(0, 640, W, W - 640);
    x.shadowColor = "rgba(3,6,34,.7)"; x.shadowBlur = 30; x.shadowOffsetY = 12; x.textAlign = "left"; x.fillStyle = "#fff"; x.font = "800 330px 'Saira Condensed'"; const nw = x.measureText(String(n)).width; x.fillText(String(n), 56, 1000); x.shadowColor = "transparent"; x.fillStyle = "#FFD25E"; x.font = "italic 900 54px Saira"; x.fillText("MY BALL IQ", 92 + nw, 800);
    x.fillStyle = "#fff"; const t = title.toUpperCase().split(" "), room2 = W - 92 - nw - 50; let s = 84, L = []; for (; s > 40; s -= 3){ x.font = "italic 900 " + s + "px Saira"; L = [""]; t.forEach(q => { const z = (L[L.length - 1] + " " + q).trim(); if (x.measureText(z).width > room2 && L[L.length - 1]) L.push(q); else L[L.length - 1] = z; }); if (L.length * s * .95 < 180 && L.every(q => x.measureText(q).width <= room2)) break; } L.forEach((q, i) => x.fillText(q, 92 + nw, 800 + 14 + (i + 1) * s * .95));
    x.font = "600 36px Sora"; x.fillStyle = "#C9D5FF"; x.fillText("What's yours? joinexile.com/iq", 60, W - 28); x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "italic 900 56px Saira"; x.fillText("EXILE.", W - 54, W - 24);
    return new Promise((ok, no) => c.toBlob(q => q ? ok(new File([q], "ball-iq-" + n + ".png", {type:"image/png"})) : no(new Error("no picture")), "image/png"));
  }
  window.BALLIQ.poster = poster; if (window.__test) window.__iq = () => S.ask;
  function shareBtn(r, T){
    let file = null; (S.pic && S.picOf === r.iq ? S.pic : new Promise(go => setTimeout(go, 500)).then(() => poster(r.iq, T[1]))).then(f => { file = f; }).catch(() => {}); const text = "My Ball IQ is " + r.iq + ". What's yours?";
    return AR.btnIco("send", dare ? "Send it back" : "Dare a friend", "btn btn--wide btn--loud is-go", async () => { const url = AR.dareUrl(r.iq, {league:r.mode}); try { if (file && navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], text:text + "\n" + url}); return; } } catch (e) { if (e && e.name === "AbortError") return; } EX.share({text, url}); });
  }

  Promise.race([me, new Promise(ok => setTimeout(ok, 900))]).then(start);
})();
