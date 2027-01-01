/* The grid: a clue on every row, a clue on every column, nine boxes. Find a player who fits both. Nine guesses in all, one grid a day for
   each league, the same for everybody. The less famous your man, the more the box is worth.
     1 the clues     2 the day's grid     3 what an answer is worth     4 the art on the clues     5 the page     6 looking for a player
     7 the end       8 old grids
   A finished grid stays on this device (AR.store) and goes to AR.arcade("score"), so it is still there after a reload. */
(function(){
  "use strict";
  const {$, el} = EX, h = AR.h, btn = AR.btn, ico = AR.ico, FIRST = "2026-12-01", NOON = "T12:00:00Z", GUESSES = 9, REST = 3, HAND = 7;
  const still = () => AR.CALM.matches, wait = ms => new Promise(ok => setTimeout(ok, ms));

  /* ---------- 1. the clues. [key, kind, fun, art, words on the art, label, he ..., he does not ..., the test] ----------
     The pool has a few hundred stars and about 20 a team, so a clue only works next to a team when plenty of men fit it.
     Two clues of one kind never meet in a grid. fun: the higher, the more often it is dealt in. */
  const pos = (...w) => r => w.includes(r.pos), won = w => r => (r.won || []).some(x => w.test(x)), st = (k, n) => r => Number((r.s || {})[k] || 0) >= n, dr = f => r => !!r.draft && f(r.draft), num = f => r => /^\d+$/.test(r.num) && f(Number(r.num)), school = l => r => l.includes(r.college), age = (a, b) => r => r.age >= a && r.age <= b, tall = (a, b) => r => r.ht >= a && r.ht <= b, clubs = (a, b) => r => (r.clubs || []).length >= a && r.clubs.length <= b;
  const SEC = ["Alabama", "Arkansas", "Auburn", "Florida", "Georgia", "Kentucky", "LSU", "Mississippi State", "Missouri", "Oklahoma", "Ole Miss", "South Carolina", "Tennessee", "Texas", "Texas A&M", "Vanderbilt"], TEN = ["Illinois", "Indiana", "Iowa", "Maryland", "Michigan", "Michigan State", "Minnesota", "Nebraska", "Northwestern", "Ohio State", "Oregon", "Penn State", "Purdue", "Rutgers", "UCLA", "USC", "Washington", "Wisconsin"], ACC = ["Boston College", "California", "Clemson", "Duke", "Florida State", "Georgia Tech", "Louisville", "Miami", "NC State", "North Carolina", "Pittsburgh", "SMU", "Stanford", "Syracuse", "Virginia", "Virginia Tech", "Wake Forest"];
  const BOTH = [
    ["draft:r1", "draft", 0, "card", "RD 1", "First round pick", "went in the first round", "was not a first round pick", dr(d => d.round === 1)],
    ["draft:r2", "draft", 3, "card", "RD 2", "Second round pick", "went in the second round", "was not a second round pick", dr(d => d.round === 2)],
    ["draft:5", "draft", 9, "card", "TOP 5", "Top 5 pick", "was one of the first five picks", "was not a top 5 pick", dr(d => d.round === 1 && d.pick <= 5)],
    ["draft:10", "draft", 4, "card", "TOP 10", "Top 10 pick", "was one of the first ten picks", "was not a top 10 pick", dr(d => d.round === 1 && d.pick <= 10)],
    ["draft:0", "draft", 9, "card", "NOPE", "Went undrafted", "was never drafted", "was drafted", r => !r.draft],
    ["clubs:1", "clubs", 6, "home", "1", "Only one team", "has only ever played for one team", "has played for more than one team", clubs(1, 1)],
    ["clubs:3", "clubs", 1, "bag", "3+", "3 teams or more", "has played for three teams or more", "has not played for three teams", clubs(3, 99)],
    ["clubs:4", "clubs", 2, "bag", "4+", "4 teams or more", "has played for four teams or more", "has not played for four teams", clubs(4, 99)],
    ["clubs:5", "clubs", 3, "bag", "5+", "5 teams or more", "has played for five teams or more", "has not played for five teams", clubs(5, 99)],
    ["age:30", "age", 0, "cake", "30+", "30 or older", "is 30 or older", "is not 30 yet", age(30, 99)],
    ["age:33", "age", 3, "cake", "33+", "33 or older", "is 33 or older", "is not 33 yet", age(33, 99)],
    ["age:35", "age", 9, "cake", "35+", "35 or older", "is 35 or older", "is not 35 yet", age(35, 99)],
    ["age:25", "age", 4, "cake", "25↓", "25 or younger", "is 25 or younger", "is older than 25", age(1, 25)],
    ["age:23", "age", 9, "cake", "23↓", "23 or younger", "is 23 or younger", "is older than 23", age(1, 23)],
    ["num:9", "num", 3, "shirt", "<10", "Number under 10", "wears a number under 10", "does not wear a number under 10", num(n => n < 10)],
    ["num:10", "num", 1, "shirt", "10s", "Number 10 to 19", "wears a number from 10 to 19", "does not wear a number from 10 to 19", num(n => n > 9 && n < 20)],
    ["num:20", "num", 2, "shirt", "20s", "Number 20 to 29", "wears a number from 20 to 29", "does not wear a number from 20 to 29", num(n => n > 19 && n < 30)],
    ["num:2x", "num", 6, "shirt", "22", "Double number, like 11 or 22", "wears a double number, like 11 or 22", "does not wear a double number", r => /^(\d)\1$/.test(r.num)],
    ["exp:10", "exp", 0, "cal", "10+", "10th season or later", "is in his 10th season or later", "has not made it to a 10th season", r => r.exp >= 10],
    ["exp:3", "exp", 3, "cal", "1 2 3", "First 3 seasons", "is in his first three seasons", "is past his third season", r => r.exp <= 3],
    ["lb:250", "lb", 3, "bell", "250+", "250 pounds or more", "weighs 250 pounds or more", "weighs less than 250 pounds", r => r.wt >= 250],
    ["lb:199", "lb", 3, "bell", "200↓", "Under 200 pounds", "weighs less than 200 pounds", "weighs 200 pounds or more", r => r.wt > 0 && r.wt < 200],
    ["col:sec", "col", 3, "cap", "SEC", "SEC school", "went to a school in the SEC", "did not go to an SEC school", school(SEC)],
    ["col:ten", "col", 3, "cap", "BIG 10", "Big Ten school", "went to a school in the Big Ten", "did not go to a Big Ten school", school(TEN)],
    ["col:acc", "col", 4, "cap", "ACC", "ACC school", "went to a school in the ACC", "did not go to an ACC school", school(ACC)],
  ];
  const ONLY = {
    nfl:[
      ["pos:QB", "pos", 4, "plan", "QB", "Quarterback", "plays quarterback", "is not a quarterback", pos("QB")],
      ["pos:WR", "pos", 4, "plan", "WR", "Wide receiver", "is a wide receiver", "is not a wide receiver", pos("WR")],
      ["pos:RB", "pos", 7, "plan", "RB", "Running back", "is a running back", "is not a running back", pos("RB")],
      ["pos:LB", "pos", 3, "plan", "LB", "Linebacker", "is a linebacker", "is not a linebacker", pos("LB")],
      ["pos:D", "pos", 2, "plan", "D", "Plays defense", "plays defense", "does not play defense", pos("LB", "DE", "DT", "S", "CB")],
      ["ht:77", "ht", 7, "rule", "6'5\"↑", "6 foot 5 or taller", "is 6 foot 5 or taller", "is shorter than 6 foot 5", tall(77, 99)],
      ["ht:76", "ht", 1, "rule", "6'4\"↑", "6 foot 4 or taller", "is 6 foot 4 or taller", "is shorter than 6 foot 4", tall(76, 99)],
      ["ht:72", "ht", 2, "rule", "6'0\"↓", "6 foot or shorter", "is 6 foot or shorter", "is taller than 6 foot", tall(1, 72)],
      ["num:50", "num", 1, "shirt", "50+", "Number 50 or higher", "wears number 50 or higher", "does not wear number 50 or higher", num(n => n >= 50)],
      ["num:80", "num", 6, "shirt", "80+", "Number 80 or higher", "wears number 80 or higher", "does not wear number 80 or higher", num(n => n >= 80)],
      ["draft:late", "draft", 3, "card", "RD 4+", "Round 4 or later", "went in round 4 or later", "was not picked in round 4 or later", dr(d => d.round >= 4)],
      ["won:any", "won", 10, "cup", "", "Big award winner", "has won a big award", "has never won a big award", r => (r.won || []).length > 0, "MVP, Super Bowl MVP, player, rookie or comeback player of the year, the Walter Payton award or the Heisman Trophy. Any one of them counts."],
      ["col:top", "col", 8, "cap", "BIG 3", "Alabama, Georgia or Ohio State", "went to Alabama, Georgia or Ohio State", "did not go to Alabama, Georgia or Ohio State", school(["Alabama", "Georgia", "Ohio State"])],
      ["st:td", "st", 7, "ball", "5 TD", "5 TDs this season", "has run or caught 5 touchdowns this season", "has not run or caught 5 touchdowns this season", r => Number(r.s.rushTD || 0) + Number(r.s.recTD || 0) >= 5, "Runs and catches count. Touchdown passes do not."],
      ["st:run", "st", 4, "ball", "1 TD", "Ran for a touchdown", "ran for a touchdown this season", "has no rushing touchdown this season", st("rushTD", 1), "This season, on the ground. Quarterbacks count too."],
      ["st:sack", "st", 7, "ball", "5", "5 sacks this season", "has 5 sacks or more this season", "does not have 5 sacks this season", st("sacks", 5)],
      ["st:tkl", "st", 5, "ball", "50", "50 tackles this season", "has 50 tackles or more this season", "does not have 50 tackles this season", st("tkl", 50)],
      ["st:int", "st", 8, "ball", "INT", "Picked off a pass", "has an interception this season", "has no interception this season", r => pos("LB", "DE", "DT", "S", "CB")(r) && st("int", 1)(r), "A defender who caught a pass from the other team this season."],
      ["st:rec", "st", 4, "ball", "30", "30 catches this season", "has 30 catches or more this season", "does not have 30 catches this season", st("rec", 30)],
    ],
    nba:[
      ["pos:G", "pos", 0, "plan", "G", "Guard", "is a guard", "is not a guard", pos("G")],
      ["pos:F", "pos", 1, "plan", "F", "Forward", "is a forward", "is not a forward", pos("F")],
      ["pos:C", "pos", 8, "plan", "C", "Center", "is a center", "is not a center", pos("C")],
      ["ht:82", "ht", 8, "rule", "6'10\"↑", "6 foot 10 or taller", "is 6 foot 10 or taller", "is shorter than 6 foot 10", tall(82, 99)],
      ["ht:81", "ht", 2, "rule", "6'9\"↑", "6 foot 9 or taller", "is 6 foot 9 or taller", "is shorter than 6 foot 9", tall(81, 99)],
      ["ht:75", "ht", 4, "rule", "6'3\"↓", "6 foot 3 or shorter", "is 6 foot 3 or shorter", "is taller than 6 foot 3", tall(1, 75)],
      ["won:nba", "won", 7, "crown", "", "All NBA team", "has made an All NBA team", "has never made an All NBA team", won(/^All-NBA/), "First, Second or Third Team, in any season."],
      ["won:def", "won", 9, "shield", "", "All Defense team", "has made an All Defense team", "has never made an All Defense team", won(/^All-Defensive/), "First or Second Team, in any season."],
      ["won:rook", "won", 2, "medal", "", "All Rookie team", "made an All Rookie team", "did not make an All Rookie team", won(/^All-Rookie/), "First or Second Team in his first year."],
      ["won:big", "won", 9, "cup", "", "Big award winner", "has won a big award", "has never won a big award", won(/^(MVP|Finals MVP|Defensive Player of the Year|Rookie of the Year|Sixth Man of the Year|Most Improved Player)$/), "MVP, Finals MVP, Defensive Player, Rookie, Sixth Man or Most Improved Player of the year. Any one of them counts."],
      ["col:blue", "col", 5, "cap", "BLUE", "Blue blood school", "went to a blue blood school", "did not go to a blue blood school", school(["Duke", "Kentucky", "North Carolina", "Kansas"]), "Duke, Kentucky, North Carolina or Kansas."],
      ["col:none", "col", 9, "cap", "NO", "Skipped college", "never played college ball", "played in college", r => !r.college, "He came from another country, or straight from high school or the G League."],
      ["st:20", "st", 10, "ball", "20", "20 points a game", "scores 20 points a game or more", "does not score 20 points a game", st("pts", 20)],
      ["st:15", "st", 4, "ball", "15", "15 points a game", "scores 15 points a game or more", "does not score 15 points a game", st("pts", 15)],
      ["st:reb", "st", 4, "ball", "6", "6 rebounds a game", "grabs 6 rebounds a game or more", "does not get 6 rebounds a game", st("reb", 6)],
      ["st:ast", "st", 4, "ball", "4", "4 assists a game", "hands out 4 assists a game or more", "does not get 4 assists a game", st("ast", 4)],
      ["st:3s", "st", 2, "ball", "2", "2 threes a game", "makes 2 threes a game or more", "does not make 2 threes a game", st("tpm", 2)],
      ["st:pct", "st", 4, "ball", "40%", "40 percent from three", "makes 40 percent of his threes", "does not make 40 percent of his threes", r => st("tp", 40)(r) && st("tpm", 1)(r), "This season, with one or more made a game."],
      ["st:fg", "st", 4, "ball", "50%", "Makes half his shots", "makes half of his shots or more", "does not make half of his shots", st("fg", 50)],
      ["st:min", "st", 1, "ball", "30", "30 minutes a game", "plays 30 minutes a game or more", "does not play 30 minutes a game", st("min", 30)],
    ],
  };
  const books = {}, book = g => {
    if (books[g]) return books[g]; const b = new Map();
    ART.all[g].forEach(t => { const c = ART.team(t, g); b.set("t:" + t, {k:"t:" + t, kind:"team", t, g, fun:0, name:c.nick, yes:"has played for the " + c.nick, no:"never played for the " + c.nick, more:"Any time in his career counts, not only now.", test:r => (r.clubs || []).includes(t)}); });
    BOTH.concat(ONLY[g]).forEach(([k, kind, fun, art, big, name, yes, no, test, more]) => b.set(k, {k, kind, fun, art, big, g, name, yes, no, test, more})); return books[g] = b;
  };

  /* ---------- 2. the day's grid ----------
     The clues are a deck. Every day gets a hand of seven teams and seven others, and a hand leaves out what was dealt on the three days before,
     so no clue is back within three days, no matter how the pool has changed. Then the best grid that can be made of the hand is laid out. */
  const dayNo = d => Math.round((Date.parse(d + NOON) - Date.parse(FIRST + NOON)) / 864e5), dayOf = n => new Date(Date.parse(FIRST + NOON) + n * 864e5).toISOString().slice(0, 10), decks = {};
  const deal = (name, all, kind, n) => {
    const out = decks[name] = decks[name] || [];
    for (let i = out.length; i <= n; i++){
      const held = new Set([].concat(...out.slice(Math.max(0, i - REST), i))), cards = AR.shuffle(all.filter(k => !held.has(k)), AR.rng("grid deck " + name + " " + i)), of = {}, first = cards.filter(k => (of[kind(k)] = (of[kind(k)] || 0) + 1) <= 2);
      out.push((kind(all[0]) === "team" ? cards : first.concat(cards.filter(k => !first.includes(k)))).slice(0, HAND));
    }
    return out[n];
  };
  const hand = (g, n) => { const keys = [...book(g).keys()], kind = k => book(g).get(k).kind; return deal(g + " teams", keys.filter(k => kind(k) === "team"), kind, n).concat(deal(g + " rest", keys.filter(k => kind(k) !== "team"), kind, n)); };
  /* nine different men, one for each box? The old marriage puzzle */
  const nine = lists => { const has = new Map(), seat = (i, seen) => lists[i].some(p => { if (seen.has(p)) return false; seen.add(p); if (!has.has(p) || seat(has.get(p), seen)){ has.set(p, i); return true; } return false; }); return lists.every((_, i) => seat(i, new Set())); };
  const KNOWN = "2026-12-28";      /* from this day on a box costs when nobody in it is a name people know */
  const lay = (cs, rows, need, dice, known) => {
    const N = cs.length, on = cs.map(c => rows.map(r => c.test(r))), team = cs.map(c => c.kind === "team"), luck = cs.map((c, i) => (team[i] ? Math.max(0, 24 - on[i].filter(Boolean).length) * .4 : c.fun) + dice() * 5), mixed = dice() < .4 ? 7 : -3, n = cs.map(() => []), clash = (a, b) => !team[a] && !team[b] && cs[a].kind === cs[b].kind, found = []; let floor = -1e9;
    for (let a = 0; a < N; a++) for (let b = a; b < N; b++) n[a][b] = n[b][a] = a === b ? 0 : on[a].reduce((s, x, i) => s + (x && on[b][i] ? 1 : 0), 0);
    const dark = cs.map((_, a) => cs.map((_, b) => { if (!known || a === b) return 0; let f1 = 0, f2 = 0; rows.forEach((r, i) => { if (!on[a][i] || !on[b][i]) return; if (r.fame > f1){ f2 = f1; f1 = r.fame; } else if (r.fame > f2) f2 = r.fame; }); return Math.max(0, 66 - f1) * .5 + Math.max(0, 52 - f2) * .3; }));
    const threes = (list, fn) => { for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++){ if (clash(list[a], list[b])) continue; for (let c = b + 1; c < list.length; c++) if (!clash(list[a], list[c]) && !clash(list[b], list[c])) fn([list[a], list[b], list[c]]); } };
    threes(cs.map((_, i) => i), R => {
      const ok = []; for (let i = R[0] + 1; i < N; i++) if (!R.includes(i) && R.every(r => n[r][i] >= need && !clash(r, i))) ok.push(i); if (ok.length < 3) return;
      threes(ok, C => { const all = R.concat(C), t = all.filter(i => team[i]).length; if (t < 3) return; const split = R.some(i => team[i]) && C.some(i => team[i]); let s = all.reduce((x, i) => x + luck[i], split ? mixed : 0) - (t > 4 ? 20 : 0); R.forEach(r => C.forEach(c => { s -= dark[r][c] + (n[r][c] < 5 ? .8 : n[r][c] > 30 ? (n[r][c] - 30) / 4 : 0); })); if (s <= floor) return; found.push([s, R, C]); if (found.length > 500){ found.sort((x, y) => y[0] - x[0]); found.length = 80; floor = found[79][0]; } });
    });
    found.sort((x, y) => y[0] - x[0]);
    const who = (a, b) => rows.reduce((l, _, i) => { if (on[a][i] && on[b][i]) l.push(i); return l; }, []), best = found.slice(0, 80).find(([, R, C]) => nine([].concat(...R.map(r => C.map(c => who(r, c)))))); if (!best) return null;
    const side = dice() < .5 ? [best[1], best[2]] : [best[2], best[1]]; return Object.assign(side.map(x => AR.shuffle(x, dice).map(i => cs[i].k)), {dark:best[1].reduce((s, r) => s + best[2].reduce((z, c) => z + dark[r][c], 0), 0)});
  };
  const build = (g, day, rows) => {
    const n = Math.max(0, dayNo(day)), dice = AR.rng("grid " + g + " " + day), b = book(g), near = new Set(); for (let d = -REST; d <= REST; d++) if (d && n + d >= 0) hand(g, n + d).forEach(k => near.add(k));
    const hands = [hand(g, n), [...b.keys()].filter(k => !near.has(k))];
    /* a hand that only leaves boxes nobody can fill borrows a few clues from three days before or after */
    if (day >= KNOWN){ let best = null; for (const d of [0, -3, 3, -3]){ const more = d && n + d >= 0 ? AR.shuffle(hand(g, n + d), dice).slice(0, 7) : [], x = lay([...new Set(hands[0].concat(more))].map(k => b.get(k)), rows, 4, dice, true); if (x && (!best || x.dark < best.dark - 2)) best = x; if (best && best.dark < 9) break; } if (best) return best[0].concat(best[1]); }
    for (const need of [4, 3, 2, 1]) for (const keys of hands){ const x = lay(keys.map(k => b.get(k)), rows, need, dice); if (x) return x[0].concat(x[1]); } return null;
  };

  /* ---------- 3. what an answer is worth: the one everybody knows 30, the deepest cut 100, the rest by how far down they are ---------- */
  const TAGS = [{k:"common", name:"Easy", from:30, c:"#d0cbbd", d:"#9eb7aa", e:"⬜"}, {k:"rare", name:"Good", from:50, c:"#cdbf9f", d:"#a99a78", e:"🟦"}, {k:"epic", name:"Rare", from:70, c:"#d3bb8c", d:"#b39a68", e:"🟪"}, {k:"legend", name:"Deep cut", from:90, c:"#d8b779", d:"#c09b54", e:"🟨"}], tagOf = p => TAGS.filter(t => p >= t.from).pop() || TAGS[0];
  const worth = list => { const l = list.slice().sort((a, b) => b.fame - a.fame || (a.name < b.name ? -1 : 1)), n = l.length - 1, top = n < 0 ? 0 : l[0].fame, low = n < 0 ? 0 : l[n].fame; return l.map((r, i) => { const place = n ? i / n : 1, gap = top > low ? (top - r.fame) / (top - low) : place; return {r, pts:Math.round(30 + 35 * (place + gap))}; }); };

  /* ---------- 4. the art on the clues. Everything drawn here, a white cut line and a navy line around each thing like our stickers ---------- */
  const NS = "http://www.w3.org/2000/svg", draw = (w, hh, body, cls) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 " + w + " " + hh); s.setAttribute("class", "gr-art " + (cls || "")); s.setAttribute("aria-hidden", "true"); s.innerHTML = body; return s; };
  const NV = "#0b1d15", cut = (d, f, x, w) => `<path d="${d}" fill="${f}" stroke="${NV}" stroke-width="${w || 3}" stroke-linejoin="round" stroke-linecap="round"/>${x || ""}`, bit = (d, f, o) => `<path d="${d}" fill="${f}"${o ? ` opacity="${o}"` : ""}/>`, pen = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w || 4}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const PROP = {
    card:() => draw(120, 92, cut("M14 12H106Q112 12 112 18V76Q112 82 106 82H14Q8 82 8 76V18Q8 12 14 12Z", "#f4f0e4", bit("M14 14H106Q110 14 110 18V32H10V18Q10 14 14 14Z", "#487762") + bit("M10 32H110V36H10Z", NV) + bit("M14 14H106Q110 14 110 18V22H10V18Q10 14 14 14Z", "#fbf6eb", .25) + `<text x="60" y="28.500" text-anchor="middle" font-family="ExileText,sans-serif" font-weight="800" font-size="12" letter-spacing="3" fill="#fbf6eb">DRAFT</text>`), "gr-art--card"),
    cake:() => draw(120, 96, cut("M42 20V42M60 16V42M78 20V42", "none", pen("M42 22V42", "#d9a07f", 5) + pen("M60 18V42", "#90ae9f", 5) + pen("M78 22V42", "#f0c988", 5), 8.6) + cut("M12 88V52Q12 40 24 40H96Q108 40 108 52V88Z", "#a65a43", bit("M12 52Q12 40 24 40H96Q108 40 108 52V58Q104 66 98 58T84 58T70 58T56 58T42 58T28 58T14 58Z", "#fbf6eb") + bit("M14 80H106V86H14Z", "#7a382a", .7)) + `<g class="gr-fire">` + ["42 16", "60 12", "78 16"].map(p => { const [x, y] = p.split(" ").map(Number); return bit(`M${x} ${y - 11}Q${x + 7} ${y - 2} ${x} ${y + 4}Q${x - 7} ${y - 2} ${x} ${y - 11}Z`, "#f0c988") + bit(`M${x} ${y - 5}Q${x + 3} ${y - 1} ${x} ${y + 2}Q${x - 3} ${y - 1} ${x} ${y - 5}Z`, "#dc865b"); }).join("") + "</g>", "gr-art--cake"),
    rule:() => draw(120, 96, cut("M14 6H40Q44 6 44 10V86Q44 90 40 90H14Q10 90 10 86V10Q10 6 14 6Z", "#f0c988", bit("M12 8H22V88H12Z", "#fbf6eb", .35) + [16, 26, 36, 46, 56, 66, 76].map((y, i) => pen(`M42 ${y + 2}H${i % 2 ? 32 : 26}`, NV, 3.4)).join("")) , "gr-art--rule"),
    shirt:g => { const j = ART.jersey("", "", g); j.classList.add("gr-art", "gr-art--shirt"); return j; },
    bag:() => draw(120, 96, cut("M44 28V16Q44 9 51 9H69Q76 9 76 16V28", "none", pen("M44 28V16Q44 9 51 9H69Q76 9 76 16V28", "#784f34", 6), 9.6) + cut("M20 26H100Q110 26 110 36V78Q110 88 100 88H20Q10 88 10 78V36Q10 26 20 26Z", "#b59358", bit("M20 28H100Q108 28 108 36V42H12V36Q12 28 20 28Z", "#fbf6eb", .28) + bit("M24 27H34V87H24ZM86 27H96V87H86Z", "#784f34") + bit("M26 44H32V50H26ZM88 44H94V50H88Z", "#f0c988")), "gr-art--bag"),
    home:() => draw(120, 96, cut("M84 14H96V34L84 24Z", "#a54436") + cut("M20 48H100V88H20Z", "#eee8da", bit("M22 50H98V56H22Z", "#9eb6aa", .6)) + cut("M60 8L112 50H8Z", "#cd5f4e", bit("M60 11L70 19L26 50H12Z", "#fbf6eb", .25)), "gr-art--home"),
    cal:() => draw(120, 96, cut("M18 16H102Q110 16 110 24V80Q110 88 102 88H18Q10 88 10 80V24Q10 16 18 16Z", "#f4f0e4", bit("M18 18H102Q108 18 108 24V36H12V24Q12 18 18 18Z", "#cd5f4e") + bit("M12 36H108V39H12Z", NV)) + cut("M34 8V24M86 8V24", "none", pen("M34 9V23M86 9V23", "#d0cbbd", 6), 9.6), "gr-art--cal"),
    bell:() => draw(120, 96, cut("M44 34Q36 10 60 10T76 34", "none", pen("M44 34Q36 10 60 10T76 34", "#83978d", 9), 12.4) + cut("M60 28Q98 28 98 62Q98 78 88 88H32Q22 78 22 62Q22 28 60 28Z", "#3c5248", bit("M36 44Q44 32 58 32Q40 40 34 62Q30 54 36 44Z", "#fbf6eb", .4)), "gr-art--bell"),
    cap:() => draw(120, 96, cut("M28 46V70Q28 82 60 82T92 70V46Z", "#204133") + cut("M60 14L114 38L60 62L6 38Z", "#517e69", bit("M60 18L70 22L20 42L12 38Z", "#fbf6eb", .35)) + pen("M60 38L100 46V66", NV, 6) + pen("M60 38L100 46V66", "#f0c988", 3.6) + bit("M95 66H105L107 82H93Z", "#f0c988") + `<circle cx="60" cy="38" r="4.500" fill="#f0c988" stroke="${NV}" stroke-width="2"/>`, "gr-art--cap"),
    plan:() => draw(120, 96, cut("M16 8H104Q112 8 112 16V80Q112 88 104 88H16Q8 88 8 80V16Q8 8 16 8Z", "#336258", bit("M16 10H104Q110 10 110 16V24H10V16Q10 10 16 10Z", "#fbf6eb", .14) + pen("M20 70l9 9M29 70l-9 9", "#fbf6eb", 3.4) + pen("M88 22l9 9M97 22l-9 9", "#fbf6eb", 3.4) + `<circle cx="24" cy="27" r="6" fill="none" stroke="#fbf6eb" stroke-width="3.400"/>` + `<g opacity=".9">` + pen("M78 78Q96 76 98 58", "#f0c988", 3.4) + pen("M92 62L98 56L103 63", "#f0c988", 3.4) + "</g>"), "gr-art--plan"),
    ball:g => { const b = STK.ball(g); b.classList.add("gr-art", "gr-art--ball"); return b; },
    cup:() => { const s = STK.trophy(); s.classList.add("gr-art", "gr-art--stk"); return s; }, crown:() => { const s = STK.crown(); s.classList.add("gr-art", "gr-art--stk"); return s; }, shield:() => { const s = STK.shield(); s.classList.add("gr-art", "gr-art--stk"); return s; }, medal:() => { const s = STK.place(1); s.classList.add("gr-art", "gr-art--stk"); return s; },
  };
  const picture = c => { const n = el("span", "gr-pic gr-pic--" + (c.kind === "team" ? "team" : c.art)); n.append(c.kind === "team" ? ART.mark(c.t, c.g) : PROP[c.art](c.g)); if (c.big){ const w = c.big.replace(/[↑↓]/, ""), b = el("b", "gr-pic__t", w); b.dataset.n = w.length > 4 ? "l" : w.length > 3 ? "m" : "s"; if (w !== c.big) b.append(ico(c.big.endsWith("↑") ? "up" : "down")); n.append(b); } return n; };
  /* a clue as a tile, always felt. A team has the soft light of its color behind the helmet */
  const tile = (c, as, fn) => {
    const n = as === "button" ? btn("", "gr-c", fn) : el(as || "span", "gr-c"); n.dataset.kind = c.kind; if (c.kind === "team") AR.dye(n, c.t, c.g);
    n.append(picture(c), h("span", "gr-c__in", c.kind === "team" ? AR.big("gr-c__team", c.name) : el("span", "gr-c__t" + (c.name.length > 19 ? " is-long" : ""), c.name))); return n;
  };

  /* ---------- 5. the page ---------- */
  let G = null, turn = 0, busy = false, first = true, flow = false;      /* flow: the next box opens by itself after a guess, until somebody closes one with the x */
  /* G: {g, day, old, rows, by, clues:[3 rows, 3 columns], fit:[9 lists], S}. turn: a slow answer for a grid we have left is dropped */
  const link = (d => d && d.score <= 900 ? d : null)(AR.dare()), from = {g:AR.league(), day:EX.q.get("day")}, dared = () => link && G && G.g === from.g && (from.day === G.day || (!from.day && !G.old)) ? link : null, key = (g, day) => "grid_" + g + "_" + day, load = (g, day) => AR.store.get(key(g, day)), keep = () => AR.store.set(key(G.g, G.day), G.S), say = t => { $("gr-say").textContent = ""; setTimeout(() => { $("gr-say").textContent = t; }, 60); };
  const pair = i => [G.clues[i / 3 | 0], G.clues[3 + i % 3]], filled = i => G.S.t.find(x => x[0] === i && x[2] > 0) || null, total = () => G.S.t.reduce((s, x) => s + x[2], 0), boxes = () => G.S.t.filter(x => x[2] > 0).length, left = () => GUESSES - G.S.t.length, lastName = r => r.last.replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, ""),
    /* a double name takes two rows in the small boxes of a phone: "Gilgeous-" over "Alexander" */
    nameOf = (cls, t) => { const n = AR.big(cls, t), k = t.indexOf("-") + 1, em = x => +AR.big("", x).style.getPropertyValue("--em"); if (k > 2 && em(t) > 5.4){ const two = [t.slice(0, k), t.slice(k)]; n.style.setProperty("--em2", Math.max(...two.map(em))); n.classList.add("is-two"); n.replaceChildren(two[0], el("br"), two[1]); } return n; }, nice = day => AR.date(day + NOON), short = day => new Intl.DateTimeFormat("en-US", {month:"short", day:"numeric", timeZone:"UTC"}).format(new Date(day + NOON));
  const shirt = (r, back) => ART.jersey(r.t, r.num, G.g, back && !(r.t === "CLE" && G.g === "nba") ? lastName(r) : "");      /* the name on the back of Cleveland's basketball shirt is yellow on yellow, so it shows its front */

  function bar(g){
    const had = $("gr-bar").querySelectorAll(".seg button"); if (had.length){ had.forEach((b, i) => b.setAttribute("aria-pressed", String((i ? "nba" : "nfl") === g))); return; }
    const seg = AR.leagues(g, x => go(x, G && G.old ? G.day : null)), how = AR.howb(howto, "How to play"), old = btn("", "gr-ib", oldies); old.setAttribute("aria-label", "Old grids"); old.append(ico("cal"), el("span", null, "Old grids"));
    AR.fill("gr-bar", seg, h("div", "gr-bar__r", old, how));
  }
  const howto = () => AR.how("How it works", [[STK.game("grid"), "Tap a box. Name a player who fits the row and the column."], [h("span", "gr-three", STK.ball("nfl"), STK.ball("nba"), h("i", null, ico("x"))), "Nine guesses for nine boxes. A miss burns one."], [tagRow(), "The famous name gets you 30 points. The deep cut gets you 100."]], "A new grid every day at 4 am in New York. The same one for everybody.");
  const tagRow = () => h("span", "gr-squares", ...TAGS.map(t => { const n = el("i"); n.style.setProperty("--t", t.c); return n; })), pill = (p, big) => { const t = tagOf(p), n = h("span", "gr-tag gr-tag--" + t.k + (big ? " gr-tag--big" : ""), el("b", "n", String(p)), t.name); return n; };

  /* which grid: today's, or an old one from the address */
  async function go(g, day){
    const today = AR.day(), at = day && /^\d{4}-\d\d-\d\d$/.test(day) && day >= FIRST && day < today ? day : today, my = ++turn; AR.shut(); busy = false; bar(g);
    const u = new URL(location.href); u.searchParams.set("league", g); if (at === today) u.searchParams.delete("day"); else u.searchParams.set("day", at); history.replaceState(null, "", u);
    $("gr-end").hidden = true; $("gr-end").replaceChildren(); $("gr-duo").classList.remove("is-done"); $("main").classList.remove("is-over"); G = null; blank();
    try {
      const d = at === today ? await AR.api("pool", {league:g}, 6e5) : await AR.api("pool", {league:g, day:at}, 6e5).catch(() => AR.api("pool", {league:g}, 6e5)); if (my !== turn) return; const rows = (d.rows || []).filter(r => r && r.id && r.name), b = book(g);
      let S = load(g, at), k = S && S.k && S.k.length === 6 && S.k.every(x => b.has(x)) ? S.k : build(g, at, rows); if (!k) throw new Error("There is no grid to play right now. Try again in a minute.");
      if (!S || !S.t || S.k !== k) S = {k, t:[], end:null};
      G = {g, day:at, old:at !== today, rows, by:new Map(rows.map(r => [r.id, r])), clues:k.map(x => b.get(x)), S}; G.fit = [...Array(9)].map((_, i) => { const [a, c] = pair(i); return worth(rows.filter(r => a.test(r) && c.test(r))); });
      board(); side(); if (first) first = false; else if (document.activeElement === document.body || !document.activeElement){ const n = $("gr-board"); n.tabIndex = -1; n.focus({preventScroll:true}); }
      if (S.end) finish(true); else { now(); if (!G.old) elsewhere(my); }
    } catch (e){ if (my === turn) oops(e.message, () => go(g, day)); }
  }
  /* played today on another phone? The arcade remembers the board */
  async function elsewhere(my){
    let me = null; try { me = await AR.arcade("me"); } catch (_) { return; } if (my !== turn || !G || G.S.end || !me || me.day !== G.day) return; const d = ((me.today || {}).grid || {})[G.g]; if (!d || !Array.isArray(d.board)) return;
    if (Array.isArray(d.clues) && d.clues.length === 6 && d.clues.every(x => book(G.g).has(x)) && d.clues.join() !== G.S.k.join()){ G.S.k = d.clues; G.clues = d.clues.map(x => book(G.g).get(x)); G.fit = G.fit.map((_, i) => { const [a, c] = pair(i); return worth(G.rows.filter(r => a.test(r) && c.test(r))); }); }
    G.S.t = d.board.map((id, i) => { const a = id && G.fit[i].find(x => x.r.id === String(id)); return a ? [i, a.r.id, a.pts] : null; }).filter(Boolean); G.S.end = "full"; G.S.sent = true; keep(); board(); finish(true);
  }
  function blank(){ const b = el("div", "gr-b"); for (let i = 0; i < 16; i++) b.append(el("span", i < 4 || i % 4 === 0 ? "gr-c gr-c--sk skel" : "gr-x gr-x--sk skel")); AR.fill("gr-board", b); $("gr-board").setAttribute("aria-busy", "true"); AR.fill("gr-now", el("span", "gr-now__sk skel")); $("gr-side").replaceChildren(); }
  function oops(t, again){ AR.fill("gr-board", h("div", "none pan", STK.empty("oops"), el("h2", null, "No grid yet"), el("p", null, t), h("div", "actions", btn("Try again", "btn is-go", again)))); $("gr-now").replaceChildren(); $("gr-now").hidden = true; }

  function board(){
    const S = G.S, b = el("div", "gr-b"), corner = h("div", "gr-corner"); corner.id = "gr-left"; b.append(corner);
    const clue = i => { const c = G.clues[i], n = tile(c, "button", () => about(c)); n.append(el("span", "sr", ", " + (i < 3 ? "row " + (i + 1) : "column " + (i - 2)) + ". What counts?")); n.style.setProperty("--i", i < 3 ? i + 3 : i - 3); return n; };
    [3, 4, 5].forEach(i => b.append(clue(i)));
    for (let r = 0; r < 3; r++){ b.append(clue(r)); for (let c = 0; c < 3; c++){ const i = r * 3 + c, x = btn("", "gr-x", () => tap(i)); x.id = "gr-x" + i; x.dataset.i = i; x.style.setProperty("--i", r + c + 2); b.append(x); } }
    b.addEventListener("keydown", e => { const m = {ArrowLeft:[0, -1], ArrowRight:[0, 1], ArrowUp:[-1, 0], ArrowDown:[1, 0]}[e.key], x = e.target.closest(".gr-x"); if (!m || !x) return; e.preventDefault(); const i = Number(x.dataset.i), r = Math.max(0, Math.min(2, (i / 3 | 0) + m[0])), c = Math.max(0, Math.min(2, i % 3 + m[1])); $("gr-x" + (r * 3 + c)).focus(); });
    AR.fill("gr-board", b); $("gr-board").removeAttribute("aria-busy"); for (let i = 0; i < 9; i++) paint(i); count(); if (!S.t.length && !S.end) $("gr-x4").classList.add("is-first");
  }
  const count = () => { const n = left(), c = $("gr-left"), done = G.S.end; if (!c) return; c.className = "gr-corner" + (!done && n <= 3 ? " is-low" : ""); AR.fill(c, el("b", "n", done ? String(boxes()) : String(n)), el("span", null, done ? "of 9" : n === 1 ? "guess left" : "guesses left")); };
  /* one box: empty, a man in it, or (at the end) what was missed */
  function paint(i, how, word){
    const x = $("gr-x" + i), a = filled(i), r = a && G.by.get(a[1]), S = G.S, [p, q] = pair(i), miss = S.t.filter(t => t[0] === i && !t[2]).length; x.className = "gr-x"; x.replaceChildren(); x.removeAttribute("data-t");
    if (a){
      const t = tagOf(a[2]), rr = r || {name:"Your pick", last:"Your pick", first:"", num:"", t:""}; x.classList.add("is-on", "gr-x--" + t.k); x.dataset.t = rr.t; AR.dye(x, rr.t, G.g);
      x.append(h("span", "gr-x__pic", ART.jersey(rr.t, rr.num, G.g, "")), h("span", "gr-x__in", nameOf("gr-x__name", lastName(rr))), h("span", "gr-x__pts", el("b", "n", String(a[2])))); if (how){ x.classList.add("is-new"); if (!still()){ const w = el("span", "gr-x__word" + (word ? " is-run" : ""), word || t.name); w.setAttribute("aria-hidden", "true"); x.append(w); setTimeout(() => w.remove(), 1500); } }
      x.setAttribute("aria-label", p.name + " and " + q.name + ": " + rr.name + ", " + a[2] + " points, " + t.name + (S.end ? ". See everyone who fits" : ""));
    } else if (S.end){
      x.classList.add("is-miss"); const top = G.fit[i][G.fit[i].length - 1]; x.append(...(top ? [h("span", "gr-x__pic", ART.jersey(top.r.t, top.r.num, G.g, ""))] : []), h("span", "gr-x__q", el("b", "n", String(G.fit[i].length)), el("small", null, G.fit[i].length === 1 ? "fits here" : "fit here"))); x.removeAttribute("aria-label"); x.append(el("span", "sr", ": " + p.name + " and " + q.name.replace(/\.$/, "") + ". You left it empty. See them"));
    } else {
      x.append(ico("plus", "gr-x__plus")); if (miss) x.append(h("span", "gr-x__no", ...[...Array(Math.min(4, miss))].map(() => ico("x")))); x.setAttribute("aria-label", p.name + " and " + q.name + ": empty" + (miss ? ", " + AR.plural(miss, "miss", "misses") : "") + ". Pick a player");
    }
  }
  /* the nine guesses as nine small rings, and the points */
  function now(was){
    const S = G.S, dare = dared(), tag = dare ? [h("p", "gr-dare", AR.guy({name:dare.name}, "smug"), h("span", null, el("b", null, dare.name + " got " + dare.score + "."), " Beat it."))] : [], balls = h("span", "gr-balls", ...[...Array(GUESSES)].map((_, i) => { const t = S.t[i], n = el("i", t ? (t[2] ? "is-hit" : "is-miss") + (was !== undefined && i === S.t.length - 1 ? " is-new" : "") : ""); if (t) n.append(ico(t[2] ? "check" : "x")); return n; })); balls.setAttribute("aria-hidden", "true"); const pts = el("b", "n", String(total()));
    if (G.old) tag.push(h("div", "gr-old", h("span", null, el("b", null, short(G.day)), " grid, just for fun. No xp."), btn("Today's grid", "linkbtn", () => go(G.g, null))));
    $("gr-now").hidden = false; AR.fill("gr-now", ...tag, h("div", "gr-now__in", balls, h("span", "gr-now__p", pts, el("small", null, total() === 1 ? "point" : "points")))); if (was !== undefined) AR.roll(pts, was, total());
  }
  /* what is next to the board on a laptop and under it on a phone: what the colors pay, your guesses, and the small buttons */
  function side(){
    const S = G.S, log = S.t.map(([i, id, p], k) => { const r = G.by.get(id) || {name:"Player", last:"", first:"", t:"", num:""}, [a, b] = pair(i), li = h("li", "gr-log__r" + (p ? "" : " is-miss"), h("span", "gr-log__j", ART.jersey(r.t, r.num, G.g, "")), h("span", "gr-log__t", el("b", null, r.name), el("small", null, p ? a.name + " · " + b.name : why(r, i))), p ? pill(p) : h("span", "gr-log__x", ico("x"))); return li; }).reverse();
    const pay = h("ul", "gr-pay", ...TAGS.map(t => { const n = h("li", "gr-pay__" + t.k, el("b", "n", t.from + "+"), el("span", null, t.name)); n.style.setProperty("--t", t.c); return n; }));
    const box = h("div", "pan gr-panel", h("div", "gr-panel__h", el("h2", null, S.t.length ? "Your guesses" : "Go deep")), S.t.length ? null : el("p", "sub", "Everybody says the superstar. The less famous your guy is, the more points you get."), pay, S.t.length ? h("ol", "gr-log", ...log) : null);
    AR.fill("gr-side", box, S.end || !S.t.length ? null : btn("Give up", "linkbtn gr-quit", quit));
  }
  /* why he does not fit: "Klay Thompson was not a top 5 pick" */
  const why = (r, i) => { const m = pair(i).filter(c => !c.test(r)).map(c => c.no); return m.length ? m.join(" and ").replace(/^./, c => c.toUpperCase()) : "Does not fit"; };
  const about = c => { const k = h("div", "kart gr-kart" + (c.kind === "team" ? " is-team" : ""), picture(c)); k.dataset.kind = c.kind; if (c.kind === "team") AR.dye(k, c.t, c.g); const n = G.rows.filter(c.test).length; AR.sheet(c.name, k, h("p", "sub", "He " + c.yes + ". ", c.more || ""), h("p", "sub", el("b", null, String(n)), " of the " + G.rows.length + " players in today's pool fit."), btn("Got it", "btn btn--wide is-go", () => AR.shut())); };
  const tap = i => { if (busy || !G) return; if (G.S.end || filled(i)) return G.S.end ? answers(i) : mine(i); find(i); };
  const ahead = i => { for (let k = 1; k < 10; k++) if (!filled((i + k) % 9)) return (i + k) % 9; return -1; };      /* the next box that is still empty. The last one stays */
  /* Six faces for whoever has no name in his head: two of them fit, the others fit only one half. The same six for everybody. They are the names everybody knows, so they pay the least, and a name you type pays up to 100 */
  const six = i => {
    const [a, b] = pair(i), dice = AR.rng("grid six " + G.g + " " + G.day + " " + i), on = new Set(G.S.t.filter(t => t[2]).map(t => t[1])), fits = G.fit[i].map(x => x.r), yes = AR.shuffle(fits.slice(0, 5), dice).concat(fits.slice(5)).filter(r => !on.has(r.id)).slice(0, 2), mix = AR.shuffle([0, 1, 2, 3, 4, 5], dice), had = new Set(yes.map(lastName));
    const near = AR.shuffle(G.rows.slice().sort((x, y) => y.fame - x.fame || (x.id < y.id ? -1 : 1)).slice(0, 120).filter(r => a.test(r) !== b.test(r)), dice).filter(r => !on.has(r.id)), half = [near.filter(r => a.test(r)), near.filter(r => b.test(r))], no = []; for (let k = 0; no.length < 6 - yes.length && k < 60; k++){ const r = (half[k % 2].length ? half[k % 2] : half[1 - k % 2]).shift(); if (!r) break; if (!had.has(lastName(r))){ had.add(lastName(r)); no.push(r); } }
    if (!yes.length || no.length < 3) return null; const l = yes.concat(no); return {n:yes.length, l:mix.map(k => l[k]).filter(Boolean)};
  };
  /* a box you have filled, up close */
  const mine = i => { const a = filled(i), r = G.by.get(a[1]); if (!r) return; const k = h("div", "kart kc__art peek gr-peek", h("span", "pic", shirt(r, true))), [p, q] = pair(i); AR.dye(k, r.t, G.g); k.dataset.t = r.t; const link = el("a", "linkbtn", "Everything about " + r.name); link.href = "/player?id=" + encodeURIComponent(r.id) + "&league=" + G.g; pop("gr-mine", r.name, k, pill(a[2], true), h("ul", "gr-fits", ...[p, q].map(c => h("li", null, ico("check"), "He " + c.yes + "."))), link, btn("Back to the grid", "btn btn--wide is-go", () => AR.shut())); };

  const pop = (cls, title, ...kids) => { const D = AR.sheet(title, ...kids); D.classList.add(cls); D.addEventListener("close", () => D.classList.remove(cls), {once:true}); return D; };

  /* ---------- 6. looking for a player ---------- */
  const plain = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ø/g, "o").replace(/đ/g, "d").replace(/ł/g, "l").replace(/[.'’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const seek = (q, rows) => { const w = plain(q), W = w.split(" "), solid = w.replace(/ /g, ""); if (solid.length < 2) return []; return rows.map(r => { const n = r.q || (r.q = plain(r.name)), parts = n.split(" "), last = plain(r.last); const s = last.startsWith(w) || n.startsWith(w) ? 0 : W.every(x => parts.some(p => p.startsWith(x))) ? 1 : n.replace(/ /g, "").includes(solid) ? 2 : 9; return [s, r]; }).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || b[1].fame - a[1].fame).map(x => x[1]); };
  function find(i){
    const [a, b] = pair(i), S = G.S, my = turn, on = new Set(S.t.filter(t => t[2]).map(t => t[1])), tried = new Set(S.t.filter(t => t[0] === i && !t[2]).map(t => t[1])); let list = [], at = 0;
    const top = h("div", "kart gr-pair", tile(a), h("span", "gr-pair__and", ico("plus")), tile(b)), inp = el("input", "gr-find__i"), out = el("ul", "gr-find__l"), hint = el("p", "gr-find__h"), hand6 = six(i), faces = hand6 && h("div", "gr-six", ...hand6.l.map((r, k) => { const x = btn("", "gr-six__b" + (tried.has(r.id) ? " is-used" : ""), () => { if (!tried.has(r.id)) guess(i, r, x.querySelector(".art")); }); AR.dye(x, r.t, G.g); x.style.setProperty("--i", k); x.append(ART.jersey(r.t, r.num, G.g, ""), nameOf("", lastName(r)), tried.has(r.id) ? ico("x") : h("i", "gr-six__k", String(k + 1))); x.setAttribute("aria-label", r.name + ", " + ART.team(r.t, G.g).nick + (tried.has(r.id) ? ", tried here" : "")); x.disabled = tried.has(r.id); return x; })), idle = hand6 ? h("div", "gr-six__in", h("p", "gr-six__h", h("b", null, hand6.n > 1 ? "Two of these fit" : "One of these fits"), " or type a rarer name for more points."), faces) : h("span", "gr-find__0", STK.empty("search")), quick = matchMedia("(hover:hover) and (pointer:fine)").matches; inp.type = "text"; inp.inputMode = "search"; inp.id = "gr-q"; inp.placeholder = hand6 ? "Or type a rarer name" : "Type a name"; ["autocomplete", "autocorrect", "autocapitalize", "spellcheck"].forEach(k => inp.setAttribute(k, k === "spellcheck" ? "false" : "off")); inp.setAttribute("enterkeyhint", "go"); inp.setAttribute("role", "combobox"); inp.setAttribute("aria-expanded", "false"); inp.setAttribute("aria-controls", "gr-l"); inp.setAttribute("aria-label", "Player who fits " + a.name + " and " + b.name); out.id = "gr-l"; out.setAttribute("role", "listbox"); out.setAttribute("aria-label", "Players"); hint.setAttribute("role", "status");
    const again = S.t.filter(t => t[0] === i && !t[2]).map(t => G.by.get(t[1])).filter(Boolean), past = again.length ? h("p", "gr-again", ico("x"), h("span", null, el("b", null, again.map(lastName).join(", ")), " " + (again.length > 1 ? "did not fit. Try " + (again.length + 1) + ", one more guess." : why(again[0], i).replace(/^./, c => c.toLowerCase()) + ". Try again, it takes one more guess."))) : null;
    const mark = n => { at = Math.max(0, Math.min(list.length - 1, n)); [...out.children].forEach((c, k) => { c.setAttribute("aria-selected", String(k === at)); if (k === at){ inp.setAttribute("aria-activedescendant", c.id); c.scrollIntoView({block:"nearest"}); } }); };
    const pick = r => { if (my !== turn || on.has(r.id) || tried.has(r.id)) return; const j = [...out.children].find(c => c.dataset.id === r.id); guess(i, r, j && j.querySelector(".art")); };
    const show = () => {
      list = seek(inp.value, G.rows).slice(0, 12); const typed = plain(inp.value).replace(/ /g, "").length; out.replaceChildren(...list.map((r, k) => { const used = on.has(r.id) ? "On your board" : tried.has(r.id) ? "Tried here" : "", li = h("li", "gr-find__r" + (used ? " is-used" : ""), h("span", "gr-find__j", ART.jersey(r.t, r.num, G.g, "")), h("span", "gr-find__t", el("b", null, r.name), el("small", null, ART.team(r.t, G.g).nick + ", " + r.pos)), used ? el("span", "gr-find__u", used) : h("span", "gr-find__go", "Pick")); li.id = "gr-o" + k; li.dataset.id = r.id; li.setAttribute("role", "option"); li.setAttribute("aria-disabled", String(!!used)); li.addEventListener("click", () => pick(r)); return li; }));
      inp.setAttribute("aria-expanded", String(!!list.length)); if (past) past.hidden = typed > 0; hint.hidden = idle.hidden = !!list.length; hint.textContent = typed < 2 ? (hand6 ? "" : G.rows.length + " stars who play right now. ") + (left() === 1 ? "Last guess, make it count." : left() + " guesses left.") + ([a, b].filter(c => c.kind !== "team" && c.more).map(c => " " + c.name + ": " + c.more).join("")) : "Only today's " + G.rows.length + " stars count, and nobody goes by that name. No guess lost."; inp.removeAttribute("aria-activedescendant"); if (list.length) mark(Math.max(0, list.findIndex(r => !on.has(r.id) && !tried.has(r.id))));
    };
    inp.addEventListener("input", show); inp.addEventListener("keydown", e => { if (e.key === "ArrowDown" || e.key === "ArrowUp"){ e.preventDefault(); mark(at + (e.key === "ArrowDown" ? 1 : -1)); } else if (e.key === "Enter"){ e.preventDefault(); if (list[at]) pick(list[at]); } else if (hand6 && !inp.value && /^[1-6]$/.test(e.key)){ e.preventDefault(); const x = faces.children[e.key - 1]; if (x) x.click(); } });
    const D = AR.sheet("Who fits both?", top, h("div", "gr-find", h("label", "gr-find__b", ico("search"), inp), past, idle, hint, out)); D.classList.add("gr-pop"); D.classList.toggle("has-six", !!hand6); const mineToo = S.t.length;
    /* the keyboard of a phone lies over the page, so the pop out is only as high as what can still be seen */
    const vv = window.visualViewport, size = () => { D.style.setProperty("--vh", (vv ? vv.height : innerHeight) + "px"); D.style.setProperty("--vt", (vv ? vv.offsetTop : 0) + "px"); }; size(); if (vv){ vv.addEventListener("resize", size); vv.addEventListener("scroll", size); }
    D.addEventListener("close", () => { D.classList.remove("gr-pop", "has-six"); flow = S.t.length > mineToo; if (vv){ vv.removeEventListener("resize", size); vv.removeEventListener("scroll", size); } const x = $("gr-x" + i); if (x && !AR.open()) x.focus({preventScroll:true}); }, {once:true});
    show(); if (quick || !hand6) inp.focus({preventScroll:true});      /* a phone keeps its keyboard down: it would lie on the faces */
  }
  /* hits in a row until now */
  const streak = () => { let n = 0; for (let k = G.S.t.length - 1; k >= 0 && G.S.t[k][2]; k--) n++; return n; };
  /* the third one in a row or a column: the whole line lights up, one box after the other */
  const lines = i => { const r = i / 3 | 0, c = i % 3, full = [[0, 1, 2].map(k => r * 3 + k), [0, 1, 2].map(k => k * 3 + c)].filter(l => l.every(filled)); if (!full.length) return; setTimeout(() => AR.snd("pop", {pitch:1.3}), 260); full.forEach(l => l.forEach((k, j) => { const x = $("gr-x" + k); x.style.setProperty("--j", j); x.classList.remove("is-line"); void x.offsetWidth; x.classList.add("is-line", "was-no"); setTimeout(() => x.classList.remove("is-line"), 1300); })); };
  async function guess(i, r, from){
    if (busy || G.S.end) return; busy = true; const my = turn, S = G.S, was = total(), a = G.fit[i].find(x => x.r.id === r.id), x = $("gr-x" + i), pts = a ? a.pts : 0; S.t.push([i, r.id, pts]); if (left() <= 0) S.end = boxes() === 9 ? "full" : "out"; keep();
    if (a) AR.fly(from, x); AR.shut(); const over = S.end; S.end = null;      /* the board stays in play until the last man has landed */
    if (a){ if (!still() && from) await wait(400); if (my !== turn) return; const run = streak(); paint(i, true, run > 2 && pts < 90 ? run + " in a row" : ""); AR.snd(pts >= 90 ? "win" : "coin", {pitch:.86 + Math.min(run, 9) * .07}); lines(i); AR.buzz(pts >= 90 ? [20, 40, 20, 40, 60] : 22); say(r.name + " is right. " + pts + " points, " + tagOf(pts).name + "."); }
    else { AR.buzz([60, 40, 60]); AR.snd("stamp"); paint(i); x.classList.add("is-no", "was-no"); const c = h("span", "gr-x__cross", ico("x")); x.append(c); setTimeout(() => { x.classList.remove("is-no"); c.remove(); }, still() ? 700 : 900); const no = pair(i).filter(c => !c.test(r)), t = lastName(r) + " " + (no.length > 1 ? "does not fit either one" : no[0].no) + "."; AR.toast(t, true); say("Wrong. " + r.name.replace(/\.$/, "") + ". " + t); }
    count(); $("gr-left").classList.add("is-pop"); now(was); S.end = over; side(); if (!over){ busy = false; const to = ahead(i); if (to >= 0) setTimeout(() => { if (my === turn && G && !busy && !G.S.end && flow && !AR.open() && G.S.t.length === S.t.length) find(to); }, a ? 820 : 1700); return; } await wait(still() ? 500 : a ? 1100 : 1500); if (my !== turn) return; busy = false; await done(false);
  }

  /* ---------- 7. the end ---------- */
  /* the picture people post: the clues, the nine boxes in the color they were worth. Shirts and names only when asked for, so the first one gives nothing away */
  async function snap(names){
    const W = 1080, H = 1350, c = el("canvas"), x = c.getContext("2d"), pts = total(), n = boxes(), B = 226, P = 18, L = (W - B * 4 - P * 3) / 2, T = 268, my = G; c.width = W; c.height = H; await Promise.all(["700 100px ExileHead", "800 100px 'ExileHead'", "600 40px ExileText"].map(f => document.fonts.load(f)));
    const g = x.createRadialGradient(W / 2, -80, 60, W / 2, 260, 1500); g.addColorStop(0, "#2a5542"); g.addColorStop(.45, "#183a2c"); g.addColorStop(1, "#0b2017"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const soft = (X, Y, c) => { const q = x.createRadialGradient(X + B / 2, Y + B * .42, 10, X + B / 2, Y + B * .42, B * .62); q.addColorStop(0, c); q.addColorStop(1, "rgba(28,63,49,0)"); x.save(); x.beginPath(); if (x.roundRect) x.roundRect(X, Y, B, B, 30); else x.rect(X, Y, B, B); x.clip(); x.globalAlpha = .42; x.fillStyle = q; x.fillRect(X, Y, B, B); x.restore(); };
    const box = (X, Y, a, b, line) => { const q = x.createLinearGradient(0, Y, 0, Y + B); q.addColorStop(0, a); q.addColorStop(1, b); x.beginPath(); if (x.roundRect) x.roundRect(X, Y, B, B, 30); else x.rect(X, Y, B, B); x.fillStyle = q; x.fill(); x.lineWidth = line ? 4 : 2; x.strokeStyle = line || "rgba(251,246,235,0.2)"; x.stroke(); }, text = (t, X, Y, font, size, width, color) => { x.font = font.replace("$", size + "px"); for (let s = size; s > 18 && x.measureText(t).width > width; s -= 2) x.font = font.replace("$", s + "px"); x.fillStyle = color || "#fbf6eb"; x.fillText(t, X, Y); }, put = (im, X, Y, h1, w1) => { if (!im) return; const r = im.width / im.height || 1, hh = Math.min(h1, w1 / r); x.drawImage(im, X - hh * r / 2, Y - hh / 2, hh * r, hh); };
    /* all the drawings at once, and the clues only once for both pictures */
    const load1 = n => n ? STK.image(n, 300).catch(() => null) : null, clues = await (my.pics = my.pics || Promise.all(my.clues.map(k => load1(picture(k).querySelector("svg"))))), men = names ? await Promise.all([...Array(9)].map((_, i) => { const a = filled(i), r = a && my.by.get(a[1]); return r ? load1(ART.jersey(r.t, r.num, my.g, "")) : null; })) : [];
    x.textAlign = "left"; text(my.g.toUpperCase() + " grid", L, 128, "700 $ ExileHead", 104, 560); text(nice(my.day), L + 4, 190, "600 $ ExileText", 36, 560, "#d5cfc1"); x.textAlign = "right"; text(String(pts), W - L, 168, "800 $ 'ExileHead'", 176, 360); text(n + " of 9 boxes", W - L, 220, "600 $ ExileText", 34, 360, "#d5cfc1"); x.textAlign = "center";
    for (let i = 0; i < 6; i++){ const k = my.clues[i], X = i < 3 ? L : L + (i - 2) * (B + P), Y = i < 3 ? T + (i + 1) * (B + P) : T, t = k.kind === "team" ? ART.team(k.t, k.g) : null; box(X, Y, "#27523f", "#214637"); if (t) soft(X, Y, t.c1); put(clues[i], X + B / 2, Y + 88, 132, 176);
      if (k.big){ const w = k.big.replace(/[↑↓]/, ""); x.font = "700 " + (w.length > 3 ? 44 : 58) + "px ExileHead"; if (k.art === "card" || k.art === "cal") x.fillStyle = "#0b1d15"; else { const w2 = x.measureText(w).width + 26; x.beginPath(); if (x.roundRect) x.roundRect(X + B / 2 - w2 / 2, Y + 72, w2, 66, 14); else x.rect(X + B / 2 - w2 / 2, Y + 72, w2, 66); x.fillStyle = "#10261d"; x.fill(); x.fillStyle = "#fbf6eb"; } x.fillText(w, X + B / 2, Y + 122); }
      if (t) text(k.name, X + B / 2, Y + 202, "700 $ ExileHead", 42, B - 26); else { const W2 = k.name.split(" "), l = [""]; W2.forEach(w => { x.font = "700 24px ExileText"; if (l[l.length - 1] && x.measureText(l[l.length - 1] + " " + w).width > B - 22) l.push(w); else l[l.length - 1] += (l[l.length - 1] ? " " : "") + w; }); l.slice(0, 3).forEach((q, z) => text(q, X + B / 2, Y + (l.length > 2 ? 164 : l.length > 1 ? 176 : 192) + z * 27, "700 $ ExileText", 24, B - 18)); } }
    for (let i = 0; i < 9; i++){ const a = filled(i), X = L + (i % 3 + 1) * (B + P), Y = T + ((i / 3 | 0) + 1) * (B + P), r = a && my.by.get(a[1]); if (!a){ box(X, Y, "rgba(5,21,14,0.55)", "rgba(5,21,14,0.45)"); text("×", X + B / 2, Y + 138, "800 $ 'ExileHead'", 84, B, "rgba(224,149,138,0.75)"); continue; }
      const t = tagOf(a[2]); if (names && r){ const q = ART.team(r.t, my.g); box(X, Y, "#1c3f31", "#173629", a[2] >= 90 ? "#d8b779" : "rgba(139,219,177,0.6)"); soft(X, Y, q.c1); put(men[i], X + B / 2, Y + 82, 124, 180); text(lastName(r), X + B / 2, Y + 180, "700 $ ExileHead", 38, B - 26); text(String(a[2]), X + B / 2, Y + 212, "800 $ 'ExileHead'", 28, 80, t.c); }
      else { box(X, Y, "#1c3f31", "#173629", a[2] >= 90 ? "#d8b779" : "rgba(139,219,177,0.6)"); text(String(a[2]), X + B / 2, Y + 138, "800 $ 'ExileHead'", 96, B - 30); text(t.name, X + B / 2, Y + 186, "600 $ ExileText", 28, B - 30, t.c); } }
    x.textAlign = "left"; text("joinexile.com/grid", L, H - 40, "600 $ ExileText", 34, 560, "#d5cfc1"); x.textAlign = "right"; text("Exile.", W - L, H - 38, "700 $ ExileHead", 58, 300);
    return new Promise((ok, no) => c.toBlob(b => b ? ok(new File([b], "exile-grid.png", {type:"image/png"})) : no(new Error("no picture")), "image/png"));
  }
  /* drawn ahead of time, so the share sheet of the phone opens on the tap. A laptop without one gets the picture as a file, and the words on the clipboard */
  const post = (label, cls, icon, o, names, after) => { let file = null; const b = AR.btnIco(icon, label, cls, async () => { try { if (file && navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], text:o.text + "\n" + o.url}); return; } } catch (e) { if (e && e.name === "AbortError") return; } if (names && file){ const a = el("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); AR.toast("Picture saved."); return; } EX.share({text:o.text, url:o.url}); }); b.ready = Promise.resolve(after).then(() => window.STK && STK.image ? snap(names) : null).then(f => { file = f; }).catch(() => {}); return b; };
  const quit = () => { const b = btn("Give up", "btn btn--danger", () => { AR.shut(); G.S.end = "gave"; keep(); done(true); }); AR.sheet("Give up?", el("p", "sub", total() ? "You keep your " + total() + " points and see everyone you missed. You can't come back to this one." : "You go home with nothing, but you see everyone you missed. You can't come back to this one."), h("div", "gr-two", btn("Keep playing", "btn is-go", () => AR.shut()), b)); };
  const LINES = {9:["Gridlock", "All nine. Show off."], 8:["So close", "One box got away."], 7:["Strong", "Seven boxes. That is a real score."], 6:["Not bad", "Six of nine. Your friends will sweat."], 5:["Halfway", "Five boxes. You watched some games."], 4:["Rough one", "Four boxes. Film study tonight."], 3:["Rusty", "Three boxes. We have all been there."], 2:["Ouch", "Two boxes. Blame the refs."], 1:["Yikes", "One box. At least it's not zero."], 0:["Exiled", "Zero boxes. Pack your bags."]};
  const best = () => { const t = G.S.t.filter(x => x[2]).sort((a, b) => b[2] - a[2])[0]; return t && G.by.get(t[1]) ? {r:G.by.get(t[1]), pts:t[2]} : null; };
  async function done(gave){
    const S = G.S, n = boxes(), my = turn, top = S.t.filter(x => x[2]).sort((a, b) => b[2] - a[2]).slice(0, 3).map(x => G.by.get(x[1])).filter(Boolean); S.at = AR.now(); keep(); for (let i = 0; i < 9; i++) paint(i); count(); let r = null;
    const sent = G.old ? null : AR.arcade("score", {game:"grid", league:G.g, day:G.day, points:total(), detail:{boxes:n, board:[...Array(9)].map((_, i) => { const a = filled(i); return a ? a[1] : null; }), clues:S.k}}).then(x => { r = x; S.sent = true; S.xp = x.gained || 0; keep(); }).catch(() => {});
    if (!gave || n) await AR.boom({title:LINES[n][0], text:LINES[n][1], art:n === 9 ? [STK.trophy()] : n ? top.map(p => shirt(p, true)) : [STK.stamp("Exiled")], confetti:n >= 7 ? 90 : 0, ms:still() ? 1100 : 2100});
    if (sent) await Promise.race([sent, wait(4000)]); if (my !== turn) return; finish(false, r);
  }
  async function finish(quiet, r){
    const S = G.S, n = boxes(), pts = total(), my = turn, big = el("b", "gr-sum__n n", quiet ? String(pts) : "0"), b = best(); count(); $("gr-duo").classList.add("is-done"); $("main").classList.add("is-over");
    const dare = dared(), vs = dare ? h("p", "gr-vs" + (pts > dare.score ? " is-hit" : ""), AR.guy({name:dare.name}, pts > dare.score ? "sad" : "smug"), el("span", null, pts > dare.score ? "You beat " + dare.name + " by " + (pts - dare.score) + ". Rub it in." : pts === dare.score ? "Dead even with " + dare.name + ". Nobody sleeps tonight." : dare.name + " wins by " + (dare.score - pts) + ". Run it back tomorrow.")) : null;
    const sq = [0, 1, 2].map(y => [0, 1, 2].map(x => { const a = filled(y * 3 + x); return a ? tagOf(a[2]) : null; })), league = G.g.toUpperCase(), url = AR.dareUrl(pts, {league:G.g, day:G.day});
    const words = {url, text:"Exile grid, " + league + ", " + short(G.day) + "\n" + sq.map(l => l.map(t => t ? t.e : "⬛").join("")).join("\n") + "\n" + n + " of 9 for " + pts + " points. Beat that."}, share = post("Share my grid", "btn btn--wide btn--loud is-go", "send", words), show = n ? post("Post it with my picks", "btn btn--wide btn--ghost gr-picks", "users", words, true, share.ready) : null;
    const clock = el("b", "n"), next = G.old ? btn("Play today's grid", "btn btn--wide", () => go(G.g, null)) : h("p", "gr-next", ico("clock"), "New grid in ", AR.count(clock, AR.nextDay(), () => go(G.g, null)));
    $("gr-now").hidden = false; AR.fill("gr-now", h("div", "gr-sum pan", h("div", "gr-sum__t", el("h2", null, LINES[n][0]), h("p", "sub", LINES[n][1], b ? " " + lastName(b.r) + " was your best, " + b.pts + "." : "", G.old ? " " + short(G.day) + ", just for fun." : "")), h("div", "gr-sum__s", big, el("small", null, "of 900 points")), vs, G.old ? null : AR.dare({k:"grid", lg:G.g, n:pts, top:900}), share, show, next)); side(); hintRow();
    if (!quiet){ scrollTo({top:0, behavior:still() ? "auto" : "smooth"}); AR.roll(big, 0, pts); say(LINES[n][0] + ". " + n + " of 9 boxes, " + pts + " points."); const t = $("gr-now"); t.tabIndex = -1; t.focus({preventScroll:true}); }
    const kids = []; if (!G.old){
      if (!r){ try { if (!S.sent){ r = await AR.arcade("score", {game:"grid", league:G.g, day:G.day, points:pts, detail:{boxes:n, board:[...Array(9)].map((_, i) => { const a = filled(i); return a ? a[1] : null; }), clues:S.k}}); S.sent = true; S.xp = r.gained || 0; keep(); } else { const me = await AR.arcade("me"); r = {xp:me.xp, gained:S.xp || 0, level:me.level, flame:me.flame, badges:[]}; } } catch (_) {} }
      if (my !== turn) return; if (r && r.level) kids.push(AR.prize(r)); }
    const other = G.g === "nba" ? "nfl" : "nba", o = load(other, G.day); if (!G.old && !(o && o.end)){ const x = btn("", "gr-other", () => { AR.league(other); go(other, null); scrollTo({top:0}); }); x.append(STK.ball(other), h("span", null, el("b", null, "Now the " + other.toUpperCase() + " grid"), el("small", null, "Nine more boxes, nine more guesses.")), ico("next")); kids.push(x); }
    const was = $("gr-board").querySelector(".gr-end__in"); if (was) was.remove(); if (kids.length) $("gr-board").append(h("div", "gr-end__in", ...kids)); const more = $("gr-end"); more.replaceChildren(AR.next("grid")); more.hidden = false;
  }
  const hintRow = () => { const b = $("gr-board"); if (!b.querySelector(".gr-hint")) b.append(h("p", "gr-hint", ico("search"), "Tap any box to see everyone who fits.")); };
  /* everyone who fits a box: the deepest cut first */
  function answers(i){
    const [a, b] = pair(i), my = filled(i), all = G.fit[i].slice().reverse(), top = all[0], easy = all[all.length - 1], face = (x, t) => h("span", "gr-duel__m gr-duel--" + tagOf(x.pts).k, h("span", "gr-duel__j", shirt(x.r, true)), el("b", "gr-duel__n", lastName(x.r)), el("small", null, t), pill(x.pts));
    const list = h("ul", "gr-all", ...all.map(x => h("li", "gr-all__r" + (my && my[1] === x.r.id ? " is-me" : ""), h("span", "gr-find__j", ART.jersey(x.r.t, x.r.num, G.g, "")), h("span", "gr-find__t", el("b", null, x.r.name), el("small", null, (my && my[1] === x.r.id ? "Your pick. " : "") + ART.team(x.r.t, G.g).nick + ", " + x.r.pos)), pill(x.pts)))), k = h("div", "kart gr-duel", ...(top ? [face(top, "Deepest cut"), easy !== top ? face(easy, "Everybody knows") : null] : []).filter(Boolean));
    pop("gr-fit", a.name + " + " + b.name, k, h("p", "sub", el("b", null, AR.plural(all.length, "player")), all.length === 1 ? " fits. " : " fit. ", my ? "Yours was worth " + my[2] + "." : "You left this one empty."), list);
  }

  /* ---------- 8. old grids ---------- */
  function oldies(){
    const g = G ? G.g : AR.league(), today = dayNo(AR.day()), box = el("div", "gr-cal"); let shown = 0;
    const add = () => { const to = Math.min(today, shown + 24); for (; shown < to; shown++){ const d = dayOf(today - 1 - shown), s = load(g, d), got = s && s.t ? s.t : [], b = btn("", "gr-cal__d" + (s && s.end ? " is-done" : ""), () => { go(g, d); scrollTo({top:0}); }), m = h("span", "gr-mini", ...[...Array(9)].map((_, i) => { const t = got.find(x => x[0] === i && x[2]), n = el("i"); if (t) n.style.setProperty("--t", tagOf(t[2]).c); return n; })); b.append(...(got.length ? [m] : []), el("b", null, short(d)), el("small", null, s && s.end ? got.reduce((p, x) => p + x[2], 0) + " pts" : got.length ? "Go on" : "Play")); b.setAttribute("aria-label", nice(d) + (s && s.end ? ", played" : got.length ? ", started" : ", not played yet")); box.append(b); } more.hidden = shown >= today; };
    const more = btn("Show older ones", "btn btn--ghost btn--wide", add); add(); AR.sheet("Old grids", el("p", "sub", "Every " + g.toUpperCase() + " grid since " + nice(FIRST) + ". Just for fun, no xp."), today > 0 ? box : el("p", "sub", "Come back tomorrow for the first one."), more);
  }

  /* ---------- go ---------- */
  window.GRID = {snap, build, book, nine, worth, hand, dayOf, dayNo, seek, tile};      /* for the tests */
  AR.fill("gr-sticker", AR.sticker("grid"));
  let day = AR.day(); document.addEventListener("visibilitychange", () => { if (document.hidden || AR.day() === day) return; day = AR.day(); if (G && !G.old && (G.S.end || !G.S.t.length)) go(G.g, null); });
  go(AR.league(), EX.q.get("day"));
})();
