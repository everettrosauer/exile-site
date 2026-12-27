/* Perfect season, everything that is drawn: the clubs the way they looked back then, a man's shirt with his year on it, the season playing out, the verdict, the picture for the chat.
   perfect.js runs the game and calls these. perfect-brain.js does the counting. Every shirt is our own drawing in the colors of the time.
     PS.team(t, d, lg)            {k, d, lg, city, nick, years:"'90s", name:"'90s Bulls", full:"1990s Chicago Bulls", art, c1, c2, c3, n, o, g}
     PS.shirt(m, T)               the back of his shirt: last name and year. T from PS.team
     PS.worn(m, T)                T in the look of that man's season ('90 Pistons blue, '97 Pistons teal). shirt() does it by itself, cards take their colors from it
     PS.mark(T)                   the helmet or the ball of that club
     PS.last(m)                   "O'Neal", "Smith Jr." -> "Smith": the name on the back
     PS.when(m)                   "1996", or "Now" for the season that is on
     PS.facts(m, lg)              [["33.6", "PTS", "points"], ...] his numbers that year, the big ones first
     PS.play(node, o)             the season, game after game, over the whole screen like a game on TV, 8 to 10 seconds, then it takes itself away. o: {D, seed, men, R:PB.season(...)}.
                                  A promise of {skipped}. Skip and Escape jump to the final record. node is only where the page goes on afterwards
     PS.stop()                    takes the season off the screen (the back button)
     PS.words(D, R, seed)         {title, line, tone}: what to say about a record. tone: perfect great good ok bad awful. The same words for the same seed and record
     PS.loss(D, seed, R, i)       {who:"'00 Lakers", did:"Shaquille O'Neal had 41.", why:"Nobody stopped him.", line, star, team}: how game i was lost. Made up by the game, never history
     PS.poster(o)                 a promise of a canvas, 1080 by 1080. o: {D, seed, men, R, name, day:"2026-12-27" or nothing, blind}
     PS.OLD                       the clubs in the colors of their time: "PHX 1990" for ten years, "SEA" for all of them */
