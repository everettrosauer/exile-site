/* Tonight: a knockout for one night. One link, everybody picks three, nobody signs up, the last one does whatever the host wrote on the sign. This is the brain: which cards lie on the table, the text of
   the link, how two phones become one table, who is ahead and who is out. No page in here, so a test runs it with node (tests/tonight/brain.mjs). tonight.js draws, tonight-scene.js is the crane.
   A table  {id, by, w:[words, r], m:{who:{n, x, l, r, g}}, n:{"2026-12-30":{t, c:["nba-2026-12-30.m18", ...], p:{who:[["nba-2026-12-30.m18a", ...], t, r]}}}, h:{"2026-12-29":[last, first]}}
              by  who opened it. w: what the last one has to do, r says how often it was changed (the larger one counts, everywhere)
              m   who sits there: n name, x the head (the same one as in the other link games), l what it wears, g 1 gone
              n   the nights, the newest three: c the cards that lie there, p what everybody took and the minute they locked it in. None yet: people have seats already, the first one who picks brings the cards
              n.o 1: a finished night that runs again, right now (tonight-old.js). n.g: [when, who], the start somebody pressed: the time in ms and everybody who was in then. Nobody comes in after that
              n.z {who: [at whom, at whom, ...]}: tomatoes, in the order they were thrown (tonight-toss.js). A list only ever grows, so the longer one counts
              n.u "2026-12-29": double or nothing. The bill of that night is at stake in this quick round. n.v: the round is over, and this is who had the bill before (1: they were not in, so nothing happened to it)
              h   how old nights ended. Every phone works that out from the same results, so all of them write the same. A quick round has a key of its own: q and the ten seconds it was started in
              b   the bills: b["2026-12-29"] = [words, who stamped it, changes] and, once somebody played for it, how many times and whose it is now
     TNB.deal(boards, now, lg) -> {d, c, L:[{r, l}]} or null       ten cards of the next evening that still has some: stars first, never the same man twice, four from one game at most, in the order they start
     TNB.table(id, by, d, c, now)  without d: seats for tomorrow, the cards come later (night)   sit(T, who, {n, x, l})  leave(T, who)  lock(T, who, d, picks, now)  sign(T, words)  night(T, d, c, now, old)  start(T, d, at)
     TNB.score(T, d, find, now, me) -> {men:[{k, n, x, l, picks:[{r, s, l, res, hid, v}], hits, left, t, house, safe, gone}], in, over, last, first, live}      best one first. find(r) gives the line for a card
     TNB.toss(T, d, who, at)  ammo(T, d, who, hits)  mud(T, d) -> {at whom: [{id, k, i}]}      three tomatoes a night, one more for every hit, six at most. Only somebody who has locked in throws, and gets hit
     TNB.stake(T, q, d)  may(T, d)  whose(T, d)  times(T, d)  much(words, n)      double or nothing: quick round q is about the bill of d. ended() does the rest
     TNB.past(T)  key(T, d)  eve(key)      the history: its keys from old to new, the key of a night, the evening it was
     TNB.join(a, b)  pack(T)  link(T)  open(text)       pack: the text of a live link. link: short, for an address, only the newest night. open reads both. The same end in whatever order things come in. Nothing in a link is believed
   The rules. A hit is one, a game without a result is a half. Fewest hits is out. Same number: whoever locked in later is out, so there is always exactly one. One person alone plays Penny, the coin of the house. */
