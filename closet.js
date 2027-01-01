/* The closet (/closet): what your guy wears, and what the loser has to wear.
     The stage    your guy, alive. A tap on anything puts it on him at once, also what is not yours: trying it on is free, the button then says what it costs
     The shop     six things a day, the same for everybody, by a rule and not from a table (CLOSET.shop). So the page also knows when a thing comes back
     The loser    whoever won the last round of a group picks what the loser wears until the next board closes. Without a login Penny sits in that chair, once a day
   Pennies are 100 plus all xp ever earned minus what was spent. With a login and the switch closet in config.js the server counts, and friends see it. Otherwise this phone does: the store "closet" keeps
   {look, own, spent, penny:{k, day}, forced, had (what the server said last)}. AR.look() in arena.js reads the same store, so every page of this phone draws the guy like here. The drawings are in closet-items.js. */
(function(){
  "use strict";
  const {$, el} = EX, {h, btn, ico, store} = AR, calm = () => AR.CALM.matches, nap = ms => new Promise(ok => setTimeout(ok, ms)), LIST = CLOSET.LIST, get = CLOSET.get;
  const OG = Date.parse("2027-02-15T05:00:00Z"), PRICE = [0, 150, 400, 900, 2000], RARE = ["Free", "Everyday", "Rare", "Epic", "Legend"], PARTS = [["h", "Hats"], ["x", "Faces"], ["n", "Neck and hands"], ["b", "Behind him"], ["c", "Skins"]];
  const FREE = {h:["spin", "cap", "beanie", "phones", "back", "band", "west", "hawk", "party", "leaf", "crown", "none"], x:["specs", "black", "dots", "none"], n:[], b:[], c:["cob", "sky", "vio", "teal", "ice", "nav"]};
  const PLAIN = {h:{none:"No hat", band:"Headband", cap:"Cap", back:"Backwards cap", beanie:"Beanie", phones:"Headphones", hawk:"Mohawk", spin:"Fedora", west:"Cowboy", party:"Party hat", leaf:"Sprout", crown:"Crown"}, x:{none:"Just a face", black:"Eye black", dots:"Freckles", specs:"Glasses"}, c:{cob:"Cream", sky:"Sage", vio:"Plum", teal:"Brass", ice:"Ivory", nav:"Slate"}};
  /* the shelf: what a grown up would wear comes first, the crazy ones after that. What is not in here (the earned ones) stands at the end */
  const SHELF = ["h", "n", "x", "c", "b"], ROW = "spin cap beanie phones tophat west back band goldwest teamhelm hardhat rally pirate viking astro afro mullet sombrero chef hawk party leaf crown wizard halo devil goat antlers bunny frog sharkfin hoophat uprights rim cheese icecrown plane flamehair bowtie scarf medal chain cape trophy foam mega himom lei hotdog shades specs monocle stache beard goldtooth ski black eyeblack dots bandaid pixel hearts threed gum spa tears stars laser cob sky vio teal ice nav camo checker gold pigskin zebra turf hoops frozen melon galaxy lava spot mvp wings bolt waves rain boom fire rainbow".split(" "), spotOf = k => (ROW.indexOf(k) + 1 || 900) + (k === "none" ? 90 : 0);
  /* what to do for the ones that are earned */
  const HOW = {og:["Make your account before February 15, 2027.", "/me", "Make one"], belt:["Win a whole knockout.", "/knockout", "Knockout"], goblin:["Have more than 5,000 coins at once.", "/slips", "Get coins"], barrel:["Run out of coins and take the free 200.", "/slips", "Lose some"], feelers:["Survive three knockout rounds in a row.", "/knockout", "Knockout"], hattrick:["Hit all three picks in one knockout round.", "/knockout", "Knockout"], hothand:["Hit five in a row on the streak.", "/streak", "The streak"], candle:["Play thirty days in a row.", "/games", "Play today"], eggshell:["Miss all three picks in one knockout round.", "/knockout", "Knockout"], brain:["Get the mystery player in two guesses or fewer.", "/mystery", "Play it"]};
  /* what he says to it */
  const SAYS = {chef:"I burn water.", bunny:"One ear gave up.", hardhat:"Safety first. Defense second.", rally:"Down 20. We got this.", antlers:"Oh deer.", sharkfin:"Duun dun. Duun dun.", viking:"Skol! I think.", pirate:"Yarr. Where's my parlay?", cheese:"I'm kind of a big cheese.", hoophat:"Full court head.", devil:"I took your pick.", sombrero:"Shade for six people.", tophat:"Good evening, peasants.", frog:"Ribbit.", afro:"Feel the volume.", mullet:"Party in the back.", goldwest:"Yee haw, but rich.", wizard:"I saw that coming.", astro:"One small step for me.", teamhelm:"Put me in, coach!", halo:"I never trash talk.", goat:"Literally the goat.", uprights:"It's good!", rim:"Go ahead. Dunk on me.", icecrown:"Ice in my veins.", flamehair:"Is something burning?", plane:"He won't land.",
    shades:"Can't see. Don't care.", stache:"Call me coach.", goldtooth:"Worth every tooth.", tears:"I'm fine. I'm FINE.", bandaid:"You should see the other guy.", threed:"It's coming right at me!", hearts:"I love this team.", ski:"Never skied in my life.", monocle:"Indubitably.", beard:"Playoff beard. Week one.", eyeblack:"Not me. Not this week.", gum:"Nobody pop it.", spa:"Do not disturb.", pixel:"Deal with it.", stars:"We made the playoffs?!", laser:"I'm looking right at you.", scarf:"It's 75 and sunny.", bowtie:"I'm the commissioner now.", hotdog:"Fourth one today.", medal:"First place in lunch.", lei:"Exile is nice this time of year.", foam:"Number one! Ish.", mega:"CAN YOU HEAR ME?", himom:"Hi Mom!", chain:"My neck hurts. Worth it.", cape:"I can fly. A little.", trophy:"Mine. Don't touch it.",
    spot:"Is this thing on?", bolt:"Fast. Very fast.", waves:"I can't swim.", rainbow:"Where's the pot of gold?", fire:"This is fine.", rain:"Penny, stop.", wings:"Too good for exile.", boom:"Best halftime ever.", mvp:"I'd like to thank me.", camo:"You can't see me.", checker:"Your move.", zebra:"Flag on the play!", hoops:"Please don't dribble me.", frozen:"So. Very. Cold.", melon:"Don't swallow the seeds.", turf:"Keep off the grass.", pigskin:"Laces out!", lava:"The floor is me.", gold:"Please don't bite.", galaxy:"I contain planets.", og:"I was here first.", belt:"And STILL the champ.", goblin:"My coins. Mine.", barrel:"Coins gone. Pants too.", feelers:"You can't get rid of me.", hattrick:"One for each pick.", hothand:"Ow. Ow. Ow.", candle:"Thirty days. Zero wind.", eggshell:"Zero for three.", brain:"I know ball.",
    bag:"Don't look at me.", dunce:"I said it was a lock.", clownwig:"Honk.", cone:"I'm a hazard.", bonnet:"I want a rematch.", donkey:"I know.", fish:"It's still wet.", tpcrown:"King of the stall.", none:"My good side. Both of them.", crown:"Bow."};
  const FEEL = {smug:"shades pixel ski chain trophy tophat monocle gold mvp goldwest icecrown pirate belt goat viking camo laser goblin crown wizard feelers cape", sad:"tears barrel eggshell bag dunce clownwig cone bonnet donkey fish tpcrown", panic:"fire flamehair hothand waves plane bolt rim lava", sleep:"spa"}, feel = k => Object.keys(FEEL).find(m => FEEL[m].split(" ").includes(k)) || "happy";
  const BEGS = ["Oh no.", "Not that one.", "My mom sees this chat.", "I'll trade you a pick.", "It was ONE bad round.", "I have a meeting Monday.", "Okay, that one is worse.", "Please. I'm begging."], FEAR = ["hope", "sad", "sad", "panic", "panic", "sad", "panic", "panic"];

  /* ---------- today's shop is a rule (CLOSET.shop), so the page knows when a thing comes back ----------
     The two loudest things, the rainbow and the big wave, are not one of the six any more: goggles and a top hat stand in for them (STAND), and the two can be had every day under "Everything".
     With a login the server says what is in the shop. As long as it has the old rule, its days count (any: what it sells every day) */
  const STAND = {rainbow:"ski", waves:"tophat"}, shopOf = d => S.mode === "srv" && !S.any.length ? CLOSET.shop(d) : CLOSET.shop(d).map(i => get(STAND[i.k]) || i);
  const plus = (day, n) => new Date(Date.parse(day + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10), dayN = new Intl.DateTimeFormat("en-US", {weekday:"long", timeZone:"UTC"}), dateN = new Intl.DateTimeFormat("en-US", {month:"long", day:"numeric", timeZone:"UTC"});
  const backOn = k => { for (let i = 1; i < 60; i++){ const d = plus(S.day, i); if (shopOf(d).some(x => x.k === k)) return i === 1 ? "tomorrow" : i < 7 ? dayN.format(new Date(d + "T12:00:00Z")) : dateN.format(new Date(d + "T12:00:00Z")); } return "soon"; };

  /* ---------- the state. mode: "phone" or "srv" ---------- */
  const box = () => Object.assign({look:{}, own:[], spent:0}, store.get("closet") || {}), keep = o => store.set("closet", Object.assign(box(), o));
  const S = {mode:"phone", day:AR.day(), ends:AR.nextDay(), pennies:null, look:{}, own:new Set(), shop:[], forced:null, can:[], any:Object.keys(STAND), user:null, down:false, all:true}, T = {on:{}, last:null};
  const uid = () => { if (S.user) return S.user.id; try { const u = JSON.parse(localStorage.getItem(EX.sb.auth.storageKey)); if (u && u.user) return u.user.id; } catch (_) {} let id = store.get("guy"); if (!id){ id = "p" + Math.random().toString(36).slice(2, 10); store.set("guy", id); } return id; };
  const forced = () => S.forced && Date.parse(S.forced.until) > AR.now() ? S.forced : null, shown = () => { const l = Object.assign({}, S.look, T.on), f = forced(); if (f) l.h = f.k; return l; };
  const free = (s, k) => FREE[s].includes(k), mine = (s, k) => free(s, k) || S.own.has(k), inShop = k => S.shop.find(x => x.k === k) || (S.any.includes(k) && get(k) ? {k, r:get(k).r, p:PRICE[get(k).r], any:true} : undefined), nameOf = (s, k) => (get(k) || {}).name || (PLAIN[s] || {})[k] || k, rOf = (s, k) => { const i = get(k); return !i ? 0 : i.lose ? 6 : i.earn ? 5 : i.r; };
  /* an old hat of the sheet on /me is the start */
  const first = () => { const b = box(), g = store.get("guy_look") || {}; return Object.assign(g.hat ? {h:g.hat} : {}, b.look); };
  const xpOf = m => Math.max(0, Number(m && m.xp) || 0), badges = m => ((m && m.badges) || []).map(b => b.k || b);
  function phone(m){
    const b = box(), have = badges(m), og = S.user && Date.parse(S.user.created_at || "") < OG;
    Object.assign(S, {mode:"phone", any:Object.keys(STAND), look:first(), shop:shopOf(S.day).map(i => ({k:i.k, r:i.r, p:PRICE[i.r]})), own:new Set(b.own.concat(LIST.filter(i => i.earn && (i.earn === "og" ? og : have.includes(i.earn.slice(6)))).map(i => i.k))), forced:null, can:[]}); if (m) S.pennies = Math.max(0, 100 + xpOf(m) - b.spent);
  }
  function server(r){
    const own = new Set(r.own || []), look = Object.assign({}, r.look), come = box().had || Object.keys(look).length ? [] : Object.entries(first()).filter(([s, k]) => FREE[s] && (free(s, k) || own.has(k))); come.forEach(([s, k]) => { look[s] = k; });      /* the very first time what he wore on this phone comes along */
    Object.assign(S, {mode:"srv", any:r.any || [], down:false, day:r.day || S.day, ends:r.ends || S.ends, pennies:r.pennies, look, own, shop:r.shop || S.shop, forced:r.forced || null, can:(r.can || []).filter(c => c.men && c.men.length)}); keep({look:S.look, forced:S.forced, had:[...S.own]}); if (come.length) save(); else hat();
  }
  /* the pages with a face of their own only know the free hats (guy_look) */
  const hat = () => { const g = store.get("guy_look") || {}; store.set("guy_look", Object.assign({}, g, {hat:S.look.h && free("h", S.look.h) ? S.look.h : ""})); };
  let sendT = 0, sendL = null; const send = () => { clearTimeout(sendT); const l = sendL; sendL = null; if (l) AR.arcade("wear", {look:l}).catch(e => AR.toast(sorry(e), true)); }; document.addEventListener("visibilitychange", () => { if (document.hidden) send(); });
  const save = () => { keep({look:S.look, hats:[...S.own].filter(k => (get(k) || {}).s === "h")}); hat(); AR.face(); if (S.mode !== "srv") return; clearTimeout(sendT); sendL = Object.assign({}, S.look); sendT = setTimeout(send, 400); };
  const sorry = e => (e && !(e instanceof TypeError) && e.message) || "That did not work. Check your internet.";

  /* ---------- the stage ---------- */
  const G = $("cl-guy"), STAGE = $("cl-stage"), MINI = $("cl-mini"); let mood = "live", calmT = 0, sayT = 0, seen = true;
  const guy = m => { const b = el("span", "cl-guy__b"); b.style.setProperty("--fly", -Math.round(performance.now() % 5400) + "ms"); /* a new drawing, and the tiny plane goes on where it was */ b.append(CLOSET.live(shown(), uid(), m || mood)); G.replaceChildren(b); G.setAttribute("aria-label", "Your guy. " + PARTS.map(([s]) => shown()[s] && shown()[s] !== "none" ? nameOf(s, shown()[s]) : "").filter(Boolean).join(", ")); };
  const act = c => { G.classList.remove("is-spin", "is-no", "is-hop"); void G.offsetWidth; G.classList.add(c); };
  const say = (t, ms) => { const n = $("cl-say"); clearTimeout(sayT); n.hidden = true; if (!t) return; n.textContent = t; void n.offsetWidth; n.hidden = false; sayT = setTimeout(() => { n.hidden = true; }, ms || 2600); };
  /* he feels something for a moment, then he looks around again */
  const feels = (m, ms) => { mood = m; clearTimeout(calmT); calmT = setTimeout(() => { mood = forced() ? "sad" : "live"; guy(); }, ms || 2300); };
  const wearIt = (k, how) => { const m = feel(k); if (how === "spin" && !calm()){ act("is-spin"); setTimeout(() => { feels(m); guy(); }, 200); } else { feels(m); guy(); } };
  /* his eyes go where the finger is */
  const lookAt = (x, y) => { const r = G.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height * .56, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160); G.style.setProperty("--ex", (dx / d * 4.2 * k).toFixed(1) + "px"); G.style.setProperty("--ey", (dy / d * 5 * k).toFixed(1) + "px"); };
  addEventListener("pointerdown", e => lookAt(e.clientX, e.clientY), {passive:true}); if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", e => lookAt(e.clientX, e.clientY), {passive:true});
  setInterval(() => { if (document.hidden || calm() || !seen || mood !== "live" || matchMedia("(hover:hover)").matches) return; const r = G.getBoundingClientRect(), a = Math.random() * 6.3; lookAt(r.left + r.width / 2 + Math.cos(a) * 170, r.top + r.height * .56 + Math.sin(a) * 120); }, 2400);
  G.addEventListener("click", () => { act("is-hop"); AR.buzz(12); const l = shown(), k = l.h && SAYS[l.h] ? l.h : l.x || l.n || l.c; feels(["happy", "smug", "panic"][Math.floor(Math.random() * 3)], 1500); guy(); say(SAYS[k] || ["Hey. That tickles.", "Dress me up.", "I look good in everything.", "Poke somebody else."][Math.floor(Math.random() * 4)]); });

  /* ---------- the tag and the one big button ---------- */
  const penny = () => STK.cent(), cost = p => h("span", "cl-buy", penny(), el("b", null, AR.num(p)), " ", el("span", null, "pennies"));
  /* the words under him are always about what he has on. Somebody without a look of his own sees the best thing of today on him right away, as a try */
  const onNow = () => { const l = shown(), s = PARTS.map(([s]) => s).filter(s => l[s] && l[s] !== "none").sort((a, b) => rOf(b, l[b]) - rOf(a, l[a]))[0]; return s ? nameOf(s, l[s]) : ""; };
  const star = () => { if (T.last || Object.keys(T.on).length || PARTS.some(([s]) => S.look[s])) return; const f = forced(), x = S.shop.find(x => !S.own.has(x.k) && get(x.k) && !(f && get(x.k).s === "h")); if (!x) return; const s = get(x.k).s; T.on[s] = x.k; T.last = {s, k:x.k}; T.auto = 1; };
  function tag(){
    const t = T.last, out = []; let r = 0, go = null;
    if (t && T.roll){ const n = T.roll; r = rOf(t.s, t.k); out.push(el("b", null, "Penny says " + n + " of 10"), h("small", null, RATE[n][Math.floor(AR.rng("say" + JSON.stringify(T.on))() * RATE[n].length)], PARTS.some(([s]) => S.look[s]) ? btn("Back to mine", "cl-back", undo) : null)); go = btn("Another one", "btn is-go", dice); }
    else if (!t){ const n = Object.keys(T.on).length, w = onNow(); out.push(el("b", null, n ? "Looking good" : w || "Tap anything"), el("small", null, n ? "Only a try. Yours is still there." : w ? "He has it on right now." : "Trying it on is free.")); go = n ? btn("Back to mine", "btn", undo) : btn("Surprise me", "btn is-go", dice); }
    else {
      const {s, k} = t, it = get(k), sh = inShop(k); r = rOf(s, k); const name = el("b", null, nameOf(s, k)), sub = (...x) => out.push(name, h("small", null, ...x.filter(Boolean).flatMap((y, i) => i ? [" ", y] : [y])));
      const f = forced(), later = f && s === "h" && k !== f.k;
      if (later && (mine(s, k) || !sh)){ sub(r ? el("em", null, r === 5 ? "Unlocked" : RARE[r]) : null, "Later. This stays on until " + AR.short(f.until) + "."); go = btn("Fine.", "btn", undo); }
      else if (mine(s, k)){ sub(r ? el("em", null, r === 5 ? "Unlocked" : RARE[r]) : null, S.look[s] === k ? "Yours. He wears it." : "Yours."); go = btn("Take it off", "btn", () => put(s, k)); }
      else if (it.earn){ const [how, path, word] = HOW[k]; const gone = k === "og" && (S.user || AR.now() > OG); sub(el("em", null, "Locked"), gone ? "Only for accounts from before February 15, 2027." : how); go = gone ? btn("Take it off", "btn", () => put(s, k)) : Object.assign(el("a", "btn is-go", word), {href:path}); if (k === "og" && !gone) go = btn("Sign up", "btn is-go", () => AR.login({fresh:true, phone:true, title:"Be an OG", text:"One text code. The OG letters are yours for good, and your friends see what you wear.", done:() => location.reload()})); }
      else if (!sh){ sub(el("em", null, RARE[r]), "In the shop " + (d => d === "tomorrow" || d === "soon" ? d : "again on " + d)(backOn(k)) + "."); go = btn("Take it off", "btn", () => put(s, k)); }
      else { const left = S.pennies === null ? 0 : sh.p - S.pennies; sub(el("em", null, RARE[r]), left > 0 ? AR.num(left) + " to go." : "Keep it?"); go = left > 0 ? Object.assign(el("a", "btn is-go"), {href:"/games"}) : btn("", "btn is-go", () => buy(k)); if (left > 0) go.append("Play for it"); else { go.append(cost(sh.p)); go.setAttribute("aria-label", AR.num(sh.p) + " pennies. Buy it"); } go.dataset.buy = k; }
    }
    STAGE.dataset.r = MINI.dataset.r = r; const bar = $("cl-bar"), had = bar.contains(document.activeElement) ? 1 : MINI.contains(document.activeElement) ? 2 : 0; bar.replaceChildren(h("div", "cl-bar__t", ...out), go);
    /* the same again at the bottom, for whoever is far down in the rails */
    const b = go.cloneNode(true); if (go.tagName === "BUTTON") b.addEventListener("click", () => go.click()); const f = btn("", "cl-mini__g", () => STAGE.scrollIntoView({behavior:calm() ? "auto" : "smooth", block:"center"})); f.setAttribute("aria-label", "Back to your guy"); f.append(STK.guy(feel(t ? t.k : ""), uid(), shown())); MINI.replaceChildren(f, h("div", "cl-bar__t", ...out.map(n => n.cloneNode(true))), b); MINI.hidden = seen || !t || !!T.auto; if (had) (had > 1 && !MINI.hidden ? b : go).focus({preventScroll:true}); fresh();      /* whoever plays with a keyboard stays on the button */
  }
  if (window.IntersectionObserver) new IntersectionObserver(([e]) => { seen = e.isIntersecting; MINI.hidden = seen || !T.last || !!T.auto; }, {rootMargin:"-80px 0px -90px 0px"}).observe($("cl-floor") || G);

  /* a tap on a thing: on, or off again when he has it on already */
  function put(s, k){
    T.roll = 0; if (T.auto) Object.assign(T, {on:{}, last:null, auto:0}); AR.buzz(9); const f = forced(); if (f && s === "h" && k !== f.k){ T.last = {s, k}; act("is-no"); feels("sad"); guy(); say("No use. This is stuck until " + AR.short(f.until) + "."); return tag(), marks(); }
    if (shown()[s] === k && !(f && s === "h")){ if (T.on[s] === k) delete T.on[s]; else { delete S.look[s]; save(); } T.last = null; AR.snd("tap"); act("is-hop"); feels("happy", 1200); guy(); say(""); }
    else { if (mine(s, k)){ S.look[s] = k; delete T.on[s]; save(); } else T.on[s] = k; T.last = {s, k}; AR.snd(rOf(s, k) > 2 ? "pop" : "tick"); wearIt(k, "spin"); say(SAYS[k] || "", 2900); AR.speak(nameOf(s, k) + (mine(s, k) ? ". On." : ". Trying it on.")); }
    tag(); marks();
  }
  const undo = () => { T.on = {}; T.roll = 0; T.last = null; T.auto = 0; act("is-hop"); feels("happy", 1000); guy(); tag(); marks(); };
  /* Penny gives every shuffled look a number, the same one for the same clothes. A ten is rare, and that is why somebody shuffles once more */
  const RATE = {1:["Put him back. Slowly.", "The mirror said no."], 2:["Brave. That is the only word.", "The mirror asked for a day off."], 3:["Dressed by his enemies.", "The dog hid."], 4:["Dressed in the dark. On a bus.", "He owes the closet an apology."], 5:["Half party, half laundry day.", "Top and bottom are not talking."], 6:["You can see that he tried.", "Fine. For a Tuesday."], 7:["Strong. One question, though.", "He gets into every party. Once."], 8:["The hat does most of the work.", "Grandma took a picture."], 9:["One button away from a museum.", "The mirror clapped."], 10:["Perfect. Nobody move.", "Frame him. Now."]}, rate = () => { const x = AR.rng("look" + PARTS.map(([s]) => T.on[s] || "").join("."))() * 100, up = [6, 14, 25, 38, 52, 66, 79, 90, 97, 100]; return up.findIndex(u => x < u) + 1 || 10; };
  function dice(){ const pick = (s, p) => { if (Math.random() > p) return; const l = LIST.filter(i => i.s === s && !i.lose && !i.earn), k = l[Math.floor(Math.random() * l.length)].k; T.on[s] = k; return k; }; T.on = {}; const a = [pick("h", 1), pick("x", .75), pick("n", .55), pick("b", .5), pick("c", .6)].filter(Boolean), k = a[Math.floor(Math.random() * a.length)]; T.last = {s:get(k).s, k}; T.auto = 0; T.roll = rate(); AR.snd("flip"); AR.buzz(14); wearIt(k, "spin"); say(SAYS[k], 2900); tag(); marks(); if (T.roll > 9) AR.snd("win"); }

  /* ---------- buying: the pennies fly over, a stamp lands ---------- */
  let busy = false;
  async function buy(k){
    if (busy) return; const sh = inShop(k), s = get(k).s, was = S.pennies; if (!sh) return; if (was !== null && sh.p > was){ const c = $("cl-pen"); c.classList.remove("is-no"); void c.offsetWidth; c.classList.add("is-no"); return; } busy = true;
    try {
      if (S.mode === "srv"){ const r = await AR.arcade("buy", {k}); S.pennies = r.pennies; S.own = new Set(r.own || [...S.own, k]); }
      else { if (S.down) throw new Error("The closet can't be reached right now. Trying things on still works."); const b = box(); if (!b.own.includes(k)) keep({own:b.own.concat(k), spent:b.spent + sh.p}); S.own.add(k); S.pennies = Math.max(0, (was || 0) - sh.p); }
    } catch (e) { busy = false; act("is-no"); return AR.toast(sorry(e), true); }
    S.look[s] = k; delete T.on[s]; save(); const near_ = seen, coin = near_ ? $("cl-coin").firstChild : MINI.querySelector(".cl-buy svg"), aim = near_ ? $("cl-aim") : MINI.querySelector(".cl-mini__g"); for (let i = 0; i < 6; i++) setTimeout(() => AR.fly(coin, aim), i * 70); AR.roll($("cl-n"), was || 0, S.pennies, AR.num); AR.snd("coin"); await nap(calm() ? 0 : 520);
    act("is-spin"); feels(feel(k), 3200); setTimeout(() => guy(), 180); AR.snd("stamp"); AR.buzz([20, 40, 30]); if (sh.r === 4) AR.confetti(80, ["#f0c988", "#f9e6c8", "#d6ab60", "#eee8da"]);      /* only for a legend: that is 2,000 xp */ AR.speak(nameOf(s, k) + " is yours."); say("Mine now.", 2400); tag(); marks(); windows(); rails(); const st = h("span", "cl-stamp", "Yours"); (near_ ? G.parentNode : MINI).append(st); setTimeout(() => st.remove(), 2100); busy = false;
  }

  /* ---------- the shop window ---------- */
  function windows(){
    const box_ = $("cl-win"), had = document.activeElement && box_.contains(document.activeElement) ? document.activeElement.dataset.k : ""; $("cl-pen").hidden = S.down && S.pennies === null; $("cl-n").textContent = S.pennies === null ? "" : AR.num(S.pennies);
    box_.replaceChildren(...S.shop.map(x => { const i = get(x.k); if (!i) return null; const own = S.own.has(x.k), b = btn("", "cl-tag" + (own ? " is-mine" : ""), () => put(i.s, x.k)); b.dataset.k = x.k; b.dataset.r = x.r; b.append(h("span", "cl-tag__s", STK.thing(x.k)), h("span", "cl-tag__f", el("b", null, i.name), " ", own ? h("span", null, ico("check"), "Yours") : h("span", null, penny(), AR.num(x.p)))); b.setAttribute("aria-label", i.name + " " + (own ? "Yours" : AR.num(x.p) + " pennies") + ". " + RARE[x.r]); return b; }).filter(Boolean)); if (had){ const n = box_.querySelector('[data-k="' + had + '"]'); if (n) n.focus({preventScroll:true}); }
  }
  /* ---------- the rails: what is yours, then the shelf (SHELF, ROW) ---------- */
  const near = window.IntersectionObserver ? new IntersectionObserver(l => l.forEach(e => { if (!e.isIntersecting) return; near.unobserve(e.target); e.target.fill(); }), {rootMargin:"500px 260px"}) : null;
  function item(s, k){
    const i = get(k), r = rOf(s, k), own = mine(s, k), sh = inShop(k), b = btn("", "cl-it" + (own ? " is-mine" : i.earn ? " is-locked" : ""), () => put(s, k)), at = el("span", "cl-it__s"); b.dataset.k = k; b.dataset.s = s; b.dataset.r = r;
    at.fill = () => { const own_ = uid(), bare = {h:"none", x:"none"}; at.replaceChildren(i ? STK.thing(k) : STK.guy("happy", own_, s === "h" ? {h:k, x:"none"} : Object.assign(bare, {[s]:k}))); }; if (near) near.observe(at); else at.fill();
    b.append(at, el("i", "cl-it__p"), el("b", null, nameOf(s, k)), " ", own ? h("small", null, ico("check"), i ? "Yours" : "Free") : i.earn ? el("small", null, "Unlock it") : h("small", null, penny(), el("b", null, AR.num(PRICE[r])))); if (!own && i.earn) b.append(h("span", "cl-it__l", STK.lock())); if (sh && !sh.any && !own) b.prepend(el("span", "cl-it__new", "Today"), " ");
    b.setAttribute("aria-label", (sh && !own ? "Today " : "") + nameOf(s, k) + (own ? i ? " Yours" : " Free" : i.earn ? " Unlock it. " + HOW[k][0] : " " + AR.num(PRICE[r]) + " pennies. " + RARE[r])); return b;
  }
  function rails(){
    const at = {}; document.querySelectorAll(".cl-rail").forEach(n => { at[n.dataset.s] = n.scrollLeft; });
    $("cl-rails").replaceChildren(...SHELF.map(s => PARTS.find(p => p[0] === s)).map(([s, name]) => {
      const L = LIST.filter(i => i.s === s && !i.lose), yours = L.filter(i => S.own.has(i.k)), rest = L.filter(i => !S.own.has(i.k)), row = l => l.sort((a, b) => spotOf(a) - spotOf(b)), keys = [...row(yours.map(i => i.k)), ...row([...(S.all ? rest.map(i => i.k) : []), ...FREE[s]])];
      if (!keys.length) return h("div", null, h("div", "cl-rt", el("h3", null, name)), el("p", "sub", "Nothing here yet. The shop has something."));
      const rail = h("div", "cl-rail", ...keys.map(k => item(s, k))); rail.dataset.s = s; return h("section", null, h("div", "cl-rt", el("h3", null, name), el("span", null, yours.length + " of " + L.length + " yours")), rail);
    })); document.querySelectorAll(".cl-rail").forEach(n => { if (at[n.dataset.s]) n.scrollLeft = at[n.dataset.s]; }); marks();
  }
  const marks = () => { const l = shown(); document.querySelectorAll(".cl-it").forEach(b => b.setAttribute("aria-pressed", String(l[b.dataset.s] === b.dataset.k))); document.querySelectorAll(".cl-tag").forEach(b => { const i = get(b.dataset.k); b.setAttribute("aria-pressed", String(l[i.s] === i.k)); }); };
  const seg = () => { const b = [["Everything", true], ["Mine", false]].map(([t, v]) => { const n = btn(t, "", () => { if (S.all === v) return; S.all = v; $("cl-h2").textContent = v ? "Everything" : "Your things"; b.forEach((x, i) => x.setAttribute("aria-pressed", String((i === 0) === v))); rails(); AR.buzz(8); }); n.setAttribute("aria-pressed", String(v)); return n; }); b[0].textContent = "All"; $("cl-seg").replaceChildren(...b); };
  /* the picture for "Show off" is drawn ahead of time, a moment after the last change */
  let picT = 0; const fresh = now => { clearTimeout(picT); picT = 0; if (!S.share) return; if (now) return S.share.redraw(); picT = setTimeout(() => { picT = 0; S.share.redraw(); }, 800); };
  const tools = () => { const t = (i, w, fn) => { const b = btn("", "cl-tool", fn); b.append(h("i", null, ico(i)), el("span", null, w)); return b; }, face = () => { const l = shown(); return STK.guy("smug", uid(), l); };
    const sh = AR.shareBtn("", "cl-tool", {text:() => T.roll ? "Penny gave my guy " + T.roll + " of 10. What do you say?" : "New look. Rate my guy, one to ten.", url:location.origin + "/closet", pic:() => AR.poster({title:T.roll ? T.roll + " of 10" : "Rate my guy", sub:T.roll ? "Says Penny. And you?" : "Dress yours, it's free", sticker:face(), stickerH:560, tone:"blue"})}); sh.replaceChildren(h("i", null, ico("send")), el("span", null, "Show off")); sh.addEventListener("pointerdown", () => { if (picT) fresh(1); }); S.share = sh; $("cl-tools").replaceChildren(t("dice", "Shuffle", dice), sh); };

  /* ---------- the loser's chair ---------- */
  const line = f => (f.by && f.by.name ? AR.first(f.by.name) : "A friend") + " did this to you.";
  function stuck(){ const f = forced(), at = $("cl-forced"); if (!f) return at.replaceChildren(); const by = f.by || {}; at.replaceChildren(h("div", "cl-forced", AR.guy({id:by.id || by.name || "a", name:by.name, look:by.look}, "smug"), h("div", null, el("b", null, line(f)), el("small", null, "It comes off " + AR.when(f.until) + ". Win the next one.")), Object.assign(el("a", "btn btn--small", "Get even"), {href:"/knockout"}))); }
  const LOSE = LIST.filter(i => i.lose), low = i => i.name.charAt(0).toLowerCase() + i.name.slice(1), COP = {c:"penny", x:"none", h:"none"};
  const say2 = (n, t) => { let q = n.querySelector(".cl-say"); if (q) q.remove(); q = el("p", "cl-say", t); q.setAttribute("aria-hidden", "true"); n.append(q); };
  /* o: {who:{id, name, look}, group, until, penny, put:async k} */
  function chair(o){
    const name = AR.first(o.who.name), curt = [el("i", "cl-mir__c cl-mir__c--l"), el("i", "cl-mir__c cl-mir__c--r")], bulbs = el("span", "cl-mir__b"), seat = el("div", "cl-mir__m"), mir = h("div", "kart cl-mir", h("div", "cl-mir__f"), bulbs, seat, ...curt); let n = 6, flips = 0, shut = false; mir.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 7; i++) ["6%", "94%"].forEach(x => { const b = el("i"); b.style.cssText = "left:" + x + ";top:" + (7 + i * 13) + "%"; bulbs.append(b); });
    const draw = m => { seat.replaceChildren(CLOSET.chair(o.who.look || {}, o.who.id, m, LOSE[n].k)); }, big = el("strong"), sub = el("small"), dots = LOSE.map((i, j) => { const b = btn("", "cl-dot", () => go(j)); b.append(STK.thing(i.k)); b.setAttribute("aria-label", i.name); return b; });
    const put_ = () => { big.textContent = LOSE[n].name; sub.textContent = n + 1 + " of " + LOSE.length; dots.forEach((b, j) => b.setAttribute("aria-pressed", String(j === n))); };
    const go = j => { if (shut) return; n = (j + LOSE.length) % LOSE.length; flips++; const i = Math.min(flips, 7); draw(FEAR[i]); seat.classList.remove("is-in", "is-fear"); void seat.offsetWidth; seat.classList.add(i > 2 ? "is-fear" : "is-in"); say2(mir, BEGS[i]); put_(); AR.snd("flip"); AR.buzz(10); AR.speak(LOSE[n].name); };
    const l = btn("", "cl-arw", () => go(n - 1)), r = btn("", "cl-arw", () => go(n + 1)); l.append(ico("back")); r.append(ico("next")); l.setAttribute("aria-label", "The one before"); r.setAttribute("aria-label", "The next one");
    const yes = btn("Make " + name + " wear it", "btn btn--wide btn--loud btn--danger", async () => {
      if (shut) return; shut = true; yes.disabled = true; const i = LOSE[n]; mir.closest(".pop__in").scrollTo({top:0, behavior:calm() ? "auto" : "smooth"}); mir.classList.add("is-shut"); AR.snd("whistle"); let bad = null; await Promise.all([o.put(i.k).catch(e => { bad = e; }), nap(calm() ? 60 : 1150)]);
      if (bad){ mir.classList.remove("is-shut"); shut = false; yes.disabled = false; return AR.toast(sorry(bad), true); }
      const q = mir.querySelector(".cl-say"); if (q) q.remove(); draw("sad"); mir.classList.remove("is-shut"); AR.snd("boom"); if (!o.penny) AR.confetti(60, ["#cd5f4e", "#e09586", "#eee8da", "#f0c988"]); AR.buzz([30, 50, 60]); setTimeout(() => say2(mir, SAYS[i.k]), calm() ? 0 : 520);
      const face = STK.guy("sad", o.who.id, Object.assign({}, o.who.look, {h:i.k})), until = o.penny ? "until tomorrow" : "until " + AR.when(o.until), t = $("ar-sheet-t"); t.textContent = "The " + low(i) + ". Perfect."; AR.speak(name + " wears the " + low(i) + " " + until);
      const text = o.penny ? "I made Penny wear the " + low(i) + ". Win a round and you get to pick for a friend." : name + " has to wear the " + low(i) + " " + until + ". Rules are rules.", send = AR.shareBtn("Send it", "btn btn--wide btn--loud is-go", {text, url:location.origin + "/closet", poster:{title:name + " has to wear this", sub:o.penny ? "Winner dresses the loser" : until.charAt(0).toUpperCase() + until.slice(1), over:o.group ? o.group.name : "The loser's closet", sticker:face, stickerH:545, tone:"red"}});
      $("ar-sheet-b").replaceChildren(el("p", "cl-note cl-note--b", o.penny ? "Penny wears it until tomorrow. In a real group it is your friend, and the whole chat sees it." : name + " wears it " + until + ". Everybody in " + (o.group ? o.group.name : "the chat") + " sees it."), h("div", "cl-two", send, o.penny ? Object.assign(el("a", "btn btn--wide", "Do this to a friend"), {href:"/knockout"}) : btn("Done", "btn btn--wide", () => AR.shut()))); o.done && o.done(i.k);
    });
    draw("hope"); put_(); AR.sheet(o.penny ? "Dress up Penny" : name + " lost. You pick.", mir, h("div", "cl-flip", l, h("div", null, big, sub), r), h("div", "cl-dots", ...dots), yes, el("p", "cl-note", o.penny ? "She missed all three picks. Rules are rules." : "One pick, no take backs. It comes off by itself when the next board closes.")); say2(mir, BEGS[0]);
  }
  function red(){
    $("cl-red").replaceChildren(...S.can.map(c => {
      const dress = m => chair({who:{id:m.id, name:m.name, look:m.look}, group:c.group, until:c.until, put:k => AR.arcade("dress", {group:c.group.id, who:m.id, k, league:c.league}), done:() => { S.can = S.can.map(x => x.group.id === c.group.id && x.league === c.league ? Object.assign({}, x, {men:x.men.filter(y => y.id !== m.id)}) : x).filter(x => x.men.length); red(); sample(); }}), one = c.men.length === 1 ? c.men[0] : null, name = one && AR.first(one.name);
      if (one){ const b = btn("", "cl-red", () => dress(one)); b.append(h("span", "cl-red__t", el("strong", null, "You won. " + name + " lost."), el("p", null, "You pick what " + name + " wears in " + c.group.name + "."), el("span", "btn is-go", "Dress " + name)), h("span", "cl-red__g", STK.guy("panic", one.id, one.look || undefined), h("span", "cl-red__x", STK.thing("bag")))); return b; }
      return h("div", "cl-red cl-red--n", el("strong", null, "You won. They lost."), el("p", null, "You pick what they wear in " + c.group.name + ". One thing each."), h("div", "cl-lot", ...c.men.map(m => { const b = btn("", "cl-lot__b", () => dress(m)); b.append(STK.guy("panic", m.id, m.look || undefined), el("b", null, AR.first(m.name))); b.setAttribute("aria-label", "Dress " + AR.first(m.name)); return b; })));
    }));
  }
  /* no login, or nobody to dress: Penny sits there, once a day */
  function sample(){
    const at = $("cl-penny"), p = box().penny, on = p && p.day === S.day && get(p.k) ? p.k : ""; if (S.can.length) return at.replaceChildren(); const face = STK.guy(on ? "sad" : "panic", "penny", Object.assign({}, COP, on ? {h:on} : {h:"party"}));
    if (on) return at.replaceChildren(h("div", "cl-red cl-red--p", h("div", null, el("strong", null, "Penny hates it."), el("p", null, "She wears the " + low(get(on)) + " until tomorrow. Win a knockout round and you do this to a friend."), Object.assign(el("a", "btn is-go", "Get a group"), {href:"/knockout?start=1", style:"pointer-events:auto"})), h("span", "cl-red__g", face)));
    const b = btn("", "cl-red cl-red--p", () => chair({penny:true, who:{id:"penny", name:"Penny", look:COP}, put:async k => { keep({penny:{k, day:S.day}}); }, done:() => sample()})); b.append(h("span", "cl-red__t", el("strong", null, "Winner dresses the loser"), el("p", null, "Win a round in your group and you pick what the loser wears. Practice on Penny."), el("span", "btn", "Dress Penny")), h("span", "cl-red__g", face, h("span", "cl-red__x", STK.thing("dunce")))); at.replaceChildren(b);
  }

  /* ---------- loading: the page stands there at once with what this phone knows, then the counted things come in ---------- */
  const all = () => { stuck(); mood = forced() ? "sad" : "live"; guy(); windows(); rails(); red(); sample(); tag(); };
  const clock = () => { const n = el("b"); AR.count(n, S.ends, () => { S.day = AR.day(); S.ends = AR.nextDay(); T.on = {}; T.last = null; load(); }); $("cl-clock").replaceChildren(ico("clock"), el("span", null, "New ones in"), n); $("cl-clock").setAttribute("aria-label", "New ones at " + AR.time(S.ends)); };
  async function load(){
    S.day = AR.day(); S.ends = AR.nextDay(); S.user = await EX.me().catch(() => null); let m = null;
    if (window.EXILE.closet && S.user && AR.arcadeUp()){ try { server(await AR.arcade("closet", {})); } catch (e) { S.down = true; phone(null); S.pennies = null; S.own = new Set(box().had || []); S.forced = box().forced || null; $("cl-red").replaceChildren(h("div", "pan cl-off", el("p", null, "The closet can't be reached. Trying things on still works."), btn("Try again", "btn btn--small", load))); clock(); stuck(); guy(); windows(); rails(); tag(); return; } }
    else { m = await AR.arcade("me").catch(() => null); phone(m || {xp:0, badges:[]}); keep({forced:null}); } if (S.user) AR.face();
    star(); clock(); all();
  }
  AR.fill("cl-coin", penny()); $("cl-pen").addEventListener("click", () => { AR.how("Pennies", [[STK.cent(), "Everybody starts with 100."], [STK.level(3), "Each xp you earn in any game is also one penny here. Your xp stays."], [STK.gift(), "Six things in the shop, new ones every day at " + AR.time(S.ends) + "."], [STK.coin(), "Coins are something else. They are only for Slips, 1,000 for everybody every Monday."], [STK.lock(), "You can't buy pennies, and they are worth nothing. Except hats."]]); });
  document.addEventListener("exile:pocket", () => { if (S.mode === "phone" && !S.down) AR.arcade("me").then(m => { S.pennies = Math.max(0, 100 + xpOf(m) - box().spent); $("cl-n").textContent = AR.num(S.pennies); }, () => {}); });
  phone(null); S.forced = box().forced || null; seg(); tools(); clock(); stuck(); guy(); windows(); rails(); tag(); load();
  /* /closet#viking: somebody was sent here for one thing */
  const want = decodeURIComponent(location.hash.slice(1)); if (CLOSET.has(want) && get(want) && !get(want).lose) setTimeout(() => put(get(want).s, want), 700);
})();
