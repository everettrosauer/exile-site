/* What the loser has to do. One list for the wheel (/wheel), the hundred ideas (/punishments) and the stakes of a group (stakes-brain.js): a new one is written once, in here.
   The rule for every line: funny, free or cheap, done by a grown up without getting hurt, fired or arrested. No drinking, nothing about bodies, sex, politics or faith, and nobody outside the chat is put on the spot.
     PUN.all      [{k, lv, g, time, pub, i, pic, w, name, t, more}]
                  k     four letters made from the sentence. Links and rooms carry only these, so A SENTENCE THAT IS OUT THERE STAYS THE WAY IT IS: a new wording is a new idea
                  lv    "e" easy, "o" ouch, "l" legendary        g   where it stands on /punishments ("" only on the wheel), see PUN.KIND
                  time  "m" minutes, "d" a day, "w" a week, "s" a season        pub   somebody besides the chat sees it
                  i     its small icon (AR.INK)      pic   its picture (punish-art.js)      w   the words on the wheel      t   what comes after "Jake has to"
     PUN.page     the hundred of /punishments, in their order        PUN.wheel   the ones on the wheel
     PUN.by(k)    one of them        PUN.mark(text)   the four letters
     PUN.clean(text, n)   what somebody typed, tidied up: at most n letters, no dashes. "" for nothing, null for words nobody says at dinner
   No page in here, node reads it too: tools/site/punish.mjs writes the hundred into punishments.html, tests/stakes/brain.mjs looks that both say the same. */
