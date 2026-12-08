/* A made up matchup for the demo page. Every name, pick and number here is invented and the page says so. */
window.EXILE_DEMO = function(){
  "use strict";
  const now = Date.now(), H = 3600e3, iso = ms => new Date(ms).toISOString();
  const leg = (label, more) => Object.assign({label, game:"", market:"moneyline", pick:label, line:null, player:"", stat:"", ou:"", period:"", starts:iso(now - 2 * H), out:null, live:null, wait:"", auto:true}, more);
  const play = (id, slot, spot, more) => Object.assign({id, slot, spot, kind:"bet", label:"", platform:"DraftKings", ticker:null, side:"", strike:null, expires_on:null, status:"locked", state:"live", captain:false, counts:true,
    points:null, chance:0.5, hit:5, miss:-5, move_pct:null, scale:1, starts_at:iso(now - 2 * H), locks_at:iso(now - 2 * H), ends_at:null, received_at:iso(now - 30 * H), legs:[], tags:[],
    proof:{read:"high", price:"match", result:null}, can_rule:false, reactions:{}, my_reaction:null}, more);
  const live = (v, text, clock, nowR, sure) => ({state:"in", text, clock, v, now:nowR, sure});
  const a = {
    user:{id:"demo-a", name:"Maya", handle:"maya", avatar:null}, record:{w:2, l:1, t:0, rank:2}, points:6.6, open:1, callout:"Your parlay is a donation",
    slots:[
      play(1, 1, "Lock", {label:"Celtics to win", chance:0.68, hit:3.2, miss:-6.8, status:"won", state:"final", points:3.2, proof:{read:"high", price:"match", result:"feed"}, legs:[leg("Celtics to win", {game:"New York Knicks at Boston Celtics", out:"won", live:live(null, "NY 104, BOS 112", "Final", "won", true)})], reactions:{"🫡":1}}),
      play(2, 2, "Toss up", {label:"Chiefs minus 3.5", platform:"FanDuel", chance:0.5, hit:5, miss:-5, legs:[leg("Chiefs minus 3.5", {market:"spread", line:-3.5, game:"Kansas City Chiefs at Los Angeles Rams", live:live(null, "KC 17, LAR 13", "4:12 - 3rd", "won", false)})]}),
      play(3, 3, "Long shot", {kind:"parlay", label:"Five leg Sunday parlay", platform:"Kalshi", captain:true, chance:0.08, hit:18.4, miss:-1.6, proof:{read:"high", price:"none", result:null}, legs:[
        leg("Lions to win", {out:"won"}), leg("49ers to win", {out:"won"}), leg("Eagles to win", {game:"Dallas Cowboys at Philadelphia Eagles", live:live(null, "DAL 17, PHI 20", "9:40 - 4th", "won", false)}),
        leg("McCaffrey 1+ touchdowns", {market:"player_prop", player:"Christian McCaffrey", stat:"touchdowns", ou:"over", line:0.5, out:"won", live:live(1, "SF 27, NYG 13", "Final", "won", true)}),
        leg("Tatum 25+ points", {market:"player_prop", player:"Jayson Tatum", stat:"points", ou:"over", line:24.5, out:"won", live:live(31, "NY 104, BOS 112", "Final", "won", true)})], reactions:{"💀":1, "🔥":2}}),
      play(4, 4, "Flex", {kind:"stock", label:"NVDA", platform:"Robinhood", ticker:"NVDA", chance:null, hit:null, miss:null, points:3.4, move_pct:3.4, ends_at:iso(now + 20 * H), proof:{read:"high", price:"none", result:null}}),
      {slot:5, spot:"Flex", empty:true, open:true},
    ],
  };
  const b = {
    user:{id:"demo-b", name:"Jake", handle:"jake", avatar:null}, record:{w:3, l:0, t:0, rank:1}, points:11.2, open:0, callout:"",
    slots:[
      play(11, 1, "Lock", {label:"Bills to win", chance:0.72, hit:2.8, miss:-7.2, status:"won", state:"final", points:2.8, proof:{read:"high", price:"match", result:"feed"}, legs:[leg("Bills to win", {out:"won"})]}),
      play(12, 2, "Toss up", {label:"Over 47.5, Chiefs at Rams", chance:0.52, hit:4.8, miss:-5.2, legs:[leg("Over 47.5", {market:"total", line:47.5, game:"Kansas City Chiefs at Los Angeles Rams", live:live(30, "KC 17, LAR 13", "4:12 - 3rd", "lost", false)})]}),
      play(13, 3, "Long shot", {kind:"parlay", label:"Kittle and Deebo both score", chance:0.16, hit:8.4, miss:-1.6, status:"won", state:"final", points:8.4, proof:{read:"medium", price:"none", result:"feed"}, legs:[
        leg("Kittle 1+ touchdowns", {market:"player_prop", player:"George Kittle", stat:"touchdowns", ou:"over", line:0.5, out:"won"}), leg("Deebo 1+ touchdowns", {market:"player_prop", stat:"touchdowns", ou:"over", line:0.5, out:"won"})]}),
      play(14, 4, "Flex", {kind:"crypto", label:"BTC", platform:"Coinbase", ticker:"BTC", chance:null, hit:null, miss:null, points:0, move_pct:0.1, scale:3, ends_at:iso(now + 60 * H), proof:{read:"high", price:"none", result:null}}),
      play(15, 5, "Flex", {label:"Kelce 60+ receiving yards", chance:0.45, hit:5.5, miss:-4.5, proof:{read:"high", price:"none", result:null}, legs:[leg("Kelce 60+ receiving yards", {market:"player_prop", player:"Travis Kelce", stat:"receiving_yards", ou:"over", line:59.5, game:"Kansas City Chiefs at Los Angeles Rams", live:live(41, "KC 17, LAR 13", "4:12 - 3rd", "lost", false)})]}),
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
      {week:wkId(3), round:4, state:"live", games:[{id:0, a:A, b:B, a_points:6.6, b_points:11.2, status:"live", winner:null, waiting:0}, {id:-7, a:C, b:D, a_points:1.8, b_points:4, status:"live", winner:null, waiting:0}]},
    ],
  };
  return {
    view,
    id:0, league:{id:"demo", name:"Sunday Sweats", format:"everything", status:"live"}, week:{id:new Date(now - 3 * 864e5).toISOString().slice(0, 10), start:iso(now - 3 * 864e5), end:iso(now + 4 * 864e5), last_close:iso(now + 20 * H), state:"live"},
    round:4, of:4, status:"live", winner:null, waiting:0, me:"a", boss:false, lineup:["Lock", "Toss up", "Long shot", "Flex", "Flex"], a, b,
    gap:-4.6, leader:"b", outlook:{a:"Behind by 9.2. Chiefs minus 3.5 hitting (+10.0) flips it. 1 open slot left. A stock or coin is still moving.", b:"Ahead by 9.2. A miss on Over 47.5, Chiefs at Rams (−10.4) gives it back. A stock or coin is still moving."},
    keys:[{side:"a", id:2, label:"Chiefs minus 3.5", kind:"hit", pts:5}, {side:"b", id:12, label:"Over 47.5, Chiefs at Rams", kind:"miss", pts:-5.2}],
    story:[
      {at:iso(now - 0.4 * H), side:"a", kind:"leg", text:"Tatum 25+ points: Hit. Part of Five leg Sunday parlay", pts:null, flip:false, out:"won"},
      {at:iso(now - 1.5 * H), side:"b", kind:"final", text:"Kittle and Deebo both score: Hit", pts:8.4, flip:true, out:"won"},
      {at:iso(now - 3 * H), side:"a", kind:"final", text:"Celtics to win: Hit", pts:3.2, flip:true, out:"won"},
      {at:iso(now - 4 * H), side:"b", kind:"final", text:"Bills to win: Hit", pts:2.8, flip:true, first:true, out:"won"},
      {at:iso(now - 30 * H), side:"a", kind:"locked", text:"Locked in Five leg Sunday parlay", pts:null, flip:false, out:null},
    ],
    rivalry:{a:1, b:2}, emoji:["🔥", "💀", "🤡", "🫡", "😤", "🧊"], now:iso(now), display:{base:100, mult:2},
  };
};
