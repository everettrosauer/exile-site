/* The home page. Somebody new gets the pitch: stars standing on a red line in a stadium at night, one of them always about to drop, and one
   real card from today's board. Tap over or under, his shirt flies into the first seat, and /knockout opens with that pick in its draft
   (AR.store "ko_picks", for the NBA "ko_picks_nba", and sessionStorage "exile_first_pick").
   Somebody who is back (logged in, or has played on this device) gets what needs doing instead, worst news first: in danger, not picked
   yet, slips that are live, today's three games, the pack. Below that both see the same: scores, games, hot players, leaders, the paper.
   Every part asks for its own data when it comes near the screen, and goes away quietly when there is none. Nothing moves out of view. */
(function(){
  "use strict";
  if (AR.store.get("calm")){ document.documentElement.classList.add("calm"); try { Object.defineProperty(AR.CALM, "matches", {value:true, configurable:true}); } catch (_) {} }      /* "Reduced effects" on /me */
  const {$, el} = EX, {h, btn, ico} = AR, root = document.documentElement, CALM = AR.CALM.matches, WIDE = matchMedia("(min-width:1000px)"), been = root.classList.contains("been"), BOTH = ["nfl", "nba"];
  const link = (to, cls, ...k) => { const a = h("a", cls, ...k); a.href = to; return a; }, wait = ms => new Promise(ok => setTimeout(ok, ms)), last = n => { const p = String(n).split(" "); return (p.length > 2 && /^(Jr|Sr|I{2,3}|IV|V)\.?$/.test(p[p.length - 1]) ? p.slice(1, -1) : p.slice(1)).join(" ") || n; };
  const near = (n, fn, m) => { if (!n) return; const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)){ o.disconnect(); fn(); } }, {rootMargin:(m === undefined ? 420 : m) + "px 0px"}); o.observe(n); };
  /* fn(true) when n is on the screen and the page is looked at, fn(false) when not */
  const watch = (n, fn) => { let there = false, on = null; const say = () => { const v = there && !document.hidden; if (v !== on){ on = v; fn(v); } }; new IntersectionObserver(e => { there = e[e.length - 1].isIntersecting; say(); }, {threshold:.12}).observe(n); document.addEventListener("visibilitychange", say); };
  const play = n => watch(n, v => n.classList.toggle("mv", v));
  const hide = id => { const n = $(id); if (n) n.hidden = true; };
  const get = (a, g, fresh, id) => AR.api(a, id ? {league:g, id} : {league:g}, fresh || 60e3), both = (a, fresh) => Promise.all(BOTH.map(g => get(a, g, fresh).catch(() => null)));
  const zip = (a, b) => { const out = []; for (let i = 0; i < Math.max(a.length, b.length); i++){ if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); } return out; };

  /* the best known men, best first: only used to choose who to show from a board. Nobody here has to be on it */
  const FAME = "Patrick Mahomes,Josh Allen,LeBron James,Stephen Curry,Luka Doncic,Dak Prescott,Joe Burrow,Nikola Jokic,Giannis Antetokounmpo,Lamar Jackson,Jalen Hurts,Travis Kelce,Kevin Durant,Shai Gilgeous-Alexander,Victor Wembanyama,Justin Jefferson,Ja'Marr Chase,Saquon Barkley,Jayson Tatum,Christian McCaffrey,CeeDee Lamb,Anthony Edwards,Jared Goff,Jalen Brunson,Jahmyr Gibbs,Brock Purdy,Bijan Robinson,Devin Booker,Derrick Henry,Justin Herbert,C.J. Stroud,Matthew Stafford,Jordan Love,Caleb Williams,Jayden Daniels,Cooper Flagg,James Harden,Anthony Davis,Amon-Ra St. Brown,Puka Nacua,Tyrese Maxey,Donovan Mitchell,Kyrie Irving,Baker Mayfield,Trevor Lawrence,Drake Maye,Jaylen Brown,Cade Cunningham,George Kittle,Jonathan Taylor,Josh Jacobs,Karl-Anthony Towns,Jamal Murray,Ja Morant,Zion Williamson,LaMelo Ball,Damian Lillard,Trae Young,Kawhi Leonard,Paolo Banchero,Bo Nix,Kirk Cousins,Mike Evans,Stefon Diggs,George Pickens,Jaxon Smith-Njigba,Brock Bowers,Trey McBride,Malik Nabers,A.J. Brown,Tyreek Hill,Davante Adams,Tee Higgins,Nico Collins,De'Aaron Fox,Alperen Sengun,Tyler Herro,Austin Reaves,Julius Randle,Joel Embiid,Pascal Siakam,Brandon Ingram,Chris Olave,Zay Flowers,James Cook III,Kyler Murray,Sam Darnold,Bryce Young,Geno Smith,Kenneth Walker III,Breece Hall,Tony Pollard,Chuba Hubbard".split(","), rank = n => { const i = FAME.indexOf(n); return i < 0 ? 999 : i; };
  const FIRST = [["KC", "15", "nfl", "Mahomes"], ["LAL", "77", "nba", "Doncic"], ["BUF", "17", "nfl", "Allen"], ["GS", "30", "nba", "Curry"], ["CIN", "1", "nfl", "Chase"], ["DEN", "15", "nba", "Jokic"], ["DET", "0", "nfl", "Gibbs"], ["MIA", "7", "nba", "Antetokounmpo"]];

  /* ---------- today's boards: the hero, and a second try a little later for somebody whose phone was slow */
  let boardsP = null; const boards = () => boardsP || (boardsP = EX.call("knockout", {action:"lines"}, true).then(d => { if (d.now) AR.skew = Math.abs(Date.parse(d.now) - Date.now()) > 90e3 ? Date.parse(d.now) - Date.now() : 0; return (d.boards || []).map(b => Object.assign(b, {lines:b.lines || [], more:b.more || []})); }));
  const open = l => !AR.shut_(l), prop = l => l.kind === "prop" && l.card && l.card.t;

  /* ================= somebody new ================= */
  /* ---------- the stadium and the red line ---------- */
  const spots = []; let queue = FIRST.slice(5), kept = -1, stageOn = false, busy = false;
  const shirt = s => ART.jersey(s[0], s[1], s[2], s[3]);
  function stage(){
    try { $("wait-pic").append(ART.jersey("", "", "nfl"), el("b", null, "?")); } catch (_) {}
    const bg = $("stg"); try { const s = ART.stadium(); s.classList.add("is-still"); bg.append(s); } catch (_) {}
    for (let i = 0; i < 9; i++){ const f = el("i", "flash"); f.style.cssText = `left:${[8, 19, 31, 44, 57, 66, 76, 87, 95][i]}%;--y:${[0, 26, 9, 34, 4, 30, 14, 22, 6][i]};--d:-${(i * 1.7) % 6}s`; bg.append(f); }
    const row = $("floor-row");
    for (let i = 0; i < 5; i++){ const s = {n:h("div", "spot", el("i", "spot__beam"), el("span", "spot__s"), h("span", "spot__d", el("i"), el("i")), el("span", "spot__x"))}; s.s = s.n.children[1]; s.x = s.n.children[3]; s.n.style.setProperty("--i", i); put(s, FIRST[i]); try { s.x.append(STK.stamp("Exiled")); } catch (_) {} row.append(s.n); spots.push(s); }
    if (CALM){ const s = spots[WIDE.matches ? 4 : 3]; s.n.classList.add("is-low"); return; }
    spots.forEach((s, i) => s.s.animate([{transform:"translateY(-46vh) rotate(-8deg)", opacity:0}, {opacity:1, offset:.3}, {transform:"translateY(0) scale(1.06,.92)", offset:.62, easing:"ease-out"}, {transform:"translateY(-12%) rotate(1deg)", offset:.8, easing:"ease-in"}, {transform:"none"}], {duration:760, delay:120 + i * 90, easing:"cubic-bezier(.5,0,.9,.6)", fill:"backwards"}));
    watch($("floor"), v => { stageOn = v; $("pitch").classList.toggle("mv", v); if (v) again(1500); else clearTimeout(tick); });
    let scrolled = false; addEventListener("scroll", () => { if (!scrolled && scrollY > 24){ scrolled = true; drop(); } }, {passive:true});
  }
  const put = (s, who) => { s.who = who; s.s.replaceChildren(shirt(who)); AR.dye(s.n, who[0], who[2]); };
  let tick = 0, turn = 0; const again = ms => { clearTimeout(tick); tick = setTimeout(drop, ms); };
  /* one of them goes: he shakes, the floor opens, he is gone, and the next one lands in his place */
  async function drop(){
    if (busy || !stageOn) return; busy = true; clearTimeout(tick);
    const there = spots.filter((s, i) => s.n.offsetWidth && i !== kept), order = [3, 0, 2, 1, 4], s = spots[order[turn++ % 5]], v = there.includes(s) ? s : there[turn % there.length];
    v.n.classList.add("is-scared"); await wait(1150);
    v.n.classList.replace("is-scared", "is-open"); const i = spots.indexOf(v); [i - 1, i + 1].forEach(k => { if (spots[k]) spots[k].s.animate([{transform:"none"}, {transform:"translateY(-13%) rotate(" + (k < i ? -5 : 5) + "deg)"}, {transform:"none"}], {duration:420, delay:120, easing:"ease-out"}); });
    const down = v.s.animate([{transform:"none", easing:"cubic-bezier(.3,.9,.6,1)"}, {transform:"translateY(-10%) rotate(-3deg)", offset:.2, easing:"cubic-bezier(.6,0,.9,.55)"}, {transform:"translateY(105%) rotate(16deg) scale(.94)", opacity:1, offset:.66, easing:"linear"}, {transform:"translateY(215%) rotate(34deg) scale(.8)", opacity:0}], {duration:900, fill:"forwards"});
    await wait(520); v.n.classList.add("is-gone"); await wait(1350); v.n.classList.remove("is-gone"); await wait(200); v.n.classList.remove("is-open");
    const up = new Set(spots.map(s => s.who[3])), n = queue.findIndex(q => !up.has(q[3])), next = n < 0 ? v.who : queue.splice(n, 1)[0]; if (next !== v.who) queue.push(v.who); put(v, next); down.cancel();
    v.s.animate([{transform:"translateY(-46vh) rotate(-8deg)", opacity:0}, {opacity:1, offset:.3}, {transform:"translateY(0) scale(1.06,.92)", offset:.62, easing:"ease-out"}, {transform:"translateY(-12%) rotate(1deg)", offset:.8, easing:"ease-in"}, {transform:"none"}], {duration:720, easing:"cubic-bezier(.5,0,.9,.6)", fill:"backwards"});
    await wait(700); busy = false; if (stageOn) again(2100);
  }

  /* ---------- the one real card ---------- */
  const KEY = "exile_first_pick", said = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (_) { return null; } };
  const ASK = {"passing yards":n => "Will he throw for more than " + n + " yards?", "rushing yards":n => "Will he run for more than " + n + " yards?", "receiving yards":n => "Will he catch for more than " + n + " yards?", "rushing + receiving yards":n => "More than " + n + " yards, on the ground and in the air?", catches:n => "Will he catch more than " + n + "?", "TD passes":n => "Will he throw " + (n + 1) + " touchdowns or more?", points:n => "Will he score more than " + n + "?", rebounds:n => "Will he grab more than " + n + " rebounds?", assists:n => "Will he hand out more than " + n + " assists?", threes:n => "Will he hit more than " + n + (n === 1 ? " three?" : " threes?"), "points + rebounds + assists":n => "Will all three add up to more than " + n + "?"};
  /* the draft /knockout opens with, one for each sport. A pick made here goes in, and what was there on the same board stays */
  const DRAFT = g => "ko_picks" + (g === "nba" ? "_nba" : ""), draft = b => { const d = AR.store.get(DRAFT(b.league)); return d && d.b === b.id && Array.isArray(d.picks) ? d : {b:b.id, picks:[], guess:null}; };
  const note = (b, l, s) => { const d = draft(b), who = id => { const x = b.lines.concat(b.more).find(y => y.id === id); return x && x.kind === "prop" ? x.who : id; }; d.picks = d.picks.filter(p => p && p.l !== l.id && who(p.l) !== who(l.id)); if (s) d.picks = [{l:l.id, s}].concat(d.picks).slice(0, 3); AR.store.set(DRAFT(b.league), d.picks.length ? d : null); };
  let board = null, line = null, side = null;
  async function hero(){
    seats(); $("how").addEventListener("click", how);
    let list; try { list = await boards(); } catch (_) { return plain(); }
    const men = list.flatMap(b => b.lines.concat(b.more).filter(l => prop(l) && open(l)).map(l => ({l, b}))).sort((x, y) => rank(x.l.who) - rank(y.l.who)), had = said();
    const main = list.filter(b => b.knockout !== false && b.status !== "final"), mine = had && main.find(b => b.id === had.b), old = mine && mine.lines.concat(mine.more).find(l => l.id === had.l && open(l));
    const best = main.flatMap(b => b.lines.filter(l => prop(l) && open(l)).map(l => ({l, b}))).sort((x, y) => rank(x.l.who) - rank(y.l.who))[0] || main.flatMap(b => b.lines.filter(open).map(l => ({l, b})))[0];
    /* tonight's own stars take over from the fixed ones, one team each */
    const seen = new Set(), tonight = men.filter(m => { const k = m.b.league + m.l.card.t; if (seen.has(k) || rank(m.l.who) > 900) return false; seen.add(k); return true; }).slice(0, 10).map(m => [m.l.card.t, m.l.card.n, m.b.league, last(m.l.who)]);
    const b = mine || (best && best.b); if (b) clock(b);
    if (!old && !best) return plain();
    board = old ? mine : best.b; line = old || best.l; side = old ? had.s : null; if (prop(line)){ const me = [line.card.t, line.card.n, board.league, last(line.who)]; kept = 2; queue = tonight.filter(x => x[3] !== me[3]).concat(queue).slice(0, 9); swap(spots[2], me); }
    card(); if (side) seats();
  }
  const swap = (s, who) => { if (!s || !who || s.who[3] === who[3]) return; if (CALM || !s.s.animate) return put(s, who); const a = s.s.animate([{transform:"none"}, {transform:"scaleX(0)"}], {duration:170, easing:"ease-in", fill:"forwards"}); a.onfinish = () => { put(s, who); a.cancel(); s.s.animate([{transform:"scaleX(0)"}, {transform:"scaleX(1.08)", offset:.7}, {transform:"none"}], {duration:300, easing:"ease-out"}); }; };
  function card(){
    const c = AR.card(line, {side, pick:take, wide:true}), ask = ASK[line.what]; c.classList.add("pc-on"); if (prop(line)) AR.dye(c, line.card.t, board.league); else if (line.teams && line.teams[0]) AR.dye(c, line.teams[0], board.league); if (line.kind === "prop" && ask) c.querySelector(".kc__go").before(el("p", "pc__ask", ask(Math.floor(line.line))));
    $("pitch-card").replaceChildren(c); return c;
  }
  function take(l, s){
    const old = $("pitch-card").querySelector(".kc .pic .art"), from = old && old.getBoundingClientRect().width ? old : null; side = s; AR.buzz(14); try { sessionStorage.setItem(KEY, JSON.stringify({b:board.id, l:l.id, s})); } catch (_) {} note(board, l, s); AR.league(board.league);
    const c = card(); c.classList.add("is-new"); seats(true); const seat = $("seats").querySelector(".kslot.is-on"); AR.fly(c.querySelector(".pic .art") || from, seat); setTimeout(go, CALM ? 700 : 1150);
  }
  const go = () => { location.href = at(board && board.league); };
  function seats(fresh){
    const n = $("seats"), has = !!(side && line); n.className = "seats kbar" + (has ? " is-up" : "") + (fresh ? " is-fresh" : ""); $("pitch").classList.toggle("has-one", has);
    AR.tray(n, {picks:has ? [{l:line, s:side}] : [], need:3, max:3, word:has ? "2 more" : "Tap over or under", ready:has, go, title:"Your 3", id:"seat-go", fresh:fresh ? line : null, drop:() => { side = null; try { sessionStorage.removeItem(KEY); } catch (_) {} note(board, line, null); card(); seats(); }});
    n.querySelectorAll(".kslot:not(.is-on)").forEach(x => x.setAttribute("aria-hidden", "true"));
  }
  /* no board, or no line to be had: one button instead of the card */
  function plain(){ const b = link("/knockout", "btn is-go btn--loud btn--wide", "Make your 3 picks"); $("pitch-card").replaceChildren(h("div", "plain pan", h("div", "plain__s", AR.sticker("knockout")), h("div", null, el("h3", null, "Over or under. Three times."), el("p", null, "NFL every weekend. NBA four nights a week.")), b)); hide("seats"); $("seats").style.display = "none"; }
  function clock(b){
    const t = new Date(b.first_at) > AR.now() ? b.first_at : null, n = el("b"), tag = AR.tag([ico("clock"), t ? "Locks in" : "Live now", t ? AR.count(n, t) : null]); if (!WIDE.matches) $("pitch-tags").replaceChildren(AR.tag(b.name || "Today", "ice"), tag);
    const j = $("jumbo"); if (j){ const big = el("b", "jumbo__n"); if (t) AR.count(big, t); else big.textContent = "Live"; j.replaceChildren(el("span", "jumbo__t", (b.name || "Tonight") + (t ? " locks in" : " is on")), big); }
  }
  const how = () => AR.how("How it works", [[STK.game("slips"), "Pick 3 players. Over or under."], [STK.game("streak"), "Watch them play. Every hit moves you up."], [STK.game("knockout"), "The worst picks get exiled. Last one standing wins."]], "Free. No money. Play with your group chat.");

  /* ================= scores ================= */
  let shown = new Map();
  const TEAM = (t, g) => { const x = ART.team(t, g); return x.nick || x.city || t; };
  function chip(x){
    const on = x.state === "in", done = x.state === "post", was = shown.get(x.id), side = (s, k) => { const n = el("b", "gm__n n" + (was && was[k] !== s.score ? " is-new" : ""), s.score === null || s.score === undefined || x.state === "pre" ? "" : String(s.score)); if (x.state === "pre"){ n.className = "gm__rec"; n.textContent = s.rec || ""; } return h("span", "gm__r" + (done && !s.win ? " is-low" : ""), ART.mark(s.t, x.g), el("b", "gm__t", s.t), x.poss === s.t && on ? el("i", "gm__p") : null, n); };
    const a = link("/game?id=" + encodeURIComponent(x.id) + "&league=" + x.g, "gm gm--" + x.state, h("span", "gm__h", on ? el("i", "livedot") : null, el("span", null, on ? EX.clockShort(x.clock) : done ? x.clock || "Final" : x.tbd ? "Time to come" : (/^\w{3}/.test(AR.short(x.starts)) && AR.date(x.starts) === AR.date(new Date(AR.now()).toISOString()) ? AR.time(x.starts) : AR.short(x.starts))), STK.ball(x.g)), side(x.away, 0), side(x.home, 1));
    a.setAttribute("aria-label", TEAM(x.away.t, x.g) + (x.state === "pre" ? " at " + TEAM(x.home.t, x.g) + ", " + AR.whenZ(x.starts) : " " + x.away.score + ", " + TEAM(x.home.t, x.g) + " " + x.home.score + ". " + x.clock)); shown.set(x.id, [x.away.score, x.home.score]); return a;
  }
  async function scores(){
    const d = await both("scores", 12e3), all = d.flatMap((r, i) => r ? r.games.map(x => Object.assign({g:BOTH[i]}, x)) : []), t = AR.now(), at = x => Date.parse(x.starts), H = 3600e3;
    const list = all.filter(x => x.state === "in").concat(all.filter(x => x.state === "pre" && at(x) < t + 60 * H).sort((a, b) => at(a) - at(b)), all.filter(x => x.state === "post" && at(x) > t - 30 * H).sort((a, b) => at(b) - at(a))).slice(0, 18);
    if (!list.length){ if (!shown.size) hide("live"); return false; }
    const r = $("live-rail"), had = r.contains(document.activeElement) ? [...r.children].indexOf(document.activeElement) : -1, x = r.scrollLeft; $("live").hidden = false; r.replaceChildren(...list.map(chip), link("/scores", "gm gm--all", ico("next"), el("b", null, "All scores"))); r.scrollLeft = x; if (had >= 0 && r.children[had]) r.children[had].focus({preventScroll:true}); arrows(r); return list.some(x => x.state === "in");
  }
  function strip(){ let t = 0, live = false, on = false; const run = async () => { clearTimeout(t); try { live = await scores(); } catch (_) {} if (on) t = setTimeout(run, live ? 20e3 : 60e3); }; run(); watch($("live"), v => { const was = on; on = v; clearTimeout(t); if (v && !was) t = setTimeout(run, live ? 15e3 : 45e3); }); }

  /* rails on a laptop get two round buttons, a mouse has no thumb */
  function arrows(r){
    if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return; let box = r.parentElement.classList.contains("railbox") ? r.parentElement : null;
    if (!box){ box = el("div", "railbox"); r.before(box); box.append(r); const mk = (k, d) => { const b = btn("", "rb rb--" + k, () => r.scrollBy({left:d * r.clientWidth * .8, behavior:CALM ? "auto" : "smooth"})); b.append(ico(k)); b.setAttribute("aria-label", d < 0 ? "Scroll back" : "Scroll on"); return b; }; box.append(mk("back", -1), mk("next", 1)); r.addEventListener("scroll", () => edge(box, r), {passive:true}); addEventListener("resize", () => edge(box, r)); }
    edge(box, r);
  }
  const edge = (box, r) => { box.classList.toggle("at-start", r.scrollLeft < 8); box.classList.toggle("at-end", r.scrollLeft + r.clientWidth > r.scrollWidth - 8); };

  /* ================= today's three, and all the games ================= */
  const DAILY = ["mystery", "higher", "path", "wrongguy", "huddle", "grid", "five"], G = k => AR.GAMES.find(g => g.k === k), three = () => { const n = Math.round(Date.parse(AR.day() + "T12:00:00Z") / 864e5) * 3; return [0, 1, 2].map(i => DAILY[(n + i) % DAILY.length]); };
  const MINS = {mystery:2, higher:1, path:2, wrongguy:1, huddle:3, grid:4, five:2};
  const DID = {mystery:d => d.won === false ? "Missed him" : d.tries ? "Got him in " + d.tries : "", wrongguy:d => (d.right || 0) + " of 5", higher:d => (d.run || 0) + " in a row", grid:d => (d.boxes || 0) + " of 9", path:d => (d.right || 0) + " of 3", huddle:d => (d.groups || 0) + " of 4", five:d => d.grade ? "Grade " + d.grade : ""};
  /* games the sticker book has no picture for yet get one made of shirts, helmets and coins */
  const J = (t, n, g, c) => { const x = h("span", c, ART.jersey(t, n, g || "nfl")); return x; };
  const MIX = {
    path:() => h("span", "mix mix--path", J("CLE", "23", "nba", "m1"), J("MIA", "6", "nba", "m2"), J("PHI", "?", "nba", "m3")),
    pickem:() => h("span", "mix mix--vs", h("span", "m1", ART.mark("KC", "nfl")), h("span", "m2", ART.mark("BUF", "nfl", true))),
    five:() => h("span", "mix mix--five", J("LAL", "77", "nba", "m1"), J("DEN", "15", "nba", "m2"), J("GS", "30", "nba", "m3"), h("span", "m4", STK.coin())),
    huddle:() => h("span", "mix mix--hud", ...["CHI", "GB", "DAL", "MIN"].map((t, i) => h("i", "q" + (i + 1), ART.mark(t, "nfl")))),
    cards:() => foil("foil--mini"),
  };
  const pic = k => { const mine = MIX[k] && !(window.STK && STK.games.includes(k)); try { return mine ? MIX[k]() : AR.sticker(k); } catch (_) { return AR.sticker("mystery"); } };
  const doneBy = (me, k) => { const p = me && me.played && me.played[k], d = me && me.today && me.today[k]; if (!p) return null; const g = Object.keys(p).sort((a, b) => p[b] - p[a])[0]; let t = ""; try { t = DID[k] && d && d[g] ? DID[k](d[g]) : ""; } catch (_) {} return {points:p[g], text:t, g, all:Object.keys(p)}; };
  function games(me){
    const day = three(), left = day.filter(k => !doneBy(me, k)).length;
    $("threes").replaceChildren(...day.map((k, i) => { const g = G(k), d = doneBy(me, k), a = link(g.path, "big3 tile--" + k + (d ? " is-done" : ""), h("span", "big3__s", pic(k)), h("span", "big3__t", el("b", null, g.name), el("small", null, g.text)), h("span", "big3__f", d ? h("span", "big3__ok", ico("check"), d.text || AR.num(d.points) + " points") : h("span", "big3__go", "Play"), d ? null : h("span", "big3__m", ico("clock"), AR.plural(MINS[k] || 2, "minute")))); a.style.setProperty("--i", i); return a; }));
    const f = me && me.flame && me.flame.days; if (f) $("three-f").replaceChildren(STK.flame(f), h("span", null, el("b", "n", String(f)), f === 1 ? "day" : "days")); else $("three-f").replaceChildren();
    $("three-sub").textContent = !left ? "All three done. New ones tomorrow at " + AR.time(AR.nextDay()) + "." : left < 3 ? AR.plural(left, "game") + " left today. " + (left === 1 ? "Finish it." : "Finish them.") : "Two minutes each. New every morning.";
    const r = $("all"); r.replaceChildren(...AR.GAMES.map(g => { const t = AR.tile(g, {done:!!doneBy(me, g.k)}); if (MIX[g.k] && !(window.STK && STK.games.includes(g.k))) t.querySelector(".tile__s").replaceChildren(pic(g.k)); return t; })); arrows(r);
  }

  /* ================= how a week goes, in three little films ================= */
  function week(){
    const seat = (t, n, g, s, i) => h("span", "sp__q", ART.jersey(t, n, g), h("i", null, ico(s))), p = $("s-pick");
    p.append(h("div", "sp", h("div", "sp__c", h("span", "sp__a", ART.jersey("BUF", "17", "nfl", "Allen")), h("span", "sp__l", el("b", "n", "245.5"), el("small", null, "pass yards")), h("span", "sp__k", h("i", "sp__o", "Over", ico("up")), h("i", null, "Under", ico("down")))), h("div", "sp__r", seat("BUF", "17", "nfl", "up", 0), seat("LAL", "77", "nba", "down", 1), seat("KC", "15", "nfl", "up", 2)), h("span", "sp__h", hand()))); AR.dye(p.querySelector(".sp__c"), "BUF", "nfl"); p.querySelectorAll(".sp__q").forEach((q, i) => { AR.dye(q, ["BUF", "LAL", "KC"][i], ["nfl", "nba", "nfl"][i]); q.style.setProperty("--i", i); });
    const L = $("s-line"), rows = [["Maya", 3, "yyy"], ["Theo", 2, "yyn"], ["Jake", 1, "ynn"], ["Priya", 2, "nyy"], ["Dre", 1, "nny"]].map(([n, k, m], i) => { const r = h("span", "sl__r" + (n === "Jake" ? " is-jake" : ""), h("span", "sl__j", ART.jersey("", String(k), "nfl", n)), el("b", null, n), h("span", "sl__m", ...[...m].map(x => h("i", x === "y" ? "is-y" : "is-n", ico(x === "y" ? "check" : "x"))))); r.style.setProperty("--a", [0, 1, 2, 3, 4][i]); r.style.setProperty("--b", [0, 1, 4, 2, 3][i]); return r; });
    L.append(h("div", "sl", ...rows, el("i", "hazard sl__h"), el("span", "sl__x", "Exile")));
    let t = 0; if (CALM) L.firstChild.classList.add("is-down"); else watch(L, v => { clearInterval(t); if (!v) return; const flip = () => L.firstChild.classList.toggle("is-down"); L.firstChild.classList.remove("is-down"); setTimeout(() => L.firstChild.classList.add("is-down"), 900); t = setInterval(flip, 3600); });
    $("s-out").append(h("div", "so", STK.island(["jake", "wes", "nico"], 3), h("span", "so__x", STK.stamp("Exiled")))); [p, $("s-out")].forEach(play);
  }
  const hand = () => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 64 72"); s.innerHTML = '<path d="M22 6c4 0 7 3 7 7v17l1-1c3-2 7-1 8 2 3-2 7-1 8 2 4-1 8 1 8 6v10c0 12-7 20-18 20-9 0-14-4-18-11L8 41c-2-4 3-8 7-5V13c0-4 3-7 7-7z" fill="#fff" stroke="#0A1440" stroke-width="4" stroke-linejoin="round"/><path d="M30 31v11M38 32v10M46 35v8" stroke="#0A1440" stroke-width="3" stroke-linecap="round"/>'; return s; };

  /* ================= the pack ================= */
  function foil(cls){ return h("span", "foil " + (cls || ""), h("span", "foil__in", el("i", "foil__cr"), el("b", "foil__w", "Exile"), h("span", "foil__j", ART.jersey("", "", "nfl"), el("b", null, "?")), el("span", "foil__t", "5 player cards"), el("i", "foil__sh"), el("i", "foil__cr foil__cr--b"))); }
  /* the locker lives on this device (cards.js): is today's pack still closed, and how many cards are in there */
  function locker(){
    const k = AR.store.get("locker"), n = k && k.got ? Object.keys(k.got.nfl || {}).length + Object.keys(k.got.nba || {}).length : 0; if (!k || !n) return; const open = k.day === AR.day() && !k.extra;
    $("packs-h").textContent = open ? "Next pack tomorrow" : "Your pack is waiting"; $("packs").querySelector(".sub").textContent = "You have " + AR.plural(n, "card") + " in your locker." + (open ? " Go look at them again." : " Five more are in here."); $("packs-go").textContent = open ? "See your locker" : "Open today's pack"; return open;
  }
  function pack(){
    const c = (t, n, g, name, k) => AR.dye(h("span", "pcard pcard--" + k, ART.jersey(t, n, g, name), el("b", null, name)), t, g), p = $("pack"); p.append(h("div", "pk", c("PHI", "23", "nba", "James", 1), c("CIN", "9", "nfl", "Burrow", 2), c("SA", "1", "nba", "Wembanyama", 3), foil())); play(p); if (ripped){ const t = el("b", "n"); p.querySelector(".foil__t").replaceChildren(ico("clock"), t); AR.count(t, AR.nextDay()); }
    if (CALM || !matchMedia("(hover:hover) and (pointer:fine)").matches) return; const a = p.closest(".tease"), k = p.firstChild; a.addEventListener("pointermove", e => { const r = a.getBoundingClientRect(); k.style.setProperty("--rx", (.5 - (e.clientY - r.top) / r.height) * 22 + "deg"); k.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 40 + "deg"); k.classList.add("is-held"); }); a.addEventListener("pointerleave", () => { k.classList.remove("is-held"); k.style.removeProperty("--rx"); k.style.removeProperty("--ry"); });
  }

  /* ================= hot players and leaders ================= */
  const man = (p, g) => "/player?id=" + encodeURIComponent(p.pid || p.id) + "&league=" + g;
  const face = (p, g, more) => AR.dye(h("span", "pl__a", ART.jersey(p.t, p.num, g, last(p.name)), more), p.t, g);
  async function hot(){
    const d = await both("hot", 300e3), live = x => !x.starts || Date.parse(x.starts) > AR.now() - 4 * 3600e3, one = (g, r) => !r ? [] : [].concat((r.over || []).filter(live).map(x => ({g, k:"over", x})), (r.up || []).slice(0, 6).map(x => ({g, k:"up", x})), (r.under || []).filter(live).slice(0, 3).map(x => ({g, k:"under", x})));
    const sort = l => { const men = new Set(); return ["over", "up", "under"].flatMap(k => l.filter(z => z.k === k).sort((a, b) => k === "up" ? 0 : b.x.run - a.x.run).slice(0, k === "over" ? 6 : 4)).filter(z => !men.has(z.x.name) && men.add(z.x.name)); };
    const list = zip(sort(one("nfl", d[0])), sort(one("nba", d[1]))).slice(0, 14); if (list.length < 3) return hide("hot");
    $("hot").hidden = false; $("hot-rail").replaceChildren(...list.map(({g, k, x}) => { const what = AR.stat(String(x.label).toLowerCase()), up = k === "up"; const a = link(man(x, g), "pl pl--" + k, face(x, g, h("span", "pl__f", up ? ico("up") : k === "over" ? STK.flame(x.run) : el("i", "ice"))), h("span", "pl__in", el("span", "pl__o", AR.first(x.name)), AR.big("pl__n", last(x.name)), h("span", "pl__v", el("b", "n", up ? "+" + Math.round(x.up * 10) / 10 : String(x.run)), el("span", null, up ? what + " a game lately" : k === "over" ? "in a row over " + x.line + " " + what : "in a row under " + x.line + " " + what)))); return a; })); arrows($("hot-rail"));
  }
  const PICKS = {nfl:["PASS YDS", "RUSH YDS", "REC YDS", "PASS TD", "SACK", "REC", "INT"], nba:["PTS", "AST", "REB", "3PM", "BLK", "STL"]};
  async function best(){
    const d = await both("leaders", 300e3), one = (r, g) => !r ? [] : PICKS[g].map(k => r.cats.find(c => c.k === k)).filter(c => c && c.rows.length > 2).map(c => ({g, c})), list = zip(one(d[1], "nba"), one(d[0], "nfl")); if (!list.length) return hide("best");
    $("best").hidden = false; const val = v => v >= 1000 ? AR.num(Math.round(v)) : String(v);
    $("best-rail").replaceChildren(...list.map(({g, c}) => { const [a, ...r] = c.rows, top = link(man(a, g), "ld__top", face(a, g), h("span", "ld__in", el("span", "pl__o", AR.first(a.name)), AR.big("pl__n", last(a.name)), h("b", "n ld__v", val(a.v), g === "nba" ? el("small", null, "a game") : null))); return h("article", "ld", h("h3", "ld__c", STK.ball(g), c.label), top, ...r.slice(0, 2).map((p, i) => link(man(p, g), "ld__r", el("b", "n", String(i + 2)), el("span", null, last(p.name)), el("b", "n", val(p.v))))); })); arrows($("best-rail"));
  }

  /* ================= the paper ================= */
  const VERB = m => m <= 3 ? "sneak past" : m <= 10 ? "beat" : m <= 20 ? "roll past" : "bury";
  function story(x){
    const w = x.home.win ? x.home : x.away, l = w === x.home ? x.away : x.home, W = TEAM(w.t, x.g), Lz = TEAM(l.t, x.g), m = w.score - l.score, s = (x.stars || []).map(p => ({p, n:Number((/(\d+) pts/.exec(p.line) || [])[1] || 0)})).sort((a, b) => b.n - a.n)[0], end = W + " " + w.score + ", " + Lz + " " + l.score;
    if (x.g === "nba" && s && s.n >= 30) return {x, w, l, big:s.n + (m <= 3 ? 12 : 0), who:s.p, head:s.p.t === w.t ? last(s.p.name) + " drops " + s.n : last(s.p.name) + "'s " + s.n + " is not enough", sub:end + ".", joke:s.n + " points. We counted twice."};
    return {x, w, l, big:(x.g === "nfl" ? 36 : 22) + (m <= 3 ? 12 : m <= 7 ? 6 : m >= 21 ? 6 : 0), who:(x.stars || []).find(p => p.t === w.t) || null, head:W + " " + VERB(m) + " " + Lz, sub:end + ".", joke:m <= 3 ? "One bounce the other way and this page looks different." : m <= 10 ? "Close enough to yell at the TV." : m <= 20 ? "A win by 1 would have counted the same." : "The other team was also there."};
  }
  /* the headline as wide as the paper: cut where the smallest line comes out biggest */
  let pen = null; const em = t => { pen = pen || document.createElement("canvas").getContext("2d"); pen.font = "800 200px 'Saira Condensed'"; return pen.measureText(t.toUpperCase()).width / 200 - .012 * t.length; };
  function splash(t){
    const w = t.split(" "), all = []; for (let m = 0; m < 1 << (w.length - 1); m++){ const l = [w[0]]; for (let i = 1; i < w.length; i++) if (m >> (i - 1) & 1) l.push(w[i]); else l[l.length - 1] += " " + w[i]; const z = l.map(x => Math.min(.46, .985 / em(x))); all.push({l, z, min:Math.min(...z), tall:z.reduce((a, b) => a + b, 0) * .82}); }
    const c = all.filter(x => x.tall < .6).sort((a, b) => b.min - a.min)[0] || all[0]; return h("p", "ppr__h", ...c.l.flatMap((x, i) => { const n = el("span", null, x); n.style.fontSize = c.z[i] * 100 + "cqi"; return i ? [" ", n] : [n]; }));
  }
  async function news(){
    const d = await both("scores", 60e3), t = AR.now(), done = d.flatMap((r, i) => r ? r.games.map(x => Object.assign({g:BOTH[i]}, x)) : []).filter(x => x.state === "post" && x.away.score !== null && x.away.score !== x.home.score && Date.parse(x.starts) > t - 40 * 3600e3).map(story).sort((a, b) => b.big - a.big), s = done[0];
    if (!s) return hide("news"); let A = s.who && s.who.t ? s.who : null; if (A){ try { const m = await get("game", s.x.g, 300e3, s.x.id), all = (m.leaders || []).concat((m.box && m.box.away) || [], (m.box && m.box.home) || []), p = all.find(q => q.id === A.id && q.num); A = p ? Object.assign({}, A, {num:p.num}) : null; } catch (_) { A = null; } }
    try { await document.fonts.load("800 40px 'Saira Condensed'"); } catch (_) {}
    const dyed = AR.dye(h("div", "ppr__pic", A ? ART.jersey(A.t, A.num || "", s.x.g, last(A.name)) : ART.mark(s.w.t, s.x.g)), s.w.t, s.x.g);
    $("paper").replaceChildren(h("div", "ppr", h("div", "ppr__in", h("div", "ppr__w", h("div", "ppr__top", el("span", null, new Intl.DateTimeFormat("en-US", {weekday:"long", month:"long", day:"numeric"}).format(new Date(t))), el("span", null, "Price: free")),
      h("strong", "ppr__name", el("small", null, "The Daily"), " ", el("b", null, "Exile")), splash(s.head), h("div", "ppr__b", dyed, h("div", "ppr__c", el("b", null, s.sub), el("span", null, s.joke), ...done.slice(1, 3).map(o => el("span", "ppr__s", o.head))))))));
  }

  /* ================= the table ================= */
  function crew(){
    const say = ["Over. Trust me.", "Who let Jake pick?", "I faded you."], who = ["maya", "jake", "priya", "theo", "dre", "nico"], mood = ["smug", "panic", "happy", "hope", "happy", "smug"], t = $("table");
    t.append(h("div", "tb", el("i", "tb__glow"), ...who.map((w, i) => { const g = h("span", "tb__g tb__g--" + (i + 1), STK.guy(mood[i], w)); if (i < 3) g.append(el("span", "tb__say tb__say--" + (i + 1), say[i])); return g; }), h("span", "tb__top", el("i"), h("span", "tb__cup", STK.trophy())), h("span", "tb__you", ico("plus"), el("b", null, "You")))); play(t);
  }

  /* ================= somebody who is back ================= */
  const ID = p => ({id:p.id, name:p.name, avatar:p.avatar, me:p.me});
  function top(me){
    const l = me.level, to = l.next ? Math.min(1, (me.xp - l.at) / (l.next - l.at)) : 1, bar = h("span", "meter", el("i")); bar.style.setProperty("--v", "0%"); setTimeout(() => bar.style.setProperty("--v", Math.max(3, to * 100) + "%"), 120); const f = me.flame && me.flame.days || 0, fl = link("/me", "me__n", STK.flame(Math.max(1, f)), h("span", null, el("b", "n", String(f)), el("small", null, f === 1 ? "day" : "days"))), co = link("/slips", "me__n", STK.coin(), h("span", null, el("b", "n", AR.num(me.coins)), el("small", null, "coins"))); if (!f) fl.classList.add("is-off");
    const a = link("/me", "me__a", h("span", "me__s", STK.level(l.n)), h("span", "me__t", h("span", "me__l", el("b", null, l.name), el("small", null, l.next ? AR.num(l.next - me.xp) + " xp to go" : "The top")), bar)); a.setAttribute("aria-label", "Level " + l.n + ", " + l.name + ". " + (l.next ? AR.num(l.next - me.xp) + " xp to the next one." : "") + " Your page"); fl.setAttribute("aria-label", f ? "You have played " + AR.plural(f, "day") + " in a row" : "No flame yet"); co.setAttribute("aria-label", AR.num(me.coins) + " coins. Open slips"); $("me").replaceChildren(a, fl, co);
  }
  const at = g => "/knockout?league=" + (g === "nba" ? "nba" : "nfl");      /* always said: /knockout remembers the last one looked at */
  const lineOf = (b, id) => b.lines.find(l => l.id === id);
  const said1 = (b, p) => { const l = lineOf(b, p.l); if (!l) return ""; return l.kind === "spread" ? AR.say(l, p.s) : last(l.who) + (p.s === "a" ? " over " : " under ") + l.line; };
  /* what one knockout wants from this player right now: {rank: how badly, node} or null */
  function stand(d, g){
    const b = d.board, G0 = d.group, me = d.me, name = b && b.name; if (!me) return null; if (!b || !G0) return b && !(me.picks || []).length ? notyet(d, g, null) : null;
    const now = AR.now(), rows = G0.rows || [], mine = rows.concat(G0.exile || []).find(r => r.me) || {picks:[]}, on = now >= Date.parse(b.first_at), shut = now >= Date.parse(b.shut_at || b.last_at), has = (me.picks || []).length > 0, inn = G0.state !== "out", past = now - Date.parse(b.last_at) > 40 * 3600e3;
    if (G0.counted || b.status === "final") return past ? null : over(d, g);
    if (!has && !shut) return notyet(d, g, G0);
    if (!has) return null;
    if (on && inn && G0.chance !== null && G0.chance !== undefined && G0.chance >= .3) return danger(d, g);
    /* in and calm: his three, how they stand, who is still missing */
    const pics = me.picks.map(p => { const l = lineOf(b, p.l), hit = (mine.picks || []).find(x => x.l === p.l); if (!l) return null; const n = AR.dye(h("span", "mi__p" + (hit && hit.hit === 1 ? " is-hit" : hit && hit.hit === 0 ? " is-miss" : ""), l.kind === "prop" && l.card ? ART.jersey(l.card.t, l.card.n, g) : ART.mark(AR.view(l).mine || AR.view(l).t[0], g), h("i", null, hit && hit.hit === 1 ? ico("check") : hit && hit.hit === 0 ? ico("x") : AR.mark(l, p.s))), AR.view(l).mine || AR.view(l).t[0], g); n.title = said1(b, p); return n; });
    const hits = mine.hits || 0, slow = (G0.waiting || []).slice(0, 2), t = el("b", "n"); const n = link(at(g), "job job--in", h("span", "job__t", el("b", null, on ? (inn ? AR.pct(G0.chance || 0) + " chance of exile" : hits + " of 3 hit") : G0.name), h("small", null, on ? (inn ? hits + " of 3 hit so far." : "The best score in exile gets back in.") : h("span", null, "Starts in ", AR.count(t, b.first_at)))), h("span", "job__p", ...pics), ico("next"));
    const box = [n]; if (!on && slow.length){ const poke = AR.btnIco("send", "Poke " + slow.join(" and "), "btn btn--ghost btn--small", () => EX.share({text:(slow.length > 1 ? slow.join(" and ") + ", you" : slow[0] + ", you") + " still have to pick 3. Don't get exiled.", url:location.origin + "/knockout?code=" + (G0.code || "")})); box.push(poke); }
    return {rank:on ? 3 : 4, say:on ? (inn ? "Safe for now." : "Win your way back.") : "Your 3 are in.", nodes:box};
  }
  const faces = (list, mood, max) => h("span", "guys", ...list.slice(0, max || 6).map(p => AR.guy(ID(p), mood)));
  function danger(d, g){
    const G0 = d.group, b = d.board, sure = AR.pct(G0.chance), rows = G0.rows.slice().sort((x, y) => (x.chance || 0) - (y.chance || 0)), cut = Math.max(0, rows.length - G0.cut), r = G0.root, l = r && lineOf(b, r.l), big = el("b", "boss__n n", sure); if (!CALM) AR.roll(big, 0, G0.chance * 100, v => Math.round(v) + "%");
    const row = h("div", "ln", ...rows.flatMap((p, i) => { const x = h("span", "ln__g" + (i >= cut ? " is-under" : "") + (p.me ? " is-me" : ""), AR.guy(ID(p), i >= cut ? "panic" : i ? "happy" : "smug"), el("small", null, p.me ? "You" : AR.first(p.name))); return i === cut ? [el("i", "ln__x"), x] : [x]; })); row.setAttribute("role", "img"); row.setAttribute("aria-label", "Safe: " + (AR.names(rows.slice(0, cut).map(p => p.me ? "you" : p.name)) || "nobody") + ". Under the red line: " + AR.names(rows.slice(cut).map(p => p.me ? "you" : p.name)) + ".");
    const help = l ? h("div", "root", AR.dye(h("span", "root__a", l.kind === "prop" && l.card ? ART.jersey(l.card.t, l.card.n, g) : ART.mark(AR.view(l).mine || AR.view(l).t[0], g)), AR.view(l).mine || AR.view(l).t[0], g), h("span", "root__t", h("b", null, "Root for " + said1(b, r)), h("small", null, l.now && l.now.v !== null && l.now.v !== undefined ? l.now.v + " " + AR.stat(l.what) + " so far. " + EX.clock(l.now.clock) : AR.short(l.starts), ". A hit makes it " + AR.pct(r.hit) + "."))) : null;
    return {rank:0, lead:true, title:"Trouble", nodes:[h("div", "boss boss--red", h("div", "boss__h", big, h("h1", "boss__s", "chance you get ", el("em", null, "exiled"))), row, help, link(at(g), "btn is-go btn--loud btn--wide", "Watch the line"))]};
  }
  function notyet(d, g, G0){
    const b = d.board, all = G0 ? G0.rows.concat(G0.exile || []) : [], inn = all.filter(r => r.picked && !r.me), out = G0 && G0.state === "out", t = el("b", "n"), men = b.lines.filter(l => prop(l) && open(l)).sort((x, y) => rank(x.who) - rank(y.who)).slice(0, 3), left = Date.parse(b.shut_at || b.first_at) - AR.now();
    const H = h("h1", "boss__q"); AR.loud(H, out ? "Pick 3. Leave exile." : inn.length > 1 ? inn.length + " picked. You didn't." : inn.length ? inn[0].name + " picked. You didn't." : "You didn't pick yet.");
    return {rank:1 + Math.min(.9, left / 864e6), lead:true, nodes:[h("div", "boss boss--go", h("div", "boss__sh", ...men.map((l, i) => { const x = h("span", null, ART.jersey(l.card.t, l.card.n, g, last(l.who))); x.style.setProperty("--i", i); return x; })), H, h("p", "boss__c", ico("clock"), h("span", null, b.name + " locks in ", AR.count(t, b.first_at))), inn.length > 1 ? h("p", "boss__who", faces(inn, "smug"), h("span", null, AR.names(inn.map(p => AR.first(p.name)), 3) + (inn.length > 1 ? " are in" : " is in"))) : null, h("div", "boss__b", link(at(g), "btn is-go btn--loud", "Make my 3 picks"), surprise(b, g)))]};
  }
  function over(d, g){
    const G0 = d.group, r = G0.result || {}, won = r.champion, mine = G0.rows.concat(G0.exile || []).find(x => x.me) || {}, iWon = mine.how === "win", outNow = mine.now === "out" || G0.state === "out", nx = d.next;
    const T = iWon ? "You won it all." : won ? won + " won it all." : mine.how === "cut" ? "You got exiled." : mine.how === "back" ? "You're back in." : outNow ? "Still in exile." : "You survived.", names = AR.names((r.cut || []).filter(n => n !== mine.name)), sub = won ? (nx ? "A new run starts " + nx.name + "." : "What a run.") : mine.how === "cut" ? "Best score in exile gets back in." : names ? names + " got exiled." : "Nobody left.";
    return {rank:mine.how === "cut" ? 1.5 : 3.5, say:T, nodes:[link(at(g), "job job--end" + (iWon ? " is-gold" : mine.how === "cut" ? " is-red" : ""), h("span", "job__s", iWon ? STK.trophy() : AR.guy({id:mine.id || "me", avatar:mine.avatar}, mine.how === "cut" ? "sad" : outNow ? "hope" : "smug")), h("span", "job__t", el("b", null, won ? (iWon ? "Frame it." : "What a run.") : names ? names + (mine.how === "cut" ? " went with you" : (r.cut || []).length > 1 ? " are out" : " is out") : "Everybody made it"), el("small", null, (won ? sub : mine.how === "cut" ? sub : "") + (nx && !won ? " " + nx.name + " opens " + AR.short(nx.opens) + "." : ""))), ico("next"))]};
  }
  /* three taps for somebody who can not decide. They land on /knockout as a draft, nothing is in until it is locked there */
  function surprise(b, g){
    const roll = () => { const seen = new Set(), l = AR.shuffle(b.lines.filter(open)).filter(x => { const k = x.kind === "prop" ? x.who : x.game + x.kind; return !seen.has(k) && seen.add(k); }).slice(0, 3); return l.map(x => ({l:x, s:Math.random() < .5 ? "a" : "b"})); };
    const show = () => { const p = roll(); if (p.length < 3) return go(); const cards = h("div", "roll", ...p.map(({l, s}, i) => { const v = AR.view(l), n = AR.dye(h("span", "roll__c", l.kind === "prop" && l.card ? ART.jersey(l.card.t, l.card.n, g, last(l.who)) : ART.mark(v.mine || v.t[0], g), AR.big("roll__n", l.kind === "prop" ? last(l.who) : v.last), h("b", "roll__s", AR.word(l, s), AR.mark(l, s)), el("small", null, l.kind === "spread" ? l.what : l.line + " " + AR.stat(l.what))), v.mine || v.t[0], g); n.style.setProperty("--i", i); return n; }));
      AR.buzz([10, 30, 10]); AR.sheet("Here's your 3", cards, h("div", "roll__b", btn("Looks good", "btn is-go btn--loud btn--wide", () => { AR.store.set(DRAFT(g), {b:b.id, picks:p.map(x => ({l:x.l.id, s:x.s})), guess:null}); try { sessionStorage.setItem(KEY, JSON.stringify({b:b.id, l:p[0].l.id, s:p[0].s})); } catch (_) {} AR.league(g); location.href = at(g); }), AR.btnIco("dice", "Roll again", "btn btn--ghost btn--wide", show)), el("p", "form__fine", "Nothing is locked yet. You do that on the next page.")); };
    return AR.btnIco("dice", "Surprise me", "btn btn--ghost btn--loud", show);
  }
  /* slips that are still open: every shirt with how it stands */
  function slips(s){
    const a = (s.open || []).filter(x => x.picks && x.picks.length); if (!a.length) return null; const hot = x => x.picks.some(p => p.now && p.now.state === "in");
    a.sort((x, y) => hot(y) - hot(x)); const one = x => { const up = x.picks.filter(p => p.hit === 1).length, on = hot(x); return link("/slips", "slp", h("span", "slp__h", h("span", null, on ? el("i", "livedot") : null, on ? "Live slip" : "Open slip"), h("b", "n", AR.num(x.win), STK.coin())), h("span", "slp__p", ...x.picks.slice(0, 6).map(p => AR.dye(h("span", "slp__s" + (p.hit === 1 ? " is-hit" : p.hit === 0 ? " is-miss" : ""), p.t ? (p.kind === "prop" || p.num ? ART.jersey(p.t, p.num, p.league) : ART.mark(p.t, p.league)) : ART.mark((p.teams || [])[0] || "", p.league), h("i", null, p.hit === 1 ? ico("check") : p.hit === 0 ? ico("x") : ico(p.s === "a" ? "up" : "down"))), p.t || (p.teams || [])[0], p.league))), h("span", "slp__f", el("b", "n", up + " of " + x.picks.length), " hit so far")); };
    const r = h("div", "rail rail--slips", ...a.slice(0, 6).map(one)); if (a.length === 1) r.classList.add("is-one"); return {rank:2, nodes:[r]};
  }
  async function back(){
    if (ripped) $("back").after($("three"), $("live"), $("packs")); else $("back").after($("three"), $("packs"), $("live")); $("crew").after($("week"));
    /* two columns on a laptop: what needs doing on the left, today's three on the right. Nothing big to do: then the pack goes on the left too */
    const box = $("now"), L = el("div", "now__l"), R = el("div", "now__r"), hd = $("three").querySelector(".three__hd"), bag = $("packs"), spot = document.createComment(""); let me = null, H = null; bag.before(spot);
    const side = () => { const two = WIDE.matches && L.querySelector(":scope > :not(#packs)"); if (two) R.append(hd, $("threes")); else $("three").prepend(hd, $("threes")); if (two && H) L.append(bag); else if (bag.parentElement === L) spot.after(bag); }; L.append(...box.children); box.append(L, R); side(); WIDE.addEventListener("change", side);
    const inn = await EX.token().catch(() => null), jobs = [];
    AR.arcade("me").then(m => { me = m; top(m); games(m); }).catch(() => { hide("me"); games(null); });
    const done = await Promise.all([inn ? EX.call("knockout", {action:"load"}, true).then(d => stand(d, "nfl")).catch(() => null) : null, inn ? EX.call("knockout", {action:"load", sport:"nba"}, true).then(d => stand(d, "nba")).catch(() => null) : null, AR.arcade("slips").then(slips).catch(() => null), inn ? null : boards().then(guest).catch(() => null)]);
    done.forEach(j => { if (j) jobs.push(j); }); if (inn && !done[0] && !done[1]){ const g = await boards().then(guest).catch(() => null); if (g) jobs.push(g); } jobs.sort((a, b) => a.rank - b.rank);
    if (!jobs.some(j => j.lead)){ const n = me && me.me && me.me.name, first = jobs.find(j => j.say); H = h("h1", "hey"); AR.loud(H, first ? first.say : n ? "Good to see you, " + AR.first(n) + "." : "There you are."); }
    else { let first = true; jobs.forEach(j => { if (j.lead && !first) j.nodes.forEach(n => n.querySelectorAll("h1").forEach(x => { const y = el("h2", x.className); y.append(...x.childNodes); x.replaceWith(y); })); if (j.lead) first = false; }); }
    L.replaceChildren(...jobs.flatMap(j => j.nodes)); if (H) box.prepend(H); side(); const r = box.querySelector(".rail--slips"); if (r) arrows(r); if (jobs[0] && jobs[0].rank === 0) document.body.classList.add("in-danger");
  }
  /* played here before, but no login: the board is up and nobody holds their seat */
  function guest(list){
    const b = list.filter(x => x.knockout !== false && x.status !== "final" && x.lines.filter(open).length > 2).sort((x, y) => Date.parse(x.first_at) - Date.parse(y.first_at))[0]; if (!b) return null; const mine = draft(b).picks.length, d = {board:b}, j = notyet(d, b.league, null), H = j.nodes[0].querySelector("h1"); H.replaceChildren(); AR.loud(H, mine >= 3 ? "Lock in your 3." : mine ? "Your 3 are not done." : "Pick 3. Don't get exiled."); return j;
  }

  /* ================= start ================= */
  /* what is out of view lies still, the blinking stickers of the kit too */
  const rest = new IntersectionObserver(e => e.forEach(x => x.target.classList.toggle("off", !x.isIntersecting)), {rootMargin:"120px 0px"}); document.querySelectorAll(".st>section").forEach(n => rest.observe(n));
  const ripped = locker(); if (been) back(); else { stage(); hero(); near($("three"), () => AR.arcade("me").then(games).catch(() => games(null))); }
  strip(); near($("week"), week); near($("packs"), pack); near($("hot").previousElementSibling, hot, 700); near($("hot").previousElementSibling, best, 700); near($("news"), () => news().catch(() => hide("news"))); near($("crew"), crew);
})();
