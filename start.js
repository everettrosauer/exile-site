/* The home page. Somebody new gets the pitch and the game itself: stars standing on a red line in a stadium at night, one of them always about
   to drop, and real men from today's board, one after the other. Over or under, three times, right here: every pick goes into the draft /knockout
   opens with (AR.store "ko_picks", for the NBA "ko_picks_nba"), and after the third one that page is next, where they are locked in.
   Somebody who is back (logged in, or has played on this device) gets a home for the day: the stories, what is going on right now (worst news
   first), a short list for today that gets checked off, and one thing for the chat, another one every day. Below that both see the same.
   Every part asks for its own data when it comes near the screen, and goes away quietly when there is none. Nothing moves out of view. */
(function(){
  "use strict";
  if (AR.store.get("calm")){ document.documentElement.classList.add("calm"); try { Object.defineProperty(AR.CALM, "matches", {value:true, configurable:true}); } catch (_) {} }      /* "Reduced effects" on /me */
  const {$, el} = EX, {h, btn, ico} = AR, root = document.documentElement, CALM = AR.CALM.matches, WIDE = matchMedia("(min-width:1000px)"), been = root.classList.contains("been"), BOTH = ["nfl", "nba"];
  const link = (to, cls, ...k) => { const a = h("a", cls, ...k); a.href = to; return a; }, wait = ms => new Promise(ok => setTimeout(ok, ms)), last = n => { const p = String(n).split(" "); return (p.length > 2 && /^(Jr|Sr|I{2,3}|IV|V)\.?$/.test(p[p.length - 1]) ? p.slice(1, -1) : p.slice(1)).join(" ") || n; };
  /* draws a part when it comes near. ahead: only drawing, nothing to ask for. Those are also drawn one by one while somebody still looks at the top and the phone has nothing to do, so the first long scroll is smooth */
  const early = [], near = (n, fn, m, ahead) => { if (!n) return; let gone = false; const go = () => { if (gone) return; gone = true; o.disconnect(); fn(); }, o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) go(); }, {rootMargin:(m === undefined ? 420 : m) + "px 0px"}); o.observe(n); if (ahead) early.push(go); };
  const ahead = () => { if (!window.requestIdleCallback) return; const one = () => { const f = early.shift(); if (f){ f(); setTimeout(() => requestIdleCallback(one), 60); } }; setTimeout(() => requestIdleCallback(one), 900); };
  /* fn(true) when n is on the screen and the page is looked at, fn(false) when not */
  const watch = (n, fn) => { let there = false, on = null; const say = () => { const v = there && !document.hidden; if (v !== on){ on = v; fn(v); } }; new IntersectionObserver(e => { there = e[e.length - 1].isIntersecting; say(); }, {threshold:.12}).observe(n); document.addEventListener("visibilitychange", say); };
  const play = n => watch(n, v => n.classList.toggle("mv", v));
  /* when the phone has a moment, and at the latest soon */
  const calmly = (fn, ms) => window.requestIdleCallback ? requestIdleCallback(() => fn(), {timeout:ms || 1200}) : setTimeout(fn, 120);
  const hide = id => { const n = $(id); if (n) n.hidden = true; };
  const get = (a, g, fresh, id) => AR.api(a, id ? {league:g, id} : {league:g}, fresh || 60e3), both = (a, fresh) => Promise.all(BOTH.map(g => get(a, g, fresh).catch(() => null)));
  /* the league somebody picked, here or on another page. It goes first in everything below. Nobody has picked yet: null, and the page shows both */
  const MINE = [EX.q.get("league"), AR.store.get("league")].find(x => BOTH.includes(x)) || null, mineFirst = (x, y) => MINE ? (y === MINE) - (x === MINE) : 0, NAME = {nfl:"NFL", nba:"NBA"};
  /* when does the next knockout board of a league open? {name, opens} or null */
  const next = g => EX.call("knockout", Object.assign({action:"load"}, g === "nba" ? {sport:"nba"} : null), true).then(d => d && d.next && Date.parse(d.next.opens) > AR.now() ? d.next : null).catch(() => null);
  const back_ = nx => !nx ? "" : AR.day(Date.parse(nx.opens)) === AR.day() ? " It opens at " + AR.time(nx.opens) + "." : /^Week|round|Bowl/i.test(nx.name) ? " " + nx.name + " opens " + AR.short(nx.opens) + "." : " Back on " + nx.name + ".";
  const zip = (a, b) => { const out = []; for (let i = 0; i < Math.max(a.length, b.length); i++){ if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); } return out; };

  /* the best known men, best first: only used to choose who to show from a board. Nobody here has to be on it */
  const FAME = "Patrick Mahomes,Josh Allen,LeBron James,Stephen Curry,Luka Doncic,Dak Prescott,Joe Burrow,Nikola Jokic,Giannis Antetokounmpo,Lamar Jackson,Jalen Hurts,Travis Kelce,Kevin Durant,Shai Gilgeous-Alexander,Victor Wembanyama,Justin Jefferson,Ja'Marr Chase,Saquon Barkley,Jayson Tatum,Christian McCaffrey,CeeDee Lamb,Anthony Edwards,Jared Goff,Jalen Brunson,Jahmyr Gibbs,Brock Purdy,Bijan Robinson,Devin Booker,Derrick Henry,Justin Herbert,C.J. Stroud,Matthew Stafford,Jordan Love,Caleb Williams,Jayden Daniels,Cooper Flagg,James Harden,Anthony Davis,Amon-Ra St. Brown,Puka Nacua,Tyrese Maxey,Donovan Mitchell,Kyrie Irving,Baker Mayfield,Trevor Lawrence,Drake Maye,Jaylen Brown,Cade Cunningham,George Kittle,Jonathan Taylor,Josh Jacobs,Karl-Anthony Towns,Jamal Murray,Ja Morant,Zion Williamson,LaMelo Ball,Damian Lillard,Trae Young,Kawhi Leonard,Paolo Banchero,Bo Nix,Kirk Cousins,Mike Evans,Stefon Diggs,George Pickens,Jaxon Smith-Njigba,Brock Bowers,Trey McBride,Malik Nabers,A.J. Brown,Tyreek Hill,Davante Adams,Tee Higgins,Nico Collins,De'Aaron Fox,Alperen Sengun,Tyler Herro,Austin Reaves,Julius Randle,Joel Embiid,Pascal Siakam,Brandon Ingram,Chris Olave,Zay Flowers,James Cook III,Kyler Murray,Sam Darnold,Bryce Young,Geno Smith,Kenneth Walker III,Breece Hall,Tony Pollard,Chuba Hubbard".split(","), rank = n => { const i = FAME.indexOf(n); return i < 0 ? 999 : i; };
  const FIRST = [["KC", "15", "nfl", "Mahomes"], ["LAL", "77", "nba", "Doncic"], ["BUF", "17", "nfl", "Allen"], ["GS", "30", "nba", "Curry"], ["CIN", "1", "nfl", "Chase"], ["DEN", "15", "nba", "Jokic"], ["DET", "0", "nfl", "Gibbs"], ["MIA", "7", "nba", "Antetokounmpo"]];

  /* ---------- today's boards: the hero, and a second try a little later for somebody whose phone was slow */
  let boardsP = null; const boards = () => boardsP || (boardsP = EX.call("knockout", {action:"lines"}, true).then(d => { if (d.now) AR.skew = Math.abs(Date.parse(d.now) - Date.now()) > 90e3 ? Date.parse(d.now) - Date.now() : 0; return (d.boards || []).map(b => Object.assign(b, {lines:b.lines || [], more:b.more || []})); }).catch(e => { boardsP = null; throw e; }));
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
    const there = spots.filter((s, i) => s.n.offsetWidth && i !== kept), order = [3, 0, 2, 1, 4], s = spots[order[turn++ % 5]], v = there.includes(s) ? s : there[turn % there.length]; if (!v){ busy = false; return; }
    v.n.classList.add("is-scared"); await wait(1150);
    v.n.classList.replace("is-scared", "is-open"); const i = spots.indexOf(v); [i - 1, i + 1].forEach(k => { if (spots[k]) spots[k].s.animate([{transform:"none"}, {transform:"translateY(-13%) rotate(" + (k < i ? -5 : 5) + "deg)"}, {transform:"none"}], {duration:420, delay:120, easing:"ease-out"}); });
    const down = v.s.animate([{transform:"none", easing:"cubic-bezier(.3,.9,.6,1)"}, {transform:"translateY(-10%) rotate(-3deg)", offset:.2, easing:"cubic-bezier(.6,0,.9,.55)"}, {transform:"translateY(105%) rotate(16deg) scale(.94)", opacity:1, offset:.66, easing:"linear"}, {transform:"translateY(215%) rotate(34deg) scale(.8)", opacity:0}], {duration:900, fill:"forwards"});
    await wait(520); v.n.classList.add("is-gone"); await wait(1350); v.n.classList.remove("is-gone"); await wait(200); v.n.classList.remove("is-open");
    const up = new Set(spots.map(s => s.who[3])), n = queue.findIndex(q => !up.has(q[3])), next = n < 0 ? v.who : queue.splice(n, 1)[0]; if (next !== v.who) queue.push(v.who); put(v, next); down.cancel();
    v.s.animate([{transform:"translateY(-46vh) rotate(-8deg)", opacity:0}, {opacity:1, offset:.3}, {transform:"translateY(0) scale(1.06,.92)", offset:.62, easing:"ease-out"}, {transform:"translateY(-12%) rotate(1deg)", offset:.8, easing:"ease-in"}, {transform:"none"}], {duration:720, easing:"cubic-bezier(.5,0,.9,.6)", fill:"backwards"});
    await wait(700); busy = false; if (stageOn) again(2100);
  }

  /* ---------- the game itself: three real men, one after the other ---------- */
  const ASK = {"passing yards":n => "Will he throw for more than " + n + " yards?", "rushing yards":n => "Will he run for more than " + n + " yards?", "receiving yards":n => "Will he catch for more than " + n + " yards?", "rushing + receiving yards":n => "More than " + n + " yards, on the ground and in the air?", catches:n => "Will he catch more than " + n + "?", "TD passes":n => "Will he throw " + (n + 1) + " touchdowns or more?", points:n => "Will he score more than " + n + "?", rebounds:n => "Will he grab more than " + n + " rebounds?", assists:n => "Will he hand out more than " + n + " assists?", threes:n => "Will he hit more than " + n + (n === 1 ? " three?" : " threes?"), "points + rebounds + assists":n => "Will all three add up to more than " + n + "?"};
  /* the draft /knockout opens with, one for each sport. A pick made here goes in, and what was there on the same board stays */
  const DRAFT = g => "ko_picks" + (g === "nba" ? "_nba" : ""), draft = b => { const d = AR.store.get(DRAFT(b.league)); return d && d.b === b.id && Array.isArray(d.picks) ? d : {b:b.id, picks:[], guess:null}; };
  /* A day between two knockouts still has real games. The same three taps then make a slip with free coins: /slips opens with it ("slips_tray", its own list of picks). A slip needs two games, so never three men of one game */
  const TRAY = "slips_tray", coins = () => !!board && board.knockout === false, tray = () => AR.store.get(TRAY) || {}, his = b => p => Array.isArray(p) && String(p[0]).startsWith(b.id + ".");
  const tonight = list => list.filter(b => b.knockout === false && b.status !== "final").map(b => Object.assign({}, b, {lines:b.lines.concat(b.more)})).filter(b => new Set(b.lines.filter(l => prop(l) && open(l)).map(l => l.game)).size > 1).sort((x, y) => mineFirst(x.league, y.league) || Date.parse(x.first_at) - Date.parse(y.first_at))[0] || null;
  const keep = () => { if (coins()){ const o = tray(); return AR.store.set(TRAY, {p:(o.p || []).filter(p => !his(board)(p)).concat(mine.map(p => [board.id + "." + p.l.id, p.s])), stake:o.stake || 100}); } const d = draft(board); d.picks = mine.map(p => ({l:p.l.id, s:p.s})); AR.store.set(DRAFT(board.league), d.picks.length ? d : null); };
  let board = null, line = null, mine = [], hold = false;
  /* plays Penny without an account (knockout.js keeps those three in "ko_guest"): nothing to lock in here, only the way to the score */
  const vsPenny = () => { const g = board && !coins() && AR.store.get("ko_guest" + (board.league === "nba" ? "_nba" : "")); return !!g && g.b === board.id && (g.picks || []).length > 2 && g.picks.every(p => { const l = board.lines.find(x => x.id === p.l); return !l || !open(l) || mine.some(x => x.l === l && x.s === p.s); }); };
  async function hero(){
    $("how20").append(STK.guy("panic", "Jake"));      /* the way into /how, for somebody who has never made a pick */
    seats(); $("how").addEventListener("click", () => { $("week").scrollIntoView({behavior:CALM ? "auto" : "smooth", block:"start"}); $("week-h").focus({preventScroll:true}); });
    let list; try { list = await boards(); } catch (_) { return plain(); }
    const men = list.flatMap(b => b.lines.concat(b.more).filter(l => prop(l) && open(l)).map(l => ({l, b}))).sort((x, y) => rank(x.l.who) - rank(y.l.who)), star = b => Math.min(1e4, ...b.lines.filter(l => prop(l) && open(l)).map(l => rank(l.who))), sunday = b => b.league === "nfl" && b.lines.some(l => open(l) && AR.day(Date.parse(l.starts)) === AR.day()) ? 0 : 1;
    /* the board where something is picked already, else football on a day with football, else the one with the best known man */
    const main = list.filter(b => b.knockout !== false && b.status !== "final" && b.lines.filter(open).length > 2).sort((x, y) => mineFirst(x.league, y.league) || sunday(x) - sunday(y) || star(x) - star(y)); board = main.find(b => draft(b).picks.length) || main[0]; if (!board && !list.find(up_)) board = tonight(list); if (!board) return quiet(list.find(up_)); clock(board);
    /* a day for coins: then the line under the headline says what these three are for */
    if (coins()){ const s = document.querySelector(".pitch .sub"); if (s) s.textContent = "Free game for your group chat. Tonight all 3 right pays " + 100 * ((AR.PAYS || {})[3] || 6) + " free coins."; }
    /* their league has no board right now: say so, and say when it is back */
    if (MINE && board.league !== MINE && !coins()){ const s = document.querySelector(".pitch .sub"), say = nx => s.textContent = "No " + NAME[MINE] + " knockout right now." + back_(nx) + (nx ? " " + NAME[board.league] + " until then." : " Here is the " + NAME[board.league] + " one."); say(null); next(MINE).then(say); }
    mine = (coins() ? (tray().p || []).filter(his(board)).map(p => ({l:p[0].slice(board.id.length + 1), s:p[1]})) : draft(board).picks).map(p => ({l:board.lines.find(l => l.id === p.l), s:p.s})).filter(p => p.l && open(p.l)).slice(0, 3);
    /* tonight's own stars take over from the fixed ones, one team each */
    const seen = new Set(), up = men.filter(m => { const k = m.b.league + m.l.card.t; if (seen.has(k) || rank(m.l.who) > 900) return false; seen.add(k); return true; }).slice(0, 10).map(m => [m.l.card.t, m.l.card.n, m.b.league, last(m.l.who)]);
    seats(); deal(); if (line && prop(line)){ const me = [line.card.t, line.card.n, board.league, last(line.who)]; kept = 2; queue = up.filter(x => x[3] !== me[3]).concat(queue).slice(0, 9); swap(spots[2], me); }
  }
  const swap = (s, who) => { if (!s || !who || s.who[3] === who[3]) return; if (CALM || !s.s.animate) return put(s, who); const a = s.s.animate([{transform:"none"}, {transform:"scaleX(0)"}], {duration:170, easing:"ease-in", fill:"forwards"}); a.onfinish = () => { put(s, who); a.cancel(); s.s.animate([{transform:"scaleX(0)"}, {transform:"scaleX(1.08)", offset:.7}, {transform:"none"}], {duration:300, easing:"ease-out"}); }; };
  const key = l => l.kind === "prop" ? l.who : l.id;
  /* the next one, best known first, until there are three */
  function deal(fresh){
    const has = new Set(mine.map(p => key(p.l))), been_ = l => coins() && mine.some(p => p.l.game === l.game) ? 1 : 0; line = mine.length > 2 || vsPenny() ? null : board.lines.filter(l => open(l) && !has.has(key(l))).sort((x, y) => been_(x) - been_(y) || (prop(y) ? 1 : 0) - (prop(x) ? 1 : 0) || rank(x.who) - rank(y.who))[0]; if (!line) return full(fresh);
    const had = $("pitch-card").contains(document.activeElement), c = card(null); if (!fresh) return; if (!CALM && c.animate) c.animate([{transform:"translateX(46px) rotate(2deg)", opacity:0}, {transform:"none", opacity:1}], {duration:260, easing:"cubic-bezier(.2,.9,.3,1)"}); if (had) c.querySelector(".kb").focus({preventScroll:true});
  }
  function card(side){
    const c = AR.card(line, {side, pick:take, wide:true}), ask = ASK[line.what]; c.classList.add("pc-on"); if (prop(line)) AR.dye(c, line.card.t, board.league); else if (line.teams && line.teams[0]) AR.dye(c, line.teams[0], board.league); if (line.kind === "prop" && ask) c.querySelector(".kc__go").before(el("p", "pc__ask", ask(Math.floor(line.line))));
    const top = c.querySelector(".kc__top"); if (top) top.removeAttribute("aria-label"); $("pitch-card").replaceChildren(c); return c;
  }
  /* a tap: his shirt flies into the next seat and somebody else steps up. Nobody has to look for anything */
  function take(l, s){
    if (hold) return; hold = true; mine.push({l, s}); AR.buzz(14); keep(); if (!MINE) AR.league(board.league); const had = $("pitch-card").contains(document.activeElement), c = card(s); c.classList.add("is-new"); if (had) c.querySelector(".kb").focus({preventScroll:true});
    seats(l); AR.fly(c.querySelector(".pic .art"), [...$("seats").querySelectorAll(".kslot.is-on")].pop()); setTimeout(() => { hold = false; deal(true); }, CALM ? 420 : 500);
  }
  const go = () => { location.href = coins() ? "/slips?league=" + board.league : at(board && board.league); };
  /* all three are in: the next page is where they get locked, so go there. Somebody who comes back from it finds the button */
  function full(fresh){
    const c = coins(); line = null; if (vsPenny()) return $("pitch-card").replaceChildren(h("div", "plain pan", h("div", "plain__s", STK.penny("smug")), h("div", null, el("h2", null, "You against Penny."), el("p", null, "Your 3 are in. So are hers.")), btn("See how it stands", "btn is-go btn--loud btn--wide", go)));
    $("pitch-card").replaceChildren(h("div", "plain pan", h("div", "plain__s", AR.sticker(c ? "slips" : "knockout")), h("div", null, el("h2", null, c ? "That's a slip." : "That's your 3."), el("p", null, c ? "Hit all 3 and 100 free coins turn into " + 100 * ((AR.PAYS || {})[3] || 6) + "." : "Lock them in, then dare your chat.")), btn(c ? "Put it in" : "Lock them in", "btn is-go btn--loud btn--wide", go))); if (fresh) soon($("pitch-card").querySelector(".btn"));
  }
  /* it goes on by itself, but with time to think: a ring runs down in the button, and "Keep changing" stops it */
  function soon(b){
    let n = 4; const ring = h("span", "go-ring", el("b", "n", "4")), stop = () => { clearInterval(t); ring.remove(); no.remove(); }, no = btn("Keep changing", "linkbtn go-no", () => { stop(); AR.toast("Tap one of your 3 to drop it."); }), t = setInterval(() => { if (!b.isConnected || mine.length < 3) return stop(); if (document.hidden) return; if (--n) ring.firstChild.textContent = n; else { stop(); go(); } }, 1000);
    ring.setAttribute("aria-hidden", "true"); b.append(ring); b.after(no); AR.speak("Going on in 4 seconds. Keep changing stops it.");
  }
  function seats(fresh){
    const n = $("seats"), k = mine.length; n.className = "seats kbar" + (k ? " is-up" : "") + (fresh ? " is-fresh" : ""); $("pitch").classList.toggle("has-one", k > 0);
    AR.tray(n, {picks:mine, need:3, max:3, word:vsPenny() ? "All set" : ["Tap over or under", "2 more", "1 more", "All set"][k], ready:false, go, title:"Your 3", id:"seat-go", fresh, drop:l => { if (hold) return; mine = mine.filter(p => p.l !== l); keep(); seats(); deal(); }});
    n.querySelectorAll(".kslot:not(.is-on)").forEach(x => x.setAttribute("aria-hidden", "true"));
  }
  /* no board, or no line to be had: one button instead of the card */
  function plain(){ const b = link("/knockout", "btn is-go btn--loud btn--wide", "Make your 3 picks"); $("pitch-card").replaceChildren(h("div", "plain pan", h("div", "plain__s", AR.sticker("knockout")), h("div", null, el("h2", null, "Over or under. Three times."), el("p", null, "NFL every weekend. NBA four nights a week.")), b)); hide("seats"); $("seats").style.display = "none"; }
  /* no board at all, a Tuesday without games: one of today's games is the thing to do, and the next board gets a clock */
  const up_ = b => b.knockout !== false && b.status !== "final";      /* a board that is up: when nothing on it is open any more, its games are on */
  /* the picks are locked, but a game is on: play along, that needs no board */
  const along = on => !!on && on.lines.some(l => l.now && l.now.state === "in"), instead = k => { const g = G(k); return link(g.path, "btn is-go btn--loud btn--wide", k === "call" ? "Play along live" : "Play " + g.name); };
  function quiet(on){
    const k = along(on) ? "call" : three()[0], p = el("p", null, AR.rest() || "New ones come up every week."); $("pitch-card").replaceChildren(h("div", "plain pan", h("div", "plain__s", pic(k)), h("div", null, el("h2", null, on ? "The picks are locked." : "Play this while you wait."), p), instead(k), on ? link(at(on.league), "btn btn--ghost btn--wide", "Watch the board") : null)); $("seats").style.display = "none";
    soonest().then(nx => { if (nx) p.replaceChildren((nx.lg === "nba" ? "NBA, " : "") + nx.name + " opens in ", AR.count(el("b", "n"), nx.opens), "."); const j = $("jumbo"), big = el("b", "jumbo__n"); if (nx && j){ AR.count(big, nx.opens); j.replaceChildren(el("span", "jumbo__t", (nx.lg === "nba" ? "NBA, " : "") + nx.name + " opens in"), big); } else if (j && AR.off("nfl")){ big.textContent = AR.off("nfl").replace(/^.* on (\w{3})\w* |\.$/g, "$1 ").trim(); j.replaceChildren(el("span", "jumbo__t", "Football is back on"), big); } });
  }
  const soonest = () => Promise.all(BOTH.map(g => next(g).then(n => n && Object.assign({lg:g}, n)))).then(l => l.filter(Boolean).sort((a, b) => Date.parse(a.opens) - Date.parse(b.opens))[0] || null);
  function clock(b){
    const early = new Date(b.first_at) > AR.now(), end = b.shut_at || b.lines.map(l => l.starts).sort().slice(-3)[0], t = early ? b.first_at : new Date(end) > AR.now() && !b.lines.some(l => l.now && l.now.state === "in") ? end : null, n = el("b"), tag = AR.tag([ico("clock"), early ? "Locks in" : t ? "Last call in" : "Live now", t ? AR.count(n, t) : null]);      /* Friday: the Thursday game is over, the rest is still open */ if (!WIDE.matches) $("pitch-tags").replaceChildren(AR.tag(b.name || "Today", "ice"), tag);
    const j = $("jumbo"); if (j){ const big = el("b", "jumbo__n"); if (t) AR.count(big, t); else big.textContent = "Live"; j.replaceChildren(el("span", "jumbo__t", (b.name || "Tonight") + (early ? " locks in" : t ? ", last call in" : " is on")), big); }
  }


  /* ================= scores ================= */
  let shown = new Map();
  function chip(x){
    const on = x.state === "in", done = x.state === "post", was = shown.get(x.id), side = (s, k) => { const n = el("b", "gm__n n" + (was && was[k] !== s.score ? " is-new" : ""), s.score === null || s.score === undefined || x.state === "pre" ? "" : String(s.score)); if (x.state === "pre"){ n.className = "gm__rec"; n.textContent = s.rec || ""; } return h("span", "gm__r" + (done && !s.win ? " is-low" : ""), ART.mark(s.t, x.g), " ", el("b", "gm__t", s.t), " ", x.poss === s.t && on ? el("i", "gm__p") : null, n); };
    const a = link("/game?id=" + encodeURIComponent(x.id) + "&league=" + x.g, "gm gm--" + x.state, h("span", "gm__h", on ? el("i", "livedot") : null, el("span", null, on ? EX.clockShort(x.clock) : done ? x.clock || "Final" : x.tbd ? "Time to come" : (/^\w{3}/.test(AR.short(x.starts)) && AR.date(x.starts) === AR.date(new Date(AR.now()).toISOString()) ? AR.time(x.starts) : AR.short(x.starts))), STK.ball(x.g)), " ", side(x.away, 0), " ", side(x.home, 1));
    shown.set(x.id, [x.away.score, x.home.score]); return a;
  }
  async function scores(){
    const d = await both("scores", 12e3), all = d.flatMap((r, i) => r ? r.games.map(x => Object.assign({g:BOTH[i]}, x)) : []), t = AR.now(), at = x => Date.parse(x.starts), H = 3600e3;
    const old = [...shown.keys()], seat = x => old.includes(x.id) ? old.indexOf(x.id) : 99, list = all.filter(x => x.state === "in").sort((a, b) => mineFirst(a.g, b.g) || seat(a) - seat(b) || fire(b) - fire(a)).concat(all.filter(x => x.state === "pre" && at(x) < t + 60 * H).sort((a, b) => at(a) - at(b)), all.filter(x => x.state === "post" && at(x) > t - 30 * H).sort((a, b) => at(b) - at(a))).slice(0, 18);
    if (!list.length){ if (!shown.size) hide("live"); return false; }
    day(all.filter(x => x.state === "in")); fit("day"); const up = list.findIndex(x => x.id === onAir); if (up >= 0 && list.length > 3) list.splice(up, 1);      /* it has the big card above */ const r = $("live-rail"), had = r.contains(document.activeElement) ? [...r.children].indexOf(document.activeElement) : -1, x = r.scrollLeft; $("live").hidden = false; const all_ = link("/scores", "gm gm--all", ico("next"), el("b", null, "All scores")), first = shown.size ? list.length : 6; r.replaceChildren(...list.slice(0, first).map(chip), all_); if (first < list.length) calmly(() => { if (all_.parentNode === r){ all_.before(...list.slice(first).map(chip)); arrows(r); } }); r.scrollLeft = x; if (had >= 0 && r.children[had]) r.children[had].focus({preventScroll:true}); arrows(r); return all.some(x => x.state === "in");
  }
  /* while a game is on: the game, and the three things to play while it runs. Stays with its game until that one is over. Their league first, else football, then the closest one */
  let onAir = null;
  /* What stands above "Today" keeps the height it had last time until all of it is here, so the list below does not jump. A small script in index.html sets it before the first picture */
  const tall = (AR.store.get("now_h") || [])[0] === innerWidth ? AR.store.get("now_h")[1] : 0, here = new Set();
  const fit = k => { if (!been || WIDE.matches) return; here.add(k); const n = $("now"), t = $("todo"), d = $("day"), y = x => x.getBoundingClientRect(), all = here.size > 1; n.style.minHeight = all || !tall ? "" : Math.max(0, tall - (d.hidden ? 0 : y(d).height + parseFloat(getComputedStyle(d).marginTop || 0))) + "px";
    if (all && !t.hidden) AR.store.set("now_h", [innerWidth, Math.round(y(t).top - y(n).top - parseFloat(getComputedStyle(t).marginTop || 0))]); };
  /* close and late is worth a look. Nobody calls a drive at halftime */
  const fire = x => { const c = String(x.clock || ""), q = /OT/.test(c) ? 5 : Number((/(\d)(?:st|nd|rd|th)/.exec(c) || [])[1]) || 1; return (/half|delay|suspend/i.test(c) ? -60 : 0) + q * 4 - Math.abs((x.home.score || 0) - (x.away.score || 0)) / (x.g === "nba" ? 1.5 : 1); };
  function day(list){
    const n = $("day"), x = list.find(g => g.id === onAir) || list.sort((a, b) => mineFirst(a.g, b.g) || (a.g === "nba") - (b.g === "nba") || fire(b) - fire(a))[0]; if (!x){ onAir = null; n.hidden = true; return; } onAir = x.id;
    const q = "?id=" + encodeURIComponent(x.id) + "&league=" + x.g, side = (s, c) => AR.dye(h("span", "day__s " + c, ART.mark(s.t, x.g, c === "is-h"), h("span", null, el("small", null, s.t), " ", el("b", "n", String(s.score)))), s.t, x.g), a = link("/game" + q, "day__g", side(x.away, "is-a"), " ", h("span", "day__c", h("span", null, el("i", "livedot"), "Live"), " ", el("b", "n", EX.clockShort(x.clock))), " ", side(x.home, "is-h"));
    if (n.dataset.id === x.id && n.firstChild){ const old = n.querySelector(".day__g"), had = old === document.activeElement; old.replaceWith(a); if (had) a.focus({preventScroll:true}); }
    else { n.dataset.id = x.id; n.replaceChildren(h("div", "day", h("div", "hd", el("h2", null, "Game day"), h("span", "day__p", "Play along")), a, h("div", "day__b", ...["call", "bingo", "squares"].map(k => link(G(k).path + q, "day__k tile--" + k, h("span", null, pic(k)), el("b", null, G(k).name)))))); } n.hidden = false;
  }
  function strip(){ let t = 0, live = false, on = false; const run = async () => { clearTimeout(t); try { live = await scores(); } catch (_) {} if (on) t = setTimeout(run, live ? 20e3 : 60e3); }; run(); const seen = new Set(); ["live", "day"].forEach(id => watch($(id), v => { seen[v ? "add" : "delete"](id); const was = on; on = seen.size > 0; if (on === was) return; clearTimeout(t); if (on) t = setTimeout(run, live ? 15e3 : 45e3); })); }

  /* rails on a laptop get two round buttons, a mouse has no thumb */
  function arrows(r){
    if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return; let box = r.parentElement.classList.contains("railbox") ? r.parentElement : null;
    if (!box){ box = el("div", "railbox"); r.before(box); box.append(r); const mk = (k, d) => { const b = btn("", "rb rb--" + k, () => r.scrollBy({left:d * r.clientWidth * .8, behavior:CALM ? "auto" : "smooth"})); b.append(ico(k)); b.setAttribute("aria-label", d < 0 ? "Scroll back" : "Scroll on"); return b; }; box.append(mk("back", -1), mk("next", 1)); r.addEventListener("scroll", () => edge(box, r), {passive:true}); addEventListener("resize", () => edge(box, r)); }
    edge(box, r);
  }
  const edge = (box, r) => { box.classList.toggle("at-start", r.scrollLeft < 8); box.classList.toggle("at-end", r.scrollLeft + r.clientWidth > r.scrollWidth - 8); };

  /* ================= today's three, and all the games ================= */
  const DAILY = ["mystery", "higher", "path", "wrongguy", "huddle", "grid", "five"], G = k => AR.GAMES.find(g => g.k === k), three = () => { const n = Math.round(Date.parse(AR.day() + "T12:00:00Z") / 864e5) * 3; return [0, 1, 2].map(i => DAILY[(n + i) % DAILY.length]); };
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
  const quick = () => $("threes").replaceChildren(...three().map(k => { const g = G(k); return link(g.path, "big3 tile--" + k, h("span", "big3__s", pic(k)), h("span", "big3__t", el("b", null, g.name), el("small", null, g.text)), el("span", "big3__go", "Play")); }));
  /* four strong ones out of the hall. All the others are in there */
  const four = () => { $("four-all").textContent = "All " + AR.GAMES.length + " games"; $("four-l").replaceChildren(...[...new Set([THAT_DAY[AR.day()], "seven", AR.now() < Date.UTC(2027, 0, 5, 9) ? "sit" : "duel", "vote", "blind"])].filter(k => AR.GAMES.some(g => g.k === k)).slice(0, 4).map(k => AR.tile(G(k), k === "seven" ? {text:"Seven quick games. Last place gets exiled."} : null))); };      /* "sit" until the fantasy finals are over */

  /* ================= the newest game ================= */
  /* Perfect season (/perfect), the machine of its start screen, made of what is here already: ART's shirts and helmets, no file of its own. It plays once, when somebody can see it:
     the lever, the reels, and the men jump out. Football for somebody who has picked football */
  const PERF = {nba:{men:[["MIN", "'04", "Garnett"], ["MIA", "'13", "James"], ["CHI", "'90", "Jordan"], ["LAL", "'00", "O'Neal"], ["GS", "'16", "Curry"]], reel:[["CHI", "'90s", "Bulls"], ["LAL", "'00s", "Lakers"], ["MIA", "'10s", "Heat"], ["GS", "'10s", "Warriors"]]},
    nfl:{men:[["MIN", "'03", "Moss"], ["NE", "'07", "Brady"], ["SF", "'93", "Rice"], ["KC", "'18", "Mahomes"], ["DET", "'97", "Sanders"]], reel:[["SF", "'90s", "49ers"], ["NE", "'00s", "Patriots"], ["GB", "'10s", "Packers"], ["KC", "'20s", "Chiefs"]]}}, NEW = "2027-01-31";      /* the last day it is called new */
  /* the looks are a file of their own (start-machine.css), asked for once the page is there: the first picture does not wait for something further down. An iPhone sometimes says very late that it has a style, so nobody waits long for that */
  let dress = null; const dressed = () => dress || (dress = new Promise(ok => { const l = el("link"); l.rel = "stylesheet"; l.href = "/start-machine.css"; l.onload = ok; l.onerror = () => ["perf", "perf-row"].forEach(hide); document.head.append(l); setTimeout(ok, 900); }));
  const men = (lg, list) => list.map(m => h("span", null, ART.jersey(m[0], m[1], lg, m[2])));
  /* today's run of a league, {w, l}, or null. There is one try a day, and it stays on this phone (the shape is on top of perfect.js) */
  const ranOff = g => { const P = AR.store.get("perfect") || {}, t = (P.today || {})[g], d = t && t.day === AR.day() && (P.done || {})[t.key]; return d && Number.isFinite(d.w) && Number.isFinite(d.l) ? d : null; };
  function perf(){
    const lg = MINE === "nfl" ? "nfl" : "nba", X = PERF[lg], box = $("perf"), fan = $("perf-fan"), [yr, cl] = [...$("perf-win").querySelectorAll(".pfs__s")]; if (AR.day() > NEW) $("perf-new").hidden = true;
    if (lg === "nfl"){ $("perf-w").textContent = "17"; $("perf-say").textContent = "Spin a team and ten years. Take one legend. Do it six times."; $("perf-a").href = "/perfect?league=nfl"; }
    const done = () => { const d = ranOff(lg); if (d){ box.querySelector(".pfs__sign").textContent = d.w + " and " + d.l + " today"; box.querySelector(".pfs__go").textContent = "Dare your chat"; } }; done(); addEventListener("pageshow", e => { if (e.persisted) done(); });
    box.style.setProperty("--c1", ART.team(X.reel[0][0], lg).c1); fan.append(...men(lg, X.men));
    /* a reel is a strip: the one it stops at, the others, and the same one again, where it starts from. So nothing jumps when it begins to roll */
    const strip = CALM ? [X.reel[0]] : X.reel.concat([X.reel[0]]); yr.replaceChildren(...strip.map(r => el("b", "pfs__f", r[1]))); cl.replaceChildren(...strip.map(r => h("span", "pfs__f", ART.mark(r[0], lg), el("b", null, r[2])))); play(box); if (CALM || !fan.animate) return;
    fan.classList.add("is-in"); const from = "translateY(-" + 100 * (strip.length - 1) / strip.length + "%)", o = new IntersectionObserver(e => { if (!e.some(x => x.isIntersecting)) return; o.disconnect(); box.classList.add("is-roll");
      $("perf-lever").firstChild.animate([{transform:"none"}, {transform:"scaleY(-.5)", offset:.36, easing:"cubic-bezier(.3,1.5,.5,1)"}, {transform:"none"}], {duration:760, easing:"ease-in"});
      [yr, cl].forEach((s, i) => s.animate([{transform:from}, {transform:"translateY(1.6%)", offset:.9, easing:"ease-out"}, {transform:"none"}], {duration:950 + i * 420, delay:180, easing:"cubic-bezier(.35,0,.3,1)", fill:"backwards"}));
      setTimeout(() => { box.classList.remove("is-roll"); fan.classList.remove("is-in"); [...fan.children].forEach((n, i) => n.animate([{transform:"translateY(64%)", easing:"cubic-bezier(.2,.7,.4,1)"}, {transform:"translateY(-20%)", offset:.42, easing:"ease-in"}, {transform:"translateY(5%) scale(1.04,.96)", offset:.7, easing:"ease-out"}, {transform:"none"}], {duration:620, delay:[150, 80, 0, 80, 150][i], fill:"backwards"})); }, 1500);
    }, {threshold:.7, rootMargin:"0px 0px -" + (WIDE.matches ? 0 : 84) + "px 0px"}); o.observe($("perf-win"));
  }
  /* the small one, for somebody who is back: today's spins are the same for everybody. Not played, half done, or how it went */
  function perfRow(){
    const live = (AR.store.get("perfect") || {}).live || {}, open = g => !!live["t-" + g] && live["t-" + g].day === AR.day();
    const list = BOTH.slice().sort(mineFirst), lg = list.find(ranOff) || list.find(open) || MINE || "nba", d = ranOff(lg), other = list.find(g => g !== lg), d2 = ranOff(other), full = g => g === "nba" ? "82 and 0" : "17 and 0", rec = x => { const b = el("span", "n", String(x.w)); b.append(" ", el("i", null, "and"), " " + x.l); return b; };
    $("pfr-a").href = "/perfect?league=" + lg; if (!$("pfr-fan").firstChild) $("pfr-fan").append(...men(lg, PERF[lg].men.slice(1, 4))); $("pfr-b").replaceChildren(...(d ? [rec(d), " today"] : [open(lg) ? "You are not done yet" : "Today's spins are in"]));
    $("pfr-p").textContent = d ? !d.l ? "Perfect. Nobody beats that." : d2 ? "In the " + NAME[other] + " it was " + d2.w + " and " + d2.l + "." : "Your chat gets the same spins. Dare them." : open(lg) ? "Your team is waiting for the next man." : "One try. Can you go " + full(lg) + "?"; $("pfr-go").textContent = d ? "Dare" : open(lg) ? "Go on" : "Spin";
  }

  /* ================= what is left today ================= */
  /* three daily games (others every day), the pack, one streak pick. A line that is done says how it went */
  let M = null, RUN = null;
  function todo(){
    const n = $("todo-l"), bag = locker(), live = RUN && RUN.live, last1 = RUN && (RUN.last || [])[0], ran = live || (last1 && last1.at && AR.day(Date.parse(last1.at)) === AR.day() ? last1 : null), run = RUN ? RUN.run || 0 : 0;
    const rows = three().map(k => { const g = G(k), d = doneBy(M, k); return {k, name:g.name, text:d ? d.text || AR.num(d.points) + " points" : g.text, to:g.path, ok:!!d}; });
    rows.push({k:"cards", name:bag.n ? "Your pack" : "Free pack", text:bag.open ? "Ripped. " + AR.plural(bag.n, "card") + " in your locker" : bag.n ? "Five more for your locker" : "Five player cards. Rip it open", to:"/cards", ok:bag.open}, {k:"streak", name:"Streak pick", text:ran ? (ran.who ? last(ran.who) + " " + String(ran.say || "").toLowerCase() : ran.label) + (ran === live ? "" : ran.result === "hit" ? ". Hit" : ran.result === "miss" ? ". Missed" : "") : run ? "You hit " + run + " in a row. One more?" : "One pick. Start a run", to:"/streak", ok:!!ran});
    /* "You set the line" (/lines) keeps score on this phone. Whoever has played it once has it on the list from then on, with the days in a row at stake */
    const gr = AR.store.get("guess_rec"); if (gr && gr.last){ const ok = gr.last === AR.day(), on = AR.day(Date.parse(gr.last + "T12:00:00Z") + 864e5) === AR.day(), d = gr.run || 1; rows.push({k:"lines", name:G("lines").name, text:ok ? (gr.n === undefined ? "Done" : gr.n + " of 100") + (d > 1 ? ". " + d + " days in a row" : "") : on && d > 1 ? d + " days in a row. Don't stop now" : "Five new numbers. Your best is " + (gr.best || 0), to:"/lines", ok}); }
    /* somebody who sits at a table of /seven: that is what the day is about */
    const s7 = AR.store.get("seven"), at7 = s7 && s7.T && [s7.T[s7.cur]].concat(Object.values(s7.T)).find(x => x && x.me && x.t && x.t.name && x.t.days); if (at7){ const v = ((at7.t.days[AR.day()] || {})[at7.me] || []).filter(x => x !== null), sum = v.reduce((a, x) => a + x, 0), now7 = at7.now || {}, pos = now7.d === AR.day() && now7.t, eve = AR.day(AR.now() - 864e5); rows.unshift({k:"seven", name:at7.t.name, text:v.length > 6 ? pos ? pos + ". All played" : "All seven played. " + AR.plural(sum, "point") : now7.y === eve && at7.seen !== eve ? "Who got exiled last night?" : v.length ? (pos || AR.plural(sum, "point") + " so far") + ". " + (7 - v.length) + " to play" : "Last place gets exiled tonight", to:"/seven", ok:v.length > 6}); }
    const left = rows.filter(r => !r.ok).length, c = el("b", "n"); rows.sort((a, b) => a.ok - b.ok); $("todo-h").textContent = left ? left === rows.length ? "Today's " + rows.length : left + " left today" : "All done today";
    n.replaceChildren(...rows.map(r => { const a = link(r.to, "td" + (r.ok ? " is-ok" : ""), h("span", "td__s", pic(r.k)), h("span", "td__t", el("b", null, r.name), el("small", null, r.text)), r.ok ? h("span", "td__ok", ico("check"), el("span", "sr", "Done")) : el("span", "td__go", "Go")); return a; }), left ? "" : h("p", "td__n", ico("clock"), h("span", null, "New ones in ", AR.count(c, AR.nextDay(), () => location.reload()))));
  }

  /* ================= one thing for the chat ================= */
  /* another one every day, six days long. Names only from their own group, men only from today's boards. Some days have their own: New Year's Eve has a bookie, the playoffs a bracket */
  const THAT_DAY = {"2026-12-28":"call", "2026-12-30":"wrapped", "2026-12-31":"bookie", "2027-01-01":"calledit", "2027-01-05":"awards", "2027-01-11":"bracket", "2027-01-12":"picksix", "2027-01-13":"bracket", "2027-01-14":"picksix", "2027-01-15":"bracket", "2027-01-16":"picksix", "2027-02-07":"squares", "2027-02-09":"superbowl", "2027-02-10":"party", "2027-02-11":"calledit", "2027-02-12":"squares", "2027-02-13":"party", "2027-02-14":"squares"};
  const OCCASION = {
    call:{t:"How does this drive end?", p:"One link, the whole chat calls it before it happens. Tonight, on every couch.", go:"Call it", say:"Call every drive with me tonight. Last place gets exiled."},
    awards:{t:"Give out the trophies.", p:"Fantasy is over. The chat votes, the envelopes open, somebody gets the toilet.", go:"Roll the carpet", say:"Our league has an awards night. Somebody gets the toilet."},
    wrapped:{t:"Your team's year in ten cards.", p:"The best day, the worst day, and the guy who did it to you.", go:"Unwrap it", say:"My team's season in ten cards. Some of them hurt."},
    bookie:{t:"Tonight has a bookie. You.", p:"Lines on your own friends. Who is late, who cries at midnight, who does the dishes.", go:"Open the book", say:"There is a book on all of you tonight. Loser does the dishes."},
    calledit:{t:"Say it now. Seal it.", p:"One big call under hot wax. When it happens, you have the receipt.", go:"Seal a call", say:"I sealed a call. Nobody can say I didn't say it."},
    bracket:{t:"13 picks, one champion.", p:"The playoff teams are set. Everybody fills one out, one table for the chat.", go:"Fill it out", say:"Fill out your bracket. Last place buys."},
    picksix:{t:"Six guys. Survive the playoffs.", p:"When his club goes out, he drops through the floor. One link for the whole chat.", go:"Pick my six", say:"Pick six guys for the playoffs. Mine are better."},
    superbowl:{t:"The big game is coming.", p:"Seven games for the party, and a list for whoever hosts.", go:"Get ready", say:"Everything for the big game in one place."},
    squares:{t:"100 boxes. One of them is yours.", p:"Pick a box, get two numbers, pray for a safety.", go:"Get a box", say:"Take your boxes before the good ones are gone."},
    party:{t:"20 questions for the couch.", p:"Coin toss to halftime show. One link for the whole room.", go:"Set it up", say:"20 questions for the big game. Everybody in the room plays."}};
  async function send(G0){
    const dice = AR.rng("home chat " + AR.day()), all = G0 ? (G0.rows || []).concat(G0.exile || []).filter(p => !p.me && p.name) : [], one = l => l.length ? l[Math.floor(dice() * l.length)] : null, out = one(((G0 && G0.exile) || []).filter(p => !p.me && p.name)), pal = one(all), f = p => AR.first(p.name); let star = null; try { star = one((await boards()).flatMap(b => b.lines.filter(l => prop(l) && l.pid).map(l => ({l, g:b.league}))).sort((a, b) => mineFirst(a.g, b.g) || rank(a.l.who) - rank(b.l.who)).slice(0, 6)); } catch (_) {}
    const set = one([["qb", "quarterbacks"], ["nfl", "NFL teams"], ["stars", "NBA stars", 1], ["nba", "NBA teams", 1], ["wr", "receivers"], ["rb", "running backs"]].filter(x => !MINE || !!x[2] === (MINE === "nba"))), s = [
      {k:"iq", t:"Who knows ball?", p:"15 questions, one number. The lowest one is quiet on Sunday.", go:"Get my number", say:"15 questions, one number. Mine is higher than yours."},
      {k:"tiers", t:"Rank the " + set[1] + ".", p:"From elite to exiled. Somebody in the chat will be mad.", go:"Make my list", q:"?set=" + set[0], say:"Rank the " + set[1] + ". I want to see who you exile."},
      out ? {k:"wheel", t:f(out) + " has to spin.", p:f(out) + " is in exile. The wheel picks the punishment.", go:"Spin it", q:"?name=" + encodeURIComponent(f(out)), say:f(out) + " is in exile. " + f(out) + " spins."} : {k:"wheel", t:"The loser spins.", p:"Type in a name. The wheel picks the punishment.", go:"Spin it", say:"The loser spins. No mercy."},
      {k:"rookie", t:"You got drafted.", p:"Your name on a jersey, on your own card. Everybody will want one.", go:"Make my card", say:"I got drafted. Make your own rookie card."},
      star ? {k:"trade", t:"Trade " + last(star.l.who) + "?", p:"Put him in a new shirt and send it. Who says no?", go:"Make a trade", q:"?p=" + encodeURIComponent(star.l.pid) + "&league=" + star.g, art:() => AR.dye(ART.jersey(star.l.card.t, star.l.card.n, star.g, last(star.l.who)), star.l.card.t, star.g), say:"Would you trade " + star.l.who + "?"} : {k:"trade", t:"Who says no?", p:"Swap two stars and send it to the chat.", go:"Make a trade", say:"I made a trade. Who says no?"},
      {k:"duel", t:pal ? "You against " + f(pal) + "." : "You against one friend.", p:"Five calls on real lines. The other side goes to your buddy.", go:"Start it", say:(pal ? f(pal) + ". " : "") + "Five calls, you get the other side. You in?"}], own = THAT_DAY[AR.day()], c = own && AR.GAMES.some(g => g.k === own) ? Object.assign({k:own}, OCCASION[own]) : s[Math.round(Date.parse(AR.day() + "T12:00:00Z") / 864e5) % s.length], to = G(c.k).path + (c.q || ""), H = el("h2", null, c.t); H.id = "send-h";
    $("send").replaceChildren(h("div", "sd tile--" + c.k, h("span", "sd__s", c.art ? c.art() : pic(c.k)), h("div", "sd__t", el("span", "sd__k", "Today for the chat"), H, el("p", null, c.p)), h("div", "sd__b", link(to, "btn is-go", c.go), AR.btnIco("send", "Send it", "btn btn--ghost", () => EX.share({text:c.say, url:location.origin + to})))));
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
    const k = AR.store.get("locker"), n = k && k.got ? Object.keys(k.got.nfl || {}).length + Object.keys(k.got.nba || {}).length : 0, open = n > 0 && k.day === AR.day() && !k.extra;
    if (n){ $("packs-h").textContent = open ? "Next pack tomorrow" : "Your pack is waiting"; $("packs").querySelector(".sub").textContent = "You have " + AR.plural(n, "card") + " in your locker."; $("packs-go").textContent = open ? "See your locker" : "Rip it open"; } return {n, open};
  }
  function pack(){
    const c = (t, n, g, name, k) => AR.dye(h("span", "pcard pcard--" + k, ART.jersey(t, n, g, name), el("b", null, name)), t, g), p = $("pack"); p.append(h("div", "pk", c("PHI", "23", "nba", "James", 1), c("CIN", "9", "nfl", "Burrow", 2), c("SA", "1", "nba", "Wembanyama", 3), foil())); play(p); if (locker().open){ const t = el("b", "n"); p.querySelector(".foil__t").replaceChildren(ico("clock"), t); AR.count(t, AR.nextDay()); }
    if (CALM || !matchMedia("(hover:hover) and (pointer:fine)").matches) return; const a = p.closest(".tease"), k = p.firstChild; a.addEventListener("pointermove", e => { const r = a.getBoundingClientRect(); k.style.setProperty("--rx", (.5 - (e.clientY - r.top) / r.height) * 22 + "deg"); k.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 40 + "deg"); k.classList.add("is-held"); }); a.addEventListener("pointerleave", () => { k.classList.remove("is-held"); k.style.removeProperty("--rx"); k.style.removeProperty("--ry"); });
  }

  /* ================= hot players ================= */
  const man = (p, g) => "/player?id=" + encodeURIComponent(p.pid || p.id) + "&league=" + g;
  const face = (p, g, more) => AR.dye(h("span", "pl__a", ART.jersey(p.t, p.num, g, last(p.name)), more), p.t, g);
  async function hot(){
    const d = await both("hot", 300e3), live = x => !x.starts || Date.parse(x.starts) > AR.now() - 4 * 3600e3, one = (g, r) => !r ? [] : [].concat((r.over || []).filter(live).map(x => ({g, k:"over", x})), (r.up || []).slice(0, 6).map(x => ({g, k:"up", x})), (r.under || []).filter(live).slice(0, 3).map(x => ({g, k:"under", x})));
    const sort = l => { const men = new Set(); return ["over", "up", "under"].flatMap(k => l.filter(z => z.k === k).sort((a, b) => k === "up" ? 0 : b.x.run - a.x.run).slice(0, k === "over" ? 6 : 4)).filter(z => !men.has(z.x.name) && men.add(z.x.name)); };
    const both_ = BOTH.map((g, i) => sort(one(g, d[i]))), list = zip(...(MINE === "nba" ? both_.reverse() : both_)).slice(0, 14); if (list.length < 3) return hide("hot");
    $("hot").hidden = false; $("hot-rail").replaceChildren(...list.map(({g, k, x}) => { const what = AR.stat(String(x.label).toLowerCase()), up = k === "up"; const a = link(man(x, g), "pl pl--" + k, face(x, g, h("span", "pl__f", up ? ico("up") : k === "over" ? STK.flame(x.run) : el("i", "ice"))), h("span", "pl__in", el("span", "pl__o", AR.first(x.name)), AR.big("pl__n", last(x.name)), h("span", "pl__v", el("b", "n", up ? "+" + Math.round(x.up * 10) / 10 : String(x.run)), el("span", null, up ? what + " a game lately" : k === "over" ? "in a row over " + x.line + " " + what : "in a row under " + x.line + " " + what)))); return a; })); arrows($("hot-rail"));
  }

  /* ================= the paper ================= */
  /* The same story as on /paper: the part of its desk that finds the headline is a small file of its own, so the two can never print different ones */
  const desk = () => new Promise((ok, no) => { if (window.TEASE) return ok(window.TEASE); const s = el("script"); s.src = "/paper-tease.js"; s.onload = () => ok(window.TEASE); s.onerror = no; document.head.append(s); });
  /* the headline as wide as the paper: cut where the smallest line comes out biggest */
  let pen = null; const em = t => { pen = pen || document.createElement("canvas").getContext("2d"); pen.font = "800 200px 'Saira Condensed'"; return pen.measureText(t.toUpperCase()).width / 200 - .012 * t.length; };
  function splash(t){
    const w = t.split(" "), all = []; for (let m = 0; m < 1 << (w.length - 1); m++){ const l = [w[0]]; for (let i = 1; i < w.length; i++) if (m >> (i - 1) & 1) l.push(w[i]); else l[l.length - 1] += " " + w[i]; const z = l.map(x => Math.min(.46, .985 / em(x))); all.push({l, z, min:Math.min(...z), tall:z.reduce((a, b) => a + b, 0) * .82}); }
    const c = all.filter(x => x.tall < .6).sort((a, b) => b.min - a.min)[0] || all[0]; return h("p", "ppr__h", ...c.l.flatMap((x, i) => { const n = el("span", null, x); n.style.fontSize = c.z[i] * 100 + "cqi"; return i ? [" ", n] : [n]; }));
  }
  async function news(){
    const day = AR.day(), night = new Date(Date.parse(day + "T12:00:00Z") - 864e5).toISOString().slice(0, 10), of = g => AR.day(Date.parse(g.starts)), ask = (a, p) => AR.api(a, p, 300e3).catch(() => null);
    let [D, nba, nfl] = await Promise.all([desk().catch(() => null), ask("scores", {league:"nba", day:night}), ask("scores", {league:"nfl"})]); if (nfl && nfl.prev && nfl.games.length && nfl.games.every(g => of(g) > night)) nfl = await ask("scores", {league:"nfl", week:nfl.prev});      /* the football week turns on Wednesday */
    const over = [[nba, "nba"], [nfl, "nfl"]].flatMap(([d, g]) => ((d && d.games) || []).map(x => Object.assign({}, x, {league:g}))).filter(x => of(x) === night && x.state === "post" && /^Final/.test(x.clock || "") && x.away.score !== null && x.home.score !== null && x.away.score + x.home.score > 0); if (!over.length) return hide("news");
    let L = {head:"Extra! Extra!", deck:"Last night's games, one loud front page.", last:"No story here. It is all in the paper."}, F = null; if (D) try { const g = over.sort((a, b) => D.drama(b) - D.drama(a))[0]; F = D.facts(g, await ask("game", {league:g.league, id:g.id})); L = D.lead(F, day); } catch (_) { F = null; }
    try { await document.fonts.load("800 40px 'Saira Condensed'"); } catch (_) {}
    const m = F && (F.hero || F.star), t = m && m.t ? m.t : F ? F.W.t : null, dyed = t ? AR.dye(h("div", "ppr__pic", m && m.t ? ART.jersey(t, m.num || "", F.lg, m.last.length < 14 ? m.last : "") : ART.mark(t, F.lg)), t, F.lg) : null;
    $("paper").replaceChildren(h("div", "ppr", h("div", "ppr__in", h("div", "ppr__w", h("div", "ppr__top", el("span", null, new Intl.DateTimeFormat("en-US", {weekday:"long", month:"long", day:"numeric", timeZone:"UTC"}).format(new Date(day + "T12:00:00Z"))), el("span", null, "Price: free")),
      h("strong", "ppr__name", el("small", null, "The Daily"), " ", el("b", null, "Exile")), splash(L.head), h("div", "ppr__b" + (dyed ? "" : " is-one"), dyed, h("div", "ppr__c", el("b", null, L.deck), el("span", null, L.last)))))));
  }

  /* ================= the table ================= */
  function crew(){
    const say = ["Over. Trust me.", "Who let Jake pick?", "I faded you."], who = ["maya", "jake", "priya", "theo", "dre", "nico"], mood = ["smug", "panic", "happy", "hope", "happy", "smug"], t = $("table");
    t.append(h("div", "tb", el("i", "tb__glow"), ...who.map((w, i) => { const g = h("span", "tb__g tb__g--" + (i + 1), STK.guy(mood[i], w)); if (i < 3) g.append(el("span", "tb__say tb__say--" + (i + 1), say[i])); return g; }), h("span", "tb__top", el("i"), h("span", "tb__cup", STK.trophy())), h("span", "tb__you", ico("plus"), el("b", null, "You")))); play(t);
  }

  /* ================= somebody who is back ================= */
  const ID = p => ({id:p.id, name:p.name, avatar:p.avatar, me:p.me});
  function top(me){
    const l = me.level, to = l.next ? Math.min(1, (me.xp - l.at) / (l.next - l.at)) : 1, bar = h("span", "meter", el("i")); bar.style.setProperty("--v", "0%"); setTimeout(() => bar.style.setProperty("--v", Math.max(3, to * 100) + "%"), 120); const f = me.flame && me.flame.days || 0, fl = link("/me", "me__n", STK.flame(Math.max(1, f)), h("span", null, el("b", "n", String(f)), " ", el("small", null, f === 1 ? "day" : "days")), el("span", "sr", " in a row")), co = link("/slips", "me__n", STK.coin(), h("span", null, el("b", "n", AR.num(me.coins)), " ", el("small", null, "coins")), el("span", "sr", ". Open slips")); if (!f) fl.classList.add("is-off");
    const a = link("/me", "me__a", h("span", "me__s", STK.level(l.n)), h("span", "me__t", h("span", "me__l", el("b", null, l.name), " ", el("small", null, l.next ? AR.num(l.next - me.xp) + " xp to go" : "The top")), bar)); a.append(el("span", "sr", ". Your page")); $("me").replaceChildren(a, fl, co);
  }
  const at = g => "/knockout?league=" + (g === "nba" ? "nba" : "nfl");      /* always said: /knockout remembers the last one looked at */
  const lineOf = (b, id) => b.lines.find(l => l.id === id);
  const said1 = (b, p) => { const l = lineOf(b, p.l); if (!l) return ""; return l.kind === "spread" ? AR.say(l, p.s) : last(l.who) + (p.s === "a" ? " over " : " under ") + l.line; };
  const faces = (list, mood, max) => h("span", "guys", ...list.slice(0, max || 6).map(p => AR.guy(ID(p), mood)));
  /* what one knockout wants from this player right now: {rank: how badly, lead: it is a big card, nodes, row: the same in one quiet line, for when something else is louder} or null. Where they stand, and what that means, comes from week-brain.js */
  function stand(d, g){
    const w = WEEK.at(d), f = w.solo ? alone : {pick:(d, g) => notyet(d, g, d.group), ready, live, forgot, over}[w.k]; return w.k && f ? f(d, g, w) : null;
  }
  const nb_ = t => t.replace(/ /g, "\u00a0"), row_ = (href, cls, art, t, small) => link(href, "job " + cls, h("span", "job__s", art), h("span", "job__t", el("b", null, t), small ? h("small", null, small) : null), ico("next"));
  /* one big card: what is going on in one line, a sentence, one thing to do */
  const card_ = (cls, art, t, lines, ...acts) => { const H = h("h1", "boss__q", AR.loud(el("span"), t)); return h("div", "boss boss--idle boss--day " + cls, h("div", "boss__g", art), H, ...lines.filter(Boolean).map(x => x.nodeType ? x : h("p", "boss__p", x)), h("div", "boss__b", ...acts.filter(Boolean))); };
  const till = nx => !nx ? null : h("p", "boss__c", ico("clock"), Date.parse(nx.opens) > AR.now() ? h("span", null, nx.name + " opens in ", AR.count(el("b", "n"), nx.opens)) : nx.name + " opens any minute");
  const isle = w => STK.island([w.me ? w.me.id : "you"], 1), tell_ = (label, cls, how, d, g, w) => btn(label, "btn btn--loud " + cls, () => WEEK.speak(how, {g:d.group, b:d.board, me:w.me, nba:g === "nba", key:WEEK.key(d), url:AR.invite(d.group.code, g === "nba"), done:() => EX.call("knockout", {action:"ping", kind:"card", group:d.group.id}).catch(() => {}), after:() => { now_(); scrollTo(0, 0); }}));
  const all3 = (d, g, mine) => d.me.picks.map(p => { const l = lineOf(d.board, p.l), hit = (mine.picks || []).find(x => x.l === p.l); if (!l) return null; const n = AR.dye(h("span", "mi__p" + (hit && hit.hit === 1 ? " is-hit" : hit && hit.hit === 0 ? " is-miss" : ""), l.kind === "prop" && l.card ? ART.jersey(l.card.t, l.card.n, g) : ART.mark(AR.view(l).mine || AR.view(l).t[0], g), h("i", null, hit && hit.hit === 1 ? ico("check") : hit && hit.hit === 0 ? ico("x") : AR.mark(l, p.s))), AR.view(l).mine || AR.view(l).t[0], g); n.title = said1(d.board, p); return n; });
  const who_ = (G0, l) => AR.names(l.map(n => WEEK.nick(G0, n)), 5), poke_ = (G0, g, cls) => { const slow = G0.waiting.slice(0, 2).map(n => WEEK.nick(G0, n)); return AR.btnIco("send", "Poke " + slow.join(" and "), cls, () => EX.share({text:slow.join(" and ") + ", you still have to pick 3. No picks means exile.", url:AR.invite(G0.code, g === "nba")})); };
  /* theirs are in, the first game is still to come. Somebody is asleep, and it is close? Then that is the job */
  function ready(d, g, w){
    const b = d.board, G0 = d.group, slow = G0.waiting || [], t = el("b", "n"), start = g === "nba" ? "Tip off" : "Kickoff", soon = Date.parse(b.first_at) - AR.now() < 3 * 36e5;
    const n = link(at(g), "job job--in", h("span", "job__t", el("b", null, G0.name), h("small", null, h("span", null, g === "nba" ? "NBA starts in " : "NFL starts in ", AR.count(t, b.first_at, () => t.parentNode && t.parentNode.replaceChildren(start + " any second now"))))), h("span", "job__p", ...all3(d, g, w.me || {})), ico("next"));
    if (soon && slow.length){ const c = el("b", "n"), z = w.all.filter(r => !r.picked && !r.me).slice(0, 3), down = z.every(r => (G0.exile || []).includes(r)); return {rank:.8, lead:true, row:n, nodes:[card_("boss--poke", h("span", "boss__z", ...z.map(r => AR.guy(ID(r), "sleep"))), (slow.length > 2 ? slow.length + " are" : who_(G0, slow) + (slow.length > 1 ? " are" : " is")) + " asleep.", [h("p", "boss__c", ico("clock"), h("span", null, start + " in ", AR.count(c, b.first_at))), (slow.length > 2 ? who_(G0, slow) + " have no picks. " : "Your 3 are in. ") + (down ? "No picks, no way back." : "No picks means exile.") + " Be a friend. Or don't."], poke_(G0, g, "btn is-go btn--loud"), link(at(g), "btn btn--ghost btn--loud", "Look at my 3"))]}; }
    const I = AR.store.get("island") || {}, found = (I.finds || []).length, raft = I.raft && Array.isArray(I.raft.p) ? Math.min(7, I.raft.p.length) : 0, home = w.out ? row_("/island?g=" + encodeURIComponent(G0.id) + "&league=" + g, "job--wk", AR.sticker("island"), "Your island", raft && raft < 7 ? "Your raft has " + raft + " of 7 planks." : found ? found + " of 20 things found. Keep poking." : "Build a raft while you wait.") : null;
    return {rank:2.2, say:w.out ? "Your 3 are in. Now get back in." : "Your 3 are in.", nodes:[n].concat(slow.length ? poke_(G0, g, "btn btn--ghost btn--small poke") : [], home || [])};
  }
  const LAST_ = {}, on_ = b => b.lines.some(l => l.now ? l.now.state === "in" : !l.result && !l.off && AR.now() > Date.parse(l.starts) && AR.now() - Date.parse(l.starts) < 144e5);      /* LAST_: where the number stood, it moves on from there. on_: is a game of this board being played right now? */
  /* the games are on: one number, who stands where, and what has to happen now. Red when it looks bad, blue while it is fine. In exile the line is the way out, in the last round the prize */
  function live(d, g, w){
    const G0 = d.group, b = d.board, c = G0.chance, win = b.final && !w.out, me = w.me || {picks:[]}; if (w.sure) return fate(d, g, w); if (c === null || c === undefined) return {rank:3, say:(me.hits || 0) + " of 3 hit.", nodes:[link(at(g), "job job--in", h("span", "job__t", el("b", null, G0.name), h("small", null, NAME[g] + ". Watch the board.")), h("span", "job__p", ...all3(d, g, me)), ico("next"))]};
    const p = win ? 1 - c : c, bad = !w.out && !win && c >= .3, sure = AR.pct(p), num = el("b", "boss__n n", sure), from = LAST_[g] || 0; LAST_[g] = p * 100; if (!CALM && Math.abs(from - p * 100) > .5) AR.roll(num, from, p * 100, v => v === p * 100 ? sure : Math.round(v) + "%");
    const L = w.out ? G0.exile : G0.rows, room = w.room, i = L.findIndex(r => r.me), n = L.length, show = n < 9 ? L.map((_, k) => k) : [...new Set([0, i - 1, i, i + 1, room - 1, room, n - 1])].filter(k => k >= 0 && k < n).sort((x, y) => x - y), nm = r => r.me ? "You" : WEEK.nick(G0, r.name), over_ = r => L.indexOf(r) < room; let cut = false;
    const faces_ = h("div", "ln" + (w.out || win ? " is-ok" : ""), ...show.flatMap(k => { const r = L[k], u = k >= room, x = h("span", "ln__g" + (u ? " is-under" : "") + (r.me ? " is-me" : ""), AR.guy(ID(r), !r.picked ? "sleep" : u ? w.out || win ? "sad" : "panic" : k ? "happy" : "smug"), el("small", null, nm(r))), y = u && !cut ? [el("i", "ln__x"), x] : [x]; cut = cut || u; return y; })); faces_.setAttribute("role", "img"); faces_.setAttribute("aria-label", (w.out ? "On the way out: " : win ? "In front: " : "Safe: ") + (AR.names(L.filter(over_).map(nm)) || "nobody") + ". " + (w.out || win ? "Behind the line: " : "Under the red line: ") + (AR.names(L.filter(r => !over_(r)).map(nm)) || "nobody") + ".");
    const N = WEEK.need(d), l = N && N.l, open_ = (me.picks || []).some(x => x.hidden || x.hit === null || x.hit === undefined), help = l ? h("div", "root", AR.dye(h("span", "root__a", l.kind === "prop" && l.card ? ART.jersey(l.card.t, l.card.n, g) : ART.mark(AR.view(l).mine || AR.view(l).t[0], g)), AR.view(l).mine || AR.view(l).t[0], g), h("span", "root__t", h("b", null, N.t), h("small", null, N.p + " " + (l.now && l.now.state === "in" ? EX.clock(l.now.clock) : Date.parse(l.starts) > AR.now() ? nb_(AR.short(l.starts)) : "")))) : h("p", "boss__p", open_ ? "Your picks are still playing." : "Your picks are done. Now it's up to the others.");
    const what = h("h1", null, w.out ? "chance you get back in" : win ? "chance you win it all" : h("span", null, "chance you get ", el("em", null, "exiled")));
    return {rank:bad ? 0 : 1.3, lead:true, live:true, row:link(at(g), "job job--in", h("span", "job__t", el("b", null, sure + (w.out ? " to get back in" : win ? " to win it" : " to go home")), h("small", null, NAME[g] + ", " + (me.hits || 0) + " of 3 hit so far.")), h("span", "job__p", ...all3(d, g, me)), ico("next")), nodes:[h("div", "boss " + (bad ? "boss--red" : "boss--live"), h("div", "boss__h", num, h("div", "boss__s", el("small", "boss__of", NAME[g] + " · " + G0.name), what)), faces_, help, link(at(g), "btn is-go btn--loud btn--wide", !on_(b) ? "See the table" : bad ? "Watch the line" : "Watch it live"))]};
  }
  /* nothing can change it any more, though the last game is still to come: relief, or last words */
  function fate(d, g, w){
    const G0 = d.group, b = d.board, good = w.sure === "safe", win = b.final && !w.out, said = WEEK.spoke(d), how = good ? w.out ? "back" : "safe" : w.out ? "exile" : win ? "lost" : "gone", last_ = [...b.lines].map(l => l.starts).sort().pop(), soon = Date.parse(last_) > AR.now() ? ", " + nb_(AR.short(last_)) + "." : "", sw = (w.out ? G0.exile : G0.rows).filter(r => !r.me && r.picked && r.chance > .02 && r.chance < .98).map(r => WEEK.nick(G0, r.name)), one = sw.length === 1, when = sw.length ? AR.names(sw, 3) + (one ? " sweats" : " sweat") + " until the last game" + (soon || " ends.") : soon ? "It's official after the last game" + soon : "It's official when the last game ends.";      /* sw: for whom it is still open, they are the reason to look */
    const t = good ? w.out ? "You're coming back." : win ? "It's yours." : "You're through." : w.out || (win && !(w.me.hits > 1)) ? "Not this time." : win ? "So close." : "You're going home.", p = good ? w.out ? "Nobody in exile can catch you." : win ? "Nobody can catch you. You win it all." : "Nobody can send you home this " + (g === "nba" ? "night." : "week.") : w.out ? "Somebody else gets the way out." : win ? "You can't win this one any more." : "Nothing can save you now.";
    return {rank:good ? 1.5 : .4, lead:true, row:row_(at(g), "job--end" + (good || w.out ? "" : " is-red"), mug_(w.me, good ? "smug" : "sad"), t, p), nodes:[card_(good ? "boss--ok" : w.out || win ? "" : "boss--red", good ? w.out ? STK.badge("back", true) : win ? STK.trophy() : STK.shield() : w.out ? isle(w) : STK.guy("sad", w.me.id), t, [p + " " + when], said ? null : tell_(good ? w.out ? "Tell them" : "Rub it in" : w.out ? "Send a postcard" : win ? "Say something" : "Any last words?", "is-go", how, d, g, w), link(at(g), said ? "btn is-go btn--loud" : "btn btn--ghost btn--loud", sw.length ? "Watch " + (one ? sw[0] : "them") + " sweat" : "See the table"))]};
  }
  const mug_ = (me, mood) => AR.guy({id:(me && me.id) || "me", avatar:me && me.avatar}, mood);
  /* the board closed without them. No picks means exile, and that deserves an excuse */
  function forgot(d, g, w){
    const G0 = d.group, said = WEEK.spoke(d), was = w.out, t = was ? "You sat this one out." : "You forgot to pick.", nx = d.next, p = was ? "The best score in exile gets back in. You need picks for that." : "No picks means exile. It's official after the last game.";
    return {rank:1.6, lead:true, row:row_(at(g), "job--end", mug_(w.me, "sleep"), t, p), nodes:[card_(was ? "" : "boss--red", was ? isle(w) : STK.guy("sleep", w.me ? w.me.id : "you"), t, [p, till(nx)], was ? link("/island?g=" + encodeURIComponent(G0.id) + "&league=" + g, "btn is-go btn--loud", "Go to the island") : said ? null : tell_("Send your excuse", "is-go", "ghost", d, g, w), link(at(g), !was && said ? "btn is-go btn--loud" : "btn btn--ghost btn--loud", "Watch the others"))]};
  }
  function notyet(d, g, G0){
    const b = d.board, all = G0 ? WEEK.at(d).all : [], inn = all.filter(r => r.picked && !r.me), out = G0 && G0.state === "out", t = el("b", "n"), men = b.lines.filter(l => prop(l) && open(l)).sort((x, y) => rank(x.who) - rank(y.who)).slice(0, 3), early = Date.parse(b.first_at) > AR.now(), end = early ? b.first_at : b.shut_at || b.lines.map(l => l.starts).sort().slice(-3)[0], left = Date.parse(end) - AR.now(), hot = !!G0 && left < 5400e3, tale = G0 && !hot && inn.length < 3 ? WEEK.story(d) : null;
    const H = h("h1", "boss__q"); AR.loud(H, hot ? out ? "Pick now or stay." : "Pick now or go home." : tale ? tale.t : out ? "Pick 3. Leave exile." : inn.length > 1 ? inn.length + " picked. You didn't." : inn.length ? inn[0].name + " picked. You didn't." : "You didn't pick yet.");
    const word = b.name + (early ? " locks in " : ", last call in "), row = row_(at(g), "job--end", AR.sticker("knockout"), out ? "Pick 3. Leave exile." : "You didn't pick yet", h("span", null, NAME[g] + ". " + word, AR.count(el("b", "n"), end)));
    return {rank:hot ? .1 : 1 + Math.max(0, Math.min(.9, left / 864e6)), lead:true, row, nodes:[h("div", "boss boss--go" + (hot ? " boss--red" : ""), h("div", "boss__sh", ...men.map((l, i) => { const x = h("span", null, ART.jersey(l.card.t, l.card.n, g, last(l.who))); x.style.setProperty("--i", i); return x; })), H, hot && !out ? h("p", "boss__p", (inn.length > 1 ? inn.length + " picked, you didn't. " : inn.length ? inn[0].name + " picked, you didn't. " : "") + "No picks means exile.") : tale && tale.p ? h("p", "boss__p", tale.p) : null, h("p", "boss__c" + (hot ? " is-hot" : ""), ico("clock"), h("span", null, word, AR.count(t, end))), !hot && inn.length > 1 ? h("p", "boss__who", faces(inn, "smug"), h("span", null, AR.names(inn.map(p => AR.first(p.name)), 3) + " are in")) : null, h("div", "boss__b", link(at(g), "btn is-go btn--loud", "Make my 3 picks"), surprise(b, g)))]};
  }
  /* counted. First the show on /knockout, nothing is given away here. Then their own words for the chat, the exiled a day longer than the rest. Then the way to the next board */
  function over(d, g, w){
    const G0 = d.group, b = d.board, r = G0.result, me = w.me || {}, how = me.how, nx = d.next, seen = AR.store.get("ko_over" + (g === "nba" ? "_nba" : "")) === WEEK.key(d), home = r.cut.concat(r.ghosts), one = r.champion, night = g === "nba" ? "night" : "week";
    if (!seen){ const t = "It's decided.", p = w.all.length + " players. " + (one ? "One winner." : home.length === 1 ? "One goes home." : home.length + " go home.") + (me.was === "out" && r.back.length ? " " + (r.back.length > 1 ? r.back.length + " come" : "One comes") + " back. You?" : " And you?"); return {rank:.3, lead:true, row:row_(at(g), "job--end", AR.sticker("knockout"), t, NAME[g] + ". " + p), nodes:[h("div", "boss boss--night", el("small", "boss__of", G0.name + " · " + b.name), h("div", "crowd", ...w.all.slice().sort((x, y) => x.name < y.name ? -1 : 1).slice(0, 8).map(x => AR.guy(ID(x), x.me ? "panic" : "hope"))), (H => { AR.loud(H, t); return H; })(h("h1", "boss__q")), h("p", "boss__p", p), h("div", "boss__b", link(at(g), "btn is-go btn--loud", one ? "See who won" : me.was === "out" ? "See who comes back" : "See who goes home")))]}; }
    const bad = how === "cut" || how === "ghost", mine = me.name, oth = home.filter(n => n !== mine), said = WEEK.spoke(d), today = nx && AR.day(Date.parse(nx.opens)) === AR.day() && Date.parse(nx.opens) > AR.now(), fresh = AR.now() - Date.parse(b.last_at) < (today ? 30 : 40) * 36e5, foe = AR.store.get("ko_foe" + (g === "nba" ? "_nba" : "")), his = bad && foe && foe.b === b.id && foe.g === G0.id ? WEEK.nick(G0, foe.name) : "", score = me.picked ? me.hits + " for " + me.picks.length + ". " : "", ride = WEEK.ride(d), island = "/island?g=" + encodeURIComponent(G0.id) + "&league=" + g;
    const T = {win:"You won it all.", cut:"You got exiled.", ghost:"You got exiled.", back:"You're back in.", exile:"Still in exile.", stay:"You survived.", lost:me.hits > 1 ? "So close." : "Not your " + night + "."}[how] || "It's over.", tale = how === "win" ? "Last one standing. Frame it." : one ? WEEK.nick(G0, one) + " won it all. The next run starts with everybody." : how === "cut" ? score + (his ? his + " got the last seat" + (foe.tie ? " on the tiebreaker. " : ". ") : "") + (oth.length ? who_(G0, oth) + " went with you." : "") : how === "ghost" ? "You forgot to pick. " + (oth.length ? who_(G0, oth) + " went with you." : "") : how === "exile" ? score + (r.back.length ? who_(G0, r.back) + " got the way out." : "Nobody got out.") : (oth.length ? who_(G0, oth) + (oth.length > 1 ? " are out. " : " is out. ") : "") + r.left + " left.";
    const art = () => ({win:STK.trophy, stay:STK.shield, back:() => STK.badge("back", true), lost:() => STK.guy("sad", me.id || "me")}[how] || (() => isle(w)))(), row = row_(at(g), "job--end" + (how === "win" ? " is-gold" : bad ? " is-red" : ""), how === "win" ? STK.trophy() : mug_(me, bad ? "sad" : w.out ? "hope" : "smug"), T, tale);
    if (fresh && !said && SAY_[how]) return {rank:bad || how === "win" ? 1.55 : 1.7, lead:true, row, nodes:[card_(how === "win" ? "boss--won" : bad ? "boss--red" : how === "stay" || how === "back" ? "boss--ok" : "", art(), bad ? SAY_[how][1] : T, [(bad ? "You got exiled. " : "") + tale, ride && !one ? h("p", "boss__ride", ride) : null], tell_(SAY_[how][0], "is-go", how, d, g, w), bad || how === "exile" ? link(island, "btn btn--ghost btn--loud", "Go to the island") : link(at(g), "btn btn--ghost btn--loud", "See the table"))]};
    /* said, or a day old: what comes next. For the exiled that is revenge */
    const out = bad || how === "exile", k = three().find(k => !doneBy(M, k)) || three()[0]; if (!nx) return {rank:3.5, say:T, nodes:[row]};
    return {rank:2.4, lead:true, row, nodes:[card_("", art(), today ? (out && !one ? "Revenge at " : "New board at ") + AR.time(nx.opens) + "." : out && !one ? "Life in exile." : T, [till(nx), one ? tale : out ? (how === "ghost" ? "You sent yourself home. " : his ? his + " sent you home. " : "") + "The best score in exile gets back in." : tale], out && !one ? link(island, "btn is-go btn--loud", "Go to the island") : instead(k), link(at(g), "btn btn--ghost btn--loud", "See the table"))]};
  }
  const SAY_ = {cut:["Say them", "Any last words?"], ghost:["Send my excuse", "What's your excuse?"], stay:["Rub it in"], win:["Show everybody"], back:["Tell them"], exile:["Send a postcard"], lost:["Say something"]};
  /* nobody in the group plays this league: one quiet line, never the big card */
  const visit = (d, g) => { const b = d.board, w = WEEK.at(d); return w.k !== "pick" || !d.group ? null : {rank:4.6, nodes:[row_(at(g), "job--wk", h("span", "job__ball", STK.ball(g)), NAME[g] + (AR.day(Date.parse(b.first_at)) === AR.day() ? " tonight?" : " too?"), "Nobody in " + d.group.name + " has picked. Be the first.")]}; };
  /* nobody to beat yet: Penny, and the score between the two of them. house.js knows her three, /knockout keeps the record on this phone */
  function alone(d, g, w){
    const b = d.board, H = window.HOUSE; if (!H) return w.k === "pick" ? notyet(d, g, d.group) : null; const R = AR.store.get("ko_penny") || {}, lead = H.lead(R), t = el("b", "n"), P = m => STK.penny(m, true), half = v => String(v).replace(/^0\.5$/, "½").replace(".5", "½"), start = g === "nba" ? "Tip off" : "Kickoff", friend = cls => link("/knockout?league=" + g + "#friends", "btn btn--loud " + cls, "Bring a friend"), row = (x, s) => row_(at(g), "job--end", P("happy"), x, s);
    if (w.k === "pick"){ const early = Date.parse(b.first_at) > AR.now(), end = early ? b.first_at : b.shut_at, r = R.last && R.last.won; return {rank:1 + Math.max(0, Math.min(.9, (Date.parse(end) - AR.now()) / 864e6)), lead:true, row:row("You against Penny", NAME[g] + ". Pick 3 and beat her."), nodes:[card_("boss--pen", P(r === "me" ? "panic" : r === "penny" ? "smug" : "flip"), r === "me" ? "Penny wants a rematch." : r === "penny" ? "Get even with Penny." : "Beat Penny.", [(lead ? lead + ". " : "She is a coin and she picks 3 too. ") + "More hits wins.", h("p", "boss__c", ico("clock"), h("span", null, b.name + (early ? " locks in " : ", last call in "), AR.count(t, end)))], link(at(g), "btn is-go btn--loud", "Make my 3 picks"), surprise(b, g))]}; }
    const D = H.duel(b, d.me.picks, d.me.guess), u = D.me.hits, z = D.pen.hits, nx = d.next, N = (R.ids || []).includes(b.id) ? R : H.count(R, b.id, D.won), L = H.lead(N);
    if (w.k === "ready") return {rank:2, lead:true, row:row("You against Penny", start + " " + AR.short(b.first_at) + "."), nodes:[card_("boss--pen", P("flip"), "You against Penny.", [h("p", "boss__c", ico("clock"), h("span", null, start + " in ", AR.count(t, b.first_at))), (lead ? lead + ". " : "") + "Her 3 are in too. Go and look."], link(at(g), "btn is-go btn--loud", "See her 3"), friend("btn--ghost"))]};
    if (D.won && !(R.ids || []).includes(b.id)) return {rank:.6, lead:true, row:row("You against Penny", "It's decided."), nodes:[card_("boss--pen", P("flip"), "It's decided.", ["You against Penny, " + b.name + ". One of you is going to be loud.", lead ? h("p", "boss__p", lead + ".") : null], link(at(g), "btn is-go btn--loud", "See who won"))]};
    const score = h("p", "boss__vs", h("span", null, mug_(w.me || d.me, D.won === "me" || u > z ? "smug" : z > u ? "panic" : "hope"), el("small", null, "You")), h("b", "n", half(u), el("i", null, "to"), half(z)), h("span", null, P(D.won === "me" ? "sad" : D.won === "penny" ? "champ" : z > u ? "smug" : u > z ? "panic" : "happy"), el("small", null, "Penny"))); score.setAttribute("role", "img"); score.setAttribute("aria-label", "You " + u + ", Penny " + z);
    const T = D.won ? {me:"You beat Penny.", penny:"Penny got you.", even:"Dead even."}[D.won] : u > z ? "You're up." : z > u ? "Penny's up." : u ? "All even." : "Here we go.", X = h("h1", "boss__q"); AR.loud(X, T); const done = w.k === "over" || !!D.won, on = on_(b), soon = on ? null : d.me.picks.map(p => lineOf(b, p.l)).filter(l => l && !l.result && Date.parse(l.starts) > AR.now()).map(l => l.starts).sort()[0];
    return {rank:done ? 2.2 : 1.3, lead:true, row:row(T, half(u) + " to " + half(z) + ". " + (L ? L + "." : "")), nodes:[h("div", "boss boss--duel" + (D.won === "me" ? " boss--ok" : ""), score, X, h("p", "boss__p", done ? (D.by === "guess" ? "Same hits, the closer guess took it. " : "") + (L ? L + "." : "") : Math.round(D.odds * 100) + "% that you beat her. " + D.me.left + " of yours " + (D.me.left === 1 ? "is" : "are") + " still open" + (soon ? ", " + nb_(AR.short(soon)) : "") + "."), done ? till(nx) : null, h("div", "boss__b", done ? friend("is-go") : link(at(g), "btn is-go btn--loud", on ? "Watch it live" : "See her 3"), done ? link(at(g), "btn btn--ghost btn--loud", "See the 3") : friend("btn--ghost")))]};
  }
  /* a board of their group was counted in the last 3 days: the story of it (/recap), one row. Its two sentences come with its own brain, and the row stands without them */
  function tape(L){
    const d = L.find(x => x && x.board && x.board.status === "final" && x.group && x.group.counted && x.group.result && AR.now() - Date.parse(x.board.last_at) < 84 * 3600e3); if (!d) return null; const nba = d.sport === "nba", t = el("small", null, "A late night show about " + d.group.name + "."), say = () => { const s = window.RECAP && !(d.group.result.champion && AR.store.get("ko_over" + (nba ? "_nba" : "")) !== WEEK.key(d)) && RECAP.say(d); if (s) t.textContent = s; };
    if (window.RECAP) say(); else { const s = el("script"); s.src = "/recap-brain.js"; s.onload = say; document.head.append(s); }
    return {rank:2.7, nodes:[link("/recap?g=" + encodeURIComponent(d.group.id) + "&league=" + (nba ? "nba" : "nfl"), "job job--wk", h("span", "job__s", AR.sticker("recap")), h("span", "job__t", el("b", null, "The " + (nba ? "night" : "week") + " in your group"), t), ico("next"))]};
  }
  /* three taps for somebody who can not decide. They land on /knockout as a draft, nothing is in until it is locked there */
  function surprise(b, g){
    const roll = () => { const seen = new Set(), l = AR.shuffle(b.lines.filter(open)).filter(x => { const k = x.kind === "prop" ? x.who : x.game + x.kind; return !seen.has(k) && seen.add(k); }).slice(0, 3); return l.map(x => ({l:x, s:Math.random() < .5 ? "a" : "b"})); };
    const show = () => { const p = roll(); if (p.length < 3) return go(); const cards = h("div", "roll", ...p.map(({l, s}, i) => { const v = AR.view(l), n = AR.dye(h("span", "roll__c", l.kind === "prop" && l.card ? ART.jersey(l.card.t, l.card.n, g, last(l.who)) : ART.mark(v.mine || v.t[0], g), AR.big("roll__n", l.kind === "prop" ? last(l.who) : v.last), h("b", "roll__s", AR.word(l, s), AR.mark(l, s)), el("small", null, l.kind === "spread" ? l.what : l.line + " " + AR.stat(l.what))), v.mine || v.t[0], g); n.style.setProperty("--i", i); return n; }));
      AR.buzz([10, 30, 10]); AR.sheet("Here's your 3", cards, h("div", "roll__b", btn("Looks good", "btn is-go btn--loud btn--wide", () => { AR.store.set(DRAFT(g), {b:b.id, picks:p.map(x => ({l:x.l.id, s:x.s})), guess:null}); try { sessionStorage.setItem(KEY, JSON.stringify({b:b.id, l:p[0].l.id, s:p[0].s})); } catch (_) {} AR.league(g); location.href = at(g); }), AR.btnIco("dice", "Roll again", "btn btn--ghost btn--wide", show)), el("p", "form__fine", "Nothing is locked yet. That comes next.")); };
    return AR.btnIco("dice", "Surprise me", "btn btn--ghost btn--loud", show);
  }
  /* slips that are still open: every shirt with how it stands */
  function slips(s){
    const a = (s.open || []).filter(x => x.picks && x.picks.length); if (!a.length) return null; const hot = x => x.picks.some(p => p.now && p.now.state === "in");
    a.sort((x, y) => hot(y) - hot(x)); const one = x => { const up = x.picks.filter(p => p.hit === 1).length, on = hot(x); return link("/slips#mine", "slp", h("span", "slp__h", h("span", null, on ? el("i", "livedot") : null, on ? "Live slip" : "Open slip"), h("b", "n", AR.num(x.win), STK.coin())), h("span", "slp__p", ...x.picks.slice(0, 6).map(p => AR.dye(h("span", "slp__s" + (p.hit === 1 ? " is-hit" : p.hit === 0 ? " is-miss" : ""), p.t ? (p.kind === "prop" || p.num ? ART.jersey(p.t, p.num, p.league) : ART.mark(p.t, p.league)) : ART.mark((p.teams || [])[0] || "", p.league), h("i", null, p.hit === 1 ? ico("check") : p.hit === 0 ? ico("x") : ico(p.s === "a" ? "up" : "down"))), p.t || (p.teams || [])[0], p.league))), h("span", "slp__f", el("b", "n", up + " of " + x.picks.length), " hit so far")); };
    const r = h("div", "rail rail--slips", ...a.slice(0, 6).map(one)); if (a.length === 1) r.classList.add("is-one"); return {rank:4.5, nodes:[r]};
  }
  /* picks are riding and their games are on, or start within the hour: the way to the one screen that has all of them. RAW is what the slips answered */
  /* what came in since /slips was open the last time ("slips_open" is its list): a win is the first thing they read here, a miss is one line. /slips has the big moment for it */
  function came(s){
    const book = AR.store.get("slips_open") || [], l = (s.done || []).filter(x => book.includes(x.id) && x.picks && x.picks.length), won = l.filter(x => x.status === "won"), x = won.sort((a, b) => b.paid - a.paid)[0] || l.find(x => x.status === "lost"); if (!x) return null;
    const who = p => p.kind === "prop" ? last(p.who) : p.kind === "spread" ? p.who : "The total", hits = x.picks.filter(p => p.hit === 1);
    if (!won.length){ const bad = x.picks.find(p => p.hit === 0); return {rank:2.5, nodes:[link("/slips#mine", "job job--in", h("span", "job__t", el("b", null, hits.length + " of " + x.picks.length + " hit"), el("small", null, (bad ? who(bad) + " got you." : "Your slip is gone.") + " Run it back.")), h("span", "job__p", ...x.picks.slice(0, 4).map(p => AR.dye(h("span", "mi__p" + (p.hit === 1 ? " is-hit" : p.hit === 0 ? " is-miss" : ""), p.kind === "prop" || p.num ? ART.jersey(p.t, p.num, p.league) : ART.mark(p.t || (p.teams || [])[0] || "", p.league), h("i", null, ico(p.hit === 1 ? "check" : p.hit === 0 ? "x" : "minus"))), p.t || (p.teams || [])[0], p.league))), ico("next"))]}; }
    const H = h("h1", "boss__q", "You won ", el("em", "boss__won", AR.num(won.reduce((n, q) => n + q.paid, 0))), " coins."); return {rank:.5, lead:true, nodes:[h("div", "boss boss--idle boss--won", h("div", "boss__g", STK.coins(24)), H, h("p", "boss__c", hits.length < 4 ? AR.names(hits.map(who)) + " came through." : hits.length + " for " + hits.length + ". Unreal."), h("div", "boss__b", link("/slips#mine", "btn is-go btn--loud", "Grab my coins")))]};
  }
  /* a prediction under wax (/calledit) that was decided since they looked. Its rules are a file of their own, only a phone that has one asks for it. The page does not wait long for it: no answer in time, then the next visit tells */
  async function wax(){
    const K = "calledit", at = () => AR.store.get(K) || {}, L = Object.values(at().calls || {}).filter(c => c && c.p); if (!L.some(c => !(c.res && c.res.r) || c.told !== c.res.r)) return null;
    if (!window.CALLED) await new Promise((ok, no) => { const s = el("script"); s.src = "/calledit-brain.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
    CALLED.nick = (t, lg) => ART.team(t, lg).nick; const got = (await CALLED.sweep(at(), ({a, ...q}) => AR.api(a, q), AR.now())).filter(x => x.res);
    if (got.length){ const D = at(); got.forEach(x => { const c = (D.calls || {})[x.id]; if (c && !(c.res && c.res.r)) Object.assign(c, {res:x.res, seen:AR.now()}); }); AR.store.set(K, D); }
    const n = CALLED.news(at())[0], c = n && at().calls[n.id]; if (!c) return null; const good = c.res.r === 1, who = AR.first(c.p.by || "");
    return {rank:good ? 1.8 : 2.6, say:good && c.own ? "You called it." : "", nodes:[link("/calledit#my=" + encodeURIComponent(n.id), "job tile--calledit job--sw", h("span", "job__s", AR.sticker("calledit")), h("span", "job__t", el("b", null, c.own ? good ? "Get your receipt" : "That one was wrong" : who + (good ? " called it" : " was wrong")), el("small", null, c.p.txt + ".")), ico("next"))]};
  }
  let RAW = null; function sweat(ds){
    const now = AR.now(), P = ds.filter(d => d && d.board && d.me).flatMap(d => (d.me.picks || []).map(p => (d.board.lines || []).find(l => l.id === p.l)).filter(l => l && !l.result)).concat(((RAW || {}).open || []).flatMap(x => (x.picks || []).filter(p => p.hit === null || p.hit === undefined)), RUN && RUN.live && !RUN.live.result ? [RUN.live] : []);
    const on = P.some(p => p.now && p.now.state === "in" || Date.parse(p.starts) <= now), next = P.map(p => Date.parse(p.starts)).filter(t => t > now).sort((a, b) => a - b)[0]; if (!on && !(next - now < 36e5)) return null;
    return {rank:4.4, nodes:[link("/sweat", "job tile--sweat job--sw", h("span", "job__s", AR.sticker("sweat")), h("span", "job__t", el("b", null, on ? "Your picks are live" : "Get on the couch"), el("small", null, on ? "Watch them all in one place." : "Your picks go live at " + AR.time(next) + ". All on one screen.")), ico("next"))]};
  }
  /* this week's division, one slim line under your level. Only for somebody who has played before. climb.js has the words, and the moment when a week is over */
  function climb(m){
    const c = AR.store.get("climb"); if ($("climb") || !(c && c.v === 1 || m && m.xp > 0)) return; const at = h("div"), go = () => { if (window.CLB) CLB.slim(at, true).then(() => CLB.show()).catch(() => {}); else at.remove(); };
    at.id = "climb"; at.style.minHeight = "62px"; $("me").after(at); if (window.CLB) go(); else { const s = el("script"); s.src = "/climb.js"; s.onload = go; s.onerror = () => at.remove(); document.head.append(s); }
  }
  async function back(){
    try { RINGS.fill($("rings")); } catch (_) { hide("rings"); }
    const box = $("now"); box.after($("day")); $("news").after($("crew")); climb(); todo(); const fire = AR.flame && AR.flame("row"); if (fire) $("todo-l").before(fire); AR.arcade("me").then(m => { M = m; top(m); climb(m); todo(); }).catch(() => hide("me")); AR.arcade("streak").then(r => { RUN = r; todo(); }).catch(() => {}); return now_();
  }
  /* the card on top goes with the games: asked again when somebody comes back to the page (also with the back button, from the show on /knockout), when the next kickoff or board is due, and every two minutes while the line is moving */
  let turn_ = 0, asked_ = 0, tick_ = 0, good_ = false; const again_ = old => { if (document.hidden || Date.now() - asked_ < (old || 45e3)) return; if (AR.open()){ tick_ = setTimeout(() => again_(1), 2e4); return; } now_(); };
  document.addEventListener("visibilitychange", () => { if (been && asked_) again_(); }); addEventListener("pageshow", e => { if (been && asked_ && e.persisted) again_(1); });
  async function now_(){
    const box = $("now"), my_ = ++turn_; clearTimeout(tick_); asked_ = Date.now(); const inn = await EX.token().catch(() => null), gid = AR.store.get("ko_group"), ask_ = (sport, group) => EX.call("knockout", Object.assign({action:"load"}, sport ? {sport} : null, group ? {group} : null), true), load = async sport => { if (!inn) return null; try { const d = gid ? await ask_(sport, gid) : null; return d && (d.group || !d.me) ? d : await ask_(sport); } catch (_) { return null; } }, [nfl, nba, sl, wx] = await Promise.all([load(), load("nba"), AR.arcade("slips").then(s => { RAW = s; return slips(s); }).catch(() => null), Promise.race([wax().catch(() => null), wait(1600).then(() => null)])]), G0 = [nfl, nba].map(d => d && d.group).find(Boolean) || null; if (nfl || nba) good_ = true; else if (inn && good_){ if (my_ === turn_) tick_ = setTimeout(() => again_(1), 3e4); return; }      /* no answer this time: the old card is better than none */
    /* only a league they play may be loud. The other one is a quiet line, and only as long as there is something else to do */
    const script_ = src => new Promise(ok => { const x = el("script"); x.src = src; x.onload = x.onerror = ok; document.head.append(x); }); if (inn && !window.WEEK) await script_("/week-brain.js");      /* asked with the group they looked at last, like /knockout does */
    const two = [[nfl, "nfl"], [nba, "nba"]].filter(x => x[0] && window.WEEK).sort((a, b) => mineFirst(a[1], b[1])), own = two.filter(x => WEEK.ours(x[0])), lone = two.length && !two.some(([d]) => WEEK.at(d).all.length > 1); two.forEach(x => WEEK.keep(x[0])); if (lone && !window.HOUSE) await script_("/house.js");
    const jobs = (own.length ? own : two).map(([d, g], i) => { try { const j = stand(d, g); if (j && !own.length) j.rank += i / 2; return j; } catch (_) { return null; } }).filter(Boolean); if (jobs.length && own.length === 1) two.filter(x => !own.includes(x)).forEach(([d, g]) => { try { const j = visit(d, g); if (j) jobs.push(j); } catch (_) {} }); if (!jobs.length){ let lost = false; const g = await boards().then(guest).catch(() => { lost = true; return null; }); jobs.push(g || (lost ? gone() : await idle())); } if (sl) jobs.push(sl); if (wx) jobs.push(wx); const paid = RAW && came(RAW); if (paid) jobs.push(paid); try { const tp = tape([nfl, nba]); if (tp) jobs.push(tp); } catch (_) {} const off = MINE && inn && !await boards().then(l => l.some(b => b.league === MINE && b.knockout !== false && b.status !== "final"), () => true) ? (MINE === "nba" ? nba : nfl) : null; if (off && off.next && !off.board && !jobs.some(j => j.nodes[0].querySelector(".boss__off"))) jobs.push({rank:4, nodes:[link(at(MINE), "job job--off", h("span", "job__t", el("b", null, "No " + NAME[MINE] + " knockout today"), el("small", null, back_(off.next).trim())), ico("next"))]}); jobs.sort((a, b) => a.rank - b.rank); { let led = false; jobs.forEach(j => { if (!j.lead) return; if (led && j.row){ j.nodes = [j.row]; j.lead = false; } led = true; }); } send(G0);      /* one job at a time: the most urgent one is a card, the others are lines */
    let H = null; if (!jobs.some(j => j.lead)){ const n = M && M.me && M.me.name, first = jobs.find(j => j.say); if (first) jobs.unshift(...jobs.splice(jobs.indexOf(first), 1)); H = h("h1", "hey"); AR.loud(H, first ? first.say : n ? "Good to see you, " + AR.first(n) + "." : "There you are."); }
    else { let first = true; jobs.forEach(j => { if (j.lead && !first) j.nodes.forEach(n => n.querySelectorAll("h1").forEach(x => { const y = el("h2", x.className); y.append(...x.childNodes); x.replaceWith(y); })); if (j.lead) first = false; }); }
    const sw = jobs[0].nodes[0].querySelector('a[href="/sweat"]') ? null : sweat([nfl, nba]); if (sw) jobs.splice(1, 0, sw);
    const all = G0 ? (G0.rows || []).concat(G0.exile || []) : [], nodes = jobs.flatMap(j => j.nodes), poke = nodes.find(n => n.classList.contains("poke")); if (all.length > 1){ hide("crew"); if (G0.id){ const b = h("div", "now__b", link("/group?g=" + encodeURIComponent(G0.id), "btn btn--ghost btn--small", ico("chat"), "Group chat")); if (poke){ nodes[nodes.indexOf(poke)] = b; b.prepend(poke); } else nodes.splice(nodes.findIndex(n => n.matches(".job,.boss")) + 1, 0, b); } }
    if (my_ !== turn_) return; const due = [nfl, nba].flatMap(d => d ? [d.board && d.board.first_at, d.board && d.board.shut_at, d.next && d.next.opens] : []).map(x => Date.parse(x) - AR.now() + 6e3).filter(x => x > 6e3).concat(jobs[0] && jobs[0].live ? 12e4 : []).sort((a, b) => a - b)[0]; if (due && due < 864e5) tick_ = setTimeout(() => again_(1), due); document.body.classList.toggle("in-danger", !!jobs[0] && jobs[0].rank === 0);
    box.replaceChildren(...[H].concat(nodes).filter(Boolean)); fit("now"); const r = box.querySelector(".rail--slips"); if (r) arrows(r); if (inn) weekly(box).catch(() => {});
  }
  /* The weekly league with real slips lives on the older pages. Whoever plays in one finds the way back to it here, everybody else never hears of it
     (and this phone does not ask again for three days). */
  async function weekly(box){
    const quiet = AR.store.get("no_weekly"); if (quiet && Date.now() - quiet < 3 * 864e5) return;
    const d = await EX.call("league", {action:"home"}), all = (d.leagues || []).filter(l => l.status !== "done"); if (!all.length){ AR.store.set("no_weekly", Date.now()); return; }
    const m = d.matchup, me = m && m[m.me], him = m && m[m.me === "a" ? "b" : "a"], n = him && him.user && AR.first(him.user.name), l = m ? m.league : all[0], seen = me && him && !m.hidden && Number.isFinite(me.points) && Number.isFinite(him.points);
    const say = !m ? l.status === "open" ? "Your weekly league. Not started yet." : "Your weekly league. No game this week." : !him ? "Your weekly league. A week off." : seen ? "You " + me.points + ", " + n + " " + him.points + ". Your weekly league." : "You against " + n + " this week.";
    box.append(link(m ? "/matchup" : "/league", "job job--wk", h("span", "job__s", him && him.user ? AR.guy(ID(him.user), "smug") : STK.trophy()), h("span", "job__t", el("b", null, l.name || "Weekly league"), el("small", null, say)), ico("next")));
  }
  /* played here before, but no login: the board is up and nobody holds their seat */
  function guest(list){
    const b = list.filter(x => x.knockout !== false && x.status !== "final" && x.lines.filter(open).length > 2).sort((x, y) => mineFirst(x.league, y.league) || Date.parse(x.first_at) - Date.parse(y.first_at))[0]; if (!b) return null; const mine = draft(b).picks.length, d = {board:b}, j = notyet(d, b.league, null), H = j.nodes[0].querySelector("h1"); H.replaceChildren(); AR.loud(H, mine >= 3 ? "Lock in your 3." : mine ? "Your 3 are not done." : "Pick 3. Don't get exiled.");
    if (MINE && b.league !== MINE){ const s = el("small", "boss__off"), say = nx => s.textContent = "No " + NAME[MINE] + " knockout right now." + back_(nx); say(null); j.nodes[0].querySelector(".boss__c").after(s); next(MINE).then(say); } return j;
  }
  /* a slip is in and its first game has not started: who is up first, and when. Asking for one more slip would be asking for what they just did */
  const riding = () => { const n = AR.now(), all = (RAW || {}).open || [], hot = all.find(x => (x.picks || []).some(p => p.now && p.now.state === "in")); if (hot) return {live:true, up:hot.picks.filter(p => p.hit === 1).length, of:hot.picks.length}; const l = all.flatMap(x => x.picks || []), p = l.filter(p => Date.parse(p.starts) > n).sort((a, b) => Date.parse(a.starts) - Date.parse(b.starts))[0]; return p ? {at:p.starts, who:p.kind === "prop" ? last(p.who) : p.kind === "spread" ? "The " + p.who : "The first game"} : null; };
  /* nothing to pick and nothing at stake: one of today's games gets the big button, with the clock to the next board under it */
  async function idle(){
    const nx = await soonest(), all = await boards().catch(() => []), on = all.find(up_), ride = on ? null : riding(), alt = on || ride ? null : tonight(all), k = along(on) ? "call" : three().find(k => !doneBy(M, k)) || three()[0], H = h("h1", "boss__q"); AR.loud(H, on ? "The picks are locked." : ride ? ride.live ? "Your slip is live." : "Your slip is in." : alt ? "Pick 3 for free coins." : "Play this while you wait.");
    return {rank:2, lead:true, nodes:[h("div", "boss boss--idle", h("div", "boss__g", ride && ride.live ? AR.sticker("sweat") : alt ? AR.sticker("slips") : pic(k)), H, h("p", "boss__c", ride && ride.live ? el("i", "livedot") : ico("clock"), ride && ride.live ? ride.up + " of " + ride.of + " hit so far." : ride ? h("span", null, ride.who + " is up first, in ", AR.count(el("b", "n"), ride.at)) : nx ? h("span", null, (nx.lg === "nba" ? "NBA, " : "") + nx.name + " opens in ", AR.count(el("b", "n"), nx.opens)) : AR.rest() || "The next board is on its way."), h("div", "boss__b", ride && ride.live ? link("/sweat", "btn is-go btn--loud", "Watch it") : alt ? link("/slips?league=" + alt.league, "btn is-go btn--loud", "Build a slip") : instead(k), on ? link(at(on.league), "btn btn--ghost btn--loud", "Watch the board") : null))]};
  }

  /* the server did not answer: say so, give them a game for the wait, and ask again (arena.js presses that button by itself) */
  function gone(){
    const k = three().find(k => !doneBy(M, k)) || three()[0], g = G(k), H = h("h1", "boss__q"); AR.loud(H, "No signal.");
    return {rank:2, lead:true, nodes:[h("div", "boss boss--idle", h("div", "boss__g", pic(k)), H, h("p", "boss__c", "Your picks did not load. We keep trying."), h("div", "boss__b", link(g.path, "btn is-go btn--loud", "Play " + g.name), btn("Try again", "btn btn--ghost btn--loud", () => back())))]};
  }

  /* the login is the biggest file of all, and somebody who has never been here does not need it to see the page. start.html leaves it out for them, it comes
     once everything else is there (AR.lib in arena.js), or at the first tap on Log in */
  const lib = AR.lib;
  if (!EX.sb){ document.addEventListener("click", e => { const b = !EX.sb && e.target.closest && e.target.closest("[data-login]"); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); lib().then(() => b.click(), () => EX.toast("No internet right now. Try again in a moment.", true)); }, true); }

  /* ================= start ================= */
  /* what is out of view lies still, the blinking stickers of the kit too */
  const rest = new IntersectionObserver(e => e.forEach(x => x.target.classList.toggle("off", !x.isIntersecting)), {rootMargin:"120px 0px"}); document.querySelectorAll(".st>section,.st>.story").forEach(n => rest.observe(n));
  if (been) { back(); near($("live"), hot, 700); near($("perf-row"), () => { dressed(); perfRow(); play($("perf-row")); }, 200, true); addEventListener("pageshow", e => { if (e.persisted) perfRow(); }); } else { stage(); hero(); near($("perf"), () => dressed().then(perf), 160, true); near($("four"), four, undefined, true); near($("three"), quick, undefined, true); locker(); }
  if (been) strip(); else boards().catch(() => {}).then(() => calmly(strip, 1500));      /* the first man goes before the scores: a tap on him is answered at once */
  near($("week"), week, undefined, true); near($("packs"), pack, undefined, true); near($("news"), () => news().catch(() => hide("news"))); near($("crew"), crew, undefined, true);
  const rest_ = () => { ahead(); setTimeout(dressed, 900); }; if (document.readyState === "complete") rest_(); else addEventListener("load", rest_);
})();