(root => {
  "use strict";
  /* what the last one may have to do. The number of each one stands in links that are out there (/tonight?last=1): only add at the end. For every one there is a picture, og/tonight/<number>.jpg */
  const SIGNS = ["does the dishes", "sings on video", "cooks for everybody", "drives everybody home", "calls Grandma", "does 50 push ups", "eats a lemon", "cleans up after", "gets a new profile pic", "talks like a pirate", "posts a crying selfie", "carries all the bags", "sleeps on the couch", "walks the dog", "wears pink tomorrow", "gets exiled"];
  const MEN = 12, CARDS = 10, NIGHTS = 3, OLD = 20, ROUNDS = 16, TOMS = 6, TIMES = [1, 2, 4], MIN = 6e4, NY = new Intl.DateTimeFormat("en-CA", {timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit"});
  const dayOf = at => NY.format(new Date((typeof at === "number" ? at : Date.parse(at)) - 4 * 36e5)), minute = now => Math.floor(now / MIN), isDay = d => /^20\d\d-\d\d-\d\d$/.test(d), isRound = d => /^q\d{9}$/.test(d), isWho = k => typeof k === "string" && /^[a-z0-9]{4,8}$/.test(k), isCard = r => typeof r === "string" && /^[a-z0-9-]{4,24}\.[a-z]?\d{1,3}$/.test(r), isPick = r => typeof r === "string" && /[ab]$/.test(r) && isCard(r.slice(0, -1));
  const obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, int = (v, top) => Number.isInteger(v) && v >= 0 && v <= top ? v : 0, sorted = o => Object.keys(o).sort();
  const clean = (n, max) => { const c = [...String(n === null || n === undefined ? "" : n).normalize("NFC").replace(/[\u2018\u2019]/g, "'").replace(/[^\p{L}\p{M}\p{N} .,'!?]/gu, "").replace(/\s+/g, " ").trim()].slice(0, max || 14).join("").trim(); return /[\p{L}\p{N}]/u.test(c) ? c : ""; };
  const dice = words => { let a = 2166136261; for (const c of String(words)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* ---------- the cards ---------- */
  const free = (l, now) => Date.parse(l.starts) > now + 2 * MIN && !l.now && !l.off && !l.result;
  function deal(boards, now, lg){
    const all = []; (boards || []).forEach(b => { if (b.status !== "open" || (lg && b.league !== lg)) return; (b.lines || []).concat(b.more || []).forEach((l, i) => { if (free(l, now)) all.push({r:b.id + "." + l.id, l, i, d:dayOf(l.starts), g:l.game, at:Date.parse(l.starts)}); }); });
    const days = [...new Set(all.map(x => x.d))].sort(), d = days.find(d => new Set(all.filter(x => x.d === d).map(x => x.l.who || x.l.label)).size >= 5); if (!d) return null;
    const L = all.filter(x => x.d === d && isCard(x.r)).sort((a, b) => a.i - b.i || (a.r < b.r ? -1 : 1)), games = [...new Set(L.map(x => x.g))], out = [], men = new Set(); let team = 0;
    for (let turn = 0; turn < 4 && out.length < CARDS; turn++) for (const g of games){ if (out.length >= CARDS) break; const x = L.find(x => x.g === g && !out.includes(x) && !men.has(x.l.who || x.l.label) && (x.l.kind === "prop" || team < 2)); if (!x) continue; if (x.l.kind !== "prop") team++; men.add(x.l.who || x.l.label); out.push(x); }
    out.sort((a, b) => a.at - b.at || a.i - b.i || (a.r < b.r ? -1 : 1)); return out.length < 5 ? null : {d, c:out.map(x => x.r), L:out.map(x => ({r:x.r, l:x.l}))};
  }

  /* ---------- the table ---------- */
  /* t of a night is the minute it was laid out, and always later than every night before it: the newest one is the one people play, whatever its date says */
  const table = (id, by, d, c, now) => ({id, by, w:["", 0], m:{}, n:d ? {[d]:{t:minute(now), c:c.slice(0, CARDS), p:{}}} : {}, h:{}, b:{}});
  const seated = T => sorted(T.m).filter(k => !T.m[k].g), full = T => seated(T).length >= MEN;
  const sit = (T, k, o) => { const was = T.m[k]; if (!was && full(T)) return false; const m = {n:clean(o.n) || "Friend", x:String(o.x || "").slice(0, 8), l:look(o.l)}, same = was && !was.g && JSON.stringify([was.n, was.x, was.l]) === JSON.stringify([m.n, m.x, m.l]); if (!same) T.m[k] = Object.assign(m, {r:was ? was.r + 1 : 0, g:0}); return true; };
  const leave = (T, k) => { if (T.m[k]) T.m[k] = Object.assign({}, T.m[k], {g:1, r:T.m[k].r + 1}); };
  const lock = (T, k, d, picks, now) => { const N = T.n[d]; if (!N || !T.m[k] || N.g) return false; const p = [...new Set(picks)].filter(isPick).slice(0, 3); if (p.length < 3 || new Set(p.map(r => r.slice(0, -1))).size < 3) return false; const was = N.p[k]; N.p[k] = [p, was ? was[1] : minute(now), was ? was[2] + 1 : 0]; return true; };
  const sign = (T, words) => { T.w = [clean(words, 34), T.w[1] + 1]; };
  /* the history in the order it happened. A real night is over around midnight in New York */
  const when = d => isRound(d) ? +d.slice(1) * 1e4 : Date.parse(d + "T17:00:00Z") + 12 * 36e5, past = T => sorted(T.h).sort((a, b) => when(a) - when(b) || (a < b ? -1 : 1)), eve = d => isRound(d) ? dayOf(when(d)) : d, key = (T, d) => { const N = T.n[d]; return N && N.o ? N.g ? "q" + Math.floor(N.g[0] / 1e4) : "" : d; };
  const byAge = T => Object.keys(T.n).sort((a, b) => T.n[a].t - T.n[b].t || (a < b ? -1 : 1)), trim = T => { const L = byAge(T), real = L.filter(d => !T.n[d].o).pop(), rest = L.filter(d => d !== real);      /* the newest night with real games always stays, however often they play for fun in between */ rest.slice(0, real ? 1 - NIGHTS : -NIGHTS).forEach(d => delete T.n[d]); past(T).filter(d => !isRound(d)).slice(0, -OLD).concat(past(T).filter(isRound).slice(0, -ROUNDS)).forEach(d => delete T.h[d]); sorted(T.b).forEach(d => { if (!T.h[d]) delete T.b[d]; }); return T; };
  const night = (T, d, c, now, old) => { if (!T.n[d]) T.n[d] = Object.assign({t:Math.max(minute(now), ...Object.values(T.n).map(N => N.t + 1)), c:c.slice(0, CARDS), p:{}}, old ? {o:1, g:0} : {}); return trim(T); }, newest = T => byAge(T).pop() || "", start = (T, d, at) => { const N = T.n[d], L = N && sorted(N.p).filter(k => T.m[k] && !T.m[k].g); if (!N || !N.o || N.g || L.length < 2) return false; N.g = [at, L]; return true; };
  const look = l => { const o = obj(l), out = {}; sorted(o).forEach(k => { if (/^[a-z]$/.test(k) && typeof o[k] === "string" && /^[a-z0-9_]{1,16}$/.test(o[k])) out[k] = o[k]; }); return Object.keys(out).length ? out : null; };

  /* ---------- two phones, one table ---------- */
  const text = v => JSON.stringify(v), later = (a, b, r) => !a ? b : !b ? a : r(a) !== r(b) ? (r(a) > r(b) ? a : b) : text(a) >= text(b) ? a : b;
  function join(a, b){
    const T = {id:a.id, by:a.by < b.by ? a.by : b.by, w:later(a.w, b.w, x => x[1]), m:{}, n:{}, h:{}, b:{}};
    [...new Set([...sorted(a.m), ...sorted(b.m)])].sort().forEach(k => { T.m[k] = later(a.m[k], b.m[k], x => x.r); });
    [...new Set([...sorted(a.n), ...sorted(b.n)])].sort().forEach(d => { const x = a.n[d], y = b.n[d]; if (!x || !y){ T.n[d] = x || y; return; } const first = x.t !== y.t ? (x.t < y.t ? x : y) : text(x.c) <= text(y.c) ? x : y, p = {}; [...new Set([...sorted(x.p), ...sorted(y.p)])].sort().forEach(k => { p[k] = later(x.p[k], y.p[k], z => z[2]); }); const z = {}; [...new Set([...sorted(obj(x.z)), ...sorted(obj(y.z))])].sort().forEach(k => { z[k] = later(obj(x.z)[k], obj(y.z)[k], l => l.length); }); T.n[d] = Object.assign({t:first.t, c:first.c, p}, Object.keys(z).length ? {z} : {}, first.o ? Object.assign({o:1, g:!x.g ? y.g || 0 : !y.g ? x.g : x.g[0] !== y.g[0] ? (x.g[0] < y.g[0] ? x.g : y.g) : text(x.g) <= text(y.g) ? x.g : y.g}, x.u || y.u ? {u:!x.u ? y.u : !y.u || x.u < y.u ? x.u : y.u} : {}, x.v || y.v ? {v:later(x.v, y.v, () => 0)} : {}) : {}); });      /* two opened the next night in the same minute: the cards of the earlier one lie there, and picks stay what they are, they name their card */
    [...new Set([...sorted(a.h), ...sorted(b.h)])].sort().forEach(d => { T.h[d] = later(a.h[d], b.h[d], () => 0); const x = later(a.b[d], b.b[d], x => x[2]); if (x) T.b[d] = x; }); return trim(T);
  }
  const tidy = T => { const t = {v:1, id:T.id, by:T.by, w:T.w, m:{}, n:{}, h:{}}; sorted(T.m).forEach(k => { const m = T.m[k]; t.m[k] = {n:m.n, x:m.x, l:m.l, r:m.r, g:m.g}; }); sorted(T.n).forEach(d => { const N = T.n[d], p = {}; sorted(N.p).forEach(k => { p[k] = N.p[k]; }); const z = {}; sorted(obj(N.z)).forEach(k => { z[k] = N.z[k]; }); t.n[d] = Object.assign({t:N.t, c:N.c, p}, Object.keys(z).length ? {z} : {}, N.o ? Object.assign({o:1, g:N.g || 0}, N.u ? {u:N.u} : {}, N.v ? {v:N.v} : {}) : {}); }); sorted(T.h).forEach(d => { t.h[d] = T.h[d]; }); if (sorted(T.b).length){ t.b = {}; sorted(T.b).forEach(d => { t.b[d] = T.b[d]; }); } return t; };
  const pack = T => text(tidy(T));
  /* the long link, for the day when there is no server: the newest night only, cards by their number, in letters an address may hold, and the last ten marks on the wall. About 500 letters for five people */
  function link(T){
    const wall = past(T).slice(-10), of = o => { const x = {}; wall.forEach(d => { if (o[d]) x[d] = o[d]; }); return x; }, H = of(T.h), bills = of(T.b), d = newest(T), N = T.n[d] || {t:0, c:[], p:{}}, b = [...new Set(N.c.map(r => r.split(".")[0]))], num = r => { const i = N.c.indexOf(r.slice(0, -1)); return i < 0 ? r : i + r.slice(-1); };
    const o = [2, T.id, T.by, T.w[0], T.w[1], d, N.t, b, N.c.map(r => { const i = r.indexOf("."); return b.indexOf(r.slice(0, i)) + r.slice(i); }), sorted(T.m).filter(k => !T.m[k].g).map(k => { const m = T.m[k], p = N.p[k]; return [k, m.n, m.x, m.l || 0, m.r].concat(p ? [p[0].map(num).join(" "), p[1] - N.t, p[2]] : []); }), H].concat(N.o ? [[1, N.g || 0].concat(N.u ? [N.u, N.v || 0] : [])] : sorted(bills).length ? [0] : [], sorted(bills).length ? [bills] : []);
    let z = ""; new TextEncoder().encode(text(o)).forEach(c => { z += String.fromCharCode(c); }); return btoa(z).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function wide(s){
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)))); if (!Array.isArray(o) || o[0] !== 2) return null; const [, id, by, w, wr, d, t, b, cs, M, h, old, bill] = o, c = cs.map(r => { const i = r.indexOf("."); return b[+r.slice(0, i)] + r.slice(i); }), m = {}, p = {};
    M.forEach(x => { m[x[0]] = {n:x[1], x:x[2], l:x[3] || null, r:x[4], g:0}; if (x[5]) p[x[0]] = [String(x[5]).split(" ").map(r => /^\d+[ab]$/.test(r) ? c[parseInt(r, 10)] + r.slice(-1) : r), Math.max(0, t + (Number.isInteger(x[6]) && Math.abs(x[6]) < 1e7 ? x[6] : 0)), x[7]]; }); return {v:1, id, by, w:[w, wr], m, n:d ? {[d]:Object.assign({t, c, p}, Array.isArray(old) && old[0] ? {o:1, g:old[1], u:old[2], v:old[3]} : {})} : {}, h, b:bill || {}};
  }
  function open(s){
    let o; try { o = /^\s*\{/.test(s) ? JSON.parse(s) : wide(s); } catch (_) { return null; } o = obj(o); if (o.v !== 1 || !/^[a-z0-9]{6}$/.test(o.id || "") || !isWho(o.by)) return null;
    const T = {id:o.id, by:o.by, w:["", 0], m:{}, n:{}, h:{}, b:{}}, w = Array.isArray(o.w) ? o.w : []; T.w = [clean(w[0], 34), int(w[1], 9999)];
    sorted(obj(o.m)).filter(isWho).slice(0, MEN * 2).forEach(k => { const m = obj(o.m[k]); T.m[k] = {n:clean(m.n) || "Friend", x:/^[a-z0-9]{1,8}$/.test(m.x || "") ? m.x : k, l:look(m.l), r:int(m.r, 9999), g:m.g ? 1 : 0}; });
    sorted(obj(o.n)).filter(isDay).slice(-2 * NIGHTS).forEach(d => { const N = obj(o.n[d]), g = Array.isArray(N.g) && Number.isInteger(N.g[0]) && N.g[0] > 0 && N.g[0] < 9e12 && Array.isArray(N.g[1]) ? [N.g[0], [...new Set(N.g[1].filter(isWho))].sort().slice(0, MEN)] : 0, c = Array.isArray(N.c) ? [...new Set(N.c.filter(isCard))].slice(0, CARDS) : [], p = {}; sorted(obj(N.p)).filter(k => T.m[k]).forEach(k => { const x = Array.isArray(N.p[k]) ? N.p[k] : [], L = Array.isArray(x[0]) ? x[0].filter(isPick).slice(0, 3) : []; if (L.length === 3 && new Set(L.map(r => r.slice(0, -1))).size === 3) p[k] = [L, int(x[1], 1e9), int(x[2], 9999)]; }); const z = {}; sorted(obj(N.z)).filter(k => p[k] && Array.isArray(N.z[k])).forEach(k => { const L = N.z[k].filter(x => isWho(x) && x !== k).slice(0, TOMS); if (L.length) z[k] = L; }); if (c.length) T.n[d] = Object.assign({t:int(N.t, 1e9), c, p}, Object.keys(z).length ? {z} : {}, N.o ? Object.assign({o:1, g:g && g[1].length > 1 ? g : 0}, isDay(N.u) || isRound(N.u) ? Object.assign({u:N.u}, N.v ? {v:isWho(N.v) ? N.v : 1} : {}) : {}) : {}); });
    sorted(obj(o.h)).filter(d => isDay(d) || isRound(d)).slice(-99).forEach(d => { const x = o.h[d]; if (Array.isArray(x) && x.length === 2 && x.every(isWho)) T.h[d] = x.slice(); const y = obj(o.b)[d]; if (T.h[d] && Array.isArray(y) && (y.length === 3 || y.length === 5)) T.b[d] = [clean(y[0], 34), isWho(y[1]) ? y[1] : "", int(y[2], 9999)].concat(TIMES.includes(y[3]) && isWho(y[4]) ? [y[3], y[4]] : []); }); trim(T); return Object.keys(T.n).length || !Object.keys(obj(o.n)).length && Object.keys(T.m).length ? T : null;
  }

  /* ---------- who is ahead ---------- */
  const worth = (l, s) => !l || !l.result ? null : l.result === "void" ? .5 : l.result === s ? 1 : 0, begun = (l, now) => !!l && (Date.parse(l.starts) <= now || !!l.now || !!l.result);
  const penny = (T, d) => { const N = T.n[d], z = dice("penny " + T.id + d), L = N.c.slice(), p = []; while (p.length < 3 && L.length) p.push(L.splice(Math.floor(z() * L.length), 1)[0] + (z() < .5 ? "a" : "b")); return p; };
  function score(T, d, find, now, me){
    const N = T.n[d]; if (!N) return null; const who = sorted(N.p).filter(k => T.m[k] && !T.m[k].g && (!N.g || N.g[1].includes(k))), men = who.map(k => ({k, n:T.m[k].n, x:T.m[k].x, l:T.m[k].l, p:N.p[k][0], t:N.p[k][1]})); if (men.length === 1 && !N.o) men.push({k:"penny", n:"Penny", x:"penny", l:null, p:penny(T, d), t:1e12, house:true});
    men.forEach(m => { m.picks = m.p.map(r => { const l = find(r.slice(0, -1)) || null, s = r.slice(-1), res = worth(l, s); return {r, s, l, res, hid:m.k !== me && !begun(l, now), on:begun(l, now) && res === null, v:l && l.now ? l.now.v : null}; }); m.hits = m.picks.reduce((n, p) => n + (p.res || 0), 0); m.left = m.picks.filter(p => p.res === null).length; m.up = m.picks.reduce((n, p) => n + (p.res !== null ? 0 : p.on && p.l.now && typeof p.l.now.p === "number" ? (p.s === "a" ? p.l.now.p : 1 - p.l.now.p) : .5), 0); });      /* up: how many more to expect. A card that has not started counts half */
    men.sort((a, b) => b.hits - a.hits || b.up - a.up || a.t - b.t || (a.k < b.k ? -1 : 1)); const over = men.length > 1 && men.every(m => !m.left), after = (m, o) => m.t !== o.t ? m.t > o.t : m.k > o.k;      /* m locked in after o */
    men.forEach(m => { const others = men.filter(o => o !== m); m.safe = !over && others.some(o => { const top = o.hits + o.left; return top < m.hits || (top === m.hits && after(o, m)); }); m.gone = !over && men.length > 1 && others.every(o => { const top = m.hits + m.left; return top < o.hits || (top === o.hits && after(m, o)); }); });
    return {men, in:who.length, over, live:men.some(m => m.picks.some(p => p.on)), begun:men.some(m => m.picks.some(p => p.on || p.res !== null)), last:over ? men[men.length - 1] : null, first:over ? men[0] : null};
  }
  /* a night is over: a mark on the wall, and a bill for whoever was last. A quick round counts the same, but only its phone knows when everybody has seen the end: it says so by calling this */
  function ended(T, d, S){
    const N = T.n[d] || {}, q = key(T, d), out = S && S.last && S.last.k; if (!S || !S.over || !q || T.h[q]) return false; T.h[q] = [out, S.first.k]; let own = out !== "penny" && real(T.w[0]);
    /* double or nothing. Whoever has the bill is last again: twice as much, four times at most, then it is enough. Somebody else is last: it is theirs now. Whoever has it was not in the round: nothing happens to it */
    if (N.o && N.u && !N.v){ const x = T.b[N.u], k = whose(T, N.u); if (x && !x[1] && T.m[out] && N.g[1].includes(k)){ N.v = k; own = false; T.b[N.u] = [x[0], "", x[2] + 1, out === k ? Math.min(4, times(T, N.u) * 2) : times(T, N.u), out]; } else N.v = 1; }
    if (own && !T.b[q]) T.b[q] = [T.w[0], "", 0]; trim(T); return true;
  }
  /* the bill of a night: b[d] = [what the sign said that evening, who stamped it (nobody yet: ""), how often it was changed]. Penny never gets one, and nobody can take a photo of "gets exiled". Whoever was last pays with a photo (proof.js), or somebody at the table says it is done */
  const real = w => !!w && w !== "gets exiled";
  const paid = (T, d, k) => { const x = T.b[d]; if (!x || x[1] === (k || "")) return false; T.b[d] = [x[0], k || "", x[2] + 1].concat(x.slice(3)); return true; }, owes = T => past(T).filter(d => T.b[d] && !T.b[d][1] && T.m[whose(T, d)]).map(d => ({d, k:whose(T, d), sign:T.b[d][0], n:times(T, d)}));
  const whose = (T, d) => (T.b[d] || [])[4] || (T.h[d] || [])[0] || "", times = (T, d) => (T.b[d] || [])[3] || 1, open_ = (T, d) => !!(T.h[d] && T.b[d] && !T.b[d][1] && T.m[whose(T, d)] && !T.m[whose(T, d)].g);
  /* double or nothing: quick round q is about the open bill of d */
  const may = (T, d) => open_(T, d) && times(T, d) < 4, stake = (T, q, d) => { const N = T.n[q]; if (!N || !N.o || N.g || N.u || !may(T, d)) return false; N.u = d; return true; };
  /* the words of a sign when it counts more than once: 50 push ups become 100, a lemon becomes two */
  const much = (w, n) => { if (!(n > 1)) return w; const t = n === 2 ? "twice" : n + " times", x = {"sings on video":"sings " + n + " songs on video", "does 50 push ups":"does " + 50 * n + " push ups", "eats a lemon":"eats " + n + " lemons", "cleans up after":"cleans up " + t, "gets a new profile pic":"gets " + n + " new profile pics", "talks like a pirate":"talks like a pirate " + n + " days", "posts a crying selfie":"posts " + n + " crying selfies", "sleeps on the couch":"sleeps on the couch " + n + " nights", "wears pink tomorrow":"wears pink " + n + " days"}[w]; return x || w + " " + t; };
  /* tomatoes */
  const plays = (T, N, k) => !!(k === "penny" || N.p[k] && T.m[k] && !T.m[k].g && (!N.g || N.g[1].includes(k))), ammo = (T, d, k, hits) => { const N = T.n[d]; return N && k !== "penny" && plays(T, N, k) ? Math.max(0, Math.min(TOMS, 3 + Math.floor(hits || 0)) - (obj(N.z)[k] || []).length) : 0; };
  const toss = (T, d, k, at) => { const N = T.n[d]; if (!N || k === at || k === "penny" || !plays(T, N, k) || !plays(T, N, at)) return false; const L = obj(N.z)[k] || []; if (L.length >= TOMS) return false; N.z = Object.assign({}, N.z, {[k]:L.concat(at)}); return true; };
  const mud = (T, d) => { const z = obj((T.n[d] || {}).z), out = {}; sorted(z).forEach(k => z[k].forEach((at, i) => { (out[at] = out[at] || []).push({id:k + i, k, i}); })); return out; };
  const sat = (T, but) => { const d = past(T).filter(d => d !== but).pop(); return d ? T.h[d][0] : ""; };      /* who lost the night before (but: not this one): wears the bag until the next one is over */

  /* three strikes: whoever was last three times without a win in between is exiled, and stays it until they win one. Nothing of it is written down, every phone reads it off the wall and comes to the same answer.
     strikes(T, q): {n:{who: strikes}, out:{who: the night it happened}} after the night q, without q after all of them. isle(T, d): the same while the night d is on. news(T, q): who was sent away by the night q and who came home */
  const strikes = (T, upto) => { const n = {}, out = {}; for (const q of past(T)){ const [z, a] = T.h[q]; n[a] = 0; delete out[a]; if (z !== "penny" && z !== a && !out[z]){ n[z] = (n[z] || 0) + 1; if (n[z] > 2) out[z] = q; } if (q === upto) break; } return {n, out}; };
  const isle = (T, d) => { const L = past(T), i = L.indexOf(key(T, d)); return i < 0 ? strikes(T) : i ? strikes(T, L[i - 1]) : {n:{}, out:{}}; };
  const news = (T, q) => { const L = past(T), i = L.indexOf(q); if (i < 0) return {out:"", back:""}; const a = i ? strikes(T, L[i - 1]).out : {}, b = strikes(T, q).out; return {out:Object.keys(b).find(k => !a[k]) || "", back:Object.keys(a).find(k => !b[k]) || ""}; };

  const TNB = {SIGNS, MEN, CARDS, dayOf, clean, deal, free, table, seated, full, sit, leave, lock, sign, night, start, newest, byAge, join, pack, link, open, score, ended, real, paid, owes, strikes, isle, news, stake, may, whose, times, much, past, key, eve, sat, penny, toss, ammo, mud, TOMS};
  if (typeof module !== "undefined" && module.exports) module.exports = TNB; else root.TNB = TNB;
})(typeof globalThis !== "undefined" ? globalThis : this);
