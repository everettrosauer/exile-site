/* The brain of Awards night (/awards): the awards, the names, the link, and how the ballots are counted. No page in here, so a test can run it with node.
     AW.CATS                    [{k, a, q, s, w, good}]: k never changes (old links point at it), a the award, q the question on the ballot, s the line on its card, w what is said when it is won.
                                0 (champion) and 1 (last place) are no votes: the host taps who it was. good: confetti. The others get a nice hand
     AW.names(list) league(text)   cleaned, no doubles, at most 14 names
     AW.pack(f) -> text, AW.open(text) -> the same thing, or null. A show f:
       {id, yr, by, league, names, cats, w:{0:[i, t], 1:[i, t]}, votes:{i:{t, v:[i, i, null, ..]}}, seal:{g, pos, t, n, res}}
       by: the host, a place in names. w: who won and who came last. votes: one ballot for each name, one place for each award that is voted on. t: seconds, for "the later one counts"
       seal: the show. pos 0 nobody has started it, 1 the curtain, then two steps for each award (the envelope, the winner), AW.end(f) the wall. res: what was in the envelopes when it started,
       so a late ballot never changes a winner in the middle of the show, and every phone opens the same envelopes. g goes up when the host opens the ballots again
       club: {code, sign, by, t} or nothing: the Knockout group somebody started for this league after the show (by: a place in names). The first one counts. It is a tenth part of the link and only there when it is needed
     AW.join(a, b)              what two phones know becomes one, whatever order it comes in: the later ballot of a name, the later pick of the host, the show that is further on
     AW.count(f)                [{k, list:[{i, n}], win:[i, ..], n}] in the order of the show. The most votes win, and a tie is a tie: everybody who has the most gets it.
                                Under three ballots the host breaks it, or two people could never decide anything
   A link is "1" + letters + two letters that check the rest: a link that lost its end in some app says so and does not show half a show. */
