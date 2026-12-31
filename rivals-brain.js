/* Chat against chat (/rivals), the brain. Every group plays the same knockout board, so two groups can be compared without a new rule: the score of a chat is its hits divided by its members, and no picks is a zero.
   Nobody's phone knows the other group. Every phone writes only its OWN side into the shared game, from its own answer of the function knockout: how many we are, how many picked, how many hits, what is still open. Never the name of a person, never the id or the code of a group.
     A match   {id, sp:"nfl" | "nba", t, a:side, b:side or null, bd:{board:[name, first, shut, last]}}     times are seconds, hits are counted in halves (a void pick is half a hit)
     A side    {h: a short hash of match and group, n: name, c: a word that draws the same crest, m: members, at: when it came in, u: when that was written down, r:[when, 1] "they ran", w:{board:{k, r}}}
       r       [when, members, picked, halves, open, counted]. The newest one counts, and a counted board beats an open one. Counted twice: the first one
       k       [when, members] of the first look after kickoff. Who was in then counts: kicking out the lazy ones does not help, and a friend who joins late costs nothing
     RV.pack(f) open(text) join(mine, theirs, long) link(f) unlink(hash)                one match, one text: the same match always gives the same text
     RV.rep(answer, now) report(f, "a", rep) corner(group) tag(id, group) seed(CREST.of, group)        what my own phone knows, and which side I am on
     RV.view(f, board, now) cur(f) season(f, now) need(view, "a") line(f, "a" | "b" | null, now)       who leads, what is still possible, and that in words
   The second half is what several pages share: the store, the live link, the card on /group and the row on /knockout. It only runs on a page of ours (AR). */
