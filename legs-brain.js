/* Last Leg (/legs), the rules. Somebody's real parlay, from any sportsbook, is a pier in the sea: he stands on it, and every leg of the parlay is one post under it. The friends saw: each of them
   names the leg that breaks, or says they all hold. Nobody signs up, there is no money and no coins in it, only the legs. No document, no net: the page (legs.js) hands over the games.

     a leg    {k:"p" a player's number | "w" a team wins | "s" a team with points | "o" both teams together, g:"nba"|"nfl", e: game id, s: start in ms, t: team, o: "LAL@DEN",
               n: who, in words ("LeBron James", "Lakers", "LAL at DEN"), i: player id, no: his number, w: what is counted (STAT), v: the line, u: 1 over, 0 under}
     a table  {v:1, id, s:{p:{l:[legs], t}}, m:{p:{n, x, l, j, a:{q:[leg id or "-", t]}}}}     p, q: people (5 letters). s: whose parlays, m: everybody. a: what p says about the parlay of q
     LGS.leg(o)            a clean leg or null.  LGS.lid(l)  its short name, the same on every phone
     LGS.table(now)  LGS.put(T, p, legs, now)  LGS.sit(T, p, {n, x, l}, now)  LGS.call(T, p, q, leg id or "-", now)  LGS.may(T, q, now)     the moves. Before the first game of a parlay everything can change
     LGS.pack(T)  LGS.open(text)  LGS.join(A, B)     for the live room: the same table is always the same text, the newer stamp counts
     LGS.at(l, G)          how it stands with a leg. G is what /api/sports?a=game says, or nothing: {st:"wait"|"on"|"held"|"broke"|"out", v, left, fill 0..1, safe 0..1, pace, clock, why}
     LGS.tally(T, q, games)       {legs:[{l, id, st, ...}], n, held, broke, open, on, state:"wait"|"on"|"wet"|"dry"|"none", start}
     LGS.said(T, q)        {leg id: [p...], "-": [p...]}.  LGS.right(T, q, tally)  who said it, once it is known
     LGS.bet(l)  LGS.cap(l)  LGS.last(l)     in words: "25+ points", "25+", "James" */
