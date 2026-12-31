/* What stands where on /group, and why. A group is a home and not a feed: whoever opens it on a Tuesday at noon wants something else than on a Sunday at kickoff. This file knows the
   moment, says in two short sentences where I stand, what has changed since I was here, and which parts of the page are open. Everything else is one line that opens on a tap.
     ORDER.moment(f)          the name of the moment, one of the keys of TABLE
     ORDER.plan(k, f, o)      {k, now:[parts that are open, in this order], rest:[["table", [parts]], ["road", [...]], ["fun", [...]]]}      o: {have:[parts that are there], mine:{road:1, week:0}, all:true, herald: ask for it (herald.js), scr: today's Scramble is there, wide: a window like on a laptop (group.js)}
     ORDER.me(f)              {tone, word, line, mood}: the big word of the first screen and the one line under it
     ORDER.boss(f, o)         for whoever runs the group: the one thing to do right now and the sentence for the real group chat, or null. Nobody else ever sees it
     ORDER.snap(f)            what is worth remembering of this moment. ORDER.news(was, is, f) what is new since then, the most important first: [{k, t, who:[ids], go}]
     f, from group.js: {now, sp:"nfl"|"nba", players, b:{id, name, first, last, final}|null, next:{name, opens, new_run}|null, early: the name of a board that closed before anybody here had a pick (then b is null), ended: that board is over by now, old: they have played before, on, over, hush, counted, can: it can still be picked, fresh: my first
       minutes in here, me:{zone:"safe"|"low"|"out"|"back", picked, hits, chance, how, left, lead, isle: I started this round on the island}|null, low, safe, out, picked, cut, back, left: still in, goes: who went home, asleep:[first names], pen: what Penny did for me or could do (WEEK.penny in week-brain.js) or null,
       loot: the last round and the island can steal the crown, crown: its sentences (WEEK.crown), price: "Maya has 2. You need 3." for me on the island (WEEK.price), thief: the first name of whoever on the island has the crown right now (not me), champ: the id of who won, stolen: somebody from there took it,
       men:[ids], pk:[ids who picked], under:[ids below the line], three:[ids with 3 of 3], jury: whoever is out has a vote in this round, vote: mine (WEEK.vote in week-brain.js), tonight:{at, end}|null, when(iso) the words for a time}
   No page in here: node runs it (tests/group/order.mjs). */
