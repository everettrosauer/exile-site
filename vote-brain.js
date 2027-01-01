/* The brain of The vote (/vote): the questions, the link, the count and the funny lines. No page in here, so a test can run it with node.
     VB.Q                      [{k, t, a, c}]: k never changes (old links point at it), t the question, a the award, c what it is about (two questions of one fire are never about the same thing).
                               Number 0 is always the last question of a fire: who gets exiled
     VB.of(k)                  the question with that number
     VB.pick(n, not)           n fresh numbers, not one of the list "not" as long as there are others. A fourth word: the question it will stand beside, so it is about something else. A fifth one, true: nothing about a game, for a phone that said "No sports"
     VB.names(list)            names for a fire: cleaned, no doubles, at most 8
     VB.pack({id, q, names, rows}) -> string, VB.open(string) -> the same thing, or null. A row: {by:"Maya", orders:[[2, 0, 1], [..], [..]]}, the places in names, most likely first
                               club: {code, sign, by:"Maya", t} or nothing: the Knockout group somebody started for this chat after the count. A sixth part of the link, only there when it is needed
     VB.group(a, b)            two groups for one fire (each may be nothing): the one that was started first counts
     VB.join(a, b, names, redo)  the rows of two links of the same fire. One vote for each voter, the first one counts
     VB.redo(a, b)             somebody voted with my name and I take my seat back: {place in names: how often}. Of two links the higher number counts, and a vote counts only when it was cast after that (v in the row), so it does not matter which phone hears of it first. A seventh part of the link, only there when it happened
     VB.count(names, rows, i)  {list:[{i, pts, firsts, place}], out, safe, tie, with}: question i (0, 1, 2) counted. First place gives as many points as there are names, the next one less.
                               The same points: more first places. Still the same: Penny's coin, thrown with the names and the votes, so every phone sees the same side. Then tie is true
     VB.notes(names, rows, q)  up to four lines that are true and a little mean
   A link is "1" + letters + two letters that check the rest: a link that lost its end in some app says so and does not show half a fire. */
