/* Root for, root against: which open lines matter most for ME right now. Mine that I need, and the picks of others that push me under the line.
   Loaded late by /knockout and /sweat, together with root.css. Without data it is just not there.
   The first part needs no page, node can run it (tests/root/brain.mjs):
     ROOT.read(d)          d: the answer "load" of the function knockout. null, or {q, good, hidden, fors:[row], foes:[row]}
                           q: the big number of the page (the server's). good: it is a chance of something nice (back in, win it all)
                           row: {l, s: the side I want, bad: the side I am against, who: the friends who need it, to: the number if it goes my way, no: if not, by, num}
                           num false: the way is sure, the size is not, so no number is shown
   How it counts. The server's rule, but worked out in full and not thrown: every way the open lines can end, with the chances that stand on them. A pick that is still hidden
   is a coin (nobody knows the line and the side), a tie with somebody else is a coin too (the guesses are hidden), Penny loses every tie, the island's favorite wins it.
   In a last round the island picks for the crown too (board.steal): whoever is on it needs more hits than everybody who is still in, as many are not enough.
   What comes out is pulled onto the server's number: for every line "if it hits" and "if not" add up to the very number of the gauge. For the line the server names itself (group.root) its own two numbers stand.
   The second part draws it:
     ROOT.show(d, o)       puts the box where it belongs. o: {after: node, wide: node or null}  or {into: node}, foes: only whom to root against (for a page that shows my own picks already), mine: (board, line, side) => "slip" when I hold that very side in another game
   Tomatoes: they count for this game day on this phone (exile_root) and only ever hit a number, never a person. */