(function(root){
  "use strict";
  const MIN = 6e4, H = 36e5, T = Date.parse;
  /* the table: the moment, and the parts that have something to say then. What is not named stands further down, folded, in the chapter it belongs to */
  const TABLE = {
    alone:["do", "tonight"],                        /* just me */
    fresh:["race", "week", "stakes"],               /* I came in a minute ago: who is here, whom do I play, what can happen to me */
    todo:["week", "stakes", "race"],                /* the board is up, my three are missing */
    ready:["stakes", "week", "race"],               /* mine are in, nothing has started: now it is about the others */
    live:["race", "week", "stakes"],                /* games on, I am over the line */
    low:["race", "stakes", "week"],                 /* games on, I am below it: how far, what I would have to do, and at least I beat Jake */
    sea:["race", "isle", "week"],                   /* games on, I am in exile and swimming */
    isle:["isle", "week", "pot"],                   /* in exile, before the games */
    hush:[],                                        /* it is counted and I have not seen it: nothing here gives it away */
    after:["past", "isle", "table"],                /* the night of the count */
    idle:["tonight", "pot", "table"],               /* nothing on: what the group does together today */
    early:["do", "tonight", "road"]                 /* the board closed before anybody in here had a pick: something to play until the next one, and what is coming */
  };
  const CHAPTERS = [["table", ["race", "week", "table"]], ["road", ["road", "past", "won"]], ["fun", ["tonight", "stakes", "isle", "pot", "rivals", "do"]]], NIGHT = ["todo", "ready", "isle", "after", "idle", "early", "fresh"], ASK = {alone:0, early:0, idle:1, ready:1}, PLAY = ["idle", "early"], AWAY = 10 * H, one = n => String(n).split(" ")[0], s_ = (n, w) => n + " " + w + (n === 1 ? "" : "s"), pc = c => Math.round(c * 100) + "%";
  const list = (L, max) => { const l = L.length > (max || 3) ? L.slice(0, (max || 3) - 1).concat(L.length - (max || 3) + 1 + " more") : L; return l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1]; };

  function moment(f){
    const me = f.me; if (f.players < 2) return "alone"; if (f.hush) return "hush"; if (!f.b) return f.early ? "early" : me && me.zone === "out" ? "isle" : "idle";
    if (f.over) return f.counted && f.now - T(f.b.last) > AWAY ? "idle" : "after"; if (f.on) return !me || !["low", "out"].includes(me.zone) ? "live" : me.zone === "low" ? "low" : "sea";
    if (me && me.zone === "out") return "isle"; if (me && !me.picked && f.can) return f.fresh ? "fresh" : "todo"; return "ready";
  }
  /* two things pull a part up, whatever the moment is: a show that starts soon, and somebody who calls the whole chat out */
  function plan(k, f, o){
    o = o || {}; const has = x => !o.have || o.have.includes(x), mine = o.mine || {}, soon = f.tonight && f.now < f.tonight.end && f.tonight.at - f.now < (NIGHT.includes(k) ? 3 : 1) * H, now = (TABLE[k] || TABLE.ready).slice();
    const m = f.me; if (m && !f.on && !f.hush && !f.champion && k !== "alone" && (m.zone === "out" || ["cut", "ghost", "exile"].includes(m.how))) now.splice(0, now.length, ...["isle"].concat(now.filter(x => x !== "isle")).slice(0, 3));      /* whoever went home lives on the island, and that is where their page starts: last words, the ghosts, the way back. Once games are on the line comes first */
    if (o.wide && f.b && !f.hush && !now.includes("race") && ["idle", "after", "isle"].includes(k)) now.splice(k === "after" ? 0 : 1, 0, "race");      /* a big window has the room: the line stays open between two boards too, as it ended */
    if (soon && k !== "hush" && !now.includes("tonight")){ if (NIGHT.includes(k)) now.unshift("tonight"); else now.splice(1, 0, "tonight"); } if (o.fight && k !== "hush" && !now.includes("rivals")) now.splice(Math.min(2, now.length), 0, "rivals");
    if (o.herald && k in ASK && !now.includes("herald")) now.splice(ASK[k], 0, "herald");      /* whoever runs the group has not let Exile into their real chat yet: asked where nothing is in a hurry, right after the group was made and between two boards */
    if (o.scr && PLAY.includes(k) && !now.includes("scr")) now.splice(now[0] === "isle" || (soon && now[0] === "tonight") ? 1 : 0, 0, "scr");      /* nothing to pick: the tiny games of today are what the whole group can do together right now. A show that starts soon and the island go first */
    const up = now.filter(x => has(x) && mine[x] !== 0); return {k, now:up, rest:CHAPTERS.map(([c, L]) => [c, L.filter(x => has(x) && !up.includes(x))]), open:x => up.includes(x) || !!o.all || mine[x] === 1};
  }

  /* ---------- where I stand ---------- */
  const HOW = {stay:["blue", "You survived", "smug"], win:["gold", "You won it all", "smug"], cut:["red", "You got exiled", "dead"], ghost:["red", "You forgot to pick", "sleep"], lost:["red", "So close", "sad"], back:["gold", "You are back", "smug"], exile:["sea", "Still in exile", "sad"]};
  function me(f){
    const m = f.me, k = moment(f), W = f.when || String, x = f.next, soon = f.b && T(f.b.first) - f.now, away = !x ? "The season is over." : T(x.opens) <= f.now ? x.name + " goes up any minute." : (w => /day$/.test(x.name) && w.startsWith(x.name.slice(0, 3)) ? x.name + "'s board opens at " + w.replace(/^\S+ /, "") : x.name + " opens " + w)(W(x.opens)) + ".",      /* a night is called like its day: never "Wednesday opens Wed 7 am" */
      out = (tone, word, line, mood) => ({k, tone, word, line, mood}), back = f.back > 1 ? "The best " + f.back + " down here get back in." : "The best one down here gets back in.", zz = f.asleep || [];
    /* I slept and Penny picked for me: that is the news, wherever I stand. The words are the ones of week-brain.js, the same on every page */
    const pen = f.pen && f.pen.used && f.pen.k !== "used" ? f.pen : null, word = t => t.replace(/\.$/, ""); if (pen && k !== "alone"){
      if (pen.hush) return out("dark", word(pen.t), pen.p, "sleep"); if (pen.k === "done") return out(pen.bad ? "red" : "ok", word(pen.t), pen.p, pen.bad ? "sad" : "happy");
      if (pen.k === "last") return m && m.zone === "out" ? out("sea", word(pen.t), pen.bad ? pen.p.split(". ")[0] + ". " + back : pen.p, "hope") : out(pen.bad ? "blue" : "ok", word(pen.t), pen.p, "happy");
      return out(m && m.zone === "low" && f.on ? "red" : "blue", word(pen.t), pen.p + (m && m.chance !== null && m.chance !== undefined && f.on && !(f.b && f.b.final) ? " " + pc(m.chance) + " to go home." : ""), "sleep"); }
    if (k === "alone") return out("blue", "Just you", "That makes you the champion and the loser. Bring somebody.", "hope");
    if (k === "hush") return out("dark", "It's decided", f.champion ? "One of you won it all. Look before somebody tells you." : f.goes ? (f.goes === 1 ? "One goes home." : f.goes + " go home.") + " Look before somebody tells you." : "Look before somebody tells you.", "hope");
    /* the last round, and somebody from the island won it: the word for it, and what it was for the others out there */
    const isle_ = !!m && !!m.isle && !!f.loot, end_ = isle_ && f.over && f.counted ? m.how === "win" ? ["gold", "You stole the crown", "smug"] : m.how === "exile" ? ["sea", m.hits >= 2 ? "So close" : "Not this time", "sad"] : null : null;
    if (f.over && !f.counted) return out("blue", "Counting", "The games are over. The final table is on its way.", "hope");
    if (f.over && m && m.how){ const h = end_ || HOW[m.how] || HOW.stay, late = k === "idle"; return out(late && h[0] === "red" ? "sea" : h[0], late && m.how === "stay" ? "Still in" : late && ["cut", "ghost"].includes(m.how) ? "On the island" : h[1], ["cut", "ghost", "exile"].includes(m.how) ? (f.stolen && f.champion ? one(f.champion) + " stole the crown. " : "") + (x && x.new_run ? "Then everybody is back in. " : "Next one is your way back. ") + away : m.how === "stay" ? (f.left ? f.left + " left. " : "") + away : (m.how === "lost" && f.stolen && f.champion ? one(f.champion) + " stole the crown from the island. " : "") + away, late && h[2] === "dead" ? "hope" : h[2]); }
    if (k === "early") return f.old ? out("blue", "Nobody picked", "So nobody goes home. " + away, "happy") : out("blue", "You're early", f.early + (f.ended ? " is over. " : " is locked. ") + away, "happy");
    if (!f.b) return out(m && m.zone === "out" ? "sea" : "blue", m && m.zone === "out" ? "On the island" : x ? "Day off" : "That's it", x ? away : "The season is over. See you next season.", x ? "happy" : "smug");
    if (f.over) return out("blue", "It's over", f.goes ? away : "Nobody picked, so nobody went home. " + away, "happy");
    if (!m) return out("blue", "Look around", away, "happy");
    if (f.on){
      const left = m.left === undefined ? "" : m.left ? s_(m.left, "pick") + " to go." : "All your picks are done.", ch = m.chance === null || m.chance === undefined ? "" : pc(m.chance);
      /* out there in the last round: more hits than everybody who is still in, and the crown is mine */
      if (isle_ && m.picked) return m.zone === "safe" ? out("gold", "The crown is yours", "Right now. " + left, "smug") : !m.left && m.chance !== null && m.chance !== undefined && m.chance < .005 ? out("sea", "Not this time", "Somebody has more. The next run starts with everybody.", "sad") : out("sea", m.hits ? s_(m.hits, "hit") + " at sea" : "Lost at sea", (ch ? ch + " to steal the crown. " : "") + (f.price || left), "hope");
      if (isle_) return out("sea", "On the island", f.can ? "Pick 3. " + f.crown.isle : "No picks, no crown. The next run starts with everybody.", f.can ? "hope" : "sleep");
      if (m.zone === "out" && f.jury) return out("sea", m.hits ? s_(m.hits, "hit") + " at sea" : "On the island", "Only one of them gets out alive. The next run starts with everybody, you too.", "hope");      /* the last round: nobody gets back in */
      if (m.zone === "out") return m.picked ? out("sea", m.hits ? s_(m.hits, "hit") + " at sea" : "Lost at sea", (ch ? ch + " to get back in. " : back + " ") + left, "hope") : out("sea", "Still in exile", "You never picked, so you stay a while.", "sleep");
      if (!m.picked) return out("red", "No picks", f.b.final ? "No picks, no crown. The next run starts with everybody." : "No picks is a ticket to the island.", "sleep"); if (m.zone === "low" && f.b.final && m.chance > .995) return out("red", "Not this time", "You can't win this one any more. The next run starts with everybody.", "sad");
      if (m.zone === "low") return out("red", "In danger", (f.thief ? f.thief + " is stealing the crown. " : "") + (ch ? f.b.final ? pc(1 - m.chance) + " to win it. " : ch + " to go home. " : "") + (m.left ? (m.left === 1 ? "Your last pick has to hit." : "One more hit can save you.") : "Now somebody else has to miss."), "panic");
      return m.lead ? out("gold", "On top", (f.b.final ? f.loot && f.out && f.crown.in_ ? f.crown.in_ + " " : "Only one gets out alive. " : "Everybody roots against you. ") + left, "smug") : out("blue", ch && !f.b.final && m.chance >= .4 ? "On the edge" : m.left ? "Safe for now" : "Looking good", (ch && !f.b.final && m.chance >= .05 ? ch + " to go home. " : f.b.final ? "Only one gets out alive. " : "") + left, "happy");
    }
    if (isle_) return !m.picked ? out("sea", "On the island", (f.vote === "in" ? "Your vote is in. " : "") + (f.can ? "Pick 3. " : "") + f.crown.isle, "hope") : f.vote === "todo" ? out("sea", "Going for it", "Your 3 are in. You have a vote too.", "hope") : out("sea", "Going for it", (f.vote === "in" ? "Your vote is in. " : "") + f.crown.isle, "hope");
    if (m.zone === "out" && f.jury) return out("sea", "On the island", f.vote === "in" ? "Your vote is in. Nobody knows until the first game." : "This is the last round. Your vote is what counts.", "hope");      /* nobody gets back in here, but whoever is out has a vote (jury.js) */
    if (m.zone === "out") return m.picked ? out("sea", "Fighting back", "Your 3 are in. " + back, "hope") : out("sea", "In exile", f.can ? "Pick 3. " + back : back, "hope");
    if (!m.picked && f.can){
      if (soon < 3 * H) return out("red", "Last call", f.pen ? "Your 3 are missing." : f.b.final ? "No picks, no crown." : "No picks is a ticket to the island.", "panic"); const w = zz.filter(n => n !== "You");
      return f.fresh ? out("blue", "You're in", f.b.final ? "Tap 3 picks. One of you wins it all." : "Tap 3 picks. The worst scores get exiled.", "happy") : out("blue", !f.picked ? "The board is up" : "No picks yet", !f.picked ? "Nobody has picked. Go first." : !w.length ? f.house && f.house.line || "Everybody is waiting for you." : f.picked + " of " + f.players + " are in. You and " + list(w) + " are not.", "sleep");
    }
    const home = f.b.final ? "Only one gets out alive." + (f.loot && f.out && f.crown.in_ ? " " + f.crown.in_ : "") : f.cut === 1 ? "One of you goes home." : f.cut + " of you go home.";
    return m.picked ? f.house && f.house.set ? out("ok", "Full house", f.house.all + " " + home, "smug") : out("ok", "You're set", f.house && f.house.line ? f.house.line : zz.length ? list(zz) + (zz.length > 1 ? " are" : " is") + " still asleep." : "Everybody is in. " + home, "smug") : out("blue", "Too late", "This board is closed for new picks.", "sad");
  }

  /* ---------- what is new since I was here ---------- */
  const snap = f => ({at:f.now, b:f.b ? f.b.id : "", st:!f.b ? "" : f.over ? f.counted ? "done" : "over" : f.on ? "on" : "up", men:f.men || [], pk:f.pk || [], low:f.on ? f.under || [] : [], three:f.three || [], out:(f.home || []), h:f.house ? {k:f.house.k, n:f.house.n, full:f.house.full, out:f.house.out, broke:f.house.broke} : null});
  /* was: a snap from before. is: the one of now. Nothing about a result as long as f.hush */
  function news(was, is, f){
    if (!was) return []; const N = [], add = (w, k, t, who, go) => N.push({w, k, t, who:who || [], go}), nm = f.name || String, gone = L => L.filter(x => x !== f.my), new_ = (a, b) => gone(a.filter(x => !(b || []).includes(x))), same = was.b === is.b, say = (L, one_, more) => list(L.map(nm)) + (L.length > 1 ? more : one_);
    const joined = new_(is.men, was.men), by = joined.map(x => f.by ? f.by(x) : null), one_ = by.length && by[0] && by.every(x => x === by[0]) ? by[0] : null; if (was.men.length && joined.length) add(one_ === f.my && one_ ? 97 : 85, "join", one_ ? (one_ === f.my ? "You" : nm(one_)) + " brought " + list(joined.map(nm)) + " in" : say(joined, " just joined", " just joined"), joined, "stage");      /* one_: who brought them, when the link says so */
    if (f.hush) return N;
    /* everybody is in, or a fire went out (crew-brain.js). The one who was missing at my last look is the last one who picked */
    const H = f.house && is.h, h0 = was.h; if (H && H.full && !(h0 && h0.k === H.k && h0.full)){ const l = h0 && h0.k === H.k && h0.out.length === 1 ? h0.out[0] : null; add(89, "full", "Full house." + (l ? (l === f.my ? " You were" : " " + nm(l) + " was") + " the last one" : f.house.row ? " " + f.house.row : ""), l ? [l] : [], "crew"); }
    if (H && H.broke && !(h0 && h0.broke === H.broke)) add(91, "broke", f.house.broken, f.house.bout.slice(0, 2), "crew");
    if (!same && is.b && is.st === "up") add(f.me && !f.me.picked ? 95 : 60, "board", f.b.name + " is up", [], "pick");
    if (is.st === "done" && (was.st !== "done" || !same)){ const g = (f.home || []); if (f.champion) add(92, "exiled", (f.me && f.me.how === "win" ? "You" : one(f.champion)) + (f.stolen ? " stole the crown" : " won it all"), f.champ ? [f.champ] : [], "past"); else if (g.length) add(92, "exiled", list(g.map(x => x === f.my ? "You" : nm(x))) + " got exiled", g, "past"); }
    if (is.st === "on"){ if (!same || was.st !== "on") add(70, "live", "The games are on", [], "race"); else { const fell = new_(is.low, was.low), up = gone((was.low || []).filter(x => !is.low.includes(x))); if (fell.length) add(88, "fell", say(fell, " dropped below the line", " dropped below the line"), fell, "race"); if (up.length) add(64, "up", say(up, " climbed back over the line", " climbed back over the line"), up, "race"); } const t = new_(is.three, same ? was.three : []); if (t.length) add(80, "three", say(t, " went 3 for 3", " went 3 for 3"), t, "race"); }
    if (is.st === "up"){ const p = new_(is.pk, same ? was.pk : []); if (p.length && !N.some(x => x.k === "full")) add(p.length > 1 ? 66 : 58, "picked", p.length >= f.players - 1 && f.players > 2 ? "Everybody else picked" : say(p, " picked", " picked"), p, "stage"); }
    return N.sort((a, b) => b.w - a.w);
  }
  /* ---------- the captain: whoever runs the group gets one job per moment, and it is one tap. Everybody in: null, and nothing of it is on the page ----------
     o: {name of the group, seats:[names on empty chairs], slept:[who forgot the last round], unit:"week"|"night", shut: when the board closes for good, when(iso) the words for a time with its zone, lead: who is on top}
     {k:"wake"|"seats"|"back"|"who"|"live"|"news"|"soon", t, p: two short lines, b: the button, say: the words for the chat, to:[who is asleep, for the poke in here], seats:[names for the link]}
     Before the count nobody is named for playing badly: who is missing gets an invitation, who is below the line is only a number. */
  function boss(f, o){
    o = o || {}; const S = o.seats || [], n = S.length, Z = (f.asleep || []).slice(), slept = o.slept || [], b = f.b, x = f.next, W = o.when || f.when || String, name = o.name || "The group", unit = o.unit || "week", all = f.players + n, by = L => list(L, 9), end = t => t.replace(/\s+/g, " ").trim(),
      opens = !x ? "" : T(x.opens) > f.now ? x.name + " opens " + W(x.opens) + "." : x.name + " opens any minute.", chairs = n ? by(S) + (n > 1 ? ": your seats are waiting." : ": your seat is waiting.") : "", is = (k, w) => k + " " + w + (k === 1 ? " is" : "s are"), out = (k, t, p, b, say, more) => Object.assign({k, t, p, b, say:end(say), to:[], seats:S}, more);
    if (f.hush || (f.players < 2 && !n)) return null;
    if (b && f.can && !f.over){
      const m = Z.length + n, till = "3 picks before " + W(f.on ? o.shut || b.last : b.first) + "."; if (m){
        const p = !n && Z.length < 3 ? by(Z) + (Z.length > 1 ? " are" : " is") + " asleep" : [Z.length ? Z.length + " asleep" : "", n ? n + (n > 1 ? " seats" : " seat") + " empty" : ""].filter(Boolean).join(", "), first = !f.picked;
        return out("wake", first ? b.name + " is open" : f.picked + " of " + all + " are in", first ? n ? n + (n > 1 ? " seats" : " seat") + " still empty" : "Nobody has picked yet" : p, first ? "Tell the chat" : !n ? "Wake up " + (m > 1 ? m : Z[0]) : !Z.length ? (n > 1 ? "Fill " + n + " seats" : "Call " + S[0]) : "Wake up " + m,
          name + ": " + (first ? b.name + " is open. " + till + (slept.length ? " " + by(slept) + ": we missed you last " + unit + "." : "") : f.picked + " of " + all + " are in. " + (Z.length ? by(Z) + ": " + till : "")) + " " + chairs + (first || Z.length ? "" : " " + till), {to:first ? [] : Z});      /* the board has just opened: everybody is told, nobody is poked */
      }
      if (!f.on) return null;      /* a full house: nothing to do, so nothing is here */
    }
    if (f.on && !f.over){ const men = f.players - (f.out || 0); return f.players < 2 ? null : out("live", "Send how it stands", "", "Send how it stands", name + ", right now: " + (o.lead ? o.lead + " is on top. " : "") + (f.low ? f.low + " of " + men + (f.low === 1 ? " is" : " are") + " below the red line. " : "Nobody is below the red line yet. ") + (b.final ? "One of us wins it all." : "Who goes home?"), {seats:[]}); }
    if (f.over && !f.counted) return null; if (b && !f.over) return null;
    const back = !x ? "" : x.new_run ? "New run, everybody is back in." : f.back > 0 ? "The best one on the island gets back in." : "";
    if (moment(f) === "after" && f.goes + (f.champion ? 1 : 0)) return out("news", "Send the news", "", f.champion ? "Send who won" : "Send who's out", name + ", " + b.name + ": " + (f.champion ? f.champion + (f.stolen ? " stole the crown from the island. " : " won it all. ") : list((f.home || []).map(i => (f.name || String)(i)), 9) + " got exiled. " + (f.left ? f.left + " left. " : "")) + opens, {seats:[]});
    if (!x) return null;
    if (f.early && f.old) return out("soon", "Wake the chat", opens, "Wake the chat", "Nobody in " + name + " picked in " + f.early + ", so nobody went home. " + opens + " Three taps and you're in. " + chairs);      /* all of them slept: nobody is singled out */
    if (slept.length) return out("back", slept.length > 1 ? slept.length + " slept last " + unit : slept[0] + " slept last " + unit, opens, "Get " + (slept.length > 1 ? slept.length : slept[0]) + " back", by(slept) + ": we missed you last " + unit + ". " + opens + " " + back + " " + chairs);
    if (n) return out("seats", is(n, "seat") + " empty", by(S), n > 1 ? "Fill " + n + " seats" : "Call " + S[0], chairs + " " + name + ". Pick 3, the worst scores get exiled. " + opens);
    if (f.players < 5 && !f.old && !b) return out("who", "Who's missing?", "Five or more is best.", "Who's missing?", "");
    return out("soon", "Tell the chat", opens, "Tell the chat", name + ": " + opens + " " + (x.new_run ? "New run, everybody is back in. One of us wins it all." : f.left > 1 ? f.left + " of us are still in. Who goes next?" : "Pick 3, the worst scores get exiled."), {seats:[]});
  }
  const ORDER = {TABLE, CHAPTERS, moment, plan, me, boss, snap, news, list, one}; root.ORDER = ORDER; if (typeof module !== "undefined" && module.exports) module.exports = ORDER;
})(typeof window !== "undefined" ? window : globalThis);
