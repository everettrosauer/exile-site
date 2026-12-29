/* The night, the rules (/party): twelve quick calls for a living room, half about the people in it, half about the game and the clock. No page in here, a test can run it alone (tests/party/brain.mjs).
     N = {id, b:[who started it, when], r: the round, m: the people}
       r = {n: which round of this link, s: its own name, k:"nye" | "nfl" | "nba", g:{id, a, h, st, tot} the game or null, q:[12 keys of BANK], x:{place: [what happened, when, 1 when the game said so], e:[1, when] the host called it a night}, mid: midnight where the couch stands. A friend in New York sees the ball drop three hours earlier, but the night is over when it is over on the couch}
       m = {code: {n: the name, j: when they came in, at: when they last said something, r: the name of the round, a:{place: answer}, nt: when the name was changed, z:1 they got up, 2 the host took them off, zt: since when, l: their clothes "h.crown_x.shades", lt: since when}}
     An answer is a number (a place in the list of answers) or the code of a person. NIGHT.merge takes two of these and comes to the same end on every phone, in whatever order things arrive:
     the calls, the name, the chair and the clothes of a person each have their own time. The later word counts, and of two that came in the same moment the one that is larger as a text.
     So the host can take somebody off the couch in the second they call something, and neither gets lost. A phone with the first version of this file knows no nt, zt, l and lt: they count as the oldest there are, and "z" and a time that is one larger (at) tell it the rest.
   /tv may use this file too: NIGHT.unpack(text of the room "night") gives N, NIGHT.table(N, feed) who leads. */
