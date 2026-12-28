/* The games in the group chat. A message there rings the phones of the whole group, so a score goes in with one tap and lies there as a card with "Play" on it (group.js draws the cards).
   A card is only a look. The message itself stays a sentence that anybody could have typed ("70 at Mystery player. Beat it. joinexile.com/mystery"): an old page, a ping and a screen reader get the same words.
   The words. This part needs no page, node can run it (tests/dare/brain.mjs), the games come from AR.GAMES:
     DARE.read(text)        what a message is, or null for plain talk. {t:"dare", k, lg, r:"4 of 5", v:4, say}   {t:"answer", k, lg, r, v, r2, v2, foe, how:"win"|"loss"|"tie"}   {t:"brag", k, say, to} a sentence with a link to a page of ours
                            {t:"poke", who:["Marcus"]}   {t:"last", say}   {t:"ask", q, a, b}
     DARE.write(o)          the sentence for {k, lg, n, top}, the answer with foe:{name, n}, {k, say, to:"?p=..."}, {poke:[names]}, {last:"..."}, {ask:[a, b], q}. At most 300 letters
     DARE.clean(text)       our own links without what stands behind the #. Live links carry their key there, and our server never sees it
     DARE.short(text)       the sentence without the link, for one line
   On a page:
     DARE.mine(me, k, lg)   {r, v} what I have in that game today. me: the arcade's answer, or null. This phone remembers the games the server does not count
     DARE.to(d, who)        the address behind "Play"
     DARE.bar(node, o)      the button at the end of a game. AR.dare(o) in arena.js loads this file for it. DARE.poke(o) the pop out behind "Poke Marcus" */
