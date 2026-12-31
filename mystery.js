/* Mystery player: one hidden man a day in each league, eight tries to name him. Every guess flips six tiles (right, close, wrong) and dresses the shirt on the stage a little more.
   He is the same for everybody: the best known men of the day's frozen pool each throw a die with the day written on it, the highest one is him, and nobody comes back within 60 days.
   (One die a man, not one a day: when a man drops out of the pool overnight, the other days keep their answer.)
   The week has a shape: Monday is a superstar, Sunday makes you think. The further a man is from the day's level (LEVEL, places on the list of the best known), the worse his die.
   Three ways to play: today's (kept, pays xp), an old one (?day=2026-12-03) and a friend's pick (?p=, the id scrambled so the link does not tell). */
(function(){
  "use strict";
  const {$, el} = EX, {h, btn, ico, fill} = AR, CALM = AR.CALM, NS = "http://www.w3.org/2000/svg";
  const FIRST = "2026-12-01", GAP = 60, STARS = {nfl:110, nba:100}, TRIES = 8, STEP = 150, NAME = {nfl:"NFL", nba:"NBA"}, NUMS = new Set(["age", "ht", "num", "draft"]);
  const COLS = {nfl:["team", "div", "pos", "age", "num", "draft"], nba:["team", "div", "pos", "ht", "age", "num"]};
  const WORD = {team:"Team", div:"Division", pos:"Position", ht:"Height", age:"Age", num:"Number", draft:"Draft"}, SHORT = {team:"Team", div:"Div", pos:"Pos", ht:"Height", age:"Age", num:"No.", draft:"Draft"};
  const points = n => Math.max(10, 115 - 15 * n), plus = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  const dateOf = (d, o) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", Object.assign({timeZone:"UTC"}, o || {month:"short", day:"numeric"}));
  const wait = ms => new Promise(ok => setTimeout(ok, CALM.matches ? 0 : ms)), pick = list => list[Math.floor(Math.random() * list.length)];
  const draw = (box, cls, html) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", box); s.setAttribute("class", cls); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.innerHTML = html; return s; };      /* only ever our own drawings, never words from outside */
  const bulb = on => draw("0 0 64 76", "bulb" + (on ? " is-on" : ""), '<path class="bulb__g" d="M32 4C17 4 6 15 6 30c0 10 5 16 10 22 3 4 4 6 4 10h24c0-4 1-6 4-10 5-6 10-12 10-22C58 15 47 4 32 4z"/><path class="bulb__w" d="M23 33l5 7 4-6 4 6 5-7M28 41v20M36 41v20"/><path class="bulb__b" d="M20 62h24v4a6 6 0 0 1-6 6H26a6 6 0 0 1-6-6z"/><path class="bulb__s" d="M14 29c0-9 6-15 14-17"/>');
  const calendar = () => draw("0 0 80 80", "mcal", '<rect x="8" y="14" width="64" height="58" rx="13" fill="#eee8da" stroke="#0b1d15" stroke-width="5"/><path d="M8 34V27a13 13 0 0 1 13-13h38a13 13 0 0 1 13 13v7z" fill="#507e69" stroke="#0b1d15" stroke-width="5"/><path d="M25 7v13M55 7v13" stroke="#0b1d15" stroke-width="10" stroke-linecap="round"/><path d="M25 8v11M55 8v11" stroke="#fbf6eb" stroke-width="4" stroke-linecap="round"/><path d="M24 46h7M37 46h7M50 46h7M24 59h7M37 59h7" stroke="#487762" stroke-width="6" stroke-linecap="round"/><path d="M49 58l4 4 8-9" fill="none" stroke="#59aa7f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>');
  let S = null, turn = 0;

  /* ---------- who is it ---------- */
  const SHAPE = "2026-12-28", LEVEL = [70, 2, 12, 24, 36, 48, 60];      /* Sunday first. The days before December 28 keep the men they had */
  function secret(league, day, rows){
    const men = rows.slice().sort((a, b) => b.fame - a.fame || (a.id < b.id ? -1 : 1)).slice(0, STARS[league]), last = new Map(), was = []; let him = null;
    for (let i = 0, d = FIRST; d <= day; i++, d = plus(d, 1)){
      const shape = d >= SHAPE, level = LEVEL[new Date(d + "T12:00:00Z").getUTCDay()], teams = was.slice(-6).map(r => r.t), two = was.slice(-2).map(r => r.pos); let top = -1;
      men.forEach((r, n) => { if ((last.has(r.id) && i - last.get(r.id) <= GAP) || (shape && (teams.includes(r.t) || two.every(p => p === r.pos)))) return; let v = AR.rng("mystery " + league + " " + d + " " + r.id)(); if (shape) v = Math.pow(v, Math.exp(((n - level) / 14) ** 2)); if (v > top){ top = v; him = r; } });
      last.set(him.id, i); was.push(him);      /* no team twice in a week, no position three days in a row */
    }
    return him;
  }
  /* a friend's pick as a word nobody can read: two letters of salt, then every digit pushed around by dice thrown from the salt, and one to check */
  const AZ = "abcdefghijklmnopqrstuvwxyz0123456789", push = (s, salt, way) => { const dice = AR.rng("stump " + salt); return [...s].map(c => AZ[(AZ.indexOf(c) + way * Math.floor(dice() * 36) + 36) % 36]).join(""); }, sum = s => AZ[[...s].reduce((n, c, i) => n + AZ.indexOf(c) * (i + 3), 0) % 36];
  const hide = (league, id) => { const salt = pick(AZ) + pick(AZ), body = (league === "nba" ? "2" : "1") + id; return salt + push(body + sum(body), salt, 1); };
  const seek = code => { if (!/^[a-z0-9]{5,16}$/.test(code || "")) return null; const s = push(code.slice(2), code.slice(0, 2), -1), body = s.slice(0, -1); return sum(body) === s.slice(-1) && /^[12]\d{2,10}$/.test(body) ? {league:body[0] === "2" ? "nba" : "nfl", id:body.slice(1)} : null; };

  /* ---------- a guess next to him: g right, y close, x wrong ---------- */
  const round = r => r.draft ? r.draft.round || 8 : 8, numOf = (r, k) => k === "age" ? r.age : k === "ht" ? r.ht : k === "num" ? Number(r.num) : round(r), feet = n => Math.floor(n / 12) + "'" + n % 12 + '"', print = (k, v) => k === "ht" ? feet(v) : k === "draft" ? (v > 7 ? "None" : "Rd " + v) : String(v);
  function judge(g, m, k){
    if (k === "team") return g.t === m.t ? "g" : (m.clubs || []).includes(g.t) ? "y" : "x";
    if (k === "div") return g.div === m.div ? "g" : g.conf === m.conf ? "y" : "x";
    if (k === "pos") return g.pos === m.pos ? "g" : "x";
    const d = Math.abs(numOf(g, k) - numOf(m, k)); return !d ? "g" : d <= 2 ? "y" : "x";
  }
  const way = (g, m, k) => NUMS.has(k) ? Math.sign(numOf(m, k) - numOf(g, k)) : 0;
  /* everything the guesses have given away so far, one entry a column: ["g" sure | "y" partly | "", words] */
  function know(){
    const m = S.man, L = S.list, out = {};
    S.cols.forEach(k => {
      const js = L.map(g => judge(g, m, k)), hit = js.includes("g");
      if (k === "team"){ const ex = L[js.indexOf("y")]; out[k] = hit ? ["g", m.t] : ex ? ["y", "Ex " + ex.t] : ["", "?"]; return; }
      if (k === "div"){ out[k] = hit ? ["g", split(m.div)] : L.length ? ["y", m.conf] : ["", "?"]; return; }
      if (k === "pos"){ out[k] = hit || (S.league === "nba" && new Set(L.map(g => g.pos)).size > 1) ? ["g", m.pos] : ["", "?"]; return; }
      const min = k === "draft" ? 1 : 0, max = k === "draft" ? 8 : 999; let lo = min, hi = max;
      L.forEach(g => { const a = numOf(g, k), d = numOf(m, k) - a, near = Math.abs(d) <= 2; if (!d) lo = hi = a; else if (d > 0){ lo = Math.max(lo, a + (near ? 1 : 3)); if (near) hi = Math.min(hi, a + 2); } else { hi = Math.min(hi, a - (near ? 1 : 3)); if (near) lo = Math.max(lo, a - 2); } });
      out[k] = lo === hi ? ["g", print(k, lo)] : lo === min && hi === max ? ["", "?"] : ["y", hi === max ? print(k, lo) + "+" : lo === min && k !== "draft" ? "Under " + print(k, hi + 1) : print(k, lo) + " to " + print(k, hi).replace("Rd ", "")];
    });
    return out;
  }

  /* ---------- kept on this device: every game by its name, "nfl 2026-12-27" or "s <code>" ---------- */
  const box = () => Object.assign({g:{}}, AR.store.get("mystery") || {}), key = () => S.mode === "stump" ? "s " + S.code : S.league + " " + S.day;
  function save(more){
    const b = box(), k = key(), r = b.g[k] = Object.assign(b.g[k] || {at:AR.now()}, {g:S.ids, h:S.hints}, more || {}); if (S.done && r.w === undefined){ r.w = S.won ? 1 : 0; r.x = S.mode === "day" ? 1 : 0; }
    const all = Object.keys(b.g); if (all.length > 400) all.sort((a, c) => b.g[a].at - b.g[c].at).slice(0, all.length - 400).forEach(a => delete b.g[a]); AR.store.set("mystery", b); return r;
  }

  /* ---------- the search ---------- */
  const plain = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[øØ]/g, "o").replace(/[đĐ]/g, "d").replace(/[łŁ]/g, "l").replace(/ß/g, "ss").toLowerCase().replace(/['’‘`´.]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const far = (a, b) => { let p = Array.from({length:b.length + 1}, (_, i) => i); for (let i = 1; i <= a.length; i++){ const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(q[j - 1] + 1, p[j] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; };
  /* what fans type: "wemby", "cmc", "gsw", "niners qb". Most initials ("sga", "jsn") work by themselves */
  const NICK = {"victor wembanyama":"wemby alien", "stephen curry":"chef curry", "kevin durant":"kd slim reaper easy money", "joel embiid":"process jojo", "donovan mitchell":"spida", "paul george":"pg13", "jalen williams":"jdub j dub", "devin booker":"book", "domantas sabonis":"domas", "nikola vucevic":"vooch",
    "ceedee lamb":"cd lamb", "justin jefferson":"jj jettas", "travis kelce":"killa trav", "justin herbert":"herbie", "joe burrow":"joe cool joey b", "caleb williams":"iceman", "kyler murray":"k1", "jayden daniels":"jd5", "kenneth walker iii":"kw3 k9", "tetairoa mcmillan":"tmac t mac", "jahmyr gibbs":"sonic", "malik nabers":"leek", "david montgomery":"monty", "giannis antetokounmpo":"greek freak", "nikola jokic":"joker", "lebron james":"king james", "kawhi leonard":"klaw", "james harden":"beard", "damian lillard":"dame", "anthony edwards":"ant man", "anthony davis":"ad brow", "christian mccaffrey":"cmc", "patrick mahomes":"pat mahomes", "matthew stafford":"matt stafford", "derrick henry":"king henry", "trevor lawrence":"tlaw", "amon ra st brown":"sun god arsb"};
  const ALSO = {nfl:{SF:"niners", TB:"bucs", NE:"pats", JAX:"jags", WSH:"was"}, nba:{GS:"gsw dubs", NY:"nyk", SA:"sas", NO:"nop pels", UTAH:"uta", WSH:"was", PHX:"pho", PHI:"sixers", CLE:"cavs", DAL:"mavs", MIN:"wolves"}};
  const listed = (rows, league) => rows.map((r, i) => { const t = ART.team(r.t, league), name = plain(r.name), words = name.split(" "), team = plain(t.city + " " + t.nick + " " + (ALSO[league][r.t] || "")).split(" "); return {r, i, name, ini:words.map(w => w[0]).join(""), nick:NICK[name] || "", flat:name.replace(/ /g, ""), last:plain(r.last).replace(/ /g, ""), words, all:words.concat(team, r.t.toLowerCase(), r.pos.toLowerCase()), t:r.t.toLowerCase(), team}; });
  function search(ix, text){
    const s = plain(text), f = s.replace(/ /g, ""), parts = s.split(" "); if (!f) return {hits:[]};
    const rank = x => x.words.includes(f) || (" " + x.nick + " ").includes(" " + s + " ") ? -1 : (f.length > 2 && x.ini === f) || x.name.startsWith(s) || x.flat.startsWith(f) || x.last.startsWith(f) ? 0 : x.words.some(w => w.startsWith(f)) || x.t === s || (f.length > 2 && (" " + x.nick).includes(" " + s)) ? 1 : x.ini === f || x.team.some(w => w === s || (s.length > 2 && w.startsWith(s))) ? 2 : parts.length > 1 && parts.every(p => x.all.some(w => w.startsWith(p))) ? 3 : f.length > 2 && x.flat.includes(f) ? 4 : 9;
    const hits = ix.map(x => [rank(x), x]).filter(a => a[0] < 9).sort((a, b) => a[0] - b[0] || a[1].i - b[1].i).map(a => a[1].r); if (hits.length || f.length < 4) return {hits};
    const near = ix.map(x => [Math.min(far(f, x.last), far(f, x.flat), ...x.words.map(w => far(f, w))), x]).filter(a => a[0] <= (f.length > 6 ? 3 : f.length > 4 ? 2 : 1)).sort((a, b) => a[0] - b[0] || a[1].i - b[1].i).slice(0, 5).map(a => a[1].r); return {hits:near, close:true};
  }
  const KEYS = () => matchMedia("(hover:hover) and (pointer:fine)").matches;      /* a real keyboard and mouse: the box keeps the focus. On a phone it lets go, so the keyboard slides away and the tiles can be seen */
  /* A search box over the pool. o: {id, league, rows, label, hint, used(id), choose(row), dice} */
  function finder(o){
    const ix = listed(o.rows, o.league), inp = el("input"), list = el("ul", "hits"), n = h("div", "find", ico("search", "find__i"), inp, o.dice || null, list), made = new Map(); let hits = [], at = -1;
    Object.entries({type:"text", id:o.id, role:"combobox", "aria-expanded":"false", "aria-controls":o.id + "-l", "aria-autocomplete":"list", "aria-label":o.label, autocomplete:"off", autocapitalize:"words", autocorrect:"off", spellcheck:"false", enterkeyhint:"go", placeholder:o.hint, maxlength:"40"}).forEach(([k, v]) => inp.setAttribute(k, v));
    list.id = o.id + "-l"; list.setAttribute("role", "listbox"); list.setAttribute("aria-label", "Players"); list.hidden = true;
    const shut = () => { list.hidden = true; at = -1; n.classList.remove("is-open"); inp.setAttribute("aria-expanded", "false"); inp.removeAttribute("aria-activedescendant"); };
    const mark = (i, seen) => { const all = list.querySelectorAll("[role=option]"); if (all[at]) all[at].setAttribute("aria-selected", "false"); at = i; const x = all[i]; if (!x){ inp.removeAttribute("aria-activedescendant"); return; } x.setAttribute("aria-selected", "true"); inp.setAttribute("aria-activedescendant", x.id); if (seen) x.scrollIntoView({block:"nearest"}); };
    const take = i => { const r = hits[i]; if (!r) return; if (o.used && o.used(r.id)){ AR.toast("You already guessed " + r.last + ".", true); no(n); return; } inp.value = ""; shut(); o.choose(r); };
    const row = r => { let x = made.get(r.id); if (x) return x; const t = ART.team(r.t, o.league); x = h("li", "hit", h("span", "hit__j", ART.jersey(r.t, r.num, o.league)), h("span", "hit__t", el("b", null, r.name), el("small", null, t.city + " " + t.nick)), h("span", "hit__p", r.pos)); x.id = o.id + "-" + r.id; x.setAttribute("role", "option"); x.addEventListener("mousedown", e => e.preventDefault()); x.addEventListener("click", () => take(hits.indexOf(r))); made.set(r.id, x); return x; };
    const show = () => {
      const got = search(ix, inp.value); hits = got.hits.slice(0, 40); at = -1; if (!plain(inp.value)){ shut(); return; }
      const kids = hits.map(r => { const x = row(r), old = !!(o.used && o.used(r.id)); x.classList.toggle("is-old", old); x.setAttribute("aria-selected", "false"); if (old) x.setAttribute("aria-disabled", "true"); x.lastChild.textContent = old ? "Guessed" : r.pos; return x; });
      if (got.close && hits.length) kids.unshift(h("li", "hits__n", "Did you mean")); if (!hits.length) kids.push(h("li", "hits__n", h("span", "hits__g", STK.guy("sad", "x")), h("span", null, el("b", null, "Nobody by that name."), " He is one of the " + o.rows.length + " best known " + NAME[o.league] + " players, so try another one.")));
      kids.forEach(k => { if (!k.getAttribute("role")) k.setAttribute("role", "presentation"); }); list.replaceChildren(...kids); list.hidden = false; list.scrollTop = 0; fit(); n.classList.add("is-open"); inp.setAttribute("aria-expanded", "true"); if (hits.length){ const i = hits.findIndex(r => !(o.used && o.used(r.id))); mark(i < 0 ? 0 : i); }
    };
    inp.addEventListener("input", show); inp.addEventListener("focus", () => { if (inp.value) show(); if (o.focus) o.focus(); fit(); });
    inp.addEventListener("keydown", e => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp"){ e.preventDefault(); if (list.hidden){ show(); return; } if (hits.length) mark((at + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length, true); }
      else if (e.key === "Enter"){ e.preventDefault(); if (!list.hidden) take(at); else if (inp.value) show(); } else if (e.key === "Escape"){ if (!list.hidden){ e.preventDefault(); e.stopPropagation(); shut(); } else inp.value = ""; } else if (e.key === "Tab") shut();
    });
    n.addEventListener("focusout", e => { if (e.relatedTarget && !n.contains(e.relatedTarget)) shut(); }); document.addEventListener("pointerdown", e => { if (n.isConnected && !n.contains(e.target)) shut(); });
    /* the list ends where the keyboard starts */
    const vv = window.visualViewport, fit = () => { if (!n.isConnected || document.activeElement !== inp) return; const low = vv ? vv.offsetTop + vv.height : innerHeight, room = low - inp.getBoundingClientRect().bottom - (document.body.classList.contains("is-naming") ? 16 : innerWidth < 900 && low > innerHeight - 40 ? 96 : 22); list.style.maxHeight = o.flat ? "" : Math.max(186, Math.min(440, room)) + "px"; }; const moved = () => { if (!n.isConnected || document.activeElement !== inp) return; if (o.place) o.place(); fit(); }; if (vv) vv.addEventListener("resize", moved); addEventListener("resize", moved); addEventListener("scroll", () => fit(), {passive:true});
    n.inp = inp; n.show = show; n.shut = shut; n.fit = fit; return n;
  }
  const no = n => { if (!n || CALM.matches) return; n.classList.remove("is-no"); void n.offsetWidth; n.classList.add("is-no"); setTimeout(() => n.classList.remove("is-no"), 420); };

  /* ---------- the stage ---------- */
  const GHOST = {nfl:{k:"", league:"nfl", chest:"", c1:"#253c31", c2:"#14261e", c3:"#4a6759", n:"#fbf6eb", o:"#071710", g:"#9cb9ab", cut:"band"}, nba:{k:"", league:"nba", chest:"", c1:"#253c31", c2:"#14261e", c3:"#4a6759", n:"#fbf6eb", o:"#071710", g:"#9cb9ab", cut:"panel", neck:"vee"}};
  const WHERE = {G:"Guard", F:"Forward", C:"Center"}, spot = (p, r) => { p.textContent = S.league === "nba" ? WHERE[r.pos] || r.pos : r.pos; p.classList.toggle("is-w", p.textContent.length > 3); }, split = w => w.replace(/^(South|North)(east|west)$/, "$1 $2"), tail = r => String(r.last || r.name).replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, "");
  function front(team, num){
    const c = team ? ART.team(team, S.league) : GHOST[S.league], s = ART.jersey(c, num, S.league); if (num !== "") return s;
    const t = document.createElementNS(NS, "text"), nba = S.league === "nba"; Object.entries({x:98, y:team ? (nba ? 152 : 139) : nba ? 153 : 146, "text-anchor":"middle", class:"man__q", fill:c.n, stroke:c.o, "stroke-width":team ? 7 : 8}).forEach(([k, v]) => t.setAttribute(k, v)); t.style.fontSize = (team ? (nba ? 84 : 92) : 122) + "px"; t.textContent = "?"; s.append(t); return s;
  }
  const board = () => { const k = know(), n = h("div", "know"); n.setAttribute("role", "group"); n.setAttribute("aria-label", "What you know"); S.cols.forEach(c => { const v = S.done ? [S.won || k[c][0] === "g" ? "g" : "r", c === "team" ? S.man.t : c === "div" ? split(S.man.div) : c === "pos" ? S.man.pos : print(c, numOf(S.man, c))] : k[c], s = el("span", v[0] ? "is-" + v[0] : ""); s.dataset.k = c; s.append(el("small", null, SHORT[c]), el("b", v[1].length > 8 ? "is-s" : "", v[1])); n.append(s); }); return n; };
  function scene(){
    const st = $("my-stage"), man = h("div", "man", h("span", "man__f", front("", "")), h("span", "man__b"));
    st.className = "stage"; st.removeAttribute("style"); S.look = {team:"", num:"", pos:"", sig:"", k:null};
    st.replaceChildren(...[h("span", "stage__crowd", ART.stadium({live:true})), el("i", "stage__beam stage__beam--l"), el("i", "stage__beam stage__beam--r"), el("i", "stage__beam"), el("i", "stage__dust"), el("b", "stage__pos"), el("i", "stage__floor"), man, S.mode === "stump" ? "" : h("span", "tag2 stage__tag", S.mode === "old" ? ico("cal") : el("i", "livedot"), dateOf(S.day)), S.mode === "stump" || S.dare ? h("span", "stage__pal", el("span"), el("small", null, S.dare ? S.dare.name : S.from)) : "", h("span", "stage__bulbs"), h("p", "stage__name"), board()].filter(Boolean)); $("my-stage").querySelectorAll("i,.stage__pos").forEach(n => n.setAttribute("aria-hidden", "true")); bulbs(); friend(); dress(false);
  }
  /* put on him what is known by now. fresh: with the show */
  function dress(fresh){
    const st = $("my-stage"), k = know(), m = S.man, L = S.look, team = k.team[0] === "g" ? m.t : "", num = k.num[0] === "g" ? m.num : "", pos = k.pos[0] === "g" ? m.pos : "", sig = team + "|" + num, man = st.querySelector(".man"), f = st.querySelector(".man__f");
    if (sig !== L.sig){
      const s = front(team, num); if (team) AR.dye(st, team, S.league); st.classList.toggle("has-team", !!team); f.classList.remove("is-pour", "is-slam");
      if (fresh && !CALM.matches && team && !L.team){ const under = f.firstChild; under.classList.add("man__old"); f.replaceChildren(under, s); f.classList.add("is-pour"); setTimeout(() => under.remove(), 1000); flash(); } else f.replaceChildren(s);
      if (fresh && num !== "" && L.num === ""){ f.classList.add("is-slam"); if (!team) flash(); }
    }
    if (pos && !L.pos){ const p = st.querySelector(".stage__pos"); spot(p, m); p.classList.add(fresh ? "is-in" : "is-on"); }
    const old = st.querySelector(".know"), b = board(); old.replaceWith(b); if (fresh && L.k) [...b.children].forEach((c, i) => { const q = S.cols[i]; if (L.k[q][1] !== k[q][1]){ c.classList.add("is-new"); c.style.setProperty("--i", i); } });
    S.look = {team, num, pos, sig, k}; return {man, got:!!(team && !L.team) || !!(num !== "" && L.num === "") || !!(pos && !L.pos)};
  }
  const flash = () => { if (CALM.matches) return; const f = el("i", "stage__flash"); $("my-stage").append(f); f.addEventListener("animationend", () => f.remove()); };
  /* his colors run over the whole page */
  const sea = el("i", "flood"); sea.setAttribute("aria-hidden", "true"); (document.querySelector(".arena") || document.body.firstElementChild).after(sea);
  const flood = (m, show) => { sea.className = "flood"; if (!m) return; AR.dye(sea, m.t, S.league); const r = $("my-stage").getBoundingClientRect(); sea.style.setProperty("--y", Math.round(r.top + r.height * .4) + "px"); void sea.offsetWidth; sea.className = "flood is-on" + (show ? " is-show" : "") + (S.won ? "" : " is-lost"); };
  /* he turns around: his name is on the back */
  async function reveal(show){
    const st = $("my-stage"), m = S.man, man = st.querySelector(".man"), b = st.querySelector(".man__b"), f = st.querySelector(".man__f"); AR.dye(st, m.t, S.league); if (!show) friend(); else setTimeout(() => { if (S && S.man === m) friend(); }, CALM.matches ? 0 : 1900); st.classList.add("has-team", "is-done", S.won ? "is-won" : "is-lost"); b.replaceChildren(ART.jersey(m.t, m.num, S.league, tail(m))); const p = st.querySelector(".stage__pos"); spot(p, m); if (!p.classList.contains("is-in")) p.classList.add("is-on");
    const name = st.querySelector(".stage__name"); name.replaceChildren(el("span", null, m.first), AR.big("", m.last)); st.querySelector(".know").replaceWith(board()); st.querySelector(".stage__bulbs").replaceChildren();
    if (!show || CALM.matches || !man.animate){ man.classList.add("is-back"); flood(m); return; }
    st.classList.add("is-show"); await wait(120); const go = man.animate([{transform:"rotateY(0) scale(1)"}, {transform:"rotateY(720deg) scale(1.16)", offset:.62}, {transform:"rotateY(1290deg) scale(1.1)", offset:.88}, {transform:"rotateY(1260deg) scale(1)"}], {duration:S.won ? 1750 : 2300, easing:"cubic-bezier(.3,.1,.25,1)"}); setTimeout(() => f.replaceChildren(front(m.t, m.num)), 260); await go.finished.catch(() => {}); if (S && S.man === m){ man.classList.add("is-back"); flash(); flood(m, true); }
  }

  /* ---------- hints: one after 4 misses, one more after 6. Free, but the bulb shows in the picture you share ---------- */
  const TEAMS = /Team$/, an = w => (/^(All|Off|East)/.test(w) ? "an " : "a ") + w;
  const clue = i => { const m = S.man; if (!i) return m.college ? ["He went to ", m.college, "."] : ["He never played ", "college ball", "."]; const w = (m.won || [])[0]; if (w) return TEAMS.test(w) ? ["He made the ", w, "."] : ["He won " + (/Trophy|Cup MVP$/.test(w) ? "the " : ""), w, "."]; return m.draft ? ["He went ", EX.ord(m.draft.pick), " in the " + m.draft.year + " draft."] : ["Nobody ", "drafted", " him. Zero teams."]; };
  const misses = () => S ? S.ids.length : 0, OPENS = [4, 6], ready = i => !!S && !S.done && misses() >= OPENS[i] && S.hints.length === i;
  function bulbs(){
    const at = $("my-stage").querySelector(".stage__bulbs"); if (!at) return; at.replaceChildren(...OPENS.map((n, i) => { const on = S.hints.length > i, can = ready(i), b = btn("", "bulbs__b" + (on ? " is-on" : can ? " is-can" : ""), () => { if (on){ const c = document.querySelector(".clue"); if (c) c.scrollIntoView({block:"center", behavior:"smooth"}); } else if (can) open(i); else AR.toast(i && S.hints.length < 1 && misses() >= OPENS[0] ? "Open the first one first." : "Hint " + (i + 1) + " opens after " + n + " misses. " + (n - misses()) + " to go."); });
      b.append(bulb(on || can)); if (!on && !can) b.append(el("small", null, String(Math.max(1, n - misses())))); b.setAttribute("aria-label", "Hint " + (i + 1) + (on ? ", open" : can ? ", ready" : ", opens after " + n + " misses")); return b; }));
  }
  function open(i){ if (!ready(i)) return; S.hints.push(misses()); save(); bulbs(); clues(true); AR.buzz([10, 30, 16]); $("my-say").textContent = clue(i).join(""); if (S.find && KEYS()) S.find.inp.focus({preventScroll:true}); }
  const card = (i, fresh) => { const t = clue(i); return h("p", "clue" + (fresh ? " is-new" : ""), bulb(true), h("span", null, t[0], el("b", null, t[1]), t[2])); };
  function clues(fresh){
    const at = $("my-clues"); if (!at) return; const n = S.hints.length, kids = S.hints.map((_, i) => card(i, fresh && i === n - 1)); if (n < 2 && ready(n) && !S.sure){ const b = btn("", "clue clue--go", () => open(n)); b.append(bulb(true), h("span", null, el("b", null, n ? "One more hint?" : "Want a hint?"), " It is free. It shows in your picture."), h("span", "clue__o", "Open")); kids.push(b); }
    fill(at, ...kids);
  }

  /* ---------- the rows ---------- */
  function tile(g, k, i, flip){
    const m = S.man, s = judge(g, m, k), d = s === "g" ? 0 : way(g, m, k), f = h("span", "gt__f"), n = h("span", "gt is-" + s + " gt--" + k, h("span", "gt__b"), f); n.style.setProperty("--i", i);
    if (k === "team") f.append(ART.mark(g.t, S.league), el("b", "gt__s", g.t));
    else if (k === "div"){ const w = S.league === "nfl" ? g.div.split(" ") : [g.conf, split(g.div)]; f.append(el("small", null, w[0]), el("b", "gt__w" + (w[1].includes(" ") ? " is-two" : w[1].length > 6 ? " is-long" : ""), w[1])); }
    else if (k === "pos") f.append(el("b", null, g.pos));
    else if (k === "draft") f.append(el("small", null, round(g) > 7 ? "Not" : "Round"), el("b", round(g) > 7 ? "gt__s" : "", round(g) > 7 ? "picked" : String(round(g))));
    else f.append(el("b", "", k === "ht" ? feet(g.ht) : k === "num" ? g.num : String(g.age)));
    if (d){ n.classList.add(d > 0 ? "is-up" : "is-down"); f.append(ico(d > 0 ? "up" : "down")); }
    n.setAttribute("role", "img"); n.setAttribute("aria-label", WORD[k] + " " + (k === "team" ? ART.team(g.t, S.league).nick : k === "div" ? g.div : k === "pos" ? g.pos : k === "draft" ? (round(g) > 7 ? "not picked" : "round " + round(g)) : print(k, numOf(g, k))) + ", " + (s === "g" ? "right" : (s === "y" ? "close" : "wrong") + (d > 0 ? ", his is higher" : d < 0 ? ", his is lower" : ""))); return n;
  }
  function line(g, n, flip){
    const him = g.id === S.man.id, r = h("li", "mg" + (flip ? " is-new" : "") + (him ? " is-him" : ""), h("div", "mg__h", el("b", "mg__n", String(n)), h("span", "mg__j", ART.jersey(g.t, g.num, S.league)), el("strong", null, g.name)), h("div", "mg__t", ...S.cols.map((k, i) => tile(g, k, i, flip)))); return r;
  }
  const legend = () => { const n = h("div", "mg__c", ...S.cols.map(k => el("span", null, SHORT[k]))); n.setAttribute("aria-hidden", "true"); return n; };
  /* before the first guess: what the tiles will say */
  const teach = () => { const t = (s, b, small, d) => { const f = h("span", "gt__f", small ? el("small", null, small) : null, el("b", null, b)); if (d) f.append(ico(d)); return h("span", "gt is-" + s + (d ? " is-" + d : ""), f); }; return h("div", "teach", ...[[t("g", AR.league() === "nba" ? "G" : "QB"), "Right", "Same as him."], [t("y", "27", "", "up"), "Close", "Within 2. He is older."], [t("x", "88", "", "down"), "Wrong", "His is lower."]].map(([a, b, c]) => h("div", "teach__r", a, h("span", null, el("b", null, b), el("small", null, c))))); };

  /* ---------- the box to guess in, with the little guy ---------- */
  const mood = () => { const left = TRIES - S.ids.length; return S.done ? (S.won ? "smug" : "dead") : left > 6 ? "happy" : left > 4 ? "hope" : left > 2 ? "sad" : "panic"; };
  function talk(){
    if (S.done) return S.won ? "That's him!" : "Out of tries. Turn around.";
    const n = S.ids.length, left = TRIES - n, g = S.list[n - 1]; if (!g) return S.mode === "stump" ? S.from + " thinks you can't." : pick(["Who is he? 8 tries.", "8 tries. Say a name."]); const js = S.cols.map(k => judge(g, S.man, k)), a = js.filter(j => j === "g").length, b = js.filter(j => j === "y").length;
    if (left === 1) return "Last try. No pressure."; const t = a > 4 ? "One thing off. ONE." : a > 3 ? "So close it hurts." : a > 1 ? pick(["Now we're talking.", "Warm. Keep going."]) : a ? pick(["Something is there.", "Warmer."]) : b > 1 ? pick(["Lukewarm.", "Getting somewhere."]) : pick(["Ice cold.", "Not even close.", "Wrong guy."]); return left === 2 ? t + " 2 left." : t;
  }
  function guy(){ const g = $("my-guy"); if (!g) return; const m = mood(); if (g.dataset.m !== m){ g.dataset.m = m; g.replaceChildren(STK.guy(m, S.me)); if (!CALM.matches){ g.classList.remove("is-pop"); void g.offsetWidth; g.classList.add("is-pop"); } } $("my-talk").textContent = talk(); const p = $("my-pips"); p.replaceChildren(...Array.from({length:TRIES}, (_, i) => el("i", i < S.ids.length ? "is-used" : i === S.ids.length && !S.done ? "is-now" : ""))); p.setAttribute("aria-label", "Try " + Math.min(TRIES, S.ids.length + 1) + " of " + TRIES); }
  /* on a laptop the next empty rows wait under the played ones */
  const room = () => S.ids.length ? Math.max(0, 4 - S.ids.length) * 6 : 18;
  const slots = () => { const n = h("div", "slots", ...S.cols.map(k => el("small", null, SHORT[k])), ...Array.from({length:room()}, () => el("i"))); n.setAttribute("aria-hidden", "true"); return n; };
  function asking(){
    const place = () => { if (document.activeElement !== f.inp) return; $("my-side").classList.add("is-typing"); document.body.classList.add("is-naming"); const y = f.getBoundingClientRect().top - parseFloat(getComputedStyle(f).scrollMarginTop); if (Math.abs(y) > 1) scrollBy({top:y, behavior:"instant"}); f.fit(); };
    const dice = btn("", "find__d", () => { const rest = S.rows.slice(0, STARS[S.league]).filter(r => !S.ids.includes(r.id)), r = pick(rest); f.inp.value = r.name; f.show(); if (!CALM.matches){ dice.classList.remove("is-roll"); void dice.offsetWidth; dice.classList.add("is-roll"); } }); dice.append(ico("dice")); dice.setAttribute("aria-label", "Give me a random name"); dice.title = "Random name";
    const f = finder({id:"my-in", league:S.league, rows:S.rows, label:"Name a player", hint:"Name a player", used:id => S.ids.includes(id), choose:guess, dice, focus(){ if (innerWidth < 900) setTimeout(place, 60); }, place(){ if (document.body.classList.contains("is-naming")) place(); } }), g = h("span", "ask__g"), p = h("span", "ask__p"); g.id = "my-guy"; g.setAttribute("aria-hidden", "true"); p.id = "my-pips"; p.setAttribute("role", "img");
    const t = el("b", "ask__b"), c = h("div", "clues"), rows = el("ol", "mrows"); t.id = "my-talk"; c.id = "my-clues"; rows.id = "my-rows"; f.inp.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== f.inp) document.body.classList.remove("is-naming"); }, 120));      /* while a name is typed the bars go away: the keyboard leaves 380 pixels, and the names need them */
    rows.append(...S.list.map((x, i) => line(x, i + 1)).reverse());
    const side = $("my-side"); side.removeAttribute("aria-busy"); side.classList.remove("is-over", "is-end"); side.replaceChildren(h("div", "ask", g, h("div", "ask__t", t, p)), f, S.ids.length ? fits() : starts(), c, legend(), rows, teach(), slots()); side.classList.toggle("is-empty", !S.ids.length); $("my-stage").classList.toggle("is-small", !!S.ids.length); S.find = f; guy(); clues(false);
  }

  /* the first name costs one tap: what this player opened with last time, and two stars. Any star, so it says nothing about him */
  function starts(){
    const mine = Object.entries(box().g).filter(([k, v]) => k.startsWith(S.league + " ") && v.g.length).sort((a, b) => b[1].at - a[1].at)[0], first = mine && S.rows.find(r => r.id === mine[1].g[0]), three = first ? [first] : []; AR.shuffle(S.rows.slice(0, 24)).forEach(r => { if (three.length < 3 && three.every(x => x.t !== r.t)) three.push(r); });
    return h("div", "starts", ...three.map(r => name(r, "Start with ")));
  }
  const name = (r, say) => { const b = btn("", "starts__b", () => guess(r)), w = Math.max(...tail(r).split(/[ -]/).map(x => x.length)); if (w > 9) b.classList.add("is-bare"); b.append(ART.jersey(r.t, r.num, S.league), el("span", w > 9 ? "is-xl" : w > 6 ? "is-l" : null, tail(r))); b.setAttribute("aria-label", (typeof say === "string" ? say : "") + r.name); return b; };

  /* After a guess three names again, so nobody has to type to go on: one who fits everything that is known by now, and two who break it somewhere. As soon as three or fewer of the big names are left he is one of the three, and
     from then on nobody new comes in: a wrong one leaves two. Thrown from the day and the guesses, whoever guesses the same gets the same, also after a reload */
  function cast(n){
    const ids = S.ids.slice(0, n), L = S.list.slice(0, n), him = S.man, dice = AR.rng("fits " + key() + " " + ids.join()), off = r => S.cols.filter(k => L.some(g => judge(g, r, k) !== judge(g, him, k))).length, free = S.rows.slice(0, STARS[S.league] * 2).concat(him).filter((r, i, l) => !ids.includes(r.id) && l.findIndex(x => x.id === r.id) === i);
    const good = free.filter(r => !off(r)), near = good.length < 4, big = good.slice(0, 12), one = big.some(r => r.id === him.id) ? big : big.concat(him), three = near ? good.slice() : [one[Math.floor(dice() * one.length)]];
    const bad = AR.shuffle(AR.shuffle(free.filter(off).slice(0, 150), dice).map(r => [off(r), r]).sort((a, b) => a[0] - b[0]).slice(0, 14).map(x => x[1]), dice); bad.concat(bad).forEach((r, i) => { if (three.length < 3 && three.every(x => x.id !== r.id && (i >= bad.length || x.t !== r.t))) three.push(r); });
    return {near, three:AR.shuffle(three, dice)};
  }
  function fits(){
    let c = null; for (let n = 1; n <= S.ids.length && !(c && c.near); n++) c = cast(n); const L = c.three.filter(r => !S.ids.includes(r.id)), say = !c.near ? "One of these fits what you know." : L.length > 2 ? "One of these is him." : L.length > 1 ? "Two left. One is him." : "It has to be him."; if (c.near && L.length < 2 && !S.sure){ S.sure = true; const b = document.querySelector("#my-clues .clue--go"); if (b) b.remove(); }      /* only he is left: nobody needs a hint any more */
    const n = h("div", "starts starts--fit" + (c.near ? " is-near" : ""), el("p", "starts__h", say), ...L.map(name)); n.setAttribute("role", "group"); n.setAttribute("aria-label", say); n.style.setProperty("--k", L.length); return n;
  }

  /* ---------- a guess ---------- */
  async function guess(r){
    const me = S; if (!S || S.done || S.ids.includes(r.id)) return; S.ids.push(r.id); S.list.push(r); const won = r.id === S.man.id, over = won || S.ids.length >= TRIES, n = S.ids.length; if (over){ S.done = true; S.won = won; } save(); const paid = over ? settle() : null;
    const row = line(r, n, true), side = $("my-side"), f = S.find; side.classList.remove("is-empty"); side.querySelectorAll(".starts").forEach(n => { if (over) return n.remove(); n.classList.add("is-off"); n.querySelectorAll("button").forEach(b => { b.disabled = true; }); }); $("my-stage").classList.add("is-small"); $("my-rows").prepend(row); [...side.querySelectorAll(".slots i")].slice(room()).forEach(x => x.remove()); if (over) f.inp.disabled = true;
    if (innerWidth < 900){ if (!KEYS()) f.inp.blur(); setTimeout(() => side.classList.remove("is-typing"), 700); const y = $("my-stage").getBoundingClientRect().top, low = row.getBoundingClientRect().bottom + 14 - (innerHeight - 76); if (y < 60 || low > 0) scrollTo({top:Math.max(0, scrollY + Math.max(y - 84, low)), behavior:CALM.matches ? "auto" : "smooth"}); }
    S.cols.forEach((k, i) => setTimeout(() => { const j = judge(r, me.man, k); AR.buzz(j === "g" ? 14 : 6); if (AR.snd) AR.snd("flip", {pitch:{g:1.35, y:1.12, x:.9}[j]}); }, i * STEP + 300)); await wait(S.cols.length * STEP + 420); if (S !== me) return;
    $("my-say").textContent = r.name.replace(/\.$/, "") + ". " + S.cols.map(k => row.querySelector(".gt--" + k).getAttribute("aria-label")).join(". ") + ". " + (over ? "" : AR.plural(TRIES - n, "try", "tries") + " left.");
    if (over){ row.classList.add("is-end"); await wait(won ? 180 : 420); if (S !== me) return; await finale(paid); return; }
    const got = dress(true); if (!got.got) shake(got.man); guy(); bulbs(); clues(true); const old = side.querySelector(".starts"), now = fits(); now.classList.add("is-new"); if (old) old.replaceWith(now); else f.after(now); if (now.classList.contains("is-near") && !me.near){ me.near = true; AR.snd("whistle", {vol:.6}); AR.buzz([20, 50, 20]); } if (innerWidth < 900){ const low = row.getBoundingClientRect().bottom + 12 - (innerHeight - 76); if (low > 4) scrollBy({top:low, behavior:CALM.matches ? "auto" : "smooth"}); } if (KEYS()) f.inp.focus({preventScroll:true});
  }
  const shake = man => { if (!CALM.matches && man.animate) man.animate([{transform:"rotateY(0)"}, {transform:"rotateY(-30deg) rotateZ(-2deg)"}, {transform:"rotateY(26deg) rotateZ(2deg)"}, {transform:"rotateY(-16deg)"}, {transform:"rotateY(9deg)"}, {transform:"rotateY(0)"}], {duration:620, easing:"ease-out"}); no(document.querySelector(".find")); };
  /* today's result goes in the books right away, before any show, so closing the page loses nothing */
  async function settle(){
    if (S.mode !== "day") return null; const s = S;
    try { const r = await AR.arcade("score", {game:"mystery", league:s.league, day:s.day, points:s.won ? points(s.ids.length) : 0, detail:{won:s.won, tries:s.ids.length, guesses:s.ids, hints:s.hints}}); if (S === s) save({p:1, gain:(box().g[key()] || {}).gain || r.gained || 0}); return r; } catch (_) { return null; }
  }
  const toStage = () => { if (innerWidth < 900) scrollTo({top:Math.max(0, scrollY + $("my-stage").getBoundingClientRect().top - 84), behavior:CALM.matches ? "auto" : "smooth"}); };
  async function finale(paid){
    const me = S, side = $("my-side"); side.classList.add("is-over"); guy(); toStage(); await reveal(true); if (S !== me) return; const n = S.ids.length;
    if (S.won){ const c = ART.team(S.man.t, S.league); AR.confetti(170, [c.c1, c.c2, c.c3, "#fbf6eb", "#eee8da", "#7bd5a7"]); AR.buzz([20, 40, 20, 40, 60]); } else { AR.buzz([80]); } if (AR.snd) AR.snd(S.won ? "win" : "lose");
    if (!CALM.matches){ const s = S.won ? h("div", "stage__shout is-won", el("b", null, n === 1 ? "First try" : n < 4 ? "Too easy" : n < 7 ? "Got him" : "Barely")) : h("div", "stage__shout", STK.stamp("Exiled")); $("my-stage").append(s); await wait(S.won ? 1250 : 1500); s.classList.add("is-off"); setTimeout(() => s.remove(), 260); } if (S !== me) return;
    over(true, await paid);
  }

  /* ---------- when it is over ---------- */
  const marks = () => S.list.map(g => S.cols.map(k => judge(g, S.man, k))), today = () => S.mode === "day";
  const mini = () => { const n = h("div", "mini-g" + (S.hints.length ? " has-bulb" : ""), ...marks().map((r, i) => h("span", null, ...r.map(j => el("i", "is-" + j)), S.hints.includes(i + 1) ? bulb(true) : null))); n.setAttribute("role", "img"); n.setAttribute("aria-label", AR.plural(S.ids.length, "guess", "guesses") + (S.hints.length ? ", " + AR.plural(S.hints.length, "hint") : "")); return n; };
  const said = n => n === 1 ? "first try" : "in " + n;
  const head = () => S.mode === "stump" ? S.from + "'s mystery player" : "Mystery player, " + NAME[S.league] + ", " + dateOf(S.day);
  function shareIt(){
    const n = S.ids.length, title = S.won ? (n === 1 ? "Got him first try" : "Got him in " + n) : "He got away", text = head() + "\n" + title + (S.won ? "" : ". 8 tries.") + "\n" + marks().map((r, i) => r.map(j => ({g:"🟩", y:"🟨", x:"⬛"})[j]).join("") + (S.hints.includes(i + 1) ? "💡" : "")).join("\n");
    const url = S.mode === "stump" ? location.origin + "/mystery?p=" + S.code + "&from=" + encodeURIComponent(S.from) : AR.dareUrl(S.won ? points(n) : 0, {league:S.league, day:S.day, tries:S.won ? n : 0});
    return AR.shareBtn("Share it", "btn btn--wide btn--loud is-go", {text, url, poster:{over:head(), cells:marks(), title, sub:S.hints.length ? "💡 " + AR.plural(S.hints.length, "hint") : S.mode === "stump" ? "Same player. Your turn." : "You get 8 tries. Go.", tone:S.won ? "green" : "red"}});
  }
  /* what the dare that came with the link says about it now */
  function versus(){
    const d = S.dare; if (!d) return ""; const n = S.won ? S.ids.length : 9, t = d.tries || 9; return n < t ? "You beat " + d.name + (t < 9 ? " by " + AR.plural(t - n, "try", "tries") : ". " + d.name + " never got him") + "." : n > t ? d.name + " got him " + said(t) + ". You lose this one." : n > 8 ? d.name + " never got him either. Embarrassing for both of you." : "Same as " + d.name + ". Nobody wins, nobody sleeps.";
  }
  const STATS = {nba:["pts", "reb", "ast", "tpm", "stl", "blk"], QB:["passYds", "passTD", "int", "rushYds", "rushTD"], RB:["rushYds", "rushTD", "rec", "recYds"], K:["fgm", "gp"], D:["tkl", "sacks", "int", "gp"], C:["rec", "recYds", "recTD", "rushYds"]};
  const STAT = {pts:"Points", reb:"Rebounds", ast:"Assists", tpm:"Threes", stl:"Steals", blk:"Blocks", passYds:"Pass yards", passTD:"Pass TDs", int:"Picks", rushYds:"Rush yards", rushTD:"Rush TDs", rec:"Catches", recYds:"Rec yards", recTD:"Rec TDs", tkl:"Tackles", sacks:"Sacks", fgm:"Field goals", gp:"Games"};
  function whoCard(){
    const m = S.man, t = ART.team(m.t, S.league), s = m.s || {}, pos = {TE:"C", WR:"C", QB:"QB", RB:"RB", FB:"RB", K:"K"}[m.pos] || "D", ks = (S.league === "nba" ? STATS.nba : STATS[pos]).filter(k => s[k] !== undefined && s[k] !== null).slice(0, 4), more = h("a", "btn btn--wide", "His page"), n = h("section", "pan bio");
    more.href = "/player?id=" + encodeURIComponent(m.id) + "&league=" + S.league; more.append(ico("next")); AR.dye(n, m.t, S.league);
    n.append(h("div", "bio__h", h("span", "bio__j", ART.jersey(m.t, m.num, S.league)), h("div", null, el("small", null, t.city + " " + t.nick), el("h2", null, m.name), el("p", null, [m.pos, feet(m.ht), m.age + " years old"].join(", ")))));
    if (ks.length) n.append(h("ul", "facts", ...ks.map(k => h("li", null, el("b", null, AR.num(s[k])), k === "int" && pos === "QB" ? "Picks thrown" : STAT[k]))), h("p", "bio__s", "This season" + (S.league === "nba" ? ", a game" : "") + (s.gp ? ". " + AR.plural(s.gp, "game") + " played." : ".")));
    const c = (m.clubs || []).slice().reverse(); if (c.length > 1) n.append(h("div", "bio__c", el("b", null, "His teams"), h("div", "clubs", ...c.map((x, i) => h("span", null, ART.jersey(x, "", S.league), el("small", null, x))))));
    const won = (m.won || []).filter(w => !/All-Rookie|Tournament|Finals MVP$/.test(w) || w === "Finals MVP").slice(0, 3); if (won.length) n.append(h("div", "tags bio__w", ...won.map(w => AR.tag([ico("cup"), w], "gold")))); n.append(more); return n;
  }
  /* his own tries, day by day: shorter is better */
  function chart(){
    const b = box().g, all = Object.keys(b).filter(k => k.startsWith(S.league + " ") && b[k].x && b[k].w !== undefined).sort().map(k => ({d:k.slice(4), w:b[k].w, n:b[k].g.length})); if (all.length < 2) return null;
    const won = all.filter(x => x.w), show = all.slice(-10); let run = 0, best = 0; all.forEach((x, i) => { run = x.w ? (i && plus(all[i - 1].d, 1) === x.d ? run + 1 : 1) : 0; best = Math.max(best, run); });
    const bars = h("div", "tries", ...Array.from({length:Math.max(7, show.length)}, (_, i) => { const x = show[i], s = el("span", x ? (x.w ? "is-hit" : "is-miss") + (x.d === S.day ? " is-me" : "") : "is-none"), bar = el("i"); bar.style.height = x ? (x.w ? x.n : 8) / 8 * 100 + "%" : "12%"; bar.style.animationDelay = i * 45 + "ms"; if (x) bar.append(x.w ? el("b", null, String(x.n)) : ico("x")); s.append(bar, el("small", null, x ? dateOf(x.d, {month:"numeric", day:"numeric"}) : "")); return s; })); bars.setAttribute("role", "img"); bars.setAttribute("aria-label", "Your tries: " + show.map(x => dateOf(x.d) + " " + (x.w ? x.n : "missed")).join(", "));
    return h("section", "pan stats", h("div", "stats__h", el("h2", null, "Your tries"), el("span", null, "Shorter is better")), bars, h("ul", "facts", h("li", null, el("b", null, String(all.length)), "Played"), h("li", null, el("b", null, Math.round(won.length / all.length * 100) + "%"), "Solved"), h("li", null, el("b", null, won.length ? (won.reduce((s, x) => s + x.n, 0) / won.length).toFixed(1) : "0"), "Average"), h("li", null, el("b", null, String(best)), "Best run")));
  }
  function over(fresh, paid){
    const n = S.ids.length, side = $("my-side"), v = versus(), other = S.league === "nfl" ? "nba" : "nfl", left = box().g[other + " " + AR.day()], prize = h("div"), stat = chart(), rows = h("ol", "mrows", ...S.list.map((x, i) => line(x, i + 1)).reverse());
    const again = left && left.w !== undefined ? h("a", "btn btn--wide", "All games") : btn("", "btn btn--wide", () => go({league:other})); if (again.tagName === "A") onward(again); else again.append(STK.ball(other), "Play the " + NAME[other] + " one");
    const clock = el("b", "n"); if (today()) AR.count(clock, AR.nextDay(), () => { clock.parentNode.replaceWith(btn("The new one is here", "btn btn--wide is-go", () => go({league:S.league}))); });
    const done = again.tagName === "A", line2 = today() ? h("div", "again", h("div", "again__c", el("small", null, "Next one in"), clock), again) : null;      /* done for the day in both leagues: now it is a friend's turn */
    const kids = [
      h("section", "pan verdict" + (S.won ? " is-won" : " is-lost"), h("div", "verdict__t", el("h2", null, S.won ? (n === 1 ? "First try!" : "Got him in " + n) : "He got away"), el("p", null, v || (S.won ? (S.mode === "stump" ? S.from + " is going to be so mad." : n < 3 ? "Did you look that up?" : n < 6 ? "Good eyes. Tell the chat." : "Cutting it close. Still counts.") : S.mode === "day" ? "You are exiled till tomorrow. Tell nobody. Or tell everybody." : "8 tries, nothing. It happens.")), S.mode === "day" && S.won ? h("p", "verdict__p", el("b", "n", String(points(n))), "points") : null), mini(), S.mode === "day" ? AR.dare({k:"mystery", lg:S.league, n:S.won ? points(n) : 0, top:100}) : null, h("div", "verdict__a", shareIt())),
      ...(done ? [dareme(), line2] : [line2, dareme()]), prize, S.hints.length ? h("div", "clues", ...S.hints.map((_, i) => card(i))) : null, whoCard(), stat, h("section", "past", el("h2", null, "Your guesses"), legend(), rows), S.mode === "day" ? null : btn("Play today's player", "btn btn--wide", () => go({league:S.league}))];
    side.removeAttribute("aria-busy"); side.classList.remove("is-over", "is-empty"); side.classList.add("is-end"); side.replaceChildren(...kids.filter(Boolean)); if (fresh && KEYS() && document.activeElement === document.body){ const h2 = side.querySelector(".verdict h2"); h2.tabIndex = -1; h2.style.outline = "none"; h2.focus({preventScroll:true}); } if (fresh && !CALM.matches) side.classList.add("rise"); [...side.children].forEach((c, i) => c.style.setProperty("--i", i)); setTimeout(() => side.classList.remove("rise"), 1400); more(true);
    if (fresh) $("my-say").textContent = (S.won ? "Got him. " : "He got away. ") + "It was " + S.man.name.replace(/\.$/, "") + "."; if (paid && today()) { prize.replaceChildren(AR.prize(paid)); crowd(prize, paid); } else if (today()) old(prize);
  }
  /* back on the page later: what it paid is still here */
  async function old(at){ const s = S; try { const r = box().g[key()] || {}; if (!r.p){ const paid = await settle(); if (paid && S === s) at.replaceChildren(AR.prize(paid)); return; } const me = await AR.arcade("me"); if (S === s && me.level) { at.replaceChildren(AR.prize(Object.assign({}, me, {gained:r.gain || 0, badges:[]}))); crowd(at, await AR.arcade("ranks", {game:"mystery", league:s.league, span:"day"}).then(x => ({rank:x.me && x.me.rank, of:x.of}))); } } catch (_) {} }

  /* how the others did, once there are others */
  const crowd = (at, r) => { if (!r || !r.rank || !(r.of > 1)) return; const a = el("a", null, "See the ranks"); a.href = "/ranks?game=mystery&league=" + S.league; const p = document.querySelector(".verdict__p"); if (p){ a.className = "verdict__r"; a.textContent = "#" + r.rank + " of " + AR.num(r.of) + " today"; p.append(a); return; } at.append(h("p", "my-rank", "You are ", el("b", "n", "#" + r.rank), " of " + AR.num(r.of) + " today. ", a)); };
  /* both leagues are done: the next daily game nobody has played on this phone yet */
  async function onward(a){ let me = null; try { me = await AR.arcade("me"); } catch (_) {} const done = me && me.played || {}, g = AR.GAMES.find(x => x.kind === "daily" && x.k !== "mystery" && x.k !== "cards" && !done[x.k]); a.href = g ? g.path : "/games"; a.replaceChildren(g ? "Next: " + g.name : "All games", ico("next")); }
  const dareme = () => { const back = S.mode === "stump" && (S.from === "A friend" ? "them" : S.from); return h("section", "pan dareme", h("span", "dareme__s", front("", "")), h("div", null, el("h2", null, back ? "Get " + back + " back" : "Now stump a friend"), el("p", null, "Hide any " + NAME[S.league] + " player in a link. " + (back && back !== "them" ? back + " gets" : "They get") + " 8 tries.")), AR.btnIco("send", back ? "Stump " + back + " back" : "Pick a player to hide", "btn btn--wide", stump)); };

  /* ---------- the rest of the page: old ones, stump the chat, what to play next ---------- */
  function more(done){
    const t = (cls, art, a, b, fn) => { const n = btn("", "tile " + cls, fn); n.append(h("span", "tile__s", art), h("span", "tile__t", el("b", null, a), el("small", null, b))); return n; };
    fill("my-more", done ? AR.btnIco("cal", "Play an old one", "btn btn--wide extra__o", oldOnes) : h("section", "extra", el("h2", "extra__h", "More mystery"), h("div", "tiles", t("tile--mystery", STK.game("chat"), "Stump a friend", "Hide a player. They get 8 tries.", stump), t("tile--old", calendar(), "Play an old one", "Every day since December 1.", oldOnes))), done && today() ? AR.next("mystery") : null);
  }
  function oldOnes(){
    const league = S.league, b = box().g, end = plus(AR.day(), -1), months = []; for (let d = end; d >= FIRST; d = plus(d, -1)){ const m = d.slice(0, 7); if (!months.length || months[months.length - 1].m !== m) months.push({m, days:[]}); months[months.length - 1].days.unshift(d); }
    if (!months.length){ AR.sheet("Old ones", el("p", "sub", "Nothing here yet. Come back tomorrow.")); return; } let free = 0;
    const kids = months.map(({m, days}) => { const grid = h("div", "cal"), pad = new Date(days[0] + "T12:00:00Z").getUTCDay(); ["S", "M", "T", "W", "T", "F", "S"].forEach(x => { const s = el("small", null, x); s.setAttribute("aria-hidden", "true"); grid.append(s); }); for (let i = 0; i < pad; i++) grid.append(el("span"));
      days.forEach(d => { const r = b[league + " " + d], over = r && r.w !== undefined, c = btn("", "cal__d" + (over ? (r.w ? " is-hit" : " is-miss") : r && r.g.length ? " is-half" : ""), () => { AR.shut(); go({league, day:d}); }); if (!over) free++; c.append(el("span", null, String(Number(d.slice(8)))), over ? (r.w ? el("b", null, r.g.length + "/8") : ico("x")) : r && r.g.length ? el("b", null, "Go on") : el("i")); c.setAttribute("aria-label", dateOf(d, {month:"long", day:"numeric"}) + (over ? (r.w ? ", solved in " + r.g.length : ", missed") : ", not played")); grid.append(c); });
      return h("section", null, el("h3", null, dateOf(m + "-15", {month:"long", year:"numeric"})), grid); });
    const lucky = btn("Pick one for me", "btn btn--wide is-go", () => { const all = months.flatMap(x => x.days).filter(d => { const r = b[league + " " + d]; return !r || r.w === undefined; }); AR.shut(); go({league, day:pick(all)}); }); AR.sheet("Old ones, " + NAME[league], el("p", "sub", "For fun. No xp, no mercy."), ...kids, h("div", "pop__foot", free ? lucky : el("p", "sub", "You played them all. Respect.")));
  }
  const evil = n => n < 25 ? "Too easy. They will get him." : n < 80 ? "Good one. They will sweat." : n < 160 ? "Mean. They will need all 8." : "Pure evil.";
  function stump(){
    const league = S.league, rows = S.pool || S.rows, body = h("div", "stump"), name = AR.store.get("ko_name") || "";
    const start = () => { const f = finder({id:"my-st", flat:true, league, rows, label:"Pick a player to hide", hint:"Pick a player to hide", choose:chosen}); fill(body, h("div", "stump__top", h("span", "stump__q", (() => { const s = S; const n = front("", ""); return n; })()), h("p", null, "Pick any of the " + rows.length + " best known " + NAME[league] + " players. We hide him in a link. Your friends get 8 tries.")), f, h("div", "stump__fast", ...AR.shuffle(rows.slice(12, 90)).slice(0, 3).map(r => { const b = btn("", "stump__c", () => chosen(r)); b.append(ART.jersey(r.t, r.num, league), el("span", null, r.name)); return b; }))); if (KEYS()) setTimeout(() => f.inp.focus(), 60); };
    const chosen = r => {
      const code = hide(league, r.id), o = {text:"I picked an " + NAME[league] + " player. 8 tries. You won't get him.", url:"", poster:{title:"You won't get him", sub:"I picked an " + NAME[league] + " player. You get 8 tries.", sticker:STK.game("mystery"), stickerH:430, tone:"blue"}}, link = () => { const u = new URL(location.origin + "/mystery"); u.searchParams.set("p", code); const w = AR.store.get("ko_name"); if (w) u.searchParams.set("from", AR.first(w)); return u.href; }; o.url = link();
      const who = AR.field("Your name, so they know who did this", {type:"text", maxlength:"20", autocomplete:"given-name", placeholder:"First name works"}); who.i.value = AR.first(name); who.i.addEventListener("input", () => { const w = who.i.value.replace(/[^\p{L}\p{N} .']/gu, "").trim(); AR.store.set("ko_name", w || null); o.url = link(); });
      const top = h("div", "stump__him", ART.jersey(r.t, r.num, league, tail(r)), h("p", null, el("small", null, "Hiding"), el("b", null, r.name), el("small", null, evil(rows.indexOf(r))))); AR.dye(top, r.t, league);
      const copy = AR.btnIco("copy", "Copy the link", "btn btn--wide", async () => { try { await navigator.clipboard.writeText(o.url); AR.toast("Copied. Now go bother somebody."); } catch (_) { AR.toast("Could not copy. Use Send it.", true); } }); fill(body, top, who.f, AR.shareBtn("Send it", "btn btn--wide btn--loud is-go", o), copy, btn("Somebody else", "linkbtn", start));
    };
    start(); AR.sheet("Stump a friend", body);
  }
  const how = () => { const t = (s, w) => h("span", "gt is-" + s + " how__t", h("span", "gt__f", el("b", null, w))); AR.how("How it works", [[STK.game("mystery"), "One hidden player a day, the same for everybody. You get 8 tries."], [t("g", AR.league() === "nba" ? "G" : "QB"), "Green: you got that part right."], [t("y", "27"), "Gold: close. Same conference, an old team of his, or a number within 2."], [t("x", "88"), "Dark: wrong. The arrow says if his number is higher or lower."], [STK.stamp("Exiled"), "Miss all 8 and you are exiled till tomorrow."]], "Stuck? Hints open after 4 and 6 misses. New player every day at " + AR.time(AR.nextDay()) + (AR.ZONE ? " " + AR.ZONE : "") + "."); };

  /* ---------- starting a game ---------- */
  function go(o){ const u = new URL(location.origin + "/mystery"); if (o.league) u.searchParams.set("league", o.league); if (o.day) u.searchParams.set("day", o.day); history.pushState(null, "", u.pathname + u.search); if (o.league) AR.league(o.league); start(); scrollTo({top:0, behavior:CALM.matches ? "auto" : "smooth"}); }
  addEventListener("popstate", () => start());
  const inches = t => { const m = /(\d+)'\s*(\d+)/.exec(t || ""); return m ? m[1] * 12 + Number(m[2]) : 0; };
  /* a friend's pick who is not in today's pool any more: read off his page */
  const offPage = d => ({id:d.p.id, name:d.p.name, first:d.p.first, last:d.p.last, t:d.p.t, num:d.p.num, pos:d.p.pos, ht:inches(d.p.ht), age:d.p.age, college:d.p.college, conf:d.team.conf, div:d.team.div, fame:d.p.fame || 0, s:{}, clubs:(d.clubs || []).map(c => c.t), won:(d.honors || []).map(x => x.name), draft:d.p.draft});
  /* the headline. A friend's link says who sent it, and the friend stands next to the stage */
  function heading(){
    const d = S && S.dare, stump = S && S.mode === "stump", t = $("my-h"), s = $("my-sub"), pal = stump || d; $("my-top").classList.toggle("has-pal", !!pal); t.classList.toggle("my__fit", !!pal);
    if (!pal){ t.textContent = "Mystery player"; s.textContent = S && S.mode === "old" ? "The one from " + dateOf(S.day, {month:"long", day:"numeric"}) + ". For fun, no xp." : "Somebody is under that shirt. 8 tries to name him."; return; }
    t.replaceChildren(AR.big("", stump ? S.from + " picked somebody" : d.tries ? d.name + " got him " + said(d.tries) : d.name + " never got him")); s.textContent = stump ? "8 tries. You won't get him." : d.tries === 1 ? "Same player. Good luck beating that." : d.tries ? "Same player, 8 tries. Beat that." : "Same player. Show " + d.name + " how.";
  }
  function friend(){ const at = $("my-stage").querySelector(".stage__pal"); if (!at) return; const n = S.won ? S.ids.length : 9, t = S.dare ? S.dare.tries || 9 : 0; at.firstChild.replaceChildren(STK.guy(!S.done ? "smug" : S.dare ? (n < t ? "panic" : n > t ? "happy" : "sad") : S.won ? "panic" : "happy", S.dare ? S.dare.name : S.from)); }
  async function start(){
    const my = ++turn, q = EX.q = new URLSearchParams(location.search), code = (q.get("p") || "").trim().toLowerCase(), friend = code ? seek(code) : null, league = friend ? friend.league : AR.league(), side = $("my-side"); let bad = !!code && !friend; if (bad) history.replaceState(null, "", "/mystery?league=" + league);
    fill("my-seg", friend ? h("span", "tag2 my__lg", STK.ball(league), NAME[league] + " player") : AR.leagues(league, k => go({league:k, day:S && S.mode === "old" ? S.day : ""}))); flood(null); document.body.classList.remove("is-naming"); if (S){ S = null; side.setAttribute("aria-busy", "true"); side.classList.remove("is-end", "is-over", "is-empty"); side.replaceChildren(h("div", "ask0", el("i", "skel"), el("i", "skel")), el("div", "skel ask1"), el("div", "skel ask2")); }
    try {
      const pool = await AR.api("pool", {league}, 6e5), now = AR.day(), want = q.get("day"), past = !friend && /^\d{4}-\d\d-\d\d$/.test(want || "") && want >= FIRST && want < now, day = past ? want : now; if (my !== turn) return;
      let rows = pool.rows; if (past) rows = await AR.api("pool", {league, day}, 6e5).then(d => d.rows, () => pool.rows);      /* the pool as it was that day, when it is still kept */
      let man = friend ? rows.find(r => r.id === friend.id) : secret(league, day, rows); if (friend && !man){ try { man = offPage(await AR.api("player", {league, id:friend.id})); rows = rows.concat(man); } catch (_) { bad = true; } } if (my !== turn) return;
      if (friend && bad){ history.replaceState(null, "", "/mystery"); start(); AR.toast("That link does not work any more. Here is today's.", true); return; }
      const dare = AR.dare(), tries = Number(q.get("tries")); S = {mode:friend ? "stump" : past ? "old" : "day", league, day, code, rows, pool:pool.rows, man, cols:COLS[league], ids:[], list:[], hints:[], done:false, won:false, me:S0.me, from:(q.get("from") || "").replace(/[^\p{L}\p{N} .']/gu, "").trim().slice(0, 20) || "A friend", dare:dare && !friend ? {name:dare.name, tries:tries >= 1 && tries <= 8 ? tries : dare.score > 0 ? Math.max(1, Math.min(7, Math.round((115 - dare.score) / 15))) : 0} : null};
      const had = box().g[key()]; if (had) adopt(had.g, had.h, had.w); heading(); scene(); if (S.done){ await reveal(false); over(false, null); if (scrollY < 9 && innerWidth < 900) scrollTo({top:Math.max(0, $("my-stage").getBoundingClientRect().top - 84), behavior:"instant"}); } else { asking(); more(false); }
      if (bad) AR.toast("That link is broken. Here is today's.", true); if (S.mode === "day" && !S.done) elsewhere(S);
    } catch (e) { if (my !== turn) return; side.removeAttribute("aria-busy"); side.replaceChildren(h("div", "pan none", STK.empty("oops"), el("h2", null, "He is hiding too well"), el("p", null, e.message), h("div", "actions", btn("Try again", "btn is-go", start)))); }
  }
  function adopt(ids, hints, w){ const list = ids.map(i => S.rows.find(r => r.id === i)).filter(Boolean).slice(0, TRIES); S.list = list; S.ids = list.map(r => r.id); S.hints = (hints || []).slice(0, 2); S.won = S.ids.includes(S.man.id); S.done = S.won || S.ids.length >= TRIES || (w !== undefined && w !== null); }
  /* played on another phone already? Then show that game */
  async function elsewhere(s){ try { const me = await AR.arcade("me"), d = me && me.day === s.day && me.today && me.today.mystery && me.today.mystery[s.league]; if (!d || !Array.isArray(d.guesses) || S !== s || s.done) return; adopt(d.guesses, d.hints, d.won ? 1 : 0); S.done = true; S.won = !!d.won; save({p:1}); scene(); await reveal(false); over(false, null); } catch (_) {} }

  const S0 = {me:"x"};
  const tools = [["cal", "Old ones", () => S && oldOnes()], ["info", "How it works", how]].map(([k, t, fn]) => { const b = btn("", "my__tool" + (k === "info" ? " howb" : ""), fn); b.append(ico(k)); b.setAttribute("aria-label", t); b.title = t; return b; }); fill("my-tools", ...tools);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && S && S.mode === "day" && S.day !== AR.day() && (S.done || !S.ids.length)) start(); });
  EX.me().then(u => { if (u){ S0.me = u.id; if (S){ S.me = u.id; const g = $("my-guy"); if (g){ g.dataset.m = ""; guy(); } } } }).catch(() => {}); start();
})();
