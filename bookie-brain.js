/* The brain of You're the bookie (/bookie): the pool of lines, the link, the pot and who wins what. No page in here, so a test can run it with node.
     BB.EV                      the evenings: [{k, name, led, say, best}]. best: the lines a fresh board is made of
     BB.Q  BB.of(k)             the pool: {k, y (yes or no) or a number (n, step, min, max, u), t, c, e, g}. k never changes, old links point at it. "{o}" in t is a second friend. g: it is about a thing ("The pizza"), not about a friend
     BB.deal(ev, names, dice)   a fresh board. BB.swap(line, lines, ev, names, dice) another one for the same friend
     BB.view(line, names)       {who, t, u, n, yes, full, sides:[no or under, yes or over]}
   A book: {id, b, folk}
     b     the board, owned by whoever started it (names[0]): {t, ev, names, lines:[{i, k, w, o, n, own}], at, shut}. t: when it was changed last. at: closes by itself then. shut: closed by hand. Times are seconds since January 1, 2026
           i: the letter of a line, never used twice. A line that is gone gives the coins back by itself
     folk  {key: {n, t, b:{i:[side, coins]}, s:{i:[what, t]}, h}}: a person owns their bets and what they said. what: 0 under or no, 1 over or yes, 2 called off, 4 5 6 "No way" to one of these, 7 nothing after all
           h: [{t, b}] how the bets stood before. A phone without net does not know yet that the book was closed: what is changed there is too late, and then the bets before it count, in whatever order the phones hear of each other. t and b are always the ones that count (rank). BB.keep(person) before a bet is changed. Six at most, one in twenty seconds
     BB.pack(book)  BB.open(text)      always the same text for the same book
     BB.join(a, b)              two phones become one, on every phone the same way: the later board counts, for every person the later bets (bets after closing time never push out the ones before it), for every word the later word
     BB.state(book, line)       {r, by, no, fin, ask}: r what it is, by who said it first, no who says no way, ask: the starter has to decide
     BB.pot(book, line)         {sum:[under, over], folk:[[key, coins], ..] twice, all}
     BB.pays(book, line, side, key, more)   what this person gets with "more" coins on top, if that side is right now
     BB.count(book)             {table:[{key, n, coins, staked, hit, miss, won}], idle, kings, last, over, notes, penny}. All coins on a line are one pot, the winners split it by what they put in
     BB.house(book)             Nobody on the other side of a line? Then Penny sits there with as many coins as all the others: right is twice the coins, wrong is hers. X.penny on a line: what she took, below zero what she paid. Books from before HOUSE keep the old rule (everybody gets the coins back), so an evening that is over never changes its ending. BB.full(book, pot): the pot with her coins */