(function(){
  "use strict";
  const RV = window.RV = {MOST:6, BOARDS:52 /* a room takes 16,000 letters, locked. More boards than this would not fit */}, J = JSON.stringify, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, when = v => int(v, 1.6e9, 4e9), BID = /^[a-z0-9-]{3,32}$/, obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  const hash = RV.hash = s => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.codePointAt(0), 16777619); a = Math.imul(a ^ a >>> 15, 2246822519); a ^= a >>> 13; return (a >>> 0).toString(36); };
  RV.tag = (id, gid) => hash("rivals " + id + " " + gid) + hash(gid + " " + id).slice(0, 3);
  const clean = RV.clean = (t, n) => [...String(t === null || t === undefined ? "" : t).replace(/[\u0000-\u001f\u007f<>\u200b\u200c\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim()].slice(0, n || 30).join("").trim();
  /* The crest of a group is thrown from its id, and the id is nobody's business. So a short word goes round that throws the very same crest (there are 6,912), and nothing can be learned from it. of: CREST.of */
  RV.seed = (of, gid) => { const want = J(of(gid)); for (let i = 0; i < 3e5; i++){ const w = i.toString(36); if (J(of(w)) === want) return w; } return "0"; };

  /* ---------- the text all phones share ---------- */
  const okR = r => r.length === 6 && when(r[0]) && int(r[1], 1, 999) && int(r[2], 0, r[1]) && int(r[3], 0, r[2] * 6) && int(r[4], 0, r[2] * 3) && r[3] + 2 * r[4] <= r[2] * 6 && (r[5] === 0 || r[5] === 1);
  const okB = b => Array.isArray(b) && b.length === 5 && BID.test(b[0]) && clean(b[1], 24) && when(b[2]) && when(b[3]) && when(b[4]) && b[4] >= b[2];
  RV.okR = r => okR(r); RV.okB = b => okB(b);
  const side = (x, bd) => {
    if (!Array.isArray(x) || x.length !== 9) return null; const [h, n, c, m, at, u, rt, ro, w] = x, nm = clean(n); if (typeof h !== "string" || !/^[0-9a-z]{4,12}$/.test(h) || !nm || typeof c !== "string" || !/^[0-9a-z]{1,8}$/.test(c) || !int(m, 1, 999) || !when(at) || !when(u) || !Array.isArray(w)) return null;
    const s = {h, n:nm, c, m, at, u, r:when(rt) ? [rt, ro ? 1 : 0] : [0, 0], w:{}}; w.forEach(q => { if (!Array.isArray(q) || !bd[q[0]] || s.w[q[0]]) return; const [b, kt, km, ...r] = q, o = {k:when(kt) && int(km, 1, 999) ? [kt, km] : null, r:okR(r) ? r : null}; if (o.k || o.r) s.w[b] = o; }); return s;
  };
  RV.ids = f => Object.keys(f.bd).sort((x, y) => f.bd[x][1] - f.bd[y][1] || (x < y ? -1 : 1));
  const out = (s, B) => s ? [s.h, s.n, s.c, s.m, s.at, s.u, s.r[0], s.r[1], B.filter(b => s.w[b]).map(b => { const {k, r} = s.w[b]; return [b, k ? k[0] : 0, k ? k[1] : 0].concat(r || []); })] : 0;
  RV.pack = (f, most) => { const B = RV.ids(f).slice(-(most || RV.BOARDS)); return J([1, f.id, f.sp, f.t, out(f.a, B), out(f.b, B), B.map(b => [b].concat(f.bd[b]))]); };
  RV.open = text => {
    if (typeof text !== "string" || text.length > 30000) return null; let x; try { x = JSON.parse(text); } catch (_) { return null; } if (!Array.isArray(x) || x[0] !== 1 || typeof x[1] !== "string" || !/^[0-9a-z]{6}$/.test(x[1]) || (x[2] !== "nfl" && x[2] !== "nba") || !when(x[3]) || !Array.isArray(x[6])) return null;
    const bd = {}; x[6].forEach(b => { if (okB(b)) bd[b[0]] = [clean(b[1], 24), b[2], b[3], b[4]]; }); const a = side(x[4], bd), b = side(x[5], bd); return a && !(b && b.h === a.h) ? {id:x[1], sp:x[2], t:x[3], a, b, bd} : null;
  };
  RV.newId = () => Array.from({length:6}, () => Math.floor(Math.random() * 36).toString(36)).join("");
  /* me: {gid, name, seed, m} */
  const fresh_ = RV.fresh = (id, me, t) => ({h:RV.tag(id, me.gid), n:clean(me.name) || "The chat", c:me.seed, m:Math.max(1, me.m || 1), at:t, u:t, r:[0, 0], w:{}});
  RV.start = (sp, me, t) => { const id = RV.newId(); return {id, sp:sp === "nba" ? "nba" : "nfl", t, a:fresh_(id, me, t), b:null, bd:{}}; };
  /* says yes. "own": that is the group that asked. "late": another chat was faster */
  RV.accept = (f, me, t) => { const s = fresh_(f.id, me, t); if (f.a.h === s.h) return "own"; if (f.b) return f.b.h === s.h ? "in" : "late"; f.b = s; return "ok"; };

  /* ---------- two phones know something different ---------- */
  const bigger = (x, y) => J(x) > J(y) ? x : y, newer = (x, y, i) => x[i] === y[i] ? bigger(x, y) : x[i] > y[i] ? x : y;
  /* which of two reports is the later one. In the same second: more picks, less open, more hits */
  const later = (x, y) => x[0] - y[0] || x[2] - y[2] || y[4] - x[4] || x[3] - y[3] || x[1] - y[1], rec = (x, y) => !x || !y ? x || y : x[5] !== y[5] ? (x[5] ? x : y) : (later(x, y) >= 0) === !x[5] ? x : y, crowd = (x, y) => !x || !y ? x || y : x[0] === y[0] ? (x[1] >= y[1] ? x : y) : x[0] < y[0] ? x : y;
  const both = RV.both = (x, y) => { const [n, c, m, u] = newer([x.n, x.c, x.m, x.u], [y.n, y.c, y.m, y.u], 3), w = {}; new Set(Object.keys(x.w).concat(Object.keys(y.w))).forEach(b => { const p = x.w[b] || {}, q = y.w[b] || {}; w[b] = {k:crowd(p.k, q.k) || null, r:rec(p.r, q.r) || null}; }); return {h:x.h, n, c, m, at:Math.min(x.at, y.at), u, r:newer(x.r, y.r, 0), w}; };
  /* Two chats said yes in the same second: what the server had counts, so all phones agree. With the long link there is no server, and whoever is in already stays in (long) */
  const seat = (x, y, long) => !x || !y ? x || y : x.h === y.h ? both(x, y) : long ? x : y;
  RV.join = (mine, theirs, long) => { if (!theirs || !mine || mine.id !== theirs.id) return mine || theirs; const bd = {}; [mine, theirs].forEach(f => Object.keys(f.bd).forEach(b => { bd[b] = bd[b] ? bigger(bd[b], f.bd[b]) : f.bd[b]; })); const a = seat(mine.a, theirs.a, long), b = seat(mine.b, theirs.b, long), f = {id:mine.id, sp:long ? mine.sp : theirs.sp, t:Math.min(mine.t, theirs.t), a, b:b && b.h === a.h ? null : b, bd}; return RV.open(RV.pack(f)) || mine; };

  /* ---------- what my own phone knows: an answer of the function knockout (load), boiled down to numbers ---------- */
  const rows = g => (g && g.rows || []).concat(g && g.exile || []), own = r => !!r.picked && !r.penny, hits = r => own(r) ? Number(r.hits) || 0 : 0,      /* Penny picked for somebody who forgot: that saves them in their own group, and here it is still a zero */
    sec = iso => Math.floor(Date.parse(iso) / 1000);
  RV.rep = (s, now) => {
    const g = s && s.group, b = s && s.board; if (!g) return null; const t = s.now ? sec(s.now) : now, q = {gid:g.id, name:clean(g.name), m:Math.max(1, g.players || rows(g).length), t, sp:s.sport === "nba" ? "nba" : "nfl", b:null}; if (!b || !b.first_at) return q;
    const R = rows(g), P = R.filter(own), first = sec(b.first_at), last = Math.max(first, sec(b.last_at || b.first_at)), over = b.status === "final";
    return Object.assign(q, {m:Math.max(1, R.length || q.m), b:[b.id, clean(b.name, 24), first, Math.max(first, sec(b.shut_at || b.last_at || b.first_at)), last], p:P.length, h:Math.round(P.reduce((x, r) => x + hits(r), 0) * 2), o:over ? 0 : P.reduce((x, r) => x + (r.picks || []).filter(k => k.hidden || k.hit === null || k.hit === undefined).length, 0), f:over ? 1 : 0});
  };
  /* writes it into one side. The same numbers again are no news, but once in five minutes they say: we are still here */
  RV.report = (f, k, q, beat) => {
    const s = f[k]; if (!s || !q) return false; const was = RV.pack(f); if (q.t > s.u && (s.n !== q.name || s.m !== q.m || (q.seed && s.c !== q.seed))) Object.assign(s, {n:q.name || s.n, m:q.m, c:q.seed || s.c, u:q.t});
    if (q.b && okB(q.b)){ const [id, ...B] = q.b, w = s.w[id] || {k:null, r:null}, r = [q.t, q.m, q.p, q.h, q.o, q.f]; if (okR(r)){ f.bd[id] = f.bd[id] ? bigger(f.bd[id], B) : B; if (!(w.r && J(w.r.slice(1)) === J(r.slice(1)) && (r[5] || r[0] - w.r[0] < (beat || 300)))) w.r = rec(w.r, r); if (q.t >= B[1]) w.k = crowd(w.k, [q.t, q.m]); s.w[id] = w; } }
    return RV.pack(f) !== was;
  };
  /* our own corner, with names. It never leaves this phone. by: what the average would lose or win without them. Nobody is the worst before one of his picks has missed */
  RV.corner = g => { const R = rows(g), M = R.length, H = R.reduce((x, r) => x + hits(r), 0), by = r => M > 1 ? H / M - (H - hits(r)) / (M - 1) : 0, L = R.map(r => ({r, by:by(r)})).sort((x, y) => y.by - x.by || (own(y.r) ? 1 : 0) - (own(x.r) ? 1 : 0)), low = L.slice().reverse().find(x => x.by < -.004 && (!own(x.r) || (x.r.picks || []).some(k => k.hit === 0))) || null; return {n:M, best:L.length && L[0].by > .004 ? L[0] : null, worst:low, sleep:R.filter(r => !own(r))}; };

  /* ---------- who leads, and what is still possible ---------- */
  RV.cur = f => RV.ids(f).pop() || null;
  /* the numbers of one side on one board: m members, p of them picked, h hits, o picks still open, more: hits the sleepers could still bring, avg, max: the best it can still get, f: counted */
  RV.tally = (s, b, over, shut, now) => { const w = s.w[b] || {}, r = w.r, m = r ? Math.max(w.k ? w.k[1] : r[1], r[2]) : s.m, h = r ? r[3] / 2 : 0, o = r && !over ? r[4] : 0, more = over || now >= shut || (r && r[5]) ? 0 : 3 * (m - (r ? r[2] : 0)); return {m, p:r ? r[2] : 0, h, o, more, avg:h / m, max:(h + o + more) / m, f:!!(r && r[5]), t:r ? r[0] : 0, seen:!!r}; };
  RV.view = (f, b, now) => {
    const B = f.bd[b]; if (!B) return null; const [name, first, shut, last] = B, R = k => f[k] && f[k].w[b] && f[k].w[b].r, done = k => !!(R(k) && R(k)[5]), next = RV.ids(f).some(x => f.bd[x][1] > first && now >= f.bd[x][1]), late = next || now > last + 36 * 3600, over = !!f.b && ((done("a") && done("b")) || late);
    const one = k => f[k] ? RV.tally(f[k], b, over, shut, now) : null;
    const v = {id:b, name, first, shut, last, a:one("a"), b:one("b"), over, on:now >= first && !over, pre:now < first, wait:!over && (done("a") || done("b"))}; v.lead = !v.b ? 0 : Math.sign(Math.round((v.a.h * v.b.m - v.b.h * v.a.m) * 2)); v.safe = v.b && v.on ? v.lead > 0 && v.a.avg > v.b.max + 1e-9 ? "a" : v.lead < 0 && v.b.avg > v.a.max + 1e-9 ? "b" : "" : ""; return v;
  };
  const foe = RV.foe = k => k === "a" ? "b" : "a";
  /* how many more hits this side needs to lead, right now. 0: it does */
  RV.need = (v, k) => { const x = v[k], y = v[foe(k)], gap = y.avg * x.m - x.h; return gap < -1e-9 ? 0 : Math.floor(gap + 1e-9) + 1; };
  RV.season = (f, now) => {
    const S = {L:[], a:0, b:0, ties:0, avg:{a:null, b:null}, best:{a:null, b:null}}, sum = {a:[0, 0], b:[0, 0]}; if (!f.b) return S;
    RV.ids(f).forEach(id => { const v = RV.view(f, id, now); if (!v.over || v.last < f.b.at || (!v.a.seen && !v.b.seen)) return; const w = v.lead > 0 ? "a" : v.lead < 0 ? "b" : ""; if (w) S[w]++; else S.ties++; S.L.push({id, name:v.name, w, a:v.a, b:v.b}); ["a", "b"].forEach(k => { sum[k][0] += v[k].h; sum[k][1] += v[k].m; if (!S.best[k] || v[k].avg > S.best[k].avg) S.best[k] = {avg:v[k].avg, name:v.name}; }); });
    ["a", "b"].forEach(k => { if (sum[k][1]) S.avg[k] = sum[k][0] / sum[k][1]; }); return S;
  };

  /* ---------- in words ---------- */
  RV.num = x => (Math.round(x * 100 + 1e-6) / 100).toFixed(2); const WORDS = "No,One,Two,Three,Four,Five,Six,Seven,Eight,Nine,Ten,Eleven,Twelve".split(","); RV.word = n => WORDS[n] || String(n); const many = (n, one) => RV.word(n) + " more " + one + (n === 1 ? "" : "s");
  RV.unit = f => f.sp === "nba" ? "night" : "week"; RV.ball = f => f.sp === "nba" ? "basketball" : "football";
  /* who has run: "a", "b" or "" */
  RV.ran = f => f.a.r[1] ? "a" : f.b && f.b.r[1] ? "b" : "";
  /* The one sentence under the numbers. me: my side, or null for somebody who only watches. {t: loud, s: under it, mood: "up" "down" "even" ""} */
  RV.line = (f, me, now) => {
    const N = k => f[k] ? f[k].n : "They", X = (t, s, mood) => ({t, s:s || "", mood:mood || ""}), r = RV.ran(f); if (r) return r === me ? X("You ran.", "The white flag is up.", "down") : X(me ? "They ran." : N(r) + " ran.", me ? N(r) + " could not take it." : "It is over.", me ? "up" : ""); if (!f.b) return X("Waiting for their answer", "");
    const b = RV.cur(f), v = b && RV.view(f, b, now); if (!v || (v.over && v.last < f.b.at)) return X("It is on.", "The score starts with the next board."); const y = me ? foe(me) : null, L = v.lead > 0 ? "a" : v.lead < 0 ? "b" : "", gap = L ? RV.num(Math.abs(v.a.avg - v.b.avg)) : "", low = me && v[me];
    if (v.over) return !L ? X("Dead even.", "Nobody goes to the island.", "even") : !me ? X(N(L) + " wins.", "By " + gap + ".") : L === me ? X("You win " + v.name + ".", N(y) + " is on the island.", "up") : X("You lost " + v.name + ".", "Enjoy the island.", "down");
    if (v.wait) return X("Counting.", "Waiting for the last numbers of " + (v.a.f ? N("b") : N("a")) + ".", "");
    if (v.pre){ const all = v.a.p + v.b.p === v.a.m + v.b.m; if (all) return X("Everybody is in.", "Now it is on the players."); if (!me) return X("It is on.", "Most right picks per person wins."); const z = low.m - low.p; return z ? X(z === low.m ? "Nobody has picked." : z === 1 ? "One of you is asleep." : RV.word(z) + " of you are asleep.", "Whoever forgets brings a 0.", "down") : X("Your side is ready.", v[y].p < v[y].m ? RV.word(v[y].m - v[y].p) + " of them " + (v[y].m - v[y].p === 1 ? "is" : "are") + " still asleep." : ""); }
    if (v.safe) return v.safe === me ? X("They can not catch you.", "Start talking.", "up") : me ? X("You can not catch them.", "Start with the excuses.", "down") : X(N(v.safe) + " can not be caught."); const live = v.a.o + v.b.o + v.a.more + v.b.more; if (!live) return X(!L ? "Dead even." : !me ? N(L) + " takes it." : L === me ? "That is a win." : "That is a loss.", "Every pick is done. They count it now.", !L ? "even" : L === me ? "up" : me ? "down" : "");
    if (!L) return X("Dead even.", v.a.h + v.b.h ? "The next hit leads." : "The first hit leads.", "even"); if (!me) return X(N(L) + " leads by " + gap + ".", many(RV.need(v, foe(L)), "hit") + " and it turns."); if (L === me){ const n = RV.need(v, y); return X("You lead by " + gap + ".", n > v[y].o + v[y].more ? "They can only hope for a tie." : many(n, "hit") + " and they lead.", "up"); }
    const n = RV.need(v, me); return n > low.o + low.more ? X("A tie is all you can get.", "Root for it anyway.", "down") : X(many(n, "hit") + " and you lead.", low.o >= n ? low.o + " of your picks are still open." : "Somebody has to wake up the lazy ones.", "down");
  };

  /* ---------- the long link: the whole match in the address, for when there is no live one ---------- */
  const AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", to64 = t => { const b = new TextEncoder().encode(t); let o = ""; for (let i = 0; i < b.length; i += 3){ const v = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0); o += AB[v >> 18] + AB[v >> 12 & 63] + (i + 1 < b.length ? AB[v >> 6 & 63] : "") + (i + 2 < b.length ? AB[v & 63] : ""); } return o; };
  const from64 = s => { const b = []; let v = 0, have = 0; for (const c of s){ const x = AB.indexOf(c); if (x < 0) return null; v = (v << 6 | x) & 0xffffff; have += 6; if (have >= 8){ have -= 8; b.push(v >> have & 255); } } try { return new TextDecoder("utf-8", {fatal:true}).decode(new Uint8Array(b)); } catch (_) { return null; } };
  RV.sealed = text => { const t = to64(text); return "1" + hash(t).slice(-3).padStart(3, "0") + t; }; RV.unsealed = u => { const m = /^#?1([0-9a-z]{3})([A-Za-z0-9_-]{40,})/.exec(String(u || "")); return m && hash(m[2]).slice(-3).padStart(3, "0") === m[1] ? from64(m[2]) : null; };
  RV.link = f => RV.sealed(RV.pack(f, 6)); RV.unlink = u => { const t = RV.unsealed(u); return t ? RV.open(t) : null; };

  /* ================================================================ what the pages share ================================================================ */
  if (!window.AR || !window.EX) return;
  const {el} = EX, {h, btn, ico, store} = AR, KEY = "rivals";
  RV.sec = () => Math.floor(AR.now() / 1000);
  /* what this phone keeps, read again before every change (two tabs):  {m:{id:{t: the packed match, at, gid: my group in it, boss: this phone made it, sent, seen: the boards whose end it has shown}}, wait:{id, u: the address, n: who asked, c: the crest, t, had: my groups before, went: brought back once}}. wait: somebody without a group said yes and is on /knockout to make one */
  /* The shelf: what this phone keeps of one kind of game, and the live link of each. /rivals has one and house wars (/wars) has one. X: who can open, pack, join and link the text. fn in tie: called when somebody else changed something */
  RV.shelf = (KEY, path, X) => {
    const Z = {}, fresh = () => { const s = obj(store.get(KEY)), m = {}; Object.entries(obj(s.m)).forEach(([k, r]) => { const f = r && X.open(r.t); if (f && f.id === k) m[k] = r; }); const w = obj(s.wait); return {v:1, m, wait:typeof w.u === "string" && w.u.startsWith("#") && Date.now() - (w.t || 0) < 14 * 864e5 ? w : null}; };
    const change = fn => { const s = fresh(); fn(s); Object.keys(s.m).sort((x, y) => s.m[y].at - s.m[x].at).slice(14).forEach(k => { delete s.m[k]; }); store.set(KEY, s); return s; };
    Z.all = () => Object.entries(fresh().m).map(([id, r]) => ({id, r, f:X.open(r.t)})).sort((x, y) => y.r.at - x.r.at);
    Z.rec = id => fresh().m[id] || null; Z.of = id => { const r = Z.rec(id); return r ? X.open(r.t) : null; };
    Z.put = (id, o) => change(s => { s.m[id] = Object.assign({at:Date.now()}, s.m[id], o); }); Z.drop = id => { change(s => { delete s.m[id]; }); if (window.ROOM) ROOM.forget(KEY, id); };
    Z.wait = v => { if (v === undefined) return fresh().wait; change(s => { s.wait = v ? Object.assign({t:Date.now()}, v) : null; }); return v; };
    const tied = new Map(), long = id => { const f = Z.of(id); return location.origin + path + (f ? "#" + X.link(f) : ""); };
    Z.tie = (id, fn, room, got) => {
      let x = tied.get(id); if (x && !room){ if (fn) x.fn = fn; return x.Y; } if (x) x.Y.stop(); if (!window.ROOM || !ROOM.on || !Z.rec(id)) return null; let last = Z.rec(id).t; x = {fn, Y:null}; tied.set(id, x);
      x.Y = ROOM.sync({kind:KEY, id, path, room, got, read:() => { const r = Z.rec(id); if (r) last = r.t; return last; }, merge:t => { const g = X.open(t), f = Z.of(id); if (!g || !f || g.id !== id) return; last = X.pack(X.join(f, g)); Z.put(id, {t:last}); }, news:() => { if (tied.get(id) === x && x.fn) x.fn(true); }, long:() => long(id)}); return x.Y;
    };
    Z.untie = id => { const x = tied.get(id); if (x){ x.Y.stop(); tied.delete(id); } }; Z.tied = id => { const x = tied.get(id); return x ? x.Y : null; };
    Z.url = id => { const Y = Z.tied(id), r = window.ROOM && ROOM.on && ROOM.has(KEY, id); return Y ? Y.url() : r ? ROOM.link(path, r) : long(id); };
    /* something changed here: keep it, and send it */
    Z.edit = (id, fn) => { const f = Z.of(id); if (!f) return null; fn(f); const t = X.pack(f), was = Z.rec(id); if (!X.open(t) || t === was.t) return f; Z.put(id, {t}); const Y = Z.tied(id); if (Y) Y.push(); return f; }; return Z;
  };
  Object.assign(RV, RV.shelf(KEY, "/rivals", RV));
  RV.side = (f, gid) => !gid ? null : f.a.h === RV.tag(f.id, gid) ? "a" : f.b && f.b.h === RV.tag(f.id, gid) ? "b" : null;
  const script = src => script[src] || (script[src] = new Promise((ok, no) => { const s = el("script"); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); script[src] = null; no(new Error("no " + src)); }; document.head.append(s); }));
  RV.need_ = async () => { if (!window.CREST) await script("/qr.js"); if (!window.ROOM) await script("/room.js"); };
  const seeds = {}; RV.seedOf = gid => { const had = obj(store.get("rivals_c")); return seeds[gid] = seeds[gid] || (typeof had[gid] === "string" ? had[gid] : (() => { const c = RV.seed(CREST.of, gid); store.set("rivals_c", Object.assign({}, had, {[gid]:c})); return c; })()); };

  /* ---------- what is drawn on three pages: the colors, the crests, the question mark, the burst ---------- */
  const svg = RV.svg = (vb, cls, inner) => { const n = document.createElementNS("http://www.w3.org/2000/svg", "svg"); n.setAttribute("viewBox", vb); n.setAttribute("aria-hidden", "true"); n.setAttribute("focusable", "false"); n.setAttribute("class", cls); n.innerHTML = inner; return n; };
  /* the colors of a side: the strongest color of its crest. Two of the same kind? Then the second one takes its other color, or steps aside */
  const hsl = x => { const n = parseInt(x.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, a = Math.max(r, g, b), i = Math.min(r, g, b), d = a - i, l = (a + i) / 2; return [d ? (a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 228, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l, d]; };
  const hues = c => CREST.of(c).pair.map(hsl).sort((x, y) => y[3] - x[3]).map(x => Math.round(x[0])), far = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b)), SPARE = [228, 27, 196, 268, 168];
  const paint = RV.paint = (a, b) => { const A = a ? hues(a)[0] : 228; let B = 228; if (b){ const L = hues(b); const l = L.find(x => far(x, A) >= 48); B = l === undefined ? SPARE.find(x => far(x, A) >= 70) : l; } else B = SPARE.find(x => far(x, A) >= 48); return [A, B]; };
  /* the ground under a crest is never as loud as the crest: every color becomes one of six quiet ones (hue, saturation, lightness). Two warm ones or twice the same? Then the second side is slate, or clay */
  const CLUB = {slate:[204, 25, 31], clay:[13, 48, 38], bottle:[156, 38, 24], plum:[333, 20, 30], ox:[5, 45, 28], tobacco:[33, 42, 33]}, kin = h => h < 8 || h >= 345 ? "ox" : h < 38 ? "clay" : h < 72 ? "tobacco" : h < 186 ? "bottle" : h < 246 ? "slate" : "plum", WARM = /ox|clay|tobacco/;
  RV.tones = (a, b) => { const [l, r] = paint(a, b), L = kin(l), R = kin(r); return [CLUB[L], CLUB[R === L || (WARM.test(L) && WARM.test(R)) ? L === "slate" ? "clay" : "slate" : R]]; };

  const NAVY = "#0b1d15", quest = RV.quest = () => svg("0 0 120 120", "crest rv-q", '<path d="M60 7Q82 19 106 18V58C106 88 86 105 60 114C34 105 14 88 14 58V18Q38 19 60 7Z" fill="none" stroke="#eee8da" stroke-width="13" stroke-linejoin="round" stroke-dasharray="17 9"/><path d="M60 7Q82 19 106 18V58C106 88 86 105 60 114C34 105 14 88 14 58V18Q38 19 60 7Z" fill="#122a20" stroke="#0b1d15" stroke-width="7" stroke-linejoin="round"/><path d="M43 47c0-11 8-18 18-18 11 0 18 7 18 16 0 13-17 13-17 27M62 90v.1" fill="none" stroke="#fbf6eb" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>');
  const crest = RV.crest = s => s ? CREST.svg(s.c) : quest(), star = (n, r1, r2, x, y) => Array.from({length:n * 2}, (_, i) => { const a = Math.PI * i / n - Math.PI / 2, r = i % 2 ? r2 : r1 * (i % 4 ? .82 : 1); return (x + r * Math.cos(a)).toFixed(1) + " " + (y + r * Math.sin(a)).toFixed(1); }).join("L");
  const SEAL = Array.from({length:44}, (_, i) => { const a = Math.PI * i / 22, r = i % 2 ? 47 : 51; return (60 + r * Math.cos(a)).toFixed(1) + " " + (60 + r * Math.sin(a)).toFixed(1); }).join("L"), VS = '<text x="60" y="73" text-anchor="middle" font-family="ExileHead" font-weight="700" font-size="42" fill="#0e2d20">vs</text>', bang = RV.bang = cls => svg("0 0 120 120", cls || "rv-bang", `<path d="M${SEAL}Z" fill="#d8b779" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/><circle cx="60" cy="60" r="39" fill="none" stroke="#0e2d20" stroke-opacity=".45" stroke-width="1.6"/>${VS}`);      /* a brass seal between the two */

  /* my own answer of the function knockout goes into every match this group is in. True when a number changed */
  RV.tell = s => { const q = RV.rep(s, RV.sec()); if (!q) return false; let any = false; RV.all().forEach(({id, r, f}) => { const k = f.sp === q.sp ? RV.side(f, q.gid) : null; if (!k || RV.ran(f)) return; if (!RV.side(f, r.gid)) RV.put(id, {gid:q.gid}); if (window.CREST) q.seed = RV.seedOf(q.gid); const was = r.t; RV.edit(id, g => RV.report(g, k, q)); if (RV.rec(id).t !== was) any = true; }); return any; };
  /* the matches of one group, the ones that are on first */
  RV.mine = (gid, sp) => RV.all().filter(x => (!sp || x.f.sp === sp) && RV.side(x.f, gid) && !RV.ran(x.f)).sort((x, y) => (y.f.b ? 1 : 0) - (x.f.b ? 1 : 0));

  /* ---------- the doors on two other pages. "group": the card "Challenge another chat", or the score right now. "knockout": one row, and only when a fight is on or a challenge waits.
     s: the answer that page has just painted. It goes into our matches on the way (RV.tell). Nothing in here may ever stop the page it stands on ---------- */
  const $ = EX.$, DOOR = `.rvd{display:grid;gap:10px;margin-top:16px} #g-page .rvd{grid-area:rvd} #k-cols .rvd{order:1;margin:10px 0 14px} @media (min-width:1000px){.gleft:has(>.rvd){grid-template-areas:"groups groups" "head go" "stage stage" "rvd rvd" "race race" "past past" "won won" "do do"}  #k-cols .rvd{max-width:560px}}
.rvd-m{--l:204;--ls:25%;--ll:31%;--r:13;--rs:48%;--rl:38%;position:relative;isolation:isolate;display:grid;grid-template-columns:minmax(0,1fr) 44px minmax(0,1fr);align-items:center;gap:9px 6px;overflow:hidden;padding:13px 12px 12px;border-radius:18px;box-shadow:inset 0 0 0 1px rgba(239,233,223,0.18),0 16px 26px -16px rgba(1,4,2,0.5);color:#f2ece2;text-decoration:none;transition:transform .1s} .rvd-m:active{transform:translateY(4px)} .rvd a:focus-visible,.rvd button:focus-visible{outline:3px solid #efe9df;outline-offset:3px}
.rvd-l,.rvd-r{position:absolute;inset:0;z-index:-1} .rvd-l{background:linear-gradient(180deg,hsl(var(--l) var(--ls) var(--ll)),hsl(var(--l) var(--ls) calc(var(--ll) - 11%)));clip-path:polygon(0 0,57% 0,43% 100%,0 100%)} .rvd-r{background:linear-gradient(180deg,hsl(var(--r) var(--rs) var(--rl)),hsl(var(--r) var(--rs) calc(var(--rl) - 11%)));clip-path:polygon(57% 0,100% 0,100% 100%,43% 100%)}
.rvd-s{display:flex;align-items:center;justify-content:center;gap:7px;min-width:0} .rvd-s.is-r{flex-direction:row-reverse} .rvd-s svg{flex:none;width:clamp(46px,15vw,66px);height:auto;transform:rotate(-6deg);filter:drop-shadow(0 6px 5px rgba(1,4,2,0.27))} .rvd-s.is-r svg{transform:rotate(6deg)} .rvd-s b{font:800 clamp(26px,8.4vw,42px)/1 var(--num);text-shadow:none} .rvd-s.is-up b{color:#cbb590} .rvd-s.is-new b{animation:rvd-new .5s ease-out} @keyframes rvd-new{30%{transform:scale(1.35);filter:brightness(1.8)}} .rvd-m>svg{width:44px;height:44px}
.rvd-t{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:0 10px;padding:10px 12px 10px 14px;border-radius:13px;background:rgba(17,31,25,0.74)} .rvd-t b{display:block;overflow-wrap:anywhere;font:700 1.3rem/1 var(--disp);text-transform:none;text-wrap:balance} .rvd-t small{display:block;margin-top:4px;color:#dad4ca;font:600 .86rem/1.3 var(--ui,ExileText)} .rvd-t .ico{width:22px;height:22px;stroke-width:3} .rvd-o{justify-self:center;display:inline-flex;align-items:center;min-height:44px;color:#cdc5b8;font:700 .92rem/1.2 var(--ui,ExileText);text-underline-offset:4px}
.rvd-m.is-row{grid-template-columns:76px minmax(0,1fr) auto;gap:10px;min-height:60px;padding:5px 14px 5px 8px;border-radius:16px} .rvd-m.is-row .rvd-c{display:flex} .rvd-c svg{width:46px;height:46px;transform:rotate(-6deg);filter:drop-shadow(0 4px 4px rgba(1,4,2,0.24))} .rvd-c svg+svg{margin-left:-15px;transform:rotate(6deg)} .is-row .rvd-t{grid-column:auto;display:block;padding:0;background:none;text-shadow:none} .is-row .rvd-t b{font-size:1.16rem} .is-row .rvd-t small{margin-top:3px;color:#e8e2d8} .is-row .rvd-l,.is-row .rvd-r{filter:brightness(.78)} .rvd-g{padding:12px 14px;border-radius:11px;background:linear-gradient(#efe9df,#efe9df);box-shadow:none;color:#172920;font:700 1.12rem/1 var(--disp);text-transform:none;white-space:nowrap} .rvd-x{display:grid;place-items:center;width:44px;height:44px;margin-right:-6px;padding:0;border:0;border-radius:11px;background:rgba(17,31,25,0.5);color:#f2ece2;cursor:pointer}
html.big-text .rvd-m.is-row{grid-template-columns:76px minmax(0,1fr)} html.big-text .rvd-m.is-row>:nth-child(5){grid-column:2;justify-self:start} html.calm .rvd *{animation:none!important} @media (prefers-reduced-motion:reduce){.rvd *{animation:none!important}}`;
  RV.dye = (n, a, b) => { const [l, r] = RV.tones(a, b); Object.entries({"--l":l[0], "--ls":l[1] + "%", "--ll":l[2] + "%", "--r":r[0], "--rs":r[1] + "%", "--rl":r[2] + "%"}).forEach(([k, v]) => n.style.setProperty(k, v)); return n; };
  let D = null, shown = "", had = {};
  function door(){
    const {page, s} = D, K = page === "knockout", g = s.group, sp = s.sport === "nba" ? "nba" : "nfl", at0 = RV.sec(), w = RV.wait(), L = g ? RV.mine(g.id, K ? sp : "").filter(x => x.f.b || (!K && x.r.sent)) : []; let n = $("rvd"); const wars = window.WAR && g ? WAR.rows(g.id, K ? sp : "", D.next) : [], redraw = () => { try { door(); } catch (_) {} };      /* house wars this group is in (wars-brain.js): a row each, above the fights */
    /* one card is enough here: the one with games on, else the newest */ const run = x => { const b = RV.cur(x.f), v = x.f.b && b && RV.view(x.f, b, at0); return v && v.on ? 1 : 0; }, many = L.length; L.sort((x, y) => run(y) - run(x)).splice(1);
    L.forEach(x => RV.tie(x.id, redraw)); wars.forEach(x => WAR.tie(x.id, redraw)); const lazy = K && s.me && s.board && s.board.status === "open" && !(s.me.picks || []).length;
    const V = L.map(({id, f}) => { const k = RV.side(f, g.id), o = foe(k), b = RV.cur(f), v = f.b && b ? RV.view(f, b, at0) : null, ok = v && !(v.over && v.last < f.b.at), t = RV.line(f, k, at0), num = x => !ok ? "" : v.pre ? v[x].p + "/" + v[x].m : RV.num(v[x].avg); return {id, on:!!(ok && v.on), pre:!!(ok && v.pre), url:RV.url(id), a:f[k], b:f[o], x:num(k), y:num(o), up:!ok || v.pre || !v.lead ? "" : (v.lead > 0 ? "a" : "b") === k ? "l" : "r", t:!f.b ? "Waiting for their answer" : lazy ? "You vs " + f[o].n : t.t, s:!f.b ? "The moment they say yes, it starts." : lazy ? "You are a zero until you pick." : (f.sp === sp ? "" : f.sp === "nba" ? "NBA. " : "NFL. ") + t.s}; });
    const at = $(K ? "k-head" : V.some(x => x.on) || wars.some(x => x.on || x.hush) ? "g-stage" : "g-race"), late = !K && at && at.id === "g-race"; if (!at) return;      /* games on? Then the score stands right under the stage */
    const sig = J([page, late, many, (s.me && s.me.picks || []).length, g && [g.id, g.name], w, wars, V.map(x => [x.url, x.a.n, x.a.c, x.b && [x.b.n, x.b.c], x.x, x.y, x.up, x.t, x.s])]); if (n && shown === sig && n.isConnected) return; shown = sig;
    if (!$("rvd-css")){ const c = el("style", null, DOOR); c.id = "rvd-css"; document.head.append(c); } const has = document.activeElement, back = n && n.contains(has) ? [...n.querySelectorAll("a,button")].indexOf(has) : -1; if (!n){ n = el("section", "rvd"); n.id = "rvd"; n.setAttribute("aria-label", "Chat against chat"); }
    const half = () => [el("i", "rvd-l"), el("i", "rvd-r")], text = (b, t, more) => h("span", "rvd-t", h("span", "", el("b", null, b), t ? el("small", null, t) : null), more || null), link = (href, cls, a, b, ...k) => { const x = RV.dye(h("a", "rvd-m " + cls, ...half(), ...k), a && a.c, b && b.c); x.href = href; return x; }, sideOf = (x, num, cls) => { const q = h("span", "rvd-s " + cls, crest(x), el("span", "sr", x && x.n ? x.n + " " : "")); if (num) q.append(el("b", null, num)); return q; };
    const cards = V.map(x => { const was = had[x.id] || {}, a = K ? link(x.url, "is-row", x.a, x.b, h("span", "rvd-c", crest(x.a), crest(x.b), el("span", "sr", x.a.n + " vs " + x.b.n + ". ")), text(x.t, (x.x && !lazy && !x.pre ? x.x + " to " + x.y + ". " : "") + x.s), ico("next")) : link(x.url, "", x.a, x.b, sideOf(x.a, x.x, "is-l" + (x.up === "l" ? " is-up" : "") + (was.x && was.x !== x.x ? " is-new" : "")), bang("rvd-b"), sideOf(x.b, x.y, "is-r" + (x.up === "r" ? " is-up" : "") + (was.y && was.y !== x.y ? " is-new" : "")), text(x.t, x.s, ico("next"))); had[x.id] = x; return a; });
    cards.unshift(...wars.map(x => WAR.card(x))); if (w) cards.unshift(w_(w, g, K, half, text)); if (!K) cards.push(V.length ? (() => { const a = el("a", "rvd-o", many > 1 ? "All " + many + " fights" : "Challenge another chat"); a.href = "/rivals?g=" + encodeURIComponent(g.id); return a; })() : link("/rivals?go=1&g=" + encodeURIComponent(g.id), "is-first", {c:RV.seedOf(g.id)}, null, sideOf({c:RV.seedOf(g.id)}, "", "is-l"), bang("rvd-b"), sideOf(null, "", "is-r"), text("Challenge another chat", "Most right picks per person wins. The losers get the island.", ico("next")))); if (!K && !wars.length){ const a = el("a", "rvd-o", "More than two chats? House wars"); a.href = "/wars?g=" + encodeURIComponent(g.id); cards.push(a); }
    if (!cards.length) return n.remove(); n.replaceChildren(...cards); if (late ? n.nextElementSibling !== at : n.previousElementSibling !== at) late ? at.before(n) : at.after(n); if (back >= 0){ const x = n.querySelectorAll("a,button")[back]; if (x) x.focus({preventScroll:true}); }
  }
  const way = (w, g) => (w.p === "/wars" ? w.p : "/rivals") + (w.u === "#go" ? "?go=1&g=" + encodeURIComponent(g.id) : w.u);
  /* somebody called you out (or you wanted to call somebody out), and you left to make a group first */
  function w_(w, g, K, half, text){
    const mine_ = w.u === "#go", W = w.p === "/wars", then = W ? "Then your crest goes on the wall." : "Then it's on.", me = g && {c:RV.seedOf(g.id)}, c = mine_ ? me : {c:/^[0-9a-z]{1,8}$/.test(w.c) ? w.c : "4f"}, n = RV.dye(h(g ? "a" : "div", "rvd-m is-row", ...half(), h("span", "rvd-c", crest(c), mine_ ? quest() : crest(me)), text(mine_ ? (W ? g ? "Now hang up your crest" : "First your own house" : g ? "Now call them out" : "First your own chat") : (RV.clean(w.n) || "The wall") + (g ? " is waiting" : " called you out"), g ? g.name + (W ? " needs to be on that wall." : " is up. Get in there.") : (K && !(D.s.me && (D.s.me.picks || []).length) ? "Pick 3 and start your group. " : K ? "Now start your group down here. " : "Start your group. ") + then)), c && c.c, !mine_ && me && me.c);
    if (g){ n.href = way(w, g); n.append(el("span", "rvd-g", "Step in")); } else { const x = btn("", "rvd-x", () => { RV.wait(null); door(); }); x.setAttribute("aria-label", "Not now"); x.append(ico("x")); n.append(x); } return n;
  }
  /* the group is there: back to the fight, once, as soon as nothing else is open on this page */
  const onward = left => { const w = RV.wait(), g = D.s.group; if (!w || w.went || !g || (w.had || []).includes(g.id)) return onward.on = 0; if (hold.n || document.hidden || AR.open() || AR.busy || document.querySelector(".boom")){ if (left) setTimeout(onward, 900, left - 1); else onward.on = 0; return; } RV.wait(Object.assign({}, w, {went:1})); location.href = way(w, g); };
  /* ... and not while the phone's own share sheet is up: the link of the new group goes into the chat right now, and no page may walk away under it */
  const hold = () => { const own = navigator.share; if (hold.on || !own) return; hold.on = 1; hold.n = 0; try { navigator.share = async d => { hold.n++; try { return await own.call(navigator, d); } finally { hold.n--; } }; } catch (_) {} };
  RV.door = async (page, s, all) => {
    if (RV.wait()) hold(); if (!s) return; const war = Object.keys(obj(obj(store.get("wars")).m)).length > 0, L = [].concat(s, Object.values(all || {})).filter(x => x && x.group); D = {page, s, next:{}}; L.forEach(x => { if (x.next) D.next[x.sport === "nba" ? "nba" : "nfl"] = x.next.name; }); if (page === "knockout" && !RV.wait() && !(s.group && (war || RV.mine(s.group.id).length))){ const n = $("rvd"); if (n) n.remove(); shown = ""; return; } if (page === "group" && !s.group) return;
    try { await RV.need_(); if (war && !window.WAR) await script("/wars-brain.js"); if (D.s !== s) return; L.forEach(x => { RV.tell(x); if (window.WAR) WAR.tell(x); }); door(); if (RV.wait() && !onward.on){ onward.on = 1; setTimeout(onward, 1600, 400); } } catch (_) {}
  };
})();