(function(root){
  "use strict"; if (root.DARE) return;      /* two buttons on one page each ask for this file */
  const HOME = "joinexile.com", A = () => root.AR, game = k => A().GAMES.find(g => g.k === k) || null, num = r => { const m = /\d[\d,]*/.exec(String(r)); return m ? Number(m[0].replace(/,/g, "")) : 0; }, one = s => String(s === null || s === undefined ? "" : s).replace(/\s+/g, " ").trim(), cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const R = "\\d{1,4}(?:,\\d{3})?(?: (?:of|and) \\d{1,3}| in a row| yards| points| questions?| right)?", IS = {dare:new RegExp("^(?:I got )?(" + R + ") at (.{2,30}?)(?:, (NFL|NBA))?[.!](?: (.{1,80}))?$", "i"), answer:new RegExp("^(" + R + ") (?:beats|loses to|ties) (" + R + ") at (.{2,30}?)(?:, (NFL|NBA))?[.!](?: (.{1,80}))?$", "i")};
  const UNIT = / (?:in a row|yards|points|questions?|right)$/;      /* "9 loses to 14 in a row": what is counted is said once */
  const LINK = /\s*(?:https?:\/\/)?(?:www\.)?joinexile\.com(\/[a-z0-9-]*)?\/?(\?[^\s#]*)?(#\S*)?\s*$/i;
  /* "Kelce or Kittle?" is a question to the chat, "Are you dumb or what?" is not: both sides are one to three words, start like a name, and are none of these */
  const ODD = /^(is|are|am|was|were|do|does|did|don't|can|can't|could|will|won't|would|should|shall|have|has|had|who|whose|what|when|where|why|how|which|you|you're|it|it's|that|that's|this|there|so|but|and|or|if|ok|okay|hey|yo|bro|dude|wait|anybody|anyone|somebody|someone|nobody|he|she|he's|she's|they|we|i|i'm|let's|go|real|really|seriously|not|no|nah|nope|whatever|nothing|something|anything|else|never|idk|later|maybe|less|more)\b/i;
  const side = s => /^[\p{Lu}\p{N}][\p{L}\p{N}'’.&+ -]*$/u.test(s) && s.length <= 24 && s.split(" ").length <= 3 && !ODD.test(s) && !/ or /i.test(s), byName = n => A().GAMES.find(g => g.name.toLowerCase() === String(n).toLowerCase()) || null, names = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1];

  function read(text){
    const all = one(text); let m; if (!all || all.length > 320) return null;
    if ((m = /^(.{1,120}), make your picks[.!]?$/i.exec(all))){ const who = m[1].split(/, | and /).map(one).filter(Boolean); return who.length && who.length < 9 && who.every(w => w.length < 41) ? {t:"poke", who} : null; }
    if ((m = /^last words: ?(.{1,200})$/i.exec(all))) return {t:"last", say:m[1].replace(LINK, "")};
    if ((m = /^(?:(.{2,70}?[?:.!]) )?([^?]{1,24}?) or ([^?]{1,24})\?$/.exec(all)) && side(m[2]) && side(m[3]) && m[2].toLowerCase() !== m[3].toLowerCase()) return {t:"ask", q:m[1] || "", a:m[2], b:m[3]};
    const l = LINK.exec(all), t = l ? one(all.slice(0, l.index)) : all, g = l && l[1] ? A().GAMES.find(x => x.path === l[1].toLowerCase()) : null; if (l && !g) return null;      /* a game that is gone, or a page that is none: then it is just talk */
    const same = n => { const x = byName(n); return x && (!g || g === x) ? x : null; }, lg = s => s ? s.toLowerCase() : "", q = l && l[2] ? new URLSearchParams(l[2]) : null;
    if ((m = IS.answer.exec(t)) && same(m[3])){ const a = num(m[1]), b = num(m[2]), who = /, ([\p{L}\p{N}][\p{L}\p{N}'’ .-]{0,23}?)[.!]?$/u.exec(m[5] || ""); const u = UNIT.exec(m[2]); return {t:"answer", k:same(m[3]).k, lg:lg(m[4]), r:u && !/ /.test(m[1]) ? m[1] + u[0] : m[1], v:a, r2:m[2], v2:b, how:a > b ? "win" : a < b ? "loss" : "tie", foe:who ? who[1] : "", say:m[5] || ""}; }
    if ((m = IS.dare.exec(t)) && same(m[2])) return {t:"dare", k:same(m[2]).k, lg:lg(m[3]), r:m[1], v:num(m[1]), say:m[4] || ""};
    if (!g || t.length > 160) return null; const beat = q && q.get("beat"), L = q && /^(nfl|nba)$/.test(q.get("league")) ? q.get("league") : "";      /* the link of the share button, put in by hand */
    return beat && /^\d{1,4}$/.test(beat) ? {t:"dare", k:g.k, lg:L, r:beat, v:Number(beat), say:t.length > 60 ? "" : t} : {t:"brag", k:g.k, lg:L, say:t, to:g.path + (l[2] && l[2].length < 160 ? l[2] : "")};
  }
  function write(o){
    const g = o.k && game(o.k), at = g ? " at " + g.name + (o.lg ? ", " + o.lg.toUpperCase() : "") + ". " : "", url = g ? " " + HOME + g.path + (o.to || "") : "", cut = (t, n) => [...one(t)].slice(0, n).join("").trim(), dot = t => /[.!?]$/.test(t) ? t : t + ".";
    if (o.poke) return cut(names(o.poke), 200) + ", make your picks."; if (o.last !== undefined) return "Last words: " + dot(cut(o.last, 200));
    if (o.ask) return (o.q ? dot(cut(o.q, 70)) + " " : "") + cap(cut(o.ask[0], 24)) + " or " + cap(cut(o.ask[1], 24)) + "?"; if (o.say !== undefined) return dot(cut(o.say, 150)) + url;
    const v = num(o.n); if (o.foe){ const w = num(o.foe.n), u = UNIT.exec(o.n), z = UNIT.exec(o.foe.n); return (u && z && u[0] === z[0] ? String(o.n).slice(0, u.index) : o.n) + (v > w ? " beats " : v < w ? " loses to " : " ties ") + o.foe.n + at + (v > w ? "Sit down, " : v < w ? "Respect, " : "Rematch, ") + cut(o.foe.name, 20) + "." + url; }
    return o.n + at + (!v ? "Do better." : o.top && v >= o.top ? "Good luck." : "Beat it.") + url;
  }
  const own = () => root.location && root.location.host ? "|" + root.location.host.replace(/[.\-]/g, "\\$&") : "", clean = t => String(t).replace(new RegExp("((?:joinexile\\.com" + own() + ")[^\\s#]*)#\\S*", "gi"), "$1"), short = t => one(one(t).replace(LINK, "")) || one(t);

  /* what I have in it today. The number is said the way the game itself says it: 4 of 5, 14 in a row, 71 and 11 */
  const SAY = {wrongguy:d => [d.right, d.right + " of 5"], higher:d => [d.run, d.run + " in a row"], blind:d => [d.places, d.places + " of 15"], perfect:(d, lg) => [d.wins, d.wins + " and " + ((lg === "nfl" ? 17 : 82) - d.wins)]};
  function mine(me, k, lg){
    const box = A().store.get("dare_mine"), kept = box && box.d === A().day() ? box.m[k + "|" + (lg || "")] : null, m = me && me.me && (!me.day || me.day === A().day()) ? me : null, more = m && m.more && m.more[k] && m.more[k][lg], d = m && m.today && m.today[k] && m.today[k][lg] || (more && more.detail), p = m && m.played && m.played[k] ? m.played[k][lg] : more ? more.points : undefined; let out = null;
    if (SAY[k] && d){ const x = SAY[k](d, lg); if (Number.isFinite(x[0])) out = {v:x[0], r:x[1]}; } else if (!SAY[k] && Number.isFinite(p)) out = {v:p, r:String(p)}; return kept && (!out || kept[1] > out.v) ? {r:kept[0], v:kept[1]} : out;
  }
  const note = o => { const S = A().store, d = A().day(), was = S.get("dare_mine"), b = was && was.d === d ? was : {d, m:{}}, k = o.k + "|" + (o.lg || ""), v = num(o.n); if (!b.m[k] || v > b.m[k][1]){ b.m[k] = [String(o.n), v]; S.set("dare_mine", b); } };
  const to = (d, who) => { const g = game(d.k), q = new URLSearchParams(); if (d.lg) q.set("league", d.lg); if (who && d.v !== undefined){ q.set("beat", d.v); q.set("from", who); if (d.k === "mystery" && d.v) q.set("tries", Math.max(1, Math.round((115 - d.v) / 15))); } const s = q.toString(); return g.path + (s ? "?" + s : ""); };      /* the mystery player counts tries, and 70 points are three of them */

  root.DARE = {read, write, clean, short, mine, note, to, num, game};
  if (!root.document) return;

  /* ---------------------------------------------------------------- the button */
  const CSS = `.dare{flex:1 0 100%;grid-column:1/-1;position:relative;width:100%;min-width:0;margin:14px 0 10px;text-align:left}.dare__w{position:relative}.dare.is-wait{min-height:76px;border-radius:24px 24px 24px 8px;background:rgba(120,146,255,.16)}
.dare__b{--up:5px;position:relative;display:grid;grid-template-columns:50px minmax(0,1fr) 50px;align-items:center;gap:12px;width:100%;min-height:76px;padding:11px 12px 11px 13px;border:0;border-radius:24px 24px 24px 8px;background:linear-gradient(180deg,#7089FF,#3F5BF6 50%,#3450EA);box-shadow:inset 0 0 0 1.5px rgba(214,224,255,.55),inset 0 2px 0 rgba(255,255,255,.4),0 var(--up) 0 #14239B,0 22px 30px -14px rgba(2,6,32,.95);color:#fff;font:inherit;text-align:left;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform .09s,box-shadow .09s}
.dare__b:active{transform:translateY(var(--up));box-shadow:inset 0 0 0 1.5px rgba(214,224,255,.55),0 0 0 #14239B}.dare__b:focus-visible,.dare__c:focus-visible{outline:3px solid #fff;outline-offset:3px}
.dare__c{display:grid;place-items:center;position:relative;width:50px;height:54px}.dare__c svg{display:block;width:50px;height:auto;filter:drop-shadow(0 4px 5px rgba(2,6,32,.45))}button.dare__c{position:absolute;left:13px;top:50%;z-index:1;margin-top:-27px;padding:0;border:0;background:none;color:#1A2BB0;cursor:pointer;-webkit-tap-highlight-color:transparent}button.dare__c>i{position:absolute;right:-5px;bottom:-3px;display:grid;place-items:center;width:23px;height:23px;border-radius:50%;background:#fff;box-shadow:0 2px 5px rgba(2,6,32,.5)}.dare .dare__c i svg{width:14px;filter:none;stroke-width:3}
.dare__t{min-width:0}.dare__t b{display:-webkit-box;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:2;font:italic 900 1.32rem/1 var(--disp);letter-spacing:-.003em;text-transform:uppercase;overflow-wrap:anywhere}.dare__t small{display:-webkit-box;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:3;margin-top:5px;font:600 .86rem/1.25 var(--ui);color:#fff}
.dare__go{display:grid;place-items:center;width:50px;height:50px;border-radius:50%;background:linear-gradient(180deg,#fff,#D3DEFF);color:#1A2BB0;box-shadow:inset 0 1.5px 0 #fff,0 4px 0 #1B2FB4}.dare__go svg{width:24px;height:24px;stroke-width:2.4}
.dare__vs{display:flex;align-items:center;justify-content:center;gap:10px;margin:0 0 10px}.dare__p{display:flex;align-items:center;gap:8px;min-width:0;padding:7px 14px 7px 8px;border-radius:16px;background:rgba(7,13,53,.5);box-shadow:inset 0 0 0 1px rgba(178,196,255,.24)}.dare__p>span:last-child{min-width:0}.dare__p.is-up{background:linear-gradient(180deg,#fff,#D3DEFF);color:#14208C}.dare__vs .guy{flex:none;width:34px}.dare__vs small{display:block;overflow:hidden;font:700 .76rem/1.1 var(--ui);text-overflow:ellipsis;white-space:nowrap}.dare__vs b{display:block;font:800 1.5rem/1 var(--num);white-space:nowrap}.dare__vs>i{flex:none;font:italic 900 1.05rem/1 var(--disp);text-transform:uppercase;color:#C6D2FF}
.dare__n{margin:9px 4px 0;font:600 .88rem/1.35 var(--ui);color:#FFD1C9;text-align:center}
.dare.is-in .dare__b{background:linear-gradient(180deg,#199A72,#0E7A60 50%,#0B6A55);box-shadow:inset 0 0 0 1.5px rgba(190,255,228,.5),inset 0 2px 0 rgba(255,255,255,.3),0 var(--up) 0 #054236,0 22px 30px -14px rgba(2,6,32,.95)}.dare.is-in .dare__go{color:#0B6A55;box-shadow:inset 0 1.5px 0 #fff,0 4px 0 #064B3C}
.dare.is-busy .dare__go svg{animation:dare-off .5s infinite cubic-bezier(.4,0,.6,1)}.dare.is-new .dare__b{animation:dare-in .42s cubic-bezier(.3,1.5,.5,1)}.dare.is-fresh .dare__go{animation:dare-pop .5s cubic-bezier(.3,1.7,.5,1)}.dare.is-fresh .dare__b{animation:dare-hop .5s cubic-bezier(.3,1.5,.5,1)}
@keyframes dare-in{0%{transform:scale(.86) translateY(10px);opacity:0}}@keyframes dare-pop{0%{transform:scale(.3) rotate(-50deg)}}@keyframes dare-hop{30%{transform:translateY(-6px) scale(1.015)}}@keyframes dare-off{0%{transform:none}49%{transform:translate(20px,-20px);opacity:0}50%{transform:translate(-20px,20px);opacity:0}100%{transform:none;opacity:1}}
.rip__foot:has(.dare){flex-wrap:wrap}.rip__foot .dare{margin:0}@media (max-height:760px){.rip__foot .dare__b{grid-template-columns:40px minmax(0,1fr) 40px;padding:6px 10px;border-radius:18px}.rip__foot .dare__c,.rip__foot .dare__c svg{width:38px}.rip__foot .dare__go{width:38px;height:38px}.rip__foot .dare__t small{display:none}}
.dare-l{display:grid;gap:9px;margin-top:14px}.dare-l button{display:grid;grid-template-columns:48px minmax(0,1fr) auto;align-items:center;gap:13px;min-height:66px;padding:7px 15px 7px 11px;border:0;border-radius:18px;background:rgba(255,255,255,.09);box-shadow:inset 0 0 0 1px rgba(178,196,255,.22);color:#fff;font:inherit;text-align:left;cursor:pointer}.dare-l button:hover{background:rgba(255,255,255,.15)}.dare-l [aria-pressed="true"]{background:linear-gradient(180deg,#fff,#D3DEFF);color:#1A2BB0}.dare-l .crest{width:48px;height:auto}.dare-l b{display:block;overflow:hidden;font:italic 900 1.16rem/1.1 var(--disp);text-transform:uppercase;text-overflow:ellipsis;white-space:nowrap}.dare-l small{display:block;margin-top:3px;font-size:.8rem;opacity:.85}
.dare-p{display:grid!important;grid-template-columns:auto auto;align-items:end;justify-content:center;gap:4px;min-height:150px}.dare-p>svg{width:112px;height:auto;transform:rotate(-8deg)}.dare-p .guys .guy{width:74px}.dare-p .guys .guy+.guy{margin-left:-22px}
@media (max-width:359px){.dare__b{grid-template-columns:44px minmax(0,1fr) 46px;gap:9px;padding:10px}.dare__c,.dare__c svg{width:44px}button.dare__c{left:10px}.dare__go{width:46px;height:46px}.dare__t b{font-size:1.14rem}.dare__t small{font-size:.8rem}.dare__vs{gap:6px}.dare__p{padding-right:10px}.dare__vs .guy{width:28px}.dare__vs b{font-size:1.25rem}}
.big-text .dare__b{grid-template-columns:44px minmax(0,1fr) 46px}.big-text .dare__c,.big-text .dare__c svg{width:44px}.big-text .dare__t b,.big-text .dare__t small{-webkit-line-clamp:3}
.dare.is-calm *,.dare.is-calm{animation:none!important}@media (prefers-reduced-motion:reduce){.dare *{animation:none!important}}`;
  const {h, btn, ico} = AR, el = EX.el, S = AR.store, nap = ms => new Promise(ok => setTimeout(ok, ms)), dress = () => { if (document.getElementById("dare-css")) return; const s = el("style"); s.id = "dare-css"; s.textContent = CSS; document.head.append(s); };
  const need = (k, src) => window[k] ? Promise.resolve() : new Promise(ok => { const s = el("script"); s.src = src; s.onload = s.onerror = ok; document.head.append(s); }), crest = id => window.CREST ? CREST.svg(id) : ico("users");

  /* my groups. The arcade's "me" names them, this phone remembers them, so the button is there at once the next time */
  const known = () => { const x = S.get("dare_g"); return x && Array.isArray(x.l) ? x : null; }; let asking = null;
  const ask = () => asking || (asking = AR.arcade("me").then(m => { const l = (m && m.groups || []).filter(g => !(g.players < 2)).map(g => ({id:g.id, name:g.name, players:g.players}));      /* nobody dares himself */ S.set("dare_g", {at:Date.now(), l}); return l; }).finally(() => { asking = null; }));
  const said = () => { const x = S.get("dare_sent"); return x && x.d === AR.day() ? x : {d:AR.day(), l:[]}; };
  async function put(g, text){ const go = () => AR.arcade("say", {group:g, text}); let r; try { r = await go(); } catch (e) { if (e.status !== 429) throw e; await nap(1300); r = await go(); } const x = said(); x.l = x.l.concat(g + " " + text).slice(-60); S.set("dare_sent", x); S.set("ko_group", g); return r; }

  function bar(at, o){
    dress(); if (o.k && o.n !== undefined && o.n !== null) note(o); const val = x => typeof x === "function" ? x() : x, day = AR.day(), from = S.get("dare_from"), foe = o.k && o.n !== undefined && from && from.k === o.k && from.lg === (o.lg || "") && from.d === day ? from : null, fix = o.g && (o.g.id ? o.g : {id:o.g}), first = !at.dataset.on, tells = !!AR.dare() && !["five", "perfect", "blind"].includes(o.k);      /* tells: most games say themselves who got further when they were opened with a dare, so the two numbers are not said twice */ at.dataset.on = 1; at.classList.add("dare"); at.classList.toggle("is-calm", AR.CALM.matches);
    const words = () => clean(o.text ? val(o.text) : write(Object.assign({}, o, o.last !== undefined ? {last:val(o.last)} : {}, o.say !== undefined ? {say:val(o.say)} : {}, foe ? {foe:{name:foe.name, n:foe.r}} : {})));
    let L = fix && fix.name ? [fix] : (known() || {l:[]}).l, id = null, busy = false, fail = ""; const group = () => L.find(g => g.id === id) || L.find(g => fix && g.id === fix.id) || L.find(g => foe && g.id === foe.g) || L.find(g => g.id === S.get("ko_group")) || L[0], inn = () => { const g = group(); return !!g && said().l.includes(g.id + " " + words()); };
    const open = () => { location.href = "/group?g=" + encodeURIComponent(group().id) + "#chat"; };
    const choose = () => AR.sheet("Which chat?", h("div", "dare-l", ...L.map(g => { const b = btn("", "", () => { id = g.id; S.set("ko_group", g.id); AR.shut(); draw(); }); b.append(crest(g.id), h("span", null, el("b", null, g.name), el("small", null, AR.plural(g.players, "friend"))), ico("next")); b.setAttribute("aria-pressed", String(g.id === group().id)); return b; })));
    async function send(){
      if (busy) return; if (inn()) return open(); busy = true; fail = ""; at.classList.add("is-busy"); at.setAttribute("aria-busy", "true"); AR.buzz(10); const g = group(), t = words();
      try { await put(g.id, t); try { AR.snd("pop"); } catch (_) {} AR.buzz([14, 30, 14]); AR.speak("It's in " + g.name + "."); at.classList.add("is-fresh"); setTimeout(() => at.classList.remove("is-fresh"), 700); if (o.done) o.done(); }
      catch (e) { fail = e.status === 400 ? e.message : e.status === 404 ? "That group is gone. Pick another one." : e.status === 401 ? "Your login ran out. Log in and tap it again." : "That did not go through. Nothing is lost, tap it once more."; AR.speak(fail); if (e.status === 404 && !fix) ask().then(l => { L = l; draw(); }).catch(() => {}); }
      finally { busy = false; at.classList.remove("is-busy"); at.removeAttribute("aria-busy"); const had = at.contains(document.activeElement); draw(); if (had) at.querySelector(".dare__b").focus({preventScroll:true}); }
    }
    function draw(){
      const g = group(); if (!g) return; const in_ = inn(), t = short(words()), many = L.length > 1 && !fix, b = btn("", "dare__b", send), who = foe && foe.name; at.classList.remove("is-wait"); at.classList.toggle("is-in", in_);
      const head = in_ ? "It's in" : o.label || (who ? "Tell " + who : (o.ask ? "Ask " : "Put it in ") + g.name), sub = in_ ? "See what " + g.name + " says." : who ? "“" + t.replace(/ at [^.]+\./, ".") + "”" : t; b.append(h("span", "dare__c", many ? null : crest(g.id)), h("span", "dare__t", el("b", null, head), el("small", null, sub)), h("span", "dare__go", ico(in_ ? "check" : "send")));
      const c = many ? btn("", "dare__c", choose) : null; if (c){ c.append(crest(g.id), h("i", null, ico("chev"))); c.setAttribute("aria-label", "In " + g.name + ". Choose another chat"); }
      const n = foe ? num(o.n) : 0, face = (p, up, r, mood) => h("span", "dare__p" + (up ? " is-up" : ""), AR.guy(p, mood), h("span", null, el("small", null, p.me ? "You" : who), el("b", null, r.replace(UNIT, "")))), vs = foe && !tells ? h("div", "dare__vs", face({id:foe.id, name:who}, foe.v > n, foe.r, foe.v > n ? "smug" : foe.v < n ? "dead" : "hope"), el("i", null, "vs"), face({me:true, id:(known() || {}).me || "you"}, n > foe.v, String(o.n), n > foe.v ? "smug" : n < foe.v ? "sad" : "hope")) : null;
      at.replaceChildren(...[vs, h("div", "dare__w", b, c), fail ? el("p", "dare__n", fail) : null].filter(Boolean));
    }
    at.redraw = draw; if (o.k && window.STK) at.dataset.k = o.k;
    const start = l => { L = l; if (!L.length) return at.remove(); draw(); if (first && !AR.CALM.matches){ at.classList.add("is-new"); setTimeout(() => at.classList.remove("is-new"), 600); } };
    need("CREST", "/qr.js").then(() => { if (L.length) start(L); else if (S.get("ko_group")) at.classList.add("is-wait"); const k = known(); if (!(fix && fix.name) && (!k || !L.length || Date.now() - k.at > 5 * 60e3)) ask().then(l => { if (JSON.stringify(l) !== JSON.stringify(L) || !at.childNodes.length) start(l); }).catch(() => { if (!L.length) at.remove(); }); });
    return at;
  }

  /* "Poke Marcus": the chat first, his phone rings then, and a text message for whoever never looks. o: {poke:[names], g:{id, name}, ids:[for the faces], text: fn that opens the phone's own share sheet} */
  function poke(o){
    dress(); const at = h("div", "dare"), who = o.poke, few = names(who.length > 2 ? who.slice(0, 2).concat(who.length - 2 + " more") : who); bar(at, {poke:who, g:o.g, label:"Poke in " + o.g.name, done:o.done}); AR.sheet("Poke " + few, h("div", "kart dare-p", STK.megaphone(), h("span", "guys", ...who.slice(0, 3).map((n, i) => AR.guy({id:(o.ids || [])[i] || n}, "sleep")))), el("p", "sub", "It goes in the chat, and " + (who.length > 1 ? "their phones ring" : "that phone rings") + " if pings are on."), at, o.text ? btn("Text " + (who.length > 1 ? "them" : who[0]) + " instead", "linkbtn", () => { AR.shut(); o.text(); }) : null); return at;
  }
  Object.assign(root.DARE, {bar, poke, put, said});
})(typeof window === "undefined" ? globalThis : window);
