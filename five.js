/* 15 coin five. A board of 25 real players: five spots across, five prices down. Pick one man a spot, spend 15 coins at most, and play.
   The board is thrown from the day's pool with the same dice for everybody, so one group chat argues about one board.
     R (the rules, no page in them): worth(man) his season in one number, board(rows, league, day), best(board) every legal five tried,
       grade(five) 0 to 100, play(mine, theirs) a whole game out of the real numbers and a little luck. window.FIVE has them for the tests.
   A five is written as its five prices, spot by spot: "53412". That is what a friend's link carries: /five?f=53412&from=Maya&league=nba&day=2026-12-27
   Under the rules: the board, the floor, the game, the result, the share picture. */
(function(){
  "use strict";
  const COINS = 15, DAY = 864e5;
  const SPOTS = {nba:[["G", "Guard"], ["G", "Guard"], ["F", "Forward"], ["F", "Forward"], ["C", "Center"]], nfl:[["QB", "Quarterback"], ["RB", "Running back"], ["WR", "Receiver"], ["WR", "Receiver"], ["TE", "Tight end"]]};

  /* ---------- the rules ---------- */
  const R = (() => {
    const KNOWN = {nba:{G:58, F:54, C:32}, nfl:{QB:32, RB:42, WR:56, TE:28}}, CUT = [.13, .31, .53, .76, 1];      /* how many men a spot draws from, best known first, and where the five prices split them */
    const num = (s, k) => Number(s && s[k]) || 0, tail = / (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, no = d => Math.round(Date.parse(d + "T12:00:00Z") / DAY), dayOf = n => new Date(n * DAY).toISOString().slice(0, 10);
    const games = r => Math.max(1, num(r.s, "gp"));
    /* his season as one number, a game: the way fantasy leagues count it */
    const worth = (r, g) => { const n = k => num(r.s, k); return g === "nba" ? n("pts") + 1.2 * n("reb") + 1.5 * n("ast") + 3 * n("stl") + 3 * n("blk") : (n("passYds") * .04 + n("passTD") * 4 - (r.pos === "QB" ? n("int") * 2 : 0) + n("rushYds") * .1 + n("rushTD") * 6 + n("rec") * .5 + n("recYds") * .1 + n("recTD") * 6) / games(r); };
    /* Who can be on the board: known names who have played enough. Half of them are in on even days, the other half on odd days, so nobody is
       there two days in a row. The halves are shuffled every two weeks. Then five shelves by season, the best on top. */
    const shelves = (rows, g, day) => {
      const n = no(day), half = (id, d) => AR.rng("half " + Math.floor(d / 14) + " " + id)() < .5 === (d % 2 === 0), most = Math.max(1, ...rows.map(r => num(r.s, "gp"))), out = {};
      for (const p of Object.keys(KNOWN[g])){
        const known = rows.filter(r => r.pos === p && num(r.s, "gp") >= most * .4).sort((a, b) => b.fame - a.fame || (a.id < b.id ? -1 : 1)).slice(0, KNOWN[g][p]), today = known.filter(r => half(r.id, n));
        const men = (today.length < 10 ? known : today).map(r => ({id:String(r.id), name:r.name, first:r.first || "", last:String(r.last || r.name).replace(tail, ""), t:r.t, num:r.num || "", pos:p, fame:r.fame, s:r.s, v:worth(r, g), again:half(r.id, n - 1)})).sort((a, b) => b.v - a.v || (a.id < b.id ? -1 : 1));
        const at = i => i < 0 ? 0 : Math.max((i + 1) * 2, Math.min(men.length - (4 - i) * 2, Math.round(CUT[i] * men.length))); out[p] = CUT.map((_, i) => men.slice(at(i - 1), at(i)));      /* two men on a shelf at least */
      } return out;
    };
    /* One try at a board: cells[spot][price]. Two or three cheap men are really a shelf or two better, and a dear one or two are living on their names. */
    const throwOne = (sh, g, dice) => {
      const cells = SPOTS[g].map(() => []), used = new Set(), names = new Set(), odd = new Map(), cols = AR.shuffle([0, 1, 2, 3, 4], dice);
      cols.slice(0, dice() < .5 ? 3 : 2).forEach(c => { const p = dice() < .55 ? 1 : 2; odd.set(c + "" + p, p + (dice() < .4 ? 2 : 1)); }); odd.set(cols[4] + "4", 3); if (dice() < .6) odd.set(cols[3] + "5", 4); if (dice() < .4) odd.set(cols[2] + "5", 4);
      for (let c = 0; c < 5; c++) for (let p = 5; p >= 1; p--){
        const from = sh[SPOTS[g][c][0]][5 - (odd.get(c + "" + p) || p)] || [], ok = from.filter(m => !used.has(m.id) && !names.has(m.last)), fresh = ok.filter(m => !m.again), list = fresh.length ? fresh : ok; if (!list.length) return null;
        const m = list[Math.floor(dice() * list.length)]; used.add(m.id); names.add(m.last); cells[c][p] = Object.assign({}, m, {price:p, spot:c, odd:(odd.get(c + "" + p) || p) - p});
      } return cells;
    };
    /* every five you can pay for, best first. 3,125 to try, so it is exact */
    const all = cells => { const out = [], f = [0, 0, 0, 0, 0]; (function go(c, left, v){ if (c === 5){ out.push({f:f.join(""), v, cost:COINS - left}); return; } for (let p = 1; p <= 5; p++) if (p <= left - (4 - c)){ f[c] = p; go(c + 1, left - p, v + cells[c][p].v); } })(0, COINS, 0); return out.sort((a, b) => b.v - a.v || (a.f < b.f ? -1 : 1)); };
    /* a board worth playing: the best five costs 14 or 15, there is only one of it, it needs a bargain, and it is not the same trick every day */
    const good = (cells, list, stars) => { const f = [...list[0].f]; return list[0].cost >= 14 && list[0].v - list[1].v > .05 && f.some((p, c) => cells[c][p].odd > 0) && f.filter(p => p === "5").length <= stars; };
    const board = (rows, g, day) => {
      const sh = shelves(rows, g, day), stars = AR.rng("five stars " + g + " " + day)() < .5 ? 1 : 2; let cells = null, list = null;
      for (let k = 0; k < 160; k++){ const c = throwOne(sh, g, AR.rng("five " + g + " " + day + " " + k)); if (!c) continue; const l = all(c), ok = good(c, l, k < 120 ? stars : 5); if (!cells || ok || (list[0].cost < 14 && l[0].cost >= 14)){ cells = c; list = l; } if (ok) break; }
      if (!cells) throw new Error("There is no board today. Come back tomorrow.");
      const b = {g, day, cells, list, top:list[0], low:Math.min(...list.map(x => x.v))}; const dice = AR.rng("five house " + g + " " + day), ok = list.filter(x => { const n = raw(b, x.v); return x.cost === COINS && n >= 75 && n <= 87; }), l = ok.length > 1 ? ok : list.slice(3, 30), i = Math.floor(dice() * l.length);
      b.house = l[i].f; b.house2 = l[(i + 1) % l.length].f; return b;      /* the house builds a good five too, never the best one. The second one is for whoever built the first */
    };
    const team = (b, f) => [...f].map((p, c) => b.cells[c][Number(p)]), cost = f => [...f].reduce((s, p) => s + Number(p), 0), sum = (b, f) => team(b, f).reduce((s, m) => s + m.v, 0), legal = f => /^[1-5]{5}$/.test(f || "") && cost(f) <= COINS;
    /* 100 is the best five there is today, 0 the worst. Only the best one gets the 100 */
    const raw = (b, v) => (v - b.low) / Math.max(.01, b.top.v - b.low) * 100, mark = (b, f) => f === b.top.f ? 100 : Math.max(1, Math.min(99, Math.round(raw(b, sum(b, f)))));
    const LETTER = [[97, "A+"], [92, "A"], [87, "A−"], [83, "B+"], [78, "B"], [73, "B−"], [67, "C+"], [60, "C"], [52, "C−"], [40, "D"], [0, "F"]], letter = n => LETTER.find(x => n >= x[0])[1];
    const beats = (b, f) => { const v = sum(b, f), l = b.list.filter(x => x.cost === COINS); return Math.floor(l.filter(x => x.v < v - 1e-9).length / Math.max(1, l.length) * 100); };      /* how many of the fives that cost all 15 are worse, in a hundred */

    /* ---------- the game. Two fives, the same luck for the same two, whoever is looking ---------- */
    const pick = (d, list, w) => { const t = list.reduce((s, x) => s + w(x), 0); let r = d() * t; for (const x of list){ r -= w(x); if (r <= 0) return x; } return list[list.length - 1]; };
    const one = (d, l) => l[Math.floor(d() * l.length)], between = (d, a, b) => a + Math.floor(d() * (b - a + 1)), clock = (left, full) => { const s = Math.max(1, Math.round(left * full * 60)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
    const split = (n, w) => { const t = w.reduce((a, b) => a + b, 0), out = w.map(x => Math.floor(n * x / t)); let k = 0; while (out.reduce((a, b) => a + b, 0) < n) out[k++ % out.length]++; return out; };
    const play = (b, f1, f2) => {
      const flip = f1 > f2, F = flip ? [f2, f1] : [f1, f2], d = AR.rng("five game " + b.g + " " + b.day + " " + F.join(" ")), T = F.map(f => team(b, f)), m = F.map(f => raw(b, sum(b, f))), edge = (m[0] - m[1]) * .38, luck = (d() + d() - 1) * 6.5, by = edge + luck || .5, win = by > 0 ? 0 : 1;
      const g = b.g === "nba" ? hoops(d, T, m, by, win) : ball(d, T, m, by, win); g.win = win; g.luck = Math.abs(luck) > Math.abs(edge) && edge * by < 0;      /* luck: the worse five won */
      if (flip){ [g.score, g.q, g.box].forEach(x => x.reverse()); g.plays.forEach(p => { p.side = 1 - p.side; p.at.reverse(); }); g.win = 1 - g.win; }
      const box = g.box[0].map((x, i) => Object.assign({i, side:0}, x)).concat(g.box[1].map((x, i) => Object.assign({i, side:1}, x))), top = s => box.filter(x => x.side === s).sort((a, c) => c.w - a.w)[0]; g.star = [top(0), top(1)]; return g;
    };
    function hoops(d, T, m, by, win){
      const mid = 106 + (m[0] + m[1] - 150) * .06 + d() * 8, gap = Math.max(1, Math.round(Math.abs(by))), hi = Math.round(mid + gap / 2), score = win === 0 ? [hi, hi - gap] : [hi - gap, hi], q = score.map(s => split(s, [0, 1, 2, 3].map(() => .84 + d() * .32)));
      const box = T.map((men, k) => { const w = men.map(x => num(x.s, "pts") * (.74 + d() * .52)), pts = split(Math.round(score[k] * .84), w); return men.map((x, i) => { const r = Math.round(num(x.s, "reb") * (.6 + d() * .85)), a = Math.round(num(x.s, "ast") * (.6 + d() * .85)); return {n:pts[i], line:pts[i] + " points", more:[r > 5 ? r + " rebounds" : "", a > 4 ? a + " assists" : ""].filter(Boolean).join(", "), w:pts[i] + r * 1.2 + a * 1.5}; }); });
      const plays = []; let last = null;
      for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++){
        const end = k === 3 && j === 2, f = (j + 1) / 3, at = [0, 1].map(s => q[s].slice(0, k).reduce((a, c) => a + c, 0) + (j === 2 ? q[s][k] : Math.round(q[s][k] * f * (.94 + d() * .12)))), side = end ? win : d() < q[0][k] / (q[0][k] + q[1][k]) ? 0 : 1, men = T[side];
        const guard = !end && d() < .2 ? men.filter(x => num(x.s, "blk") >= 1.2 || num(x.s, "stl") >= 1.4) : [], x = guard.length ? one(d, guard) : pick(d, men.filter(y => y !== last), y => num(y.s, "pts")), i = men.indexOf(x), L = x.last, s = x.s; last = x; let text, up = 2, also = null;
        if (end){ up = gap < 4 ? 3 : 2; text = gap < 4 ? one(d, [L + " at the buzzer. Good", L + " wins it from the corner", L + " calls game"]) : one(d, [L + " puts it on ice", L + " waves goodbye", L + " slams the door"]); }
        else if (guard.length){ up = 0; text = num(s, "blk") >= 1.2 ? one(d, [L + " sends it to row 5", L + " says no at the rim", "Not in " + L + "'s house"]) : one(d, [L + " picks his pocket", L + " takes it away"]); }
        else if (num(s, "tpm") >= 2.2 && d() < .7){ up = 3; text = one(d, [L + " from the logo", L + " from way downtown", L + " splashes a three", L + " from deep. Good", L + " heat check. It drops"]); }
        else if (num(s, "ast") >= 6 && d() < .5){ also = pick(d, men.filter(y => y !== x), y => num(y.s, "pts")); text = L + " finds " + also.last + one(d, [" for the slam", " wide open", " on the break"]); if (/open/.test(text)) up = 3; }
        else if (x.pos === "C" || num(s, "blk") >= 1.1 || num(s, "reb") >= 8) text = one(d, [L + " throws it down", L + " bullies his way in", L + " cleans up the miss", L + " with the poster"]);
        else text = one(d, [L + " gets to the rim", L + " from the elbow", L + " spins and scores", L + " with the and one", L + " floats one in"]); if (/and one/.test(text)) up = 3;
        plays.push({q:k + 1, clock:end && gap < 4 ? "0:01" : clock(1 - f + .02 + d() * .12, 12), side, men:also ? [men.indexOf(also), i] : [i], text, up, at});
      } return {score, q, box, plays};
    }
    function ball(d, T, m, by, win){
      const mid = 24 + (m[0] + m[1] - 150) * .05 + (d() - .5) * 8, near = t => { let best = null; for (let td = 0; td < 7; td++) for (let fg = 0; fg < 5; fg++){ const e = Math.abs(td * 7 + fg * 3 - t) + fg * .25; if (!best || e < best.e) best = {td, fg, e}; } return best; }, kit = [near(Math.max(3, mid + by / 2)), near(Math.max(3, mid - by / 2))], pts = k => kit[k].td * 7 + kit[k].fg * 3; while (pts(win) <= pts(1 - win)) kit[win].fg++;
      const ev = [], tds = T.map(men => men.map(() => 0)), air = [0, 0];
      kit.forEach((x, k) => {
        const men = T[k], ways = men.flatMap((y, i) => [{i, run:true, w:(num(y.s, "rushTD") + .3) / games(y) * (y.pos === "RB" || y.pos === "QB" ? 1 : 0)}, {i, run:false, w:(num(y.s, "recTD") + .4) / games(y) * (y.pos === "QB" ? 0 : 1)}]);
        for (let j = 0; j < x.td; j++){ const y = pick(d, ways, z => z.w), who = men[y.i], L = who.last, Q = men[0].last, yds = between(d, 2, 34); tds[k][y.i]++; if (!y.run) air[k]++;
          ev.push({t:d(), side:k, up:7, men:y.run ? [y.i] : [y.i, 0], text:y.run ? (who.pos === "QB" ? one(d, [L + " keeps it himself. Touchdown", L + " dives in. Touchdown"]) : one(d, [L + " punches it in. Touchdown", L + " goes " + (yds + 24) + " yards. Touchdown", L + " walks in. Touchdown"])) : one(d, [Q + " to " + L + ". Touchdown", Q + " hits " + L + " from " + (yds + 8) + ". Touchdown", L + " goes up and gets it. Touchdown", L + " in the corner. Touchdown"])}); }
        for (let j = 0; j < x.fg; j++) ev.push({t:d(), side:k, up:3, men:[], text:"The kick is good from " + between(d, 28, 56)});
      });
      for (let j = 0; j < Math.max(2, 11 - ev.length) && j < 5; j++){ const k = d() < .5 ? 0 : 1, men = T[k], x = one(d, men), L = x.last; ev.push({t:.02 + d() * .9, side:k, up:0, men:[men.indexOf(x)], text:x.pos === "QB" ? one(d, [L + " slips out and runs for " + between(d, 14, 31), L + " drops it in the bucket for " + between(d, 28, 51)]) : x.pos === "RB" ? one(d, [L + " breaks one for " + between(d, 22, 48), L + " runs a man over"]) : x.pos === "TE" ? one(d, [L + " drags three men for " + between(d, 12, 24), L + " up the seam for " + between(d, 17, 33)]) : one(d, [L + " toasts his man for " + between(d, 26, 54), L + " with one hand. Wow", L + " burns them deep for " + between(d, 33, 58)])}); }
      ev.sort((a, c) => a.t - c.t); const mine = ev.filter(e => e.up && e.side === win), final = ev.filter(e => e.up).pop(); if (Math.abs(pts(0) - pts(1)) <= 8 && final && final.side !== win && mine.length){ const o = mine[mine.length - 1], t = o.t; o.t = final.t; final.t = t; ev.sort((a, c) => a.t - c.t); }      /* a close one is won late */
      const at = [0, 0], q = [[0, 0, 0, 0], [0, 0, 0, 0]], plays = ev.map(e => { const k = Math.min(3, Math.floor(e.t * 4)); at[e.side] += e.up; q[e.side][k] += e.up; return {q:k + 1, clock:clock(1 - (e.t * 4 - k), 15), side:e.side, men:e.men, text:e.text, up:e.up, at:at.slice()}; });
      const box = T.map((men, k) => men.map((x, i) => { const n = key => num(x.s, key) / games(x), td = tds[k][i], s = x.pos === "QB" ? "passYds" : x.pos === "RB" ? "rushYds" : "recYds", y = Math.max(x.pos === "QB" ? 90 : 8, Math.round(n(s) * (.7 + d() * .7))), say = td ? (td > 1 ? td + " touchdowns" : "1 touchdown") : ""; return x.pos === "QB" ? {n:y, line:y + " yards", more:[air[k] ? AR.plural(air[k], "TD pass", "TD passes") : "", say ? td + " on the ground" : ""].filter(Boolean).join(", "), w:y * .04 + air[k] * 4 + td * 6} : {n:y, line:y + " yards", more:say, w:y * .1 + td * 6 + 2}; }));
      return {score:[pts(0), pts(1)], q, box, plays};
    }
    return {worth, board, all, team, cost, sum, legal, mark, letter, beats, play, num, games, no, dayOf, shelves};
  })();
  window.FIVE = R; if (!document.getElementById("fv-how")) return;      /* /studio takes the board from here too */

  /* ---------- the page ---------- */
  const {$, el} = EX, {h, btn, ico, store} = AR, NS = "http://www.w3.org/2000/svg", CALM = () => AR.CALM.matches, wait = ms => new Promise(ok => setTimeout(ok, ms));
  const S = {g:AR.league(), day:AR.day(), b:null, f:[0, 0, 0, 0, 0], mode:"load", mine:null, last:null, prize:null, dare:null, broken:false, best:false, run:0};
  const HOUSE = {nba:["The Couch Captains", "Brick City", "Grandma's Starters", "The Nacho Hogs", "The Traveling Calls", "Dad's Rec League", "The Popcorn Kings", "The Air Ball Club", "The Ankle Biters", "Team Group Project", "The Warm Up Champs", "The Night Janitors", "Garbage Time United", "The Shoelace Untiers"], nfl:["The Fumble Bees", "Fourth and Lunch", "The Pancake House", "Punt Intended", "The Flat Footballs", "Team Two Minute Nap", "The Butter Fingers", "The Coin Toss Kings", "Hail Mary Anonymous", "The Hot Dog Vendors", "The Wrong Way Runners", "The Leaf Blowers", "Section 412", "The Tailgate Dads"]};
  const houseName = (g, day) => HOUSE[g][R.no(day) % HOUSE[g].length], houseOf = (b, f) => b.house === f ? b.house2 : b.house;
  const coins = n => AR.plural(n, "coin"), left = () => COINS - S.f.reduce((a, p) => a + p, 0), five = () => S.f.join(""), full = () => S.f.every(Boolean), man = (c, p) => S.b.cells[c][p], today = () => S.day === AR.day();
  /* what a screen reader hears on a button full of jerseys and numbers: one sentence. Call it when everything is in the button */
  const hear = (b, t) => { [...b.children].forEach(c => c.classList.contains("sr") ? c.remove() : c.setAttribute("aria-hidden", "true")); b.append(el("span", "sr", t)); };
  const dec = v => { const n = Math.round(v * 10) / 10; return n >= 100 ? String(Math.round(n)) : n.toFixed(1); };
  /* the two numbers on his card, a game */
  const keys = m => { const n = k => R.num(m.s, k), a = k => n(k) / R.games(m); return S.g === "nba" ? [[dec(n("pts")), "pts"], n("ast") * 1.5 > n("reb") * 1.2 ? [dec(n("ast")), "ast"] : [dec(n("reb")), "reb"]] : m.pos === "QB" ? [[String(Math.round(a("passYds"))), "yds"], [dec(a("passTD") + a("rushTD")), "TD"]] : m.pos === "RB" ? [[String(Math.round(a("rushYds"))), "yds"], [dec(a("rushTD") + a("recTD")), "TD"]] : [[String(Math.round(a("recYds"))), "yds"], [dec(a("rec")), "rec"]]; };
  const LONG = {pts:"points", ast:"assists", reb:"rebounds", yds:"yards", TD:"touchdowns", rec:"catches"};
  const coin = (n, cls) => { const c = h("span", "coin" + (cls ? " " + cls : ""), el("b", null, String(n))); c.setAttribute("aria-hidden", "true"); return c; };
  /* the purse, drawn here: a bag with a gold string and the coins looking out */
  const purse = word => { const s = document.createElementNS(NS, "svg"), B = "M100 66C146 66 178 108 177 146 176 178 148 190 100 190 52 190 24 178 23 146 22 108 54 66 100 66Z", N = "M58 28C72 40 78 52 82 66H118C122 52 128 40 142 28 130 34 124 24 114 26 108 28 104 36 100 36 96 36 92 28 86 26 76 24 70 34 58 28Z"; s.setAttribute("viewBox", "0 0 200 200"); s.setAttribute("class", "purse"); s.setAttribute("aria-hidden", "true");
    const c = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#fv-gold)" stroke="#0A1440" stroke-width="5"/><circle cx="' + x + '" cy="' + y + '" r="' + (r - 7) + '" fill="none" stroke="#B87400" stroke-width="2.5"/>';
    s.innerHTML = '<defs><linearGradient id="fv-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3BF"/><stop offset=".45" stop-color="#FFD25E"/><stop offset="1" stop-color="#F09A12"/></linearGradient><linearGradient id="fv-bag" x1=".2" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#8CA1FF"/><stop offset=".4" stop-color="#4661F6"/><stop offset="1" stop-color="#1F31B8"/></linearGradient></defs>'
      + '<g stroke="#EAF0FF" stroke-width="20" stroke-linejoin="round" fill="#EAF0FF"><path d="' + B + '"/><path d="' + N + '"/><circle cx="74" cy="26" r="17"/><circle cx="126" cy="26" r="17"/><circle cx="100" cy="18" r="17"/></g>' + c(74, 26, 19) + c(126, 26, 19) + c(100, 18, 20)
      + '<g stroke="#0A1440" stroke-width="6" stroke-linejoin="round"><path d="' + N + '" fill="#5F79FF"/><path d="' + B + '" fill="url(#fv-bag)"/></g><path d="M52 98C60 84 72 77 84 75" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="8" stroke-linecap="round"/><path d="M160 128C164 158 146 172 116 176" fill="none" stroke="#0A1440" stroke-opacity=".28" stroke-width="10" stroke-linecap="round"/>'
      + '<g stroke="#0A1440" stroke-width="5" stroke-linejoin="round"><path d="M122 72C138 82 146 92 144 106L132 100C130 90 124 82 116 76Z" fill="#F5A81C"/><rect x="70" y="58" width="60" height="17" rx="8.500" fill="url(#fv-gold)"/></g>' + (word ? '<text x="98" y="164" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="86" fill="#fff" stroke="#0A1440" stroke-width="9" stroke-linejoin="round" paint-order="stroke">' + word + "</text>" : ""); return s; };
  const ghost = () => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 200 178"); s.setAttribute("class", "fv__ghost"); s.setAttribute("aria-hidden", "true"); s.innerHTML = '<path d="' + (S.g === "nba" ? "M58 12 80 7Q100 34 120 7L142 12Q140 62 170 82L168 166Q100 178 32 166L30 82Q60 62 58 12Z" : "M72 10Q100 26 128 10L176 30 194 84 160 92 158 166Q100 178 42 166L40 92 6 84 24 30Z") + '"/>'; return s; };
  const shirt = (m, back) => ART.jersey(m.t, m.num, S.g, back ? m.last : undefined), art = m => AR.dye(h("span", "fv__art", shirt(m, true)), m.t, S.g);
  const DARK = {c1:"#17246F", c2:"#2B3FA8", c3:"#0D1650", n:"#8EA4FF", o:"", k:"E", g:"#8EA4FF"}, covered = () => { const n = h("span", "fv__cover", ART.jersey(DARK, "", S.g), el("b", null, "?")); n.setAttribute("aria-hidden", "true"); return n; };
  const scene = () => S.g === "nba" ? ART.court() : ART.field({ends:"EXILE"});
  const nice = d => new Intl.DateTimeFormat("en-US", {timeZone:"UTC", month:"long", day:"numeric"}).format(new Date(d + "T12:00:00Z")), dayName = d => new Intl.DateTimeFormat("en-US", {timeZone:"UTC", weekday:"long"}).format(new Date(d + "T12:00:00Z"));

  /* ---------- a friend's link: ?f=53412&from=Maya&league=nba&day=2026-12-27 ---------- */
  (() => {
    const q = EX.q, f = q.get("f"), g = q.get("league"), d = q.get("day") || ""; if (f === null) return; const now = R.no(AR.day()), n = /^\d{4}-\d\d-\d\d$/.test(d) ? R.no(d) : NaN;
    if (!R.legal(f) || (g !== "nba" && g !== "nfl") || !(n <= now + 1 && n >= now - 45)){ S.broken = true; return; }
    S.dare = {f, g, day:n > now ? AR.day() : d, name:(q.get("from") || "").replace(/[^\p{L}\p{N} .']/gu, "").trim().slice(0, 16) || "A friend"}; S.g = g; S.day = S.dare.day;
  })();
  const dare = () => S.dare && S.dare.g === S.g && S.dare.day === S.day ? S.dare : null;

  /* ---------- loading ---------- */
  const saved = async () => {      /* today's five, from this device or from the account */
    const at = store.get("five_" + S.g), ok = r => r && R.legal(r.f) ? r : null; if (at && at.day === S.day && ok(at)) return at; if (!today()) return null;
    try { const me = await AR.arcade("me"), r = me && me.today && me.today.five && me.today.five[S.g]; return me.day === S.day ? ok(r) : null; } catch (_) { return null; }
  };
  async function load(){
    const run = ++S.run, day = S.day; S.mode = "load"; S.f = [0, 0, 0, 0, 0]; S.last = S.prize = null; S.best = false;
    try {
      const d = await AR.api("pool", {league:S.g, day:S.day}, 600e3); if (run !== S.run) return; if (!S.dare && AR.day() !== day){ S.day = AR.day(); return load(); }
      S.b = R.board(d.rows || [], S.g, S.day); S.mine = await saved(); if (run !== S.run) return;
      if (S.mine){ S.f = [...S.mine.f].map(Number); S.last = {f:S.mine.f, vs:"house", game:R.play(S.b, S.mine.f, houseOf(S.b, S.mine.f)), old:true}; S.mode = "done"; } else S.mode = "build"; show();
    } catch (e) { if (run === S.run) fail(e); }
  }
  const fail = e => { AR.fill("fv-app", h("div", "none pan", STK.empty("oops"), el("h2", null, "No board yet"), el("p", null, EX.why(e)), h("div", "actions", btn("Try again", "btn is-go", () => load())))); AR.fill("fv-more"); AR.fill("fv-foot"); };

  /* ---------- the floor, the board and the purse ---------- */
  const spots = [], cells = [];
  function tag(m){ return h("span", "fv__tag", AR.big("", m.last), coin(m.price)); }
  function fillSpot(c, fresh){
    const b = spots[c], p = S.f[c], w = SPOTS[S.g][c][1]; if (!b) return; b.replaceChildren(); b.classList.toggle("is-on", !!p); b.classList.toggle("is-in", !!fresh);
    if (!p){ b.append(ghost(), h("span", "fv__want", w)); hear(b, w + ". Empty. Show me who I can get"); return; }
    const m = man(c, p); b.append(art(m), tag(m)); hear(b, w + ": " + m.name + ", " + coins(p) + ". See his numbers");
  }
  const need = c => S.f.filter((p, i) => !p && i !== c).length, room = c => left() + S.f[c] - need(c);      /* what is left for this spot, with one coin kept for every empty one */
  function paint(){
    const n = left(), k = S.f.filter(Boolean).length, d = dare();
    cells.forEach(({m, b, box}) => { const on = S.f[m.spot] === m.price, far = !on && m.price > room(m.spot); b.setAttribute("aria-pressed", String(on)); box.classList.toggle("is-on", on); box.classList.toggle("is-far", far); box.classList.toggle("is-set", !on && !!S.f[m.spot]); b.setAttribute("aria-disabled", String(far)); });
    const num = $("fv-left"), was = Number(num.dataset.n || COINS); num.dataset.n = n; if (was !== n){ const id = S.roll = (S.roll || 0) + 1; AR.roll(num, was, n, v => id === S.roll ? String(Math.round(v)) : num.textContent); const bag = $("fv-bag"); bag.classList.remove("is-pay", "is-back"); void bag.offsetWidth; bag.classList.add(n < was ? "is-pay" : "is-back"); } else num.textContent = n;
    [...$("fv-pips").children].forEach((x, i) => x.classList.toggle("is-out", i >= n)); $("fv-word").textContent = n === 1 ? "coin left" : "coins left";
    const go = $("fv-go"), lit = k === 5 || (!k && innerWidth > 999); go.classList.toggle("is-go", lit); go.classList.toggle("btn--ghost", !lit);      /* a laptop has only this one, a phone starts with the one at the top */ go.replaceChildren(k === 5 ? (d ? "Play " + d.name : "Play the game") : k === 4 ? "Deal the last one" : k ? "Deal the other " + (5 - k) : "Deal me five"); const hand = $("fv-deal"); hand.lastChild.textContent = k === 5 ? "Deal again" : "Deal me five"; hand.classList.toggle("is-go", k < 5); hand.classList.toggle("btn--ghost", k === 5); $("fv-clear").hidden = !k;
    $("fv-say").textContent = k === 5 ? "Your five is ready. " + (n ? coins(n) + " left over." : "Every coin spent.") : "";
  }
  /* Five at once, for whoever does not want to think yet: who stands on the floor stays, the empty spots are thrown, every coin gets spent. All five on: a new hand */
  let dealing = false;
  async function deal(){
    if (S.mode !== "build" || dealing) return; dealing = true; const old = five(), run = S.run; if (full()){ S.f = [0, 0, 0, 0, 0]; S.f.forEach((_, c) => fillSpot(c)); }
    const all = []; for (let n = 0; n < 3125; n++){ const f = S.f.map((_, c) => 1 + Math.floor(n / 5 ** c) % 5), cost = R.cost(f); if (cost <= COINS && f.join("") !== old && f.every((p, c) => !S.f[c] || S.f[c] === p)) all.push([cost, f]); }
    const most = Math.max(...all.map(x => x[0])), L = all.filter(x => x[0] === most), f = L.length && L[Math.floor(Math.random() * L.length)][1], top = $("fv-app").getBoundingClientRect().top; if (top < 60) scrollBy({top:top - 84, behavior:CALM() ? "auto" : "smooth"});
    for (let c = 0; f && c < 5; c++) if (!S.f[c]){ const x = cells.find(x => x.m.spot === c && x.m.price === f[c]); S.f[c] = f[c]; if (x) AR.fly(x.b.querySelector(".fv__j"), spots[c]); fillSpot(c, true); paint(); AR.snd("coin", {pitch:.86 + c * .13}); AR.buzz(10); if (!CALM()) await wait(210); if (run !== S.run || S.mode !== "build") break; }
    dealing = false; if (run === S.run && S.mode === "build") store.set("five_draft_" + S.g, {day:S.day, f:five()});
  }
  function tap(m, from){
    const c = m.spot, on = S.f[c] === m.price; if (S.mode !== "build" || dealing) return;
    if (!on && m.price > room(c)){ const x = cells.find(x => x.m === m); x.box.classList.remove("is-no"); void x.box.offsetWidth; x.box.classList.add("is-no"); AR.buzz([20, 30, 20]); const r = room(c), e = need(c); AR.toast(m.last + " costs " + coins(m.price) + ". You have " + r + " for this spot" + (e ? ", with 1 kept for every empty one." : "."), true); return; }
    S.f[c] = on ? 0 : m.price; AR.buzz(12); if (!on) AR.fly(from.querySelector(".fv__j"), spots[c]); fillSpot(c, !on); paint(); store.set("five_draft_" + S.g, {day:S.day, f:five()});
  }
  /* his numbers, up close */
  function info(m){
    const n = k => R.num(m.s, k), gp = R.games(m), w = SPOTS[S.g][m.spot][1].toLowerCase(), pic = h("span", "kart kc__art peek fv__peek", h("span", "pic", shirt(m, true)), h("span", "fv__peekc", coin(m.price))); AR.dye(pic, m.t, S.g); pic.dataset.t = m.t;
    const f = S.g === "nba" ? [[dec(n("pts")), "points"], [dec(n("reb")), "rebounds"], [dec(n("ast")), "assists"], [dec(n("stl")), "steals"], [dec(n("blk")), "blocks"], [dec(n("tpm")), "threes"]] : m.pos === "QB" ? [[AR.num(n("passYds")), "pass yards"], [n("passTD"), "pass TDs"], [n("int"), "picks"], [AR.num(n("rushYds")), "rush yards"], [n("rushTD"), "rush TDs"]] : m.pos === "RB" ? [[AR.num(n("rushYds")), "rush yards"], [n("rushTD"), "rush TDs"], [n("rec"), "catches"], [AR.num(n("recYds")), "catch yards"], [n("recTD"), "catch TDs"]] : [[AR.num(n("recYds")), "yards"], [n("rec"), "catches"], [n("recTD"), "touchdowns"], [dec(n("recYds") / gp), "yards a game"]];
    const a = el("a", "linkbtn", "Everything about " + m.name); a.href = "/player?id=" + encodeURIComponent(m.id) + "&league=" + S.g; const on = S.f[m.spot] === m.price, far = !on && m.price > room(m.spot), t = ART.team(m.t, S.g);
    const kids = [pic, h("p", "sub", t.city + " " + t.nick + ", " + w + (m.num ? ", number " + m.num : "") + ". " + AR.plural(gp, "game") + " this season."), h("ul", "facts fv__facts", ...f.map(([v, k]) => h("li", null, el("b", null, String(v)), k)))];
    if (S.g === "nba") kids.push(el("p", "form__fine", "All numbers are per game."));
    if (S.mode === "build"){ const b = btn(on ? "Take him off" : far ? "Too expensive right now" : "Put him on the floor", "btn btn--wide" + (on ? " btn--ghost" : far ? "" : " is-go"), () => { AR.shut(); tap(m, cells.find(x => x.m === m).b); }); b.disabled = far; if (!on && !far) b.append(coin(m.price)); kids.push(b); }
    kids.push(a); AR.sheet(m.name, ...kids);
  }
  const how = () => AR.how("How it works", [[purse("15"), "15 coins, five spots. Pick a guy for each."], [h("span", "fv__howc", coin(1), coin(5)), "A big season costs more. A few cheap guys are a steal. Find them."], ["bolt", "Your five plays the house. Real season numbers decide, plus a little luck."]], S.g === "nba" ? "What counts: points, rebounds, assists, steals and blocks a game. The grade says how close you came to the best five there is today." : "What counts: yards, touchdowns and catches a game. Picks thrown hurt. The grade says how close you came to the best five there is today.");
  const floor = (kids, cls) => h("div", "fv__floor" + (cls ? " " + cls : ""), h("span", "fv__scene", scene()), ...kids);
  function buildView(){
    spots.length = cells.length = 0; const d = dare();
    SPOTS[S.g].forEach((_, c) => { const b = btn("", "fv__spot fv__spot--" + c, () => { if (S.f[c]) return info(man(c, S.f[c])); const x = cells.filter(x => x.m.spot === c); $("fv-shop").scrollIntoView({behavior:CALM() ? "auto" : "smooth", block:"nearest"}); x.forEach(y => { y.box.classList.remove("is-look"); void y.box.offsetWidth; y.box.classList.add("is-look"); }); const t = x.find(y => y.m.price <= room(c)); if (t) t.b.focus({preventScroll:true}); }); spots.push(b); });
    const stage = h("section", "fv__stage", floor(spots, "fv__floor--big")); stage.setAttribute("aria-label", "Your five");
    const head = h("div", "fv__cols", ...SPOTS[S.g].map(([k, w]) => h("span", null, S.g === "nba" ? w : [el("abbr", null, k)]))); head.querySelectorAll("abbr").forEach((x, i) => { x.title = SPOTS[S.g][i][1]; });
    const shop = h("section", "fv__shop", head); shop.id = "fv-shop"; shop.setAttribute("aria-label", "The board. Five spots, five prices");
    for (let p = 5; p >= 1; p--){ const row = h("div", "fv__row"); row.style.setProperty("--i", 5 - p); for (let c = 0; c < 5; c++) row.append(cell(man(c, p))); shop.append(row); }
    shop.append(h("p", "fv__hint", ico("info"), h("span", null, "Per game, this season. ", el("span", "fv__touch", "Hold a jersey for all his numbers."), el("span", "fv__mouse", "Point at a guy and tap the i for all his numbers."))));
    const go = btn("Deal me five", "btn btn--loud", () => full() ? kick() : deal()); go.id = "fv-go"; const num = el("b", "n", String(left())), word = el("small", null, "coins left"), pips = h("span", "fv__pips", ...Array.from({length:COINS}, () => el("i"))), bag = h("span", "fv__bag", purse(), num), clear = AR.btnIco("x", "Clear", "fv__clear", () => { S.f = [0, 0, 0, 0, 0]; S.f.forEach((_, c) => fillSpot(c)); paint(); store.set("five_draft_" + S.g, null); }), say = el("span", "sr"); num.id = "fv-left"; num.dataset.n = left(); word.id = "fv-word"; pips.id = "fv-pips"; pips.setAttribute("aria-hidden", "true"); bag.id = "fv-bag"; clear.id = "fv-clear"; say.id = "fv-say"; say.setAttribute("role", "status");
    const bar = h("div", "fv__bar", h("div", "fv__barin", bag, h("span", "fv__purse", word, pips), clear, go, say));
    shop.addEventListener("keydown", e => { const t = e.target.closest(".fv__m"); if (!t) return; const x = cells.find(y => y.b === t).m; if (e.key === "i" || e.key === "I"){ e.preventDefault(); return info(x); } const to = {ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, 1], ArrowDown:[0, -1]}[e.key]; if (!to) return; const y = cells.find(z => z.m.spot === x.spot + to[0] && z.m.price === x.price + to[1]); if (y){ e.preventDefault(); y.b.focus(); } });
    AR.fill("fv-app", stage, shop, bar); $("fv-app").className = "fv__app is-build"; SPOTS[S.g].forEach((_, c) => fillSpot(c)); paint(); AR.fill("fv-more"); AR.fill("fv-foot");
  }
  function cell(m){
    const k = keys(m), b = btn("", "fv__m", () => { if (b.held){ b.held = false; return; } tap(m, b); }), i = btn("i", "fv__i", () => info(m)), box = h("div", "fv__c", b, i); AR.dye(box, m.t, S.g); i.tabIndex = -1; i.setAttribute("aria-label", "Numbers for " + m.name);
    b.append(h("span", "fv__j", shirt(m)), h("span", "fv__n", AR.big("", m.last)), h("span", "fv__s", el("b", null, k[0][0]), " " + k[0][1]), h("span", "fv__s fv__s2", el("b", null, k[1][0]), " " + k[1][1]), coin(m.price), h("span", "fv__ok", ico("check")));
    hear(b, m.name + ", " + SPOTS[S.g][m.spot][1].toLowerCase() + ", " + coins(m.price) + ". " + k.map(([v, w]) => v + " " + LONG[w]).join(", ") + " a game"); let t = 0;
    const off = () => clearTimeout(t); b.addEventListener("pointerdown", e => { b.held = false; if (e.pointerType === "mouse") return; off(); t = setTimeout(() => { b.held = true; AR.buzz(18); info(m); }, 430); }); ["pointerup", "pointercancel", "pointerleave"].forEach(x => b.addEventListener(x, off)); b.addEventListener("contextmenu", e => { e.preventDefault(); if (!AR.open()){ off(); info(m); } });
    cells.push({m, b, box}); return box;
  }

  /* ---------- the friend's five, face down ---------- */
  function dareView(){
    const box = $("fv-dare"), d = dare();
    if (S.broken){ S.broken = false; AR.fill(box, h("div", "fv__broke pan pan--flat", STK.empty("oops"), h("div", null, el("h2", null, "That link is broken"), el("p", "sub", "Somebody dropped a digit. Here is today's board. Build your own five and send a good one back.")))); return; }
    if (!d || S.mode === "play" || (S.last && S.last.vs === "friend")){ AR.fill(box); return; }
    const go = S.mode === "done" ? AR.btnIco("bolt", "Play " + d.name + " now", "btn is-go btn--loud", () => fight(five(), "friend")) : null, old = !today();
    AR.fill(box, h("section", "fv__dare", h("span", "fv__darew", STK.guy("smug", d.name)), h("div", "fv__daret", h("h2", null, el("span", null, d.name + " built this."), " ", el("span", null, "Beat it.")), el("p", null, S.mode === "done" ? "Your five for today is ready to go. Face to face, right now." : (old ? "From " + dayName(d.day) + "'s board. " : "") + "Build your five first. Then it gets turned over and you two play.")), h("div", "fv__darej", ...[0, 1, 2, 3, 4].map(covered)), go));
  }

  /* ---------- the game ---------- */
  const kick = () => { if (S.mode !== "build" || !full()) return; fight(five(), dare() ? "friend" : "house"); };
  const NAMES = vs => ["You", vs === "friend" ? S.dare.name : houseName(S.g, S.day)];
  function side(b, f, k, box){ return h("div", "fv__team fv__team--" + k, ...R.team(b, f).map((m, i) => { const n = h("span", "fv__p", art(m), h("span", "fv__pn", AR.big("", m.last)), el("b", "fv__pc n", "")); n.style.setProperty("--i", i); return n; })); }
  async function fight(f, vs){
    const them = vs === "friend" ? S.dare.f : houseOf(S.b, f), first = !S.mine && today(), names = NAMES(vs);
    if (vs === "friend" && f === them){ await keep(f, first); S.last = {f, vs, twin:true}; S.mode = "done"; AR.boom({title:"Twins", text:"You and " + S.dare.name + " built the exact same five.", art:R.team(S.b, f).slice(0, 3).map(art)}); show(true); return; }
    const g = R.play(S.b, f, them), run = ++S.run; S.mode = "play"; S.last = {f, vs, them, game:g}; const saving = keep(f, first); store.set("five_draft_" + S.g, null); dareView();
    let skip = false, ring = null; const nap = ms => skip ? Promise.resolve() : new Promise(ok => { const t = setTimeout(ok, ms); ring = () => { clearTimeout(t); ok(); }; });
    const num = [el("b", "n fv__num", "0"), el("b", "n fv__num", "0")], per = el("b", "fv__per", S.g === "nba" ? "Tip off" : "Kickoff"), clk = el("span", "n fv__clk", S.g === "nba" ? "12:00" : "15:00"), call = h("div", "fv__call", el("b", null, "Here we go")), us = side(S.b, f, 0), they = side(S.b, them, 1), qs = [0, 1].map(k => [0, 1, 2, 3].map(() => el("td", "n", ""))), tot = [el("td", "n", "0"), el("td", "n", "0")]; call.setAttribute("aria-hidden", "true");
    const board = h("div", "fv__score", h("div", "fv__who", el("span", null, names[0]), num[0]), h("div", "fv__mid", per, clk), h("div", "fv__who fv__who--2", el("span", null, names[1]), num[1])), live = el("p", "sr"); live.setAttribute("role", "status");
    const table = h("table", "fv__table", h("thead", null, h("tr", null, el("th", null, ""), ...["Q1", "Q2", "Q3", "Q4", "T"].map(x => el("th", null, x)))), h("tbody", null, ...[0, 1].map(k => h("tr", null, h("th", null, names[k]), ...qs[k], tot[k])))), bye = btn("Skip", "fv__skip", () => { skip = true; if (ring) ring(); });
    AR.fill("fv-app", h("section", "fv__game", board, floor([they, call, us, bye], "fv__floor--game"), table, live)); $("fv-app").className = "fv__app is-play"; AR.fill("fv-more"); AR.fill("fv-foot"); document.body.classList.add("fv-on"); $("fv-app").scrollIntoView({behavior:"auto", block:"start"});
    /* the ball goes from the man who has it to the rim (football: over the end zone), and the rim lights up */
    const fl = $("fv-app").querySelector(".fv__floor--game"), shoot = (n, them) => {
      if (CALM() || !fl.animate || !n) return; const r = fl.getBoundingClientRect(), a = n.getBoundingClientRect(), e = fl.querySelector('ellipse[stroke="#FF6A2B"]'), z = e && e.getBoundingClientRect(), x0 = a.left + a.width / 2 - r.left, y0 = a.top + 14 - r.top, x1 = z ? z.left + z.width / 2 - r.left : r.width / 2, y1 = z ? z.top + z.height / 2 - r.top : r.height * .2, up = Math.min(y0, y1) - (them ? 54 : 96);
      const b = h("i", "fv__ball", STK.ball(S.g)); b.setAttribute("aria-hidden", "true"); fl.append(b); const run = b.animate(Array.from({length:11}, (_, i) => { const t = i / 10, q = 1 - t; return {transform:"translate(" + (q * q * x0 + 2 * q * t * (x0 + x1) / 2 + t * t * x1).toFixed(1) + "px," + (q * q * y0 + 2 * q * t * up + t * t * y1).toFixed(1) + "px) rotate(" + t * 420 + "deg) scale(" + (1.15 - t * .5).toFixed(2) + ")"}; }), {duration:350, easing:"linear"});
      run.onfinish = run.oncancel = () => { b.remove(); const o = el("i", "fv__in"); o.style.left = x1 + "px"; o.style.top = y1 + "px"; o.setAttribute("aria-hidden", "true"); fl.append(o); setTimeout(() => o.remove(), 420); };
    };
    const T = [us, they], P = k => [...T[k].children], beat = Math.max(430, Math.min(660, 7000 / g.plays.length)), run2 = [0, 0]; if (CALM()) skip = true; bye.focus({preventScroll:true}); AR.snd("whistle"); await nap(900);
    for (let i = 0; i < g.plays.length && !skip; i++){
      const p = g.plays[i], big = p.up > 0, close = i > g.plays.length - 3 && Math.abs(run2[0] - run2[1]) <= (S.g === "nba" ? 5 : 8); if (close){ board.classList.add("is-close"); clk.textContent = p.clock; $("fv-app").querySelector(".fv__call").classList.add("is-hush"); AR.buzz([10, 160, 10]); AR.snd("tick", {pitch:.6}); await nap(520); AR.snd("tick", {pitch:.6}); await nap(520); if (skip) break; } if (big) AR.snd(p.side ? "tick" : "pop"); per.textContent = S.g === "nba" ? EX.ord(p.q) + " quarter" : EX.ord(p.q) + " quarter"; clk.textContent = p.clock; const c = h("div", "fv__call is-in is-" + (p.side ? "them" : "us"), el("b", null, p.text), big ? el("i", "n", "+" + p.up) : null); c.setAttribute("aria-hidden", "true"); $("fv-app").querySelector(".fv__call").replaceWith(c);
      p.men.forEach((m, j) => { const n = P(p.side)[m]; n.classList.remove("is-hot", "is-help"); void n.offsetWidth; n.classList.add(j ? "is-help" : "is-hot"); }); if (big) shoot(P(p.side)[p.men[0]], p.side);
      [0, 1].forEach(k => { if (p.at[k] !== run2[k]){ num[k].textContent = p.at[k]; num[k].classList.remove("is-up"); void num[k].offsetWidth; if (k === p.side) num[k].classList.add("is-up"); run2[k] = p.at[k]; tot[k].textContent = p.at[k]; } let sum = 0; for (let q = 0; q < p.q; q++){ const last = q === p.q - 1; qs[k][q].textContent = last ? p.at[k] - sum : g.q[k][q]; sum += g.q[k][q]; } }); await nap(beat);
    }
    if (run !== S.run) return; [0, 1].forEach(k => { num[k].textContent = tot[k].textContent = g.score[k]; g.q[k].forEach((v, q) => { qs[k][q].textContent = v; }); }); per.textContent = "Final"; clk.textContent = ""; board.classList.remove("is-close"); AR.snd("horn"); bye.hidden = true; const won = g.win === 0; board.classList.add(won ? "is-won" : "is-lost"); T[g.win].classList.add("is-champ"); T[1 - g.win].classList.add("is-sad"); const c = h("div", "fv__call is-in is-end is-" + (won ? "us" : "them"), el("b", null, won ? "You win" : names[1] + (vs === "friend" ? " wins" : " win"))); $("fv-app").querySelector(".fv__call").replaceWith(c); live.textContent = "Final. " + names[0] + " " + g.score[0] + ", " + names[1] + " " + g.score[1] + ".";
    AR.buzz(won ? [20, 40, 60] : 60); await wait(CALM() ? 500 : 900); const best = R.team(S.b, f), top = [g.star[0], ...g.box[0].map((x, i) => Object.assign({i}, x)).filter(x => x.i !== g.star[0].i).sort((a, z) => z.w - a.w)].slice(0, 3).map(x => art(best[x.i])), gap = Math.abs(g.score[0] - g.score[1]);
    await AR.boom({title:won ? (vs === "friend" ? "You beat " + S.dare.name : "You win") : vs === "friend" ? S.dare.name + " got you" : "You lost", text:g.score.slice().sort((a, z) => z - a).join(" to ") + (gap <= 3 ? ". What a finish." : won ? ". Never in doubt." : ". Ouch."), art:won ? [top[1], top[0], top[2]] : [STK.guy("sad", "you")], confetti:won ? 130 : 0, ms:1900}); if (run !== S.run) return;
    S.prize = await saving; document.body.classList.remove("fv-on"); S.mode = "done"; show(true);
  }
  /* the first five of the day is the one that counts */
  async function keep(f, first){
    if (!first) return null; const g = R.play(S.b, f, houseOf(S.b, f)), grade = R.mark(S.b, f), rec = {f, grade, five:R.team(S.b, f).map(m => m.id), won:g.win === 0, us:g.score[0], them:g.score[1]}; S.mine = Object.assign({day:S.day}, rec); store.set("five_" + S.g, S.mine);
    try { return await AR.arcade("score", {game:"five", league:S.g, day:S.day, points:grade, detail:rec}); } catch (_) { return null; }
  }

  /* ---------- how it went ---------- */
  const PICKY = [[100, "Perfect. Nobody can build a better one."], [95, "A front office is on line one."], [90, "That five wins a ring."], [84, "Really good. Annoyingly good."], [78, "Good five. Not a parade, but good."], [72, "Second round exit. Respectable."], [64, "This five plays on Tuesdays at 10 pm."], [55, "The bench asked for a trade."], [45, "Your coach just called in sick."], [0, "This five gets exiled."]];
  function trash(f, grade){
    const t = R.team(S.b, f), over = COINS - R.cost(f), like = m => { const same = S.b.cells[m.spot].filter(Boolean).slice().sort((a, b) => b.v - a.v); return 5 - same.findIndex(x => x.id === m.id); }, bad = t.map(m => ({m, d:m.price - like(m)})).sort((a, b) => b.d - a.d)[0], line = PICKY.find(x => grade >= x[0])[1];
    if (grade < 97 && over > 1) return line + " And you left " + coins(over) + " in the purse."; if (grade < 97 && bad.d >= 2) return line + " " + coins(bad.m.price) + " for " + bad.m.last + "? In this economy?"; return line;
  }
  const dial = grade => { const s = document.createElementNS(NS, "svg"), R1 = 88, L = 2 * Math.PI * R1 * .75; s.setAttribute("viewBox", "0 0 200 200"); s.setAttribute("aria-hidden", "true"); s.innerHTML = '<g fill="none" stroke-linecap="round" transform="rotate(135 100 100)"><circle cx="100" cy="100" r="88" stroke="rgba(5,10,46,.7)" stroke-width="16" stroke-dasharray="' + L + ' 999"/><circle class="fv__arc" cx="100" cy="100" r="88" stroke="' + (grade === 100 ? "#FFD25E" : "#EAF0FF") + '" stroke-width="16" stroke-dasharray="' + L + ' 999" stroke-dashoffset="' + L * (1 - grade / 100) + '" style="--l:' + L + '"/></g>'; return s; };
  function sideBox(f, k, name, g, win){ return h("div", "fv__lineup" + (win ? " is-win" : ""), h("div", "fv__lh", el("h3", null, name), win ? AR.tag([ico("cup"), "Winner"], "ice") : null, el("b", "n", String(g.score[k]))), h("ul", "fv__men", ...R.team(S.b, f).map((m, i) => { const x = g.box[k][i], b = btn("", "fv__man", () => info(m)); b.append(art(m), h("span", null, h("b", null, m.last), el("small", null, [x.line, x.more].filter(Boolean).join(", "))), coin(m.price)); hear(b, m.name + ", " + coins(m.price) + ": " + [x.line, x.more].filter(Boolean).join(", ")); return h("li", null, b); }))); }
  function doneView(moved){
    const L = S.last, f = L.f, b = S.b, grade = R.mark(b, f), vs = L.vs, g = L.game, d = S.dare, official = S.mine && S.mine.f === f && today(), t = R.team(b, f), fun = !official && today(), names = NAMES(vs), won = g && g.win === 0, hg = R.play(b, f, houseOf(b, f));
    const n = el("b", "n", String(grade)); if (moved) AR.roll(n, 0, grade);
    const head = h("section", "fv__grade pan", h("div", "fv__dial", dial(grade), h("span", "fv__dn", n, el("small", null, "out of 100"))), h("div", "fv__gt", h("div", "tags", el("b", "fv__letter" + (grade === 100 ? " is-gold" : ""), R.letter(grade)), AR.tag(official ? "This one counts" : today() ? "Just for fun" : dayName(S.day) + "'s board")), AR.loud(el("h2"), trash(f, grade)), h("p", "sub", grade === 100 ? "There are " + AR.num(b.list.length) + " fives you could build. You found the best one." : R.beats(b, f) ? "Better than " + R.beats(b, f) + " of every 100 fives that cost 15." : "Almost any other five beats it.")));
    const res = L.twin ? h("section", "fv__res pan", h("h2", null, "Same exact five"), el("p", "sub", "You and " + d.name + " think alike. Nobody wins, nobody talks.")) : h("section", "fv__res pan" + (won ? " is-won" : ""), h("div", "fv__final", h("span", null, el("small", null, names[0]), el("b", "n", String(g.score[0]))), h("span", "fv__fw", el("b", null, won ? "You win" : "You lose"), el("small", null, "Final")), h("span", null, el("small", null, names[1]), el("b", "n", String(g.score[1])))), h("p", "sub", g.luck ? (won ? "They had the better five. You had the bounces." : "You had the better five. The ball did not care.") : won ? "Your top guy: " + t[g.star[0].i].last + ", " + g.star[0].line + "." : "Blame " + R.team(b, houseOf(b, f))[g.star[1].i].last + ", " + g.star[1].line + "."));
    const gap = g ? Math.abs(g.score[0] - g.score[1]) : 0, duel = vs === "friend" && !L.twin, unit = S.g === "nba" ? "pts" : "yds";
    const lane = (ff, k) => h("div", "fv__lane" + (g.win === k ? " is-win" : ""), h("div", "fv__laneh", h("b", "fv__lanen", names[k]), g.win === k ? AR.tag([ico("cup"), "Winner"], "ice") : null, el("b", "n", String(g.score[k]))), h("div", "fv__lanej", ...R.team(b, ff).map((m, i) => { const x = btn("", "fv__lm", () => info(m)), y = g.box[k][i]; x.append(art(m), h("span", "fv__pn", AR.big("", m.last)), h("span", "fv__lp", el("b", null, String(y.n)), " " + unit)); hear(x, m.name + ", " + coins(m.price) + ": " + [y.line, y.more].filter(Boolean).join(", ")); return x; })));
    /* man for man: who won which spot, and the one spot that decided it. Points in the nba, what fantasy leagues count in the nfl. The same man on both sides can have two different nights */
    const they = duel ? R.team(b, d.f) : [], dif = duel ? g.box[0].map((x, i) => S.g === "nba" ? x.n - g.box[1][i].n : Math.round(x.w - g.box[1][i].w)) : [], at = dif.indexOf(won ? Math.max(...dif) : Math.min(...dif)), us = dif.filter(x => x > 0).length, them = dif.filter(x => x < 0).length;
    const reason = () => { const W = won ? g.box[0][at] : g.box[1][at], X = won ? g.box[1][at] : g.box[0][at], A = won ? t[at] : they[at], B = won ? they[at] : t[at], did = W.line + (S.g === "nfl" && W.more ? " and " + W.more : ""), had = X.n || "nothing", luck = g.luck ? (won ? " " + d.name : " You") + " had the better five on paper. Paper lost." : "";
      return (A.id === B.id ? "You both had " + A.last + ". " + (won ? "Yours" : d.name + "'s") + ": " + did + ". " + (won ? d.name + "'s" : "Yours") + ": " + had + "." : (won ? "You" : d.name) + " won it at " + SPOTS[S.g][at][1].toLowerCase() + ". " + A.last + ": " + did + ". " + B.last + ": " + had + ".") + luck; };
    const mm = () => { const n = h("div", "fv__mm", ...dif.map((x, i) => h("span", (x > 0 ? "is-us" : x < 0 ? "is-them" : "") + (i === at && x ? " is-key" : ""), x ? ico(x > 0 ? "up" : "down") : null, el("b", null, x ? "+" + Math.abs(x) : "Even")))); n.setAttribute("role", "img"); n.setAttribute("aria-label", "Man for man: you won " + us + ", " + d.name + " won " + them); return n; };
    const stage = duel ? h("section", "fv__stage fv__duel", h("div", "fv__duelh", h("h2", null, (won ? "You beat " + d.name : d.name + " got you") + " by " + gap), el("p", "sub", reason())), lane(f, 0), mm(), lane(d.f, 1)) : h("section", "fv__stage", floor(t.map((m, c) => { const x = btn("", "fv__spot is-on fv__spot--" + c, () => info(m)); x.append(art(m), tag(m)); hear(x, m.name + ", " + coins(m.price)); return x; }), "fv__floor--big")); stage.setAttribute("aria-label", duel ? "Your five against " + d.name + "'s five" : "Your five");
    const sent = sendBox(f, grade, vs, g), best = bestBox(f), kids = [];
    const again = () => { S.f = [0, 0, 0, 0, 0]; S.mode = "build"; S.last = null; show(true); };
    const acts = h("div", "acts fv__acts", act("swap", "Try another five", again), vs === "friend" && !L.twin ? act("bolt", "Play the house", () => fight(f, "house")) : act("tv", "Watch it again", () => fight(f, vs)), act("info", "How it works", how));
    const lines = !g ? null : h("section", "fv__box", h("div", "hd", el("h2", null, "Who did what")), h("div", "fv__two", sideBox(f, 0, names[0], g, won), sideBox(vs === "friend" ? d.f : houseOf(b, f), 1, names[1], g, !won)));
    const wide = matchMedia("(min-width:1000px)").matches, col1 = h("div", "fv__col", wide || duel ? null : head, stage, sent), col2 = h("div", "fv__col", wide || duel ? head : null, duel ? null : res, S.prize ? AR.prize(S.prize) : null, acts, best);
    if (vs === "friend" && !L.twin && official) col2.append(h("p", "fv__also", "Against the house your five " + (hg.win === 0 ? "wins" : "loses") + " " + hg.score.slice().sort((a, z) => z - a).join(" to ") + "."));
    AR.fill("fv-app", col1, col2, lines); $("fv-app").className = "fv__app is-done";
    const clk = el("b", "n"), up = h("div", "fv__tom pan", h("span", null, el("small", null, today() ? "Next board in" : "Today's board is up"), today() ? AR.count(clk, AR.nextDay(), () => { S.day = AR.day(); S.dare = null; load(); }) : null), today() ? null : btn("Play today's board", "btn is-go", () => { S.day = AR.day(); S.dare = null; history.replaceState(null, "", "/five?league=" + S.g); load(); }), h("span", "fv__tomt", today() ? "25 new guys. Same 15 coins." : ""));
    const beside = wide && duel; if (beside) col2.append(up); AR.fill("fv-more", beside ? null : up, AR.next("five"));      /* a laptop has room for the clock next to a fight */ const go = btnSend(vs === "friend" ? "Send it back" : "Make a friend beat it"); AR.fill("fv-foot", h("div", "fv__barin", AR.fun.bar({k:"five", lg:S.g, n:grade, said:grade + " points", names:vs === "friend" ? [d.name] : []}, go), send.pic2, go, AR.btnIco("swap", "Again", "fv__again", again)));      /* one more round is always one tap away */
  }
  const act = (k, t, fn) => { const b = btn("", "act", fn); b.append(ico(k), t); return b; };
  function bestBox(f){
    const b = S.b, t = R.team(b, b.top.f), mine = new Set(R.team(b, f).map(m => m.id)), had = t.filter(m => mine.has(m.id)).length, steal = t.filter(m => m.odd > 0).sort((a, z) => z.odd - a.odd || a.price - z.price)[0], box = h("section", "fv__best pan pan--flat");
    const fill = () => { box.replaceChildren(h("div", "fv__lh", el("h3", null, "The best five today"), S.best ? coin(b.top.cost) : null), h("div", "fv__bests", ...t.map(m => S.best ? h("button", "fv__bm" + (mine.has(m.id) ? " is-mine" : ""), art(m), h("span", "fv__pn", AR.big("", m.last)), coin(m.price)) : covered()))); box.querySelectorAll("button").forEach((x, i) => { x.type = "button"; x.addEventListener("click", () => info(t[i])); hear(x, t[i].name + ", " + coins(t[i].price) + (mine.has(t[i].id) ? ". You had him" : "")); });
      box.append(S.best ? h("p", "sub", had === 5 ? "All five of them. That is you." : had ? "You had " + had + " of the five." : "You had none of them. Bold.", steal ? " Steal of the day: " + steal.last + " for " + coins(steal.price) + "." : "") : btn("Show the best five", "btn btn--ghost btn--wide", () => { S.best = true; fill(); AR.buzz(12); })); };
    fill(); return box;
  }

  /* ---------- send it ---------- */
  const url = (f, got) => { const u = new URL(location.origin + "/five"), n = store.get("ko_name"); u.searchParams.set("f", f); if (got) u.searchParams.set("beat", got); if (n) u.searchParams.set("from", AR.first(n).slice(0, 16)); u.searchParams.set("league", S.g); u.searchParams.set("day", S.day); return u.href; };
  function sendBox(f, grade, vs, g){
    const d = S.dare, won = g && g.win === 0, lg = S.g.toUpperCase(), text = () => vs === "friend" && g ? (won ? "I beat " + d.name + "'s five " + g.score[0] + " to " + g.score[1] + " in 15 coin five. Think you can beat mine?" : d.name + " got me " + g.score[1] + " to " + g.score[0] + " in 15 coin five. Your turn. Beat my five.") : "My " + lg + " 15 coin five got " + (/^[AF]/.test(R.letter(grade)) ? "an " : "a ") + R.letter(grade) + ". You see who is in it when yours is built. Beat it.";
    const img = el("img", "fv__pic"), box = h("section", "fv__send pan"), save = AR.h("a", "fv__save", ico("out"), "Save the picture"), img2 = el("img", "fv__pic"), star = () => art(R.team(S.b, f).slice().sort((a, z) => z.price - a.price)[0]); img.alt = "Your five on the floor, with the grade"; img2.alt = ""; img.width = img.height = 1080; save.download = "my-15-coin-five.png"; save.hidden = true;
    send = {text, url:() => url(f, grade), file:null, pic2:h("span", "fv__picw", star(), img2)}; const now = send, draw = () => (vs === "friend" && g ? duelPoster(f, d, g) : poster(f, grade)).then(x => { now.file = x; const u = URL.createObjectURL(x); [img, img2].forEach(k => { k.src = u; k.classList.add("is-in"); }); save.href = u; save.hidden = false; }).catch(() => {}); now.draw = draw;
    box.append(h("div", "fv__sendin", h("span", "fv__picw", star(), img), h("div", null, el("h2", null, vs === "friend" ? "Your move" : "Your five can fight"), el("p", "sub", vs === "friend" ? "Send the score with your five on it. Then it is " + d.name + "'s turn again, or somebody else's." : "Send it to anybody. They get 15 coins to build a better one. Then the two of you play, right there."))), ...[today() ? AR.dare({k:"five", lg:S.g, n:grade, top:100}) : null].filter(Boolean), btnSend(vs === "friend" ? "Send it back" : "Make a friend beat it"), save); draw(); return box;
  }
  let send = null;      /* what goes out: the words, the link and the picture, drawn ahead so the phone's own sheet opens on the tap */
  const out = async () => { const u = send.url(), t = send.text(), file = send.file, then = how => AR.fun.sent({k:"five", lg:S.g, text:t, url:u, how, names:S.dare && S.dare.name ? [S.dare.name] : []}); try { if (file && navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], text:t + "\n" + u}); then("shared"); return; } } catch (e) { if (e && e.name === "AbortError") return; } EX.share({text:t, url:u}).then(then); };
  const btnSend = label => AR.btnIco("send", label, "btn is-go btn--loud btn--wide", () => { if (store.get("ko_name")) return out(); askName(); });
  function askName(){      /* the link says who built it, so ask once */
    const f = el("form"), n = AR.field("Your first name", {type:"text", maxlength:"16", autocomplete:"given-name", placeholder:"Maya", id:"fv-name"}), go = btn("Send it", "btn is-go btn--wide btn--loud"), no = btn("Send it without a name", "linkbtn", () => { AR.shut(); out(); }); go.type = "submit"; f.noValidate = true;
    f.addEventListener("submit", e => { e.preventDefault(); const v = n.i.value.trim(); if (v){ store.set("ko_name", v); if (send.draw) send.draw(); } AR.shut(); out(); }); f.append(el("p", "sub", "They will see: “" + "Your name" + " built this. Beat it.”"), n.f, go, no); const say = f.querySelector(".sub"); n.i.addEventListener("input", () => { say.textContent = "They will see: “" + (n.i.value.trim() || "Your name") + " built this. Beat it.”"; }); AR.sheet("Who built this?", f); n.i.focus();
  }
  /* an svg of ours as a picture that stands alone, with every part it points at packed inside */
  async function toImage(svg, w, hh){
    const need = new Map(), find = n => { for (const a of n.attributes) for (const m of a.value.matchAll(/(?:^|url\(["']?)#([\w-]+)/g)) if (!need.has(m[1])){ const t = document.getElementById(m[1]); if (t){ need.set(m[1], t); find(t); } } for (const c of n.children) find(c); };
    find(svg); const c = svg.cloneNode(true), defs = document.createElementNS(NS, "defs"); need.forEach(t => defs.append(t.cloneNode(true))); c.prepend(defs); c.setAttribute("width", w); c.setAttribute("height", hh); const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c)); await img.decode(); return img;
  }
  /* the picture people post: the five on the floor with names and prices, and the grade */
  async function sheet(top){      /* what both pictures share: the place at night, the strip at the bottom */
    const W = 1080, c = el("canvas"); c.width = c.height = W; const x = c.getContext("2d"); await Promise.all(["italic 900 100px Saira", "800 100px 'Saira Condensed'", "600 40px Sora"].map(k => document.fonts.load(k)));
    const sc = scene(); for (let i = 0; i < 40 && !sc.childNodes.length; i++) await wait(50); const bg = await toImage(sc, 1920, 1080); x.drawImage(bg, -420, top, 1920, 1080); x.fillStyle = "#050A2E"; x.fillRect(0, 0, W, Math.max(0, top + 1));
    const veil = (y0, y1, a, z) => { const v = x.createLinearGradient(0, y0, 0, y1); v.addColorStop(0, "rgba(5,10,46," + a + ")"); v.addColorStop(1, "rgba(5,10,46," + z + ")"); x.fillStyle = v; x.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); }; veil(0, 420, .92, 0); veil(700, 960, 0, .8); x.fillStyle = "rgba(5,10,46,.8)"; x.fillRect(0, 960, W, 120);
    const shade = on => { x.shadowColor = on ? "rgba(3,6,34,.7)" : "transparent"; x.shadowBlur = on ? 30 : 0; x.shadowOffsetY = on ? 14 : 0; }, big = (s, px, X, Y) => { x.font = "italic 900 " + px + "px Saira"; x.fillText(s, X, Y); }, fit = (s, face, px, w) => { do { x.font = face.replace("$", px + "px"); px -= 2; } while (x.measureText(s).width > w && px > 20); return x.measureText(s).width; };
    const done = () => { x.textAlign = "left"; x.fillStyle = "#fff"; x.font = "600 36px Sora"; x.fillText("Beat it at joinexile.com/five", 56, 1034); x.textAlign = "right"; big("EXILE.", 66, W - 54, 1042); return new Promise((ok, no) => c.toBlob(b => b ? ok(new File([b], "my-15-coin-five.png", {type:"image/png"})) : no(new Error("no picture")), "image/png")); };
    const round = (X, Y, w, hh, q) => { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, hh, q); else x.rect(X, Y, w, hh); };
    return {W, x, shade, big, fit, round, done};
  }
  const mine = () => { const n = store.get("ko_name"); return n ? AR.first(n).slice(0, 14) : ""; };
  /* two fives face to face, and who won */
  async function duelPoster(f, d, g){
    const {W, x, shade, big, fit, round, done} = await sheet(40), won = g.win === 0, me = mine() || "Me", rows = [[f, me, g.score[0], 196, won], [d.f, d.name, g.score[1], 628, !won]]; x.textAlign = "left"; x.fillStyle = "#C9D5FF"; x.font = "600 34px Sora"; x.fillText(S.g.toUpperCase() + ", " + nice(S.day), 56, 84); x.fillStyle = "#fff"; shade(true); big("15 COIN FIVE", 84, 52, 160); shade(false);
    for (const [ff, name, score, Y, w] of rows){
      const t = R.team(S.b, ff), pics = await Promise.all(t.map(m => toImage(shirt(m, true), 380, 338)));
      x.save(); round(36, Y, W - 72, 318, 44); x.fillStyle = w ? "rgba(58,85,242,.72)" : "rgba(6,12,52,.72)"; x.fill(); x.lineWidth = w ? 6 : 3; x.strokeStyle = w ? "#fff" : "rgba(178,196,255,.4)"; x.stroke(); x.restore();
      x.textAlign = "left"; x.fillStyle = "#fff"; const nw = fit(name.toUpperCase(), "italic 900 $ Saira", 78, 560); x.fillText(name.toUpperCase(), 68, Y + 84); if (w){ x.fillStyle = "#fff"; round(68 + nw + 26, Y + 34, 178, 54, 27); x.fill(); x.fillStyle = "#1A2BB0"; x.font = "italic 900 36px Saira"; x.textAlign = "center"; x.fillText("WINNER", 68 + nw + 113, Y + 74); }
      x.textAlign = "right"; x.fillStyle = w ? "#fff" : "#A9BAFF"; x.font = "800 120px 'Saira Condensed'"; x.fillText(String(score), W - 70, Y + 104);
      t.forEach((m, i) => { const X = 64 + i * 192; if (!w) x.globalAlpha = .78; shade(true); x.drawImage(pics[i], X + 4, Y + 112, 176, 157); shade(false); x.globalAlpha = 1; x.textAlign = "center"; x.fillStyle = "#fff"; fit(m.last.toUpperCase(), "800 $ 'Saira Condensed'", 34, 178); x.fillText(m.last.toUpperCase(), X + 92, Y + 300); });
    }
    x.save(); x.translate(W / 2, 571); x.rotate(-.06); shade(true); x.fillStyle = "#0A1440"; round(-74, -48, 148, 96, 30); x.fill(); shade(false); x.lineWidth = 5; x.strokeStyle = "#EAF0FF"; x.stroke(); x.fillStyle = "#fff"; x.textAlign = "center"; big("VS", 70, -3, 25); x.restore(); return done();
  }
  async function poster(f, grade){
    const {W, x, shade, big, done} = await sheet(60), t = R.team(S.b, f);
    x.textAlign = "left"; x.fillStyle = "#C9D5FF"; x.font = "600 36px Sora"; x.fillText((mine() ? mine() + "'s" : "My") + " " + S.g.toUpperCase() + " five, " + nice(S.day), 56, 92); x.fillStyle = "#fff"; shade(true); big("15 COIN FIVE", 132, 50, 206); shade(false);
    x.save(); x.translate(912, 150); x.rotate(.09); shade(true); const pg = x.createLinearGradient(0, -110, 0, 110); (grade === 100 ? ["#FFE99A", "#F5A81C"] : ["#FFFFFF", "#CBD8FF"]).forEach((k, i) => pg.addColorStop(i, k)); x.fillStyle = pg; x.beginPath(); if (x.roundRect) x.roundRect(-106, -106, 212, 212, 46); else x.rect(-106, -106, 212, 212); x.fill(); shade(false); x.fillStyle = "#16258F"; x.textAlign = "center"; x.font = "800 " + (grade === 100 ? 118 : 132) + "px 'Saira Condensed'"; x.fillText(String(grade), 0, 14); x.beginPath(); if (x.roundRect) x.roundRect(-62, 28, 124, 62, 20); else x.rect(-62, 28, 124, 62); x.fill(); x.fillStyle = "#fff"; x.font = "italic 900 58px Saira"; x.fillText(R.letter(grade), -3, 80); x.restore();
    const AT = [[316, 622, 316], [764, 622, 316], [178, 334, 274], [902, 334, 274], [540, 262, 258]], pics = await Promise.all(t.map((m, i) => toImage(ART.jersey(DARK, "?", S.g), AT[i][2] * 2, Math.round(AT[i][2] * 2 * .89))));      /* covered: whoever gets this sees the names when their own five is built */
    for (const i of [4, 2, 3, 0, 1]){
      const [X, Y, w] = AT[i], hh = w * .89, m = t[i]; x.save(); x.fillStyle = "rgba(3,6,34,.42)"; x.beginPath(); x.ellipse(X, Y + hh + 4, w * .4, 16, 0, 0, 7); x.fill(); x.restore(); shade(true); x.drawImage(pics[i], X - w / 2, Y, w, hh); shade(false); x.fillStyle = "#AFC0FF"; x.textAlign = "center"; big("?", Math.round(w * .5), X - 4, Y + hh * .68);
      let px = 50; const s = "WHO?"; do { x.font = "800 " + px + "px 'Saira Condensed'"; px -= 2; } while (x.measureText(s).width > 236 && px > 24); const tw = x.measureText(s).width, pw = tw + 96, L = X - pw / 2, T = Y + hh - 14; x.fillStyle = "#0A1440"; x.beginPath(); if (x.roundRect) x.roundRect(L, T, pw, 62, 31); else x.rect(L, T, pw, 62); x.fill(); x.strokeStyle = "rgba(200,212,255,.45)"; x.lineWidth = 3; x.stroke(); x.fillStyle = "#fff"; x.textAlign = "left"; x.textBaseline = "middle"; x.fillText(s, L + 24, T + 33);
      const cx = L + pw - 33, gg = x.createRadialGradient(cx - 8, T + 22, 4, cx, T + 31, 28); [[0, "#FFF3BF"], [.5, "#FFD25E"], [1, "#F09A12"]].forEach(k => gg.addColorStop(...k)); x.fillStyle = gg; x.beginPath(); x.arc(cx, T + 31, 25, 0, 7); x.fill(); x.fillStyle = "#4A2C00"; x.textAlign = "center"; x.font = "800 38px 'Saira Condensed'"; x.fillText(String(m.price), cx, T + 33); x.textBaseline = "alphabetic";
    }
    return done();
  }

  /* ---------- putting it together ---------- */
  const foe = EX.q.get("f") ? null : AR.dare(), FG = S.g, sub_ = document.querySelector(".fv__hero .sub"), pill = foe && sub_ ? h("p", "tag2 tag2--gold is-dare", ico("bolt"), h("span", null, foe.name + " got ", el("b", null, String(foe.score)), ". Beat it.")) : null;      /* from a card in the group chat (?beat=78&from=Maya): who has to be beaten, as long as today's five is not built */
  function show(top){
    $("fv-deal").hidden = S.mode !== "build"; $("main").classList.toggle("fv--done", S.mode === "done"); if (pill){ const on = S.mode === "build" && S.g === FG && today(); (on ? sub_ : pill).replaceWith(on ? pill : sub_); }
    if (S.mode === "build"){ const w = store.get("five_draft_" + S.g); if (!S.mine && w && w.day === S.day && /^[0-5]{5}$/.test(w.f) && R.cost(w.f) <= COINS && !full()) S.f = [...w.f].map(Number); buildView(); } else if (S.mode === "done") doneView(top); dareView(); if (top) window.scrollTo({top:0, behavior:"auto"});
  }
  const hero = $("fv-art"); if (hero) hero.replaceChildren(purse("15"));
  const hand = AR.btnIco("dice", "Deal me five", "btn btn--small is-go fv__deal", () => deal()); hand.id = "fv-deal"; hand.hidden = true; $("fv-how").before(hand); $("fv-how").replaceChildren(ico("info"), el("span", null, "How it works")); $("fv-how").setAttribute("aria-label", "How it works");
  $("fv-how").addEventListener("click", how); AR.fill("fv-seg", AR.leagues(S.g, k => { S.g = k; S.day = S.dare && S.dare.g === k ? S.dare.day : AR.day(); document.body.classList.remove("fv-on"); skeleton(); load(); }));
  const skeleton = () => { const n = $("fv-app"); $("main").classList.remove("fv--done"); n.className = "fv__app is-build"; n.replaceChildren(h("div", "fv__stage skel"), h("div", "fv__shop", ...[0, 1, 2, 3, 4].map(() => h("div", "fv__row skel")))); AR.fill("fv-more"); AR.fill("fv-foot"); AR.fill("fv-dare"); };
  load();
})();