(root => {
  "use strict";
  const MAX = 8, MIN = 3, ROWS = 12, LONG = 16;
  /* Two rules for a new one: you see it happen when you read it, and you still laugh when it is you. Nothing about looks, money, health, love or anybody's family. Never change a k, never use one again */
  const Q = [{k:0, t:"Who gets exiled?", a:"Exiled", c:"exile"}].concat([
    [1, "animal", "lose a fight with a goose", "Beaten by a goose"], [2, "late", "text \"on my way\" from bed", "Still in bed"], [3, "food", "eat the last slice without asking", "The slice thief"], [4, "game", "miss the parlay by one leg", "Sold the parlay"], [5, "talk", "say \"trust me\" and be very wrong", "Trust me, bro"],
    [6, "game", "get lost on the way back from halftime", "Lost since halftime"], [7, "life", "clap when the plane lands", "Claps on planes"], [8, "chat", "leave you on read, then post a meme", "Read it. No reply"], [9, "life", "wave back at a total stranger", "Wrong wave"], [10, "animal", "name a seagull and miss him later", "Seagull's best friend", 1],
    [11, "food", "burn a pot of water", "Burned the water"], [12, "life", "cry at a commercial", "Cried at an ad"], [13, "game", "celebrate before the kick is good", "Way too early"], [14, "late", "blame the refs for being late", "Blames the refs"], [15, "food", "bring only ice to the cookout", "Just brought ice"],
    [16, "chat", "send a six minute voice message", "Podcast host"], [17, "animal", "get adopted by raccoons", "One of the raccoons", 1], [18, "late", "say \"five minutes\" and mean an hour", "Five more minutes"], [19, "game", "fall asleep before kickoff", "Out cold by kickoff"], [20, "island", "trade the raft for snacks", "Sold the raft"],
    [21, "island", "try to high five a shark", "Shark high five"], [22, "food", "order nothing and eat your fries", "Fry inspector"], [23, "chat", "make a group chat about the group chat", "Chat of chats"], [24, "game", "coach the team through the TV", "Head couch coach"], [25, "game", "bench the guy who scores 40", "Benched the wrong guy"],
    [26, "life", "get stuck in a revolving door", "Still in the door"], [27, "life", "look for the phone while on the phone", "Phone in hand"], [28, "chat", "answer a whole essay with a thumbs up", "Just a thumb"], [29, "game", "show up in the other team's jersey", "Wrong jersey"], [30, "game", "start the wave and be the only one", "A wave of one"],
    [31, "game", "do a full dance after a two yard run", "Two yard dance"], [32, "game", "ask who is winning in overtime", "Wait, who's winning?"], [33, "life", "lose an argument with a vending machine", "Lost to a machine"], [34, "life", "say sorry to a chair", "Sorry, chair"], [35, "talk", "read the rules out loud, all of them", "Reads the rules"],
    [36, "life", "lose a staring contest to a statue", "Blinked first"], [37, "game", "pick a winner by the mascot", "Mascot scout"], [38, "food", "drop the nachos on a stranger", "Nacho rain"], [39, "chat", "type for ten minutes and send \"ok\"", "Just \"ok\""], [40, "talk", "be the reason there is a rule", "Why we have rules"],
    [41, "talk", "argue with the GPS", "Knows a shortcut"], [42, "food", "put ketchup on everything", "Ketchup captain"], [43, "island", "hide snacks from the group", "Snack smuggler"], [44, "island", "build a raft that only goes in circles", "Raft engineer"], [45, "animal", "run away from a chicken", "Ran from a chicken", 1],
    [46, "talk", "sing the wrong words, but loud", "Wrong words, loud"], [47, "chat", "change the group name at 3 am", "3 am admin"], [48, "life", "pull a door that says push", "Pull means push"], [49, "life", "go on a hike in flip flops", "Flip flop hiker"], [50, "late", "say \"one more game\" five times", "One more game"],
    [51, "island", "get voted off by the crabs", "The crabs said no", 1], [52, "food", "miss the big play for a hot dog", "Worth the hot dog"], [53, "chat", "answer a text from last week", "One week late"], [54, "animal", "scream at a butterfly", "Butterfly survivor"], [55, "island", "get life advice from a coconut", "Coconut whisperer"],
    [56, "late", "pack six hats and no socks", "Six hats, no socks"], [57, "talk", "win an argument nobody was having", "Won it alone"], [58, "island", "light the fire with the only map", "Burned the map"], [59, "animal", "get outsmarted by a squirrel", "Lost to a squirrel"], [60, "game", "wave at the big screen for the whole game", "Big screen star"],
    [61, "life", "bring home a chair from the street", "Owns a street chair"], [62, "animal", "say hello to the dog and not to you", "Greets the dog first"], [63, "food", "put the empty milk back", "Empty milk"], [64, "late", "get dressed when you ring the bell", "Not dressed yet"], [65, "talk", "explain a joke until it dies", "Joke surgeon"],
    [66, "life", "stand in the elevator and press nothing", "Pressed nothing"], [67, "chat", "leave the group and come back in an hour", "Back in an hour"], [68, "food", "bring a salad to pizza night", "Salad at pizza night"], [69, "animal", "lose a sandwich to a seagull", "Fed a seagull"], [70, "island", "give every coconut a name", "Named the coconuts"],
    [71, "late", "arrive exactly when the dishes are done", "Just missed the dishes"], [72, "life", "clean the kitchen by closing the door", "Closed the door on it"], [73, "talk", "tell the same story twice in one night", "Same story, again"], [74, "chat", "answer in the wrong chat, twice", "Wrong chat, twice"],
    [75, "animal", "get a cat without asking anybody", "Has a cat now"], [76, "animal", "get robbed by a raccoon", "Robbed by a raccoon"], [77, "animal", "run from a small dog", "It was a small dog"], [78, "island", "get sunburned in the shade", "Red in the shade"]
  ].map(([k, c, t, a, old]) => ({k, t:"Most likely to " + t, a, c, old})));      /* old: fires from before January 2027 carry this number. It is read as it was, the dice never rolls it */
  const byK = new Map(Q.map(q => [q.k, q])), of = k => byK.get(k) || null, field = q => q.c === "game" || q.k === 14 || q.k === 52;      /* field: one has to have seen a game to laugh */

  /* ---------- small tools ---------- */
  const key = n => String(n || "").toLowerCase().trim();
  const clean = n => { const c = [...String(n || "").normalize("NFC").replace(/[\u2018\u2019]/g, "'").replace(/[^\p{L}\p{M}\p{N} .']/gu, "").replace(/\s+/g, " ").trim()].slice(0, LONG).join("").trim(); return /[\p{L}\p{N}]/u.test(c) ? c : ""; };
  const hash = s => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.codePointAt(0), 16777619); a ^= a >>> 13; a = Math.imul(a, 1540483477); return (a ^ a >>> 15) >>> 0; };
  const names = l => { const had = new Set(), out = []; (Array.isArray(l) ? l : []).forEach(n => { const c = clean(n); if (!c || had.has(key(c)) || out.length >= MAX) return; had.add(key(c)); out.push(c); }); return out; };
  const fair = (o, n) => Array.isArray(o) && o.length === n && o.every((x, i) => Number.isInteger(x) && x >= 0 && x < n && o.indexOf(x) === i);
  function pick(n, not, dice, beside, calm){
    const r = dice || Math.random, no = new Set(not || []), out = [], L = Q.slice(1).filter(q => !q.old && (!calm || !field(q))), all = L.filter(q => !no.has(q.k)); if (all.length < n + 6) all.push(...L.filter(q => no.has(q.k)));      /* seen them all: old ones may come back */
    const kinds = new Set((beside || []).map(k => (of(k) || {}).c)); for (let t = 0; out.length < n && t < 400; t++){ const q = all[Math.floor(r() * all.length)]; if (!q || out.includes(q.k) || (t < 200 && kinds.has(q.c))) continue; out.push(q.k); kinds.add(q.c); } return out;
  }

  /* ---------- the link: an order is a number (which of all the orders it is), three of them fit in ten letters. Then everything goes through base64, so nobody reads the votes in the address ---------- */
  const F = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
  const rank = o => { let r = 0; const n = o.length; for (let i = 0; i < n; i++){ let less = 0; for (let j = i + 1; j < n; j++) if (o[j] < o[i]) less++; r += less * F[n - 1 - i]; } return r; };
  const unrank = (r, n) => { if (!(r >= 0) || r >= F[n]) return null; const l = Array.from({length:n}, (_, i) => i), o = []; for (let i = n - 1; i >= 0; i--){ const d = Math.floor(r / F[i]); r -= d * F[i]; o.push(l.splice(d, 1)[0]); } return o; };
  const AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", AT = new Map([...AB].map((c, i) => [c, i])), enc = new TextEncoder(), dec = new TextDecoder("utf-8", {fatal:true});
  const to64 = s => { const b = enc.encode(s); let o = ""; for (let i = 0; i < b.length; i += 3){ const v = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0); o += AB[v >> 18] + AB[v >> 12 & 63] + (i + 1 < b.length ? AB[v >> 6 & 63] : "") + (i + 2 < b.length ? AB[v & 63] : ""); } return o; };
  const from64 = s => { const b = []; for (let i = 0; i < s.length; i += 4){ const c = [0, 1, 2, 3].map(j => AT.get(s[i + j])); if (c[1] === undefined) return null; const v = c[0] << 18 | c[1] << 12 | (c[2] || 0) << 6 | (c[3] || 0); b.push(v >> 16 & 255); if (c[2] !== undefined) b.push(v >> 8 & 255); if (c[3] !== undefined) b.push(v & 255); } try { return dec.decode(new Uint8Array(b)); } catch (_) { return null; } };
  const check = s => (hash("vote " + s) % 1296).toString(36).padStart(2, "0"), newId = () => Math.floor(Math.random() * 1679616).toString(36).padStart(4, "0");
  function pack(f){
    const n = f.names.length, big = f.rows.slice(0, ROWS).map(r => { const i = f.names.findIndex(x => key(x) === key(r.by)), v = r.orders.reduce((s, o) => s * F[n] + rank(o), 0); return (i < 0 ? "x" + r.by + ":" : i) + v.toString(36); }), c = f.club, ci = c ? f.names.findIndex(x => key(x) === key(c.by)) : -1;
    const back = Object.entries(redo(f.redo)).filter(([i]) => i < n).sort().map(([i, v]) => i + v.toString(36)).join("");
    const body = to64([f.id || "0000", f.q[0].toString(36), f.q[1].toString(36), f.names.join(","), big.join(",")].concat(c ? [c.code, c.sign, ci < 0 ? "x" + c.by : ci, c.t.toString(36)].join(":") : back ? "" : [], back || []).join(";")); return "1" + body + check(body);
  }
  function open(s){
    s = String(s || "").replace(/^#/, "").replace(/[^A-Za-z0-9_-].*$/s, ""); if (s.length < 12 || s.length > 4000 || s[0] !== "1") return null; const body = s.slice(1, -2); if (check(body) !== s.slice(-2)) return null;
    const t = from64(body), p = t === null ? [] : t.split(";"); if (p.length < 5 || p.length > 7 || !/^[a-z0-9]{4}$/.test(p[0]) || p.length > 6 && !/^(?:[0-7][1-9a-z])+$/.test(p[6])) return null; const q = [parseInt(p[1], 36), parseInt(p[2], 36)], raw = p[3].split(","), who = names(raw), n = who.length; if (n < MIN || raw.length !== n || who.some((x, i) => x !== raw[i])) return null;
    if (q[0] === q[1] || q.some(k => !k || !of(k))) return null; const rows = [], had = new Set(), back = redo(Object.fromEntries((p[6] || "").match(/../g)?.map(x => [x[0], parseInt(x[1], 36)]) || []));
    for (const x of p[4] ? p[4].split(",") : []){
      const m = /^(?:x(.+):|([0-7]))([0-9a-z]{1,10})$/s.exec(x); if (!m) continue; const by = m[2] === undefined ? clean(m[1]) : who[Number(m[2])]; if (!by || had.has(key(by))) continue; let v = parseInt(m[3], 36); if (!Number.isSafeInteger(v)) continue;
      const o = []; for (let i = 0; i < 3; i++){ o.unshift(unrank(v % F[n], n)); v = Math.floor(v / F[n]); } if (v || o.some(y => !y || !fair(y, n))) continue; had.add(key(by)); const at = who.findIndex(z => key(z) === key(by)); rows.push(Object.assign({by:who[at] || by, orders:o}, back[at] ? {v:back[at]} : null)); if (rows.length === ROWS) break;
    }
    const m = p.length < 6 || p.length > 6 && !p[5] ? null : /^([a-z0-9]{6,12}):([a-z0-9]{0,8}):(?:x([^:;,]{1,16})|([0-7])):([1-9a-z][0-9a-z]{4,6})$/.exec(p[5]), by = m && (m[4] === undefined ? clean(m[3]) === m[3] && m[3] : who[Number(m[4])]); if ((p.length === 6 || p[5]) && !by) return null;
    return Object.assign({id:p[0], q, names:who, rows}, m ? {club:{code:m[1], sign:m[2], by, t:parseInt(m[5], 36)}} : null, Object.keys(back).length ? {redo:back} : null);
  }
  const group = (a, b) => !a ? b || null : !b ? a : a.t !== b.t ? (a.t < b.t ? a : b) : a.code <= b.code ? a : b;
  const redo = (a, b) => { const o = {}; [a, b].forEach(m => Object.entries(m || {}).forEach(([i, v]) => { if (/^[0-7]$/.test(i) && v > (o[i] || 0)) o[i] = Math.min(35, Math.floor(v)); })); return o; };
  const join = (a, b, who, back) => { if (back && Object.keys(back).length){ const ok = r => { const i = who.findIndex(x => key(x) === key(r.by)); return i < 0 || (r.v || 0) === (back[i] || 0); }; a = a.filter(ok); b = (b || []).filter(ok); } const had = new Set(a.map(r => key(r.by))), out = a.slice(); (b || []).forEach(r => { if (!had.has(key(r.by)) && out.length < ROWS){ had.add(key(r.by)); out.push(r); } }); return out; };

  /* ---------- the count ---------- */
  const seed = (N, rows) => N.join(",") + "|" + rows.map(r => key(r.by) + r.orders.map(o => o.join("")).join(".")).sort().join("|");      /* the order in which the votes came in is not the same on every phone, so it does not matter here */
  function count(N, rows, i){
    const n = N.length, s = seed(N, rows), l = N.map((_, p) => ({i:p, pts:0, firsts:0, coin:hash(s + " " + i + " " + p)})); rows.forEach(r => r.orders[i].forEach((p, at) => { l[p].pts += n - at; if (!at) l[p].firsts++; }));
    l.sort((a, b) => b.pts - a.pts || b.firsts - a.firsts || a.coin - b.coin || a.i - b.i); const same = l.filter(x => x.pts === l[0].pts && x.firsts === l[0].firsts).map(x => x.i);
    return {list:l.map((x, at) => ({i:x.i, pts:x.pts, firsts:x.firsts, place:at + 1})), out:l[0].i, safe:l[n - 1].i, tie:rows.length > 0 && same.length > 1, with:same.slice(1)};
  }

  /* ---------- the lines under the result. Each is checked against the votes, the most surprising ones come first ---------- */
  function notes(N, rows, q){
    rows = rows.slice().sort((a, b) => key(a.by) < key(b.by) ? -1 : key(a.by) > key(b.by) ? 1 : 0); /* the same lines on every phone, whatever order the votes came in */
    const n = N.length, v = rows.length; if (!v) return []; if (v === 1) return ["One vote so far. That is not a chat, that is an opinion."];
    const s = seed(N, rows), say = (k, ...l) => l[hash(s + k) % l.length], R = [0, 1, 2].map(i => count(N, rows, i)), out = R[2].out, X = rows.map(r => ({by:r.by, me:N.findIndex(x => key(x) === key(r.by)), o:r.orders})), L = [], add = (w, who, t) => L.push({w, who, t}), top = X.map(x => x.o[2][0]);
    const and = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1], self = X.filter(x => x.me >= 0 && x.o[2][0] === x.me);
    if (top.every(t => t === out)) add(100, [out], self.length ? "All " + v + " put " + N[out] + " first. Even " + N[out] + "." : v === 2 ? "Both votes say " + N[out] + ". That was quick." : say("u", "All " + v + " put " + N[out] + " first. That is not a vote, that is a plan.", "All " + v + " put " + N[out] + " first. Not even close."));
    else self.slice(0, 1).forEach(x => add(94, [x.me], x.by + " voted for " + x.by + say("s", ". Respect.", ". Bold.", ". Somebody wants a boat trip.")));
    X.filter(x => x.me >= 0 && x.o[2][n - 1] === x.me && !X.some(y => y !== x && y.o[2][n - 1] === x.me)).sort((a, b) => (b.me === out) - (a.me === out)).slice(0, 1).forEach(x => add(x.me === out ? 98 : 76, [x.me], x.by + " put " + x.by + " last. Nobody else did."));
    const pair = []; X.forEach((a, i) => X.slice(i + 1).forEach(b => { const all = a.o.every((o, k) => o.join() === b.o[k].join()), last = a.o[2].join() === b.o[2].join(), turned = a.o[2].join() === b.o[2].slice().reverse().join(), far = a.o[2].reduce((z, p, at) => z + Math.abs(at - b.o[2].indexOf(p)), 0); pair.push({a, b, all, last, turned, far}); }));
    const twin = pair.find(p => p.all), near = pair.find(p => p.last), anti = pair.find(p => p.turned);
    if (twin) add(90, [twin.a.me, twin.b.me], twin.a.by + " and " + twin.b.by + " agree on everything. Suspicious."); else if (near) add(80, [near.a.me, near.b.me], near.a.by + " and " + near.b.by + " want the same people out, in the same order. Hm.");
    if (anti) add(82, [anti.a.me, anti.b.me], anti.a.by + " and " + anti.b.by + " see it exactly the other way around. Do not sit them together.");
    const w = R.map(r => r.out); if (w[0] === w[2] && w[1] === w[2]) add(96, [out], N[out] + " won all three. What a night."); else if (w[0] === w[1]) add(70, [w[0]], N[w[0]] + " takes both awards" + (w[0] === R[2].safe ? " and stays dry." : ". Clear the shelf."));
    if (v > 1 && !R[2].list[0].firsts) add(95, [out], "Nobody put " + N[out] + " first. " + N[out] + " is out anyway. " + say("m", "Math is cruel.", "That is how it goes."));
    if (R[2].tie) add(97, [out], "Tied. Penny flipped a coin."); else { const d = R[2].list[0].pts - R[2].list[1].pts, b = R[2].list[1].i; if (d === 1) add(88, [b], "One point. That is all that saved " + N[b] + "."); }
    if (v > 2) top.forEach((t, i) => { if (t !== out && top.filter(z => z === t).length === 1 && X[i].me !== t) add(62, [t, X[i].me], X[i].by + " is the only one who put " + N[t] + " first. We need to talk."); });
    const quiet = N.map((_, i) => i).filter(i => !X.some(x => x.o.some(o => o[0] === i))); if (quiet.length === 1) add(66, quiet, "Nobody put " + N[quiet[0]] + " first for anything. " + say("q", "Suspiciously nice.", "Too quiet. Watch out.")); else if (quiet.length > 1 && quiet.length < n - 1) add(48, quiet, "Nobody put " + and(quiet.slice(0, 3).map(i => N[i])).replace(/ and ([^ ].*)$/, " or $1") + " first for anything.");
    const ex = X.find(x => x.me === out); if (ex && ex.o[2][0] !== out) add(72, [out, ex.o[2][0]], N[out] + " wanted " + N[ex.o[2][0]] + " gone. The fire said no.");
    const hate = X.filter(x => x.me >= 0 && x.me !== out && x.o[2][0] === out), back = ex && hate.find(x => x.me === ex.o[2][0]); if (back) add(86, [out, back.me], N[out] + " and " + back.by + " voted for each other. Romantic.");
    const least = R[2].safe; if (v > 2 && X.every(x => x.o[2][n - 1] === least)) add(84, [least], "Everybody put " + N[least] + " last. Untouchable.");
    if (v > 3 && new Set(top).size === v) add(78, [], v + " votes, " + new Set(top).size + " names on top. Nobody agrees on anything.");
    add(20, [], v + " votes are in and " + N[out] + " is on the raft."); add(10, [R[2].safe], N[R[2].safe] + " can sleep tonight.");
    /* four at most, nobody is in more than two of them */
    const got = [], used = new Map(); L.sort((a, b) => b.w - a.w); L.forEach(l => { if (got.length > 3 || (l.w < 40 && got.length > 1)) return; const p = l.who.filter(i => i >= 0); if (p.some(i => (used.get(i) || 0) > 1)) return; p.forEach(i => used.set(i, (used.get(i) || 0) + 1)); got.push(l.t); }); return got;
  }
  root.VB = {Q, MAX, MIN, ROWS, LONG, of, pick, names, clean, key, fair, pack, open, join, redo, group, count, notes, newId, hash, seed};
})(typeof window === "undefined" ? globalThis : window);
