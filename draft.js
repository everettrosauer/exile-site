/* Draft night: a snake draft around one phone in five minutes, then real points from tonight's games until the last one is over.
   The board is made of the men who really play in games that have not started (scores + the daily pool), ranked by the points they usually make in our scoring.
   Everything stays on this device ("drafts"). A finished draft fits in a link: league, day, names, player ids, two letters that catch a cut link.
     1b.20261227.PPPPP.Maya~Jake~!Nana.<five letters a pick>.<check>        b nba, f nfl. ! is a house bot
   With live links on (room.js) everybody can also draft on their own phone: see "live" further down.
   Loads after arena.js, room.js, pocket.js and bots.js. */
(function(){
  "use strict";
  const {h, btn, ico, btnIco, store, CALM} = AR, {$, el} = EX, root = $("dr"), NS = "http://www.w3.org/2000/svg";
  const LG = {nba:"NBA", nfl:"NFL"}, MAX = 6, SECS = 30, EVERY = 25e3, wide = matchMedia("(min-width:1000px)"), nap = ms => new Promise(r => setTimeout(r, ms));
  const POS = {nba:["G", "F", "C"], nfl:["QB", "RB", "WR", "TE"]}, FLEX = /^(RB|WR|TE)$/, CODE = {QB:"Q", RB:"R", WR:"W", TE:"T", FLEX:"F", P:"P"}, DECO = {Q:"QB", R:"RB", W:"WR", T:"TE", F:"FLEX", P:"P"};
  const NTH = "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth 13th 14th 15th 16th 17th 18th 19th 20th 21st 22nd 23rd 24th 25th 26th 27th 28th 29th 30th".split(" ");
  const r1 = n => Math.round(n * 10 + 1e-6) / 10, pt = n => (r1(n) || 0).toFixed(1), num = (s, k) => Number(s && s[k]) || 0, tell = t => { $("dr-say").textContent = t; };
  const S = {g:null, night:0, names:[], bots:[], clock:true, cur:null};

  /* ---------- our scoring ---------- */
  const USUAL = {      /* what he usually makes a game, from his season. The season numbers have no turnovers for the nba, the pop out says so */
    nba:s => num(s, "pts") + 1.2 * num(s, "reb") + 1.5 * num(s, "ast") + 3 * num(s, "stl") + 3 * num(s, "blk"),
    nfl:(s, pos) => (.04 * num(s, "passYds") + 4 * num(s, "passTD") - (pos === "QB" ? 2 * num(s, "int") : 0) + .1 * (num(s, "rushYds") + num(s, "recYds")) + 6 * (num(s, "rushTD") + num(s, "recTD")) + .5 * num(s, "rec")) / Math.max(1, num(s, "gp"))};
  const POINTS = {
    nba:s => num(s, "PTS") + 1.2 * num(s, "REB") + 1.5 * num(s, "AST") + 3 * num(s, "STL") + 3 * num(s, "BLK") - num(s, "TO"),
    nfl:s => .04 * num(s, "PASS YDS") + 4 * num(s, "PASS TD") - 2 * num(s, "INT") + .1 * (num(s, "RUSH YDS") + num(s, "REC YDS")) + 6 * (num(s, "RUSH TD") + num(s, "REC TD")) + .5 * num(s, "REC")};
  const RULES = {nba:[["1", "point"], ["1.2", "rebound"], ["1.5", "assist"], ["3", "steal"], ["3", "block"], ["−1", "turnover"]], nfl:[["0.04", "passing yard"], ["4", "passing touchdown"], ["−2", "interception"], ["0.1", "rushing or receiving yard"], ["6", "touchdown"], ["0.5", "catch"]]};
  const rules = g => h("section", "pan pan--flat rul", el("h3", null, "What counts"), h("ul", "rul__l", ...RULES[g].map(([n, t]) => h("li", null, el("b", null, n), el("span", null, t)))));

  /* ---------- drafts on this device ---------- */
  const all = () => (store.get("drafts") || []).filter(d => d && d.v === 1 && Array.isArray(d.picks) && Array.isArray(d.names) && d.men);
  const keep = d => { d.touch = AR.now(); const l = all().filter(x => x.id !== d.id); l.unshift(d); while (l.length > 14) l.pop(); if (!store.set("drafts", l)){ store.set("drafts", l.slice(0, 3)); } };
  const drop = id => store.set("drafts", all().filter(x => x.id !== id));

  /* ---------- the nights and the men ---------- */
  const off = g => /postpon|cancel|suspend/i.test((g.clock || "") + " " + (g.note || "")), kOf = g => g === "nba" ? "day" : "week";
  const fresh = x => x.state === "pre" && !off(x) && Date.parse(x.starts) > AR.now() + 45e3;
  const nightName = (g, k, label) => g === "nba" && k === AR.day() ? "Tonight" : label || (g === "nba" ? AR.date(k + "T17:00:00Z") : "Week " + k);
  async function nights(g){
    const list = []; let s = await AR.api("scores", {league:g}, 60e3);
    for (let i = 0; s && i < 4 && list.length < 2; i++){ const games = (s.games || []).filter(fresh); if (games.length && !list.some(x => x.key === String(s.key))) list.push({key:String(s.key), label:s.label, games}); const n = s.next; s = n === null || n === undefined ? null : await AR.api("scores", {league:g, [kOf(g)]:n}, 60e3).catch(() => null); }
    return list;
  }
  const SICK = {DTD:"Day to day", Q:"Questionable", D:"Doubtful"}, GONE = /^(Out|IR|PS|Susp|NFI|PUP)/i;
  async function people(g){
    const [pool, list] = await Promise.all([AR.api("pool", {league:g}, 9e5), AR.api("players", {league:g}, 9e5).catch(() => null)]), at = {}, now = new Map();
    if (list){ list.cols.forEach((c, i) => { at[c] = i; }); list.rows.forEach(r => now.set(String(r[at.id]), {name:r[at.name], t:r[at.t], num:r[at.num], pos:r[at.pos], st:r[at.st] || ""})); }
    return {pool:pool.rows, now};
  }
  const split = n => { const k = String(n).indexOf(" "); return k < 0 ? ["", String(n)] : [n.slice(0, k), n.slice(k + 1)]; };
  function man(g, x, now, game){      /* one man as a draft keeps him. Short keys, two hundred of these are stored while a draft is on */
    const n = now || {}, [f, l] = x && x.last ? [x.first, x.last] : split((x || n).name || "Somebody"), t = n.t || (x && x.t) || "", s = x && x.s, pos = (x && x.pos) || n.pos || "";
    return {id:String((x && x.id) || n.id), f, l, t, num:String(n.num || (x && x.num) || ""), pos, u:s ? r1(USUAL[g](s, pos)) : 0, gp:num(s, "gp"), st:n.st || "", gid:game ? game.id : "", s:s ? (g === "nba" ? {pts:s.pts, reb:s.reb, ast:s.ast, stl:s.stl, blk:s.blk} : s) : null};
  }
  async function board(g, night){
    const {pool, now} = await people(g), at = {}; night.games.forEach(x => { at[x.away.t] = x; at[x.home.t] = x; }); const men = {}; let out = 0;
    pool.forEach(x => { const m = man(g, x, now.get(String(x.id)), null), game = at[m.t]; if (!game || !(m.u > 0) || (g === "nfl" && !POS.nfl.includes(m.pos))) return; if (GONE.test(m.st)){ out++; return; } m.gid = game.id; men[m.id] = m; });
    const games = {}; night.games.forEach(x => { games[x.id] = {a:x.away.t, h:x.home.t, s:x.starts}; }); return {men, games, out};
  }
  const heads = (list, g) => { const c = {}; list.forEach(m => { const p = g === "nba" ? "P" : m.pos; c[p] = (c[p] || 0) + 1; }); return c; };
  const fitsAll = (c, need) => { let spare = 0; for (const p of ["P", "QB", "RB", "WR", "TE"]){ const left = (c[p] || 0) - (need[p] || 0); if (left < 0) return false; if (FLEX.test(p)) spare += left; } return spare >= (need.FLEX || 0); };
  /* How many rounds this night has for this many names. A thin night gets a short draft */
  const FORMS = ["QB RB WR TE FLEX", "QB RB WR FLEX", "QB RB WR TE", "QB RB WR", "QB WR FLEX", "QB FLEX FLEX", "RB WR FLEX", "QB FLEX", "FLEX FLEX"].map(x => x.split(" "));
  function plan(men, g, n){
    const list = Object.values(men), c = heads(list, g); if (g === "nba"){ const r = Math.min(5, Math.floor(list.length / n)); return r > 1 ? Array(r).fill("P") : null; }
    return FORMS.find(f => { const need = {}; f.forEach(x => { need[x] = (need[x] || 0) + n; }); return fitsAll(c, need); }) || null;
  }

  /* ---------- the rules of a snake ---------- */
  const total = d => d.names.length * d.slots.length, by = (d, k) => { const n = d.names.length, r = Math.floor(k / n), i = k % n; return r % 2 ? n - 1 - i : i; };
  function seats(d, w){      /* his spots: the player in each one, or nothing */
    const out = d.slots.map(s => ({s, p:null})); d.picks.forEach((p, k) => { if (by(d, k) !== w) return; const m = d.men[p.p], i = out.findIndex(x => !x.p && (x.s === "P" || x.s === (m && m.pos))), j = i >= 0 ? i : out.findIndex(x => !x.p && x.s === "FLEX"); if (j >= 0) out[j].p = p; else { const e = out.find(x => !x.p); if (e) e.p = p; } }); return out;
  }
  const rank = m => m.u * (.62 + .38 * Math.min(1, m.gp / 9)) * (m.st ? .93 : 1);      /* a man with two games in the books does not go first */
  function open(d, seat){      /* everybody left, best first, and why some can not be taken right now. seat: seen by somebody who is not up yet */
    const gone = new Set(d.picks.map(p => p.p)), t = AR.now(), left = Object.values(d.men).filter(m => !gone.has(m.id) && d.games[m.gid] && Date.parse(d.games[m.gid].s) > t).sort((a, b) => rank(b) - rank(a) || (a.id < b.id ? -1 : 1)), w = seat === undefined ? by(d, d.picks.length) : seat, mine = seats(d, w), c = heads(left, d.g), need = {};
    d.names.forEach((_, i) => seats(d, i).forEach(x => { if (!x.p) need[x.s] = (need[x.s] || 0) + 1; }));
    left.forEach(m => { const p = d.g === "nba" ? "P" : m.pos, spot = mine.find(x => !x.p && x.s === p) || (FLEX.test(p) && mine.find(x => !x.p && x.s === "FLEX")); m.no = "";
      if (!spot){ m.no = "Your " + p + " spot is full"; return; } if (d.g === "nba") return; const c2 = Object.assign({}, c), n2 = Object.assign({}, need); c2[p]--; n2[spot.s]--; if (fitsAll(c, need) && !fitsAll(c2, n2)) m.no = "The last " + p + "s are for your friends"; });
    return left;
  }

  /* ---------- the link ---------- */
  const check = s => { let a = 7; for (const c of s) a = (a * 31 + c.charCodeAt(0)) % 1295; return a.toString(36).padStart(2, "0"); }, plain = s => { try { return decodeURIComponent(s); } catch (_) { return s; } };
  const pack = d => { const s = ["1" + (d.g === "nba" ? "b" : "f"), d.key.replace(/\D/g, ""), d.slots.map(x => CODE[x]).join(""), d.names.map((n, i) => (d.bots[i] ? "!" : "") + encodeURIComponent(n === "You" ? "Rookie" : n).replace(/'/g, "%27")).join("~"), d.picks.map(p => Number(p.p).toString(36).padStart(5, "0")).join("")].join("."); return s + "." + check(plain(s)); };
  function unpack(raw){      /* null: no draft in this address. false: there was one, and it is broken */
    const s = plain(String(raw || "").replace(/^#/, "")).trim(); if (!s || !/^\d[a-z]\./.test(s)) return s.length > 14 ? false : null; const b = s.lastIndexOf("."), p = s.split(".");
    if (p.length !== 6 || check(s.slice(0, b)) !== s.slice(b + 1)) return false; const g = p[0] === "1b" ? "nba" : p[0] === "1f" ? "nfl" : null; if (!g) return false;
    const key = g === "nba" ? (/^20\d{6}$/.test(p[1]) ? p[1].replace(/(....)(..)(..)/, "$1-$2-$3") : null) : /^([1-9]|1\d|2[0-2])$/.test(p[1]) ? p[1] : null, slots = [...p[2]].map(x => DECO[x]), names = p[3].split("~").map(x => clean(x.replace(/^!/, ""))), ids = p[4].match(/.{5}/g) || [];
    if (!key || !slots.length || slots.length > 5 || slots.some(x => !x || (x === "P") !== (g === "nba")) || names.length < 2 || names.length > MAX || names.some(x => !x) || p[4].length % 5 || !/^[0-9a-z]*$/.test(p[4]) || ids.length < 1 || ids.length > names.length * slots.length) return false;
    const picks = ids.map(x => ({p:String(parseInt(x, 36))})); if (new Set(picks.map(x => x.p)).size !== picks.length) return false;
    return {g, key, slots, names, picks, bots:p[3].split("~").map((x, i) => x[0] === "!" ? (AR.bot.all.find(b => b.name === names[i]) || AR.bot.all[i % 5]).k : null)};
  }
  async function fromLink(x){      /* a friend's draft: names, teams and usual points come from the lists, the games from that day */
    const code = pack(x), had = all().find(d => d.code === code); if (had) return had;
    const [{pool, now}, s] = await Promise.all([people(x.g), AR.api("scores", {league:x.g, [kOf(x.g)]:x.key}, 60e3)]), P = new Map(pool.map(r => [String(r.id), r])), at = {}, games = {}, men = {}; (s.games || []).forEach(q => { at[q.away.t] = q; at[q.home.t] = q; }); let lost = 0;
    x.picks.forEach(({p}) => { const a = P.get(p), b = now.get(p); if (!a && !b){ lost++; men[p] = {id:p, f:"", l:"Mystery man", t:"", num:"?", pos:"", u:0, gp:0, st:"", gid:"", s:null}; return; } const t = (b && b.t) || a.t, q = at[t]; men[p] = man(x.g, a, Object.assign({id:p}, b), q); if (q) games[q.id] = {a:q.away.t, h:q.home.t, s:q.starts}; });
    if (lost > x.picks.length / 2) throw new Error("This draft link is broken. Ask for a new one.");
    const d = Object.assign({v:1, id:code.slice(-9) + code.length, label:s.label, at:AR.now(), on:false, from:true, clock:true, men, games, now:{}, box:{}, fin:{}, code}, x); keep(d); return d;
  }
  const clean = v => { let t = String(v || ""); try { t = t.normalize("NFC").replace(/[^\p{L}\p{N} ']/gu, ""); } catch (_) {} return [...t.replace(/\s+/g, " ").trim()].slice(0, 14).join("").trim(); };

  /* ---------- small pieces ---------- */
  const put = (n, ...kids) => { n.append(...kids.flat().filter(Boolean)); return n; };
  const NONE = {c1:"#33489F", c2:"#22347F", c3:"#A9BAFF", s1:"", s2:"", h:"#33489F", m:"#A9BAFF", n:"#E7ECFF", o:"#14205E", g:"#8EA4FF", league:"nba"};
  const jersey = (m, g, back) => ART.jersey(m.t || NONE, m.num, g, back ? m.l : undefined), dye = (n, m, g) => { if (m && m.t) AR.dye(n, m.t, g); return n; };
  const face = (d, i, mood) => d.bots[i] ? h("span", "guy is-bot", AR.botFace(d.bots[i], mood === "sad" ? "sad" : undefined)) : AR.guy({id:"draft " + d.names[i], name:d.names[i]}, mood);
  const vs = (d, m) => { const g = d.games[m.gid]; return !g ? "" : g.h === m.t ? "vs " + g.a : "at " + g.h; }, at = (d, m) => { const g = d.games[m.gid]; return !g ? "" : d.g === "nfl" ? AR.short(g.s) : AR.time(g.s); };
  const humans = d => d.names.filter((_, i) => !d.bots[i]).length, team = (t, g) => { const c = ART.team(t || "", g); return c ? c.city + " " + c.nick : t; };
  const cell = (d, k, small) => { const p = d.picks[k], m = p && d.men[p.p], n = h("span", "bc" + (m ? " is-in" : k === d.picks.length && d.on ? " is-up" : "")); if (m){ dye(n, m, d.g); n.append(jersey(m, d.g), h("span", "bc__n", AR.big("", m.l))); n.setAttribute("title", m.f + " " + m.l); if (p.fresh) n.classList.add("is-new"); } else n.append(el("i", null, String(k + 1))); return n; };
  function grid(d){      /* the draft board: rounds by names, the snake runs left to right and back */
    const n = d.names.length, t = h("div", "bd"); t.style.setProperty("--n", n); t.setAttribute("role", "img"); t.setAttribute("aria-label", "The draft board. " + d.names.map((x, w) => x + ": " + (seats(d, w).filter(q => q.p).map(q => d.men[q.p.p].l).join(", ") || "nobody yet")).join(". "));
    d.names.forEach((x, i) => { const up = d.on && d.picks.length < total(d) && by(d, d.picks.length) === i; t.append(h("span", "bd__h" + (up ? " is-up" : ""), face(d, i), h("span", "bd__hn", AR.big("", x)))); });
    for (let r = 0; r < d.slots.length; r++) for (let i = 0; i < n; i++) t.append(cell(d, r * n + (r % 2 ? n - 1 - i : i))); return t;
  }

  /* ---------- the start: the best sixteen under the lights. Tap one and the draft is on, against three house bots. No form first ---------- */
  const rivals_ = () => { const n = h("div", "d0__v", h("span", "d0__vf", ...AR.bot.all.slice(0, 6).map(b => h("span", "guy is-bot", AR.botFace(b.k)))), h("p", "", el("b", null, "They pick after you"), "Three of them sit down with you.")); n.setAttribute("aria-hidden", "true"); return n; };      /* wide windows only (draft.css): who waits */
  const cut = h("div", "bdx"), low_ = h("p", "sub"); cut.setAttribute("aria-hidden", "true"); let art = "";
  function quick(g, night, B, m){      /* one tap on the start: he is your first pick and the bots answer right away */
    const me = clean(AR.first(store.get("ko_name") || "")) || "You", bots = AR.shuffle(AR.bot.all.filter(b => b.name.toLowerCase() !== me.toLowerCase())).slice(0, 3), slots = plan(B.men, g, 4); if (!slots) return setup();
    const d = {v:1, id:Math.random().toString(36).slice(2, 9), g, key:night.key, label:night.label, at:AR.now(), on:true, clock:true, fast:true, names:[me, ...bots.map(b => b.name)], bots:[null, ...bots.map(b => b.k)], slots, picks:[], men:B.men, games:B.games, now:{}, box:{}, fin:{}}, left = open(d), x = left.find(q => q.id === m.id);
    if (!x || x.no){ AR.toast("His game just started. Take somebody else.", true); return start(); } S.g = g; keep(d); choose(d, x, left);
  }
  async function paint(g){      /* tonight's best sixteen in the order of a snake */
    try { const l = await nights(g); if (!l.length) return; const night = l.find(x => x.games.length > 2) || l[0], B = await board(g, night), {men} = B, top = Object.values(men).sort((a, b) => rank(b) - rank(a)).slice(0, 16); if (top.length < 8 || art === g) return; art = g;
      if (top.length === 16 && !all().some(d => d.on) && plan(men, g, 4)){      /* nobody is drafting: the sixteen are yours to take */
        cut.removeAttribute("aria-hidden"); cut.classList.add("is-tap"); cut.replaceChildren(...top.map((m, k) => { const b = btn("", "bdx__m is-in", () => { if (b.classList.contains("is-hit")) return; b.classList.add("is-hit"); cut.classList.add("is-gone"); AR.snd("pop"); AR.buzz(20); setTimeout(() => { cut.classList.remove("is-gone"); art = ""; if (cut.isConnected) quick(g, night, B, m); }, CALM.matches ? 0 : 260); }); dye(b, m, g); b.append(jersey(m, g), h("span", null, AR.big("", m.l))); b.style.setProperty("--d", k * 45 + "ms"); b.setAttribute("aria-label", "Take " + m.f + " " + m.l + ", " + m.pos + ", usually " + pt(m.u)); return b; })); low_.textContent = "You pick first. Tap your guy."; return;
      } cut.setAttribute("aria-hidden", "true"); cut.classList.remove("is-tap");
      cut.replaceChildren(...["Maya", "Jake", "Priya", "Theo"].map(n => h("b", null, n)), ...Array.from({length:16}, (_, k) => { const r = k >> 2, i = r % 2 ? 3 - k % 4 : k % 4, m = top[r * 4 + i], n = el("i"); if (m){ dye(n, m, g); n.append(jersey(m, g), h("span", null, AR.big("", m.l))); n.className = "is-in"; n.style.setProperty("--d", (r * 4 + i) * 55 + "ms"); } return n; })); } catch (_) {}
  }
  const vb = (n, v) => n + " " + (n === "You" && {takes:"take", leads:"lead", wins:"win", has:"have", picks:"pick", is:"are"}[v] || v);
  const wordOf = d => { const z = tally(d); if (d.on && !d.slots.length) return "Waiting for everybody"; if (d.on) return vb(d.names[by(d, d.picks.length)], "is") + " on the clock"; if (z.done) return z.win.length === 1 ? z.rows[z.win[0]].name + " won" : AR.names(z.win.map(i => z.rows[i].name)) + " tied"; if (z.live) return (z.lead.length === 1 ? vb(z.rows[z.lead[0]].name, "leads") : "All even") + ", live"; return "Starts " + (z.first ? AR.short(z.first) : "soon"); };
  function start(note){
    S.cur = null; stop(); stopPoll(); if (location.hash) history.replaceState(null, "", location.pathname + location.search); const list = all(), on = list.find(d => d.on), rest = list.filter(d => d !== on);
    if (!cut.childNodes.length) cut.append(...Array.from({length:16}, () => el("i"))); if (!!on === cut.classList.contains("is-tap")) art = "";
    if (!cut.classList.contains("is-tap") || on || !art) low_.textContent = LIVE ? "Five minutes. Your own phone. Then live points until the last game is over." : "Five minutes. One phone. Then live points until the last game is over.";
    const go = on ? btn("Keep drafting", "btn btn--wide btn--loud is-go", () => resume(on)) : btn("Start a draft", "btn btn--wide btn--loud is-go", setup);
    root.replaceChildren(...[h("section", "d0" + (rest.length || on ? " has-more" : ""), h("div", "d0__t", h("h1", "d0__h", el("span", null, "Draft"), " ", el("b", null, "night")), low_), h("div", "d0__art", cut), on ? null : rivals_(), h("div", "d0__go", note ? h("p", "d0__no", ico("info"), note) : null, go, on ? h("p", "d0__on", el("span", null, wordOf(on) + "."), btn("New draft", "linkbtn", () => { drop(on.id); setup(); })) : null)),
      rest.length ? h("section", "d0__l", h("div", "hd", el("h2", null, "Your drafts")), h("div", "dl", ...rest.map(d => { const b = btn("", "dl__i", () => after(d)); b.append(h("span", "dl__f", ...d.names.slice(0, 4).map((_, i) => face(d, i))), h("span", "dl__t", el("b", null, AR.names(d.names, 4)), el("small", null, LG[d.g] + ", " + nightName(d.g, d.key, d.label) + (d.from ? ", from a link" : ""))), h("span", "dl__s", wordOf(d)), ico("next")); return b; }))) : null].filter(Boolean));
    paint(S.g || AR.league()); document.title = "Draft night | Exile";
  }

  /* ---------- who is in ---------- */
  let NI = {nba:null, nfl:null};
  async function setup(){
    S.cur = null; stopPoll(); scrollTo(0, 0); const last = store.get("draft_crew") || {}, me = clean(AR.first(store.get("ko_name") || ""));
    if (!S.names.length){ S.names = (last.names || (me ? [me] : [])).slice(0, MAX); S.bots = (last.bots || []).slice(0, S.names.length); while (S.bots.length < S.names.length) S.bots.push(null); if (last.clock === false) S.clock = false; } if (S.own === undefined) S.own = LIVE && !last.one;
    const box = h("section", "su"); root.replaceChildren(box); const say = el("p", "su__say"), chips = h("div", "su__c"), top = h("div", "su__top"), go = btn("Draw the order", "btn btn--wide btn--loud is-go"), more = h("div", "su__more"), card = h("div", "su__card"), crew = h("div", "su__crew"); let B = null, busy = false, seats = -1; crew.setAttribute("aria-hidden", "true");
    const inp = el("input"); inp.type = "text"; inp.maxLength = 14; inp.placeholder = "Add a name"; inp.setAttribute("aria-label", "Add a name"); inp.autocomplete = "off"; inp.enterKeyHint = "done"; inp.setAttribute("autocapitalize", "words");
    const add = h("form", "su__add", inp, (() => { const b = btn("", "btn btn--small"); b.type = "submit"; b.append(ico("plus")); b.setAttribute("aria-label", "Add"); return b; })());
    const join = v => { const n = clean(v); if (!n) return false; if (S.names.length >= MAX){ AR.toast("Six is the most. Somebody has to watch.", true); return false; } if (S.names.some(x => x.toLowerCase() === n.toLowerCase())){ AR.toast("We have " + n + " already. Try " + n + " B.", true); return false; } S.names.push(n); S.bots.push(null); AR.snd("pop"); return true; };
    add.addEventListener("submit", e => { e.preventDefault(); if (join(inp.value)) inp.value = ""; draw(); inp.focus(); });
    const freeBots = () => AR.bot.all.filter(b => !S.bots.includes(b.k) && !S.names.some(n => n.toLowerCase() === b.name.toLowerCase())), fill = n => { const f = freeBots(); while (S.names.length < n && f.length){ const b = f.shift(); S.names.push(b.name); S.bots.push(b.k); } };
    const sw = btn("", "su__sw", () => { S.clock = !S.clock; draw(); }); sw.setAttribute("role", "switch");
    const how = LIVE ? h("div", "seg su__how", ...[[true, "Own phones"], [false, "One phone"]].map(([v, t]) => { const b = btn(t, "", () => { S.own = v; draw(); }); b.dataset.v = v; return b; })) : null; if (how){ how.setAttribute("role", "group"); how.setAttribute("aria-label", "How you draft"); }
    const dry = () => !!NI[S.g] && !NI[S.g].length, slotsNow = n => B ? plan(B.men, S.g, Math.max(2, n || S.names.length)) : null, most = () => { let m = MAX; while (m > 1 && !slotsNow(m)) m--; return m; };
    function draw(){
      const n = S.names.length, hum = S.bots.filter(b => !b).length, sl = slotsNow(), cap = B ? most() : MAX;
      chips.replaceChildren(...S.names.map((x, i) => { const c = h("span", "nc" + (S.bots[i] ? " is-bot" : ""), face(S, i), h("span", "nc__t", AR.big("", x), S.bots[i] ? el("small", null, "House bot") : null), (() => { const b = btn("", "nc__x", () => { S.names.splice(i, 1); S.bots.splice(i, 1); draw(); }); b.append(ico("x")); b.setAttribute("aria-label", "Take " + x + " out"); return b; })()); return c; }), ...(n < cap ? [add] : []));
      if (seats !== n + cap * 10){ const had = seats < 0 ? n : seats % 10; seats = n + cap * 10; crew.replaceChildren(...Array.from({length:Math.max(cap, n)}, (_, i) => h("i", "su__s" + (i >= n ? "" : i >= had ? " is-on is-new" : " is-on"), i < n ? face(S, i) : null))); }      /* everybody who is in sits down in the light */
      sw.setAttribute("aria-checked", String(S.clock)); sw.replaceChildren(ico("clock"), el("span", null, S.clock ? "30 sec clock" : "No clock"), el("i"));
      const bots = btn("", "su__sw su__bots", () => { fill(Math.min(cap, Math.max(4, n + 1))); AR.snd("pop"); draw(); }); bots.append(ico("users"), el("span", null, "Fill with bots")); bots.disabled = n >= cap || !freeBots().length; more.replaceChildren(bots, sw);
      if (how) how.childNodes.forEach(b => b.setAttribute("aria-pressed", String((b.dataset.v === "true") === S.own)));
      inp.placeholder = hum ? "Add a name" : "Your name"; go.disabled = busy || !B || !hum || (n > 1 && !sl) || n > cap; go.textContent = !hum ? "Your name first" : !B ? (dry() ? "No games" : "One second") : S.own ? (busy ? "Opening the room" : "Open the room") : n < 2 ? "Play three bots" : "Draw the order";
      const thin = B && sl && sl.length < 5; say.replaceChildren(); if (dry()) say.append("No " + LG[S.g] + " games to draft right now. " + (AR.off(S.g) || "Try the other league.")); if (B){ if (n > cap) say.append("Only " + cap + " can play on this night. Take somebody out."); else if (!sl) say.append(AR.rest() || "Not enough players left for a draft here."); else if (S.own && n < cap) say.append(!hum ? "Type your name. Your friends get a link and pick on their own phones." : "Your friends add themselves with the link. Or type their names for them."); else say.append(...(n < 2 ? [hum ? "Add your friends, or play the bots." : "Type your name, then add friends. Or play the bots."] : [el("b", null, sl.length + (sl.length === 1 ? " round" : " rounds")), " " + (S.g === "nfl" ? "each: " + sl.map(x => x === "FLEX" ? "flex" : x).join(", ") + "." : "each, any position.") + (thin ? " Short night, short draft." : "") + (n >= cap && cap < MAX ? " No room for more names here." : "")])); if (S.dry) say.prepend("No " + LG[S.dry] + " games to draft right now, so this is the " + LG[S.g] + ". "); }
      card.replaceChildren(...(S.g ? [rules(S.g)] : []));
    }
    go.addEventListener("click", async () => {
      if (busy) return; if (S.names.length < 2 && !S.own) fill(Math.min(4, most())); const slots = slotsNow(S.names.length), night = NI[S.g][S.night]; if (!slots){ draw(); return; } busy = true; store.set("draft_crew", Object.assign({names:S.names, bots:S.bots, clock:S.clock}, LIVE && !S.own ? {one:true} : null));
      if (S.own){      /* everybody on their own phone: the room first, the order when they are all here */
        draw(); const d = {v:1, id:Math.random().toString(36).slice(2, 9), g:S.g, key:night.key, label:night.label, at:AR.now(), on:true, clock:S.clock, names:[], bots:[], slots:[], picks:[], men:B.men, games:B.games, now:{}, box:{}, fin:{}, host:true, tok:token(), o:null, u:0, z:0, cv:0, seats:S.names.map((n, i) => ({n, b:S.bots[i] || null, c:"", w:0, x:false}))}, hum = d.seats.filter(s => !s.b), me = hum.length === 1 ? hum[0] : hum.find(s => low(s.n) === low(store.get("draft_me") || "")); if (me){ me.c = d.tok; me.w = 1; store.set("draft_me", me.n); } settle(d);
        const on = all().filter(x => x.on); if (await openRoom(d)){ on.forEach(x => drop(x.id)); return; } busy = false; if (!box.isConnected) return; S.own = false; draw(); AR.toast("We can not make a link right now. Pass this phone around instead.", true); return;
      }
      const order = AR.shuffle(S.names.map((_, i) => i)); const d = {v:1, id:Math.random().toString(36).slice(2, 9), g:S.g, key:night.key, label:night.label, at:AR.now(), on:true, clock:S.clock, names:order.map(i => S.names[i]), bots:order.map(i => S.bots[i] || null), slots, picks:[], men:B.men, games:B.games, now:{}, box:{}, fin:{}}; all().filter(x => x.on).forEach(x => drop(x.id)); keep(d); lottery(d);
    });
    box.append(...[el("h1", "su__h", "Who is in?"), crew, how, top, chips, more, say, go, card].filter(Boolean)); draw();
    const night = async () => { B = null; draw(); const l = NI[S.g]; if (!l || !l.length) return; const g = S.g; try { const b = await board(g, l[S.night]); if (g !== S.g || !box.isConnected) return; B = b; draw(); } catch (e) { say.textContent = e.message; } };
    const heading = () => { const l = NI[S.g] || [], seg = AR.leagues(S.g, g => { S.g = g; S.dry = ""; AR.league(g); S.night = pick(NI[g]); heading(); night(); }), days = l.length > 1 ? h("div", "su__d", ...l.map((x, i) => { const b = btn("", "su__n", () => { S.night = i; heading(); night(); }); b.setAttribute("aria-pressed", String(i === S.night)); b.append(el("b", null, nightName(S.g, x.key, x.label)), el("span", null, AR.plural(x.games.length, "game"))); return b; })) : l.length ? h("p", "su__one", el("b", null, nightName(S.g, l[0].key, l[0].label)), " " + AR.plural(l[0].games.length, "game") + ", first one " + AR.short(l[0].games.map(x => x.starts).sort()[0])) : null; top.replaceChildren(...[seg, days].filter(Boolean)); };
    const pick = l => l && l.length > 1 && l[0].games.length < 2 ? 1 : 0;      /* one game left tonight is a thin draft: the next night goes first, tonight is one tap away */
    say.textContent = "Looking who plays next.";
    try { const got = await Promise.all(["nba", "nfl"].map(g => nights(g).catch(e => e))); if (got.every(x => x instanceof Error)) throw got[0]; NI = {nba:Array.isArray(got[0]) ? got[0] : [], nfl:Array.isArray(got[1]) ? got[1] : []}; } catch (e) { box.replaceChildren(el("h1", "su__h", "Who is in?"), h("div", "none", STK.empty("oops"), el("p", null, e.message), btn("Try again", "btn is-go", setup))); return; }
    if (box.isConnected && !NI.nba.length && !NI.nfl.length){ box.replaceChildren(el("h1", "su__h", "Nobody to draft"), h("div", "none", STK.empty("games"), el("p", null, AR.rest() || "No games in the next few days. Come back when they play."), Object.assign(h("a", "btn is-go", "All games"), {href:"/games"}))); return; }
    if (!box.isConnected) return; const firstOf = g => { const l = NI[g]; return l.length ? Math.min(...l[0].games.map(x => Date.parse(x.starts))) : Infinity; };
    if (!S.g || !NI[S.g].length){ const q = [S.g, EX.q.get("league"), AR.store.get("league")].find(g => g === "nba" || g === "nfl"); S.g = q && NI[q].length ? q : firstOf("nba") <= firstOf("nfl") ? "nba" : "nfl"; S.dry = q && q !== S.g ? q : ""; } S.night = pick(NI[S.g]); heading(); night();
  }

  /* ---------- the show: a dark arena over everything ---------- */
  let box = null, clock = null;
  const behind = on => document.querySelectorAll(".top,.tab,#main").forEach(n => { n.inert = on; });
  function stage(cls, ...kids){ if (!box){ box = h("div", "ds"); box.setAttribute("role", "main"); box.setAttribute("aria-label", "The draft"); document.body.append(box); document.documentElement.classList.add("ds-on"); behind(true); AR.busy = true; } halt(); box.className = "ds " + cls; kids.flat().forEach(n => { if (n && n.tagName === "HEADER") n.setAttribute("role", "group"); }); box.replaceChildren(...kids.flat().filter(Boolean)); box.scrollTop = 0; return box; }
  function leave(){ halt(); if (lamp){ lamp.release().catch(() => {}); lamp = null; } if (box){ box.remove(); box = null; } document.documentElement.classList.remove("ds-on"); behind(false); AR.busy = false; }
  const halt = () => { if (clock){ clearInterval(clock.i); clock = null; } };
  const xBtn = () => { const b = btn("", "ds__b", () => { AR.shut(); leave(); start(); }); b.append(ico("x")); b.setAttribute("aria-label", "Leave the draft. It is kept"); return b; };

  /* the order: balls jump out, last place first */
  async function lottery(d, then){
    const n = d.names.length, rows = d.names.map((x, i) => h("li", "lo__r", el("b", null, String(i + 1)), h("span", "lo__n", el("i", null, "?")))), ball = h("div", "lo__ball", el("b", null, "?")), title = el("h2", "lo__t", "Who picks first?"), sub = el("p", "lo__s", "Drum roll. Last place comes out first."), foot = h("div", "lo__go"); let skip = false;
    const b = stage("lo", h("header", "ds__top", xBtn(), el("span", "ds__c", "The lottery")), h("div", "lo__m", title, sub, h("div", "lo__stage", h("i", "lo__beam"), ball)), h("ol", "lo__l", ...rows), foot); b.addEventListener("click", e => { if (!e.target.closest("button")) skip = true; }, {once:true});
    const me = b.firstChild, zz = async ms => { const t0 = performance.now(); while (!skip && !CALM.matches && performance.now() - t0 < ms){ await nap(60); } };
    for (let i = n - 1; i >= 0; i--){
      if (!me.isConnected) return; ball.className = "lo__ball is-roll"; ball.replaceChildren(el("b", null, "?")); const t0 = performance.now(), ms = i === 0 ? 1500 : i === 1 ? 1000 : 640; while (!skip && !CALM.matches && performance.now() - t0 < ms){ AR.snd("tick", {pitch:.8 + (n - i) * .12, vol:.6}); await nap(75); } if (!me.isConnected) return;
      ball.className = "lo__ball is-out"; ball.replaceChildren(face(d, i, i ? undefined : "smug")); AR.snd("pop"); rows[i].classList.add("is-in"); rows[i].querySelector(".lo__n").replaceChildren(face(d, i), el("b", null, d.names[i])); if (i) await zz(i > 1 ? 330 : 520);
    }
    title.replaceChildren(AR.big("", d.names[0] + " picks first")); sub.textContent = "Then it snakes: last in round one is first in round two."; rows[0].classList.add("is-one"); AR.snd("horn"); AR.confetti(70); tell("The order is " + d.names.join(", ")); if (then){ foot.append(el("p", "lo__w", "Phones up. Here we go.")); await nap(CALM.matches ? 900 : 1900); if (me.isConnected) then(); return; } const go = btn("Start the draft", "btn btn--wide btn--loud is-go", () => turn(d)); foot.append(go); go.focus({preventScroll:true});
  }

  /* whose turn it is, as big as the screen. The clock waits until the phone has changed hands */
  function turn(d){
    const k = d.picks.length; if (k >= total(d)) return finish(d); if (!open(d).some(m => !m.no)) return finish(d, true); const w = by(d, k); if (d.bots[w]) return botPick(d, w); if (humans(d) === 1) return room(d);
    const name = d.names[w], round = Math.floor(k / d.names.length) + 1, go = btn("", "tu__all", () => room(d));
    go.append(h("span", "tu__k", "Round " + round + ", pick " + (k + 1) + " of " + total(d)), h("span", "tu__g", face(d, w, "smug")), h("span", "tu__n", AR.big("", name)), el("span", "tu__s", "You are on the clock"), h("span", "btn btn--loud is-go tu__b", wide.matches ? "I am ready" : "Got the phone"));
    stage("tu", h("header", "ds__top", xBtn(), el("span", "ds__c", ""), undoBtn(d)), go); AR.snd("whistle"); AR.buzz(30); tell(name + " is on the clock"); go.focus({preventScroll:true});
  }
  const undoBtn = d => { const b = btn("", "ds__u", () => undo(d)); b.append(ico("back"), "Undo"); b.disabled = !d.picks.some((_, k) => !d.bots[by(d, k)]); return b; };
  function undo(d){ let p = null, w = 0; while (d.picks.length){ p = d.picks.pop(); w = by(d, d.picks.length); if (!d.bots[w]) break; } AR.shut(); keep(d); AR.toast(d.men[p.p].l + " is back on the board. " + d.names[w] + " picks again."); if (humans(d) === 1) room(d); else turn(d); }

  /* one man on the board, and his pop out */
  const manCard = (d, m, tap) => { const b = btn("", "pc" + (m.no ? " is-no" : ""), tap); dye(b, m, d.g); return put(b, h("span", "pc__a", jersey(m, d.g)), h("span", "pc__p", m.pos + " " + m.t), h("span", "pc__u", el("b", null, pt(m.u)), el("small", null, "usual")), h("span", "pc__t", el("small", null, m.f), AR.big("", m.l), el("span", "pc__v", vs(d, m) + ", " + at(d, m))), m.no ? h("em", "pc__no", ico("lock"), el("span", "sr", m.no)) : m.st ? el("em", "pc__st", SICK[m.st] || m.st) : null); };
  function manPop(d, m, ...below){
    const s = m.s || {}, a = dye(h("div", "kart pk__a", jersey(m, d.g, false), h("i")), m, d.g), per = x => r1(num(s, x) / Math.max(1, m.gp)), f = d.g === "nba" ? [[num(s, "pts"), "points"], [num(s, "reb"), "rebounds"], [num(s, "ast"), "assists"], [r1(num(s, "stl") + num(s, "blk")), "steals + blocks"]] : m.pos === "QB" ? [[per("passYds"), "passing yards"], [per("passTD"), "TD passes"], [per("int"), "picked off"], [per("rushYds"), "rushing yards"]] : [[per("rushYds"), "rushing yards"], [per("rec"), "catches"], [per("recYds"), "receiving yards"], [r1((num(s, "rushTD") + num(s, "recTD")) / Math.max(1, m.gp)), "touchdowns"]];
    a.dataset.t = m.t; AR.sheet(m.f + " " + m.l, a, el("p", "pk__v", m.pos + ", " + team(m.t, d.g) + ", " + vs(d, m) + ", " + AR.short(d.games[m.gid].s)), m.st ? h("p", "pk__st", ico("info"), (SICK[m.st] || m.st) + ". He might not play.") : null, h("div", "pk__n", el("b", "n", pt(m.u)), el("span", null, "points he usually makes, " + AR.plural(m.gp, "game") + " this season" + (d.g === "nba" ? ", turnovers not counted" : ""))), h("ul", "facts", ...f.map(([v, t]) => h("li", null, el("b", null, String(v)), t))), ...below);
  }

  /* the room: the clock, the men, the board */
  function room(d){
    const k = d.picks.length, w = by(d, k), left = open(d), can = left.filter(m => !m.no); let pos = "All", find = "", shown = 0; const STEP = wide.matches ? 36 : 24;
    const list = h("div", "rm__l"), tail = h("div", "rm__tail"), secs = el("b", "n", d.clock ? String(SECS) : ""), fuse = h("i", "rm__fuse", el("i")), who = h("div", "rm__who", face(d, w), h("div", "rm__nm", el("small", null, "On the clock"), AR.big("", d.names[w])), d.clock ? h("span", "rm__ck", secs) : null);
    const bBoard = btn("", "ds__b rm__bb", () => AR.sheet("The board", grid(d))); bBoard.append(ico("games")); bBoard.setAttribute("aria-label", "The draft board");
    const spots = h("div", "rm__s", ...seats(d, w).map((x, i) => { const m = x.p && d.men[x.p.p], n = h("span", "sp" + (m ? " is-in" : "")); if (m) dye(n, m, d.g).append(jersey(m, d.g)); else n.append(el("b", null, x.s === "P" ? String(i + 1) : x.s === "FLEX" ? "FLX" : x.s)); return n; })); spots.setAttribute("aria-hidden", "true");
    const inp = el("input"); inp.type = "search"; inp.placeholder = "Search"; inp.setAttribute("aria-label", "Find a player or a team"); inp.autocomplete = "off"; const sBox = h("label", "rm__f", ico("search"), inp); inp.addEventListener("input", () => { find = inp.value.trim().toLowerCase(); fillList(); });
    const tabs = h("div", "rm__p", ...["All"].concat(POS[d.g]).map(p => { const b = btn(p, "", () => { pos = p; tabs.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); fillList(); }); b.setAttribute("aria-pressed", String(p === "All")); return b; })); tabs.setAttribute("role", "group"); tabs.setAttribute("aria-label", "Position");
    const norm = s => { try { return s.normalize("NFD").replace(/\p{M}/gu, ""); } catch (_) { return s; } }, hit = m => (pos === "All" || m.pos === pos) && (!find || norm((m.f + " " + m.l + " " + m.t + " " + team(m.t, d.g)).toLowerCase()).includes(norm(find)));
    const card = m => manCard(d, m, () => peek(m));
    let rows = []; const more = () => { const x = rows.slice(shown, shown + STEP); shown += x.length; list.append(...x.map(card)); tail.hidden = shown >= rows.length; };
    const fillList = () => { rows = left.filter(hit).sort((a, b) => (a.no ? 1 : 0) - (b.no ? 1 : 0)); shown = 0; list.replaceChildren(); if (!rows.length) list.append(h("p", "rm__none", find ? "Nobody by that name plays in these games." : "Nobody left here.")); more(); scroll.scrollTop = 0; };
    const scroll = h("div", "rm__sc", list, tail), io = "IntersectionObserver" in window ? new IntersectionObserver(e => { if (e.some(x => x.isIntersecting) && shown < rows.length) more(); }, {root:scroll, rootMargin:"600px"}) : null; if (io) io.observe(tail);
    let done = false; const take = (m, late) => { if (done) return; if (!late && Date.parse(d.games[m.gid].s) <= AR.now()){ AR.toast("His game just started. Take somebody else.", true); AR.shut(); room(d); return; } done = true; AR.shut(); choose(d, m, left, late); };
    function peek(m){ const go = btn(m.no || "Draft him", "btn btn--wide btn--loud is-go", () => take(m)); go.disabled = !!m.no; manPop(d, m, go); setTimeout(() => go.focus({preventScroll:true}), 30); }
    const n = d.names.length, up = h("p", "rm__up", "Then ", el("b", null, [1, 2].filter(i => k + i < total(d)).map(i => d.names[by(d, k + i)]).join(", ") || "it is over"));
    stage("rm", h("header", "ds__top", xBtn(), el("span", "ds__c", (wide.matches ? "Round " + (Math.floor(k / n) + 1) + ", pick " : "Pick ") + (k + 1) + " of " + total(d)), undoBtn(d), bBoard), h("div", "rm__m", who, d.clock ? fuse : null, h("div", "rm__bar", spots, up), h("div", "rm__q", tabs, sBox), scroll), h("aside", "rm__b", h("h3", null, "The board"), grid(d), h("div", "rm__r", rules(d.g)))); fillList(); tell(d.names[w] + " is on the clock");
    if (!d.clock) return; let left_ = SECS * 1000, last = performance.now(), said = SECS; fuse.firstChild.style.transform = "scaleX(1)"; const me = clock = {i:setInterval(() => { const t = performance.now(); if (!document.hidden) left_ -= Math.min(1200, t - last); last = t; const s = Math.max(0, Math.ceil(left_ / 1000)); if (s !== said){ said = s; secs.textContent = String(s); fuse.firstChild.style.transform = "scaleX(" + Math.max(0, left_ / SECS / 1000).toFixed(3) + ")"; if (s <= 5){ box.classList.add("is-hot"); if (s) AR.snd("tick", {pitch:1.3}); } } if (left_ <= 0 && clock === me){ halt(); AR.snd("horn"); const best = open(d).find(m => !m.no); if (best) take(best, true); else finish(d, true); } }, 200)};
  }

  /* a house bot picks: by its own head */
  function botMan(d, w){
    const can = open(d).filter(m => !m.no), dice = AR.rng(d.id + " " + d.picks.length), r = dice(), key = d.bots[w], i = key === "chalk" ? 0 : key === "nana" ? (r < .7 ? 0 : 1) : key === "penny" ? (r < .5 ? 0 : 1) : key === "sal" ? (r < .3 ? 5 : r < .6 ? 0 : 1) : Math.floor(r * 5); return can[Math.min(i, can.length - 1)];
  }
  const botPick = (d, w) => choose(d, botMan(d, w), open(d));

  /* one short line about a pick. What it says about the board is true */
  function quip(d, m, left, late, k){
    const w = by(d, k), dice = AR.rng("quip " + d.id + k), said = S.said = S.said || [], one = a => { const f = a.filter(x => !said.includes(x)), l = f.length ? f : a, x = l[Math.floor(dice() * l.length)]; said.push(x); if (said.length > 26) said.shift(); return x; }, can = left.filter(x => !x.no), n = can.findIndex(x => x.id === m.id), best = can[0], mine = seats(d, w).filter(x => x.p && x.p.p !== m.id).map(x => d.men[x.p.p]), crowd = d.bots.filter((b, i) => b && i !== w), mouths = crowd.length ? crowd : AR.bot.all.map(b => b.k), mouth = AR.bot(mouths[k % mouths.length]), name = d.names[w];
    let t = late ? one(["The clock picked for you. It has better taste.", "Thirty seconds, " + name + ". Thirty.", "Too slow. Your thumb owes the clock a thank you."])
      : k === total(d) - 1 ? one(["Last pick of the night. Somebody has to be.", "The very last one. He will remember this."])
      : m.st ? one([(SICK[m.st] || m.st) + ". I like people who live dangerously.", "He might sit on the bench all night. Bold.", "Did " + name + " read the injury report? No."])
      : mine.some(x => x.t === m.t) && dice() < .75 ? one(["Two from " + ART.team(m.t, d.g).city + "? Somebody owns the jersey.", "That is just the " + ART.team(m.t, d.g).nick + " with extra steps."])
      : n === 0 ? one(["He was the best one left. Boring. Correct.", "That is the right pick and I hate it.", "I had him circled. Twice.", "Easy. My cat takes him there."])
      : n < 4 ? one(["Nobody gets fired for that one.", "Solid. " + best.l + " is still sitting there, though.", "Fine. Not brave. Fine."])
      : n < 9 ? one([n + " better ones on the board. Explain yourself.", best.l + " is still there. Just saying.", "A little early. A little weird. I respect it."])
      : one(["You skipped " + n + " better ones for him. Is he your cousin?", n + " guys above him just got offended.", "Did you pick that one with your elbow?"]);
    if (mouth.k === "boomer") t = t.toUpperCase().replace(/\.(?!\d)/g, "!"); return {b:mouth, t};
  }

  /* the moment */
  function choose(d, m, left, late){
    const k = d.picks.length, w = by(d, k), q = d.fast && d.bots[w] ? {b:AR.bot(d.bots[w]), t:""} : quip(d, m, left, late, k); d.picks.push({p:m.id}); keep(d); const next = d.picks.length, end = next >= total(d), nw = end ? -1 : by(d, next), hum = humans(d), bot = !!d.bots[w], solo = hum === 1, holder = (() => { for (let j = k; j >= 0; j--) if (!d.bots[by(d, j)]) return by(d, j); return -1; })(), same = !end && nw === holder, first = k === 0;
    const bg = dye(h("section", "rv__in"), m, d.g), foot = h("div", "rv__go"); bg.dataset.t = m.t;
    bg.append(h("p", "rv__k", k < 30 ? "With the " + NTH[k] + " pick" : "With pick " + (k + 1)), h("h2", "rv__w", face(d, w, "happy"), h("span", "rv__wn", AR.big("", vb(d.names[w], "takes")))), h("div", "rv__st", h("i", "rv__beam"), h("span", "rv__j", jersey(m, d.g)), h("span", "rv__pod", el("b", null, String(k + 1)))), h("div", "rv__n", el("small", null, m.f), AR.big("", m.l)), h("p", "rv__f", h("b", null, m.pos), h("b", null, (ART.team(m.t || "", d.g) || {}).nick || m.t), h("b", null, "usually " + pt(m.u))), h("div", "rv__q", h("span", "guy is-bot", AR.botFace(q.b.k)), h("p", null, el("b", null, q.b.name), q.t)), foot);
    const b = stage("rv" + (first ? " is-first" : "") + (d.fast && bot ? " is-fast" : ""), h("header", "ds__top", xBtn(), el("span", "ds__c", "Round " + (Math.floor(k / d.names.length) + 1) + ", pick " + (k + 1) + " of " + total(d)), undoBtn(d)), bg); let went = false; const on = () => { if (went || b !== box || !bg.isConnected) return; went = true; if (end) finish(d); else turn(d); };
    AR.snd(first ? "horn" : "fly"); setTimeout(() => { if (bg.isConnected){ AR.snd("boom", {vol:.8}); AR.buzz(25); if (first || !bot) AR.confetti(first ? 110 : 46, tint(m, d.g)); } }, CALM.matches ? 0 : 480); tell((k < 30 ? "With the " + NTH[k] + " pick, " : "") + vb(d.names[w], "takes") + " " + m.f + " " + m.l + (q.t ? ". " + q.b.name + ": " + q.t : ""));
    const nextBot = !end && d.bots[nw]; if (nextBot || (solo && !end) || (d.fast && end)){ foot.append(h("p", "rv__nx", nextBot ? vb(d.names[nw], "is") + " up" : end ? "That was the last one" : "You are up")); foot.append(h("i", "rv__sk")); const ms = d.fast ? (bot ? 1050 : first ? 2300 : 1900) : bot ? (first ? 2700 : solo ? 1900 : 2200) : 2500; bg.style.setProperty("--ms", ms + "ms"); setTimeout(on, ms); bg.addEventListener("click", on); }
    else { const go = btn(end ? "See the teams" : same ? (nw === w ? "Two in a row. Pick again" : d.names[nw] + ", you are up again") : wide.matches ? d.names[nw] + ", you are up" : "Pass the phone to " + d.names[nw], "btn btn--wide btn--loud is-go", () => { if (same){ went = true; room(d); } else on(); }); foot.append(go); setTimeout(() => { if (go.isConnected) go.focus({preventScroll:true}); }, 60); }
  }
  const tint = (m, g) => { const c = ART.team(m.t || "", g) || {}; return [c.c1, c.c2, "#FFFFFF", c.g, "#EAF0FF"].filter(Boolean); };

  const shut_ = d => { d.on = false; const men = {}, games = {}; d.picks.forEach(p => { const m = men[p.p] = d.men[p.p]; delete m.no; if (d.games[m.gid]) games[m.gid] = d.games[m.gid]; }); d.men = men; d.games = games; d.code = pack(d); keep(d); };
  function finish(d, early){
    shut_(d); leave(); const z = d.fast ? tally(d) : null, g_ = z && gradeOf(z.rows[0], z.rows.reduce((a, x) => a + x.usual, 0) / z.rows.length); if (g_) AR.boom({title:d.names[0] + (d.names[0] === "You" ? " get " : " gets ") + (g_[1][0] === "A" ? "an " : "a ") + g_[1], text:g_[2][0], art:[g_[1][0] === "A" ? STK.trophy() : STK.megaphone()], confetti:g_[1][0] === "A" ? 120 : 40, ms:2300}); else AR.boom({title:"Teams are in", text:early ? "The games start now, so the draft ends here." : "Now it is up to them.", art:[STK.megaphone()], ms:1700}); after(d, true); if (window.SHELL && SHELL.finished) try { SHELL.finished(); } catch (_) {}
  }
  function resume(d){ if (d.live){ if (LIVE){ sit(d); if (!L.Y.live) L.Y.make().then(ok => { if (ok) hash(); }); hash(); return show(); } if (!d.slots.length){ drop(d.id); return setup(); } } if (humans(d) === 1 || d.bots[by(d, d.picks.length)]) turn(d); else turn(d); }

  /* ---------- the points ---------- */
  function hisNight(d, p){      /* what one pick has made: {st:pre in post off none, p, line, clock} */
    const m = d.men[p.p], n = d.now[m.gid], g = d.games[m.gid], b = (d.box[m.gid] || {})[m.id]; if (!g) return {st:"none", p:0}; if (n && n.off) return {st:"off", p:0}; if (!n || n.st === "pre") return {st:"pre", p:0, at:g.s}; return {st:n.st, p:b ? b.p : 0, line:b ? b.l : "", clock:n.clock, dnp:!b && n.st === "post" && !!d.fin[m.gid], sat:!b};
  }
  function tally(d){
    const rows = d.names.map((name, i) => { const list = seats(d, i).filter(x => x.p).map(x => Object.assign({s:x.s, m:d.men[x.p.p]}, hisNight(d, x.p))); return {i, name, list, pts:r1(list.reduce((a, x) => a + x.p, 0)), usual:r1(list.reduce((a, x) => a + x.m.u, 0)), live:list.filter(x => x.st === "in").length, come:list.filter(x => x.st === "pre").length}; });
    const used = d.picks.map(p => d.men[p.p].gid).filter((g, i, a) => g && a.indexOf(g) === i), done = !d.on && used.length > 0 && used.every(g => { const n = d.now[g]; return n && (n.off || (n.st === "post" && d.fin[g])); }), top = Math.max(...rows.map(r => r.pts)), lead = rows.filter(r => r.pts === top).map(r => r.i), live = used.some(g => (d.now[g] || {}).st === "in" || ((d.now[g] || {}).st === "post" && !done)), first = used.map(g => (d.games[g] || {}).s).filter(Boolean).sort()[0];
    return {rows, used, done, live, on:used.some(g => (d.now[g] || {}).st === "in" && !d.now[g].off), lead, win:done ? lead : [], first, top};
  }
  let poll = 0, pulling = false; const stopPoll = () => { clearTimeout(poll); poll = 0; };
  async function pull(d){      /* the night's scores in one call, then the box of every game that is on, a few at a time, the oldest look first */
    if (pulling || d.on) return false; pulling = true; let fresh_ = false;
    try {
      const s = await AR.api("scores", {league:d.g, [kOf(d.g)]:d.key}, 14e3), used = tally(d).used; (s.games || []).forEach(g => { if (used.includes(g.id)) d.now[g.id] = {st:g.state, clock:g.clock || "", off:off(g), as:g.away.score, hs:g.home.score, s:g.starts}; if (d.games[g.id] && g.starts) d.games[g.id].s = g.starts; }); d.look = d.look || {}; if ((s.games || []).length) used.forEach(g => { if (!s.games.some(x => x.id === g)) d.now[g] = {st:"post", clock:"Postponed", off:true}; });      /* moved to another day */
      const want = used.filter(g => { const n = d.now[g]; return n && !n.off && (n.st === "in" || (n.st === "post" && !d.fin[g])); }).sort((a, b) => (d.look[a] || 0) - (d.look[b] || 0)).slice(0, 8); let err = null;
      const one = async id => { try { const g = await AR.api("game", {league:d.g, id}, 14e3), b = {}; [].concat((g.box && g.box.away) || [], (g.box && g.box.home) || []).forEach(x => { if (d.men[x.id]) b[x.id] = {p:r1(POINTS[d.g](x.stats || {})), l:x.line || "", s:x.stats}; }); const n = d.now[id], st = g.game && g.game.state; if (st) n.st = st, n.clock = g.game.clock || n.clock; d.box[id] = b; d.look[id] = Date.now(); if (n.st === "post" && g.box && (g.box.away || []).length) d.fin[id] = 1; fresh_ = true; } catch (e) { err = e; } };
      const q = want.slice(), lane = async () => { while (q.length) await one(q.shift()); }; await Promise.all([lane(), lane(), lane()]); d.err = err && !fresh_ ? err.message : ""; if (all().some(x => x.id === d.id)) keep(d); return true;
    } catch (e) { d.err = e.message; return false; } finally { pulling = false; }
  }

  /* ---------- after the draft: the race, the teams, the board ---------- */
  const GRADES = [[1.11, "A+", ["Somebody did homework. Disgusting.", "Unfair. We checked. Still unfair."]], [1.05, "A", ["Already posing with the trophy.", "This team has its own theme song."]], [1.015, "B+", ["Good. Annoyingly good.", "Quietly dangerous. Like a cat on a shelf."]], [.985, "B", ["The most average team in history. That is a compliment.", "Fine. The word is fine."]], [.95, "C+", ["It could work. So could a paper umbrella.", "One good night away from being a good team."]], [.89, "C", ["The clock would have picked better.", "Bold plan. We will find out what it is."]], [0, "D", ["We showed this team to a goldfish. It swam away.", "Somebody drafted with their eyes closed."]]];
  const gradeOf = (r, avg) => GRADES.find(x => r.usual / (avg || 1) >= x[0]);
  function after(d, justNow){
    stopPoll(); leave(); if (L && L.d !== d) stop(); S.cur = d; S.g = d.g; scrollTo(0, 0); if (d.code) history.replaceState(null, "", location.pathname + "#" + d.code); if (L) hash(); document.title = "Draft night | Exile"; const n = d.names.length, head = h("header", "af__h"), lanes = h("ol", "race"), notes = h("div", "af__n"), teams = h("div", "tm"), end = h("div", "af__e"), left = h("div", "af__l", head, end, h("section", "pan af__r", lanes, notes), h("section", "af__b", h("div", "hd", el("h2", null, "The board")), h("div", "pan af__bd", grid(d)))), nodes = [], was = {}; let first = true;
    d.names.forEach((name, i) => {
      const bar = h("span", "ln__bar"), run = h("span", "ln__run", face(d, i, "happy")), track = h("span", "ln__tr", bar, run, el("i", "ln__fin")), pts = el("b", "ln__p n", "0.0"), sub = el("small", "ln__s"), men = h("span", "ln__m"), rk = el("b", "ln__k n", ""), li = h("li", "ln", rk, h("span", "ln__w", h("b", null, name), sub), pts, track, men); nodes[i] = {li, bar, run, pts, sub, men, rk, v:0}; lanes.append(li);
    });
    const share = sender(d), acts = h("div", "af__a", share.btn, btnIco("plus", d.fast ? "Draft again" : "New draft", "btn btn--ghost btn--wide", () => { if (d.fast) return start(); S.names = d.from ? [] : d.names.slice(); S.bots = d.from ? [] : d.bots.slice(); setup(); }));
    const lamp_ = L && L.d === d && d.live ? ROOM.chip(L.Y, {live:"", saving:""}) : null;      /* on this page the light only speaks up when the line is gone */
    root.replaceChildren(h("section", "af", left, h("div", "af__x", acts, h("section", "af__t", h("div", "hd", el("h2", null, "The teams")), teams), rules(d.g), btn(d.from ? "Take it off this phone" : "Delete this draft", "linkbtn af__del", () => AR.sheet("Delete this draft?", el("p", "sub", "The teams and the points go away on this phone. A link you sent still works."), btn("Delete it", "btn btn--wide btn--danger", () => { drop(d.id); AR.shut(); start(); }), btn("Keep it", "btn btn--wide btn--ghost", () => AR.shut()))))));
    function up(){
      const z = tally(d), avgU = z.rows.reduce((a, r) => a + r.usual, 0) / n, maxU = Math.max(...z.rows.map(r => r.usual), 1), scale = Math.max(z.top * 1.04, z.done ? 0 : maxU * 1.04, 1), order = z.rows.slice().sort((a, b) => b.pts - a.pts || b.usual - a.usual), started = z.live || z.done;
      const title = z.done ? (z.win.length === 1 ? vb(z.rows[z.win[0]].name, "wins") : "It is a tie") : started ? (z.lead.length === 1 ? vb(z.rows[z.lead[0]].name, "leads") : "All even") : "Teams are in"; 
      head.replaceChildren(h("div", "tags", AR.tag([z.on && !z.done ? h("i", "livedot") : null, z.done ? "Final" : z.on ? "Live" : started ? "Between games" : "Before the games"], z.done ? "ice" : z.on ? "hit" : undefined), AR.tag(LG[d.g] + ", " + nightName(d.g, d.key, d.label)), lamp_), h("h1", "af__t1", AR.big("", title)), el("p", "sub", z.done ? (z.win.length === 1 ? "The rest of you owe a story about how close it was." : AR.names(z.win.map(i => z.rows[i].name)) + " can't be told apart.") : started ? (z.on ? AR.plural(z.rows.reduce((a, r) => a + r.live, 0), "player") + " on right now, " : "Nobody is playing right now, ") + z.rows.reduce((a, r) => a + r.come, 0) + " still to come." : z.first ? "First game " + AR.whenZ(z.first) + ". The points come in by themselves." : "Waiting for the first game."));
      if (d.g === "nfl" && started && !z.done) head.lastChild.textContent = head.lastChild.textContent.replace("on the floor", "on the field");
      root.firstChild.classList.toggle("is-pre", !started); const y0 = CALM.matches || first ? null : nodes.map(x => x.li.getBoundingClientRect().top); order.forEach((r, k) => { const x = nodes[r.i]; x.li.style.order = k; x.rk.textContent = started ? String(1 + z.rows.filter(q => q.pts > r.pts).length) : String(k + 1); x.li.classList.toggle("is-ghost", !started); x.li.classList.toggle("is-top", started && z.lead.includes(r.i) && z.lead.length < n); x.li.classList.toggle("is-last", z.done && k === n - 1 && n > 2);
        const big = started ? r.pts : r.usual; if (Math.abs(x.v - big) > .04 || first){ AR.roll(x.pts, first || (started && !x.on) ? big : x.v, big, pt); x.v = big; } x.on = started; x.sub.textContent = z.done ? "usually " + pt(r.usual) : r.live + r.come === 0 && started ? "All done" : started ? [r.live ? r.live + " playing" : "", r.come ? r.come + " to come" : ""].filter(Boolean).join(", ") : "usual points";
        const of = q => started ? q.p : q.m.u, part = r.list.filter(q => of(q) > 0), full = part.reduce((a, q) => a + of(q), 0) || 1, wd = (started ? Math.max(0, r.pts) : r.usual) / scale; x.li.style.setProperty("--x", wd.toFixed(4)); x.li.style.setProperty("--rx", started ? wd.toFixed(4) : "0"); x.bar.replaceChildren(...part.map(q => { const s = dye(h("i", null, of(q) / scale > .1 ? el("b", null, q.m.num) : null), q.m, d.g); s.style.flexGrow = (of(q) / full * 100).toFixed(2); return s; }));
        x.men.replaceChildren(...r.list.map(q => { const c = dye(h("span", "lm is-" + q.st, jersey(q.m, d.g), el("b", null, q.st === "pre" ? (d.g === "nfl" ? AR.short(q.at).replace(" ", "\n") : AR.time(q.at)) : q.st === "off" ? "Off" : q.st === "none" ? "Bye" : q.dnp ? "DNP" : pt(q.p))), q.m, d.g), had = was[q.m.id]; c.title = q.m.f + " " + q.m.l; if (had !== undefined && q.p - had > .04){ c.classList.add("is-pop"); c.append(el("em", null, "+" + pt(q.p - had))); hits.push([r, q, q.p - had]); } was[q.m.id] = q.p; return c; }));
      });
      if (y0) nodes.forEach((x, i) => { const dy = y0[i] - x.li.getBoundingClientRect().top; if (Math.abs(dy) > 4 && x.li.animate) x.li.animate([{transform:`translateY(${dy}px)`}, {transform:"none"}], {duration:620, easing:"cubic-bezier(.3,1.2,.4,1)"}); });
      if (z.done){ hits.length = 0; notes.replaceChildren(); } else if (hits.length){ const [r, q, v] = hits.sort((a, b) => b[2] - a[2])[0]; notes.replaceChildren(h("p", "af__hit", h("i", "livedot"), h("span", null, el("b", null, q.m.f + " " + q.m.l), " just gave " + r.name + " ", el("b", null, pt(v)), " more."))); AR.snd("coin"); tell(q.m.l + " just gave " + r.name + " " + pt(v) + " more"); hits.length = 0; }
      else if (d.err) notes.replaceChildren(h("p", "af__hit is-err", ico("info"), h("span", null, d.err))); else if (!notes.childNodes.length || notes.querySelector(".is-err")) notes.replaceChildren(z.on ? h("p", "af__hit is-calm", h("i", "livedot"), h("span", null, "New points every 25 seconds.")) : "");
      const offs = z.rows.flatMap(r => r.list.filter(q => q.st === "off").map(q => q.m.l)); if (offs.length && !notes.querySelector(".af__off")) notes.append(h("p", "af__off", ico("info"), h("span", null, AR.names(offs) + (offs.length === 1 ? " has" : " have") + " no game: postponed. That counts as zero.")));
      const told = {}, joke = r => { const g = gradeOf(r, avgU), k = told[g[1]] = (told[g[1]] || 0) + 1; return g[2][(k - 1) % g[2].length]; };
      teams.replaceChildren(...order.map(r => h("article", "pan tm__c", h("header", "tm__h", face(d, r.i), h("div", null, el("h3", null, r.name), el("small", null, (d.bots[r.i] ? "House bot, " : "") + (started ? "usually " + pt(r.usual) : Math.round(r.usual / (avgU * n) * 100) + "% of all the usual points"))), started ? el("b", "n", pt(r.pts)) : h("b", "tm__g", gradeOf(r, avgU)[1])), started ? null : el("p", "tm__j", joke(r)), h("ul", "tm__l", ...r.list.map(q => { const m = q.m, a = el("a", "tm__m is-" + q.st); a.href = "/player?id=" + m.id + "&league=" + d.g; put(a, dye(h("span", "tm__v", jersey(m, d.g)), m, d.g), h("span", "tm__n", el("b", null, (m.f ? m.f[0] + ". " : "") + m.l), el("small", null, q.st === "pre" ? m.pos + ", " + m.t + " " + vs(d, m) + ", " + at(d, m) : q.st === "off" ? "Postponed. Counts as zero" : q.st === "none" ? "No game for " + (m.t || "him") + " here" : q.dnp ? "Did not play" : (q.line || "On the bench so far") + (q.st === "in" ? ", " + q.clock : ""))), q.st === "in" ? h("i", "livedot") : null, el("b", "tm__p n", q.st === "pre" ? pt(m.u) : pt(q.p)), q.st === "pre" ? el("small", "tm__u", "usual") : null); return h("li", null, a); })))), started ? "" : el("p", "tm__f", "The letters are a joke. The percent is real: your part of all the points these players usually make."));
      if (z.done) over(z, order); else end.replaceChildren(); first = false; return z;
    }
    const hits = [];
    function over(z, order){      /* a podium, the best pick and the worst one */
      if (end.childNodes.length) return; const flat = z.rows.flatMap(r => r.list.filter(q => q.st !== "off" && q.m.u).map(q => ({r, q, d:q.p - q.m.u}))).sort((a, b) => a.d - b.d), bad = flat[0], good = flat[flat.length - 1], at_ = m => { const k = d.picks.findIndex(p => p.p === m.id); return "pick " + (k + 1); };
      const three = [order[1], order[0], order[2]].filter(Boolean), pick = (x, t, cls, say) => { const n_ = dye(h("article", "pan bw " + cls, h("span", "bw__a", jersey(x.q.m, d.g)), h("div", null, el("small", null, t), el("b", null, x.q.m.f + " " + x.q.m.l), el("p", null, say))), x.q.m, d.g); return n_; };
      end.replaceChildren(h("section", "pod", ...three.map(r => { const place = 1 + z.rows.filter(q => q.pts > r.pts).length; return h("div", "pod__c is-" + place, place === 1 ? h("span", "pod__w", STK.crown()) : null, face(d, r.i, place === 1 ? "smug" : "sad"), h("span", "pod__n", AR.big("", r.name)), h("span", "pod__b", el("b", "n", pt(r.pts)), el("small", null, place === 1 ? "Winner" : place === 2 ? "Second" : "Third"))); })),
        h("div", "bws", bad ? pick(bad, "Worst pick of the night", "is-bad", bad.r.name + ", " + at_(bad.q.m) + ". He made " + pt(bad.q.p) + " and usually makes " + pt(bad.q.m.u) + (bad.q.dnp ? ". He did not play." : ".")) : null, good && good !== bad ? pick(good, "Best pick", "is-good", good.r.name + ", " + at_(good.q.m) + ". He made " + pt(good.q.p) + " and usually makes " + pt(good.q.m.u) + ".") : null));
      if (!d.seen){ d.seen = true; keep(d); const w = z.win.map(i => z.rows[i].name); AR.boom({title:w.length === 1 ? vb(w[0], "wins") : "A tie", text:w.length === 1 ? pt(z.top) + " points. Draft night is over." : AR.names(w) + ", " + pt(z.top) + " points each.", art:[STK.trophy()], confetti:160, ms:2600}); }
      share.again();
    }
    let z = up(); const loop = async () => {
      stopPoll(); if (S.cur !== d) return; if (!document.hidden && !(z.done)){ await pull(d); if (S.cur !== d) return; z = up(); } if (z.done) return; const near = z.on || z.used.some(g => { const s = Date.parse((d.games[g] || {}).s), n = d.now[g] || {}; return s - AR.now() < 6e4 && n.st !== "post" && !n.off; }) || z.used.some(g => (d.now[g] || {}).st === "post" && !d.now[g].off && !d.fin[g]), next = Math.min(...z.used.map(g => Date.parse((d.games[g] || {}).s) - AR.now()).filter(x => x > 0), 9e5); poll = setTimeout(loop, near ? EVERY : Math.max(EVERY, Math.min(next, 3e5)));
    }; S.loop = loop; loop(); if (justNow) tell("The draft is done.");
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && S.cur && S.loop) S.loop(); if (L && L.view === "table") awake(); });

  /* ---------- sending it: a picture of the board and the link ---------- */
  async function toImage(svg, w, hh){
    const need = new Map(), find = n => { for (const a of n.attributes) for (const m of a.value.matchAll(/(?:^|url\(["']?)#([\w-]+)/g)) if (!need.has(m[1])){ const t = document.getElementById(m[1]); if (t){ need.set(m[1], t); find(t); } } for (const c of n.children) find(c); };
    find(svg); const c = svg.cloneNode(true), defs = document.createElementNS(NS, "defs"); need.forEach(t => defs.append(t.cloneNode(true))); c.prepend(defs); c.setAttribute("width", w); c.setAttribute("height", hh); const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c)); await img.decode(); return img;
  }
  async function picture(d){      /* the board, 1080 by 1350 */
    const W = 1080, H = 1350, c = el("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); await Promise.all(["italic 900 100px Saira", "800 100px 'Saira Condensed'", "600 40px Sora"].map(f => document.fonts.load(f)));
    const g = x.createRadialGradient(W / 2, -120, 40, W / 2, 160, 1450); [[0, "#5F78FF"], [.3, "#2438C9"], [.62, "#101C6A"], [1, "#060B2C"]].forEach(k => g.addColorStop(...k)); x.fillStyle = g; x.fillRect(0, 0, W, H); x.save(); x.globalAlpha = .1; x.fillStyle = "#fff"; [[-.55, .12], [-.2, .08], [.16, .09], [.5, .13]].forEach(([a, w]) => { x.beginPath(); x.moveTo(W / 2 + a * 300, -60); x.lineTo(W / 2 + a * 1900 - w * 900, H); x.lineTo(W / 2 + a * 1900 + w * 900, H); x.fill(); }); x.restore();
    const n = d.names.length, R = d.slots.length, z = tally(d), fit = (t, face_, max, w) => { let s = max; do { x.font = face_.replace("$", s + "px"); s -= 2; } while (x.measureText(t).width > w && s > 12); }, rr = (X, Y, w, hh, q) => { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, hh, q); else x.rect(X, Y, w, hh); }, shade = on => { x.shadowColor = on ? "rgba(3,6,34,.65)" : "transparent"; x.shadowBlur = on ? 26 : 0; x.shadowOffsetY = on ? 12 : 0; };
    x.textAlign = "left"; x.fillStyle = "#C9D5FF"; x.font = "600 36px Sora"; x.fillText(LG[d.g] + ", " + (d.g === "nba" ? AR.date(d.key + "T17:00:00Z") : d.label || "Week " + d.key), 58, 92); x.fillStyle = "#fff"; shade(true); fit(z.done && z.win.length === 1 ? (z.rows[z.win[0]].name + " WINS").toUpperCase() : "DRAFT NIGHT", "italic 900 $ Saira", 168, W - 116); x.fillText(z.done && z.win.length === 1 ? (z.rows[z.win[0]].name + " wins").toUpperCase() : "DRAFT NIGHT", 52, 236); shade(false);
    const M = 44, G = n > 4 ? 10 : 14, cw = (W - 2 * M - (n - 1) * G) / n, top = 286, headH = 92, foot = 132, ch = Math.min((H - foot - 30 - top - headH - R * G) / R, cw * 1.28), y0 = top + Math.max(0, (H - foot - 30 - top - headH - R * (ch + G)) / 2);
    d.names.forEach((name, i) => { const X = M + i * (cw + G); rr(X, y0, cw, headH - 14, 22); x.fillStyle = z.win.includes(i) ? "#FFD25E" : "#EAF0FF"; x.fill(); x.fillStyle = z.win.includes(i) ? "#4A2C00" : "#1A2BB0"; x.textAlign = "center"; fit(name.toUpperCase(), "italic 900 $ Saira", 48, cw - 22); x.textBaseline = "middle"; x.fillText(name.toUpperCase(), X + cw / 2 - 2, y0 + (headH - 14) / 2 + 3); x.textBaseline = "alphabetic"; });
    const pics = await Promise.all(d.picks.map(p => { const m = d.men[p.p], w = Math.round(cw * 1.5); return toImage(jersey(m, d.g), w, Math.round(w * .89)); })), res = z.done || z.live, night = {}; z.rows.forEach(r => r.list.forEach(q => { night[q.m.id] = q; }));
    d.picks.forEach((p, k) => { const m = d.men[p.p], r = Math.floor(k / n), i = by(d, k), X = M + i * (cw + G), Y = y0 + headH + r * (ch + G), t = ART.team(m.t || "", d.g) || NONE, v = x.createLinearGradient(0, Y, 0, Y + ch); v.addColorStop(0, t.c1 || "#33489F"); v.addColorStop(1, "#0A1244"); x.save(); rr(X, Y, cw, ch, 24); x.fillStyle = v; x.fill(); x.clip(); const lg = x.createRadialGradient(X + cw / 2, Y + ch * .2, 4, X + cw / 2, Y + ch * .3, cw * .8); lg.addColorStop(0, "rgba(255,255,255,.34)"); lg.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = lg; x.fillRect(X, Y, cw, ch); const im = pics[k], jh = Math.min(ch * .76, cw * .84 * .89), jw = jh / .89; shade(true); x.drawImage(im, X + cw / 2 - jw / 2, Y + ch * .045, jw, jh); shade(false); const b = x.createLinearGradient(0, Y + ch * .55, 0, Y + ch); b.addColorStop(0, "rgba(6,11,44,0)"); b.addColorStop(.45, "rgba(6,11,44,.86)"); b.addColorStop(1, "rgba(6,11,44,.96)"); x.fillStyle = b; x.fillRect(X, Y + ch * .55, cw, ch * .45 + 1); x.restore(); rr(X + 1, Y + 1, cw - 2, ch - 2, 23); x.lineWidth = 2; x.strokeStyle = "rgba(200,212,255,.35)"; x.stroke();
      x.fillStyle = "#fff"; x.textAlign = "center"; const nm = m.l.replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, "").toUpperCase(); fit(nm, "800 $ 'Saira Condensed'", Math.min(44, ch * .24), cw - 18); x.fillText(nm, X + cw / 2, Y + ch - ch * .09); const lab = res ? pt(night[m.id] ? night[m.id].p : 0) : m.pos, ls = Math.min(res ? 42 : 30, ch * (res ? .27 : .2), cw * .2); x.font = "800 " + ls + "px 'Saira Condensed'"; const lw = x.measureText(lab).width + ls * .6; rr(X + cw - lw - 9, Y + 9, lw, ls * 1.14, ls * .34); x.fillStyle = res ? "#fff" : "rgba(4,8,38,.72)"; x.fill(); x.fillStyle = res ? "#1A2BB0" : "#fff"; x.textBaseline = "middle"; x.fillText(lab, X + cw - 9 - lw / 2, Y + 9 + ls * .61); x.textBaseline = "alphabetic"; });
    x.fillStyle = "rgba(4,8,38,.62)"; x.fillRect(0, H - foot, W, foot); x.textAlign = "left"; x.fillStyle = "#C9D5FF"; x.font = "600 36px Sora"; x.fillText("joinexile.com/draft", 58, H - 52); x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "italic 900 64px Saira"; x.fillText("EXILE.", W - 56, H - 44);
    return new Promise((ok, no) => c.toBlob(b => b ? ok(new File([b], "draft-night.png", {type:"image/png"})) : no(new Error("no picture")), "image/png"));
  }
  function sender(d){
    let file = null; const again = () => { setTimeout(() => picture(d).then(f => { file = f; S.pic = f; }).catch(() => {}), 500); }; again(); const link = () => L && L.d === d ? L.Y.url() : location.origin + "/draft#" + d.code;
    if (LIVE && !(L && L.d === d && L.Y.live)){ enroll(d); sit(d); const make = () => { if (L && L.d === d) L.Y.make().then(ok => { if (ok && L && L.d === d){ d.live = true; keep(d); hash(); } }); }; if (d.from) setTimeout(make, 3000); else make(); }      /* before anybody taps Send: a phone only shares on the tap itself. One that only came to look does not make a link right away */
    const words = () => { const z = tally(d); return z.done ? (z.win.length === 1 ? z.rows[z.win[0]].name + " won draft night with " + pt(z.top) + " points." : "Draft night ended in a tie.") : z.live ? "Draft night is live. " + (z.lead.length === 1 ? z.rows[z.lead[0]].name + " leads with " + pt(z.top) + "." : "It is all even.") : "The teams are in. Follow the points live."; };
    const go = btnIco("send", "Send it to everybody", "btn btn--wide btn--loud is-go", async () => { const text = words(); try { if (file && navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], text:text + "\n" + link()}); return; } } catch (e) { if (e && e.name === "AbortError") return; } if (navigator.share){ EX.share({text, url:link()}); return; } show(); });
    const show = async () => { const img = el("img", "sh__i"); img.alt = "The draft board"; const get = btnIco("out", "Save the picture", "btn btn--wide", () => { const a = el("a"); a.href = URL.createObjectURL(file); a.download = "draft-night.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }), copy = btnIco("link", "Copy the link", "btn btn--wide is-go", async () => { try { await navigator.clipboard.writeText(words() + "\n" + link()); AR.toast("Copied. Paste it in the group chat."); } catch (_) { AR.toast("Could not copy. The address of this page works too.", true); } }); try { if (!file) file = await picture(d); img.src = URL.createObjectURL(file); } catch (_) { img.hidden = true; get.hidden = true; } AR.sheet("Send it to everybody", img, el("p", "sub", (L && L.Y.live ? "" : "The link carries the whole draft. ") + "Everybody follows the points on their own phone."), copy, get); };
    return {btn:go, again};
  }

  /* ---------- live: one short link (room.js), everybody drafts on their own phone ----------
     Everybody shares: the names (seats), the order once it is drawn (o), the picks, and since when the pick that is up has its clock (z, seconds). Which name this phone is stays on this phone: a seat with my token (tok) is mine.
     blend() comes to the same end on every phone. A seat: the newer word counts (w), then the server's. The first draw counts. The picks are one line: whoever knows more of the same line is right. Two men in the same
     place: the server's one counts, and the other phone hears about it. Taking a pick back (u) beats everything before it.
     A bot picks with the dice of the draft (botMan), so every phone would say the same man. Only one says it: the phone that set the draft up, another one when nothing came for a while. */
  const LIVE = !!(window.ROOM && ROOM.on), HOLD = 3, SHORT = 12, low = s => String(s).toLowerCase(), token = () => Math.random().toString(36).slice(2, 8), alive = d => d.seats.filter(s => !s.x), seatOf = (d, n) => (d.seats || []).find(s => low(s.n) === low(n)), isMine = (d, w) => { const s = seatOf(d, d.names[w]); return !!(s && s.c && s.c === d.tok); }, mine = d => d.names.map((_, w) => w).filter(w => isMine(d, w));
  if (LIVE) document.querySelectorAll("[data-live]").forEach(n => { n.textContent = n.dataset.live; });      /* the words under the game tell the way it works right now */
  let L = null, skew = 0; const tick = () => (AR.now() + skew) / 1000, ghost = p => ({id:p, f:"", l:"Mystery man", t:"", num:"?", pos:"", u:0, gp:0, st:"", gid:"", s:null});
  const stop = () => { if (L){ L.Y.stop(); L = null; } };
  const wire = d => JSON.stringify([1, d.id, d.g, d.key, d.label || "", d.clock ? 1 : 0, d.cv || 0, d.seats.map(s => [s.n, s.b || "", s.c || "", s.w || 0, s.x ? 1 : 0]), d.o ? [d.o.t, d.o.l, d.slots.map(x => CODE[x]).join("")] : 0, d.u || 0, d.z || 0, d.picks.map(p => Number(p.p).toString(36) + (p.l ? "!" : ""))]);
  function unwire(text){      /* what came in, looked at closely: anybody can make a link */
    try {
      const [v, id, g, key, label, clock, cv, seats_, o, u, z, picks] = JSON.parse(text), n = x => Number.isSafeInteger(x) && x >= 0; if (v !== 1 || typeof id !== "string" || !/^\S{3,40}$/.test(id) || !LG[g] || typeof label !== "string" || label.length > 40 || !(g === "nba" ? /^20\d\d-\d\d-\d\d$/ : /^([1-9]|1\d|2[0-2])$/).test(key) || ![cv, u, z].every(n) || seats_.length > 60) return null;
      const list = seats_.map(([a, b, c, w, x]) => { if (!a || clean(a) !== a || (b && !AR.bot(b)) || !/^\w{0,8}$/.test(c) || !n(w)) throw 0; return {n:a, b:b || null, c, w, x:!!x}; }), O = o ? {t:o[0], l:o[1]} : null, slots = o ? [...o[2]].map(x => DECO[x]) : [];
      if (O && (!n(O.t) || O.l.length < 2 || O.l.length > MAX || O.l.some(x => !list.some(s => s.n === x)) || !slots.length || slots.length > 5 || slots.some(x => !x || (x === "P") !== (g === "nba")))) return null;
      const P = picks.map(x => { if (!/^[0-9a-z]{1,8}!?$/.test(x)) throw 0; return {p:String(parseInt(x, 36)), l:x.endsWith("!") ? 1 : 0}; }); if (new Set(P.map(p => p.p)).size !== P.length || P.length > (O ? O.l.length * slots.length : 0)) return null;
      return {id, g, key, label, clock:!!clock, cv, seats:list, o:O, slots, u, z, picks:P};
    } catch (_) { return null; }
  }
  const settle = d => { d.names = d.o ? d.o.l.slice() : alive(d).map(s => s.n); d.bots = d.names.map(n => (seatOf(d, n) || {}).b || null); d.picks.forEach(p => { if (!d.men[p.p]){ d.men[p.p] = ghost(p.p); d.lost = true; } }); return d; };
  function blend(d, text, notes){
    const x = unwire(text); if (!x || x.id !== d.id) return; notes = notes || []; const out = [], begins = (a, b) => a.length <= b.length && a.every((p, i) => p.p === b[i].p); d.label = x.label; if (x.cv >= (d.cv || 0)){ d.clock = x.clock; d.cv = x.cv; }
    x.seats.forEach(s => { const m = seatOf(d, s.n); if (m && m.w > s.w){ out.push(m); return; } if (m && m.c && m.c === d.tok && s.c !== d.tok) notes.push({k:s.x ? "out" : "seat", n:s.n}); out.push(s); });
    let n = out.filter(s => !s.x).length; d.seats.forEach(m => { if (out.some(s => low(s.n) === low(m.n))) return; if (!x.o && (m.x || n < MAX || (d.o && d.o.l.some(y => low(y) === low(m.n))))){ out.push(m); if (!m.x) n++; } else if (m.c && m.c === d.tok) notes.push({k:x.o ? "late" : "full", n:m.n}); }); d.seats = out;
    if (d.o && !x.o) d.o.l = d.o.l.map(y => (seatOf(d, y) || {n:y}).n);      /* I drew the order in the second the last seats filled up: whoever is in it keeps the seat, written the way the list has it. The order needs every name */
    if (x.o){
      const all_ = () => { d.o = x.o; d.slots = x.slots; d.u = x.u; d.z = x.z; d.picks = x.picks.map((p, i) => { const q = d.picks[i]; return q && q.p === p.p && q.me ? Object.assign(p, {me:1}) : p; }); };
      if (!d.o){ const my = d.seats.find(s => s.c && s.c === d.tok && !s.x); if (my && !x.o.l.includes(my.n)) notes.push({k:"late", n:my.n}); }
      if (!d.o || d.o.t !== x.o.t || d.o.l.join() !== x.o.l.join()) all_(); else if (x.u > d.u){ all_(); if (d.picks.length < total(d)) notes.push({k:"back", n:d.o.l[by(d, d.picks.length)]}); }
      else if (x.u === d.u){ if (begins(x.picks, d.picks)){ if (x.picks.length === d.picks.length) all_(); } else { const k = d.picks.findIndex((p, i) => x.picks[i] && x.picks[i].p !== p.p), p = d.picks[k]; if (p && p.me) notes.push({k:"pick", at:k, mine:p, theirs:x.picks[k]}); all_(); } }
    } settle(d);
  }
  const enroll = d => { d.tok = d.tok || token(); if (!d.seats){ d.seats = d.names.map((n, i) => ({n, b:d.bots[i], c:"", w:0})); d.o = {t:Math.round(d.at / 1000), l:d.names.slice()}; d.u = d.z = d.cv = 0; } return d; };      /* a draft from one phone, or from an old long link, learns to share */
  async function stock(d){      /* the men of the night, for a phone that came in by the link. A man who is not on my list is looked up */
    const [{pool, now}, s] = await Promise.all([people(d.g), AR.api("scores", {league:d.g, [kOf(d.g)]:d.key}, 60e3)]), b = await board(d.g, {key:d.key, games:(s.games || []).filter(q => !off(q))}), T = {}; Object.entries(b.games).forEach(([id, q]) => { T[q.a] = T[q.h] = {id}; });
    d.picks.forEach(({p}) => { if (b.men[p]) return; const a = pool.find(r => String(r.id) === p), n = now.get(p); if (a || n) b.men[p] = man(d.g, a, Object.assign({id:p}, n), T[(n && n.t) || a.t]); }); d.men = b.men; d.games = Object.assign({}, d.games, b.games); d.lost = false; settle(d);
  }
  const setClock = async g => { try { const s = await AR.api("scores", {league:g}, 1), n = Date.parse(s.now) - AR.now(); if (Math.abs(n) < 12e5) skew = Math.abs(n) > 1500 ? n : 0; } catch (_) {} };      /* phones do not agree what time it is, and here half a minute is everything: the time the scores bring along counts */
  const words = d => !d.on ? "" : d.o ? "Draft night is on. " + d.names[by(d, Math.min(d.picks.length, total(d) - 1))] + " is on the clock:" : "Draft night, " + LG[d.g] + ". Tap your name and pick on your own phone:", invite = d => ROOM.show(L.Y, {title:"Everybody in this room", line:"Point a phone at it, then tap your name. Everybody drafts on their own screen.", text:words(d)});

  /* the phone sits down at the table. Everything that comes in goes through hear() */
  function sit(d, room, got){
    if (L && L.d !== d) stop(); if (!L){ L = {d, view:"", up:null, seen:d.picks.length, at:tick(), cold:true, notes:[]}; const me = L; L.Y = ROOM.sync({kind:"draft", id:d.id, path:"/draft", room, got, read:() => wire(d), merge:t => blend(d, t, me.notes), news:() => { if (L === me) hear(); }, long:() => location.origin + "/draft" + (d.code ? "#" + d.code : "")}); } setClock(d.g); return L;
  }
  const hash = () => { if (L && L.Y.live) history.replaceState(null, "", L.Y.url().slice(location.origin.length)); };
  function hear(){
    const d = L.d; if (d.lost){ d.lost = false; stock(d).then(() => { keep(d); if (L && L.d === d && L.up) L.up(); }, () => {}); }
    const late_ = () => { if (!mine(d).length) d.watch = true; keep(d); return "The order was drawn a second before you. You can watch this one."; };      /* no seat in this draft any more, so straight to the table instead of being asked for a name */
    keep(d); const said = L.notes.splice(0).map(x => {
      if (x.k === "pick"){ L.seen = Math.min(L.seen, x.at); const a = (d.men[x.theirs.p] || {}).l, who = d.names[by(d, x.at)]; return x.mine.l ? (x.theirs.l ? "" : who + " was a hair faster. That pick counts.") : isMine(d, by(d, x.at)) ? "Too late by a second. " + (x.theirs.l ? "The clock gave you " : "You already got ") + a + "." : ""; }
      return x.k === "back" ? x.n + " took that one back." : x.k === "seat" ? "Somebody else tapped " + x.n + " first." : x.k === "out" ? x.n + " was taken off the list." : x.k === "full" ? "All seats are taken. You can still watch." : late_();
    }).find(Boolean); if (said) AR.toast(said, true); show();
  }
  function show(){      /* the right screen for where this draft is. A screen that is there already only takes in what is new */
    if (!L) return; const d = L.d, same = v => L.view === v && box; if (!d.on){ if (S.cur !== d) after(d); return; } if (!d.o || (!mine(d).length && !d.watch)) return same("lobby") ? L.up() : lobby(d); if (same("lots")) return; if (same("table")) return L.up();
    if (L.view === "lobby" && d.z - tick() > 6.5){ L.view = "lots"; const me = L; lottery(d, () => { if (L === me){ L.view = ""; show(); } }); return; } table(d);
  }
  const push = d => { keep(d); if (L) L.Y.push(); }; let lamp = null; const awake = async () => { try { if ("wakeLock" in navigator && !document.hidden && (!lamp || lamp.released)) lamp = await navigator.wakeLock.request("screen"); } catch (_) {} };      /* a phone that goes to sleep misses its turn */
  async function openRoom(d){      /* no link, no live draft: then it is the one phone that goes around, like always */
    enroll(d); sit(d); const ok = await L.Y.make(); if (!ok){ stop(); return false; } d.live = true; keep(d); hash(); show(); return true;
  }
  const claim = (d, s) => { s.c = d.tok; s.w++; d.watch = false; store.set("draft_me", s.n); push(d); AR.snd("pop"); AR.buzz(12); show(); }, free = d => Object.fromEntries(Object.entries(d.men).filter(([, m]) => d.games[m.gid] && Date.parse(d.games[m.gid].s) > AR.now()));

  /* ---------- live: who is here. The same screen asks a new phone who it is ---------- */
  function lobby(d){
    L.view = "lobby"; const {Y} = L, title = h("h2", "lb__t"), sub = el("p", "lb__p"), seats_ = h("div", "lb__s"), say = el("p", "lb__say"), foot = h("div", "lb__f"), acts = h("div", "lb__a"), was = new Set(alive(d).filter(s => s.c).map(s => low(s.n))); let first = true;
    const inp = el("input"); inp.type = "text"; inp.maxLength = 14; inp.setAttribute("aria-label", "Your name"); inp.placeholder = "Your name"; inp.autocomplete = "off"; inp.enterKeyHint = "done"; inp.setAttribute("autocapitalize", "words"); const inn = h("div", "lb__in"), ok = btn("I am in", "btn btn--small is-go"); ok.type = "submit"; const form = h("form", "su__add lb__add", inp, ok), big = h("div", "lb__big"), wake_ = () => { const n = clean(inp.value) || "?"; big.replaceChildren(AR.guy({id:"draft " + n, name:n}, n === "?" ? "sleep" : "happy")); }; inp.addEventListener("input", wake_); big.setAttribute("aria-hidden", "true"); wake_();
    const cap = () => { let m = MAX; if (!Object.keys(d.men).length) return m; const f = free(d); while (m > 1 && !plan(f, d.g, m)) m--; return m; };
    form.addEventListener("submit", e => { e.preventDefault(); const n = clean(inp.value), s = n && seatOf(d, n); if (!n) return inp.focus(); if (s && !s.x){ inp.value = ""; return tap(s); } if (alive(d).length >= cap()) return AR.toast("Every seat is taken. You can still watch.", true); inp.value = ""; inp.blur(); if (s){ s.x = false; s.b = null; claim(d, s); } else { const q = {n, b:null, c:"", w:0, x:false}; d.seats.push(q); settle(d); claim(d, q); } });
    const share = AR.shareBtn("Send the link", "btn btn--wide btn--loud is-go lb__send", {text:() => words(d), get url(){ return Y.url(); }}), code = btnIco("games", "Show a code", "btn btn--wide btn--ghost", () => invite(d));
    const out = s => { s.x = true; s.c = ""; s.w++; settle(d); push(d); AR.shut(); draw(); };
    function tap(s){
      const me = mine(d).length, both = (...b) => h("div", "lb__sh", ...b); if (s.c === d.tok) return AR.sheet("You are " + s.n, el("p", "sub", "This phone picks for " + s.n + "."), both(btn("Yes, that is me", "btn btn--wide is-go", () => AR.shut()), btn("That is not me", "btn btn--wide btn--ghost", () => { s.c = ""; s.w++; push(d); AR.shut(); show(); })));
      if (s.b) return AR.sheet(s.n, h("div", "lb__bot", AR.botFace(s.b)), el("p", "sub", (AR.bot(s.b) || {}).text || ""), d.host || me ? btn("Take " + s.n + " out", "btn btn--wide btn--danger", () => out(s)) : null);
      if (!me){ if (!s.c) return claim(d, s); return AR.sheet("Are you " + s.n + "?", el("p", "sub", "Somebody tapped that name on another phone already. If it was you, take the seat with you to this one."), both(btn("Yes, I am " + s.n, "btn btn--wide is-go", () => { AR.shut(); claim(d, s); }), btn("No", "btn btn--wide btn--ghost", () => AR.shut()))); }
      if (!s.c) return AR.sheet(s.n + " is not here yet", el("p", "sub", "Send the link again. No phone tonight? Then " + s.n + " can pick on yours."), both(btn(s.n + " picks on my phone", "btn btn--wide is-go", () => { AR.shut(); claim(d, s); }), btn("Take " + s.n + " out", "btn btn--wide btn--ghost", () => out(s))));
      return AR.sheet(s.n + " is here", el("p", "sub", s.n + " picks on another phone."), both(btn("Good", "btn btn--wide is-go", () => AR.shut()), d.host ? btn("Take " + s.n + " out", "btn btn--wide btn--ghost", () => out(s)) : null));
    }
    const go = btn("Draw the order", "btn btn--wide btn--loud", () => { const gone = alive(d).filter(s => !s.b && !s.c).map(s => s.n); if (!gone.length) return start_(); AR.sheet(AR.names(gone) + (gone.length === 1 ? " is" : " are") + " not here yet", el("p", "sub", "They can still tap in later. Until then the clock runs, and then anybody can pick for them."), h("div", "lb__sh", btn("Start anyway", "btn btn--wide is-go", () => { AR.shut(); start_(); }), btn("Wait", "btn btn--wide btn--ghost", () => AR.shut()))); });
    function start_(){ if (d.o) return; const l = alive(d).map(s => s.n), slots = l.length <= MAX && plan(free(d), d.g, l.length); if (l.length > MAX) AR.toast(MAX + " is the most. Tap a name to take it out.", true); if (l.length < 2 || !slots){ draw(); return; } d.o = {t:Math.round(tick()), l:AR.shuffle(l)}; d.slots = slots; d.picks = []; d.u = 0; d.z = Math.round(tick()) + (CALM.matches ? 5 : 8 + l.length); settle(d); L.seen = 0; push(d); if (d.host) store.set("draft_crew", {names:alive(d).map(s => s.n), bots:alive(d).map(s => s.b), clock:d.clock}); show(); }
    const bots = btn("", "su__sw su__bots", () => { const b = AR.bot.all.find(b => { const s = seatOf(d, b.name); return !s || (s.x && s.b); }); if (!b) return; const s = seatOf(d, b.name); if (s){ s.x = false; s.b = b.k; s.w++; } else d.seats.push({n:b.name, b:b.k, c:"", w:1, x:false}); settle(d); AR.snd("pop"); push(d); draw(); }); bots.append(ico("users"), el("span", null, "Add a bot"));
    const sw = btn("", "su__sw", () => { d.clock = !d.clock; d.cv = (d.cv || 0) + 1; push(d); draw(); }); sw.setAttribute("role", "switch");
    const qr = h("div", "lb__qr"), qrOn = () => { if (qr.parentNode) qr.parentNode.classList.toggle("has-qr", !qr.hidden && !!qr.firstChild); }, scan = async () => { try { if (!window.QR) await new Promise((ok, no) => { const s = el("script"); s.src = "/qr.js"; s.onload = ok; s.onerror = no; document.head.append(s); }); if (!qr.isConnected || !Y.live) return; qr.replaceChildren(h("div", "lb__code", QR.svg(Y.url(), {quiet:3, dark:"#0A1440", light:"#fff", label:"Scan to join"})), el("p", null, "Point a phone at it, then tap your name")); qrOn(); } catch (_) {} };      /* a laptop or the TV shows the code all the time */
    const list = el("p", "lb__w"), watch = btn("I am just watching", "linkbtn", () => { d.watch = true; keep(d); show(); });
    function draw(){
      const me = mine(d), l = alive(d), late = !!d.o, C = cap(), who = l.find(s => s.c && !s.b && (d.host ? s.c === d.tok : false)) || l.find(s => !s.b), gone = l.filter(s => !s.b && !s.c), here = l.length - gone.length, in_ = me.length > 0, ready = l.length > 1;
      const shut = !in_ && !d.watch && (late || l.length >= C) && !l.some(s => !s.c && !s.b);      /* no name left to tap and no seat to take: watching is all there is, so that is the big button */
      title.replaceChildren(AR.big("", in_ || d.watch ? (who ? who.n + "'s draft" : "Draft night") : shut ? (late ? "It is on" : "Full house") : "Who are you?")); sub.textContent = in_ || d.watch ? (l.length < 2 ? "Send the link. Everybody picks on their own phone." : gone.length ? "Waiting for " + AR.names(gone.map(s => s.n)) + "." : "Everybody is here.") : l.some(s => !s.c && !s.b) ? "Tap your name. You pick on this phone." : late ? "Every name is on a phone already. You can watch." : shut ? "Every seat is taken. You can watch." : "Type your name and take a seat.";
      seats_.replaceChildren(...l.map(s => { const my = s.c === d.tok && !!s.c, on = !!(s.c || s.b), b = btn("", "lb__c" + (my ? " is-me" : on ? " is-on" : "") + (s.b ? " is-bot" : "") + (!in_ && !on ? " is-ask" : "") + (!first && s.c && !was.has(low(s.n)) ? " is-new" : ""), () => tap(s)); const p = s.b ? h("span", "guy is-bot", AR.botFace(s.b)) : AR.guy({id:"draft " + s.n, name:s.n}, on ? undefined : "sleep"); b.append(p, h("span", "lb__n", AR.big("", s.n), el("small", null, my ? "This phone" : s.b ? "House bot" : s.c ? "Here" : in_ ? "Not here yet" : "Is that you?"))); if (on && !s.b) b.append(ico("check", "lb__ok")); return b; }), ...(in_ && !late ? Array.from({length:Math.max(0, Math.min(C, 6) - l.length)}, () => h("span", "lb__c is-free", h("i"), el("span", null, "Free seat"))) : []));
      const come = first ? [] : l.filter(s => s.c && s.c !== d.tok && !was.has(low(s.n))); if (come.length){ say.textContent = AR.names(come.map(s => s.n)) + (come.length === 1 ? " is here." : " are here."); tell(say.textContent); AR.snd("pop"); AR.buzz(10); } l.forEach(s => { if (s.c) was.add(low(s.n)); else was.delete(low(s.n)); });
      form.hidden = in_ || late || l.length >= C; big.hidden = form.hidden || l.some(s => !s.c && !s.b); inn.classList.toggle("has-names", !form.hidden && big.hidden); inp.placeholder = big.hidden ? "Not on the list? Your name" : "Your name"; const hum = l.filter(s => !s.b); bots.disabled = l.length >= C; sw.setAttribute("aria-checked", String(d.clock)); sw.replaceChildren(ico("clock"), el("span", null, d.clock ? "30 sec clock" : "No clock"), el("i")); acts.hidden = !in_ || late; share.hidden = code.hidden = late || (!in_ && !d.watch); qr.hidden = share.hidden; qrOn();
      const boss = d.host || !alive(d).some(s => s.c && s.c !== d.tok && !s.b); go.disabled = !ready || !Object.keys(d.men).length; go.className = "btn btn--wide btn--loud lb__go" + (ready && !gone.length ? " is-go" : " btn--ghost"); share.classList.toggle("is-go", !(ready && !gone.length)); share.classList.toggle("btn--ghost", ready && !gone.length); go.textContent = ready ? "Draw the order" : "Waiting for one more";
      list.textContent = boss || !hum[0] ? (ready ? here + " of " + l.length + " here. The order is drawn when you say so." : "") : (d.host ? "" : "Anybody can start it once everybody is here."); go.hidden = list.hidden = !in_ || late; watch.hidden = in_ || d.watch; watch.className = shut ? "btn btn--wide btn--loud is-go" : "linkbtn"; watch.textContent = shut ? "Watch the draft" : "I am just watching"; first = false;
    }
    foot.append(share, code, go, list, watch); stage("lb", h("header", "ds__top", xBtn(), h("span", "ds__c", el("span", "ds__ct", LG[d.g] + ", " + nightName(d.g, d.key, d.label)), ROOM.chip(Y)), el("span", "lb__o")), h("div", "lb__m", put(inn, title, sub, big, form, seats_, say, acts), qr, foot)); acts.append(bots, sw); L.up = draw; draw(); if (wide.matches) scan(); if (!Object.keys(d.men).length) stock(d).then(() => { keep(d); if (L && L.d === d && L.up) L.up(); }, () => {});
  }

  /* ---------- live: the table. The board and the clock are the same on every phone, the list of men is for the one who is up (and for everybody who wants to look ahead) ---------- */
  function table(d){
    const me = L, {Y} = L; L.view = "table"; L.seen = Math.min(L.seen, d.picks.length); let tab = "board", pos = "All", find = "", shown = 0, rows = [], playing = false, told = "", hot = 0, open_ = null, tint_ = 0, seenAt = {k:d.picks.length, u:d.u}; const STEP = wide.matches ? 36 : 24, stars = d.stars = d.stars || [], slice = k => Object.assign({}, d, {picks:d.picks.slice(0, k)});
    const few = d.names.length < 4 ? d.names.length : 0;
    const face_ = h("span", "lv__f"), nm = h("div", "rm__nm"), secs = el("b", "n"), ck = h("span", "rm__ck", secs), fuse = h("i", "rm__fuse", el("i")), who = h("div", "rm__who lv__who", face_, nm, ck), ct = el("span", "ds__ct"), undo_ = btn("", "ds__u", back), bBoard = btn("Board", "", () => go("board")), nMen = el("span"), bMen = btn("", "", () => go("men")), tabs = h("div", "rm__p lv__t", bBoard, bMen); undo_.append(ico("back"), "Undo"); bMen.append("Players", nMen); tabs.setAttribute("role", "group"); tabs.setAttribute("aria-label", "What to look at");
    const spots = h("div", "rm__s"), next = el("p", "rm__up lv__next"), ticker = h("p", "lv__tk"), bd = h("div", "lv__bd" + (few ? " is-" + few : "")), quote = h("div", "rv__q lv__q"), up_ = h("div", "lv__me", spots, next), stage_ = h("div", "lv__b", (() => { const n = h("div", "lv__bs", bd, quote); n.tabIndex = 0; n.setAttribute("role", "region"); n.setAttribute("aria-label", "The board"); return n; })()), foot = h("div", "lv__foot"); spots.setAttribute("aria-hidden", "true"); ticker.hidden = true;
    const inp = el("input"); inp.type = "search"; inp.placeholder = "Search"; inp.setAttribute("aria-label", "Find a player or a team"); inp.autocomplete = "off"; inp.addEventListener("input", () => { find = inp.value.trim().toLowerCase(); fillList(); });
    const posn = h("div", "rm__p", ...["All"].concat(POS[d.g]).map(p => { const b = btn(p, "", () => { pos = p; posn.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); fillList(); }); b.setAttribute("aria-pressed", String(p === "All")); return b; })); posn.setAttribute("role", "group"); posn.setAttribute("aria-label", "Position");
    const list = h("div", "rm__l"), tail = h("div", "rm__tail"), scroll = h("div", "rm__sc", list, tail), men_ = h("div", "lv__men", h("div", "rm__q", posn, h("label", "rm__f", ico("search"), inp)), scroll), io = "IntersectionObserver" in window ? new IntersectionObserver(e => { if (e.some(x => x.isIntersecting) && shown < rows.length) more(); }, {root:scroll, rootMargin:"600px"}) : null; if (io) io.observe(tail);
    const inv = btn("", "ds__b", () => invite(d)); inv.append(ico("add")); inv.setAttribute("aria-label", "Bring somebody in");
    const root_ = stage("lv", h("header", "ds__top", xBtn(), h("span", "ds__c", ct, ROOM.chip(Y)), undo_, inv), h("div", "lv__m", who, fuse, h("div", "lv__bar", tabs, up_), ticker, men_), stage_, foot), on = () => L === me && L.view === "table" && root_ === box && bd.isConnected;
    const norm = s => { try { return s.normalize("NFD").replace(/\p{M}/gu, ""); } catch (_) { return s; } }, hit = m => (pos === "All" || m.pos === pos) && (!find || norm((m.f + " " + m.l + " " + m.t + " " + team(m.t, d.g)).toLowerCase()).includes(norm(find)));
    const turn_ = () => d.picks.length < total(d) && L.seen === d.picks.length ? by(d, d.picks.length) : -1, myTurn = () => { const w = turn_(); return w >= 0 && isMine(d, w); }, after_ = () => { const my = mine(d); for (let j = d.picks.length; j < total(d); j++) if (my.includes(by(d, j))) return j; return -1; }, lens = () => { const j = after_(); return by(d, j >= 0 ? j : Math.min(d.picks.length, total(d) - 1)); };      /* whose open spots the list looks at: mine, also while I wait */
    const go = t => { tab = t; root_.dataset.tab = t; bBoard.setAttribute("aria-pressed", String(t === "board")); bMen.setAttribute("aria-pressed", String(t === "men")); if (t === "men"){ ticker.hidden = true; if (io){ io.unobserve(tail); io.observe(tail); } } }, seesBoard = () => wide.matches || tab === "board";
    /* the men */
    const card = m => { const n = manCard(d, m, () => peek(m)); n.dataset.id = m.id; if (stars.includes(m.id)){ n.classList.add("is-star"); n.append(h("i", "pc__star", ico("star"))); } return n; }, more = () => { const x = rows.slice(shown, shown + STEP); shown += x.length; list.append(...x.map(card)); tail.hidden = shown >= rows.length; }, star = m => stars.includes(m.id) ? 1 : 0;
    const fillList = () => { rows = open(d, lens()).filter(hit).sort((a, b) => (a.no ? 1 : 0) - (b.no ? 1 : 0) || star(b) - star(a)); shown = 0; list.replaceChildren(); if (!rows.length) list.append(h("p", "rm__none", find ? "Nobody by that name plays in these games." : "Nobody left here.")); more(); scroll.scrollTop = 0; };
    const trim = () => { const now = new Map(open(d, lens()).map(m => [m.id, m])); rows = rows.filter((m, i) => { if (now.has(m.id)) return true; if (i < shown) shown--; return false; }); list.querySelectorAll(".pc:not(.is-gone)").forEach(n => { const m = now.get(n.dataset.id); if (!m){ n.classList.add("is-gone"); n.disabled = true; setTimeout(() => n.remove(), CALM.matches ? 0 : 320); } else if (n.classList.contains("is-no") !== !!m.no) n.replaceWith(card(m)); }); };      /* somebody was taken: only that card goes. The list stays where the thumb left it */
    function peek(m){ const b = btn("", "btn btn--wide btn--loud is-go", () => { if (myTurn()) take(m); else if (mine(d).length) mark(m); }), s = btn("", "btn btn--wide btn--ghost lv__star", () => mark(m)); open_ = {m, b, s}; dress(); manPop(d, m, b, s); setTimeout(() => b.focus({preventScroll:true}), 30); }
    function dress(){ if (!open_) return; const {m, b, s} = open_, k = d.picks.findIndex(p => p.p === m.id), my = myTurn(), st = stars.includes(m.id) ? "Take the star off" : "Star him"; b.disabled = k >= 0 || (my && !!m.no) || !mine(d).length; b.textContent = k >= 0 ? d.names[by(d, k)] + " has him" : my ? m.no || "Draft him" : mine(d).length ? st : "You are watching"; s.textContent = st; s.hidden = !my || k >= 0; }
    function mark(m){ const i = stars.indexOf(m.id); if (i >= 0) stars.splice(i, 1); else stars.push(m.id); keep(d); AR.snd("pop"); const n = [...list.children].find(x => x.dataset.id === m.id); if (n) n.replaceWith(card(m)); nMen.textContent = starsLeft(); dress(); if (i < 0) AR.toast("Starred. When you are up, your stars come first."); AR.shut(); }
    const starsLeft = () => { const n = stars.filter(id => !d.picks.some(p => p.p === id)).length; return n ? " ★" + n : ""; }, best = () => { const l = open(d).filter(m => !m.no); return (myTurn() && l.find(star)) || l[0]; };
    function take(m, late, bot){
      const k = d.picks.length; if (!on() || k >= total(d) || L.seen !== k) return; const g = d.games[m.gid]; if (!g || Date.parse(g.s) <= AR.now()){ AR.toast("His game just started. Take somebody else.", true); AR.shut(); trim(); return; } if (AR.open()) AR.shut(); d.picks.push({p:m.id, l:late ? 1 : 0, me:bot ? 0 : 1}); d.z = Math.round(tick()) + HOLD; push(d); if (!bot && isMine(d, by(d, k))) go("board"); up();
    }
    function back(){ const k = d.picks.length - 1, p = d.picks[k]; if (!p || !p.me || L.seen !== k + 1) return; d.picks.pop(); d.u = (d.u || 0) + 1; d.z = Math.round(tick()); L.seen = k; told = ""; push(d); AR.toast((d.men[p.p] || {}).l + " is back on the board. Pick again."); up(); }

    /* what everybody sees */
    const cells = () => bd.querySelectorAll(".bc"), cellOf = k => { const n = d.names.length, r = Math.floor(k / n), i = r % 2 ? n - 1 - k % n : k % n; return cells()[r * n + i]; };
    const paint = fresh => {
      const k = L.seen, D = slice(k), over = k >= total(d), w = over ? -1 : by(d, k), my = !over && isMine(d, w), j = after_(), last = k ? d.picks[k - 1] : null; ct.textContent = over ? "Teams are in" : (wide.matches ? "Round " + (Math.floor(k / d.names.length) + 1) + ", pick " : "Pick ") + (k + 1) + " of " + total(d); root_.classList.toggle("is-me", my); root_.classList.remove("is-hot");
      if (!over && face_.dataset.w !== w + "." + my){ face_.dataset.w = w + "." + my; face_.replaceChildren(face(d, w, my ? "smug" : undefined)); nm.replaceChildren(el("small", null, my ? (mine(d).length > 1 ? "On the clock, on your phone" : "You are on the clock") : "On the clock"), AR.big("", d.names[w])); }
      bd.replaceChildren(grid(D)); if (fresh && k){ const c = cellOf(k - 1); if (c) c.classList.add("is-new"); } mine(d).forEach(i => { const x = bd.querySelectorAll(".bd__h")[i]; if (x) x.classList.add("is-my"); });
      const seat = j >= 0 ? by(d, j) : mine(d)[0]; spots.replaceChildren(...(seat === undefined ? [] : seats(D, seat).map((x, i) => { const m = x.p && d.men[x.p.p], n = h("span", "sp" + (m ? " is-in" : "")); if (m) dye(n, m, d.g).append(jersey(m, d.g)); else n.append(el("b", null, x.s === "P" ? String(i + 1) : x.s === "FLEX" ? "FLX" : x.s)); return n; }))); next.textContent = !mine(d).length ? "You are watching" : j < 0 ? "Your team is full" : j - k <= 0 ? "Your pick" : j - k === 1 ? "You are next" : "You pick in " + (j - k); nMen.textContent = starsLeft();
      if (k){ const D2 = slice(k - 1), m = d.men[last.p], q = quip(D2, m, open(D2), last.l, k - 1); quote.replaceChildren(h("span", "guy is-bot", AR.botFace(q.b.k)), h("p", null, el("b", null, q.b.name), q.t)); quote.hidden = false; } else quote.hidden = true;
      undo_.disabled = !(last && last.me && !last.l && k === d.picks.length); trim(); dress(); feet();
    };
    const feet = () => { const k = L.seen, w = turn_(), who_ = w >= 0 ? d.names[w] : "", key = w < 0 ? "" : !mine(d).length ? "w" : L.late && !isMine(d, w) && !d.bots[w] ? "p" + k : ""; if (foot.dataset.k === key) return; foot.dataset.k = key; foot.replaceChildren(...(key === "w" ? [btn("Take a seat", "btn btn--ghost btn--wide", () => { d.watch = false; L.view = ""; show(); })] : key ? [h("p", "lv__late", (seatOf(d, who_) || {}).c ? who_ + " is away. The time is up." : "Nobody tapped " + who_ + " yet."), btn("Pick for " + who_, "btn btn--wide btn--loud is-go", () => { const m = best(); if (m) take(m, true); })] : [])); foot.hidden = !key; };

    /* a pick lands: the card flies in, stands there, and slams into its place on the board */
    async function slam(k){
      const p = d.picks[k], m = d.men[p.p], w = by(d, k), to = cellOf(k); tell(d.names[w] + " takes " + (m.f + " " + m.l).trim()); AR.snd("fly");
      if (!seesBoard()){ ticker.replaceChildren(dye(h("span", "lv__tj", jersey(m, d.g)), m, d.g), h("span", null, el("b", null, d.names[w]), " took ", el("b", null, (m.f + " " + m.l).trim()))); ticker.hidden = false; ticker.classList.remove("is-in"); void ticker.offsetWidth; ticker.classList.add("is-in"); clearTimeout(tint_); tint_ = setTimeout(() => { ticker.hidden = true; }, 3600); bBoard.classList.remove("is-hit"); void bBoard.offsetWidth; bBoard.classList.add("is-hit"); await nap(500); return; }
      if (document.hidden || CALM.matches || !to || !to.animate) return; const c = dye(h("div", "sl", h("div", "sl__c", h("p", "sl__w", face(d, w, "happy"), h("span", "sl__wn", AR.big("", d.names[w] + " takes"))), h("span", "sl__j", jersey(m, d.g)), h("div", "sl__n", el("small", null, m.f), AR.big("", m.l)), h("span", "sl__f", m.pos + ", " + ((ART.team(m.t || "", d.g) || {}).nick || m.t)))), m, d.g); c.setAttribute("aria-hidden", "true"); stage_.append(c); const n = c.firstChild; n.dataset.t = m.t;
      n.animate([{transform:"translateY(70vh) scale(.5) rotate(-22deg)", opacity:0}, {transform:"translateY(-14px) scale(1.06) rotate(2deg)", opacity:1, offset:.72}, {transform:"none", opacity:1}], {duration:460, easing:"cubic-bezier(.25,1,.4,1)", fill:"both"}); c.animate([{backgroundColor:"rgba(4,7,36,0)"}, {backgroundColor:"rgba(4,7,36,.72)"}], {duration:260, fill:"both"}); await nap(p.me || L.d.picks.length - k > 1 ? 1050 : 1500); if (!on()) return;
      const a = n.getBoundingClientRect(), z = to.getBoundingClientRect(), dx = z.left + z.width / 2 - a.left - a.width / 2, dy = z.top + z.height / 2 - a.top - a.height / 2; n.animate([{transform:"none"}, {transform:"scale(1.08) rotate(-3deg)", offset:.3}, {transform:`translate(${dx}px,${dy}px) scale(${(z.width / a.width).toFixed(3)})`}], {duration:330, easing:"cubic-bezier(.6,0,.9,.5)", fill:"both"}); c.animate([{backgroundColor:"rgba(4,7,36,.72)"}, {backgroundColor:"rgba(4,7,36,0)"}], {duration:330, fill:"both"}); await nap(310); c.remove(); if (!on()) return; AR.snd("boom", {vol:.8}); AR.buzz(p.me ? 25 : 12); bd.classList.remove("is-thud"); void bd.offsetWidth; bd.classList.add("is-thud");
    }
    async function up(){      /* takes in what is new. One pick after the other, however many came at once */
      if (!on()) return; const c = seenAt, moved = c.k !== d.picks.length || c.u !== d.u; if (moved){ L.cold = false; L.at = tick(); seenAt = {k:d.picks.length, u:d.u}; L.late = false; }
      if (L.seen > d.picks.length){ L.seen = d.picks.length; told = ""; paint(); } if (playing) return; playing = true;
      try { while (on() && L.seen < d.picks.length){ if (d.picks.length - L.seen > 3){ L.seen = d.picks.length - 1; paint(); } await slam(L.seen); if (!on()) return; L.seen = Math.min(L.seen + 1, d.picks.length); paint(true); } } finally { playing = false; } if (on()){ paint(); turnNow(); }
    }
    const end = early => { clearInterval(heart); L.view = "after"; finish(d, early); };
    function turnNow(){
      const k = d.picks.length; if (k >= total(d)){ setTimeout(() => { if (on() && d.picks.length >= total(d)) end(); }, CALM.matches ? 300 : 900); return; } if (Object.keys(d.men).length && !open(d).some(m => !m.no)) return end(true); const key = k + "." + (d.u || 0); if (told === key) return; const w = by(d, k), first = !told; told = key; hot = 0; if (!isMine(d, w)){ tell(d.names[w] + " is on the clock"); return; } hot = performance.now(); ring(w, first);
    }
    function ring(w){      /* my turn: the whole phone lights up. Not over somebody who is reading or typing, that one gets the noise and one line */
      AR.snd("whistle"); AR.buzz([70, 50, 70, 50, 140]); tell(d.names[w] + ", you are on the clock"); document.title = "You are on the clock | Exile"; if (AR.open() || document.activeElement === inp){ AR.toast(d.names[w] + ", you are on the clock."); return; }
      const f = btn("", "lv__ring", () => bye()); f.append(h("span", "tu__k", "Round " + (Math.floor(d.picks.length / d.names.length) + 1) + ", pick " + (d.picks.length + 1) + " of " + total(d)), h("span", "tu__g", face(d, w, "smug")), h("span", "tu__n", AR.big("", d.names[w])), el("span", "tu__s", "You are on the clock")); const bye = () => { if (!f.isConnected) return; f.classList.add("is-off"); setTimeout(() => f.remove(), CALM.matches ? 0 : 200); }; root_.append(f); go("men"); scroll.scrollTop = 0; fillList(); setTimeout(bye, CALM.matches ? 1100 : 1700);
    }
    let saidS = -1; const heart = setInterval(() => {      /* the clock, the bots, and whoever fell asleep */
      if (!on()){ clearInterval(heart); if (io) io.disconnect(); return; } if (document.hidden){ hot = hot && performance.now(); return; } const w = turn_(); if (w < 0) return; const t = tick(), here = t - L.at, gone = L.cold ? Math.max(t - d.z, here - HOLD) : Math.min(Math.max(t - d.z, here - HOLD), here + 8), bot = d.bots[w], my = isMine(d, w), s = seatOf(d, d.names[w]) || {};
      if (bot){ ck.hidden = fuse.hidden = true; const i = mine(d)[0]; if (gone > (d.host ? -.7 : i === undefined ? 40 : 7 + 2.5 * i)){ const m = botMan(d, w); if (m) take(m, false, true); } return; }
      const span = s.c ? (d.clock ? SECS : 60) : SHORT, left = Math.max(0, span - Math.max(0, gone)), n = Math.ceil(left), show_ = d.clock || !s.c; ck.hidden = fuse.hidden = !show_; if (n !== saidS || !secs.textContent){ saidS = n; secs.textContent = String(n); fuse.firstChild.style.transform = "scaleX(" + (left / span).toFixed(3) + ")"; root_.classList.toggle("is-hot", show_ && n <= 5); if (my && d.clock && n <= 5 && n) AR.snd("tick", {pitch:1.3}); }
      if (left > 0){ if (L.late){ L.late = false; feet(); } return; } if (my){ if (d.clock && hot && performance.now() - hot > 9000){ const m = best(); if (m){ AR.snd("horn"); take(m, true); } } return; } if (!L.late && gone > span + 1.5){ L.late = true; feet(); }
    }, 250);
    go(myTurn() && !L.seen ? "men" : "board"); fillList(); L.up = up; paint(); up(); awake();
  }

  /* ---------- open the door ---------- */
  /* somebody came in through a live link */
  async function through(r){
    const wall = k => { const [t, p] = ROOM.why(k); stop(); leave(); S.cur = null; stopPoll(); root.replaceChildren(h("section", "ld", STK.empty("oops"), el("h1", "ld__h", t), el("p", "sub", p), k === "net" ? btn("Try again", "btn is-go", door) : null, btn(k === "net" ? "To the start" : "Start a draft", "btn" + (k === "net" ? " btn--ghost" : " is-go"), () => start()))); };
    if (r.cut) return wall("cut"); if (L && L.Y.room && L.Y.room.code === r.code) return; stop(); leave(); S.cur = null; stopPoll(); root.replaceChildren(h("section", "ld", STK.megaphone(), el("p", "sub", "Getting the draft."))); const wait = root.firstChild, got = await ROOM.open(r, "draft"), x = got.text ? unwire(got.text) : null; if (!wait.isConnected) return;
    if (!x){ const had = got.no === "net" && all().find(d => d.live && (ROOM.has("draft", d.id) || {}).code === r.code); if (had){ sit(had, r); return show(); } return wall(got.no || "cut"); }
    try {
      let d = all().find(q => q.id === x.id); const over = x.o && x.picks.length >= x.o.l.length * x.slots.length; if (!d && over){ const o = {g:x.g, key:x.key, slots:x.slots, names:x.o.l, bots:x.o.l.map(n => x.seats.find(s => s.n === n).b), picks:x.picks.map(p => ({p:p.p}))}; d = await fromLink(o); }      /* the same draft from an old link is the same draft */
      if (!d) d = {v:1, id:x.id, g:x.g, key:x.key, label:x.label, at:AR.now(), on:true, from:true, clock:x.clock, names:[], bots:[], slots:[], picks:[], men:{}, games:{}, now:{}, box:{}, fin:{}, seats:[], o:null, u:0, z:0, cv:0};
      enroll(d); if (d.id !== x.id){ drop(d.id); d.id = x.id; } d.live = true; blend(d, got.text); if (!Object.keys(d.men).length || d.lost || (d.on && over)) await stock(d); if (!wait.isConnected) return; if (d.on && over) shut_(d); keep(d); sit(d, r, got); show();
    } catch (e) { stop(); start(e.message); }
  }
  async function door(){
    const r = window.ROOM && ROOM.at(); if (r) return through(r); const x = unpack(location.hash); if (x === false) return start("This draft link is broken. Ask for a new one.");
    if (x){ if (S.cur && S.cur.code === pack(x)) return; root.replaceChildren(h("section", "ld", STK.megaphone(), el("p", "sub", "Getting the teams."))); try { const d = await fromLink(x); leave(); after(d); } catch (e) { start(e.message); } return; }
    const on = all().find(d => d.on); if (on && AR.now() - on.touch < 2 * 3600e3 && (on.picks.length || on.live)){ start(); return resume(on); } start();
  }
  addEventListener("hashchange", () => { if (location.hash) door(); });
  if (/[?&]kit\b/.test(location.search)) window.DRAFT = {plan, open, pack, unpack, POINTS, USUAL, tally, all, picture, by, S, wire, unwire, blend, get L(){ return L; }};
  document.body.append($("dr-say"));      /* outside of main: that one is switched off while the show is on */
  door();
})();