(function(){
  "use strict";
  /* What a club looked like in those ten years, where it is not what it wears today. Same words as in art.js. */
  const nba = (city, nick, chest, c1, c2, c3, n, o, g, cut, neck, bend) => ({league:"nba", city, nick, chest, c1, c2, c3, n, o, g, cut, neck, bend, h:c1, m:c2});
  const nfl = (city, nick, c1, c2, c3, n, o, g, cut, h, m, s1, s2) => ({league:"nfl", city, nick, chest:city.toUpperCase(), c1, c2, c3, n, o, g, cut, h, m, s1, s2});
  const OLD = {
    nba:{
      "ATL 1990":nba("Atlanta", "Hawks", "ATLANTA", "#D0142C", "#17171B", "#FDB927", "#FFFFFF", "#17171B", "#FF5C6E", "chevron", "round", "arch"),
      "ATL 2010":nba("Atlanta", "Hawks", "ATLANTA", "#0C2450", "#C8102E", "#C4CED4", "#FFFFFF", "#C8102E", "#6EA0FF", "panel", "vee", "arch"),
      "CHA 1990":nba("Charlotte", "Hornets", "CHARLOTTE", "#008C9A", "#4A2D93", "#D6F6F8", "#FFFFFF", "#4A2D93", "#45E0EA", "pin", "round", "arch"),
      "CLE 1990":nba("Cleveland", "Cavaliers", "CLEVELAND", "#16161B", "#2C8FD0", "#F26A2E", "#FFFFFF", "#2C6FA8", "#5CB4FF", "chevron", "vee", "flat"),
      "DAL 1990":nba("Dallas", "Mavericks", "DALLAS", "#0A6B3C", "#0A4DA8", "#FFFFFF", "#FFFFFF", "#0A3A80", "#4FD39B", "panel", "vee", "arch"),
      "DAL 2000":nba("Dallas", "Mavericks", "DALLAS", "#0C2A5C", "#0A5AB4", "#B8C4CA", "#FFFFFF", "#0A5AB4", "#5CA4FF", "curve", "round", "arch"),
      "DEN 1990":nba("Denver", "Nuggets", "DENVER", "#10234A", "#8A2236", "#D9A441", "#F6C766", "#5A1424", "#FFD866", "yoke", "round", "arch"),
      "DEN 2000":nba("Denver", "Nuggets", "DENVER", "#4C97D8", "#FEC524", "#12305E", "#FFFFFF", "#12305E", "#8CCBFF", "curve", "round", "arch"),
      "DEN 2010":nba("Denver", "Nuggets", "DENVER", "#4C97D8", "#FEC524", "#12305E", "#FFFFFF", "#12305E", "#8CCBFF", "curve", "round", "arch"),
      "DET 1990":nba("Detroit", "Pistons", "DETROIT", "#007480", "#8A1A3C", "#F0A51E", "#FFFFFF", "#17171B", "#3FD3DE", "blade", "vee", "flat"),
      "GS 1990":nba("Golden State", "Warriors", "WARRIORS", "#1746AE", "#FDB927", "#FFFFFF", "#FDB927", "#0A2466", "#FFD25E", "rail", "vee", "arch"),
      "GS 2000":nba("Golden State", "Warriors", "WARRIORS", "#10284F", "#F26A21", "#FDB927", "#FFFFFF", "#F26A21", "#FF9A5C", "blade", "vee", "arch"),
      "HOU 1990":nba("Houston", "Rockets", "HOUSTON", "#13294F", "#C8102E", "#B7C1CB", "#FFFFFF", "#C8102E", "#7CA0FF", "pin", "round", "slant"),
      "HOU 2000":nba("Houston", "Rockets", "HOUSTON", "#CE1141", "#C4CED4", "#FFFFFF", "#FFFFFF", "#5A0A1E", "#FF5C7C", "rail", "vee", "slant"),
      "HOU 2010":nba("Houston", "Rockets", "HOUSTON", "#CE1141", "#C4CED4", "#FFFFFF", "#FFFFFF", "#5A0A1E", "#FF5C7C", "rail", "vee", "slant"),
      "IND 1990":nba("Indiana", "Pacers", "INDIANA", "#14275C", "#FDBB30", "#FFFFFF", "#FFFFFF", "#A06A00", "#FFD25E", "blade", "vee", "flat"),
      "IND 2000":nba("Indiana", "Pacers", "INDIANA", "#0E2350", "#FDBB30", "#FDBB30", "#FDBB30", "", "#FFD25E", "pin", "round", "flat"),
      "LAC 1990":nba("Los Angeles", "Clippers", "CLIPPERS", "#CF142B", "#1B4DB1", "#FFFFFF", "#FFFFFF", "#1B4DB1", "#FF6B7C", "rail", "vee", "flat"),
      "LAC 2000":nba("Los Angeles", "Clippers", "CLIPPERS", "#CF142B", "#1B4DB1", "#FFFFFF", "#FFFFFF", "#1B4DB1", "#FF6B7C", "panel", "vee", "flat"),
      "LAC 2010":nba("Los Angeles", "Clippers", "CLIPPERS", "#CF142B", "#1B4DB1", "#FFFFFF", "#FFFFFF", "#1B4DB1", "#FF6B7C", "curve", "vee", "flat"),
      "MEM 2000":nba("Memphis", "Grizzlies", "MEMPHIS", "#131A45", "#5D7DB3", "#F5B112", "#FFFFFF", "#33508A", "#8FB0F0", "yoke", "round", "flat"),
      "MEM 2010":nba("Memphis", "Grizzlies", "MEMPHIS", "#131A45", "#5D7DB3", "#F5B112", "#FFFFFF", "#33508A", "#8FB0F0", "yoke", "round", "flat"),
      "MIA 1990":nba("Miami", "Heat", "MIAMI", "#17171B", "#D8232F", "#F9862B", "#FFFFFF", "#D8232F", "#FF7A5C", "blade", "vee", "arch"),
      "MIL 1990":nba("Milwaukee", "Bucks", "MILWAUKEE", "#0D5236", "#5A2D91", "#C4CED4", "#FFFFFF", "#3E1C6B", "#5FD39A", "blade", "vee", "flat"),
      "MIL 2000":nba("Milwaukee", "Bucks", "MILWAUKEE", "#0D5236", "#5A2D91", "#C4CED4", "#FFFFFF", "#3E1C6B", "#5FD39A", "panel", "round", "flat"),
      "MIN 1990":nba("Minnesota", "Timberwolves", "MINNESOTA", "#15171C", "#1553A8", "#2FAE54", "#FFFFFF", "#1553A8", "#5CA4FF", "pines", "vee", "flat"),
      "MIN 2000":nba("Minnesota", "Timberwolves", "MINNESOTA", "#15171C", "#1553A8", "#2FAE54", "#FFFFFF", "#1553A8", "#5CA4FF", "pines", "vee", "flat"),
      "NJ 1990":nba("New Jersey", "Nets", "NEW JERSEY", "#1745AC", "#D0142C", "#FFFFFF", "#FFFFFF", "#D0142C", "#7CA0FF", "chevron", "vee", "flat"),
      "NY 2000":nba("New York", "Knicks", "NEW YORK", "#0E5CB0", "#15151A", "#F58426", "#FFFFFF", "#F58426", "#FFA85C", "panel", "round", "arch"),
      "ORL 1990":nba("Orlando", "Magic", "ORLANDO", "#0B57C4", "#0B0B0D", "#DCE4EC", "#FFFFFF", "#0B0B0D", "#6CA8FF", "pin", "vee", "flat"),
      "ORL 2000":nba("Orlando", "Magic", "ORLANDO", "#0E4FA8", "#0B0B0D", "#C4CED4", "#FFFFFF", "#0B0B0D", "#6CA8FF", "stars", "vee", "flat"),
      "PHI 1990":nba("Philadelphia", "76ers", "SIXERS", "#17171B", "#B8924A", "#C8102E", "#FFFFFF", "#C8102E", "#FFD88A", "panel", "vee", "flat"),
      "PHI 2000":nba("Philadelphia", "76ers", "SIXERS", "#17171B", "#C8102E", "#C9A45C", "#FFFFFF", "#9C7A3C", "#FFD88A", "blade", "vee", "flat"),
      "PHX 1990":nba("Phoenix", "Suns", "PHOENIX", "#45259A", "#F26A21", "#FDB515", "#FFFFFF", "#F26A21", "#FF9A5C", "burst", "round", "slant"),
      "PHX 2000":nba("Phoenix", "Suns", "PHOENIX", "#3A1F86", "#E8622A", "#C4CED4", "#FFFFFF", "#E8622A", "#FF9A5C", "curve", "vee", "arch"),
      "SA 1990":nba("San Antonio", "Spurs", "SPURS", "#17171B", "#C4CED4", "#FFFFFF", "#E6EBEF", "", "#5CE0DE", "rail", "round", "flat"),      /* fiesta colors: logo and warm ups only, never on the shirt */
      "SAC 1990":nba("Sacramento", "Kings", "SACRAMENTO", "#1A1820", "#5F2F99", "#C4CED4", "#FFFFFF", "#5F2F99", "#B084E8", "panel", "vee", "arch"),
      "SAC 2000":nba("Sacramento", "Kings", "SACRAMENTO", "#55298C", "#17151C", "#C4CED4", "#FFFFFF", "#17151C", "#B084E8", "blade", "vee", "arch"),
      "SEA 1990":nba("Seattle", "SuperSonics", "SEATTLE", "#0E4F3C", "#A9252B", "#E0A844", "#FFFFFF", "#A9252B", "#45C98F", "curve", "vee", "arch"),
      SEA:nba("Seattle", "SuperSonics", "SEATTLE", "#00573C", "#FFC220", "#FFFFFF", "#FFFFFF", "#FFC220", "#45C98F", "pin", "vee", "arch"),
      "TOR 1990":nba("Toronto", "Raptors", "RAPTORS", "#5B2A9B", "#C8102E", "#C4CED4", "#FFFFFF", "#8A0E22", "#B084FF", "pin", "round", "arch"),
      "TOR 2000":nba("Toronto", "Raptors", "TORONTO", "#4E2590", "#17171B", "#C4CED4", "#FFFFFF", "#17171B", "#B084FF", "panel", "vee", "flat"),
      "UTAH 1990":nba("Utah", "Jazz", "UTAH", "#41297F", "#1FA5BE", "#B9652F", "#FFFFFF", "#24104F", "#A98CFF", "peaks", "round", "arch"),
      "UTAH 2000":nba("Utah", "Jazz", "UTAH", "#10284F", "#7FB2E5", "#5A4A9C", "#FFFFFF", "#33508A", "#9CC8FF", "curve", "vee", "flat"),
      "UTAH 2010":nba("Utah", "Jazz", "UTAH", "#0D2445", "#F9A01B", "#0E6B4A", "#FFFFFF", "#8A5A00", "#FFD25E", "yoke", "round", "arch"),
      NJ:nba("New Jersey", "Nets", "NEW JERSEY", "#0B2A5B", "#C8102E", "#C9CDD4", "#FFFFFF", "#C8102E", "#6EA0FF", "rail", "round", "flat"),
      VAN:nba("Vancouver", "Grizzlies", "VANCOUVER", "#008F90", "#17171B", "#D8152F", "#FFFFFF", "#17171B", "#6FF0E6", "yoke", "round", "arch"),
      "WSH 1990":nba("Washington", "Bullets", "BULLETS", "#C8102E", "#0A2A5C", "#FFFFFF", "#FFFFFF", "#0A2A5C", "#FF5C6E", "hoops", "round", "flat"),
      "WSH 2000":nba("Washington", "Wizards", "WASHINGTON", "#1B3A72", "#17171B", "#BF9A5E", "#FFFFFF", "#8A6A38", "#9CB8FF", "blade", "vee", "flat"),
      "NO 2000":nba("New Orleans", "Hornets", "NEW ORLEANS", "#008CA8", "#3A2E8F", "#F5B112", "#FFFFFF", "#3A2E8F", "#6FE3F5", "pin", "round", "arch")
    },
    nfl:{
      "ARI 2000":nfl("Arizona", "Cardinals", "#9B1B38", "#17171B", "#FFFFFF", "#FFFFFF", "#17171B", "#FF4D6D", "side", "#F4F4F6", "#AEB6BE", "", ""),
      "ARI 2010":nfl("Arizona", "Cardinals", "#9B1B38", "#17171B", "#FFFFFF", "#FFFFFF", "#17171B", "#FF4D6D", "side", "#F4F4F6", "#AEB6BE", "", ""),
      "ATL 1990":nfl("Atlanta", "Falcons", "#17171B", "#C8102E", "#FFFFFF", "#FFFFFF", "#C8102E", "#FF5470", "band3", "#17171B", "#8F9AA3", "#C8102E", "#FFFFFF"),
      "BUF 1990":nfl("Buffalo", "Bills", "#0B47BE", "#D50A0A", "#FFFFFF", "#FFFFFF", "#D50A0A", "#5C93FF", "band3", "#D0142C", "#E3E8F2", "#FFFFFF", "#0B47BE"),
      "BUF 2000":nfl("Buffalo", "Bills", "#14264F", "#C60C30", "#3F74D8", "#FFFFFF", "#C60C30", "#7CA0FF", "side", "#D0142C", "#E3E8F2", "#FFFFFF", "#14264F"),
      "CIN 1990":nfl("Cincinnati", "Bengals", "#17171B", "#FB4F14", "#FFFFFF", "#FFFFFF", "#FB4F14", "#FF9A6B", "tiger", "#FB4F14", "#17171B", "tiger", ""),
      "CIN 2000":nfl("Cincinnati", "Bengals", "#17171B", "#FB4F14", "#FFFFFF", "#FFFFFF", "#FB4F14", "#FF9A6B", "tiger", "#FB4F14", "#17171B", "tiger", ""),
      "CIN 2010":nfl("Cincinnati", "Bengals", "#17171B", "#FB4F14", "#FFFFFF", "#FFFFFF", "#FB4F14", "#FF9A6B", "tiger", "#FB4F14", "#17171B", "tiger", ""),
      "DEN 1990":nfl("Denver", "Broncos", "#FB5A14", "#1D4BB5", "#FFFFFF", "#FFFFFF", "#173C92", "#FFA06B", "band3", "#1D4BB5", "#E3E8F2", "#FB5A14", "#FFFFFF"),
      "DEN 2000":nfl("Denver", "Broncos", "#0F2547", "#FB4F14", "#FFFFFF", "#FFFFFF", "#FB4F14", "#FFA06B", "side", "#0F2547", "#1E4482", "#FB4F14", "#FFFFFF"),
      "DET 2000":nfl("Detroit", "Lions", "#0E76BC", "#17171B", "#C9D0D6", "#FFFFFF", "#17171B", "#5CC2FF", "band3", "#C9D0D6", "#17171B", "#0E76BC", "#17171B"),
      "LAC 2010":nfl("Los Angeles", "Chargers", "#10264D", "#FFC20E", "#FFFFFF", "#FFFFFF", "#FFC20E", "#7CD0FF", "zig", "#F6F7FB", "#10264D", "", ""),
      "LAR 2010":nfl("Los Angeles", "Rams", "#12306E", "#C9A24A", "#FFFFFF", "#FFFFFF", "#C9A24A", "#7CA0FF", "horn", "#12306E", "#12306E", "#FFFFFF", "#FFFFFF"),
      "MIA 1990":nfl("Miami", "Dolphins", "#00929B", "#FC5A14", "#FFFFFF", "#FFFFFF", "#FC5A14", "#46DDE6", "band3", "#F6F7FB", "#00929B", "#FC5A14", "#00929B"),
      "MIN 1990":nfl("Minnesota", "Vikings", "#50288C", "#FFC62F", "#FFFFFF", "#FFFFFF", "#FFC62F", "#A878FF", "band3", "#50288C", "#7A4FC0", "#FFC62F", "#FFFFFF"),
      "NE 1990":nfl("New England", "Patriots", "#1B4FB8", "#D11238", "#FFFFFF", "#FFFFFF", "#D11238", "#7FA8FF", "band3", "#C3CBD3", "#D11238", "#1B4FB8", "#D11238"),
      "NYJ 1990":nfl("New York", "Jets", "#0E6A47", "#17171B", "#FFFFFF", "#FFFFFF", "#17171B", "#4FD39B", "band3", "#0E6A47", "#17171B", "#FFFFFF", "#17171B"),
      "NYJ 2000":nfl("New York", "Jets", "#1A4D38", "#FFFFFF", "#1A4D38", "#FFFFFF", "#0C2C1F", "#4FD39B", "loop", "#F6F7FB", "#1A4D38", "#1A4D38", "#1A4D38"),
      "NYJ 2010":nfl("New York", "Jets", "#1A4D38", "#FFFFFF", "#1A4D38", "#FFFFFF", "#0C2C1F", "#4FD39B", "loop", "#F6F7FB", "#1A4D38", "#1A4D38", "#1A4D38"),
      "PHI 1990":nfl("Philadelphia", "Eagles", "#0B6B4C", "#C3CBD3", "#17171B", "#FFFFFF", "#17171B", "#4FD39B", "band3", "#0B6B4C", "#C3CBD3", "#C3CBD3", "#FFFFFF"),
      "SEA 1990":nfl("Seattle", "Seahawks", "#1A56B8", "#2F9E44", "#C9D0D6", "#FFFFFF", "#2F9E44", "#7CA8FF", "band3", "#C3CBD3", "#1A56B8", "#1A56B8", "#2F9E44"),
      "SEA 2000":nfl("Seattle", "Seahawks", "#416C8E", "#12284B", "#8BC53F", "#FFFFFF", "#12284B", "#9CC8E8", "side", "#416C8E", "#12284B", "#12284B", "#8BC53F"),
      "SF 2000":nfl("San Francisco", "49ers", "#8E1526", "#C9A86A", "#17171B", "#FFFFFF", "#17171B", "#FF6B6B", "band3", "#C4A664", "#8E1526", "#8E1526", "#17171B"),
      "STL 1990":nfl("St. Louis", "Rams", "#1747B5", "#FFC71F", "#FFFFFF", "#FFC71F", "#0A2466", "#FFD95C", "horn", "#1747B5", "#C3CBD3", "#FFC71F", "#FFC71F"),
      "TB 1990":nfl("Tampa Bay", "Buccaneers", "#F47B20", "#C8142C", "#FFFFFF", "#FFFFFF", "#C8142C", "#FFB27A", "band3", "#F6F7FB", "#F08A3C", "#C8142C", "#F47B20"),
      "TEN 1990":nfl("Tennessee", "Titans", "#10284F", "#4B92DB", "#C8102E", "#FFFFFF", "#4B92DB", "#9AD2FF", "side", "#F6F7FB", "#10284F", "#4B92DB", "#10284F"),
      "TEN 2000":nfl("Tennessee", "Titans", "#10284F", "#4B92DB", "#C8102E", "#FFFFFF", "#4B92DB", "#9AD2FF", "side", "#F6F7FB", "#10284F", "#4B92DB", "#10284F"),
      "TEN 2010":nfl("Tennessee", "Titans", "#10284F", "#4B92DB", "#C8102E", "#FFFFFF", "#4B92DB", "#9AD2FF", "side", "#F6F7FB", "#10284F", "#4B92DB", "#10284F"),
      "WSH 1990":nfl("Washington", "Washington", "#6E1A1A", "#FFB612", "#FFFFFF", "#FFFFFF", "#FFB612", "#FFC95C", "band3", "#6E1A1A", "#FFB612", "#FFB612", "#FFFFFF"),
      "WSH 2000":nfl("Washington", "Washington", "#6E1A1A", "#FFB612", "#FFFFFF", "#FFFFFF", "#FFB612", "#FFC95C", "band3", "#6E1A1A", "#FFB612", "#FFB612", "#FFFFFF"),
      "WSH 2010":nfl("Washington", "Washington", "#6E1A1A", "#FFB612", "#FFFFFF", "#FFFFFF", "#FFB612", "#FFC95C", "band3", "#6E1A1A", "#FFB612", "#FFB612", "#FFFFFF"),
      "HOU 1990":nfl("Houston", "Oilers", "#4B9CD9", "#C8102E", "#FFFFFF", "#FFFFFF", "#C8102E", "#9AD2FF", "band", "#F6F7FB", "#C8102E", "#C8102E", "#4B9CD9"),
      OAK:nfl("Oakland", "Raiders", "#1B1C21", "#C3CBD3", "#FFFFFF", "#E8ECF0", "#5D646C", "#C3CBD3", "plain", "#C3CBD3", "#AEB6BE", "#17171B", "#17171B"),
      STL:nfl("St. Louis", "Rams", "#12306E", "#C9A24A", "#FFFFFF", "#FFFFFF", "#C9A24A", "#7CA0FF", "horn", "#12306E", "#12306E", "#C9A24A", "#C9A24A"),
      "SD 1990":nfl("San Diego", "Chargers", "#10264D", "#FFC20E", "#FFFFFF", "#FFFFFF", "#FFC20E", "#7CD0FF", "zig", "#14305F", "#DCE3EE", "", ""),
      "SD 2000":nfl("San Diego", "Chargers", "#10264D", "#FFC20E", "#FFFFFF", "#FFFFFF", "#FFC20E", "#7CD0FF", "zig", "#14305F", "#DCE3EE", "", ""),
      SD:nfl("San Diego", "Chargers", "#10264D", "#FFC20E", "#FFFFFF", "#FFFFFF", "#FFC20E", "#7CD0FF", "zig", "#F6F7FB", "#10264D", "", "")
    }
  };
  /* Half of these clubs changed their shirts in the middle of the ten years. The machine shows the look above, a man wears what his club wore in his season: Isiah Thomas never had a teal shirt.
     [last season of that look, the look], the oldest first; whoever came later wears the one of the ten years. (Years from the clubs' own pages and the papers, December 2026.) */
  const WORN = {
    nba:{
      "CLE 1990":[[1994, nba("Cleveland", "Cavaliers", "CLEVELAND", "#1D4FA3", "#F2641F", "#FFFFFF", "#FFFFFF", "#F2641F", "#7CA8FF", "panel", "vee", "flat")]],
      "DEN 1990":[[1993, nba("Denver", "Nuggets", "DENVER", "#1B3C8F", "#F5B51E", "#D8362F", "#FFFFFF", "#0E6B4A", "#FFD866", "hoops", "round", "flat")]],
      "DET 1990":[[1996, nba("Detroit", "Pistons", "DETROIT", "#1746B0", "#D0142C", "#FFFFFF", "#FFFFFF", "#D0142C", "#6C8CFF", "panel", "vee", "flat")]],
      "HOU 1990":[[1995, nba("Houston", "Rockets", "HOUSTON", "#D0142C", "#FFC72C", "#FFFFFF", "#FFC72C", "", "#FF6B6B", "rail", "vee", "flat")]],
      "MIN 1990":[[1996, nba("Minnesota", "Timberwolves", "MINNESOTA", "#1C58A6", "#1E8A4C", "#C4CED4", "#FFFFFF", "#0D3A78", "#6CB0FF", "panel", "vee", "flat")]],
      "NJ 1990":[[1997, "NJ 1990"], [1999, "NJ"]],
      "GS 1990":[[1997, "GS 1990"], [1999, "GS 2000"]],
      "PHI 1990":[[1997, nba("Philadelphia", "76ers", "SIXERS", "#CE1230", "#1D4BB0", "#FFFFFF", "#FFFFFF", "#1D4BB0", "#FF6B80", "panel", "vee", "flat")]],
      "SAC 1990":[[1994, nba("Sacramento", "Kings", "KINGS", "#1D50AE", "#D0142C", "#FFFFFF", "#FFFFFF", "#D0142C", "#7CA8FF", "rail", "vee", "flat")]],
      "SEA 1990":[[1995, "SEA"]],
      "UTAH 1990":[[1996, nba("Utah", "Jazz", "UTAH", "#4B2A8C", "#F5B51E", "#0E7A4C", "#FFFFFF", "#24104F", "#B79CFF", "panel", "vee", "flat")]]
    },
    nfl:{
      "DEN 1990":[[1996, "DEN 1990"], [1999, "DEN 2000"]],
      "NYJ 1990":[[1997, "NYJ 1990"], [1999, "NYJ 2000"]],
      "PHI 1990":[[1995, "PHI 1990"], [1999, "PHI"]],
      "TB 1990":[[1996, "TB 1990"], [1999, "TB"]]
    }
  };
  const seen = new Map(), dressed = new Map();
  /* the club in the look of that very season: T again, with other colors when it changed on the way */
  function worn(m, T){
    const row = (WORN[T.lg][T.k + " " + T.d] || []).find(x => m.y <= x[0]); if (!row || row[1] === T.k + " " + T.d) return T; const key = T.lg + T.k + T.d + row[0]; if (dressed.has(key)) return dressed.get(key);
    const old = typeof row[1] === "string" ? OLD[T.lg][row[1]] : row[1], c = old ? Object.assign({k:T.k}, old) : ART.team(row[1], T.lg), W = Object.assign({}, T, {art:old ? c : row[1], c1:c.c1, c2:c.c2, c3:c.c3, n:c.n, o:c.o, g:c.g}); dressed.set(key, W); return W;
  }
  function team(t, d, lg){
    const key = lg + t + d; if (seen.has(key)) return seen.get(key);
    const o = OLD[lg][t + " " + d] || OLD[lg][t], c = o ? Object.assign({k:t}, o) : ART.team(t, lg), years = "'" + String(d).slice(2) + "s";
    const T = {k:t, d, lg, city:c.city, nick:c.nick, years, name:years + " " + c.nick, full:d + "s " + (c.city === c.nick ? c.city : c.city + " " + c.nick), art:o ? c : t, c1:c.c1, c2:c.c2, c3:c.c3, n:c.n, o:c.o, g:c.g}; seen.set(key, T); return T;
  }
  const when = m => m.y > new Date().getFullYear() ? "Now" : String(m.y);      /* a season goes by the year it ends: the one that is on in December would be next year */
  const last = m => { const p = m.n.replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, "").split(" "); return p.length > 1 ? p.slice(1).join(" ") : p[0]; }, year = m => "'" + String(m.y).slice(2);
  const shirt = (m, T0) => { const T = worn(m, T0); return m.w === "DEF" ? ART.mark(T.art, T.lg) : ART.jersey(T.art, year(m), T.lg, last(m)); };
  const mark = T => ART.mark(T.art, T.lg);
  const one = n => Number(n).toFixed(1), big = n => Number(n).toLocaleString("en-US");
  function facts(m, lg){
    const f = m.f; if (lg === "nba") return [[one(f[0]), "PTS", "points"], [one(f[1]), "REB", "rebounds"], [one(f[2]), "AST", "assists"], [one(f[3]), "STL", "steals"], [one(f[4]), "BLK", "blocks"], [one(f[5]), "3PT", "threes made"]];
    return m.w === "QB" ? [[big(f[0]), "YDS", "passing yards"], [f[1], "TD", "touchdown passes"], [f[2], "INT", "interceptions"], [one(f[3]), "RTG", "passer rating"], [big(f[4]), "RUSH", "rushing yards"]] : m.w === "RB" ? [[big(f[0]), "RUSH", "rushing yards"], [f[1], "TD", "rushing touchdowns"], [big(f[2]), "REC", "receiving yards"]] :
      m.w === "DEF" ? [[one(f[0]), "ALLOWED", "points allowed a game"], [f[1], "WON", "games won"], [f[2], "LOST", "games lost"]] : [[big(f[1]), "YDS", "receiving yards"], [f[2], "TD", "touchdowns"], [f[0], "REC", "catches"]];
  }
  /* ---------- small things ---------- */
  const {h, btn} = window.AR || {}, NS = "http://www.w3.org/2000/svg", el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; };
  const snd = (k, q) => { try { AR.snd(k, q); } catch (_) {} }, buzz = x => { try { AR.buzz(x); } catch (_) {} }, wait = ms => new Promise(ok => setTimeout(ok, ms));
  const draw = (vb, cls, inner) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", vb); s.setAttribute("class", cls); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.innerHTML = inner; return s; };      /* only our own drawings go in here */
  const pick = (r, l) => l[Math.floor(r() * l.length) % l.length];
  /* a club color that white words can be read on: the Lakers' gold can not, their purple can */
  const pale = c => { const n = parseInt(String(c).slice(1), 16); return (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 > 140; }, dark = T => [T.c1, T.c2, T.c3].find(c => /^#[\da-f]{6}$/i.test(c) && !pale(c)) || "#22308F";
  if (!document.querySelector('link[href*="perfect-show.css"]')){ const l = el("link"); l.rel = "stylesheet"; l.href = "/perfect-show.css"; document.head.append(l); }

  /* what a real club was called that very year */
  function called(t, y, lg){
    if (lg === "nba"){ if (t === "WSH") return y < 1998 ? "Bullets" : "Wizards"; if (t === "CHA") return y > 2004 && y < 2015 ? "Bobcats" : "Hornets"; if (t === "NO") return y < 2014 ? "Hornets" : "Pelicans"; if (t === "SEA") return "Sonics"; }
    else if (t === "WSH") return y < 2022 ? "Washington" : "Commanders"; else if (t === "TEN" && y < 1999) return "Oilers";
    return team(t, Math.floor(y / 10) * 10, lg).nick;
  }

  /* ---------- why a game was lost: the game's own story, never history. The bar that lost it decides what is said ---------- */
  function loss(D, seed, R, i){
    const g = R.games[i], m = g.star, r = PB.dice("why " + D.lg + " " + seed + " " + i), f = m.f, n = m.n, up = (v, lo, a, b) => Math.max(lo, Math.round(v * (a + (b - a) * r())));
    const who = "'" + String(m.y).slice(2) + " " + called(g.opp.t, m.y, D.lg); let did, why;
    if (D.lg === "nba"){
      const pts = Math.min(g.them - 40, up(f[0], 19, 1.28, 1.7)), k = g.why;
      if (k === 1 && f[2] >= 3){ did = n + " had " + up(f[2], 9, 1.4, 2) + " assists."; why = pick(r, ["Your ball never moved.", "Your guys forgot how to pass.", "Nobody on your side shares."]); }
      else if (k === 2 && f[1] >= 4){ did = n + " grabbed " + up(f[1], 12, 1.4, 1.9) + " boards."; why = pick(r, ["You got the leftovers.", "You never got the ball back.", "Your side stopped jumping."]); }
      else if (k === 3 && f[4] >= 1.2){ did = n + " blocked " + up(f[4], 4, 1.7, 2.6) + " shots."; why = pick(r, ["You blocked none.", "Your side let everything in.", "Nobody plays defense on your team."]); }
      else if (k === 3){ did = n + " had " + pts + "."; why = pick(r, ["Nobody stopped him.", "Nobody even tried to stop him.", "Your defense said hello and goodbye."]); }
      else if (k === 4 && f[5] >= .6){ did = n + " hit " + up(f[5], 4, 1.9, 3) + " threes."; why = pick(r, ["You hit one.", "Your side can not shoot from there.", "You answered with twos."]); }
      else { did = n + " had " + pts + "."; why = pick(r, k === 0 ? ["You ran out of points.", "You could not keep up.", "Your side had no answer."] : k === 1 ? ["Your ball never moved."] : k === 2 ? ["You never got the ball back."] : ["He shot from everywhere."]); }
    } else {
      const k = g.why, y = v => Math.max(1, v / 17);
      const td = Math.floor(g.them / 7); if (m.w === "QB" && k === 4 && td > 1){ did = n + " threw " + Math.min(5, td) + " touchdowns."; why = pick(r, ["Your defense watched.", "Your defense was still on the bus.", "Nobody on your side tackled."]); }
      else if (m.w === "QB" && k === 1){ did = n + " ran all over you."; why = "You could not run at all."; }
      else if (m.w === "QB"){ did = n + " threw for " + up(y(f[0]), 268, 1.25, 1.75) + " yards."; why = pick(r, k === 3 ? ["You could not find the end zone."] : k === 4 ? ["Your defense watched."] : ["Yours did not.", "Your passes hit the grass."]); }
      else if (m.w === "RB"){ did = n + " ran for " + up(y(f[0]), 112, 1.5, 2.3) + " yards."; why = pick(r, k === 3 ? ["You could not find the end zone."] : k === 4 ? ["Your defense waved him by."] : ["You could not run at all.", "Your run game stayed home."]); }
      else if (k === 3 && td > 1){ did = n + " scored " + (td === 2 ? "twice." : "three times."); why = "You could not find the end zone."; }
      else { did = n + " caught " + (7 + Math.floor(r() * 6)) + " for " + up(y(f[1]), 104, 1.6, 2.4) + "."; why = pick(r, k === 3 ? ["You could not find the end zone."] : k === 4 ? ["Your defense lost him."] : ["Your guys dropped theirs.", "Nobody on your side was open."]); }
    }
    return {who, star:m, team:worn(m, team(g.opp.t, g.opp.d, D.lg)), did, why, line:did + " " + why};
  }

  /* ---------- what to say about a record ---------- */
  const NBA_SAY = [
    [82, "perfect", ["Perfect season", "Nobody. Ever.", "Undefeated"], ["Nobody has ever done that. Not even close.", "The best real team ever still lost 9 times. You lost none.", "82 games. 82 wins. Frame it."]],
    [81, "great", ["One. Single. Loss.", "So close it hurts", "One bad night"], ["You will think about that one game forever.", "81 wins and you are still mad. We get it.", "One night off. That is all it was."]],
    [79, "great", ["So close it hurts", "Almost perfect", "Scary good"], ["Nobody real has ever won that many. Still not perfect.", "The best real team ever won 73. You are way past them."]],
    [74, "great", ["Best team ever", "History? Beaten.", "Too good"], ["The 2016 Warriors won 73. You won more.", "The best real team ever won 73. You passed them."]],
    [73, "great", ["Tied for the best ever"], ["Same record as the 2016 Warriors. No real team won more."]],
    [70, "great", ["Rent free", "They fear you", "Monster team"], ["Only the 2016 Warriors won more than 72.", "Somewhere a sports bar is naming a burger after you."]],
    [65, "great", ["Title or bust", "The team to beat", "Big trouble for them"], ["That is a parade kind of year.", "People book flights to see this team."]],
    [58, "good", ["Real problem", "Top seed stuff", "Serious team"], ["The other coaches do not sleep.", "One more good pick and it gets scary."]],
    [50, "good", ["Fifty is fifty", "Good. Not scary.", "Solid work"], ["A good year. Nobody puts up a statue for it.", "The chat will nod. Then they will try to beat it."]],
    [42, "ok", ["Better than half", "Pretty okay", "You made it"], ["More wins than losses. Your mom is proud.", "Good enough for round one. And out."]],
    [41, "ok", ["Exactly half"], ["41 and 41. The most average team on earth."]],
    [33, "ok", ["Not it", "Kind of mid", "Close to okay"], ["You were in every game. Then the game ended.", "Fun team. Do not check the standings."]],
    [25, "bad", ["Rough one", "Long winter", "Oof"], ["The bus rides home were very quiet.", "The mascot asked for a trade."]],
    [16, "bad", ["Thoughts and prayers", "Pain", "Who picked this?"], ["The fans wear bags now. Nice bags, though.", "Your best play was the final horn."]],
    [11, "awful", ["Call for help", "The chat saw this", "Yikes"], ["The team plane left without you.", "Even the hot dog guy went home early."]],
    [10, "awful", ["Tied for the worst"], ["Same record as the 2016 76ers. The worst full season since 1990."]],
    [1, "awful", ["Worse than the worst", "A real disaster", "Wow. Just wow."], ["The worst real team since 1990 still won 10.", "Hide your phone. The chat is coming.", "Scientists want to study this team."]],
    [0, "awful", ["Perfectly bad"], ["No wins at all. That is also a kind of perfect."]]];
  const NFL_SAY = [
    [17, "perfect", ["Perfect season", "Nobody. Ever.", "Undefeated"], ["Nobody has ever gone 17 and 0. You just did.", "Only the 1972 Dolphins won every game. Move over."]],
    [16, "great", ["One. Single. Loss.", "So close it hurts"], ["The 2007 Patriots know how one loss feels.", "One bad Sunday. You will think about it all summer."]],
    [15, "great", ["Scary good", "Almost perfect"], ["Two losses all year. You know exactly which two."]],
    [13, "great", ["The team to beat", "Top seed stuff"], ["Home games all winter. Bring a coat.", "The other coaches do not sleep."]],
    [11, "good", ["Real problem", "Serious team"], ["Nobody wants to play you in January.", "One more good pick and it gets scary."]],
    [9, "ok", ["Better than half", "Just enough"], ["More wins than losses. Your mom is proud.", "In the hunt. That is what they call it on TV."]],
    [7, "ok", ["Kind of mid", "Not it"], ["Fun team. Do not check the standings.", "You were in every game. Then the game ended."]],
    [4, "bad", ["Rough one", "Long winter", "Oof"], ["The fans wear bags now. Nice bags, though.", "The mascot asked for a trade."]],
    [1, "awful", ["Call for help", "Thoughts and prayers", "Who picked this?"], ["Hide your phone. The chat is coming.", "Your best play was the coin toss."]],
    [0, "awful", ["Perfectly bad"], ["17 weeks. 17 losses. That is also a kind of perfect."]]];
  function words(D, R, seed){
    const nba = D.lg === "nba", w = R.w, row = (nba ? NBA_SAY : NFL_SAY).find(x => w >= x[0]), r = PB.dice("say " + D.lg + " " + seed + " " + w), title = pick(r, row[2]); let line = pick(r, row[3]);
    const same = (D.same || {})[w]; if (same && same.length && !(nba && (w === 73 || w === 10)) && r() < (nba && w >= 70 ? 1 : .62)){ const [y, t] = pick(r, same), nick = called(t, y, D.lg), n = "the " + y + " " + nick + (nick === "Washington" ? " team" : ""), tail = row[1] === "great" ? ["Good company.", "That was a real team, too.", ""] : row[1] === "good" ? ["Not bad company.", "They were real.", ""] : row[1] === "ok" ? ["Remember them? Nobody does.", "They went home early, too.", ""] : ["They had a long year, too.", "Send them a card.", "You two should talk."]; line = ("Same record as " + n + ". " + pick(r, tail)).trim(); }
    return {title, line, tone:row[1]};
  }

  /* ---------- the season plays out ---------- */
  const MONTHS = [["Oct", "October", 5], ["Nov", "November", 15], ["Dec", "December", 14], ["Jan", "January", 16], ["Feb", "February", 12], ["Mar", "March", 15], ["Apr", "April", 5]];
  const FLAME = '<path class="ps-f1" d="M52 2C56 26 82 38 87 68 92 98 73 118 50 118 27 118 8 98 14 68 17 53 27 48 29 34 37 40 40 48 40 56 48 46 54 26 52 2Z"/><path class="ps-f2" d="M51 34C54 52 73 60 75 82 77 104 66 117 50 117 34 117 23 104 26 84 28 74 35 70 37 60 42 65 43 70 43 75 49 67 53 52 51 34Z"/><path class="ps-f3" d="M51 66C53 78 63 84 63 97 63 109 58 116 50 116 42 116 37 109 38 99 39 92 43 89 45 83 48 86 48 89 48 92 51 87 53 78 51 66Z"/>';
  const WEED = '<g fill="none" stroke-linecap="round">' + Array.from({length:15}, (_, i) => '<ellipse cx="' + (50 + (i * 5) % 7 - 3) + '" cy="' + (50 + (i * 3) % 7 - 3) + '" rx="' + (45 - (i * 7) % 12) + '" ry="' + (13 + (i * 11) % 27) + '" transform="rotate(' + i * 37 + ' 50 50)" stroke="' + ["#6B4318", "#B57C38", "#E0B26A"][i % 3] + '" stroke-width="' + (i % 3 ? 2.6 : 4) + '" stroke-dasharray="' + (34 + (i * 13) % 40) + ' 7"/>').join("") + '</g>';      /* a tumbleweed, for a season nobody came to see */
  const CRACK = '<path d="M80 25L68 19 58 21 40 11 22 12-2 4M80 25L83 14 78 7 82-2M80 25L91 20 102 23M80 25L88 36 86 47 95 60 93 74 102 86M80 25L73 37 76 50 66 66 69 82 60 102M80 25L62 30 47 27 30 38 14 36-2 44M80 25L70 32 60 47 42 56 36 72 20 84 16 102M58 21L52 30M86 47L78 53 80 64M66 66L54 70 50 84M42 56L30 54M83 14L92 9 96-2"/>';
  function wheel(cls, max){      /* one big number that rolls like a score board: two windows, the zero in front stays dim */
    const strip = (n, f) => { const s = el("span", "ps-strip"); for (let i = 0; i <= n; i++) s.append(el("i", null, String(f(i)))); return s; }, tens = strip(Math.floor(max / 10), i => i), ones = strip(max, i => i % 10), n = h("div", "ps-num " + cls, h("span", "ps-win is-zero", tens), h("span", "ps-win", ones));
    return {n, set(v, ms){ n.style.setProperty("--ms", (ms === undefined ? 180 : ms) + "ms"); tens.style.setProperty("--i", Math.floor(v / 10)); ones.style.setProperty("--i", v); n.firstChild.classList.toggle("is-zero", v < 10); }};
  }
  let halt = null;      /* PS.stop(): somebody left while the season was on. The show goes away at once and says nothing more */
  async function play(node, o){
    if (halt) halt(); const {D, seed, men, R} = o, lg = D.lg, nba = lg === "nba", N = R.games.length, calm = AR.CALM.matches, G = R.games, W = words(D, R, seed);
    let skip = false, cut = false, gone = false, wake = null, w = 0, l = 0, run = 0, firstAt = -1; const nap = ms => skip || gone || ms <= 0 ? Promise.resolve() : new Promise(ok => { const t = setTimeout(done, ms); function done(){ clearTimeout(t); wake = null; ok(); } wake = done; });
    /* the parts */
    const T = G.map(g => team(g.opp.t, g.opp.d, lg)), seats = PB.seat(D, men) || men.map((_, i) => i), five = seats.map(i => men[i]), mine = five.map(m => team(D.boards[m.i].t, D.boards[m.i].d, lg));
    const A = wheel("ps-num--w", N), B = wheel("ps-num--l", N), fire = h("div", "ps-fire", ...[0, 1, 2, 3, 4].map(() => draw("0 0 100 120", "ps-flame", FLAME))), when = el("b", "ps-when", nba ? "October" : "Week 1"), by = btn("Skip", "btn btn--ghost btn--small ps-skip", () => { skip = true; if (wake) wake(); });
    const tag = h("span", "ps-live", el("i", "livedot"), "Live"), chip = el("p", "ps-run", nba ? "Tip off" : "Kickoff"), rec = h("div", "ps-rec", h("div", "ps-plate ps-plate--w", fire, A.n, el("small", null, "Won")), el("em", "ps-and", "and"), h("div", "ps-plate ps-plate--l", B.n, el("small", null, "Lost")));
    const ball = el("span", "ps-now__m"), foe = el("b", "ps-now__t", ""), them = el("i", "n", ""), us = el("i", "n", ""), now = h("div", "ps-now", h("div", "ps-now__foe", ball, foe, them), h("div", "ps-now__us", us, el("b", "ps-now__t", "You")));
    const cells = [], cal = h("div", nba ? "ps-cal" : "ps-weeks");
    if (nba) MONTHS.forEach(([s, , n]) => { const row = h("div", "ps-mon", el("small", null, s)); for (let i = 0; i < n; i++){ const c = el("i"); cells.push(c); row.append(c); } cal.append(row); });
    else { G.forEach((g, i) => { const c = h("div", "ps-wk", h("small", null, el("span", null, "Week "), String(i + 1)), h("span", "ps-wk__m", mark(T[i])), h("span", "ps-wk__s n", el("b", null, String(g.us)), el("i", null, String(g.them)))); cells.push(c); cal.append(c); }); cal.append(h("div", "ps-wk ps-wk--cup", STK.trophy())); }
    const crew = h("div", "ps-five ps-five--" + five.length, ...five.map((m, i) => h("div", "ps-man", h("span", "ps-man__a", shirt(m, mine[i])), AR.big("ps-nm", m.w === "DEF" ? mine[i].nick : last(m)))));
    /* where the losses come from: five small bars under the score, on screens that have the room. Every loss lands on the bar that was too short. Not without numbers: there it stays a secret until the end */
    const holes = [0, 0, 0, 0, 0], pits = o.blind ? null : h("ul", "ps-pits", ...D.bars.map((t, k) => { const i = el("i"), v = Math.max(3, Math.min(100, R.bars[k])); i.style.setProperty("--v", v + "%"); return h("li", R.bars[k] >= 100 || !R.by[k] ? "is-full" : R.bars[k] > 75 ? "is-near" : "is-low", el("small", null, t === "Touchdowns" ? "TDs" : t), i, el("b", "n")); })); if (pits) pits.setAttribute("aria-hidden", "true");
    const drop = k => { holes[k]++; if (!pits || k === null || !pits.children[k]) return; const n = pits.children[k]; n.lastChild.textContent = holes[k] + " lost"; if (calm) return; n.classList.remove("is-hit"); void n.offsetWidth; n.classList.add("is-hit"); };
    const say = el("p", "ps-say"), hit = el("div", "ps-hit"), end = el("div", "ps-end"), fin = el("div", "ps-fin"), live = el("p", "sr"); live.setAttribute("role", "status"); hit.hidden = end.hidden = say.hidden = fin.hidden = true;
    const box = h("section", "ps-show ps-show--" + lg + (calm ? " is-calm" : ""), h("div", "ps-bg", nba ? ART.court() : ART.field()), el("div", "ps-dim"), h("header", "ps-top", tag, when, by), h("div", "ps-board", rec, h("div", "ps-under", chip, now, fin, pits, say)), cal, crew, hit, end, live); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "The season"); box.tabIndex = -1;
    document.body.append(box); document.documentElement.classList.add("ps-on"); const keys = e => { if (e.key === "Escape"){ skip = true; if (wake) wake(); } else if (e.key === "Tab"){ e.preventDefault(); by.focus(); } }; addEventListener("keydown", keys); box.focus({preventScroll:true});
    const balls = T.map(t => mark(t)), month = i => { let a = 0; for (const m of MONTHS){ a += m[2]; if (i < a) return m[1]; } return "April"; };
    /* nobody looks: the season waits. A phone that was put away for a minute goes on where it was */
    const awake = () => !document.hidden || skip || gone ? Promise.resolve() : new Promise(ok => { const f = () => { if (document.hidden && !gone) return; document.removeEventListener("visibilitychange", f); ok(); }; document.addEventListener("visibilitychange", f); });
    const over = () => { if (halt === leave) halt = null; removeEventListener("keydown", keys); document.documentElement.classList.remove("ps-on"); box.classList.add("is-off"); if (gone) return box.remove(); const off = () => box.remove(); let t = setTimeout(off, 480); box.addEventListener("pointerdown", e => { if (e.clientY < 96){ clearTimeout(t); t = setTimeout(off, 420); } }); };      /* it stays a moment longer than it can be seen: whoever hammers on Skip must not hit "Log in" behind it */
    const leave = () => { gone = skip = true; if (wake) wake(); over(); }; halt = leave;
    const hop = (i, up, ms) => { if (calm) return; const n = crew.children[i]; if (n && n.animate) n.animate(up ? [{transform:"none"}, {transform:"translateY(-16px) rotate(" + (i % 2 ? 4 : -4) + "deg)", offset:.4}, {transform:"none"}] : [{transform:"none"}, {transform:"translateY(9px) scale(1.05,.86)", offset:.35}, {transform:"none"}], {duration:ms, easing:"ease-out"}); };
    const tell = (t, bad) => { say.hidden = false; say.textContent = t; say.className = "ps-say" + (bad ? " is-bad" : ""); if (!calm){ say.classList.remove("is-in"); void say.offsetWidth; } say.classList.add("is-in"); clearTimeout(tell.t); tell.t = setTimeout(() => { say.classList.remove("is-in"); }, 900); };

    /* one game: the result lands */
    let shown = 0;
    function land(i, ms){
      const g = G[i], c = cells[i], slow = ms > 100, t = performance.now(); g.w ? (w++, run++) : (l++, run = 0, drop(g.why)); A.set(w, Math.min(260, ms)); B.set(l, 200);
      c.classList.add(g.w ? "is-w" : "is-l"); if (slow || t - shown > 95 || i === N - 1){ shown = t; ball.replaceChildren(balls[i]); foe.textContent = "'" + String(g.star.y).slice(2) + " " + called(g.opp.t, g.star.y, lg); foe.classList.toggle("is-long", foe.textContent.length > 10); them.textContent = g.them; us.textContent = g.us; now.style.setProperty("--c", dark(T[i])); now.className = "ps-now is-on " + (g.w ? "is-w" : "is-l"); when.textContent = nba ? month(i) : "Week " + (i + 1); }
      box.style.setProperty("--f", Math.min(1, run / (nba ? 60 : 15)).toFixed(3)); fire.classList.toggle("is-lit", run > 2); chip.textContent = !l && i < N - 1 && N - i <= (nba ? 11 : 5) ? N - i - 1 + " to go" : run > 1 ? run + " in a row" : g.w ? "One win" : l === 1 ? "First loss" : "Ouch"; chip.classList.toggle("is-hot", run > (nba ? 9 : 4));
      if (g.w) for (let k = 0; k < (slow ? five.length : 1); k++) hop(slow ? k : i % five.length, true, Math.max(220, Math.min(420, ms * 1.4))); else five.forEach((_, k) => hop(k, false, 360));
      if (g.w){ if (slow || i % 2 === 0) snd("tick", {pitch:.7 + Math.min(1.1, run / N * 1.4), vol:.55}); } else snd("stamp", {vol:l === 1 ? 1 : .45});
    }
    const NEWS = nba ? {7:"Okay then.", 21:"Somebody call the papers.", 41:"Halfway. Still perfect.", 59:"Do not breathe.", 73:"73. As many as anybody ever won.", 77:"Nobody look at them.", 80:"Two more. Just two."} : {4:"Okay then.", 7:"Somebody call the papers.", 10:"Do not breathe.", 13:"Four to go. Still perfect.", 15:"Two more. Just two."};
    const pace = i => { const left = N - i; if (nba) return !l && left <= 10 ? [1050, 620, 460, 380, 320, 280, 250, 225, 205, 190][left - 1] : i < 10 ? [420, 300, 230, 180, 140, 115, 95, 80, 70, 60][i] : left <= 4 ? [300, 190, 130, 90][left - 1] : 41; return !l && left <= 4 ? [1100, 700, 560, 480][left - 1] : i < 4 ? [600, 460, 400, 350][i] : 300; };

    /* the whole thing at once: for whoever skips, and at the end */
    const rest = () => { for (let i = w + l; i < N; i++){ const g = G[i]; if (g.w) w++; else { l++; holes[g.why]++; } cells[i].classList.add(g.w ? "is-w" : "is-l"); } A.set(w, 300); B.set(l, 300); when.textContent = "Final"; now.classList.remove("is-on"); fire.classList.remove("is-lit"); if (pits) holes.forEach((n, k) => { if (n) pits.children[k].lastChild.textContent = n + " lost"; }); };

    try {
      snd("whistle"); buzz(20); await nap(calm ? 300 : 700); let due = performance.now();
      if (calm){ for (let i = 0; i < N && !skip; i++){ if (document.hidden) await awake(); if (skip) break; const first = !G[i].w && !l; land(i, 200); if (first){ firstAt = i; await hurt(i); } if (nba ? i % 12 === 11 : true) await nap(nba ? 420 : 240); } }
      else for (let i = 0; i < N && !skip; i++){
        if (document.hidden){ await awake(); due = performance.now(); if (skip) break; } const ms = pace(i); due += ms; if (due < performance.now() - 200) due = performance.now(); if (!l && i === N - 1){ box.classList.add("is-tense"); tell("One more."); snd("tick", {pitch:.5}); } else if (!l && N - i <= (nba ? 10 : 4)) box.classList.add("is-tense");
        await nap(due - performance.now()); if (skip) break; const first = !G[i].w && !l; land(i, ms); if (first){ firstAt = i; box.classList.remove("is-tense"); await hurt(i); due = performance.now(); } else if (!l && NEWS[w]){ tell(NEWS[w]); if (nba ? w === 41 || w === 73 : w === 9) snd("crowd", {vol:.5}); } else if (!w && (l === 5 || l === 10)) tell(l + " games. No wins yet.", true);
      }
      if (gone) return {skipped:true, left:true}; cut = skip; if (skip) rest(); box.classList.remove("is-tense"); hit.hidden = true; await finish();
    } finally { if (!gone) over(); }
    return {skipped:cut};

    /* the first loss stops everything */
    async function hurt(i){
      say.classList.remove("is-in"); say.hidden = true; const x = loss(D, seed, R, i), g = G[i], left = N - 1 - i, n = h("div", "ps-hit__in", h("div", "ps-hit__s", shirt(x.star, x.team)), h("div", "ps-hit__t", h("p", "ps-hit__k", el("em", null, "Loss 1"), left < (nba ? 10 : 4) ? left ? "with " + left + " to go" : "in the last game" : i > 1 ? "after " + i + " wins" : i ? "in game two" : "in game one"), AR.big("ps-hit__w", x.who), el("b", null, x.did), el("p", null, x.why)), h("div", "ps-hit__n n", el("small", null, "You"), String(g.us), el("i", null, "to"), String(g.them)));
      const crack = draw("0 0 100 100", "ps-crack", CRACK); crack.setAttribute("preserveAspectRatio", "none"); hit.replaceChildren(n, crack); hit.style.setProperty("--c", x.team.c1); hit.hidden = false; box.classList.add("is-hurt"); snd("lose"); buzz([60, 40, 90]); live.textContent = "Loss 1, game " + (i + 1) + ". " + x.who + ". " + x.line; await nap(calm ? 2400 : 2000); hit.classList.add("is-off"); box.classList.remove("is-hurt"); await nap(200); hit.hidden = true; hit.classList.remove("is-off");
    }
    async function finish(){
      const perfect = R.l === 0, bad = W.tone === "bad" || W.tone === "awful"; live.textContent = "Final record: " + R.w + " and " + R.l + ". " + W.title + "."; when.textContent = nba ? "82 games" : "17 weeks"; tag.replaceChildren("Final"); tag.classList.add("is-over"); by.textContent = "Go on"; fire.classList.remove("is-lit"); say.hidden = true; box.classList.add("is-final", "is-" + W.tone);
      if (perfect){
        end.replaceChildren(h("div", "ps-gold", el("i", "ps-rays"), h("span", "ps-gold__c", STK.trophy()), h("strong", null, el("b", "n", String(R.w)), el("i", null, "and"), el("b", "n", "0")), el("em", null, "Perfect season"), el("p", null, W.line), h("div", "ps-gold__five", ...five.map((m, i) => h("span", null, shirt(m, mine[i]), AR.big("ps-nm", m.w === "DEF" ? mine[i].nick : last(m))))), el("small", "ps-gold__go", "Tap to go on"))); end.hidden = false; snd("boom"); snd("win"); snd("crowd"); buzz([40, 40, 40, 40, 120]); const C = ["#FFE9A6", "#FFD25E", "#F5A81C", "#FFFFFF", "#6C86FF"]; [0, 380, 900, 1500, 2300].forEach((t, i) => setTimeout(() => { if (box.isConnected) AR.confetti(i ? 110 : 190, C); }, t)); const t0 = performance.now(), tap = () => { if (performance.now() - t0 > 1300 && wake) wake(); }; end.addEventListener("click", tap);      /* the best moment there is: no hasty finger takes it away */ skip = false; await nap(calm ? 2600 : 5200); return;
      }
      snd(bad ? "lose" : "horn"); buzz(30); chip.hidden = now.hidden = true; fin.replaceChildren(AR.big("", W.title), el("p", null, W.line)); fin.hidden = false; if (bad){ box.classList.add("is-down"); if (!calm) crew.append(h("span", "ps-weed", draw("0 0 100 100", "", WEED))); } else five.forEach((_, k) => setTimeout(() => hop(k, true, 420), k * 70)); const fast = skip; skip = false; await nap(fast ? 700 : 1600);
    }
  }

  /* ---------- the picture for the chat ---------- */
  async function toImage(svg, w, hh){      /* an svg of ours as a picture that stands alone, with every part it points at packed inside */
    const need = new Map(), find = n => { for (const a of n.attributes) for (const m of a.value.matchAll(/(?:^|url\(["']?)#([\w-]+)/g)) if (!need.has(m[1])){ const t = document.getElementById(m[1]); if (t){ need.set(m[1], t); find(t); } } for (const c of n.children) find(c); };
    find(svg); const c = svg.cloneNode(true), defs = document.createElementNS(NS, "defs"); need.forEach(t => defs.append(t.cloneNode(true))); c.prepend(defs); c.setAttribute("width", w); c.setAttribute("height", hh); const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c)); await img.decode(); return img;
  }
  async function poster(o){
    const {D, seed, men, R} = o, nba = D.lg === "nba", W = 1080, c = el("canvas"); c.width = c.height = W; const x = c.getContext("2d"), say = words(D, R, seed), gold = R.l === 0;
    await Promise.all(["italic 900 100px Saira", "800 100px 'Saira Condensed'", "600 40px Sora"].map(f => document.fonts.load(f)));
    const sc = nba ? ART.court() : ART.field(); for (let i = 0; i < 40 && !sc.childNodes.length; i++) await wait(50); const down = say.tone === "bad" || say.tone === "awful"; x.fillStyle = "#050A2E"; x.fillRect(0, 0, W, W);
    if (gold){ const v = x.createRadialGradient(540, 330, 40, 540, 400, 900); [[0, "#FFCF4F"], [.45, "#DB8A0C"], [.8, "#7A3A00"], [1, "#3A1700"]].forEach(k => v.addColorStop(...k)); x.fillStyle = v; x.fillRect(0, 0, W, W); x.save(); x.translate(540, 330); const q = x.createRadialGradient(0, 0, 60, 0, 0, 820); q.addColorStop(0, "rgba(255,246,205,.5)"); q.addColorStop(1, "rgba(255,246,205,0)"); x.fillStyle = q; for (let i = 0; i < 20; i++){ const a0 = i / 20 * Math.PI * 2; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 1100, a0, a0 + .15); x.closePath(); x.fill(); } x.restore(); }
    else x.drawImage(await toImage(sc, 2300, 1294), -610, -40, 2300, 1294);
    const veil = (y0, y1, a, z) => { const v = x.createLinearGradient(0, y0, 0, y1); v.addColorStop(0, "rgba(5,10,46," + a + ")"); v.addColorStop(1, "rgba(5,10,46," + z + ")"); x.fillStyle = v; x.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); }; if (!gold){ x.fillStyle = "rgba(5,10,46,.86)"; x.fillRect(0, 0, W, 430); veil(430, 640, .86, .1); veil(700, 1080, .1, .92); if (down){ x.fillStyle = "rgba(96,8,20,.42)"; x.fillRect(0, 0, W, W); } const lamp = x.createRadialGradient(540, 300, 30, 540, 300, 620); lamp.addColorStop(0, down ? "rgba(255,90,77,.34)" : "rgba(92,124,255,.55)"); lamp.addColorStop(1, "rgba(60,87,243,0)"); x.fillStyle = lamp; x.fillRect(0, 0, W, 900); }
    const shade = on => { x.shadowColor = on ? "rgba(3,6,34,.75)" : "transparent"; x.shadowBlur = on ? 30 : 0; x.shadowOffsetY = on ? 14 : 0; }, rr = (X, Y, w, hh, q) => { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, hh, q); else x.rect(X, Y, w, hh); }, fit = (s, face, px, w) => { do { x.font = face.replace("$", px + "px"); px -= 2; } while (x.measureText(s).width > w && px > 16); return x.measureText(s).width; };
    const ink = (y0, y1) => { const v = x.createLinearGradient(0, y0, 0, y1); (gold ? ["#FFFFFF", "#FFF7DC", "#FFE08A"] : down ? ["#FFFFFF", "#FFE4E0", "#FF9A8D"] : ["#FFFFFF", "#EAF0FF", "#A9BAFF"]).forEach((k, i) => v.addColorStop(i / 2, k)); return v; };
    x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "italic 900 58px Saira"; x.fillText("EXILE.", W - 54, 96); x.textAlign = "left"; x.fillStyle = gold ? "#FFF3CF" : "#C9D5FF"; x.font = "600 34px Sora"; x.fillText((o.name ? o.name + "'s season" : "My season") + (o.day ? ", " + new Date(o.day + "T12:00:00Z").toLocaleDateString("en-US", {month:"short", day:"numeric", timeZone:"UTC"}) : "") + (o.blind ? ", no numbers" : ""), 56, 88);
    x.textAlign = "center"; shade(true); x.fillStyle = ink(130, 430); x.font = "800 380px 'Saira Condensed'"; const a = String(R.w), b = String(R.l), wa = x.measureText(a).width, wb = x.measureText(b).width; x.font = "italic 900 96px Saira"; const mid = x.measureText("AND").width, all = wa + wb + mid + 70, X0 = W / 2 - all / 2; x.textAlign = "left"; x.font = "800 380px 'Saira Condensed'"; x.fillText(a, X0, 420); x.fillText(b, X0 + wa + mid + 70, 420); x.font = "italic 900 96px Saira"; x.fillText("AND", X0 + wa + 32, 400); shade(false);
    x.textAlign = "center"; x.fillStyle = "#fff"; shade(true); fit(say.title.toUpperCase(), "italic 900 $ Saira", 92, 960); x.fillText(say.title.toUpperCase(), W / 2, 530); shade(false);
    const seats = PB.seat(D, men) || men.map((_, i) => i), five = seats.map(i => men[i]), n = five.length, cw = (W - 80) / n, pics = await Promise.all(five.map(m => { const T = team(D.boards[m.i].t, D.boards[m.i].d, D.lg); return toImage(shirt(m, T), 420, m.w === "DEF" ? 330 : 374); }));
    five.forEach((m, i) => { const X = 40 + cw * i + cw / 2, w = Math.min(230, cw * 1.14), hh = w * (m.w === "DEF" ? .78 : .89); x.save(); x.translate(X, 683 + (206 - hh) / 2); if (down) x.rotate((i % 2 ? -1 : 1) * (1.25 + .12 * (i % 3))); shade(true); x.drawImage(pics[i], -w / 2, -hh / 2, w, hh); shade(false); x.restore(); x.fillStyle = "#fff"; x.textAlign = "center"; const s = (m.w === "DEF" ? team(D.boards[m.i].t, D.boards[m.i].d, D.lg).nick : last(m)).toUpperCase(); fit(s, "800 $ 'Saira Condensed'", 38, cw - 12); x.fillText(s, X, 830); });
    D.bars.forEach((t, i) => { const X = 56 + i * 196, v = Math.min(100, R.bars[i]); x.fillStyle = gold ? "rgba(40,14,0,.45)" : "rgba(255,255,255,.16)"; rr(X, 872, 176, 18, 9); x.fill(); x.fillStyle = v >= 100 || gold ? "#45E7A2" : v >= 75 ? "#FFD25E" : "#FF5A4D"; rr(X, 872, Math.max(18, 176 * v / 100), 18, 9); x.fill(); x.fillStyle = gold ? "#FFF3CF" : "#C9D5FF"; x.textAlign = "left"; x.font = "600 24px Sora"; x.fillText(t, X, 922); });
    x.fillStyle = gold ? "rgba(40,14,0,.72)" : "rgba(4,8,38,.72)"; x.fillRect(0, 960, W, 120); x.fillStyle = "#fff"; x.textAlign = "left"; x.font = "italic 900 54px Saira"; x.fillText("SAME SPINS. BEAT IT.", 54, 1038); x.textAlign = "right"; x.fillStyle = "#C9D5FF"; x.font = "600 32px Sora"; x.fillText("joinexile.com/perfect", W - 54, 1034); return c;
  }
  window.PS = {team, worn, shirt, mark, last, year, when, facts, OLD, called, loss, words, play, stop:() => { if (halt) halt(); }, poster};
})();
