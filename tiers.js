/* Tier list: rank teams, stars or your friends from Elite to Exiled, send the picture, see where you and a friend fight.
   Two ways to rank on one board. Fast: one at a time on a stage, five fat buttons (or the keys 1 to 5). Board: drag and drop with a finger or a mouse,
   tap a piece then a row, or the arrow keys. A list lives on this device (AR.store "tiers") and travels in the link: ?set=qb&t=<code>&from=Maya.
   With do=1 you are answering a friend's list, with show=1 you only look at it. Players come from the daily pool, so a man who left a set since
   an old list was made is still found by his id. The picture is drawn here too, all pieces in one go. */
(function(){
  "use strict";
  const {$, el} = EX, h = AR.h, btn = AR.btn, ico = AR.ico, root = $("tl"), sayer = $("tl-say"), NS = "http://www.w3.org/2000/svg", doc = document.documentElement;
  const TIERS = ["Elite", "Good", "Mid", "Bad", "Exiled"], KEY = ["elite", "good", "mid", "bad", "out"], OUT = 4;
  const lap = matchMedia("(min-width:1000px)"), say = t => { sayer.textContent = ""; setTimeout(() => { sayer.textContent = t; }, 30); }, wait = ms => new Promise(r => setTimeout(r, ms)), cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------- the sets. The order is who people shout about first. The first list of each league is also the alphabet of the short code, so it never changes ---------- */
  const ABC = {nfl:"ARI ATL BAL BUF CAR CHI CIN CLE DAL DEN DET GB HOU IND JAX KC LV LAC LAR MIA MIN NE NO NYG NYJ PHI PIT SF SEA TB TEN WSH".split(" "), nba:"ATL BOS BKN CHA CHI CLE DAL DEN DET GS HOU IND LAC LAL MEM MIA MIL MIN NO NY OKC ORL PHI PHX POR SAC SA TOR UTAH WSH".split(" ")};
  const LOUD = {nfl:"DAL KC PHI SF BUF GB PIT CHI DET BAL NE NYJ LAR NYG MIN SEA CIN DEN LV WSH CLE MIA HOU LAC TB NO ATL IND ARI JAX CAR TEN".split(" "), nba:"LAL BOS GS NY OKC MIA DEN DAL PHI CHI MIL CLE SA MIN PHX HOU LAC TOR BKN ORL ATL MEM DET IND SAC NO POR UTAH CHA WSH".split(" ")};
  /* who people shout about: how well known he is, and the big prizes on his shelf. Not who has the most yards, or a star who was hurt for a month is missing */
  const CUPS = {MVP:14, "Super Bowl MVP":14, "Finals MVP":10, "Offensive Player of the Year":7, "Heisman Trophy":6, "Offensive Rookie of the Year":5, "Rookie of the Year":4, "Defensive Player of the Year":4}, loud = r => r.fame + (r.won || []).reduce((n, w) => n + (CUPS[w] || 0), 0);
  const best = (rows, k, n) => rows.filter(r => r.s && r.s[k] > 0).sort((a, b) => loud(b) - loud(a) || b.fame - a.fame || (a.id < b.id ? -1 : 1)).slice(0, n);
  const SETS = [
    {k:"qb", name:"Quarterbacks", few:"quarterbacks", one:"quarterback", g:"nfl", s:"passYds", label:"passing yards", n:32, pick:rows => { const by = {}; best(rows.filter(r => r.pos === "QB"), "passYds", 99).forEach(r => { if (!by[r.t]) by[r.t] = r; }); return Object.values(by); }},      /* one a team */
    {k:"nfl", name:"NFL teams", few:"teams", one:"team", g:"nfl", team:true, n:32},
    {k:"stars", name:"NBA stars", few:"stars", one:"star", g:"nba", s:"pts", label:"points a game", n:30, pick:rows => best(rows.filter(r => r.s.gp >= 5), "pts", 30)},
    {k:"nba", name:"NBA teams", few:"teams", one:"team", g:"nba", team:true, n:30},
    {k:"wr", name:"Receivers", few:"receivers", one:"receiver", g:"nfl", s:"recYds", label:"receiving yards", n:30, pick:rows => best(rows.filter(r => r.pos === "WR" || r.pos === "TE"), "recYds", 30)},
    {k:"rb", name:"Running backs", few:"running backs", one:"running back", g:"nfl", s:"rushYds", label:"rushing yards", n:28, pick:rows => best(rows.filter(r => r.pos === "RB"), "rushYds", 28)},
    {k:"us", name:"Your friends", few:"friends", one:"friend", pals:true, n:12},
  ], setOf = k => SETS.find(s => s.k === k) || null;

  /* five of the day: out of the sixteen loudest of one list, the same five for everybody, other ones tomorrow. Half a minute, and a reason to come back */
  { const b = setOf(["qb", "wr", "stars", "rb"][Math.floor(Date.parse(AR.day() + "T12:00:00Z") / 864e5) % 4]); SETS.unshift({k:"day", base:b.k /* a link says this one, so it still opens tomorrow */, name:"Today's five", few:"five " + b.few, one:b.one, g:b.g, s:b.s, label:b.label, n:5, pick:rows => AR.shuffle(b.pick(rows).slice(0, 16), AR.rng("five of " + AR.day())).slice(0, 5)}); }

  /* ---------- pieces ---------- */
  const NICK = {"Shai Gilgeous-Alexander":"SGA", "Giannis Antetokounmpo":"Giannis", "Victor Wembanyama":"Wemby"}, STAT = {"PASS YDS":"passing yards", "RUSH YDS":"rushing yards", "REC YDS":"receiving yards", REC:"catches", PTS:"points a game", REB:"rebounds a game", AST:"assists a game", TKL:"tackles", SACK:"sacks", INT:"interceptions", FG:"field goals"};
  const plain = s => String(s).replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, ""), nth = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
  const man = (r, S) => { const v = S && S.s ? r.s && r.s[S.s] : 0, last = plain(r.last || r.name.split(" ").slice(1).join(" ") || r.name); return {id:String(r.id), kind:"man", t:r.t || "", g:S.g, num:r.num || "", pos:r.pos || "", first:r.first || r.name.split(" ")[0], last, full:r.name, tag:NICK[r.name] || (last.length > 13 && last.includes("-") ? last.split("-")[0] : last), stat:v ? {v:AR.num(v), n:v, label:S.label} : null}; };
  const team = (t, g, d) => { const c = ART.team(t, g); return {id:t, kind:"team", t, g, first:c.city, last:c.nick, full:"the " + c.nick, tag:t, stat:d ? {v:d.w + "-" + d.l + (d.d ? "-" + d.d : ""), n:d.pct, label:d.fate || (d.rank ? nth(d.rank) + " in the " + d.conf : "this season")} : null}; };
  const pal = n => ({id:n, kind:"pal", first:"", last:n, full:n, tag:n, stat:null}), MOOD = ["smug", "happy", "hope", "sad", "panic"];
  const art = (p, back, tier) => p.kind === "team" ? ART.mark(p.t, p.g) : p.kind === "man" ? ART.jersey(p.t, p.num, p.g, back ? p.last : undefined) : STK.guy(MOOD[tier === undefined || tier < 0 ? 1 : tier], p.id);
  const twins = list => { const n = {}; list.forEach(p => { if (p.kind === "man") n[p.tag] = (n[p.tag] || 0) + 1; }); list.forEach(p => { if (p.kind === "man" && n[p.tag] > 1) p.tag = p.first[0] + ". " + p.tag; }); return list; };      /* two men with one name get their first letter */

  /* a set with everything that is known about its pieces. find(ids) also knows men who are not in it any more */
  const books = {};
  const book = S => books[S.k] || (books[S.k] = (async () => {
    const have = new Map(), B = {list:[], have, rows:[]};
    if (S.team){ let T = []; try { T = (await AR.api("teams", {league:S.g}, 6e5)).teams || []; } catch (_) {} B.list = LOUD[S.g].map(t => team(t, S.g, T.find(x => x.t === t))); }
    else if (!S.pals){ B.rows = (await AR.api("pool", {league:S.g}, 6e5)).rows || []; B.list = twins(S.pick(B.rows.slice()).map(r => man(r, S))); if (!B.list.length) throw new Error("Nobody to rank yet. Try again in a bit."); }
    B.list.forEach(p => have.set(p.id, p));
    B.find = async ids => {
      const miss = ids.filter(i => !have.has(i)); if (!miss.length) return;
      if (S.pals){ miss.forEach(i => have.set(i, pal(i))); return; } if (S.team) return;
      miss.forEach(i => { const r = B.rows.find(x => String(x.id) === i); if (r) have.set(i, man(r, S)); });
      if (miss.some(i => !have.has(i))) try { const P = await AR.api("players", {league:S.g}, 6e5); miss.forEach(i => { if (have.has(i)) return; const r = P.rows.find(x => String(x[0]) === i); if (r){ const p = man({id:r[0], name:r[1], t:r[2], num:r[3], pos:r[4]}, {g:S.g}); if (r[7]) p.stat = {v:AR.num(r[7]), n:r[7], label:STAT[r[6]] || String(r[6]).toLowerCase()}; have.set(i, p); } }); } catch (_) {}
    };
    return B;
  })().catch(e => { delete books[S.k]; throw e; }));

  /* ---------- the short code. "1", the five tiers with a line between them, two letters that prove it arrived whole. A team is one letter, a player four ---------- */
  const W = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz", to62 = (n, len) => { let s = ""; do { s = W[n % 62] + s; n = Math.floor(n / 62); } while (n > 0); return s.padStart(len, "0"); }, un62 = s => [...s].reduce((n, c) => n * 62 + W.indexOf(c), 0), sum = s => { let a = 7; for (const c of s) a = (a * 31 + c.charCodeAt(0)) % 3844; return to62(a, 2); };
  const names = list => list.join("."), clean = s => String(s || "").replace(/[^\p{L}\p{N} ']/gu, "").replace(/\s+/g, " ").trim().slice(0, 12);
  const code = (S, t, pals) => { const one = id => S.pals ? W[pals.indexOf(id)] : S.team ? W[ABC[S.g].indexOf(id)] : Number(id) < 14776336 ? to62(Number(id), 4) : "-" + to62(Number(id), 6), b = "1" + t.map(r => r.map(one).join("")).join("_"); return b + sum(b + (S.pals ? names(pals) : "")); };
  function decode(S, c, n){
    try {
      const pals = S.pals ? String(n || "").split(".").map(clean).filter(Boolean).slice(0, 12) : [], b = String(c).slice(0, -2); if (b[0] !== "1" || !/^[\w-]+$/.test(c) || sum(b + (S.pals ? names(pals) : "")) !== String(c).slice(-2)) return null;
      const seen = new Set(), t = b.slice(1).split("_").map(r => { const out = []; if (!S.pals && !S.team && !/^([^\W_]{4}|-[^\W_]{6})*$/.test(r)) throw 0; for (let i = 0; i < r.length;){ let id; if (S.pals) id = pals[W.indexOf(r[i++])]; else if (S.team) id = ABC[S.g][W.indexOf(r[i++])]; else if (r[i] === "-"){ id = String(un62(r.slice(i + 1, i + 7))); i += 7; } else { id = String(un62(r.slice(i, i + 4))); i += 4; } if (id && !seen.has(id)){ seen.add(id); out.push(id); } } return out; });
      return t.length === 5 && seen.size ? {t, pals} : null;
    } catch (_) { return null; }
  }

  /* ---------- what this device keeps ---------- */
  let mem = null; const all = () => { const s = AR.store.get("tiers") || mem; return s && s.lists ? s : {lists:{}, us:[], mode:""}; }, keep = fn => { const s = all(); fn(s); mem = s; AR.store.set("tiers", s); };      /* mem: some phones keep nothing, then the list lives as long as the page */
  const mine = k => { const l = all().lists[k]; return l && Array.isArray(l.t) && l.t.length === 5 && Array.isArray(l.q) && (k !== "day" || l.day === AR.day()) ? l : null; }, count = t => t.reduce((n, r) => n + r.length, 0);
  const me = () => clean(AR.first(AR.store.get("ko_name") || "")), whose = (n, S) => (n ? n + (/s$/i.test(n) ? "' " : "'s ") : "My ") + (S.pals ? "friends" : S.k === "nfl" || S.k === "nba" ? S.name : S.k === "stars" ? "NBA stars" : S.few);
  const linkOf = (S, L, more) => { const u = new URL(location.origin + "/tiers"); u.searchParams.set("set", S.base || S.k); u.searchParams.set("t", code(S, L.t, L.q)); if (S.pals) u.searchParams.set("n", names(L.q)); if (me()) u.searchParams.set("from", me()); Object.entries(more || {}).forEach(([k, v]) => u.searchParams.set(k, v)); return u.href; };

  /* ---------- where we are: the address says it, so a reload and the back button work ---------- */
  let S = null, B = null, L = null, F = null, mode = "fast", past = [], held = null, turn = 0; const nodes = new Map();
  const go = (q, swap) => { const u = "/tiers" + (q ? "?" + new URLSearchParams(q) : ""); history[swap ? "replaceState" : "pushState"]({}, "", u); route(); };
  const here = more => { const q = Object.fromEntries(new URLSearchParams(location.search)); ["show", "do", "edit"].forEach(k => delete q[k]); return Object.assign(q, more || {}); };
  addEventListener("popstate", () => route());
  const paint = (view, ...kids) => { root.className = "is-" + view; doc.classList.toggle("tl-tight", view === "play" || view === "load"); doc.classList.remove("tl-deep"); const lost = root.contains(document.activeElement); root.replaceChildren(...kids.flat().filter(Boolean)); if (lost){ root.tabIndex = -1; root.focus({preventScroll:true}); } scrollTo(0, 0); };
  async function route(){
    const q = new URLSearchParams(location.search), my = ++turn; AR.shut(); drop(true); if (chLast) chLast.remove(); S = setOf(q.get("set")); F = null; L = null; past = []; held = null; nodes.clear();
    if (!S) return home();
    document.title = S.name + " tier list | Exile"; const t = q.get("t"), from = clean(q.get("from")) || "A friend", f = t ? decode(S, t, q.get("n")) : null;
    if (t && !f) return broken();
    if (!B || B.S !== S) paint("load", h("div", "tl-boot2", el("span", "skel tl-sk1"), el("span", "skel tl-sk2"), el("span", "skel tl-sk3"), el("span", "skel tl-sk4")));
    try { B = await book(S); B.S = S; L = mine(S.k); await B.find([...(L ? L.q : []), ...(f ? f.t.flat() : [])]); } catch (e) { if (my === turn) oops(e.message); return; }
    if (my !== turn) return;
    if (L){ const ok = i => B.have.has(i); L.q = L.q.filter(ok); L.t = L.t.map(r => r.filter(ok)); L.s = (L.s || []).filter(ok); if (!L.q.length) L = null; }
    if (f){ F = {name:from, t:f.t.map(r => r.filter(i => B.have.has(i))), pals:f.pals}; F.n = count(F.t); if (!F.n) return broken(); if (q.get("show")) return look(); const same = L && L.done && JSON.stringify(L.t) === JSON.stringify(F.t); if (same && !q.get("do")) return go({set:S.k}, true);      /* he opened his own link */
      if (L && L.done && !q.get("edit")) return q.get("do") ? fight() : go(here({do:1}), true); if (!q.get("do")) return tease(); if (!L || !count(L.t)) L = fresh(few()); else { const f = whole(), both = L.q.filter(i => f.includes(i)).length; L.q = L.q.concat(few().filter(i => !L.q.includes(i)).slice(0, Math.max(0, Math.min(FEW, f.length) - both))); } return play(q.get("edit") ? "board" : ""); }
    if (S.pals && !L) return crew();
    if (L && L.done && !q.get("edit")) return done();
    if (!L) L = fresh(few()); play(q.get("edit") ? "board" : rapid ? "fast" : "");
  }
  /* twelve is the way in: the biggest names of the set (or of the list a friend sent). All of them is one tap away, before the first one and again at the end */
  const FEW = 12, whole = () => { const b = B.list.map(p => p.id); if (!F) return b; const f = F.t.flat(); return b.filter(i => f.includes(i)).concat(f.filter(i => !b.includes(i))); }, few = () => { const w = whole(); return S.pals || w.length < FEW + 3 ? w : w.slice(0, FEW); }, rest = () => S.pals ? [] : whole().filter(i => !L.q.includes(i)), addAll = () => { L.q = L.q.concat(rest()); L.s = []; L.done = 0; save(); };
  const fresh = q => ({q:q.slice(), t:[[], [], [], [], []], s:[], at:Date.now(), done:0, day:AR.day()}), save = () => { L.at = Date.now(); keep(s => { s.lists[S.k] = L; }); };
  const oops = text => paint("oops", h("div", "pan none", STK.empty("oops"), el("h2", null, "That did not load"), el("p", null, text), h("div", "actions", btn("Try again", "btn is-go", route), btn("All lists", "btn btn--ghost", () => go()))));
  const broken = () => paint("oops", h("div", "pan none", STK.empty("oops"), el("h2", null, "This link is broken"), el("p", null, "A piece of it got lost on the way. Ask for it again, or make your own list."), h("div", "actions", btn("Make my own", "btn is-go", () => go({set:S.k})), btn("All lists", "btn btn--ghost", () => go()))));

  /* ---------- all sets, and the lists you made ---------- */
  /* the first screen is the game itself: the next man of the list stands there, the others wait behind him, five fat buttons under them. The first tap is his tier, then it goes on in the list */
  let rapid = false;
  function door(x){
    const l0 = mine(x.k), row = h("div", "tn__r"), txt = h("div", "tn__t"), dots = h("span", "tn__d"), open = h("a", "tn__o", el("span", null, "Open the board")), keys = h("div", "keys tn__k", ...TIERS.map((t, i) => { const b = btn("", "key key--" + KEY[i], () => rate(i)); b.append(el("b", null, t), el("kbd", null, String(i + 1))); b.setAttribute("aria-label", t + ", key " + (i + 1)); b.style.setProperty("--k", i); b.disabled = true; return b; }));
    const box = h("section", "tn is-off", h("header", "tn__h", h("div", null, AR.loud(el("h1"), "Tier list"), h("p", "sub", x.k === "day" ? "Today's five " + setOf(x.base).few : x.name, el("span", "tn__q", x.team ? "Where do they go?" : "Where does he go?"))), h("div", "tn__w", open, dots)), row, txt, keys); let b = null, gone = false; open.href = "/tiers?set=" + x.k; open.append(ico("next")); open.addEventListener("click", e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go({set:x.k}); });
    book(x).then(B0 => { if (!box.isConnected && !root.contains(box)) return; b = B0; const q = l0 ? l0.q : B0.list.slice(0, x.k === "day" ? 5 : FEW).map(p => p.id), done = id => !!l0 && l0.t.some(r => r.includes(id)), line = q.filter(id => !done(id) && b.have.has(id)).map(id => b.have.get(id)), p = line[0]; if (!p) return;
      row.replaceChildren(...line.slice(0, 5).map(m => h("span", "tn__m tn__m--" + m.kind, h("i", null, art(m, true))))); if (p.kind !== "pal") AR.dye(box, p.t, p.g); box.dataset.t = p.t; dots.replaceChildren(...(q.length < 13 ? q : []).map(id => el("i", done(id) ? "is-on" : id === p.id ? "is-now" : ""))); dots.setAttribute("aria-hidden", "true");
      txt.replaceChildren(...[p.first ? el("span", "st__f", p.first) : null, AR.big("st__n", p.last), h("p", "st__w", p.kind === "man" ? h("span", "st__team", p.t ? ART.mark(p.t, p.g) : null, (p.t ? ART.team(p.t, p.g).nick : "No team") + " " + p.pos) : null, p.stat ? h("span", "st__stat", el("b", null, p.stat.v), " ", p.stat.label) : null)].filter(Boolean)); box.classList.remove("is-off"); [...keys.children].forEach(k => { k.disabled = false; }); }).catch(() => { row.replaceChildren(h("span", "tn__m", AR.sticker("tiers"))); });
    async function rate(i){
      if (!b || gone) return; gone = true; S = x; B = b; B.S = S; L = mine(S.k) || fresh(few()); const id = nextUp() || left()[0]; if (!id) return go({set:x.k}); const was = JSON.stringify([L.t, L.s]), man_ = row.firstChild, k = keys.children[i]; L.t[i].push(id); save(); k.classList.add("is-tap"); AR.snd(i === OUT ? "stamp" : "fly"); AR.buzz(i === OUT ? [20, 30, 40] : 12);
      if (!AR.CALM.matches && man_){ const a = man_.getBoundingClientRect(), z = k.getBoundingClientRect(); if (i === OUT){ man_.append(h("span", "ghostfly__s", STK.stamp("Exiled"))); await wait(330); } await man_.animate([{transform:"none"}, {transform:"translateY(-26px) scale(1.06) rotate(-4deg)", offset:.35}, {transform:`translate(${z.left + z.width / 2 - a.left - a.width / 2}px,${z.top + z.height / 2 - a.top - a.height / 2}px) scale(.2) rotate(${i === OUT ? 30 : 8}deg)`, opacity:.5}], {duration:360, easing:"cubic-bezier(.45,.05,.55,1)", fill:"forwards"}).finished.catch(Object); }
      rapid = true; go({set:x.k}); await wait(60); rapid = false; const n = nodes.get(id); if (!n || !n.isConnected) return; past = [was]; const u = root.querySelector(".st__u"); if (u) u.disabled = false; land(n, i); chirp(i, id, n);
    }
    box.rate = rate; return box;
  }
  addEventListener("keydown", e => { const n = "12345".indexOf(e.key), box = root.querySelector(".is-home .tn, .tn"); if (n < 0 || e.key.length !== 1 || !box || !box.rate || AR.open() || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; e.preventDefault(); e.stopImmediatePropagation(); box.rate(n); });
  function home(){
    document.title = "Tier list | Exile"; const s = all(), SP = AR.sport ? AR.sport() : AR.league(), made = SETS.filter(x => { const l = mine(x.k); return l && l.done; }), box = h("div", "sets"), rank = SETS.filter(x => !made.includes(x)).sort((a, b) => (b.k === "day") - (a.k === "day") || (b.g === SP) - (a.g === SP)), first = rank.find(x => !x.pals);
    rank.filter(x => x !== first).concat(made).forEach((x, i) => {
      const l = mine(x.k), n = l ? count(l.t) : 0, a = h("a", "set set--" + x.k, h("span", "set__a"), h("span", "set__t", el("b", null, x.name), el("small", null, l && l.done ? x.k === "day" ? "Done. Five new ones tomorrow" : "Done. Open it" : n ? n + " of " + l.q.length + ". Keep going" : x.k === "day" ? cap(x.few) + ". The same for everybody" : x.pals ? "Up to 12 names" : (x.team ? "12 or all " : "Top 12 or all ") + x.n)), l && l.done ? h("span", "set__ok", ico("check")) : null); a.href = "/tiers?set=" + x.k; a.style.setProperty("--i", i);
      a.addEventListener("click", e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go({set:x.k}); }); const at = a.querySelector(".set__a"), put = list => { at.replaceChildren(...list.map(p => h("i", null, art(p)))); };
      if (x.pals) put((s.us && s.us.length > 2 ? s.us : ["Maya", "Jake", "Priya"]).slice(0, 3).map(pal)); else if (x.team) put(LOUD[x.g].slice(0, 3).map(t => team(t, x.g))); else { put([0, 1, 2].map(() => ({kind:"man", t:"", num:"", g:x.g}))); book(x).then(b => { if (a.isConnected) put(b.list.slice(0, 3)); }).catch(() => {}); }
      box.append(a);
    });
    const list = h("div", "mades"); made.forEach(x => { const l = mine(x.k), c = btn("", "made", () => go({set:x.k})); c.setAttribute("aria-label", "Open your list: " + x.name); c.append(h("span", "made__h", el("b", null, x.name), el("small", null, AR.date(new Date(l.at).toISOString()))), h("span", "made__b", ...KEY.map(k => h("span", "made__r tr--" + k)))); list.append(c); book(x).then(async b => { await b.find(l.q); c.querySelectorAll(".made__r").forEach((r, i) => r.replaceChildren(el("em"), ...l.t[i].slice(0, 8).map(id => b.have.get(id)).filter(Boolean).map(p => h("i", null, art(p, false, i)))));}).catch(() => {}); });
    paint("home", first ? door(first) : AR.hero({game:"tiers", title:"Tier list", sub:"Rank them all, Elite to Exiled. Then send it and start a fight."}), made.length ? h("section", null, h("div", "hd", el("h2", null, "Your lists"), el("span", "sub", "On this phone only")), list) : null, h("div", "hd", el("h2", null, first ? "Or rank these" : "Rank something else")), box, AR.next("tiers"));
    if (lap.matches) root.querySelectorAll(".hd .sub").forEach(n => { n.textContent = "On this laptop only"; });
  }

  /* ---------- your friends: type the names, they become little guys ---------- */
  function crew(){
    let us = (all().us || []).map(clean).filter(Boolean).slice(0, 12); const f = AR.field("A first name", {type:"text", maxlength:"12", autocomplete:"off", autocapitalize:"words", spellcheck:"false", enterkeyhint:"done", placeholder:"Maya", id:"tl-add"}), form = h("form", "crew__f", f.f, Object.assign(btn("Add", "btn"), {type:"submit"})), yard = h("div", "crew__g"), start = btn("Rank them", "btn is-go btn--loud btn--wide", () => { L = fresh(us); save(); go({set:"us"}, true); }), note = el("p", "sub");
    const draw = last => { yard.replaceChildren(...Array.from({length:12}, (_, i) => { const n = us[i]; if (!n) return h("span", "crew__s", el("i", null, String(i + 1))); const b = btn("", "crew__s is-on" + (n === last ? " is-new" : ""), () => { us = us.filter(x => x !== n); draw(); f.i.focus(); }); b.append(STK.guy("happy", n), AR.big("", n), h("span", "crew__x", ico("x"))); b.setAttribute("aria-label", "Take " + n + " off"); return b; })); start.disabled = us.length < 3; note.textContent = us.length < 3 ? "Three or more to start. " + (3 - us.length) + " to go." : us.length === 12 ? "Full house. Now be honest." : us.length + " in. Room for " + (12 - us.length) + " more."; keep(s => { s.us = us; }); };
    form.addEventListener("submit", e => { e.preventDefault(); String(f.i.value).split(/[,\n]/).map(clean).filter(Boolean).forEach(n => { n = cap(n); if (us.length >= 12) return AR.toast("Twelve is the limit. Somebody has to stay home.", true); if (us.some(x => x.toLowerCase() === n.toLowerCase())) return AR.toast(n + " is already in.", true); us.push(n); AR.buzz(10); draw(n); say(n + " is in."); }); f.i.value = ""; f.i.focus(); });
    paint("crew", top("Your friends"), h("p", "sub crew__p", "Who is in the chat? First names only. They stay here until you send the list."), form, note, yard, start); draw(); if (lap.matches) f.i.focus();
  }
  const top = (t, ...kids) => { const b = btn("", "th__b", () => go()); b.append(ico("back")); b.setAttribute("aria-label", "All tier lists"); return h("header", "th", b, Object.assign(el("h1", "th__t"), {}).appendChild(AR.big("", t)).parentNode, ...kids); };

  /* ---------- the board, for both ways of ranking ---------- */
  const node = id => {
    if (nodes.has(id)) return nodes.get(id); const p = B.have.get(id), b = btn("", "pc pc--" + p.kind); b.dataset.id = id; if (p.kind !== "pal") AR.dye(b, p.t, p.g); else b.classList.add("is-pal");
    b.append(h("span", "pc__a", art(p))); if (p.kind !== "team") b.append(AR.big("pc__n", p.tag)); nodes.set(id, b); return b;
  };
  const tierOf = id => L.t.findIndex(r => r.includes(id)), left = () => L.q.filter(i => tierOf(i) < 0), nextUp = () => L.q.find(i => tierOf(i) < 0 && !L.s.includes(i)), nameOf = id => B.have.get(id).full;
  const rows = () => [...root.querySelectorAll(".tr")], cell = i => root.querySelector('.tr[data-tier="' + i + '"] .tr__p');
  function dress(n, tier){      /* a piece says where it is, and a little guy feels it */
    const id = n.dataset.id, p = B.have.get(id); n.setAttribute("aria-label", cap(p.full) + ". " + (tier < 0 ? "Not ranked" : "In " + TIERS[tier]) + (held === id ? ". Picked up" : "")); n.setAttribute("aria-pressed", String(held === id)); n.classList.toggle("is-held", held === id); n.tabIndex = mode === "fast" ? -1 : 0;
    if (p.kind === "pal" && n.dataset.mood !== String(tier)){ n.dataset.mood = tier; n.firstChild.replaceChildren(art(p, false, tier)); }
  }
  function squeeze(){      /* in the fast way every tier is one line: the pieces overlap like cards in a hand */
    if (mode !== "fast") return; const R = rows().map(r => { const c = r.querySelector(".tr__p"); return [c, c.clientWidth - 8, c.children.length, c.firstElementChild ? c.firstElementChild.offsetWidth : 0]; }); R.forEach(([c, w, n, p]) => { const g = n > 1 ? Math.min(3, (w - p * n) / (n - 1)) : 0; c.style.setProperty("--gap", g + "px"); });
  }
  function draw(skip){
    const old = AR.CALM.matches ? null : new Map([...nodes.values()].filter(n => n.isConnected && n !== skip).map(n => [n, n.getBoundingClientRect()]));
    L.t.forEach((r, i) => { const c = cell(i); if (!c) return; const w = r.map(node); if (w.length !== c.children.length || w.some((n, k) => c.children[k] !== n)) c.replaceChildren(...w); w.forEach((n, k) => { dress(n, i); n.style.setProperty("--r", i === OUT ? [-7, 5, -4, 8, -9, 3][k % 6] + "deg" : "0deg"); }); c.parentNode.querySelector(".tr__c").textContent = r.length || ""; c.parentNode.classList.toggle("is-empty", !r.length); });
    const tray = $("tl-tray"); if (tray){ const w = left().map(node); tray.replaceChildren(...w); w.forEach(n => { dress(n, -1); n.style.setProperty("--r", "0deg"); }); }
    root.classList.toggle("has-held", !!held); squeeze(); side();
    if (old) old.forEach((a, n) => { if (!n.isConnected || !a.width) return; const b = n.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top; if (Math.abs(dx) + Math.abs(dy) > 2) n.animate([{transform:`translate(${dx}px,${dy}px)`}, {transform:"none"}], {duration:230, easing:"cubic-bezier(.2,.9,.3,1)"}); });
  }
  const snap = () => { past.push(JSON.stringify([L.t, L.s])); if (past.length > 80) past.shift(); };
  function move(id, tier, at, skip){
    const was = tierOf(id), wasAt = was < 0 ? -1 : L.t[was].indexOf(id); if (tier < 0 && was < 0) return draw(skip); snap(); L.t.forEach(r => { const i = r.indexOf(id); if (i >= 0) r.splice(i, 1); }); L.s = L.s.filter(x => x !== id);
    if (tier >= 0) L.t[tier].splice(at === undefined ? L.t[tier].length : Math.min(at, L.t[tier].length), 0, id); if (was === tier && L.t[tier].indexOf(id) === wasAt) past.pop(); save(); draw(skip); say(cap(nameOf(id)) + (tier < 0 ? " is back on the bench." : " is in " + TIERS[tier] + ".")); if (tier >= 0 && was !== tier){ const n = node(id); land(n, tier); setTimeout(() => { if (n.isConnected && tierOf(id) === tier) chirp(tier, id, n); }, AR.CALM.matches ? 0 : 420); }
  }
  function land(n, tier){      /* whatever lands in the red zone falls, and gets the stamp */
    const r = cell(tier).parentNode; r.classList.remove("is-hit"); void r.offsetWidth; r.classList.add("is-hit"); AR.buzz(tier === OUT ? [20, 30, 40] : 12); if (AR.CALM.matches) return;
    if (tier !== OUT) return n.animate([{transform:"scale(1.24)"}, {transform:"scale(.94)", offset:.6}, {transform:"none"}], {duration:260, easing:"ease-out"});
    n.animate([{transform:"translateY(-46px) rotate(-24deg)", opacity:.2}, {transform:"translateY(5px) rotate(9deg)", opacity:1, offset:.55, easing:"ease-out"}, {transform:"translateY(-7px) rotate(-5deg)", offset:.76, easing:"ease-in"}, {transform:"none"}], {duration:520, easing:"cubic-bezier(.6,0,.9,.5)"});
    r.querySelectorAll(".tr__s").forEach(x => x.remove()); const s = h("span", "tr__s", STK.stamp("Exiled")); r.append(s); setTimeout(() => s.remove(), 1050);
  }
  function undo(){ if (!past.length) return; const [t, s] = JSON.parse(past.pop()), was = nextUp(); L.t = t; L.s = s; held = null; save(); draw(); if (mode === "fast" && nextUp() !== was) show(-1); say("Undone."); AR.buzz(8); }

  function play(want){
    if (S.pals && !L) return crew(); mode = want || all().mode || (lap.matches ? "board" : "fast"); if (mode === "fast" && !nextUp()) mode = "board";
    const seg = h("div", "seg th__s"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "How to rank"); [["fast", "Fast", "bolt"], ["board", "Board", "games"]].forEach(([k, t, i]) => { const b = btn("", "", () => { if (mode === k) return; keep(s => { s.mode = k; }); held = null; if (k === "fast" && !nextUp()){ L.s = []; if (!nextUp()) return AR.toast("Everybody has a tier. Move them on the board."); } play(k); }); b.append(ico(i), el("span", null, t)); b.setAttribute("aria-label", t); b.setAttribute("aria-pressed", String(k === mode)); seg.append(b); });
    const board = h("div", "tb", ...TIERS.map((t, i) => { const l = btn("", "tr__l", () => tapRow(i)); l.append(el("b", null, t)); l.setAttribute("aria-label", mode === "fast" ? t : "Put it in " + t); if (mode === "fast") l.tabIndex = -1; const r = h("section", "tr tr--" + KEY[i], l, h("div", "tr__p"), el("span", "tr__c")); r.dataset.tier = i; r.setAttribute("aria-label", t); r.querySelector(".tr__p").dataset.tier = i; r.querySelector(".tr__p").dataset.say = ["Build a whole team around them", "You brag about them", "Fine. Just fine.", "You watch through your fingers", "Off the island"][i]; return r; }));
    const sd = h("div", "sd", mode === "fast" ? [h("div", "st", h("div", "st__in")), h("div", "keys", ...TIERS.map((t, i) => { const b = btn("", "key key--" + KEY[i], () => put(i)); b.append(el("b", null, t), el("kbd", null, String(i + 1))); b.setAttribute("aria-label", t + ", key " + (i + 1)); return b; }))] : h("div", "bench", h("div", "bench__h", el("h2", null, "The bench"), el("p", null, "")), h("div", "bench__f"), h("div", "bench__p")));
    if (mode === "board") sd.querySelector(".bench__p").id = "tl-tray";
    paint("play", F ? h("p", "vsbar", STK.guy("smug", F.name), h("span", null, el("b", null, F.name), " did theirs. Your turn.")) : null, top(S.name, seg), h("div", "tl-in", mode === "fast" ? board : h("div", "tbw", board, h("p", "tb__f", rest().length ? btn("Add the other " + rest().length, "linkbtn", () => { addAll(); play("board"); }) : null, Object.assign(btn("Start over", "linkbtn", again), {id:"tl-again"}))), sd)); root.classList.add("is-" + mode); root.classList.toggle("is-few", mode === "fast" && L.q.length < 9); board.classList.add("p-" + (S.team ? "team" : S.pals ? "pal" : "man")); draw(); if (mode === "fast") show(1, true);
  }
  function side(){
    if (mode === "fast") return; const f = root.querySelector(".bench__f"), p = root.querySelector(".bench__h p"), n = left().length, k = count(L.t); if (!f) return; root.querySelector(".bench").classList.toggle("is-empty", !n);
    p.textContent = held ? "Now tap a row." : n ? (lap.matches ? "Drag them over. Or press 1 to 5." : innerWidth < 360 ? "Drag or tap." : "Drag one up or tap it.") : "Everybody has a tier."; root.querySelector(".bench__h h2").textContent = n ? n + " to go" : "All ranked";
    const u = AR.btnIco("back", "Undo", "btn btn--ghost btn--small", undo), d = btn(n ? "Done" : "Show it off", "btn is-go" + (n ? " btn--small" : " btn--loud"), finish), z = $("tl-again"), foc = document.activeElement && f.contains(document.activeElement); u.disabled = !past.length; d.disabled = k < 3; if (z) z.disabled = !k; const cut = !k && !S.pals && whole().length > FEW + 2; f.replaceChildren(...(cut ? [howMany(() => play("board"))] : [u, d])); f.classList.toggle("is-all", !n); if (foc) (u.disabled ? d : u).focus();
  }
  const again = () => { AR.sheet("Start over?", el("p", "sub", "Everybody goes back to the bench. This list is gone."), h("div", "actions", btn("Start over", "btn btn--danger", () => { AR.shut(); if (S.pals && !F) keep(s => { delete s.lists.us; }); else { L = fresh(few()); save(); } go(F ? here({do:1}) : {set:S.k}, true); }), btn("Keep it", "btn btn--ghost", () => AR.shut()))); };

  /* ---------- fast: one at a time ---------- */
  const howMany = then => { const w = whole(), g = h("div", "seg st__cut"); g.setAttribute("role", "group"); g.setAttribute("aria-label", "How many"); [[S.team ? "12 loudest" : "Top 12", few()], ["All " + w.length, w]].forEach(([t, q]) => { const b = btn(t, "", () => { if (L.q.length === q.length) return; L.q = q.slice(); save(); AR.buzz(8); then(); say(t + "."); }); b.setAttribute("aria-pressed", String(L.q.length === q.length)); g.append(b); }); return g; };
  let busy = false;
  function show(dir, first){
    const box = root.querySelector(".st__in"), id = nextUp(); if (!box) return; if (!id) return finish(); const p = B.have.get(id), n = L.q.length - L.q.filter(i => tierOf(i) < 0 && !L.s.includes(i)).length + 1, c = h("div", "st__c st__c--" + p.kind); if (p.kind !== "pal") AR.dye(c, p.t, p.g); c.dataset.id = id; c.dataset.t = p.kind === "pal" ? "" : p.t;
    const u = AR.btnIco("back", "Undo", "st__u", undo), k = btn("Skip", "st__u st__u--r", skip); k.append(ico("next")); u.disabled = !past.length;
    c.append(h("i", "st__beam"), h("div", "st__a", art(p, true, -1)), h("div", "st__t", p.first ? el("span", "st__f", p.first) : null, AR.big("st__n", p.last), h("p", "st__w", p.kind === "man" ? h("span", "st__team", p.t ? ART.mark(p.t, p.g) : null, (p.t ? ART.team(p.t, p.g).nick : "No team") + " " + p.pos) : null, p.stat ? h("span", "st__stat", el("b", null, p.stat.v), " ", p.stat.label) : p.kind === "pal" ? h("span", "st__stat", "No stats. Just vibes.") : null)));
    const old = [...box.querySelectorAll(".st__c")]; box.querySelectorAll(".st__bar").forEach(x => x.remove()); const cut = !past.length && !count(L.t) && !L.s.length && !S.pals && whole().length > FEW + 2 ? howMany(() => show(1, true)) : null; old.forEach(o => { if (AR.CALM.matches || o.dataset.gone) o.remove(); else { const a = o.animate([{transform:"none", opacity:1}, {transform:`translateX(${dir > 0 ? -60 : 60}%) rotate(${dir > 0 ? -6 : 6}deg)`, opacity:0}], {duration:200, easing:"ease-in"}); a.onfinish = a.oncancel = () => o.remove(); } }); box.append(c, h("div", "st__bar", ...(cut ? [cut] : [u, h("span", "st__k", el("b", null, String(n)), " of " + L.q.length)]), k));
    if (!first && !AR.CALM.matches) c.animate([{transform:`translateX(${dir > 0 ? 70 : -70}%) rotate(${dir > 0 ? 7 : -7}deg)`, opacity:0}, {transform:"none", opacity:1}], {duration:300, easing:"cubic-bezier(.2,1.2,.35,1)"});
    say(cap(p.full) + (p.stat ? ". " + p.stat.v + " " + p.stat.label : "") + ". " + n + " of " + L.q.length + ".");
  }
  function skip(){ const id = nextUp(); if (!id || busy) return; snap(); L.s.push(id); save(); show(1); }
  /* somebody always answers. A bubble at the row where it landed, always about the fans or the chat, never about the man himself. Nobody has to wait for it */
  const CHIRP = {all:[["No argument here. Yet.", "The {t} fans just exhaled.", "The {t} fans owe you lunch.", "Safe. Somebody will still yell."], ["Good: the word for dodging a fight.", "The {t} fans will take it. For now.", "Polite. Suspicious, but polite."], ["Mid hurts more than exiled.", "The {t} fans read that twice.", "The quietest insult there is."], ["The {t} fans are typing.", "Somebody's uncle just muted you.", "Bold. Turn off your notifications."], ["The {t} fans want a word.", "Screenshot taken.", "A {t} fan just dropped a plate.", "That one goes in the group chat.", "The {t} fans left you on read."]],
    pal:[["{t} will never shut up about this.", "{t} paid for this, right?"], ["{t} says thanks. Through teeth.", "{t} was hoping for elite."], ["{t} will pretend not to care.", "{t} is reading this twice."], ["{t} is typing.", "{t} needs a minute."], ["{t} has left the chat.", "Dinner with {t} is off.", "{t} was warned."]]}, chBag = {}; let chLast = null;
  function chirp(i, id, n){
    const p = B.have.get(id), pal = p.kind === "pal", who = pal ? p.full : p.t ? ART.team(p.t, p.g).nick : "", k = (pal ? "p" : "a") + i, pool = (pal ? CHIRP.pal : CHIRP.all)[i].filter(x => who || !x.includes("{t}")), bag = chBag[k] && chBag[k].length ? chBag[k] : (chBag[k] = AR.shuffle(pool)), t = bag.pop().replace("{t}", who), r = (n.closest("[data-t],[data-tier]") || n.parentNode).getBoundingClientRect(), b = h("span", "chirp chirp--" + KEY[i], t); if (!r.width) return;
    if (chLast) chLast.remove(); chLast = b; b.style.top = Math.max(70, r.top + Math.min(r.height, 60) / 2) + "px"; const q = n.getBoundingClientRect(); if (mode === "board" && lap.matches && q.right + 360 < innerWidth){ b.classList.add("is-l"); b.style.left = q.right + 14 + "px"; } else b.style.right = Math.max(10, innerWidth - r.right + 6) + "px"; document.body.append(b); AR.speak(t); setTimeout(() => { b.classList.add("is-off"); setTimeout(() => b.remove(), 260); }, 1900);
  }
  async function put(i){
    const id = nextUp(); if (!id || busy) return; busy = true; const c = root.querySelector('.st__c[data-id="' + CSS.escape(id) + '"]'), a = c && c.querySelector(".st__a > svg"), from = a && a.getBoundingClientRect(), n = node(id), calm = AR.CALM.matches || !from || !from.width, key = root.querySelector(".key--" + KEY[i]); if (key){ key.classList.add("is-tap"); setTimeout(() => key.classList.remove("is-tap"), 160); }
    snap(); L.t[i].push(id); save(); draw(n); say(cap(nameOf(id)) + " is in " + TIERS[i] + "."); AR.snd(i === OUT ? "stamp" : "fly"); setTimeout(() => { if (n.isConnected) chirp(i, id, n); }, calm ? 0 : i === OUT ? 620 : 300);
    if (calm){ busy = false; land(n, i); return show(1); }
    const to = n.getBoundingClientRect(), g = h("div", "ghostfly", a.cloneNode(true)); g.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px`; document.body.append(g); c.dataset.gone = 1; a.style.opacity = 0; n.style.opacity = 0;
    const dx = to.left + to.width / 2 - from.left - from.width / 2, dy = to.top + to.height / 2 - from.top - from.height / 2, k = to.width / from.width;
    if (i === OUT){ const s = h("span", "ghostfly__s", STK.stamp("Exiled")); g.append(s); AR.buzz(30); await wait(300); }
    const run = g.animate([{transform:"none"}, {transform:`translate(${dx * .3}px,${dy * .45 - 24}px) scale(${(1 + k) / 1.7}) rotate(${i === OUT ? 24 : -9}deg)`, offset:.42}, {transform:`translate(${dx}px,${dy}px) scale(${k}) rotate(${i === OUT ? -14 : 4}deg)`}], {duration:i === OUT ? 380 : 330, easing:"cubic-bezier(.45,.05,.45,1)"});
    setTimeout(() => { busy = false; show(1); }, i === OUT ? 120 : 90); run.onfinish = run.oncancel = () => { g.remove(); n.style.opacity = ""; if (n.isConnected) land(n, i); };
  }

  /* ---------- board: tap, tap ---------- */
  function hold(id){ held = held === id ? null : id; AR.buzz(8); draw(); if (held) say(cap(nameOf(id)) + " picked up. Now choose a row."); }
  function tapRow(i){ if (mode === "fast") return toBoard(); if (!held) return AR.toast("Tap a " + (S.team ? "team" : S.pals ? "friend" : "player") + " first."); const id = held; held = null; move(id, i); }
  const toBoard = id => { play("board"); if (id){ held = id; draw(); } };
  let dragged = 0;
  root.addEventListener("click", e => {
    if (!L || !root.classList.contains("is-play")) return; const p = e.target.closest(".pc"), r = e.target.closest(".tr"); if (e.detail && Date.now() - dragged < 350) return; if (p && !p.closest(".tb,.bench")) return;
    if (mode === "fast"){ if (r && !e.target.closest(".tr__l")) toBoard(p && p.dataset.id); return; }
    if (p){ const id = p.dataset.id, t = tierOf(id); if (held && held !== id && t >= 0){ const x = held, at = L.t[t].filter(q => q !== x).indexOf(id); held = null; move(x, t, at); } else hold(id); return; }
    if (r && !e.target.closest(".tr__l") && held) tapRow(Number(r.dataset.tier)); else if (e.target.closest(".bench") && held && tierOf(held) >= 0){ const x = held; held = null; move(x, -1); }
  });

  /* ---------- board: drag and drop. The piece stays where it is until it is let go, a copy hangs on the finger ---------- */
  let D = null;
  root.addEventListener("pointerdown", e => { if (mode !== "board" || !L || e.button || D || !root.classList.contains("is-board")) return; const p = e.target.closest(".pc"); if (!p) return; D = {p, id:p.dataset.id, x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY, pid:e.pointerId, touch:e.pointerType === "touch", on:false, vx:0, tilt:0, over:null, at:0}; });
  const near = (list, x, y) => { for (let i = 0; i < list.length; i++){ const r = list[i].getBoundingClientRect(); if (y < r.top || (y <= r.bottom && x < r.left + r.width / 2)) return i; } return list.length; };
  function lift(){
    const r = D.p.getBoundingClientRect(), g = D.p.cloneNode(true); D.on = true; D.w = r.width; D.h = r.height; held = null; root.classList.remove("has-held"); g.className += " is-ghost"; g.classList.remove("is-held"); g.style.width = r.width + "px"; g.style.height = r.height + "px"; g.setAttribute("aria-hidden", "true"); document.body.append(g); D.g = g; D.p.classList.add("is-lift"); doc.classList.add("tl-drag"); D.slot = h("span", "pc pc--slot"); AR.buzz(12);
    const step = () => { if (!D || !D.on) return; D.tilt += (Math.max(-20, Math.min(20, D.vx * 1.6)) - D.tilt) * .22; D.vx *= .86; D.g.style.transform = `translate(${D.x - D.w / 2}px,${D.y - D.h / 2 - (D.touch ? 26 : 0)}px) rotate(${D.tilt}deg) scale(1.22)`; const bt = lap.matches ? innerHeight - 40 : root.querySelector(".sd").getBoundingClientRect().top - 8, up = D.y < 96 ? -1 : D.y > bt - 34 && D.y < bt + 30 ? 1 : 0; if (up && doc.scrollHeight > innerHeight + 4){ scrollBy(0, up * 7); aim(); } requestAnimationFrame(step); }; step();
  }
  function aim(){
    const y = D.y - (D.touch ? 20 : 0), hit = document.elementFromPoint(Math.max(1, Math.min(innerWidth - 2, D.x)), Math.max(1, Math.min(innerHeight - 2, y))), r = hit && hit.closest(".tr"), b = hit && hit.closest(".bench"), t = r ? Number(r.dataset.tier) : b ? -1 : D.over === null ? null : D.last; if (t === null || t === undefined) return; const s = D.slot.isConnected ? D.slot.getBoundingClientRect() : null; if (s && t === D.last && D.x >= s.left && D.x <= s.right && y >= s.top && y <= s.bottom) return;
    rows().forEach((q, i) => q.classList.toggle("is-over", i === t)); D.over = true; D.last = t; if (t < 0){ D.slot.remove(); return; } const c = cell(t), list = [...c.children].filter(n => n !== D.p && n !== D.slot), at = near(list, D.x, y); if (at !== D.at || D.slot.parentNode !== c){ D.at = at; c.insertBefore(D.slot, list[at] || null); }
  }
  addEventListener("pointermove", e => { if (!D || e.pointerId !== D.pid) return; D.vx = D.vx * .5 + (e.clientX - D.x) * .5; D.x = e.clientX; D.y = e.clientY; if (!D.on){ if (Math.hypot(D.x - D.x0, D.y - D.y0) < 7) return; lift(); } e.preventDefault(); aim(); }, {passive:false});
  addEventListener("touchmove", e => { if (D && D.on && e.cancelable) e.preventDefault(); }, {passive:false});
  function drop(kill){
    if (!D) return; const d = D; D = null; if (!d.on) return; dragged = Date.now(); const from = d.g.getBoundingClientRect(); rows().forEach(q => q.classList.remove("is-over")); d.slot.remove(); d.p.classList.remove("is-lift"); doc.classList.remove("tl-drag"); if (kill){ d.g.remove(); return; }
    if (d.over && d.last !== undefined && d.last !== tierOf(d.id)) AR.snd(d.last === OUT ? "stamp" : "tap"); if (d.over && d.last !== undefined) move(d.id, d.last, d.last < 0 ? undefined : d.at, d.p); const to = d.p.getBoundingClientRect(); if (AR.CALM.matches || !to.width || (d.last === OUT && d.over)){ d.g.remove(); return; }
    d.p.style.opacity = 0; const cx = to.left + to.width / 2 - d.w / 2, cy = to.top + to.height / 2 - d.h / 2, a = d.g.animate([{transform:d.g.style.transform}, {transform:`translate(${cx}px,${cy}px)`}], {duration:150, easing:"ease-out"}); a.onfinish = a.oncancel = () => { d.g.remove(); d.p.style.opacity = ""; };
  }
  addEventListener("pointerup", e => { if (D && e.pointerId === D.pid) drop(); }); addEventListener("pointercancel", e => { if (D && e.pointerId === D.pid) drop(true); }); root.addEventListener("dragstart", e => e.preventDefault()); root.addEventListener("contextmenu", e => { if (e.target.closest(".pc") && !lap.matches) e.preventDefault(); });

  /* ---------- keys: 1 to 5 anywhere, arrows on a piece ---------- */
  addEventListener("keydown", e => {
    if (!L || !root.classList.contains("is-play") || AR.open() || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; const n = Number(e.key), p = e.target.closest && e.target.closest(".pc"), refocus = id => { const x = nodes.get(id); if (x && x.isConnected) x.focus(); };
    if (e.key === "z" || e.key === "u" || e.key === "Backspace"){ e.preventDefault(); return undo(); }
    if (mode === "fast"){ if (n >= 1 && n <= 5){ e.preventDefault(); put(n - 1); } else if (e.key === "s") skip(); return; }
    if (e.key === "Escape" && held){ held = null; return draw(); }
    const id = p ? p.dataset.id : held; if (n >= 1 && n <= 5){ const who = id || left()[0]; if (!who) return; const q = left(), k = q.indexOf(who); held = null; move(who, n - 1); const nx = left(); if (k >= 0 && p) refocus(nx[Math.min(k, nx.length - 1)]); return; }
    if (!p || !/^Arrow/.test(e.key)) return; e.preventDefault(); const t = tierOf(id), d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1, across = e.key === "ArrowLeft" || e.key === "ArrowRight";
    if (held === id){ if (across && t >= 0) move(id, t, Math.max(0, L.t[t].indexOf(id) + d)); else if (!across) move(id, t < 0 ? (d < 0 ? OUT : 0) : Math.max(0, Math.min(OUT, t + d))); refocus(id); return; }
    const line = across ? [...p.parentNode.children] : [...root.querySelectorAll(".pc")]; if (across) (line[line.indexOf(p) + d] || p).focus(); else { const boxes = [...rows().map(r => r.querySelector(".tr__p")), $("tl-tray")].filter(x => x && x.children.length), k = boxes.indexOf(p.parentNode) + d; if (boxes[k]) boxes[k].children[Math.min([...p.parentNode.children].indexOf(p), boxes[k].children.length - 1)].focus(); }
  });
  let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (L && root.classList.contains("is-play")) squeeze(); }, 120); });

  /* ---------- the end: a line about their taste, the picture, the link ---------- */
  function verdict(S, t){      /* the best thing to say first, one more after it. About taste, never about people */
    const n = count(t), [E, , M, , X] = t, out = [], p = id => B.have.get(id), add = (w, a, b) => out.push([w, a, b]), few = k => k === 1 ? S.one : S.few, Num = k => ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][k] || String(k);
    if (S.k === "nfl"){ if (X.includes("DAL")) add(99, "You exiled the Cowboys.", "Respect."); if (E.includes("DAL")) add(90, "Cowboys in Elite.", "This is their year. Again."); if (E.includes("NYJ")) add(84, "The Jets in Elite.", "That takes courage."); if (X.includes("KC")) add(88, "You exiled the Chiefs.", "The whole league thanks you."); }
    if (S.k === "nba"){ if (X.includes("LAL")) add(99, "You exiled the Lakers.", "Tell the group chat. Then run."); if (E.includes("LAL")) add(80, "Lakers in Elite.", "Hollywood agrees."); if (X.includes("BOS")) add(88, "You exiled the Celtics.", "Bold. Very bold."); }
    const top = B.list.filter(x => x.stat).sort((a, b) => b.stat.n - a.stat.n)[0]; if (top && top.kind === "man"){ if (X.includes(top.id)) add(96, "You exiled " + top.full + ".", "The one with the most " + top.stat.label + ". Bold."); else if (t[3].includes(top.id)) add(82, top.full + " in Bad?", "The one with the most " + top.stat.label + "."); } else if (top && X.includes(top.id)) add(95, "You exiled the " + top.last + ".", "They are " + top.stat.v + ". Bold.");
    if (S.pals){ if (X.length) add(98, X.length === 1 ? "You exiled " + X[0] + "." : "You exiled " + AR.names(X, 3) + ".", X.length === 1 ? "Send it. " + X[0] + " should know." : "The chat will be quiet tonight."); else add(90, "Nobody exiled.", "You are too nice."); if (E.length) add(70, AR.names(E, 3) + " in Elite.", "Somebody owes you a pizza."); }
    if (!E.length) add(86, "Nobody in Elite.", "Tough crowd."); else if (E.length === 1) add(76, "Only " + p(E[0]).full + " in Elite.", "That is a statement."); else if (E.length === 2) add(74, "Two " + S.few + " in Elite.", "Picky."); else if (E.length / n > .4) add(83, Num(E.length) + " in Elite.", "Everybody gets a trophy.");
    if (X.length / n > .4) add(85, Num(X.length) + " exiled.", "The island is full. Again."); else if (!X.length) add(79, "Nobody exiled.", "Too nice."); else if (!S.pals){ const w = p(X[0]); add(60, "You exiled " + w.full + ".", X.length === 1 ? "Just the one. Cold." : "And " + (X.length - 1) + " more. No mercy."); } if (M.length / n > .5) add(87, "Half of them in Mid.", "Pick a side."); add(10, "Your list is in.", "Now go defend it.");
    out.sort((a, b) => b[0] - a[0]); return {a:out[0][1], b:out[0][2], more:out[1] && out[1][0] > 50 ? out[1][1] + " " + out[1][2] : ""};
  }
  async function finish(){
    if (count(L.t) < 3){ AR.toast("Rank at least three first."); if (mode === "fast"){ L.s = []; save(); play("board"); } return; } L.done = Date.now(); save(); await wait(AR.CALM.matches ? 0 : 620); if (!L) return;
    if (F) go(here({do:1}), true); else go({set:S.k}, true);      /* nothing was won, so no full screen moment: the next page says it in its headline */
  }
  let pic = null;      /* the picture that goes out, drawn ahead so the phone's share sheet opens on the tap itself */
  const sendIt = async (text, url) => { try { if (pic && pic.file && navigator.canShare && navigator.canShare({files:[pic.file]})){ await navigator.share({files:[pic.file], text:text + "\n" + url, lead:"pic"}); return; } } catch (e) { if (e && e.name === "AbortError") return; } EX.share({text, url}); };
  const saveIt = name => { if (!pic || !pic.url) return AR.toast("The picture is still drying. One second."); const a = el("a"); a.href = pic.url; a.download = name; document.body.append(a); a.click(); a.remove(); };
  const frame = (label, make) => { const f = h("figure", "ps skel"), run = async () => { const my = pic = {}; try { const file = await make(); if (pic !== my) return; my.file = file; my.url = URL.createObjectURL(file); const i = new Image(); i.alt = label(); i.src = my.url; await i.decode().catch(() => {}); f.replaceChildren(i); f.classList.remove("skel"); } catch (_) { f.classList.remove("skel"); f.replaceChildren(h("p", "sub", "The picture did not come out. The link still works.")); } }; run(); f.again = run; return f; };
  const words = (S, t) => whose(me(), S) + ". " + t.map((r, i) => TIERS[i] + ": " + (r.map(x => B.have.get(x).last).join(", ") || "nobody")).join(". ") + ".";
  const brag = () => { const c = crime(L.t), p = c && B.have.get(c[0]), n = p && (p.kind === "man" ? p.first + " " + p.last : p.full); if (S.pals) return "I ranked all of us. " + (L.t[OUT].length ? "Somebody got exiled." : "Nobody got exiled. Yet.") + " Do yours."; return (c && c[1] === OUT ? "I exiled " + n + " and I would do it again." : c && c[1] === 3 ? "I put " + n + " in Bad and I stand by it." : "I ranked " + count(L.t) + " " + S.few + " and I was right about all of them.") + " Do yours, then we fight."; };      /* what goes in the chat: the thing people will be mad about */
  const act = (i, t, fn) => { const b = btn("", "act", fn); b.append(ico(i), el("span", null, t)); return b; };
  const nameBox = f => { const n = AR.field("Your name on the picture", {type:"text", maxlength:"12", autocomplete:"given-name", placeholder:"Maya", id:"tl-name"}, ""); n.f.classList.add("nm"); n.i.value = me(); let z = 0; n.i.addEventListener("input", () => { clearTimeout(z); z = setTimeout(() => { AR.store.set("ko_name", clean(n.i.value) || null); f.again(); }, 450); }); return n.f; };
  function done(){
    const v = verdict(S, L.t), out = L.q.length - count(L.t), f = frame(() => words(S, L.t), () => poster(S, L.t, me())), url = () => linkOf(S, L);
    paint("done", top(S.name), h("div", "dn", h("div", "dn__p", f), h("div", "dn__t", AR.loud(el("h2", "dn__h"), v.a), el("p", "dn__s", v.b), v.more ? el("p", "sub", v.more) : null, S.k === "day" ? el("p", "sub", "Everybody ranks these five today. Five new ones tomorrow.") : null, AR.btnIco("send", "Start the fight", "btn is-go btn--loud btn--wide", () => sendIt(brag(), url())), el("p", "dn__n", "They get your list covered up, do theirs, and see where you two fight."), nameBox(f),
      h("div", "acts", act("out", "Save picture", () => saveIt("my-tier-list.png")), act("link", "Copy link", async () => { try { await navigator.clipboard.writeText(url()); AR.toast("Copied. Paste it in the chat."); } catch (_) { AR.toast("Could not copy. Use the big button.", true); } }), act("pen", "Change it", () => go({set:S.k, edit:1})), act("swap", "Start over", again)), rest().length > 2 ? AR.btnIco("plus", "Rank the other " + rest().length + " too", "btn btn--ghost btn--wide dn__more", () => { addAll(); go({set:S.k}, true); }) : null, out ? h("p", "sub dn__o", AR.plural(out, S.one, S.few) + " left out. ", btn("Rank " + (out === 1 ? "it" : "them"), "linkbtn", () => { L.s = []; save(); go({set:S.k, edit:1}); })) : null)),
      others()); say(v.a + " " + v.b);
  }
  const others = () => { const list = SETS.filter(x => x !== S && !(mine(x.k) && mine(x.k).done)).slice(0, 4); return list.length ? h("section", "oth", h("div", "hd", el("h2", null, "Rank something else"), btn("All lists", "", () => go())), h("div", "chips", ...list.map(x => { const b = btn("", "chipb set--" + x.k, () => go({set:x.k})); b.append(h("i", null, x.pals ? STK.guy("smug", "Jake") : x.team ? ART.mark(LOUD[x.g][0], x.g) : ART.jersey(x.g === "nba" ? "LAL" : "KC", "1", x.g)), el("b", null, x.name)); return b; }))) : null; };

  /* ---------- a friend's list: covered first, then the fight ---------- */
  const still = (t, cover, open) => h("div", "tb tb--still" + (cover ? " is-cover" : "") + " p-" + (S.team ? "team" : S.pals ? "pal" : "man"), ...TIERS.map((x, i) => h("section", "tr tr--" + KEY[i] + (t[i].length ? "" : " is-empty"), h("span", "tr__l", el("b", null, x)), h("div", "tr__p", ...t[i].map((id, k) => { const p = B.have.get(id), n = h("span", "pc pc--" + p.kind + (p.kind === "pal" ? " is-pal" : "") + (open === id ? " is-open" : ""), h("span", "pc__a", art(p, false, i)), p.kind !== "team" ? AR.big("pc__n", cover && open !== id ? "?" : p.tag) : null); if (p.kind !== "pal") AR.dye(n, p.t, p.g); n.style.setProperty("--r", i === OUT ? [-7, 5, -4, 8, -9, 3][k % 6] + "deg" : "0deg"); return n; })), el("span", "tr__c", String(t[i].length || "")))));
  const crime = t => { const rank = B.list.map(p => p.id), at = i => { const k = rank.indexOf(i); return k < 0 ? 50 : k; }; for (const i of [4, 3]) if (t[i].length) return [t[i].slice().sort((a, b) => at(a) - at(b))[0], i]; return t[0].length ? [t[0].slice().sort((a, b) => at(b) - at(a))[0], 0] : null; };      /* the one people will be mad about: the biggest name in the lowest tier */
  function tease(){
    const c = crime(F.t), p = c && B.have.get(c[0]), have = L && L.done; const mineB = btn(have ? "See where you fight" : "Do yours first", "btn is-go btn--loud btn--wide", () => go(here({do:1})));
    const board = still(F.t, true, c && c[0]); board.setAttribute("role", "img"); board.setAttribute("aria-label", F.name + "'s list, covered.");
    paint("tease", h("div", "ts", h("div", "ts__t", h("div", "ts__w", STK.guy("smug", F.name), h("div", null, AR.loud(el("h1", "ts__h"), F.name + " ranked " + F.n + " " + S.few + "."), el("p", "sub", Math.min(F.n, few().length) + " taps, then you see where you two fight."))),
      p ? h("div", "crime", h("span", "crime__a", art(p, false, c[1])), h("p", null, c[1] === OUT ? F.name + " exiled " : F.name + " put ", el("b", null, p.kind === "man" ? p.first + " " + p.last : p.full), c[1] === OUT ? "." : " in " + TIERS[c[1]] + ".", el("small", null, "That is all you get for now."))) : null, mineB, btn("Just show me", "btn btn--ghost btn--wide", () => go(here({show:1})))), board)); if (p) AR.dye(root.querySelector(".crime__a"), p.t || "", p.g);
  }
  function look(){ const have = L && L.done; paint("look", top(whose(F.name, S)), still(F.t), h("div", "lk", el("p", "sub", "Agree? Of course not."), btn(have ? "See where you fight" : "Do mine", "btn is-go btn--loud btn--wide", () => go(here({do:1}))))); }
  function score(a, b){      /* the same tier counts full, one tier off counts half, anything more counts nothing */
    const ta = new Map(), tb = new Map(); a.forEach((r, i) => r.forEach(x => ta.set(x, i))); b.forEach((r, i) => r.forEach(x => tb.set(x, i))); const rank = B ? B.list.map(p => p.id) : [], at = i => { const k = rank.indexOf(i); return k < 0 ? 99 : k; }, both = [...ta.keys()].filter(x => tb.has(x)).map(id => ({id, a:ta.get(id), b:tb.get(id), d:Math.abs(ta.get(id) - tb.get(id))}));
    const same = both.filter(x => !x.d).length, one = both.filter(x => x.d === 1).length; return {n:both.length, same, one, far:both.length - same - one, pct:both.length ? Math.round((same + one / 2) / both.length * 100) : 0, top:both.filter(x => x.d).sort((x, y) => y.d - x.d || at(x.id) - at(y.id)).slice(0, 3)};
  }
  const mood = r => r.pct >= 85 ? "Same brain." : r.pct >= 70 ? "Close enough." : r.pct >= 50 ? "We need to talk." : r.pct >= 30 ? "This is a fight." : "Sit far apart.";
  const first = t => { const r = t.find(x => x.length); return r ? B.have.get(r[0]) : null; }, called = p => p.kind === "man" ? p.first + " " + p.last : p.kind === "team" ? p.last : p.full;      /* number one: the first of the highest tier */
  const tag3 = i => h("span", "tg tr--" + KEY[i], el("b", null, TIERS[i]));
  function fight(){
    const r = score(L.t, F.t), my = me() || "You"; if (!r.n) return paint("oops", h("div", "pan none", STK.empty("friends"), el("h2", null, "Nobody in common"), el("p", null, "Your list and " + F.name + "'s have no one in both. Do yours again with the same names."), h("div", "actions", btn("Do it again", "btn is-go", () => { L = fresh(F.t.flat()); save(); go(here({do:1}), true); }))));
    const num = el("b", "fg__n", "0%"), f = frame(() => F.name + " and " + (me() || "you") + " agree " + r.pct + " percent.", () => fightPic(r, F.name, me() || "Me")), meter = h("span", "meter", el("i")); meter.style.setProperty("--v", "0%"); setTimeout(() => meter.style.setProperty("--v", r.pct + "%"), 80);
    const cards = r.top.map((x, i) => { const p = B.have.get(x.id), c = h("article", "ft", h("div", "ft__s", el("small", null, "You"), tag3(x.a)), h("div", "ft__m", h("span", "ft__a", art(p, false, 1)), el("b", null, p.kind === "man" ? p.tag : p.last)), h("div", "ft__s", el("small", null, F.name), tag3(x.b))); c.style.setProperty("--i", i); if (p.kind !== "pal") AR.dye(c, p.t, p.g); c.setAttribute("aria-label", p.last + ". You: " + TIERS[x.a] + ". " + F.name + ": " + TIERS[x.b] + "."); return c; });
    const fire = AR.btnIco("send", "Send the fight", "btn is-go btn--loud btn--wide fg__go", () => sendIt((r.pct >= 85 ? "We agree " + r.pct + " percent. This is boring. " : "We only agree " + r.pct + " percent. ") + (r.top[0] ? "I say " + (S.team ? "the " : "") + called(B.have.get(r.top[0].id)) + (r.top[0].a === OUT ? (S.team ? " get" : " gets") + " exiled, " : (S.team ? " are " : " is ") + TIERS[r.top[0].a] + ", ") + F.name + " says " + TIERS[r.top[0].b] + ". Who is right?" : "Somebody come and disagree."), linkOf(S, L)));
    const boards = h("div", "bothb"), flip = h("div", "seg"), turnTo = k => { flip.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === k))); boards.replaceChildren(still(k ? F.t : L.t)); }; ["Yours", whose(F.name, {few:"list", k:""})].forEach((t, i) => flip.append(btn(t, "", () => turnTo(i)))); flip.setAttribute("role", "group");
    paint("fight", top("The fight"), h("div", "fg", h("div", "fg__l", h("div", "pan fg__p", h("div", "fg__two", h("span", null, STK.guy(r.pct >= 60 ? "happy" : "panic", my), el("small", null, "You")), h("div", "fg__c", num, el("small", null, "the same taste")), h("span", null, STK.guy(r.pct >= 60 ? "happy" : "smug", F.name), el("small", null, F.name))), meter, el("h2", "fg__h", mood(r)), h("ul", "facts", h("li", null, el("b", null, String(r.same)), "same tier"), h("li", null, el("b", null, String(r.one)), "one tier apart"), h("li", null, el("b", null, String(r.far)), "real fights")), (() => { const a = first(L.t), b = first(F.t); return a && b ? a.id === b.id ? h("p", "fg__one", "You both have ", el("b", null, called(a)), " at number one.") : h("p", "fg__one", "Your number one: ", el("b", null, called(a)), ". ", whose(F.name, {few:"", k:""}).trim() + ": ", el("b", null, called(b)), ".") : null; })(), el("p", "fg__how", "Same tier counts full, one tier apart counts half." + (r.n < Math.max(count(L.t), F.n) ? " " + r.n + " names are on both lists." : ""))),
      lap.matches ? null : fire, cards.length ? h("section", null, h("div", "hd", el("h2", null, cards.length > 1 ? "The biggest fights" : "The one fight")), h("div", "fts", ...cards)) : h("p", "sub", "Not one difference. Suspicious.")), h("div", "fg__r", f, lap.matches ? fire : null, h("div", "acts", act("out", "Save picture", () => saveIt("the-fight.png")), act("pen", "Change mine", () => go(here({do:1, edit:1}))), act("send", "Send my list", () => go({set:S.k}))))),
      h("section", null, h("div", "hd", el("h2", null, "Both lists"), flip), boards), others()); turnTo(0); AR.roll(num, 0, r.pct, v => Math.round(v) + "%"); say("You and " + F.name + " agree " + r.pct + " percent. " + mood(r));
  }

  /* ---------- the pictures ---------- */
  const hex = c => { c = String(c || "#2e5a47").replace("#", ""); if (c.length === 3) c = [...c].map(x => x + x).join(""); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16) || 0); };
  const INK = {elite:["#cfae6f", "#241a08"], good:["#cfc7b2", "#152b22"], mid:["#2f6049", "#faf3e2"], bad:["#3b4e5a", "#f3ecda"], out:["#8e3121", "#faf3e2"]};      /* the colors of tiers.css */
  /* every shirt and helmet of a picture in one svg, already in its place, so the browser opens one picture and not thirty two */
  async function sheet(list, W, H){
    const need = new Map(), find = n => { for (const a of n.attributes) for (const m of a.value.matchAll(/(?:^|url\(["']?)#([\w-]+)/g)) if (!need.has(m[1])){ const t = document.getElementById(m[1]); if (t){ need.set(m[1], t); find(t); } } for (const c of n.children) find(c); }, s = document.createElementNS(NS, "svg"), d = document.createElementNS(NS, "defs"); s.setAttribute("viewBox", `0 0 ${W} ${H}`); s.setAttribute("width", W); s.setAttribute("height", H);
    list.forEach(({v, x, y, w, h:hh, r}) => { find(v); const g = document.createElementNS(NS, "g"), c = v.cloneNode(true); if (r) g.setAttribute("transform", `rotate(${r} ${x + w / 2} ${y + hh / 2})`); c.setAttribute("x", x); c.setAttribute("y", y); c.setAttribute("width", w); c.setAttribute("height", hh); c.setAttribute("overflow", "visible"); g.append(c); s.append(g); });
    need.forEach(t => d.append(t.cloneNode(true))); s.prepend(d); const i = new Image(); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(s)); await i.decode(); return i;
  }
  const ratio = v => { const b = v.getAttribute("viewBox").split(" ").map(Number); return b[3] / b[2]; };
  async function canvas(W, H){
    const c = el("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); await Promise.all(["700 100px ExileHead", "800 100px 'ExileHead'", "600 40px ExileText"].map(f => document.fonts.load(f)));
    const g = x.createRadialGradient(W / 2, -120, 60, W / 2, 260, 1400); g.addColorStop(0, "#34624f"); g.addColorStop(.4, "#24503d"); g.addColorStop(.74, "#163528"); g.addColorStop(1, "#0b2017"); x.fillStyle = g; x.fillRect(0, 0, W, H);

    const box = (X, Y, w, hh, r) => { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, hh, r); else x.rect(X, Y, w, hh); }, shade = (b, o, a) => { x.shadowColor = b ? "rgba(2,12,7," + (a || .6) + ")" : "transparent"; x.shadowBlur = b || 0; x.shadowOffsetY = o || 0; };
    const fit = (t, face, max, w, min) => { let s = max; do { x.font = face.replace("$", s + "px"); s -= 2; } while (x.measureText(t).width > w && s > (min || 12)); return s + 2; };
    const label = (k, t, X, Y, w, hh, r, px) => { const [a, ink] = INK[k]; box(X, Y, w, hh, r); x.fillStyle = a; x.fill(); x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = ink; const s = fit(t, "700 $ ExileHead", px, w - 26); x.fillText(t, X + w / 2, Y + hh / 2 + s * .33); };
    const foot = big => { const Y = H - 112; const q = x.createLinearGradient(0, Y - 40, 0, H); q.addColorStop(0, "rgba(3,15,9,0)"); q.addColorStop(.4, "rgba(3,15,9,0.62)"); q.addColorStop(1, "rgba(3,15,9,0.85)"); x.fillStyle = q; x.fillRect(0, Y - 40, W, 200); x.textAlign = "left"; x.fillStyle = "#fbf6eb"; fit(big, "700 $ ExileHead", 84, 520); x.fillText(big, 44, H - 40); x.textAlign = "right"; x.font = "700 44px ExileHead"; const ew = x.measureText("Exile").width; x.fillText("Exile", W - 58, H - 74); x.fillStyle = "#cd5f4e"; x.textAlign = "left"; x.fillText(".", W - 58, H - 74); x.fillStyle = "#e3ddcf"; x.textAlign = "right"; x.font = "600 30px ExileText"; x.fillText("joinexile.com/tiers", W - 46, H - 32); };
    const out = () => new Promise((ok, no) => c.toBlob(b => b ? ok(new File([b], "exile-tier-list.png", {type:"image/png"})) : no(new Error("no picture")), "image/png")); return {c, x, box, shade, fit, label, foot, out};
  }
  /* one tile: felt, the art on it, the name on a strip. The art itself comes later, with the whole sheet */
  function tile(k, p, X, Y, w, hh, r){
    const {x, box} = k; x.save(); if (r){ x.translate(X + w / 2, Y + hh / 2); x.rotate(r * Math.PI / 180); x.translate(-X - w / 2, -Y - hh / 2); } box(X, Y, w, hh, w * .15); x.fillStyle = "#2a5743"; x.fill(); x.lineWidth = 2; x.strokeStyle = "rgba(251,246,235,0.24)"; box(X + 1, Y + 1, w - 2, hh - 2, w * .14); x.stroke(); x.restore();
  }
  function strip(k, p, X, Y, w, hh, nh, r){ if (p.kind === "team") return; const {x, box, fit} = k, t = p.tag; x.save(); if (r){ x.translate(X + w / 2, Y + hh / 2); x.rotate(r * Math.PI / 180); x.translate(-X - w / 2, -Y - hh / 2); } box(X, Y, w, hh, w * .15); x.clip(); x.fillStyle = "rgba(4,16,10,0.86)"; x.fillRect(X, Y + hh - nh, w, nh); x.fillStyle = "#fbf6eb"; x.textAlign = "center"; const s = fit(t, "700 $ ExileHead", nh * .86, w - 8, 9); x.fillText(t, X + w / 2 - 1, Y + hh - nh / 2 + s * .35); x.restore(); }
  async function draws(k, list){ const flat = list.filter(o => o.p.kind !== "pal"), im = flat.length ? await sheet(flat, k.c.width, k.c.height) : null; if (im) k.x.drawImage(im, 0, 0, k.c.width, k.c.height); for (const o of list) if (o.p.kind === "pal"){ const i = await STK.image(o.v, Math.round(o.w * 1.1)); k.x.drawImage(i, o.x - o.w * .05, o.y - o.h * .05, o.w * 1.1, o.h * 1.1); } }
  async function poster(S, t, who){
    const W = 1080, H = 1350, k = await canvas(W, H), {x, box, fit, label} = k, P = t.map(r => r.map(i => B.have.get(i)).filter(Boolean)), title = whose(who, S);
    x.textAlign = "left"; x.fillStyle = "#d5cfc1"; x.font = "600 30px ExileText"; x.fillText("Elite to Exiled", 46, 70); x.textAlign = "right"; x.fillText(AR.date(new Date(L ? L.at : AR.now()).toISOString()), W - 46, 70); x.textAlign = "left"; x.fillStyle = "#fbf6eb"; const ts = fit(title, "700 $ ExileHead", 150, W - 84); x.fillText(title, 42, 84 + ts * .84);
    const y0 = 84 + ts * .84 + 34, y1 = H - 128, X0 = 40, LW = 182, PX = X0 + LW + 12, PW = W - 40 - PX - 12, gap = 9, G = 12, pad = 11, flat = P[0].concat(...P.slice(1)), tm = S.team, hOf = p => tm ? p * .84 : p * 1.06; let p = tm ? 168 : 158, cols, lines, tot; const lay = z => { const c = Math.floor((PW + gap) / (z + gap)), l = P.map(r => Math.max(1, Math.ceil(r.length / c))); return {p:z, c, l, n:l.reduce((a, b) => a + b, 0), h:l.reduce((a, n) => a + n * hOf(z) + (n - 1) * gap + pad * 2, 0) + 4 * G}; }; let pick = null; for (; p > 40; p -= 1){ const z = lay(p); if (z.h > y1 - y0) continue; if (!pick) pick = z; else if (z.p < pick.top * .86) break; if (z.n < pick.n) pick = Object.assign(z, {top:pick.top}); else pick.top = pick.top || pick.p; } pick = pick || lay(40); p = pick.p; cols = pick.c; lines = pick.l; tot = pick.h;
    const extra = Math.max(0, y1 - y0 - tot) / 5, hh = hOf(p), nh = p * .235, jobs = []; let y = y0;
    P.forEach((r, i) => { const RH = lines[i] * hh + (lines[i] - 1) * gap + pad * 2 + extra, red = i === OUT; box(X0, y, W - 80, RH, 26); x.fillStyle = red ? "rgba(94,42,36,0.62)" : "rgba(9,28,20,0.56)"; x.fill(); x.lineWidth = 2; x.strokeStyle = red ? "rgba(212,88,67,0.5)" : "rgba(197,191,178,0.26)"; x.stroke();
      label(KEY[i], TIERS[i], X0, y, LW, RH, 26, 74); let yy = y + pad + extra / 2; for (let a = 0; a < lines[i]; a++){ const per = lines[i] > 1 && r.length % cols === 1 ? Math.ceil(r.length / lines[i]) : cols; r.slice(a * per, a * per + per).forEach((m, b) => { const rot = 0, X = PX + b * (p + gap), v = art(m, false, i), rr = ratio(v), aw = m.kind === "team" ? p * .94 : m.kind === "pal" ? p * .8 : p * .9, ah = aw * rr, ay = m.kind === "team" ? yy + (hh - ah) / 2 : m.kind === "pal" ? yy + p * .02 : yy + p * .035; tile(k, m, X, yy, p, hh, rot); jobs.push({p:m, v, x:X + (p - aw) / 2, y:ay, w:aw, h:ah, r:rot, tile:[X, yy, p, hh, nh, rot]}); }); yy += hh + gap; }
      if (!r.length){ x.textAlign = "left"; x.fillStyle = "rgba(213,207,193,0.6)"; x.font = "600 34px ExileText"; x.fillText(["Nobody. Tough crowd.", "Nobody.", "Nobody in the middle.", "Nobody.", "Nobody. Too nice."][i], PX + 14, y + RH / 2 + 12); } y += RH + G; });
    await draws(k, jobs); jobs.forEach(o => strip(k, o.p, ...o.tile.slice(0, 4), o.tile[4], o.tile[5]));
    if (P[0].length){ const [X, Y, w] = jobs[0].tile; x.lineWidth = 5; x.strokeStyle = "#d8b779"; box(X, Y, w, jobs[0].tile[3], w * .15); x.stroke(); }
    if (P[OUT].length && P[OUT].length % cols && P[OUT].length % cols <= cols - 2.2 / (p / 130)){ const im = await STK.image(STK.stamp("Exiled"), 300), RH = lines[4] * hh + (lines[4] - 1) * gap + pad * 2 + extra, w = Math.min(280, (cols - P[OUT].length % cols) * (p + gap) - 10), z = w * im.height / im.width; x.save(); x.globalAlpha = .95; x.drawImage(im, W - 52 - w, y - G - RH / 2 / lines[4] - z / 2, w, z); x.restore(); }
    k.foot("Fight me."); return k.out();
  }
  async function fightPic(r, them, my){
    const W = 1080, H = 1350, k = await canvas(W, H), {x, box, shade, fit, label} = k, T = my + " vs " + them, jobs = []; x.textAlign = "center"; x.fillStyle = "#d5cfc1"; x.font = "600 32px ExileText"; x.fillText(S.name + ", Elite to Exiled", W / 2, 74); x.fillStyle = "#fbf6eb"; const ts = fit(T, "700 $ ExileHead", 124, W - 96); x.fillText(T, W / 2 - 4, 84 + ts * .86);
    x.font = "800 250px 'ExileHead'"; x.fillText(r.pct + "%", W / 2, 84 + ts * .86 + 212); shade(0); let y = 84 + ts * .86 + 262; x.fillStyle = "#e3ddcf"; x.font = "600 38px ExileText"; x.fillText("the same taste. " + mood(r), W / 2, y); y += 34; const n = Math.max(1, r.top.length), RH = Math.min(250, (H - 140 - y - (n - 1) * 16) / n);
    r.top.forEach(o => { const p = B.have.get(o.id), c = p.kind === "pal" ? {c1:"#517e69"} : ART.team(p.t, p.g), q = x.createRadialGradient(W / 2, y + RH * .46, 0, W / 2, y + RH * .46, 260), [cr, cg, cb] = hex(AR.cloth(c.c1)); q.addColorStop(0, `rgba(${cr},${cg},${cb},0.35)`); q.addColorStop(1, `rgba(${cr},${cg},${cb},0)`); box(40, y, W - 80, RH, 30); x.fillStyle = "rgba(9,28,20,0.56)"; x.fill(); x.save(); box(40, y, W - 80, RH, 30); x.clip(); x.fillStyle = q; x.fillRect(40, y, W - 80, RH); x.restore(); box(40, y, W - 80, RH, 30); x.lineWidth = 2; x.strokeStyle = "rgba(197,191,178,0.26)"; x.stroke();
      [[o.a, my, 62], [o.b, them, W - 62 - 262]].forEach(([i, w, X]) => { x.textAlign = "center"; x.fillStyle = "#fbf6eb"; fit(w, "600 $ ExileText", 32, 250); x.fillText(w, X + 131, y + RH / 2 - 44); label(KEY[i], TIERS[i], X, y + RH / 2 - 24, 262, 92, 20, 70); });
      const v = art(p, false, 1), rr = ratio(v), ah = Math.min(RH - 62, 300 * rr), aw = ah / rr; jobs.push({p, v, x:W / 2 - aw / 2, y:y + 10, w:aw, h:ah, name:[p.kind === "man" ? p.tag : p.last, y + RH - 16]}); y += RH + 16; });
    if (!r.top.length){ x.fillStyle = "#fbf6eb"; x.textAlign = "center"; x.font = "700 90px ExileHead"; x.fillText("Not one fight", W / 2, y + 160); }
    await draws(k, jobs); jobs.forEach(o => { x.textAlign = "center"; x.fillStyle = "#fbf6eb"; shade(12, 4, .9); fit(o.name[0], "700 $ ExileHead", 50, 330); x.fillText(o.name[0], W / 2 - 2, o.name[1]); shade(0); }); k.foot("Who is right?"); return k.out();
  }

  window.TIERS = {code, decode, setOf, score:(a, b) => score(a, b), book};      /* for the tests */
  route();
})();
