/* My own page: a trophy room. The little guy on a stage (change the hat with the arrows, the mood with a tap), the level, the flame with the last two weeks,
   the wall of badges, the records, the groups, who you follow, and the settings.
   Works for everybody: AR.arcade("me") answers from this device for people without a login. What only this device knows (hat, mood, name, who you follow)
   goes through AR.store. New badges get their moment here, one after the other, and are then marked as seen. */
(function(){
  "use strict";
  const {$, el} = EX, h = AR.h, btn = AR.btn, ico = AR.ico, LG = ["nfl", "nba"], S = {me:null, user:null, err:"", groups:null, ko:null, all:false, news:[]};
  const calm = on => AR.CALM.set(on);
  const link = (href, cls, ...kids) => { const a = h("a", cls, ...kids); a.href = href; return a; }, label = (n, t) => { n.setAttribute("aria-label", t); return n; }, game = k => AR.GAMES.find(g => g.k === k) || {k, name:k, path:"/games"};
  const svg = (inner, w, ht) => { const d = el("div"); d.innerHTML = `<svg viewBox="0 0 ${w} ${ht}" aria-hidden="true" focusable="false">${inner}</svg>`; return d.firstChild; };
  const buzz = AR.buzz; AR.buzz = ms => { if (!navigator.userActivation || navigator.userActivation.hasBeenActive) buzz(ms); };      /* a page that was not touched yet may not shake the phone, and Chrome complains about it */
  const HERE = matchMedia("(hover:hover) and (pointer:fine) and (min-width:900px)").matches ? "computer" : "phone";      /* what the words call the thing in your hand */
  const plus = (day, n) => new Date(Date.parse(day + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);

  /* ---------- who is this? An id decides the color of the little guy: the login's, or one made up once for this device ---------- */
  const madeUp = () => { let id = AR.store.get("guy"); if (typeof id !== "string" || !id){ id = "p-" + Math.random().toString(36).slice(2, 10); AR.store.set("guy", id); } return id; };
  const uid = () => S.user ? S.user.id : madeUp(), look = () => { const l = AR.store.get("guy_look") || {}; return {mood:STK.moods.includes(l.mood) ? l.mood : "happy", hat:STK.hats.includes(l.hat) ? l.hat : ""}; }, wear = o => { AR.store.set("guy_look", Object.assign(look(), o)); };
  const guy = (o) => { const l = Object.assign(look(), o || {}); return STK.guy(l.mood, uid(), l.hat || undefined); };
  const myName = () => (S.me && S.me.me && S.me.me.name) || (S.ko && S.ko.me && S.ko.me.name) || AR.store.get("ko_name") || "";
  const HAT = {band:"Headband", cap:"Cap", back:"Backwards", beanie:"Beanie", phones:"Headphones", hawk:"Mohawk", spin:"Propeller", west:"Cowboy", party:"Party", leaf:"Sprout", crown:"Crown", none:"No hat"}, MOOD = {happy:"Happy", smug:"Smug", hope:"Hopeful", sleep:"Asleep", sad:"Sad", panic:"Panic", dead:"Exiled"};

  /* ---------- the stage ---------- */
  const PED = '<defs><linearGradient id="mp-a" x1="0" x2="1"><stop offset="0" stop-color="#16229B"/><stop offset=".3" stop-color="#5D78FF"/><stop offset=".62" stop-color="#2B44E0"/><stop offset="1" stop-color="#0E1A66"/></linearGradient><radialGradient id="mp-b" cx=".5" cy=".3" r=".7"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#A9BAFF"/></radialGradient></defs><ellipse cx="125" cy="98" rx="123" ry="17" fill="#030720" opacity=".55"/><path d="M14 26V80C14 95 64 106 125 106S236 95 236 80V26Z" fill="url(#mp-a)"/><path d="M14 60C14 75 64 86 125 86S236 75 236 60V53C236 68 186 79 125 79S14 68 14 53Z" fill="#fff" opacity=".28"/><ellipse cx="125" cy="26" rx="111" ry="21" fill="url(#mp-b)"/><ellipse cx="125" cy="25" rx="88" ry="14" fill="#6C86FF" opacity=".45"/>';
  let hop = "", seat = null;
  /* this week's division stands next to the level (climb.js has it). Who has not played this week and never sat at a table has none */
  function climb(){
    const c = AR.store.get("climb"), go = () => window.CLB && CLB.sync().then(G => { if (!G) return; const D = CLB.DIV[G.S.d], k = G.S.p ? CLB.nth(CLB.board(G.S, AR.now(), G.S.p).place) : ""; seat = label(link("/ranks", "ped__l ped__d", CLB.badge(G.S.d), ...(k ? [el("b", null, k)] : [])), D.n + (k ? ", " + k + " of 20" : "") + ". See your division"); stage(); }).catch(() => {}); if (seat || !(c && c.v === 1 || S.me.xp > 0)) return;
    if (window.CLB) go(); else { const s = el("script"); s.src = "/climb.js"; s.onload = go; document.head.append(s); }
  }
  function stage(){
    const m = S.me || {}, lv = m.level || AR.level(0), xp = m.xp || 0, coins = m.coins === undefined ? 1000 : m.coins, big = btn("", "sg" + (hop ? " is-" + hop : ""), () => { const l = STK.moods, i = l.indexOf(look().mood); wear({mood:l[(i + 1) % l.length]}); hop = "hop"; AR.buzz(12); stage(); $("m-face").focus({preventScroll:true}); }); big.id = "m-face"; big.append(guy()); label(big, "Your little guy, " + (MOOD[look().mood] || "happy").toLowerCase() + ". Tap for another mood");
    const turn = d => () => { const l = [""].concat(STK.hats), i = l.indexOf(look().hat); wear({hat:l[(i + d + l.length) % l.length]}); hop = d > 0 ? "r" : "l"; AR.buzz(8); stage(); $(d > 0 ? "m-next" : "m-prev").focus({preventScroll:true}); };
    const l = btn("", "arw arw--l", turn(-1)), r = btn("", "arw arw--r", turn(1)); l.id = "m-prev"; r.id = "m-next"; l.append(ico("back")); r.append(ico("next")); label(l, "Last hat"); label(r, "Next hat"); const sh = btn("", "ped__l", ladder); sh.append(STK.level(lv.n)); label(sh, "Level " + lv.n + ", " + lv.name + ". See all levels");
    $("m-guy").replaceChildren(big, h("span", "ped", svg(PED, 250, 116)), l, r, ...(S.me ? [sh] : []), ...(S.me && seat ? [seat] : [])); $("m-guy").classList.toggle("has-div", !!(S.me && seat)); hop = "";
    const dress = btn("", "tag2", wardrobe); dress.append(ico("pen"), "Dress up"); $("m-top").replaceChildren(dress, ...(S.me ? [label(link("/slips", "tag2", STK.coin(), el("b", null, AR.num(coins))), AR.num(coins) + " coins")] : []));
    const n = myName(), pen = btn("", "pen", rename), H = AR.big("", n || "Player one"), t = el("h1", H.className, H.textContent); t.id = "m-name"; t.style.cssText = H.style.cssText; pen.append(ico("pen")); label(pen, n ? "Change your name" : "Add your name"); document.querySelector(".stage__name").replaceChildren(t, pen);
    const bar = h("span", "meter", el("i")), b = btn("", "lvb", ladder), left = lv.next ? AR.num(lv.next - xp) + " xp to " + AR.LEVELS[lv.n][0] : "The top. Nothing above this."; b.append(h("span", "lvb__h", el("strong", null, lv.name), h("span", null, el("b", null, AR.num(xp)), el("small", null, " xp"))), bar, h("span", "lvb__f", el("span", null, left), h("span", null, "All levels", ico("next")))); const was = $("m-lv").dataset.v || "0%", v = lv.next ? Math.max(3, Math.round((xp - lv.at) / (lv.next - lv.at) * 100)) + "%" : "100%"; bar.style.setProperty("--v", was); $("m-lv").replaceChildren(...(S.me ? [b] : [])); $("m-lv").dataset.v = v; requestAnimationFrame(() => requestAnimationFrame(() => bar.style.setProperty("--v", v)));
    const top = document.querySelector("[data-guy]"); if (top && S.user){ const g = h("span", "guy", guy()); top.replaceChildren(g); }
  }
  function wardrobe(){
    const kart = h("div", "kart dress", guy()), again = () => { kart.replaceChildren(guy()); stage(); }, grid = (k, list, names) => { const n = h("div", "pick"); list.forEach(x => { const b = btn("", "", () => { wear({[k]:x}); AR.buzz(10); n.querySelectorAll("button").forEach(q => q.setAttribute("aria-pressed", String(q === b))); again(); }); b.append(STK.guy(k === "mood" ? x : "happy", uid(), k === "hat" ? x : look().hat || undefined), names[x] || x); b.setAttribute("aria-pressed", String(look()[k] === x)); n.append(b); }); return n; };
    AR.sheet("Dress up", kart, el("h3", null, "Hat"), grid("hat", STK.hats, HAT), el("h3", null, "Mood"), grid("mood", STK.moods, MOOD), Object.assign(btn("Looking good", "btn btn--wide is-go", () => AR.shut()), {style:"margin-top:20px"}));
  }
  function rename(){
    const acc = S.me && S.me.me && S.me.me.name; if (acc){ AR.sheet("Your name", el("p", "sub", "Friends know you as " + acc + ". You can change it on your account page."), link("/account", "btn btn--wide is-go", "Open my account")); return; }
    const f = AR.field("Your name, as friends will see it", {type:"text", maxlength:"24", autocomplete:"given-name", placeholder:"First name works", id:"m-nm"}), st = AR.status(), go = btn("Save it", "btn btn--wide btn--loud is-go"), form = el("form"); go.type = "submit"; f.i.value = myName();
    form.append(f.f, go, st); form.addEventListener("submit", async e => { e.preventDefault(); const v = f.i.value.replace(/\s+/g, " ").trim(); if (v.length < 2){ st.say("Two letters or more.", true); f.i.focus(); return; } AR.store.set("ko_name", v); if (S.user && AR.arcadeUp()){ try { go.disabled = true; const r = await AR.arcade("name", {name:v}); if (S.me.me) S.me.me.name = (r && r.name) || v; } catch (x) { st.say(x.message, true); go.disabled = false; return; } } AR.shut(); stage(); settings(); AR.toast("Nice to meet you, " + AR.first(v) + "."); });
    AR.sheet("What do they call you?", form); f.i.focus();
  }
  function ladder(){
    const xp = (S.me && S.me.xp) || 0, me = AR.level(xp).n, list = h("ol", "lad", ...AR.LEVELS.map(([n, at], i) => h("li", i + 1 === me ? "is-me" : i + 1 > me ? "is-far" : "", STK.level(i + 1), h("span", null, el("strong", null, n), el("small", null, i + 1 === me ? "You are here" : i + 1 < me ? "Done" : AR.num(at - xp) + " xp to go")), h("b", null, AR.num(at))))); if (list.children[me - 1]) list.children[me - 1].setAttribute("aria-current", "true");
    AR.sheet("Ten levels", el("p", "sub", "Daily games, picks and slips give xp. The number is what a level needs."), Object.assign(list, {style:"margin-top:14px"}), Object.assign(link("/games", "btn btn--wide is-go", "Go get some xp"), {style:"margin-top:18px"}));
    if (me > 5 && list.children[me - 1]) list.children[me - 1].scrollIntoView({block:"center"});
  }

  /* ---------- keep it, the flame, the card to share ---------- */
  const signIn = () => AR.login({fresh:true, title:"Keep it safe", text:AR.arcadeUp() ? "One text code. Your level, coins and badges then follow you to every phone." : "One text code. Your groups then follow you to every phone.", done:() => location.reload()});
  function keep(){ if (S.user){ $("m-keep").hidden = true; return; } AR.fill("m-keep", h("div", "pan keep", STK.lock(), h("div", null, el("h3", null, "Keep this on every phone"), el("p", null, AR.arcadeUp() ? "Right now all of this lives on this " + HERE + " only." : "Your level lives on this " + HERE + " for now. With an account your groups follow you everywhere.")), btn("Sign up with a text", "btn btn--wide", signIn))); }
  function flame(){
    const m = S.me || {}, f = m.flame || {days:0, best:0}, day = m.day || AR.day(), p = m.pocket ? (AR.store.get("pocket") || {}).days || {} : null, run = k => k >= (f.today ? 0 : 1) && k < f.days + (f.today ? 0 : 1), F = new Intl.DateTimeFormat("en-US", {weekday:"short", timeZone:"UTC"}), at = $("m-flame");
    let cells; if (p || f.days >= 14) cells = Array.from({length:14}, (_, i) => { const k = 13 - i, d = plus(day, -k); return {on:run(k) || !!(p && p[d] && Object.keys(p[d]).length), t:k ? F.format(new Date(d + "T12:00:00Z")).slice(0, 2) : "Today", now:!k}; }); else cells = Array.from({length:14}, (_, i) => ({on:i < f.days, t:String(i + 1), now:i + 1 === f.days}));      /* the server only tells how long the run is: then the chain counts up from its first day */
    const list = h("ol", "chn", ...cells.map((c, i) => h("li", [c.on ? "is-lit" : "", c.on && i && cells[i - 1].on ? "is-on" : "", i === 6 && c.on && cells[7].on ? "is-turn" : "", c.now ? "is-now" : ""].join(" ").trim(), STK.flame(c.on ? Math.max(1, Math.min(6, f.days)) : 0), el("span", null, c.t)))); list.setAttribute("aria-hidden", "true");
    at.className = "pan flm" + (f.days ? " is-hot" : ""); const goal = f.days < 5 ? [5, "Heating up"] : f.days < 30 ? [30, "Eternal flame"] : null;
    AR.fill(at, h("div", "flm__h", STK.flame(f.days), h("div", null, el("strong", null, f.days ? AR.plural(f.days, "day") : "No flame"), el("p", null, !f.days ? "Play one game a day and it burns." : f.today ? (goal ? AR.plural(goal[0] - f.days, "more day") + " to the " + goal[1] + " badge." : "Nobody can blow this out.") : "Do not let it die. One game saves it.")), h("span", "flm__b", el("b", null, String(f.best || 0)), "Best")), p ? el("p", "sr", cells.filter(c => c.on).length + " of the last 14 days played") : null, list, f.today ? null : link("/games", "btn btn--wide" + (f.days ? " is-go" : ""), f.days ? "Save the flame" : "Light it"));
  }
  /* The three best things to brag about, best first: a won knockout, a run, a big slip, then the best scores of the daily games */
  const TOP = {mystery:100, wrongguy:100, grid:900, higher:200, path:100, huddle:100, five:100};
  function brags(){
    const r = (S.me && S.me.records) || {}, k = r.knockout || {}, out = []; if (k.won) out.push(["knockout", AR.num(k.won), k.won === 1 ? "knockout won" : "knockouts won"]); if ((r.streak || {}).best > 2) out.push(["streak", AR.num(r.streak.best), "in a row"]); if ((r.slips || {}).best_win) out.push(["slips", AR.num(r.slips.best_win), "coins on one slip"]);
    Object.entries(r.games || {}).map(([g, l]) => ({g, b:Math.max(0, ...Object.values(l).map(x => Number(x.best) || 0))})).filter(x => x.b > 0).sort((a, b) => b.b / (TOP[b.g] || 100) - a.b / (TOP[a.g] || 100)).forEach(x => out.push([x.g, AR.num(x.b), game(x.g).name + " best"])); if ((r.streak || {}).best > 0 && r.streak.best < 3) out.push(["streak", String(r.streak.best), "in a row"]);
    out.push(...saved()); out.push(["badge", ((S.me && S.me.badges) || []).length + " of " + AR.BADGES.length, "badges"], ["coins", AR.num((S.me && S.me.coins) || 0), "coins"], ["xp", AR.num((S.me && S.me.xp) || 0), "xp"]); return out.slice(0, 3);
  }
  async function picture(){
    const W = 1080, H = 1350, c = el("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"), m = S.me || {}, lv = m.level || AR.level(0), days = (m.flame && m.flame.days) || 0, name = (AR.first(myName()) || "Player one").toUpperCase(); await Promise.all(["italic 900 100px Saira", "800 100px 'Saira Condensed'", "600 40px Sora"].map(f => document.fonts.load(f)));
    const box = (X, Y, w, ht, r) => { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, ht, r); else x.rect(X, Y, w, ht); }, fit = (t, face, max, width) => { let s = max; for (; s > 16; s -= max > 60 ? 3 : 1){ x.font = face.replace("$", s + "px"); if (x.measureText(t).width <= width) break; } return s; }, shade = a => { x.shadowColor = a ? "rgba(3,6,34," + a + ")" : "transparent"; x.shadowBlur = a ? 34 : 0; x.shadowOffsetY = a ? 16 : 0; };
    let g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#FFFFFF"); g.addColorStop(.5, "#C9D5FF"); g.addColorStop(1, "#8EA4FF"); x.fillStyle = g; x.fillRect(0, 0, W, H); box(34, 34, W - 68, H - 68, 56); x.save(); x.clip(); g = x.createRadialGradient(W / 2, 380, 40, W / 2, 420, 980); g.addColorStop(0, "#7E96FF"); g.addColorStop(.34, "#3650EC"); g.addColorStop(.72, "#1626A0"); g.addColorStop(1, "#080F3E"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.globalAlpha = .1; x.fillStyle = "#fff"; for (let i = 0; i < 24; i += 2){ x.beginPath(); x.moveTo(W / 2, 470); x.arc(W / 2, 470, 1500, i * Math.PI / 12, (i + 1) * Math.PI / 12); x.fill(); } x.globalAlpha = 1; const [me, shield, fire] = await Promise.all([STK.image(guy(), 600), STK.image(STK.level(lv.n), 220), STK.image(STK.flame(days), 200)]);
    g = x.createRadialGradient(W / 2, 742, 10, W / 2, 742, 330); g.addColorStop(0, "rgba(3,7,32,.6)"); g.addColorStop(1, "rgba(3,7,32,0)"); x.save(); x.translate(0, 742 * .82); x.scale(1, .18); x.fillStyle = g; x.beginPath(); x.arc(W / 2, 742, 330, 0, 7); x.fill(); x.restore(); shade(.5); x.drawImage(me, W / 2 - 300, 118, 600, 600 * me.height / me.width); x.drawImage(shield, 66, 70, 218, 218 * shield.height / shield.width); x.drawImage(fire, W - 262, 66, 196, 196 * fire.height / fire.width); shade(0);
    x.textAlign = "center"; x.fillStyle = "#fff"; x.font = "800 84px 'Saira Condensed'"; x.fillText(String(days), W - 164, 332); x.font = "600 30px Sora"; x.fillStyle = "#DCE4FF"; x.fillText(days === 1 ? "day" : "days", W - 164, 372); const s = fit(name, "italic 900 $ Saira", 210, 900); shade(.6); x.fillStyle = "#fff"; x.fillText(name, W / 2, 780 + s * .36); shade(0); x.fillStyle = "#DCE4FF"; x.font = "600 42px Sora"; x.fillText("Level " + lv.n + ", " + lv.name, W / 2, 914);
    const list = brags(), art = await Promise.all(list.map(([k]) => STK.image(k === "badge" ? STK.badge(((S.me && S.me.badges) || [])[0] ? S.me.badges[0].k : "first", true) : k === "coins" ? STK.coins((S.me && S.me.coins) || 0) : k === "xp" ? STK.level(lv.n) : AR.sticker(k), 190))); list.forEach(([, v, t], i) => { const X = 74 + i * 316, Y = 962, w = 300; box(X, Y, w, 246, 34); x.fillStyle = "rgba(5,10,48,.62)"; x.fill(); x.lineWidth = 3; x.strokeStyle = "rgba(200,212,255,.4)"; x.stroke(); shade(.4); x.drawImage(art[i], X + w / 2 - 74, Y - 52, 148, 148 * art[i].height / art[i].width); shade(0); x.fillStyle = "#fff"; fit(v, "800 $ 'Saira Condensed'", 92, 250); x.fillText(v, X + w / 2, Y + 176); x.fillStyle = "#C6D1FF"; fit(t, "600 $ Sora", 28, 268); x.fillText(t, X + w / 2, Y + 220); });
    x.textAlign = "left"; x.fillStyle = "#C9D5FF"; x.font = "600 34px Sora"; x.fillText("joinexile.com", 80, 1272); x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "italic 900 60px Saira"; x.fillText("EXILE.", W - 76, 1280); x.restore(); return c;
  }
  async function card(){
    const wait = h("div", "kart crd", el("span", "sr", "Drawing your card")), go = AR.btnIco("send", "Send it", "btn btn--wide btn--loud is-go"), say = () => { const m = S.me || {}, lv = m.level || AR.level(0); return "Level " + lv.n + ", " + lv.name + ". " + (m.flame && m.flame.days ? AR.plural(m.flame.days, "day") + " in a row. " : "") + "Beat that."; }; let file = null; go.disabled = true;
    AR.sheet("Your card", wait, el("p", "sub", "Made for the group chat. Free to brag."), Object.assign(go, {style:"margin-top:18px"}));
    try { const c = await picture(); label(c, "Your player card"); c.setAttribute("role", "img"); wait.replaceChildren(c); file = await new Promise(ok => c.toBlob(b => ok(b ? new File([b], "my-exile-card.png", {type:"image/png"}) : null), "image/png")); } catch (_) { wait.replaceChildren(STK.empty("oops")); }
    go.disabled = false; go.addEventListener("click", async () => { const url = location.origin + (window.EXILE.home || "/"); try { if (file && navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], text:say() + "\n" + url}); return; } } catch (e) { if (e && e.name === "AbortError") return; } if (file){ const a = el("a"); a.href = URL.createObjectURL(file); a.download = "my-exile-card.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); AR.toast("Saved. Now drop it in the chat."); } else EX.share({text:say(), url}); });
  }
  function shareRow(){ const b = btn("", "shr", card); b.append(h("span", "shr__c", guy(), el("i")), h("span", null, el("b", null, "Share your card"), el("small", null, "Level, flame and your three best.")), ico("send")); AR.fill("m-share", b); }

  /* ---------- the trophy wall ---------- */
  const WHERE = {first:"/streak", flame5:"/games", flame30:"/games", shift:"/games", mind:"/mystery", lie:"/wrongguy", grid:"/grid", mile:"/higher", unbeaten:"/perfect", run5:"/streak", run10:"/streak", hit:"/slips", six:"/slips", goblin:"/slips", broke:"/slips", cheese:"/slips"};
  const brief = at => new Date(at).toLocaleDateString("en-US", {month:"short", day:"numeric"}), has = () => new Map(((S.me && S.me.badges) || []).map(b => [b.k, b]));
  function medal(b){
    const got = has().get(b.k), art = h("div", "kart medal" + (got ? "" : " is-dark"), STK.badge(b.k, !!got)); if (got) AR.confetti(40);
    AR.sheet(b.name, art, h("p", "tag2" + (got ? " tag2--gold" : ""), ico(got ? "check" : "lock"), got ? "Won " + AR.date(got.at) : "Not yours yet"), el("p", "sub", b.text), h("div", "actions", got ? AR.shareBtn("Show it off", "btn btn--wide is-go", {text:"I got " + b.name + " on Exile. " + b.text, url:location.origin + "/", poster:{title:b.name, over:"New badge", sub:b.text, sticker:STK.badge(b.k, true), tone:"gold"}}) : link(WHERE[b.k] || "/knockout", "btn btn--wide is-go", "Go get it")));
    $("ar-sheet-b").lastChild.style.marginTop = "18px";
  }
  function badges(){
    const mine = has(), won = AR.BADGES.filter(b => mine.has(b.k)).sort((a, b) => String(mine.get(b.k).at).localeCompare(String(mine.get(a.k).at))), rest = AR.BADGES.filter(b => !mine.has(b.k)), list = won.concat(rest), small = !matchMedia("(min-width:640px)").matches, first = small && !S.all ? Math.max(9, Math.ceil(won.length / 3) * 3 + (won.length < 24 ? 3 : 0)) : 99;
    AR.fill("m-wall", ...list.slice(0, first).map((b, i) => { const on = mine.has(b.k), n = btn("", "bg" + (on ? " is-won" : "") + (S.news.includes(b.k) ? " is-new" : ""), () => medal(b)); n.style.setProperty("--i", i % 7); n.append(h("span", "bg__s", STK.badge(b.k, on), on ? el("i") : null), el("b", null, b.name), el("small", null, on ? "Won " + brief(mine.get(b.k).at) : b.text)); return n; }));
    AR.fill("m-bn", h("span", null, el("b", null, String(won.length)), " of " + AR.BADGES.length)); AR.fill("m-more", first < list.length ? btn("Show all " + list.length, "btn btn--ghost btn--wide", () => { S.all = true; badges(); const n = $("m-wall").children[first]; if (n) n.focus({preventScroll:true}); }) : null);
  }
  /* What was won while nobody was looking: one moment each, then it is seen */
  async function news(){
    const list = (S.me && S.me["new"]) || []; if (!list.length || S.busy) return; S.busy = true; S.news = list.map(b => b.k); badges();
    for (const b of list.slice(0, 6)) await AR.boom({title:b.name, text:b.text, art:[STK.badge(b.k, true)], confetti:140, ms:2600}); try { await AR.arcade("me", {seen:true}); } catch (_) {} S.me["new"] = []; S.busy = false; S.news = [];
  }

  /* ---------- records ---------- */
  /* What the games without an account leave on this device: the best of each, as [game, number, words]. The shapes belong to those pages, so read with care: what is not there is no trophy */
  const saved = () => {
    const get = k => AR.store.get(k) || {}, arr = v => Array.isArray(v) ? v.filter(Boolean) : [], top = l => Math.max(0, ...l.map(v => Number(v) || 0)), vals = o => o && typeof o === "object" ? Object.values(o).filter(Boolean) : [], out = [], add = (k, one, more, read) => { try { const v = read(); if (v > 0) out.push([k, AR.num(v), v === 1 ? one : more]); } catch (_) {} };
    add("duel", "1 on 1 won", "1 on 1s won", () => arr(get("duels")).filter(r => r.res && r.res.win && r.res.win === r.role).length); add("iq", "Best Ball IQ", "Best Ball IQ", () => top(arr(get("iq").hist).map(x => x.iq))); add("kick", "Yard, longest kick", "Yards, longest kick", () => top([get("kick").best])); add("threes", "Point from deep", "Points from deep", () => top([get("threes").best]));
    add("call", "Point in a night", "Points in a night", () => top(vals(get("call_days")))); add("bingo", "Bingo in a game", "Bingos in a game", () => top(arr(get("bingo_all")).map(x => x.best))); add("tiers", "Tier list done", "Tier lists done", () => vals(get("tiers").lists).filter(l => Array.isArray(l.q) && !l.q.length && arr(l.t).some(r => arr(r).length)).length);
    add("rookie", "Rookie card made", "Rookie cards kept", () => (get("rookie").mine ? 1 : 0) + arr(get("rookie").cards).length); add("draft", "Draft done", "Drafts done", () => arr(get("drafts")).filter(d => arr(d.picks).length && arr(d.picks).length >= arr(d.names).length * arr(d.slots).length).length);
    return out;
  };
  /* Beat the books keeps its own tally on this device (pickem.js) */
  const books = () => { const t = Object.values((AR.store.get("pickem") || {}).t || {}), sum = k => t.reduce((a, x) => a + (Number(x[k]) || 0), 0), best = t.map(x => x.best).filter(Array.isArray).sort((a, b) => b[0] - a[0])[0]; return {won:sum("w"), lost:sum("l"), run:Math.max(0, ...t.map(x => Number(x.run) || 0)), best, any:t.length > 0}; };
  function records(){
    const r = (S.me && S.me.records) || {}, G = r.games || {}, sl = r.slips || {}, st = r.streak || {}, ko = r.knockout || {}, bk = books(), daily = AR.GAMES.filter(g => g.kind === "daily" && g.k !== "cards"), played = daily.filter(g => G[g.k] && Object.keys(G[g.k]).length), kids = [], num = v => AR.num(Number(v) || 0), tot = v => Number(v) >= 1e4 ? Math.round(v / 1000) + "k" : Number(v) >= 1e3 ? (Math.floor(v / 100) / 10) + "k" : num(v), long = (t, most) => t.length > most ? "is-long" : "";
    if (played.length) kids.push(h("div", "recs", ...played.map((g, i) => { const n = played.length, top = n < 5 ? n : n === 7 ? 4 : 3, inRow = i < top ? top : n - top || 1, c = link(g.path, "rc tile--" + g.k + (n % 2 && i === n - 1 ? " is-odd" : ""), h("span", "rc__s", AR.sticker(g.k)), el("b", null, g.name), el("em", null, "Your best"), h("span", "rc__g", ...LG.map(l => { const x = G[g.k][l]; return x ? h("span", "rc__l", STK.ball(l), el("b", long(num(x.best), 4), num(x.best)), h("small", null, AR.plural(x.days || 1, "day"), el("br"), tot(x.total) + " pts")) : h("span", "rc__l is-none", STK.ball(l), "Not played"); }))); c.style.setProperty("--s", Math.min(6, 12 / inRow)); return c; })));
    const fact = (v, t, cls) => h("li", cls, el("b", long(num(v), 5), num(v)), t), bc = (k, n, facts) => { const f = h("ul", "facts", ...facts); f.style.setProperty("--n", n); return h("div", "bc tile--" + k, link(game(k).path, "bc__h", AR.sticker(k), el("b", null, game(k).name), ico("next")), f); }, big = [];
    if (sl.won || sl.lost || sl.best_win || sl.best_bank) big.push(bc("slips", 4, [fact(sl.won, "Won"), fact(sl.lost, "Lost"), fact(sl.best_win, "Top win", "is-gold"), fact(sl.best_bank, "Best bank", "is-gold")])); if (st.best || st.run) big.push(bc("streak", 2, [fact(st.run, "Right now"), fact(st.best, "Best ever", "is-gold")])); if (bk.any) big.push(bc("pickem", 4, [fact(bk.won, "Won"), fact(bk.lost, "Lost"), fact(bk.run, "In a row"), h("li", "is-gold", el("b", "is-long", bk.best ? bk.best[0] + "/" + bk.best[1] : "0"), "Best")])); if (ko.rounds) big.push(bc("knockout", 5, [fact(ko.rounds, "Rounds"), fact(ko.survived, "Survived"), fact(ko.exiled, "Exiled"), fact(ko.perfect, "3 for 3"), fact(ko.won, "Won", ko.won ? "is-gold" : "")]));
    if (big.length){      /* on a laptop the streak is short, whatever stands next to it is long, and nobody is left alone in half a row */
      const n = big.length, i = big.findIndex(b => b.classList.contains("tile--streak")), mate = i < 0 ? -1 : i ? i - 1 : 1, rest = n - (i < 0 ? 0 : 2); big.forEach((b, j) => b.style.setProperty("--w", n === 1 ? 6 : j === i ? 2 : j === mate ? 4 : rest === 1 || (rest === 3 && j === n - 1) ? 6 : 3)); kids.push(h("div", "big3", ...big)); } const won = saved(); if (won.length) kids.push(h("div", "try try--won", el("p", null, "Kept on this " + HERE), h("div", "try__r", ...won.map(([k, v, t]) => link(game(k).path, "", AR.sticker(k), el("b", null, v), t))))); if (!kids.length) kids.push(h("div", "none pan", STK.empty("games"), el("h3", null, "No records yet"), el("p", null, "Play one game and this wall starts to fill up."), link("/games", "btn is-go", "Pick a game")));
    const left = daily.filter(g => !played.includes(g)).concat(sl.won || sl.lost || sl.best_bank ? [] : game("slips"), st.best || st.run ? [] : game("streak"), bk.any ? [] : game("pickem"), ko.rounds ? [] : game("knockout")); if (left.length && (played.length || big.length || won.length)) kids.push(h("div", "try", el("p", null, "Still no record here"), h("div", "try__r", ...left.slice(0, 4).map(g => link(g.path, "", AR.sticker(g.k), g.name))))); AR.fill("m-recs", ...kids);
  }

  /* ---------- groups, follows, the locker ---------- */
  function groups(){
    const map = new Map(); ((S.me && S.me.groups) || []).forEach(g => map.set(g.id, Object.assign({}, g))); (S.groups || []).forEach(g => map.set(g.id, Object.assign(map.get(g.id) || {}, g))); const list = [...map.values()];
    if (S.user && !list.length && S.groups === null) return;
    AR.fill("m-groups", h("div", "grps", ...(list.length ? list.map(g => { const to = "/group?g=" + encodeURIComponent(g.id), t = link(to, "gp__t", el("b", null, g.name), h("small", null, ico("users"), AR.plural(g.players, "player"), g.owner ? ". You run it" : "")); return h("div", "gp", CREST.svg(g.id), t, g.code ? label(btn("Invite", "btn btn--small", () => EX.share({text:"Join " + g.name + " on Exile. Pick 3. Don't get exiled.", url:AR.invite(g.code)})), "Invite somebody to " + g.name) : link(to, "btn btn--small btn--ghost", "Open")); }) : [h("div", "none pan", STK.empty("friends"), el("h3", null, "Nobody to exile yet"), el("p", null, "Start a group, send the link, and let the worst picks go."), link("/knockout", "btn is-go", "Start a group"))])));
  }
  const favs = () => { const v = AR.store.get("teams"), out = []; if (Array.isArray(v)) v.forEach(x => { const m = typeof x === "string" ? /^(nfl|nba)\W?([A-Z]{2,4})$/i.exec(x) : x && (x.t || x.id) ? [0, x.league || "nfl", x.t || x.id] : null; if (m) out.push([m[1].toLowerCase(), String(m[2]).toUpperCase()]); }); else if (v && typeof v === "object") LG.forEach(g => (Array.isArray(v[g]) ? v[g] : []).forEach(t => out.push([g, String(t)]))); return out; };
  const cards = () => { const l = AR.store.get("locker") || {}, got = l.got || {}; return {n:LG.reduce((a, g) => a + Object.keys(got[g] || {}).length, 0), packs:(l.day === AR.day() ? 0 : 1) + (Number(l.extra) || 0)}; };      /* the shape is on top of cards.js */
  async function fans(){
    const stars = (AR.store.get("stars") || []).filter(s => s && s.id && s.name).slice(0, 24), teams = favs().slice(0, 24), {n, packs} = cards(), kids = [], none = (art, t, to) => link(to, "empt", art, el("span", null, t), ico("next"));
    const lk = link("/cards", "lkr wide", AR.sticker("cards"), h("span", null, el("b", null, n ? AR.plural(n, "card") + " in it" : "An empty locker"), el("small", null, !n ? "Open your free pack and hang up the first jersey." : packs > 1 ? packs + " packs are waiting." : packs ? "Today's free pack is waiting." : "The next free pack comes tomorrow.")), h("i", null, ico("next")));
    const row = list => h("div", "rail", ...list), men = list => row(list.map(s => link("/player?id=" + encodeURIComponent(s.id) + "&league=" + (s.league || "nfl"), "fan", AR.dye(h("span", null, ART.jersey(s.t || "", s.num || "", s.league || "nfl")), s.t || "", s.league || "nfl").firstChild, s.name)));
    const wide = stars.length > 3 || teams.length > 3 ? "wide" : null; kids.push(stars.length ? h("div", wide, el("h3", null, "Players you follow"), men(stars)) : none(STK.game("players"), "Follow a player and find them here.", "/players")); kids.push(teams.length ? h("div", wide, el("h3", null, "Your teams"), row(teams.map(([g, t]) => AR.dye(link("/team?t=" + t + "&league=" + g, "fan", ART.mark(t, g), (ART.team(t, g) || {}).nick || t), t, g)))) : none(STK.game("scores"), "Star a team and their games come first.", "/scores")); AR.fill("m-fans", h("div", "fans", ...kids, lk));
    /* the saved star has a name and an id. The shirt and the team come from the list of players */
    if (stars.length && !stars.every(s => s.t)) for (const g of LG){ if (!stars.some(s => (s.league || "nfl") === g)) continue; try { const d = await AR.api("players", {league:g}, 3600e3), by = new Map(d.rows.map(r => [String(r[0]), r])); stars.forEach(s => { const r = (s.league || "nfl") === g && by.get(String(s.id)); if (r){ s.t = r[2]; s.num = r[3]; } }); const at = $("m-fans").querySelector(".rail"); if (at) at.replaceWith(men(stars)); $("m-fans").querySelectorAll(".rail .fan").forEach((a, i) => { const s = stars[i]; if (s && s.t && a.href.includes("/player?")) AR.dye(a, s.t, s.league || "nfl"); }); } catch (_) {} }
  }

  /* ---------- settings ---------- */
  /* the home screen and the sounds belong to shell.js, which comes a second after the page */
  const shell = async () => { for (let i = 0; i < 40 && !window.SHELL; i++) await new Promise(r => setTimeout(r, 100)); if (!window.SHELL) AR.toast("That did not load. Try again.", true); return window.SHELL || null; };
  async function home(){ const s = await shell(); if (s) s.install(); }
  function erase(){
    AR.sheet("Erase everything?", h("p", "sub", S.user && AR.arcadeUp() ? "This " + HERE + " forgets your hat, your cards and everybody you follow. What is on your account stays." : "Level, coins, badges, cards, even the hat. Gone for good. There is no undo."), h("div", "row2", btn("Keep it", "btn is-go", () => AR.shut()), btn("Erase it", "btn btn--danger", async () => { if (AR.push && AR.push.is()) await AR.push.off().catch(() => {}); try { Object.keys(localStorage).filter(k => (k.startsWith("exile_") && k !== "exile_has_account" && k !== "exile_theme") || k === "ar-remind").forEach(k => localStorage.removeItem(k)); } catch (_) {} location.reload(); })));
  }
  /* ---------- leaving for good: what goes and what stays, then a button to hold for two seconds (or a word to type), then he walks off to the island ---------- */
  const HOLD = 2000, WRITE = why => "mailto:hello@joinexile.com?subject=" + encodeURIComponent("Delete my account") + "&body=" + encodeURIComponent("Hi, please delete my Exile account and everything about me.\n\n" + (why ? why + "\n" : "") + "My name there: " + (myName() || "none yet") + "\nMy account: " + S.user.id + "\n");
  const side = (t, cls, pic, list) => h("div", "bye__l " + cls, el("b", null, t), h("ul", null, ...list.map(x => h("li", null, ico(pic), el("span", null, x)))));
  /* config.js, bye: false while the server can not do it yet. Then a person does it, and the mail is written already */
  function byMail(){
    const a = link(WRITE(""), "btn btn--wide is-go", ico("send"), "Write the mail");
    AR.sheet("Delete your account?", h("p", "sub", "Send us this mail and everything about you goes: your name, your picks, your chats, your scores. We do it within 30 days and tell you when it is done."), a, h("div", "bye__alt", btn("Keep my account", "linkbtn", () => AR.shut()))); a.focus();
  }
  function leave(){
    if (!window.EXILE.bye) return byMail();
    AR.sheet("Delete your account?", h("p", "sub", "Right away and for good. Nobody can bring it back, not even us."), h("div", "bye__two",
      side("This goes", "is-out", "x", ["Your name, your photo and your login", "Picks, slips, streaks, coins and badges", "Everything you wrote in a chat", "Your scores in every ranking"]),
      side("This stays", "is-in", "check", ["Rounds your friends finished, without your name", "Groups you run. The player in there longest takes over"])),
    h("div", "row2", btn("Keep it", "btn is-go", () => AR.shut()), btn("Go on", "btn btn--danger", sure)));
  }
  function weekly(){
    const a = link(WRITE("I am in a weekly league."), "btn btn--wide is-go", ico("send"), "Write the mail");
    AR.sheet("A person does this one", h("p", "sub", "You are in a weekly league and your opponents' results hang on you, so one of us takes you out by hand. The mail is ready, you just send it. We answer within 30 days. Until then nothing is deleted."), a, h("div", "bye__alt", btn("Keep my account", "linkbtn", () => AR.shut()))); a.focus();
  }
  function sure(){
    const st = el("p", "form__status bye__st"), ring = h("button", "bye__hold", el("i"), h("span", null, el("b", null, "Hold to delete"), el("small", null, "Two seconds"))), word = el("input"), send = btn("Delete it", "btn btn--danger"), form = h("form", "bye__f", word, send), type = btn("Type it instead", "linkbtn", () => { form.hidden = false; type.hidden = true; word.focus(); });
    let t0 = 0, raf = 0, busy = false, lost = false; ring.type = "button"; ring.setAttribute("aria-describedby", "bye-st"); st.id = "bye-st"; st.setAttribute("role", "status"); send.type = "submit"; form.hidden = true; form.noValidate = true;
    word.type = "text"; word.placeholder = "Type DELETE"; word.maxLength = 10; word.autocomplete = "off"; word.autocapitalize = "characters"; word.spellcheck = false; word.setAttribute("aria-label", "Type DELETE to delete your account");
    const full = v => ring.style.setProperty("--v", v), stop = () => { if (busy || !t0) return; const n = performance.now() - t0; t0 = 0; cancelAnimationFrame(raf); ring.classList.remove("is-down"); full(0); if (n > 180) st.textContent = "Phew. Let go in time."; };
    const step = () => { if (!t0) return; const v = Math.min(1, (performance.now() - t0) / HOLD); full(v); if (v < 1){ raf = requestAnimationFrame(step); return; } t0 = 0; AR.buzz([30, 40, 60]); go(); }, down = () => { if (busy || t0) return; st.textContent = ""; t0 = performance.now(); ring.classList.add("is-down"); AR.buzz(12); step(); };
    const go = async () => {
      if (busy) return; busy = true; ring.disabled = send.disabled = word.disabled = true; ring.classList.add("is-busy"); full(1); st.classList.remove("is-error"); st.textContent = "Deleting. One moment.";
      try { await EX.call("arcade", {action:"bye", sure:"DELETE"}); } catch (e) {
        if (e.status === 409) return weekly();
        if (!(e.status === 401 && lost)){      /* asked twice, and the second time there is no such login any more: the first one got through, only its answer got lost */
          lost = lost || !e.status; busy = false; ring.disabled = send.disabled = word.disabled = false; ring.classList.remove("is-busy"); full(0); st.classList.add("is-error");
          st.replaceChildren((e.status === 503 ? e.message : e.status ? "That did not work." : "No answer. Check your connection and try again.") + " ", link(WRITE("It did not work on the page."), "", "Or write us")); return; } }
      goodbye();
    };
    ring.addEventListener("pointerdown", e => { if (!e.button){ try { ring.setPointerCapture(e.pointerId); } catch (_) {} down(); } }); ["pointerup", "pointercancel", "lostpointercapture", "blur"].forEach(k => ring.addEventListener(k, stop)); ring.addEventListener("contextmenu", e => e.preventDefault());
    ring.addEventListener("keydown", e => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); if (!e.repeat) down(); }); ring.addEventListener("keyup", stop);
    ring.addEventListener("click", e => { if (!e.detail && !busy && !t0 && form.hidden) type.click(); });      /* a screen reader or a switch taps and can not hold: it gets the word to type */
    form.addEventListener("submit", e => { e.preventDefault(); if (word.value.trim().toUpperCase() === "DELETE") go(); else { st.classList.add("is-error"); st.textContent = "Type the word DELETE."; word.focus(); } });
    AR.sheet("Last call", h("div", "bye__sad", AR.guy({me:true, id:S.user.id}, "sad")), h("p", "sub", "Hold the button until it is full. Let go and nothing happens."), ring, st, form, h("div", "bye__alt", type, btn("Keep my account", "linkbtn", () => AR.shut()))); ring.focus({preventScroll:true});
  }
  /* Everything this browser knows. Once now and once more on the way out: other parts of the page like to write things down */
  const forget = () => { try { localStorage.clear(); sessionStorage.clear(); } catch (_) {} };
  async function wipe(){
    try { const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration("/"), s = r && r.pushManager && await r.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (_) {}
    try { await Promise.race([EX.sb.auth.signOut({scope:"local"}), new Promise(r => setTimeout(r, 1500))]); } catch (_) {} forget();
    try { if (window.caches) await caches.delete("exile-said-1"); } catch (_) {}
  }
  function goodbye(){
    const me = AR.guy({me:true, id:S.user.id}, "happy"), go = btn("Off you go", "btn is-go", () => out()), d = h("dialog", "bye", h("div", "bye__in", h("div", "bye__sc", h("span", "bye__isl", STK.island([], 1)), h("span", "bye__guy", h("span", "bye__hop", me, h("i", "bye__arm", "\u{1F44B}")))), AR.loud(el("h2", null), "See you around"), el("p", null, "Your account is gone, and so is everything on this " + HERE + ". Thanks for playing."), go));
    let left = false; const out = () => { if (left) return; left = true; forget(); location.replace("/"); }; d.setAttribute("aria-label", "Your account is gone"); d.addEventListener("cancel", e => { e.preventDefault(); out(); });
    AR.shut(); document.body.append(d); d.showModal(); go.focus({preventScroll:true}); AR.speak("Your account is gone."); const t = setTimeout(out, 9000); d.addEventListener("pointerdown", () => clearTimeout(t), {once:true}); wipe();
  }
  async function signOut(b){ b.disabled = true; if (AR.push && AR.push.is()) await AR.push.off().catch(() => {});      /* the next one to log in here must not get this one's pings */
    try { await EX.sb.auth.signOut(); } catch (_) {} document.documentElement.classList.remove("signed-in"); location.reload(); }
  function settings(){
    const row = (t, d, end, fn, cls) => { const n = typeof fn === "function" ? btn("", "st" + (cls || ""), () => fn(n)) : typeof fn === "string" ? link(fn, "st" + (cls || "")) : h("div", "st" + (cls || "")); n.append(h("span", null, el("b", null, t), d ? el("small", null, d) : null), end || ico("next")); return n; }, on = !!AR.store.get("calm"), there = navigator.standalone || matchMedia("(display-mode:standalone)").matches;
    const sw = row("Reduced effects", "Less glitter, less wobble.", el("span", "swi"), () => { const v = !AR.store.get("calm"); calm(v); sw.setAttribute("aria-checked", String(v)); }); sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(on));
    const snd = row("Sound", "Ticks, whooshes and a small crowd.", el("span", "swi"), async () => { const s = await shell(); if (!s) return; s.sound(!s.sound()); snd.setAttribute("aria-checked", String(!!s.sound())); }); snd.setAttribute("role", "switch"); snd.setAttribute("aria-checked", String(!!AR.store.get("sound")));
    const R = window.REMIND, rung = !!R && R.ping() && AR.push.is(), rem = R && R.left() ? (R.ping() ? row(rung ? "Pings are on" : "Ping me", rung ? "Last call, results, chat. You pick which." : AR.push.can() === "blocked" ? "Blocked right now. Here is the way back." : R.marked() ? "Your calendar reminds you. This is faster." : "Before picks lock and when somebody is out.", rung ? el("span", "st__c", "Change") : ico("bell"), () => AR.push.open()) : row(R.on() ? "Reminders are on" : "Remind me", R.on() ? "Turn them off in your calendar any time." : "Before football picks lock, in your calendar.", R.on() ? el("span", "st__c", "Change") : ico("cal"), R.open)) : null; if (rem) rem.id = "m-rem";
    AR.fill("m-set", h("div", "pan sets", row("Your name", myName() || "Nobody knows it yet", ico("pen"), rename), row("First league", "What opens first.", AR.leagues(AR.league(), k => AR.toast(k.toUpperCase() + " first from now on."))), rem, snd, sw, there ? null : row("Add to Home Screen", "Three taps. Opens like an app.", null, home), S.user ? row("Your account", "Name, photo, phone number.", null, "/account") : row("Sign up or log in", AR.arcadeUp() ? "Your level on every phone." : "Your groups on every phone.", null, signIn), S.user ? row("Sign out", "See you soon.", ico("door"), signOut) : row("Account page", "Email login lives here.", null, "/account"), row("Privacy", "What we keep, and what we don't.", null, "/privacy"), row("Terms", "The rules, in plain words.", null, "/terms"), row("Contact", "hello@joinexile.com", ico("send"), "mailto:hello@joinexile.com"), S.user ? row("Erase everything on this " + HERE, "Asks first.", ico("x"), erase, " st--red") : null),
      h("div", "bye__end", S.user ? btn("Delete my account", "linkbtn", leave) : btn("Erase everything on this " + HERE, "linkbtn", erase)));
  }

  document.addEventListener("ar-remind", () => { if (S.me || S.err) settings(); });

  /* ---------- reading ---------- */
  const draw = () => { stage(); keep(); flame(); shareRow(); badges(); records(); groups(); settings(); stick(); };
  const stick = () => { const a = document.querySelector(".mm__a"); a.style.top = Math.min(94, innerHeight - a.offsetHeight - 18) + "px"; }; addEventListener("resize", stick);      /* on a laptop the left column stays: a tall one sticks by its foot, so the share button is never out of reach */
  async function load(){
    try { S.me = await AR.arcade("me"); S.err = ""; } catch (e) { S.err = e.message; }
    ["m-flame", "m-share", "m-badges"].forEach(id => { $(id).hidden = !S.me; }); if (!S.me){ AR.fill("m-recs", h("div", "none pan", STK.empty("oops"), el("h3", null, "Your trophies are stuck"), el("p", null, String(S.err).replace(/^Could not reach the server\. /, "")), btn("Try again", "btn is-go", load))); stage(); keep(); groups(); settings(); return; } draw(); climb(); setTimeout(news, 500);
  }
  async function crews(){ if (!S.user){ S.groups = []; groups(); return; } const all = await Promise.all(LG.map(sport => EX.call("knockout", {action:"load", sport}, true).catch(() => null))); S.groups = []; all.filter(Boolean).forEach(d => { if (d.me) S.ko = d; (d.groups || []).forEach(g => { if (!S.groups.some(x => x.id === g.id)) S.groups.push(Object.assign({}, g)); }); if (d.group){ const g = S.groups.find(x => x.id === d.group.id); if (g) Object.assign(g, {code:d.group.code, owner:d.group.owner, players:d.group.players}); else S.groups.push({id:d.group.id, name:d.group.name, players:d.group.players, code:d.group.code, owner:d.group.owner}); } }); groups(); if (S.ko && !(S.me && S.me.me)){ stage(); settings(); } }
  (async () => { $("m-sky").append(ART.stadium({live:true})); S.user = await EX.me().catch(() => null); fans(); await Promise.all([load(), crews()]); })();
  addEventListener("pageshow", e => { if (e.persisted){ load(); fans(); } });
})();
