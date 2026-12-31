/* The road to the Super Bowl, the part that thinks. Every date of the season stands in here once (WAY), and nowhere else on the pages: whoever has to say when the
   next one is, who is back in, or what a late friend is in for, asks here. All of it goes by the clock, so nobody has to touch it until September.
     ROAD.read(d, now, o)     the road of one group as stations. d: what the function knockout answers to "load" (null: nobody asked, then the calendar alone says where we are)
                              {lg, S:[{id, name, sign, big, end, st:"done"|"now"|"next", first, opens, fell, back, left, win, about, fresh}], at, gate, inn, out, me, over}
                              o.seen false: it is counted, but they have not seen the show on /knockout. Then nothing is given away in here
     ROAD.big(now)            the playoffs run while people can still come in: {first, opens, days, up} or null after the first kickoff of Wild Card weekend
     ROAD.after(d, now)       what comes after a run, for the end of one: "The playoffs run is next. Everybody is back in on January 16."
     ROAD.late(d, now)        what somebody who starts in exile may look forward to: "On January 16 everybody starts fresh."
     ROAD.day(iso) long(iso)  "Jan 16", "January 16", on the reader's own clock (zone: the third word, for the server)
   No page in here: node runs it (tests/road/brain.mjs holds WAY against SEASON of functions/knockout/logic.ts), and so does the server that writes the words under an invite. */