(root => {
  "use strict";
  const MIN = 3, MAX = 14, LONG = 16, VOTES = 6, T0 = 1767225600;      /* T0: January 1, 2026. Seconds since then are shorter in a link */
  /* Two rules for a new one: everybody in the league knows at once who is meant, and that one laughs, too. It is about the game, never about the person. Never change a k, never use one again */
  const CATS = [
    [0, 1, "Champion", "Who won the league?", "Won it all. Will mention it until August.", "{n} won it all. The rest of you were there, too.", "Take a picture, {n}. It does not get better than this."],
    [1, 0, "The porcelain throne", "Who came in last?", "Last place. Somebody has to sit there.", "Somebody had to come in last. {n} made it look easy.", "Have a seat, {n}. You earned it."],
    [2, 0, "Worst trade", "Who made the worst trade?", "Gave up a star. Got a potato.", "{n} gave up a star and got a potato.", "Everybody saw it. Nobody stopped {n}."],
    [3, 1, "Luckiest win", "Who got the luckiest win?", "Scored 71. Won anyway.", "{n} scored 71 and won anyway.", "Skill? No. But a win is a win, {n}."],
    [4, 0, "Ghost of the year", "Who never set a lineup?", "Never set a lineup. Boo.", "{n} was last seen on draft day.", "If you can hear us, {n}, knock twice."],
    [5, 0, "Heartbreaker", "Who lost by a hair?", "Lost by one point. Still hurts.", "One point, {n}. One.", "{n} is still waiting for a stat correction."],
    [6, 1, "Waiver hawk", "Who gets every free agent first?", "Up at 3 am. Got him first.", "You were asleep. {n} was not.", "{n} sets an alarm for this."],
    [7, 0, "Biggest talker", "Who talks the most?", "All talk. Then came Sunday.", "{n} would like to say a few words. Of course.", "Somebody cut {n}'s mic."],
    [8, 0, "Auto draft", "Who let the computer draft?", "The computer picked. It picked better.", "{n} thanks the computer. The computer said nothing.", "Best thing {n} did all year was not show up."],
    [9, 1, "The sell job", "Who talks you into bad trades?", "Sold you a bench guy. You said thanks.", "{n} sold you a bench guy and you said thank you.", "Check your pockets. {n} was here."],
    [10, 1, "Best team name", "Who has the best team name?", "Great name. The team, not so much.", "Great name, {n}. The team, not so much.", "{n} worked on the name longer than on the draft."],
    [11, 0, "Bench genius", "Who leaves the points on the bench?", "Left 40 points on it. Again.", "The best team of the league sat on {n}'s bench.", "40 points on the bench, {n}. They looked comfy."],
    [12, 0, "Blames the kicker", "Who blames the kicker first?", "It is never the lineup.", "{n} lost by 30. It was the kicker.", "The kicker says hi, {n}."],
    [13, 1, "Group chat MVP", "Who carries the group chat?", "No titles. All the memes.", "Without {n} this chat is a calendar.", "{n} did not win the league. {n} won the chat."],
    [14, 0, "Trade spammer", "Who sends the most trade offers?", "Twelve offers. Before breakfast.", "{n} wants to know if you saw the offer.", "Declined. Declined. Declined. Congrats, {n}."],
    [15, 1, "Commish of the year", "Who keeps this league alive?", "No pay. No thanks. One trophy.", "No pay, no thanks, one trophy. Here, {n}.", "{n} explained the rules. All of them. Twice."],
    [16, 1, "Comeback kid", "Who came back from nowhere?", "Started 0 and 5. Look at this.", "Everybody gave up on {n} in October. Look at this.", "0 and 5, and then {n} woke up."],
    [17, 0, "Injury magnet", "Who had every injury?", "Full team in September. Crutches by October.", "{n} had a healthy team once. For an hour.", "If {n} drafts you, stretch first."],
    [18, 0, "Dropped him too soon", "Who dropped a star too soon?", "Dropped him Tuesday. He scored 30 Sunday.", "He scored 30 on Sunday, {n}. For somebody else.", "{n} dropped him. The league said thank you."],
    [19, 0, "The 12:59 lineup", "Who changes the lineup at 12:59?", "One minute left. Made it worse.", "{n} had it right at 12:58.", "One minute to kickoff, and {n} had an idea."]
  ].map(([k, good, a, q, s, ...w]) => ({k, good:!!good, a, q, s, w}));
  const byK = new Map(CATS.map(c => [c.k, c])), of = k => byK.get(k) || null, FIRST = [2, 4, 11, 5, 12, 13], isHost = k => k === 0 || k === 1, voted = f => f.cats.filter(k => !isHost(k));

  /* ---------- small tools ---------- */
  const key = n => String(n || "").toLowerCase().trim(), cut = (s, n) => [...s].slice(0, n).join("").trim();
  const clean = n => { const c = cut(String(n || "").normalize("NFC").replace(/[\u2018\u2019]/g, "'").replace(/[^\p{L}\p{M}\p{N} .']/gu, "").replace(/\s+/g, " ").trim(), LONG); return /[\p{L}\p{N}]/u.test(c) ? c : ""; };
  const league = n => { const c = cut(String(n || "").normalize("NFC").replace(/[\u2018\u2019]/g, "'").replace(/[^\p{L}\p{M}\p{N} .'&!?#+-]/gu, "").replace(/\s+/g, " ").trim(), 28); return /[\p{L}\p{N}]/u.test(c) ? c : ""; };
  const hash = s => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.codePointAt(0), 16777619); a ^= a >>> 13; a = Math.imul(a, 1540483477); return (a ^ a >>> 15) >>> 0; };
  const names = l => { const had = new Set(), out = []; (Array.isArray(l) ? l : []).forEach(n => { const c = clean(n); if (!c || had.has(key(c)) || out.length >= MAX) return; had.add(key(c)); out.push(c); }); return out; };
  const stamp = ms => Math.max(1, Math.floor(ms / 1000) - T0), ms = t => (t + T0) * 1000, season = ms => { const d = new Date(ms); return d.getUTCFullYear() - (d.getUTCMonth() < 7 ? 1 : 0); };      /* a season that ends in January belongs to the year before */
  const newId = () => Math.floor(Math.random() * 1679616).toString(36).padStart(4, "0"), end = f => 2 + 2 * f.cats.length;
  /* where the show is: {view:"curtain" | "envelope" | "winner" | "wall", i} */
  const at = (f, pos) => pos >= end(f) ? {view:"wall", i:f.cats.length} : pos < 2 ? {view:"curtain", i:0} : {view:pos % 2 ? "winner" : "envelope", i:pos - 2 >> 1};
  /* fresh awards for the ones that are voted on: none of "not" as long as there are others */
  const pick = (n, not, dice) => { const r = dice || Math.random, no = new Set(not || []), all = CATS.filter(c => !isHost(c.k)).map(c => c.k), l = all.filter(k => !no.has(k)), out = []; while (out.length < n){ const from = l.length ? l : all.filter(k => !out.includes(k)); if (!from.length) break; out.push(from.splice(Math.floor(r() * from.length), 1)[0]); } return out; };
  const order = votes => votes.concat(1, 0);      /* the show ends with the toilet and the cup */

  /* ---------- the link ---------- */
  const AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", AT = new Map([...AB].map((c, i) => [c, i])), enc = new TextEncoder(), dec = new TextDecoder("utf-8", {fatal:true});
  const to64 = s => { const b = enc.encode(s); let o = ""; for (let i = 0; i < b.length; i += 3){ const v = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0); o += AB[v >> 18] + AB[v >> 12 & 63] + (i + 1 < b.length ? AB[v >> 6 & 63] : "") + (i + 2 < b.length ? AB[v & 63] : ""); } return o; };
  const from64 = s => { const b = []; for (let i = 0; i < s.length; i += 4){ const c = [0, 1, 2, 3].map(j => AT.get(s[i + j])); if (c[1] === undefined) return null; const v = c[0] << 18 | c[1] << 12 | (c[2] || 0) << 6 | (c[3] || 0); b.push(v >> 16 & 255); if (c[2] !== undefined) b.push(v >> 8 & 255); if (c[3] !== undefined) b.push(v & 255); } try { return dec.decode(new Uint8Array(b)); } catch (_) { return null; } };
  const check = s => (hash("awards " + s) % 1296).toString(36).padStart(2, "0"), c36 = i => i === null || i === undefined ? "-" : i.toString(36), n36 = (s, top) => { const v = /^[0-9a-z]{1,7}$/.test(s || "") ? parseInt(s, 36) : NaN; return Number.isSafeInteger(v) && v >= 0 && v <= top ? v : null; };
  const ballot = b => b.v.map(c36).join("") + b.t.toString(36), sealed = s => !s ? "" : s.res ? [s.g, s.pos, s.t, s.n].map(x => x.toString(36)).join(".") + "." + s.res.map(l => l.map(x => c36(x.i) + c36(x.n)).join("")).join("-") : s.g ? s.g.toString(36) : "";
  function pack(f){
    const w = [0, 1].filter(k => f.w[k]).map(k => k + c36(f.w[k][0]) + f.w[k][1].toString(36)).join("."), v = Object.keys(f.votes).map(Number).sort((a, b) => a - b).map(i => c36(i) + ballot(f.votes[i])).join(",");
    const body = to64([f.id, (f.yr - 2000).toString(36), c36(f.by), f.league, f.names.join(","), f.cats.map(c36).join(""), w, v, sealed(f.seal)].concat(f.club ? [f.club.code, f.club.sign, c36(f.club.by), f.club.t.toString(36)].join(":") : []).join(";")); return "1" + body + check(body);
  }
  function open(s){
    s = String(s || "").replace(/^#/, "").replace(/[^A-Za-z0-9_-].*$/s, ""); if (s.length < 24 || s.length > 6000 || s[0] !== "1") return null; const body = s.slice(1, -2); if (check(body) !== s.slice(-2)) return null;
    const t = from64(body), p = t === null ? [] : t.split(";"); if (p.length < 9 || p.length > 10 || !/^[a-z0-9]{4}$/.test(p[0])) return null; const yr = n36(p[1], 99), raw = p[4].split(","), who = names(raw), n = who.length; if (yr === null || n < MIN || raw.length !== n || who.some((x, i) => x !== raw[i]) || (p[3] && league(p[3]) !== p[3])) return null;
    const man = c => { const i = n36(c, n - 1); return c && c.length === 1 ? i : null; }, by = man(p[2]), cats = [...p[5]].map(c => parseInt(c, 36)); if (by === null || cats.length < 3 || cats.length > 12 || cats.some(k => !of(k)) || new Set(cats).size !== cats.length || cats.slice(-2).join() !== "1,0") return null;
    const V = cats.length - 2, w = {}, votes = {}; p[6].split(".").forEach(x => { const m = /^([01])([0-9a-z])([0-9a-z]{1,7})$/.exec(x), i = m && man(m[2]), at = m && n36(m[3], 4e9); if (m && i !== null && at) w[m[1]] = [i, at]; });
    p[7].split(",").forEach(x => { const i = man(x[0]), v = [...x.slice(1, 1 + V)], at = n36(x.slice(1 + V), 4e9); if (i === null || votes[i] || v.length !== V || !at) return; const o = v.map(c => c === "-" ? null : man(c)); if (v.some((c, j) => c !== "-" && o[j] === null)) return; votes[i] = {t:at, v:o}; });
    const f = {id:p[0], yr:2000 + yr, by, league:p[3], names:who, cats, w, votes, seal:{g:0, pos:0}}, z = p[8].split("."); if (z.length === 1) f.seal.g = n36(z[0] || "0", 999) || 0; else {
      const [g, pos, at, num] = [n36(z[0], 999), n36(z[1], end(f)), n36(z[2], 4e9), n36(z[3], MAX)], res = String(z[4]).split("-").map(l => (l.match(/../g) || []).map(x => ({i:man(x[0]), n:n36(x[1], MAX)}))); if (g === null || !pos || !at || num === null || res.length !== cats.length || res.some(l => l.some(x => x.i === null || x.n === null))) return null; f.seal = {g, pos, t:at, n:num, res}; }
    const m = p[9] === undefined ? null : /^([a-z0-9]{6,12}):([a-z0-9]{0,8}):([0-9a-z]):([0-9a-z]{1,7})$/.exec(p[9]), cb = m && man(m[3]), ct = m && n36(m[4], 4e9); if (p[9] !== undefined && (!m || cb === null || !ct)) return null; if (m) f.club = {code:m[1], sign:m[2], by:cb, t:ct};
    return f;
  }

  /* ---------- two phones ---------- */
  const later = (a, b, text) => !a ? b : !b ? a : a.t !== b.t ? (a.t > b.t ? a : b) : text(a) >= text(b) ? a : b;
  function join(a, b){
    const votes = {}, w = {}; [...new Set(Object.keys(a.votes).concat(Object.keys(b.votes)))].sort((x, y) => x - y).forEach(i => { votes[i] = later(a.votes[i], b.votes[i], ballot); });
    [0, 1].forEach(k => { const x = a.w[k], y = b.w[k], z = !x ? y : !y ? x : x[1] !== y[1] ? (x[1] > y[1] ? x : y) : x[0] >= y[0] ? x : y; if (z) w[k] = z; });
    const p = a.seal, q = b.seal; let seal; if (p.g !== q.g) seal = p.g > q.g ? p : q; else if (!p.res || !q.res) seal = p.res ? p : q; else { const s = p.t !== q.t ? (p.t < q.t ? p : q) : sealed(Object.assign({}, p, {pos:1})) <= sealed(Object.assign({}, q, {pos:1})) ? p : q; seal = Object.assign({}, s, {pos:Math.max(p.pos, q.pos)}); }      /* two phones started it: the first one did */
    const c = a.club, d = b.club, club = !c ? d : !d ? c : c.t !== d.t ? (c.t < d.t ? c : d) : c.code <= d.code ? c : d;
    return Object.assign({}, a, {votes, w, seal}, club ? {club} : null);
  }

  /* ---------- the count ---------- */
  function tally(f, k){
    if (isHost(k)) return f.w[k] ? [{i:f.w[k][0], n:0}] : []; const j = voted(f).indexOf(k), V = Object.values(f.votes), n = new Map(), mine = f.votes[f.by]; V.forEach(b => { if (b.v[j] !== null && b.v[j] !== undefined) n.set(b.v[j], (n.get(b.v[j]) || 0) + 1); });
    const l = [...n].map(([i, c]) => ({i, n:c})).sort((x, y) => y.n - x.n || x.i - y.i); if (!l.length) return l; const top = l.filter(x => x.n === l[0].n);
    if (V.length < 3 && top.length > 1 && mine && top.some(x => x.i === mine.v[j])) return top.filter(x => x.i === mine.v[j]);
    return l.slice(0, Math.max(3, top.length));
  }
  const seal = (f, t) => ({g:f.seal.g, pos:1, t, n:Object.keys(f.votes).length, res:f.cats.map(k => tally(f, k))});
  const count = f => (f.seal.res || f.cats.map(k => tally(f, k))).map((list, x) => { const top = list.length ? Math.max(...list.map(y => y.n)) : 0; return {k:f.cats[x], list, win:list.filter(y => y.n === top).map(y => y.i), n:top}; });
  /* what is said when it is won. The same on every phone */
  const TIE = ["A tie. We only bought one trophy, so cut it in half.", "Two envelopes were stuck together. They both get it.", "Same votes. Nobody blinked. Everybody wins."];
  const TIES = ["That is not a tie, that is a team photo.", "So many winners. Bring a bigger stage."];
  const say = (f, r) => { const c = of(r.k), h = hash(f.id + r.k); if (!r.win.length) return "The envelope is empty. We are proud of you."; if (r.win.length > 1) return r.win.length > 2 ? TIES[h % 2] : TIE[h % 3]; return c.w[h % c.w.length].replace(/\{n\}/g, f.names[r.win[0]]); };
  /* who takes the most home: [i, how many] or null when everybody has one */
  const most = (f, R) => { const n = new Map(); R.forEach(r => r.win.forEach(i => n.set(i, (n.get(i) || 0) + 1))); const l = [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0]); return l.length && l[0][1] > 1 && (!l[1] || l[1][1] < l[0][1]) ? l[0] : null; };
  root.AW = {CATS, MIN, MAX, LONG, VOTES, FIRST, of, isHost, voted, names, clean, league, key, hash, stamp, ms, season, newId, end, at, pick, order, pack, open, join, seal, count, say, most};
})(typeof window === "undefined" ? globalThis : window);
