/* Trapdoor tonight: the whole group on the floor in the same minute, every night at nine in New York (six on the Pacific coast). This file knows the hour, reads out of the group chat who is in and
   who has the crown, works out the key of the group's own room, and draws the card on /group, the cards in the chat and the row on the front page. The show itself is trapdoor.js.
   Nothing here needs anything new on a server. What there is to know stands in the chat as plain sentences (dare.js writes and reads them):
     "I'm in for Trapdoor tonight."              only the first one of the day writes it, everybody after that is a thumbs up on it: eight friends are one ping and not eight. The code of the room travels behind it
     "I won Trapdoor tonight. Jake fell at 9."   one a night. The king of the floor and his nights in a row come out of these
   The room is a live link like any other (room.js), but its key never goes into the chat: every phone works it out by itself from the group's id, its invite code and the day.
   Without a page (node runs it, tests/trapdoor/brain.mjs):
     TN.night(now)                  {day, at, doors, end, ph:"before"|"doors"|"on"|"after", next, turns}      TN.time(ms, zone) "6 pm"
     TN.key(group, code, day)       TN.id(group, day) the name of the room inside, the same on every phone      TN.man(user) who somebody is in there
     TN.look(messages, now, men)    what the chat knows: {night, first, codes, wrote, thumbs, mine:"wrote"|"thumb"|"", won, alone, king:{day, id, name, house, run, gap, falls}}
   On a page:
     TN.group(o)  the card on /group      TN.card(m, L, o)  one card in the chat      TN.sig()  what a card in the chat hangs on      TN.home()  the row on the front page      TN.make(key, text)  a room with this key
     o, from group.js: {g:{id, code, name}, me, men:[{id, name, avatar, me}], M: the messages, ready: the chat is there, say(text), react(m, e, on), options, hold, under, reactBtn, faceOf, nm, list} */