(root => {
  "use strict";
  const MAX = 12, MIN = 2, LINES = 12, LONG = 14, PURSE = 1000, CHIP = 50, GRACE = 20, ZERO = 1767225600, HOUSE = 31579200;      /* January 1, 2027, 7 am in New York, the morning this went live */
  /* Rules for a new one: you see it happen, you laugh when it is you, and everybody can agree how it ended. Nothing about bodies, love, money, health, belief or how much anybody drinks. Letters: n New Year, c couch, b Super Bowl, d draft night, r road, g games, w wedding, o office, f Friday, * always */
  const N = [      // number lines: k, evenings, what it is about, words, number, unit, step, "a thing"
    [1, "*", "late", "is late by", 22, "minutes", 5], [2, "*", "say", "says “trust me”", 4, "times", 1], [3, "*", "laugh", "laughs at their own joke", 5, "times", 1], [4, "*", "phone", "shows everybody a video", 3, "times", 1], [5, "nfgcb", "music", "changes the music", 5, "times", 1], [6, "*", "say", "says “five more minutes”", 3, "times", 1], [7, "*", "phone", "looks for their phone", 3, "times", 1],
    [8, "fr", "food", "needs", 6, "minutes to order", 1], [9, "nfcgwr", "story", "tells that one story about {o}", 2, "times", 1], [10, "n", "photo", "takes", 14, "selfies before midnight", 1], [11, "n", "clock", "asks how long until midnight", 5, "times", 1], [12, "n", "say", "says “new year, new me”", 2, "times", 1], [13, "n", "leave", "stays past midnight by", 47, "minutes", 5], [14, "n", "phone", "sends", 11, "texts at midnight", 1],
    [15, "n", "clock", "starts too early by", 3, "seconds", 1, "The countdown"], [16, "n", "boom", "set off", 9, "fireworks before midnight", 1, "The neighbors"], [17, "cb", "refs", "yells at the refs", 7, "times", 1], [18, "cb", "refs", "says “that's a flag”", 6, "times", 1], [19, "c", "phone", "checks the fantasy score", 19, "times", 1], [20, "cb", "food", "gets up for snacks", 5, "times", 1], [21, "cb", "say", "says “he's cooking”", 3, "times", 1],
    [22, "b", "dance", "dances at halftime for", 12, "seconds", 5], [23, "b", "say", "says “I'm only here for the food”", 2, "times", 1], [24, "bcg", "food", "are gone after", 31, "minutes", 5, "The wings"], [25, "cg", "remote", "gets lost", 1, "times", 1, "The remote"], [26, "d", "slow", "needs", 48, "seconds for one pick", 5], [27, "d", "say", "says “I was about to take that guy”", 3, "times", 1], [28, "d", "name", "changes the team name", 2, "times", 1],
    [29, "d", "trade", "sends", 3, "terrible trade offers", 1], [30, "dfn", "chat", "gets", 99, "messages tonight", 10, "The group chat"], [31, "d", "brag", "brings up last season", 4, "times", 1], [32, "r", "ask", "asks “are we there yet”", 6, "times", 1], [33, "r", "stop", "needs a stop after", 52, "minutes", 5], [34, "r", "music", "sings loud and wrong to", 4, "songs", 1], [35, "r", "gps", "argues with the GPS", 3, "times", 1],
    [36, "r", "music", "runs the music for", 35, "minutes", 5], [37, "r", "food", "last", 40, "minutes", 5, "The snacks"], [38, "r", "gps", "takes longer than the GPS says by", 25, "minutes", 5, "The trip"], [39, "g", "rules", "reads the rules out loud for", 4, "minutes", 1], [40, "g", "ask", "asks whose turn it is", 5, "times", 1], [41, "g", "again", "demands a rematch", 2, "times", 1], [42, "g", "brag", "celebrates for", 15, "seconds after a win", 5],
    [43, "g", "slow", "needs", 45, "seconds for one turn", 5], [44, "w", "dance", "hits the dance floor after", 12, "minutes", 1], [45, "w", "music", "asks for the same song", 3, "times", 1], [46, "w", "speech", "gives a toast of", 4, "minutes", 1], [47, "w", "photo", "goes to the photo booth", 3, "times", 1], [48, "w", "speech", "take", 24, "minutes", 5, "The speeches"], [49, "w", "dance", "lasts", 3, "minutes", 1, "The first dance"],
    [50, "o", "say", "says “circle back”", 3, "times", 1], [51, "o", "mute", "talks while on mute", 2, "times", 1], [52, "o", "ask", "says “quick question”", 4, "times", 1], [53, "o", "coffee", "gets a coffee", 4, "times", 1], [54, "o", "meet", "runs over by", 8, "minutes", 1, "The meeting"], [55, "o", "lunch", "is at lunch for", 51, "minutes", 5], [56, "fgc", "food", "takes longer than", 38, "minutes", 5, "The pizza"], [57, "nfwr", "photo", "takes", 6, "tries", 1, "The group photo"], [58, "*", "story", "says “back in the day”", 1, "times", 1],
    [140, "f", "class", "says “I have class tomorrow”", 2, "times", 1], [141, "fr", "fries", "steals", 6, "fries", 1], [142, "r", "snacks", "opens the snacks after", 9, "minutes", 1], [143, "fg", "where", "needs", 11, "messages to pick a place", 1]
  ].map(([k, e, c, t, n, u, step, g]) => ({k, e, c, t, n:n + .5, u, step, min:.5, max:n > 90 ? 999.5 : 240.5, g:g || ""}));
  const Y = [      // yes or no
    [60, "nw", "cry", "cries at the toast"], [61, "n", "sleep", "is asleep before midnight"], [62, "n", "clock", "starts the countdown at the wrong time"], [63, "n", "reso", "makes a resolution and breaks it tonight"], [64, "n", "fit", "ends the night covered in glitter"], [65, "nwfd", "speech", "gives a speech nobody asked for"], [66, "n", "hat", "loses the party hat before midnight"], [67, "n", "joke", "says “see you next year” and laughs alone"], [68, "n", "hug", "hugs a total stranger at midnight"],
    [69, "cb", "sleep", "is asleep before halftime"], [70, "cb", "food", "misses a touchdown for a snack"], [71, "cb", "play", "calls the next play out loud and is right"], [72, "c", "blame", "blames the jersey"], [73, "cb", "jinx", "says “he never misses” right before the miss"], [74, "c", "jinx", "leaves the room because “it brings luck”"], [75, "b", "cry", "cries at a commercial"], [76, "b", "music", "knows every word of the halftime show"], [77, "b", "ask", "asks who is playing"],
    [78, "bcfg", "spill", "spills something on the couch"], [79, "b", "brag", "calls the coin toss and brags all night"], [80, "d", "pick", "drafts a guy who retired"], [81, "d", "kick", "takes a kicker way too early"], [82, "d", "ask", "asks how the scoring works"], [83, "d", "blame", "blames the wifi for a bad pick"], [84, "d", "pick", "drafts by jersey color"], [85, "d", "phone", "calls “a guy who knows”"],
    [86, "r", "sleep", "is asleep before the first stop"], [87, "r", "gps", "misses the exit while talking"], [88, "r", "shop", "buys something weird at the gas station"], [89, "r", "lost", "forgot the charger"], [90, "r", "photo", "takes a picture of a cow"], [91, "r", "pack", "packed for three weeks"], [92, "g", "cheat", "gets caught cheating"], [93, "g", "flip", "flips the table"], [94, "g", "rules", "makes up a rule"], [95, "g", "calm", "says “it's just a game” and is not okay"], [96, "g", "again", "loses to {o} and wants a recount"],
    [97, "w", "cry", "cries before the vows are over"], [98, "w", "catch", "catches the bouquet"], [99, "w", "dance", "starts a conga line"], [100, "w", "shoes", "loses a shoe on the dance floor"], [101, "w", "dance", "does the worm"], [102, "w", "music", "plays a song from middle school", "The DJ"], [103, "o", "mail", "replies to everybody by accident"], [104, "o", "food", "microwaves fish"], [105, "o", "leave", "is gone at 5 on the dot"], [106, "o", "pet", "has a cat on the call"],
    [107, "o", "print", "jams at the worst moment", "The printer"], [108, "o", "say", "says “let's take this offline”"], [109, "*", "late", "texts “on my way” from the couch"], [110, "*", "story", "tells the same story twice"], [111, "nfgwd", "leave", "leaves without saying bye"], [112, "*", "phone", "looks for the phone while holding it"], [113, "*", "door", "pushes a door that says pull"], [114, "*", "rps", "beats {o} at rock paper scissors"], [115, "*", "fit", "shows up in the same outfit as {o}"],
    [116, "*", "laugh", "makes {o} laugh until no sound comes out"], [117, "*", "name", "calls somebody by the wrong name"], [118, "fgnc", "break", "breaks a glass"], [119, "f", "sleep", "picks the movie, then sleeps through it"], [120, "*", "chair", "says sorry to a chair"], [121, "*", "chat", "starts a new chat about this chat"], [122, "*", "win", "wins an argument with {o}"],
    [130, "r", "keys", "locks the keys in the car"], [131, "f", "fridge", "puts one last bite back in the fridge"], [132, "fg", "charge", "walks off with somebody's charger"], [133, "f", "late", "has an 8 am class and stays until the end"], [134, "f", "essay", "starts an essay after midnight"], [135, "fg", "plan", "cancels and shows up anyway"]
  ].map(([k, e, c, t, g]) => ({k, e, c, t, y:true, g:g || ""}));
  const Q = N.concat(Y), byK = new Map(Q.map(q => [q.k, q])), of = k => byK.get(k) || null;
  const EV = [["nye", "n", "New Year's Eve", "New Year's Eve", "The last book of the year", [1, 60, 10, 61, 15, 65, 12, 67, 13, 66, 9, 64, 116, 57]], ["couch", "c", "Game day", "Game day", "Couch, snacks, screaming", [17, 69, 20, 73, 18, 70, 25, 72, 1, 74, 78, 9]], ["bowl", "b", "Super Bowl party", "Super Bowl", "The big one", [22, 77, 24, 75, 17, 76, 23, 70, 1, 79, 78, 20]], ["draft", "d", "Fantasy night", "Fantasy night", "League business", [26, 80, 27, 81, 28, 82, 30, 83, 31, 84, 1, 65]], ["road", "r", "Road trip", "Road trip", "Shotgun gets no discount", [32, 86, 33, 87, 37, 88, 34, 90, 38, 91, 9, 89]],
    ["games", "g", "Game night", "Game night", "Friendships at risk", [39, 92, 40, 93, 41, 95, 43, 94, 56, 96, 42, 78]], ["wed", "w", "Wedding", "The wedding", "Table nine has a book", [46, 97, 44, 99, 48, 102, 45, 98, 47, 100, 57, 101]], ["work", "o", "The office", "The office", "Do not tell the boss", [50, 103, 54, 104, 51, 106, 52, 107, 53, 105, 55, 108]], ["any", "f", "Any Friday", "Any Friday", "Just us, just because", [1, 109, 56, 110, 30, 119, 8, 118, 4, 111, 57, 114]]].map(([k, e, name, led, say, best]) => ({k, e, name, led, say, best}));      // led: the name on the board on the wall, 14 letters at most
  const evOf = k => EV.find(e => e.k === k) || EV[EV.length - 1];

  /* ---------- small tools ---------- */
  const key = n => String(n || "").toLowerCase().trim(), cut = (s, n) => [...s].slice(0, n).join("").trim();
  const clean = n => { const c = cut(String(n || "").normalize("NFC").replace(/[\u2018\u2019]/g, "'").replace(/[^\p{L}\p{M}\p{N} .']/gu, "").replace(/\s+/g, " ").trim(), LONG); return /[\p{L}\p{N}]/u.test(c) ? c : ""; };
  const words = (s, n) => cut(String(s || "").normalize("NFC").replace(/\s*[\u2013\u2014]\s*|\s+-+\s+/g, ", ").replace(/["\u201C\u201D]/g, "'").replace(/[^\p{L}\p{M}\p{N} .,'!?&%$#+\/()-]/gu, "").replace(/\s+/g, " ").trim(), n);      /* what somebody writes himself. None of the letters the link is made of stay in it, see pack */
  const names = l => { const had = new Set(), out = []; (Array.isArray(l) ? l : []).forEach(n => { const c = clean(n); if (!c || had.has(key(c)) || out.length >= MAX) return; had.add(key(c)); out.push(c); }); return out; };
  const hash = s => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.codePointAt(0), 16777619); a ^= a >>> 13; a = Math.imul(a, 1540483477); return (a ^ a >>> 15) >>> 0; };
  const mix = (l, r) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const newId = () => Math.floor(Math.random() * 1679616).toString(36).padStart(4, "0"), sec = ms => Math.max(1, Math.floor(ms / 1000) - ZERO), ms = s => (s + ZERO) * 1000;
  const half = (n, q) => { const lo = q && q.min || .5, hi = q && q.max || 999.5; return Math.min(hi, Math.max(lo, Math.floor(Number(n) || 0) + .5)); };

  /* ---------- the board ---------- */
  const letter = lines => { let m = 0; lines.forEach(l => { m = Math.max(m, parseInt(l.i, 36) || 0); }); return (m + 1).toString(36); };
  const make = (q, i, w, o) => ({i, k:q.k, w:q.g ? -1 : w, o:/\{o\}/.test(q.t) ? o : -1, n:q.y ? null : q.n, own:null});
  const other = (w, n, r) => { if (n < 2) return -1; const x = Math.floor(r() * (n - 1)); return x >= w ? x + 1 : x; };
  function deal(ev, who, dice){
    const r = dice || Math.random, E = evOf(ev), want = Math.min(LINES, Math.max(8, who.length)), n = who.length, got = [], kinds = new Set(); let nums = 0, things = 0, twos = 0;
    const fits = (q, loose) => !got.includes(q) && (loose || !kinds.has(q.c)) && (q.y ? got.length - nums < Math.ceil(want / 2) : nums < Math.ceil(want / 2)) && !(q.g && things > 1) && !(/\{o\}/.test(q.t) && twos > 1), take = q => { got.push(q); kinds.add(q.c); if (!q.y) nums++; if (q.g) things++; if (/\{o\}/.test(q.t)) twos++; };
    const best = E.best.map(of), rest = mix(Q.filter(q => (q.e === "*" || q.e.includes(E.e)) && !best.includes(q)), r); best.slice(0, 2).forEach(q => { if (fits(q)) take(q); }); mix(best.slice(2), r).concat(rest).forEach(q => { if (got.length < want && fits(q)) take(q); }); best.concat(rest, Q).forEach(q => { if (got.length < want && fits(q, true)) take(q); });
    /* a number, then a yes or no, and so on. The two best ones stay on top */
    const A = got.filter(q => !q.y), B = got.filter(q => q.y), out = []; while (A.length || B.length){ if (A.length) out.push(A.shift()); if (B.length) out.push(B.shift()); }
    let bag = []; const next = () => { if (!bag.length) bag = mix(who.map((_, i) => i), r); return bag.pop(); };
    return out.map((q, i) => { const w = q.g ? -1 : next(); return make(q, (i + 1).toString(36), w, other(w, n, r)); });
  }
  function swap(line, lines, ev, who, dice, seen){
    const r = dice || Math.random, E = evOf(ev), has = new Set(lines.map(l => l.k).concat(seen || [])), all = Q.filter(q => (q.e === "*" || q.e.includes(E.e)) && !has.has(q.k)), kinds = new Set(lines.filter(l => l !== line).map(l => (of(l.k) || {}).c)), good = all.filter(q => !kinds.has(q.c)), from = good.length > 2 ? good : all.length ? all : Q.filter(q => !lines.some(l => l.k === q.k)), q = from[Math.floor(r() * from.length)], w = line.w >= 0 ? line.w : Math.floor(r() * who.length);
    return make(q, letter(lines), w, other(w, who.length, r));
  }
  /* the next book of the same people: a fresh board without the lines of the last one */
  function next(b, who, dice){ const had = b.lines.map(l => l.k).filter(Boolean), L = deal(b.ev, who, dice); L.forEach((l, i) => { if (had.includes(l.k)) L[i] = Object.assign(swap(l, L, b.ev, who, dice, had), {i:l.i}); }); return L; }
  function view(l, who){
    const q = l.own ? null : of(l.k), n = l.w >= 0 ? who[l.w] || "Somebody" : l.own ? "Everybody" : q.g, t = l.own ? l.own.t : q.t.replace("{o}", who[l.o] || "somebody"), u = l.own ? l.own.u : q.u || "", yes = l.n === null;
    return {who:n, t, u, n:l.n, yes, thing:l.w < 0, sides:yes ? ["No", "Yes"] : ["Under", "Over"], full:n + " " + t + (yes ? "" : " " + l.n + (u ? " " + u : "")), q};
  }

  /* ---------- the link: short words between ; , | : ~ and none of these can be in a name ---------- */
  const AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", AT = new Map([...AB].map((c, i) => [c, i])), enc = new TextEncoder(), dec = new TextDecoder("utf-8", {fatal:true});
  const to64 = s => { const b = enc.encode(s); let o = ""; for (let i = 0; i < b.length; i += 3){ const v = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0); o += AB[v >> 18] + AB[v >> 12 & 63] + (i + 1 < b.length ? AB[v >> 6 & 63] : "") + (i + 2 < b.length ? AB[v & 63] : ""); } return o; };
  const from64 = s => { const b = []; for (let i = 0; i < s.length; i += 4){ const c = [0, 1, 2, 3].map(j => AT.get(s[i + j])); if (c[1] === undefined) return null; const v = c[0] << 18 | c[1] << 12 | (c[2] || 0) << 6 | (c[3] || 0); b.push(v >> 16 & 255); if (c[2] !== undefined) b.push(v >> 8 & 255); if (c[3] !== undefined) b.push(v & 255); } try { return dec.decode(new Uint8Array(b)); } catch (_) { return null; } };
  const t36 = t => (t || 0).toString(36), p36 = s => { const v = /^[0-9a-z]{1,8}$/.test(s || "") ? parseInt(s, 36) : 0; return Number.isSafeInteger(v) ? v : 0; }, seat = x => x < 0 ? "_" : x.toString(36);
  const lineText = l => [l.i, t36(l.k), seat(l.w), seat(l.o), l.n === null ? "" : t36(Math.floor(l.n)), l.own ? l.own.u.replace(/,/g, "`") : "", l.own ? l.own.t.replace(/,/g, "`") : ""].join(":");
  const boardText = b => [t36(b.t), b.ev, t36(b.at), t36(b.shut), b.names.join(","), b.lines.map(lineText).join("|")].join(";");
  const betText = (p, b) => b.lines.filter(l => p.b[l.i]).map(l => l.i + p.b[l.i][0] + t36(p.b[l.i][1] / CHIP)).join(","), sayText = (p, b) => b.lines.filter(l => p.s[l.i]).map(l => l.i + "*" + p.s[l.i][0] + t36(p.s[l.i][1])).join(",");
  const folkText = (p, b) => [p.n, t36(p.t), betText(p, b), sayText(p, b)].join(":"), keys = o => Object.keys(o).sort();
  const pack = f => ["1" + f.id, boardText(f.b), keys(f.folk).map(k => folkText(f.folk[k], f.b)).concat(keys(f.folk).flatMap(k => (f.folk[k].h || []).map(r => [f.folk[k].n, t36(r.t), betText(r, f.b), "", "h"].join(":")))).join("~")].join("\n");      /* the older bets come last and have a fifth part: a page from before does not know them and goes over them */
  const lean = t => String(t || "").split("\n").map((x, i) => i < 2 ? x : x.split("~").filter(y => y.split(":").length < 5).join("~")).join("\n");      /* the same book without them */
  function readLine(s, n){
    const p = s.split(":"); if (p.length !== 7 || !/^[0-9a-z]{1,3}$/.test(p[0])) return null; const w = p[2] === "_" ? -1 : p36(p[2]), o = p[3] === "_" ? -1 : p36(p[3]), num = p[4] === "" ? null : p36(p[4]) + .5, k = p36(p[1]); if (w >= n || o >= n || (num !== null && num > 999.5)) return null;
    if (!k){ const t = words(p[6].replace(/`/g, ","), 60), u = words(p[5].replace(/`/g, ","), 16); return t ? {i:p[0], k:0, w, o:-1, n:num, own:{t, u:num === null ? "" : u}} : null; }
    const q = of(k); if (!q || !!q.y !== (num === null) || !!q.g !== (w < 0) || /\{o\}/.test(q.t) !== (o >= 0)) return null; return {i:p[0], k, w, o, n:num, own:null};
  }
  function open(s){
    if (typeof s !== "string" || s.length > 12000) return null; const P = s.split("\n"); if (P.length !== 3 || !/^1[0-9a-z]{4}$/.test(P[0])) return null; const B = P[1].split(";"); if (B.length !== 6) return null;
    const raw = B[4].split(","), who = names(raw); if (who.length < MIN || who.length !== raw.length || who.some((x, i) => x !== raw[i])) return null; const lines = [], had = new Set(); for (const x of B[5] ? B[5].split("|") : []){ const l = readLine(x, who.length); if (l && !had.has(l.i) && lines.length < LINES){ had.add(l.i); lines.push(l); } } if (!lines.length) return null;
    const f = {id:P[0].slice(1), b:{t:p36(B[0]), ev:evOf(B[1]).k, names:who, lines, at:p36(B[2]), shut:p36(B[3])}, folk:{}};
    for (const x of P[2] ? P[2].split("~") : []){
      const p = x.split(":"), n = clean(p[0]), old = p.length === 5 && p[4] === "h" && f.folk[key(n)]; if (!old && (p.length !== 4 || !n || f.folk[key(n)] || Object.keys(f.folk).length >= 24)) continue; const q = {n, t:p36(p[1]), b:{}, s:{}, h:[]};
      p[2].split(",").forEach(y => { const m = /^([0-9a-z]{1,3})([01])([0-9a-k])$/.exec(y); if (m && had.has(m[1])) q.b[m[1]] = [Number(m[2]), p36(m[3]) * CHIP]; }); if (old){ if (old.h.length < 2 * OLD) old.h.push({t:q.t, b:q.b}); continue; } p[3].split(",").forEach(y => { const m = /^([0-9a-z]{1,3})\*([0124567])([0-9a-z]{1,8})$/.exec(y); if (m && had.has(m[1])) q.s[m[1]] = [Number(m[2]), p36(m[3])]; }); f.folk[key(n)] = q;
    }
    return tidy(f);
  }
  /* Bets on lines that are gone, more coins than anybody has: out, the same way on every phone */
  function tidy(f){
    const bets = o => { let left = PURSE; const b = {}; f.b.lines.forEach(l => { const x = o[l.i]; if (x && x[1] > 0 && x[1] <= left){ b[l.i] = x; left -= x[1]; } }); return b; };
    keys(f.folk).forEach(k => { const p = f.folk[k], s = {}; f.b.lines.forEach(l => { if (p.s[l.i]) s[l.i] = p.s[l.i]; }); const R = rank(f.b, [{t:p.t, b:p.b}].concat(p.h || []).map(r => ({t:r.t, b:bets(r.b)}))); f.folk[k] = {n:p.n, t:R[0].t, b:R[0].b, s, h:R.slice(1)}; }); return f.b.lines.length ? f : null;
  }
  /* all the bets somebody ever had down, the ones that count first: the last ones from before the book was closed. One in twenty seconds (that much a clock may be wrong) and the newest seven, so it is the same for two phones in any order */
  const OLD = 6, newer = (x, y) => y.t - x.t || (folkBets(x) < folkBets(y) ? 1 : -1);
  function rank(board, R){ const M = new Map(); R.slice().sort(newer).forEach(r => { const c = Math.floor(r.t / GRACE); if (!M.has(c)) M.set(c, r); }); const L = [...M.values()].slice(0, OLD + 1), i = L.findIndex(r => !late(board, r.t)); return i > 0 ? [L[i]].concat(L.slice(0, i), L.slice(i + 1)) : L; }
  const keep = p => { if (p && (Object.keys(p.b).length || (p.h || []).length)) p.h = [{t:p.t, b:JSON.parse(JSON.stringify(p.b))}].concat(p.h || []); };
  const check = s => (hash("bookie " + s) % 1679616).toString(36).padStart(4, "0"), link = f => { const t = pack(f), b = to64(f.b.shut ? lean(t) : t); return "1" + b + check(b); };
  const unlink = s => { s = String(s || "").replace(/^#/, "").replace(/[^A-Za-z0-9_-].*$/s, ""); if (s.length < 20 || s.length > 16000 || s[0] !== "1") return null; const b = s.slice(1, -4); return check(b) === s.slice(-4) ? open(from64(b) || "") : null; };

  /* ---------- two phones ---------- */
  const end = b => b.shut && b.at ? Math.min(b.shut, b.at) : b.shut || b.at || 0, late = (b, t) => !!end(b) && t > end(b) + GRACE, closed = (f, now) => !!f.b.shut || (!!f.b.at && now >= f.b.at);
  function join(a, b){
    if (!a || !b || a.id !== b.id) return a || b; const A = boardText(a.b), B = boardText(b.b), board = a.b.t > b.b.t || (a.b.t === b.b.t && A >= B) ? a.b : b.b, f = {id:a.id, b:JSON.parse(JSON.stringify(board)), folk:{}};
    new Set(keys(a.folk).concat(keys(b.folk))).forEach(k => {
      const x = a.folk[k], y = b.folk[k]; if (!x || !y){ f.folk[k] = JSON.parse(JSON.stringify(x || y)); return; } const s = {};
      new Set(keys(x.s).concat(keys(y.s))).forEach(i => { const p = x.s[i], q = y.s[i]; s[i] = !p ? q : !q ? p : p[1] !== q[1] ? p[1] > q[1] ? p : q : p[0] >= q[0] ? p : q; }); f.folk[k] = JSON.parse(JSON.stringify({n:x.n >= y.n ? x.n : y.n, t:x.t, b:x.b, s, h:(x.h || []).concat({t:y.t, b:y.b}, y.h || [])}));      /* which bets count says tidy */
    });
    const l = keys(f.folk); if (l.length > 24) l.sort((x, y) => f.folk[x].t - f.folk[y].t || (x < y ? -1 : 1)).slice(24).forEach(k => { delete f.folk[k]; }); return tidy(f);
  }
  const folkBets = p => keys(p.b).map(i => i + p.b[i].join(".")).join();

  /* ---------- how a line ended ---------- */
  function state(f, l){
    const boss = key(f.b.names[0]), said = keys(f.folk).filter(k => f.folk[k].s[l.i] && f.folk[k].s[l.i][0] !== 7).map(k => ({k, n:f.folk[k].n, r:f.folk[k].s[l.i][0], t:f.folk[k].s[l.i][1]})).sort((a, b) => a.t - b.t || (a.k < b.k ? -1 : 1)), word = said.find(x => x.k === boss && x.r < 3), first = said.find(x => x.r < 3), no = first && said.find(x => x.k !== first.k && (x.r < 3 ? x.r !== first.r : x.r - 4 === first.r));
    if (word) return {r:word.r, by:word.n, k:word.k, t:word.t, fin:true, no:first && first.k !== word.k && first.r !== word.r ? first.n : no ? no.n : null, ask:false}; if (!first) return {r:null, by:null, k:null, t:0, fin:false, no:null, ask:false};
    return {r:no ? null : first.r, claim:first.r, by:first.n, k:first.k, t:first.t, fin:false, no:no ? no.n : null, ask:!!no};
  }

  /* ---------- the pot ---------- */
  const good = (f, p) => !late(f.b, p.t), house = f => f.b.t >= HOUSE, lone = P => !!P.all && (!P.sum[0] || !P.sum[1]), full = (f, P) => P.all * (house(f) && lone(P) ? 2 : 1);
  function pot(f, l, not){ const o = {sum:[0, 0], folk:[[], []], all:0}; keys(f.folk).forEach(k => { const p = f.folk[k], x = p.b[l.i]; if (!x || k === not || !good(f, p)) return; o.sum[x[0]] += x[1]; o.folk[x[0]].push([k, x[1], p.n]); o.all += x[1]; }); o.folk.forEach(q => q.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))); return o; }
  function pays(f, l, side, k, more){ const p = pot(f, l, k), had = f.folk[k] && f.folk[k].b[l.i], mine = (had ? had[1] : 0) + (more || 0), there = p.sum[side] + mine, against = p.sum[1 - side]; return !mine ? 0 : !against ? mine * (house(f) ? 2 : 1) : Math.floor((there + against) * mine / there); }
  /* Whole coins, and not one gets lost: what is left after dividing goes to the biggest rests */
  function split(P, r, home){
    const out = {}, win = P.folk[r], sum = P.sum[r]; let left = P.all; if (home && lone(P)){ win.forEach(([k, c]) => { out[k] = 2 * c; }); return {pays:out, back:false, penny:win.length ? -P.all : P.all}; }
    if (!P.sum[0] || !P.sum[1]){ P.folk[0].concat(P.folk[1]).forEach(([k, c]) => { out[k] = c; }); return {pays:out, back:true}; }
    const rest = win.map(([k, c]) => { const v = P.all * c / sum, w = Math.floor(v + 1e-9); out[k] = w; left -= w; return [k, v - w]; }).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); for (let i = 0; left > 0; i = (i + 1) % rest.length){ out[rest[i][0]]++; left--; } return {pays:out, back:false};
  }
  function count(f){
    const T = {}, L = []; keys(f.folk).forEach(k => { T[k] = {key:k, n:f.folk[k].n, coins:PURSE, staked:0, hit:0, miss:0, won:0, best:0}; });
    f.b.lines.forEach(l => { const S = state(f, l), P = pot(f, l), X = {l, S, P, r:S.r, pays:{}, back:false, penny:0}; L.push(X); P.folk.forEach(q => q.forEach(([k, c]) => { T[k].coins -= c; T[k].staked += c; })); if (S.r === null){ return; }
      if (S.r === 2){ X.back = true; P.folk.forEach(q => q.forEach(([k, c]) => { X.pays[k] = c; })); } else Object.assign(X, split(P, S.r, house(f))); Object.entries(X.pays).forEach(([k, c]) => { T[k].coins += c; }); if (!X.back){ P.folk[S.r].forEach(([k, c]) => { T[k].hit++; T[k].won += X.pays[k] - c; T[k].best = Math.max(T[k].best, X.pays[k] - c); }); P.folk[1 - S.r].forEach(([k]) => { T[k].miss++; }); } });
    const all = Object.values(T), sort = (a, b) => b.coins - a.coins || b.hit - a.hit || a.miss - b.miss || (a.key < b.key ? -1 : 1), table = all.filter(x => x.staked).sort(sort), idle = all.filter(x => !x.staked).sort((a, b) => a.key < b.key ? -1 : 1), hi = table.length ? table[0].coins : 0, lo = table.length ? table[table.length - 1].coins : 0;
    table.forEach((x, i) => { x.place = i && table[i - 1].coins === x.coins ? table[i - 1].place : i + 1; }); const flat = table.length < 2 || hi === lo;
    return {lines:L, table, idle, kings:flat ? [] : table.filter(x => x.coins === hi), last:flat ? [] : table.filter(x => x.coins === lo), over:L.every(x => x.r !== null), left:L.filter(x => x.r === null).length, penny:L.reduce((s, x) => s + x.penny, 0)};
  }
  /* What happened tonight, up to three lines. Each one is true, the loudest first */
  function notes(f, R){
    R = R || count(f); const N = f.b.names, out = [], add = (w, t, who) => out.push({w, t, who}), and = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1];
    R.lines.forEach(X => { if (X.r === null || X.r === 2 || X.back) return; const v = view(X.l, N), win = X.P.folk[X.r], lose = X.P.folk[1 - X.r], side = v.sides[X.r].toUpperCase(), me = X.l.w >= 0 ? key(N[X.l.w]) : "";
      if (X.penny > 0) add(75 + X.penny / 100, "Nobody said " + side + ". Penny took " + X.penny.toLocaleString("en-US") + " coins.", "*"); if (X.penny < 0) add(50 - X.penny / 100, "Nobody bet against " + and(win.slice(0, 3).map(x => x[2])) + ". Penny paid " + (-X.penny).toLocaleString("en-US") + " coins.", "*");
      if (win.length === 1 && lose.length > 1) add(100 + (X.pays[win[0][0]] - win[0][1]) / 20, win[0][2] + " stood alone on " + side + " and took " + (X.pays[win[0][0]] - win[0][1]).toLocaleString("en-US") + " coins.", win[0][0]);
      const own = lose.find(x => x[0] === me), up = win.find(x => x[0] === me); if (own) add(90 + own[1] / 100, own[2] + " bet on " + own[2] + " and lost.", own[0]); if (up) add(60 + up[1] / 100, up[2] + " bet on " + up[2] + ", then made it happen.", up[0]);
      const big = lose.find(x => x[1] >= 500); if (big && !own) add(80 + big[1] / 100, big[2] + " put " + big[1].toLocaleString("en-US") + " on " + v.sides[1 - X.r].toUpperCase() + ". Brave. Wrong.", big[0]); });
    R.table.filter(x => x.hit > 2 && !x.miss).slice(0, 1).forEach(x => add(95, x.n + " did not miss once. " + x.hit + " for " + x.hit + ".", x.key)); R.table.filter(x => x.miss > 2 && !x.hit).slice(0, 1).forEach(x => add(85, x.n + " got nothing right. Zero for " + x.miss + ".", x.key)); if (R.idle.length) add(30, and(R.idle.slice(0, 3).map(x => x.n)) + " never bet. Safe and boring.", R.idle[0].key);
    const no = R.lines.filter(X => X.S.no).length; if (no) add(40, no === 1 ? "One fight about a result. The bookie won it." : no + " fights about results. The bookie won them all.", ""); const got = [], had = new Set(); out.sort((a, b) => b.w - a.w || (a.t < b.t ? -1 : 1)).forEach(x => { if (got.length < 3 && !(x.who && had.has(x.who))){ had.add(x.who); got.push(x.t); } }); return got;
  }
  root.BB = {MAX, MIN, LINES, LONG, PURSE, CHIP, GRACE, EV, Q, evOf, of, key, clean, words, names, hash, newId, sec, ms, half, letter, make, other, deal, next, swap, view, pack, open, link, unlink, join, end, late, closed, state, pot, pays, split, count, notes, tidy, keep, lean, mix, HOUSE, house, full};
})(typeof window === "undefined" ? globalThis : window);