(function(root){
  "use strict";
  const DAY = 864e5, T = Date.parse, NY = "America/New_York";
  /* the board's name, the run, what we call it, its short name on the rock, when the board opens, its first game, its last one */
  const WAY = [
    ["nfl26-w16", "warm", "Week 16", "Week 16", "2026-12-26T12:00:00Z", "2026-12-27T18:00:00Z", "2026-12-29T01:15:00Z"],
    ["nfl26-w17", "warm", "Week 17", "Week 17", "2026-12-30T23:00:00Z", "2027-01-02T21:30:00Z", "2027-01-05T01:15:00Z"],
    ["nfl26-w18", "warm", "Week 18", "Week 18", "2027-01-06T23:00:00Z", "2027-01-09T21:30:00Z", "2027-01-11T01:20:00Z"],
    ["nfl26-wc", "big", "Wild Card weekend", "Wild Card", "2027-01-13T23:00:00Z", "2027-01-16T21:30:00Z", "2027-01-19T01:15:00Z"],
    ["nfl26-div", "big", "Divisional round", "Divisional", "2027-01-20T23:00:00Z", "2027-01-23T21:30:00Z", "2027-01-24T23:30:00Z"],
    ["nfl26-conf", "big", "Conference championships", "Conference", "2027-01-27T23:00:00Z", "2027-01-31T20:00:00Z", "2027-01-31T23:30:00Z"],
    ["nfl26-sb", "big", "Super Bowl", "Super Bowl", "2027-02-08T23:00:00Z", "2027-02-14T23:30:00Z", "2027-02-14T23:30:00Z"]
  ].map(([id, run, name, sign, opens, first, last]) => ({id, run, name, sign, opens, first, last, big:run === "big"}));
  const WC = WAY[3], SB = WAY[6], GAME = 42e5, NBA_LAST = T("2027-04-12T10:00:00Z"), NBA_END = T("2027-06-01T00:00:00Z");      /* GAME: about how long the last one of a round still goes on after its kickoff. NBA_LAST: until then a week follows every week, also when the server does not know its nights yet. NBA_END: until then "the NBA goes on" is true */
  const f = {}, fmt = (o, zone) => { const k = JSON.stringify([o, zone]); return f[k] || (f[k] = new Intl.DateTimeFormat("en-US", Object.assign(zone ? {timeZone:zone} : {}, o))); };
  const day = (iso, zone) => fmt({month:"short", day:"numeric"}, zone).format(new Date(iso)), long = (iso, zone) => fmt({month:"long", day:"numeric"}, zone).format(new Date(iso)), wd = (iso, zone) => fmt({weekday:"long"}, zone).format(new Date(iso));
  const one = n => String(n || "").split(" ")[0], count = (n, w, more) => n + " " + (n === 1 ? w : more || w + "s");

  /* ---------- how many go home: the same two lines as cut() and backs() in functions/knockout/logic.ts ---------- */
  const backs = n => n < 1 ? 0 : Math.max(1, Math.round(n / 10)), cut = (n, back) => n < 2 ? 0 : Math.min(n - 1, Math.max(1, Math.ceil(n * .3 - .5)) + (n >= 4 ? back || 0 : 0));
  /* since the round whose first game is after this moment, nobody extra goes home for the one who comes back (STEAL_FROM in there: the island can steal the crown, too) */
  const FREE = T("2026-12-31T12:00:00Z");
  /* one round further, when everybody picks. first: when that round starts */
  const next = (n, x, first) => { const b = backs(x), left = n - cut(n, T(first) > FREE ? 0 : b) + b; return {left, out:n + x - left}; };

  /* ---------- the NBA: a run is one week, Monday, Wednesday, Friday and Sunday, the board is up from 10 am in New York ---------- */
  const plus = (d, n) => new Date(T(d + "T12:00:00Z") + n * DAY).toISOString().slice(0, 10), dow = d => new Date(d + "T12:00:00Z").getUTCDay(), monday = d => plus(d, -((dow(d) + 6) % 7)), WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const at = (d, h) => { const t = T(d + "T17:00:00Z"), noon = +fmt({hour:"numeric", hourCycle:"h23"}, NY).format(new Date(t)); return new Date(t + (h - noon) * 36e5).toISOString(); }, nyDay = t => { const p = new Date(t - 6 * 36e5); return new Intl.DateTimeFormat("en-CA", {timeZone:NY, year:"numeric", month:"2-digit", day:"2-digit"}).format(p); };
  const night = (d, o) => Object.assign({id:"nba-" + d, run:"week", name:WD[dow(d)], sign:WD[dow(d)], opens:at(d, 10), first:at(d, 19), last:at(d, 22), big:false, day:d}, o);
  function week(d, now){
    const b = d && d.board, nx = d && d.next, on = b ? b.id.slice(4) : nx ? nyDay(T(nx.opens)) : nyDay(now), mon = monday(on), all = [0, 2, 4, 6].map(n => plus(mon, n)); let L;
    if (!b) L = all.filter(x => x >= on);
    else {      /* only the nights this week really has: the ones that were played, this one, and as many more as the server says there are */
      const g = d.group, was = g ? (g.past || []).map(p => p.board.slice(4)).filter(x => all.includes(x) && x < on) : all.filter(x => x < on).slice(-(b.no - 1) || 9), nd = nx && !nx.new_run ? nyDay(T(nx.opens)) : plus(on, 1), later = all.filter(x => x > on && x >= nd).slice(0, Math.max(0, (b.of || 1) - (b.no || 1)));
      const gone = b.no > 1 ? all.filter(x => x < on).slice(-(b.no - 1)) : []; L = [...new Set(was.concat(gone))].sort().concat(on, later);
    }
    return L.map(x => night(x, b && b.id === "nba-" + x ? {first:b.first_at, last:b.last_at} : null));
  }

  /* ---------- the road ---------- */
  function read(d, now, o){
    const lg = d && d.sport === "nba" || o && o.lg === "nba" ? "nba" : "nfl", b = d && d.board, g = d && d.group, t = now, S = (lg === "nba" ? week(d, t) : WAY).map(s => Object.assign({}, s)); if (!S.length) return null;
    let i = b ? S.findIndex(s => s.id === b.id) : -1; if (i < 0) i = lg === "nba" && !b ? -1 : S.reduce((k, s, j) => T(s.opens) <= t ? j : k, lg === "nba" ? -1 : 0);      /* no answer: the calendar */
    if (b && S[i] && S[i].id === b.id) Object.assign(S[i], {first:b.first_at || S[i].first, last:b.last_at || S[i].last});
    const rows = (g && g.rows) || [], ex = (g && g.exile) || [], all = rows.concat(ex), hush = !!(g && g.counted && g.result && o && o.seen === false), told = !!(g && g.counted && g.result) && !hush, R = {}; if (g) (g.past || []).concat(told ? [g.result] : []).forEach(r => { R[r.board] = r; });
    /* who is still standing right now: after the count the ones who stayed and the ones who came back */
    const stands = r => told ? ["stay", "win", "back"].includes(r.how) : r.was !== "out", inn = told ? all.filter(stands) : rows, out = told ? all.filter(r => !stands(r)) : ex, me = all.find(r => r.me) || null, end = s => s === S[S.length - 1] || (s.run === "warm" && S[S.indexOf(s) + 1].run !== "warm");
    let n = inn.length, x = out.length, all_ = g ? g.players || all.length : 0, fresh = false;
    S.forEach((s, j) => {
      const r = R[s.id]; s.st = j < i ? "done" : j === i ? "now" : "next"; s.end = end(s); s.r = r || null; s.fell = r ? r.cut.concat(r.ghosts) : []; s.ghosts = r ? r.ghosts : []; s.back = r ? r.back : []; s.left = r ? r.left : null; s.win = r ? r.champion : null; s.about = null; s.fresh = false;
      if (s.st === "next" && (fresh || (j && S[j - 1].run !== s.run))) s.fresh = true;
      if (all_ < 2 || s.st === "done") return;
      if (s.st === "now" && told){ fresh = !!s.win; if (fresh){ n = all_; x = 0; } return; }
      if (s.fresh){ n = all_; x = 0; fresh = false; } if (s.end){ s.about = 1; fresh = true; return; }
      const q = next(n, x, s.first); s.about = q.left; if (q.left < 2){ fresh = true; } else { n = q.left; x = q.out; }      /* a small group may have its winner before the last round: then the next one starts with everybody */
    });
    const over = lg === "nfl" && t > T(SB.last) + GAME, gi = S.findIndex(s => s.big), gate = lg === "nfl" ? {i:gi, up:t >= T(WC.opens), past:i >= gi, first:WC.first, opens:WC.opens} : null;
    return {lg, S, at:i, gate, g, b, inn, out, me, meIn:!!me && inn.includes(me), told, hush, over, players:all_, live:!!b && b.status !== "final" && t >= T(b.first_at)};
  }

  /* ---------- the big one ---------- */
  /* days: counted like people do, by the calendar on their wall. 0 is today */
  const wall = (t, zone) => { const p = {}; fmt({year:"numeric", month:"numeric", day:"numeric"}, zone).formatToParts(new Date(t)).forEach(x => { p[x.type] = +x.value; }); return Date.UTC(p.year, p.month - 1, p.day) / DAY; };
  function big(now, zone){ return now >= T(WC.first) ? null : {first:WC.first, opens:WC.opens, up:now >= T(WC.opens), days:wall(T(WC.first), zone) - wall(now, zone)}; }
  /* one more sentence for an invite, as long as it is true: the reason to come in now */
  const hurry = (now, zone) => big(now) ? " The playoffs run starts " + long(WC.first, zone) + "." : "";
  /* the run after the one that just ended. Everything the pages say about it */
  function after(d, now, zone){
    const nba = d && d.sport === "nba", nx = d && d.next, L = d && d.group && d.group.result, early = L && L.champion && nx && !nx.new_run;
    if (nba) return !nx ? now < NBA_LAST ? "A new week starts Monday, with everybody back in." : "The NBA is done until October. Then everybody is back in." : nx.new_run ? "A new week starts " + (nx.name || "Monday") + ", with everybody back in." : "Everybody is back in on " + nx.name + ".";
    if (early) return nx.name + " starts fresh, with everybody back in."; if (now < T(WC.first)) return "The playoffs run is next. Everybody is back in on " + long(WC.first, zone) + "."; return (now > T(SB.first) && !(d && d.board && d.board.status !== "final") ? "That was the last one. " : "") + "Everybody is back in when football is, in September." + (now < NBA_END ? " The NBA goes on." : "");
  }
  /* somebody who comes in while a run is on starts in exile. The good news: not for long */
  function late(d, now, zone){
    if (d && d.sport === "nba"){ const nx = d.next, mon = plus(monday(nyDay(now)), 7); return nx && nx.new_run ? "On " + nx.name + " everybody starts fresh." : "On " + (T(at(mon, 10)) - now < 7 * DAY ? "Monday" : wd(at(mon, 10), zone)) + " everybody starts fresh."; }
    return now < T(WC.first) ? "On " + long(WC.first, zone) + " everybody starts fresh." : "";
  }

  const ROAD = Object.assign(root.ROAD || {}, {WAY, WC, SB, read, big, hurry, after, late, day, long, wd, cut, backs, next, one, count, nyDay, FREE}); root.ROAD = ROAD; if (typeof module !== "undefined" && module.exports) module.exports = ROAD;
})(typeof window !== "undefined" ? window : globalThis);