(function(root){
  "use strict";
  const KIND = [
    ["chat", "In the group chat", "Nobody has to leave the couch."], ["home", "At home", "Loud, silly and over by bedtime."], ["out", "Outside", "Other people will look. That's the point."], ["work", "At work or school", "Everybody keeps their job."],
    ["week", "For one whole week", "Seven days is longer than it sounds."], ["season", "For a whole season", "So nobody ever tanks again."], ["day", "The famous ones", "They cost a whole day, and everybody talks about them for years."]];
  /* how bad, how long, seen by others (1), icon, picture, the words on the wheel, the sentence, and sometimes a line for the page */
  const L = {
    chat:[
      ["o", "m", 0, "live", "mic", "Anthem|voice note", "sing the anthem on a voice note, standing up, all of it"],
      ["e", "m", 0, "pen", "pen", "Haiku|recap", "recap the whole disaster as a haiku"],
      ["o", "m", 0, "tv", "cam", "Apology|video", "post an apology video: gray hoodie, plain wall, one very long sigh"],
      ["e", "m", 0, "cup", "cup", "Last place|speech", "give a thank you speech for last place, at least one minute long"],
      ["e", "m", 0, "chat", "chat", "Read it|out loud", "read every message the winner sent today out loud, with feeling"],
      ["e", "m", 0, "pen", "letter", "Sorry,|picks", "write a formal apology to every pick, by name"],
      ["e", "m", 0, "tv", "tv", "News|anchor", "read the final standings in a news anchor voice"],
      ["o", "m", 0, "tv", "cam", "Last place|ad", "film a 20 second commercial for last place"],
      ["e", "m", 0, "tv", "mic", "Post game|interview", "sit down for a post game interview and take all the blame"],
      ["e", "m", 0, "cup", "spoon", "Wooden|spoon", "pose with a wooden spoon like it is the trophy"],
      ["o", "m", 0, "live", "note", "Sing|the loss", "sing the picks that missed as a sad love song"],
      ["e", "m", 0, "star", "heart", "Be nice|to all", "send every friend in the group one real compliment"],
      ["e", "m", 0, "info", "book", "Bedtime|story", "tell the story of the worst pick like a bedtime story"],
      ["o", "d", 0, "star", "chat", "Only|emojis", "answer with nothing but emojis for one whole day"],
      ["e", "m", 0, "search", "poster", "Missing|poster", "make a missing poster for the picks that never showed up"],
      ["o", "m", 0, "star", "heart", "Love the|rival", "say three nice things about the rival team, with a straight face"],
      ["e", "d", 0, "live", "horn", "Town|crier", "announce every kickoff in the chat like a town crier, hear ye and all"],
      ["o", "m", 0, "back", "cam", "Slow motion|replay", "act out the worst pick in slow motion"],
      ["e", "m", 0, "tv", "cam", "Movie|trailer", "retell the loss in a movie trailer voice"],
      ["o", "w", 0, "chat", "chat", "Only|clichés", "answer every question with a sports cliché until Friday"]],
    home:[
      ["o", "m", 0, "tv", "board", "Ten|slides", "give the group ten slides on what went wrong, with charts and time for questions"],
      ["e", "m", 0, "live", "mic", "Sideline|reporter", "talk like a sideline reporter for one full hour"],
      ["e", "m", 0, "live", "shirt", "Laundry|play by play", "fold the laundry and call it play by play, on audio"],
      ["e", "d", 0, "cup", "pizza", "Buys|the pizza", "buy the pizza for the next watch party"],
      ["o", "d", 0, "tv", "tv", "Remote|control", "change the channel by hand for anybody who asks, one whole game"],
      ["o", "m", 0, "pen", "pen", "25|lines", "write \"I will not trust my gut\" 25 times, by hand"],
      ["o", "m", 1, "star", "note", "Halftime|show", "put on a halftime show at the next watch party, two minutes, full effort"],
      ["e", "m", 0, "cup", "crown", "Paper|crown", "make the winner a paper crown and hand it over in person"],
      ["e", "m", 1, "door", "horn", "Starting|lineup", "enter the next hangout like a starting lineup, music and all"],
      ["e", "m", 0, "home", "chair", "Museum|tour", "give a museum tour of the couch where the picks were made"],
      ["o", "d", 1, "cal", "board", "Dress like|a coach", "dress like a head coach for the next game, clipboard and all"],
      ["e", "d", 0, "home", "chair", "Worst|seat", "take the worst seat on the couch for the next game"],
      ["o", "m", 0, "bolt", "pirate", "Pirate|hour", "talk like a pirate for one full hour"],
      ["e", "m", 0, "search", "tv", "Nature|show", "narrate a friend like a nature show for five minutes"],
      ["o", "d", 1, "home", "whistle", "Towel|duty", "hand out towels and pep talks at halftime of the next watch party"],
      ["e", "d", 1, "users", "hand", "Raise|a hand", "raise a hand before talking at the next hangout"]],
    out:[
      ["o", "m", 1, "home", "sign", "Sidewalk|sign", "stand on a busy sidewalk for 30 minutes with a sign that says I came in last"],
      ["o", "m", 1, "link", "leash", "Walk|the ball", "take a football for a walk on a leash, once around the block"],
      ["e", "d", 1, "cup", "lemon", "Lemonade|stand", "run a lemonade stand in the driveway and give every cent to a good cause"],
      ["o", "d", 1, "info", "whistle", "Referee|lawn care", "mow the winner's lawn in a referee shirt and throw a flag on the weeds"],
      ["e", "d", 1, "star", "shirt", "Winner's|colors", "wear the winner's team colors on Sunday"],
      ["o", "m", 1, "users", "flag", "Parade|of one", "hold a parade for the winner with a flag, a drum and nobody else in it"],
      ["e", "m", 1, "bolt", "ball", "Ten field|goals", "kick ten field goals at the park, on video, and call every miss play by play"],
      ["o", "d", 1, "swap", "shirt", "Rival|colors", "wear the rival team's colors for one whole game"],
      ["e", "d", 1, "out", "bus", "Team|bus driver", "drive everybody to the next game with a captain's hat on and announce every stop"],
      ["o", "d", 1, "slip", "tag", "Last place|name tag", "wear a name tag that says Last Place at the next hangout"],
      ["e", "m", 1, "search", "board", "Grocery|scout", "do the groceries like a scout at the combine, clipboard and all, and grade the melons"],
      ["e", "d", 1, "gear", "bus", "Winner's|car wash", "wash the winner's car in full game gear, helmet on"]],
    work:[
      ["o", "w", 1, "slip", "lunch", "Cartoon|lunch box", "carry a cartoon lunch box to work or school for one week"],
      ["o", "d", 1, "star", "tie", "Ugly|tie day", "wear the ugliest tie the group can find for one whole day"],
      ["o", "d", 1, "swap", "shoe", "Two|shoes", "wear two different shoes all day and never bring it up"],
      ["e", "w", 1, "slip", "tag", "Desk|name plate", "put a name plate on the desk for one week: Assistant to the Champion"],
      ["o", "w", 1, "cup", "toilet", "Desk|trophy", "keep the last place trophy next to the keyboard for one week and tell the story when somebody asks"],
      ["e", "m", 1, "chat", "whistle", "Coach|speak", "answer \"How was your weekend?\" like a coach after a loss, once, with a straight face"],
      ["e", "d", 1, "info", "sign", "Reserved|for last", "eat lunch next to a little sign that says Reserved for last place"],
      ["e", "w", 1, "star", "poster", "Motivation|poster", "hang up a motivational poster of the worst pick for one week"],
      ["o", "m", 0, "pen", "letter", "The|resume", "write a resume with nothing but this season on it and sit through a fake job interview"],
      ["o", "d", 1, "slip", "board", "Giant|playbook", "carry a giant playbook around for a day and check it before every decision"],
      ["e", "d", 1, "star", "shirt", "Monday|colors", "wear the winner's colors on Monday, when nobody else is dressed for a game"],
      ["e", "w", 0, "cup", "mug", "Coffee|run", "bring a coffee to one friend from the group every morning until everybody had one"]],
    week:[
      ["e", "w", 0, "me", "tag", "New|nickname", "answer to a nickname the group picks for one whole week"],
      ["o", "w", 1, "me", "cone", "Traffic|cone", "use a traffic cone as a profile picture until Sunday"],
      ["e", "w", 0, "send", "sun", "Good|morning", "text the winner good morning every day this week"],
      ["o", "w", 1, "star", "heart", "Stick on|tattoo", "wear a stick on tattoo of the winner's name for one week. The kind that comes off in the shower"],
      ["e", "w", 0, "cal", "sun", "Weather|report", "post the weather in the chat every morning this week, like a pro"],
      ["o", "w", 0, "clock", "clock", "Fight song|alarm", "wake up to the fight song of the winner's team for one week"],
      ["o", "w", 1, "send", "phone", "Last place|hotline", "answer calls from friends with \"Last place, how may I help you\""],
      ["o", "w", 0, "lock", "tv", "Hands off|the remote", "keep both hands off the TV remote for one week and ask nicely for every channel"],
      ["o", "w", 0, "cup", "crown", "Your|greatness", "call the winner Your Greatness for three days"],
      ["o", "w", 0, "dice", "coin", "Coin flip|picks", "let a coin flip make every pick next week"],
      ["o", "w", 0, "star", "horn", "Fan club|president", "run the winner's fan club for one week, with one new fact a day and real passion"],
      ["o", "w", 1, "live", "phone", "Winner's|ringtone", "use a ringtone picked by the winner for one week"],
      ["o", "w", 0, "games", "cup", "Trophy|polisher", "tell the winner one new reason they are great, every day this week"],
      ["o", "w", 1, "clock", "clock", "Go|last", "go last at everything until Sunday, doors too"],
      ["o", "w", 0, "info", "book", "Team|quiz", "know ten facts about the winner's team by Sunday. There will be a quiz"]],
    season:[
      ["e", "s", 0, "me", "tag", "Team name|of shame", "play the whole next season under a team name the winner picks"],
      ["l", "s", 1, "out", "plate", "License|plate frame", "drive all season with a license plate frame that says Last Place"],
      ["l", "s", 1, "cup", "toilet", "Toilet|trophy", "keep a golden toilet trophy in the living room until somebody worse comes along"],
      ["o", "s", 0, "slip", "board", "League|intern", "be the intern of the league all season: rules, reminders, snacks and no vote"],
      ["l", "s", 1, "cal", "calendar", "Twelve month|calendar", "shoot a twelve month calendar, fully dressed, very serious, and print one for everybody"],
      ["o", "s", 0, "home", "pizza", "Draft day|host", "host the next draft, with food, chairs, a stage and a suit"],
      ["o", "s", 0, "swap", "coin", "Worst|draft spot", "take whatever draft spot is left next year, after everybody else has picked one"],
      ["l", "s", 1, "star", "ring", "Last place|ring", "wear the ugliest ring on earth to every draft, every party and every game of the league"],
      ["o", "s", 0, "gear", "dish", "Dish|duty", "do the dishes after every watch party until the next draft"],
      ["l", "s", 0, "slip", "letter", "League|newspaper", "write the league's newspaper every single week of the next season"],
      ["o", "s", 0, "live", "mic", "Anthem at|the draft", "open the next draft with the anthem, live, no music, everybody standing"],
      ["l", "s", 1, "home", "flag", "Winner's|flag", "fly the winner's flag from the window all season, also when it rains"]],
    day:[
      ["l", "d", 1, "clock", "pancake", "24 hours|in a diner", "spend 24 hours in a diner. Every pancake takes one hour off the clock", "Ask the diner first, stay out of the way and tip like a champion."],
      ["l", "d", 1, "live", "mic", "Open|mic night", "do five minutes of stand up at an open mic", "The group buys the whole front row and has to laugh at least once."],
      ["l", "d", 0, "pen", "book", "The practice|exam", "sit a full practice SAT on a Saturday morning and post the score", "Pencils down when the winner says so."],
      ["l", "d", 1, "home", "bench", "On the|bench", "sit on a park bench for four full quarters in uniform, ready to go in", "Nobody goes in. Bring a towel to wave."],
      ["l", "d", 1, "clock", "shoe", "The slow|5K", "walk a whole 5K in uniform, with a finish line held up by the group", "Walk. Nobody said run."],
      ["l", "d", 1, "out", "bus", "End of|the line", "ride one bus line from the first stop to the last and write a travel report", "Window seat, notebook, zero spoilers."],
      ["l", "d", 0, "tv", "popcorn", "Movie|marathon", "watch a whole movie series picked by the group in one day and pass a test about it", "The winner writes the test."],
      ["l", "d", 1, "send", "pancake", "Breakfast|delivery", "bring breakfast to every friend in one morning, in costume", "The costume is up to the group. Of course it is."],
      ["l", "d", 1, "tv", "cam", "The|documentary", "make a ten minute documentary about the lost season, with interviews and sad piano", "Premiere at the next watch party. Red carpet optional."],
      ["l", "d", 1, "bolt", "cone", "Combine|day", "go through a full scouting combine at the park: forty yards, cones, strange questions", "The group brings the stopwatch and the attitude."],
      ["l", "d", 1, "cup", "crown", "Butler|for a day", "be the winner's butler for one whole day, white gloves and all", "Very good, Your Greatness."],
      ["l", "d", 0, "live", "note", "One song|all day", "listen to one song all day long. The winner picks it, and it is not a good one", "By dinner it's a banger."],
      ["l", "d", 1, "star", "statue", "The|statue", "stand still as a statue of the winner for one hour, with a plaque", "Pigeons are part of the job."]],
    /* only on the wheel: the page has its hundred */
    "":[
      ["e", "m", 0, "bolt", "horn", "Locker room|speech", "give the group a locker room speech before Sunday"], ["e", "d", 0, "clock", "clock", "Back in|my day", "start every message with \"Back in my day\" until tomorrow"], ["e", "w", 0, "pen", "letter", "Yours|sincerely", "sign every text like a letter from 1892 for three days"],
      ["e", "d", 0, "me", "chat", "Third|person", "speak only in the third person for one evening"], ["e", "m", 0, "pen", "pen", "Draw the|winner", "draw a portrait of the winner and post it"], ["e", "m", 0, "bolt", "note", "Sings on|the call", "sing one full song on the next group call"],
      ["e", "m", 0, "slip", "board", "Report|card", "write a report card for every pick, with a note from the teacher"], ["e", "m", 0, "send", "letter", "Fan|mail", "write fan mail to the pick that missed by the most"], ["e", "d", 0, "gear", "chat", "Robot|mode", "talk like a robot until bedtime, beeps included"],
      ["e", "m", 0, "send", "phone", "Voice|mail", "leave the winner a voicemail about everything they did right"], ["e", "m", 0, "slip", "letter", "Press|release", "put out a press release about the bad picks"], ["e", "m", 0, "star", "heart", "Five star|review", "write a five star review of the winner"],
      ["e", "d", 0, "users", "tag", "Full names|only", "call everybody by their full name for one evening"], ["e", "m", 0, "chat", "chat", "Whisper|the 4th", "whisper for the whole fourth quarter"], ["e", "d", 0, "live", "note", "Winner's|playlist", "listen to nothing but the winner's playlist for a day"],
      ["e", "d", 0, "lock", "crown", "Talk like|a knight", "talk like a knight until bedtime, my liege"], ["e", "m", 0, "slip", "letter", "Winner|news", "write a newsletter about the winner's week"], ["o", "m", 0, "send", "phone", "Apology|tour", "call every friend in the group and say sorry for those picks"],
      ["o", "w", 0, "tv", "phone", "Winner|wallpaper", "keep a photo of the winner as wallpaper for three days"], ["o", "d", 0, "chat", "pen", "Only|rhymes", "rhyme every message in the chat for one whole day"], ["o", "m", 0, "users", "pen", "Ask for an|autograph", "ask the winner for an autograph in front of the group"],
      ["o", "m", 0, "star", "note", "Mascot|dance", "invent a mascot dance and teach it to the group"], ["o", "d", 0, "bolt", "horn", "Hype|squad", "answer every message from the winner with pure hype until tomorrow"], ["o", "m", 0, "cup", "shirt", "Retire|the pick", "hold a retirement ceremony for the worst pick, with a speech"],
      ["o", "w", 0, "users", "hand", "Slow|clap", "start a slow clap every time the winner walks in, until Sunday"], ["o", "d", 0, "info", "chat", "Only|questions", "talk only in questions for two hours"], ["o", "d", 0, "chat", "chat", "All|caps", "type in all caps until tomorrow night"]]
  };
  const mark = t => { let a = 7; for (const c of t) a = (a * 33 + c.charCodeAt(0)) % 1679616; return a.toString(36).padStart(4, "0"); };
  const all = KIND.map(x => x[0]).concat("").flatMap(g => L[g].map(([lv, time, pub, i, pic, w, t, more]) => ({k:mark(t), lv, g, time, pub:!!pub, i, pic, w:w.split("|"), name:w.replace("|", " "), t, more:more || ""}))), M = new Map(all.map(x => [x.k, x]));
  /* the wheel takes what is over within a week. The famous ones and the ones for a season are no fun on a Tuesday */
  const wheel = all.filter(x => x.lv !== "l" && x.time !== "s");

  /* the same list of words as on the posters (roast-art.js) */
  const BAD = /f+u+c+k|sh[i]+t(?!a)|\bc+u+n+t|bitch|nigg|\bfags?\b|faggot|\bdicks?\b|dickh|\bcocks?\b|cocksu|puss(?:y|ies)|\bwhore|\bsluts?\b|retard|\brap(?:e|es|ist)\b|\bnazis?\b|hitler|\bkkk\b|\bcum\b|^ass$|\basses\b|asshol|\btits?\b|\btitties|penis|vagina|\bporn|\bdykes?\b|trann(?:y|ie)|\bspics?\b|\bchinks?\b|\bkikes?\b|\bcoons?\b|\bpedos?\b|\bgooks?\b|bastard|\bwank|\bjizz|dildo|\banal\b|\banus\b|suicid|\bisis\b|\bkys\b/i;
  const plain = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/0/g, "o").replace(/[1!|]/g, "i").replace(/3/g, "e").replace(/[4@]/g, "a").replace(/[5$]/g, "s").replace(/7/g, "t");
  function clean(v, n){
    const t = [...String(v === null || v === undefined ? "" : v).replace(/[\u0000-\u001f\u200b\u202a-\u202e\u2066-\u2069<>{}|~]/g, " ").replace(/\s+[-\u2010-\u2015]+\s+/g, ", ").replace(/[\u2010-\u2015]/g, " ").replace(/\s+/g, " ").trim()].slice(0, n || 60).join("").trim(); if (!/[\p{L}\p{N}]/u.test(t)) return ""; const q = plain(t); return BAD.test(q) || q.split(" ").some(w => /^ass$/i.test(w)) ? null : t;
  }
  /* what people type behind "Whoever goes home has to": the first words are ours */
  const deed = v => { const t = clean(v, 80); if (!t) return t; const d = t.replace(/^(?:(?:whoever|the loser|he|she|they|you|i)\b.{0,24}?\b)?(?:has to|have to|must|needs to|need to|should)\s+/i, "").replace(/^to\s+/i, "").replace(/[.!\s]+$/, ""), s = [...d].slice(0, 60).join("").trim(); return /[\p{L}\p{N}]/u.test(s) ? /^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s : ""; };

  const PUN = {KIND:KIND.map(([k, name, sub]) => ({k, name, sub})), LV:{e:"Easy", o:"Ouch", l:"Legendary"}, TIME:{m:"Minutes", d:"One day", w:"One week", s:"A season"}, all, page:all.filter(x => x.g), wheel, by:k => M.get(k) || null, mark, clean, deed};
  root.PUN = PUN; if (typeof module !== "undefined" && module.exports) module.exports = PUN;
})(typeof window === "undefined" ? globalThis : window);
