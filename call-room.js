/* Call it with the whole chat: what goes into the live link of /call, and who gets what for it. Only thinking in here, no page, so a test runs it with node (tests/call/brain.mjs). All of it is window.CR.
     The room N     {id, t0, on, men, ends}. t0: the second it was made, every other time in it counts from there
     on             {lg, g, at, r}: the game the room is at. The later one counts. r: 1 is the replay of a finish, everybody at their own speed
     men            {p: {p, n, x, j, v, off, b, c, f}}: name, face, came in at, a number that grows with every change, left?, points of long ago, calls, replays.
                    A man is only ever written by his own phone, so two people who tap in the same second can never step on each other
     ends           {"n401 a4.385.WSH.p": {o, w, at, up}} how a drive ended (a, h: the points of a stretch in the NBA). Whoever sees it first writes it, once for everybody
   Every phone reads the feed by itself, some 15 seconds later than others. So that all of them end up with the same table:
     1. nobody writes down points. They are counted from the calls and the ends, by the same rules everywhere (table)
     2. two phones that know something else about an end: what really happened beats "the clock ran out" beats "I missed it", then the younger news (better)
     3. a call counts when it was 30 seconds old at the moment the FIRST phone of the room saw the end. That is never later than on the phone of whoever made the call, and it is the same whistle for all
     4. merge takes the larger one of everything, so it does not matter in which order things arrive */
