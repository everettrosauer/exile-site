/* The sweat, everything that needs no page: which picks ride today, how each one stands, how much it makes you sweat and how fast your heart goes.
   Every game of Exile keeps its picks in its own way. One small adapter for each (FROM) turns them into tickets with the same legs. Nothing here decides on its own
   what a hit is: the server's answer counts, and where a page has a rule of its own that rule stands next to its adapter, word for word.
   A number nobody told us stays null and is shown as not known.
   Runs in the browser as window.SWEAT and in node as globalThis.SWEAT (exile-server/tools/site/tests/sweat/brain.mjs). */
(function(root){
  "use strict";
  const HOUR = 36e5, MIN = 6e4, has = v => v !== null && v !== undefined && v !== "", num = v => has(v) && Number.isFinite(Number(v)) ? Number(v) : null, other = s => s === "a" ? "b" : "a", clamp = (v, a, b) => Math.max(a, Math.min(b, v)), at = iso => Date.parse(iso), plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");

  /* ---------- the day turns at 4 am in New York, like AR.day ---------- */
  const NY = new Intl.DateTimeFormat("en-CA", {timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit"}), NYH = new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", hour:"numeric", hourCycle:"h23"});
  const day = ms => { const d = new Date(ms), s = NY.format(d); return Number(NYH.format(d)) < 4 ? new Date(at(s + "T12:00:00Z") - 864e5).toISOString().slice(0, 10) : s; };
  const dayName = d => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", {weekday:"long", timeZone:"UTC"});

  /* ---------- the clock: how much of the game is over, 0 to 1. "4:10 - 3rd", "8:23 3rd", "12.3 - 4th", "Halftime", "End of 1st", "5:02 OT", "Final". null: nobody knows ("Delayed") ---------- */
  const gone = (clock, league, state) => {
    const c = String(clock || "").trim(), q = league === "nba" ? 12 : 15; if (state === "post" || /^final/i.test(c)) return 1; if (state === "pre" || !c) return state === "in" ? null : 0; if (/half/i.test(c)) return .5; if (/OT\b|overtime/i.test(c)) return .985;
    let m = /^end\D+(\d)/i.exec(c); if (m) return clamp(m[1] / 4, 0, .985); m = /^(?:(\d+):(\d\d)|(\d+)(?:\.\d+)?)\D+(\d)(?:st|nd|rd|th)/i.exec(c); if (!m) return null;
    return clamp(((m[4] - 1) * q + q - (m[1] ? Number(m[1]) + m[2] / 60 : m[3] / 60)) / (4 * q), 0, .985);
  };
  /* "SF 14, KC 10" */
  const scoreOf = text => { const m = /^\s*([A-Z]{2,4}) (\d+), ([A-Z]{2,4}) (\d+)/.exec(text || ""); return m ? [[m[1], Number(m[2])], [m[3], Number(m[4])]] : null; };

  /* ---------- a leg ----------
     hit: 1, 0, .5 (no action) or null, as the page of the pick says it. side: a is over or yes, b is under or no. line: for a team what is added to its margin, so -2.5 is "win by 3 or more". */
  const teamOf = l => { const t = l.teams || [], i = String(l.game || "").split(" at ").indexOf(l.who); return i >= 0 && t[i] ? t[i] : l.t || ""; };      /* the name in the words of the game counts more than the shirt somebody wrote next to it */
  const leg = (l, side, hit, o) => {
    const team = l.kind === "spread" || l.kind === "win", c = l.card || {};
    return Object.assign({key:[l.b || "", l.l || l.id || "", side, l.line].join("|"), b:l.b || "", l:l.l || l.id || "", league:l.league || "nfl", kind:l.kind, who:l.who || "", t:team ? teamOf(l) : l.kind === "total" ? "" : l.t || c.t || "", num:String(l.num || c.n || ""), pos:l.pos || c.pos || "", pid:l.pid || "", teams:l.teams || [], game:l.game || "", gid:l.gid || "", starts:l.starts, what:l.what || "", line:num(l.line), side,
      now:l.now || null, hit:hit === undefined ? null : hit, why:l.why || "", last:c.last || [], from:[], pet:l.x || "", base:num(l.base)}, o);      /* pet: fish, shark or bottle, a pick with a number of its own. base: the number of the line */
  };

  const WORD = {"passing yards":["yard", "yards"], "rushing yards":["yard", "yards"], "receiving yards":["yard", "yards"], "rushing + receiving yards":["yard", "yards"], "TD passes":["TD pass", "TD passes"], catches:["catch", "catches"], completions:["completion", "completions"], carries:["carry", "carries"], "kicking points":["point", "points"], points:["point", "points"], rebounds:["rebound", "rebounds"], assists:["assist", "assists"], threes:["three", "threes"], "total points":["point", "points"], "points + rebounds + assists":["", ""]};
  const unit = (x, n) => { const w = x.kind === "spread" || x.kind === "win" ? ["point", "points"] : WORD[x.what] || ["", ""]; return w[n === 1 ? 0 : 1]; }, some = (x, n) => (n + " " + unit(x, n)).trim();
  const team = x => x.kind === "spread" || x.kind === "win";

  /* A guess at the chance, only to know how hot a leg is when nobody told us one. It is never shown. What is still to come is what the line expects for the time that is left */
  const bell = z => 1 / (1 + Math.exp(-1.7 * z));
  const guess = x => {
    const left = x.left === null ? .5 : x.left; if (team(x)) return x.d === null ? .5 : bell((x.d - (x.kind === "win" ? 0 : x.margin === null ? 0 : (x.line || 0) * (x.side === "a" ? 1 : -1)) * left * .5) / ((x.league === "nba" ? 12 : 13) * Math.sqrt(left) + .6));
    if (x.v === null) return .5; const over = bell((x.v + x.line * left - x.line) / (.42 * Math.max(x.line, 2) * Math.sqrt(left) + .35)); return x.side === "a" ? over : 1 - over;
  };

  /* ---------- how a leg stands. games: the scoreboard, for the score and the way to the game. It never changes what is a hit ---------- */
  const settle = (x, now, games) => {
    const g = games ? find(games, x) : null, n = x.now; if (g){ x.gid = g.id; x.tv = g.tv || ""; x.spot = g.spot || ""; x.poss = g.poss || ""; }
    x.at = at(x.starts); x.state = x.hit === 1 ? "hit" : x.hit === 0 ? "miss" : x.hit === .5 ? "void" : x.from.length && x.from.every(f => f.idle) ? "idle" : n || x.at <= now ? "live" : "next"; const on = g && g.state === "in" ? g : null;
    x.clock = n && n.clock || (on ? on.clock : g && g.state === "post" ? g.clock || "Final" : ""); x.game_ = n ? n.state || "in" : g ? g.state : x.at <= now ? "in" : "pre"; x.v = team(x) ? null : num(n && n.v);
    x.score = scoreOf(n && n.text) || (g && has(g.away.score) && has(g.home.score) && g.state !== "pre" ? [[g.away.t, Number(g.away.score)], [g.home.t, Number(g.home.score)]] : null); if (x.kind === "total" && x.v === null && n && x.score) x.v = x.score[0][1] + x.score[1][1];
    const me = x.score && x.score.findIndex(s => s[0] === x.t); x.margin = team(x) && x.score && me >= 0 ? x.score[me][1] - x.score[1 - me][1] : null;
    x.gone = x.state === "next" ? 0 : gone(x.clock, x.league, x.game_); x.left = x.gone === null ? null : 1 - x.gone; x.delay = x.state === "live" && x.gone === null && /delay|suspend/i.test(x.clock);
    /* need: how much is missing for a hit. room: how much an under can still take. d: how far a team is on the right side of its number, less than 0 is not there yet */
    x.need = x.room = x.d = null; if (team(x)){ if (x.margin !== null) x.d = (x.margin + (x.line || 0)) * (x.side === "a" ? 1 : -1); } else if (x.line !== null){ if (x.side === "a") x.need = Math.floor(x.line) + 1 - (x.v || 0); else x.room = Math.ceil(x.line) - 1 - (x.v || 0); }
    const p = x.state === "live" && n ? num(n.p) : null; x.p = p === null ? null : clamp(x.side === "a" ? p : 1 - p, 0, 1); x.over = x.state === "live" && x.game_ === "post";      /* the game is over and nobody has counted yet */
    x.sure = x.state === "live" && x.v !== null && !team(x) && x.v > x.line ? (x.side === "a" ? "in" : "out") : "";      /* past the number, the stamp is on its way */
    x.wait = x.state !== "live" ? "" : x.over ? "count" : x.delay ? "delay" : x.sure ? "stamp" : team(x) ? (x.margin === null ? "start" : "") : x.v !== null ? "" : n && n.clock && !/1st/.test(n.clock) ? "bench" : "start"; x.late = x.wait === "start" && now - x.at > 15 * MIN;      /* on for a while and still not a word about it */
    x.c = x.state === "live" ? x.sure ? (x.sure === "in" ? 1 : 0) : x.p !== null ? x.p : guess(x) : null; x.heat = heat(x); return x;
  };
  /* The game of a leg on the scoreboard: the same two teams, the kickoff less than 20 hours apart */
  const find = (games, x) => { const L = games[x.league] || []; return x.gid ? L.find(g => g.id === x.gid) || null : L.find(g => x.teams.length === 2 && g.away.t === x.teams[0] && g.home.t === x.teams[1] && Math.abs(at(g.starts) - at(x.starts)) < 20 * HOUR) || null; };

  /* ---------- THE METER ----------
     A leg is hot when it is close and when it is late. Close: 1 at a coin flip, 0 when it is sure to hit or sure to miss. Late: a quarter at kickoff, all of it at the end.
     A leg nobody told us a number for counts like one at kickoff.
     The hottest leg sets the meter, every other live leg adds up to 15 percent of what is left to the top. The heart: 62 with nothing on, 68 as soon as something is live, 180 at 100. */
  const heat = x => { if (x.state !== "live" || x.over || x.sure || x.late) return 0; const told = x.p !== null || x.v !== null || x.margin !== null, g = told ? (x.gone === null ? .5 : x.gone) : 0; return clamp((1 - Math.abs(2 * x.c - 1)) * (.25 + .75 * Math.pow(g, 1.5)), 0, 1); };
  const meter = legs => { const h = legs.map(x => x.heat || 0).filter(n => n > 0).sort((a, b) => b - a); return h.length ? Math.round(100 * (h[0] + (1 - h[0]) * (1 - h.slice(1).reduce((n, q) => n * (1 - .15 * q), 1)))) : 0; };
  const heart = (m, live, soon) => live ? Math.round(68 + 1.12 * m) : 62 + (soon === null || soon > 30 * MIN || soon < 0 ? 0 : Math.round(16 * (1 - soon / (30 * MIN))));      /* nothing on yet: the last half hour before kickoff makes you nervous */
  const LEVEL = [[0, "Ice cold", "smug"], [12, "Not worried", "happy"], [28, "Warm palms", "hope"], [45, "Sweating", "hope"], [62, "Shirt is soaked", "panic"], [80, "Under water", "panic"]];
  const level = m => LEVEL.reduce((n, l, i) => m >= l[0] ? i : n, 0);
  /* what the guy on the couch says about it */
  const mood = b => {
    const c = b.count; if (!c.all) return {i:0, word:"Nothing riding", face:"sleep"}; if (c.live) { const i = level(b.meter); return {i, word:LEVEL[i][1], face:c.alive ? LEVEL[i][2] : "sad"}; }
    if (c.next) return b.soon !== null && b.soon < 30 * MIN ? {i:1, word:"Here we go", face:"hope"} : {i:0, word:c.hit + c.miss ? "Halftime for you" : "Calm. For now", face:c.miss && !c.hit ? "sad" : "smug"};
    const n = c.hit + c.miss; return !n ? {i:0, word:"No action", face:"smug"} : !c.miss ? {i:0, word:"Perfect", face:"happy"} : !c.hit ? {i:0, word:"Exiled", face:"dead"} : {i:0, word:"You can breathe", face:c.hit >= c.miss ? "happy" : "sad"};
  };

  /* ---------- words. Short, and only what the numbers say ---------- */
  const talk = x => {
    if (x.state === "void") return x.why ? String(x.why).replace(/\.$/, "") : "No action"; if (x.state === "idle") return "Its slip is gone"; if (x.state === "next") return "";
    if (x.state !== "live"){ const o = off(x); if (team(x)) return x.margin === null ? "" : x.margin === 0 ? "It ended tied" : (x.margin > 0 ? "Won by " : "Lost by ") + Math.abs(x.margin); if (x.v === null) return ""; return x.state === "hit" ? some(x, x.v) : o === null ? some(x, x.v) : x.side === "a" ? some(x, o) + " short" : some(x, o) + " too many"; }
    if (x.over) return "Checking the count"; if (x.delay) return "The game is delayed"; if (x.sure) return x.sure === "in" ? "That does it" : "That is too many"; if (x.wait === "bench") return "Not in the game yet"; if (x.wait === "start") return x.late ? "No number yet" : "Just started";
    if (x.kind === "win") return x.d === 0 ? "All tied up" : (x.d > 0 ? "Up " : "Down ") + Math.abs(x.d);
    if (x.kind === "spread"){ const k = Math.abs(x.d) < 1 && x.d > 0 ? 0 : x.d > 0 ? Math.floor(x.d) : Math.ceil(-x.d); return x.d > 0 ? (k ? some(x, k) + " to spare" : "No room at all") : x.d === 0 ? "Right on the number" : some(x, k) + " short"; }
    return x.side === "a" ? (x.need === 1 ? "One more" : "Needs " + x.need + " more") : x.room > 0 ? "Room for " + x.room + " more" : "One more kills it";
  };
  /* one short tag on a live card. The chance is only named when the answer had one */
  const tag = x => x.state !== "live" || x.over || x.wait === "bench" || x.wait === "start" || x.sure || x.p === null ? "" : x.p < .1 ? "Needs a miracle" : x.p > .9 ? "Looking good" : x.p >= .42 && x.p <= .58 && x.gone > .35 ? "Coin flip" : "";

  /* ---------- the bar, everything in percent of its width ----------
     Over: it fills up to the line. Under: the line is a wall and the bar shows how much room is left before it. A team: the ball stands on a field, the line is what it has to be past,
     and what is good is always on the right. */
  const bar = x => {
    if (team(x)){ const w = x.league === "nba" ? 15 : 14; return x.d === null ? {kind:"team", v:50, at:50} : {kind:"team", v:clamp(50 + x.d / w * 46, 4, 96), at:50, good:x.d > 0}; }
    const v = x.v || 0, top = Math.max(x.line * 1.25, v * 1.08, 1); return {kind:x.side === "a" ? "over" : "under", v:clamp(v / top * 100, 0, 100), at:clamp(x.line / top * 100, 0, 100), good:x.side === "a" ? v > x.line : v < x.line};
  };
  /* How far a pick that is done was from the other side, in plays: 0 is as close as it gets. A yard is not worth as much as a catch */
  const off = x => { if (team(x)) return x.d === null ? null : Math.max(0, Math.ceil(Math.abs(x.d)) - 1); if (x.v === null || x.line === null) return null; const need = Math.floor(x.line) + 1; return x.v >= need ? x.side === "a" ? x.v - need : x.v - need + 1 : x.side === "a" ? need - x.v : need - 1 - x.v; };
  const hair = x => { const o = off(x); return o === null ? null : o / Math.max(1, team(x) ? 2 : /yards/.test(x.what) ? x.line * .06 : x.line * .05); };
  const closest = legs => { const L = legs.filter(x => (x.state === "hit" || x.state === "miss") && hair(x) !== null).sort((a, b) => hair(a) - hair(b) || (a.state === "miss" ? 0 : 1) - (b.state === "miss" ? 0 : 1) || b.at - a.at), x = L[0]; return x && hair(x) <= 1.6 ? x : null; };
  const closeWords = x => { const o = off(x), hit = x.state === "hit"; if (team(x)) return x.margin === 0 ? "Ended tied." : hit ? (o ? some(x, o) + " to spare." : "Not one point to spare.") : some(x, Math.max(1, o + 1)) + " short."; const need = x.side === "a" ? Math.floor(x.line) + 1 : Math.ceil(x.line) - 1; return x.side === "a" ? "Needed " + need + ", got " + x.v + "." : (hit ? "Room for " + need + ", took " + x.v + "." : "Room for " + need + ", got " + x.v + "."); };

  /* names and titles that came in a friend's link: letters, digits and a little more, nothing long */
  const tidy = (t, n) => Array.from(String(t || "").replace(/[\u2010-\u2015\u2212_-]+/g, " ").replace(/[^\p{L}\p{M}\p{N}\p{Extended_Pictographic} .,!?'\u2019&]/gu, "").replace(/\s+/g, " ").trim()).slice(0, n).join("");
  const BOARD = /^(nfl\d\d-(w\d\d?|wc|div|conf|sb)|nba-20\d\d-(0\d|1[0-2])-([0-2]\d|3[01]))$/;

  /* ================= the adapters: one for each place where a pick can ride =================
     Every one gives back tickets: {from, id, title, note, path, status:"open|won|lost|void", legs}. A leg on a ticket has its own mark: who had it (parlay), and what it counts. */
  const ticket = (from, id, title, path, legs, o) => { const t = Object.assign({from, id:from + ":" + id, title, note:"", path, status:"open", legs}, o); legs.forEach(x => x.from.push(Object.assign({k:from, id:t.id, title, path, name:x.name || ""}, x.mark))); return t; };
  const lineMap = boards => { const m = new Map(); (boards || []).forEach(b => [].concat(b.lines || [], b.more || []).forEach(l => m.set(b.id + "|" + l.id, Object.assign({}, l, {b:b.id, league:l.league || b.league})))); return m; };
  /* who in the group has the same line, on my side (pal) or on the other one (foe). The server opens a friend's pick when its game starts, before that nobody is named */
  const camps = (g, p) => { const L = g ? [].concat(g.rows || [], g.exile || []).filter(r => !r.me) : [], on = s => L.filter(r => (r.picks || []).some(q => q.l === p.l && q.s === s)).map(r => ({id:r.id || r.name, name:r.name, avatar:r.avatar || null})); return {pal:on(p.s), foe:on(other(p.s))}; };
  const crew = x => { const all = k => [...new Map(x.from.flatMap(f => f[k] || []).map(r => [r.id, r])).values()], pal = all("pal"); return {pal, foe:all("foe").filter(r => !pal.some(q => q.id === r.id))}; };
  const FROM = {
    /* Three picks on the open board. The page's rule: no result yet, void is half, else the side that hit (hitOf in functions/knockout/logic.ts and in knockout.js) */
    knockout(d){
      const b = d && d.board, me = d && d.me; if (!b || !me || !(me.picks || []).length) return []; const by = new Map((b.lines || []).map(l => [l.id, l])), league = b.league || d.sport || "nfl", g = d.group && d.group.rows ? d.group : null;
      const legs = me.picks.map(p => { const l = by.get(p.l); return l ? leg(Object.assign({}, l, {b:b.id, league:l.league || league}), p.s, !l.result ? null : l.result === "void" ? .5 : l.result === p.s ? 1 : 0, {mark:camps(g, p)}) : null; }).filter(Boolean);
      return legs.length ? [ticket("knockout", b.id, "Knockout", "/knockout" + (league === "nba" ? "?league=nba" : "?league=nfl"), legs, {note:b.name || "", league, status:b.status === "final" ? "done" : "open", final:!!b.final, group:g ? stand(g, b) : null})] : [];
    },
    /* Slips. hit comes with every pick, from the server or from pocket.js. One miss ends a slip: its other picks do not ride any more (idle), unless they are on something else too */
    slips(d){
      const one = x => { const gone = x.status === "lost" || has(x.out), legs = (x.picks || []).filter(p => x.status === "open" || gone || has(p.hit)).map(p => leg(p, p.s, num(p.hit), gone && !has(p.hit) ? {mark:{idle:true}} : null)); return ticket("slips", x.id, x.boost ? "Boosted slip" : "Slip", "/slips#mine", legs, Object.assign({note:plural((x.picks || []).length, "pick"), stake:x.stake, pays:x.win, status:x.status, of:(x.picks || []).length}, has(x.out) ? {out:x.out} : null)); };      /* out: somebody got off that boat. Its picks are no longer theirs to sweat */
      return d ? [].concat(d.open || [], d.done || []).map(one).filter(t => t.legs.length) : [];
    },
    /* The streak: the pick that is on, and the ones of today that are over (result: hit, miss, void) */
    streak(d){
      if (!d) return []; const R = {hit:1, miss:0, void:.5}, run = d.run || 0, out = []; if (d.live) out.push(ticket("streak", d.live.id, "Streak", "/streak", [leg(d.live, d.live.s, d.live.result ? R[d.live.result] : num(d.live.hit))], {note:run ? "Run of " + run : "First one", run}));
      (d.last || []).forEach(p => out.push(ticket("streak", p.id, "Streak", "/streak", [leg(p, p.s, has(R[p.result]) ? R[p.result] : num(p.hit))], {note:p.result === "hit" ? "Run of " + p.run : p.result === "miss" ? "Run over" : "", run:p.run || 0, status:p.result === "hit" ? "won" : p.result === "miss" ? "lost" : "void"}))); return out;
    },
    /* Beat the books: a winner for every game, kept on this phone. slates: {"nfl:16": games}. The rules of pickem.js: a postponed game is off, the winner is the one marked so or the one ahead when it is final, a tie is nobody's */
    pickem(store, slates){
      const s = store && store.v === 1 && store.s || {}, K = {a:"away", h:"home"}; return Object.entries(s).map(([k, r]) => {
        const league = k.split(":")[0], G = slates && slates[k] || []; if (!G.length || !r || !r.p) return null; const legs = G.filter(g => r.p[g.id]).map(g => {
          const s = r.p[g.id], me = g[K[s]], off_ = /postpon|cancel/i.test(g.clock || ""), ahead = !has(g.away.score) || !has(g.home.score) || g.away.score === g.home.score ? null : g.away.score > g.home.score ? "a" : "h", w = off_ || g.state !== "post" ? null : g.away.win ? "a" : g.home.win ? "h" : ahead, done = g.state === "post" || off_;
          const live = !done && (g.state === "in" || at(g.starts) <= root.SWEAT.now()), ch = num(g.chance), star = r.k === g.id, worth = (star ? 3 : 1) * (r.d && r.d[g.id] ? 2 : 1);
          return leg({b:"pk-" + k, id:g.id, league, kind:"win", who:me.t, t:me.t, teams:[g.away.t, g.home.t], game:"", gid:g.id, starts:g.starts, what:"to win", line:0, why:off_ ? g.clock : done && !w ? "A tie. No points" : "",
            now:live ? {v:null, text:has(g.away.score) && has(g.home.score) ? `${g.away.t} ${g.away.score}, ${g.home.t} ${g.home.score}` : "", clock:g.clock || "", state:"in", p:ch === null ? null : s === "h" ? ch : 1 - ch} : done && has(g.away.score) && has(g.home.score) ? {v:null, text:`${g.away.t} ${g.away.score}, ${g.home.t} ${g.home.score}`, clock:g.clock || "Final", state:"post", p:null} : null}, "a", !done ? null : !w ? .5 : w === s ? 1 : 0, {mark:{star, note:star ? "Your star" : worth > 1 ? "Double" : "", worth}});
        }); return legs.length ? ticket("pickem", k, "Winners", "/pickem?league=" + league, legs, {note:legs.length + " games", league}) : null;
      }).filter(Boolean);
    },
    /* The chat's parlay on this phone, every leg with its friend. The rule is AR.grade in pocket.js: another line than the one that was bought, or no answer five days after kickoff, is no action.
       Legs that lie face down until the first game stay so in here: only my own is shown */
    parlay(store, boards, now){
      const m = lineMap(boards), all = store && store.v === 1 && store.all || {}, P = root.PARLAY; return Object.values(all).map(p => {
        if (!p || !Array.isArray(p.list) || !p.list.length) return null; const every = P ? P.check(p.list).filter(q => !q.out) : p.list;
        const mine = q => !!q.n && !!p.me && String(q.n).toLowerCase() === String(p.me).toLowerCase(), down = !!(p.h && p.h[0]) && !every.some(q => q.st <= (now || Date.now())), list = down ? every.filter(mine) : every; if (!list.length) return null; const legs = list.map(q => { const l = m.get(q.b + "|" + q.l) || null, got = (p.got || {})[(P ? P.id(q) : q.b + "|" + q.l) + q.s] || null, pick = {b:q.b, l:q.l, s:q.s, label:q.who + " " + q.what, line:q.line, starts:new Date(q.st).toISOString()}, r = l || !got ? grade(pick, l) : has(got.r) ? got.r : grade(pick, null);
          return leg(Object.assign({}, l || {}, {b:q.b, id:q.l, league:l ? l.league : /^nba/.test(q.b) ? "nba" : "nfl", kind:q.k, who:q.who, what:q.what, line:q.line, t:q.t, num:q.num, starts:pick.starts, now:l && r !== .5 ? l.now : got ? got.now : null, teams:l ? l.teams : [], why:l && l.why || (got && got.why) || ""}), q.s, r, {name:tidy(q.n, 14) || "A friend", mark:{note:mine(q) ? "Your leg" : (tidy(q.n, 14) || "A friend") + "'s leg", mine:mine(q)}}); });
        /* said: whose name this round has, the same one as on the ticket itself (PARLAY.one) */
        const r = legs.map(x => x.hit), dead = r.includes(0), one = dead && P && P.one ? P.one(p, list, P.judge(list, r), legs.map(x => x.now)) : -1, said = !dead ? "" : one < 0 ? "Somebody missed." : legs[one].name + (!p.z ? " sold." : r.includes(null) ? " is the bozo so far." : " is the bozo."); return ticket("parlay", p.id, tidy(p.title, 28) || "Parlay", "/parlay", legs, {said, note:plural(every.length, "leg") + (down ? ", face down" : ""), status:dead ? "lost" : r.every(q => q !== null) ? (r.includes(1) ? "won" : "void") : "open", names:[...new Set(legs.map(x => x.name))]});
      }).filter(Boolean);
    },
    /* A duel that both said yes to and that I am in. The rules of judge() in duel.js: the number both shook hands on counts, a game that started before the bell is out, right on the number is nobody's */
    duel(store, boards, now){
      const m = lineMap(boards), B = new Map((boards || []).map(b => [b.id, b])); return (Array.isArray(store) ? store : []).map(k => {
        const d = open(k && k.code); if (!d || !d.to || (k.role !== "a" && k.role !== "b")) return null; const foe = tidy(k.role === "a" ? d.to.name : d.from, 14) || "a friend";
        const legs = d.calls.map((c, i) => { const s = (d.to.steal === i ? other(c.s) : c.s), side = k.role === "a" ? s : other(s), l0 = m.get(c.b + "|" + c.l); if (!l0) return null; const l = l0.line === c.n ? l0 : Object.assign({}, l0, {line:c.n, was:l0.line}); if (l.was !== undefined && l.kind === "spread"){ const n = Math.ceil(-c.n); l.what = n > 1 ? "win by " + n + " or more" : "win"; }
          const j = judge(l, d, B.get(c.b)); return leg(Object.assign({}, l, {why:j.why || l.why || ""}), side, j.r === "push" ? .5 : j.r ? (j.r === side ? 1 : 0) : null, {mark:{note:"vs " + foe}}); }).filter(Boolean);
        return legs.length ? ticket("duel", k.k || k.at, "Duel", "/duel", legs, {note:"vs " + foe, foe}) : null;
      }).filter(Boolean);
    }
  };
  /* What has to be asked for: the boards of the parlays and duels on this phone, and the slates of Beat the books, only those that can have something on these days */
  const boards = (parlays, duels, now) => [...new Set([].concat(...Object.values(parlays && parlays.all || {}).map(p => (p && p.list || []).filter(q => q.st > now - 40 * HOUR && q.st < now + 192 * HOUR).map(q => q.b)), ...(Array.isArray(duels) ? duels : []).filter(k => k && (k.role === "a" || k.role === "b")).slice(0, 12).map(k => { const d = open(k.code); return d && d.to && d.to.at * 1000 > now - 192 * HOUR ? d.calls.map(c => c.b) : []; })))].filter(b => BOARD.test(b)).filter(b => !/^nba/.test(b) || Math.abs(at(b.slice(4) + "T23:00:00Z") - now) < 60 * HOUR).slice(0, 12);
  const slates = (store, now) => { const s = store && store.v === 1 && store.s || {}, k = Object.keys(s).filter(k => s[k] && s[k].p && Object.keys(s[k].p).length); return [].concat(k.filter(q => /^nfl:\d+$/.test(q) && (s[q].at || 0) > now - 216 * HOUR).sort((a, b) => (s[b].at || 0) - (s[a].at || 0)).slice(0, 2), k.filter(q => /^nba:20\d\d-\d\d-\d\d$/.test(q) && Math.abs(at(q.slice(4) + "T23:00:00Z") - now) < 40 * HOUR).slice(0, 2)); };
  /* a COPY of hit() in pocket.js, for node. In the browser the shared one counts */
  const grade = (p, l) => { const now = root.SWEAT.now(); if (root.AR && typeof root.AR.grade === "function") return root.AR.grade(p, l); const old = now - at(p.starts) > 120 * HOUR; return !l ? (old ? .5 : null) : l.label !== p.label || Number(l.line) !== Number(p.line) ? .5 : l.result === "void" ? .5 : l.result ? (l.result === p.s ? 1 : 0) : old ? .5 : null; };
  /* a duel link is read here like in duel.js: [1, id, from, stake, boards, calls, to] */
  const open = code => { try { const s = String(code || "").replace(/-/g, "+").replace(/_/g, "/"), raw = typeof atob === "function" ? Uint8Array.from(atob(s), c => c.charCodeAt(0)) : null, a = JSON.parse(new TextDecoder().decode(raw)); if (a[0] !== 1 || !Array.isArray(a[5])) return null; const t = a[6]; return {id:a[1], from:a[2], stake:a[3], calls:a[5].map(c => ({b:a[4][c[0]], l:String(c[1]), s:c[2] ? "b" : "a", n:c[3]})), to:Array.isArray(t) ? {name:t[0], steal:t[1], at:t[2]} : null}; } catch (_) { return null; } };
  const judge = (l, d, b) => {
    if (at(l.starts) <= d.to.at * 1000) return {r:"push", why:"Started before the bell"}; const n = l.now, post = !!(n && n.state === "post") || !!(b && b.status === "final"), v = n ? n.v : null; let r = l.result; if (r === "void") return {r:"push", why:l.why || "No result"};
    if (l.was !== undefined){ r = null; if (l.kind !== "spread"){ if (has(v)) r = v > l.line ? "a" : post ? (v < l.line ? "b" : "even") : null; } else { const s = scoreOf(n && n.text), i = s ? s.findIndex(q => q[0] === teamOf(l)) : -1, m = i < 0 ? null : s[i][1] - s[1 - i][1]; if (post && m !== null) r = m > -l.line ? "a" : m < -l.line ? "b" : "even"; } if (post && !r) r = "even"; } else if (!r && post && n && n.v === l.line) r = "even";
    return r === "even" ? {r:"push", why:"Right on the number"} : {r:r || null, why:""};
  };

  /* ---------- where I stand in the knockout group. sure: with so many more hits nobody can push me under the red line, whatever the others do. null: that cannot be promised.
     how: the way a finished round ended for me, as the server says it (stay, win, cut, ghost, lost, back, exile). A round that is over has no chances any more. seen: I have been in exile before. loot: I am on the island in the last round, and whoever beats everybody there takes the crown. stolen: somebody did ---------- */
  const stand = (g, b) => {
    const i = g.rows.findIndex(r => r.me), me = g.rows[i], end = b.status === "final", mine_ = me || (g.exile || []).find(r => r.me), o = {name:g.name || "", of:g.rows.length, place:i < 0 ? null : i + 1, chance:end ? null : num(g.chance), how:end && mine_ && mine_.how || "", seen:!!mine_ && (g.past || []).some(r => [].concat(r.cut || [], r.ghosts || []).includes(mine_.name)), loot:!!b.steal && g.state === "out", stolen:!!g.stolen, state:g.state || "in", final:!!g.final, hits:me ? me.hits : 0, red:i >= 0 && has(g.safe) ? i >= g.safe : null, sure:null}; if (i < 0 || g.final || !has(g.safe) || b.status === "final") return o;
    const more = r => (r.picks || []).filter(p => p.hidden || p.hit === null || p.hit === undefined).length, L = g.rows.filter(r => r.picked), k = L.length - g.safe, mine = more(me); if (k <= 0){ o.sure = 0; return o; }
    for (let n = 0; n <= mine; n++) if (L.filter(r => !r.me && r.hits + more(r) < me.hits + n).length >= k){ o.sure = n; break; } return o;
  };

  /* ================= the board: everything on one screen =================
     The same pick in two places is one leg with two marks. Today is what starts on this day (until 4 am in New York) or is still on. Without anything today, yesterday stays up until something new starts. */
  const board = (tickets, o) => {
    const now = o.now, by = new Map(); tickets.forEach(t => t.legs.forEach(x => { const had = by.get(x.key); if (!had){ by.set(x.key, Object.assign({}, x, {from:x.from.slice()})); return; } had.from.push(...x.from.filter(f => !had.from.some(q => q.id === f.id))); if (had.hit === null && x.hit !== null){ had.hit = x.hit; had.now = x.now || had.now; } if (!had.now && x.now) had.now = x.now; if (had.kind === "prop" && !had.last.length) had.last = x.last; if (!had.pid) had.pid = x.pid; }));
    let L = [...by.values()].map(x => settle(x, now, o.games)); const today = day(now), yest = day(now - 864e5), of = x => day(x.at); if (o.league) L = L.filter(x => x.league === o.league);
    const D = L.some(x => of(x) === today || x.state === "live") ? today : L.some(x => of(x) === yest) ? yest : today, mine = x => of(x) === D || x.state === "live", T = L.filter(mine), S = s => T.filter(x => x.state === s);
    const live = S("live").sort((a, b) => b.heat - a.heat || (a.wait ? 1 : 0) - (b.wait ? 1 : 0) || Math.abs(.5 - a.c) - Math.abs(.5 - b.c) || a.at - b.at || (a.key < b.key ? -1 : 1)), next = S("next").sort((a, b) => a.at - b.at || (a.who < b.who ? -1 : 1)), hit = S("hit"), miss = S("miss"), none = S("void"), idle = S("idle"), done = hit.concat(miss, none, idle).sort((a, b) => b.at - a.at || (a.who < b.who ? -1 : 1)), after = L.filter(x => !mine(x) && x.state === "next").sort((a, b) => a.at - b.at);
    const b = {day:D, today, now, legs:T, live, next, done, after, count:{all:T.length, live:live.length, next:next.length, hit:hit.length, miss:miss.length, none:none.length, idle:idle.length, of:T.length - none.length, alive:live.filter(x => x.sure !== "out").length + next.length + hit.length}, meter:meter(live), soon:next.length ? next[0].at - now : null, first:next[0] || after[0] || null, closest:live.length || next.length ? null : closest(done)};
    b.over = !live.length && !next.length && done.length > 0; b.bpm = heart(b.meter, live.filter(x => !x.over).length > 0, b.soon); b.level = level(b.meter); b.mood = mood(b); b.leagues = [...new Set([...by.values()].filter(x => mine(x)).map(x => x.league))];
    /* the tickets that have something on this day, what is alive first */
    const ids = new Set(T.flatMap(x => x.from.map(f => f.id))); b.tickets = tickets.filter(t => ids.has(t.id)).map(t => { const legs = t.legs.map(x => by.get(x.key)); return Object.assign({}, t, {legs, hits:legs.filter(x => x.state === "hit").length, dead:legs.some(x => x.state === "miss"), going:legs.some(x => x.state === "live" || x.state === "next")}); }).sort((a, z) => rank(a) - rank(z)); return b;
  };
  const rank = t => (t.going ? 0 : 10) + (t.status === "lost" ? 5 : 0) + ["knockout", "slips", "streak", "parlay", "duel", "pickem"].indexOf(t.from);
  /* What is new since the last look. seen: {key: state}, kept on the phone. A leg that was live or next and is done now is news, once. What was done before the first look is no news */
  const news = (b, seen) => { const out = [], s = {}; b.legs.forEach(x => { const was = seen[x.key]; if (was && was !== x.state && (was === "live" || was === "next") && !["live", "next", "idle"].includes(x.state)) out.push(x); s[x.key] = x.state; }); return {out, seen:s}; };

  /* The pulse of the day, only as far as somebody watched: p keeps the highest beat of every three minutes [number of the three minutes, bpm], t the very top [when, bpm, who did it] */
  const pulse = (had, b, now, who) => {
    const p = (had && had.p || []).slice(-239), t = had && had.t || null, k = Math.floor(now / (3 * MIN)), z = p[p.length - 1]; if (!b.live.length || b.live.every(x => x.late)) return {p, t};
    if (z && z[0] === k) p[p.length - 1] = [k, Math.max(z[1], b.bpm)]; else p.push([k, b.bpm]); return {p, t:!t || b.bpm > t[1] ? [now, b.bpm, who] : t};
  };

  /* What moved while nobody looked. v: the numbers of the live picks, w: the last look. miss: how long he was gone and what came on top (d), null when it was less than two minutes */
  const looked = (had, b, now) => {
    const v = {}, d = {}, old = had && had.v || {}, s = had && had.s || {}, gone = had && had.w ? now - had.w : 0; b.live.forEach(x => { if (x.v === null || team(x)) return; v[x.key] = x.v; const was = x.key in old ? old[x.key] : s[x.key] === "next" ? 0 : null; if (was !== null && x.v > was) d[x.key] = x.v - was; }); return {v, w:now, miss:gone > 2 * MIN ? {gone, d} : null};
  };

  root.SWEAT = {now:() => root.AR && root.AR.now ? root.AR.now() : Date.now(), day, dayName, gone, scoreOf, leg, settle, find, guess, heat, meter, heart, level, LEVEL, mood, talk, tag, bar, off, hair, closest, closeWords, unit, some, team, FROM, stand, open, judge, boards, slates, board, news, pulse, looked, crew};
})(typeof window === "undefined" ? globalThis : window);
