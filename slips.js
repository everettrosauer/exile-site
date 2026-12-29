/* Slips: pick 2 to 6 players, over or under, with free coins. All of them have to hit, and every pick makes it pay more (3x up to 40x).
   Two views: the board (every line that is up, NFL and NBA) and my slips (paper tickets that fill up live).
   The board comes from the function "knockout". Coins and slips come from AR.arcade: the server for players with a login, this device for everybody else.
   A slip travels in a link, /slips?copy=f26w16-1a-m12b.b261227-3a&from=Maya (board, then line and side), and whoever opens it can tail it
   (same picks) or fade it (every side turned around). Links from before (?s=<board>.<line>.<a|b>,...) still open. */
(function(){
  "use strict";
  const {$, el} = EX, {h, btn, ico} = AR, PAYS = AR.PAYS, MAX = 6, MIN = 2, CHIPS = [10, 50, 100, 250, 500], TOP = 500, LAP = matchMedia("(min-width:1000px)"), KEEP = "slips_tray", BOOK = "slips_open";
  const S = {all:[], by:new Map(), league:"all", stat:"", game:"", q:"", sort:"", picks:[], stake:100, coins:null, view:"board", mine:null, blocks:[], at:0, shown:0, busy:false, up:false};
  const STATS = [["points", "Points"], ["rebounds", "Rebounds"], ["assists", "Assists"], ["threes", "Threes"], ["points + rebounds + assists", "Pts + reb + ast"], ["passing yards", "Pass yards"], ["TD passes", "Pass TDs"], ["rushing yards", "Rush yards"], ["receiving yards", "Rec yards"], ["catches", "Catches"], ["rushing + receiving yards", "Rush + rec yards"], ["kicking points", "Kick points"], ["total", "Totals"], ["spread", "To win"]];
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s, statOf = l => l.kind === "prop" ? l.what : l.kind, plain = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const tidy = n => String(n || "").replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, ""), lastName = l => { const w = tidy(l.who || l.label), k = w.indexOf(" "); return l.kind === "total" ? (l.teams || []).join(" @ ") || w : l.kind === "spread" || k < 0 ? w : w.slice(k + 1); };
  const sum = (list, f) => list.reduce((n, x) => n + f(x), 0), coin = () => STK.coin(), open_ = l => !AR.shut_(l), buzz = ms => { if (!navigator.userActivation || navigator.userActivation.hasBeenActive) AR.buzz(ms); };

  /* ---------- the lines, as one list ---------- */
  async function lines(){
    const d = await EX.call("knockout", {action:"lines"}, true); if (d.now) AR.skew = Math.abs(Date.parse(d.now) - Date.now()) > 90e3 ? Date.parse(d.now) - Date.now() : 0;
    const all = []; (d.boards || []).forEach(b => [].concat(b.lines || [], b.more || []).forEach(l => { l.bd = b.id; l.k = b.id + "." + l.id; l.league = l.league || b.league; l.at = Date.parse(l.starts); l.no = all.length; l.gk = l.league + "|" + l.game; l.words = plain([l.who, l.game, l.what].concat((l.teams || []).map(t => { const x = ART.team(t, l.league); return t + " " + x.city + " " + x.nick; })).join(" ")); all.push(l); }));
    S.all = all; S.by = new Map(all.map(l => [l.k, l]));
    S.picks = S.picks.map(p => ({l:S.by.get(p.l.k) || p.l, s:p.s, gone:!S.by.get(p.l.k)}));
  }
  const fits = (l, but) => (S.league === "all" || l.league === S.league) && (but === "game" || !S.game || S.game === l.gk) && (but === "stat" || !S.stat || S.stat === statOf(l)) && plain(S.q).split(/\s+/).every(w => l.words.includes(w));
  const picked = l => { const p = S.picks.find(x => x.l.k === l.k); return p ? p.s : null; };

  /* ---------- the filters ---------- */
  /* One row on top of the cards: the league, the kind of line, and one button for the rest (sort, games, search). It stays under the top bar while the cards go by. A laptop has the search on the page as well. */
  const again = () => { rails(); feed(); up(); }, up = () => { const n = $("slf"); if (n.classList.contains("is-stuck")) scrollTo({top:Math.max(0, scrollY + $("board").getBoundingClientRect().top - (parseFloat(getComputedStyle(n).top) || 0)), behavior:"instant"}); };
  function filters(){
    const seg = AR.leagues(S.league, k => { S.league = k; AR.store.set("slips_all", k === "all" ? AR.store.get("league") : null); S.game = ""; S.stat = ""; again(); }, [["all", "All"]]); seg.prepend(seg.lastChild); seg.classList.add("flt__l"); AR.fill("flt", seg);
    AR.fill("find", finder(q => { S.q = q; if (q) S.stat = S.game = S.sort = ""; rails(); feed(); }, S.q)); seat();
  }
  function finder(fn, v){
    const f = h("label", "find", ico("search")), i = el("input"); i.type = "search"; i.placeholder = "Find a player or a team"; i.setAttribute("aria-label", "Find a player or a team"); i.autocomplete = "off"; i.enterKeyHint = "search"; i.value = v || ""; let t = 0;
    i.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => fn(i.value.trim()), 130); }); i.addEventListener("keydown", e => { if (e.key === "Enter") i.blur(); }); f.append(i); return f;
  }
  const gamesNow = () => { const g = new Map(); S.all.filter(l => S.league === "all" || l.league === S.league).forEach(l => { const x = g.get(l.gk) || {l, n:0}; if (open_(l)) x.n++; g.set(l.gk, x); }); return [...g.values()].sort((a, b) => !a.n - !b.n || a.l.at - b.l.at); };
  /* How his last five went against this very number: up is the share that went over it, by how far on average */
  const form = l => { const v = (l.card && l.card.last || []).map(x => x.v).filter(x => typeof x === "number"); return v.length < 3 ? null : {up:v.filter(x => x > l.line).length / v.length, by:sum(v, x => x) / v.length / (l.line || 1)}; };
  const SORT = {"":["clock", "Up next", "In the order they start"], hot:["fire", "On fire", "Over in the last five, most first"], cold:["ice", "Ice cold", "Under in the last five, most first"]}, SIGN = {fire:() => STK.flame(9), ice, clock:() => ico("clock")};
  function ice(){ const n = document.createElement("template"); n.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3 43 13v21L24 45 5 34V13z" fill="#EAF6FF" stroke="#0A1440" stroke-width="3" stroke-linejoin="round"/><path d="M24 24 43 13v21L24 45z" fill="#7FB8FF"/><path d="M24 24 5 13v21l19 11z" fill="#B9DCFF"/><path d="M24 3 43 13 24 24 5 13z" fill="#fff"/><path d="M24 3 43 13v21L24 45 5 34V13z" fill="none" stroke="#0A1440" stroke-width="3" stroke-linejoin="round"/><path d="M11 21v8M31 34l6-3.500" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="17" cy="30" r="1.800" fill="#0A1440"/><circle cx="31" cy="27" r="1.800" fill="#0A1440" opacity="0"/></svg>'; return n.content.firstChild; }
  /* Everything else, in a pop out: who, how the cards are sorted, which game */
  let F = null;
  function sift(){
    let q = ""; const body = h("div", "sft__b"), go = btn("", "btn btn--wide btn--loud is-go sft__go", () => AR.shut()), set = fn => { fn(); buzz(8); again(); draw(); };
    const count = () => S.all.filter(l => fits(l) && open_(l) && (!S.sort || form(l))).length, tile = (on, cls, fn, ...kids) => { const b = btn("", cls, fn); b.append(...kids); b.setAttribute("aria-pressed", String(on)); return b; };
    const draw = () => {
      const at = document.activeElement, was = at && body.contains(at) ? at.dataset.k : ""; go.replaceChildren("Show " + AR.plural(count(), "line")); go.disabled = !count(); go.hidden = !!q;
      if (q){
        const seen = new Map(); S.all.filter(l => plain(q).split(/\s+/).every(w => l.words.includes(w))).forEach(l => { const k = l.kind === "prop" ? l.league + l.who : l.gk; const x = seen.get(k) || {l, n:0}; if (open_(l)) x.n++; seen.set(k, x); }); const w0 = plain(q).split(/\s+/)[0], near2 = l => l.kind !== "prop" ? 2 : (" " + plain(l.who)).includes(" " + w0) ? 0 : 1, list = [...seen.values()].sort((a, b) => !a.n - !b.n || near2(a.l) - near2(b.l)).slice(0, 7);      /* a name that starts like that comes first */
        AR.fill(body, list.length ? h("ul", "sft__p", ...list.map(({l, n}) => { const v = AR.view(l), man = l.kind === "prop", b = btn("", "sfp" + (n ? "" : " is-off"), () => { S.sort = S.stat = ""; S.game = man ? "" : l.gk; S.q = man ? tidy(l.who) : ""; if (S.league !== "all") S.league = l.league; filters(); again(); AR.shut(); }); b.append(h("span", "sfp__a", man ? ART.jersey(v.mine, v.no, v.g) : ART.mark(v.t[0], v.g)), h("span", "sfp__t", el("b", null, man ? tidy(l.who) : v.t.join(" @ ")), el("small", null, (man ? l.card && l.card.t ? l.card.t + " · " + l.card.pos + " · " : "" : "The whole game · ") + (n ? AR.near(l.starts) : "Started"))), h("span", "sfp__n n", n ? String(n) : "0", el("small", null, n === 1 ? "line" : "lines"))); AR.dye(b.firstChild, v.mine || v.t[0], v.g); return h("li", null, b); })) : h("div", "sft__no", STK.empty("search"), el("p", null, "Nobody called " + q + " on the board. Try a last name or a team."))); return;
      }
      const g = gamesNow();
      AR.fill(body, h("div", "sft__s", ...Object.entries(SORT).map(([k, [sign, t, d]]) => { const b = tile(S.sort === k, "sfs sfs--" + sign, () => set(() => { S.sort = k; }), h("span", "sfs__i", SIGN[sign]()), h("b", null, t)); b.dataset.k = "s" + k; b.title = d; return b; })), el("p", "sft__d", SORT[S.sort][2] + "."), h("div", "hd sft__h", el("h3", null, "Games"), S.game ? btn("Every game", "linkbtn", () => set(() => { S.game = ""; })) : null),
        h("div", "sft__g", ...g.map(({l, n}) => { const t = AR.view(l).t, on = S.game === l.gk, b = tile(on, "sfg" + (n ? "" : " is-off"), () => set(() => { S.game = on ? "" : l.gk; if (!on) S.stat = ""; }), h("span", "sfg__m", ART.mark(t[0], l.league), ART.mark(t[1], l.league, true)), h("span", "sfg__t", el("b", null, t.join(" @ ")), el("small", null, n ? AR.near(l.starts) : "Started"))); b.dataset.k = l.gk; b.setAttribute("aria-label", l.game + ". " + (n ? AR.near(l.starts) + ". " + AR.plural(n, "line") : "Started")); return b; })));
      if (was){ const b = [...body.querySelectorAll("[data-k]")].find(x => x.dataset.k === was); if (b) b.focus({preventScroll:true}); }
    };
    F = h("div", "sft", finder(v => { q = v; draw(); }, ""), body, go); draw(); AR.sheet("Find your player", F);
  }
  const chip = (cls, on, fn, ...kids) => { const b = btn("", cls, fn); b.append(...kids.filter(Boolean)); b.setAttribute("aria-pressed", String(on)); return b; };
  function rails(){
    const has = new Map(); S.all.filter(l => fits(l, "stat") && open_(l)).forEach(l => has.set(statOf(l), (has.get(statOf(l)) || 0) + 1)); if (S.stat && !has.has(S.stat)) has.set(S.stat, 0);
    const order = STATS.filter(([k]) => has.has(k)).concat([...has.keys()].filter(k => !STATS.some(x => x[0] === k)).map(k => [k, cap(AR.stat(k))]));
    AR.fill("stats", ...order.map(([k, t]) => chip("chip2", S.stat === k, () => { S.stat = S.stat === k ? "" : k; buzz(8); again(); }, t, S.stat === k ? ico("x") : null)));      /* no chip that says All: the league next to it has one. A chip that is on comes off with a second tap */
    const at = $("stats"), on = at.querySelector("[aria-pressed=\"true\"]"); if (on) at.scrollTo({left:on.previousSibling ? Math.max(0, on.offsetLeft - 60) : 0, behavior:"instant"}); if (at.see) at.see();
    /* What was picked in the pop out stands under the row as chips that come off, so nobody wonders where the other cards went */
    const g = S.game && S.all.find(l => l.gk === S.game), t = g ? AR.view(g).t : [], tag = (art, words, fn) => { const b = btn("", "slon__c", () => { fn(); buzz(8); filters(); again(); }); b.append(...[].concat(art), el("b", null, words), ico("x")); b.setAttribute("aria-label", words + ". Take it off"); return b; };
    const tags = [g ? tag([ART.mark(t[0], g.league), ART.mark(t[1], g.league, true)], t.join(" @ "), () => { S.game = ""; }) : null, S.q && !(LAP.matches && $("find").contains(document.activeElement)) ? tag(ico("search"), S.q, () => { S.q = ""; }) : null].filter(Boolean);
    AR.fill("on", ...tags).hidden = !tags.length; const n = tags.length + (S.sort ? 1 : 0); $("more-n").hidden = !n; $("more-n").textContent = String(n);
  }

  /* ---------- the feed: cards in groups by start time, drawn a few at a time so a phone stays smooth ---------- */
  const today = iso => { const d = new Date(iso), n = new Date(AR.now()); return d.toDateString() === n.toDateString() ? (d.getHours() >= 17 ? "Tonight" : "Today") + " " + AR.time(iso) : AR.when(iso); };
  const card = (l, i) => { const c = AR.card(l, {key:l.k, side:picked(l), i:i || 0, pick, wide:l.wide, sideOf:() => picked(l)}); const v = AR.view(l), at = l.kind === "total" || !v.mine ? -1 : v.t.indexOf(v.mine), foe = at < 0 ? "" : (at ? "vs " : "at ") + ART.team(v.t[at ? 0 : 1], v.g).nick; c.querySelector(".kc__vs").textContent = S.sort ? (foe ? foe + " · " : "") + v.at : foe || (l.kind === "total" ? "The whole game" : v.vs); return c; };      /* when it starts is the title over the cards. Only a sorted list has games of all times, there every card says it */
  /* when new lines come up: the server makes them from 10 am in New York on */
  const up_ = () => { const t = Date.parse(AR.nextDay()) + 6 * 36e5; return AR.rest() || "New ones come up " + AR.near(new Date(t - AR.now() > 864e5 ? t - 864e5 : t).toISOString(), true) + "."; };
  /* From the last tip off until the next morning every line is closed. Nobody came for a wall of grey cards: first when new ones come up, then something to do until then. The closed ones wait behind a button */
  function dusk(){
    const on = S.all.some(l => l.now && l.now.state === "in" || !l.result && AR.now() - l.at < 3 * 36e5), hr = new Date(AR.now()).getHours();
    const men = [...new Map(S.all.filter(l => l.kind === "prop" && l.card).map(l => [l.card.pid || l.who, AR.view(l)])).values()].slice(0, 7), line = h("span", "dusk__r", ...men.map(v => h("i", "", ART.jersey(v.mine, v.no, v.g)))); line.setAttribute("aria-hidden", "true");      /* tonight's shirts hang on the line, the lights are out */
    const n = none("slips", on ? "The games are on" : hr > 16 || hr < 5 ? "That's it for tonight" : "You're early", "Every line is closed. " + up_(), linkTo(on ? "/call" : "/games", on ? "Play along live" : "Today's games"), btn(on ? "See how it goes" : "See how they went", "btn btn--ghost", () => { S.peek = true; rails(); feed(); })); n.classList.add("is-dusk"); if (men.length > 3) n.prepend(line); return n;
  }
  function feed(){
    const night = S.all.length > 0 && !S.peek && !S.stat && !S.game && !S.q && !S.sort && !S.all.some(open_); [$("slf"), $("find"), $("dice")].forEach(n => n.classList.toggle("is-none", !S.all.length || night)); $("duo").classList.toggle("is-night", night);
    const list = S.all.filter(l => fits(l) && (!S.sort || (open_(l) && form(l)))), team = l => l.kind === "prop" ? 0 : 1, live = list.filter(open_).sort((a, b) => a.at - b.at || team(a) - team(b) || a.no - b.no), shut = list.filter(l => !open_(l)).sort((a, b) => a.at - b.at || a.no - b.no), groups = [], plainView = !S.stat && !S.game && !S.q && !S.sort;
    if (S.sort && live.length){ const w = S.sort === "hot" ? 1 : -1, f = new Map(live.map(l => [l, form(l)])); groups.push({at:0, title:SORT[S.sort][1], list:live.sort((a, b) => w * (f.get(b).up - f.get(a).up) || w * (f.get(b).by - f.get(a).by) || a.no - b.no)}); }      /* who is hot, or cold, against his own number */
    else live.forEach(l => { const g = groups[groups.length - 1]; if (g && g.at === l.at) g.list.push(l); else groups.push({at:l.at, iso:l.starts, list:[l]}); }); if (shut.length && !night) groups.push({shut:true, list:shut});
    S.blocks = []; let n = 0; groups.forEach((g, i) => { S.blocks.push({hd:g, first:!i}); g.list.forEach((l, k) => { l.wide = g.list.length % 2 === 1 && k === g.list.length - 1; S.blocks.push({l}); n++; if (plainView && n === 4) S.blocks.push({x:LAP.matches ? "both" : "penny"}); if (plainView && !LAP.matches && n === 10) S.blocks.push({x:"run"}); }); });
    if (plainView && n && n < 4) S.blocks.push({x:LAP.matches ? "both" : "penny"}); if (plainView && !LAP.matches && n && n < 10) S.blocks.push({x:"run"}); S.at = 0; S.grid = null; const box = $("feed"); box.replaceChildren(); box.removeAttribute("aria-busy");
    const dry = S.league !== "all" && plainView && !live.length && S.all.some(open_), off = S.league.toUpperCase(), on = off === "NBA" ? "NFL" : "NBA";      /* the league this phone likes has nothing left to tap: say so, and show the way */
    [$("stats").parentNode, $("more")].forEach(n => n.classList.toggle("is-none", !S.all.length || dry)); if (dry) box.append(h("div", "slgo pan pan--flat", h("div", null, el("h3", null, shut.length ? off + " lines are closed" : "No " + off + " lines right now"), el("p", null, (shut.length ? "Every game has started. " : AR.off(S.league) ? AR.off(S.league) + " " : "Back on the next game day. ") + "The " + on + " is still open.")), btn("Show " + on, "btn is-go", () => { S.league = on.toLowerCase(); filters(); rails(); feed(); })));
    else if (night) box.append(dusk());
    else if (!list.length) box.append(!S.all.length ? none("slips", "No lines are up right now", up_() + " Play something else until then.", linkTo("/games", "All games")) : none("search", S.q ? "Nobody called " + S.q + " on the board" : "Nothing here right now", S.q ? "Try a last name or a team." : "Try another stat or another game.", btn("Show everything", "btn is-go", () => { S.q = S.stat = S.game = S.sort = ""; S.league = "all"; filters(); rails(); feed(); })));
    full(); more(12); pull();
  }
  function more(n){
    while (n > 0 && S.at < S.blocks.length){
      const b = S.blocks[S.at++]; if (b.hd){ const g = b.hd, c = b.first && g.iso && g.at - AR.now() < 36e5 ? h("span", "slleft", "Starts in ", AR.count(el("b", "n"), g.iso, () => { const t = c.closest(".slhd"); c.remove(); if (t) t.firstChild.textContent = "Closed"; tick(true); })) : null; S.grid = el("div", "kgrid"); $("feed").append(h("div", "hd slhd", g.title ? h("h2", "slhd__s", SIGN[SORT[S.sort][0]](), g.title) : el("h2", null, g.shut ? "Closed" : today(g.iso)), h("span", "slhd__n", c, el("span", null, AR.plural(g.list.length, "line")), g.title ? btn("Clear", "linkbtn", () => { S.sort = ""; again(); }) : null)), S.grid); }
      else if (b.x){ const x = b.x === "penny" ? penny() : b.x === "run" ? run() : both(); if (x) S.grid.append(x); }
      else { const c = card(b.l, S.shown++ % 12); c.classList.add("is-rise"); S.grid.append(c); n--; }
    }
  }
  const pull = () => { let k = 0; while (S.view === "board" && S.at < S.blocks.length && k++ < 20 && $("end").getBoundingClientRect().top < innerHeight + 900) more(8); };
  const none = (k, t, p, ...go) => h("div", "none", STK.empty(k), el("h2", null, t), el("p", null, p), h("div", "actions", ...go)), linkTo = (u, t, cls) => { const a = el("a", cls || "btn is-go", t); a.href = u; return a; };
  const full = () => $("feed").classList.toggle("is-full", S.picks.length >= MAX);
  /* A card is drawn again where it stands: when it was tapped, and when its line closed. */
  function redraw(l){
    document.querySelectorAll("#feed .kc[data-l=\"" + l.k + "\"]").forEach(c => { const at = document.activeElement, s = c.contains(at) ? at.dataset.s || "top" : "", n = card(S.by.get(l.k) || l), on = picked(l); if (on) n.classList.add("is-new"); c.replaceWith(n); if (s) (n.querySelector("[data-s=\"" + s + "\"]") || n.querySelector(".kc__top")).focus({preventScroll:true}); });
    document.querySelectorAll(".hot__b[data-l=\"" + l.k + "\"]").forEach(b => { const on = picked(l) === b.dataset.s; b.setAttribute("aria-pressed", String(on)); b.closest(".hot").classList.toggle("is-on", on); });
  }

  /* ---------- a pick goes on or off the slip. The rules are told here, so the server never has to say no ---------- */
  const save = () => AR.store.set(KEEP, {p:S.picks.map(p => [p.l.k, p.s]), stake:S.stake}), games = () => new Set(S.picks.map(p => p.l.game)).size;
  function pick(l, s, from){
    const at = S.picks.findIndex(p => p.l.k === l.k); if (at < 0 && !open_(l)){ AR.toast(l.label + " is closed. Pick another one."); return; }
    const src = from ? from.querySelector(".pic .art") : null; let old = null;
    if (at >= 0 && S.picks[at].s === s){ off(l); return; }
    if (at >= 0) S.picks[at].s = s;
    else {
      const twin = l.kind === "prop" ? S.picks.findIndex(p => p.l.kind === "prop" && p.l.who === l.who && p.l.game === l.game) : -1;
      if (twin >= 0){ old = S.picks[twin].l; S.picks[twin] = {l, s}; AR.toast("One pick a player. " + lastName(l) + " is on " + AR.stat(l.what) + " now."); }
      else if (S.picks.length >= MAX){ AR.toast("6 is the most. Take one off first."); buzz([20, 40, 20]); shake(); return; }
      else S.picks.push({l, s});
    }
    buzz(12); const more2 = at < 0 && !old, n0 = S.picks.length; S.fresh = l; save(); tray(); if (old) redraw(old); redraw(l); full(); const seat = document.querySelector("#tray .kslot[data-l=\"" + l.k + "\"]"); if (more2 && src && n0) AR.fly(src.isConnected ? src : [...document.querySelectorAll("#feed .kc.is-on")].filter(c => c.dataset.l === l.k).map(c => c.querySelector(".pic .art"))[0], seat);      /* the card was drawn again a moment ago: his shirt leaves from the new one. The first one comes up with the slip itself */ if (more2 && n0 === MAX) AR.toast("Six deep. This one pays 40x.");
  }
  function off(l){ S.picks = S.picks.filter(p => p.l.k !== l.k); S.fresh = null; buzz(8); save(); tray(); redraw(l); full(); }
  const shake = () => { const n = document.querySelector("#tray .kslots"); if (n){ n.classList.remove("is-no"); void n.offsetWidth; n.classList.add("is-no"); } };
  /* A whole slip at once: from Penny, from the dice, from a friend. */
  function fill(list, say, from){
    const was = S.picks.slice(), ok = list.filter(p => p.l && open_(p.l)).slice(0, MAX); if (!ok.length){ AR.toast("Those games have started. Pick your own."); return false; }
    S.picks = ok.map(p => ({l:p.l, s:p.s})); S.fresh = null; save(); view("board"); tray(); was.concat(S.picks).forEach(p => redraw(p.l)); full(); buzz([12, 30, 12]);
    if (from) from.querySelectorAll(".mc:not(.is-shut) .pic .art").forEach((a, i) => setTimeout(() => AR.fly(a, document.querySelectorAll("#tray .kslot.is-on")[i]), i * 90));
    if (!S.hush) AR.toast(ok.length < list.length ? ok.length + " of " + list.length + " are still open. " + say : say); return true;
  }

  /* ---------- the slip at the bottom of a phone, at the side of a laptop ---------- */
  const stakeNow = () => Math.max(10, Math.min(TOP, S.stake, S.coins === null ? TOP : Math.floor(S.coins / 10) * 10 || 10)), multNow = () => PAYS[S.picks.length] * (S.picks.length >= MIN ? 1 : 0);
  function same(){ const k = p => p.map(x => x.b + "." + x.l + "." + x.s).sort().join(); const me = k(S.picks.map(p => ({b:p.l.bd, l:p.l.id, s:p.s}))); return !!(S.mine && S.mine.open || []).some(x => k(x.picks) === me); }
  /* What the big button says and does right now. The tray and the slip up close ask the same thing. */
  function next(){
    const n = S.picks.length, r = S.mine && S.mine.refill, no = (word, hint) => ({word, hint, ready:false, go:place}); if (S.busy) return no("Printing", ""); if (!n) return {word:"Surprise me", ready:true, go:surprise, hint:"Tap over or under on 2 to 6 players."};
    if (n < MIN) return no("Pick 1 more", "Two picks pay 3x. Six pay 40x."); if (games() < 2) return no("Add another game", "These are all from one game. Add a pick from another one.");
    if (S.coins !== null && S.coins < 10) return r && r.can ? {word:"Get " + r.coins + " free coins", ready:true, go:refill, hint:"You are out of coins. Here is a fresh start."} : no("Out of coins", (S.mine && S.mine.open || []).length ? "Coins come back when a slip hits, or on Monday." : "More free coins tomorrow.");
    return same() ? no("Already in", "You have this exact slip in. Change one pick.") : {word:"Lock it in", ready:true, go:place, hint:n < MAX ? "One more pick makes it " + PAYS[n + 1] + "x." : "The biggest slip there is."};
  }
  function tray(){
    const n = S.picks.length, m = multNow(), st = stakeNow(), win = st * m, box = $("tray"), had = document.activeElement && box.contains(document.activeElement) ? document.activeElement : null, hadL = had && had.dataset.l, was = S.was || {m:0, win:0}, {word, ready, go, hint} = next();
    const mult = h("span", "slx__m" + (m ? " is-on" : "") + (m !== was.m && m ? " is-jump" : ""), el("b", "n", m ? m + "x" : "3x")), purse = h("span", "slx__c", coin(), el("b", "n js-coins", S.coins === null ? "" : AR.num(S.coins)));
    const steps = h("ol", "lad", ...[2, 3, 4, 5, 6].map(i => { const x = h("li", n >= i ? "is-on" + (n === i ? " is-top" : "") : "", el("i"), el("b", "n", PAYS[i] + "x")); x.style.setProperty("--k", i - 1); return x; })); steps.setAttribute("aria-hidden", "true");
    const up = btn("", "slx__s", () => stakeSheet()); up.append(coin(), h("span", null, el("small", null, "Stake"), el("b", "n", AR.num(st))), ico("chev")); up.setAttribute("aria-label", "Stake " + st + " coins. Change it");
    const extra = h("div", "slx", steps, h("p", "slx__h", hint), mult, up, LAP.matches && n >= MIN ? stakeBox(() => trayWin()) : null);
    const seats = AR.tray(box, {picks:S.picks.map(p => ({l:p.l, s:p.s, key:p.l.k})), need:MIN, max:MAX, title:"Your slip", word, ready, go, drop:LAP.matches ? off : entry, id:"lock", fresh:S.fresh, extra});
    [...seats.children].forEach((x, i) => { if (i < n) return; if (i > Math.max(n, 1)) x.classList.add("is-far"); if (i === n) x.classList.add("is-next"); x.firstChild.textContent = i ? PAYS[i + 1] + "x" : "1"; const t = x.querySelector(".kslot__t"); if (t) t.textContent = i === n ? "Tap over or under" : "Pays " + PAYS[i + 1] + "x"; });
    if (!LAP.matches) S.picks.forEach((p, i) => seats.children[i].setAttribute("aria-label", AR.say(p.l, p.s) + ". Open your slip")); box.dataset.n = n; near();
    box.querySelector(".kbar__h .n").replaceWith(purse); const up1 = n && box.classList.contains("is-empty"); box.className = "kbar" + (n ? "" : " is-empty") + (ready && n ? " is-ready" : "") + (up1 ? " is-up" : ""); const lock = $("lock");
    if (!n){ lock.replaceChildren(ico("dice"), "Surprise me"); lock.classList.remove("is-go"); } else if (ready && go === place) lock.replaceChildren(el("b", null, word), h("small", null, AR.num(st) + " to win ", el("span", "js-win", AR.num(win))));
    if (m && win !== was.win){ const w = lock.querySelector(".js-win"); if (w) AR.roll(w, was.win, win, v => AR.num(Math.round(v))); } if (m > was.m && S.ready) jump(box.querySelector(LAP.matches ? ".lad .is-top b" : ".slx__m"), m); S.was = {m, win}; S.fresh = null;
    if (hadL){ const b = [...box.querySelectorAll(".kslot.is-on")].find(x => x.dataset.l === hadL) || box.querySelector(".kslot.is-on") || lock; b.focus({preventScroll:true}); } else if (had && had.id === "lock") lock.focus({preventScroll:true});
    if (S.purse) S.purse.setAttribute("aria-label", (S.coins === null ? "Your" : AR.num(S.coins)) + " coins. See my slips"); document.body.classList.toggle("has-tray", !box.hidden && (n > 0 || LAP.matches)); document.querySelectorAll(".js-coins").forEach(x => { if (S.coins !== null && !x.dataset.go) x.textContent = AR.num(S.coins); });
  }
  /* One more pick and it pays more: the new number jumps out of the slip, and the phone ticks along. Six picks get the big one */
  function jump(at, m){
    buzz(m === PAYS[MAX] ? [14, 40, 14, 40, 60] : [10, 30, 10 + m]); if (!at || AR.CALM.matches) return; const r = at.getBoundingClientRect(); if (!r.width) return; document.querySelectorAll(".jmp").forEach(x => x.remove());
    const n = h("span", "jmp" + (m === PAYS[MAX] ? " is-max" : ""), el("i"), ...[0, 1, 2, 3, 4, 5].map(i => { const c = h("s", null, coin()); c.style.setProperty("--a", (i * 60 - 150) + "deg"); return c; }), el("b", "n", m + "x")); n.setAttribute("aria-hidden", "true"); n.style.left = r.left + r.width / 2 + "px"; n.style.top = r.top + r.height / 2 + "px"; document.body.append(n); setTimeout(() => n.remove(), 1200);
  }
  const trayWin = () => { const m = multNow(), st = stakeNow(), lock = $("lock"), w = lock && lock.querySelector(".js-win"); if (w) lock.lastChild.replaceChildren(AR.num(st) + " to win ", el("span", "js-win", AR.num(st * m))); const b = document.querySelector("#tray .slx__s b"); if (b) b.textContent = AR.num(st); S.was = {m, win:st * m}; };
  /* The stake: five coins and a slider. Used in a pop out on a phone and right inside the slip on a laptop. */
  function stakeBox(say){
    const most = Math.max(10, Math.min(TOP, Math.floor((S.coins === null ? TOP : S.coins) / 10) * 10)), row = h("div", "cns"), r = el("input", "sld"); r.type = "range"; r.min = 10; r.max = most; r.step = 10; r.value = stakeNow(); r.setAttribute("aria-label", "Stake in coins");
    const put = (v, by) => { S.stake = v; save(); r.value = v; const k = most > 10 ? (v - 10) / (most - 10) * 100 : 100; r.style.setProperty("--v", k + "%"); r.setAttribute("aria-valuetext", v + " coins"); [...row.children].forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.n) === v))); if (by) buzz(6); if (say) say(v); };
    CHIPS.forEach(c => { const b = btn("", "cn", () => put(c, 1)); b.dataset.n = c; b.append(coin(), el("b", "n", String(c))); b.disabled = c > most; b.setAttribute("aria-label", c + " coins"); row.append(b); }); r.addEventListener("input", () => put(Number(r.value))); const box = h("div", "stk", row, r); put(stakeNow()); return box;
  }
  /* The slip up close, on a phone: every pick with both its sides, the stake, what it pays and the lock. Opens from the shirts and from the stake. */
  let E = null; const stakeSheet = () => entry();
  function entry(title){ if (!S.picks.length) return; E = h("div", "ent"); AR.sheet(typeof title === "string" ? title : "Your slip", E); near(); }
  function near(){
    if (!E) return; if (!E.isConnected || !AR.open()){ E = null; return; } if (!S.picks.length){ E = null; AR.shut(); return; }
    const m = multNow(), {word, ready, go, hint} = next(), f = document.activeElement, at = f && E.contains(f) ? f.dataset.k : "", won = el("b", "n"), put = el("b", "n"), lock = btn("", "btn btn--wide btn--loud ent__go" + (ready ? " is-go" : ""), () => { if (go === place) AR.shut(); go(); }), sum2 = el("small"), draw = v => { put.textContent = AR.num(v); won.textContent = m ? AR.num(v * m) : "0"; sum2.textContent = AR.num(v) + " to win " + AR.num(v * m); };
    const kb = (p, s) => { const b = btn("", "kb", () => { if (p.s !== s) pick(p.l, s); }); b.append(AR.mark(p.l, s)); b.dataset.k = p.l.k + s; b.setAttribute("aria-pressed", String(p.s === s)); b.setAttribute("aria-label", AR.say(p.l, s)); return b; };
    const rows = S.picks.map(p => { const v = AR.view(p.l), a = btn("", "enr__a", () => off(p.l)), li = h("li", "enr", a, h("div", "enr__w", AR.big("enr__n", tidy(v.last)), el("span", null, p.l.kind === "spread" ? (p.s === "a" ? cap(p.l.what) : "Don't " + p.l.what) : AR.word(p.l, p.s) + " " + p.l.line + " " + v.stat), el("small", null, (v.vs && v.vs !== p.l.game ? v.vs + " · " : "") + v.at)), kb(p, "a"), kb(p, "b")); a.append(p.l.kind === "prop" ? ART.jersey(v.mine, v.no, v.g) : ART.mark(v.mine || v.t[0], v.g), h("i", null, ico("x"))); a.dataset.k = p.l.k + "x"; a.setAttribute("aria-label", "Take " + (p.l.who || p.l.label) + " off"); AR.dye(a, v.mine || v.t[0], v.g); return li; });
    lock.dataset.k = "lock"; lock.disabled = !ready; lock.append(el("b", null, word)); if (go === place && ready) lock.append(sum2); draw(stakeNow());
    E.replaceChildren(h("ol", "ents", ...rows), stakeBox(v => { draw(v); trayWin(); }), h("div", "stw", h("span", null, put, el("small", null, "to win")), h("span", "stw__w", coin(), won), h("span", "stw__m n", (m || 1) + "x")), el("p", "ent__h", hint), lock); if (at){ const b = [...E.querySelectorAll("[data-k]")].find(x => x.dataset.k === at) || lock; b.focus({preventScroll:true}); }
  }

  /* ---------- in it goes, and out comes a paper ticket ---------- */
  async function place(){
    if (S.busy) return; const late = S.picks.filter(p => p.gone || !open_(p.l)); if (late.length){ sweep(); return; }
    const st = stakeNow(), sent = S.picks.slice(); S.busy = true; tray();
    try {
      const r = await AR.arcade("slip", {picks:sent.map(p => ({b:p.l.bd, l:p.l.id, s:p.s})), stake:st, name:AR.store.get("ko_name") || undefined}), was = S.coins; S.coins = r.coins; S.picks = []; S.busy = false; S.was = null; save(); tray(); sent.forEach(p => redraw(p.l)); full(); coins(was, r.coins); if (r.slip) note(r.slip.id); const t = $("toast"); if (t) t.classList.remove("is-on");
      printed(r.slip, r.badges || []); mine().catch(() => {});
    } catch (e){ S.busy = false; tray(); shake(); AR.toast(calm(e), true); if (/gone|started|closed/i.test(e.message)) refresh(); }
  }
  const calm = e => e.status === 404 ? "Slips open soon. Nothing was taken." : e.message;
  /* A pick whose game started, or whose line was pulled, comes off by itself. */
  function sweep(){ const late = S.picks.filter(p => p.gone || !open_(p.l)); if (!late.length) return; S.picks = S.picks.filter(p => !late.includes(p)); save(); tray(); late.forEach(p => redraw(p.l)); full(); AR.toast(late.length === 1 ? lastName(late[0].l) + " just closed, so we took it off." : late.length + " picks just closed, so we took them off."); }
  async function refill(){ try { const r = await AR.arcade("refill"), was = S.coins; S.coins = r.coins; if (S.mine) S.mine.refill = r.refill; AR.boom({title:"200 back", text:"Flat broke happens to everybody. Go again.", art:[STK.coins(20)]}); coins(was, r.coins); tray(); if (S.view === "mine") drawMine(); } catch (e){ AR.toast(calm(e), true); } }
  function coins(a, b){ document.querySelectorAll(".js-coins").forEach(n => { if (a === null || a === b){ n.textContent = AR.num(b); return; } n.dataset.go = 1; AR.roll(n, a, b, v => AR.num(Math.round(v))); setTimeout(() => { delete n.dataset.go; n.textContent = AR.num(S.coins); }, 800); }); }

  let D = null;
  /* Over the page but under toasts and confetti, so it is a plain box and not the browser's own modal. The page behind it goes quiet by hand. */
  const rest = on => document.querySelectorAll("body > .top, body > main, body > .tab, body > .skip").forEach(n => { n.inert = on; }); document.addEventListener("keydown", e => { if (e.key === "Escape" && D && !AR.open()) bye(); });
  /* The big paper moment: a slot, a ticket that rolls out of it, shirts that slam down. kind: "in" or "won" */
  function stage(cls, label, ...kids){
    if (D) D.remove(); D = el("dialog", "prn " + cls); D.setAttribute("aria-label", label); const x = btn("", "prn__x", () => bye()); x.append(ico("x")); x.setAttribute("aria-label", "Close"); D.append(h("div", "prn__in", x, ...kids)); document.body.append(D);
    D.setAttribute("aria-modal", "true"); D.setAttribute("open", ""); D.tabIndex = -1; const foot = D.querySelector(".prn__a"); if (foot) AR.stuck(foot); rest(true); S.back = S.back || document.activeElement; D.focus({preventScroll:true}); return D;
  }
  function bye(){ if (!D) return; const d = D; D = null; rest(false); d.classList.add("is-off"); const to = S.back && S.back !== document.body && S.back.isConnected ? S.back : document.querySelector("#views [aria-pressed=\"true\"]"); if (to) to.focus({preventScroll:true}); S.back = null; setTimeout(() => { d.remove(); if (S.queue && S.queue.length) S.queue.shift()(); }, AR.CALM.matches ? 0 : 200); }
  /* The first game is hours away: the phone's own calendar can say when it starts. The same kind of small file remind.js makes, for this one slip */
  function bell(x, at){
    const z = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ""), t = "Your Exile slip goes live", a = h("a", "btn btn--ghost", ico("cal"), "Remind me");
    a.href = URL.createObjectURL(new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Exile//Slip//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT", "UID:slip-" + x.id + "-" + z(at) + "@joinexile.com", "DTSTAMP:" + z(AR.now()), "DTSTART:" + z(at), "DTEND:" + z(at + 18e5), "SUMMARY:" + t, "DESCRIPTION:All your picks on one screen: www.joinexile.com/sweat", "URL:https://www.joinexile.com/sweat", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + t, "TRIGGER:PT0S", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n")], {type:"text/calendar;charset=utf-8"})); a.download = "exile-slip.ics";
    a.addEventListener("click", () => { buzz(12); setTimeout(() => { a.replaceChildren(ico("check"), AR.time(at)); AR.toast("Open the file and " + AR.time(at) + " is in your calendar."); }, 300); }); return a;
  }
  function printed(x, badges){
    if (!x) return; const first = Math.min(...x.picks.map(p => Date.parse(p.starts))), soon = !(first - AR.now() > 27e5), share = shareSlip(x, "Dare a friend", "btn btn--ghost"), t = ticket(x, {fresh:true});
    stage("prn--in", "Your slip is in", h("h2", "prn__t", "It's in."), h("div", "prn__m", el("i", "prn__slot"), h("div", "prn__p", h("div", "prn__roll", t))), h("div", "prn__a", medal(badges), btn("See my slip", "btn btn--loud is-go", () => { bye(); view("mine"); }), h("div", "prn__b", share, soon ? btn("One more", "btn btn--ghost", () => bye()) : bell(x, first))));      /* nothing to watch yet: the x is the way to one more */
    [0, 1, 2, 3, 4, 5].slice(0, x.picks.length).forEach(i => setTimeout(() => buzz(14), 1000 + i * 120));
  }
  const medal = list => (list || []).length ? h("div", "prn__g", ...list.slice(0, 2).map(b => h("span", null, STK.badge(b.k, true), h("span", null, el("b", null, b.name), el("small", null, b.text))))) : null;
  function winner(x, more2){
    const n = el("b", "n", "0"), t = ticket(x, {still:true}); stage("prn--won", "Your slip hit", h("div", "prn__c", STK.coins(Math.min(40, Math.max(6, x.paid / 50)))), h("h2", "prn__t", "It hit!"), h("div", "prn__w", el("span", null, "+"), n, el("small", null, "coins")), h("div", "prn__p", t), h("div", "prn__a", AR.dare({k:"slips", say:"My slip hit. " + AR.num(x.stake) + " coins turned into " + AR.num(x.paid) + "."}), shareSlip(x, "Show the chat", "btn btn--loud is-go"), h("div", "prn__b", btn(more2 ? AR.plural(more2, "more win") : "Run it back", "btn btn--ghost", () => { bye(); view(more2 ? "mine" : "board"); }))));
    AR.confetti(170, ["#FFD25E", "#FFF3BF", "#FFFFFF", "#45E7A2", "#A9BAFF"]); buzz([20, 40, 20, 40, 60]); setTimeout(() => AR.roll(n, 0, x.paid, v => AR.num(Math.round(v))), 350);
  }

  /* One pick short. The stamp comes down, somebody gets the blame, and there is a picture for it */
  const heart = x => { const dead = x.picks.filter(p => p.hit === 0); return dead.length === 1 && (hair(dead[0]) > 0 || x.picks.length > 2); };
  function fell(x){
    stage("prn--lost", "Your slip got exiled", h("h2", "prn__t", headline(x)), el("p", "prn__j", oof(x)), h("div", "prn__p", ticket(x, {still:true, slam:true})), h("div", "prn__a", shareSlip(x, "Share the pain", "btn btn--loud is-go"), h("div", "prn__b", btn("Run it back", "btn btn--ghost", () => { bye(); view("board"); })))); setTimeout(() => buzz([50, 30, 90]), 700);
  }

  /* ---------- a slip as a paper ticket ---------- */
  const has = v => v !== null && v !== undefined, need = p => p.s === "a" ? Math.floor(p.line) + 1 : Math.ceil(p.line) - 1, unit = (p, v) => { const w = AR.stat(p.what || ""); return v + " " + (p.kind === "total" ? "points" : v !== 1 || /\+/.test(w) ? w : w.replace(/catches$/, "catch").replace(/s$/, "")); };
  const ONE = [["yards", "yard"], ["catches", "catch"], ["points", "point"], ["rebounds", "rebound"], ["assists", "assist"], ["threes", "three"], ["TD", "TD"]], thing = (p, n) => { const w = /\+/.test(p.what || "") ? null : ONE.find(x => (p.what || "").includes(x[0])); return w ? n + " " + (n === 1 ? w[1] : w[0] === "TD" ? "TDs" : w[0]) : String(n); };      /* "1 yard", "3 catches" */
  /* How far a miss was off. hair: so close that it hurts, else 0 */
  const by = p => p.hit === 0 && p.kind !== "spread" && p.now && has(p.now.v) ? Math.abs(need(p) - p.now.v) : 0, hair = p => { const n = by(p); return n <= Math.max(1, p.line * .04) ? n : 0; }, he = p => p.kind !== "spread" && p.kind !== "total";
  const oof = x => {      /* what a dead slip has to say for itself. The same slip always says the same */
    const dead = x.picks.filter(p => p.hit === 0), p = dead[0], n = x.picks.filter(q => q.hit !== .5).length, say = (...l) => l[x.id % l.length]; if (!p) return "One miss and it is gone."; const who = lastName(p), k = hair(p), t = k ? thing(p, k) : "";
    if (dead.length > 1) return who + " killed it. " + (dead.length === 2 ? lastName(dead[1]) + " helped." : dead.length - 1 + " others helped."); if (k === 1) return he(p) ? say("One. " + (/[a-z]/.test(t) ? cap(t.slice(2)) + ". One." : "Just one."), who + " owes you " + (/[a-z]/.test(t) ? t.replace("1 ", "one ") : "one") + ".", "You could have done that yourself.") : "One. One point.";
    const late = x.picks.filter(q => q.hit === null).map(lastName); if (late.length) return who + " killed it. " + AR.names(late, 3) + (late.length > 1 ? " play" : " plays") + " for nothing now.";      /* gone before the others even started: nobody "showed up" yet */
    if (k) return he(p) ? say(cap(t) + ". He has walked further to the fridge.", who + " had it. Then he did not.", "So close it is rude.") : "So close it is rude."; if (n > 2) return say(who + " had one job.", "Everybody showed up but " + who + ".", (n - 1) + " good picks and " + who + "."); return who + " killed it.";
  };
  /* What a slip is worth this second: what it pays, times the chance that every pick that is left still hits. Nobody knows a number yet? Then it is a coin flip. */
  const hope = p => p.hit === 0 ? 0 : p.hit !== null ? 1 : p.now && has(p.now.p) ? (p.s === "a" ? p.now.p : 1 - p.now.p) : .5, worth = x => Math.round(x.stake * x.mult * x.picks.reduce((n, p) => n * hope(p), 1)), begun = p => !!p.now || Date.parse(p.starts) <= AR.now();
  const tense = x => {
    const left = x.picks.filter(p => p.hit === null), on = left.filter(begun).sort((a, b) => hope(a) - hope(b)), p = left.length === 1 ? left[0] : on[0], who = p ? lastName(p) : ""; if (!left.length) return "All in. Counting."; if (!p) return "Next up at " + AR.time(left.map(q => q.starts).sort()[0]) + ".";
    const v = p.now && p.now.state === "in" && has(p.now.v) && p.kind !== "spread" ? p.now.v : null, n = v === null ? 0 : need(p) - v;
    if (left.length === 1) return !begun(p) ? "It is all on " + who + " at " + AR.time(p.starts) + "." : v === null ? "It is all on " + who + "." : p.s === "a" ? who + " needs " + n + " more." : n > 0 ? who + " has room for " + n + "." : "One more from " + who + " kills it.";
    return hope(p) < .4 ? who + " is the problem." : on.every(q => hope(q) > .6) ? "Don't touch anything." : who + " is making you sweat.";
  };
  const sideText = p => p.kind === "spread" ? (p.s === "a" ? cap(p.what) : "Don't " + p.what) : p.say + " " + (p.kind === "total" ? "points" : AR.stat(p.what || ""));
  const art = p => { const t = p.teams || [], g = p.league; if (p.kind === "total") return h("span", "tkt__two", ART.mark(t[0], g), ART.mark(t[1], g, true)); if (p.kind === "spread" || (!p.pid && !p.t && t.length && ART.abbr(p.who || "", g))) return ART.mark(p.t || ART.abbr(p.who || "", g), g); return ART.jersey(p.t || "", p.num || "", g); };
  const why = p => { const l = S.by.get(p.b + "." + p.l); return (l && l.why ? l.why : (p.pid || p.t) && p.kind !== "spread" && p.kind !== "total" ? "Did not play" : "No result") + ". This one drops out."; };
  function row(p, x, o){
    const v = p.now && has(p.now.v) ? p.now.v : null, gone = x.status === "lost" && p.hit === null, hit = p.hit, st = hit === 1 ? "hit" : hit === 0 ? "miss" : hit === .5 ? "void" : p.now ? "live" : AR.now() >= Date.parse(p.starts) ? "live" : "next", at = o.fresh || o.still ? null : v !== null && p.kind !== "spread" ? v : null;
    const clock = p.now && p.now.clock ? " " + EX.clock(p.now.clock) + "." : "", post = p.now && p.now.state === "post", told = v !== null && p.kind !== "spread", sub = st === "void" ? why(p) : st === "miss" ? (!told ? (p.now && p.now.text) || "Did not hit" : p.s === "a" ? "Needed " + need(p) + ". " + by(p) + " short." : by(p) + " too many.") : st === "hit" ? (!told ? (p.now && p.now.text) || "Hit" : at === null ? unit(p, v) + "." : null) : st === "live" ? (!told ? ((p.now && p.now.text) || (p.kind === "prop" && p.now && p.now.clock && !/1st/.test(p.now.clock) ? "Not in the game yet" : "Just started")) + "." : post ? unit(p, v) + "." : p.s === "a" ? "Needs " + (need(p) - v) + " more." : need(p) > v ? "Room for " + (need(p) - v) + " more." : "One more kills it.") + clock : null;
    const li = h("li", "tkr is-" + st), a = h("span", "tkr__a", art(p)); AR.dye(a, p.t || (p.teams || [])[0], p.league); li.style.setProperty("--i", o.i || 0);
    const w = h("span", "tkr__w", el("b", null, lastName(p)), h("span", "tkr__s", AR.mark({kind:p.kind}, p.s), sideText(p)));
    if (at !== null){ const top = Math.max(p.line * 1.34, at * 1.06, 1), k = S.seen && S.seen.get(x.id + p.l), lane = h("span", "lane", el("i"), el("em", null, "")); lane.setAttribute("aria-hidden", "true"); lane.style.setProperty("--to", Math.min(100, p.line / top * 100) + "%"); lane.dataset.n = p.line; lane.style.setProperty("--v", Math.min(100, (has(k) ? k : 0) / top * 100) + "%"); requestAnimationFrame(() => requestAnimationFrame(() => lane.style.setProperty("--v", Math.min(100, at / top * 100) + "%"))); const num = el("b", "n", String(at)); if (has(k) && k !== at) AR.roll(num, k, at); w.append(h("span", "tkr__n", num, lane)); if (S.seen) S.seen.set(x.id + p.l, at); }
    if (sub) w.append(el("small", null, sub)); const pr = !gone && p.now && has(p.now.p) ? (p.s === "a" ? p.now.p : 1 - p.now.p) : null;
    const r = st === "hit" || st === "miss" ? h("span", "tkr__r tkr__r--" + st, ico(st === "hit" ? "check" : "x"), el("span", "sr", st === "hit" ? "Hit" : "Missed")) : st === "void" || gone ? el("span", "tkr__r tkr__r--void", gone ? "Too late" : "Void") : st === "live" ? (pr === null ? h("span", "tkr__r", el("i", "livedot")) : h("span", "tkr__r tkr__r--p", el("b", "n", AR.pct(pr)), el("small", null, "chance"))) : h("span", "tkr__r tkr__r--t", el("b", null, AR.time(p.starts)), el("small", null, new Date(p.starts).toLocaleDateString("en-US", {weekday:"short"})));
    li.append(a, w, r); return li;
  }
  /* The stamp comes down on a pick that hit, never on the one that has to be read */
  const seatOf = x => { const mid = (x.picks.length - 1) / 2; return x.picks.map((p, i) => p.hit === 0 ? 99 : Math.abs(i - mid)).reduce((m, d, i, l) => d < 99 && (m < 0 || d < l[m]) ? i : m, -1); };
  /* The slip as one number while its games are on: worth so much right now, and who it hangs on */
  function pulse(x){
    const w = worth(x), k = "worth" + x.id, was = S.seen ? S.seen.get(k) : undefined, one = x.picks.filter(p => p.hit === null).length === 1, num = el("b", "n", AR.num(w)), n = h("div", "tkt__n" + (one ? " is-one" : ""), h("span", "tkt__w", el("small", null, "Worth right now"), h("span", null, num, coin(), has(was) && was !== w ? ico(w > was ? "up" : "down", w > was ? "is-up" : "is-down") : null)), el("p", null, tense(x)), h("span", "tkt__l", el("i"))); n.style.setProperty("--v", Math.min(100, w / (x.stake * x.mult) * 100) + "%");
    if (has(was) && was !== w) AR.roll(num, was, w, v => AR.num(Math.round(v))); if (S.seen) S.seen.set(k, w); return n;
  }
  /* o.fresh: straight out of the printer. o.still: inside the winning moment. o.slam: the stamp comes down now */
  function ticket(x, o){
    o = o || {}; const n = x.picks.length, hits = x.picks.filter(p => p.hit === 1).length, voids = x.picks.filter(p => p.hit === .5).length, live = x.status === "open" && x.picks.some(p => p.hit === null && Date.parse(p.starts) <= AR.now()), first = Math.min(...x.picks.filter(p => p.hit === null).map(p => Date.parse(p.starts))), dead = x.picks.filter(p => p.hit === 0);
    const tag = x.status === "won" ? AR.tag([ico("check"), "Hit"], "hit") : x.status === "lost" ? null : x.status === "void" ? AR.tag("Void") : hits && n - voids - hits === 1 && !dead.length ? AR.tag([live ? el("i", "livedot") : null, "One away"].filter(Boolean), "gold") : live ? AR.tag([el("i", "livedot"), "Live"]) : first - AR.now() < 864e5 && first < Infinity ? AR.tag([ico("clock"), AR.count(el("b"), new Date(first).toISOString(), () => { if (S.view === "mine") mine().catch(() => {}); })]) : AR.tag(first < Infinity ? AR.near(new Date(first).toISOString()) : "Open");
    const t = h("article", "tkt is-" + x.status + (o.fresh ? " is-fresh" : "") + (live ? " is-live" : "")); t.setAttribute("aria-label", (x.status === "open" ? "Open slip" : x.status === "won" ? "Slip that hit" : x.status === "lost" ? "Slip that missed" : "Void slip") + ", " + AR.num(x.stake) + " to win " + AR.num(x.stake * x.mult));
    t.append(h("div", "tkt__h", h("b", "tkt__x n", x.mult + "x"), h("span", "tkt__m", h("strong", null, x.status === "won" ? "Won " + AR.num(x.paid) : x.status === "void" ? AR.num(x.stake) + " back" : AR.num(x.stake) + " to win " + AR.num(x.stake * x.mult)), el("small", null, x.status === "open" ? (hits || dead.length ? hits + " of " + (n - voids) + " hit. " + (n - voids - hits) + " to go." : AR.plural(n, "pick") + ". All have to hit.") : x.status === "void" ? "Not enough picks left to play." : hits + " of " + (n - voids) + " hit")), tag));
    if (n > 3 && (o.fresh || o.still)) t.classList.add("is-tight"); const b = h("div", "tkt__b", x.status === "open" && !o.fresh && (live || hits) ? pulse(x) : null, h("ol", "tkt__p", ...x.picks.map((p, i) => row(p, x, {fresh:o.fresh, still:o.still, i})))), code = h("span", "tkt__c", el("i"), el("small", null, "No. " + String(x.id).padStart(4, "0"))); code.setAttribute("aria-hidden", "true");
    const f = h("div", "tkt__f"); if (x.status === "lost"){ const k = dead[0]; if (!o.still) f.append(h("p", "tkt__k", el("b", null, oof(x)))); else f.append(code); } else if (x.status === "void") f.append(el("p", "tkt__k", "Your " + AR.num(x.stake) + " coins are back.")); else if (voids) f.append(el("p", "tkt__k", voids + " void, so it pays " + x.mult + "x.")); else f.append(code);
    if (!o.fresh && !o.still && x.status !== "void") f.append(shareSlip(x, x.status === "open" ? (live || hits ? "Show the chat" : "Dare a friend") : x.status === "won" ? "Share it" : "Share the pain", "tkt__go")); else if (o.fresh) f.append(el("small", "tkt__d", "Printed " + AR.time(x.at || new Date(AR.now()).toISOString()))); b.append(f); t.append(b);
    if (x.status === "lost"){ const s = h("span", "tkt__st" + (o.slam ? " is-slam" : ""), STK.stamp("Exiled")); s.setAttribute("aria-hidden", "true"); const seat = b.querySelectorAll(".tkr")[seatOf(x)]; if (o.still){ s.classList.add("is-foot"); f.append(s); } else if (seat){ s.classList.add("is-in"); seat.append(s); } else t.append(s); } return t;
  }
  /* A slip in as few letters as it takes: nfl26-w16 is f26w16, nba-2026-12-27 is b261227, then its lines with their side. What does not look exactly like that is nobody's slip. */
  const CODE = /^(?:f\d\d(?:w\d{1,2}|wc|div|conf|sb)|b\d{6})(?:-m?\d{1,2}[ab]){1,6}$/;
  const pack = picks => { const m = new Map(); picks.forEach(p => { const b = String(p.b || p.l.bd).replace(/^nfl(\d\d)-/, "f$1").replace(/^nba-20(\d\d)-(\d\d)-(\d\d)$/, "b$1$2$3"); m.set(b, (m.get(b) || b) + "-" + (p.b ? p.l : p.l.id) + p.s); }); const c = [...m.values()]; return c.every(x => CODE.test(x)) ? c.join(".") : ""; };
  const unpack = code => { const out = [], parts = String(code).slice(0, 200).split("."); if (parts.some(x => !CODE.test(x))) return out; parts.forEach(x => { const [b, ...l] = x.split("-"), id = b[0] === "f" ? "nfl" + b.slice(1, 3) + "-" + b.slice(3) : "nba-20" + b.slice(1, 3) + "-" + b.slice(3, 5) + "-" + b.slice(5); l.forEach(t => { const k = id + "." + t.slice(0, -1); if (!out.some(o => o.k === k)) out.push({k, s:t.slice(-1)}); }); }); return out.slice(0, MAX); };
  const slipUrl = picks => { const c = pack(picks), n = AR.first(AR.store.get("ko_name") || S.name || ""); return location.origin + "/slips" + (c ? "?copy=" + c + (n ? "&from=" + encodeURIComponent(n) : "") : ""); };
  /* The picture for the group chat is the ticket itself, drawn on a canvas. Only for tickets somebody can see, and only once, so a long list costs nothing. */
  const pics = new Map(), picOf = x => { const k = [x.id, x.status, x.picks.map(p => p.hit)].join("|"); if (!pics.has(k)) pics.set(k, picture(x).catch(() => null)); return pics.get(k); };
  const eye = new IntersectionObserver(list => list.forEach(e => { if (!e.isIntersecting) return; eye.unobserve(e.target); (window.requestIdleCallback || setTimeout)(() => picOf(e.target.slip)); }), {rootMargin:"400px"});
  function shareSlip(x, label, cls){
    const men = AR.names(x.picks.map(lastName), 4), won = x.status === "won", lost = x.status === "lost", left = x.picks.filter(p => p.hit === null), on = !won && !lost && x.picks.some(p => p.hit !== null || begun(p)), hits = x.picks.filter(p => p.hit === 1).length, link = left.some(p => !begun(p));
    const text = won ? "My slip hit. " + AR.num(x.stake) + " coins turned into " + AR.num(x.paid) + ". " + men + "." : lost ? "My " + x.mult + "x slip got exiled. " + oof(x) : on ? (left.length === 1 ? "One leg away from " + AR.num(x.stake * x.mult) + " coins. " : hits + " down, " + left.length + " to go on a " + x.mult + "x. ") + tense(x) : x.mult + "x if they all hit: " + x.picks.map(p => lastName(p) + " " + sideText(p).replace(/^[A-Z]/, c => c.toLowerCase())).join(", ") + ". Tail it or fade it?", url = won || lost || !link ? location.origin + "/slips" : slipUrl(x.picks);
    const b = AR.btnIco("send", label, cls, async () => { const f = await Promise.race([picOf(x), new Promise(r => setTimeout(r, 1800))]); try { if (f && navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f], text:text + "\n" + url}); return; } } catch (e){ if (e && e.name === "AbortError") return; } EX.share({text, url}); }); b.slip = x; eye.observe(b); return b;
  }
  /* A shirt as a picture that stands alone: every shape it borrows from the page goes along. (STK.image only knows the shapes of the stickers.) */
  async function flat(a, px){
    const need = new Map(), find = n => { for (const q of n.attributes) for (const m of q.value.matchAll(/#([\w-]+)/g)){ const d = q.name === "href" || q.value.includes("url(") ? document.getElementById(m[1]) : null; if (d && !need.has(m[1])){ need.set(m[1], d); find(d); } } for (const c of n.children) find(c); }; find(a);
    const c = a.cloneNode(true), [, , w, h2] = a.getAttribute("viewBox").split(" ").map(Number), d = document.createElementNS("http://www.w3.org/2000/svg", "defs"); need.forEach(n => d.append(n.cloneNode(true))); c.prepend(d); c.setAttribute("width", px); c.setAttribute("height", Math.round(px * h2 / w)); const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c)); await img.decode(); return img;
  }
  const headline = x => { const dead = x.picks.filter(p => p.hit === 0), k = dead.length === 1 ? hair(dead[0]) : 0, left = x.picks.filter(p => p.hit === null).length, hits = x.picks.filter(p => p.hit === 1).length; return x.status === "lost" ? (left ? "Gone early." : k ? thing(dead[0], k) + (dead[0].s === "a" ? " short." : " too many.") : dead.length === 1 && x.picks.length > 2 ? "One away. Again." : "My slip got exiled.") : left === 1 ? "One leg away." : hits ? hits + " down. " + left + " to go." : "Sweating this one."; };
  async function picture(x){
    const n = x.picks.length, W = 1080, R = n > 4 ? 120 : 138, Y = 232, HD = 176, H = Y + HD + n * R + 300, won = x.status === "won", lost = x.status === "lost", c = el("canvas"), k = c.getContext("2d"), X = 74, w = W - 2 * X, end = Y + HD + n * R + 128, NAVY = "#14206E", num = "'Saira Condensed'"; c.width = W; c.height = H;
    const marks = p => { const t = p.teams || []; return p.kind === "total" ? [ART.mark(t[0], p.league), ART.mark(t[1], p.league, true)] : [art(p)]; };
    const [arts, stamp] = await Promise.all([Promise.all(x.picks.map(p => Promise.all(marks(p).map(a => flat(a, 300).catch(() => null))))), lost ? STK.image(STK.stamp("Exiled"), 640).catch(() => null) : null, ...["italic 900 90px Saira", "800 90px " + num, "700 34px Sora"].map(f => document.fonts.load(f))]);
    const put = (t, px, py, face, color, max, side) => { let z = Number(/(\d+)px/.exec(face)[1]); k.font = face; while (max && z > 20 && k.measureText(t).width > max){ z -= 2; k.font = face.replace(/\d+px/, z + "px"); } k.fillStyle = color; k.textAlign = side || "left"; k.fillText(t, px, py); return k.measureText(t).width; }, box = (px, py, bw, bh, r) => { k.beginPath(); k.moveTo(px + r, py); k.arcTo(px + bw, py, px + bw, py + bh, r); k.arcTo(px + bw, py + bh, px, py + bh, r); k.arcTo(px, py + bh, px, py, r); k.arcTo(px, py, px + bw, py, r); k.closePath(); }, dash = y => { k.strokeStyle = "rgba(60,80,190,.4)"; k.lineWidth = 3; k.setLineDash([10, 9]); k.beginPath(); k.moveTo(X + 30, y); k.lineTo(X + w - 30, y); k.stroke(); k.setLineDash([]); }, fade = (a, b, y0, y1) => { const g = k.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    const sky = won ? ["#2A8F86", "#123C8C", "#080F3E"] : lost ? ["#F2402C", "#A3170B", "#2A0508"] : ["#4C67F8", "#1A2BB0", "#080F3E"], g0 = k.createRadialGradient(W / 2, -80, 60, W / 2, 200, H * 1.1); g0.addColorStop(0, sky[0]); g0.addColorStop(.45, sky[1]); g0.addColorStop(1, sky[2]); k.fillStyle = g0; k.fillRect(0, 0, W, H);
    k.save(); k.globalAlpha = .1; k.fillStyle = "#fff"; [[-.5, .16], [-.12, .1], [.2, .12], [.55, .16]].forEach(([d, q]) => { k.beginPath(); k.moveTo(W / 2, -260); k.lineTo(W / 2 + d * 1900 - q * 900, H); k.lineTo(W / 2 + d * 1900 + q * 900, H); k.fill(); }); k.restore();
    k.shadowColor = "rgba(3,6,34,.5)"; k.shadowBlur = 26; k.shadowOffsetY = 10; put(won ? "IT HIT! +" + AR.num(x.paid) : lost ? headline(x).toUpperCase() : x.picks.some(p => p.hit !== null || begun(p)) ? headline(x).toUpperCase() : "TAIL IT OR FADE IT?", W / 2, 158, "italic 900 124px Saira", won ? "#FFE08A" : "#fff", W - 150, "center"); k.shadowColor = "transparent";
    k.save(); k.translate(W / 2, Y + HD); k.rotate(-.018); k.translate(-W / 2, -Y - HD);
    const paper = () => { const z = 20, teeth = Math.round(w / (2 * z)), q = w / teeth; k.beginPath(); k.moveTo(X + 34, Y); k.arcTo(X + w, Y, X + w, Y + 60, 34); k.lineTo(X + w, Y + HD - 20); k.arc(X + w, Y + HD, 20, -Math.PI / 2, Math.PI / 2, true); k.lineTo(X + w, end); for (let i = 0; i < teeth; i++){ k.lineTo(X + w - (i + .5) * q, end + z); k.lineTo(X + w - (i + 1) * q, end); } k.lineTo(X, Y + HD + 20); k.arc(X, Y + HD, 20, Math.PI / 2, -Math.PI / 2, true); k.lineTo(X, Y + 34); k.arcTo(X, Y, X + 34, Y, 34); k.closePath(); };
    k.shadowColor = "rgba(3,6,34,.6)"; k.shadowBlur = 50; k.shadowOffsetY = 24; paper(); k.fillStyle = "#F3F6FF"; k.fill(); k.shadowColor = "transparent"; k.save(); paper(); k.clip(); k.fillStyle = fade("#FFFFFF", "#E3E9FF", Y + HD, end + 20); k.fillRect(X, Y + HD, w, end - Y); k.fillStyle = won ? fade("#128A5E", "#0A5D3F", Y, Y + HD) : lost ? fade("#5D6794", "#363F6B", Y, Y + HD) : fade("#4F6AFA", "#2438CC", Y, Y + HD); k.fillRect(X, Y, w, HD); k.restore();
    const mw = put(x.mult + "x", X + 38, Y + 126, "800 138px " + num, "#fff"); put(won ? AR.num(x.stake) + " became " + AR.num(x.paid) : AR.num(x.stake) + " to win " + AR.num(x.stake * x.mult), X + 64 + mw, Y + 86, "800 60px " + num, "#fff", w - mw - 100); put(won || lost ? x.picks.filter(p => p.hit === 1).length + " of " + x.picks.filter(p => p.hit !== .5).length + " hit" : "Free coins. All " + n + " have to hit.", X + 66 + mw, Y + 134, "600 32px Sora", "#E6ECFF", w - mw - 100);
    x.picks.forEach((p, i) => {
      const y = Y + HD + 10 + i * R, t = ART.team(p.t || (p.teams || [])[0] || "", p.league), bh = R - 26, my = y + R / 2; if (i) dash(y); k.save(); if ((lost && p.hit !== 0) || p.hit === .5) k.globalAlpha = .6; box(X + 30, y + 13, 120, bh, 24); k.fillStyle = t.c1 || "#2437C9"; k.fill(); k.fillStyle = fade("rgba(120,145,255,.28)", "rgba(8,15,61,.42)", y, y + R); k.fill();
      arts[i].forEach((m, j) => { if (!m) return; const two = arts[i].length > 1, iw = two ? 68 : 116, ih = iw * (m.height / m.width || 1); k.save(); k.shadowColor = "rgba(3,7,36,.45)"; k.shadowBlur = 10; k.shadowOffsetY = 6; k.drawImage(m, X + 90 - iw / 2 + (two ? (j ? 26 : -26) : 0), my - ih / 2 - (two ? 0 : 3), iw, ih); k.restore(); });
      put(lastName(p).toUpperCase(), X + 176, my - 4, "italic 900 56px Saira", NAVY, w - 400); const up = p.s === "a"; k.fillStyle = "#1F33C4"; if (p.kind !== "spread"){ k.beginPath(); const tx = X + 178, ty = my + 24; k.moveTo(tx, ty + (up ? 18 : 0)); k.lineTo(tx + 22, ty + (up ? 18 : 0)); k.lineTo(tx + 11, ty + (up ? 0 : 18)); k.fill(); } put(sideText(p), X + (p.kind === "spread" ? 178 : 212), my + 45, "700 33px Sora", "#1F33C4", w - 430); k.restore();
      const rx = X + w - 40; if (p.hit === 1 || p.hit === 0){ k.beginPath(); k.arc(rx - 34, my, 36, 0, 7); k.fillStyle = p.hit ? "#0C8A5B" : "#D42E1B"; k.fill(); k.strokeStyle = "#fff"; k.lineWidth = 9; k.lineCap = k.lineJoin = "round"; k.beginPath(); if (p.hit){ k.moveTo(rx - 50, my + 1); k.lineTo(rx - 39, my + 13); k.lineTo(rx - 18, my - 12); } else { k.moveTo(rx - 46, my - 12); k.lineTo(rx - 22, my + 12); k.moveTo(rx - 22, my - 12); k.lineTo(rx - 46, my + 12); } k.stroke(); k.lineCap = "butt"; }
      else if (p.hit === .5) put("Void", rx, my + 12, "700 32px Sora", "#4C5AA6", 0, "right"); else { put(AR.time(p.starts) + (AR.ZONE ? " " + AR.ZONE : ""), rx, my + 2, "800 44px " + num, NAVY, 0, "right"); put(new Date(p.starts).toLocaleDateString("en-US", {weekday:"short"}), rx, my + 38, "600 27px Sora", "#4C5AA6", 0, "right"); }
    });
    const fy = Y + HD + 10 + n * R; dash(fy); k.fillStyle = NAVY; let bx = X + 34; [3, 5, 2, 6, 3, 2, 7, 3, 4, 2, 5, 3, 6, 2, 3, 5].forEach((q, i) => { k.fillRect(bx, fy + 26, q, 50); bx += q + (i % 3 ? 5 : 8); }); put("No. " + String(x.id).padStart(4, "0"), bx + 20, fy + 62, "600 28px Sora", "#4C5AA6"); put(lost ? "Got exiled" : won ? "All of them hit" : "Free. No money.", X + w - 40, fy + 62, "600 28px Sora", "#4C5AA6", 420, "right");
    if (stamp){ const sw = 440, sh = sw * (stamp.height / stamp.width || .5), row = seatOf(x); k.save(); k.globalCompositeOperation = "multiply"; k.translate(W / 2 + 110, Y + HD + 10 + (row < 0 ? n / 2 : row + .5) * R); k.rotate(-.1); k.drawImage(stamp, -sw / 2, -sh / 2, sw, sh); k.restore(); } k.restore();
    k.fillStyle = "rgba(4,8,38,.5)"; k.fillRect(0, H - 104, W, 104); put("joinexile.com/slips", 60, H - 40, "600 34px Sora", "#C9D5FF"); put("EXILE.", W - 58, H - 32, "italic 900 58px Saira", "#fff", 0, "right");
    return new Promise((ok, no) => c.toBlob(b => b ? ok(new File([b], "exile-slip.png", {type:"image/png"})) : no(new Error("no picture")), "image/png"));
  }

  /* ---------- what is riding stands on top of the board, before anything new: the slip that hurts most, how it stands, one tap to the ticket ---------- */
  function ride(){
    const box = $("ride"), live = (S.mine ? S.mine.open : []).filter(x => x.picks.some(p => p.hit === null && begun(p))), left = x => x.picks.filter(p => p.hit === null).length, x = live.slice().sort((a, b) => left(a) - left(b) || worth(b) - worth(a))[0], on = S.view === "board" && !!(x || S.turn); $("duo").parentNode.classList.toggle("has-ride", S.view === "board" && !!x); box.hidden = !on; if (!on){ box.replaceChildren(); return; }
    if (!x){ if (box.firstChild) return; const b = btn("", "rid__x", () => { S.turn = null; ride(); }); b.append(ico("x")); b.setAttribute("aria-label", "Close"); const w = S.mine && S.mine.last && S.mine.last.winner; box.replaceChildren(h("section", "rid rid--new", h("span", "rid__c", STK.coins(12)), h("div", null, el("h2", null, "New week, new coins"), el("p", null, "You ended the last one with " + AR.num(S.turn.coins) + ". " + (w && w.name ? w.name + " won it with " + AR.num(w.coins) + ". " : "") + "Now everybody is back at 1,000.")), b)); return; }
    const w = worth(x), all = x.stake * x.mult, men = h("span", "rid__m", ...x.picks.map(p => h("span", p.hit === 1 ? "is-hit" : p.hit === 0 ? "is-miss" : begun(p) ? "is-on" : "", art(p), p.hit === 1 || p.hit === 0 ? ico(p.hit ? "check" : "x") : null))), b = btn("", "rid" + (left(x) === 1 ? " is-one" : ""), () => view("mine"));
    b.append(h("span", "rid__h", el("i", "livedot"), el("b", null, live.length > 1 ? live.length + " slips live" : "Live slip"), el("small", null, x.picks.filter(p => p.hit === 1).length + " of " + x.picks.filter(p => p.hit !== .5).length + " hit"), ico("next")), h("span", "rid__b", h("span", "rid__t", tense(x)), men), h("span", "rid__w", h("span", null, "Worth ", el("b", "n", AR.num(w)), " of ", el("b", "n", AR.num(all)), " right now")), h("span", "tkt__l", el("i"))); b.style.setProperty("--v", Math.max(2, Math.min(100, w / all * 100)) + "%"); box.replaceChildren(b);
  }
  /* Coins start over on Monday. Whoever comes back to 1,000 hears where the rest went, once. Store "slips_week": {week, coins} as it was the last time */
  function monday(d){ const k = AR.store.get("slips_week"); if (k && d.week && k.week < d.week && k.coins !== (d.start || 1000)) S.turn = {coins:k.coins}; if (d.week) AR.store.set("slips_week", {week:d.week, coins:d.coins}); }
  /* An old slip is one line, the whole ticket comes with a tap */
  function old(x){
    const n = h("details", "tko is-" + x.status), all = x.picks.filter(p => p.hit !== .5).length, hits = x.picks.filter(p => p.hit === 1).length, dead = x.picks.filter(p => p.hit === 0), won = x.status === "won", gone = x.status === "lost";
    n.append(h("summary", null, h("b", "tko__x n", x.mult + "x"), h("span", "tko__t", el("b", null, AR.names(x.picks.map(lastName), 3)), el("small", null, won ? "All " + all + " hit" : gone ? hits + " of " + all + " hit. " + (dead.length === 1 ? lastName(dead[0]) + " killed it." : dead.length + " missed.") : "Void. Coins came back.")), h("span", "tko__v n", won ? "+" + AR.num(x.paid) : gone ? AR.num(x.stake) : "0", ico(won ? "check" : gone ? "x" : "swap")))); n.addEventListener("toggle", () => { if (n.open && !n.querySelector(".tkt")) n.append(ticket(x)); }); return n;
  }

  /* ---------- my slips ---------- */
  const note = id => { const o = AR.store.get(BOOK) || []; if (!o.includes(id)) AR.store.set(BOOK, o.concat(id).slice(-60)); };
  async function mine(quiet){
    const d = await AR.arcade("slips"), was = S.coins; S.mine = d; S.up = !d.pocket; S.coins = d.coins; monday(d); d.done.forEach(x => x.status === "lost" && x.picks.forEach(p => { if (p.hit === null && p.now && p.now.state === "post" && has(p.now.v) && p.kind !== "spread") p.hit = +((p.now.v > p.line) === (p.s === "a")); }));      /* nobody counts the rest of a slip that is gone. Whoever looks at it wants to know anyway */
    if (S.purse) S.purse.hidden = false; S.name = ((d.ranks || []).find(q => q.me) || {}).name || ""; if (S.view !== "mine" || was === null) document.querySelectorAll(".js-coins").forEach(n => { n.textContent = AR.num(d.coins); }); else coins(was, d.coins);
    const before = AR.store.get(BOOK) || [], fell = d.done.filter(x => before.includes(x.id)); AR.store.set(BOOK, d.open.map(x => x.id)); S.slam = new Set(fell.filter(x => x.status === "lost").map(x => x.id));
    badge(); tray(); if (S.view === "mine") drawMine(quiet); if (fell.length) settled(fell); return d;
  }
  /* What came in while nobody was looking: a win is a moment, a miss is one line and a stamp. */
  function settled(list){
    const won = list.filter(x => x.status === "won").sort((a, b) => b.paid - a.paid), lost = list.filter(x => x.status === "lost"), gone = list.filter(x => x.status === "void");
    if (won.length){ const go = () => winner(won[0], won.length - 1); if (D){ S.queue = (S.queue || []).concat(go); } else go(); return; }
    const sad = lost.find(heart); if (sad){ const go = () => fell(sad); if (D) S.queue = (S.queue || []).concat(go); else go(); } else if (lost.length){ const k = lost[0].picks.find(p => p.hit === 0); AR.toast((lost.length > 1 ? lost.length + " slips got exiled." : "Your " + lost[0].mult + "x slip got exiled.") + (k ? " " + lastName(k) + " killed it." : "")); } else if (gone.length) AR.toast("A slip went void. Your " + AR.num(gone[0].stake) + " coins are back.");
  }
  function badge(){ const n = S.mine ? S.mine.open.length : 0, b = document.querySelector("#views [data-v=mine]"), on = n && S.mine.open.some(x => x.picks.some(p => p.hit === null && begun(p))); b.replaceChildren("My slips", n ? h("b", "cnt n" + (on ? " is-live" : ""), on ? el("i", "livedot") : null, String(n)) : ""); ride(); }
  function drawMine(quiet){
    const d = S.mine; if (!d) return; const up = d.coins - (d.start || 1000), r = d.refill || {}, box = $("own"), at = scrollY, liveOnes = d.open.filter(x => x.picks.some(p => p.hit === null && Date.parse(p.starts) <= AR.now())), rest = d.open.filter(x => !liveOnes.includes(x));
    const bank = h("div", "bank pan", h("span", "bank__s", STK.coins(Math.max(2, Math.min(40, d.coins / 60)))), h("div", "bank__t", el("small", null, "Your coins"), el("b", "n js-coins", AR.num(d.coins)), el("span", null, up === 0 ? "Everybody starts with " + AR.num(d.start || 1000) : up > 0 ? AR.num(up) + " up since Monday" : AR.num(-up) + " down since Monday")), d.ends ? h("div", "bank__e", el("small", null, "Week ends in"), AR.count(el("b", "n"), d.ends, () => mine().catch(() => {})), d.me ? el("span", null, "You are number " + d.me.rank + (d.of ? " of " + d.of : "")) : el("span", null, "Then 1,000 for everybody")) : null, r.can ? btn("Get " + r.coins + " free coins", "btn btn--wide is-go", refill) : null);
    const k = [bank], part = (t, list, o) => { if (list.length) k.push(h("div", "hd slhd", el("h2", null, t), list === liveOnes ? Object.assign(h("a", "slsw", AR.sticker("sweat"), "All in one place", ico("next")), {href:"/sweat"}) : el("span", "slhd__n", AR.plural(list.length, "slip"))), h("div", "tkts", ...list.map((x, i) => { const n = ticket(x, {slam:S.slam && S.slam.has(x.id)}); n.style.setProperty("--i", i); if (!quiet) n.classList.add("is-rise"); return n; }), o || null)); };
    const spot = d.open.length && d.coins >= 10 ? h("div", "spot", el("b", null, "Room for one more"), el("p", null, AR.num(d.coins) + " coins are doing nothing."), h("div", "spot__a", btn("Build a slip", "btn btn--small is-go", () => view("board")), AR.btnIco("dice", "Surprise me", "btn btn--small btn--ghost", () => surprise()))) : null;
    part("Live now", liveOnes, rest.length ? null : spot); part(liveOnes.length ? "Up next" : "Waiting for kickoff", rest, spot); const news = d.done.filter((x, i) => !i || S.slam && S.slam.has(x.id)), before = d.done.filter(x => !news.includes(x)); part("Done", news); if (before.length) k.push(h("div", "hd slhd slhd--old", el("h2", null, "Before that"), el("span", "slhd__n", AR.plural(before.filter(x => x.status === "won").length, "hit") + " of " + before.length)), h("div", "tkos", ...before.map(old)));
    if (!d.open.length && !d.done.length) k.push(h("div", "none slnone", STK.empty("slips"), el("h2", null, "No slips yet"), el("p", null, "Two picks pay 3x. Six pay 40x. Your first 1,000 coins are waiting."), h("div", "actions", btn("Build a slip", "btn btn--loud is-go", () => view("board")), btn("Surprise me", "btn btn--ghost", () => surprise()))));
    else if (!d.open.length) k.splice(1, 0, h("div", "slgo pan pan--flat", h("div", null, el("h3", null, "Nothing in play"), el("p", null, "Your coins are bored.")), btn("Build a slip", "btn is-go", () => view("board"))));
    if (S.nudge) k.push(S.nudge); S.slam = null; AR.fill(box, ...k); side(); if (quiet) scrollTo({top:at, behavior:"instant"});
  }
  /* The table of the week (only the server has one), last week, and your own record. */
  async function side(){
    const d = S.mine, box = $("side"); let rows = d.ranks || [], of = d.of, rec = null; if (!rows.length && AR.arcadeUp()){ try { const r = S.table || (S.table = await AR.arcade("ranks", {game:"slips", span:"week"})); rows = r.rows || []; of = r.of; } catch (_) {} }
    try { rec = (await AR.arcade("me")).records.slips; } catch (_) {} if (S.view !== "mine") return; const k = [];
    if (rows.length){ const all = !of || of <= rows.length, last = rows.length - 1, danger = all && rows.length > 2 && d.group; k.push(h("div", "hd slhd", el("h2", null, "This week"), linkTo("/ranks", "All ranks", "lnk")), h("ol", "rowz", ...rows.slice(0, 10).flatMap((r, i) => [danger && i === last ? h("li", "slzone", el("i", "hazard"), el("span", null, "Exile zone")) : null, h("li", "rw" + (r.me ? " is-me" : ""), r.rank === 1 ? h("span", "rw__k rw__k--1", STK.crown(), el("span", "sr", "1")) : el("span", "rw__k", String(r.rank)), AR.guy({id:r.id, name:r.name, avatar:r.avatar}, r.rank === 1 ? "smug" : danger && i === last ? "panic" : "happy"), h("span", null, (r.name || "Somebody") + (r.me ? " (you)" : ""), r.extra ? el("small", null, r.extra) : null), h("span", "rw__v", AR.num(r.points)))]).filter(Boolean))); }
    const L = d.last; if (L && L.winner) k.push(h("div", "pan pan--flat sllast", el("h3", null, "Last week"), h("p", null, AR.guy(L.winner, "smug"), h("span", null, el("b", null, L.winner.name || "Somebody"), " won it with " + AR.num(L.winner.coins) + " coins.")), L.exiled ? h("p", null, AR.guy(L.exiled, "dead"), AR.loud(h("span", null), (L.exiled.name || "Somebody") + " got exiled with " + AR.num(L.exiled.coins) + ".")) : null, L.open ? el("p", "sllast__o", AR.plural(L.open, "slip") + " still out there, so this can still move.") : null));
    if (rec){ const n = rec.won + rec.lost, f = (v, t) => h("li", null, el("b", null, v), t); k.push(h("div", "pan pan--flat slrec", el("h3", null, "Your record"), h("ul", "facts", f(String(rec.won), rec.won === 1 ? "slip hit" : "slips hit"), f(String(rec.lost), "exiled"), f(AR.num(rec.best_win), "best win"), f(AR.num(Math.max(rec.best_bank, n ? d.coins : d.start || 1000)), "biggest pile")), el("p", null, !n ? "Hit your first one and this fills up." : rec.won ? "You hit " + rec.won + " of " + n + "." : "Nobody starts hot."))); }
    box.hidden = !k.length; box.replaceChildren(...k);
  }
  /* Once in a while, never on the first slip: a login puts the next slips on the table of the week. */
  async function nudge(){
    if (!AR.arcadeUp() || await EX.token().catch(() => null)) return; const seen = AR.store.get("slips_nudge") || 0, n = S.mine ? S.mine.open.length + S.mine.done.length : 0; if (n < 2 || Date.now() - seen < 3 * 864e5) return;
    S.nudge = h("div", "pan slnudge", h("span", null, STK.podium(["a", "b", "c"])), h("div", null, el("h3", null, "Get on the table"), el("p", null, "Log in and your next slips count for the weekly ranks, on any phone.")), h("div", "slnudge__a", btn("Log in", "btn btn--small is-go", () => AR.login({fresh:true, title:"Get on the table", done:() => location.reload()})), btn("Not now", "btn btn--small btn--ghost", () => { AR.store.set("slips_nudge", Date.now()); S.nudge.remove(); S.nudge = null; }))); if (S.view === "mine") $("own").append(S.nudge);
  }
  const seat = () => { $("find").hidden = !LAP.matches || S.view === "mine"; };
  function view(v, push){
    if (S.view === v && !push) return; S.view = v; const m = v === "mine"; $("board").hidden = m; $("own").hidden = !m; $("tray").hidden = m; $("side").hidden = true; seat(); $("duo").classList.toggle("is-mine", m); document.body.classList.toggle("has-tray", !m && S.picks.length > 0); $("dice").hidden = m; document.querySelectorAll("#views button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
    try { history.replaceState(null, "", location.pathname + location.search + (m ? "#mine" : "")); } catch (_) {} if (m){ if (S.mine) drawMine(); else { $("own").replaceChildren(h("div", "skel slsk slsk--bank"), h("div", "skel slsk slsk--tkt")); if (!S.asking) mine().catch(lost); } if (scrollY > 8) scrollTo({top:0, behavior:"instant"}); } else pull(); ride();
  }
  const lost = e => { if (S.purse && S.coins === null) S.purse.hidden = true; if (S.view === "mine") AR.fill("own", none("oops", e.status === 404 ? "Not open yet" : "That did not load", e.status === 404 ? "Slips open soon. The board is up already." : e.message, btn("Try again", "btn is-go", () => mine().catch(lost)))); };

  /* ---------- small cards that can lie face down: Penny, the dice, a friend's slip ---------- */
  function mini(l, s, down, told){
    const v = AR.view(l), shut = !open_(l), f = h("span", "mc__f", AR.art(l, "mc__a"), h("span", "mc__t", AR.big("mc__n", tidy(v.last)), h("span", "mc__s", AR.mark(l, s), AR.word(l, s) + (l.kind === "spread" ? "" : " " + l.line)), el("small", null, shut && !told ? "Started" : l.kind === "spread" ? l.what : v.stat)));
    const n = h("span", "mc" + (down ? " is-down" : "") + (shut ? " is-shut" : ""), h("span", "mc__i", f, h("span", "mc__k", coin()))); n.setAttribute("role", "img"); n.setAttribute("aria-label", down ? "A card, face down" : AR.say(l, s) + (shut ? ". Started" : "")); n.say = AR.say(l, s) + (shut ? ". Started" : ""); return n;
  }
  const turn = (list, ms) => list.forEach((n, i) => setTimeout(() => { n.classList.remove("is-down"); n.setAttribute("aria-label", n.say); buzz(8); }, AR.CALM.matches ? 0 : (ms || 0) + i * 170));
  /* n picks that make a legal slip: one a player, as many games as there are, at least two. */
  function legal(list, n){ const out = [], men = new Set(), g = new Set(), take = (l, fresh) => { if (out.length >= n || out.includes(l) || men.has(l.who) || (fresh && g.has(l.game))) return; out.push(l); men.add(l.who); g.add(l.game); }; list.forEach(l => take(l, true)); list.forEach(l => take(l, false)); return out.length === n && g.size >= 2 ? out : null; }
  function surprise(){
    const deal = () => { const men = AR.shuffle(S.all.filter(l => open_(l) && l.kind === "prop")), list = legal(men.filter(l => l.league === S.league), 3) || legal(men, 3); return list && list.map(l => ({l, s:Math.random() < .5 ? "a" : "b"})); }; let p = deal(); if (!p){ AR.toast("Not enough games on the board yet. Try again later."); return; }
    const box = h("div", "mcs"), put = () => { box.replaceChildren(...p.map(x => mini(x.l, x.s, true))); turn([...box.children], 260); }; put();
    AR.sheet("Surprise!", h("p", "sub", "Three picks out of the hat. Hit all three for ", el("b", null, "6x"), "."), box, h("div", "sur", btn("Take it", "btn btn--loud is-go", () => { const from = box; AR.shut(); fill(p, "On your slip. Set your stake.", from); }), AR.btnIco("dice", "Again", "btn btn--ghost btn--loud", () => { p = deal() || p; put(); })));
  }

  /* ---------- Penny, a coin with a face. She flips once a day, the same for everybody ---------- */
  const face = mood => { const s = h("span", "penny" + (mood ? " is-" + mood : ""), STK.penny(mood === "sleep" ? "sleep" : "happy", true)); s.setAttribute("aria-hidden", "true"); s.firstChild.setAttribute("viewBox", "12 12 172 172"); return s; };
  /* The last games of the day, so the picks stay open as long as they can. Every line has its own throw, so a new line never changes the others. */
  function pennyPicks(){
    const day = AR.day(), dice = k => AR.rng("penny " + day + " " + k)(), ok = S.all.filter(l => l.kind === "prop" && !l.off), many = list => new Set(list.map(l => l.gk)).size >= 2, now = g => ok.filter(l => l.league === g && AR.day(l.at) === day), pool = many(now("nfl")) ? now("nfl") : many(now("nba")) ? now("nba") : ok;
    const late = new Map(); pool.forEach(l => late.set(l.gk, l.at)); const last = [...late.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 4).map(x => x[0]); const list = legal(pool.filter(l => last.includes(l.gk)).sort((a, b) => dice(a.k) - dice(b.k)), 3); return list && list.sort((a, b) => a.at - b.at).map(l => ({l, s:dice(l.k + " side") < .5 ? "a" : "b"}));
  }
  function penny(){
    const p = pennyPicks(); if (!p) return null; const day = AR.day(), seen = AR.store.get("penny_day") === day, shut = p.every(x => !open_(x.l)), box = h("section", "pny pan"), f = face(shut ? "sleep" : ""), cards = h("div", "mcs mcs--s", ...p.map(x => mini(x.l, x.s, !seen, shut))), act = h("div", "pny__a"), sub = el("p", null, "");
    const done = () => { sub.textContent = shut ? "These have started. Penny flips again tomorrow." : "Three flips, same for everybody. Pays 6x."; act.replaceChildren(...(shut ? [] : [btn("Tail it", "btn is-go", () => fill(p, "Same picks as Penny. Set your stake.", box)), btn("Fade it", "btn btn--ghost", () => fill(p.map(x => ({l:x.l, s:x.s === "a" ? "b" : "a"})), "The other sides. Sorry, Penny.", box))])); act.hidden = !act.children.length; };
    const flip = () => { if (box.dataset.on) return; box.dataset.on = 1; AR.store.set("penny_day", day); f.classList.add("is-flip"); buzz([10, 60, 10, 60, 30]); turn([...cards.children], 720); setTimeout(done, AR.CALM.matches ? 0 : 1300); };
    const b = btn("", "pny__f", () => { if (!box.dataset.on && !seen){ flip(); return; } f.classList.remove("is-flip"); void f.offsetWidth; f.classList.add("is-flip"); }); b.append(f); b.setAttribute("aria-label", "Flip Penny"); if (seen){ box.dataset.on = 1; done(); } else { sub.textContent = "A coin with opinions. Three flips, same for everybody."; act.append(btn("Flip Penny", "btn is-go", flip)); }
    box.append(b, h("div", "pny__t", el("h2", null, "Penny's slip of the day"), sub), cards, act); return box;
  }

  /* ---------- on a run: the last five all went the same way against this very line ---------- */
  function run(){
    const list = S.all.filter(l => open_(l) && l.kind === "prop" && l.card && (l.card.last || []).length >= 5 && (S.league === "all" || l.league === S.league)).map(l => { const u = l.card.last.filter(x => x.v > l.line).length, n = l.card.last.length; return {l, s:u === n ? "a" : u === 0 ? "b" : "", by:l.card.last.reduce((m, x) => m + Math.abs(x.v - l.line) / l.line, 0)}; }).filter(x => x.s).sort((a, b) => b.by - a.by).slice(0, 14); if (!list.length) return null;
    const men = new Set(), rail = h("div", "rail hots", ...list.filter(x => !men.has(x.l.who) && men.add(x.l.who)).map(({l, s}) => { const v = AR.view(l), on = picked(l) === s, c = h("article", "hot" + (on ? " is-on" : "")), top = btn("", "hot__t", () => AR.peek(l, {pick, sideOf:() => picked(l)})), b = btn("", "kb hot__b", () => pick(l, s, c)); top.setAttribute("aria-label", l.who + ", " + (s === "a" ? "over " : "under ") + l.line + " " + l.what + " five straight. See more"); top.append(AR.art(l, "hot__a"), h("span", "hot__n", AR.big("mc__n", tidy(v.last)), h("small", null, v.stat), AR.spark(l.card.last, l.line))); b.dataset.l = l.k; b.dataset.s = s; b.setAttribute("aria-pressed", String(on)); b.append(AR.word(l, s) + " " + l.line, AR.mark(l, s)); c.append(top, b); return c; }));
    return h("section", "runs", h("div", "runs__h", STK.flame(5), h("div", null, el("h2", null, "On a run"), el("p", null, "Five straight on the same side of this line."))), arrows(rail));
  }
  const both = () => { const p = penny(), r = run(); return p && r ? h("div", "pair", p, r) : p || r; };
  /* A mouse can not swipe: on a laptop a rail gets a button at each end. */
  function arrows(rail){ if (!rail || rail.parentNode && rail.parentNode.classList.contains("rr")) return rail; const box = el("div", "rr"), go = d => { rail.scrollBy({left:d * rail.clientWidth * .72, behavior:AR.CALM.matches ? "instant" : "smooth"}); }, a = btn("", "rr__b rr__b--l", () => go(-1)), z = btn("", "rr__b rr__b--r", () => go(1)); a.append(ico("back")); z.append(ico("next")); a.tabIndex = z.tabIndex = -1; a.setAttribute("aria-hidden", "true"); z.setAttribute("aria-hidden", "true"); if (rail.parentNode) rail.replaceWith(box); box.append(rail, a, z);
    const see = () => { box.classList.toggle("has-l", rail.scrollLeft > 6); box.classList.toggle("has-r", rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 6); }; rail.addEventListener("scroll", see, {passive:true}); new ResizeObserver(see).observe(rail); rail.see = see; return box; }

  /* ---------- a slip that came with the link ---------- */
  function shared(){
    const code = EX.q.get("copy"), raw = EX.q.get("s"); if (!code && !raw) return; const box = $("from"), nm = EX.q.get("from") || "", who = /[<>=&;:(){}\[\]\\/"]/.test(nm) ? "" : nm.replace(/[^\p{L}\p{N} .']/gu, "").trim().slice(0, 14), all = code ? unpack(code) : raw.split(",").slice(0, MAX).map(t => { const a = t.split("."), s = a.pop(); return {k:a.join("."), s:s === "b" ? "b" : "a"}; });
    const close = () => { box.hidden = true; box.replaceChildren(); try { history.replaceState(null, "", location.pathname + location.hash); } catch (_) {} }; if (!all.length){ close(); AR.toast("That link is broken. Ask for a new one."); return; }
    const p = all.map(q => ({l:S.by.get(q.k), s:q.s})).filter(q => q.l), can = p.filter(q => open_(q.l)), n = can.length, gone = all.length > p.length, late = all.length - n, x = btn("", "frm__x", close); x.append(ico("x")); x.setAttribute("aria-label", "Close"); let going = false;
    const cards = h("div", "mcs mcs--s" + (p.length > 3 ? " mcs--2" : p.length < 3 ? " mcs--w" : ""), ...p.map(q => mini(q.l, q.s, true)));
    const take = fade => { if (going) return; going = true; const list = can.map(q => ({l:q.l, s:fade ? (q.s === "a" ? "b" : "a") : q.s})), name = who || "your friend", go = () => { S.hush = !LAP.matches; fill(list, fade ? "Every side turned around. Bold." : "Same picks as " + name + ".", box); S.hush = false; close(); if (!LAP.matches) setTimeout(() => entry((fade ? "You fade " : "You tail ") + (who || "a friend")), AR.CALM.matches ? 0 : 620); };
      if (!fade || AR.CALM.matches){ go(); return; } const old = [...cards.children], neu = p.map((q, i) => { if (old[i].classList.contains("is-shut")) return old[i]; old[i].classList.add("is-down"); return mini(q.l, q.s === "a" ? "b" : "a", true); }); buzz([10, 40, 10]); setTimeout(() => { cards.replaceChildren(...neu); turn(neu, 60); }, 420); setTimeout(go, 1100 + neu.length * 170); };      /* to fade is to see every card turn around first */
    const say = (t, sub, cls, fade) => { const b = btn("", cls, () => take(fade)); b.append(el("b", null, t), el("small", null, sub)); return b; };
    AR.fill(box, h("section", "frm pan", x, h("div", "frm__h", AR.guy({id:who || "friend", name:who || "A friend"}, "smug"), h("div", null, el("h2", null, who ? who + "'s slip" : "A friend's slip"), el("p", null, !n ? (gone ? "These picks are gone." : "Every game on it has started.") + " Build your own and send it back." : late ? (late === 1 ? "One pick " : late + " picks ") + (gone ? (late === 1 ? "is gone." : "are gone.") : "already started, so " + (late === 1 ? "it is out." : "they are out.")) + " " + (n === 1 ? "One is left." : n + " are left.") : n === 1 ? "Just one pick. Add one more to lock it." : n + " picks. Pays " + PAYS[n] + "x. Are you in?"))), p.length ? cards : null, n ? h("div", "frm__a", say("Tail it", n === 1 ? "The same pick" : "The same " + n + " picks", "btn btn--loud is-go", false), say("Fade it", n === 1 ? "The other side" : "All " + n + " flipped", "btn btn--loud btn--ghost", true)) : null)); turn([...cards.children], 500);
  }

  /* ---------- how it works ---------- */
  function how(){
    const j = S.all.find(l => l.card && l.card.n) || null, big = h("i", "hw__b", "Over", ico("up")), one = h("span", "hw hw--1", ART.jersey(j ? j.card.t : "", j ? j.card.n : "", j ? j.league : "nfl"), big), two = h("span", "hw hw--2", ...[2, 3, 4, 5, 6].map(i => { const x = el("i"); x.style.setProperty("--k", i - 1); return x; }), el("b", "n", "40x")), three = h("span", "hw hw--3", AR.sticker("slips"));
    AR.how("How slips work", [[one, "A slip is 2 to 6 picks from two games or more. Over is more than the number, under is less."], [two, "Every pick makes it pay more. Two pay 3x, six pay 40x."], [three, "They all hit, you win. One miss and the slip gets exiled."]], "Everybody gets 1,000 free coins on Monday. The biggest pile wins the week. Coins are worth nothing but bragging.");
  }

  /* ---------- keeping it fresh. Only while somebody looks ---------- */
  async function refresh(){
    const key = () => S.all.map(l => l.k).join(), was = key(), old = new Map(S.all.map(l => [l.k, l.line + "|" + !open_(l)])); await lines(); if (key() !== was){ rails(); feed(); } else S.all.forEach(l => { if (old.get(l.k) !== l.line + "|" + !open_(l)) redraw(l); }); sweep();
  }
  let beat = 0; const shutBy = new Set();
  function tick(now){
    if (document.hidden) return; let turned = false; S.all.forEach(l => { if (!open_(l) && !shutBy.has(l.k)){ shutBy.add(l.k); if (S.ready){ redraw(l); turned = true; } } }); if (turned){ sweep(); rails(); }
    if (now === true) return; beat++; const live = S.mine && S.mine.open.some(x => x.picks.some(p => p.hit === null && Date.parse(p.starts) <= AR.now())); if (live || beat % 6 === 0) mine(true).catch(() => {}); if (beat % 4 === 0) refresh().catch(() => {});
  }

  async function start(){
    AR.fill("sticker", STK.game("slips")); const nav = document.querySelector(".top nav"), purse = btn("", "purse", () => view("mine")); S.purse = purse; purse.append(coin(), el("b", "n js-coins", "")); nav.insertBefore(purse, nav.querySelector("[data-login]"));
    seat(); LAP.addEventListener("change", seat); arrows($("stats")); $("more").addEventListener("click", sift); const slf = $("slf"), stick = () => slf.classList.toggle("is-stuck", !slf.hidden && scrollY > 40 && slf.getBoundingClientRect().top <= (parseFloat(getComputedStyle(slf).top) || 0) + 1); addEventListener("scroll", stick, {passive:true}); $("views").addEventListener("click", e => { const b = e.target.closest("button"); if (b) view(b.dataset.v); }); $("how").addEventListener("click", how); $("dice").prepend(ico("dice")); $("dice").addEventListener("click", () => surprise()); const q = EX.q.get("league"), mineL = AR.store.get("league"); S.league = [q, AR.store.get("slips_all") === mineL ? "all" : mineL].find(g => g === "nfl" || g === "nba" || g === "all") || "all"; const kept = AR.store.get(KEEP); if (kept && kept.stake) S.stake = Math.max(10, Math.min(TOP, Math.round(kept.stake / 10) * 10));
    S.asking = true; if (location.hash === "#mine") view("mine", true); const own = mine().then(nudge).catch(lost).finally(() => { S.asking = false; });
    try { await lines(); } catch (e){ $("slf").hidden = true; $("find").hidden = true; $("feed").replaceChildren(none("oops", "The board did not load", e.message, btn("Try again", "btn is-go", () => location.reload()))); $("tray").hidden = true; document.body.classList.remove("has-tray"); return; }
    if (kept && kept.p) S.picks = kept.p.map(([k, s]) => ({l:S.by.get(k), s})).filter(p => p.l && open_(p.l)).slice(0, MAX); S.all.forEach(l => { if (!open_(l)) shutBy.add(l.k); });
    if (!q && S.league !== "all" && S.all.some(open_) && !S.all.some(l => l.league === S.league && open_(l))) S.league = "all";      /* the league this phone likes has nothing left to tap tonight, the other one has: then both. A link that names a league keeps it */
    const man = EX.q.get("player"), his = man ? S.all.filter(l => l.pid && String(l.pid) === man && (!q || l.league === q)) : [];
    if (his.length){ S.q = tidy(his[0].who); S.league = his[0].league; } else if (man) AR.toast("No line on him right now. Here is everybody else."); if (EX.q.get("game") && !his.length){ const want = EX.q.get("game"), g = S.all.find(l => l.gk === want || (l.league + "|" + String(l.eid || "")) === want); if (g){ S.game = g.gk; if (S.league !== "all") S.league = g.league; } } filters(); rails(); S.ready = true; tray(); feed(); shared(); if (S.picks.length && S.view === "board" && !LAP.matches && scrollY < 10 && !["player", "game", "copy", "s"].some(k => EX.q.get(k))) scrollTo({top:Math.max(0, $("board").getBoundingClientRect().top - (parseFloat(getComputedStyle($("slf")).top) || 0)), behavior:"instant"}); await own; tray();
    if (S.view === "board" && S.mine && S.mine.open.length && !S.all.some(open_) && !["player", "game", "copy", "s"].some(k => EX.q.get(k))) view("mine", true);      /* every line is closed and a slip is riding: then that is what they came for */
    new IntersectionObserver(e => { if (e[0].isIntersecting) pull(); }, {rootMargin:"900px"}).observe($("end")); LAP.addEventListener("change", () => { feed(); tray(); }); setInterval(tick, 20e3); document.addEventListener("visibilitychange", () => { if (!document.hidden){ mine(true).catch(() => {}); refresh().catch(() => {}); } });
  }
  S.seen = new Map(); start();
})();
