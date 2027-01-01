/* What the loser has to do. One list for the wheel (/wheel), the hundred ideas (/punishments) and the stakes of a group (stakes-brain.js): a new one is written once, in here.
   The rule for every line: funny, free or cheap, done by a grown up without getting hurt, fired or arrested. No drinking, nothing about bodies, sex, politics or faith, and nobody outside the chat is put on the spot.
     PUN.all      [{k, lv, g, time, pub, i, pic, w, name, t, more}]
                  k     four letters made from the sentence. Links and rooms carry only these, so A SENTENCE THAT IS OUT THERE STAYS THE WAY IT IS: a new wording is a new idea
                  lv    "e" easy, "o" ouch, "l" legendary        g   where it stands on /punishments ("" only on the wheel), see PUN.KIND
                  time  "m" minutes, "d" a day, "w" a week, "s" a season        pub   somebody besides the chat sees it
                  i     its small icon (AR.INK)      pic   its picture (punish-art.js)      w   the words on the wheel      t   what comes after "Jake has to"
     PUN.page     the hundred of /punishments, in their order        PUN.wheel   the ones on the wheel
     PUN.by(k)    one of them        PUN.mark(text)   the four letters
                  sign  the same dare short enough for the sign on /tonight ("Last one buys the pizza"), at most 34 letters. "" for the ones that take a season
     PUN.free(p)  true: it needs no team and no game
     PUN.tonight(sign)   play for it tonight: the words wait in the store "tonight", and /tonight puts them on the sign (hand_ in tonight.js)
     PUN.clean(text, n)   what somebody typed, tidied up: at most n letters, no dashes. "" for nothing, null for words nobody says at dinner
   No page in here, node reads it too: tools/site/punish.mjs writes the hundred into punishments.html, tests/stakes/brain.mjs looks that both say the same. */
