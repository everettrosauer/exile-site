/* One board of the knockout, seen by one player: where it stands, what has to happen, what the last one did to them, and what they have to say about it.
   The front page and /knockout both ask here, so they never tell two stories. Every number is the server's (d: its answer to "load"), nothing is asked for in here.
     WEEK.ours(d)          does this player, or this group, play this league at all? A board nobody touched is not their news
     WEEK.at(d)            {k, me, all, room, sure, out, solo}     k: "pick" (nothing in yet, three can still be had) "ready" (in, first game to come) "live" "forgot" (closed without them)
                           "early" (closed, and nobody in the group has a pick: made between two boards, or all of them slept. Then nobody goes home) "over" or ""
                           sure: "safe" or "gone" as soon as nothing can change it any more, by the hits and what is still open. A chance of 0% is not enough
                           room: how many seats there are. In a last round one: the crown
     WEEK.need(d)          {l, s, t:"19 more yards by Lamb", n: the same after "You need", p:"Then it's 12%. If not, 78%."} or null
     WEEK.story(d)         {t, p} the first words on a new board: who is out, who comes back, who sent you home
     WEEK.penny(d, hush)   she picks for whoever forgot, once a run. {k, t, p, hits, used} or null: nothing to say, or a server that does not know her. The words of every page come from here
                           k: "free" (nothing in yet, I still have her) "used" (nothing in yet, I had her) "on" (closed, her three play for me) "done" (counted) "last" (that was the round before, a new board is up)
                           hush: it is counted and I have not seen the show. Then it says that I slept, and not how it went
     WEEK.hint(d)          one line with her face for a board that still takes picks. WEEK.nap(d, o) the card for whoever slept, with the punched ticket. o: {hush, go: a button of the page, or false}. Both can be null
     WEEK.ticket(used)     one free nap. used: with a hole in it. WEEK.stub() the used one with its two sentences, for a page that says the rest itself (/group). WEEK.on(face) that face with hers on the corner
     WEEK.keep(d)          notes the chance while the games are on, and who stayed right above the line, on this phone
     WEEK.ride(d)          "Sunday 3:40 pm it was only 8%. Exiled anyway." or ""
     WEEK.speak(how, o)    the pop out with the picture for the chat: last words, an excuse, a brag. o: {g, b, me, key, nba, url, done: it is out, after: and the pop out is closed}     WEEK.spoke(d) said already?
     WEEK.vote(d)          the last round, whoever is out has a vote: "todo" mine is missing, "in" it is in, "others" I'm still in and they vote, "pot" the votes are in and nobody opened the pot on this phone. "": nothing to say, or a server that does not know a vote
     WEEK.fav(d)           id of the island's favorite, who wears a flower in every list. Only when the pot was opened on this phone, else null
     WEEK.jury()           loads what draws it (jury-brain.js, jury.js, jury.css), once. A promise: window.JURY or null
     WEEK.loot(d)          a last round in which the island can steal the crown (board.steal). False: a round from before, there the island plays for pride
     WEEK.crown(d)         its three sentences: {isle: for whoever is on the island, in_: for whoever is still in, won: for the moment it happens}
     WEEK.thief(d)         the row of whoever on the island has it: would take it right now, or took it (then group.stolen). Nobody: null
     WEEK.price(d)         for somebody on the island while that round is on: "Maya has 2. You need 3." or ""
     WEEK.odds(d, r)       the chance of one row. In a last round the chance to win it, wherever they are. WEEK.chase(d) everybody who is after the crown, the best chance first
   The first part needs no page, tools can run it with node (AR is asked for only inside). */
