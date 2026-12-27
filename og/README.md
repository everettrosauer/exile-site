# Link pictures

One picture for every page, 1200 by 630 pixels. This is what a link to Exile shows in a group chat.
No photos, no logos: everything is drawn with the site's own art (`art.js`, `art2.js`, `stickers.js`).

In the head of `/<page>`, with the four values from the table:

```html
<meta property="og:title" content="{og:title}">
<meta property="og:description" content="{og:description}">
<meta property="og:image" content="https://www.joinexile.com/og/{file}?v=1">
<meta property="og:image:alt" content="{alt}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
```

Chat apps keep a picture for weeks, so raise the `v` when a picture changes. No cell has a `|` or a `"` in it, so a script can split the rows on ` | `.

| page | file | alt | og:title | og:description |
|---|---|---|---|---|
| start | start.jpg | Four friends in team jerseys and two foam fingers pick on one scared face over a trap door, under the words Who gets exiled first? | Who in this chat gets exiled first? | The free game for your group chat. Pick 3 players every week. The worst picks go home. NFL and NBA, no money. |
| games | games.jpg | The stickers of fourteen Exile games fly around the words New games every day. | New games every day. All free. | Guess the player, fill the grid, beat the books, open a pack. Every Exile game in one place, NFL and NBA. |
| knockout | knockout.jpg | Jerseys stand on two cliffs while a scared player falls into the red pit between them, with the words Pick 3. Don't get exiled. | Pick 3. Don't get exiled. | Three free picks on real NFL and NBA lines. The worst scores in your group go home. Last one left wins. |
| slips | slips.jpg | A pick slip with six green checks is torn in half by a giant gold 40X, with the words Hit 6. Win 40X. | Hit 6. Win 40x. | Six players, over or under, all with free coins. Hit every one and watch your pile go boom. No money, ever. |
| streak | streak.jpg | A line of basketballs with green checks grows into one giant ball on fire, next to the words How many in a row? | How many in a row can you hit? | One pick at a time. Hit it and keep going. Miss it and start over. NFL and NBA, free. |
| pickem | pickem.jpg | A cool blue face with a headband stares down a laughing old book, with the words Beat the books. | Beat the books. It is personal now. | The old book takes every favorite. You call the upsets. Every NFL week, every NBA night, free. |
| mystery | mystery.jpg | A dark jersey with a gold question mark stands in a spotlight over the words Who is he? | Who is he? You get 8 tries. | One hidden NFL or NBA player a day, the same one for everybody. Fewest tries gets to brag. |
| wrongguy | wrongguy.jpg | Two jerseys in a lineup hold signs that say It's me and No, me, around the words Which one is him? | Two stat lines. Which one is him? | No names, only numbers. One is your guy, the other one is the wrong guy. Five cards a day, NFL and NBA. |
| higher | higher.jpg | The jerseys of Doncic and Curry face off across a lightning bolt, with the words Who has more? | Who has more? One miss and you are out. | Two players, one stat. Tap the one with more and keep going until you blow it. New every day, NFL and NBA. |
| grid | grid.jpg | A board of nine boxes holds jerseys with green checks and gold question marks, with the words Nine boxes. Nine guesses. | Nine boxes. Nine guesses. Good luck. | Find a player who fits the row and the column. The less famous he is, the more you score. New every day. |
| path | path.jpg | Five jerseys from Oklahoma City 35 to Houston 7 stand along a winding road to a question mark flag, under the words Who wore all five? | One player wore all of these. Who? | You see his jerseys in order, first one first. You say the name. Three careers a day, NFL and NBA. |
| huddle | huddle.jpg | Sixteen jerseys in four colors form a huddle around the words Find the 4 groups. | 16 players. Find the four groups. | Four groups of four are hiding in the huddle. Four mistakes and you are out. New every day, NFL and NBA. |
| five | five.jpg | Five basketball jerseys with coin prices that add up to 15 stand in a row under the words 15 coins. Five spots. | 15 coins. Build the best five. | Stars cost more. Bargains win games. Build your five, then send it to a friend who thinks theirs is better. |
| cards | cards.jpg | A shiny Exile pack glows between player cards of Mahomes, Curry, Doncic and Gibbs, over the words Free pack every day. | Free pack. Go on, rip it open. | A new pack of player cards every day. Fill your locker with every NFL and NBA player. No money, ever. |
| scores | scores.jpg | A giant stadium scoreboard with two seconds left in the 4th says Every game. Live. between a football helmet and a basketball. | Every game. Live. Right here. | Live NFL and NBA scores, win chances and the stars of the night. See who is cooking and who is blowing it. |
| game | game.jpg | A red Kansas City helmet and a white Buffalo helmet crash face to face over the words Who you got? | Who you got? | The live score, the win chance, every play and the box score of this game. Pick a side and start talking. |
| lines | lines.jpg | Five big number tags hang on a string over a helmet and a basketball and the best one is gold, with the words Every line. Side by side. | Every line, side by side. | What six sportsbooks say about every NFL and NBA game, with the best number marked. Free, and only to look at. |
| players | players.jpg | A wall of jerseys from every NFL and NBA team behind the words Every player. Every team. | Every player. Every team. | Every NFL and NBA player: his jersey, his numbers, his last games. Search your guy and tap him. |
| player | player.jpg | Excited faces crowd around a giant gold player card with a white Exile jersey, with the words Look at this guy. | Look at this guy. | His numbers, his last ten games, today's lines, his old teams and his trophies. All on one card. |
| team | team.jpg | Eighteen Exile jerseys pose in three rows for a team photo over the words The whole squad. | The whole squad on one page. | Every jersey on the roster, the record, the schedule and who leads the team. Ride with them or roast them. |
| ranks | ranks.jpg | A crowned face laughs on top of the podium between two gold trophies, under the words Who is the best? | Who is the best? Time to check. | Leaderboards for every Exile game: today, this week and all time. The chat can stop arguing now. |
| me | me.jpg | Shelves full of badges, trophies and crowns behind the words My trophy room. | Come see my trophy room. | Levels, badges, streaks and records from every Exile game. Some of it was luck. Nobody has to know. |
| paper | paper.jpg | The front page of The Daily Exile with the giant headline Last night was wild, between a basketball and a football. | The Daily Exile: last night was wild. | A loud sports front page every morning, made from last night's real NFL and NBA results. Free. |
| iq | iq.jpg | A face with a gigantic forehead looks up at the words Do you know ball? written on it, with plays drawn all around. | Do you know ball? Prove it. | 15 questions, one number. The more you know, the bigger your head gets. Send your score and start a fight. |
| tiers | tiers.jpg | A tier list with helmets and team balls in rows from Elite down to Exiled, with the words Elite or exiled? | Elite or exiled? Rank them all. | Put every team and every star in a tier. Send the picture. Let the chat explode. |
| wheel | wheel.jpg | A giant punishment wheel with a scared face in the middle, a clown and a skull beside it, and the words The loser spins. | The loser spins the wheel. | Last place spins for a sentence and has to serve it. It also draws names and builds excuses. |
| squares | squares.jpg | A stadium floor made of 100 boxes, some with faces in them, between two football helmets, under the words 100 boxes. Pick yours. | 100 boxes. One of them is yours. | Squares for any NFL or NBA game. Deal the boxes, draw the numbers and watch live whose box wins each quarter. |
| bingo | bingo.jpg | A bingo card with EXILE across the top and a gold row lit up between two happy characters, with the words Couch bingo! | Couch bingo. The card marks itself. | Punt, sack, flag, touchdown. Your card fills up while the game is on. All you do is yell bingo. |
| playoffs | playoffs.jpg | A playoff bracket with eight helmets leads to a giant gold trophy over the words Who wins it all? | Who wins it all? You decide. | Pick the NFL games that are left, watch the seeds jump, then fill the bracket all the way to the Super Bowl. |
| bracket | bracket.jpg | Two helmets crash under a gold trophy over the words Who has the best bracket? | Who has the best bracket? | 13 picks, one champion, one link for the whole chat. Last place gets exiled. |
| call | call.jpg | A sly face peers over a crystal ball between four fortune cards for punt, touchdown, field goal and turnover, above the words Touchdown or punt? | Touchdown or punt? Call it. | Guess how every drive ends while the game is on. Touchdown, field goal, punt or turnover. Free. |
| rundown | rundown.jpg | A stopwatch with a gold 60 sits between story circles with team helmets and balls while one face still sleeps, over the words Last night in 60 seconds. | Last night in 60 seconds. | The closest finish, the best line, who is hot and who is hurt. NFL and NBA, one tap at a time. |
| group | group.jpg | A table with Maya first, Theo second and Jake under the red line asking for a recount, below the words Your group chat, ranked. | Your group chat, ranked. | Who is safe, who is in danger and who got exiled. Plus one place for everybody to complain about it. |
| tv | tv.jpg | Five characters on a couch with foam fingers watch a giant TV that says Put it on the TV. | Put this on the TV. | Live NFL and NBA scores and your group's table on the big screen, all game day long. |
| duel | duel.jpg | A red face and a blue face in headbands stare each other down across a lightning bolt, over the words You vs me. | You got called out. | Five calls on real lines. You get the other side of all five. Loser does the stake. |
| draft | draft.jpg | A proud face holds up a draft card with a giant number 1 jersey while one friend jumps and the other one cries, with the words With the first pick... | It is draft night. You are on the clock. | Draft the players who really play tonight. Five minutes, one phone, then live points until the last game is over. |
| kick | kick.jpg | A giant orange boot is about to hit a football with a scared face while tiny goal posts wait far away, with the words One kick. No pressure. | Flick it through. How far can you go? | One finger, three misses and a lot of wind. The longest kick wins the group chat. |
| threes | threes.jpg | Twenty five basketballs fly to one hoop from both sides and the last one is on fire, over the words 25 balls. 60 seconds. | 25 balls. 60 seconds. Get hot. | Flick to shoot. The last ball of every rack counts double. Beat my score. |
| rookie | rookie.jpg | A shiny rookie card with a grinning face hangs on the fridge next to a kid's drawing, with the words Mom, I made it! | You just got your own rookie card. | Your name on the back, your number, your team, and a scouting report that knows too much. Then make one of your buddy. |
| trade | trade.jpg | The jerseys of Chase and Jefferson swap places around two fat arrows while two faces work the phones, with the words Who says no? | Who says no? | Somebody made up a trade. See the stars in their new shirts, then vote: are you in, or do you hang up? |
| island | island.jpg | A postcard at sunset of one sad face in a swim ring on a tiny island, waving a white flag between shark fins, with the words Greetings from Exile. | Got exiled? This is where you live now. | Palm trees, a shark and everybody who picked worse than you. Come visit. Do not feed the exiles. |
| how | how.jpg | A happy face with a propeller hat rides an inflatable duck away from a tiny island, next to the words Exile in 20 seconds. | Exile in 20 seconds | Pick 3. Worst picks go home. Last one left wins. Tap to see who gets exiled. Free, no download. |
| perfect | perfect.jpg | A slot machine full of legends' shirts over the words Can you go 82 and 0? | Can you go 82 and 0? | Same spins for everybody. Draft your five. The worst record gets exiled. |
| blind | blind.jpg | An orange shirt with a question mark floats over a podium with five places, four of them still empty, over the words Rank him before you know who's next. | Rank them before you know who's next | Same names for everybody, one at a time. The lowest score gets exiled. |
| print-bracket | print-bracket.jpg | A paper playoff bracket filled out with a blue pen, next to a gold trophy, under the words Free NFL playoff bracket. | The 2027 NFL playoff bracket, ready to print | One page, all 14 seeds, blank or with today's teams. Free. |
| print-squares | print-squares.jpg | A paper sheet of 100 squares with a name in each one, a pencil and a football, under the words Super Bowl squares, free to print. | Super Bowl squares, ready to print | 100 squares or 25. Blank, or with your names and numbers on it. Free. |