(function(root){
  "use strict"; if (root.ROOT) return;
  const none = v => v === null || v === undefined, other = s => s === "a" ? "b" : "a", clamp = (v, a, b) => Math.max(a, Math.min(b, v)), L_ = p => Math.log(p / (1 - p)), S_ = x => 1 / (1 + Math.exp(-x));
  const chance = l => l.result ? l.result === "a" ? 1 : l.result === "b" ? 0 : .5 : l.now && !none(l.now.p) ? clamp(Number(l.now.p), 0, 1) : none(l.p) ? .5 : Number(l.p);
  const COIN = [[1], [.5, .5], [.25, .5, .25], [.125, .375, .375, .125]];

  /* everybody who is in the same race as me, and how many of us get through */
  function race(d){
    const b = d && d.board, g = d && d.group; if (!b || !g || g.counted || b.status === "final" || none(g.chance) || !Array.isArray(b.lines)) return null; const out = g.state === "out", fin = !!(b.final || g.final), loot = fin && !!b.steal; if (out && fin && !loot) return null;
    const pool = (loot ? (g.rows || []).concat(g.exile || []) : (out ? g.exile : g.rows) || []).filter(r => r.picked && !r.ghost), me = pool.find(r => r.me), keep = fin ? 1 : out ? Math.max(1, g.back || 1) : g.safe || 0, rest = pool.filter(r => r !== me);
    return !me || rest.length < 2 || keep < 1 || keep >= pool.length ? null : {b, g, out, fin, loot, me, rest, keep};
  }

  /* the chance that I am under the line, in full and for both ends of every open line */
  function count(R){
    const by = new Map(R.b.lines.map(l => [l.id, l])), held = new Set(), men = [R.me].concat(R.rest); men.forEach(r => (r.picks || []).forEach(p => { if (!p.hidden && by.has(p.l)) held.add(p.l); }));
    const open = [...held].map(id => by.get(id)).filter(l => { const p = chance(l); return !l.result && p > 0 && p < 1; }), n = open.length; if (n < 2 || n > 12) return null; const at = new Map(open.map((l, i) => [l.id, i])), P = open.map(chance);
    const M = men.map(r => { const o = {had:0, on:[], coins:0, pen:!!r.penny, fav:!!r.fav, isle:!!R.loot && r.was === "out"}; (r.picks || []).forEach(p => { const l = p.hidden ? null : by.get(p.l); if (!l){ o.coins++; return; } if (at.has(p.l)) o.on.push([at.get(p.l), p.s === "a" ? 1 : 0]); else { const c = chance(l); o.had += l.result === "void" ? 1 : c === (p.s === "a" ? 1 : 0) ? 2 : 0; } }); o.coins = Math.min(3, o.coins); return o; });
    const me = M[0], J = M.slice(1), k = J.length, one = R.fin, yes = P.map(() => [0, 0]), sum = P.map(() => [0, 0]); let all = 0;
    /* who is above whom: 1 above me, .5 level and a coin decides, 0 below. Between the island and those who are in only more hits count, and Penny's three guard nothing */
    const above = (j, h, H) => j.isle !== me.isle ? me.isle ? h >= H && !j.pen ? 1 : 0 : h > H ? 1 : 0 : one && j.pen !== me.pen ? me.pen ? 1 : 0 : h !== H ? h > H ? 1 : 0 : j.pen !== me.pen ? me.pen ? 1 : 0 : j.fav !== me.fav ? j.fav ? 1 : 0 : .5;
    for (let z = 0; z < 1 << n; z++){
      let w = 1; for (let i = 0; i < n; i++) w *= z >> i & 1 ? P[i] : 1 - P[i]; const pts = m => m.on.reduce((s, [i, v]) => s + ((z >> i & 1) === v ? 2 : 0), m.had), H = pts(me);
      let T = [[1]];      /* T[u][t]: u of them are above me, t are level with me and a coin decides */
      J.forEach(j => {
        const v = pts(j); let up = 0, eq = 0; COIN[j.coins].forEach((c, x) => { const a = above(j, v + 2 * x, H); if (a === 1) up += c; else if (a) eq += c; });
        const N = Array.from({length:T.length + 1}, () => new Array(T.length + 1).fill(0)); T.forEach((r, u) => r.forEach((p, t) => { if (!p) return; N[u][t] += p * (1 - up - eq); N[u + 1][t] += p * up; N[u][t + 1] += p * eq; })); T = N;
      });
      let bad = 0; for (let u = 0; u <= k; u++) for (let t = 0; t <= k - u; t++) if (T[u][t]) bad += T[u][t] * clamp(u + t - R.keep + 1, 0, t + 1) / (t + 1);
      all += w * bad; for (let i = 0; i < n; i++){ const s = z >> i & 1 ? 0 : 1; sum[i][s] += w; yes[i][s] += w * bad; }
    }
    return {all, open:open.map((l, i) => ({l, p:P[i], a:yes[i][0] / sum[i][0], b:yes[i][1] / sum[i][1]}))};
  }

  /* pull "if a" and "if b" onto the server's number: both move by the same step until p x a + (1 - p) x b is exactly that number */
  function fit(x, Q){
    const a = L_(clamp(x.a, .001, .999)), b = L_(clamp(x.b, .001, .999)), f = s => x.p * S_(a + s) + (1 - x.p) * S_(b + s); let lo = -16, hi = 16; for (let i = 0; i < 60; i++){ const m = (lo + hi) / 2; if (f(m) < Q) lo = m; else hi = m; } const s = (lo + hi) / 2; return {a:S_(a + s), b:S_(b + s)};
  }

  const FAR = .25, say = p => p > 0 && p < .01 ? "<1%" : p < 1 && p > .99 ? ">99%" : Math.round(p * 100) + "%";
  function read(d){
    const R = race(d), C = R && count(R); if (!C) return null; const g = R.g, good = R.out || R.fin, Q = R.out ? 1 - g.chance : g.chance, turn = x => good ? 1 - x : x; if (!(Q > .015 && Q < .985)) return null;
    const num = Math.abs(C.all - Q) <= FAR, men = [R.me].concat(R.rest), has = (r, l) => (r.picks || []).find(p => !p.hidden && p.l === l.id), rows = [];
    C.open.forEach(x => {
      const my = has(R.me, x.l), srv = g.root && g.root.l === x.l.id && Number.isFinite(g.root.hit) && Number.isFinite(g.root.miss) ? g.root : null, F = srv ? {[srv.s]:srv.hit, [other(srv.s)]:srv.miss} : fit(x, Q), s = my ? my.s : x.a <= x.b ? "a" : "b", to = F[s], no = F[other(s)], by = no - to; if (by < .02) return;
      const n = !!srv || num; if (n && say(turn(to)) === say(turn(Q))) return; const who = R.rest.filter(r => { const p = has(r, x.l); return p && p.s === other(s); }), pals = R.rest.filter(r => { const p = has(r, x.l); return p && p.s === s; }); if (!my && !who.length) return;
      rows.push({l:x.l, s, bad:other(s), mine:!!my, who, pals, to:turn(to), no:turn(no), by, num:n});
    });
    rows.sort((x, y) => y.by - x.by || (x.l.id < y.l.id ? -1 : 1)); const fors = rows.filter(r => r.mine).slice(0, 3), foes = rows.filter(r => !r.mine).slice(0, 3); if (!foes.length && fors.length < 2) return null;
    return {q:turn(Q), good, raw:turn(C.all), hidden:R.rest.reduce((n, r) => n + (r.picks || []).filter(p => p.hidden).length, 0), out:R.out, fin:R.fin, fors, foes, open:C.open.length, men:men.length};
  }

  /* ---------- after the count: robbed or deserved? ----------
     ROOT.verdict(d, id)   null, or {k, word, line, hits, rows:[{l, s, off, t}] the closest miss first}. d: a counted answer. id: whose, without it mine
     The rules, and nothing else decides:  off: how far a miss was from a hit. A half, a catch, a point is the smallest step there is.
       robbed     one step short of a hit (on yards up to 2), and that one hit would have been enough to stay (level counts only with the closer guess)
       unlucky    one hit would have been enough, and the closest miss was within a tenth of its number (3 points for a team)
       fair       at least one hit, or at least one miss that was close
       deserved   nothing hit and nothing was close. Whoever had no picks at all: "slept", that is never robbed */
  const UNIT = l => l.kind === "prop" ? /yards/.test(l.what) ? "yard" : /catch/.test(l.what) ? "catch" : /TD/.test(l.what) ? "TD pass" : /rebound/.test(l.what) && !/[+]/.test(l.what) ? "rebound" : /assist/.test(l.what) && !/[+]/.test(l.what) ? "assist" : /completion/.test(l.what) ? "completion" : /carr/.test(l.what) ? "carry" : /three/i.test(l.what) ? "three" : /^points$|kicking/.test(l.what) ? "point" : "" : "point";
  const many = (n, w) => !w ? String(n) : n + " " + (n === 1 ? w : w === "catch" ? "catches" : w === "TD pass" ? "TD passes" : w === "carry" ? "carries" : w + "s");
  const margin = l => { const m = /^\s*([A-Z]{2,4}) (\d+), ([A-Z]{2,4}) (\d+)/.exec(l.now && l.now.text || ""), i = String(l.game || "").split(" at ").indexOf(l.who); return !m || i < 0 ? null : (Number(m[2]) - Number(m[4])) * (i ? -1 : 1); };
  function gap(l, s){
    if (!l || l.result === "void" || none(l.line)) return null; const team = l.kind === "spread", v = team ? margin(l) : l.now && !none(l.now.v) ? Number(l.now.v) : null; if (v === null || !Number.isFinite(v)) return null; const edge = team ? -l.line : Number(l.line);
    const off = s === "a" ? Math.floor(edge) + 1 - v : v - (Math.ceil(edge) - 1); return off > 0 ? {off, v, edge, u:UNIT(l), t:many(off, UNIT(l)) + (s === "a" ? " short" : " too many"), part:off / Math.max(1, team ? 20 : Math.abs(edge))} : null;
  }
  function verdict(d, id){
    const b = d && d.board, g = d && d.group; if (!b || !g || b.status !== "final" || !g.counted || !g.result) return null; const A = (g.rows || []).concat(g.exile || []), r = A.find(x => id ? x.id === id : x.me); if (!r || !["cut", "ghost", "lost"].includes(r.how)) return null;
    if (r.how === "ghost" || !r.picked || r.penny) return {k:"slept", word:"Slept", line:r.penny ? "Penny picked. Penny tried." : "No picks. That is not robbed, that is a nap.", hits:r.hits || 0, rows:[], r};
    const by = new Map(b.lines.map(l => [l.id, l])), rows = (r.picks || []).filter(p => p.hit === 0).map(p => { const l = by.get(p.l), x = gap(l, p.s); return x ? Object.assign({l, s:p.s}, x) : null; }).filter(Boolean).sort((x, y) => step(x) - step(y) || (x.l.id < y.l.id ? -1 : 1)); if (!rows.length) return null;
    const stay = A.filter(x => x !== r && (r.how === "lost" ? x.how === "win" : x.how === "stay") && x.picked), last = stay.length ? Math.min(...stay.map(x => x.hits || 0)) : 0, h = r.hits || 0, crown = r.how === "lost", took = crown && !!g.stolen, ahead = x => (x.hits || 0) > h + 1 || ((x.hits || 0) === h + 1 && (none(r.diff) || (!none(x.diff) && x.diff <= r.diff)));
    const enough = took ? h + 1 >= last && !A.some(x => x !== r && x.how === "lost" && x.picked && !x.penny && ahead(x))      /* the crown went to the island: as many hits would have kept it, for the best one of those who were in */ : h + 1 > last || (h + 1 === last && !none(r.diff) && stay.some(x => (x.hits || 0) === last && (none(x.diff) || r.diff < x.diff)))      /* level is not enough by itself: the closer guess stays */, c = rows[0], tiny = c.off <= (c.u === "yard" ? 2 : 1), near = c.l.kind === "spread" ? c.off <= 3 : c.part <= .1 || tiny;
    const k = enough && tiny ? "robbed" : enough && near ? "unlucky" : h > 0 || near ? "fair" : "deserved";
    return {k, word:{robbed:"Robbed", unlucky:"Unlucky", fair:"Fair", deserved:"Deserved"}[k], line:{robbed:c.t.replace(/ (short|too many)$/, "") + ". That is all it was.", unlucky:"One more hit and " + (r.me ? "you " : String(r.name).split(" ")[0] + " ") + (crown ? "had the crown." : r.me ? "were safe." : "was safe."), fair:enough ? "It was not that far. It was not that close." : "One more hit would not have been enough.", deserved:"Nothing hit. Nothing was close."}[k], hits:h, rows, r, tie:h === last, enough};
  }
  /* one scale for yards, catches and points: how many small steps, where ten yards on 100 weigh like one catch on 6 */
  const step = x => x.l.kind === "spread" ? x.off / 3 : x.u === "yard" ? x.off / Math.max(4, Math.abs(x.edge) * .1) : x.off / Math.max(1, Math.abs(x.edge) * .16);

  root.ROOT = {read, verdict, gap, race, count, fit, chance, say, many};
  if (typeof document === "undefined") return;

  /* ================= on a page ================= */
  const A = () => root.AR, KEY = "root", wide = matchMedia("(min-width:1240px)"), $first = n => String(n || "").split(" ")[0];
  let css = null; const dressed = () => css || (css = new Promise(ok => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/root.css"; l.onload = l.onerror = ok; document.head.append(l); }));
  const svg = (box, inner, cls) => { const n = document.createElementNS("http://www.w3.org/2000/svg", "svg"); n.setAttribute("viewBox", box); n.setAttribute("aria-hidden", "true"); if (cls) n.setAttribute("class", cls); n.innerHTML = inner; return n; };
  const NAVY = "#0b1d15", TOMATO = `<path d="M24 13C10 9 3 18 4 29c1 10 9 16 20 16s19-6 20-16C45 18 38 9 24 13Z" fill="#d86755" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/><path d="M10 25c0-5 3-8 7-9" fill="none" stroke="#e5b3aa" stroke-width="3.500" stroke-linecap="round"/><path d="M24 15l-9-5 7-1 1-6 5 5 8-2-4 7Z" fill="#63b47a" stroke="${NAVY}" stroke-width="2.500" stroke-linejoin="round"/>`;
  const COCO = `<circle cx="24" cy="25" r="20" fill="#79543f" stroke="${NAVY}" stroke-width="3"/><path d="M9 18c3-6 8-9 14-10M12 34c-2-3-3-6-3-9M38 36c-4 4-9 6-14 5" fill="none" stroke="#b38a6a" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="20" r="3" fill="${NAVY}"/><circle cx="30" cy="19" r="3" fill="${NAVY}"/><circle cx="26" cy="28" r="3" fill="${NAVY}"/>`;
  const SPLAT = `<path d="M30 6c5-3 7 5 12 5s9 1 7 6 7 6 5 11-8 2-9 7 4 10-2 11-7-6-12-5-7 9-12 5 1-8-3-12-12 1-13-5 7-5 8-9-6-9 0-12 9 4 13 3 1-4 6-5Z" fill="#c45544" stroke="#772f24" stroke-width="2.500" stroke-linejoin="round"/><path d="M22 20c4-4 12-5 17-1" fill="none" stroke="#df9285" stroke-width="3.500" stroke-linecap="round"/><g fill="#f3d5a3"><circle cx="25" cy="29" r="2"/><circle cx="34" cy="26" r="2"/><circle cx="37" cy="35" r="2"/><circle cx="28" cy="37" r="1.700"/></g>`;
  const CRACK = `<path d="M30 4l4 15 15-6-9 13 14 7-15 2 5 15-13-9-9 14-1-16-15 1 11-10L6 18l15 2Z" fill="#fbf6eb" stroke="${NAVY}" stroke-width="2.500" stroke-linejoin="round"/><path d="M30 19l3 8 7 1-6 5 1 8-6-5-7 3 3-8-5-6 7 0Z" fill="#79543f"/>`;
  const thing = n => n % 5 === 4 ? "coco" : "tom", art = k => svg("0 0 48 48", k === "coco" ? COCO : TOMATO, "rt-i");

  /* what was thrown today: {day, n: all, k: {"board|line": how many}, said: {"board|line": 1}} */
  const box_ = () => { const day = A().day(), o = A().store.get(KEY); return o && o.day === day ? o : {day, n:0, k:{}, said:{}}; };
  const last = l => { const v = A().view(l); return l.kind === "spread" ? l.who : v.last; };
  const line = (l, s) => l.kind === "spread" ? (s === "a" ? "to " : "not to ") + String(l.what).replace(/^win by (\S+) or more$/, "win by $1+") : (s === "a" ? "over " : "under ") + l.line;
  const stat = l => l.kind === "spread" ? "" : l.kind === "total" ? "points" : A().stat(l.what);
  const so = l => { const n = l.now; if (!n) return Date.parse(l.starts) > A().now() ? A().near(l.starts) : "Just started"; const c = n.state === "post" ? "Final" : root.EX.clockShort(n.clock); return (none(n.v) ? n.text ? n.text : "" : n.v + " so far") + (c ? ". " + c : ""); };
  /* the words for the chat: only ever about the number */
  function plea(r){
    const l = r.l, n = last(l), v = l.now && !none(l.now.v) ? l.now.v : null, w = l.kind === "prop" ? A().stat(l.what) : "points", L = l.kind === "spread" ? r.bad === "a" ? ["I need the " + n + " to win by less than that.", n + ", winning small is still winning."] : ["I need the " + n + " to run it up.", n + ", one more score. For me."]
      : r.bad === "a" ? l.kind === "total" ? ["Nobody score in " + n + ". I need the under.", "I need " + n + " to turn into a punting contest."] : ["I need " + n + " to fall asleep.", (v ? v + " " + w + " is plenty, " : "Take the day off, ") + n + "."] : l.kind === "total" ? ["Somebody score in " + n + ". I need the over.", "I need a shootout in " + n + "."] : ["Somebody give " + n + " the ball. I need the over.", "I need " + n + " to wake up."];
    const t = L[(box_().k[r.key] || 0) % 10 > 4 ? 1 : 0]; return t + (r.who.length ? " Sorry, " + A().names(r.who.map(x => $first(x.name)), 3) + "." : "");
  }

  let node = null, was = "", now_ = null, opt = null, fly = 0;
  const head = (t, side) => A().h("div", "rt-h", root.EX.el("h2", null, t), side || null);
  const shirt = l => { const a = A(), v = a.view(l); return a.dye(a.h("span", "rt-a", a.pic(l)), v.mine || v.t[0], v.g); };
  /* stains stay on the shirt for the day, each at a spot that is always the same */
  const stains = (a, key, n) => { for (let i = Math.max(0, n - 5); i < n; i++) a.append(stain(key, i)); };
  const stain = (key, i) => { let h = 2166136261; for (const c of key + i) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const s = svg("0 0 60 60", thing(i) === "coco" ? CRACK : SPLAT, "rt-x"); s.style.left = 22 + h % 48 + "%"; s.style.top = 26 + (h >>> 8) % 42 + "%"; s.style.setProperty("--r", (h >>> 16) % 360 + "deg"); return s; };
  const swing = (r, R) => { const {h} = A(), {el} = root.EX, w = A().word(r.l, r.s); return !r.num ? null : h("span", "rt-s", el("s", "n", say(R.q)), A().ico("next"), el("b", "n", say(r.to))); };

  function row(r, R, i){
    const a = A(), {h, btn} = a, {el} = root.EX, l = r.l, foe = !r.mine; r.key = R.b + "|" + l.id; const pic = shirt(l), n = box_().k[r.key] || 0; if (foe) stains(pic, r.key, n);
    const side = foe ? r.bad : r.s, who = r.who.length ? h("span", "rt-w", h("span", "guys", ...r.who.slice(0, 3).map(x => a.guy(x, "hope"))), el("em", null, a.names(r.who.map(x => $first(x.name)), 3) + (r.who.length > 1 ? " need it" : " needs it"))) : null;
    const b = btn("", "rt-b", () => foe ? toss(r, b) : a.peek(l, {side:r.s})); b.dataset.k = r.key; b.style.setProperty("--i", i);
    b.append(...[pic, h("span", "rt-t", h("span", "rt-n", el("b", null, last(l)), h("i", null, a.mark(l, side), line(l, side), " ", el("small", null, stat(l)))), foe ? who : el("span", "rt-w", so(l)), foe ? el("span", "rt-o", opt.mine && opt.mine(R.b, l.id, r.bad) ? "Your own " + opt.mine(R.b, l.id, r.bad) + " needs it too. Awkward." : so(l)) : null), h("span", "rt-e", swing(r, R), r.num ? el("small", null, foe ? "if it misses" : "if it hits") : null), foe ? h("span", "rt-g", art(thing(n)), n ? el("em", "n", String(n)) : null) : null].filter(Boolean));
    for (const n of b.children) n.setAttribute("aria-hidden", "true"); b.append(el("span", "sr", (foe ? "Throw a tomato at " : "") + a.say(l, side) + ". " + (r.who.length && foe ? a.names(r.who.map(x => $first(x.name))) + (r.who.length > 1 ? " need it. " : " needs it. ") : "") + (r.num ? (foe ? "If it misses: " : "If it hits: ") + "from " + say(R.q) + " to " + say(r.to) + "." : "")));      /* the whole sentence is read out, not the pieces of the row */
    const li = h("li", "rt-r" + (foe ? " is-foe" : ""), b); if (foe && n > 2 && opt.g && opt.g.id && !box_().said[r.key]) chatter(li, r); return li;
  }
  /* after three throws: one ready line for the group's chat, if they want */
  function chatter(li, r){ if (!li || li.querySelector(".rt-c") || !A().dare) return; const at = A().dare({text:() => r.plea || (r.plea = plea(r)), label:"Tell the chat", g:{id:opt.g.id, name:opt.g.name}, done:() => { const o = box_(); o.said[r.key] = 1; A().store.set(KEY, o); }}); if (!at) return; const c = A().h("div", "rt-c", at), q = node && node.classList.contains("is-wide"); if (!q) return li.append(c); const had = node.querySelector(":scope > .rt-c"); if (had) had.remove(); node.append(c); }      /* right of the gauge a column is too narrow for it */

  const WORDS = ["Splat.", "Right on the number.", "Again.", "Feels good.", "Bonk.", "Louder.", "One for luck.", "That one hurt.", "Do not stop now.", "Bonk again."];
  function toss(r, b){
    const a = A(), o = box_(), n = o.k[r.key] || 0, k = thing(n); o.k[r.key] = n + 1; o.n++; a.store.set(KEY, o); a.buzz(8); a.snd("fly", {vol:.8, pitch:1.2});
    const to = b.querySelector(".rt-a"), from = b.querySelector(".rt-g"), hit = () => {
      a.snd(k === "coco" ? "stamp" : "pop", {pitch:k === "coco" ? 1.3 : .7}); a.buzz(k === "coco" ? [20, 30, 20] : 18); const live = node && [...node.querySelectorAll(".rt-b")].find(x => x.dataset.k === r.key), t = live && live.querySelector(".rt-a"); if (!t) return;
      const L = t.querySelectorAll(".rt-x"); if (L.length > 4) L[0].remove(); const s = stain(r.key, n); s.classList.add("is-new"); t.append(s); const w = root.EX.el("span", "rt-p", WORDS[n % WORDS.length]); live.append(w); setTimeout(() => w.remove(), 900);
      if (!a.CALM.matches && t.animate) t.animate([{transform:"none"}, {transform:"rotate(-9deg) scale(.92)"}, {transform:"rotate(6deg)"}, {transform:"none"}], {duration:320, easing:"ease-out"}); if (n > 1 && opt.g && opt.g.id && !box_().said[r.key]) chatter(live.closest("li"), r);
    };
    const g = b.querySelector(".rt-g"); g.replaceChildren(art(thing(n + 1)), root.EX.el("em", "n", String(n + 1))); const all = node.querySelector(".rt-all"); if (all) all.textContent = total(); if (!from || !to || a.CALM.matches || !from.animate) return hit();
    const p = from.getBoundingClientRect(), q = to.getBoundingClientRect(), f = art(k), dx = q.left + q.width / 2 - p.left - p.width / 2, dy = q.top + q.height / 2 - p.top - p.height / 2, sky = root.EX.el("div", "rt-sky"); f.style.left = p.left + p.width / 2 - 20 + "px"; f.style.top = p.top + p.height / 2 - 20 + "px"; sky.append(f); document.body.append(sky); fly++;
    const m = f.animate([{transform:"translate(0,0) rotate(0) scale(1)"}, {transform:`translate(${dx * .5}px,${dy * .5 - 54}px) rotate(-260deg) scale(1.5)`, offset:.5}, {transform:`translate(${dx}px,${dy}px) rotate(-520deg) scale(.8)`}], {duration:360, easing:"cubic-bezier(.3,.1,.7,1)"}), end = () => { if (!sky.isConnected) return; sky.remove(); fly--; hit(); }; m.onfinish = end; setTimeout(end, 460);
  }
  const total = () => { const n = box_().n; return n ? n + " thrown today" : "Tap to throw"; };

  /* what became of the ones I threw at */
  function over(d){
    const {h} = A(), {el} = root.EX, o = box_(), g = d.group, me = ((g.rows || []).concat(g.exile || [])).find(r => r.me), mine = new Set((me && me.picks || []).map(p => p.l));
    return d.board.lines.filter(l => (l.result === "a" || l.result === "b") && o.k[d.board.id + "|" + l.id] && !mine.has(l.id)).slice(-2).map(l => { const key = d.board.id + "|" + l.id, had = o.bad && o.bad[key], won = had && l.result !== had, n = o.k[key]; if (!had) return null; const v = l.now && !none(l.now.v) && l.kind !== "spread" ? " " + l.now.v + " " + (l.kind === "total" ? "points" : A().stat(l.what, l.now.v)) + "." : ""; return h("p", "rt-d" + (won ? " is-ok" : ""), art("tom"), h("span", null, el("b", null, won ? "It worked. " : "It hit anyway. "), last(l) + v + (won ? " That was you." : " " + n + (n > 1 ? " throws" : " throw") + " for nothing."))); }).filter(Boolean);
  }

  function place(o){
    if (o.into){ if (node.parentNode !== o.into) o.into.append(node); return; } const w = o.wide && wide.matches; node.classList.toggle("is-wide", !!w); if (o.wide) o.wide.classList.toggle("has-root", !!w);
    if (w){ if (node.parentNode !== o.wide) o.wide.append(node); } else if (o.after && o.after.nextElementSibling !== node) o.after.after(node); node.style.order = !w && o.after ? getComputedStyle(o.after).order : "";      /* phones sort their sections with order: right behind the one it stands after */
  }
  const gone = () => { if (node){ node.remove(); node = null; was = ""; } document.querySelectorAll(".has-root").forEach(n => n.classList.remove("has-root")); };
  function show(d, o){
    try {
      if (!A() || !root.EX) return; opt = o || {}; now_ = d; const R = d && read(d), W = root.WEEK; if (!R || (W && W.at && W.at(d).sure)) return gone();
      R.b = d.board.id; opt.g = d.group; const srv = d.group.root, had = !wide.matches && !opt.into && srv ? R.fors.filter(r => r.l.id !== srv.l) : R.fors, fors = opt.foes ? [] : had.length || R.foes.length ? had : R.fors;      /* on a phone the server's own line stands under the gauge already */
      const sig = JSON.stringify([R.b, R.q, R.hidden, fors.map(r => [r.l.id, r.to, r.l.now]), R.foes.map(r => [r.l.id, r.to, r.l.now, r.who.map(x => x.id)]), !!opt.into, wide.matches, d.board.lines.map(l => l.result)]);
      if (!fors.length && !R.foes.length) return gone(); if (node && sig === was) return place(opt); if (fly) return void setTimeout(() => show(now_, opt), 500);
      dressed().then(() => {
        if (now_ !== d) return; was = sig; const {h} = A(), {el} = root.EX, on = node && node.contains(document.activeElement) ? document.activeElement.dataset.k : ""; if (!node){ node = h("section", "rt"); node.setAttribute("aria-label", "Root for, root against"); }
        const keep = box_(); if (R.foes.length){ keep.bad = keep.bad || {}; R.foes.forEach(r => { keep.bad[R.b + "|" + r.l.id] = r.bad; }); A().store.set(KEY, keep); } const done = over(d);
        const foes = R.foes.length ? h("div", "rt-k", head("Root against", el("span", "sub rt-all", total())), h("ul", "rt-l", ...R.foes.map((r, i) => row(r, R, i)))) : null, own = fors.length ? h("div", "rt-k", head("Root for"), h("ul", "rt-l", ...fors.map((r, i) => row(r, R, i)))) : null;
        const c_ = node.querySelector(":scope > .rt-c"); node.replaceChildren(...[foes, own, ...done, R.hidden ? el("p", "sub rt-q", R.hidden + (R.hidden > 1 ? " picks are" : " pick is") + " still hidden. We count " + (R.hidden > 1 ? "them as coin flips." : "it as a coin flip.")) : null].filter(Boolean)); if (c_ && wide.matches && !opt.into) node.append(c_); node.classList.toggle("is-duo", !!foes && !!own); place(opt);
        if (on){ const b = [...node.querySelectorAll(".rt-b")].find(x => x.dataset.k === on); if (b) b.focus({preventScroll:true}); }
      });
    } catch (e) { gone(); }
  }
  wide.addEventListener("change", () => { if (now_ && opt){ was = ""; show(now_, opt); } });

  /* ---------- after the count ----------
     ROOT.robbed(node, d)   fills the node with "Robbed or deserved?" about me, or about the friend with the worst luck when I am still in. Hidden when there is nothing to tell. Only call it when the result may be known (the show was seen) */
  const RANK = ["robbed", "unlucky", "fair", "deserved"];
  const about = d => { const g = d && d.group, L = g ? (g.rows || []).concat(g.exile || []) : [], me = L.find(r => r.me), mine = me && verdict(d, me.id); if (mine) return mine.k === "slept" ? null : mine; return L.filter(r => !r.me).map(r => verdict(d, r.id)).filter(v => v && v.k !== "slept").sort((a, b) => RANK.indexOf(a.k) - RANK.indexOf(b.k) || step(a.rows[0]) - step(b.rows[0]))[0] || null; };
  function robbed(at, d){
    let v = null; try { v = A() && root.EX && about(d); } catch (_) {} if (!at) return; if (!v){ at.hidden = true; at.replaceChildren(); return; } const sig = d.board.id + d.group.id + v.r.id; if (at.dataset.rv === sig && at.firstChild){ at.hidden = false; return; }
    dressed().then(() => {
      const a = A(), {h} = a, {el} = root.EX, me = v.r.me, n = $first(v.r.name), g = d.group;
      const bars = v.rows.slice(0, 3).map(x => { const l = x.l, team = l.kind === "spread", top = team ? 1 : Math.max(x.v, x.edge) * 1.08, pc = q => Math.max(0, Math.min(100, q / top * 100)), over_ = x.s === "a", end = team ? 78 - Math.min(70, x.off * 3) : pc(x.v), edge = team ? 78 : pc(x.edge), m = h("span", "rv-m", el("i"), el("u")); m.style.setProperty("--v", Math.min(end, edge) + "%"); m.style.setProperty("--e", edge + "%"); m.style.setProperty("--g", Math.min(end, edge) + "%"); m.style.setProperty("--d", Math.max(1.2, Math.abs(edge - end)) + "%"); return h("li", "", shirt(l), h("span", "rv-t", h("b", null, last(l) + " " + line(l, x.s)), el("span", null, x.t)), m); });
      const ask = a.dare ? a.dare({ask:["Robbed", "Deserved"], q:me ? "Was I robbed?" : "Was " + n + " robbed?", label:"Let the chat vote", g:{id:g.id, name:g.name}}) : null;
      at.dataset.rv = sig; at.hidden = false; at.replaceChildren(h("div", "hd", el("h2", null, "Robbed or deserved?")), h("div", "rv-b is-" + v.k, h("div", "rv-h", a.guy(v.r, v.k === "deserved" ? "dead" : "sad"), h("div", "", el("small", null, (me ? "You went " : n + " went ") + String(v.hits).replace(".5", "½").replace(/^0½/, "½") + " for " + v.r.picks.length), el("b", "rv-w", v.word), el("p", null, v.line))), h("ul", "rv-l", ...bars), ...(ask ? [ask] : []), ...(a.robbed ? [a.robbed(v.rows.map(x => [x.l, x.s]), me ? {} : {by:n})] : [])));
    });
  }

  Object.assign(root.ROOT, {show, gone, plea, robbed, about});
})(typeof window !== "undefined" ? window : globalThis);
