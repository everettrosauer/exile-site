/* A made up matchup for the demo page. Every name, pick and number here is invented and the page says so.
   Rule book 3: three equal picks a side, nobody counts double, every pick scores 0 to 100 (a hit is 100 minus 50 x chance, a miss is
   0 up to 100 x (1 minus chance) by how close it came, and `miss` on an open pick is the average miss). Stored points are the page's points. */
window.EXILE_DEMO = function(){
  "use strict";
  const now = Date.now(), H = 3600e3, iso = ms => new Date(ms).toISOString();
  const leg = (label, more) => Object.assign({label, game:"", market:"moneyline", pick:label, line:null, player:"", stat:"", ou:"", period:"", starts:iso(now - 2 * H), out:null, live:null, wait:"", auto:true}, more);
  const play = (id, slot, spot, more) => Object.assign({id, slot, spot, kind:"bet", label:"", platform:"DraftKings", side:"", status:"locked", state:"live", counts:true,
    points:null, chance:0.5, hit:75, miss:25, starts_at:iso(now - 2 * H), locks_at:iso(now - 2 * H), ends_at:null, received_at:iso(now - 30 * H), legs:[], tags:[],
    proof:{read:"high", price:"match", result:null}, can_rule:false}, more);
  const live = (v, text, clock, nowR, sure, more) => Object.assign({state: clock === "Final" ? "post" : "in", text, clock, v, now:nowR, sure}, more);
  const G1 = "Dallas Cowboys at Seattle Seahawks", G2 = "Kansas City Chiefs at Los Angeles Rams";
  const g1 = (label, more) => leg("DAL Cowboys vs SEA Seahawks: " + label, Object.assign({game:G1}, more)), g2 = (label, more) => leg("KC Chiefs vs LA Rams: " + label, Object.assign({game:G2}, more));
  const BM = "Buffalo Bills at Miami Dolphins";
  const a = {
    user:{id:"demo-a", name:"Maya", handle:"maya", avatar:null}, record:{w:2, l:1, t:0, rank:2}, points:114.52, open:0, picks:3, locked_in:false, closed:true, callout:"Your parlay is a donation",
    slots:[
      play(1, 1, "Pick", {label:"Celtics to win", chance:0.68, hit:66, miss:16, status:"won", state:"final", points:66, proof:{read:"high", price:"match", result:"feed"}, legs:[leg("NY Knicks vs BOS Celtics: BOS Celtics to win", {game:"New York Knicks at Boston Celtics", pick:"BOS Celtics", out:"won", live:live(null, "NY 104, BOS 112", "Final", "won", true)})]}),
      /* a spread that lost by half a point: a miss, and the nearest miss there is, so it scores almost the full 50 */
      play(2, 2, "Pick", {label:"Bills minus 6.5", platform:"FanDuel", chance:0.5, hit:75, miss:25, status:"lost", state:"final", points:48.52, proof:{read:"high", price:"match", result:"feed"}, legs:[leg("BUF Bills vs MIA Dolphins: BUF Bills -6.5", {game:BM, market:"spread", pick:"BUF Bills", line:-6.5, now:6, need:7, dir:"over", unit:"point lead", on:"away", out:"lost", live:live(null, "BUF 27, MIA 21", "Final", "lost", true, {hs:21, as:27})})]}),
      /* a four leg parlay on one game, mid game: one leg hit, three still live. Its stored label is cut mid word, as real ones can be */
      play(3, 3, "Pick", {kind:"parlay", label:"4 leg parlay: Seahawks, receiver yards, receiver TD, 6 cat", chance:0.16, chance_now:0.31, chance_lock:0.16, chance_basis:"live", hit:92, miss:42, proof:{read:"high", price:"none", result:null}, legs:[
        g1("SEA Seahawks to win", {pick:"SEA Seahawks", now:3, need:1, dir:"over", unit:"point lead", on:"home", live:live(null, "DAL 17, SEA 20", "9:40 - 3rd", "won", false, {hs:20, as:17, period:3})}),
        g1("Dallas receiver 1+ touchdowns", {market:"player_prop", pick:"Dallas receiver 1+ touchdowns", player:"Dallas receiver", stat:"touchdowns", ou:"over", line:0.5, now:1, need:1, dir:"over", unit:"touchdowns", live:live(1, "DAL 17, SEA 20", "9:40 - 3rd", "won", true, {hs:20, as:17, period:3})}),
        g1("Dallas receiver 80+ receiving yards", {market:"player_prop", pick:"Dallas receiver 80+ receiving yards", player:"Dallas receiver", stat:"receiving_yards", ou:"over", line:79.5, now:62, need:80, dir:"over", unit:"receiving yards", live:live(62, "DAL 17, SEA 20", "9:40 - 3rd", "lost", false, {hs:20, as:17, period:3})}),
        g1("Seattle receiver 6+ cat", {market:"player_prop", pick:"Seattle receiver 6+ catches", player:"Seattle receiver", stat:"receptions", ou:"over", line:5.5, now:4, need:6, dir:"over", unit:"catches", live:live(4, "DAL 17, SEA 20", "9:40 - 3rd", "lost", false, {hs:20, as:17, period:3})})]}),
    ],
  };
  const b = {
    user:{id:"demo-b", name:"Jake", handle:"jake", avatar:null}, record:{w:3, l:0, t:0, rank:1}, points:139, open:0, picks:3, locked_in:false, closed:true, callout:"",
    slots:[
      play(11, 1, "Pick", {label:"Bills to win", chance:0.72, hit:64, miss:14, status:"won", state:"final", points:64, proof:{read:"high", price:"match", result:"feed"}, legs:[leg("BUF Bills vs MIA Dolphins: BUF Bills to win", {game:BM, pick:"BUF Bills", out:"won", live:live(null, "BUF 27, MIA 21", "Final", "won", true)})]}),
      play(12, 2, "Pick", {label:"Lakers plus 4.5", chance:0.5, hit:75, miss:25, status:"won", state:"final", points:75, proof:{read:"high", price:"match", result:"feed"}, legs:[leg("LA Lakers vs PHX Suns: LA Lakers +4.5", {game:"Los Angeles Lakers at Phoenix Suns", market:"spread", pick:"LA Lakers", line:4.5, out:"won", live:live(null, "LAL 108, PHX 110", "Final", "won", true, {hs:110, as:108})})]}),
      play(13, 3, "Pick", {label:"Over 47.5, Chiefs at Rams", chance:0.52, chance_now:0.44, chance_lock:0.52, chance_basis:"live", hit:74, miss:24, legs:[g2("Over 47.5", {market:"total", pick:"Over", line:47.5, now:30, need:47.5, dir:"over", unit:"total", live:live(30, "KC 17, LAR 13", "4:12 - 3rd", "lost", false, {hs:13, as:17, period:3})})]}),
    ],
  };
  /* The made up league around this matchup: four players, three finished weeks. It feeds the streaks and the badges. */
  const wkId = d => new Date(now - d * 864e5).toISOString().slice(0, 10);
  const fin = (id, x, xp, y, yp) => ({id, a:x, b:y, a_points:xp, b_points:yp, status:"final", winner: xp > yp ? x : yp > xp ? y : null, waiting:0});
  const A = "demo-a", B = "demo-b", C = "demo-c", D = "demo-d";
  const view = {
    league:{id:"demo", name:"Sunday Sweats", format:"bets", season_weeks:4, status:"live"}, me:{id:A, role:"player"},
    members:[{id:A, name:"Maya", handle:"maya", avatar:null, role:"player"}, {id:B, name:"Jake", handle:"jake", avatar:null, role:"commissioner"}, {id:C, name:"Priya", handle:"priya", avatar:null, role:"player"}, {id:D, name:"Theo", handle:"theo", avatar:null, role:"player"}],
    table:[{id:B, name:"Jake", w:3, l:0, t:0, pf:598, played:3, rank:1}, {id:A, name:"Maya", w:2, l:1, t:0, pf:521, played:3, rank:2}, {id:C, name:"Priya", w:1, l:2, t:0, pf:455, played:3, rank:3}, {id:D, name:"Theo", w:0, l:3, t:0, pf:362, played:3, rank:4}],
    weeks:[
      {week:wkId(24), round:1, state:"past", games:[fin(-1, A, 164, B, 201), fin(-2, C, 172, D, 118)]},
      {week:wkId(17), round:2, state:"past", games:[fin(-3, A, 187, C, 141), fin(-4, B, 185, D, 109)]},
      {week:wkId(10), round:3, state:"past", games:[fin(-5, A, 170, D, 135), fin(-6, B, 212, C, 142)]},
      {week:wkId(3), round:4, state:"live", games:[{id:0, a:A, b:B, a_points:114.52, b_points:139, status:"live", winner:null, waiting:0}, {id:-7, a:C, b:D, a_points:91, b_points:126, status:"live", winner:null, waiting:0}]},
    ],
  };
  return {
    view,
    id:0, league:{id:"demo", name:"Sunday Sweats", format:"bets", status:"live"}, week:{id:new Date(now - 3 * 864e5).toISOString().slice(0, 10), start:iso(now - 3 * 864e5), end:iso(now + 4 * 864e5), last_close:iso(now + 20 * H), state:"live"},
    round:4, of:4, status:"live", winner:null, waiting:0, me:"a", boss:false, lineup:["Pick", "Pick", "Pick"], a, b,
    hidden:false, locked_in:false, can_lock_in:false,
    /* sentences and the win block are written the way the server writes them: already in page points */
    gap:-24.48, leader:"b", outlook:{a:"Behind by 24.5. 4 leg parlay: Seahawks, receiver yards, receiver TD, 6 cat hitting (+92.0) flips it.", b:"Ahead by 24.5."},
    keys:[{side:"a", id:3, label:"4 leg parlay: Seahawks, receiver yards, receiver TD, 6 cat", kind:"hit", pts:92}],
    win:{show:true, why:"", as_of:iso(now), basis:"locked picks only", method:"exact", final:false, clinched:null,
      a:{chance:0.34, proj:{lo:156.5, mid:172, hi:206.5}, proj_text:"Projected 157 to 207"}, b:{chance:0.66, proj:{lo:163, mid:185, hi:213}, proj_text:"Jake: projected 163 to 213"}, tie:0, flags:[],
      /* what one open pick would do to the win chance, in the words the server writes */
      swings:[{side:"a", id:3, leg:3, label:"Seattle receiver 6+ catches", if_hit:0.47, if_miss:0.21, delta:0.13, text:"If the Seattle receiver gets to 6 catches, your win chance goes to 47%."},
        {side:"b", id:13, leg:null, label:"Over 47.5, Chiefs at Rams", if_hit:0.83, if_miss:0.53, delta:0.17, text:"If the total gets to 48, Jake's win chance goes to 83%."}],
      lines:{win:"Win chance 34%", other:"Jake 66%", tie:null, notes:["From locked picks only."]}},
    story:[
      {at:iso(now - 0.6 * H), side:"a", kind:"leg", text:"DAL Cowboys vs SEA Seahawks: Dallas receiver 1+ touchdowns: Hit. Part of 4 leg parlay: Seahawks, receiver yards, receiver TD, 6 cat", pts:null, flip:false, out:"won"},
      {at:iso(now - 1.5 * H), side:"b", kind:"final", text:"Lakers plus 4.5: Hit", pts:75, flip:true, lead:"b", out:"won"},
      {at:iso(now - 2.5 * H), side:"a", kind:"final", text:"Bills minus 6.5: Miss", pts:48.52, flip:false, out:"lost"},
      {at:iso(now - 2.6 * H), side:"b", kind:"final", text:"Bills to win: Hit", pts:64, flip:false, out:"won"},
      {at:iso(now - 3 * H), side:"a", kind:"final", text:"Celtics to win: Hit", pts:66, flip:true, first:true, lead:"a", out:"won"},
      {at:iso(now - 30 * H), side:"a", kind:"locked", text:"Locked in 4 leg parlay: Seahawks, receiver yards, receiver TD, 6 cat", pts:null, flip:false, out:null},
    ],
    rivalry:{a:1, b:2}, now:iso(now), display:{base:0, mult:1},
  };
};
