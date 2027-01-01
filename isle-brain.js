/* The island of a group: who lives there, what they said when they went, who haunts whom, and the pot that everybody fills. This file thinks, isle.js draws. (island.js is something else: the page /island.)
   Nothing here needs anything new on a server.
     Last words      are a plain sentence in the group chat (dare.js writes and reads it). They hang over somebody's head until the next round is counted
     Haunting        lies in a live link like any other (room.js), kind "isle", one per group and round, locked on the phones. Its key never goes anywhere: every phone works it out from the group's id, its
                     invite code and the board, the way stakes-brain.js does it. The code of the room stands behind one plain sentence in the chat: "Cole is haunting Maya tonight."
                     There is no text of anybody in it, only who, whom, how and when. So nobody can be mean in there
     The pot         is the xp of the week of everybody in the group (arcade "ranks"). Full is said once in the chat, so whoever comes later gets the pack too
   ISLE.sides(s, hush)               {out:[people on the island], inn:[the others], champ}      s: the answer of the server for one league. hush: it is counted and I have not seen the show
   ISLE.stay(past, name)             {since, rounds, times}   since when, how many rounds, how often
   ISLE.deal(s, foe)                 the three last words for whoever holds this phone     ISLE.words(o) the same, by hand: three last words out of what happened. o: {how, picks:[{hit, s, line}], hits, foe, tie, seed}      ISLE.said(messages, people, past) what each of them said
   ISLE.key ISLE.id ISLE.man         the room, its name inside, who somebody is in there      ISLE.codes(messages, board) the rooms the chat knows, the oldest first
   ISLE.haunt(S, x, v, k, now)       x haunts v in the way k: a new S, or null when x has had this day already. A day is one of New York and turns at four in the morning
   ISLE.saw(S, id, now)  ISLE.reply(S, id, a, now)  ISLE.quiet(S, x, on, now)      seen, laughed or got even, "No ghosts for me"
   ISLE.merge(A, B)                  two phones become one and come to the same end, whatever came first. ISLE.pack ISLE.unpack
   ISLE.list(S, sides, now)          what counts, the newest first: [{id, d, x, v, k, t, s, a}]. Whoever is not out can not haunt, whoever is not in can not be haunted
   ISLE.line(k, f, seed)             what the ghost says. f: {pick:{last, side}, lead, low, gap, place, of, day}
   ISLE.goal(n, before, week)  ISLE.pot(ranks, before, now)      how much fits into the pot, and how it stands      ISLE.help(me, o) what brings the most today
   No page in here: node runs it (tests/island/brain.mjs). */
