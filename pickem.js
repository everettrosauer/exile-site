/* Beat the books: pick the winner of every nfl game of the week, or every nba game of the night. The opponent is "the books", a smug old ledger.
   He always takes the favorite and puts his star on the biggest one. End up with more points than him and you beat the books.
     A right pick is 1 point. An underdog under 35 percent is 2. Your star is worth 3, and minus 1 when it misses. He plays by the same rules.
     A game locks when it starts. Games that had started before your first pick count for nobody, so coming in late is no handicap.
     The feed forgets the chance once a game is on, so the last one seen before the start is kept next to the picks (or read from the closed lines).
   Picks live on this device ("pickem": the last 12 weeks and nights, and the record against him). A dare link carries them: ?league=nfl&key=16&p=...&from=Maya,
   four letters a game: three for the game, one for the side (a or h, b or i when it pays double, a capital for the star). */
(function(){
  "use strict";
  const {$, el} = EX, {h, btn, ico} = AR, K = {a:"away", h:"home"}, LONG = .35, KEEP = 12, KEY = "pickem", NAVY = "#0b1d15", ICE = "#eee8da", W = "#fbf6eb", $$ = (s, n) => [...(n || document).querySelectorAll(s)];

  /* ---------- the book is a man: the dealer of /bookie, green visor, bow tie, his arms on the counter. boss(mood) is all of him, face(mood) only the head.
     Moods: smug laugh think sleep sweat lost. Every drawing brings its own colors along (the numbers in the ids), so it also works on a picture that gets sent ---------- */
  const LN = 'stroke="' + NAVY + '" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"', eyes = (x, y) => [99, 141].map(c => `<ellipse cx="${c}" cy="102" rx="11.500" ry="12" fill="${W}"/><circle cx="${c + x}" cy="${102 + y}" r="5.500" fill="${NAVY}"/>`).join("");
  const zed = (x, y, z) => `<path d="M0 0H14L0 16H14" fill="none" transform="translate(${x} ${y}) scale(${z})" stroke="${ICE}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`, drop = (x, y, z) => `<path d="M0 -14C7 -4 10 1 10 7A10 10 0 0 1 -10 7C-10 1 -7 -4 0 -14Z" transform="translate(${x} ${y}) scale(${z})" fill="#94bcd6" stroke="${NAVY}" stroke-width="5" stroke-linejoin="round"/>`;
  const LOOK = {
    smug:`<path d="M82 97h29a14.500 14 0 0 1-29 0zM130 97h29a14.500 14 0 0 1-29 0z" fill="${W}"/><circle cx="101" cy="103" r="5.500" fill="${NAVY}"/><circle cx="149" cy="103" r="5.500" fill="${NAVY}"/><path d="M80 96h33M128 96h33M103 126q19 11 38-8" fill="none" ${LN}/>`,
    laugh:`<path d="M84 104q12-16 24 0M133 104q12-16 24 0" fill="none" ${LN}/><path d="M95 114q25 8 50 0-2 28-25 28t-25-28z" fill="${NAVY}"/><path d="M108 136q12-9 24 0-5 6-12 6t-12-6z" fill="#90ae9f"/>`,
    think:eyes(4, -5) + `<path d="M108 128h25" fill="none" ${LN}/>`,
    sleep:`<path d="M86 101q12 10 25 0M130 101q12 10 25 0M111 127h18" fill="none" ${LN}/><g class="pk-zeds">${zed(184, 34, 1) + zed(204, 6, 1.400)}</g>`,
    sweat:eyes(3, 2) + `<path d="M103 130q6-7 12 0t12 0 11-1" fill="none" ${LN}/><g class="pk-drops">${drop(192, 62, 1.100) + drop(50, 74, .900)}</g>`,
    lost:`<path d="M84 95l22-7M156 95l-22-7M106 133q14-13 28 0" fill="none" ${LN}/><circle cx="99" cy="106" r="5.500" fill="${NAVY}"/><circle cx="141" cy="106" r="5.500" fill="${NAVY}"/><g class="pk-drops">${drop(192, 62, 1.100)}</g>`
  };
  const P = (d, f, x) => `<path d="${d}"${f ? ` fill="${f}"` : ""}${x ? " " + x : ""}/>`;
  let drawn = 0;
  const books = (mood, head) => {
    mood = LOOK[mood] ? mood : "smug"; const k = "pkb" + ++drawn, u = n => `url(#${k}${n})`, s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), c = head ? "pk-f" : "pk-b";
    const arm = `<path d="M36-34C10-26-2-4 4 22c2 10 14 15 24 12l22-7c4-14 2-42-14-61z" fill="${u("s")}" ${LN}/><path d="M3 7l42-12 3 13L5 21z" fill="#f0c988" stroke="${NAVY}" stroke-width="5" stroke-linejoin="round"/><path d="M34 40c-6-16 6-28 24-28 17 0 30 8 30 20 0 10-8 15-18 15H46c-6 0-10-3-12-7z" fill="${u("h")}" ${LN}/><path d="M66 33v11M77 32v9" stroke="${NAVY}" stroke-width="4.500" stroke-linecap="round"/>`;
    s.setAttribute("viewBox", head ? "34 8 172 172" : "-6 8 252 244"); s.setAttribute("class", c + " " + c + "--" + mood); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    s.innerHTML = `<defs><linearGradient id="${k}h" x1=".2" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#8dac9d"/><stop offset=".42" stop-color="#517e69"/><stop offset="1" stop-color="#2e5a47"/></linearGradient><linearGradient id="${k}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf6eb"/><stop offset="1" stop-color="#cdc7b9"/></linearGradient><linearGradient id="${k}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a7edc7"/><stop offset="1" stop-color="#4e976d"/></linearGradient></defs>`
      + (head ? "" : `<path d="M36 214c-8-40 18-60 58-68h52c40 8 66 28 58 68z" fill="${u("s")}" ${LN}/><path d="M92 146l28 40 28-40 18 8 6 60H68l6-60z" fill="#244737" ${LN}/>`)
      + `<path d="M112 40q2-16 14-18-3 9 2 17M124 40q9-13 20-9-8 4-9 13" fill="#90ae9f" ${LN}/><circle cx="120" cy="96" r="57" fill="#1c4131" ${LN}/><circle cx="120" cy="91" r="55.500" fill="${u("h")}"/>` + LOOK[mood]
      + `<path d="M64 82c-1-8 1-15 4-22 30-13 74-13 104 0 3 7 5 14 4 22-34-15-78-15-112 0z" fill="#386f4f" ${LN}/><path d="M41 98c6-15 14-25 27-32 32-11 72-11 104 0 13 7 21 17 27 32-24-11-50-16-79-16s-55 5-79 16z" fill="${u("v")}" fill-opacity=".92" ${LN}/><path d="M62 82c8-6 24-11 42-12" fill="none" stroke="${W}" stroke-width="6" stroke-linecap="round" opacity=".85"/>`
      + `<path d="M120 160l-21-12v24zM120 160l21-12v24z" fill="#f0c988" ${LN}/><circle cx="120" cy="160" r="6.500" fill="#d6ab60" stroke="${NAVY}" stroke-width="4.500"/>`
      + (head ? "" : `<path d="M4 192h232a6 6 0 0 1 6 6v42a6 6 0 0 1-6 6H4a6 6 0 0 1-6-6v-42a6 6 0 0 1 6-6z" fill="#5a4228" ${LN}/><path d="M5 204h230" stroke="#8a6844" stroke-width="5" stroke-linecap="round"/><g transform="translate(0 199)">${arm}</g><g transform="translate(240 199) scale(-1 1)">${arm}</g>`);
    return s;
  }, boss = m => books(m), face = m => books(m, true);

  /* ---------- what this device keeps ---------- */
  let lg = AR.league(), D = null, rec = null, now_ = {}, closing = {}, cards = new Map(), order = "", trip = 0, seenAt = 0, moodNow = "", sayT = 0, taps = "";
  const vault = () => { const v = AR.store.get(KEY); return v && v.v === 1 && v.s ? v : {v:1, s:{}, t:{}}; }, slot = (l, k) => l + ":" + k, fresh = () => ({at:0, lb:"", p:{}, d:{}, c:{}, k:"", b:"", f:[], r:null, seen:0});
  const keep = () => {      /* only a slate with a pick or a dare on it is worth keeping. A new season has the same week numbers, so what is older than five months is gone */
    if (!D || !rec) return; const v = vault(), at = slot(lg, D.key); if (!Object.keys(rec.p).length && !rec.f.length) delete v.s[at]; else v.s[at] = rec;
    Object.entries(v.s).sort((a, b) => (b[1].at || b[1].fa || 0) - (a[1].at || a[1].fa || 0)).slice(KEEP).forEach(([k]) => delete v.s[k]); AR.store.set(KEY, v);
  };
  const take = (l, k) => { const r = vault().s[slot(l, k)], at = r && (r.at || r.fa || 0); return r && AR.now() - at < 150 * 864e5 ? Object.assign(fresh(), r) : fresh(); };

  /* ---------- the rules ---------- */
  const start = x => Date.parse(x.starts), off = x => /postpon|cancel/i.test(x.clock || "") , isOpen = x => x.state === "pre" && !off(x) && start(x) > AR.now(), isLive = x => x.state === "in" || (x.state === "pre" && !off(x) && start(x) <= AR.now()), isDone = x => x.state === "post" || off(x);
  const ahead = x => x.away.score === null || x.home.score === null || x.away.score === x.home.score ? null : x.away.score > x.home.score ? "a" : "h", winner = x => off(x) || x.state !== "post" ? null : x.away.win ? "a" : x.home.win ? "h" : ahead(x);
  const lineSide = x => { const m = /^([A-Z]+) [-−]\d/.exec(x.spread || ""); return m ? (m[1] === x.away.t ? "a" : m[1] === x.home.t ? "h" : null) : null; };
  const chance = (x, r) => { const c = isOpen(x) && typeof x.chance === "number" ? x.chance : (r || rec).c[x.id]; return typeof c === "number" ? c : typeof closing[x.id] === "number" ? closing[x.id] : null; };      /* the home team's chance before the start */
  const mine = (x, s, r) => { const c = chance(x, r); return c === null ? null : s === "h" ? c : 1 - c; }, fav = (x, r) => { const c = chance(x, r); return c === null ? lineSide(x) : c > .5 ? "h" : c < .5 ? "a" : null; };
  const counts = (x, r) => { r = r || rec; return r.p[x.id] ? true : r.at ? start(x) > r.at : isOpen(x); };
  const worth = (star, dbl) => (star ? 3 : 1) * (dbl ? 2 : 1), under = (x, s) => { const c = mine(x, s); return c !== null && c < .5; };
  /* His star goes on the biggest favorite. It may still move while that game has not started, like yours. */
  const hisStar = (games, r) => {
    const had = games.find(x => x.id === r.b); if (had && !isOpen(had)) return r.b; const list = games.filter(x => counts(x, r) && fav(x, r) && chance(x, r) !== null && (isOpen(x) || !r.b)).map(x => [x.id, Math.max(chance(x, r), 1 - chance(x, r))]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    r.b = list.length ? list[0][0] : r.b || ""; return r.b;
  };
  /* One player's points. s: {p:{id:"a"}, d:{id:1}, k:"id of the star"}. The books are a player like any other. live: count a game that is on as if it ended now */
  const pts = (x, s, live) => { const p = s.p[x.id], w = winner(x) || (live && isLive(x) ? ahead(x) : null); if (!p || !w) return 0; return p === w ? worth(s.k === x.id, s.d[x.id]) : s.k === x.id ? -1 : 0; };
  const add = (games, s, live) => { const o = {pts:0, right:0, max:0, of:0}; games.forEach(x => { o.pts += pts(x, s, live); const w = winner(x); if (w && s.p[x.id] === w) o.right++; if (!off(x)) o.of++; if (s.p[x.id] && !isDone(x)) o.max += worth(s.k === x.id, s.d[x.id]); }); return o; };
  const him = (games, r) => { const s = {p:{}, d:{}, k:hisStar(games, r)}; games.forEach(x => { const f = fav(x, r); if (f) s.p[x.id] = f; }); return s; };
  const table = (games, r) => {
    const G = games.filter(x => counts(x, r)), live = G.filter(isLive), me = add(G, r), bk = him(games, r), his = add(G, bk), meL = add(G, r, true), hisL = add(G, bk, true);
    return {G, live, me, his, meL, hisL, bk, left:G.filter(x => !isDone(x)).length, open:G.filter(isOpen), empty:G.filter(x => isOpen(x) && !r.p[x.id]), picked:G.filter(x => r.p[x.id]).length, done:G.length > 0 && G.every(isDone) && G.some(x => r.p[x.id]) && G.some(x => !off(x)), started:G.some(x => !isOpen(x))};
  };
  const result = t => ({me:t.me.pts, bk:t.his.pts, right:t.me.right, of:t.me.of, w:t.me.pts > t.his.pts ? 1 : t.me.pts < t.his.pts ? 0 : .5});

  /* ---------- picks in a link ---------- */
  const code = id => (Number(id) % 46656).toString(36).padStart(3, "0"), pack = r => Object.keys(r.p).map(id => { const c = r.d[id] ? (r.p[id] === "a" ? "b" : "i") : r.p[id]; return code(id) + (r.k === id ? c.toUpperCase() : c); }).join("");
  const open_ = (s, games) => { const o = {p:{}, d:{}, k:""}, by = new Map(games.map(x => [code(x.id), x.id])); for (const m of String(s).matchAll(/([0-9a-z]{3})([abhiABHI])/g)){ const id = by.get(m[1]), c = m[2].toLowerCase(); if (!id) continue; o.p[id] = c === "a" || c === "b" ? "a" : "h"; if (c === "b" || c === "i") o.d[id] = 1; if (c !== m[2]) o.k = id; } return o; };
  const clean = n => String(n || "").replace(/[^\p{L}\p{N} .']/gu, "").trim().slice(0, 14), guest = (() => { const q = EX.q, p = q.get("p") || "", k = q.get("key") || ""; return /^([0-9a-z]{3}[abhiABHI]){1,40}$/.test(p) ? {n:clean(q.get("from")) || "A friend", p, lg:q.get("league") === "nba" ? "nba" : "nfl", key:k} : null; })();
  const link = () => { const u = new URL(location.origin + location.pathname); u.searchParams.set("league", lg); u.searchParams.set("key", D.key); u.searchParams.set("p", pack(rec)); const n = clean(AR.store.get("ko_name") ? AR.first(AR.store.get("ko_name")) : ""); if (n) u.searchParams.set("from", n); return u.href; };

  /* ---------- words ---------- */
  const span = () => lg === "nfl" ? "week" : "night", team = (x, s) => ART.team(x[K[s]].t, lg), nick = (x, s) => team(x, s).nick || x[K[s]].t, minus = t => String(t || "").replace("-", "−"), sign = n => n > 0 ? "+" + n : n < 0 ? "−" + -n : "0", pc = p => Math.round(p * 100) + "%";
  const pickOne = a => a[Math.floor(Math.random() * a.length)], poss = n => n + (/s$/i.test(n) ? "'" : "'s");
  const LINES = {
    none:["I take every favorite. Every single one.", "Go on. Pick somebody. I have all day.", "I have never lost. I don't count those times."],
    fav:n => ["The " + n + "? Me too. Boring.", "We agree. I hate that.", "Safe. Very safe. Yawn.", "Copying my homework?"],
    dog:n => ["The " + n + "? Bless your heart.", "The " + n + "? Adorable.", "Ha! The " + n + "!", "Brave. Wrong, but brave."],
    long:n => ["The " + n + "?! Are you okay?", "Nobody picks the " + n + ".", "The " + n + "! I'm framing this one."],
    star:(n, v) => ["Your star. On the " + n + ". " + v + " points or minus 1.", "The " + n + "? " + v + " points. Or minus 1.", "All in on the " + n + ". " + v + " or minus 1."], dogs:["Three underdogs in a row. Do you need a hug?", "Another one? You like pain.", "Is this a list or a rescue mission?"], favs:["Four favorites in a row. Proud of you.", "I could do this with my eyes closed. So can you.", "Wake me when you do something brave."],
    hot:n => ["You beat me " + n + " times in a row. Enjoy it.", n + " in a row. Nobody gets " + (n + 1) + "."], cold:n => ["That is " + n + " in a row for me. I have it in writing.", "Back for more? I beat you " + n + " times in a row."],
    up:["Lucky. It won't last.", "I am not worried. You are worried.", "Beginner's luck."], down:["Right where I want you.", "I could do this all day.", "Numbers don't lie. I should know."], even:["Tied? With you?", "Enjoy it while it lasts."], win:["Do the math again.", "My glasses were dirty.", "Best of three?"], lose:["The books always win.", "Same time next week?", "Pleasure doing business."], tie:["A tie. We both lose.", "Let's never talk about this."],
  };
  /* The list is full: he reads it from top to bottom and has an opinion about all of it */
  const verdict = t => {
    const G = t.G.filter(x => rec.p[x.id]), n = G.length, mutts = G.filter(x => under(x, rec.p[x.id])), dogs = mutts.length, home = G.filter(x => rec.p[x.id] === "h").length; if (n < 3) return ["That's your list? Cute."]; const one = dogs ? nick(mutts[0], rec.p[mutts[0].id]) : "";
    return !dogs ? ["All favorites. That is my list. I want royalties.", n + " favorites. You are me without the visor.", "No upsets at all? Live a little."] : dogs === n ? ["All " + n + " underdogs. I need to sit down.", "Every single underdog. Did you hold it upside down?"] : dogs * 2 >= n ? [dogs + " underdogs? That is a rescue shelter.", dogs + " underdogs. I'm keeping this."]
      : home === n ? ["Every home team. You know that planes exist?"] : !home ? ["All road teams. What did home ever do to you?"] : dogs === 1 ? ["One upset. The " + one + ". That's the whole plan?", "My list, plus the " + one + ". Thief."] : [dogs + " underdogs. Enough to annoy me. Not enough to win.", "The " + one + "? Really? And you signed this?"];
  };
  /* You against him over the weeks: who leads, and how many in a row (minus when they are his) */
  const series = l => { const v = vault(), t = v.t[l], p = Object.entries(v.s).filter(([k, z]) => z.r && k.startsWith(l + ":")).sort((a, b) => b[1].at - a[1].at).map(([, z]) => z.r.w); if (!t || !p.length) return null; let n = 0; while (n < p.length && p[n] === p[0]) n++; return {w:t.w, l:t.l, run:p[0] === 1 ? n : p[0] === 0 ? -n : 0, last:p.slice(0, 8).reverse()}; };
  const hug = n => { n.style.width = ""; const r = document.createRange(), c = getComputedStyle(n), k = n.getBoundingClientRect().width / n.offsetWidth; r.selectNodeContents(n); const w = r.getBoundingClientRect().width / (k || 1); if (w) n.style.width = Math.ceil(w + parseFloat(c.paddingLeft) + parseFloat(c.paddingRight)) + 1 + "px"; };      /* a balloon as wide as its words, also when they wrap */
  const talk = (text, mood, quiet) => {
    text = text.replace(/(\d) (?=points|games?|has|have|to|or)/g, "$1\u00a0").replace(/(minus|Week) (?=\d)/g, "$1\u00a0");      /* a number stays with its word */
    const s = $("pk-say"), box = s.getBoundingClientRect(), lap = innerWidth > 999 && box.bottom > 90, seen = quiet || lap || box.bottom < 60 || !$$(".pk-pop").some(x => x.offsetParent && x.parentNode.getBoundingClientRect().top < innerHeight - 90); if (seen && s.textContent !== text){ s.replaceChildren(el("span", null, text)); s.classList.remove("is-new"); hug(s); s.classList.add("is-new"); }
    if (mood && mood !== moodNow){ moodNow = mood; AR.fill("pk-boss", boss(mood)); $$(".pk-face").forEach(n => n.replaceChildren(face(mood))); }
    if (!quiet && !lap){ const b = $$(".pk-pop").filter(x => { const q = x.closest(".pk-hud"); return !q || q.getBoundingClientRect().bottom < innerHeight + 8; }); b.forEach(x => { x.textContent = text; x.classList.remove("is-on"); if (x.offsetWidth && !x.closest(".pk-hud")) hug(x); x.classList.add("is-on"); }); clearTimeout(sayT); sayT = setTimeout(() => b.forEach(x => x.classList.remove("is-on")), 2600); }
  };

  /* ---------- the matchup card ---------- */
  const burst = () => h("i", "mx__burst");      /* the soft light where the two helmets meet, it flares up when you pick */
  const make = x => {
    const c = h("article", "mx mx--" + lg), n = {c}, half = s => {
      const b = btn("", "mx__half mx__half--" + s, () => tap(x.id, s)), t = team(x, s), nk = AR.big("mx__nick", nick(x, s)); AR.dye(b, x[K[s]].t, lg); b.dataset.t = x[K[s]].t; n["rec" + s] = el("small", "mx__rec", x[K[s]].rec || ""); n["fr" + s] = h("span", "mx__fr");
      b.append(h("span", "mx__glow"), h("span", "mx__lab", el("small", "mx__city", t.city || ""), " ", nk, " ", h("span", "mx__row", n["rec" + s], n["fr" + s]))); n[s] = b; return b;
    };
    const hm = s => { const w = h("span", "hm hm--" + s, ART.mark(x[K[s]].t, lg, s === "h")); AR.dye(w, x[K[s]].t, lg); return w; };
    n.when = h("span", "mx__when"); n.ok = h("span", "mx__ok", ico("check")); n.ok.setAttribute("aria-hidden", "true"); n.stake = h("span", "mx__pts"); n.his = h("span", "mx__his"); n.note = h("span", "mx__note"); n.na = el("b", "n"); n.nh = el("b", "n"); n.rope = h("span", "mx__rope", el("u"));
    n.star = btn("", "mx__star", () => star(x.id)); n.star.append(ico("star")); n.crash = h("span", "mx__crash", burst(), hm("a"), hm("h")); n.crash.setAttribute("aria-hidden", "true");
    c.append(h("div", "mx__pit", h("div", "mx__turf", half("a"), half("h"), h("i", "mx__ring"), h("i", "mx__seam")), n.crash, n.when, n.ok), h("div", "mx__tug", n.na, n.rope, n.nh), h("div", "mx__foot", n.his, n.note, n.stake, n.star)); c.setAttribute("aria-label", nick(x, "a") + " at " + nick(x, "h")); c.id = "g-" + x.id; cards.set(x.id, n); return n;
  };
  /* Everything on a card that can change. Runs after every tap and every look at the scores. */
  const paint = (x, t) => {
    const n = cards.get(x.id) || make(x), c = n.c, p = rec.p[x.id] || "", open = isOpen(x), live = isLive(x), done = isDone(x), w = winner(x), f = fav(x), st = rec.k === x.id, inn = counts(x), ch = chance(x), was = c.dataset.res || "";
    const res = done && p && !off(x) ? (w === p ? "hit" : w ? "miss" : "push") : ""; c.dataset.res = res; c.dataset.p = p;
    ["is-a", "is-h", "is-open", "is-live", "is-done", "is-star", "is-out", "is-hit", "is-miss", "is-off", "is-up", "is-down"].forEach(k => c.classList.toggle(k, {"is-a":p === "a", "is-h":p === "h", "is-open":open, "is-live":live, "is-done":done, "is-star":st, "is-out":!inn, "is-hit":res === "hit", "is-miss":res === "miss", "is-off":off(x), "is-up":live && p && ahead(x) === p, "is-down":live && p && !!ahead(x) && ahead(x) !== p}[k]));
    if (was !== res && res && was !== "" || (was === "" && res && n.lived)) c.classList.add("is-fresh"); n.lived = live || n.lived;
    ["a", "h"].forEach(s => {
      const b = n[s], z = x[K[s]], m = mine(x, s), on = p === s, d = open ? m !== null && m < LONG : !!rec.d[x.id]; b.setAttribute("aria-pressed", String(on)); b.disabled = !open; b.classList.toggle("is-won", w === s);
      b.setAttribute("aria-label", (open ? "Pick the " : "") + [team(x, s).city, nick(x, s), z.rec].filter(Boolean).join(" ") + (m !== null ? ", " + pc(m) + " chance" : "") + (m !== null && m < .5 ? ", underdog" : "") + (open ? ", worth " + AR.plural(worth(st, d), "point") : z.score !== null ? ", " + z.score + " points" : "") + (on ? ". Your pick" : "") + (w === s ? ". Won" : ""));
      n["rec" + s].textContent = z.rec || ""; const num = n["n" + s], score = !open && z.score !== null, text = score ? String(z.score) : m !== null ? pc(m) : ""; num.className = "n" + (score ? " is-score" : "") + (score && ahead(x) && ahead(x) !== s ? " is-low" : ""); if (score && num.textContent && num.textContent !== text && num.dataset.s){ num.classList.add("is-bump"); setTimeout(() => num.classList.remove("is-bump"), 700); } num.dataset.s = score ? "1" : ""; num.textContent = text;
      const men = open || !inn && !p ? [] : pals.filter(q => q.p[x.id] === s); n["fr" + s].replaceChildren(...men.slice(0, 4).map(q => h("span", "mx__pal", AR.guy({id:q.n}), el("b", null, q.n)))); n["fr" + s].classList.toggle("is-many", men.length > 1); n["rec" + s].parentNode.classList.toggle("is-none", !z.rec && !men.length);
    });
    const bar = live && typeof x.chance === "number" ? 1 - x.chance : ch !== null ? 1 - ch : null; n.rope.style.setProperty("--at", (bar === null ? 50 : Math.max(4, Math.min(96, bar * 100))) + "%"); n.rope.classList.toggle("is-none", bar === null); n.rope.classList.toggle("is-home", bar !== null && bar < .5);      /* the side with the better chance is the cream one */
    AR.fill(n.when, live ? el("i", "livedot") : null, off(x) ? "Postponed" : live ? (x.state === "in" ? EX.clock ? EX.clock(x.clock || "Live") : x.clock : "Starting") : done ? x.clock || "Final" : [x.tv, x.tbd ? "Time to come" : AR.time(x.starts)].filter(Boolean).join(" · "));
    /* his pick, with the spread in small print, and how it went */
    const bs = t.bk.k === x.id && inn; AR.fill(n.his, f ? [h("span", null, "The book: ", el("b", null, x[K[f]].t), lineSide(x) === f ? " " + minus(x.spread.split(" ")[1]) : ""), bs ? ico("star", "is-star") : null, done && w && inn ? ico(w === f ? "check" : "x") : null] : [el("span", null, x.spread === "Even" || ch === .5 ? "The book: even, no pick" : "The book: no pick")]); n.his.className = "mx__his" + (done && w && f && inn ? (w === f ? " is-hit" : " is-miss") : ""); n.his.title = f ? "The books take the " + nick(x, f) : "The books have no pick here"; n.his.setAttribute("role", "img"); n.his.setAttribute("aria-label", n.his.title + (bs ? ", with a star" : ""));
    const dog = p && under(x, p), d = p && rec.d[x.id], v = worth(st, d); let label = "";
    const how = live && p ? (ahead(x) === p ? "Winning" : ahead(x) ? "Losing" : "All square") : "", more = off(x) ? "Counts for nobody" : !inn ? "Before you got here" : live ? x.spot || "" : open ? (dog ? "" : x.sky || "") : done && p && !w ? "A tie. No points" : done && !p ? "You had no pick" : ""; n.note.replaceChildren(...[how && el("b", null, how), more && el("span", null, more)].filter(Boolean));
    if (p && !off(x)) label = done ? sign(pts(x, rec)) : sign(v); n.stake.className = "mx__pts" + (dog && !done ? " is-dog" : "") + (st && !done ? " is-gold" : "") + (res === "hit" ? " is-hit" : res === "miss" ? " is-miss" : ""); AR.fill(n.stake, dog && res !== "miss" ? flame() : null, dog && open ? el("span", null, "Upset alert") : dog && res === "hit" ? el("span", null, "Upset!") : null, label ? el("b", "n", label) : null);
    n.star.hidden = !(open || st) || off(x); n.star.setAttribute("aria-pressed", String(st)); n.star.disabled = !open; n.star.setAttribute("aria-label", st ? "Your star is on this game. 3 points when right, minus 1 when wrong" : "Put your star on this game. 3 points when right, minus 1 when wrong");
    n.ok.replaceChildren(ico(res === "miss" ? "x" : res === "push" || off(x) ? "minus" : !open && !done ? "lock" : "check")); return c;
  };
  const flame = () => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "-64 -114 128 178"); s.setAttribute("class", "pk-fire"); s.setAttribute("aria-hidden", "true"); const f = "M0 60C-36 60 -60 34 -60 0 -60 -24 -48 -36 -45 -60 -36 -54 -31 -46 -29 -36 -27 -68 -14 -88 8 -110 5 -88 12 -76 21 -64 27 -70 30 -78 29 -88 48 -68 60 -32 60 0 60 34 36 60 0 60Z"; s.innerHTML = P(f, "#dc8658") + P(f, "#f3d5a3", 'transform="translate(0 22) scale(.58)"'); return s; };
  /* A game that is over and does not count: one small row */
  const mini = x => { const w = winner(x), side = s => h("span", "mini__t" + (w === s ? " is-won" : ""), ART.mark(x[K[s]].t, lg, s === "h"), el("b", null, x[K[s]].t), el("i", "n", x[K[s]].score === null ? "" : String(x[K[s]].score))), n = h("div", "mini", side("a"), el("small", null, off(x) ? "Postponed" : x.clock || "Final"), side("h")); n.setAttribute("role", "img"); n.setAttribute("aria-label", nick(x, "a") + " " + (x.away.score ?? "") + ", " + nick(x, "h") + " " + (x.home.score ?? "") + ". " + (x.clock || "Final")); return n; };

  /* ---------- nothing left to pick: five games of the week that is over as a warm up, and the way into the next one. He plays along. The feed forgets the lines of a finished game,
     so here he takes the better record going in (same record: the home team), and the page says so. Counts for nothing ---------- */
  const resting = t => !t.open.length && !t.live.length && !t.picked && D.games.filter(winner).length > 2, recs = (x, s) => { const m = /^(\d+)-(\d+)(?:-(\d+))?$/.exec(x[K[s]].rec || ""), w = winner(x); return m ? [+m[1] - (w === s ? 1 : 0), +m[2] - (w && w !== s ? 1 : 0), +(m[3] || 0)] : null; };
  const going = (x, s) => { const r = recs(x, s), n = r ? r[0] + r[1] + r[2] : 0; return n > 0 ? (r[0] + r[2] / 2) / n : .5; }, hunch = x => going(x, "a") > going(x, "h") ? "a" : "h", WARM = {bw:["We both knew that one.", "Fine. Same."], b:["You remembered. I did not.", "Okay. That one hurt.", "Lucky. It won't last."], w:["I had that one. Easy.", "Do you even watch?", "Write that down."], n:["Nobody saw that coming.", "We both look bad here."]};
  let warm = null;
  const five = not => { const pool = AR.shuffle(D.games.filter(x => winner(x) && !not.includes(x.id))), up = pool.filter(x => hunch(x) !== winner(x)), ok = pool.filter(x => hunch(x) === winner(x)), a = up.slice(0, Math.random() < .5 ? 2 : 3); return a.concat(ok.slice(0, 5 - a.length), up.slice(a.length)).slice(0, 5).sort((x, y) => Math.abs(y.away.score - y.home.score) - Math.abs(x.away.score - x.home.score)); };      /* the closest one comes last */
  /* the week that can be picked: this one, or the one after it */
  const upcoming = async () => { const l = lg; try { let d = now_[l] === D.key ? D : await AR.api("scores", {league:l}); if (!d.games.some(isOpen) && d.next) d = await AR.api("scores", ask(d.next)); return l === lg && d.games.some(isOpen) ? d : null; } catch (_) { return null; } };
  const gate = () => {
    const other = lg === "nfl" ? "nba" : "nfl", n = h("aside", "pk-gate"), put = (...k) => n.replaceChildren(...k.filter(Boolean)), old = btn("See every result", "linkbtn", () => { results(); old.remove(); }); put(h("span", "skel pk-gate__sk")); n.old = old;
    upcoming().then(d => { if (!n.isConnected) return; if (!d) return put(h("div", "pk-gate__t", el("b", null, AR.off(lg) || "The next games are not up yet")), btn("Play the " + other.toUpperCase(), "btn btn--wide btn--loud is-go", () => { lg = other; AR.league(other); go(null); }), old.done ? null : old);
      const first = d.games.filter(isOpen).sort(byTime)[0], key = String(d.key), today = lg === "nba" && AR.day && key === AR.day(); put(h("div", "pk-gate__t", el("small", null, "First game locks in"), AR.count(el("b", "n"), first.starts, () => go(null)), el("span", "sr", AR.near(first.starts))), btn("Pick " + (today ? "tonight" : d.label), "btn btn--wide btn--loud is-go pk-gate__go", () => { go(key); scrollTo({top:0, behavior:"instant"}); }), old.done ? null : old); });
    return n;
  };
  const results = () => { const box = $("pk-games"); if (box.querySelector(".is-old")) return; const g = groups().filter(x => x.mini)[0]; if (g) box.append(h("section", "pk-group is-old", h("div", "hd pk-hd", el("h2", null, "How " + (lg === "nfl" ? D.label : "it") + " ended")), h("div", "minis", ...g.list.map(mini)))); const o = box.querySelector(".pk-gate"); if (o){ o.old.done = true; o.old.remove(); } };
  const warmUp = not => {
    const box = $("pk-games"), was = box.querySelector(".is-old"), num = el("span", "pk-hd__n"), pips = h("div", "pk-warm__p"), stage = h("div", "pk-warm__s"), side = box.querySelector(".pk-gate") || gate(), q = five(not || []); warm = {q, i:0, me:0, bk:0, ids:q.map(x => x.id).concat(not || [])}; q.forEach(() => pips.append(el("i"))); pips.setAttribute("aria-hidden", "true"); box.removeAttribute("aria-busy");
    box.replaceChildren(h("section", "pk-warm", h("div", "pk-warm__q", h("div", "hd pk-hd", h("h2", null, "Who won?", el("small", null, lg === "nfl" ? D.label : AR.date ? AR.date(D.key + "T17:00:00Z") : D.label)), num), pips, stage), side), ...(was ? [was] : [])); deal(stage, pips, num);
  };
  const deal = (stage, pips, num) => {
    const Q = warm, x = Q.q[Q.i], c = h("article", "mx mx--" + lg + " is-open pk-warm__c"), n = {}; let told = 0, t = 0; num.replaceChildren(el("span", null, Q.i + 1 + " of " + Q.q.length)); [...pips.children].forEach((p, i) => p.classList.toggle("is-now", i === Q.i));
    const on = () => { if (!told || performance.now() - told < 380) return; clearTimeout(t); if (warm !== Q) return; Q.i++; if (Q.i < Q.q.length) deal(stage, pips, num); else over(stage, pips, num); };
    const half = s => { const z = team(x, s), b = btn("", "mx__half mx__half--" + s, () => told ? on() : call(s)), r = recs(x, s); AR.dye(b, x[K[s]].t, lg); b.dataset.t = x[K[s]].t; b.setAttribute("aria-label", [z.city, nick(x, s)].filter(Boolean).join(" ") + " won"); b.append(h("span", "mx__glow"), h("span", "mx__lab", el("small", "mx__city", z.city || ""), " ", AR.big("mx__nick", nick(x, s)), " ", h("span", "mx__row" + (r ? "" : " is-none"), el("small", "mx__rec", r ? r[0] + "-" + r[1] + (r[2] ? "-" + r[2] : "") : "")))); n[s] = b; return b; };
    const hm = s => { const w = h("span", "hm hm--" + s, ART.mark(x[K[s]].t, lg, s === "h")); AR.dye(w, x[K[s]].t, lg); return w; }, ok = h("span", "mx__ok"), rope = h("span", "mx__rope is-none", el("u")), crash = h("span", "mx__crash", burst(), hm("a"), hm("h")); n.na = el("b", "n", "?"); n.nh = el("b", "n", "?"); ok.setAttribute("aria-hidden", "true"); crash.setAttribute("aria-hidden", "true");
    const his = h("span", "mx__his", el("span", null, "The book: "), el("b", null, "?")), note = el("span", "mx__note"), next = btn("Next", "btn btn--small pk-warm__n", on); note.setAttribute("role", "status"); note.append(el("span", null, "He takes the better record")); next.hidden = true;
    c.append(h("div", "mx__pit", h("div", "mx__turf", half("a"), half("h"), h("i", "mx__ring"), h("i", "mx__seam")), crash, el("span", "mx__when", "Tap who won"), ok), h("div", "mx__tug", n.na, rope, n.nh), h("div", "mx__foot", his, note, next)); c.setAttribute("aria-label", nick(x, "a") + " at " + nick(x, "h")); stage.replaceChildren(c);
    function call(s){
      const w = winner(x), b = hunch(x), me = s === w, he = b === w; told = performance.now(); Q.me += me ? 1 : 0; Q.bk += he ? 1 : 0; const p = pips.children[Q.i]; p.className = me ? "is-hit" : "is-miss";
      c.classList.remove("is-open"); c.classList.add("is-" + s, "is-done", "is-fresh", "go-" + s, me ? "is-hit" : "is-miss"); n[w].classList.add("is-won"); ok.append(ico(me ? "check" : "x")); ["a", "h"].forEach(k => { const m = n["n" + k]; m.className = "n is-score is-bump" + (k === w ? "" : " is-low"); m.textContent = String(x[K[k]].score); }); c.querySelector(".mx__when").textContent = x.clock || "Final";
      his.replaceChildren(h("span", null, "The book: ", el("b", null, x[K[b]].t)), ico(he ? "check" : "x")); his.classList.add(he ? "is-hit" : "is-miss"); note.replaceChildren(el("b", null, me ? "You got it" : "Nope"), " ", el("span", "sr", nick(x, w) + " won.")); next.hidden = false; next.textContent = Q.i + 1 < Q.q.length ? "Next" : "Who won?";
      AR.buzz(me ? [12, 24, 20] : [30, 30, 30]); AR.snd(me ? "stamp" : "miss"); talk(pickOne(me ? (he ? WARM.bw : WARM.b) : he ? WARM.w : WARM.n), me && !he ? "sweat" : he && !me ? "laugh" : "smug", true); if (!AR.CALM.matches) t = setTimeout(on, 2300);
    }
  };
  const over = (stage, pips, num) => {
    const Q = warm, d = Q.me - Q.bk, more = D.games.filter(x => winner(x) && !Q.ids.includes(x.id)).length > 4; num.replaceChildren(); stage.replaceChildren(h("div", "pk-warm__e" + (d > 0 ? " is-win" : ""), h("span", "pk-warm__b", boss(d > 0 ? "lost" : d < 0 ? "laugh" : "think")), h("div", null, el("h3", null, d > 0 ? "You beat him" : d < 0 ? "He beat you" : "All tied"), h("p", "pk-warm__r", el("b", "n", String(Q.me)), el("i", null, "to"), el("b", "n", String(Q.bk))), el("p", "sub", d > 0 ? "And those were over. Now do it before they play." : "Those were over already. The next ones are not."))),
      h("div", "pk-warm__a", more ? btn("Five more", "btn btn--ghost", () => warmUp(Q.ids)) : btn("Same five", "btn btn--ghost", () => warmUp([])), AR.shareBtn("Send it", "btn btn--ghost", {text:"I got " + Q.me + " of " + Q.q.length + " in the warm up, the books got " + Q.bk + ". Your turn.", url:location.origin + "/pickem?league=" + lg, poster:{over:"Who won? " + (lg === "nfl" ? D.label : "Last night"), title:Q.me + " of " + Q.q.length, sub:d > 0 ? "I beat the books. Your turn." : d < 0 ? "The books got me. Avenge me." : "Tied with the books. Your turn.", sticker:boss(d > 0 ? "lost" : "laugh"), tone:d > 0 ? "green" : "blue"}})));
    results(); talk(pickOne(d > 0 ? LINES.win : d < 0 ? LINES.lose : LINES.tie), d > 0 ? "lost" : d < 0 ? "laugh" : "think", true); if (d > 0) AR.confetti(90); AR.snd(d > 0 ? "win" : "stamp"); const g = document.querySelector(".pk-gate__go"); if (g) g.classList.add("is-hot");
  };

  /* ---------- the page ---------- */
  let pals = [], T = null, meId = "you", news = null, tossing = false;
  const byTime = (a, b) => start(a) - start(b) || (a.id < b.id ? -1 : 1);
  const dayF = new Intl.DateTimeFormat("en-US", {month:"short", day:"numeric", timeZone:"America/New_York"});
  const groups = () => {      /* one headline per day, the time stands on the card */
    const all = D.games.slice().sort(byTime), out = [], put = (k, title, list, o) => { if (list.length) out.push(Object.assign({k, title, list}, o)); }, live = all.filter(x => isLive(x)), up = all.filter(isOpen), done = all.filter(isDone);
    const yours = !up.length || live.some(x => rec.p[x.id]), on = () => put("live", "On now", live, {dot:true}); if (yours) on();      /* games you can still pick stand before games that started without you */
    if (lg === "nba") put("up", up.length === all.length ? "Every game" : "Up next", up); else { const by = new Map(); up.forEach(x => { const w = AR.windowOf(x.starts).split(" ")[0]; by.set(w, (by.get(w) || []).concat(x)); }); by.forEach((l, w) => put(w, w, l, {time:dayF.format(new Date(l[0].starts))})); }
    if (!yours) on();
    put("done", "Finished", done.filter(x => counts(x) && rec.at)); put("old", rec.at ? "Over before you got here" : "Already over", done.filter(x => !(counts(x) && rec.at)), {mini:true}); return out;
  };
  const list = () => {
    const rest = resting(T); document.querySelector(".pk-duo").classList.toggle("is-rest", rest); if (rest){ if (order !== "warm" + lg + D.key){ order = "warm" + lg + D.key; warmUp(); } return; }
    const box = $("pk-games"), gs = groups(), key = lg + D.key + gs.map(x => x.k + ":" + x.list.map(y => y.id + (x.mini ? y.state + y.away.score + y.home.score : "")).join()).join("|"); box.removeAttribute("aria-busy");
    if (key !== order){
      order = key; let i = 0;
      box.replaceChildren(...gs.map(x => {
        const s = h("section", "pk-group" + (x.mini ? " is-old" : "")); s.dataset.k = x.k;
        s.append(h("div", "hd pk-hd", h("h2", null, x.dot ? el("i", "livedot") : null, x.title, x.time ? el("small", null, x.time) : null), el("span", "pk-hd__n")), x.mini ? h("div", "minis", ...x.list.map(mini)) : h("div", "pk-grid rise" + (x.list.length % 2 ? " is-odd" : ""), ...x.list.map(y => { const c = (cards.get(y.id) || make(y)).c; c.style.setProperty("--i", i++); return c; }))); return s;
      }));
      if (!D.games.length) box.replaceChildren(h("div", "pan none", STK.empty("games"), el("h2", null, "No games"), el("p", null, AR.off(lg) || (lg === "nba" ? "Nobody plays that day." : "Nobody plays that week.")), D.next ? h("div", "actions", btn("Go to the next one", "btn is-go", () => go(D.next))) : null));
    }
    gs.forEach(x => { const s = box.querySelector(`[data-k="${CSS.escape(x.k)}"] .pk-hd__n`); if (!s) return; const n = x.list.filter(y => isOpen(y) && !rec.p[y.id]).length, o = x.list.filter(isOpen).length; s.replaceChildren(...(x.mini ? [el("span", null, "Counts for nobody")] : o ? [n ? el("span", null, n + " to pick") : h("span", "is-all", ico("check"), "All picked")] : [])); });
  };
  const seg = t => h("div", "pk-seg", ...t.G.slice().sort(byTime).map(x => { const p = rec.p[x.id], w = winner(x), i = el("i"); i.className = (p ? "is-on" : "") + (rec.k === x.id ? " is-star" : "") + (isDone(x) ? (off(x) || (p && !w) ? " is-void" : !p ? "" : w === p ? " is-hit" : " is-miss") : isLive(x) ? " is-live" : ""); return i; }));
  const lead = (a, b) => a > b ? "You are up " + (a - b) : a < b ? "He is up " + (b - a) : "All tied up";
  const roll = (n, to) => { const from = Number(n.dataset.v); n.dataset.v = to; if (!Number.isFinite(from) || from === to) n.textContent = sign0(to); else { AR.roll(n, from, to, v => sign0(Math.round(v))); n.classList.remove("is-bump"); void n.offsetWidth; n.classList.add("is-bump"); } }, sign0 = n => n < 0 ? "−" + -n : String(n);
  /* The scoreboard. Before the first start it counts your picks, from then on it is you against him */
  const board = t => {
    const box = $("pk-side"); let sb = box.querySelector(".pk-sb");
    if (!sb){ const who = (cls, pic, name) => h("div", "pk-sb__who " + cls, pic, el("b", null, name)); sb = h("div", "pan pk-sb", h("div", "pk-sb__top", who("is-you", h("span", "pk-me", AR.guy({id:meId, me:true})), "You"), h("div", "pk-sb__mid"), who("is-him", h("span", "pk-face", face(moodNow || "smug")), "The books")), el("p", "pk-sb__say"), h("div", "pk-sb__seg"), h("div", "pk-sb__can"), h("div", "pk-tools")); const pop = el("span", "pk-pop"); pop.setAttribute("aria-hidden", "true"); sb.querySelector(".is-him").append(pop); box.replaceChildren(sb); }
    const mid = sb.querySelector(".pk-sb__mid"), mode = !t.G.length ? "none" : t.started && rec.at ? "score" : "count"; sb.classList.toggle("is-count", mode === "count"); document.querySelector(".pk-duo").classList.toggle("is-pick", mode === "count" && t.empty.length > 0);
    if (mid.dataset.m !== mode){ mid.dataset.m = mode; mid.replaceChildren(...(mode === "score" ? [el("b", "n"), el("i", null, ":"), el("b", "n")] : mode === "count" ? [el("b", "n"), el("small", null)] : [el("small", null, AR.off(lg) || "No games to pick")])); }
    if (mode === "score"){ const [a, b] = mid.querySelectorAll(".n"); roll(a, t.me.pts); roll(b, t.his.pts); } else if (mode === "count"){ roll(mid.firstChild, t.picked); mid.lastChild.textContent = "of " + t.G.length + " picked"; }
    const say = sb.querySelector(".pk-sb__say"), diff = t.me.pts - t.his.pts, soon = t.open.slice().sort(byTime)[0]; say.className = "pk-sb__say" + (mode === "score" ? (diff > 0 ? " is-up" : diff < 0 ? " is-down" : "") : "");
    if (mode === "score") AR.fill(say, el("b", null, t.done ? (diff > 0 ? "You beat him by " + diff : diff < 0 ? "He beat you by " + -diff : "A tie") : lead(t.me.pts, t.his.pts)), el("span", null, t.left ? AR.plural(t.left, "game") + " left" : "All over"));
    else if (mode === "count" && soon){ const k = say.dataset.k; if (k !== soon.starts){ say.dataset.k = soon.starts; AR.fill(say, el("b", null, (D.games.some(x => !isOpen(x)) ? "Next" : "First") + " game locks in"), AR.count(el("span", "n"), soon.starts, () => load(true))); } } else { say.dataset.k = ""; say.replaceChildren(); } say.hidden = !say.childNodes.length; if (mode === "score") say.dataset.k = "";
    sb.querySelector(".pk-sb__seg").replaceChildren(seg(t)); const can = sb.querySelector(".pk-sb__can"), L_ = t.live.length && !t.done;
    AR.fill(can, L_ && rec.at ? h("span", "is-wide", "If it all ends like this ", el("b", "n", sign0(t.meL.pts) + " to " + sign0(t.hisL.pts))) : !t.picked && t.left ? h("span", "is-wide", "A win is ", el("b", "n", "1"), " point, a big upset ", el("b", "n", "2"), ", your star ", el("b", "n", "3")) : t.left ? [h("span", null, "You can still make ", el("b", "n", String(t.me.max))), h("span", null, "He can make ", el("b", "n", String(t.his.max)))] : null);
    box.classList.toggle("is-few", t.open.length > 0 && t.open.length < 3 && !t.picked && !t.done);      /* one or two games: nobody needs a coin for that, on a phone the game comes first */
    const tools = sb.querySelector(".pk-tools"), late = !t.open.length && !t.picked && D.next, key = [t.empty.length > 0, t.open.length > 0, t.picked > 0, t.done, late || ""].join(); if (tools.dataset.k !== key){ tools.dataset.k = key; const deck = tools.querySelector(".pkd-go"); AR.fill(tools, deck && t.empty.length > 1 ? deck : null, t.empty.length ? h("div", "pk-tools__two", (() => { const b = btn("", "btn btn--ghost pk-luck", surprise); b.append(STK.coin(), h("span", null, "Surprise me", el("small", null, "A coin decides"))); return b; })(), (() => { const b = btn("", "btn btn--ghost pk-cow", cowards); b.append(ico("check"), h("span", null, "All favorites", el("small", null, "Cowards only"))); return b; })()) : null, t.picked && !t.empty.length && !t.done ? AR.btnIco("send", "Dare a friend", "btn btn--wide btn--loud is-go pk-dare", dare) : null, t.picked && !t.empty.length && !t.done && t.open.length < 3 && D.next ? btn("Pick the next " + span(), "btn btn--wide pk-more", () => { go(D.next); scrollTo({top:0, behavior:"instant"}); }) : null, t.picked && t.open.length ? h("div", "pk-tools__mini", t.empty.length ? AR.btnIco("send", "Dare a friend", "linkbtn", dare) : null, btn("Start over", "linkbtn", wipe)) : null, late ? btn("Pick the next " + span(), "btn btn--wide btn--loud is-go", () => go(late)) : null); }
    const how = mode !== "score" || diff > 0 ? "happy" : diff < 0 ? (t.done ? "sad" : "panic") : "hope", me = sb.querySelector(".pk-me"); if (me.dataset.k !== how){ me.dataset.k = how; me.replaceChildren(AR.guy({id:meId, me:true}, how)); }
    const s = $("pk-stat") || (() => { const n = el("p", "sr"); n.id = "pk-stat"; n.setAttribute("role", "status"); box.append(n); return n; })(), words = mode === "score" ? "You " + t.me.pts + ", the books " + t.his.pts + ". " + AR.plural(t.left, "game") + " left." : t.picked + " of " + t.G.length + " picked."; if (s.textContent !== words) s.textContent = words;
  };
  /* The same, small, at the bottom of a phone. While you pick: how many, and his word about the last one. After that the one button that is left */
  const hud = t => {
    const n = $("pk-hud"); n.hidden = !t.G.length || (!t.open.length && !t.live.length && !t.done); if (n.hidden) return; let b = n.firstChild;
    if (!b){ b = h("div", "pk-hud__in", h("div", "pk-hud__mid"), h("div", "pk-hud__run", h("div"), el("span", "pk-pop")), h("div", "pk-hud__go")); n.append(b); b.querySelector(".pk-pop").setAttribute("aria-hidden", "true"); }
    const score = t.started && rec.at, mid = b.querySelector(".pk-hud__mid"), diff = t.me.pts - t.his.pts; mid.replaceChildren(score ? h("b", "n", el("span", null, sign0(t.me.pts)), el("i", null, " : "), el("span", null, sign0(t.his.pts))) : h("b", "n", el("span", null, String(t.picked)), el("i", null, "/"), el("span", null, String(t.G.length))), el("small", null, score ? (t.done ? (diff > 0 ? "You won by " + diff : diff < 0 ? "He won by " + -diff : "A tie") : diff > 0 ? "You are up " + diff : diff < 0 ? "He is up " + -diff : "All tied up") : t.empty.length ? t.empty.length + " to go" : rec.k || !t.open.length ? "All picked" : "Star one"));
    const g = b.querySelector(".pk-hud__go"), k = t.done ? "next" : t.empty.length ? "" : "dare"; n.classList.toggle("is-run", !k); n.classList.toggle("is-idle", !k && !t.picked); b.querySelector(".pk-hud__run").firstChild.replaceChildren(...(k ? [] : [seg(t)]));      /* the bar comes up with the first pick, and that pick pushes nothing down */
    if (g.dataset.k !== k){ g.dataset.k = k; g.replaceChildren(...(k === "dare" ? [AR.btnIco("send", "Dare a friend", "btn is-go", dare)] : k ? [btn("Next " + span(), "btn is-go", () => D.next ? go(D.next) : go(null))] : [])); }
  };
  const nav = () => {
    const step = (k, to, say) => { const b = btn("", "pk-step", () => go(to)); b.append(ico(k)); b.setAttribute("aria-label", say); b.disabled = to === null || to === undefined; return b; }, how = AR.howb(rules);
    const lab = lg === "nba" && D.key !== now_[lg] ? new Date(D.key + "T17:00:00Z").toLocaleDateString("en-US", {month:"short", day:"numeric"}) : D.label; $("pk-nav").replaceChildren(AR.leagues(lg, l => { lg = l; pals = []; news = null; go(null); }), h("div", "pk-week", step("back", D.prev, "The " + span() + " before"), el("b", null, lab), step("next", D.next, "The next " + span())), how);
  };
  const mood = t => { const d = t.me.pts - t.his.pts; return t.done ? (d > 0 ? "lost" : d < 0 ? "laugh" : "think") : resting(t) ? "smug" : !t.G.length ? "sleep" : t.started && rec.at ? (d > 0 ? "sweat" : d < 0 ? "laugh" : "smug") : "smug"; };
  const opener = t => t.done ? (t.me.pts > t.his.pts ? LINES.win : t.me.pts < t.his.pts ? LINES.lose : LINES.tie) : resting(t) ? [D.label + " is over. Did you even watch?", "Five old games. I know them all.", "Warm up on these. You need it."] : !t.G.length ? ["Wake me up when they play."] : t.started && rec.at ? (t.me.pts > t.his.pts ? LINES.up : t.me.pts < t.his.pts ? LINES.down : LINES.even) : t.picked && !t.empty.length ? verdict(t) : (q => q && q.run > 1 ? LINES.hot(q.run) : q && q.run < -1 ? LINES.cold(-q.run) : LINES.none)(series(lg));
  const draw = () => {
    if (!D) return; T = table(D.games, rec); document.querySelector(".pk-duo").classList.toggle("is-empty", !D.games.length); list(); D.games.forEach(x => { if (cards.has(x.id)) paint(x, T); }); board(T); hud(T); notes(T); const all = T.G.length && T.G.every(x => rec.p[x.id]); document.body.classList.toggle("pk-ready", !!all);
  };

  /* ---------- picking ---------- */
  const game = id => D.games.find(x => x.id === id), save = () => { if (!rec.at && Object.keys(rec.p).length) rec.at = AR.now(); if (!Object.keys(rec.p).length) rec.at = 0; rec.lb = D.label; freeze(); hisStar(D.games, rec); keep(); };
  const freeze = () => D.games.forEach(x => { if (!isOpen(x) || typeof x.chance !== "number") return; rec.c[x.id] = x.chance; const p = rec.p[x.id], m = p && mine(x, p); if (p && m !== null && m < LONG) rec.d[x.id] = 1; });
  const set = (x, s) => { rec.p[x.id] = s; const m = mine(x, s); if (m !== null && m < LONG) rec.d[x.id] = 1; else delete rec.d[x.id]; };
  const slam = (id, s, quiet) => { const n = cards.get(id); if (!n) return; n.c.classList.remove("go-a", "go-h"); void n.c.offsetWidth; n.c.classList.add("go-" + s); clearTimeout(n.t); n.t = setTimeout(() => n.c.classList.remove("go-" + s), 620); if (!quiet){ AR.buzz([12, 24, 20]); AR.snd("stamp"); } };
  /* what grows above the game (the scoreboard after the last pick) must not push it out from under the thumb: the page moves along */
  const hold = (id, f) => { const n = cards.get(id), y = n && n.c.isConnected ? n.c.getBoundingClientRect().top : null; f(); if (y === null || !n.c.isConnected) return; const d = n.c.getBoundingClientRect().top - y; if (Math.abs(d) > 1) scrollBy({top:d, behavior:"instant"}); const bar = document.querySelector(".pk-hud__in"), pic = n.c.querySelector(".mx__half"); if (!bar || !pic || !matchMedia("(max-width:999px)").matches) return; const under = pic.getBoundingClientRect().bottom - bar.getBoundingClientRect().top + 14; if (under > 0) scrollBy({top:under + 8, behavior:AR.still ? "instant" : "smooth"}); };      /* the crash happens where you can see it, not behind the bar */
  const tap = (id, s) => {
    const x = game(id); if (!x || !isOpen(x)){ draw(); return; } const had = T.picked, same = rec.p[id] === s; if (!same) set(x, s); save(); hold(id, draw); slam(id, s); if (same) return;
    const nm = nick(x, s), m = mine(x, s), dog = under(x, s); taps = (dog ? "d" : "f") + taps.slice(0, 3); const row = taps.startsWith("ddd") ? LINES.dogs : taps === "ffff" ? LINES.favs : null; if (row) taps = ""; talk(pickOne(row || (m !== null && m < LONG ? LINES.long(nm) : dog ? LINES.dog(nm) : LINES.fav(nm))), dog && (row || m < LONG) ? "laugh" : "smug");
    if (T.picked > had && !T.empty.length && T.open.length){ setTimeout(() => { if (T) talk(pickOne(verdict(T)), T.G.filter(y => rec.p[y.id] && under(y, rec.p[y.id])).length * 2 >= T.G.length ? "laugh" : "smug"); }, 900); }
  };
  const star = id => {
    const x = game(id), had = rec.k && game(rec.k), n = cards.get(id); if (!x || !isOpen(x)) return; const shake = () => { n.c.classList.remove("is-no"); void n.c.offsetWidth; n.c.classList.add("is-no"); };
    if (rec.k === id){ rec.k = ""; save(); draw(); return; } if (!rec.p[id]){ shake(); AR.toast("Pick a winner first. Then star it."); return; } if (had && !isOpen(had)){ shake(); AR.toast("Your star is used. The " + nick(had, rec.p[had.id]) + " have started."); return; }
    rec.k = id; save(); draw(); AR.buzz([10, 30, 16]); n.star.classList.remove("is-pop"); void n.star.offsetWidth; n.star.classList.add("is-pop"); talk(pickOne(LINES.star(nick(x, rec.p[id]), worth(true, rec.d[id]))), "smug");
  };
  const wipe = () => { T.open.forEach(x => { delete rec.p[x.id]; delete rec.d[x.id]; if (rec.k === x.id) rec.k = ""; }); save(); draw(); talk("Cold feet? Classic.", "laugh"); };
  const fill = (todo, how, gap) => todo.forEach((x, i) => setTimeout(() => { if (!D || !game(x.id) || !isOpen(x)) return; set(x, how(x)); if (i === todo.length - 1 || i % 4 === 3) save(); T = table(D.games, rec); paint(x, T); board(T); hud(T); slam(x.id, rec.p[x.id], true); if (i === todo.length - 1) draw(); }, AR.CALM.matches ? 0 : i * gap));
  /* A coin picks the empty ones. Heads is home. */
  const surprise = async () => {
    const todo = T.empty.slice().sort(byTime); if (!todo.length || tossing) return; tossing = true; AR.buzz([12, 60, 12]); const toss = () => Math.random() < .5 ? "h" : "a";
    if (AR.CALM.matches) fill(todo, toss, 0); else {
      const o = h("div", "pk-toss", h("div", "pk-toss__up", h("div", "pk-toss__coin", h("span", null, STK.coin()), h("span", null, STK.coin())))); o.setAttribute("aria-hidden", "true"); document.body.append(o); await new Promise(ok => setTimeout(ok, 1050)); o.classList.add("is-down"); fill(todo, toss, 70); await new Promise(ok => setTimeout(ok, 420)); o.classList.add("is-off"); setTimeout(() => o.remove(), 300); }
    setTimeout(() => { tossing = false; talk(todo.length === 1 ? "You let a coin pick. A coin!" : "A coin picked " + todo.length + " games. A coin!", "laugh"); }, AR.CALM.matches ? 0 : todo.length * 70 + 200);
  };
  const cowards = () => {
    const todo = T.empty.filter(x => fav(x)), yes = btn("I am a coward", "btn btn--ghost btn--wide", () => { AR.shut(); fill(todo, x => fav(x), 50); setTimeout(() => { const n = T.empty.length; talk(n ? "Copied. But " + AR.plural(n, "game") + (n === 1 ? " has" : " have") + " no favorite." : "Fine. We can share.", "laugh"); }, todo.length * 50 + 200); }), no = btn("No, I have guts", "btn btn--wide btn--loud is-go", () => AR.shut());
    AR.sheet("All favorites? Really?", h("div", "kart pk-kart", boss("laugh")), el("p", "sub", "That is his list. Same picks, same points. Then only your star can save you."), h("div", "pk-two", no, yes));
  };
  const rules = () => AR.how("Beat the books", [[ART.mark(lg === "nba" ? "NY" : "KC", lg), "Tap who wins, in every game. A game locks when it starts."], [face("smug"), "The books take every favorite. Get more points than him."], [flame(), "A right pick is 1 point. An underdog under 35% is 2."], [h("span", "pk-star", ico("star")), "You have one star. Right is 3 points, wrong is minus 1. He has one too, on his biggest favorite."]], "Came in late? Games that had already started count for nobody.");

  /* ---------- friends ---------- */
  const dare = () => {
    const name = AR.field("Your name, so they know who to blame", {type:"text", maxlength:"14", autocomplete:"given-name", placeholder:"First name works", id:"pk-name"}); name.i.value = AR.first(AR.store.get("ko_name") || ""); name.i.addEventListener("input", () => { const v = name.i.value.trim(); if (v) AR.store.set("ko_name", v); });
    const o = {text:() => "My " + D.label + " picks are in. Make yours. No peeking.", poster:{over:D.label, title:"Beat my picks", sub:AR.plural(Object.keys(rec.p).length, "game") + (rec.k ? ", one star" : "") + ". No peeking.", sticker:boss("smug"), tone:"blue"}}; Object.defineProperty(o, "url", {get:link});
    AR.sheet("Dare a friend", h("div", "kart pk-kart", boss("smug")), el("p", "sub", "The link carries your " + AR.plural(Object.keys(rec.p).length, "pick") + ". They pick without seeing yours. As each game starts, both picks show up."), name.f, AR.shareBtn("Send my picks", "btn btn--wide btn--loud is-go", o), T.empty.length ? el("p", "sub", "You still have " + T.empty.length + " to pick. Send it again when you are done.") : null);
  };
  const greet = () => {      /* a dare came with the address: keep it with that week, then clean the address up */
    if (!guest || guest.used || guest.lg !== lg || guest.key !== String(D.key)) return; guest.used = true; if (guest.p === pack(rec)) return;
    rec.f = rec.f.filter(q => q.n !== guest.n).concat({n:guest.n, p:guest.p}).slice(-6); rec.fa = AR.now(); rec.lb = D.label; keep();
  };
  const palTable = t => {
    const rows = [{n:"You", me:true, o:t.me, s:rec}, {n:"The books", books:true, o:t.his, s:t.bk}].concat(pals.map(q => ({n:q.n, o:add(t.G, q), s:q}))), show = t.G.filter(x => !isOpen(x)).sort(byTime); rows.sort((a, b) => b.o.pts - a.o.pts || b.o.right - a.o.right || (a.me ? -1 : 1));
    const pic = r => r.books ? h("span", "guy pk-face", face(moodNow || "smug")) : AR.guy({id:r.me ? meId : r.n, me:r.me}); let rank = 0;
    const cols = [rows.find(r => r.me)].concat(rows.filter(r => !r.me && !r.books), rows.filter(r => r.books)).slice(0, 5), grid = h("div", "pk-sheet"); grid.style.setProperty("--n", cols.length); grid.setAttribute("role", "table"); grid.setAttribute("aria-label", "Game by game");
    const row = (...k) => { const r = h("div", "pk-sheet__r", ...k); r.setAttribute("role", "row"); [...r.children].forEach((c, i) => c.setAttribute("role", i ? "cell" : "rowheader")); return r; };
    grid.append(row(el("span", null, "Game"), ...cols.map(r => h("span", null, pic(r), el("small", null, r.n)))), ...show.map(x => { const w = winner(x); return row(h("span", null, x.away.t + " at " + x.home.t, isLive(x) ? el("i", "livedot") : null), ...cols.map(r => { const p = r.s.p[x.id]; if (!p) return el("span", "is-no", "none"); const c = h("span", "pk-chip" + (w ? (w === p ? " is-hit" : " is-miss") : ""), el("b", null, x[K[p]].t), r.s.k === x.id ? ico("star", "is-star") : null, w ? ico(w === p ? "check" : "x") : null); return c; })); }));
    return h("div", "pan pk-pals", h("div", "hd", t.done ? h("h2", null, STK.crown(), (w => w.length > 1 ? AR.names(w.map(r => r.me ? "You" : r.n)) + " tied" : (w[0].me ? "You" : w[0].n) + " won " + D.label)(rows.filter(r => r.o.pts === rows[0].o.pts))) : el("h2", null, pals.length === 1 ? "You and " + pals[0].n : "You and your friends")), h("ul", "rowz", ...rows.map((r, i) => { if (!i || rows[i - 1].o.pts !== r.o.pts) rank = i + 1; return h("li", "rw" + (r.me ? " is-me" : ""), el("span", "rw__k", String(rank)), pic(r), h("span", null, r.n, el("small", null, r.o.right + " right" + (r.o.max ? ", " + r.o.max + " still in play" : ""))), el("b", "rw__v", sign0(r.o.pts))); })), show.length ? h("details", "pk-det", el("summary", null, "Game by game"), grid) : null);
  };

  /* ---------- what is new: a dare, a result, last week ---------- */
  const cells = (r, games) => { const l = games.filter(x => counts(x, r) && !off(x)).sort(byTime).map(x => { const w = winner(x), p = r.p[x.id]; return !p || !w ? "x" : p === w ? (r.k === x.id ? "y" : "g") : "r"; }), n = l.length > 10 ? 8 : l.length > 5 ? Math.ceil(l.length / 2) : l.length, out = []; for (let i = 0; i < l.length; i += n) out.push(l.slice(i, i + n)); while (out.length && out[out.length - 1].length < n && out.length > 1) out[out.length - 1].push("transparent"); return out; };
  const by = r => r.me - r.bk, headline = r => r.w === 1 ? "You beat the books" : r.w === 0 ? "The books got you" : "You tied the books", tale = r => r.right + " of " + r.of + ". " + (r.w === 1 ? "Beat the books by " + by(r) + "." : r.w === 0 ? "Lost to the books by " + -by(r) + "." : "Tied the books.");
  const endPanel = (z, label, games, l, old) => {
    const r = z.r, won = r.w === 1, q = series(l), run = q ? q.run : 0, streak = run > 1 ? run + " in a row." : "", art = h("div", "pk-end__man", el("p", "pk-end__say", (won ? LINES.win : r.w === 0 ? LINES.lose : LINES.tie)[(r.right + r.of) % (r.w === .5 ? 2 : 3)]), boss(won ? "lost" : r.w === 0 ? "laugh" : "think")), sh = AR.shareBtn("Share it", "btn is-go", {text:label + ": " + tale(r) + (streak ? " That is " + streak : "") + " Your turn.", url:location.origin + "/pickem?league=" + l, poster:{over:"Beat the books, " + label, title:won ? "Beat the books by " + by(r) : r.w === 0 ? "The books got me" : "Tied the books", sub:r.right + " of " + r.of + " right. " + (streak ? "That is " + streak : sign0(r.me) + " to " + sign0(r.bk) + "."), sticker:won ? STK.trophy() : boss(r.w === 0 ? "laugh" : "think"), stickerH:290, tone:won ? "green" : "blue", cells:cells(z, games)}});
    return h("section", "pan pk-end" + (won ? " is-win" : r.w === 0 ? " is-loss" : ""), h("div", "pk-end__art", art), h("div", "pk-end__t", h("div", "tags", AR.tag(label)), el("h2", null, headline(r)), h("div", "pk-end__n", h("b", "n", sign0(r.me)), el("i", null, "to"), h("b", "n", sign0(r.bk))), el("p", "sub", r.right + " of " + r.of + " right" + (z.k ? (() => { const x = games.find(y => y.id === z.k), w = x && winner(x); return !x || !w ? "." : w === z.p[z.k] ? ", and your star hit." : ", and your star missed."; })() : ".")), (n => { n.style.setProperty("--n", games.length > 10 ? 8 : 10); return n; })(h("div", "pk-end__cells", ...cells(z, games).flat().filter(c => c !== "transparent").map(c => el("i", {g:"is-hit", y:"is-hit is-star", r:"is-miss", x:""}[c])))), q && q.w + q.l > 1 ? h("p", "pk-ser", h("span", null, ...q.last.map(w => h("i", w === 1 ? "is-hit" : w === 0 ? "is-miss" : "", ico(w === .5 ? "minus" : w ? "check" : "x")))), el("b", null, (q.w > q.l ? "You lead " + q.w + " to " + q.l : q.w < q.l ? "He leads " + q.l + " to " + q.w : "All even, " + q.w + " to " + q.l) + (run > 1 ? ". " + run + " in a row." : run < -1 ? ". He has " + -run + " in a row." : "."))) : null, AR.dare({k:"pickem", lg:l, say:label + ": " + tale(r)}), h("div", "actions", sh, old ? btn("See every game", "btn btn--ghost", () => { const [a, b] = old.split(/:(.*)/); lg = a; AR.league(a); go(b); }) : D.next ? btn("Pick the next " + span(), "btn btn--ghost", () => go(D.next)) : null)));
  };
  const notes = t => {
    const out = [], n = $("pk-note"), shown = t.G.filter(x => !isOpen(x)).length;
    if (t.done && rec.r) out.push(endPanel(rec, D.label, D.games, lg)); else if (news && !(news.lg === lg && news.key === String(D.key))) out.push(endPanel(news.z, news.z.lb || news.label, news.games, news.lg, news.lg + ":" + news.key));
    if (pals.length){ if (rec.at && shown) out.push(palTable(t)); else { const who = AR.names(pals.map(q => poss(q.n))); out.push(h("section", "pan pk-dare", h("span", "guys", ...pals.slice(0, 3).map(q => AR.guy({id:q.n}))), h("div", null, el("h2", null, who + " picks are in"), el("p", "sub", t.open.length ? "Make yours. No peeking. You see " + (pals.length === 1 ? "each one" : "theirs") + " when the game starts." : "This one has started. Pick the next one and send yours.")))); } }
    document.querySelector(".pk").classList.toggle("is-over", out.some(x => x.classList.contains("pk-end"))); const key = JSON.stringify([t.done, rec.r, news && news.key, pals.map(q => q.n), t.G.map(x => [x.state, x.away.score, x.home.score, rec.p[x.id]]), !!rec.at && shown]); if (n.dataset.k === key) return; n.dataset.k = key; const open = !!n.querySelector("details[open]"); AR.fill(n, ...out); if (open){ const d = n.querySelector("details"); if (d) d.open = true; }
  };
  const settle = () => {      /* over: write it down once, then the moment */
    if (!T.done || !rec.at) return; const r = result(T), first = !rec.r; if (first){ rec.r = r; const v = vault(); tally(v, lg, r); v.s[slot(lg, D.key)] = rec; AR.store.set(KEY, v); } else rec.r = r;
    if (!rec.seen){ rec.seen = 1; keep(); moment(r); } draw(); record();
  };
  const tally = (v, l, r) => { const t = v.t[l] = v.t[l] || {w:0, l:0, t:0, best:null, run:0}; if (r.w === 1){ t.w++; t.run = (t.run || 0) + 1; } else { r.w === 0 ? t.l++ : t.t++; t.run = 0; } if (!t.best || r.right > t.best[0]) t.best = [r.right, r.of]; };
  const moment = r => { talk(pickOne(r.w === 1 ? LINES.win : r.w === 0 ? LINES.lose : LINES.tie), r.w === 1 ? "lost" : r.w === 0 ? "laugh" : "think", true); AR.boom({title:headline(r), text:tale(r).replace(/^(\d+ of \d+)\./, "$1 right."), art:[r.w === 1 ? h("span", "pk-win", STK.trophy(), boss("lost")) : boss(r.w === 0 ? "laugh" : "think")], confetti:r.w === 1 ? 170 : 0, ms:3200}); };
  /* Weeks and nights from before that nobody has looked at since: ask for them and write the result down */
  const old = async () => {
    const v = vault(), todo = Object.entries(v.s).filter(([k, z]) => z.at && !z.r && k !== slot(lg, D.key) && AR.now() - z.at > 3 * 3600e3).sort((a, b) => b[1].at - a[1].at).slice(0, 4); let best = null;
    for (const [k, z0] of todo){ const [l, key] = k.split(/:(.*)/); let d; try { d = await AR.api("scores", l === "nfl" ? {league:l, week:key} : {league:l, day:key}, 60e3); } catch (_) { continue; } if (String(d.key) !== key) continue; const was = lg; const z = Object.assign(fresh(), z0); lg = l; const t = table(d.games, z); lg = was; if (!t.done) continue; z.r = result(t); z.seen = 1; const w = vault(); tally(w, l, z.r); w.s[k] = z; AR.store.set(KEY, w); if (!best || z.at > best.z.at) best = {lg:l, key, z, games:d.games, label:d.label}; }
    if (best){ news = best; draw(); record(); moment(best.z.r); }
  };
  const record = () => {
    const v = vault(), n = $("pk-rec"), past = Object.entries(v.s).filter(([, z]) => z.r).sort((a, b) => b[1].at - a[1].at), all = ["nfl", "nba"].map(l => v.t[l]).filter(Boolean); if (!past.length && !all.length){ n.hidden = true; return; }
    const tile = (b, t) => h("li", null, el("b", null, b), t), of = x => x.w + x.l + x.t, best = all.filter(x => x.best).map(x => x.best).sort((a, b) => b[0] - a[0])[0];
    const chip = ([k, z]) => { const [l, key] = k.split(/:(.*)/), b = btn("", "pk-res" + (z.r.w === 1 ? " is-win" : z.r.w === 0 ? " is-loss" : ""), () => { lg = l; AR.league(l); go(key); scrollTo({top:0, behavior:AR.CALM.matches ? "auto" : "smooth"}); }); b.append(STK.ball(l), h("span", null, el("b", null, l === "nfl" ? z.lb || "Week " + key : AR.date(key + "T17:00:00Z")), el("small", null, z.r.right + " of " + z.r.of + " right")), el("i", "n", z.r.w === .5 ? "Tie" : sign(z.r.me - z.r.bk))); return b; };
    AR.fill(n, h("div", "hd", el("h2", null, "You against the books")), h("div", "pk-recs", h("ul", "facts pk-facts", v.t.nfl ? tile(v.t.nfl.w + " of " + of(v.t.nfl), "weeks won") : null, v.t.nba ? tile(v.t.nba.w + " of " + of(v.t.nba), "nights won") : null, best ? tile(best[0] + " of " + best[1], "best ever") : null, tile(String(Math.max(0, ...all.map(x => x.run || 0))), "wins in a row")), past.length ? h("div", "rail pk-past", ...past.map(chip)) : null));
  };

  /* ---------- loading ---------- */
  const ask = k => k === null || k === undefined ? {league:lg} : lg === "nfl" ? {league:lg, week:String(k)} : {league:lg, day:String(k)};
  async function go(k){ const mineTrip = ++trip; order = ""; D = null; cards.clear(); $("pk-hud").hidden = true; const box = $("pk-games"); box.setAttribute("aria-busy", "true"); box.replaceChildren(h("div", "hd pk-hd", el("h2", null, "Getting the games")), h("div", "pk-grid", ...[0, 1, 2, 3].map(() => el("div", "skel pk-sk pk-sk--mx")))); $("pk-side").querySelectorAll(".pk-tools").forEach(n => { n.dataset.k = ""; }); await load(false, k, mineTrip); }
  async function load(quiet, k, my){
    my = my || trip; const want = D ? D.key : k, l = lg; let d;
    try { d = await AR.api("scores", ask(want), quiet ? 14e3 : undefined); } catch (e) {
      if (my !== trip || D) return; $("pk-games").removeAttribute("aria-busy"); AR.fill("pk-games", h("div", "pan none", STK.empty("oops"), el("h2", null, "That did not load"), el("p", null, /server/i.test(e.message) ? "The games are not coming through. Check your internet and try again." : e.message), h("div", "actions", btn("Try again", "btn is-go", () => go(k))))); if (!$("pk-nav").querySelector(".seg")) $("pk-nav").replaceChildren(AR.leagues(lg, x => { lg = x; go(null); })); $("pk-side").replaceChildren(); return; }
    if (my !== trip || l !== lg) return; seenAt = Date.now(); const first = !D; if (want === null || want === undefined) now_[lg] = d.key; D = d; D.key = String(d.key); D.games = D.games || [];
    if (first){ rec = take(lg, D.key); greet(); pals = rec.f.map(q => Object.assign({n:q.n}, open_(q.p, D.games))); const u = new URL(location.href); u.search = ""; if (guest || now_[lg] !== D.key || EX.q.get("league")) u.searchParams.set("league", lg); if (now_[lg] !== D.key) u.searchParams.set("key", D.key); history.replaceState(null, "", u.href); }
    if (rec.at || rec.f.length) { freeze(); hisStar(D.games, rec); keep(); } else freeze();
    if (D.games.some(x => !isOpen(x) && chance(x) === null && AR.now() - start(x) < 7 * 3600e3)) { try { (await AR.api("lines", {league:lg}, 6e5)).games.forEach(x => { if (typeof x.chance === "number") closing[x.id] = x.chance; }); } catch (_) {} if (my !== trip) return; }
    if (first) nav(); const was = T && !first ? {a:T.me.pts, b:T.his.pts, s:T.started} : null; draw(); if (first) talk(pickOne(opener(T)), mood(T), true); else if (was && (was.a !== T.me.pts || was.b !== T.his.pts || was.s !== T.started)) talk(pickOne(opener(T)), mood(T)); settle();
    if (first){ record(); $("pk-next").hidden = false; if (!$("pk-next").firstChild) $("pk-next").append(AR.next("pickem")); old(); AR.store.set("pk_h", $("pk-side").offsetHeight); }      /* so tall is the scoreboard here: the gray box takes that height next time, and nothing jumps */
  }
  const tick = () => { if (document.hidden || !D) return; const live = D.games.some(isLive), sig = D.games.filter(isOpen).length; if ((live && Date.now() - seenAt >= 20e3) || (tick.n !== undefined && tick.n !== sig && tick.k === D.key)) load(true); tick.n = sig; tick.k = D.key; };
  let wide = innerWidth; const again = () => { if ($("pk-say").textContent) hug($("pk-say")); }; addEventListener("resize", () => { if (innerWidth !== wide){ wide = innerWidth; again(); } }); document.fonts.ready.then(again);
  setInterval(tick, 4e3); document.addEventListener("visibilitychange", () => { if (!document.hidden && D && Date.now() - seenAt > 60e3) load(true); });
  AR.fill("pk-boss", boss("smug")); if (guest) lg = guest.lg; $("pk-nav").replaceChildren(AR.leagues(lg, l => { lg = l; go(null); }), el("span", "skel pk-sk pk-sk--wk"));
  const buzz = AR.buzz; AR.buzz = ms => { if (!navigator.userActivation || navigator.userActivation.hasBeenActive) buzz(ms); };      /* a browser grumbles in the console about a buzz before the first tap */
  (async () => { try { const u = await EX.me(); if (u) meId = u.id; } catch (_) {} go(EX.q.get("key") && /^(\d{1,2}|\d{4}-\d\d-\d\d)$/.test(EX.q.get("key")) ? EX.q.get("key") : null); })();
})();