(function(root){
  "use strict";
  const MEN = 24, LEGS = 12, FITS = 11600, CHAR = 14, obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, sorted = o => Object.keys(obj(o)).sort(), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), num = v => Number(v) || 0, made = v => Number(String(v || "0").split("/")[0]) || 0;
  const NAME = /^[a-z0-9]{5}$/, stamp = v => Number.isFinite(v) && v > 1.7e12 && v < 4e12 ? Math.round(v / 100) * 100 : 0;      /* tenths of a second: that is how it travels */
  const clean = (n, max) => [...String(n === null || n === undefined ? "" : n).normalize("NFC").replace(/[\u2018\u2019]/g, "'").replace(/[^\p{L}\p{M}\p{N} .,'!?-]/gu, "").replace(/\s+/g, " ").trim()].slice(0, max || CHAR).join("").trim();
  const look = l => { const o = obj(l), out = {}; sorted(o).forEach(k => { if (/^[a-z]$/.test(k) && typeof o[k] === "string" && /^[a-z0-9_]{1,16}$/.test(o[k])) out[k] = o[k]; }); return Object.keys(out).length ? out : null; };

  /* what can be counted: in words, for one of it, small on a tile, how wild it is (for the wobble), and where it stands in the box score */
  const tens = s => ["PTS", "REB", "AST", "STL", "BLK"].filter(k => num(s[k]) >= 10).length;
  const STAT = {
    nba:{PTS:["points", "point", "PTS", 1.4, s => num(s.PTS)], REB:["rebounds", "rebound", "REB", 1.05, s => num(s.REB)], AST:["assists", "assist", "AST", 1.05, s => num(s.AST)], "3PM":["threes", "three", "3PM", 1, s => made(s["3PT"])],
      PRA:["points, rebounds and assists", "", "PRA", 1.45, s => num(s.PTS) + num(s.REB) + num(s.AST)], PR:["points and rebounds", "", "PTS+REB", 1.45, s => num(s.PTS) + num(s.REB)], PA:["points and assists", "", "PTS+AST", 1.45, s => num(s.PTS) + num(s.AST)], RA:["rebounds and assists", "", "REB+AST", 1.1, s => num(s.REB) + num(s.AST)],
      STL:["steals", "steal", "STL", 1, s => num(s.STL)], BLK:["blocks", "block", "BLK", 1, s => num(s.BLK)], SB:["steals and blocks", "", "STL+BLK", 1, s => num(s.STL) + num(s.BLK)], TO:["turnovers", "turnover", "TO", 1, s => num(s.TO)], DD:["double double", "", "DOUBLE", 1, tens], TD:["triple double", "", "TRIPLE", 1, tens]},
    nfl:{PYD:["passing yards", "", "PASS YDS", 4.1, s => num(s["PASS YDS"])], PTD:["touchdown passes", "touchdown pass", "PASS TD", 1, s => num(s["PASS TD"])], INT:["interceptions", "interception", "INT", 1, s => num(s.INT)], CMP:["completions", "completion", "COMP", 1.1, s => made(s["C/ATT"])],
      RYD:["rushing yards", "", "RUSH YDS", 3.6, s => num(s["RUSH YDS"])], CAR:["carries", "carry", "CARRIES", 1.1, s => num(s.CAR)], CYD:["receiving yards", "", "REC YDS", 3.8, s => num(s["REC YDS"])], REC:["catches", "catch", "CATCHES", 1, s => num(s.REC)],
      RC:["rushing and receiving yards", "", "RUSH+REC", 3.8, s => num(s["RUSH YDS"]) + num(s["REC YDS"])], PR:["passing and rushing yards", "", "PASS+RUSH", 4.1, s => num(s["PASS YDS"]) + num(s["RUSH YDS"])], TD:["touchdowns", "touchdown", "TD", 1, s => num(s["RUSH TD"]) + num(s["REC TD"])],
      FG:["field goals", "field goal", "FG", 1, s => made(s.FG)], KP:["kicking points", "", "KICK PTS", 1, s => num(s["KICK PTS"])]}
  };
  const FEAT = {DD:1.5, TD:2.5};      /* two tens, three tens */
  const stat = l => l.k === "p" ? STAT[l.g][l.w] : null, feat = l => l.k === "p" && l.g === "nba" && FEAT[l.w] || 0;

  /* ---------- a leg ---------- */
  const leg = o => {
    o = obj(o); const g = o.g === "nfl" ? "nfl" : o.g === "nba" ? "nba" : "", k = ["p", "w", "s", "o"].includes(o.k) ? o.k : "", e = String(o.e || ""), s = stamp(o.s), t = String(o.t || "").toUpperCase(), at = String(o.o || "").toUpperCase();
    if (!g || !k || !/^\d{3,12}$/.test(e) || !s || !/^[A-Z]{2,4}@[A-Z]{2,4}$/.test(at)) return null; if (k !== "o" && !at.split("@").includes(t)) return null; const n = clean(o.n, 26); if (!n) return null;
    let v = Math.round(num(o.v) * 2) / 2, u = o.u === 0 ? 0 : 1; if (k === "w"){ v = 0; u = 1; } if (k === "s"){ u = 1; if (Math.abs(v) > 60 || !v) return null; } if (k === "o" && (v < 10 || v > 400)) return null;
    const l = {k, g, e, s, t:k === "o" ? "" : t, o:at, n}; if (k === "p"){ if (!STAT[g][o.w] || !/^\d{1,12}$/.test(String(o.i || ""))) return null; l.i = String(o.i); l.no = /^\d{1,2}$/.test(String(o.no === undefined ? "" : o.no)) ? String(o.no) : ""; l.w = o.w; if (g === "nba" && FEAT[o.w]){ v = FEAT[o.w]; u = 1; } if (v < 0 || v > 900 || (!u && !v)) return null; }
    l.v = v; l.u = u; return l;
  };
  const hash = s => { let v = 2166136261; for (let i = 0; i < s.length; i++) v = Math.imul(v ^ s.charCodeAt(i), 16777619) >>> 0; v = Math.imul(v ^ v >>> 13, 1540483477) >>> 0; return (v ^ v >>> 15) >>> 0; };
  const lid = l => (hash([l.k, l.g, l.e, l.t, l.i || "", l.w || "", l.v, l.u].join("|")) % 1679616).toString(36).padStart(4, "0");
  /* as short as it goes: the games stand once, a leg only says which one, and which of the two teams */
  const thin = (l, ix) => { const a = [l.k, ix.get(l.e), l.v, l.u, l.o.split("@").indexOf(l.t), l.n]; if (l.k === "p") a.push(l.i, l.no, l.w); return a; }, thick = (a, g) => { const x = Array.isArray(a) && g[a[1]]; return x ? leg({k:a[0], g:x[1] === 1 ? "nfl" : "nba", e:x[0], s:num(x[2]) * 6e4, t:String(x[3]).split("@")[a[4]] || "", o:x[3], n:a[5], v:a[2], u:a[3], i:a[6], no:a[7], w:a[8]}) : null; };
  const alone = L => { const seen = new Set(); return L.filter(l => { const k = lid(l); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, LEGS); };

  /* ---------- in words ---------- */
  const back = n => String(n || "").replace(/,? (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, ""), last = l => { if (l.k !== "p") return l.n; const s = back(l.n), i = s.indexOf(" ", /^[A-Z]\. \S+ /.test(s) ? 3 : 0); return i < 0 ? s : s.slice(i + 1); }, pts = v => (v > 0 ? "+" : "\u2212") + Math.abs(v), need = l => Math.floor(l.v) + 1;
  const bet = l => { if (l.k === "w") return "win"; if (l.k === "s") return pts(l.v); if (feat(l)) return l.w === "DD" ? "a double double" : "a triple double"; const q = stat(l), w = q ? q[0] : "points", one = q && q[1] || w, half = l.v % 1 !== 0; if (!l.u) return "under " + l.v + " " + w; if (l.k === "p" && l.g === "nfl" && l.w === "TD" && l.v === .5) return "a touchdown"; return half ? need(l) + "+ " + (need(l) === 1 ? one : w) : "over " + l.v + " " + w; };
  const cap = l => l.k === "w" ? "WIN" : l.k === "s" ? pts(l.v) : feat(l) ? "10+" : l.u ? l.v % 1 ? need(l) + "+" : "O " + l.v : "U " + l.v, unit = l => l.k === "p" ? stat(l)[2] : l.k === "o" ? "POINTS" : "";
  const say = l => l.k === "w" ? l.n + " win" : l.k === "s" ? l.n + " " + pts(l.v) : l.n + ", " + bet(l);

  /* ---------- how a leg stands ----------
     gone: how much of the game is over, 0 to 1. "4:10 3rd", "Halftime", "End of 1st", "5:02 OT". null: nobody knows */
  const gone = (clock, g) => { const c = String(clock || "").trim(), q = g === "nba" ? 12 : 15; if (/^final/i.test(c)) return 1; if (!c) return null; if (/half/i.test(c)) return .5; if (/OT\b|overtime/i.test(c)) return .985; let m = /^end\D+(\d)/i.exec(c); if (m) return clamp(m[1] / 4, 0, .985); m = /^(?:(\d+):(\d\d)|(\d+)(?:\.\d+)?)\D+(\d)(?:st|nd|rd|th)/i.exec(c); if (!m) return null; return clamp(((m[4] - 1) * q + q - (m[1] ? Number(m[1]) + m[2] / 60 : m[3] / 60)) / (4 * q), 0, .985); };
  const bell = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * Math.exp(-z * z / 2), p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };      /* how much of the bell lies left of z */
  const men = G => { const b = obj(G && G.box); return [].concat(b.away || [], b.home || []); };
  const at = (l, G) => {
    const g = G && G.game, st = g ? g.state : "", over = st === "post"; if (!g || (st !== "in" && !over)) return st === "off" ? {st:"out", v:null, fill:0, safe:1, why:"The game is off."} : {st:"wait", v:null, fill:l.u || l.k !== "p" ? 0 : 1, safe:.5};
    const a = num(g.away && g.away.score), h = num(g.home && g.home.score), e = over ? 1 : gone(g.clock, l.g), rest = e === null ? .5 : 1 - e, r = {st:"on", clock:over ? "Final" : g.clock || "", score:[[g.away.t, a], [g.home.t, h]]};
    if (l.k === "w" || l.k === "s"){ const home = g.home.t === l.t, m = home ? h - a : a - h, sum = m + l.v; r.v = m; if (over) return Object.assign(r, sum > 0 ? {st:"held", fill:1, safe:1} : sum < 0 ? {st:"broke", fill:0, safe:0} : {st:"out", fill:0, safe:1, why:l.k === "w" ? "A tie." : "Exactly the number. It falls out."});
      const c = l.k === "w" && typeof g.chance === "number" ? home ? g.chance : 1 - g.chance : bell((m + l.v * (1 - rest)) / ((l.g === "nba" ? 12.5 : 13.5) * Math.sqrt(Math.max(rest, .004)))); r.safe = r.fill = clamp(c, .02, .98); r.left = sum > 0 ? 0 : Math.floor(-sum) + 1; return r; }
    let v = a + h, wild = l.g === "nba" ? 1.25 : 2; if (l.k === "p"){ const m = men(G).find(x => String(x.id) === l.i), s = m && m.stats; if (over && !s && G.full !== undefined && G.full < 10) return Object.assign(r, {v:0, fill:0, left:need(l), safe:.5, why:"The last numbers come in a minute."}); if (over && (!s || (l.g === "nba" && s.MIN !== undefined && !num(s.MIN)))) return Object.assign(r, {st:"out", v:null, fill:0, safe:1, why:"Did not play. The leg falls out."}); const q = stat(l); v = s ? q[4](s) : 0; wild = q[3]; }
    r.v = v; const n = need(l); if (v > l.v) r.st = l.u ? "held" : "broke"; else if (over) r.st = v === l.v ? "out" : l.u ? "broke" : "held"; if (r.st === "out") r.why = "Exactly the number. It falls out.";
    r.left = l.u ? Math.max(0, n - v) : Math.max(0, Math.floor(l.v) - v); r.fill = r.st === "held" ? 1 : l.u ? clamp(v / n, 0, 1) : clamp(1 - v / n, 0, 1); if (r.st !== "on"){ r.safe = r.st === "broke" ? 0 : 1; return r; }
    if (e > .08 && !feat(l)) r.pace = Math.round(v / e); const mean = v + l.v * rest, sd = Math.max(.35, wild * Math.sqrt(Math.max(.2, l.v * rest))), p = bell((mean - l.v) / sd); r.safe = clamp(l.u ? p : 1 - p, .02, .98); return r;
  };

  /* ---------- the table ---------- */
  const table = (id, now) => ({v:1, id, s:{}, m:{}, t:stamp(now)});
  const first = (T, q) => { const s = T.s[q]; return s && s.l.length ? Math.min(...s.l.map(l => l.s)) : 0; }, may = (T, q, now) => { const f = first(T, q); return !!f && now < f; };
  const slips = T => sorted(T.s).filter(p => T.s[p].l.length).sort((a, b) => first(T, a) - first(T, b) || T.s[a].t - T.s[b].t || (a < b ? -1 : 1));
  const sit = (T, p, o, now) => { if (!NAME.test(p)) return false; const old = T.m[p]; if (!old && Object.keys(T.m).length >= MEN) return false; T.m[p] = {n:clean(o.n) || old && old.n || "", x:/^[a-z0-9]{1,8}$/.test(o.x || "") ? o.x : old && old.x || p, l:o.l === undefined ? old ? old.l : null : look(o.l), j:Math.max(stamp(now), old ? old.j + 100 : 0), a:old ? old.a : {}}; return true; };
  const put = (T, p, legs, now) => { if (!NAME.test(p)) return false; const old = T.s[p], l = alone(legs.map(leg).filter(Boolean)); if (old && old.l.length && !may(T, p, now)) return false; T.s[p] = {l, t:Math.max(stamp(now), old ? old.t + 100 : 0)}; if (size(T) > FITS){ if (old) T.s[p] = old; else delete T.s[p]; return false; } return true; };
  /* a call: one post, or "-", all of them hold. Until the first game starts it can change. Whoever comes later may still say it once, on a leg that is open: late stands on it then */
  const call = (T, p, q, id, now) => { const s = T.s[q], m = T.m[p]; if (!s || !m || p === q || (id !== "-" && !s.l.some(l => lid(l) === id))) return false; const had = m.a[q]; if (had && !may(T, q, now)) return false; m.a[q] = [id, Math.max(stamp(now), had ? had[1] + 100 : 0)]; return true; };
  const late = (T, q, id, t) => { const s = T.s[q], l = id === "-" ? null : s && s.l.find(x => lid(x) === id); return t > (l ? l.s : first(T, q)); };
  const said = (T, q) => { const o = {"-":[]}, s = T.s[q]; if (s) s.l.forEach(l => { o[lid(l)] = []; }); sorted(T.m).sort((a, b) => ((T.m[a].a[q] || [])[1] || 0) - ((T.m[b].a[q] || [])[1] || 0)).forEach(p => { const a = T.m[p].a[q]; if (a && o[a[0]] && p !== q) o[a[0]].push(p); }); return o; };
  const mine = (T, p, q) => { const a = T.m[p] && T.m[p].a[q]; return a && said(T, q)[a[0]] ? a[0] : ""; };
  const tally = (T, q, games) => { const s = T.s[q], legs = (s ? s.l : []).map(l => Object.assign({l, id:lid(l)}, at(l, games[l.e]))), c = k => legs.filter(x => x.st === k).length, o = {legs, n:legs.length - c("out"), held:c("held"), broke:c("broke"), out:c("out"), on:c("on"), wait:c("wait"), start:first(T, q)}; o.open = o.on + o.wait; o.state = !o.n ? "none" : o.broke ? "wet" : !o.open ? "dry" : o.on || o.held ? "on" : "wait"; o.over = !o.open; const w = legs.filter(x => x.st === "on").sort((a, b) => a.safe - b.safe)[0]; o.weak = w && w.safe < .34 && !o.broke ? w.id : ""; return o; };
  const right = (T, q, y) => { const o = said(T, q); return y.state === "wet" ? y.legs.filter(x => x.st === "broke").flatMap(x => o[x.id] || []) : y.state === "dry" ? o["-"] : []; };
  /* several parlays on one table: who still stands comes first, then whoever has more legs that held */
  const race = (T, games) => slips(T).map(q => ({q, y:tally(T, q, games)})).sort((a, b) => (a.y.state === "wet") - (b.y.state === "wet") || b.y.held - a.y.held || b.y.n - a.y.n);

  /* ---------- as text ---------- */
  const tidy = T => { const G = new Map(), rel = t => Math.round((t - T.t) / 100); sorted(T.s).forEach(p => T.s[p].l.forEach(l => G.set(l.e, [l.e, l.g === "nfl" ? 1 : 0, Math.round(l.s / 6e4), l.o]))); const g = [...G.keys()].sort().map(k => G.get(k)), ix = new Map(g.map((x, i) => [x[0], i])), t = {v:1, id:T.id, t:T.t, g, s:{}, m:{}};
    sorted(T.s).forEach(p => { t.s[p] = [rel(T.s[p].t)].concat(T.s[p].l.map(l => thin(l, ix))); }); sorted(T.m).forEach(p => { const m = T.m[p]; t.m[p] = [m.n, m.x, rel(m.j), sorted(m.a).map(q => q + ":" + m.a[q][0] + ":" + rel(m.a[q][1]).toString(36)).join(",")].concat(m.l ? [m.l] : []); }); return t; };
  const pack = T => JSON.stringify(tidy(T));
  /* how long it is once everybody has said something about every parlay */
  const size = T => { const p = Object.keys(T.m).length, q = slips(T).length; let c = 0; Object.values(T.m).forEach(m => { c += Object.keys(m.a).length; }); return pack(T).length + Math.max(0, p * q - q - c) * 15; };
  const open = text => { let o; try { o = typeof text === "string" ? JSON.parse(text) : text; } catch (_) { return null; } o = obj(o); if (o.v !== 1 || !/^[a-z0-9]{6,12}$/.test(o.id || "") || !stamp(o.t)) return null; const T = table(o.id, o.t), abs = r => stamp(T.t + num(r) * 100), g = Array.isArray(o.g) ? o.g.slice(0, 200).map(x => Array.isArray(x) ? x : []) : [];
    sorted(o.s).slice(0, MEN).forEach(p => { const s = o.s[p]; if (NAME.test(p) && Array.isArray(s) && Number.isFinite(s[0]) && abs(s[0])) T.s[p] = {l:alone(s.slice(1).map(x => thick(x, g)).filter(Boolean)), t:abs(s[0])}; });
    sorted(o.m).slice(0, MEN).forEach(p => { const m = o.m[p]; if (!NAME.test(p) || !Array.isArray(m)) return; const a = {}; String(m[3] || "").split(",").slice(0, MEN).forEach(c => { const x = /^([a-z0-9]{5}):(-|[a-z0-9]{4}):(-?[a-z0-9]{1,8})$/.exec(c), t = x && abs(parseInt(x[3], 36)); if (t) a[x[1]] = [x[2], t]; }); T.m[p] = {n:clean(m[0]), x:/^[a-z0-9]{1,8}$/.test(m[1] || "") ? m[1] : p, l:look(m[4]), j:abs(m[2]) || T.t, a}; }); return T; };
  const newer = (a, b, k) => !a ? b : !b ? a : b[k] > a[k] || (b[k] === a[k] && JSON.stringify(b) > JSON.stringify(a)) ? b : a;
  const join = (A, B) => { if (!B || B.id !== A.id) return A; const T = table(A.id, Math.min(A.t || B.t, B.t || A.t)); [...new Set(Object.keys(A.s).concat(Object.keys(B.s)))].sort().slice(0, MEN).forEach(p => { T.s[p] = newer(A.s[p], B.s[p], "t"); });
    [...new Set(Object.keys(A.m).concat(Object.keys(B.m)))].sort((x, y) => (A.m[x] || B.m[x]).j - (A.m[y] || B.m[y]).j || (x < y ? -1 : 1)).slice(0, MEN).forEach(p => { const x = A.m[p], y = B.m[p], m = newer(x, y, "j"), a = {}; new Set(Object.keys(x ? x.a : {}).concat(Object.keys(y ? y.a : {}))).forEach(q => { a[q] = newer(x && x.a[q], y && y.a[q], 1); }); T.m[p] = Object.assign({}, m, {a}); }); return T; };

  const LGS = {STAT, FEAT, MEN, LEGS, clean, look, leg, lid, thin, thick, last, bet, cap, unit, say, need, pts, stat, feat, gone, men, at, table, first, may, slips, sit, put, call, late, said, mine, tally, right, race, pack, open, join};
  if (typeof module !== "undefined" && module.exports) module.exports = LGS; else root.LGS = LGS;
})(typeof globalThis !== "undefined" ? globalThis : this);
