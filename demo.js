/* A made up matchup for the demo page. Every name, pick and number here is invented and the page says so. */
window.EXILE_DEMO = function(){
  "use strict";
  const now = Date.now(), H = 3600e3, iso = ms => new Date(ms).toISOString();
  const leg = (label, more) => Object.assign({label, game:"", market:"moneyline", pick:label, line:null, player:"", stat:"", ou:"", period:"", starts:iso(now - 2 * H), out:null, live:null, wait:"", auto:true}, more);
  const play = (id, slot, spot, more) => Object.assign({id, slot, spot, kind:"bet", label:"", platform:"DraftKings", ticker:null, side:"", strike:null, expires_on:null, status:"locked", state:"live", captain:false, counts:true,
    points:null, chance:0.5, hit:5, miss:-5, move_pct:null, scale:1, starts_at:iso(now - 2 * H), locks_at:iso(now - 2 * H), ends_at:null, received_at:iso(now - 30 * H), legs:[], tags:[],
    vol_week:null, rate_text:"", proof:{read:"high", price:"match", result:null}, can_rule:false}, more);
  const live = (v, text, clock, nowR, sure, more) => Object.assign({state: clock === "Final" ? "post" : "in", text, clock, v, now:nowR, sure}, more);
  const G1 = "Dallas Cowboys at Seattle Seahawks", G2 = "Kansas City Chiefs at Los Angeles Rams";
  const g1 = (label, more) => leg("DAL Cowboys vs SEA Seahawks: " + label, Object.assign({game:G1}, more)), g2 = (label, more) => leg("KC Chiefs vs LA Rams: " + label, Object.assign({game:G2}, more));
  const a = {
    user:{id:"demo-a", name:"Maya", handle:"maya", avatar:null}, record:{w:2, l:1, t:0, rank:2}, points:3.2, open:0, picks:5, locked_in:false, closed:true, callout:"Your parlay is a donation",
    slots:[
      play(1, 1, "Lock", {label:"Celtics to win", chance:0.68, hit:3.2, miss:-6.8, status:"won", state:"final", points:3.2, proof:{read:"high", price:"match", result:"feed"}, legs:[leg("NY Knicks vs BOS Celtics: BOS Celtics to win", {game:"New York Knicks at Boston Celtics", pick:"BOS Celtics", out:"won", live:live(null, "NY 104, BOS 112", "Final", "won", true)})]}),
      play(2, 2, "Toss up", {label:"Chiefs minus 3.5", platform:"FanDuel", chance:0.5, chance_now:0.58, chance_lock:0.5, chance_basis:"live", hit:5, miss:-5, legs:[g2("KC Chiefs -3.5", {market:"spread", pick:"KC Chiefs", line:-3.5, now:4, need:4, dir:"over", unit:"point lead", on:"away", live:live(null, "KC 17, LAR 13", "4:12 - 3rd", "won", false, {hs:13, as:17, period:3})})]}),
      /* a four leg parlay on one game, mid game: one leg hit, three still live. Its stored label is cut mid word, as real ones can be */
      play(3, 3, "Long shot", {kind:"parlay", label:"4 leg parlay: Seahawks, Lamb yards, Lamb TD, Smith-Njigba cat", platform:"Kalshi", captain:true, chance:0.16, chance_now:0.31, chance_lock:0.16, chance_basis:"live", hit:16.8, miss:-3.2, proof:{read:"high", price:"none", result:null}, legs:[
        g1("SEA Seahawks to win", {pick:"SEA Seahawks", now:3, need:1, dir:"over", unit:"point lead", on:"home", live:live(null, "DAL 17, SEA 20", "9:40 - 3rd", "won", false, {hs:20, as:17, period:3})}),
        g1("CeeDee Lamb 1+ touchdowns", {market:"player_prop", pick:"CeeDee Lamb 1+ touchdowns", player:"CeeDee Lamb", stat:"touchdowns", ou:"over", line:0.5, now:1, need:1, dir:"over", unit:"touchdowns", live:live(1, "DAL 17, SEA 20", "9:40 - 3rd", "won", true, {hs:20, as:17, period:3})}),
        g1("CeeDee Lamb 80+ receiving yards", {market:"player_prop", pick:"CeeDee Lamb 80+ receiving yards", player:"CeeDee Lamb", stat:"receiving_yards", ou:"over", line:79.5, now:62, need:80, dir:"over", unit:"receiving yards", live:live(62, "DAL 17, SEA 20", "9:40 - 3rd", "lost", false, {hs:20, as:17, period:3})}),
        g1("Jaxon Smith-Njigba 6+ cat", {market:"player_prop", pick:"Jaxon Smith-Njigba 6+ catches", player:"Jaxon Smith-Njigba", stat:"receptions", ou:"over", line:5.5, now:4, need:6, dir:"over", unit:"catches", live:live(4, "DAL 17, SEA 20", "9:40 - 3rd", "lost", false, {hs:20, as:17, period:3})})]}),
      play(4, 4, "Flex", {label:"Lakers to win", chance:0.6, chance_basis:"lock", hit:4, miss:-6, state:"locked", starts_at:iso(now + 5 * H), locks_at:iso(now + 5 * H), proof:{read:"high", price:"match", result:null}, legs:[leg("LA Lakers vs PHX Suns: LA Lakers to win", {game:"Los Angeles Lakers at Phoenix Suns", pick:"LA Lakers", starts:iso(now + 5 * H)})]}),
      play(5, 5, "Flex", {label:"Tatum 25+ points", chance:0.55, hit:4.5, miss:-5.5, status:"lost", state:"final", points:-5.5, proof:{read:"high", price:"none", result:"feed"}, legs:[leg("NY Knicks vs BOS Celtics: Jayson Tatum 25+ points", {game:"New York Knicks at Boston Celtics", market:"player_prop", pick:"Jayson Tatum 25+ points", player:"Jayson Tatum", stat:"points", ou:"over", line:24.5, now:21, need:25, dir:"over", unit:"points", out:"lost", live:live(21, "NY 104, BOS 112", "Final", "lost", true)})]}),
    ],
  };
  a.points = 3.2 - 5.5;
  const b = {
    user:{id:"demo-b", name:"Jake", handle:"jake", avatar:null}, record:{w:3, l:0, t:0, rank:1}, points:11.2, open:0, picks:5, locked_in:false, closed:true, callout:"",
    slots:[
      play(11, 1, "Lock", {label:"Bills to win", chance:0.72, hit:2.8, miss:-7.2, status:"won", state:"final", points:2.8, proof:{read:"high", price:"match", result:"feed"}, legs:[leg("BUF Bills vs MIA Dolphins: BUF Bills to win", {game:"Buffalo Bills at Miami Dolphins", pick:"BUF Bills", out:"won", live:live(null, "BUF 27, MIA 20", "Final", "won", true)})]}),
      play(12, 2, "Toss up", {label:"Over 47.5, Chiefs at Rams", chance:0.52, chance_now:0.44, chance_lock:0.52, chance_basis:"live", hit:4.8, miss:-5.2, legs:[g2("Over 47.5", {market:"total", pick:"Over", line:47.5, now:30, need:47.5, dir:"over", unit:"total", live:live(30, "KC 17, LAR 13", "4:12 - 3rd", "lost", false, {hs:13, as:17, period:3})})]}),
      play(13, 3, "Long shot", {kind:"parlay", label:"Kittle and Deebo both score", chance:0.16, hit:8.4, miss:-1.6, status:"won", state:"final", points:8.4, proof:{read:"medium", price:"none", result:"feed"}, legs:[
        leg("SF 49ers vs NY Giants: George Kittle 1+ touchdowns", {game:"San Francisco 49ers at New York Giants", market:"player_prop", pick:"George Kittle 1+ touchdowns", player:"George Kittle", stat:"touchdowns", ou:"over", line:0.5, out:"won", live:live(2, "SF 27, NYG 13", "Final", "won", true)}),
        leg("SF 49ers vs NY Giants: Deebo Samuel 1+ touchdowns", {game:"San Francisco 49ers at New York Giants", market:"player_prop", pick:"Deebo Samuel 1+ touchdowns", player:"Deebo Samuel", stat:"touchdowns", ou:"over", line:0.5, out:"won", live:live(1, "SF 27, NYG 13", "Final", "won", true)})]}),
      play(14, 4, "Flex", {label:"Bruins to win", chance:0.5, chance_now:0.5, chance_basis:"live", hit:5, miss:-5, legs:[leg("BOS Bruins vs NY Rangers: BOS Bruins to win", {game:"Boston Bruins at New York Rangers", pick:"BOS Bruins", live:live(null, "BOS 1, NYR 1", "12:05 - 2nd", "push", false)})]}),
      play(15, 5, "Flex", {label:"Kelce 60+ receiving yards", chance:0.45, chance_now:0.38, chance_lock:0.45, chance_basis:"live", hit:5.5, miss:-4.5, proof:{read:"high", price:"none", result:null}, legs:[g2("Travis Kelce 60+ receiving yards", {market:"player_prop", pick:"Travis Kelce 60+ receiving yards", player:"Travis Kelce", stat:"receiving_yards", ou:"over", line:59.5, now:41, need:60, dir:"over", unit:"receiving yards", live:live(41, "KC 17, LAR 13", "4:12 - 3rd", "lost", false, {hs:13, as:17, period:3})})]}),
    ],
  };
  /* The made up league around this matchup: four players, three finished weeks. It feeds the streaks and the badges. */
  const wkId = d => new Date(now - d * 864e5).toISOString().slice(0, 10);
  const fin = (id, x, xp, y, yp) => ({id, a:x, b:y, a_points:xp, b_points:yp, status:"final", winner: xp > yp ? x : yp > xp ? y : null, waiting:0});
  const A = "demo-a", B = "demo-b", C = "demo-c", D = "demo-d";
  const view = {
    league:{id:"demo", name:"Sunday Sweats", format:"everything", season_weeks:4, status:"live"}, me:{id:A, role:"player"},
    members:[{id:A, name:"Maya", handle:"maya", avatar:null, role:"player"}, {id:B, name:"Jake", handle:"jake", avatar:null, role:"commissioner"}, {id:C, name:"Priya", handle:"priya", avatar:null, role:"player"}, {id:D, name:"Theo", handle:"theo", avatar:null, role:"player"}],
    table:[{id:B, name:"Jake", w:3, l:0, t:0, pf:22.4, played:3, rank:1}, {id:A, name:"Maya", w:2, l:1, t:0, pf:12.2, played:3, rank:2}, {id:C, name:"Priya", w:1, l:2, t:0, pf:7.6, played:3, rank:3}, {id:D, name:"Theo", w:0, l:3, t:0, pf:-2.7, played:3, rank:4}],
    weeks:[
      {week:wkId(24), round:1, state:"past", games:[fin(-1, A, 3.1, B, 8.4), fin(-2, C, 5, D, -2.2)]},
      {week:wkId(17), round:2, state:"past", games:[fin(-3, A, 6.2, C, 1.4), fin(-4, B, 4.4, D, -3)]},
      {week:wkId(10), round:3, state:"past", games:[fin(-5, A, 2.9, D, 2.5), fin(-6, B, 9.6, C, 1.2)]},
      {week:wkId(3), round:4, state:"live", games:[{id:0, a:A, b:B, a_points:-2.3, b_points:11.2, status:"live", winner:null, waiting:0}, {id:-7, a:C, b:D, a_points:1.8, b_points:4, status:"live", winner:null, waiting:0}]},
    ],
  };
  return {
    view,
    id:0, league:{id:"demo", name:"Sunday Sweats", format:"everything", status:"live"}, week:{id:new Date(now - 3 * 864e5).toISOString().slice(0, 10), start:iso(now - 3 * 864e5), end:iso(now + 4 * 864e5), last_close:iso(now + 20 * H), state:"live"},
    round:4, of:4, status:"live", winner:null, waiting:0, me:"a", boss:false, lineup:["Lock", "Toss up", "Long shot", "Flex", "Flex"], a, b,
    hidden:false, locked_in:false, can_lock_in:false,
    /* sentences and the win block are written the way the server writes them: already in page points */
    gap:-13.5, leader:"b", outlook:{a:"Behind by 27.0. 4 leg parlay: Seahawks, Lamb yards, Lamb TD, Smith-Njigba cat hitting (+33.6) flips it.", b:"Ahead by 27.0. A miss on Over 47.5, Chiefs at Rams (−10.4) gives some of it back."},
    keys:[{side:"a", id:3, label:"4 leg parlay: Seahawks, Lamb yards, Lamb TD, Smith-Njigba cat", kind:"hit", pts:16.8}],
    win:{show:true, why:"", as_of:iso(now), basis:"locked picks only", method:"exact", final:false, clinched:null,
      a:{chance:0.34, proj:{lo:-8.5, mid:-3.5, hi:19.5}, proj_text:"Projected 83 to 139"}, b:{chance:0.66, proj:{lo:1.5, mid:11.5, hi:21.7}, proj_text:"Jake: projected 103 to 143"}, tie:0, flags:[],
      /* what one open pick would do to the win chance, in the words the server writes */
      swings:[{side:"a", id:3, leg:3, label:"Jaxon Smith-Njigba 6+ catches", if_hit:0.47, if_miss:0.21, delta:0.13, text:"If Smith-Njigba gets to 6 catches, your win chance goes to 47%."},
        {side:"b", id:15, leg:null, label:"Kelce 60+ receiving yards", if_hit:0.74, if_miss:0.61, delta:0.08, text:"If Kelce gets to 60 receiving yards, Jake's win chance goes to 74%."}],
      lines:{win:"Win chance 34%", other:"Jake 66%", tie:null, notes:["From locked picks only.", "1 pick has no live data yet. Counted at the chance set at lock."]}},
    story:[
      {at:iso(now - 0.6 * H), side:"a", kind:"leg", text:"DAL Cowboys vs SEA Seahawks: CeeDee Lamb 1+ touchdowns: Hit. Part of 4 leg parlay: Seahawks, Lamb yards, Lamb TD, Smith-Njigba cat", pts:null, flip:false, out:"won"},
      {at:iso(now - 1.5 * H), side:"b", kind:"final", text:"Kittle and Deebo both score: Hit", pts:8.4, flip:true, lead:"b", out:"won"},
      {at:iso(now - 2.5 * H), side:"a", kind:"final", text:"Tatum 25+ points: Miss", pts:-5.5, flip:true, lead:"b", out:"lost"},
      {at:iso(now - 3 * H), side:"a", kind:"final", text:"Celtics to win: Hit", pts:3.2, flip:true, lead:"a", out:"won"},
      {at:iso(now - 4 * H), side:"b", kind:"final", text:"Bills to win: Hit", pts:2.8, flip:true, first:true, lead:"b", out:"won"},
      {at:iso(now - 30 * H), side:"a", kind:"locked", text:"Locked in 4 leg parlay: Seahawks, Lamb yards, Lamb TD, Smith-Njigba cat", pts:null, flip:false, out:null},
    ],
    rivalry:{a:1, b:2}, now:iso(now), display:{base:100, mult:2},
  };
};
