/* The stakes: what whoever goes home has to do. This file thinks, stakes.js draws. From the moment a board is up until its first game the group votes: three ideas are dealt, everybody may add one of
   his own, everybody has one vote and may change it. At kickoff the top one counts for everybody who goes home that round, and it stays open until two friends say they saw it.
   Nothing here needs anything new on a server. The votes lie in a live link like any other (room.js), locked on the phones. Its key never goes anywhere: every phone works it out from the group's id, its
   invite code and the board, the way trapdoor-tonight.js does it. The code of the room stands behind one plain sentence in the group chat, written by whoever votes first: one ping a round.
     STAKES.deal(group, board)       the three of this round, the same on every phone, never one that was there in the last four rounds: every pile is shuffled once for the group and dealt off the top
     STAKES.key(group, code, board)  the key   STAKES.id(group, board) the name of the room inside   STAKES.man(user) who somebody is in there
     STAKES.fresh(group, board)      an empty round: {id, m:{man:{n, v, t, o, u}}, f, s:{who:{man:[1 or 0, t]}}, w:{board:code}}
                                     n name, v his vote and t when, o his own idea and u when, f what kickoff made of it, s who saw whom do it, w where the rounds before this one are
     STAKES.vote(S, man, name, key, t)   STAKES.own(S, man, name, text, t)   STAKES.saw(S, who, man, yes, t)      each gives a new round back
     STAKES.merge(A, B)              two phones become one, whatever came first: of the same thing the later one counts
     STAKES.list(S, D, lock)         what can be voted for: [{k, t, name, pic, lv, by, men:[man]}]. An idea that was changed after a vote loses that vote: nobody signs for something else
     STAKES.top(S, D, lock)          what counts: the most votes, then the one that got there first, then the dice of the group. No votes: the first of the three. {k, t, name, pic, lv, by, n, all}
     STAKES.fix(S, D, lock, now)     the same written down after kickoff, so a phone that was offline can not turn it around on Monday
     STAKES.seen(S, who, need)       {yes, no, done}      STAKES.need(players)  two friends, or the only one there is
     STAKES.who(g)                   who has to do it once a round is counted: everybody who went home. In a final only the last place, or five people would sing for one cup
     STAKES.codes(messages, board)   the rooms the chat knows, the oldest first      STAKES.line(b, code)  the sentence, STAKES.after(b, code) when the room is only made after it      STAKES.pack(S)  STAKES.unpack(text)
   No page in here: node runs it (tests/stakes/brain.mjs). The ideas are in punish-list.js. */