(function(root){
  "use strict"; if (root.ISLE) return;
  const T = Date.parse, DAY = 864e5, MIN = 6e4, KEEP = 3, one = n => String(n || "").split(" ")[0];
  const boil = (w, n) => { let a = 2166136261, b = 5381; for (const c of String(w)){ const x = c.charCodeAt(0); a = Math.imul(a ^ x, 16777619); b = Math.imul(b, 33) ^ x; } a ^= a >>> 15; a = Math.imul(a, 2246822507); a ^= a >>> 13; return (a >>> 0).toString(36).padStart(7, "0").slice(-4) + (b >>> 0).toString(36).padStart(7, "0").slice(-(n - 4)); };
  const dice = w => { let a = 0; for (const c of String(w)) a = Math.imul(a ^ c.charCodeAt(0), 2654435761) + 1 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, mix = (l, w) => { const d = dice(w), a = l.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(d() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const man = user => "m" + boil(user, 7), id = (group, board) => "i" + boil(group + "|" + board, 7);
  const key = async (group, code, board) => { const b = new Uint8Array(await root.crypto.subtle.digest("SHA-256", new TextEncoder().encode(["exile isle", group, code, board].join("|")))).slice(0, 16); return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };

  /* ---------- the day. By the clock on the wall in New York, and it turns at four in the morning like the daily games ---------- */
  const F = new Intl.DateTimeFormat("en-CA", {timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", second:"2-digit", hourCycle:"h23"}), ny = ms => { const p = Object.fromEntries(F.formatToParts(new Date(ms)).map(x => [x.type, x.value])); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second); };
  const iso = ms => new Date(ms).toISOString().slice(0, 10), day = ms => iso(ny(ms) - 4 * 36e5), plus = (d, n) => iso(T(d + "T12:00:00Z") + n * DAY), week = ms => { const d = day(ms); return plus(d, -(new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7); };
  const four = d => { const want = T(d + "T04:00:00Z"); let t = want + 5 * 36e5; for (let i = 0; i < 3; i++) t += want - ny(t); return t; }, turns = ms => four(plus(day(ms), 1)), ends = w => four(plus(w, 7));      /* the next four in the morning, and the Monday the pot is emptied */

  /* ---------- who lives there ---------- */
  function sides(s, hush){
    const g = (s && s.group) || {}, b = s && s.board, R = (b && g.rows) || [], X = (b && g.exile) || []; if (!b || !(b.status === "final" && g.counted && g.result) || hush) return {out:X, inn:R, champ:null}; if (g.result.champion) return {out:[], inn:R.concat(X), champ:g.result.champion};
    const fell = r => r.how === "cut" || r.how === "ghost"; return {out:R.filter(fell).concat(X.filter(r => r.how !== "back")), inn:R.filter(r => !fell(r)).concat(X.filter(r => r.how === "back")), champ:null};
  }
  /* the rounds of this run, the oldest first. A new run lets everybody back in */
  function stay(past, name){
    let since = "", rounds = 0, times = 0; (past || []).forEach(p => { if (p.no === 1){ since = ""; rounds = 0; } const fell = p.cut.concat(p.ghosts || []).includes(name); if (fell && !p.champion) times++; if (p.champion || (p.back || []).includes(name)){ since = ""; rounds = 0; } else if (fell){ since = p.name; rounds = 1; } else if (since) rounds++; }); return {since, rounds, times};
  }

  /* ---------- last words ---------- */
  const last = n => { const p = String(n || "").split(" "); return (p.length > 2 && /^(Jr|Sr|I{2,3}|IV|V)\.?$/.test(p[p.length - 1]) ? p.slice(1, -1) : p.slice(1)).join(" ") || String(n || ""); };
  const ANY = ["The ref had money on it.", "I was up 40 with a minute to go.", "It was windy. In a dome.", "Water my plants.", "Check the replay.", "I knew it. I did not know it.", "Cancel my dinner plans.", "I had them all on paper."];
  const HERE = ["I live here now.", "The coconut picks better than I do.", "One more round and I build a hut.", "The wifi is a man yelling.", "Day two. I named the crab.", "Send fries.", "It's quiet. I hate it."], FORGOT = ["I forgot to pick. Put that on the stone.", "My phone died. Then I did.", "I was about to pick. For three days.", "0 picks, 0 regrets, 0 chance.", "Wait, that was today?"];
  const unit = w => { const u = String(w || "").trim().split(/[\s+]+/).pop().toLowerCase(); return /^[a-z]{4,12}$/.test(u) ? u : "of them"; };      /* "Rec Yards": 2 yards, Kelce. 2 yards. */
  function words(o){
    const P = (o.picks || []).filter(p => p && p.hit === 0 && p.line), fit = t => [...t].length <= 60, by = [], near = [], out = []; P.forEach(p => { const l = p.line, prop = l.kind === "prop", n = prop ? last(l.who) : l.kind === "spread" ? "the " + l.who : "", v = l.now && Number.isFinite(l.now.v) ? l.now.v : null, gap = v === null || l.kind === "spread" ? 9 : Math.abs(p.s === "a" ? Math.floor(l.line) + 1 - v : v - Math.ceil(l.line) + 1);
      if (n) by.push("I blame " + n + "."); if (prop && gap <= 3) near.push((gap === 1 ? "One. It was one, " + n + "." : gap + " " + unit(l.what) + ", " + n + ". " + gap + " " + unit(l.what) + ".")); if (l.kind === "total") by.push("I blame the scoreboard."); });
    if (o.how === "ghost") out.push(...mix(FORGOT, o.seed)); else if (o.how === "exile") out.push(...mix(HERE, o.seed)); else { const a = by.filter(fit), c = near.filter(fit), b = []; if (o.tie && o.foe) b.push("Same score as " + one(o.foe) + ". The guess got me."); if (o.hits === 0 && (o.picks || []).length === 3) b.push("0 for 3. That takes talent."); if (o.hits >= 2) b.push(String(o.hits).replace(".5", "½") + " for 3 and still out. Fine."); if (o.foe && !o.tie) b.push(one(o.foe) + " did this."); out.push(...(c.length ? c : mix(a, o.seed + "a")).slice(0, 1), ...mix(b.filter(fit), o.seed + "b").slice(0, 1), ...mix(ANY, o.seed)); }
    return [...new Set(out)].slice(0, 3);
  }
  /* the three for whoever holds this phone, out of the answer of the server. foe: who sent me home, as /knockout keeps it (ko_foe) */
  const deal = (s, foe) => { const g = s && s.group, b = s && s.board, p = g && (g.rows || []).concat(g.exile || []).find(x => x.me); if (!p || !b || !g.counted) return []; const f = foe && foe.b === b.id && foe.g === g.id ? foe : null; return words({how:["ghost", "exile"].includes(p.how) ? p.how : "cut", hits:p.hits, picks:(p.picks || []).map(q => ({hit:q.hit, s:q.s, line:(b.lines || []).find(l => l.id === q.l)})), foe:f && f.name, tie:f && f.tie, seed:g.id + b.id + p.id}); };
  /* what they said on the way out: the last sentence of each of them since the round before was counted. from: when that was */
  const said = (M, P, from) => { const S = new Map(); (M || []).forEach(m => { if (!m || m.kind !== "say" || !m.user || !P.some(p => p.id === m.user.id) || T(m.at) < (from || 0)) return; const c = root.DARE && root.DARE.read(m.text); if (c && c.t === "last" && (!S.has(m.user.id) || S.get(m.user.id).id < m.id)) S.set(m.user.id, {id:typeof m.id === "number" ? m.id : 1e15, say:c.say, at:T(m.at)}); }); return S; };

  /* ---------- haunting. {id, h:{"man day":{v, k, t}}, r:{"man day":{s, a, t}}, q:{man:[1 or 0, t]}}     h who haunts whom, r what came back, q who wants no ghosts ---------- */
  const WAYS = [
    {k:"coco", name:"Coconut", did:"dropped a coconut on", snd:"stamp", L:["Special delivery.", "Gary says hi. Gary was the coconut.", "Gravity picks better than you."]},
    {k:"boo", name:"Boo!", did:"snuck up on", snd:"boom", L:["Behind you. Always.", "You should see your face.", "Boo. That's the whole plan."]},
    {k:"fog", name:"Fog", did:"fogged up", snd:"fly", L:["This is what the island looks like at 6 am.", "Can't see a thing? Same as your picks.", "I live in here now."]},
    {k:"shirt", name:"Rattle", did:"rattled", snd:"stamp", L:["Loose change fell out. So did a pick.", "Checking if anybody is home.", "Hold still. Or don't."]},
    {k:"under", name:"Window", did:"wrote on the window of", snd:"tick", L:["Sleep on that.", "It does not wash off.", "The window knows."]},
    {k:"sit", name:"Sit on it", did:"sat on a pick of", snd:"stamp", L:["Comfy. I'm not getting up.", "This seat is taken.", "It's not going anywhere now."]},
    {k:"gull", name:"Seagulls", did:"sent seagulls to", snd:"fly", L:["They were hungry. You looked like fries.", "The birds work for me now.", "They only know one trick."]},
    {k:"hand", name:"Cold hand", did:"put a cold hand on", snd:"whistle", L:["Cold? That's what exile feels like.", "Just checking your pulse.", "Keep a seat warm for me. No, really."]},
  ], WAY = k => WAYS.find(w => w.k === k) || null;
  const BACK = [{k:"sun", name:"Sunscreen", did:"sprayed sunscreen at", L:["Factor 1000. You'll need it.", "Rub it in. I did."]}, {k:"bill", name:"Send a bill", did:"sent a bill to", L:["Rent is due.", "The beach is not free."]}, {k:"blow", name:"Leaf blower", did:"blew away", L:["Back to the island with you.", "Mind the palm tree."]}], EVEN = k => BACK.find(w => w.k === k) || null;
  const fresh = (group, board) => ({id:id(group, board), h:{}, r:{}, q:{}}), copy = S => JSON.parse(JSON.stringify(S)), at_ = (x, d) => x + " " + d;
  const may = (S, x, now) => !S.h[at_(x, day(now))], haunt = (S, x, v, k, now) => { if (!may(S, x, now) || !WAY(k) || x === v) return null; const N = copy(S); N.h[at_(x, day(now))] = {v, k, t:now}; return trim(N); };
  const saw = (S, i, now) => { if (!S.h[i] || (S.r[i] && S.r[i].s)) return S; const N = copy(S), r = N.r[i] || (N.r[i] = {s:0, a:"", t:0}); r.s = Math.max(now, S.h[i].t); return N; }, reply = (S, i, a, now) => { if (!S.h[i] || !(a === "laugh" || EVEN(a))) return S; const N = copy(S), r = N.r[i] || (N.r[i] = {s:0, a:"", t:0}); r.s = r.s || Math.max(now, S.h[i].t); r.a = a; r.t = Math.max(now, r.s, r.t + 1); return N; };
  const quiet = (S, x, on, now) => { const was = S.q[x]; if ((was ? was[0] : 0) === (on ? 1 : 0)) return S; const N = copy(S); N.q[x] = [on ? 1 : 0, Math.max(now, was ? was[1] + 1 : 0)]; return N; };
  /* only the last three days stay, so forty people always fit. Which days that are follows from the newest one in there, so every phone cuts the same */
  const trim = S => { const D = Object.keys(S.h).map(k => k.split(" ")[1]).sort(), min = D.length ? plus(D[D.length - 1], 1 - KEEP) : ""; Object.keys(S.h).forEach(k => { if (k.split(" ")[1] < min) delete S.h[k]; }); Object.keys(S.r).forEach(k => { if (!S.h[k]) delete S.r[k]; }); return S; };
  const str = x => JSON.stringify(x), first_ = (a, b) => !a ? b : !b ? a : a.t !== b.t ? (a.t < b.t ? a : b) : str(a) <= str(b) ? a : b, keys = (a, b) => [...new Set(Object.keys(a).concat(Object.keys(b)))];
  function merge(A, B){
    if (!B || B.id !== A.id) return A; const N = {id:A.id, h:{}, r:{}, q:{}}; keys(A.h, B.h).forEach(k => { const x = first_(A.h[k], B.h[k]); N.h[k] = {v:x.v, k:x.k, t:x.t}; });      /* the first one of a day is the one: whoever haunts from two phones haunts once */
    keys(A.r, B.r).forEach(k => { const a = A.r[k], b = B.r[k]; if (!a || !b){ N.r[k] = Object.assign({}, a || b); return; } const s = [a.s, b.s].filter(Boolean), w = a.t !== b.t ? (a.t > b.t ? a : b) : a.a >= b.a ? a : b; N.r[k] = {s:s.length ? Math.min(...s) : 0, a:w.a, t:w.t}; });
    keys(A.q, B.q).forEach(k => { const a = A.q[k], b = B.q[k]; N.q[k] = !a ? b.slice() : !b ? a.slice() : a[1] !== b[1] ? (a[1] > b[1] ? a : b).slice() : [Math.max(a[0], b[0]), a[1]]; }); return trim(N);
  }
  /* on the way: by day, everybody without the m, times as thousandths since four in the morning of that day. Forty people and three days have to fit into one room */
  const ANS = ["", "laugh", "sun", "bill", "blow"], z36 = n => Math.round(n).toString(36), n36 = x => typeof x === "string" && /^[0-9a-z]{1,8}$/.test(x) ? parseInt(x, 36) : NaN, DAWNS = new Map(), dawn = d => { if (!DAWNS.has(d)) DAWNS.set(d, four(d)); return DAWNS.get(d); };
  const pack = S => { const D = {}; Object.keys(S.h).sort().forEach(i => { const [x, d] = i.split(" "), z = S.h[i], r = S.r[i], b = dawn(d); (D[d] = D[d] || []).push([x.slice(1), z.v.slice(1), WAYS.findIndex(w => w.k === z.k), z36(z.t - b)].concat(r && r.s ? [z36(r.s - b), ANS.indexOf(r.a), z36(r.t ? r.t - b : 0)] : [])); }); return str([S.id, Object.keys(D).sort().map(d => [d, ...D[d]]), Object.keys(S.q).sort().map(k => [k.slice(1), S.q[k][0], z36(S.q[k][1])])]); };
  const SEVEN = /^[0-9a-z]{7}$/, DATE = /^\d{4}-\d\d-\d\d$/;
  function unpack(text, now){      /* whoever has the key could write anything in there: what does not look right is left out, also a day that is not the day of its own time stamp */
    let a; try { a = JSON.parse(text); } catch (_) { return null; } if (!Array.isArray(a) || typeof a[0] !== "string" || a[0].length > 12) return null; const S = {id:a[0], h:{}, r:{}, q:{}}, L = (x, n) => (Array.isArray(x) ? x : []).slice(0, n), late = (now || Date.now()) + DAY;
    L(a[1], 6).forEach(D => { const [d, ...E] = L(D, 201); if (typeof d !== "string" || !DATE.test(d) || !Number.isFinite(T(d))) return; const b = dawn(d); E.forEach(e => { const [x, v, k, t, s, w, u] = L(e, 7), at = b + n36(t), i = "m" + x + " " + d; if (!SEVEN.test(x) || !SEVEN.test(v) || x === v || !Number.isInteger(k) || !WAYS[k] || !(at < late) || day(at) !== d) return; S.h[i] = {v:"m" + v, k:WAYS[k].k, t:at}; const seen = b + n36(s), said = n36(u); if (seen >= at && seen < b + 400 * DAY && Number.isInteger(w) && ANS[w] !== undefined && said >= 0) S.r[i] = {s:seen, a:ANS[w], t:said ? b + said : 0}; }); });
    L(a[2], 200).forEach(e => { const [x, on, t] = L(e, 3), n = n36(t); if (SEVEN.test(x) && n < 4e12) S.q["m" + x] = [on ? 1 : 0, n]; }); return trim(S);
  }
  const off = (S, x) => !!(S.q[x] && S.q[x][0]);
  const list = (S, D, now) => { const O = new Set(D.out.map(p => man(p.id))), I = new Set(D.inn.map(p => man(p.id))); return Object.keys(S.h).map(k => { const [x, d] = k.split(" "), z = S.h[k], r = S.r[k] || {}; return {id:k, x, d, v:z.v, k:z.k, t:z.t, s:r.s || 0, a:r.a || ""}; }).filter(z => O.has(z.x) && I.has(z.v) && !off(S, z.v) && z.t < now + 10 * MIN).sort((a, b) => b.t - a.t || (a.id < b.id ? -1 : 1)); };
  /* what the ghost says. Only our own words, and only what everybody may know: a pick counts once its game has started */
  function line(k, f, seed){
    const w = WAY(k) || EVEN(k), d = dice(seed + k), p = f && f.pick, own = w.L.slice(), more = []; if (p && WAY(k)){ if (k === "sit") more.push("Your " + p.side + " on " + p.last + "? My seat now."); else if (k === "under") more.push("I hear " + p.last + " reads windows."); else if (k === "shirt") more.push(p.last + " felt that too."); else more.push("Regards to " + p.last + "."); }
    if (f && WAY(k)){ if (f.lead) more.push("First place? Nice target."); else if (f.low) more.push("You look like one of us already."); else if (f.gap === 1) more.push("One hit over the line. I can wait."); else if (f.place && f.of > 3 && f.place === f.safe) more.push("Last one over the line. Slippery up there."); if (f.day) more.push("See you after " + f.day + "."); } const L = more.length && d() < .62 ? more : own; return L[Math.floor(d() * L.length)];
  }

  /* ---------- the sentences in the chat ---------- */
  const LINK = /joinexile\.com\/group\?isle=([0-9A-Za-z]{10})\.([a-z0-9-]{4,24})/, codes = (M, board) => (M || []).filter(m => m && m.kind === "say" && typeof m.id === "number").sort((a, b) => a.id - b.id).map(m => LINK.exec(m.text)).filter(x => x && (!board || x[2] === board)).map(x => board ? x[1] : [x[2], x[1]]).filter((c, i, l) => board ? l.indexOf(c) === i : true);
  const tell = (ghost, victim, code, board) => one(ghost) + " is haunting " + one(victim) + " tonight. joinexile.com/group?isle=" + code + "." + board, full = w => "The jar is full. Everybody gets a pack of cards. joinexile.com/group?pot=" + w;

  /* ---------- the pot. Everything anybody of the group plays from Monday to Monday. How much goes in follows from how many they are and what they did in a usual week before: a little more than that, never out of reach.
     before: their xp from before this week, it stands still all week, so every phone comes to the same number. The server counts xp since the Saturday before DAWN: that is the .3 of a week ---------- */
  const DAWN = "2026-12-28", round = x => x < 1000 ? Math.round(x / 50) * 50 : Math.round(x / 100) * 100, base = n => 230 * Math.pow(Math.max(1, n), .85);
  const goal = (n, before, w) => { const b = base(n), k = Math.round((T(w + "T12:00:00Z") - T(DAWN + "T12:00:00Z")) / DAY / 7), usual = k > 0 && Number.isFinite(before) ? before / (k + .3) * 1.12 : b * .9; return Math.max(100, round(Math.min(b * 3, Math.max(b * .6, usual)))); };
  function pot(r, before, now){
    const w = week(now), L = (r.rows || []).map(x => ({id:x.id, name:x.name, avatar:x.avatar, me:!!x.me, n:Math.max(0, Number(x.points) || 0)})).concat((r.waiting || []).map(x => ({id:x.id, name:x.name, avatar:x.avatar, me:!!x.me, n:0}))).sort((a, b) => b.n - a.n || (a.name < b.name ? -1 : 1)), sum = L.reduce((a, x) => a + x.n, 0), g = goal(L.length, before, w), top = L.length ? L[0].n : 0;
    return {week:w, ends:ends(w), rows:L, sum, goal:g, part:Math.min(1, sum / g), full:sum >= g, best:top ? L.filter(x => x.n === top) : [], none:L.filter(x => !x.n)};
  }
  /* what brings the most today, for one person: the games of the day that are still open, the biggest first. The first game of a day is worth ten more */
  const WORTH = {higher:60, mystery:55, grid:90, wrongguy:50, path:45, huddle:40, blind:30, five:30};
  function help(me, o){
    const P = (me && me.played) || {}, lg = o.lg === "nba" ? ["nba", "nfl"] : ["nfl", "nba"], L = []; Object.keys(WORTH).filter(k => !o.games || o.games.includes(k)).forEach(k => { const open = lg.filter(g => !(P[k] && P[k][g] !== undefined)); if (open.length) L.push({k, lg:open[0], n:WORTH[k], again:open.length < 2}); });
    L.sort((a, b) => (a.again ? 1 : 0) - (b.again ? 1 : 0) || b.n - a.n); const out = L.slice(0, o.most || 3); if (o.streak) out.splice(2, 1, {k:"streak", lg:"", n:15}); return out;
  }

  const API = {sides, stay, words, deal, said, key, id, man, fresh, may, haunt, saw, reply, quiet, off, merge, pack, unpack, list, line, WAYS, WAY, BACK, EVEN, codes, LINK, tell, full, day, turns, week, ends, plus, goal, pot, help, one, last}; root.ISLE = API; if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window === "undefined" ? globalThis : window);