(function(root){
  "use strict";
  const CR = {}, SET = CR.SET = 30, MAX = CR.MAX = 16, KEEP = 30, OLD = 20 * 60;
  const b36 = n => Math.max(0, Math.round(n) || 0).toString(36), un = s => { const n = parseInt(s, 36); return isFinite(n) && n >= 0 ? n : 0; }, big = (a, b) => a > b ? 1 : a < b ? -1 : 0;
  const rng = words => { let a = 2166136261; for (const c of String(words)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };      /* the kit's dice (AR.rng) */
  const LET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"; CR.code = n => Array.from({length:n}, () => LET[Math.floor(Math.random() * LET.length)]).join("");
  const clean = CR.clean = n => String(n || "").replace(/[^\p{L}\p{N} .']/gu, "").replace(/\s+/g, " ").trim().slice(0, 14).trim();
  const PICK = {td:"t", fg:"f", punt:"p", to:"o", a:"a", h:"h", even:"e", more:"m", less:"l"}, KCIP = Object.fromEntries(Object.entries(PICK).map(([k, v]) => [v, k])), WHY = ["", "pick", "pick6", "fum", "fum6", "downs", "miss", "block", "blockp", "safety", "kick", "return", "house", "muff", "none", "clock", "gap"];
  const dk = CR.dk = (lg, g, k) => (lg === "nba" ? "b" : "n") + g + " " + k, lgOf = d => d[0] === "b" ? "nba" : "nfl", num = v => Math.max(0, Math.min(999, Number(v) || 0));

  /* ---------- a room, and what a phone changes in it ---------- */
  CR.sec = (N, ms) => Math.max(0, Math.round(ms / 1000) - N.t0);
  CR.room = (ms, on) => ({id:CR.code(6), t0:Math.floor(ms / 1000), on:{lg:on.lg, g:String(on.g), at:0, r:on.r ? 1 : 0}, men:{}, ends:{}});
  const touch = (N, m, ms) => { m.v = Math.max((m.v || 0) + 1, CR.sec(N, ms)); return m; };
  CR.join = (N, p, who, ms) => { const m = N.men[p] || (N.men[p] = {p, n:"", x:"", j:CR.sec(N, ms), v:0, off:0, b:[0, 0, 0, 0, 0], c:[], f:{}}); m.n = clean(who.n) || m.n || "Somebody"; m.x = String(who.x || m.x || p).replace(/[^\w]/g, "").slice(0, 8); m.off = 0; return touch(N, m, ms); };
  CR.leave = (N, p, ms) => { const m = N.men[p]; if (m){ m.off = 1; touch(N, m, ms); } };
  CR.go = (N, on, ms) => { if (N.on.g === String(on.g) && !N.on.r === !on.r) return false; N.on = {lg:on.lg, g:String(on.g), at:Math.max(N.on.at + 1, CR.sec(N, ms)), r:on.r ? 1 : 0}; return true; };
  /* c: {lg, g, k, t, w:"d" a drive | "w" who wins | "s" how many, p:pick, l:late, n:line} */
  CR.put = (N, p, c, ms) => { const m = N.men[p]; if (!m) return false; const d = dk(c.lg, c.g, c.k), old = m.c.find(x => x.d === d && x.w === c.w), at = CR.sec(N, ms); if (old && old.p === c.p) return false; const x = {d, t:c.t || "", w:c.w, p:c.p, l:num(c.l), n:num(c.n), at}; if (old) Object.assign(old, x); else m.c.push(x); touch(N, m, ms); return true; };
  CR.fin = (N, p, g, r, ms) => { const m = N.men[p], had = m && m.f[g]; if (!m || (had && had.right >= r.right)) return false; m.f[g] = {right:num(r.right), of:num(r.of)}; touch(N, m, ms); return true; };

  /* ---------- how it ended ---------- */
  const rank = e => !e ? -1 : e.w === "gap" ? 0 : e.o === "void" ? 1 : 2, same = (a, b) => !!a && !!b && a.o === b.o && (a.a || 0) === (b.a || 0) && (a.h || 0) === (b.h || 0), word = e => e.o + "." + (e.w || "") + "." + (e.a || 0) + "." + (e.h || 0);
  const better = (a, b) => { const x = rank(a) - rank(b) || a.up - b.up || big(word(a), word(b)); return x >= 0 ? a : b; };
  /* What this phone has to find out in a game: everything somebody called there. Made like the calls of call.js, so CALL.look reads the feed for them. own: what this phone thought last, so a correction is noticed */
  CR.asks = (N, own, lg, g) => { const L = new Map(); Object.values(N.men).forEach(m => m.c.forEach(c => { if (!c.d.startsWith(dk(lg, g, "")) || L.has(c.d)) return; const k = c.d.slice(c.d.indexOf(" ") + 1), q = /^[a-z](\d+)\.(\d+)\./.exec(k), o = own[c.d]; L.set(c.d, {id:"room " + c.d, room:c.d, key:k, t:c.t, q:q ? +q[1] : 0, s:q ? +q[2] : 0, kind:c.w === "d" ? "drive" : "win", i:c.w === "d" ? 0 : +k.slice(1), at:0, out:o ? o.o : null, why:o ? o.w : ""}); })); return [...L.values()]; };
  /* One look at the feed is over. done: what CALL.look found out about the asks. Writes down what is new for the room, true when there was something.
     This phone may be behind: when the room says something else, it only speaks up after it saw its own version twice, and at most twice */
  CR.saw = (N, own, asks, done, ms, over) => {
    const at = CR.sec(N, ms); let news = false; done.forEach(r => { const a = asks.find(x => x.id === r.id); if (!a) return; own[a.room] = {o:r.out, w:r.why || "", a:r.a, h:r.h, n:0, said:(own[a.room] && own[a.room].said) || 0}; });
    asks.forEach(a => {
      const o = own[a.room], e = N.ends[a.room]; if (!o) return; o.n++; if (e && same(o, e)) return;
      if (rank(o) === 0){ const first = Math.min(...Object.values(N.men).flatMap(m => m.c.filter(c => c.d === a.room).map(c => c.at))); if (e || !(over || at - first > OLD)) return; }      /* I missed it. Somebody else may know: say so only when nobody did for 20 minutes */
      if (rank(o) < rank(e) || (rank(o) === rank(e) && (o.n < 2 || o.said > 1))) return;
      if (e && rank(o) === rank(e)) o.said++; const x = {o:o.o, w:o.w, at:e ? Math.min(e.at, at) : at, up:Math.max(at, e ? e.up + 1 : 0)}; if (o.a !== undefined){ x.a = num(o.a); x.h = num(o.h); } N.ends[a.room] = x; news = true;
    }); return news;
  };
  /* What a call is worth now: null while the drive is on */
  CR.judge = (N, c) => { const e = N.ends[c.d]; if (!e) return null; if (e.o === "void") return {out:"void", why:e.w, done:e.at}; if (c.w === "d") return e.at - c.at < SET ? {out:"void", why:"fast", done:e.at} : {out:e.o, why:e.w, done:e.at}; return {out:c.w === "w" ? (e.a > e.h ? "a" : e.h > e.a ? "h" : "even") : e.a + e.h >= c.n ? "more" : "less", why:"", a:e.a, h:e.h, done:e.at}; };

  /* ---------- the points: the ones of call.js (R.fold), in an order that is the same on every phone, on top of what was put away (b) ---------- */
  const worth = (p, l) => root.CALL.worth(p, l);
  function fold(N, m, to){
    let [pts, run, best, right, wrong] = m.b, open = 0; const list = [];
    m.c.map(c => ({c, j:CR.judge(N, c)})).filter(x => { if (!x.j) open++; return x.j; }).sort((x, y) => x.j.done - y.j.done || big(x.c.d + x.c.w, y.c.d + y.c.w)).slice(0, to).forEach(({c, j}) => {
      if (j.out === "void") return void list.push({c, j, got:0, run, void:true}); const ok = j.out === c.p; run = ok ? run + 1 : 0; const x = run >= 5 ? 3 : run >= 3 ? 2 : 1, got = ok ? worth(c.p, c.l) * x : 0; pts += got; ok ? right++ : wrong++; best = Math.max(best, run); list.push({c, j, ok, got, x, run});
    }); return {pts, run, best, right, wrong, of:right + wrong, open, list};
  }
  CR.fold = (N, p) => fold(N, N.men[p]);
  /* Everybody who is in, first to last. Never two in one place: more right, then the longer run, then who was here first */
  CR.table = N => Object.values(N.men).filter(m => !m.off).map(m => Object.assign({p:m.p, n:m.n, x:m.x, j:m.j}, fold(N, m))).sort((a, b) => b.pts - a.pts || b.right - a.right || a.wrong - b.wrong || b.best - a.best || a.j - b.j || big(a.p, b.p));
  /* who wears the crown and who stands on the trap door. Whoever did not have a call yet is safe */
  CR.spots = T => { const L = T.filter(m => m.of), top = T[0] && T[0].pts > 0 ? T[0].p : "", low = L[L.length - 1]; return {top, low:L.length > 1 && low.pts < L[0].pts ? low.p : ""}; };
  CR.gap = (T, p) => { const i = T.findIndex(m => m.p === p), d = i > 0 ? T[0].pts - T[i].pts : 0; return d; };
  CR.behind = d => d < 1 ? "" : "Behind by " + d + ". " + (d < 4 ? "One turnover and you lead." : d < 9 ? "Two good calls and you lead." : "One pick six and you are back.");

  /* ---------- one drive: who said what. Two phones can have two names for it (the feed corrects a clock), so close ones are one drive ---------- */
  const near = (a, b) => { if (a === b) return true; const f = d => /^(\S+) [a-z](\d+)\.(\d+)\.([A-Z]+)\./.exec(d), x = f(a), y = f(b); return !!x && !!y && x[1] === y[1] && x[2] === y[2] && x[4] === y[4] && Math.abs(x[3] - y[3]) <= 20 && a.slice(-1) === b.slice(-1); };
  CR.said = (N, lg, g, k, w) => { const d = dk(lg, g, k); return Object.values(N.men).filter(m => !m.off).map(m => ({m, c:m.c.find(c => c.w === w && near(c.d, d))})).filter(x => x.c).sort((a, b) => a.c.at - b.c.at || big(a.m.p, b.m.p)); };
  CR.end = (N, lg, g, k) => { const d = dk(lg, g, k); return N.ends[d] || N.ends[Object.keys(N.ends).sort().find(x => near(x, d))] || null; };
  /* the ends of a game with somebody's call in them, oldest first: [{d, k, e}] */
  CR.ended = N => { const had = new Set(); Object.values(N.men).forEach(m => m.c.forEach(c => { if (N.ends[c.d]) had.add(c.d); })); const L = []; [...had].sort((a, b) => N.ends[a].at - N.ends[b].at || big(a, b)).forEach(d => { if (!L.some(x => near(x.d, d))) L.push({d, lg:lgOf(d), g:d.slice(1, d.indexOf(" ")), k:d.slice(d.indexOf(" ") + 1), e:N.ends[d]}); }); return L; };
  CR.round = (N, d) => {
    const L = []; Object.values(N.men).filter(m => !m.off).forEach(m => { const f = fold(N, m).list.filter(x => near(x.c.d, d)); if (f.length) L.push({p:m.p, n:m.n, x:m.x, at:f[0].c.at, picks:f.map(x => x.c.p), ok:f.some(x => x.ok), void:f.every(x => x.void), fast:f.every(x => x.void) && f[0].j.why === "fast", got:f.reduce((s, x) => s + x.got, 0), run:f[f.length - 1].run, twice:Math.max(...f.map(x => x.x || 1)), five:f.some(x => x.ok && x.run === 5)}); });
    L.sort((a, b) => b.ok - a.ok || b.got - a.got || a.at - b.at || big(a.p, b.p)); const real = L.filter(x => !x.void), yes = real.filter(x => x.ok); return {d, lg:lgOf(d), e:N.ends[d], men:L, real, yes, no:real.filter(x => !x.ok), five:L.filter(x => x.five)};
  };
  const names = (l, me) => { const a = l.map(x => x.p === me ? "you" : x.n), i = a.indexOf("you"); if (i > 0){ a.splice(i, 1); a.unshift("you"); } const s = a.length > 3 ? a.slice(0, 2).join(", ") + " and " + (a.length - 2) + " more" : a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; return s.charAt(0).toUpperCase() + s.slice(1); };
  CR.names = names;
  CR.line = (r, me) => { const y = r.yes, n = r.real; if (!n.length) return r.men.length ? (r.men[0].fast ? "Too close to the whistle. That one is off." : "That one is off. No harm done.") : "Nobody called it."; if (n.length === 1) return y.length ? names(y, me) + " saw it coming." : n[0].p === me ? "You did not see that coming." : n[0].n + " did not see that coming."; if (!y.length) return n.length === 2 ? names(n, me) + " were both wrong." : "Nobody saw that coming."; if (y.length === n.length) return n.length === 2 ? names(y, me) + " saw it coming." : "Everybody saw it coming."; return (y.length === 1 ? "Only " + (y[0].p === me ? "you" : y[0].n) : names(y, me)) + " saw it coming."; };

  /* ---------- Penny: at the table as long as nobody else is. She flips twice, and that is her call ---------- */
  CR.penny = (g, k, w) => { const d = rng("penny calls " + g + " " + k + " " + w), a = d() < .5, b = d() < .5; return w === "d" ? (a ? (b ? "td" : "punt") : b ? "fg" : "to") : w === "w" ? (d() < .05 ? "even" : a ? "a" : "h") : a ? "more" : "less"; };

  /* ---------- two rooms become one ---------- */
  const later = (a, b) => (a.at - b.at || big(a.lg + a.g + a.r, b.lg + b.g + b.r)) >= 0 ? a : b;
  CR.merge = (A, B) => { if (!A || !B || A.id !== B.id) return A || B; const N = {id:A.id, t0:Math.min(A.t0, B.t0), on:later(A.on, B.on), men:{}, ends:{}}; [A, B].forEach(X => { Object.values(X.men).forEach(m => { const o = N.men[m.p]; if (!o || (m.v - o.v || big(man(m), man(o))) > 0) N.men[m.p] = m; }); Object.entries(X.ends).forEach(([d, e]) => { const o = N.ends[d]; N.ends[d] = o ? Object.assign({}, better(o, e), {at:Math.min(o.at, e.at)}) : e; }); }); return N; };
  const man = m => JSON.stringify([m.n, m.x, m.j, m.off, m.b, m.c.map(c => [c.d, c.w, c.p, c.l, c.n, c.at]), Object.entries(m.f).sort((a, b) => big(a[0], b[0])).map(([g, r]) => [g, r.right, r.of])]);
  /* My calls of long ago become one number, so a whole Sunday fits into the link. Only my own phone does that with mine, and only with ends that are ten minutes old: nobody corrects those any more */
  CR.tidy = (N, p, ms) => { const m = N.men[p]; if (!m || m.c.length <= KEEP) return false; const L = fold(N, m).list, now = CR.sec(N, ms), n = Math.min(m.c.length - KEEP + 10, L.filter(x => now - x.j.done > 600).length); if (n < 1) return false; const f = fold(N, m, n), out = new Set(L.slice(0, n).map(x => x.c)); m.b = [f.pts, f.run, f.best, f.right, f.wrong]; m.c = m.c.filter(c => !out.has(c)); touch(N, m, ms); return true; };

  /* ---------- the room as one line of text. The same room always gives the same text. Nothing in a text is believed ---------- */
  CR.pack = N => {
    const men = Object.values(N.men).sort((a, b) => big(a.p, b.p)).slice(0, MAX * 2), D = [...new Set(men.flatMap(m => m.c.map(c => c.d + " " + c.t)))].sort(), G = [...new Set(D.map(d => d.split(" ")[0]).concat(men.flatMap(m => Object.keys(m.f).map(g => g))))].sort(), di = new Map(D.map((d, i) => [d, b36(i)])), gi = new Map(G.map((g, i) => [g, b36(i)]));
    return ["1", N.id, b36(N.t0), (N.on.lg === "nba" ? "b" : "n") + N.on.g + "." + b36(N.on.at) + "." + (N.on.r ? 1 : 0), G.join(","), D.map(d => { const [g, k, t] = d.split(" "); return gi.get(g) + " " + k + (t ? " " + t : ""); }).join(","),
      men.map(m => [m.p, b36(m.v), m.n, m.x, b36(m.j), m.off ? 1 : 0, m.b.map(b36).join("."), m.c.slice().sort((a, b) => a.at - b.at || big(a.d + a.w, b.d + b.w)).map(c => [di.get(c.d + " " + c.t), c.w + PICK[c.p] + c.l, b36(c.at)].concat(c.n ? b36(c.n) : []).join(".")).join(","), Object.entries(m.f).sort((a, b) => big(a[0], b[0])).map(([g, r]) => [gi.get(g), b36(r.right), b36(r.of)].join(".")).join(",")].join("|")).join(";"),
      [...new Set(D.map(d => d.split(" ").slice(0, 2).join(" ")))].filter(d => N.ends[d]).map(d => { const e = N.ends[d]; return [b36(D.findIndex(x => x.startsWith(d + " "))), (e.o === "void" ? "v" : PICK[e.o] || "x") + b36(Math.max(0, WHY.indexOf(e.w || ""))), b36(e.at), b36(e.up - e.at)].concat(e.a !== undefined ? [b36(e.a), b36(e.h)] : []).join("."); }).join(",")].join("~");
  };
  CR.unpack = text => {
    try {
      const f = String(text).split("~"); if (f[0] !== "1" || f.length !== 8 || !/^[0-9A-Za-z]{4,8}$/.test(f[1])) return null; const on = /^([nb])([\w-]{1,20})\.([0-9a-z]+)\.([01])$/.exec(f[3]); if (!on) return null;
      const list = (s, by) => s ? s.split(by) : [], G = list(f[4], ",").filter(g => /^[nb][\w-]{1,20}$/.test(g)), D = list(f[5], ",").map(d => { const [g, k, t] = d.split(" "), x = G[un(g)]; if (!x || !/^[a-z][\w.-]{1,24}$/.test(k) || !/^([A-Z]{2,4})?$/.test(t || "")) throw 0; return {d:x + " " + k, t:t || ""}; });
      const N = {id:f[1], t0:un(f[2]), on:{lg:on[1] === "b" ? "nba" : "nfl", g:on[2], at:un(on[3]), r:+on[4]}, men:{}, ends:{}};
      list(f[6], ";").slice(0, MAX * 2).forEach(s => { const m = s.split("|"); if (m.length !== 9 || !/^(?!toString$|valueOf$)[0-9A-Za-z]{4,8}$/.test(m[0])) throw 0; const b = m[6].split(".").map(un).slice(0, 5); while (b.length < 5) b.push(0);
        const c = list(m[7], ",").slice(0, 120).map(q => { const [i, w, at, n] = q.split("."), d = D[un(i)], z = /^([dws])([tfpoahemlx])(\d{1,3})$/.exec(w); if (!d || !z || !KCIP[z[2]]) throw 0; return {d:d.d, t:d.t, w:z[1], p:KCIP[z[2]], l:+z[3], n:un(n || "0"), at:un(at)}; });
        const r = {}; list(m[8], ",").slice(0, 40).forEach(q => { const [i, a, of] = q.split("."); if (G[un(i)]) r[G[un(i)]] = {right:un(a), of:un(of)}; }); N.men[m[0]] = {p:m[0], v:un(m[1]), n:clean(m[2]) || "Somebody", x:m[3].replace(/[^\w]/g, "").slice(0, 8), j:un(m[4]), off:m[5] === "1" ? 1 : 0, b, c, f:r}; });
      list(f[7], ",").forEach(q => { const [i, o, at, up, a, h] = q.split("."), d = D[un(i)], w = WHY[un(o.slice(1))]; if (!d || w === undefined) throw 0; const e = {o:o[0] === "v" ? "void" : KCIP[o[0]] || "win", w, at:un(at), up:un(at) + un(up)}; if (a !== undefined){ e.a = un(a); e.h = un(h); } N.ends[d.d] = e; }); return N;
    } catch (_) { return null; }
  };

  /* ---------- a face that travels: the same person looks the same on every phone, and no account goes into the room. look is the one of stickers.js, without drawing anything ---------- */
  const look = who => { let h = 2166136261; for (const q of String(who)) h = Math.imul(h ^ q.charCodeAt(0), 16777619) >>> 0; const pick = a => { h = Math.imul(h ^ h >>> 13, 1540483477) >>> 0; return a[(h >>> 5) % a.length]; }, c = pick(["cob", "sky", "vio", "teal", "ice", "cob"]); return {c, f:pick(["ice", "nav", "hot", "vio", "sky"].filter(q => q !== c)), hat:pick(["band", "cap", "back", "beanie", "phones", "beanie", "spin", "west", "phones", "leaf"]), x:pick(["", "", "black", "dots", "specs"])}; };
  CR.look = look; CR.twin = (id, hat) => { const w = look(id), s = q => q.c + q.f + (/^(band|cap|back|beanie|phones|spin|west|leaf)$/.test(hat) ? hat : q.hat) + q.x, want = s(w); for (let i = 0; i < 4000; i++){ const k = "t" + i.toString(36), q = look(k); if (q.c + q.f + q.hat + q.x === want) return k; } return "t" + Math.floor(rng(id)() * 999).toString(36); };
  /* six faces that do not look like anybody who is in already */
  CR.faces = (N, seed, n) => { const men = Object.values(N ? N.men : {}).filter(m => !m.off).map(m => look(m.x)), used = new Set(men.map(q => q.c + q.hat)), worn = new Set(men.map(q => q.hat)), hats = new Set(), out = [], d = rng("faces " + seed); for (let i = 0; i < 900 && out.length < (n || 6); i++){ const k = "f" + Math.floor(d() * 46655).toString(36), q = look(k); if (used.has(q.c + q.hat) || hats.has(q.hat) || (i < 500 && worn.has(q.hat))) continue; hats.add(q.hat); out.push(k); } return out; };
  /* somebody wears that hat already: at this size the hat is what people see */
  CR.taken = (N, x) => { const q = look(x), L = Object.values(N.men).filter(m => !m.off).map(m => look(m.x)); return L.some(o => o.hat === q.hat && (o.c === q.c || L.length < 6)); };
  root.CR = CR;
})(typeof window === "undefined" ? globalThis : window);