(function(root){
  "use strict"; if (root.STAKES) return;
  const T = Date.parse, DAY = 864e5, NFL = ["w16", "w17", "w18", "wc", "div", "conf", "sb"], PUN = () => root.PUN, one = n => String(n || "").split(" ")[0];
  const boil = (w, n) => { let a = 2166136261, b = 5381; for (const c of String(w)){ const x = c.charCodeAt(0); a = Math.imul(a ^ x, 16777619); b = Math.imul(b, 33) ^ x; } a ^= a >>> 15; a = Math.imul(a, 2246822507); a ^= a >>> 13; return (a >>> 0).toString(36).padStart(7, "0").slice(-4) + (b >>> 0).toString(36).padStart(7, "0").slice(-(n - 4)); };
  const dice = w => { let a = 0; for (const c of String(w)) a = Math.imul(a ^ c.charCodeAt(0), 2654435761) + 1 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, mix = (l, w) => { const d = dice(w), a = l.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(d() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const man = user => "m" + boil(user, 7), id = (group, board) => "s" + boil(group + "|" + board, 7), nba = board => /^nba/.test(board);

  /* ---------- the three. A week has room for more than a night: after an NBA night it has to be done before the next one ---------- */
  const no = board => { const m = /(\d{4}-\d\d-\d\d)$/.exec(board); if (m) return Math.round(T(m[1] + "T12:00:00Z") / DAY); const k = NFL.indexOf(String(board).replace(/^nfl\d*-/, "")); return k < 0 ? parseInt(boil(board, 7).slice(0, 4), 36) % 997 : k + 16; };
  const piles = night => { const L = PUN().all.filter(x => x.lv !== "l" && x.time !== "s"); return night ? [L.filter(x => x.lv === "e" && !x.pub && x.time === "m"), L.filter(x => x.lv === "o" && !x.pub && x.time !== "w"), L.filter(x => x.lv === "e" && !x.pub && x.time === "d")] : [L.filter(x => x.lv === "e" && !x.pub), L.filter(x => x.lv === "o" && !x.pub), L.filter(x => x.pub)]; };
  const deal = (group, board) => piles(nba(board)).map((p, i) => { const l = mix(p, group + "|" + i + (nba(board) ? "n" : "")); return l[no(board) % l.length]; });

  const key = async (group, code, board) => { const b = new Uint8Array(await root.crypto.subtle.digest("SHA-256", new TextEncoder().encode(["exile stakes", group, code, board].join("|")))).slice(0, 16); return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };

  /* ---------- a round ---------- */
  const fresh = (group, board) => ({id:id(group, board), m:{}, f:null, s:{}, w:{}}), copy = S => JSON.parse(JSON.stringify(S)), rec = (S, x, name) => { const m = S.m[x] || (S.m[x] = {n:"", v:"", t:0, o:"", u:0}); if (name) m.n = [...String(name)].slice(0, 20).join(""); return m; };
  const mine = (x, text) => "@" + x + "." + boil(text, 7).slice(0, 4);      /* the key of somebody's own idea hangs on its words */
  const vote = (S, x, name, k, t) => { const N = copy(S), m = rec(N, x, name); m.v = k; m.t = Math.max(t, m.t + 1); return N; };
  const own = (S, x, name, text, t) => { const N = copy(S), m = rec(N, x, name); m.o = text || ""; m.u = Math.max(t, m.u + 1); return N; };
  const saw = (S, who, x, yes, t) => { const N = copy(S), l = N.s[who] || (N.s[who] = {}), was = l[x]; l[x] = [yes ? 1 : 0, Math.max(t, was ? was[1] + 1 : 0)]; return N; };
  const later = (a, b, t) => !a ? b : !b ? a : a[t] !== b[t] ? (a[t] > b[t] ? a : b) : JSON.stringify(a) >= JSON.stringify(b) ? a : b;
  function merge(A, B){
    if (!B || B.id !== A.id) return A; const N = {id:A.id, m:{}, f:null, s:{}, w:{}}, keys = (a, b) => [...new Set(Object.keys(a).concat(Object.keys(b)))];
    keys(A.m, B.m).forEach(k => { const a = A.m[k], b = B.m[k]; if (!a || !b){ N.m[k] = Object.assign({}, a || b); return; } const v = later({v:a.v, t:a.t}, {v:b.v, t:b.t}, "t"), o = later({o:a.o, u:a.u}, {o:b.o, u:b.u}, "u"), n = later({n:a.n, z:Math.max(a.t, a.u)}, {n:b.n, z:Math.max(b.t, b.u)}, "z"); N.m[k] = {n:n.n, v:v.v, t:v.t, o:o.o, u:o.u}; });
    keys(A.s, B.s).forEach(w => { const a = A.s[w] || {}, b = B.s[w] || {}; N.s[w] = {}; keys(a, b).forEach(k => { N.s[w][k] = later(a[k], b[k], 1); }); });
    keys(A.w, B.w).forEach(k => { const a = A.w[k], b = B.w[k]; N.w[k] = !a ? b : !b ? a : a < b ? a : b; });
    N.f = !A.f ? B.f : !B.f ? A.f : A.f.at !== B.f.at ? (A.f.at < B.f.at ? A.f : B.f) : JSON.stringify(A.f) >= JSON.stringify(B.f) ? A.f : B.f; return N;      /* the first one that was written down stays */
  }
  /* the same round always gives the same text */
  const sorted = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]]));
  const pack = S => JSON.stringify([S.id, Object.keys(S.m).sort().map(k => { const m = S.m[k]; return [k, m.n, m.v, m.t, m.o, m.u]; }), S.f ? [S.f.k, S.f.t, S.f.n, S.f.all, S.f.by, S.f.at] : 0, Object.keys(S.s).sort().map(w => [w, Object.keys(S.s[w]).sort().map(k => [k, ...S.s[w][k]])]), sorted(S.w)]);
  const str = (x, n) => typeof x === "string" && x.length <= n, num = x => typeof x === "number" && x >= 0 && x < 4e12, MAN = /^m[0-9a-z]{7}$/, words = (x, n) => PUN() && x ? PUN().clean(x, n) || "" : "";
  function unpack(text){      /* whoever has the key could write anything in there: what does not look right is left out, and words are cleaned again on every phone */
    let a; try { a = JSON.parse(text); } catch (_) { return null; } if (!Array.isArray(a) || !str(a[0], 12) || !Array.isArray(a[1])) return null; const S = {id:a[0], m:{}, f:null, s:{}, w:{}};
    a[1].slice(0, 60).forEach(m => { if (Array.isArray(m) && MAN.test(m[0]) && str(m[1], 40) && str(m[2], 20) && num(m[3]) && str(m[4], 200) && num(m[5])) S.m[m[0]] = {n:words(m[1], 20) || "Somebody", v:m[2], t:m[3], o:words(m[4], 60), u:m[5]}; });
    const f = a[2]; if (Array.isArray(f) && str(f[0], 20) && str(f[1], 200) && words(f[1], 160)) S.f = {k:f[0], t:words(f[1], 160), n:num(f[2]) ? f[2] : 0, all:num(f[3]) ? f[3] : 0, by:words(f[4], 20), at:num(f[5]) ? f[5] : 0};
    (Array.isArray(a[3]) ? a[3] : []).slice(0, 60).forEach(w => { if (Array.isArray(w) && MAN.test(w[0]) && Array.isArray(w[1])){ S.s[w[0]] = {}; w[1].slice(0, 60).forEach(x => { if (Array.isArray(x) && MAN.test(x[0]) && num(x[2])) S.s[w[0]][x[0]] = [x[1] ? 1 : 0, x[2]]; }); } });
    Object.entries(a[4] || {}).slice(0, 6).forEach(([k, c]) => { if (/^[a-z0-9-]{4,24}$/.test(k) && /^[0-9A-Za-z]{10}$/.test(c)) S.w[k] = c; }); return S;
  }

  /* ---------- what there is to vote for, and what counts ---------- */
  function list(S, D, lock){
    const L = D.map(x => ({k:x.k, t:x.t, name:x.name, pic:x.pic, lv:x.lv, by:"", men:[]})), O = Object.keys(S.m).filter(k => S.m[k].o && S.m[k].u < lock).sort((a, b) => S.m[a].u - S.m[b].u || (a < b ? -1 : 1)); O.forEach(k => L.push({k:mine(k, S.m[k].o), t:S.m[k].o, name:"", pic:"", lv:"", by:k, men:[]}));
    Object.keys(S.m).forEach(k => { const m = S.m[k], x = m.v && m.t < lock && L.find(l => l.k === m.v); if (x) x.men.push(k); }); L.forEach(x => x.men.sort((a, b) => S.m[a].t - S.m[b].t || (a < b ? -1 : 1))); return L;
  }
  function top(S, D, lock){
    const L = list(S, D, lock), all = L.reduce((n, x) => n + x.men.length, 0), most = Math.max(...L.map(x => x.men.length)); if (!all) return Object.assign({}, L[0], {n:0, all:0}); const there = x => S.m[x.men[x.men.length - 1]].t, luck = x => boil(S.id + x.k, 7);
    const x = L.filter(y => y.men.length === most).sort((a, b) => there(a) - there(b) || (luck(a) < luck(b) ? -1 : 1))[0]; return Object.assign({}, x, {n:most, all});
  }
  /* once it is written down it stays that way */
  function what(S, D, lock){ if (!S || !S.f) return S ? top(S, D, lock) : Object.assign({n:0, all:0, by:"", men:[]}, D[0]); const p = PUN().by(S.f.k); return {k:S.f.k, t:S.f.t, name:p ? p.name : "", pic:p ? p.pic : "", lv:p ? p.lv : "", by:S.f.by, n:S.f.n, all:S.f.all, men:[]}; }
  const fix = (S, D, lock, now) => { if (S.f || now < lock) return S; const x = top(S, D, lock), N = copy(S); N.f = {k:x.k, t:x.t, n:x.n, all:x.all, by:x.by && S.m[x.by] ? S.m[x.by].n : "", at:now}; return N; };

  /* ---------- after it ---------- */
  const need = players => players > 2 ? 2 : 1, seen = (S, who, n) => { const l = Object.entries((S && S.s[who]) || {}).filter(([k]) => k !== who), yes = l.filter(x => x[1][0]).map(x => x[0]); return {yes, no:l.filter(x => !x[1][0]).map(x => x[0]), done:yes.length >= n}; };
  function who(g){
    const R = g && g.result, all = g ? (g.rows || []).concat(g.exile || []) : []; if (!R || !g.counted) return []; if (R.champion){ const l = (g.rows || []).filter(r => r.name !== R.champion && r.how !== "exile"), x = l[l.length - 1]; return x ? [{id:x.id, name:x.name, me:!!x.me, r:x}] : []; }
    return R.cut.concat(R.ghosts).map(n => { const x = all.find(r => r.name === n); return x ? {id:x.id, name:x.name, me:!!x.me, r:x} : {id:"", name:n, me:false}; });
  }
  /* a round that is over, as the group's history tells it: names only */
  const past = (P, all) => (P.champion ? [] : P.cut.concat(P.ghosts || [])).map(n => { const x = all.find(r => r.name === n); return x ? {id:x.id, name:x.name, me:!!x.me, r:x} : {id:"", name:n, me:false}; });
  const debt = p => man(p.id || "name " + p.name);

  /* ---------- the sentence in the chat ---------- */
  const LINK = /joinexile\.com\/punishments\?stakes=([0-9A-Za-z]{10})\.([a-z0-9-]{4,24})/, codes = (M, board) => (M || []).filter(m => m && m.kind === "say" && typeof m.id === "number").sort((a, b) => a.id - b.id).map(m => LINK.exec(m.text)).filter(x => x && (!board || x[2] === board)).map(x => board ? x[1] : [x[2], x[1]]).filter((c, i, l) => board ? l.indexOf(c) === i : true);
  const day = b => nba(b.id) ? "tonight" : "of " + (/^the /i.test(b.name) ? "" : /^(week|super)/i.test(b.name) ? "" : "the ") + b.name, line = (b, code) => "What does the loser " + (b.final ? (nba(b.id) ? "of the final" : day(b)) : day(b)) + " have to do? Vote before " + (nba(b.id) ? "tip off" : "kickoff") + ". joinexile.com/punishments?stakes=" + code + "." + b.id, after = (b, code) => "Somebody went home and has a job to do. Did they do it? joinexile.com/punishments?stakes=" + code + "." + b.id;      /* nobody voted, and the first one wants to say "did it" */

  const API = {deal, key, id, man, no, fresh, vote, own, saw, merge, pack, unpack, list, top, what, fix, need, seen, who, past, debt, codes, line, after, mine, one, piles, nba, LINK}; root.STAKES = API; if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window === "undefined" ? globalThis : window);
