/* Career path: three players a day in each league, the same three for everybody. You see the shirts he has worn, first team first, standing along a
   road with a question mark at the end. The first shirt is free. Every next one rolls in like a train and costs points, and so do four choices.
   Who it is comes from the day's pool and a pair of dice, so today's three are not kept anywhere. A man has his turn every fourth week, so nobody
   sees him twice in two weeks, and only men whose road nobody else in the pool has walked. The pool knows his teams but not when he came back to one,
   so the page asks for his full story too, and uses it when both tell of the same teams. */
(function(){
  "use strict";
  const {h, btn, ico} = AR, el = EX.el, $ = EX.$, NS = "http://www.w3.org/2000/svg";
  const TOP = [34, 33, 33], LEVEL = ["Easy", "Medium", "Hard"], FOUR = 8, LEAST = 5, LG = {nfl:"NFL", nba:"NBA"};
  const POS = {QB:"quarterback", RB:"running back", FB:"fullback", WR:"wide receiver", TE:"tight end", K:"kicker", PK:"kicker", P:"punter", LB:"linebacker", DE:"defensive end", DT:"defensive tackle", CB:"cornerback", S:"safety", OT:"tackle", G:"guard", F:"forward", C:"center"};

  /* ---------- today's three ---------- */
  const SUF = /\s+(Jr\.?|Sr\.?|I{2,3}|IV|V)$/, bare = n => String(n || "").replace(SUF, ""), flat = n => String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[.'’]/g, "").replace(/-/g, " ").trim();
  const hash = s => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return (a ^ (a >>> 13)) >>> 0; }, dayNo = d => Math.round(Date.parse(d + "T12:00:00Z") / 864e5);
  const BACK = {"LeBron James":1, "Damian Lillard":1, "Jakob Poeltl":1, "Clint Capela":1, "Tim Hardaway Jr.":1};      /* started and ended somewhere twice, and the pool keeps every team once */
  const roadOf = (r, g) => { const a = (r.clubs || []).slice().reverse(), d = r.draft && r.draft.t, at = d ? a.indexOf(d) : -1; if (at > 0 && (g === "nfl" || BACK[r.name])) a.unshift(d); return a; };
  const cost = n => n < 3 ? 12 : Math.max(2, Math.min(10, Math.round(21 / (n - 1))));
  const NEW = "2026-12-28", SKILL = /^(QB|RB|WR|TE)$/;      /* from this day on: longer roads, better known men, nobody twice in two weeks. The days before stay as they were */
  const pickNew = (men, sorted, g, day, dice, no, skip) => {
    const starts = {}, got = []; sorted.forEach(r => { const f = roadOf(r, g)[0]; if (f && !starts[f]) starts[f] = r; });      /* the first name everybody shouts at that shirt */
    const like = (r, k) => Math.min(90, r.fame) * (k ? .8 : .32) + Math.min(6, r.clubs.length) * (k ? 5 : 4) + (g === "nba" || SKILL.test(r.pos) ? 12 : /K$/.test(r.pos) ? -12 : 0) - (starts[roadOf(r, g)[0]] === r ? 12 : 0);
    const level = (r, i) => i > 150 ? 9 : r.clubs.length > 3 && (i > 45 || r.clubs.length > 4) ? 2 : i < 58 ? 0 : i < 112 ? 1 : 9, kind = [[], [], [], [], [], [], [], [], [], []]; men.forEach((r, i) => { if (!skip.has(r.id)) kind[level(r, i)].push(r); });      /* everybody has one level, so nobody comes back as a harder one */
    [0, 1, 2].forEach(k => {
      const from = kind[k].length > 3 ? kind[k] : men.filter(r => !got.includes(r)); let up = [];
      for (const d of [0, 14, 7, 21, 4, 18, 11, 25]) if (!up.length) up = from.filter(r => (hash("road " + r.id) + no) % 29 === d);      /* his own day, or the one who is farthest from it */
      const best = up.map(r => ({r, s:like(r, k) + dice() * 14})).sort((x, y) => y.s - x.s)[0]; got.push(best ? best.r : from[Math.floor(dice() * from.length)]);
    }); return got;
  };
  const made = (r, k, g, day, men) => { const d2 = AR.rng("path four " + g + day + r.id), first = roadOf(r, g)[0], near = men.filter(x => x !== r && x.last !== r.last).map(x => ({x, s:(roadOf(x, g)[0] === first ? 5 : x.clubs.includes(first) ? 3 : 0) + (x.pos === r.pos ? 2.5 : 0) - Math.abs(x.fame - r.fame) * .05 + d2() * 2})).sort((a, b) => b.s - a.s).slice(0, 3).map(o => o.x);
    return {id:r.id, f:r.first, l:r.last, t:r.t, n:r.num, pos:r.pos, road:roadOf(r, g), years:null, about:about(r, g), four:AR.shuffle([r].concat(near), d2).map(x => ({id:x.id, f:x.first, l:x.last})), k, shown:1, used4:false, wrong:[], over:null, pts:0}; };
  const choose = (rows, g, day) => {
    const dice = AR.rng("path " + g + " " + day), no = dayNo(day), many = {}, sorted = rows.slice().sort((a, b) => b.fame - a.fame || (a.id < b.id ? -1 : 1)), key = r => (r.clubs || []).join(); sorted.forEach(r => many[key(r)] = (many[key(r)] || 0) + 1);
    const men = sorted.filter(r => (r.clubs || []).length > 1 && many[key(r)] === 1), got = [];
    if (day >= NEW) got.push(...pickNew(men, sorted, g, day, dice, no, new Set(day < "2027-01-11" ? ["2026-12-26", "2026-12-27"].flatMap(d => choose(rows, g, d).map(m => m.id)) : [])));
    else [[men.slice(0, 40), 2], [men.slice(36, 90), 2], [men.slice(56, 134), 3]].forEach(([list, least]) => {
      const can = list.filter(r => r.clubs.length >= least && !got.includes(r)); let up = []; for (let k = 0; k < 10 && !up.length; k++) up = can.filter(r => (hash(r.id) + no + k * 5) % 10 === (k > 1 ? k : 0)); got.push(up[Math.floor(dice() * up.length)] || can[Math.floor(dice() * can.length)]);
    });
    return got.filter(Boolean).map((r, k) => made(r, k, g, day, men));
  };
  /* overtime, for whoever wants one more: careers off the same shelf, easy ones first, but nobody of last week, of today or of the week to come */
  const spare = (rows, g, day, used, n) => {
    const at = Date.parse(day + "T12:00:00Z"), skip = new Set(used); for (let k = -7; k < 8; k++) choose(rows, g, new Date(at + k * 864e5).toISOString().slice(0, 10)).forEach(m => skip.add(m.id));
    const many = {}, sorted = rows.slice().sort((a, b) => b.fame - a.fame || (a.id < b.id ? -1 : 1)), key = r => (r.clubs || []).join(); sorted.forEach(r => many[key(r)] = (many[key(r)] || 0) + 1);
    const men = sorted.filter(r => (r.clubs || []).length > 1 && many[key(r)] === 1), dice = AR.rng("path overtime " + g + day + " " + used.length), [a, z] = n < 2 ? [0, 60] : n < 5 ? [30, 110] : [50, 150]; let can = men.slice(a, z).filter(r => !skip.has(r.id)); if (!can.length) can = men.slice(0, 150).filter(r => !used.slice(-20).includes(r.id));
    const r = can[Math.floor(dice() * can.length)]; return r ? made(r, 0, g, day + " overtime", men) : null;
  };
  /* one line about him: his team, his school, his draft, his prizes */
  const about = (r, g) => {
    const t = ART.team(r.t, g), d = r.draft, nth = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"), w = (r.won || []).filter(x => !/Rookie (First|Second) Team|Cup All|Teammate|Finals MVP$|Defensive (First|Second)|(Second|Third) Team/.test(x) || x === "Finals MVP").slice(0, 3);
    return [t.nick + " " + (POS[r.pos] || "player") + (r.college ? " out of " + r.college : "") + ".", !d ? "Nobody drafted him." : d.pick === 1 ? "The first pick of " + d.year + "." : "Drafted " + nth(d.pick) + " in " + d.year + ".", w.length ? "Won " + AR.names(w) + "." : ""].filter(Boolean).join(" ");
  };
  /* his full story, with years. Only believed when it names the same teams as the pool */
  const story = async (m, g) => {
    try { const d = await Promise.race([AR.api("player", {league:g, id:m.id}), new Promise((_, no) => setTimeout(() => no(new Error("late")), 2600))]), c = (d.clubs || []).slice().reverse(), out = []; c.forEach(x => { const last = out[out.length - 1]; if (last && last.t === x.t) last.to = x.to; else out.push({t:x.t, from:x.from, to:x.to}); });
      const a = new Set(out.map(x => x.t)), b = new Set(m.road); if (d.p && d.p.id === m.id && a.size === b.size && [...a].every(t => b.has(t)) && out[out.length - 1].t === m.t && out.length < 16){ m.road = out.map(x => x.t); m.years = out.map(x => [x.from, x.to]); } } catch (_) {}
    return m;
  };
  AR.path = {choose, roadOf, cost, spare, story};
  if (window.PATH_TEST || !$("pa-stage")) return;      /* without its page (/studio, a test) this file only knows the rules */

  /* ---------- the page ---------- */
  const stage = $("pa-stage"), ask = $("pa-ask"), play = $("pa-play"), end = $("pa-end"), main = $("main");
  /* what stands in the box, as a class too: Safari does not always look again at :has() */
  { const fill = ask.replaceChildren, has = c => [...ask.children].some(x => x.classList.contains(c)); ask.replaceChildren = (...a) => { fill.apply(ask, a); ask.classList.toggle("has-who", has("pa__who")); ask.classList.toggle("has-run", has("pa__run")); }; }
  let G = AR.league(), S = null, rows = [], of = "", busy = false, turn = 0, today = null, OT = null, ahead = null;      /* OT: overtime is on, and the day's three wait in "today" */
  const DARE = (d => d && d.score <= 100 ? d : null)(AR.dare()), DG = G, dared = () => G === DG ? DARE : null;      /* a dare is about the league it was made in */
  const keep = () => S.free || AR.store.set("path_" + G, S), wait = ms => new Promise(ok => setTimeout(ok, AR.CALM.matches ? Math.min(ms, 40) : ms)), man = () => S.men[S.at], worth = m => Math.max(LEAST, TOP[m.k] - (m.shown - 1) * cost(m.road.length) - (m.used4 ? FOUR : 0)), total = () => S.men.reduce((s, m) => s + m.pts, 0);
  const node = (tag, at) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); return n; };
  /* the shape of a shirt nobody has seen yet */
  const ghost = () => { const s = node("svg", {viewBox:"0 0 200 178", class:"art ghost", "aria-hidden":"true"}); s.append(node("use", {href:G === "nba" ? "#a-tank" : "#a-pads"})); return s; };

  /* the road: stops from left to right, then back from right to left, and so on, like a snake. The last stop is him */
  const SHORT = innerWidth < 1000 && innerHeight < 780;      /* a phone with its browser bars: smaller jerseys, so the search box is in the first screen */
  /* the road is the stage of the whole screen: it gets all the room over the search box, and the shirts grow into it */
  const room = over => { const lap = innerWidth >= 1000, H = innerHeight - Math.max(110, stage.getBoundingClientRect().top + scrollY) - (SHORT ? 66 : 82) - (over ? 250 : S && man().used4 ? (SHORT ? 218 : 246) : SHORT ? 194 : 202); return lap ? Math.min(430, H - 50) : Math.min(240, H - (document.querySelector(".tab").offsetHeight || 74)); };
  const big = (n, W, H, lab) => { let b = null; for (let per = 2; per <= Math.min(W > 560 ? 6 : 5, n); per++){ const R = Math.ceil(n / per), size = Math.min(W > 560 ? 200 : 164, W / per * (per > 3 ? .94 : .9), (H - 34 - (R - 1) * lab) / (R * .89)), good = size * (.55 + .45 * Math.min(1, (R * size * .89 + (R - 1) * lab + 34) / H)); if (!b || good > b.good) b = {per, R, size, good}; } return b; };
  const plan = (n, W, tall, over) => {
    if (W > 760 && W / n >= 128){ const size = Math.min(214, W / n * .84), y = size * .445 + 10, at = Array.from({length:n}, (_, i) => ({x:W * (i + .5) / n, y})); return {at, d:bend(at, n, W / n), size, H:size * .89 + 46 + (tall ? 18 : 0), W}; }
    if (W <= 560 && n === 3){ const size = Math.min(132, (W - 34) / 2.62), q = size * .62, g = (W - 2 * size - q) / 2, low = size * .89 + 24 + (tall ? 16 : 0), H = Math.max(low + 8, room(over)), y = (H - low) / 2 + size * .445, at = [size / 2, size * 1.5 + g, W - q / 2].map(x => ({x, y})); return {at, d:bend(at, 3, W / 3), size, H, W}; }
    const old = small(n, W, tall), H = room(over), lab = (SHORT ? 35 : 38) + (tall ? 16 : 0), b = H > 0 && big(n, W, H, lab); if (!b || b.size < old.size * .8 || H < old.H - 2) return old;
    const body = b.size * .89, gap = b.R > 1 ? Math.min((H - 34 - body) / (b.R - 1), (body + lab) * 1.7) : 0, tot = (b.R - 1) * gap + body + 34, down = Math.max(0, H - tot) / 2, sx = W / b.per, at = []; for (let i = 0; i < n; i++){ const r = Math.floor(i / b.per), c = i === n - 1 && b.R > 1 && i % b.per === 0 ? b.per - 1 : i % b.per; at.push({x:(r % 2 ? b.per - 1 - c + .5 : c + .5) * sx, y:down + r * gap + body / 2 + 6}); }
    return {at, d:bend(at, b.per, sx), size:b.size, H:Math.max(H, tot), W};
  };
  const bend = (at, per, sx) => { let d = "M" + at[0].x + " " + at[0].y; for (let i = 1; i < at.length; i++){ const a = at[i - 1], b = at[i]; if (Math.abs(a.y - b.y) < 1) d += "L" + b.x + " " + b.y; else { const s = (Math.floor((i - 1) / per) % 2 ? -1 : 1) * Math.max(30, (sx / 2 - 14) / .75); d += "C" + (a.x + s) + " " + a.y + " " + (b.x + s) + " " + b.y + " " + b.x + " " + b.y; } } return d; };
  const small = (n, W, tall) => {
    const lap = W > 560, per = lap ? (n <= 6 ? n : Math.min(6, Math.ceil(n / Math.ceil(n / 6)))) : n <= 3 ? n : [2, 3, 3, 4, 4, 5, 5, 4, 4][n - 4] || 5, R = Math.ceil(n / per), sx = W / per, size = Math.min(lap ? (SHORT ? 120 : 176) : R > 2 ? (SHORT ? 80 : 100) : SHORT ? 90 : 112, sx * (G === "nba" ? .96 : lap ? .8 : per > 3 ? .94 : .86)), rh = size * .89 + (lap ? 54 : SHORT ? 35 : 38) + (tall ? 16 : 0), at = [];
    for (let i = 0; i < n; i++){ const r = Math.floor(i / per), c = i % per; at.push({x:(r % 2 ? per - 1 - c + .5 : c + .5) * sx, y:r * rh + size * .445 + 6}); }
    return {at, d:bend(at, per, sx), size, H:(R - 1) * rh + size * .89 + 6 + (lap ? 34 : 28) + (tall && n % per !== 1 ? 14 : 0), W};
  };
  let P = null, line = null;
  const lengthAt = i => { if (!line || i <= 0) return 0; const L = line.getTotalLength(), z = P.at[i]; let lo = 0, best = 0, far = 1e9; for (let k = 0; k <= 160; k++){ const p = line.getPointAtLength(L * k / 160), q = Math.hypot(p.x - z.x, p.y - z.y); if (q < far - .5){ far = q; best = L * k / 160; } } void lo; return best; };
  const stop = (m, i, W) => {
    const z = P.at[i], n = m.road.length, on = i < m.shown || m.over, last = i === n - 1, box = i === n ? h("div", "st st--who" + (m.over ? " is-" + m.over : ""), h("span", "st__q", m.over === "right" ? ico("check") : m.over ? ico("x") : "?")) : null; let b = box;
    if (!b && on){ const t = m.road[i], c = ART.team(t, G), y = m.over && m.years && m.years[i], yr = n => G === "nba" ? n + "/" + String((n + 1) % 100).padStart(2, "0") : String(n), when = y && (y[1] === null ? "since " + yr(y[0]) : y[0] === y[1] ? yr(y[0]) : G === "nba" ? "from " + yr(y[0]) : yr(y[0]) + " to " + yr(y[1])); b = h("div", "st" + (m.over ? " is-lit" : i === m.shown - 1 ? " is-hot" : ""), h("span", "st__j", m.over && last ? ART.jersey(t, m.n, G, bare(m.l)) : ART.jersey(t, "", G)), h("span", "st__t", c.nick, y ? el("small", null, when) : null)); AR.dye(b, t, G); b.setAttribute("role", "img"); b.setAttribute("aria-label", "Team " + (i + 1) + ": " + c.city + " " + c.nick + (y ? ", " + when : "")); }
    else if (!b && i === m.shown && !m.used4){ b = btn("", "st st--next", more); b.append(h("span", "st__j", ghost(), ico("plus")), el("span", "sr", "Show the next team")); b.title = "Next team"; }
    else if (!b) b = h("div", "st st--dark", h("span", "st__j", ghost(), ico("lock")));
    b.dataset.i = i; b.style.left = z.x + "px"; b.style.top = z.y + "px"; b.style.setProperty("--sz", P.size + "px"); return b;
  };
  const road = m => {
    const n = m.road.length + 1, W = Math.max(240, stage.clientWidth - 2 * parseFloat(getComputedStyle(stage).paddingLeft || 0)), R = h("div", "road"); P = plan(n, W, m.over && m.years, m.over); R.style.height = P.H + "px"; R.setAttribute("role", "group"); R.setAttribute("aria-label", "His teams so far, first one first");
    const s = node("svg", {viewBox:"0 0 " + W + " " + P.H, width:W, height:P.H, class:"road__s", "aria-hidden":"true"}); line = node("path", {d:P.d}); ["road__edge", "road__bed", "road__lit", "road__dash"].forEach(c => s.append(node("path", {d:P.d, class:c}))); R.append(s); line = s.lastChild;
    m.road.concat("?").forEach((_, i) => R.append(stop(m, i, W))); lit(m, s); return R;
  };
  const lit = (m, s) => { const at = m.over ? m.road.length : m.shown - 1, p = (s || stage).querySelector(".road__lit"), set = () => { const L = line.getTotalLength(); p.style.strokeDasharray = L + " " + L; p.style.strokeDashoffset = L - lengthAt(at); }; if (s) requestAnimationFrame(set); else set(); };
  const drawn = () => {
    const m = man(); main.dataset.g = G; main.classList.remove("is-over"); play.hidden = false; stage.removeAttribute("aria-busy");
    const steps = S.free ? h("ol", "pa__steps pa__steps--ot", h("li", "is-now", ico("bolt"), "Overtime"), h("li", "", OT.n ? OT.n + " in a row" : "Sudden death")) : h("ol", "pa__steps", ...S.men.map((x, k) => { const n = h("li", (k === S.at ? "is-now" : "") + (x.over ? " is-" + x.over : ""), x.over ? ico(x.over === "right" ? "check" : "x") : null, LEVEL[k]); if (k === S.at) n.setAttribute("aria-current", "step"); return n; }));
    const pts = h("p", "pa__pts", el("b", "n", String(m.over ? m.pts : worth(m))), el("span", null, m.over ? "points" : "points left")); pts.id = "pa-pts";
    stage.replaceChildren(h("div", "pa__h", steps, pts), road(m)); asks();
  };

  /* The road goes on by itself: a thin line runs along the button, and when it is through the next team rolls in, and after the last one the four choices. Whoever types holds it, so does a pop out, or a look somewhere else on the page. Same price as a tap. Without motion it waits to be asked */
  let fuse = null; const snuff = () => { if (fuse) fuse.cancel(); fuse = null; }, burn = (b, ms, fn) => {
    snuff(); if (AR.CALM.matches || !b.animate) return; const f = el("i", "pa__fuse"); f.setAttribute("aria-hidden", "true"); b.classList.add("has-fuse"); b.prepend(f); const a = fuse = f.animate([{transform:"scaleX(0)"}, {transform:"none"}], {duration:ms, fill:"forwards"});
    a.onfinish = () => { if (fuse !== a) return; const r = stage.getBoundingClientRect(); if (document.hidden || AR.open() || busy || r.bottom < 90 || r.top > innerHeight - 90){ a.currentTime = 0; a.play(); return; } fuse = null; fn(); };
  };

  /* ---------- the questions ---------- */
  let hits = [], act = 0;
  const asks = () => {
    snuff();
    main.classList.remove("is-typing"); const m = man(); if (m.over) return told(m); const lastTry = m.shown >= m.road.length;
    if (m.used4){ ask.replaceChildren(h("div", "pa__oneh", h("p", "pa__one", "One of these four. One shot."), quit()), h("div", "pa__four", ...m.four.map(x => { const b = btn("", "pick4", () => guess(x, true)); b.append(el("small", null, x.f), AR.big("", bare(x.l))); return b; }))); return; }
    const i = el("input"), box = h("div", "pa__find", ico("search"), i), list = el("ul", "pa__list"); Object.entries({id:"pa-in", type:"text", autocomplete:"off", autocorrect:"off", autocapitalize:"words", spellcheck:"false", enterkeyhint:"go", placeholder:lastTry ? "Last try. Type it" : "Know him? Type it", role:"combobox", "aria-expanded":"false", "aria-controls":"pa-list", "aria-autocomplete":"list", "aria-label":"Type his name"}).forEach(([k, v]) => i.setAttribute(k, v)); list.id = "pa-list"; list.setAttribute("role", "listbox"); list.setAttribute("aria-label", "Players"); list.hidden = true;
    i.addEventListener("input", () => { act = 0; look(i, list); if (fuse && i.value) fuse.pause(); }); i.addEventListener("focus", () => { if (fuse) fuse.pause(); }); i.addEventListener("blur", () => { if (fuse && !i.value) fuse.play(); }); /* on a phone the keyboard takes the lower half, so the box goes to the top and the names fit under it */
    i.addEventListener("focus", () => { if (innerWidth < 1000 && matchMedia("(pointer:coarse)").matches){ main.classList.add("is-typing"); setTimeout(() => box.scrollIntoView({block:"start", behavior:AR.CALM.matches ? "auto" : "smooth"}), 60); } }); i.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== i) main.classList.remove("is-typing"); }, 350));
    i.addEventListener("keydown", e => { if (e.key === "Escape"){ i.value = ""; look(i, list); return; } if (!hits.length) return; if (e.key === "ArrowDown" || e.key === "ArrowUp"){ e.preventDefault(); act = (act + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length; point(i, list); } else if (e.key === "Enter"){ e.preventDefault(); guess(hits[act]); } });
    const next = AR.btnIco("next", "Next team", "btn", more), four = AR.btnIco("users", "4 choices", "btn btn--ghost", fours); next.append(el("span", "pa__m", "−" + cost(m.road.length))); four.append(el("span", "pa__m", "−" + FOUR)); next.id = "pa-next"; four.id = "pa-four"; const two = h("div", "pa__two" + (lastTry ? " is-last" : ""), lastTry ? null : next, four, lastTry ? AR.btnIco("door", "Give up", "btn btn--ghost pa__quit2", giveUp) : null); next.setAttribute("aria-label", "Next team −" + cost(m.road.length) + " points"); four.setAttribute("aria-label", "4 choices −" + FOUR + " points");
    ask.replaceChildren(...[box, list, two, lastTry && !m.wrong.length ? null : h("div", "pa__low", m.wrong.length ? h("p", "pa__no", "Not ", ...m.wrong.map(w => el("s", null, w))) : el("p", "pa__tip", lastTry || AR.CALM.matches ? "A wrong name rolls in the next team." : "The teams keep coming. Typing stops them."), lastTry ? null : quit())].filter(Boolean)); if (lastTry) burn(four, S.free ? 5200 : 8000, fours); else burn(next, S.free ? Math.max(3600, 6200 - OT.n * 500) : m.shown === 1 && !S.at ? 7000 : 5500, more);
  };
  const giveUp = () => { if (!busy) over(man(), false, true); }, quit = () => btn("Give up", "linkbtn pa__quit", giveUp);
  const look = (i, list) => {
    const q = flat(i.value), w = q.split(/\s+/).filter(Boolean), done = new Set(man().wrong); hits = !q ? [] : rows.map(r => { const n = r._n || (r._n = flat(r.name)), parts = n.split(/\s+/); if (!w.every(x => parts.some(p => p.startsWith(x))) && !n.includes(q)) return null; const last = flat(bare(r.last)); return {r, s:(last.startsWith(q) ? 300 : 0) + (n.startsWith(q) ? 260 : 0) + r.fame}; }).filter(Boolean).filter(x => !done.has(x.r.name)).sort((a, b) => b.s - a.s).slice(0, 5).map(x => ({id:x.r.id, f:x.r.first, l:x.r.last, name:x.r.name, t:x.r.t, n:x.r.num, pos:x.r.pos}));
    list.hidden = !q; i.setAttribute("aria-expanded", String(!!q)); list.replaceChildren(...(hits.length ? hits.map((x, k) => { const o = h("li", null, h("span", "pa__lj", ART.jersey(x.t, x.n, G)), h("span", "pa__ln", el("b", null, x.f + " " + x.l), el("small", null, ART.team(x.t, G).nick + " " + (POS[x.pos] || ""))), ico("next")); o.id = "pa-o" + k; o.setAttribute("role", "option"); o.addEventListener("pointerdown", e => e.preventDefault()); o.addEventListener("click", () => guess(x)); return o; }) : q ? [el("li", "is-none", "Nobody by that name plays today.")] : [])); point(i, list);
  };
  const point = (i, list) => { [...list.children].forEach((o, k) => o.setAttribute("aria-selected", String(hits.length > 0 && k === act))); if (hits.length) i.setAttribute("aria-activedescendant", "pa-o" + act); else i.removeAttribute("aria-activedescendant"); };

  /* ---------- moves ---------- */
  const points = (from, to) => { const b = $("pa-pts") && $("pa-pts").querySelector("b"); if (!b) return; AR.roll(b, from, to); if (from !== to && !AR.CALM.matches) b.animate([{transform:"scale(1.35)", color:"#e0958a"}, {transform:"none"}], {duration:480}); };
  const more = async () => {
    const m = man(); if (busy || m.over || m.used4 || m.shown >= m.road.length) return; busy = true; const was = worth(m); m.shown++; keep(); AR.buzz(12); await train(m, was); busy = false;
  };
  /* the next shirt comes down the road from the last one */
  const train = async (m, was) => {
    const i = m.shown - 1, R = stage.querySelector(".road"), old = R.querySelector('[data-i="' + i + '"]'), up = R.querySelector('[data-i="' + (i + 1) + '"]'), b = stop(m, i); old.replaceWith(b); R.querySelectorAll(".st.is-hot").forEach(x => x.classList.toggle("is-hot", x === b)); if (up && i + 1 < m.road.length) up.replaceWith(stop(m, i + 1)); lit(m); points(was, worth(m)); asks();
    const say = "Team " + (i + 1) + ": " + ART.team(m.road[i], G).city + " " + ART.team(m.road[i], G).nick; live(say); AR.snd("fly");
    if (!AR.CALM.matches && b.animate){ const a = lengthAt(i - 1), z = lengthAt(i), end_ = P.at[i], F = []; for (let k = 0; k <= 12; k++){ const e = 1 - Math.pow(1 - k / 12, 2.2), p = line.getPointAtLength(a + (z - a) * e); F.push({transform:`translate(-50%,-50%) translate(${p.x - end_.x}px,${p.y - end_.y}px) scale(${.7 + .3 * e})`, opacity:k ? 1 : 0}); } b.animate(F, {duration:620, easing:"linear"}); await wait(640); const j = b.querySelector(".st__j"); j.animate([{transform:"scale(1.04)"}, {transform:"none"}], {duration:200}); }
  };
  const live = t => { let n = $("pa-live"); if (!n){ n = el("p", "sr"); n.id = "pa-live"; n.setAttribute("role", "status"); play.append(n); } n.textContent = t; };
  const fours = () => { const m = man(); if (busy || m.over) return; const was = worth(m); m.used4 = true; keep(); AR.buzz(12); points(was, worth(m)); const nx = stage.querySelector(".st--next"); if (nx) stage.querySelector(".road").replaceWith(road(m)); asks(); show(); const f = ask.querySelector(".pick4"); if (f && document.activeElement === document.body) f.focus({preventScroll:true}); if (!AR.CALM.matches) ask.querySelectorAll(".pick4").forEach((b, k) => b.animate([{opacity:0, transform:"translateY(16px) scale(.94)"}, {opacity:1, transform:"none"}], {duration:300, delay:k * 60, easing:"cubic-bezier(.3,1.5,.5,1)", fill:"backwards"})); };
  const guess = async (x, four) => {
    const m = man(); if (busy || m.over) return; if (x.id === m.id) return over(m, true);
    if (four || m.shown >= m.road.length) return over(m, false);
    busy = true; m.wrong.push(x.f + " " + x.l); const was = worth(m); m.shown++; keep(); AR.buzz([40, 40, 40]); const f = ask.querySelector(".pa__find"); if (f && !AR.CALM.matches) f.animate([{transform:"translateX(0)"}, {transform:"translateX(-9px)"}, {transform:"translateX(8px)"}, {transform:"translateX(-5px)"}, {transform:"none"}], {duration:340}); AR.snd("stamp"); await wait(360); const comes = train(m, was); show(); await comes; live("Not " + x.f + " " + x.l + ". Team " + m.shown + ": " + ART.team(m.road[m.shown - 1], G).nick); busy = false; const i = $("pa-in"); if (i && matchMedia("(pointer:fine)").matches) i.focus();
  };
  /* scroll just enough: the road and what is under it both in view, and when that is too much, what is under it */
  const show = () => { if (innerWidth >= 1000) return; const top = play.getBoundingClientRect().top - 76, low = ask.getBoundingClientRect().bottom - (innerHeight - 90), y = Math.max(Math.min(0, top), low); if (Math.abs(y) > 4) scrollBy({top:y, behavior:AR.CALM.matches ? "auto" : "smooth"}); };
  const over = async (m, right, gave) => {
    if (busy) return; busy = true; m.pts = right ? worth(m) : 0; m.over = right ? "right" : "missed"; if (S.men.every(x => x.over)) S.done = true; keep(); if (S.free) tally(m); else if (S.done) send(S, G); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); hits = [];
    drawn(); show(); AR.buzz(right ? [18, 40, 30] : [60]); live((right ? "Right. " : gave ? "You gave up. " : "Wrong. ") + "It is " + m.f + " " + m.l);
    if (!AR.CALM.matches){
      const all = [...stage.querySelectorAll(".st.is-lit")]; all.forEach((b, k) => b.querySelector(".st__j").animate([{transform:"none", filter:"brightness(1)"}, {transform:"translateY(-8px)", filter:"brightness(1.25)"}, {transform:"none", filter:"brightness(1)"}], {duration:420, delay:k * 90}));
      const last = all[all.length - 1]; if (last){ last.querySelector(".st__j").animate([{transform:"none"}, {transform:"translateY(-12px)"}, {transform:"none"}], {duration:560, delay:all.length * 90, easing:"cubic-bezier(.3,.8,.3,1)"}); }
    }
    await wait(500); busy = false; const n = $("pa-go"); if (n) n.focus({preventScroll:true});
  };
  /* who it was */
  const told = m => {
    snuff(); if (S.free) return toldOver(m);
    const last = S.men.every(x => x.over), right = m.over === "right", go = btn(last ? "See your score" : "Next player", "btn btn--loud btn--wide is-go", () => { if (busy) return; if (last){ busy = true; finish(); } else { S.at = S.men.findIndex(x => !x.over); keep(); drawn(); show(); } }); go.id = "pa-go";
    ask.replaceChildren(h("div", "pa__who" + (right ? " is-right" : " is-missed"), h("div", "pa__name", el("small", null, m.f), AR.big("", m.l)), h("span", "pa__got", right ? "+" + m.pts : "Missed")), el("p", "sub pa__about", m.about), go); if (right) AR.snd("win"); burn(go, 5200, () => go.click());
    if (!AR.CALM.matches) ask.firstChild.animate([{opacity:0, transform:"translateY(18px) scale(.95)"}, {opacity:1, transform:"none"}], {duration:380, easing:"cubic-bezier(.3,1.5,.5,1)"});
  };

  /* ---------- overtime: one more career, as long as you do not miss. Same points, nothing of it touches today's three ---------- */
  const shelf = lg => { const all = AR.store.get("path_ot") || {}, o = all[lg] || {}, d = AR.day(); return o.day === d ? o : {day:d, best:o.best || 0, used:[]}; }, shelve = (lg, o) => { const all = AR.store.get("path_ot") || {}; all[lg] = o; AR.store.set("path_ot", all); };
  /* the next one is made while you read about the last one, so nobody waits for it */
  const prep = n => { const lg = G, mine = turn, day = AR.day(); return ahead = {n, lg, day, man:(async () => { if (of !== lg || !rows.length){ const d = await AR.api("pool", {league:lg}); if (mine !== turn) return null; rows = d.rows || []; of = lg; } const m = spare(rows, lg, day, shelf(lg).used, n); return m && story(m, lg); })()}; };
  const overtime = async fresh => {
    if (busy) return; busy = true; const lg = G, mine = turn, n = fresh || !OT ? 0 : OT.n, a = ahead && ahead.n === n && ahead.lg === lg && ahead.day === AR.day() ? ahead : prep(n); let m = null; try { m = await a.man; } catch (_) {} if (mine !== turn) return; busy = false; ahead = null;
    if (!m){ AR.toast("No connection right now. Check it and try again."); return; }
    if (!S.free) today = S; if (fresh || !OT) OT = {n:0, pts:0, best:0}; const o = shelf(lg); o.used.push(m.id); shelve(lg, o); S = {day:today.day, men:[m], at:0, free:true};
    end.hidden = true; end.replaceChildren(); drawn(); AR.snd("whistle"); scrollTo({top:0, behavior:"auto"}); live(OT.n ? "Next career." : "Overtime. One miss and it is over.");
    if (!AR.CALM.matches) stage.animate([{transform:"translateX(60px)", opacity:0}, {transform:"none", opacity:1}], {duration:260, easing:"cubic-bezier(.2,.9,.3,1)"});
  };
  const tally = m => { const o = shelf(G); if (m.over === "right"){ OT.n++; OT.pts += m.pts; } OT.was = o.best; if (OT.pts > o.best){ o.best = OT.pts; shelve(G, o); } };
  const leave = () => { if (busy) return; S = today; OT = null; finish(true); scrollTo({top:0, behavior:"auto"}); };
  const toldOver = m => {
    const right = m.over === "right", go = btn(right ? "Next career" : "Go again", "btn btn--loud btn--wide is-go", () => overtime(!right)), short = OT.was - OT.pts; go.id = "pa-go"; prep(right ? OT.n : 0);
    const who = h("div", "pa__who" + (right ? " is-right" : " is-missed"), h("div", "pa__name", el("small", null, m.f), AR.big("", m.l)), h("span", "pa__got", right ? "+" + m.pts : "Missed"));
    const line = !OT.n ? "Out on the first one. That was quick." : OT.pts > OT.was ? (OT.was ? "New best. The old one was " + OT.was + "." : "Your first overtime is in the books.") : !short ? "Same as your best. One more." : short <= 20 ? "So close. " + short + " short of your best." : "Your best is " + OT.was + ".";
    const run = h("div", "pa__run" + (right ? "" : " is-over"), h("span", "pa__rg", right ? STK.flame(OT.n) : STK.guy(OT.pts > OT.was ? "smug" : OT.n ? "panic" : "dead", "ot" + OT.n)), h("p", "pa__rt", h("span", null, el("b", "n", String(OT.pts)), right ? " points in overtime" : " points, " + OT.n + " in a row"), right ? el("small", null, OT.was && OT.pts > OT.was ? "That is a new best." : OT.was ? "Your best is " + OT.was + "." : "Miss one and it is over.") : el("small", null, line)));
    const share = right ? null : AR.shareBtn("Dare a friend", "btn btn--loud btn--wide", {text:"Career path overtime, " + LG[G] + ". " + (OT.n ? AR.plural(OT.n, "career") + " in a row, " + AR.plural(OT.pts, "point") + "." : "Out on the first one.") + " One miss and it is over. Your turn.", url:location.origin + "/path?league=" + G, poster:{over:"Career path, overtime", sticker:AR.sticker("path"), stickerH:230, title:OT.n ? OT.n + " in a row" : "Exiled", sub:"One miss and it is over. Your turn.", tone:OT.n ? "blue" : "red"}});
    ask.replaceChildren(who, el("p", "sub pa__about", m.about), run, h("div", "pa__pair" + (right ? " is-one" : ""), go, share), btn("Back to today's score", "linkbtn pa__back", leave));
    if (!AR.CALM.matches) ask.firstChild.animate([{opacity:0, transform:"translateY(18px) scale(.95)"}, {opacity:1, transform:"none"}], {duration:380, easing:"cubic-bezier(.3,1.5,.5,1)"});
  };

  /* ---------- the end ---------- */
  const title = p => p >= 95 ? "Genius" : p >= 70 ? "Great eye" : p >= 40 ? "Real fan" : p > 0 ? "Got one" : "Exiled";
  /* saved the moment the third one is over, so nobody loses points by closing the page before the score */
  let sent = null; const send = (s, g) => sent || (sent = (async () => { try { const r = await AR.arcade("score", {game:"path", league:g, day:s.day, points:s.men.reduce((a, m) => a + m.pts, 0), detail:{right:s.men.filter(m => m.over === "right").length, rounds:s.men.map(m => [m.shown, m.used4 ? 1 : 0, m.over === "right" ? 1 : 0, m.pts])}}); if (s.saved){ r.gained = 0; r.badges = []; } s.saved = true; AR.store.set("path_" + g, s); return r; } catch (_) { return null; } })());
  const finish = async quiet => {
    const p = total(), won = S.men.filter(m => m.over === "right"), mine = turn; send(S, G);
    if (!quiet) await AR.boom({title:title(p), text:p ? p + " points. You knew " + won.length + " of 3." : "Not one of the three. Tomorrow, then.", art:won.length ? won.map(m => ART.jersey(m.t, m.n, G, bare(m.l))) : [STK.guy("sad", "path")], confetti:p ? 140 : 0});
    const r = await sent; if (mine === turn) result(r, quiet);
  };
  const prize = r => { const n = AR.prize(r); if (!r.gained) n.querySelectorAll(".prize__x").forEach(x => x.remove()); return n; };      /* no "+0 xp" when he comes back to look */
  const mini = m => { const n = h("div", "mp is-" + m.over, h("span", "mp__ok", ico(m.over === "right" ? "check" : "x")), h("div", "mp__t", el("b", null, m.f + " " + m.l), h("span", "mp__r", ...m.road.map((t, i) => { const j = ART.jersey(t, i === m.road.length - 1 ? m.n : "", G); j.classList.toggle("is-seen", i < m.shown); return j; }))), h("span", "mp__p n", m.pts ? "+" + m.pts : "0")); n.style.setProperty("--n", m.road.length); return n; };
  /* one line about how it went, the way a friend would say it */
  const quip = () => { const won = S.men.filter(m => m.over === "right"), lost = S.men.filter(m => m.over !== "right"), all = S.men.reduce((a, m) => a + m.shown, 0), full = m => bare(m.l); return won.length === 3 ? (all === 3 ? "One jersey each. Are you his agent?" : all < 7 ? "All three, and hardly any help." : "All three. It only took " + all + " jerseys.") : won.length === 2 ? "Only " + full(lost[0]) + " got away." : won.length ? "You knew " + full(won[0]) + ". The other two noticed." : "Three strangers. It happens."; };
  const result = (r, quiet) => {
    busy = false; const dare = dared(), p = total(), other = G === "nfl" ? "nba" : "nfl", date = AR.date(S.day + "T17:00:00Z"), pts = el("b", "n pa__big", String(p)), clock = el("b", "n"), long = Math.min(8, Math.max(...S.men.map(m => m.road.length))), beat = dare && (p > dare.score ? "You beat " + dare.name + ", " + p + " to " + dare.score + "." : p === dare.score ? "A tie with " + dare.name + ", " + p + " each." : dare.name + " wins, " + dare.score + " to " + p + ".");
    const cells = S.men.map(m => Array.from({length:long}, (_, i) => { const s = Math.min(m.shown, long); return i < s - 1 ? "b" : i === s - 1 ? (m.over === "right" ? "g" : "r") : "x"; })), text = "Career path, " + LG[G] + ", " + date + ". " + AR.plural(p, "point") + ". " + (p >= 95 ? "I am basically his agent." : p >= 70 ? "Ask me anything." : p >= 40 ? "I knew most of them. Loudly." : p ? "We do not talk about the others." : "Exiled. Send help.") + "\n" + cells.map(c => c.map(x => ({b:"🟦", g:"🟩", r:"🟥", x:"⬛"}[x])).join("")).join("\n");
    const pic = {over:"Career path, " + LG[G] + ", " + date, sticker:AR.sticker("path"), stickerH:230, cells:p ? cells : cells.map(c => c.map(x => x === "r" ? "#e9c1bb" : x)), title:p ? p + " points" : "Exiled", sub:"Three players, only their teams. Who is it?", tone:p ? "blue" : "red"};
    main.classList.add("is-over"); play.hidden = true;
    AR.fill(end, h("div", "pan pa__res" + (p ? "" : " is-lost"), h("div", "pa__sum", h("div", "pa__face", STK.guy(p >= 95 ? "smug" : p >= 70 ? "happy" : p >= 40 ? "hope" : p ? "panic" : "dead", "path" + p)), h("div", "pa__say", AR.loud(el("h2"), title(p)), h("p", "pa__tot", pts, el("span", null, "of 100")))), el("p", "sub pa__beat", beat || quip()), AR.dare({k:"path", lg:G, n:p, top:100}), AR.fun({k:"path", lg:G, n:p, said:AR.plural(p, "point"), text, url:() => AR.dareUrl(p, {league:G}), poster:pic, same:"The same three for everybody.", again:["One more career", () => overtime(true)]}, [h("div", "pa__pair", btn("Overtime", "btn btn--loud btn--wide is-go", () => overtime(true)), AR.shareBtn("Dare a friend", "btn btn--loud btn--wide", {text, url:AR.dareUrl(p, {league:G}), poster:pic})), el("p", "pa__sudden", "Overtime: more careers until you miss." + (shelf(G).best ? " Best " + shelf(G).best + "." : ""))]), h("div", "pa__minis", ...S.men.map(mini))),
      r ? prize(r) : null, h("div", "pan pan--flat pa__nextup", h("span", "pa__clock", ico("clock"), h("span", null, el("small", null, "Next three in"), AR.count(clock, AR.nextDay(), () => location.reload()))), btn("Play the " + LG[other] + " three", "btn btn--small", () => { AR.league(other); G = other; top(); bar(); start(); scrollTo({top:0, behavior:AR.CALM.matches ? "auto" : "smooth"}); })), AR.next("path"));
    if (!quiet){ AR.roll(pts, 0, p); scrollTo({top:innerWidth < 1000 ? Math.max(0, end.getBoundingClientRect().top + scrollY - 76) : 0, behavior:"auto"}); }
  };

  /* ---------- the top, and getting going ---------- */
  const how = () => AR.how("How it works", [[ART.jersey("", "?", G), "These are his teams, first one first. Who is it?"], [h("span", "pa__m pa__m--big", "−7"), "The teams keep coming, and each one costs points. So does a wrong name, and the four choices."], ["check", "Know him early? Up to 34 points a player, 100 a day."]], "Three players a day. Easy, medium, hard. The same for everybody.");
  const bar = () => { const q = AR.howb(how); AR.fill("pa-bar", AR.leagues(G, k => { G = k; top(); start(); }), q); };
  const top = () => { const dare = dared(), n = AR.hero({game:"path", title:"Career path", sub:"His teams in order. Who is it?", tags:[AR.tag([ico("cal"), "Today, " + AR.date(AR.day() + "T17:00:00Z")])]}); if (dare) n.querySelector(".sub").replaceWith(h("p", "tag2 tag2--gold is-dare", ico("bolt"), h("span", null, dare.name + " got ", el("b", null, String(dare.score)), ". Beat it."))); AR.fill("pa-top", n); };
  const start = async () => {
    const lg = G; turn++; busy = false; sent = null; OT = ahead = null; end.hidden = true; end.replaceChildren(); play.hidden = false; main.classList.remove("is-over"); main.dataset.g = lg; const day = AR.day(), had = AR.store.get("path_" + lg), mine = had && had.day === day && had.men && had.men.length === 3 ? had : null; S = null;
    if (!mine || !mine.done){ stage.setAttribute("aria-busy", "true"); stage.replaceChildren(el("span", "skel pa__skroad")); ask.replaceChildren(el("span", "skel pa__skask")); }
    if (mine && mine.done){ S = mine; finish(true); return; }
    try {
      const d = await AR.api("pool", {league:lg}); if (lg !== G) return; rows = d.rows || []; of = lg;
      if (mine) S = mine; else {
        const men = choose(rows, lg, day); if (men.length < 3) throw new Error("No players right now. Try again in a minute."); await Promise.all(men.map(m => story(m, lg))); if (lg !== G) return; S = {day, men, at:0};
        /* played on another phone: the score comes back from there */
        try { const me = await AR.arcade("me"), t = me.today && me.today.path && me.today.path[lg]; if (lg !== G) return; if (t && Array.isArray(t.rounds) && t.rounds.length === 3){ t.rounds.forEach(([shown, four, ok, pts], k) => Object.assign(S.men[k], {shown, used4:!!four, over:ok ? "right" : "missed", pts})); S.done = S.saved = true; } } catch (_) {}
        keep(); if (S.done){ finish(true); return; }
      }
      drawn();
    } catch (e) { if (lg !== G) return; stage.removeAttribute("aria-busy"); ask.replaceChildren(); stage.replaceChildren(h("div", "none", STK.empty("oops"), AR.loud(el("h3"), "Flat tire"), el("p", null, /server/i.test(e.message) ? "No connection right now. Check it and try again." : e.message), h("div", "actions", btn("Try again", "btn is-go", start)))); }
  };
  let wide = innerWidth; addEventListener("resize", () => { if (innerWidth === wide || !S || play.hidden || busy) return; wide = innerWidth; const r = stage.querySelector(".road"); if (r) r.replaceWith(road(man())); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && S && S.day !== AR.day()) location.reload(); });
  top(); bar(); start();
})();