(root => {
  "use strict";
  const YN = ["Yes", "No"], TT = ["@0", "@1"], T3 = ["@0", "Tied", "@1"], MOST = 16, NOBODY = "-";
  /* key, kind (w: which of you, c: yes or no about the room and the clock, g: the football game, b: the basketball game), nights (n: only New Year's Eve, a: every night), question, drawing, more: {o: the answers, r: the rule in party.js that knows it, l:1 something that happens late}
     The key goes into the link: never use one twice, never change what one asks */
  const BANK = [
    ["w01", "w", "a", "Who falls asleep first?", "couch"], ["w02", "w", "n", "Who says next year is our year?", "flag"], ["w03", "w", "n", "Who is still talking about their parlay at midnight?", "pen", {l:1}], ["w04", "w", "a", "Who yells at the TV first?", "tv"], ["w05", "w", "a", "Who says I called it first?", "star"],
    ["w06", "w", "n", "Who texts Happy New Year too early?", "lag"], ["w07", "w", "n", "Who starts the countdown at the wrong time?", "clock", {l:1}], ["w08", "w", "a", "Who asks what the score is while looking at it?", "shades"], ["w09", "w", "a", "Who takes the last slice?", "pizza"], ["w10", "w", "a", "Who explains a rule nobody asked about?", "bot"],
    ["w11", "w", "n", "Who vanishes right before midnight?", "shoe", {l:1}], ["w12", "w", "n", "Who says see you next year and laughs?", "wave", {l:1}], ["w13", "w", "a", "Who gets fired as the DJ?", "note"], ["w14", "w", "a", "Who drops food on the couch first?", "chips"], ["w15", "w", "n", "Who has a New Year's resolution ready?", "pen"],
    ["w16", "w", "n", "Who breaks their resolution before going home?", "bolt", {l:1}], ["w17", "w", "n", "Who hugs everybody at midnight?", "people", {l:1}], ["w18", "w", "a", "Who can't find their phone today?", "lag"], ["w19", "w", "a", "Who shows a video nobody asked for?", "film"], ["w20", "w", "a", "Who blames the refs first?", "flag"],
    ["w21", "w", "a", "Who says there is still time when there is no time?", "clock"], ["w22", "w", "n", "Who dances first?", "shoe"], ["w23", "w", "a", "Who brings up their fantasy team first?", "hat"], ["w24", "w", "a", "Who says one more play and means ten?", "ball"], ["w25", "w", "a", "Who leaves last?", "house", {l:1}],
    ["w26", "w", "a", "Who says I could have caught that?", "ball"], ["w27", "w", "a", "Who stands in front of the TV?", "tv"], ["w28", "w", "n", "Who takes the group photo and cuts somebody off?", "film"], ["w29", "w", "a", "Who sits on the remote?", "couch"], ["w30", "w", "n", "Who sings the loudest at midnight?", "mic", {l:1}],
    ["w31", "w", "a", "Who talks to the coach like he can hear it?", "mic"], ["w32", "w", "a", "Who eats the cold wings at the end?", "wing"],
    ["c01", "c", "n", "Does somebody call their mom at midnight?", "lag", {l:1}], ["c02", "c", "n", "Is everybody still awake at midnight?", "couch", {l:1}], ["c03", "c", "n", "Fireworks outside before midnight?", "fire"], ["c04", "c", "n", "Does somebody write 2026 by mistake tonight?", "pen", {l:1}], ["c05", "c", "n", "Does the stream freeze before the countdown?", "lag"],
    ["c06", "c", "n", "Do we hear the neighbors yell Happy New Year?", "house", {l:1}], ["c07", "c", "a", "Is the pizza gone by halftime?", "pizza"], ["c08", "c", "a", "Does a phone die today?", "lag"], ["c09", "c", "a", "Does somebody show up late and say traffic?", "clock"], ["c10", "c", "n", "Does somebody ask where the year went?", "clock"],
    ["c11", "c", "n", "Does everybody get the countdown right?", "clock", {l:1}], ["c12", "c", "n", "Do we see 2027 glasses tonight?", "shades"], ["c13", "c", "a", "Does a pet steal the show?", "paw"], ["c14", "c", "a", "Does somebody spill something?", "cup"], ["c15", "c", "a", "Do the chips make it to halftime?", "chips"], ["c16", "c", "a", "Does somebody turn the TV off by mistake?", "tv"],
    ["g01", "g", "a", "First touchdown before the end of the 1st quarter?", "ball", {r:"tdq1"}], ["g02", "g", "a", "Who scores first?", "ball", {o:TT, r:"first"}], ["g03", "g", "a", "Who leads at halftime?", "clock", {o:T3, r:"half"}], ["g04", "g", "a", "Who wins it?", "star", {o:TT, r:"win"}], ["g05", "g", "a", "How many points in the game?", "up", {o:["Over #", "Under #"], r:"total"}],
    ["g06", "g", "a", "Does anybody throw a pick?", "ball", {r:"int"}], ["g07", "g", "a", "A field goal from 50 yards or more?", "post", {r:"long", y:2}], ["g08", "g", "a", "Does a quarterback run one in?", "shoe", {r:"qbr"}], ["g09", "g", "a", "A touchdown from 40 yards or more?", "bolt", {r:"big"}], ["g10", "g", "a", "Does anybody go for 2?", "two", {r:"two"}],
    ["g11", "g", "a", "Do we get overtime?", "clock", {r:"ot"}], ["g12", "g", "a", "Points in the last 2 minutes of the half?", "clock", {r:"late"}], ["g13", "g", "a", "How close is it at the end?", "up", {o:["3 or less", "4 to 10", "11 or more"], r:"gap"}], ["g14", "g", "a", "Do both teams get to 20?", "up", {r:"b20"}], ["g15", "g", "a", "The first points are a", "post", {o:["Touchdown", "Field goal", "Safety"], r:"how"}],
    ["b01", "b", "a", "Who wins it?", "star", {o:TT}], ["b02", "b", "a", "Who leads after the 1st quarter?", "ring", {o:T3}], ["b03", "b", "a", "Who leads at halftime?", "clock", {o:T3}], ["b04", "b", "a", "How many points in the game?", "up", {o:["Over #", "Under #"]}], ["b05", "b", "a", "Does anybody score 30?", "fire"], ["b06", "b", "a", "Does a team get to 120?", "up"],
    ["b07", "b", "a", "Do we get overtime?", "clock"], ["b08", "b", "a", "How close is it at the end?", "up", {o:["5 or less", "6 to 14", "15 or more"]}], ["b09", "b", "a", "Does anybody get a triple double?", "two"], ["b10", "b", "a", "Who wins the 4th quarter?", "bolt", {o:T3}],
  ].map(([k, t, w, q, p, m]) => Object.assign({k, t, w, q, p, o:t === "w" ? null : YN}, m)), OF = Object.fromEntries(BANK.map(b => [b.k, b]));

  /* ---------- small things ---------- */
  const text = v => Array.isArray(v) ? "[" + v.map(text).join() + "]" : v && typeof v === "object" ? "{" + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ":" + text(v[k])).join() + "}" : JSON.stringify(v === undefined ? null : v), num = v => Number(v) || 0, obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  const code = n => { const a = new Uint8Array(n || 6); root.crypto.getRandomValues(a); return [...a].map(x => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join(""); }, clean = n => { const t = [...String(n || "").replace(/[^\p{L}\p{M}\p{N} .']/gu, " ").replace(/\s+/g, " ").trim()].slice(0, 12).join("").trim(); return t ? t[0].toLocaleUpperCase("en-US") + t.slice(t[0].length) : ""; };
  const dice = s => { let v = 2166136261; for (const c of String(s)) v = Math.imul(v ^ c.charCodeAt(0), 16777619) >>> 0; return () => { v = v + 0x6D2B79F5 >>> 0; let t = Math.imul(v ^ v >>> 15, 1 | v); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  /* The twelve of a room, thrown with its own dice. New Year's Eve: six about you, three about the game, three about the clock. Any other game: five about you, five about the game, two about the room.
     The first one can be called by somebody who is alone, the ones about people come in between, and the last one happens late and counts double */
  /* dry: no game is known, then it is only about the room */
  function pick(k, seed, dry){
    const R = dice(k + seed), nye = k === "nye", take = (t, n, f) => { const l = BANK.filter(b => b.t === t && (nye || b.w === "a") && (!f || f(b))), out = []; while (out.length < n && l.length) out.push(l.splice(Math.floor(R() * l.length), 1)[0]); return out; }, end = take(R() < .5 && nye ? "c" : "w", 1, b => b.l), not = b => !end.includes(b), few = l => !l.l;
    const lateC = end[0].t === "c", own = nye ? take("w", 3, b => not(b) && b.w === "n") : [], w = own.concat(take("w", (nye ? 6 : 5) - (lateC ? 0 : 1) - own.length, b => not(b) && !own.includes(b) && (nye || few(b)))), c = take("c", (dry ? nye ? 6 : 7 : nye ? 3 : 2) - (lateC ? 1 : 0), b => not(b)), g = dry ? [] : take(k === "nba" ? "b" : "g", nye ? 3 : 5), solo = []; for (let turn = nye; c.length || g.length; turn = !turn) solo.push((turn && c.length || !g.length ? c : g).shift());
    const late = b => b.l ? 1 : 0; w.sort((a, b) => late(a) - late(b)); const out = []; while (solo.length || w.length){ if (solo.length) out.push(solo.shift()); if (w.length) out.push(w.shift()); } return out.concat(end).slice(0, 12).map(b => b.k);
  }
  const round = (k, g, n, seed) => { const s = seed || code(6); return {n:n || 1, s, k, g:g || null, q:pick(k, s, !g), x:{}}; };
  const fresh = (k, g, t, seed) => ({id:code(8), b:["", t], r:round(k, g, 1, seed), m:{}});
  const ask = N => N.r.q.map((k, i) => Object.assign({i, double:i === N.r.q.length - 1}, OF[k])), people = N => Object.keys(N.m).filter(p => !N.m[p].z).sort((a, b) => N.m[a].j - N.m[b].j || (a < b ? -1 : 1)), says = (N, p) => { const m = N.m[p]; return m && m.r === N.r.s ? m.a : {}; };

  /* ---------- two phones become one ---------- */
  const later = (a, b, at) => !a ? b : !b ? a : at(a) !== at(b) ? (at(a) > at(b) ? a : b) : text(a) >= text(b) ? a : b;
  /* c: the Knockout group somebody started for the whole couch when the night was over (club.js), [code, the sign of whoever did it, their code here, when]. The first one counts. Only there when there is one */
  const first = (a, b) => !a ? b : !b ? a : a[3] !== b[3] ? (a[3] < b[3] ? a : b) : text(a) <= text(b) ? a : b, club = v => Array.isArray(v) && /^[a-z0-9]{6,12}$/.test(v[0]) && /^[a-z0-9]{0,8}$/.test(v[1]) && /^[a-z0-9]{0,8}$/.test(v[2]) ? [v[0], v[1], v[2], Math.max(0, Math.min(4e12, Math.round(num(v[3]))))] : null;
  const PARTS = [["at", ["a", "at", "j", "r"]], ["nt", ["n"]], ["zt", ["z"]], ["lt", ["l"]]];
  function one(a, b){
    if (!a || !b) return a || b; const out = {}; PARTS.forEach(([t, keys]) => { const cut = x => { const o = {}; keys.forEach(k => { if (x[k]) o[k] = x[k]; }); return o; }, ta = num(a[t]), tb = num(b[t]), x = cut(a), y = cut(b); Object.assign(out, ta !== tb ? (ta > tb ? x : y) : text(x) >= text(y) ? x : y); if (t !== "at" && (ta || tb)) out[t] = Math.max(ta, tb); });
    return Object.assign({n:"", j:0, at:0, r:"", a:{}}, out);
  }
  function merge(A, B){
    if (!A || !B || A.id !== B.id) return A || B; const m = {}, keys = new Set([...Object.keys(A.m), ...Object.keys(B.m)]); keys.forEach(p => { m[p] = one(A.m[p], B.m[p]); }); let r;
    if (A.r.s === B.r.s){ const x = {}; new Set([...Object.keys(A.r.x), ...Object.keys(B.r.x)]).forEach(i => { x[i] = later(A.r.x[i], B.r.x[i], v => v[1]); }); const mid = Math.max(num(A.r.mid), num(B.r.mid)); r = Object.assign({}, A.r, mid ? {mid} : {}, {g:!A.r.g ? B.r.g : !B.r.g ? A.r.g : text(A.r.g) >= text(B.r.g) ? A.r.g : B.r.g, x}); } else r = A.r.n !== B.r.n ? (A.r.n > B.r.n ? A.r : B.r) : A.r.s > B.r.s ? A.r : B.r;
    const c = first(A.c, B.c); return Object.assign({id:A.id, b:later(A.b, B.b, v => v[1]), r, m}, c ? {c} : null);
  }
  /* ---------- the couch itself: what somebody is called, who gets up, what they wear. t: now ---------- */
  /* clothes as a short text, the five places of the closet. Anything else that somebody writes in there falls out */
  const undress = t => { const o = {}; String(t || "").split("_").forEach(x => { const m = /^([hxnbc])\.([a-z0-9]{1,14})$/i.exec(x); if (m) o[m[1]] = m[2]; }); return o; }, dress = l => ["h", "x", "n", "b", "c"].filter(k => l && typeof l[k] === "string" && /^[a-z0-9]{1,14}$/i.test(l[k])).map(k => k + "." + l[k]).join("_");
  const set = (N, p, k, v, t) => { const m = N.m[p]; if (!m) return false; if (v) m[k] = v; else delete m[k]; const w = k + "t"; m[w] = Math.max(t, num(m[w]) + 1); m.at++; return true; };
  const free = (N, v, p) => { const l = people(N).filter(q => q !== p).map(q => N.m[q].n.toLowerCase()); if (!l.includes(v.toLowerCase())) return v; for (let i = 2; i < 60; i++){ const t = [...v].slice(0, 9).join("").trim() + " " + i; if (!l.includes(t.toLowerCase())) return t; } return v; };      /* two of the same name: the second one gets a number */
  const rename = (N, p, v, t) => { v = clean(v); return !!v && set(N, p, "n", free(N, v, p), t); }, off = (N, p, how, t) => set(N, p, "z", how === 2 ? 2 : 1, t), back = (N, p, t) => set(N, p, "z", 0, t), wear = (N, p, look, t) => { const l = dress(look), m = N.m[p]; return !!m && l !== (m.l || "") && set(N, p, "l", l, t); };
  /* what stands on the screen. Two phones can choose the same name in the same second: then the later one gets the number, on every phone the same one */
  const names = N => { const had = new Set(), out = {}; people(N).concat(Object.keys(N.m).filter(p => N.m[p].z).sort()).forEach(p => { const n = N.m[p].n; let t = n; for (let i = 2; n && had.has(t.toLowerCase()) && i < 60; i++) t = [...n].slice(0, 9).join("").trim() + " " + i; had.add(t.toLowerCase()); out[p] = t; }); return out; };
  /* who taps what happened: whoever started it, and when they got up the one who sits there the longest */
  const boss = N => N.m[N.b[0]] && !N.m[N.b[0]].z ? N.b[0] : people(N)[0] || "";
  /* always the same text for the same night: calls that belong to a round that is over stay home */
  const pack = N => { const m = {}; Object.keys(N.m).forEach(p => { const x = N.m[p]; m[p] = x.r === N.r.s ? x : Object.assign({}, x, {a:{}}); }); return text({v:2, id:N.id, b:N.b, r:N.r, m, c:N.c || undefined}); };
  /* null when it is not one of ours. Never throws, whatever somebody pastes */
  function unpack(t){
    try {
      const o = typeof t === "string" ? JSON.parse(t) : t, r = obj(o && o.r); if (!o || !/^[a-z0-9]{4,12}$/.test(o.id) || !/^[a-z0-9]{4,12}$/.test(r.s) || !["nye", "nfl", "nba"].includes(r.k) || !Array.isArray(r.q) || !r.q.length || r.q.length > 20 || r.q.some(k => !OF[k])) return null; const pc = /^[a-z0-9]{3,8}$/, T = v => Math.max(0, Math.min(4e12, Math.round(num(v)))), n = r.q.length, fit = (i, v, more) => { const b = OF[r.q[i]]; return !b ? false : b.t === "w" ? typeof v === "string" && (pc.test(v) || !!more && v === NOBODY) : Number.isInteger(v) && v >= 0 && v < b.o.length + (more ? 1 : 0); };
      const m = {}; Object.keys(obj(o.m)).filter(p => pc.test(p)).slice(0, 40).forEach(p => { const x = obj(o.m[p]), a = {}; if (x.r === r.s) Object.keys(obj(x.a)).forEach(i => { if (Number(i) < n && fit(i, x.a[i])) a[Number(i)] = x.a[i]; }); const nm = clean(x.n), l = dress(undress(x.l)); if (nm) m[p] = Object.assign({n:nm, j:T(x.j), at:T(x.at), r:String(x.r || "").slice(0, 12), a}, x.z ? {z:x.z === 2 ? 2 : 1} : {}, T(x.nt) ? {nt:T(x.nt)} : {}, T(x.zt) ? {zt:T(x.zt)} : {}, l ? {l} : {}, T(x.lt) ? {lt:T(x.lt)} : {}); });
      const x = {}; Object.keys(obj(r.x)).forEach(i => { const v = r.x[i]; if (i === "e"){ if (Array.isArray(v)) x.e = [v[0] ? 1 : 0, T(v[1])]; } else if (Number(i) < n && Array.isArray(v) && (v[0] === null || fit(i, v[0], true))) x[Number(i)] = [v[0], T(v[1])].concat(v[2] ? [1] : []); }); const g = obj(r.g), G = g.a && g.h ? {id:String(g.id || "").slice(0, 16), a:String(g.a).slice(0, 4), h:String(g.h).slice(0, 4), st:String(g.st || "").slice(0, 30), tot:num(g.tot) || 0} : null;
      const c = club(o.c); return Object.assign({id:o.id, b:[String((o.b || [])[0] || "").slice(0, 8), T((o.b || [])[1])], r:Object.assign({n:Math.max(1, Math.min(999, Math.round(num(r.n)))), s:r.s, k:r.k, g:G, q:r.q.slice(), x}, T(r.mid) ? {mid:T(r.mid)} : {}), m}, c ? {c} : null);
    } catch (_) { return null; }
  }

  /* ---------- what the feed knows without a doubt. d: the answer for one game. Football goes through the rules of the old sheet (party.js, PARTY.mark), they are tested on real games ---------- */
  function feed(N, d){
    const out = {}, g = N.r.g; if (!d || !d.game || !g || d.game.state === "pre") return out; const Q = ask(N);
    if (N.r.k !== "nba"){ const P = root.PARTY; if (!P) return out; const l = Q.filter(q => q.r), a = P.mark(d, {q:l.map(q => P.OF[q.r].n), tot:g.tot || 47.5}, g); l.forEach((q, j) => { const v = a[j]; if (v === undefined || v === P.NONE) return; out[q.i] = v === P.VOID ? q.o.length : q.y !== undefined ? (v === q.y ? 0 : 1) : v; }); return out; }
    const G = d.game, sw = G.away.t === g.h, two = (a, h) => sw ? [num(h), num(a)] : [num(a), num(h)], fin = G.state === "post" && /final/i.test(G.clock || ""), s = two(G.away.score, G.home.score), per = (d.periods || []).map(x => two(x.a, x.h)), upto = n => per.slice(0, n).reduce((v, x) => [v[0] + x[0], v[1] + x[1]], [0, 0]), qr = root.PARTY ? root.PARTY.quarter(G.clock) : 0, past = n => fin || (qr > n && per.length > n), lead = v => v[0] > v[1] ? 0 : v[1] > v[0] ? 2 : 1, men = ["away", "home"].flatMap(k => (d.box || {})[k] || []).map(m => m.stats || {}), sum = s[0] + s[1], gap = Math.abs(s[0] - s[1]), yes = (hit, no) => hit ? 0 : no ? 1 : undefined;
    const R = {b01:() => fin ? (s[0] > s[1] ? 0 : 1) : undefined, b02:() => past(1) && per[0] ? lead(per[0]) : undefined, b03:() => past(2) && per.length > 1 ? lead(upto(2)) : undefined, b04:() => sum > (g.tot || 225.5) ? 0 : fin ? 1 : undefined, b05:() => yes(men.some(m => num(m.PTS) >= 30), fin && men.length > 9), b06:() => yes(Math.max(...s) >= 120, fin), b07:() => yes(qr >= 5 || per.length > 4, fin && per.length === 4), b08:() => fin ? gap <= 5 ? 0 : gap < 15 ? 1 : 2 : undefined, b09:() => yes(men.some(m => ["PTS", "REB", "AST"].every(k => num(m[k]) >= 10)), fin && men.length > 9), b10:() => fin && per.length > 3 ? lead(per[3]) : undefined};
    Q.forEach(q => { const v = R[q.k] && R[q.k](); if (v !== undefined) out[q.i] = v; }); return out;
  }
  /* what happened: a tap of the host first, then the feed. undefined: still open */
  const results = (N, d) => { const f = d && !d.game ? d : feed(N, d), out = {}; N.r.q.forEach((_, i) => { const x = N.r.x[i]; if (x && x[0] !== null) out[i] = x[0]; else if (f[i] !== undefined) out[i] = f[i]; }); return out; };
  const void_ = (N, i, v) => { const b = OF[N.r.q[i]]; return b.t === "w" ? v === NOBODY : v >= b.o.length; };

  /* ---------- the table: [{p, n, pts, hit, run, place, lead, last}]. Same points, same place. The crown needs a point, the silly hat somebody above it ---------- */
  function table(N, d){
    const R = results(N, d), S = names(N), n = N.r.q.length, order = Object.keys(R).map(Number).sort((a, b) => ((N.r.x[a] || [0, 0])[1] - (N.r.x[b] || [0, 0])[1]) || a - b), l = people(N).map(p => { const a = says(N, p); let pts = 0, hit = 0, run = 0; order.forEach(i => { if (void_(N, i, R[i])) return; if (a[i] === R[i]){ pts += i === n - 1 ? 2 : 1; hit++; run++; } else if (a[i] !== undefined) run = 0; }); return {p, n:S[p], pts, hit, run, said:Object.keys(a).length}; });
    l.sort((a, b) => b.pts - a.pts || N.m[a.p].j - N.m[b.p].j || (a.p < b.p ? -1 : 1)); const top = l[0] ? l[0].pts : 0, low = l.length ? l[l.length - 1].pts : 0; l.forEach(x => { x.place = l.filter(y => y.pts > x.pts).length + 1; x.lead = top > 0 && x.pts === top; x.last = l.length > 1 && low < top && x.pts === low; });
    return {l, R, done:Object.keys(R).length, all:n, over:Object.keys(R).length >= n, win:l.filter(x => x.lead), last:l.filter(x => x.last)};
  }
  /* what somebody can still call: nothing that is decided, and "which of you" only when there are two of you */
  const open = (N, p, d) => { const a = says(N, p), R = results(N, d), two = people(N).length > 1; return ask(N).filter(q => a[q.i] === undefined && R[q.i] === undefined && (q.t !== "w" || two)).map(q => q.i); };

  /* ---------- the last line of the night, the same on every phone ---------- */
  const END = {
    win:["* knew. * always knew.", "* wants this on a shirt.", "* will bring this up until June.", "Nobody will hear the end of this from *.", "* saw all of you coming.", "* is now the group's fortune teller."],
    last:["* called it wrong with so much confidence.", "* wears the hat until the next game.", "* was there for the snacks.", "* says the questions were rigged.", "* blames the couch.", "Somebody give * a hug and a schedule."]};
  const line = (N, T) => { const R = dice(N.r.s + "end"), one = (l, n) => l[Math.floor(R() * l.length)].replace(/\*/g, n), w = T.win.map(x => x.n), z = T.last.map(x => x.n), a = one(END.win, w[0] || ""), b = one(END.last, z[0] || ""); return !w.length ? "Twelve calls and nobody was right. Impressive." : z.length === 1 ? b : w.length === 1 ? a : "A tie. Somebody has to arm wrestle."; };
  /* which night it is: from December 29 to six in the morning of January 1 the big one, on the clock of the phone */
  const eve = ms => { const d = new Date(ms), m = d.getMonth(), t = d.getDate(); return m === 11 && t >= 29 || m === 0 && t === 1 && d.getHours() < 6; };
  root.NIGHT = {BANK, OF, MOST, NOBODY, text, code, clean, dice, pick, round, fresh, ask, people, says, names, boss, free, rename, off, back, wear, dress, undress, one, merge, pack, unpack, feed, results, void:void_, table, open, line, eve};
})(typeof window === "undefined" ? globalThis : window);