(function(root){
  "use strict"; if (root.TN) return;
  const TN = root.TN = {}, NY = "America/New_York", MIN = 6e4, UP = TN.UP = "👍", F = new Intl.DateTimeFormat("en-CA", {timeZone:NY, year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", second:"2-digit", hourCycle:"h23"});
  Object.assign(TN, {HOUR:21, DOORS:10 * MIN, LONG:5 * MIN});

  /* ---------- the hour. By the clock on the wall in New York, also in the two weeks when the rest of the world has not changed its clocks yet ---------- */
  const ny = ms => { const p = Object.fromEntries(F.formatToParts(new Date(ms)).map(x => [x.type, x.value])); return {d:p.year + "-" + p.month + "-" + p.day, h:Number(p.hour), ms:Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second))}; };
  const plus = TN.plus = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  TN.at = (day, hour) => { const want = Date.parse(day + "T00:00:00Z") + (hour === undefined ? TN.HOUR : hour) * 36e5; let t = want + 5 * 36e5; for (let i = 0; i < 3; i++) t += want - ny(t).ms; return t; };
  /* the day is the day of the daily games: it turns over at four in the morning, so a night belongs to the evening it began on */
  TN.night = now => { const p = ny(now), day = p.h < 4 ? plus(p.d, -1) : p.d, at = TN.at(day), doors = at - TN.DOORS, end = at + TN.LONG; return {day, at, doors, end, ph:now < doors ? "before" : now < at ? "doors" : now < end ? "on" : "after", next:TN.at(plus(day, 1)), turns:TN.at(plus(day, 1), 4)}; };
  TN.time = (ms, zone) => new Intl.DateTimeFormat("en-US", Object.assign({hour:"numeric", minute:"2-digit"}, zone ? {timeZone:zone} : {})).format(new Date(ms)).toLowerCase().replace(/\s/g, " ").replace(":00", "");

  /* ---------- the room ---------- */
  const boil = (w, n) => { let a = 2166136261, b = 5381; for (const c of String(w)){ const x = c.charCodeAt(0); a = Math.imul(a ^ x, 16777619); b = Math.imul(b, 33) ^ x; } a ^= a >>> 15; a = Math.imul(a, 2246822507); a ^= a >>> 13; return (a >>> 0).toString(36).padStart(7, "0").slice(-4) + (b >>> 0).toString(36).padStart(7, "0").slice(-(n - 4)); };
  TN.id = (group, day) => "n" + boil(group + "|" + day, 7); TN.man = user => "m" + boil(user, 7);
  /* 128 bit out of what only this group knows. The server of the chat could work it out too, and that is said: this show lives in the group chat like everything somebody writes there */
  TN.key = async (group, code, day) => { const b = new Uint8Array(await root.crypto.subtle.digest("SHA-256", new TextEncoder().encode(["exile trapdoor tonight", group, code, day].join("|")))).slice(0, 16); return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };

  /* ---------- what stands in the chat ---------- */
  const first = n => String(n || "").split(" ")[0], names = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1];
  TN.look = (M, now, men) => {
    const n = TN.night(now), T = (men || []), L = (M || []).filter(m => m && m.kind === "say" && m.user && typeof m.id === "number").map(m => ({m, c:root.DARE.read(m.text), at:Date.parse(m.at)})).filter(x => x.c && x.c.t === "night").sort((a, b) => a.m.id - b.m.id); L.forEach(x => { x.day = TN.night(x.at).day; });
    const today = L.filter(x => x.day === n.day), IN = today.filter(x => (x.c.how === "in" || x.c.how === "open") && x.at < n.end), f = IN[0] && IN[0].m, up = f && (f.reacts || []).find(r => r.e === UP), wrote = []; IN.forEach(x => { if (x.c.how === "in" && !wrote.some(u => u.id === x.m.user.id)) wrote.push(Object.assign({}, x.m.user, {me:!!x.m.me})); });
    /* a win only counts when its show has begun: "I won" at noon is a joke. The first one of a night is the one */
    const nights = new Map(); L.forEach(x => { if (x.c.how === "won" && x.at > TN.at(x.day) + 2e4 && !nights.has(x.day)) nights.set(x.day, x); });
    const who = x => { const c = x.c; if (c.house) return {id:"house " + c.win.toLowerCase(), name:c.win, house:c.win.toLowerCase()}; if (!c.win) return {id:x.m.user.id, name:x.m.user.name, avatar:x.m.user.avatar, me:!!x.m.me}; const p = T.find(q => q.name === c.win) || T.find(q => first(q.name) === c.win); return p ? {id:p.id, name:p.name, avatar:p.avatar, me:!!p.me} : {id:"name " + c.win.toLowerCase(), name:c.win}; };
    const D = [...nights.keys()].sort().reverse(); let king = null; if (D.length){ const w = who(nights.get(D[0])); let run = 1, gap = false; while (D[run] && who(nights.get(D[run])).id === w.id){ if (plus(D[run], 1) !== D[run - 1]) gap = true; run++; } king = Object.assign(w, {day:D[0], run, gap, falls:nights.get(D[0]).c.falls, by:nights.get(D[0]).m}); }
    return {night:n, first:f || null, codes:[...new Set(IN.filter(x => x.c.code).map(x => x.c.code))], wrote, thumbs:up ? up.n : 0, mine:IN.some(x => x.m.me && x.c.how === "in") ? "wrote" : up && up.mine ? "thumb" : "", won:nights.get(n.day) || null, alone:today.some(x => x.c.how === "alone"), rang:today.some(x => x.c.how === "open"), king};
  };
  TN.crown = k => k.run > 1 ? k.run + (k.gap ? " times" : " nights") + " in a row." : "";
  /* who is in, in words. L: people with a name, more: how many are in that we have no name for */
  TN.words = (L, more) => { const l = L.slice().sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0)).map(p => p.me ? "You" : first(p.name)), over = Math.max(0, l.length - 4), n = (over > 1 ? l.slice(0, 3).concat(over + 1 + (more || 0) + " more") : l.concat(more ? [more + " more"] : [])); return !n.length ? "Nobody yet. Go first." : names(n) + (n.length > 1 || n[0] === "You" ? " are" : " is") + " in."; };
  if (!root.document) return;

  /* ---------- on a page: the room. room.js always makes a key of its own, this one has to be the one that everybody can work out ---------- */
  TN.make = async (key, text) => { const C = (root.EXILE || {}).supabase || {}, c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(C.url + "/rest/v1/rpc/rm_new", {method:"POST", headers:{apikey:C.key, "Content-Type":"application/json"}, body:JSON.stringify({p_kind:"trapdoor", p_body:await ROOM.lock(key, "trapdoor", text)}), signal:c.signal, keepalive:true}), d = r.ok ? await r.json() : null; return d && d.code ? {code:d.code, v:d.v || 1} : null; } catch (_) { return null; } finally { clearTimeout(t); } };

  /* ---------- the card on /group and the cards in the chat ---------- */
  const AR = root.AR, EX = root.EX, STK = root.STK; if (!AR || !EX || !STK) return; const {h, ico, btn} = AR, el = EX.el, UTIL = {seen:new Map(), asked:"", at:0, busy:false, err:"", faces:new Set(), clock:0}, GO = g => "/trapdoor?tonight" + (g ? "&g=" + g : "");
  const script = (k, src) => root[k] ? Promise.resolve() : new Promise((ok, no) => { const s = el("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("No connection.")); document.head.append(s); }), tools = () => script("ROOM", "/room.js").then(() => script("TD", "/trapdoor-brain.js"));
  let dressed = false; const dress = () => { if (dressed) return; dressed = true; const l = el("link"); l.rel = "stylesheet"; l.href = "/trapdoor-tonight.css"; document.head.append(l); };
  /* a drum on two chains, the one from the show */
  const drum = () => { const n = document.createElement("span"); n.innerHTML = '<svg viewBox="0 0 340 118" aria-hidden="true"><defs><linearGradient id="tn-s" x1="0" x2="1"><stop offset="0" stop-color="#7E8CC4"/><stop offset=".3" stop-color="#EAF0FF"/><stop offset=".62" stop-color="#A7B5E4"/><stop offset="1" stop-color="#5C6BA8"/></linearGradient></defs><g fill="none"><path d="M40-150V56M300-150V56" stroke="#0A1440" stroke-width="10"/><path d="M40-150V56M300-150V56" stroke="#B7C5F5" stroke-width="5" stroke-dasharray="9 5"/></g><path d="M12 62v24c0 17 71 30 158 30s158-13 158-30V62z" fill="url(#tn-s)" stroke="#0A1440" stroke-width="5"/><ellipse cx="170" cy="62" rx="158" ry="29" fill="#0A1440"/><ellipse cx="170" cy="62" rx="148" ry="24.500" fill="none" stroke="#0A1440" stroke-width="10"/><ellipse cx="170" cy="62" rx="148" ry="24.500" fill="none" stroke="#FFC838" stroke-width="10" stroke-dasharray="15 13"/><ellipse cx="170" cy="62" rx="133" ry="19.500" fill="#C3CFF7"/><path d="M38 62H302" stroke="#0A1440" stroke-width="3"/></svg>'; return n.firstChild; };
  const crown = () => { const n = h("span", "tn__cr", STK.crown()); n.setAttribute("aria-hidden", "true"); return n; }, faceK = (o, k, mood) => k.house ? STK.guy(mood || "smug", k.house) : o && k.me ? o.faceOf(Object.assign({}, k, o.me)) : AR.guy(k, mood || "smug"), kingF = (o, k) => h("span", "tn__kf", h("span", "guy", faceK(o, k)), crown());

  /* everybody who said yes, with a face where we know one: who wrote it stands in the chat, the thumbs stand in the room */
  let O = null, L = null; const here = o => { const n = TN.night(AR.now()), f = L && L.night.day === n.day && L.first && L.first.id, P = [], add = (id, name, me) => { if (!P.some(p => p.id === id)) P.push(Object.assign({id, name}, (o.men || []).find(m => m.id === id) || {}, {me:!!me})); }; if (L.mine && o.me) add(o.me.id, o.me.name, true); L.wrote.forEach(u => add(u.id, u.name, o.me && u.id === o.me.id)); [...UTIL.seen.values()].forEach(m => { if (m.day === n.day && m.g === o.g.id) add(m.x, m.n, o.me && m.x === o.me.id); }); return {P, more:Math.max(0, L.wrote.length + (f ? L.thumbs : 0) - P.length), n}; };
  TN.sig = () => { const n = TN.night(AR.now()); return [n.day, n.ph, UTIL.seen.size, UTIL.busy, UTIL.err, L && L.mine, L && L.king && L.king.day, L && L.first && L.first.id].join(); };
  const take = (o, x, day) => Object.values(x.men).forEach(m => { if (m.off !== 1 && /^[0-9a-f-]{30,36}$/i.test(m.x)) UTIL.seen.set(m.p, {x:m.x, n:m.n, day, g:o.g.id, off:m.off, h:m.h}); });
  /* a look into the room: only when there are thumbs without a face, and not often */
  async function peek(o){
    const n = L.night, k = [o.g.id, n.day, L.thumbs, L.codes[0]].join(); if (!L.codes.length || n.ph === "after" || !o.g.code || UTIL.asked === k || Date.now() - UTIL.at < 6e3 || !here(o).more) return; UTIL.asked = k; UTIL.at = Date.now();
    try { await tools(); const key = await TN.key(o.g.id, o.g.code, n.day), id = TN.id(o.g.id, n.day); for (const code of L.codes){ const got = await ROOM.open({code, key}, "trapdoor"), x = got.text && TD.unpack(got.text); if (x && x.id === id){ const was = UTIL.seen.size; take(o, x, n.day); if (UTIL.seen.size !== was) o.list(); return; } } } catch (_) {}
  }
  /* "I'm in" and "Me too". The first one makes the room and writes the sentence, everybody after that puts a thumb on it. Both write their name into the room, so nobody is only a number */
  async function yes(o){
    if (UTIL.busy || !L || L.mine) return; UTIL.busy = true; UTIL.err = ""; AR.buzz(12); o.list();
    try {
      const n = TN.night(AR.now()), first_ = L.first, codes = L.codes.slice(); let code = "";
      try { await tools(); const key = await TN.key(o.g.id, o.g.code, n.day), id = TN.id(o.g.id, n.day), mine = N => { const m = TD.join(N, TN.man(o.me.id), {n:first(o.me.name), x:o.me.id}); if (!m.h) m.off = 2; return N; }; let N = null, r = null, got = null; for (const c of codes){ got = await ROOM.open({code:c, key}, "trapdoor"); const x = got.text && TD.unpack(got.text); if (x && x.id === id){ N = x; r = {code:c, key}; break; } }
        if (r){ mine(N); take(o, N, n.day); const Y = ROOM.sync({kind:"trapdoor", id, path:"/trapdoor", room:r, got, read:() => TD.pack(N), merge:t => { const x = TD.unpack(t); if (x) N = TD.merge(N, x); }, news:() => {}, long:() => location.origin + GO()}); Y.push(); setTimeout(() => Y.stop(), 5e3); }
        else if (ROOM.on && !codes.length){ N = mine(TD.night(id, n.at)); take(o, N, n.day); const x = await TN.make(key, TD.pack(N)); code = x ? x.code : ""; } } catch (_) {}      /* no room? The word counts anyway, the lobby makes one later */
      if (first_) await o.react(first_, UP, true); else o.say(root.DARE.write({night:"in", code}));
    } finally { UTIL.busy = false; o.list(); }
  }
  /* the button that fits the hour. small: in the chat */
  function act(o, small){
    const n = TN.night(AR.now()), link = (t, cls) => { const a = h("a", "btn " + (small ? "" : "btn--loud ") + (cls || "is-go"), t); a.href = GO(o.g.id); return a; }; if (n.ph === "doors") return link("Get on the floor"); if (n.ph === "on") return link("Watch"); if (n.ph === "after") return null; if (L.mine) return h("p", "tn__ok", ico("check"), "See you at " + TN.time(n.at) + ". Come early.");
    const b = btn(UTIL.busy ? "One second" : L.first ? "Me too" : "I'm in", "btn is-go" + (small ? "" : " btn--loud"), () => yes(o)); b.disabled = UTIL.busy; return b;
  }
  /* where they stand: the first ones in front, the next ones behind them and higher */
  const SEAT = {1:[[50, -10]], 2:[[38, -8], [62, -8]], 3:[[50, -13], [27, -3], [73, -3]], 4:[[39, -13], [61, -13], [20, 1], [80, 1]], 5:[[50, -13], [29, -9], [71, -9], [14, 3], [86, 3]], 6:[[50, -14], [31, -11], [69, -11], [15, -1], [85, -1], [41, 21]], 7:[[50, -14], [31, -11], [69, -11], [15, -1], [85, -1], [40, 22], [60, 22]], 8:[[50, -14], [31, -11], [69, -11], [15, -1], [85, -1], [40, 22], [60, 22], [24, 24]]};
  function stage(o, P, more, king){
    const s = h("div", "tn__st", drum()); s.setAttribute("aria-hidden", "true"); if (king){ s.append(h("span", "tn__m is-king", h("span", "guy", faceK(o, king)), crown())); return s; } const all = P.slice(0, more || P.length > 8 ? 7 : 8), rest = P.length - all.length + more, S = SEAT[Math.min(8, all.length + (rest ? 1 : 0))] || [];
    all.forEach((p, i) => { const m = h("span", "tn__m" + (p.me ? " is-me" : "") + (UTIL.faces.has(p.id) ? "" : " is-new"), o.faceOf(p), el("i", null, p.me ? "You" : first(p.name))); UTIL.faces.add(p.id); m.style.setProperty("--x", S[i][0] + "%"); m.style.setProperty("--y", S[i][1] + "px"); m.style.setProperty("--z", 40 - S[i][1]); s.append(m); }); if (rest){ const q = S[all.length], m = h("span", "tn__m is-more", "+" + rest); m.style.setProperty("--x", q[0] + "%"); m.style.setProperty("--y", q[1] + "px"); m.style.setProperty("--z", 40 - q[1]); s.append(m); } return s;
  }
  let box = null, was = "", turn = 0;
  TN.group = o => {
    O = o; if (!o || !o.g || !o.g.id || !o.ready){ if (box) box.hidden = true; return; } const now = AR.now(), n = TN.night(now); L = TN.look([...o.M.values()], now, o.men); const {P, more} = here(o), k = L.king, reign = k && now < TN.at(TN.plus(k.day, 1)) + TN.LONG, over = n.ph === "after", kingNow = over && reign && k.day === n.day; peek(o);
    clearTimeout(turn); turn = setTimeout(() => { if (O) O.list(); }, Math.min(2 ** 30, Math.max(500, (n.ph === "before" ? n.doors : n.ph === "doors" ? n.at : n.ph === "on" ? n.end : n.turns) - now + 300)));
    if (!box){ dress(); box = h("section", "tn"); box.id = "g-tonight"; box.setAttribute("aria-label", "Trapdoor tonight"); const at = document.getElementById("g-week") || document.getElementById("g-go"); if (!at) return; at.after(box); } box.hidden = false;
    const sig = JSON.stringify([o.g.id, TN.sig(), P.map(p => p.id), more, k && [k.id, k.day, k.run, k.name], L.alone, (o.men || []).length]); if (sig === was && box.isConnected) return; was = sig; box.dataset.ph = kingNow ? "king" : n.ph;
    const T = TN.time(n.at), clock = (iso, t) => { const b = el("b", "n"); AR.count(b, new Date(iso).toISOString(), () => { if (O) O.list(); }); return h("span", "tn__c", el("span", null, t), b); }, board = (pl, t, c) => h("div", "tn__bd", el("span", "tn__pl", pl), el("b", "tn__t" + (t.length > 8 ? " is-long" : ""), t), c), ring = k && !kingNow && reign ? h("div", "tn__k", kingF(o, k), h("span", null, el("b", null, "King of the floor: " + (k.me ? "you" : first(k.name)) + "."), (TN.crown(k) || "The crown is on the line tonight.") + (k.house ? " A house player. Do something." : ""))) : null;
    const words = (a, b) => h("p", "tn__w", a, b ? el("small", null, b) : null), kids = n.ph === "before" ? [board("Trapdoor tonight", T, clock(n.at, "starts in")), stage(o, P, more), words(TN.words(P, more), P.length + more ? "The whole group, the same minute. One is left." : "The whole group on one floor. Wrong answer, long way down."), act(o)]
      : n.ph === "doors" ? [board("Trapdoor tonight", "Doors open", clock(n.at, "starts in")), stage(o, P, more), words(TN.words(P, more)), act(o)] : n.ph === "on" ? [board("Trapdoor", "It is on", h("span", "tn__c", "Live")), stage(o, P, more), words("They are falling right now."), act(o)]
      : kingNow ? [board("King of the floor", k.me ? "You" : first(k.name), h("span", "tn__c", el("b", null, k.run > 1 ? "x" + k.run : ""))), stage(o, [], 0, k), words(TN.crown(k) || "First night with the crown.", "The next show is tomorrow at " + TN.time(n.next) + "." + (k.house ? " A house player has it. Take it back." : ""))]
      : [board("Trapdoor", TN.time(n.next), h("span", "tn__c", "tomorrow")), words(L.alone ? "Somebody stood there all alone tonight." : "No show tonight. The crown is still free.", "The doors open ten minutes before.")];
    if (n.ph === "before" && L.mine){ const a = h("a", "tn__x", "Look at the floor"); a.href = GO(o.g.id); kids.push(a); } box.replaceChildren(...kids.concat(ring).filter(Boolean));
  };

  /* one evening in the chat is two cards at most: who is in, and who won */
  TN.card = (m, X, o) => {
    dress(); const c = root.DARE.read(m.text), n = TN.night(AR.now()), day = TN.night(Date.parse(m.at)).day, today = day === n.day, li = (cls, ...k) => { const x = h("li", "cd " + cls, ...k); x.dataset.id = m.id; return x; }, more = m.st ? null : o.reactBtn(m), under = o.under(Object.assign({}, m, {reacts:(m.reacts || []).filter(r => r.e !== UP || c.how === "won" || c.how === "alone")})); if (!L) L = TN.look([...o.M.values()], AR.now(), o.men);
    if (c.how === "won"){ const K = TN.look([...o.M.values()], TN.at(day) + 36e5, o.men).king, k = K && K.day === day ? K : {name:c.win || (m.user || {}).name, id:(m.user || {}).id, run:1}, man = x => (o.men || []).find(p => p.name === x || first(p.name) === x) || {id:"n " + x, name:x}; return li("cd--tn cd--crown", h("div", "cd__b", h("div", "cdn__k", kingF(o, k), h("div", null, el("small", null, "King of the floor"), el("b", null, k.me ? "You" : first(k.name)), el("em", null, TN.crown(k) || (k.house ? "From the house" : "Won Trapdoor"))), more), c.falls.length ? h("ul", "cdn__q", ...c.falls.map(([w, q]) => { const p = man(w); return h("li", null, h("span", "guy", AR.guy(p, "sad")), p.me ? "You" : w, el("b", null, q > 12 ? "Final" : "Q" + q)); })) : null), under); }
    if (c.how === "alone") return li("cd--tn cd--none", h("div", "cd__b", h("div", "cdn__k", h("span", "tn__kf", AR.guy(m.user || {}, "sad")), h("div", null, el("b", null, "Nobody came"), el("small", null, (m.me ? "You were" : o.nm(m.user) + " was") + " at Trapdoor all alone. " + (today ? "Next one tomorrow at " + TN.time(n.next) + "." : ""))), more)), under);
    const f = today ? here(o) : (() => { const P = []; X.forEach(x => { const d = root.DARE.read(x.text); if (d && d.how === "in" && x.user && !P.some(p => p.id === x.user.id)) P.push(Object.assign({}, x.user, {me:!!x.me})); }); const up = (X[0].reacts || []).find(r => r.e === UP); return {P, more:up ? up.n : 0}; })(), P = f.P.slice(0, f.more || f.P.length > 6 ? 5 : 6), rest = f.P.length - P.length + f.more, ph = today ? n.ph : "after";
    const row = h("div", "cdn__l", ...P.map(p => h("span", "cdn__f", o.faceOf(p), el("span", null, p.me ? "You" : first(p.name)))), rest ? h("span", "cdn__f", el("i", null, "+" + rest), el("span", null, "more")) : null), b = today && !m.st ? act(o, true) : null, won = today && L.won;
    return li("cd--tn tile--trapdoor" + (ph === "after" ? " is-old" : ""), h("div", "cd__b", h("header", "cd__h", h("span", "cd__s", AR.sticker("trapdoor")), h("span", "cd__ht", el("b", null, "Trapdoor"), el("small", null, ph === "before" ? "Tonight at " + TN.time(n.at) : ph === "doors" ? "The doors are open" : ph === "on" ? "It is on right now" : won ? "It is over" : "That was " + (today ? "tonight" : "the night of " + new Intl.DateTimeFormat("en-US", {month:"short", day:"numeric", timeZone:"UTC"}).format(new Date(day + "T12:00:00Z"))))), more), row, b ? h("div", "cdn__a", b) : h("div", "cdn__a")), under);
  };

  /* the front page, only for somebody with a group and only from the afternoon on. It asks nobody: who is in stands on the floor itself */
  TN.home = () => { const g = AR.store.get("ko_group"), n = TN.night(AR.now()); if (!g || !document.documentElement.classList.contains("signed-in") || AR.now() < n.at - 6 * 36e5 || AR.now() >= n.end) return null; dress(); const hot = n.ph !== "before", k = el("span", "tnr__c n"), a = h("a", "tnr" + (hot ? " is-hot" : ""), h("span", null, AR.sticker("trapdoor")), h("span", null, el("b", null, n.ph === "on" ? "It is on" : hot ? "The doors are open" : "Trapdoor tonight"), el("small", null, n.ph === "on" ? "Your group is falling right now." : hot ? "Your group is on the way to the floor." : TN.time(n.at) + ". Your whole group, one floor.")), n.ph === "on" ? null : k); if (n.ph !== "on") AR.count(k, new Date(n.at).toISOString(), () => a.replaceWith(TN.home() || "")); a.href = hot ? GO(g) : "/group?g=" + g + "#g-tonight"; return a; };
})(typeof window === "undefined" ? globalThis : window);