(function(root){
  "use strict";
  const KIND = [
    ["chat", "In the group chat", "Nobody has to leave the couch."], ["home", "At home", "Over before the pizza is."], ["out", "Outside", "Other people will look. That's the point."], ["work", "At work or school", "Everybody keeps their job."],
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
  /* the short words for the sign of /tonight, by the words on the wheel. They stand behind "Last one" and behind a name */
  const SIGN = {"Anthem voice note":"sings the anthem on a voice note", "Haiku recap":"writes a haiku about it", "Apology video":"posts an apology video", "Last place speech":"gives a last place speech", "Read it out loud":"reads the winner's texts out loud", "Sorry, picks":"says sorry to every pick", "News anchor":"reads the results like the news", "Last place ad":"films an ad for last place", "Post game interview":"gives a post game interview", "Wooden spoon":"poses with a wooden spoon", "Sing the loss":"sings a sad song about it", "Be nice to all":"compliments everybody", "Bedtime story":"tells it as a bedtime story", "Only emojis":"answers in emojis for a day", "Missing poster":"makes a missing poster", "Love the rival":"says 3 nice things about a rival", "Town crier":"is the town crier for a day", "Slow motion replay":"acts it out in slow motion", "Movie trailer":"tells it like a movie trailer", "Only clichés":"talks in clichés until Friday", "Ten slides":"explains it in ten slides", "Sideline reporter":"is a sideline reporter for an hour", "Laundry play by play":"calls the laundry play by play", "Buys the pizza":"buys the pizza", "Remote control":"is the remote for one game", "25 lines":"writes 25 lines by hand", "Halftime show":"puts on a halftime show", "Paper crown":"makes the winner a paper crown", "Starting lineup":"enters like a starting lineup", "Museum tour":"gives a tour of the couch", "Dress like a coach":"dresses like a head coach", "Worst seat":"gets the worst seat", "Pirate hour":"talks like a pirate for an hour", "Nature show":"narrates a friend like an animal", "Towel duty":"hands out towels at halftime", "Raise a hand":"raises a hand before talking", "Sidewalk sign":"stands outside with a sign", "Walk the ball":"takes a football for a walk", "Lemonade stand":"runs a lemonade stand", "Referee lawn care":"mows the winner's lawn", "Winner's colors":"wears the winner's colors", "Parade of one":"holds a parade for the winner", "Ten field goals":"kicks ten field goals on video", "Rival colors":"wears the rival's colors", "Team bus driver":"drives everybody to the next game", "Last place name tag":"wears a last place name tag", "Grocery scout":"scouts the groceries", "Winner's car wash":"washes the winner's car", "Cartoon lunch box":"carries a cartoon lunch box", "Ugly tie day":"wears the ugliest tie for a day", "Two shoes":"wears two different shoes", "Desk name plate":"gets a new name plate", "Desk trophy":"keeps the last place trophy", "Coach speak":"talks like a coach on Monday", "Reserved for last":"eats next to a last place sign", "Motivation poster":"hangs up a poster of the miss", "The resume":"sits through a fake interview", "Giant playbook":"carries a giant playbook", "Monday colors":"wears the winner's colors Monday", "Coffee run":"brings everybody coffee", "New nickname":"gets a new nickname", "Traffic cone":"is a traffic cone until Sunday", "Good morning":"texts good morning for a week", "Stick on tattoo":"wears a stick on tattoo", "Weather report":"does the weather for a week", "Fight song alarm":"wakes up to the fight song", "Last place hotline":"answers the last place hotline", "Hands off the remote":"keeps off the remote for a week", "Your greatness":"says Your Greatness for 3 days", "Coin flip picks":"picks by coin flip next week", "Fan club president":"runs the winner's fan club", "Winner's ringtone":"gets a ringtone we pick", "Trophy polisher":"praises the winner all week", "Go last":"goes last until Sunday", "Team quiz":"learns ten facts for a quiz", "24 hours in a diner":"spends 24 hours in a diner", "Open mic night":"does five minutes at an open mic", "The practice exam":"sits a practice SAT", "On the bench":"sits on a bench for four quarters", "The slow 5K":"walks a 5K in uniform", "End of the line":"rides the bus to the last stop", "Movie marathon":"watches every movie we pick", "Breakfast delivery":"brings us breakfast in costume", "The documentary":"films a documentary about it", "Combine day":"goes through a full combine", "Butler for a day":"is the winner's butler for a day", "One song all day":"hears one song all day", "The statue":"stands still like a statue", "Locker room speech":"gives a locker room speech", "Back in my day":"says back in my day all day", "Yours sincerely":"signs every text like 1892", "Third person":"talks in the third person", "Draw the winner":"draws the winner", "Sings on the call":"sings on the group call", "Report card":"writes a report card", "Fan mail":"writes fan mail to the worst pick", "Robot mode":"talks like a robot", "Voice mail":"leaves the winner a voicemail", "Press release":"writes a press release", "Five star review":"writes a five star review", "Full names only":"uses full names all evening", "Whisper the 4th":"whispers the fourth quarter", "Winner's playlist":"hears the winner's playlist", "Talk like a knight":"talks like a knight", "Winner news":"writes a newsletter", "Apology tour":"calls everybody to say sorry", "Winner wallpaper":"makes the winner the wallpaper", "Only rhymes":"rhymes for a whole day", "Ask for an autograph":"asks for an autograph", "Mascot dance":"invents a mascot dance", "Hype squad":"hypes the winner all day", "Retire the pick":"retires the worst pick", "Slow clap":"starts a slow clap", "Only questions":"talks only in questions", "All caps":"types in all caps for a day"};
  const all = KIND.map(x => x[0]).concat("").flatMap(g => L[g].map(([lv, time, pub, i, pic, w, t, more]) => ({k:mark(t), lv, g, time, pub:!!pub, i, pic, w:w.split("|"), name:w.replace("|", " "), t, more:more || "", sign:SIGN[w.replace("|", " ")] || ""}))), M = new Map(all.map(x => [x.k, x]));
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

  const tonight = sign => { const m = Object.assign({}, root.AR.store.get("tonight")); m.sign = sign; m.dare = Date.now(); root.AR.store.set("tonight", m); root.location.assign("/tonight"); };
  /* the ones that only make sense with a team, a game, a draft or a league, by their four letters. Who said "No sports" (AR.nos) does not get them: PUN.free(p) */
  const BALL = new Set("po98 xzpb u7lz mnr7 skev yu8v 68zb ybjr pz3k 6na1 z4hf 2dwh f29h b9ar tx8h 9kjr yngq gb6y xrk8 3i7m iqxa ungq z01v irvt vpak kvjk 30b5 cj5h 9mjk fkak tbnw zyka 0lf2 tiyp cvj5 xkzq jm8e vwyk hd98 lhyk yzc7 ag5s n87f buv1 ys8i oc7e 3v6s o9ta tnc4 seqn uk1j gd1a v3t2 tapk 1s3j y570 m7tg gzpm".split(" ")), free = p => !!p && !BALL.has(p.k);
  const PUN = {free, tonight, KIND:KIND.map(([k, name, sub]) => ({k, name, sub})), LV:{e:"Easy", o:"Ouch", l:"Legendary"}, TIME:{m:"Minutes", d:"One day", w:"One week", s:"A season"}, all, page:all.filter(x => x.g), wheel, by:k => M.get(k) || null, mark, clean, deed};
  root.PUN = PUN; if (typeof module !== "undefined" && module.exports) module.exports = PUN;
})(typeof window === "undefined" ? globalThis : window);
