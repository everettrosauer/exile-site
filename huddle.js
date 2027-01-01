/* Huddle: 16 players, four hidden groups of four. A new one every day in both leagues, the same for everybody.
   First half: the maker. It throws the day's dice, picks four kinds of groups, fills them, and only keeps a set with exactly one solution:
   every player fits one of the four groups and no more, and the solver, which knows every group we could have made, finds one way to split the 16.
   Every rule has its day in a round of fourteen (its "turn"), so nobody sees the same group twice in two weeks and nothing has to be remembered.
   Second half: the board. Tiles lift when tapped, a solved group flies together into a banner, a mistake cracks a helmet. */
(function(){
  "use strict";
  const {h, btn, ico} = AR, el = EX.el, $ = EX.$;

  /* ================= the maker ================= */
  const SUF = /\s+(Jr\.?|Sr\.?|I{2,3}|IV|V)$/, bare = n => String(n || "").replace(SUF, ""), letters = n => bare(n).replace(/[^\p{L}]/gu, ""), flat = n => bare(n).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const hash = s => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return (a ^ (a >>> 13)) >>> 0; };
  const dayNo = d => Math.round(Date.parse(d + "T12:00:00Z") / 864e5);
  const TURNS = 4, NEW = "2026-12-28", ROUND = 14, FAR = [0, 7, 6, 8, 5, 9, 4, 10, 3, 11];      /* the boards before NEW stay as they were. FAR: a day without a rule takes one whose own day is far away */
  /* the gold group is the one people talk about: every day of the round has its own trick */
  const GOLD = {nfl:["animal", "initials", "president", "cats", "job", "first", "son", "given", "birds", "double", "mc", "four", "junior", "same"], nba:["ant", "first", "zoo", "initials", "color", "nos", "given", "animal", "president", "double", "four", "son", "same", "junior"]};
  const PRESIDENT = /^(Adams|Bush|Carter|Ford|Grant|Harrison|Hayes|Jackson|Jefferson|Johnson|Kennedy|Nixon|Pierce|Taylor|Tyler|Washington|Wilson)$/, GIVEN = /^(Allen|Cooper|Dalton|Dean|Douglas|George|Gordon|Grant|Harvey|Henry|Hunter|James|Joe|Jordan|Lawrence|Lloyd|Marshall|Martin|Mason|Oliver|Raymond|Spencer|Taylor|Thomas|Warren)$/, HALF = /^(Addison|Anderson|Bailey|Barrett|Bryant|Carter|Clark|Coleman|Davis|Elliott|Franklin|Garrett|Harrison|Holiday|Jackson|Jefferson|Jerome|Kirk|Lewis|London|Love|Miller|Mitchell|Murphy|Murray|Pierce|Porter|Reed|Reid|Tate|Tucker|Turner|Walker|Wallace|Watson|Wilson|Young)$/, BEAST = /ant|ape|bat|bee|cat|cow|dog|elk|emu|ewe|fox|hen|hog|owl|pig|ram|rat|yak|bear|bull|calf|crab|crow|deer|dove|duck|eel|frog|goat|hawk|lamb|lark|lion|mole|moth|mule|seal|swan|wasp|wolf|worm|wren/;
  const OLD = {nfl:["team:ATL", "stat:td", "oneclub:9", "pos:RB", "stat:sack", "draft:2017"], nba:["num:25", "tall:82", "oneclub:9", "team:DEN", "stat:tpm", "draft:2016"]};
  /* who wore it best */
  const WORE = {nfl:{4:"Brett Favre", 7:"John Elway", 9:"Drew Brees", 12:"Tom Brady", 18:"Peyton Manning", 22:"Emmitt Smith", 34:"Walter Payton", 80:"Jerry Rice", 84:"Randy Moss", 87:"Gronk"}, nba:{3:"Allen Iverson", 8:"young Kobe", 13:"Wilt Chamberlain", 21:"Tim Duncan", 23:"Michael Jordan", 24:"Kobe", 32:"Magic Johnson", 33:"Larry Bird", 34:"Shaq"}};
  const COLOR = /^(Brown|Green|White|Black|Gr[ae]y|Gold|Blue)$/, JOB = /^(Cook|Baker|Butler|Porter|Hunter|Miller|Mason|Smith|Fisher|Gardner|Barber|Farmer)$/, MAYBE = /^(Cooper|Carter|Parker|Walker|Harper|Sanders|Thatcher|Tucker|Tyler|Taylor|Turner|Wright|Ward|Marshall|Dean|King|Bishop|Pope|Archer|Singer|Potter|Judge|Page|Chandler|Sawyer|Webb|Weaver|Coleman|Shepard|Sheppard|Spencer|Stewart|Bowman|Forester|Foster|Knight|Chandler|Driver|Skinner|Fletcher|Granger|Reeves|Clark|Clarke)$/;
  /* Where else they went to college. The pool only has the last school, and a friend who knows that Hurts was at Alabama is right too. */
  const ALSO = {"Jalen Hurts":["Alabama"], "Joe Burrow":["Ohio State"], "Justin Fields":["Georgia"], "Baker Mayfield":["Texas Tech"], "Caleb Williams":["Oklahoma"], "Jayden Daniels":["Arizona State"], "Kyler Murray":["Texas A&M"], "Jameson Williams":["Ohio State"], "Russell Wilson":["NC State"], "Bo Nix":["Auburn"], "Michael Penix Jr.":["Indiana"], "Jahmyr Gibbs":["Georgia Tech"], "Cam Ward":["Washington State"], "Shedeur Sanders":["Jackson State"], "Travis Hunter":["Jackson State"], "Dillon Gabriel":["Oklahoma", "UCF"], "Will Levis":["Penn State"], "Kenneth Walker III":["Wake Forest"], "Zach Charbonnet":["Michigan"], "Jordan Addison":["Pittsburgh"], "Keon Coleman":["Michigan State"], "Spencer Rattler":["Oklahoma"], "Jaxson Dart":["USC"], "Tyler Shough":["Oregon", "Texas Tech"], "Quinn Ewers":["Ohio State"], "Quinshon Judkins":["Ole Miss"], "Trey Benson":["Oregon"], "Adonai Mitchell":["Georgia"], "Jermaine Burton":["Georgia"], "Jermaine Johnson":["Georgia"], "Gardner Minshew II":["East Carolina"], "Van Jefferson":["Ole Miss"], "Fernando Mendoza":["California"], "Carson Beck":["Georgia"], "KC Concepcion":["NC State"], "Zachariah Branch":["USC"], "Will Howard":["Kansas State"], "Riley Leonard":["Duke"], "Sam Hartman":["Wake Forest"], "Tank Dell":["Alabama A&M"], "Jaylen Wright":[],
    "Cameron Johnson":["Pittsburgh"], "Davion Mitchell":["Auburn"], "Duncan Robinson":["Williams"], "Brandin Podziemski":["Illinois"], "Walker Kessler":["North Carolina"], "Quentin Grimes":["Kansas"], "Trey Murphy III":["Rice"], "Kel'el Ware":["Oregon"], "Aday Mara":["UCLA"], "Danny Wolf":["Yale"], "Yaxel Lendeborg":["UAB"], "Vladislav Goldin":["Texas Tech", "Florida Atlantic"], "Hunter Dickinson":["Michigan"], "Johni Broome":["Morehead State"], "Walter Clayton Jr.":["Iona"], "Caleb Martin":["NC State"], "Cody Martin":["NC State"], "Max Strus":["Lewis"], "Dalton Knecht":["Northern Colorado"], "Andrew Nembhard":["Florida"]};
  const PRIZES = {"MVP":"Won MVP", "Finals MVP":"Won Finals MVP", "Super Bowl MVP":"Won Super Bowl MVP", "Offensive Player of the Year":"Offensive Player of the Year", "Defensive Player of the Year":"Defensive Player of the Year", "Rookie of the Year":"Rookie of the Year", "Offensive Rookie of the Year":"Offensive Rookie of the Year", "Defensive Rookie of the Year":"Defensive Rookie of the Year", "Most Improved Player":"Most Improved Player", "Sixth Man of the Year":"Sixth Man of the Year", "Comeback Player of the Year":"Comeback Player of the Year", "All-Star MVP":"Won All-Star MVP", "Heisman Trophy":"Won the Heisman", "College Player of the Year":"College Player of the Year", "NBA Cup MVP":"Won NBA Cup MVP"};
  /* Every group we could make. tier: 0 easy to 3 brutal. is: he is in it. near: too close to call, so he stays out of a set that has this group. */
  const catalog = (rows, g, fresh) => {
    const out = new Map(), add = (kind, id, tier, name, is, near, turn) => { const key = kind + ":" + id; if (!out.has(key)) out.set(key, {key, kind, tier, name, is, near:near || null, turn:turn === undefined ? hash(g + key) % TURNS : turn}); };
    const S = (k, r) => (r.s && r.s[k]) || 0, nick = t => ART.team(t, g).nick || t;
    rows.forEach(r => {
      add("team", r.t, 0, "Plays for the " + nick(r.t), x => x.t === r.t);
      add("num", r.num, 0, "Wears number " + r.num, x => x.num === r.num);
      if (r.college) add("college", r.college, 1, "Went to " + r.college, x => x.college === r.college, x => (ALSO[x.name] || []).includes(r.college));
      (r.won || []).forEach(w => { if (PRIZES[w]) add("prize", w, 1, PRIZES[w], x => (x.won || []).includes(w)); });
      if (r.draft && r.draft.round === 1) add("draft", r.draft.year, 2, "First round pick in " + r.draft.year, x => !!x.draft && x.draft.round === 1 && x.draft.year === r.draft.year);
      (r.clubs || []).forEach(t => { if (t !== r.t) add("ex", t, 2, "Used to play for the " + nick(t), x => x.t !== t && (x.clubs || []).includes(t)); });
      add("first", r.first, 3, "First name " + r.first, x => x.first === r.first);
    });
    if (g === "nba"){
      add("pos", "C", 0, "Centers", x => x.pos === "C", x => x.pos !== "C" && x.ht >= 82, 1);
      add("stat", "pts", 1, "Averages 25 points a game", x => S("pts", x) >= 25, x => S("pts", x) >= 23.5 && S("pts", x) < 25, 0);
      add("stat", "reb", 1, "Averages 10 rebounds a game", x => S("reb", x) >= 10, x => S("reb", x) >= 9 && S("reb", x) < 10, 1);
      add("stat", "ast", 1, "Averages 7 assists a game", x => S("ast", x) >= 7, x => S("ast", x) >= 6 && S("ast", x) < 7, 2);
      add("stat", "tpm", 1, "Hits 3 threes a game", x => S("tpm", x) >= 3, x => S("tpm", x) >= 2.6 && S("tpm", x) < 3, 3);
      add("tall", "82", 1, "Over 6 foot 10", x => x.ht > 82, x => x.ht === 82, 2);
      add("young", "21", 2, "21 or younger", x => x.age && x.age <= 21, x => x.age === 22, 1);
    } else {
      add("pos", "QB", 0, "Quarterbacks", x => x.pos === "QB", null, 0); add("pos", "TE", 0, "Tight ends", x => x.pos === "TE", null, 1); add("pos", "K", 0, "Kickers", x => x.pos === "K", null, 2); add("pos", "RB", 0, "Running backs", x => x.pos === "RB", null, 3);
      add("stat", "rush", 1, "1,000 rushing yards this season", x => S("rushYds", x) >= 1000, x => S("rushYds", x) >= 880 && S("rushYds", x) < 1000, 0);
      add("stat", "rec", 1, "1,000 receiving yards this season", x => S("recYds", x) >= 1000, x => S("recYds", x) >= 880 && S("recYds", x) < 1000, 1);
      add("stat", "td", 1, "25 touchdown passes this season", x => S("passTD", x) >= 25, x => S("passTD", x) >= 23 && S("passTD", x) < 25, 2);
      add("stat", "sack", 1, "10 sacks this season", x => S("sacks", x) >= 10, x => S("sacks", x) >= 8.5 && S("sacks", x) < 10, 3);
    }
    add("old", "35", 2, "Older than 35", x => x.age > 35, x => x.age === 35, 0);
    add("undrafted", "", 2, "Nobody drafted him", x => !x.draft, null, 1);
    add("oneclub", "9", 2, "Never changed teams in 9 years", x => (x.clubs || []).length === 1 && x.exp >= 9, x => (x.clubs || []).length === 1 && x.exp >= 7 && x.exp < 9, 2);
    add("journey", "5", 2, "Played for 5 teams or more", x => (x.clubs || []).length >= 5, x => (x.clubs || []).length === 4, 3);
    add("double", "", 3, "Both names start with the same letter", x => letters(x.first)[0] === letters(x.last)[0], null, 0);
    add("junior", "", 3, "Has a Jr. after his name", x => /\sJr\.?$/.test(x.last), x => SUF.test(x.last) && !/\sJr\.?$/.test(x.last), 1);
    add("son", "", 3, "Last name ends in son", x => /son$/i.test(bare(x.last)), null, 2);
    add("four", "", 3, "Last name has four letters", x => letters(x.last).length === 4, null, 3);
    add("mc", "", 3, "Last name starts with Mc", x => /^Mc/.test(x.last), x => /^Ma?c/.test(x.last) && !/^Mc/.test(x.last), 0);
    add("color", "", 3, "Last name is a color", x => COLOR.test(bare(x.last)), x => /brown|green|white|black|gr[ae]y|red|gold/i.test(x.last) && !COLOR.test(bare(x.last)), 1);
    add("job", "", 3, "Last name is a job", x => JOB.test(bare(x.last)), x => MAYBE.test(bare(x.last)), 2);
    if (fresh){
      const club = (k, name, list) => add(k, "", 3, name, x => list.includes(x.t)), low = x => flat(x.last).replace(/[^a-z]/g, "");
      if (g === "nfl"){ club("cats", "Plays for a big cat", ["DET", "CIN", "JAX", "CAR"]); club("birds", "Plays for a bird", ["ATL", "ARI", "BAL", "PHI", "SEA"]); } else { club("zoo", "Plays for an animal", ["CHI", "MIL", "TOR", "CHA", "MEM", "MIN", "ATL", "NO"]); club("nos", "His team has no S at the end", ["MIA", "ORL", "UTAH", "OKC"]); add("ant", "", 3, "An ant hides in his last name", x => /ant/.test(low(x)), x => BEAST.test(low(x)) && !/ant/.test(low(x))); }
      const ants = g === "nba" ? /ant/ : /$^/; add("animal", "", 3, "An animal hides in his last name", x => BEAST.test(low(x)) && !ants.test(low(x)), x => /hart|wolv|bird|finch|robin/.test(low(x)) || ants.test(low(x)));
      add("same", "", 3, "Last name starts like his team", x => letters(x.last)[0].toUpperCase() === nick(x.t)[0]);
      add("initials", "", 3, "Goes by two letters", x => /^([A-Z]\.?){2}$/.test(x.first));
      add("president", "", 3, "Shares a last name with a president", x => PRESIDENT.test(bare(x.last)));
      add("given", "", 3, "Last name is a first name too", x => GIVEN.test(bare(x.last)), x => HALF.test(bare(x.last)));
      out.forEach(r => { if (r.tier === 3){ r.deal = GOLD[g].includes(r.kind); } else r.turn = hash("w" + r.key) % ROUND; if (r.kind === "num" && WORE[g][r.key.slice(4)]) r.name += ", like " + WORE[g][r.key.slice(4)]; });
    }
    return [...out.values()].map(r => Object.assign(r, {men:rows.map((x, i) => r.is(x) ? i : -1).filter(i => i >= 0)})).filter(r => r.men.length >= 4);
  };
  /* Every way to split these 16 into four groups out of the catalog. Stops at the second one: we only ask "is there exactly one?" */
  const solve = (men, rules) => {
    const quads = Array.from({length:16}, () => []), seen = new Set();
    rules.forEach(r => { const at = []; men.forEach((m, i) => { if (r.is(m)) at.push(i); }); const n = at.length; if (n < 4) return;
      for (let a = 0; a < n - 3; a++) for (let b = a + 1; b < n - 2; b++) for (let c = b + 1; c < n - 1; c++) for (let d = c + 1; d < n; d++){ const q = 1 << at[a] | 1 << at[b] | 1 << at[c] | 1 << at[d]; if (!seen.has(q)){ seen.add(q); quads[at[a]].push(q); } } });
    const out = [], go = (used, got) => { if (out.length > 1) return; if (used === 65535){ out.push(got); return; } let i = 0; while (used >> i & 1) i++; for (const q of quads[i]) if (!(used & q)) go(used | q, got.concat(q)); }; go(0, []); return out;
  };
  const LOUD = {team:2, num:1, first:1, college:1.4, prize:1.4, ex:.5, draft:.4};      /* what fools people, and how much: two men of the same team in different groups */
  const make = (pool, g, day) => {
    const fresh = day >= NEW, dice = AR.rng("huddle " + g + " " + day), no = dayNo(day), rows = pool.slice().sort((a, b) => b.fame - a.fame || (a.id < b.id ? -1 : 1)).slice(0, g === "nba" ? (fresh ? 165 : 185) : fresh ? 215 : 240), all = catalog(rows, g, fresh);
    const rest = rows.map(r => (hash(r.id) + no) % 3 === 0), luck = rows.map(() => dice() * 5), tags = rows.map(() => []); all.forEach(r => { if (LOUD[r.kind]) r.men.forEach(i => tags[i].push(r)); });
    if (fresh && day < "2027-01-10") all.forEach(r => { if (OLD[g].includes(r.key)) r.turn = -1; });
    const mine = (tier, kinds) => all.filter(r => r.tier === tier && r.turn === no % TURNS && !kinds.has(r.kind)), one = list => list[Math.floor(dice() * list.length)];
    /* first a kind, then one of its groups: there are thirty teams and only one "older than 35", and both should come up */
    const draw = (tier, kinds) => { let list = mine(tier, kinds); if (!list.length) list = [2, 1, 3, 0].flatMap(t => mine(t, kinds)); if (!list.length) return null; const k = one([...new Set(list.map(r => r.kind))]); return one(list.filter(r => r.kind === k)); };
    const deal = (tier, kinds, wide) => {
      if (tier === 3){ const L = GOLD[g], list = all.filter(r => r.kind === L[(no + (FAR[Math.max(0, wide - 3)] || 0)) % L.length]); return list.length ? one(list) : null; }
      const near = new Set(FAR.slice(0, 1 + wide).map(d => (no + d) % ROUND)); let list = all.filter(r => r.tier < 3 && near.has(r.turn) && !kinds.has(r.kind)); const own = list.filter(r => r.tier === tier); if (own.length) list = own; if (!list.length) return null; const k = one([...new Set(list.map(r => r.kind))]); return one(list.filter(r => r.kind === k));
    };
    let best = null, tried = 0, good = 0;
    while (tried++ < (best ? (fresh ? 700 : 200) : fresh ? 3000 : 900) && good < (fresh ? 5 : 3)){      /* counted, never timed: a slow phone must end on the same board as everybody */
      const kinds = new Set(), four = []; const wide = Math.floor(tried / 300); for (let t = 0; t < 4; t++){ let r = fresh ? deal(t, kinds, wide) : draw(t, kinds); if (!r) break; kinds.add(r.kind); four.push(r); } if (four.length < 4) continue; if (fresh) four.sort((a, b) => a.tier - b.tier);
      const can = four.map((r, k) => { const all4 = r.men.filter(i => four.every((o, j) => j === k || (!o.is(rows[i]) && !(o.near && o.near(rows[i]))))), up = all4.filter(i => !rest[i]); return (up.length > 4 ? up : all4).slice(0, 14); }); if (can.some(c => c.length < 4)) continue;
      const own = new Set(four), names = i => flat(rows[i].last);
      const mark = set => { const n = new Map(), last = new Set(); let s = 0; for (const i of set){ s += (fresh ? Math.min(88, rows[i].fame) * .22 : Math.min(80, rows[i].fame) * .07) + luck[i]; const nm = names(i); if (last.has(nm)) s -= 200; last.add(nm); for (const r of tags[i]) if (!own.has(r)) n.set(r, (n.get(r) || 0) + 1); } let traps = 0; n.forEach((c, r) => { if (c > 3) s -= 100; else if (c > 1) traps += LOUD[r.kind] * (c - 1); }); return s + Math.min(traps, 12) * 1.1; };
      let set = can.map(c => { const out = [], from = c.slice(); while (out.length < 4){ const k = Math.min(from.length - 1, Math.floor(Math.pow(dice(), 1.5) * from.length)); out.push(from.splice(k, 1)[0]); } return out; }), score = mark(set.flat());
      for (let n = 0; n < 130; n++){ const k = Math.floor(dice() * 4), c = can[k]; if (c.length < 5) continue; const inn = c[Math.floor(Math.pow(dice(), 1.3) * c.length)]; if (set[k].includes(inn)) continue; const at = Math.floor(dice() * 4), next = set.map((q, j) => j === k ? q.map((x, z) => z === at ? inn : x) : q), s = mark(next.flat()); if (s > score){ set = next; score = s; } }
      if (score < 0 || (best && score <= best.score)) { good += score < 0 ? 0 : 1; continue; }
      const men = set.flat().map(i => rows[i]); if (solve(men, all).length !== 1) continue; good++; best = {score, four, men};
    }
    if (!best) return null;
    let order; for (let n = 0; n < 60; n++){ order = AR.shuffle([...Array(16).keys()], dice); if ([0, 4, 8, 12].every(a => { const c = [0, 0, 0, 0]; order.slice(a, a + 4).forEach(i => c[i >> 2]++); return Math.max(...c) < 3; })) break; }
    return {day, men:best.men.map(r => ({id:r.id, f:r.first, l:bare(r.last), t:r.t, n:r.num, fame:r.fame})), groups:best.four.map((r, k) => ({name:r.name, kind:r.kind, key:r.key, m:[k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 3]})), order};
  };
  AR.huddle = {make, solve, catalog};
  if (window.HUDDLE_TEST) return;
  /* ================= the board ================= */
  const KEYS = ["g", "b", "p", "y"], WORDS = ["Easy", "Medium", "Hard", "Brutal"], FACE = ["🟩", "🟦", "🟪", "🟨"], INKS = ["#7bd5a7", "#729886", "#83a996", "#f0c988"];
  const SHAPES = ['<circle cx="12" cy="12" r="8.500"/>', '<rect x="4" y="4" width="16" height="16" rx="3"/>', '<path d="M12 3.200 21.500 20h-19z"/>', '<path d="m12 2.500 2.900 6.100 6.700.9-4.900 4.600 1.200 6.700L12 17.500l-5.900 3.300 1.200-6.700L2.400 9.500l6.700-.9z"/>'];
  const shape = (k, cls) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "shp shp--" + KEYS[k] + (cls ? " " + cls : "")); s.setAttribute("aria-hidden", "true"); s.innerHTML = SHAPES[k]; return s; };
  const grid = $("hu-grid"), foot = $("hu-foot"), end = $("hu-end"), main = $("main"), LG = {nfl:"NFL", nba:"NBA"};
  let G = AR.league(), S = null, busy = false, turn = 0, today = null, OT = null, ahead = null;      /* OT: overtime is on, and the board of the day waits in "today" */
  const DARE = (d => d && d.score <= 100 ? d : null)(AR.dare()), DG = G, dared = () => G === DG ? DARE : null;      /* a dare is about the league it was made in */
  const keep = () => S.free || AR.store.set("huddle_" + G, S), wait = ms => new Promise(ok => setTimeout(ok, AR.CALM.matches ? Math.min(ms, 60) : ms));
  const left = () => S.order.filter(i => !S.found.includes(i >> 2)), says = p => p === 100 ? "Perfect huddle" : p >= 80 ? "Great huddle" : p >= 60 ? "Got there" : p >= 40 ? "That was close" : "";

  /* a long last name breaks at its hyphen or its space, so the letters stay big */
  const cut = n => { const at = n.length > 9 ? n.indexOf("-") : -1, sp = n.length > 9 ? n.indexOf(" ") : -1; return at > 2 ? [n.slice(0, at + 1), n.slice(at + 1)] : sp > 1 ? [n.slice(0, sp), n.slice(sp + 1)] : [n]; };
  const names = (cls, n) => { const l = cut(n); return h("span", cls + (l.length > 1 ? " is-two" : ""), ...l.map(t => AR.big(t.length > 11 ? "is-slim" : "", t))); };      /* thirteen letters in one piece (Antetokounmpo): never cut, a bit tighter and out to the edge */
  const tile = i => {
    const m = S.p.men[i], b = btn("", "ht", () => tap(i)); b.dataset.i = i; AR.dye(b, m.t, G); b.append(h("span", "ht__j", ART.jersey(m.t, m.n, G)), names("ht__n", m.l)); b.setAttribute("aria-label", m.l + ", " + ART.team(m.t, G).nick + ", number " + m.n); mark(b, i); return b;
  };
  const mark = (b, i) => { const on = S.sel.includes(i); b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); };
  const banner = (k, missed) => {
    const x = S.p.groups[k], b = h("div", "hb hb--" + KEYS[k] + (missed ? " is-missed" : "")); b.dataset.k = k; b.setAttribute("role", "group"); b.setAttribute("aria-label", (missed ? "Missed: " : "Solved: ") + x.name.replace(/\.$/, "") + ". " + AR.names(x.m.map(i => S.p.men[i].f + " " + S.p.men[i].l)));
    b.append(h("div", "hb__h", shape(k), el("strong", null, x.name), el("small", null, WORDS[k])), h("div", "hb__m", ...x.m.map(i => { const m = S.p.men[i], n = h("span", "hb__p", h("span", "hb__j", ART.jersey(m.t, m.n, G)), names("hb__n", m.l)); n.dataset.i = i; return n; }))); return b;
  };
  /* on a laptop a found group lands in its row at the left, and its four places on the table stay empty: nothing else moves. A phone has the banner instead */
  const hole = () => { const n = el("span", "hu__hole"); n.setAttribute("aria-hidden", "true"); return n; };
  const landed = k => { const x = S.p.groups[k], n = h("li", "hk__r is-got", shape(k), h("div", "hk__t", h("span", "hk__h", el("b", null, x.name), el("small", null, WORDS[k])), h("span", "hk__m" + (x.m.reduce((n, i) => n + Math.max(...cut(S.p.men[i].l).map(t => t.length)), 0) > 28 ? " is-long" : ""), ...x.m.map(i => { const m = S.p.men[i], p = h("span", "hk__p", h("span", "hb__j", ART.jersey(m.t, m.n, G)), h("span", "hk__n", ...cut(m.l).map(t => el("span", null, t)))); p.dataset.i = i; return p; })))); n.dataset.k = k; return n; };
  const life = out => { const pic = () => h("i", null, ART.mark("", G)), n = h("span", "hl" + (out ? " is-out" : ""), pic(), pic()); n.setAttribute("aria-hidden", "true"); return n; };

  const draw = () => {
    const lost = S.over === "lost", rest = [0, 1, 2, 3].filter(k => !S.found.includes(k)); grid.removeAttribute("aria-busy"); main.dataset.g = G; main.classList.toggle("is-over", !!S.over);
    grid.replaceChildren(...S.found.map(k => banner(k)), ...(S.over ? (lost ? rest.map(k => banner(k, true)) : []) : S.order.map(i => S.found.includes(i >> 2) ? hole() : tile(i))));
    foots(); legend();
  };
  const foots = () => {
    if (S.over){ foot.replaceChildren(); foot.hidden = true; return; } foot.hidden = false;
    if (teach()){ foot.replaceChildren(h("p", "hu__coach", ico("bolt"), el("span", null, "")), buttons()); repaint(); return; }
    const lives = h("div", "hu__lives", el("span", "hu__lab", "Mistakes left"), h("span", "hu__hl", ...[0, 1, 2, 3].map(k => life(k >= 4 - S.miss)))); lives.setAttribute("role", "img"); lives.setAttribute("aria-label", AR.plural(4 - S.miss, "mistake") + " left");
    foot.replaceChildren(lives, buttons()); repaint();
  };
  /* the first game teaches itself: one line where the helmets will be, and it follows the finger */
  const teach = () => !S.tries.length && !AR.store.get("huddle_how"), COACH = ["Tap 4 that belong together", "Same team? School? Kind of name?", "Two more like those", "One more", "Looks right? Hit Check"];
  const buttons = () => {
    const go = btn("Check", "btn btn--loud", submit); go.id = "hu-go"; const mix = AR.btnIco("swap", "Shuffle", "btn btn--ghost", shuffle), clear = btn("Clear", "btn btn--ghost", () => { S.sel = []; keep(); repaint(); }); clear.id = "hu-clear";
    return h("div", "hu__go", mix, clear, go);
  };
  /* two or more picked who share something anybody can see, the number or the shirt: the board says so, and it proves nothing. The first spark comes with the second tap */
  const same = () => { const l = S.sel.map(i => S.p.men[i]), n = l.length; if (n < 2) return ""; const who = n === 2 ? "Both" : n === 3 ? "All three" : "All four", end_ = n === 4 ? " Hit Check." : " Hm."; return l[0].n !== "" && l.every(m => String(m.n) === String(l[0].n)) ? who + " wear " + l[0].n + "." + end_ : l.every(m => m.t === l[0].t) ? who + ": " + ART.team(l[0].t, G).nick + "." + end_ : ""; };
  const repaint = () => { grid.querySelectorAll(".ht[data-i]").forEach(b => mark(b, Number(b.dataset.i))); const go = $("hu-go"), n = S.sel.length; if (!go) return; go.disabled = n !== 4; go.classList.toggle("is-go", n === 4); if (go.dataset.n !== String(n)){ go.dataset.n = n; const pips = h("span", "hu__pips", ...[0, 1, 2, 3].map(k => el("i", k < n ? "is-on" : ""))); pips.setAttribute("aria-hidden", "true"); go.replaceChildren(n === 4 ? "Check" : n ? (4 - n) + " more" : "Pick 4", ...(n < 4 ? [pips] : [])); } $("hu-clear").disabled = !n; const c = foot.querySelector(".hu__coach span"), t = same() || COACH[n]; if (c && c.textContent !== t) c.textContent = t; };
  const tap = i => { if (busy || S.over) return; const at = S.sel.indexOf(i); if (at >= 0) S.sel.splice(at, 1); else if (S.sel.length < 4) S.sel.push(i); else { shake([...grid.querySelectorAll(".ht.is-on")]); AR.buzz(20); return; } const spark = at < 0 && same(); AR.buzz(spark ? [8, 30, 14] : 8); AR.snd(spark ? "pop" : "tap", {pitch:.9 + S.sel.length * .12}); keep(); repaint(); if (spark && !AR.CALM.matches) grid.querySelectorAll(".ht.is-on .ht__j").forEach(b => b.animate([{transform:"none"}, {transform:"translateY(-9px) scale(1.2) rotate(-5deg)"}, {transform:"none"}], {duration:340, easing:"cubic-bezier(.3,1.5,.5,1)"})); };
  /* what the board says, right in the middle of it: "One away" */
  const POP = $("hu-pop"), pop = (t, cls) => { const n = POP; $("hu-foot").append(n); n.className = "hu__pop"; n.textContent = t;      /* it stands straight in the row under the board, never over a name */ void n.offsetWidth; n.className = "hu__pop is-up" + (cls ? " " + cls : ""); clearTimeout(pop.t); pop.t = setTimeout(() => { n.className = "hu__pop"; }, cls === "is-hit" ? 1150 : 1700); };
  const shake = list => { if (!AR.CALM.matches) list.forEach(n => n.animate([{transform:"translateX(0)"}, {transform:"translateX(-7px)"}, {transform:"translateX(6px)"}, {transform:"translateX(-4px)"}, {transform:"none"}], {duration:340})); };

  /* everything that moves house slides there from where it was: tiles in a shuffle, and the four of a solved group into their banner */
  const flow = change => {
    const spots = () => [...grid.querySelectorAll("[data-i]"), ...$("hu-key").querySelectorAll("[data-i]")].filter(n => n.getClientRects().length), was = new Map(); spots().forEach(n => was.set(n.dataset.i, (n.querySelector(".ht__j,.hb__j") || n).getBoundingClientRect())); change(); if (AR.CALM.matches) return;
    spots().forEach((n, k) => { const a = was.get(n.dataset.i), pic = n.querySelector(".ht__j,.hb__j"); if (!a || !pic) return; const z = pic.getBoundingClientRect(), dx = a.left + a.width / 2 - z.left - z.width / 2, dy = a.top + a.height / 2 - z.top - z.height / 2; if (Math.abs(dx) + Math.abs(dy) < 2) return;
      if (n.matches(".hb__p,.hk__p")) pic.animate([{transform:`translate(${dx}px,${dy}px) scale(${a.width / z.width})`, zIndex:5}, {transform:`translate(${dx * .4}px,${dy * .4 - 26}px) scale(1.25)`, offset:.55}, {transform:"none"}], {duration:560, delay:n.dataset.i % 4 * 45, easing:"cubic-bezier(.3,.7,.3,1)", fill:"backwards"});
      else n.animate([{transform:`translate(${dx}px,${dy}px)`}, {transform:"none"}], {duration:420, easing:"cubic-bezier(.3,1.2,.4,1)"}); });
    grid.querySelectorAll(".hb").forEach(b => { if (!b.dataset.seen && b.classList.contains("is-new")) b.animate([{opacity:0, transform:"scaleX(.86)"}, {opacity:1, transform:"none"}], {duration:360, easing:"cubic-bezier(.3,1.4,.5,1)"}); });
  };
  const shuffle = () => { if (busy || S.over) return; AR.buzz(10); flow(() => { const list = AR.shuffle(left()), gone = S.order.filter(i => S.found.includes(i >> 2)); S.order = list.concat(gone); keep(); left().forEach(i => grid.append(grid.querySelector('.ht[data-i="' + i + '"]'))); grid.append(...grid.querySelectorAll(".hu__hole")); }); };

  const submit = async () => {
    if (busy || S.over || S.sel.length !== 4) return; const set = S.sel.slice().sort((a, b) => a - b), on = S.order.filter(i => set.includes(i)).map(i => grid.querySelector('.ht[data-i="' + i + '"]')), key = set.join();
    if (S.tries.some(t => t.join() === key)){ shake(on); pop("You tried that one"); return; }
    busy = true; const mine = ++turn; S.tries.push(set); AR.store.set("huddle_how", 1); const n = [0, 0, 0, 0]; set.forEach(i => n[i >> 2]++); const most = Math.max(...n), k = n.indexOf(4);
    if (!AR.CALM.matches) on.forEach((b, i) => b.animate([{transform:"translateY(-6px)"}, {transform:"translateY(-20px)"}, {transform:"translateY(-6px)"}], {duration:300, delay:i * 90, easing:"ease-in-out"}));
    if (k >= 0){ S.found.push(k); S.sel = []; if (S.found.length === 4) close("won"); keep(); } else { S.miss++; if (S.miss >= 4) close("lost"); keep(); }
    await wait(620); if (mine !== turn) return;
    if (k >= 0){
      AR.buzz([14, 30, 14]); AR.snd("coin", {pitch:.9 + S.found.length * .1}); flow(() => { draw(); main.querySelectorAll('.hb[data-k="' + k + '"],.hk__r[data-k="' + k + '"]').forEach(b => b.classList.add("is-new")); }); if (!S.over) setTimeout(() => { if (mine === turn) pop(["Easy does it", "That's a group", "Nice find", "Wow. Brutal"][k], "is-hit"); }, 260);
      await wait(620); busy = false; if (S.over) finish(); else { const f = grid.querySelector(".ht"); if (f && document.activeElement === document.body) f.focus({preventScroll:true}); } return;
    }
    if (foot.querySelector(".hu__coach")){ S.miss--; foots(); S.miss++; } shake(on); AR.snd("stamp"); AR.buzz([40, 40, 40]); const h4 = foot.querySelectorAll(".hl")[4 - S.miss]; if (h4) h4.classList.add("is-out", "is-now"); const lv = foot.querySelector(".hu__lives"); if (lv) lv.setAttribute("aria-label", AR.plural(4 - S.miss, "mistake") + " left");
    if (!S.over) pop(most === 3 ? "One away" : n.filter(x => x === 2).length === 2 ? "Two and two" : "Not a group", "is-miss"); await wait(720); busy = false;
    if (S.over){ S.sel = []; keep(); flow(draw); await wait(900); finish(); }
  };
  const close = how => { S.over = how; S.pts = how === "won" ? 100 - 20 * S.miss : 10 * S.found.length; };

  /* ---------- overtime: board after board, and the four mistakes have to last. Same rules, nothing of it touches today's board ---------- */
  const shelf = lg => { const o = (AR.store.get("huddle_ot") || {})[lg] || {}, d = AR.day(); return o.day === d ? o : {day:d, best:o.best || 0, used:0}; }, shelve = (lg, o) => { const all = AR.store.get("huddle_ot") || {}; all[lg] = o; AR.store.set("huddle_ot", all); };
  /* made with the dice of a day nobody will ever play, while the last board is still being looked at, so nobody waits and no coming board is given away */
  const prep = () => { const lg = G, mine = turn, day = AR.day(), at = shelf(lg).used, far = k => new Date(Date.parse(day + "T12:00:00Z") + (3000 + at * 3 + k) * 864e5).toISOString().slice(0, 10); return ahead = {lg, day, at, p:(async () => { const d = await AR.api("pool", {league:lg}); await wait(60); if (mine !== turn) return null; for (let k = 0; k < 3; k++){ const p = make(d.rows || [], lg, far(k)); if (p) return p; } return null; })()}; };
  const overtime = async fresh => {
    if (busy) return; busy = true; const lg = G, mine = turn, o = shelf(lg), a = ahead && ahead.lg === lg && ahead.at === o.used && ahead.day === AR.day() ? ahead : prep(); let p = null; try { p = await a.p; } catch (_) {} if (mine !== turn) return; busy = false; ahead = null;
    if (!p){ AR.toast("No connection right now. Check it and try again."); return; }
    if (!S.free) today = S; if (fresh || !OT) OT = {n:0, got:0, miss:0}; o.used++; shelve(lg, o); S = {day:today.day, p, order:p.order, sel:[], found:[], tries:[], miss:OT.miss, over:null, pts:0, free:true};
    end.hidden = true; end.replaceChildren(); draw(); AR.snd("whistle"); scrollTo({top:0, behavior:"auto"}); pop(OT.n ? "Board " + (OT.n + 1) : "Overtime", "is-hit");
    if (!AR.CALM.matches) grid.querySelectorAll(".ht").forEach((n, i) => n.animate([{opacity:0, transform:"translateY(-26px) rotate(" + (i % 2 ? 5 : -5) + "deg)"}, {opacity:1, transform:"none"}], {duration:300, delay:i * 16, easing:"cubic-bezier(.3,1.4,.5,1)", fill:"backwards"}));
  };
  const leave = () => { if (busy) return; S = today; OT = null; end.replaceChildren(); draw(); finish(true); scrollTo({top:0, behavior:"auto"}); };
  const overEnd = () => {
    const won = S.over === "won", o = shelf(G), was = o.best, left = 4 - S.miss; if (won) OT.n++; OT.got += S.found.length; OT.miss = S.miss; const got = OT.got, best = got > was, short = was - got; if (best){ o.best = got; shelve(G, o); } prep();
    const line = won ? (left === 1 ? "One mistake left. No pressure." : AR.plural(left, "mistake") + " left, and they have to last.") : !got ? "Not one group. That was quick." : best ? (was ? "New best. The old one was " + was + "." : "Your first overtime is in the books.") : !short ? "Same as your best. One more." : short < 4 ? "So close. " + short + " short of your best." : "Your best is " + was + ".";
    const go = btn(won ? "Next board" : "Go again", "btn btn--loud btn--wide is-go", () => overtime(!won)); go.id = "hu-next";
    const share = won ? null : AR.shareBtn("Dare a friend", "btn btn--loud btn--wide", {text:"Huddle overtime, " + LG[G] + ". " + AR.plural(got, "group") + " before the fourth mistake. Your turn.", url:location.origin + "/huddle?league=" + G, poster:{over:"Huddle, overtime", big:String(got), title:got === 1 ? "One group" : got + " groups", sub:"Four mistakes for the whole overtime. Your turn.", tone:got > 3 ? "blue" : "red"}});
    AR.fill(end, h("div", "pan hu__res hu__res--ot" + (won || (best && got) ? " is-won" : " is-lost"), h("div", "hu__sum", h("div", "hu__face", won ? STK.flame(OT.n) : STK.guy(best && got ? "smug" : got > 4 ? "panic" : got ? "sad" : "dead", "huot" + got)), h("div", "hu__say", AR.loud(el("h2"), won ? "Board " + OT.n + " done" : got ? G === "nba" ? "Fouled out" : "Out of helmets" : "Exiled"), h("p", "hu__big", el("b", "n hu__pts", String(got)), el("span", null, got === 1 ? "group" : "groups")))), el("p", "sub hu__beat", line), h("div", "hu__pair" + (won ? " is-one" : ""), go, share), btn("Back to today's score", "linkbtn hu__back", leave)));
    const low = end.getBoundingClientRect().bottom - (innerHeight - 84); if (innerWidth < 1000 && low > 0) scrollBy({top:low, behavior:AR.CALM.matches ? "auto" : "smooth"}); if (best && got > 3 && !won) AR.confetti(110); go.focus({preventScroll:true});
  };

  /* ---------- the end ---------- */
  const rowsOf = s => s.tries.map(t => t.map(i => KEYS[i >> 2]).join(""));
  /* saved first, then shown: somebody who closes the page during the fireworks keeps the points */
  const send = async (s, g) => { try { const r = await AR.arcade("score", {game:"huddle", league:g, day:s.day, points:s.pts, detail:{groups:s.found.length, miss:s.miss, rows:rowsOf(s)}}); if (s.saved){ r.gained = 0; r.badges = []; } s.saved = true; AR.store.set("huddle_" + g, s); return r; } catch (_) { return null; } };
  const finish = async quiet => {
    if (S.free) return overEnd(); const won = S.over === "won", mine = turn, sent = send(S, G);
    if (!quiet) await AR.boom({title:won ? says(S.pts) : "Exiled", text:won ? S.pts + " points. " + (S.miss ? AR.plural(S.miss, "mistake") + "." : "Not one mistake.") : "Four mistakes. You found " + S.found.length + " of 4.", art:won ? S.p.groups[3].m.slice(0, 3).map(i => ART.jersey(S.p.men[i].t, S.p.men[i].n, G)) : [STK.guy("sad", "huddle")], confetti:won ? 140 : 0});
    const r = await sent; if (mine === turn) over(r, quiet);
  };
  const prize = r => { const n = AR.prize(r); if (!r.gained) n.querySelectorAll(".prize__x").forEach(x => x.remove()); return n; };      /* no "+0 xp" when he comes back to look */
  /* one line about how it went, the way a friend would say it */
  const quip = () => S.over === "won" ? ["All four groups. Not one mistake. Show off.", "All four, one mistake. Nobody has to know.", "All four, two mistakes. A win is a win.", "All four, with one " + (G === "nba" ? "ball" : "helmet") + " left."][S.miss] : ["Four mistakes, no group. Bold.", "One group. The other twelve want a word.", "Two groups. Almost respectable.", "Three of four. That last one hurts."][S.found.length] || "";
  const over = (r, quiet) => {
    const dare = dared(), won = S.over === "won", other = G === "nfl" ? "nba" : "nfl", date = AR.date(S.day + "T17:00:00Z"), beat = dare && (S.pts > dare.score ? "You beat " + dare.name + ", " + S.pts + " to " + dare.score + "." : S.pts === dare.score ? "A tie with " + dare.name + ", " + S.pts + " each." : dare.name + " wins, " + dare.score + " to " + S.pts + ".");
    const rows = S.tries.map(t => t.map(i => i >> 2)), pts = el("b", "n hu__pts", String(S.pts)), clock = el("b", "n");
    const text = "Huddle, " + LG[G] + ", " + date + ". " + AR.plural(S.pts, "point") + ". " + (won ? ["Not one mistake. Frame it.", "One mistake. It was the wind.", "Two mistakes. Both on purpose.", "One " + (G === "nba" ? "ball" : "helmet") + " left. My heart."][S.miss] : "Exiled. Send help.") + "\n" + rows.map(x => x.map(k => FACE[k]).join("")).join("\n"), share = AR.shareBtn("Dare a friend", "btn btn--loud btn--wide", {text, url:AR.dareUrl(S.pts, {league:G}), poster:{over:"Huddle, " + LG[G] + ", " + date, cells:rows.map(x => x.map(k => INKS[k])), title:won ? S.pts + " points" : "Exiled", sub:won ? says(S.pts) + ". Beat that." : "I found " + S.found.length + " of 4. Do better.", tone:won ? "blue" : "red"}});
    const squares = h("div", "hu__rows", ...rows.map(x => h("span", null, ...x.map(k => shape(k))))); squares.setAttribute("role", "img"); squares.setAttribute("aria-label", "Your tries: " + rows.map(x => x.map(k => WORDS[k]).join(" ")).join(". "));
    AR.fill(end, h("div", "pan hu__res" + (won ? " is-won" : " is-lost"), h("div", "hu__sum", h("div", "hu__face", STK.guy(S.pts === 100 ? "smug" : won ? (S.miss > 2 ? "panic" : "happy") : S.found.length ? "sad" : "dead", "huddle" + S.pts)), h("div", "hu__say", AR.loud(el("h2"), won ? says(S.pts) : "Exiled"), h("p", "hu__big", pts, el("span", null, "points")))), el("p", "sub hu__beat", beat || quip()), AR.dare({k:"huddle", lg:G, n:S.pts, top:100}), h("div", "hu__pair", btn("Overtime", "btn btn--loud btn--wide is-go", () => overtime(true)), share), el("p", "hu__ot", "Overtime: a new board every time. The fourth mistake ends it." + (shelf(G).best ? " Best " + AR.plural(shelf(G).best, "group") + "." : "")), squares),
      r ? prize(r) : null, h("div", "pan pan--flat hu__next", h("span", "hu__clock", ico("clock"), h("span", null, el("small", null, "Next huddle in"), AR.count(clock, AR.nextDay(), () => location.reload()))), btn("Play the " + LG[other] + " one", "btn btn--small", () => { AR.league(other); G = other; top(); bar(); start(); scrollTo({top:0, behavior:AR.CALM.matches ? "auto" : "smooth"}); })), AR.next("huddle"));
    if (!quiet){ AR.roll(pts, 0, S.pts); end.querySelector("h2").setAttribute("tabindex", "-1"); const y = end.getBoundingClientRect().top; if (innerWidth < 1000) scrollBy({top:y - 84, behavior:AR.CALM.matches ? "auto" : "smooth"}); }
  };

  /* ---------- the top, and getting going ---------- */
  const how = () => AR.how("How to huddle", [[STK.game("huddle"), "16 players. They make four groups of four, like \"Plays for the Eagles\" or \"Won MVP\"."], ["check", "Tap four that belong together, then Check. Every player fits one group only."], [h("span", "hu__hl", life(true), life(false)), "Four mistakes and you are exiled till tomorrow. Each one costs 20 points."], [h("span", "hu__key", ...[0, 1, 2, 3].map(k => shape(k))), "The circle is easy, then the square, then the triangle. The star is brutal."]], "Same 16 for everybody today.");
  /* four open rows, from easy to brutal (a laptop has the room): a found group lands in its own */
  const legend = () => { let n = $("hu-key"); if (!n){ n = h("div", "hu__legend"); n.id = "hu-key"; $("hu-bar").after(n); } n.replaceChildren(el("p", null, "Four groups, from easy to brutal."), h("ul", "hk", ...KEYS.map((_, k) => S && !S.over && S.found.includes(k) ? landed(k) : h("li", "hk__r", shape(k), el("b", null, WORDS[k]))))); };
  const bar = () => { const q = AR.howb(how); AR.fill("hu-bar", AR.leagues(G, k => { G = k; top(); start(); }), q); };
  const top = () => { const dare = dared(), n = AR.hero({game:"huddle", title:"Huddle", sub:"Find the four groups of four.", tags:[AR.tag([ico("cal"), "Today, " + AR.date(AR.day() + "T17:00:00Z")])]}); if (dare) n.querySelector(".sub").replaceWith(h("p", "tag2 tag2--gold is-dare", ico("bolt"), h("span", null, dare.name + " got ", el("b", null, String(dare.score)), ". Beat it."))); AR.fill("hu-top", n); };
  const start = async () => {
    const lg = G; turn++; busy = false; OT = ahead = null; end.hidden = true; end.replaceChildren(); foot.hidden = false; const day = AR.day(), had = AR.store.get("huddle_" + lg);
    if (had && had.day === day && had.p && had.p.men){ S = had; draw(); if (S.over) finish(true); return; }
    S = null; legend(); main.classList.remove("is-over"); main.dataset.g = lg; grid.setAttribute("aria-busy", "true"); grid.replaceChildren(...Array.from({length:16}, () => el("span", "ht skel"))); foot.replaceChildren(el("span", "skel hu__skfoot"));
    try {
      const d = await AR.api("pool", {league:lg}); if (lg !== G) return; const p = make(d.rows || [], lg, day); if (!p) throw new Error("No huddle right now. Try again in a minute.");
      S = {day, p, order:p.order, sel:[], found:[], tries:[], miss:0, over:null, pts:0};
      /* played on another phone: the squares come back from there */
      try { const me = await AR.arcade("me"), t = me.today && me.today.huddle && me.today.huddle[lg]; if (lg !== G) return; if (t && Array.isArray(t.rows)){ const used = {}; S.tries = t.rows.map(r => [...r].map(c => { const k = KEYS.indexOf(c); used[r + k] = (used[r + k] || 0) + 1; return k * 4 + (used[r + k] - 1) % 4; })); S.found = [...new Set(t.rows.filter(r => new Set(r).size === 1).map(r => KEYS.indexOf(r[0])))]; S.miss = t.rows.length - S.found.length; close(S.found.length === 4 ? "won" : "lost"); S.saved = true; } } catch (_) {}
      keep(); draw(); if (S.over) finish(true); else if (!AR.CALM.matches) grid.querySelectorAll(".ht").forEach((n, i) => n.animate([{opacity:0, transform:"translateY(-26px) rotate(" + (i % 2 ? 5 : -5) + "deg)"}, {opacity:1, transform:"none"}], {duration:380, delay:i * 26, easing:"cubic-bezier(.3,1.4,.5,1)", fill:"backwards"}));
    } catch (e) { if (lg !== G) return; grid.removeAttribute("aria-busy"); foot.hidden = true; grid.replaceChildren(h("div", "none hu__oops", STK.empty("oops"), AR.loud(el("h3"), "Fumble"), el("p", null, /server/i.test(e.message) ? "No connection right now. Check it and try again." : e.message), h("div", "actions", btn("Try again", "btn is-go", start)))); }
  };
  grid.addEventListener("keydown", e => { const d = {ArrowRight:1, ArrowLeft:-1, ArrowDown:4, ArrowUp:-4}[e.key], list = [...grid.querySelectorAll(".ht,.hu__hole")].filter(n => n.getClientRects().length); let at = list.indexOf(document.activeElement); if (!d || at < 0) return; e.preventDefault(); do at += d; while (list[at] && !list[at].dataset.i); if (list[at]) list[at].focus(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && S && S.day !== AR.day()) location.reload(); });
  top(); bar(); legend(); start();
})();