(function(root){
  "use strict";
  const all = g => ((g && g.rows) || []).concat((g && g.exile) || []), none = x => x === null || x === undefined, box = () => root.AR && root.AR.store, now = () => root.AR ? root.AR.now() : Date.now(), T = Date.parse;
  const NBA = d => d && d.sport === "nba" ? "_nba" : "", key = d => d.board.id + (d.group ? d.group.id : ""), names = (l, n) => root.AR ? root.AR.names(l, n) : l.join(", "), one = n => String(n || "").split(" ")[0], pct = p => root.AR ? root.AR.pct(p) : Math.round(p * 100) + "%";
  const last = n => { const p = String(n).split(" "); return (p.length > 2 && /^(Jr|Sr|I{2,3}|IV|V)\.?$/.test(p[p.length - 1]) ? p.slice(1, -1) : p.slice(1)).join(" ") || n; };
  /* first names, and one letter more when two of them share it */
  const nick = (g, n) => { const w = String(n || "").split(" "); return w[1] && all(g).filter(r => one(r.name) === w[0]).length > 1 ? w[0] + " " + w[1].charAt(0).toUpperCase() : w[0]; };
  const count = (n, w, more) => n + " " + (n === 1 ? w : more || w + "s");

  function ours(d){
    if (!d || !d.board) return false; const g = d.group, kept = box() && box().get("ko_mine" + NBA(d)), pen = box() && box().get("ko_penny"), lg = d.sport === "nba" ? "nba" : "nfl";
    return !!((d.me && d.me.picks) || []).length || all(g).some(r => r.picked) || !!(g && (g.past || []).length) || !!(kept && kept.at > Date.now() - 10 * 864e5) || !!(pen && (pen.ids || []).some(i => String(i).startsWith(lg)));
  }

  /* ---------- the crown can be stolen. In a last round with board.steal the island picks too, and whoever of them has more hits than everybody who is still in takes the crown. As many hits are not enough. The server counts it, in here are the words and who can still do what ---------- */
  const loot = d => !!(d && d.board && d.board.final && d.board.steal), away = (d, r) => r.was ? r.was === "out" : ((d.group || {}).exile || []).includes(r);
  const thief = d => { const g = d && d.group; return (g && g.thief && (g.exile || []).find(r => r.id === g.thief)) || null; };
  const crown = d => ({isle:"Beat everybody who is still in and the crown is yours.", in_:d && d.group && !(d.group.exile || []).length ? "" : "The island picks " + (d && d.sport === "nba" ? "tonight" : "this week") + " too.", won:"Stolen from the island."});      /* in_ is empty where nobody is out */
  const odds = (d, r) => none(r.chance) ? null : d.board.final && !away(d, r) ? 1 - r.chance : r.chance;
  const chase = d => { const g = d.group, L = (g.rows || []).concat(loot(d) ? g.exile || [] : []), p = r => none(r.chance) ? -1 : odds(d, r); return L.map((r, i) => [r, i]).sort((a, b) => p(b[0]) - p(a[0]) || a[1] - b[1]).map(x => x[0]); };

  const left = r => (r.picks || []).filter(p => p.hidden || none(p.hit)).length, low = r => r.hits || 0, high = r => low(r) + left(r);
  /* how many of my open picks somebody else has too. Whatever they bring me, they bring them: so many hits I never gain on them */
  const both = (me, r) => (me.picks || []).filter(p => !p.hidden && none(p.hit) && (r.picks || []).some(q => !q.hidden && q.l === p.l && q.s === p.s)).length;
  /* decided long before the last whistle: more people above you than there are seats, or too few who could still pass you. The same score is never decided, the closer guess takes it */
  function sure(d, me, L, room){
    const b = d.board, g = d.group; if (!me || !me.picked || !room || g.counted || now() < T(b.shut_at || b.last_at)) return "";
    /* the crown: Penny's three can not win it, and they keep nobody from it. Whoever is out there needs more hits than everybody who is in, whoever is in as many as the best out there */
    if (b.final){ if (me.penny) return ""; const own = r => r !== me && r.picked && !r.ghost && !r.penny, out = away(d, me), A = (g.rows || []).filter(own), X = loot(d) ? (g.exile || []).filter(own) : [];
      return A.some(r => out ? low(r) + both(me, r) >= high(me) : low(r) + both(me, r) > high(me)) || X.some(r => low(r) + both(me, r) > high(me)) ? "gone" : A.every(r => high(r) < low(me)) && X.every(r => out ? high(r) < low(me) : high(r) <= low(me)) ? "safe" : ""; }
    const rest = L.filter(r => r !== me && r.picked && !r.ghost), could = rest.filter(r => high(r) >= low(me)).length, above = rest.filter(r => low(r) > high(me)).length; return could < room ? "safe" : above >= room ? "gone" : "";
  }
  function at(d){
    const b = d && d.board, g = d && d.group, A = all(g), me = A.find(r => r.me) || null, out = !!g && g.state === "out", solo = A.length < 2, w = {k:"", me, all:A, out, solo, room:0, sure:""}; if (!b || !d.me) return w;
    const has = (d.me.picks || []).length > 0, n = now(), free = (b.lines || []).filter(l => !l.result && !l.off && T(l.starts) > n).length, L = out ? g.exile || [] : g ? g.rows : [];
    w.room = !g ? 0 : out ? b.final ? loot(d) ? 1 : 0 : Math.max(1, g.back || 1) : b.final ? 1 : g.safe || 0;
    if (b.status === "final" || (g && g.counted)){ const nx = d.next && T(d.next.opens), no = !!g && !has && !A.some(r => r.picked); w.k = no ? !nx || n < nx + 36e5 ? "early" : "" : !solo && !g.result ? "" : solo && !has ? "" : nx ? n < nx + 36e5 ? "over" : "" : n - T(b.last_at) < 84 * 36e5 ? "over" : ""; return w; }      /* it is the news until the next board is up */
    w.k = has ? n < T(b.first_at) ? "ready" : "live" : free > 2 && n < T(b.shut_at || b.last_at) ? "pick" : !g ? "" : !A.some(r => r.picked) ? "early" : solo ? "" : "forgot"; if (w.k === "live" && !solo) w.sure = sure(d, me, L, w.room); return w;
  }

  /* the one line to shout at the TV about, in words */
  function need(d){
    const g = d.group, R = g && g.root, b = d.board, l = R && b.lines.find(x => x.id === R.l); if (!l) return null; const v = l.now && l.now.v, on = !none(v), a = R.s === "a", st = n => root.AR ? root.AR.stat(l.what, n) : l.what, who = l.kind === "prop" ? last(l.who) : l.kind === "total" ? "both teams" : "The " + l.who, up = Math.floor(l.line) + 1, by = Math.ceil(l.line) - 1;
    const by_ = String(l.what).replace(/^win by (\S+) or more$/, "win by $1+"), t = l.kind === "spread" ? who + (a ? " have to " : " must not ") + by_ : l.kind === "total" ? on ? a ? count(Math.max(1, up - v), "more point") + " in this one" : by - v > 0 ? "Only " + count(by - v, "more point") + " in this one" : "No more points in this one" : (a ? up + " points or more" : by + " points or less") + " in this one"
      : on ? a ? Math.max(1, up - v) + " more " + st(Math.max(1, up - v)) + " by " + who : by - v > 0 ? "Only " + (by - v) + " more " + st(by - v) + " for " + who : "Nothing more for " + who : a ? up + " " + st(up) + " by " + who : who + " under " + (by + 1) + " " + st(2);
    const out = g.state === "out", win = b.final && !out, p = x => out || win ? 1 - x : x, y = p(R.hit), n = p(R.miss), good = out || win, top = good ? y >= .985 : y <= .015;
    return {l, s:R.s, t, n:l.kind === "spread" ? who + (a ? " to " : " not to ") + by_ : t, p:(top ? out && !loot(d) ? "Then you're as good as back." : out || win ? "Then it's as good as yours." : "Then you're as good as safe." : "Then it's " + pct(y) + ".") + " If not, " + pct(n) + "."};
  }

  /* ---------- Penny covers you: once a run. She loses every tie, and the second time it is the island. The server does it and says so (board.penny, group.cover, a row with penny, past[].penny), in here are only the words ---------- */
  const num = n => String(Math.round((n || 0) * 10) / 10).replace(/^0\.5$/, "½").replace(/\.5$/, "½"), three = n => num(n) + "\u00a0of\u00a03", OUT_ = ["cut", "ghost"];
  function penny(d, hush){
    const b = d && d.board, g = d && d.group, A = all(g), me = A.find(r => r.me); if (!g || !me || A.length < 2) return null;
    const got = (k, n, how, end) => OUT_.includes(how) || how === "lost" ? {k, hits:n, used:true, bad:true, t:"Penny tried.", p:three(n) + ". " + (end ? "She keeps you in. She can't win it for you." : "See you on the island.")} : {k, hits:n, used:true, t:"You slept.", p:"Penny got " + three(n) + ". You\u00a0are\u00a0alive."};
    if (b && me.penny){ if (g.counted && g.result && !hush) return got("done", me.hits, me.how, me.how === "lost"); const n = me.hits || 0, open = left(me); return {k:"on", hush:!!hush, hits:hush ? null : n, used:true, t:"You slept.", p:"Penny picked for you. " + (hush ? "Now see how she did." : !open ? three(n) + "." : open > 2 ? "All 3 still open." : three(n) + " so far.")}; }
    const L = (g.past || []).slice(-1)[0]; if (L && (L.penny || []).includes(me.name) && (!b || (b.id !== L.board && !(d.me && d.me.picks || []).length))){ const r = (g.rounds || []).find(x => x.b === L.board), q = r && r.rows.find(x => x[0] === me.id); if (q && q[6] && !told(d)) return got("last", q[2], q[4], q[4] === "lost"); }      /* the 1 at the end of the row, not the name: two friends can both be called Jake */
    return b && b.penny && g.state === "in" && !(g.exile || []).includes(me) && ["free", "used"].includes(g.cover) && at(d).k === "pick" ? g.cover === "free" ? {k:"free", t:"Pick, or Penny does it for you.", p:"You have her once."} : {k:"used", used:true, t:"Penny covered you already.", p:"No picks means the island this time."} : null;
  }

  /* the round before is told on the new board too, but not forever: ten minutes after somebody has read it here, what counts is what comes */
  const told = d => { const o = seen(d, "ko_nap"); if (!o && box()) box().set("ko_nap" + NBA(d), {k:key(d), at:now()}); return !!o && now() - o.at > 6e5; };

  /* on the island, and the crown is open: how many hits it takes right now */
  function price(d){
    const g = d && d.group, me = g && (g.exile || []).find(r => r.me); if (!loot(d) || !me || !me.picked || g.counted) return ""; const own = r => r !== me && r.picked && !r.ghost && !r.penny, top = L => (L || []).filter(own).sort((x, y) => low(y) - low(x) || odds(d, y) - odds(d, x))[0], a = top(g.rows), x = top(g.exile), mine = low(me), more = v => { let n = mine; while (n <= v) n++; return num(n); };
    /* somebody who is still in has my picks too: they get every hit I get, and as many are not enough */
    const past = r => "You can't pass " + nick(g, r.name) + " any more.", wall = low(a || {}) < 3 && (g.rows || []).filter(own).find(r => low(r) + both(me, r) >= high(me)); if (wall) return both(me, wall) + (me.picks || []).filter(p => !none(p.hit) && (wall.picks || []).some(q => q.l === p.l && q.s === p.s)).length > 2 ? nick(g, wall.name) + " has the same 3. You can't pass that." : past(wall);
    /* somebody else from the island is ahead of everybody. As many as they have is a tie, and the closer guess takes it */
    if (x && low(x) > mine && (!a || low(x) > low(a))) return high(me) < low(x) ? past(x) : nick(g, x.name) + (low(x) >= 3 ? " has all 3. You need the same and the closer guess." : " has " + num(low(x)) + " on the island. You need " + (high(me) > low(x) ? more(low(x)) : "the same and the closer guess") + ".");
    if (a && low(a) >= mine) return low(a) >= 3 ? nick(g, a.name) + " has all 3. Nobody beats that." : low(a) ? nick(g, a.name) + " has " + num(low(a)) + ". You need " + more(low(a)) + "." : "Nobody still in has a hit yet. You need 1.";
    return x && low(x) === mine ? "Tied with " + nick(g, x.name) + " on the island. The closer guess takes it." : !a || chase(d)[0] === me ? "The crown is yours right now." : "You lead " + num(mine) + " to " + num(low(a)) + " right now.";
  }

  /* a new board is up. What did the last one do to them? */
  function story(d){
    const g = d.group, L = g && (g.past || []).slice(-1)[0], me = all(g).find(r => r.me); if (!L || !me) return null; const f = n => nick(g, n), gone = L.cut.concat(L.ghosts), oth = gone.filter(n => n !== me.name), foe = box() && box().get("ko_foe" + NBA(d)), his = foe && foe.g === g.id && foe.b !== d.board.id && all(g).find(r => r.id === foe.id), next = d.board.final ? loot(d) && crown(d).in_.slice(0, -1) || "One wins it all" : count(g.cut, "goes home", "go home"), back = L.back.filter(n => n !== me.name), way = !d.board.final ? "Best score in exile gets back in." : loot(d) ? crown(d).isle : "This is the last round. The next run starts with everybody.";
    if (L.champion) return L.champion === me.name ? {t:"Do it again.", p:L.stolen ? "You stole the last crown. Now everybody is watching you." : "You won the last one. Now everybody wants your spot."} : {t:"Everybody is back in.", p:f(L.champion) + (L.stolen ? " stole the crown" : " won") + (d.sport === "nba" ? " last week. This is a new one." : (L.stolen ? " last time." : " the last one.") + (d.board.no === 1 && d.board.of > 3 ? " This is the real one, four rounds to the Super Bowl." : " This is a new run."))};
    if (gone.includes(me.name) && g.state === "out") return L.ghosts.includes(me.name) ? {t:"You sent yourself home.", p:"You forgot to pick last time. " + way, foe:me} : his ? {t:f(his.name) + " sent you home.", p:f(his.name) + (his.picked ? " picked again already. " : " picks again now. ") + way, foe:his} : {t:"Get even.", p:"You got exiled last time. " + way};
    if (L.back.includes(me.name)) return {t:"You're back in.", p:"Don't waste it. " + (oth.length ? names(oth.map(f), 4) + " took your place in exile. " : "") + next + "."};
    if (g.state === "out") return {t:!d.board.final ? "Pick 3. Leave exile." : loot(d) ? "Pick 3. Steal the crown." : "Pick 3. Play for pride.", p:(back.length && !loot(d) ? names(back.map(f)) + " got out last time. " : "") + way};
    return {t:(g.rows || []).length + " left. " + (d.board.final ? "One wins." : count(g.cut, "goes home", "go home") + "."), p:(oth.length ? names(oth.map(f), 4) + (oth.length > 1 ? " are out. " : " is out. ") : "") + (back.length ? names(back.map(f)) + (back.length > 1 ? " are" : " is") + " back in." : "") + (loot(d) && crown(d).in_ ? (back.length ? " " : "") + crown(d).in_ : "")};
  }

  /* ---------- what this phone remembers of a board ---------- */
  const seen = (d, k) => { const x = box() && box().get(k + NBA(d)); return x && x.k === key(d) ? x : null; };
  function keep(d){
    const g = d && d.group, b = d && d.board, me = g && all(g).find(r => r.me); if (!box() || !me || !b) return; const w = at(d);
    if (w.k === "live" && !w.solo && !none(g.chance)){ const o = seen(d, "ko_ride") || {k:key(d)}, p = Math.round(g.chance * 1000) / 1000, n = now(); if (!o.hi || p > o.hi[0]) o.hi = [p, n]; if (!o.lo || p < o.lo[0]) o.lo = [p, n]; box().set("ko_ride" + NBA(d), o); }
    if (g.counted && g.result && ["cut", "ghost"].includes(me.how)){ const s = g.rows.filter(r => r.how === "stay" && !r.me), x = s[s.length - 1]; if (x) box().set("ko_foe" + NBA(d), {g:g.id, b:b.id, id:x.id, name:x.name, tie:x.hits === me.hits}); }
  }
  function ride(d){
    const o = d && d.group && seen(d, "ko_ride"), me = o && all(d.group).find(r => r.me); if (!me) return ""; const say = x => root.AR.when(new Date(x[1]).toISOString()) + " ", h = me.how, hi = o.hi, lo = o.lo;
    return h === "cut" ? lo[0] < .5 ? say(lo) + "it was only " + pct(lo[0]) + ". Exiled anyway." : "" : h === "stay" ? hi[0] >= .3 ? say(hi) + "it was " + pct(hi[0]) + " to go home. Still here." : "" : h === "back" ? lo[0] < .5 ? say(lo) + "you had " + pct(lo[0]) + ". Back anyway." : "" : h === "exile" ? hi[0] >= .3 ? say(hi) + "you had " + pct(hi[0]) + (loot(d) ? " to steal it. So close." : " to get out. So close.") : "" : h === "win" && away(d, me) ? lo[0] < .5 ? say(lo) + "you had " + pct(lo[0]) + ". Stole it anyway." : "" : h === "win" ? hi[0] > .5 ? say(hi) + "you had " + pct(1 - hi[0]) + ". Won it anyway." : "" : h === "lost" ? lo[0] < .7 ? say(lo) + "you had " + pct(1 - lo[0]) + " to win it all." : "" : "";
  }

  /* ---------- your own words, as a picture for the chat ---------- */
  const SAID = {
    cut:{q:"Any last words?", over:"'s last words", tone:"red", go:"Send it to the chat", L:["Tell my flame I love it.", "I want a recount.", "I regret nothing. Except my picks.", "It was windy. In a dome.", "Water my plants.", "I was robbed by a backup tight end.", "Remember me as 3 for 3."]},
    ghost:{q:"What's your excuse?", over:"'s excuse", tone:"red", go:"Send it to the chat", L:["I forgot to pick. I remembered to get exiled.", "My phone was on silent. So was I.", "I was saving my picks for later.", "The dog ate my picks.", "Wait, that was today?"]},
    stay:{q:"Rub it in", over:"still in", tone:"green", go:"Send it to the chat", L:["Still in. I will not be taking questions.", "The line came for me. I moved.", "You can send me a postcard.", "Skill. Pure skill. Do not look it up.", "I knew it the whole time. I did not."]},
    win:{q:"Say something", over:"champion", tone:"gold", go:"Send it to the chat", L:["Last one standing. Frame it.", "I would like to thank nobody.", "One knee is fine.", "It was never close. It was very close."]},
    back:{q:"Say something", over:"back from exile", tone:"green", go:"Send it to the chat", L:["I'm back from exile. I know things now.", "Did you miss me?", "The island sends its regards.", "You should have locked the door."]},
    exile:{q:"A word from exile", over:"still in exile", tone:"blue", go:"Send it to the chat", L:["Exile is nice. Nobody here knows ball either.", "Send sunscreen.", "The coconut and I have an understanding.", "I live here now."]}};
  SAID.steal = {q:"Say something", over:"crown thief", tone:"gold", go:"Send it to the chat", L:["Stolen from the island. Frame it.", "You should have watched the beach.", "I was never gone. I was waiting.", "Exile was part of the plan.", "The coconut and I thank nobody."]};
  SAID.loot = Object.assign({}, SAID.steal, {q:"Rub it in", L:["The crown is coming to the island.", "Somebody tell them to look at the beach."].concat(SAID.steal.L.slice(1))});      /* it is decided, and the last game is still on */
  SAID.gone = SAID.cut; SAID.safe = SAID.stay; SAID.lost = Object.assign({}, SAID.cut, {q:"Say something", over:"so close", tone:"blue", L:["I want a word with the fourth quarter.", "Second place is just loud last place.", "Next run is mine."]});
  let css = null; const style = () => css || (css = new Promise(ok => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/week.css"; l.onload = l.onerror = ok; document.head.append(l); }));
  const art = (how, me) => { const S = root.STK, id = (me && me.id) || "you"; return ["win", "steal", "loot"].includes(how) ? S.trophy() : ["stay", "safe"].includes(how) ? S.shield() : how === "back" ? S.badge("back", true) : how === "gone" || how === "lost" ? S.guy("sad", id) : S.island([id], 1); };
  function speak(how, o){
    if (how === "win" && o.g && o.g.stolen && o.me && o.me.was === "out") how = "steal";
    const A = root.AR, {el} = root.EX, {h, btn} = A, M_ = o.me && o.me.penny && how !== "ghost" ? (o.say || []).concat("I slept. Penny did the work.") : o.say, K = Object.assign({}, SAID[how] || SAID.cut, M_ && M_.length ? {L:M_.concat((SAID[how] || SAID.cut).L.filter(t => !M_.includes(t)).slice(0, 3))} : null), me = o.me || {}, who = one(me.name) || "Me", board = o.b.name, sub = o.g.name + ", " + board + (me.penny ? ". Penny picked." : me.picked && me.picks && me.hits !== undefined && ["cut", "stay", "back", "exile", "win", "lost", "steal"].includes(how) ? ". " + String(me.hits).replace(".5", "½").replace(/^0½/, "½") + " for " + me.picks.length + "." : ".");
    let say = K.L[0]; let sent = false; const P = {over:who + (K.over[0] === "'" ? /s$/.test(who) ? K.over.replace("'s", "'") : K.over : ", " + K.over), title:say, sub, tone:K.tone, sticker:art(how, me)}, q = el("b", "wk__q"), pic = h("div", "kart wk wk--" + K.tone, el("small", "wk__o", P.over), h("span", "wk__a", art(how, me)), q, el("small", "wk__s", sub));
    const go = A.shareBtn(K.go, "btn btn--wide btn--loud is-go", {url:o.url, text:() => say, poster:P, done:() => { box().set("ko_said" + (o.nba ? "_nba" : ""), {k:o.key, how, say}); sent = true; if (o.done) o.done(say); }});
    const own = A.field("Or in your own words", {maxlength:64, type:"text", autocomplete:"off", enterkeyhint:"done", placeholder:"I have nothing to say"}), L = h("div", "wk__l", ...K.L.map(t => { const x = btn(t, "wk__c", () => { own.i.value = ""; put(t); A.buzz(8); }); return x; })); let t = 0;
    const chat = A.dare && o.g.id ? A.dare({[["cut", "ghost", "gone"].includes(how) ? "last" : "text"]:() => say, g:{id:o.g.id, name:o.g.name}, done:() => { box().set("ko_said" + (o.nba ? "_nba" : ""), {k:o.key, how, say}); sent = true; if (o.done) o.done(say); }}) : null;      /* the same words into the group's chat, where last words hang over it until the next board (dare.js) */
    const put = (x, wait) => { say = x; q.textContent = x; q.style.setProperty("--n", x.length); L.querySelectorAll("button").forEach(n => n.setAttribute("aria-pressed", String(n.textContent === x))); P.title = x; clearTimeout(t); t = setTimeout(() => { go.redraw(); if (chat && chat.redraw) chat.redraw(); }, wait || 0); };
    own.i.addEventListener("input", () => { const v = own.i.value.replace(/\s*[\u2013\u2014]\s*/g, ", ").replace(/\s+/g, " ").trim(); put(v || K.L[0], 350); }); own.i.addEventListener("keydown", e => { if (e.key === "Enter") own.i.blur(); });
    style().then(() => { put(say, 1); A.sheet(K.q, pic, L, chat, go, own.f).addEventListener("close", () => { if (sent && o.after) o.after(); }, {once:true}); });
  }
  const spoke = d => seen(d, "ko_said");

  /* ---------- the free nap: a ticket, good for one. Used: somebody punched a hole in it, and what is behind it shows through ---------- */
  const NAP = "M10 3H122a7 7 0 0 1 7 7V22a9 9 0 0 0 0 18V52a7 7 0 0 1-7 7H10a7 7 0 0 1-7-7V40a9 9 0 0 0 0-18V10a7 7 0 0 1 7-7Z", HOLE = "M108 18a13 13 0 1 0 .01 0Z";
  function ticket(used){
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), id = "nap" + (used ? "u" : "f"); s.setAttribute("viewBox", "-2 -2 136 82"); s.setAttribute("class", "nap__k" + (used ? " is-used" : "")); s.setAttribute("aria-hidden", "true"); const gold = 'fill="url(#' + id + ')" stroke="#0b1d15" stroke-width="4" stroke-linejoin="round"';
    s.innerHTML = '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8e3c3"/><stop offset="1" stop-color="#e8be76"/></linearGradient></defs><g transform="rotate(-5 66 31)"><path fill-rule="evenodd" d="' + NAP + (used ? HOLE : "") + '" ' + gold + '/><path d="M85 9V54" stroke="#775e32" stroke-width="2.5" stroke-dasharray="4 5"/><text x="15" y="29" class="nap__k1">Free nap</text><text x="15" y="49" class="nap__k2">1 per run</text>' + (used ? "" : '<circle cx="108" cy="31" r="12" fill="none" stroke="#775e32" stroke-width="2.5" stroke-dasharray="4 5"/>') + '</g>' + (used ? '<circle class="nap__o" cx="116" cy="66" r="10.500" ' + gold + '/>' : ""); return s;
  }
  /* week.css comes when it is needed: until it is there the thing keeps its room and shows nothing */
  const dressed = n => { n.style.visibility = "hidden"; style().then(() => { n.style.visibility = ""; }); return n; }, coin = mood => { const n = root.STK.penny(mood, true); n.setAttribute("aria-hidden", "true"); return n; };
  const stub_ = () => { const {h} = root.AR; return h("div", "nap__f", ticket(true), h("p", null, h("b", null, "That was the only time."), " Forget again and it's the island.")); }, stub = () => dressed(stub_());
  /* her little face on the corner of somebody she picked for */
  const on = guy => { style(); return root.AR.h("span", "penw", guy, coin("smug")); };
  function hint(d){ const P = penny(d); if (!P || (P.k !== "free" && P.k !== "used")) return null; const {h} = root.AR; return dressed(h("div", "naph" + (P.used ? " is-used" : ""), h("span", "naph__c", coin(P.used ? "sleep" : "smug")), h("p", null, h("b", null, P.t), " " + P.p))); }
  function nap(d, o){
    o = o || {}; const P = penny(d, o.hush); if (!P || P.k === "free" || P.k === "used") return null; const {h} = root.AR, g = d.group, nba = d.sport === "nba", b = d.board, all_ = g.id ? "?g=" + encodeURIComponent(g.id) : "", up = !!b && at(d).k === "pick", to = "/knockout" + (nba ? "?league=nba" : "?league=nfl");
    const [t, href] = P.hush ? ["See how she did", to] : up ? ["Pick your 3", to] : P.k === "on" ? ["Watch her picks", "/sweat"] : P.bad && !(d.board && d.board.final) ? ["Go to the island", "/island" + all_ + "&league=" + (nba ? "nba" : "nfl")] : ["See your group", "/group" + all_]; let go = o.go; if (go === undefined){ go = h("a", "btn is-go btn--loud nap__go", t); go.href = href; }
    const n = h("section", "nap" + (P.bad ? " is-bad" : P.k === "on" ? "" : " is-ok"), h("span", "nap__c", coin(P.bad ? "sad" : P.k === "on" ? "happy" : "smug")), h("div", "nap__t", h("h2", "nap__h", P.t), h("p", "nap__p", ...P.p.split(/(?<=\.) /).flatMap((t, i) => [i ? " " : null, h("span", null, t)]))), stub_(), go || null), R = root.REMIND, wake = R && !R.on() && R.left(nba ? "nba" : "nfl") ? root.AR.btnIco(R.icon(), "Wake me up next time", "btn nap__wake", () => R.open()) : null; if (wake) n.append(wake);      /* who slept once is who wants the ping (remind.js, on the pages that have it) */
    n.setAttribute("aria-label", "Penny covered you"); return dressed(n);
  }

  /* ---------- the vote of the last round (jury-brain.js) ---------- */
  const vote = d => { const J = d && d.board && d.group && d.group.jury; if (!J || !all(d.group).some(r => r.me)) return ""; if (J.open) return J.can ? J.mine ? "in" : "todo" : "others"; return d.board.status === "final" || !(J.votes || []).length || (box() && box().get("ko_pot" + NBA(d)) === key(d)) ? "" : "pot"; };
  const fav = d => { const J = d && d.group && d.group.jury; return J && !J.open && J.fav && vote(d) !== "pot" ? J.fav : null; };
  let jury_ = null; const jury = () => jury_ || (jury_ = Promise.all(["/jury-brain.js", "/jury.js"].map(src => new Promise((ok, no) => { const x = document.createElement("script"); x.src = src; x.async = false; x.onload = ok; x.onerror = no; document.head.append(x); }))).then(() => root.JURY.css).then(() => root.JURY, () => { jury_ = null; return null; }));

  root.WEEK = {ours, at, need, story, penny, hint, nap, stub, ticket, on, keep, ride, speak, spoke, key, nick, SAID, vote, fav, jury, loot, crown, thief, odds, chase, price};
})(typeof window === "undefined" ? globalThis : window);
