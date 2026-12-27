/* Pick six: the rules, without a page, so a test can run them. Six guys from six different clubs, every playoff point they make counts, and when a club is out its guy is exiled.
     SIX.clubs(teams, weeks, y)    {t: {t, conf, seed, rec, in:0 to 1, exp, max, out:"" | "miss" | "w" | "d" | "c" | "s", champ}}     in: how likely they get into the playoffs. exp: how many games they play on average
     SIX.men(rows, pool, clubs)    everybody you can take, the best first
     SIX.need / SIX.can / SIX.fill the six spots, who fits where, and "Surprise me"
     SIX.pts(stats)                points of one man in one game, in tenths (173 is 17.3), so that adding never goes wrong
     SIX.games(weeks) box(answer) due(kept, game, now)      the playoff games, what we keep of one, and if it has to be asked for again
     SIX.table(list, clubs, games, boxes)                   everybody's six with points, who is alive, places, ties
     SIX.pack / unpack / merge     the text behind a link, and how two of them become one
   Points are whole tenths. A man's club is the one he was picked with. */
(function(root){
  "use strict";
  const CLUBS = "ARI ATL BAL BUF CAR CHI CIN CLE DAL DEN DET GB HOU IND JAX KC LAC LAR LV MIA MIN NE NO NYG NYJ PHI PIT SEA SF TB TEN WSH".split(" "), POS = ["QB", "RB", "WR", "TE", "K"], SPOTS = [["QB"], ["RB"], ["WR"], ["TE"], POS, POS], MAX = 20;
  const ROUNDS = [{k:"w", week:19, name:"Wild Card"}, {k:"d", week:20, name:"Divisional round"}, {k:"c", week:21, name:"Title games"}, {k:"s", week:22, name:"Super Bowl"}], OFF = /postpon|cancel/i;
  /* one entry a league. The NBA one gets its clubs and rounds in April */
  const SEASONS = {nfl:{open:true}, nba:{open:false, say:"The NBA one opens in April, when the playoffs do."}};
  const season = now => { const d = new Date(now); return d.getUTCMonth() > 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; };
  /* the first Wild Card game, until the league has said the time: half past four in New York on the Saturday between January 10 and 16. In 2027 that is the 16th */
  const kickoff = y => { const d = new Date(Date.UTC(y + 1, 0, 10, 21, 30)); while (d.getUTCDay() !== 6) d.setUTCDate(d.getUTCDate() + 1); return d.getTime(); };
  const rng = words => { let a = 2166136261; for (const c of String(words)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a >>>= 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };      /* the kit's dice */
  const num = v => Number(v) || 0, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- the games. weeks: {19:[...], 20:[...], ...} the scoreboards of the playoff weeks ---------- */
  function games(weeks){
    const out = []; ROUNDS.forEach((r, i) => ((weeks || {})[r.week] || []).forEach(x => {
      const a = x.away.t, h = x.home.t; if (!CLUBS.includes(a) || !CLUBS.includes(h)) return; const off = OFF.test((x.clock || "") + " " + (x.note || "")), sa = num(x.away.score), sh = num(x.home.score), has = x.away.score !== null && x.away.score !== undefined;
      out.push({id:String(x.id), r:r.k, i, a, h, sa, sh, has, state:off ? "off" : x.state, clock:x.clock || "", starts:x.starts || "", tbd:!!x.tbd, tv:x.tv || "", chance:typeof x.chance === "number" ? x.chance : null, won:!off && x.state === "post" && has && sa !== sh ? (sa > sh ? a : h) : ""});
    })); return out;
  }
  /* the lock: the first Wild Card kickoff that is known. A postponed one does not count, a game that is on does */
  function lock(G, y){ const w = G.filter(g => g.r === "w"), on = w.some(g => g.state === "in" || g.state === "post"), t = w.filter(g => g.state !== "off" && !g.tbd && g.starts).map(g => Date.parse(g.starts)).filter(t => t === t); return {at:t.length ? Math.min(...t) : kickoff(y), sure:t.length > 0, on}; }

  /* ---------- the clubs ---------- */
  const CLINCH = /won the|in the playoffs|as a wild card/i, GONE = /^out of the playoffs/i, RUNS = 500;
  function clubs(teams, weeks, y){
    const G = games(weeks), T = teams.filter(t => CLUBS.includes(t.t)), gp = t => num(t.w) + num(t.l) + num(t.d), over = T.length === 32 && T.every(t => gp(t) >= 17), dice = rng("six " + y + " " + T.reduce((n, t) => n + gp(t) * 7 + num(t.w), 0)), hit = {}, out = {}, wc = G.filter(g => g.r === "w"), named = new Set(wc.flatMap(g => [g.a, g.h])), set = over || (wc.length >= 6 && named.size >= 12);
    const by = c => T.filter(t => t.conf === c).sort((a, b) => a.rank - b.rank), pct = t => gp(t) ? (num(t.w) + num(t.d) / 2) / gp(t) : .5;
    /* The rest of the season, five hundred times. No tie breaks here: the league's own order of today decides the same record. Close enough for "how likely", /playoffs does it to the letter */
    if (!set) ["AFC", "NFC"].forEach(c => { const L = by(c); for (let n = 0; n < RUNS; n++){ const w = new Map(L.map(t => { let v = num(t.w) + num(t.d) / 2; const p = clamp(.5 + (pct(t) - .5) * .6, .12, .88); for (let i = gp(t); i < 17; i++) if (dice() < p) v++; return [t.t, v - t.rank / 100]; })), top = {}; L.forEach(t => { if (!top[t.div] || w.get(t.t) > w.get(top[t.div])) top[t.div] = t.t; }); const first = Object.values(top), wild = L.map(t => t.t).filter(t => !first.includes(t)).sort((a, b) => w.get(b) - w.get(a)).slice(0, 3); first.concat(wild).forEach(t => { hit[t] = (hit[t] || 0) + 1; }); } });
    T.forEach(t => {
      const seed = t.rank, p = clamp(.5 + (pct(t) - .62) * .8, .32, .7), sure = CLINCH.test(t.fate || "") && !GONE.test(t.fate || ""); let inn = set ? (named.size >= 12 ? named.has(t.t) || seed === 1 : seed <= 7) ? 1 : 0 : GONE.test(t.fate || "") ? 0 : sure ? 1 : clamp((hit[t.t] || 0) / RUNS, .01, .99);
      const bye = seed === 1, max = bye ? 3 : 4, lost = G.find(g => g.won && g.won !== t.t && (g.a === t.t || g.h === t.t)); out[t.t] = {t:t.t, conf:t.conf, div:t.div, seed, bye, rec:num(t.w) + (num(t.d) ? ", " + num(t.l) + " and " + num(t.d) : " and " + num(t.l)), in:inn, max, exp:inn * ((bye ? 0 : 1) + p + p * p + p * p * p), out:lost ? lost.r : inn === 0 ? "miss" : "", champ:G.some(g => g.r === "s" && g.won === t.t)};
    }); out.set = set; Object.defineProperty(out, "set", {enumerable:false, value:set}); return out;
  }
  const list = C => Object.values(C), left = C => list(C).filter(c => !c.out);

  /* ---------- the men ---------- */
  const spotPos = p => p === "FB" ? "RB" : p === "PK" ? "K" : p, JR = / (Jr\.?|Sr\.?|I{2,3}|IV|V)$/;
  /* his points a game this season, by our own rules, from the season numbers of the daily pool. A kicker's extra points are not in there: about two a game */
  const perGame = (s, pos) => { const g = num(s && s.gp); if (g < 2) return null; const k = pos === "K" ? num(s.fgm) * 3.2 / g + 2.2 : (num(s.passYds) / 25 + num(s.passTD) * 4 - (pos === "QB" ? num(s.int) * 2 : 0) + (num(s.rushYds) + num(s.recYds)) / 10 + (num(s.rushTD) + num(s.recTD)) * 6 + num(s.rec)) / g; return Math.round(k * 10); };
  const GUESS = {QB:v => v / 25 * 1.55, RB:v => v / 10 * 1.6, WR:v => v / 10 * 1.9, TE:v => v / 10 * 2, K:v => v * 4.4};
  function men(rows, pool, C){
    const P = new Map((pool || []).map(r => [String(r.id), r])), out = []; (rows || []).forEach(r => {
      const pos = spotPos(r[4]), c = C[r[2]]; if (!POS.includes(pos) || !c || c.out || /^(IR|PS|Susp)/i.test(r[8] || "")) return; const id = String(r[0]), q = P.get(id), s = q && q.s, ppg = perGame(s, pos), nm = String(r[1]), cut = nm.indexOf(" "), rough = ppg === null ? Math.round(GUESS[pos](num(r[7])) / 15 * 10) : ppg;
      out.push({id, name:nm, first:cut < 0 ? "" : nm.slice(0, cut), last:(cut < 0 ? nm : nm.slice(cut + 1)).replace(JR, ""), t:r[2], num:String(r[3] || ""), pos, fame:num(r[5]), st:r[8] || "", ppg, stat:r[6] || "", v:num(r[7]), rough, worth:rough * c.exp * (/^(Out|D)$/.test(r[8] || "") ? .55 : 1)});
    }); return out.sort((a, b) => b.worth - a.worth || b.fame - a.fame || a.id.localeCompare(b.id));
  }
  const slim = m => ({i:String(m.id), t:m.t, p:m.pos, n:String(m.num || "")}), blank = () => [null, null, null, null, null, null], count = six => six.filter(Boolean).length, full = six => count(six) === 6;
  const need = six => six.findIndex(x => !x), fits = (m, k) => SPOTS[k].includes(m.pos || m.p), clash = (six, t, k) => six.findIndex((x, i) => x && x.t === t && i !== k);
  /* put a man on a spot. His club is taken by somebody else in my six? That one goes: one club, one man */
  const put = (six, k, m) => { const z = six.slice(), c = clash(z, m.t, k); if (c >= 0) z[c] = null; z[k] = slim(m); return z; };
  const legal = six => Array.isArray(six) && six.length === 6 && six.every((x, k) => !x || (CLUBS.includes(x.t) && SPOTS[k].includes(x.p))) && new Set(six.filter(Boolean).map(x => x.t)).size === count(six);
  /* the open spots, by dice: good ones more often. wild: one of them is a man nobody would take */
  function fill(six, all, dice, wild){
    let z = six.slice(); const open = z.map((x, i) => x ? -1 : i).filter(i => i >= 0), mad = wild && open.length ? open[Math.floor(dice() * open.length)] : -1; open.forEach(k => { const free = all.filter(m => fits(m, k) && !z.some(x => x && x.t === m.t) && !/^Out/.test(m.st)), L = k === mad ? free.slice(12, 40) : k > 3 ? free.slice(0, 14) : free.slice(0, 7), M = L.length ? L : free; if (!M.length) return; const w = M.map((m, i) => k === mad ? 1 : 1 / (i + 1.6)); let r = dice() * w.reduce((a, b) => a + b, 0), i = 0; while (i < M.length - 1 && (r -= w[i]) > 0) i++; z[k] = slim(M[i]); }); return {six:z, mad};
  }
  /* before the lock: men whose club missed the playoffs. They have to be swapped, or the spot stays empty */
  const gone = (six, C) => six.map((x, i) => x && C[x.t] && C[x.t].out ? i : -1).filter(i => i >= 0);

  /* ---------- points ---------- */
  const pts = s => { const n = k => num(s[k]), threw = "C/ATT" in s || "PASS YDS" in s; return Math.round((n("PASS YDS") / 25 + 4 * n("PASS TD") - (threw ? 2 * n("INT") : 0) + (n("RUSH YDS") + n("REC YDS")) / 10 + 6 * (n("RUSH TD") + n("REC TD")) + n("REC") - 2 * n("FUM LOST") + n("KICK PTS")) * 10); };
  /* What a phone keeps of a game: {s: how old it was, m:{id:[tenths, "21/30, 243 yds"]}}. Numbers get corrected for days after a game: it is asked for again a little later, the next day and after five days, then never */
  const SCORES = ["PASS YDS", "C/ATT", "RUSH YDS", "REC YDS", "REC", "KICK PTS", "FUM LOST"], age = (g, now) => { if (g.state !== "post") return 0; const h = (now - Date.parse(g.starts)) / 36e5; return h < 6 ? 1 : h < 30 ? 2 : h < 130 ? 3 : 4; };
  function box(d, g, now){ const m = {}; ["away", "home"].forEach(s => ((d.box && d.box[s]) || []).forEach(p => { const st = p.stats || {}; if (SCORES.some(k => k in st)) m[String(p.id)] = [pts(st), String(p.line || "").slice(0, 60).replace(/\b1 catches\b/, "1 catch"), String(p.name || ""), s === "away" ? g.a : g.h]; })); return {s:age(g, now), at:now, m}; }
  const due = (kept, g, now, every) => g.state === "in" ? !kept || now - kept.at >= (every || 28e3) : g.state === "post" ? !kept || kept.s < age(g, now) : false;

  /* ---------- the table ---------- */
  /* One man: his games so far. A game counts only when his club played in it, so after his club is out there is nothing left to count */
  function man(x, C, G, B){
    if (!x) return null; const c = C[x.t] || {out:"miss", in:0, max:0}, mine = G.filter(g => g.a === x.t || g.h === x.t), rows = mine.map(g => { const b = B[g.id], q = b && b.m[x.i]; return {g, p:q && (g.state === "post" || g.state === "in") ? q[0] : 0, line:q ? q[1] : "", played:!!q}; }), live = rows.find(r => r.g.state === "in"), next = mine.find(g => g.state === "pre");
    const home = live && live.g.h === x.t, ch = live && live.g.chance !== null ? (home ? live.g.chance : 1 - live.g.chance) : null, diff = live ? (home ? live.g.sh - live.g.sa : live.g.sa - live.g.sh) : 0;
    return {x, p:rows.reduce((n, r) => n + r.p, 0), rows, live:live || null, next:next || null, out:c.out, champ:!!c.champ, chance:ch, edge:!!live && (ch !== null ? ch < .35 : diff < 0), name:(rows.find(r => r.played) || {}).played ? (B[rows.find(r => r.played).g.id].m[x.i] || [])[2] : ""};
  }
  /* Most points first. The same: more of the six still alive, then the better best man. Still the same: they share the place.
     Penny plays for herself: with two real people or more she stands next to the table. late: made after the lock, does not count */
  function table(L, C, G, B, at){
    const real = L.filter(m => !m.bot && !m.x), rows = L.filter(m => !m.x).map(m => { const six = m.six.map(x => man(x, C, G, B)), on = six.filter(Boolean); return {m, six, late:!!at && m.at >= at, p:on.reduce((n, q) => n + q.p, 0), best:Math.max(0, ...on.map(q => q.p)), alive:on.filter(q => !q.out).length, live:on.filter(q => q.live).length, edge:on.filter(q => q.edge).length, house:!!m.bot}; });
    const inn = rows.filter(r => !r.late && !(r.house && real.length > 1)), aside = rows.filter(r => !inn.includes(r)), same = (a, b) => a.p === b.p && a.alive === b.alive && a.best === b.best; inn.sort((a, b) => b.p - a.p || b.alive - a.alive || b.best - a.best || String(a.m.n).localeCompare(String(b.m.n)) || a.m.u - b.m.u); inn.forEach((r, i) => { r.place = i && same(r, inn[i - 1]) ? inn[i - 1].place : i + 1; });
    const low = inn[inn.length - 1], last = inn.length > 1 && low ? inn.filter(r => same(r, low)) : []; return {rows:inn, aside, last:last.length === inn.length ? [] : last};
  }
  const over = G => G.some(g => g.r === "s" && g.won), show = p => (p / 10).toFixed(1);

  /* ---------- the link ----------
     Bits, then letters and digits only: nothing a messenger cuts off. 47 bits are 8 letters. 3 version, 4 season, 30 id, 4 sign of life, 5 people, and each: 5 length of the name in bytes, the name, 20 who, 26 seconds since December 1 of the last change, 26 of the day he came in,
     1 started it, 1 Penny, 1 left, then six times: 1 taken, 24 player, 5 club, 3 position, 7 number. At the end 16 bits that say if a letter got lost. */
  const ABC = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz", VER = 1, zero = y => Date.UTC(y, 11, 1), sec = (t, y) => clamp(Math.floor((t - zero(y)) / 1000), 0, 2 ** 26 - 1);
  const clean = n => { const t = String(n || "").replace(/[^\p{L}\p{M}\p{N} .']/gu, "").replace(/\s+/g, " ").trim(), a = [...t].slice(0, 12); while (a.length && new TextEncoder().encode(a.join("")).length > 24) a.pop(); return a.join("").trim(); };
  const crc = s => { let c = 0xFFFF; for (let i = 0; i < s.length; i++){ c ^= (s[i] === "1" ? 1 : 0) << 15; c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; } return c; };
  const rand = bits => { const a = new Uint32Array(1); root.crypto.getRandomValues(a); return a[0] >>> (32 - bits); };
  const bitsOf = (m, y) => { let s = ""; const add = (v, n) => { s += clamp(Math.round(num(v)), 0, 2 ** n - 1).toString(2).padStart(n, "0"); }, n = new TextEncoder().encode(clean(m.n)); add(n.length, 5); n.forEach(v => add(v, 8)); add(m.u, 20); add(sec(m.at, y), 26); add(sec(m.j, y), 26); add(m.boss ? 1 : 0, 1); add(m.bot ? 1 : 0, 1); add(m.x ? 1 : 0, 1); m.six.forEach(x => { add(x ? 1 : 0, 1); if (x){ add(x.i, 24); add(CLUBS.indexOf(x.t), 5); add(POS.indexOf(x.p), 3); add(num(x.n), 7); } }); return s; };
  function pack(p){ let s = ""; const add = (v, n) => { s += clamp(v, 0, 2 ** n - 1).toString(2).padStart(n, "0"); }, L = p.list.slice(0, MAX); add(VER, 3); add(p.y - 2025, 4); add(p.id, 30); add(p.beat || 0, 4); add(L.length, 5); L.forEach(m => { s += bitsOf(m, p.y); }); add(crc(s), 16); while (s.length % 47) s += "0"; return s.match(/.{47}/g).map(x => { let v = parseInt(x, 2), o = ""; for (let i = 0; i < 8; i++){ o = ABC[v % 62] + o; v = Math.floor(v / 62); } return o; }).join(""); }
  /* null when a letter is missing or wrong. Never throws, whatever somebody pastes */
  function unpack(text){
    try {
      const z = String(text || "").replace(/[^0-9A-Za-z].*$/s, ""); if (!z || z.length % 8 || z.length > 2400) return null; let s = ""; for (const x of z.match(/.{8}/g)){ let v = 0; for (const c of x) v = v * 62 + ABC.indexOf(c); if (v >= 2 ** 47) return null; s += v.toString(2).padStart(47, "0"); }
      let i = 0; const get = n => { if (i + n > s.length) throw new Error("short"); const v = parseInt(s.slice(i, i + n), 2); i += n; return v; }; if (get(3) !== VER) return null; const y = get(4) + 2025, id = get(30), beat = get(4), n = get(5), L = []; if (!n || n > MAX) return null;
      for (let k = 0; k < n; k++){ const len = get(5), raw = new Uint8Array(len); for (let j = 0; j < len; j++) raw[j] = get(8); const m = {n:clean(new TextDecoder().decode(raw)), u:get(20), at:get(26) * 1000 + zero(y), j:get(26) * 1000 + zero(y), boss:!!get(1), bot:!!get(1), x:!!get(1), six:[]}; for (let q = 0; q < 6; q++) m.six.push(get(1) ? {i:String(get(24)), t:CLUBS[get(5)], p:POS[get(3)], n:String(get(7))} : null); if (!m.n || !legal(m.six)) return null; if (!L.some(o => o.u === m.u)) L.push(m); }
      const end = i; if (crc(s.slice(0, end)) !== get(16) || s.slice(i).includes("1")) return null; return {y, id, beat, list:L};
    } catch (_) { return null; }
  }
  /* Two of the same become one, on every phone the same way, whatever order they come in: for one person the later change counts, but nothing made after the lock takes the place of something from before it.
     The very same second: the one whose bits are the bigger number. Who came first keeps a seat when there are more than twenty */
  function merge(p, q, at){
    const by = new Map(), T = at || Infinity, same = m => bitsOf(Object.assign({}, m, {boss:false, j:0}), p.y); [...p.list, ...q.list].forEach(m => { const o = by.get(m.u); if (!o){ by.set(m.u, Object.assign({}, m)); return; } const s = sec(m.at, p.y), t = sec(o.at, p.y), late = m.at >= T, was = o.at >= T, wins = late !== was ? was : s !== t ? s > t : same(m) > same(o), boss = !!(m.boss || o.boss), j = Math.min(m.j, o.j); const w = wins ? Object.assign({}, m) : o; w.boss = boss; w.j = j; by.set(m.u, w); });
    const L = [...by.values()].map(m => Object.assign({}, m, {at:sec(m.at, p.y) * 1000 + zero(p.y), j:sec(m.j, p.y) * 1000 + zero(p.y)})).sort((a, b) => (b.boss ? 1 : 0) - (a.boss ? 1 : 0) || a.j - b.j || a.u - b.u); return Object.assign({}, p, {beat:Math.max(p.beat || 0, q.beat || 0), list:L.slice(0, MAX)});
  }
  /* The server forgets a room 45 days after its last change, and from the first pick to the confetti it can be 49. So every two weeks the first one who looks in leaves a mark, and that is a change */
  const beat = (t, y) => clamp(Math.floor((t - zero(y)) / 12096e5), 0, 15);
  /* the same name twice: the second one gets a number, on every phone the same */
  const names = L => { const seen = {}, out = {}; L.forEach(m => { const k = m.n.toLowerCase(); seen[k] = (seen[k] || 0) + 1; out[m.u] = m.n + (seen[k] > 1 ? " " + seen[k] : ""); }); return out; };
  /* Penny's six: from the number of the group, so she has the same on every phone. One of them is always a crazy one */
  const penny = (id, y, all) => Object.assign(fill(blank(), all, rng("penny six " + y + " " + id), true), {u:1});

  root.SIX = {CLUBS, POS, SPOTS, ROUNDS, SEASONS, MAX, season, kickoff, rng, games, lock, clubs, clubList:list, left, men, perGame, slim, blank, count, full, need, fits, clash, put, legal, fill, gone, pts, box, age, due, man, table, over, show, clean, rand, pack, unpack, merge, beat, names, penny, zero};
})(typeof window === "undefined" ? globalThis : window);
