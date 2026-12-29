/* The streak: one pick at a time. How many in a row can you hit?
   The run is the star, a huge number in a flame that burns hotter with it. The whole stadium goes along (--tier): at zero the lights are off and
   the seats are empty, at five it is packed, from ten on the sky turns. Under it one line at a time as a big card: over, under, or
   skip to the next one. While the pick is live the card turns into a tracker. A hit makes the flame jump, a miss breaks the run to pieces.
   The house bots (bots.js) are on the same line, one side or the other. Penny is a coin: between two picks you call her flips, how many in a row? That one is only for fun.
   The run itself is kept by AR.arcade("streak"): the server with a login, this device without. Nothing here decides a hit. */
(function(){
  "use strict";
  const {h, btn, ico, fill} = AR, {$, el} = EX, S = AR.store, KIN = "http://www.w3.org/2000/svg";
  const STEPS = [[3, "Warm"], [5, "Hot hand", "run5"], [10, "Unconscious", "run10"], [15, "Unfair"], [20, "Illegal"], [25, "Get a statue"]];
  const ALL = [["all", "All"]], wait = ms => new Promise(ok => setTimeout(ok, ms)), calm = () => AR.CALM.matches, other = s => s === "a" ? "b" : "a";
  let d = null, boards = [], deck = [], at = 0, league = (/^n(fl|ba)$/.exec(EX.q.get("league")) || [])[0] || S.get("streak_league") || S.get("league") || "all", swap = false, busy = false, asked = 0, asking = false, fresh = 0, oops = "", result = null, shown = null, playing = false, sig = "";

  /* ---------- words ---------- */
  const say = n => n <= 0 ? "One miss and it's back to zero." : n === 1 ? "That is how legends start." : n === 2 ? "Don't get excited yet." : n === 3 ? "You are warm." : n === 4 ? "No pressure." : n < 8 ? "Tell everybody."
    : n === 8 ? "This is getting weird." : n === 9 ? "Nobody talk to you." : n < 15 ? "Don't wake up now." : n < 20 ? "This is not fair." : n < 25 ? "Is this legal?" : "They are measuring you for a statue.";
  const brag = n => n <= 0 ? "Back to zero. Again." : n === 1 ? "It is a streak now." : n === 2 ? "Two is a pattern." : n === 3 ? "I am warm." : n === 4 ? "Don't jinx it." : n < 8 ? "Hot hand." : n < 10 ? "Nobody talk to me." : n < 15 ? "I am unconscious." : n < 20 ? "This is unfair." : n < 25 ? "Is this legal?" : "Build the statue.";
  /* What a miss sounds like. The higher the fall, the louder */
  const OUCH = [[1, ["One. You had one.", "That was a spark, not a fire.", "A run of 1 is called a pick."]], [4, ["{who} did this to you.", "It was fun while it lasted. It lasted {n}.", "Somewhere {who} feels nothing.", "The group chat does not need to know."]], [9, ["{n} in a row and then {who}.", "The flame went out. {who} was holding the bucket.", "You had {n}. Had.", "Delete the screenshot of the {n}."]], [999, ["{n} in a row. Gone. Flags are at half mast.", "They will tell stories about the {n}.", "The statue people called. They stopped working.", "It took {n} hits to climb up here and one {who} to fall off."]]];
  const OUCH0 = ["Still zero. At least you are consistent.", "Zero is a number too.", "{who} says hi.", "You cannot fall off the floor."];
  /* What the page says while the pick is on */
  const riding = (n, who, one) => n <= 0 ? "Everything starts with one." : n < 3 ? "Small run, big dreams." : n < 5 ? "You are warm. " + (one ? who + " has" : "The " + who + " have") + " the thermostat." : n < 10 ? "The whole place is watching " + (one ? "" : "the ") + who + "." : n < 15 ? "Nobody breathe." : n < 20 ? "Cancel your plans. Hold the remote." : "They stopped the presses for this one.";
  const tier = n => n <= 0 ? 0 : n < 3 ? 1 : n < 5 ? 2 : n < 10 ? 3 : n < 15 ? 4 : n < 25 ? 5 : 6, dot = t => /[.!?]$/.test(t) ? t : t + ".", begun_ = p => !!p && (!!p.now || Date.parse(p.starts) <= AR.now());
  const pickOf = (list, seed) => list[Math.floor(AR.rng("line " + seed)() * list.length)];
  const lastName = w => String(w || "").replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, "").split(" ").slice(1).join(" ") || String(w || "");
  const heat = n => n <= 0 ? 0 : n < 3 ? 1 : n < 5 ? 3 : n < 10 ? 7 : n < 15 ? 14 : n < 25 ? 30 : 100;                    /* how many days the sticker's flame would have to burn to be this hot */

  /* ---------- Penny ---------- */
  const penny = p => AR.rng("penny " + p.b + " " + p.l)() < .5 ? "a" : "b";                                                    /* her side of a line. Seeded by the line, so she never changes her mind */
  const sideBy = (k, p) => k === "penny" ? penny(p) : AR.rng("on " + k + " " + p.b + " " + p.l)() < .5 ? "a" : "b", runsNow = () => Object.fromEntries(AR.bots("streak", null, "day").map(r => [r.bot, r.points]));
  const wonBy = p => p.result === "hit" ? p.s : p.result === "miss" ? other(p.s) : null;
  const duel = () => { const done = (d && d.last || []).filter(p => p.result === "hit" || p.result === "miss"); return {done, you:done.filter(p => p.result === "hit").length, her:done.filter(p => penny(p) === wonBy(p)).length}; };

  /* ---------- a pick as a line, so the kit's words and art work for it ---------- */
  const lineOf = p => { const b = boards.find(x => x.id === p.b), l = b && [].concat(b.lines || [], b.more || []).find(x => x.id === p.l && x.label === p.label); return l || {id:p.l, league:p.league, starts:p.starts, kind:p.kind || "prop", who:p.who || p.label, what:p.what || "", label:p.label, line:p.line, a:p.s === "a" ? p.say : "", b:p.s === "b" ? p.say : "", teams:p.teams && p.teams[0] ? p.teams : null, game:p.game || "", pid:p.pid, now:p.now, result:null, off:null, card:p.t ? {t:p.t, n:p.num || "", pos:p.pos || "", last:[], avg:null} : null}; };
  const sideOf = (l, s) => h("span", "sk-side", AR.word(l, s), AR.mark(l, s));
  const stat = (l, n) => AR.stat(l.what || "", n);
  const pic = (l, name) => { const n = AR.pic(l, name ? lastName(l.who) : undefined); return n; };
  const dyed = (n, l) => { const v = AR.view(l); AR.dye(n, l.kind === "total" ? v.t[0] : v.mine || v.t[0], v.g, l.kind === "total" ? v.t[1] : undefined); if (l.kind === "total") n.classList.add("is-two"); return n; };

  /* ---------- the run ---------- */
  const number = n => { const s = document.createElementNS(KIN, "svg"), t = String(n), z = t.length === 1 ? 150 : t.length === 2 ? 122 : 86; s.setAttribute("viewBox", "0 0 200 170"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "sk-num");
    s.innerHTML = '<defs><linearGradient id="sk-ng" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#EAF0FF"/><stop offset="1" stop-color="#A9BAFF"/></linearGradient></defs>' + [["#EAF0FF", 26], ["#0A1440", 17], ["url(#sk-ng)", 0]].map(([c, w]) => '<text x="' + (t.length === 1 ? 96 : 97) + '" y="' + (85 + z * .36) + '" font-size="' + z + '" text-anchor="middle" fill="' + c + '"' + (w ? ' stroke="' + c + '" stroke-width="' + w + '" stroke-linejoin="round"' : "") + "></text>").join("");
    s.querySelectorAll("text").forEach(x => { x.textContent = t; }); return s; };
  const dare = AR.dare();
  function dared(n, zero){
    const s = $("s-dare"), won = dare && d && d.best > dare.score, left = dare ? dare.score - n : 0; s.hidden = !dare; $("s-run").classList.toggle("is-dared", !!dare && !zero); if (!dare) return;
    s.replaceChildren(STK.flame(heat(dare.score)), won ? h("span", null, el("b", null, "You beat " + dare.name + "."), " " + dare.score + " was not enough.") : left === 0 ? h("span", null, el("b", null, "You and " + dare.name + " are even."), " One more.") : h("span", null, el("b", null, dare.name + " hit " + dare.score + " in a row."), n > 0 ? " " + (left + 1) + " to go." : " Beat it."));
  }
  function paintRun(n){
    const box = $("s-fire"); shown = n; document.body.dataset.tier = tier(n); box.classList.toggle("is-out", n <= 0); box.dataset.h = heat(n);
    const fl = STK.flame(heat(n)), dots = h("span", "sk-embers", ...Array.from({length:n > 0 ? Math.min(12, 3 + n) : 0}, (_, i) => { const x = el("i"); x.style.setProperty("--x", (AR.rng("ember" + i)() * 130 - 65).toFixed(0) + "px"); x.style.setProperty("--t", (-i * .43).toFixed(2) + "s"); x.style.setProperty("--z", (.6 + AR.rng("size" + i)() * .8).toFixed(2)); return x; }));
    $("s-flame").replaceChildren(el("span", "sk-fire__glow"), fl, dots); $("s-num").replaceChildren(number(n));
    const zero = n <= 0 && d && !d.live && d.last && d.last[0] && d.last[0].result === "miss"; dared(n, zero);
    $("s-h1").replaceChildren(el("span", "sr", "Your streak: " + n + " "), zero ? "Back to zero" : "In a row"); const on = !zero && d && begun_(d.live); $("s-say").textContent = zero ? ouch(d.last[0], before(d.last, 0)) : on ? d.live.kind === "total" ? riding(n, "both teams").replace("The both", "Both").replace("the both", "both") : riding(n, lastName(d.live.who), d.live.kind !== "spread") : say(n);
    fill("s-ladder", STEPS.map(([k, name, badge], i) => { const got = d && d.best >= k, on = n >= k, next = n < k && (i === 0 || n >= STEPS[i - 1][0]), li = h("li", (on ? "is-on" : "") + (got ? " is-got" : "") + (next ? " is-next" : ""), h("span", "sk-step__a", badge ? STK.badge(badge, got) : i === 0 ? STK.flame(on || got ? 3 : 0) : [null, null, null, STK.crown, STK.trophy, () => STK.level(10)][i]()), el("b", "n", String(k)), el("span", "sr", name + (on ? ", done" : got ? ", done before" : "")));
      const from = i ? STEPS[i - 1][0] : 0; li.style.setProperty("--f", Math.max(0, Math.min(1, (n - from) / (k - from))) * 100 + "%"); return li; }));
    const nx = STEPS.find(x => n < x[0]); if (nx && n > 0 && !zero && !on){ $("s-say").append(" "); $("s-say").append(el("b", null, (nx[0] - n) + " more: " + nx[1] + ".")); }
  }
  function sides(){
    const x = duel(), best = $("s-best"), vs = $("s-vs"), fresh = !d.blind && !d.best && !x.you && !x.her;      /* a first visit: words that ask for something, not three zeros */
    best.replaceChildren(h("span", "sk-chip__p", STK.crown()), fresh ? "" : el("b", "n", d.blind ? "?" : String(d.best || 0)), el("small", null, fresh ? "No best yet" : "Best run")); best.classList.toggle("is-new", fresh); vs.classList.toggle("is-new", fresh);
    vs.replaceChildren(h("span", "sk-chip__p", AR.botFace("penny", x.her < x.you ? "sad" : "happy")), fresh ? "" : h("b", "n", d.blind ? "?" : String(x.you), el("i", null, ":"), d.blind ? "?" : String(x.her)), " ", el("small", null, fresh ? "Beat Penny" : "vs Penny")); vs.setAttribute("aria-label", (fresh ? "Beat Penny" : (d.blind ? "?:?" : x.you + ":" + x.her) + " vs Penny") + ". Who is Penny?");
  }
  const before = (list, i) => { const p = list[i + 1]; return p && p.run ? p.run : 0; };
  const ouch = (p, was) => pickOf(was > 0 ? OUCH.find(x => was <= x[0])[1] : OUCH0, p.id + p.b).replace("{who}", p.kind === "prop" ? lastName(p.who) : p.kind === "spread" ? "The " + p.who : "That game").replace(/\{n\}/g, was);

  /* the run falls and breaks: six pieces of the same number, each cut out with its own shape */
  const CUTS = ["0 0,48% 0,38% 34%,0 44%", "48% 0,100% 0,100% 30%,62% 42%,38% 34%", "0 44%,38% 34%,50% 58%,22% 72%,0 66%", "38% 34%,62% 42%,100% 30%,100% 62%,66% 66%,50% 58%", "0 66%,22% 72%,50% 58%,46% 100%,0 100%", "50% 58%,66% 66%,100% 62%,100% 100%,46% 100%"];
  async function shatter(n){
    const box = $("s-num"); if (calm() || !box.animate) return; const one = box.firstChild; await one.animate([{transform:"none"}, {transform:"translateX(-7px) rotate(-4deg)"}, {transform:"translateX(8px) rotate(4deg)"}, {transform:"translateX(-7px) rotate(-3deg)"}, {transform:"translateX(5px) rotate(3deg)"}, {transform:"none"}], {duration:430, iterations:2}).finished.catch(() => {});
    buzz([30, 40, 90]); one.style.visibility = "hidden"; const parts = CUTS.map(c => { const s = h("span", "sk-shard", number(n)); s.style.clipPath = "polygon(" + c + ")"; box.append(s); return s; }), away = [[-46, -70, -50], [50, -84, 44], [-84, 20, -80], [88, 6, 76], [-40, 60, -34], [44, 66, 50]];
    $("s-flame").classList.add("is-dying");
    await Promise.all(parts.map((s, i) => s.animate([{transform:"none", opacity:1}, {transform:`translate(${away[i][0] * .7}px,${away[i][1] * .7}px) rotate(${away[i][2] * .4}deg)`, opacity:1, offset:.24, easing:"cubic-bezier(.5,0,.9,.6)"}, {transform:`translate(${away[i][0] * 1.5}px,${420 + i * 26}px) rotate(${away[i][2] * 3}deg)`, opacity:0}], {duration:1150 + i * 40, easing:"ease-out", fill:"forwards"}).finished.catch(() => {})));
    parts.forEach(s => s.remove()); $("s-flame").classList.remove("is-dying");
  }
  const buzz = x => { const u = navigator.userActivation; if (!u || u.hasBeenActive) AR.buzz(x); };      /* a page that was just opened may not buzz yet, and Chrome complains about it */
  const pop = (n, cls, ms) => { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); setTimeout(() => n.classList.remove(cls), ms); };
  const upTop = () => { const r = $("s-run").getBoundingClientRect(); if (r.top < -60 || r.top > innerHeight * .5) $("s-run").scrollIntoView({behavior:calm() ? "auto" : "smooth", block:"start"}); };

  /* what happens when a pick is over. p: the newest result, not seen on this device yet */
  async function moment(p){
    playing = true; const was = before(d.last, 0); S.set("streak_seen", p.id); result = p;
    try {
      if (p.result === "hit"){ paintRun(p.run - 1); play(); upTop(); await wait(calm() ? 0 : 620); paintRun(p.run); pop($("s-fire"), "is-jump", 1000); AR.confetti(70 + 14 * Math.min(14, p.run), ["#FFD25E", "#FF8A2B", "#FFFFFF", "#EAF0FF", "#45E7A2"]); buzz([18, 40, 30]);
        const step = STEPS.find(x => x[0] === p.run); if (step){ await wait(calm() ? 200 : 1250); await AR.boom({title:step[1], text:p.run + " in a row." + (step[2] ? " That is a badge." : " Keep going."), art:[step[2] ? STK.badge(step[2], true) : STK.flame(heat(p.run))], confetti:150, ms:2600}); if (step[2]) seenBadge(step[2]); } }
      else if (p.result === "miss"){ paintRun(was); $("s-h1").textContent = "In a row"; $("s-say").textContent = "Uh oh."; play(); upTop(); await wait(calm() ? 0 : 500); if (was > 0) await shatter(was); paintRun(0); pop($("s-fire"), "is-thud", 700); if (was >= 5){ await wait(calm() ? 200 : 900); await AR.boom({title:was + " to 0", text:ouch(p, was), art:[STK.guy("dead", "you", "cap")], confetti:0, ms:2800}); } }
      else { paintRun(d.run); play(); }
    } finally { playing = false; rest(); }
  }
  async function seenBadge(k){ try { const me = await AR.arcade("me"); if ((me["new"] || []).length && me["new"].every(b => b.k === k)) await AR.arcade("me", {seen:true}); } catch (_) {} }

  /* ---------- the deck ---------- */
  /* The soonest first. In the same hour a game's best lines come before its extra ones, and the games take turns, so it is not one team ten times */
  function build(){
    if (!S.get("streak_league") && !count(league)) league = "all"; const open = []; boards.forEach(b => ["lines", "more"].forEach((k, w) => (b[k] || []).forEach((l, i) => { if (!AR.shut_(l) && (league === "all" || (l.league || b.league) === league) && !(d && d.live && d.live.b === b.id && d.live.l === l.id)) open.push({b:b.id, l, w, i, t:Math.floor(Date.parse(l.starts) / 36e5)}); })));
    const turn = new Map(); open.sort((x, y) => x.t - y.t || x.w - y.w || x.i - y.i).forEach(x => { const team = x.l.kind !== "prop", k = x.t + x.l.game + team, n = turn.get(k) || 0; turn.set(k, n + 1); x.n = team ? n * 5 + 3.5 : n; }); open.sort((x, y) => x.t - y.t || x.n - y.n || x.w - y.w || x.i - y.i);      /* a man first, a team line after every fourth */
    const was = deck[at]; deck = open; at = was ? Math.max(0, deck.findIndex(x => x.b === was.b && x.l.id === was.l.id)) : 0;
  }
  const count = g => boards.reduce((n, b) => n + [].concat(b.lines || [], b.more || []).filter(l => !AR.shut_(l) && (g === "all" || (l.league || b.league) === g)).length, 0);
  const span = m => m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + m % 60 + " min" : ""), soon = iso => { const m = Math.ceil((Date.parse(iso) - AR.now()) / 6e4); return m < 1 ? "Starts now" : m < 600 ? "Starts in " + span(m) : AR.near(iso); };
  const ticks = (cls, iso, f) => { const n = el("span", cls, f(iso)); n.dataset.at = iso; n.tick = () => { const t = f(iso); if (n.textContent !== t) n.textContent = t; }; return n; };      /* words with a clock in them go on while the page is open */

  function card(x, z){
    const l = x.l, v = AR.view(l), last = l.card && l.card.last || [], ups = last.filter(q => q.v > l.line).length, c = dyed(h("article", "sk-card" + (last.length ? "" : " is-plain")), l); c.dataset.z = z; if (z) c.setAttribute("aria-hidden", "true");
    const scene = h("span", "sk-scene", v.g === "nba" ? ART.court() : ART.field({ends:v.mine ? ART.team(v.mine, v.g).city : "EXILE"}), el("i", "sk-wash"), pic(l, true)); scene.dataset.t = l.kind === "total" ? "" : v.mine;
    const top = btn("", "sk-card__top", () => { if (c.dataset.moved !== "1") AR.peek(l, {pick:(q, s) => take(x, s, c)}); }); top.append(scene, h("span", "sk-card__tag", v.tag), h("span", "sk-card__when", ico("clock"), ticks("", l.starts, soon))); AR.spoken(top, l.label + ", " + (l.kind === "spread" ? "" : l.line + ". ") + l.game + ", " + AR.whenZ(l.starts) + ". See more");
    const mid = h("div", "sk-card__mid", h("div", "sk-card__who", el("span", "sk-card__first", v.first), AR.big("sk-card__name", v.last), el("span", "sk-card__vs", v.vs && v.vs !== v.last ? v.vs + " · " + v.at : v.at), h("span", "sk-card__line", v.pre ? el("span", null, v.pre) : null, el("b", null, v.num), v.stat && !v.pre ? el("span", null, v.stat) : null)), last.length ? h("div", "sk-card__form", AR.bars(last.map(q => ({v:q.v, o:String(q.o).replace("@", "")})), l.line), el("small", null, "Over in " + ups + " of his last " + last.length)) : null);
    const go = h("div", "sk-card__go", ...["a", "b"].map(s => { const b = btn("", "kb kb--xl", () => take(x, s, c)); b.append(AR.word(l, s), AR.mark(l, s)); b.dataset.s = s; b.setAttribute("aria-label", l.label + ". " + l[s]); return b; }));
    c.append(top, mid, go, h("span", "sk-stamp sk-stamp--skip", "Skip")); if (z) c.querySelectorAll("button").forEach(b => { b.tabIndex = -1; }); else drag(c); return c;
  }
  /* A card leaves on a swipe either way. Up and down still scrolls the page */
  function drag(c){
    let x0 = 0, y0 = 0, id = null, dx = 0, t0 = 0, on = false;
    c.addEventListener("pointerdown", e => { if (busy || (e.button && e.pointerType === "mouse")) return; x0 = e.clientX; y0 = e.clientY; id = e.pointerId; dx = 0; t0 = performance.now(); on = false; c.dataset.moved = ""; });
    c.addEventListener("pointermove", e => { if (e.pointerId !== id) return; const mx = e.clientX - x0, my = e.clientY - y0; if (!on){ if (Math.abs(mx) < 9 || Math.abs(mx) < Math.abs(my)) return; on = true; c.dataset.moved = "1"; c.classList.add("is-held"); try { c.setPointerCapture(id); } catch (_) {} } dx = mx; c.style.transform = `translate(${dx}px,${Math.abs(dx) * .05}px) rotate(${dx * .045}deg)`; c.style.setProperty("--skip", Math.min(1, Math.abs(dx) / 90)); });
    const up = e => { if (e.pointerId !== id) return; id = null; if (!on) return; const fast = Math.abs(dx) / Math.max(1, performance.now() - t0) > .55; c.classList.remove("is-held"); setTimeout(() => { c.dataset.moved = ""; }, 60); if (e.type !== "pointercancel" && (Math.abs(dx) > 92 || (fast && Math.abs(dx) > 34))) skip(dx < 0 ? -1 : 1); else { c.style.transform = ""; c.style.setProperty("--skip", 0); } };
    c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up); c.addEventListener("dragstart", e => e.preventDefault());
  }
  /* the keyboard stays on the deck: whoever stood on Over stands on the next Over */
  const keep = c => { const f = document.activeElement, had = c && c.contains(f), side = had && f.dataset.s; return box => { const n = had && box.querySelector('[data-z="0"] ' + (side ? '.kb[data-s="' + side + '"]' : ".sk-card__top")); if (n) n.focus({preventScroll:true}); }; };
  function skip(dir){
    if (busy || deck.length < 2) return; const box = document.querySelector(".sk-deck"), c = box && box.querySelector('[data-z="0"]'); if (!c) return; const held = keep(c); at = (at + 1) % deck.length; AR.buzz(8);
    if (!calm() && c.animate){ const n = c, from = n.style.transform || "none"; n.dataset.z = "x"; n.style.pointerEvents = "none"; n.style.setProperty("--skip", 1); n.animate([{transform:from}, {transform:`translate(${dir * Math.min(720, innerWidth * .95 + 60)}px,-30px) rotate(${dir * 24}deg)`}], {duration:360, easing:"cubic-bezier(.4,0,.8,.7)", fill:"forwards"}).finished.catch(() => {}).then(() => n.remove()); } else c.remove();
    box.querySelectorAll("[data-z]").forEach(n => { if (n.dataset.z === "x") return; const z = Number(n.dataset.z) - 1; n.dataset.z = z; if (!z){ n.removeAttribute("aria-hidden"); n.querySelectorAll("button").forEach(b => { b.tabIndex = 0; }); drag(n); } }); if (deck.length > 2) box.prepend(card(deck[(at + 2) % deck.length], 2)); held(box); told();
  }
  function back(){
    if (busy || deck.length < 2) return; const box = document.querySelector(".sk-deck"); if (!box) return; const held = keep(box.querySelector('[data-z="0"]')); at = (at - 1 + deck.length) % deck.length; AR.buzz(8); const n = card(deck[at], 0);
    box.querySelectorAll("[data-z]").forEach(q => { if (q.dataset.z === "x") return; const z = Number(q.dataset.z) + 1; if (z > 2){ q.remove(); return; } q.dataset.z = z; q.style.transform = ""; q.setAttribute("aria-hidden", "true"); q.querySelectorAll("button").forEach(b => { b.tabIndex = -1; }); }); box.append(n); if (!calm() && n.animate) n.animate([{transform:"translate(-110%,-20px) rotate(-18deg)"}, {transform:"none"}], {duration:320, easing:"cubic-bezier(.2,.8,.3,1)"}); held(box); told();
  }
  const told = () => { const x = deck[at], n = $("s-at"); if (n) n.textContent = (at + 1) + " of " + deck.length; if (x) $("s-live").textContent = x.l.label + ", " + (x.l.kind === "spread" ? "" : x.l.line) + ". " + x.l.game + "."; };

  async function take(x, s, c){
    if (busy) return; if (AR.shut_(x.l)){ EX.toast("He already started. Here is the next one."); build(); play(); return; } busy = true; AR.buzz([14, 30, 22]); AR.snd("stamp"); const t0 = performance.now(); let z = null;
    if (c){ z = h("span", "sk-stamp sk-stamp--take is-" + s, AR.word(x.l, s), AR.mark(x.l, s)); z.setAttribute("aria-hidden", "true"); c.append(z); c.classList.add("is-on"); c.querySelectorAll(".kb").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.s === s))); }
    try {
      const name = S.get("ko_name"), r = await AR.arcade("streak_pick", Object.assign({b:x.b, l:x.l.id, s}, name ? {name} : {})); await wait(calm() ? 0 : Math.max(0, 520 - (performance.now() - t0))); if (c && !calm() && c.animate && c.isConnected){ AR.snd("fly"); await c.animate([{transform:"none"}, {transform:"translate(" + (s === "a" ? -115 : 115) + "%,-34px) rotate(" + (s === "a" ? -17 : 17) + "deg)"}], {duration:230, easing:"cubic-bezier(.5,0,.9,.5)", fill:"forwards"}).finished.catch(() => {}); } d = Object.assign({}, d, r); swap = false; result = null; fresh = Date.now(); busy = false; S.set("streak_seen", r.last && r.last[0] ? r.last[0].id : "0"); draw(true);
      const bar = document.querySelector(".sk-livecard h2"); if (bar){ bar.tabIndex = -1; bar.focus({preventScroll:true}); const b = $("s-play").getBoundingClientRect(); if (b.top < 0 || b.top > innerHeight * .7) $("s-play").scrollIntoView({behavior:calm() ? "auto" : "smooth", block:"start"}); }
      const got = r.badges || []; if (got.length){ await wait(calm() ? 0 : 1900); await AR.boom({title:got[0].name, text:got[0].text, art:got.slice(0, 3).map(b => STK.badge(b.k, true)), ms:2400}); }
    } catch (e) { busy = false; if (z) z.remove(); if (c){ c.classList.remove("is-on"); c.querySelectorAll(".kb").forEach(b => b.removeAttribute("aria-pressed")); } EX.toast(e.message, true); load(true); }
  }

  /* ---------- the middle of the page: a result, the live pick, or the deck ---------- */
  function play(flip){
    const box = $("s-play"); clearFly(); box.setAttribute("aria-label", d && d.live && !swap ? "Your live pick" : "Your next pick");
    if (oops) return fill(box, h("div", "pan none", STK.empty("oops"), el("h2", null, "Well, that did not load"), el("p", null, oops), h("div", "actions", btn("Try again", "btn is-go", () => { oops = ""; load(true); }))));
    if (result && !(d.live && !swap && result.result === "void")) return fill(box, over(result)); if (d.live && !swap) return fill(box, liveCard(d.live, flip));
    const bar = h("div", "sk-bar", AR.leagues(league, k => { league = k; S.set("streak_league", k); deck = []; at = 0; build(); play(); }, ALL), h("span", "sk-bar__n", el("b", "n", AR.num(count(league))), el("small", null, count(league) === 1 ? "line up" : "lines up")));
    const kids = [bar]; if (swap && d.live){ const l = lineOf(d.live), v = AR.view(l); kids.unshift(dyed(h("div", "sk-swap", h("span", "sk-swap__p", pic(l)), h("span", "sk-swap__t", el("small", null, "Your pick right now"), el("b", null, v.last), el("small", null, d.live.say + " " + stat(l))), btn("Keep it", "btn btn--small", () => { swap = false; play(); })), l)); }
    if (!deck.length){ const g = league === "nfl" ? "NFL" : "NBA", has = league !== "all" && count("all") > 0; const men = has ? [] : [...new Map(boards.flatMap(b => (b.lines || []).map(l => Object.assign({}, l, {league:l.league || b.league}))).filter(l => l.kind === "prop" && l.card).map(l => [l.card.pid || l.label, AR.view(l)])).values()].slice(0, 7), line = men.length > 3 ? h("span", "dusk__r", ...men.map(v => h("i", "", ART.jersey(v.mine, v.no, v.g)))) : ""; if (line) line.setAttribute("aria-hidden", "true"); kids.push(h("div", "pan none" + (has ? "" : " is-dusk"), line, STK.empty("games"), el("h2", null, has ? "No " + g + " lines right now" : "The books are asleep"), el("p", null, has ? (AR.off(league) ? AR.off(league) + " " : "") + "The other league is wide awake." : (AR.rest() || "New ones come up " + AR.near(((t) => new Date(t - AR.now() > 864e5 ? t - 864e5 : t).toISOString())(Date.parse(AR.nextDay()) + 6 * 36e5), true) + ".") + " Penny never sleeps. Beat her while you wait."), h("div", "actions", has ? btn("Show all lines", "btn is-go", () => { league = "all"; S.set("streak_league", "all"); build(); play(); }) : Object.assign(h("a", "btn is-go btn--loud", "Fight Penny"), {href:"/duel"})))); return fill(box, kids); }
    const stack = h("div", "sk-deck", ...[2, 1, 0].filter(i => i < deck.length).map(i => card(deck[(at + i) % deck.length], i))), b = AR.btnIco("back", "", "btn btn--ghost sk-back", back), k = btn("Skip", "btn btn--ghost sk-skip", () => skip(1)); b.setAttribute("aria-label", "The one before"); k.append(ico("next")); const n = el("span", "sk-at n", (at + 1) + " of " + deck.length); n.id = "s-at"; b.disabled = k.disabled = deck.length < 2;
    kids.push(stack, h("div", "sk-ctl", b, k, n)); fill(box, kids);
  }
  const clearFly = () => document.querySelectorAll('.sk-deck [data-z="x"]').forEach(n => n.remove());

  /* how much of the game is over, from a clock like "4:10 - 3rd" */
  const share = (c, g) => { const m = /(\d+):(\d+)\D+(\d)/.exec(c || ""), q = g === "nba" ? 12 : 15; return /half/i.test(c) ? .5 : /OT/.test(c) ? .97 : m ? Math.min(.99, ((m[3] - 1) * q + q - m[1] - m[2] / 60) / (4 * q)) : /^End.*(\d)/.test(c) ? RegExp.$1 / 4 : 0; };
  /* when the next pick opens: a football game takes about 3 h 10, a basketball game 2 h 25 */
  const nextIn = p => { const n = p.now, len = p.league === "nba" ? 145 : 190, end = n && n.state === "in" ? AR.now() + (1 - share(n.clock, p.league)) * len * 6e4 : Date.parse(p.starts) + len * 6e4; return new Date(end).toISOString(); }, until = iso => { const m = Math.ceil((Date.parse(iso) - AR.now()) / 3e5) * 5; return m < 5 ? "Next pick any minute now" : "Next pick in " + span(m); };

  /* the pick while it is live. The number now against the line, and how likely it is */
  function liveCard(p, flip){
    const l = lineOf(p), v = AR.view(l), n = p.now, on = !!n && n.state === "in", post = !!n && n.state === "post", begun = !!n || Date.parse(p.starts) <= AR.now(), run = d.run || 0, c = dyed(h("article", "sk-livecard" + (begun ? " is-begun" : "")), l), over_ = p.s === "a";
    const line = Number(p.line), has = !!n && n.v !== null && n.v !== undefined && l.kind !== "spread", need = Math.floor(line) + 1, room = Math.ceil(line) - 1, ch = n && n.p !== null && n.p !== undefined ? (over_ ? n.p : 1 - n.p) : null, score = n && /[A-Z]{2,4} \d+, [A-Z]{2,4} \d+/.test(n.text || "") ? n.text : "";
    c.append(h("div", "sk-lv__top", h("span", "sk-scene", v.g === "nba" ? ART.court() : ART.field({ends:v.mine ? ART.team(v.mine, v.g).city : "EXILE"}), el("i", "sk-wash"), pic(l, true)), h("div", "sk-lv__state", on ? h("span", "tag2 tag2--hit", el("i", "livedot"), EX.clockShort(n.clock)) : post ? h("span", "tag2", n.clock || "Final") : begun ? h("span", "tag2", ico("clock"), "Starting any minute") : (() => { const t = h("span", "tag2", ico("clock"), "Starts in "), b = el("b"); AR.count(b, p.starts, () => load(true)); t.append(b); return t; })(), score ? h("span", "tag2", el("b", null, score)) : null)));
    const cliff = h("h2", "sk-cliff", el("em", null, String(run + 1)), " or ", el("i", null, "0"), el("small", null, run > 0 ? "Hit it and you are on " + (run + 1) + ". Miss it and the " + run + (run === 1 ? " is gone." : " are gone.") + (STEPS.some(x => x[0] === run + 1) ? " " + STEPS.find(x => x[0] === run + 1)[1] + " is one hit away." : "") : "Hit it and you have a run.")); c.append(h("div", "sk-lv__in", cliff, h("div", "sk-lv__pick", h("div", null, AR.big("sk-card__name", l.kind === "total" ? v.t.join(" @ ") : l.who), el("small", null, (l.kind === "prop" ? (v.vs ? v.vs + ", " : "") + "" : "") + AR.whenZ(p.starts))), h("span", "sk-lv__side", AR.word(l, p.s), l.kind === "spread" ? null : el("b", null, String(p.line)), AR.mark(l, p.s)))));
    const inn = c.lastChild, told_ = (t, k) => { cliff.lastChild.className = "is-now" + (k || ""); cliff.lastChild.textContent = t; };      /* once it is on, the words next to the cliff say what is missing */
    if (begun && l.kind !== "spread"){ const now = has ? Number(n.v) : 0, max = Math.max(line * 1.45, now * 1.12, 1), done = over_ ? now >= need : post && now < line, dead = over_ ? post && now < need : now > line, m = h("span", "sk-meter" + (done ? " is-hit" : dead ? " is-miss" : ""), el("i"), el("u")); m.style.setProperty("--v", now / max * 100 + "%"); m.style.setProperty("--at", line / max * 100 + "%"); m.lastChild.dataset.line = p.line;
      const big = el("b", "n sk-lv__now", String(now)); const was = S.get("streak_now"); if (was && was.id === p.id && was.v < now) AR.roll(big, was.v, now); S.set("streak_now", {id:p.id, v:now});
      const word = done ? (over_ ? "That is a hit. Let it go final." : "He stayed under.") : dead ? (over_ ? "Not enough." : "That is over. It is over.") : over_ ? (need - now === 1 ? "1 more and it hits" : (need - now) + " more and it hits") : room - now <= 0 ? "One more and you are done" : "Room for " + (room - now) + " more";
      const gone = on ? share(n.clock, l.league) : post ? 1 : 0, pace = gone > .12 && gone < 1 ? Math.round(now / gone) : null, tm = h("span", "sk-time", el("i")); tm.style.setProperty("--v", gone * 100 + "%"); if (pace !== null && !done && !dead){ const g = el("s"); g.style.left = Math.min(98, pace / max * 100) + "%"; m.append(g); }
      inn.append(h("div", "sk-lv__race", h("div", "sk-lv__nums", h("span", "sk-lv__a", big, el("small", null, stat(l, now) + (on || post ? " so far" : ""))), ch !== null && !done && !dead ? h("span", "sk-lv__p", el("b", "n", AR.pct(ch)), el("small", null, "chance")) : null), m, on ? h("div", "sk-pace", tm, el("small", null, pace === null || done || dead ? Math.round(gone * 100) + "% of the game is gone" : "At this pace he ends on " + pace + (over_ === pace > line ? ". That does it." : ". That is " + (over_ ? "not enough." : "too much.")))) : null)); told_(has || !n ? word : "He is still on the bench", done ? " is-hit" : dead ? " is-miss" : ""); }
    else if (begun){ const m = h("span", "sk-meter sk-meter--p", el("i")); m.style.setProperty("--v", (ch === null ? 50 : ch * 100) + "%"); inn.append(h("div", "sk-lv__race", h("div", "sk-lv__nums", h("span", "sk-lv__a", el("b", "n sk-lv__now", ch === null ? "50%" : AR.pct(ch)), el("small", null, "chance right now")), score ? h("span", "sk-lv__p", el("b", "n", score.replace(/ (\d)/g, "\u00a0$1").replace(", ", " ")), el("small", null, "score")) : null), m)); told_((p.s === "a" ? "You need: " : "You do not want: ") + l.who + " " + l.what); }
    else { const last = l.card && l.card.last || []; if (last.length) inn.append(h("div", "sk-lv__form", AR.bars(last, l.line), el("small", null, "Over " + l.line + " in " + last.filter(q => q.v > l.line).length + " of his last " + last.length))); }
    /* who is on it with you, who is against you. lead: the side that would win right now */
    const runs = runsNow(), v0 = has ? Number(n.v) : null, lead = !begun ? "" : l.kind === "spread" ? (ch === null ? "" : ch >= .5 ? p.s : other(p.s)) : v0 > line ? "a" : post ? "b" : ch === null ? "" : (ch >= .5) === over_ ? "a" : "b", camp = sd => { const L = AR.bot.all.filter(b => sideBy(b.k, p) === sd), me = sd === p.s; return h("div", "sk-camp" + (lead === sd ? " is-up" : lead ? " is-down" : ""), el("b", null, AR.word(l, sd)), h("span", "sk-camp__f", me ? h("i", "is-me", STK.guy(lead && lead !== sd ? "panic" : "happy", "you", "cap"), el("em", null, String(run))) : null, ...L.map(b => { const i = h("i", "", AR.botFace(b.k, lead && lead !== sd ? "sad" : "happy"), el("em", null, String(runs[b.k] || 0))); if (flip && b.k === "penny" && !calm()) i.className = "is-flip"; return i; })), el("small", null, L.length ? (me ? "You, house bot" : "House bot") + (L.length > 1 ? "s " : " ") + AR.names(L.map(b => b.name), 5) : me ? "Only you. Brave" : "Nobody")); };
    inn.append(h("div", "sk-camps", camp("a"), camp("b")));
    const act = h("div", "sk-lv__go" + (begun ? "" : " has-flip")); if (!begun){ const f = btn("", "btn is-go sk-flip", () => { const q = $("s-duel"), b = q.querySelector(".kb"); AR.snd("flip"); q.scrollIntoView({block:"center", behavior:calm() ? "auto" : "smooth"}); if (b) b.focus({preventScroll:true}); }); f.append(h("span", "sk-flip__p", AR.botFace("penny")), "Kill time: flip Penny"); act.append(f); }      /* hours until he plays: the game for the wait is one tap away */
    if (!begun) act.append(AR.btnIco("swap", "Swap it", "btn", () => { swap = true; build(); play(); }));
    act.append(AR.shareBtn("Tell the chat", begun ? "btn is-go btn--wide" : "btn btn--ghost", {text:(run > 0 ? "My run of " + run + " is riding on " : "I start my streak with ") + AR.say(l, p.s) + ".", url:location.origin + "/streak"})); const put = AR.dare({k:"streak", say:(run > 0 ? "My run of " + run + " is riding on " : "I start my streak with ") + AR.say(l, p.s) + "."}); if (put) inn.append(put); inn.append(act); return c;
  }

  /* the pick when it is over */
  function over(p){
    const l = lineOf(p), v = AR.view(l), hit = p.result === "hit", gone = p.result === "void", n = p.now, got = n && n.v !== null && n.v !== undefined && l.kind !== "spread" ? n.v : null, her = penny(p) === wonBy(p), c = dyed(h("article", "sk-over is-" + p.result), l), was = before(d.last, 0);
    const what = got !== null ? (l.kind === "total" ? "They scored " + got + ". " : got + " " + stat(l, got) + ". ") + "You had " + p.say.toLowerCase() + "." : l.kind === "spread" ? "You said " + p.say.toLowerCase() + " to: " + p.label + "." : "You had " + p.say.toLowerCase() + " " + stat(l) + ".";
    if (!hit && !gone && was > 0){ const born = (d.last || []).find(q => q.run === 1), day = q => q ? AR.short(q.starts).split(" ")[0] : "?", cry = AR.bot.all[Math.floor(AR.rng("cry" + p.id)() * AR.bot.all.length)]; c.classList.add("is-rip");
      c.append(h("div", "sk-rip", h("span", "sk-rip__g", AR.botFace("nana", "sad"), AR.botFace("boomer", "sad")), h("div", "sk-rip__s", el("small", null, "Here lies"), el("b", "n", String(was)), el("em", null, "in a row"), el("small", null, born ? day(born) + " to " + day(p) : "Gone on " + day(p))), h("span", "sk-rip__g", AR.botFace("penny", "sad"), AR.botFace("sal", "sad"))),
        h("div", "sk-over__in", el("h2", null, l.kind === "prop" ? lastName(l.who) + " did it" : "Gone too soon"), el("p", "sub", what), el("p", "sk-rip__b", was >= (d.best || 0) ? "Your best run ever. It had a good life." : "Your best is still " + d.best + "."), h("p", "sk-over__pen", h("span", null, AR.botFace(cry.k, "sad")), "House bot " + cry.name + ": " + AR.botSay(cry.k, "rip" + p.id)),
          h("div", "sk-lv__go", btn(d.live ? "See your live pick" : "Start again", "btn is-go btn--loud", () => { result = null; build(); play(); }), shareRun("Share it", "btn btn--ghost", 0, was)))); return c; }
    c.append(h("span", "sk-scene", v.g === "nba" ? ART.court() : ART.field({ends:v.mine ? ART.team(v.mine, v.g).city : "EXILE"}), el("i", "sk-wash"), pic(l, true)), h("span", "sk-over__s", hit ? "Hit" : gone ? "No play" : "Miss"),
      h("div", "sk-over__in", el("h2", null, l.kind === "prop" ? l.who : l.kind === "total" ? v.t.join(" @ ") : l.who), el("p", "sub", gone ? dot(l.why || p.why || "That one does not count") + (p.run > 0 ? " Your run stays at " + p.run + "." : " Nothing lost.") : what), gone ? null : h("p", "sk-over__pen", h("span", null, AR.botFace("penny", her ? "happy" : "sad")), her ? (hit ? "Penny had it too. She is unbearable." : "Penny got it right. You lost to a coin.") : hit ? "Penny missed it. You beat a coin." : "Penny missed it too. Coin brain."),
        h("div", "sk-lv__go", btn(d.live ? "See your live pick" : hit ? "Next pick" : gone ? "Pick again" : "Start again", "btn is-go btn--loud", () => { result = null; build(); play(); }), hit && p.run > 1 ? shareRun("Show off", "btn btn--ghost", p.run) : null)));
    return c;
  }

  /* ---------- the rest: call the coin, the chain, who else is hot ---------- */
  function rest(){ if (!d) return; sides(); coin(); chain(); hot(); }
  /* While the pick is on, or while the books sleep: Penny flips, you call it. It never touches the real run */
  const C = Object.assign({run:0, best:0}, S.get("streak_coin")); let air = false;
  function coin(){
    const box = $("s-duel"); if (box.firstChild) return head(); const x = h("span", "sk-coin", h("span", "sk-coin__in", h("span", "sk-coin__f", AR.botFace("penny")), h("span", "sk-coin__b", el("i", null, "Tails")))), say_ = el("p", "sk-duel__t", C.run ? "You are on " + C.run + ". Keep calling." : "Call it in the air. How many in a row?"), num = el("b", "n", String(C.run)), top = el("b", "n", String(C.best)), fire = () => C.run ? STK.flame(heat(C.run)) : "", fl = h("span", "sk-toss__fl", fire()), bs = ["Heads", "Tails"].map((t, i) => btn(t, "kb kb--xl", () => call(i))); say_.setAttribute("role", "status");
    async function call(side){
      if (air) return; air = true; AR.buzz(10); AR.snd("flip"); const up = Math.random() < .5 ? 0 : 1, inn = x.firstChild; bs[side].classList.add("is-on"); bs.forEach(b => { b.disabled = true; }); say_.textContent = "Up she goes"; x.classList.remove("is-win", "is-lose");
      if (!calm() && inn.animate){ x.animate([{transform:"none"}, {transform:"translateY(-74px) scale(1.3)", offset:.45, easing:"ease-in"}, {transform:"none"}], {duration:820, easing:"ease-out"}); await inn.animate([{transform:inn.style.transform || "rotateX(0deg)"}, {transform:"rotateX(" + (1440 + up * 180) + "deg)"}], {duration:820, easing:"cubic-bezier(.2,.5,.5,1)"}).finished.catch(() => {}); } inn.style.transform = "rotateX(" + up * 180 + "deg)";
      const ok = up === side, was = C.run; C.run = ok ? was + 1 : 0; C.best = Math.max(C.best, C.run); S.set("streak_coin", C); x.classList.add(ok ? "is-win" : "is-lose"); num.textContent = C.run; top.textContent = C.best; pop(num, "is-in", 400); fl.replaceChildren(fire()); AR.snd(ok ? "coin" : "lose", {pitch:1 + Math.min(.8, was * .08)}); AR.buzz(ok ? 14 : [20, 40, 20]);
      say_.textContent = (up ? "Tails. " : "Heads. ") + (ok ? C.run === 1 ? "That is one." : C.run < 4 ? C.run + " in a row." : C.run < 7 ? C.run + " in a row. She is getting nervous." : C.run + " in a row. Are you a coin too?" : was > 2 ? was + " in a row, beaten by a coin." : "She does not even have hands."); if (ok && C.run >= 5) AR.confetti(20 + C.run * 6); bs.forEach(b => { b.disabled = false; b.classList.remove("is-on"); }); bs[side].focus({preventScroll:true}); air = false;
    }
    fill(box, h("div", "sk-duel__h", el("h2"), el("small")), h("div", "sk-toss", h("span", "sk-toss__n", num, el("small", null, "in a row")), x, h("span", "sk-toss__n", top, el("small", null, "best")), fl), say_, h("div", "sk-card__go", ...bs)); box.hidden = false; head();
  }
  function head(){ const [t, s] = document.querySelector(".sk-duel__h").children, x = duel(), p = d.live, wait = p && !swap; t.replaceChildren(wait ? ticks("", nextIn(p), until) : "Call the coin"); s.textContent = wait || !deck.length ? "Until then: call the coin. Just for fun." : "On real lines it is you " + x.you + ", Penny " + x.her + "."; $("s-duel").classList.toggle("is-first", !!wait || !deck.length); }
  const RING = {hit:["#9DFBD5", "#16B978", "#0A7A4F"], miss:["#FF9583", "#F2402C", "#8E1409"], "void":["#D5DEFF", "#8EA4FF", "#4A5FC8"], ghost:["rgba(178,196,255,.34)", "rgba(178,196,255,.2)", "rgba(178,196,255,0)"]};
  /* One link of the chain, drawn: a thick ring with light on it. A miss has a gap, that is where the chain broke */
  const ring = k => { const s = document.createElementNS(KIN, "svg"), [a, b, c] = RING[k], cut = k === "miss" ? ' pathLength="100" stroke-dasharray="13 9 78 0" stroke-dashoffset="0"' : k === "ghost" ? ' stroke-dasharray="7 9"' : "", r = (w, f, o, y) => '<rect x="8" y="' + (8 + (y || 0)) + '" width="72" height="66" rx="28" fill="none" stroke="' + f + '" stroke-width="' + w + '" stroke-linecap="round"' + (o ? ' opacity="' + o + '"' : "") + cut + "/>"; s.setAttribute("viewBox", "0 0 88 86"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "sk-ring"); s.innerHTML = k === "ghost" ? r(6, a) : r(13, "#0A1440", 0, 1.5) + r(9.500, c, 0, 2) + r(8.500, b) + '<path d="M17 30Q19 13 38 12.500" fill="none" stroke="' + a + '" stroke-width="3.400" stroke-linecap="round"/>'; return s; };
  function chain(){
    const last = d.last || [], hits = last.filter(p => p.result === "hit").length, kids = last.map((p, i) => { const l = lineOf(p), b = btn("", "sk-link is-" + p.result, () => detail(p, i)); b.append(ring(p.result), h("span", "sk-link__p", l.kind === "total" ? ART.mark(AR.view(l).t[0], l.league) : pic(l).firstChild), el("b", "n", p.result === "void" ? "·" : String(p.run || 0))); b.setAttribute("aria-label", (p.result === "hit" ? "Hit: " : p.result === "miss" ? "Miss: " : "Did not count: ") + p.label + ", " + p.say + ". Run after it: " + (p.run || 0)); return b; });
    while (kids.length < 7) kids.push(h("span", "sk-link is-ghost", ring("ghost"), el("b", "n", "")));
    fill("s-past", h("div", "hd", el("h2", null, last.length ? "Your last " + (last.length === 1 ? "pick" : last.length) : "Your chain"), last.length ? el("span", "sk-past__n", hits + " hit, " + last.filter(p => p.result === "miss").length + " missed") : null), Object.assign(h("div", "rail sk-chain" + (last.length ? "" : " is-new"), ...kids), last.length ? {} : {tabIndex:0, role:"group", ariaLabel:"Your chain"}), last.length ? h("div", "sk-past__go", shareRun(d.run > 0 ? "Share your " + d.run : "Share your zero", "btn", d.run)) : el("p", "sk-past__t", "Every hit is a new link. A miss breaks it."));
  }
  function detail(p, i){
    const l = lineOf(p), n = p.now, got = n && n.v !== null && n.v !== undefined && l.kind !== "spread" ? n.v : null, her = penny(p), won = wonBy(p), a = AR.art(l, "peek kart", l.kind === "prop" && l.card ? lastName(l.who) : ""), pid = l.pid || p.pid;
    AR.sheet(p.who || p.label, a, h("p", "tags", h("span", "tag2 " + (p.result === "hit" ? "tag2--hit" : p.result === "miss" ? "tag2--red" : ""), p.result === "hit" ? ico("check") : p.result === "miss" ? ico("x") : null, p.result === "hit" ? "Hit" : p.result === "miss" ? "Miss" : "Did not count"), h("span", "tag2", p.say + (l.kind === "spread" ? "" : " " + stat(l)))),
      h("ul", "facts", h("li", null, el("b", null, got !== null ? String(got) : p.result === "void" ? "·" : p.result === "hit" ? "Yes" : "No"), got !== null ? "in the end" : "the result"), h("li", null, el("b", null, l.kind === "spread" ? "·" : String(p.line)), "the line"), h("li", null, el("b", null, String(p.run || 0)), "your run after")),
      el("p", "sub", (p.game ? p.game + ", " : "") + AR.when(p.starts) + "." + (p.result === "miss" && before(d.last, i) > 0 ? " It ended a run of " + before(d.last, i) + "." : "")), h("div", "sk-pen", h("span", "sk-pen__f", AR.botFace("penny", won && her !== won ? "sad" : "happy")), h("span", "sk-pen__t", el("b", null, "Penny flipped " + AR.word(l, her).toLowerCase()), el("small", null, !won ? "Nobody won this one." : her === won ? (p.result === "hit" ? "She had it too." : "She had it. You did not. She is a coin.") : p.result === "hit" ? "She missed it." : "She missed it too."))),
      pid ? Object.assign(h("a", "btn btn--wide", "Everything about " + (p.who || "him")), {href:"/player?id=" + encodeURIComponent(pid) + "&league=" + p.league}) : null);
  }
  function hot(){
    const real = (d.ranks || []).filter(r => !r.me).length > 0; let rows = real ? d.ranks.slice() : AR.placed(AR.bots("streak", null, "week").concat(d.best > 0 ? [{id:"me", me:true, name:"You", points:d.best, extra:d.run ? "On " + d.run + " now" : ""}] : []).sort((a, b) => b.points - a.points));
    const mine = rows.find(r => r.me); rows = rows.slice(0, 5); if (mine && !rows.includes(mine)) rows[4] = mine; const a = h("a", null, "All ranks", ico("next")); a.href = "/ranks?game=streak&span=week"; fill("s-top", h("div", "hd", el("h2", null, "Hottest this week"), a), h("ol", "rowz", ...rows.map(r => h("li", "rw" + (r.me ? " is-me" : ""), el("span", "rw__k", String(r.rank)), r.bot ? h("span", "guy", AR.botFace(r.bot)) : AR.guy(r), h("span", null, r.me ? "You" : r.name, el("small", null, [r.bot ? "House bot" : "", r.extra].filter(Boolean).join(". "))), el("b", "rw__v", String(r.points))))));
  }

  /* ---------- the picture for the group chat: a number too big for the frame ---------- */
  async function poster(n, was){
    const W = 1080, c = el("canvas"), x = c.getContext("2d"); c.width = c.height = W; await Promise.all(["italic 900 100px Saira", "600 40px Sora"].map(f => document.fonts.load(f))); const cold = n <= 0, blue = n >= 10, g = x.createRadialGradient(W / 2, 520, 40, W / 2, 560, 900);
    (cold ? ["#3148C9", "#14217F", "#070D35"] : blue ? ["#7E6BFF", "#2A35C9", "#070D35"] : ["#FFB03A", "#E2531B", "#3A0E2E"]).forEach((k, i) => g.addColorStop([0, .46, 1][i], k)); x.fillStyle = g; x.fillRect(0, 0, W, W);
    x.save(); x.globalAlpha = .09; x.fillStyle = "#fff"; for (let i = 0; i < 16; i++){ x.save(); x.translate(W / 2, 560); x.rotate(i / 16 * Math.PI * 2); x.beginPath(); x.moveTo(0, 0); x.lineTo(-90, -1200); x.lineTo(90, -1200); x.fill(); x.restore(); } x.restore();
    try { const im = await STK.image(STK.flame(cold ? 1 : heat(n)), 1400), w = cold ? 700 : 1560, k = w * im.height / im.width; x.save(); if (cold) x.globalAlpha = .22; x.drawImage(im, W / 2 - w / 2 + 8, cold ? 40 : -300, w, k); x.restore(); } catch (_) {}
    const t = String(cold && was ? was : n), z = t.length === 1 ? 1240 : t.length === 2 ? 900 : 620, cy = 455 + z * .36, mx = W / 2 - z * .02;
    const digits = () => { x.save(); x.translate(W / 2, 455); x.rotate(-.07); x.translate(-W / 2, -455); x.textAlign = "center"; x.font = "italic 900 " + z + "px Saira"; x.lineJoin = "round"; x.shadowColor = "rgba(3,6,34,.6)"; x.shadowBlur = 60; x.shadowOffsetY = 26; x.strokeStyle = "#EAF0FF"; x.lineWidth = z * .1; x.strokeText(t, mx, cy); x.shadowColor = "transparent"; x.strokeStyle = "#0A1440"; x.lineWidth = z * .066; x.strokeText(t, mx, cy); const f = x.createLinearGradient(0, 60, 0, 860); f.addColorStop(0, "#fff"); f.addColorStop(.6, "#EAF0FF"); f.addColorStop(1, "#A9BAFF"); x.fillStyle = f; x.fillText(t, mx, cy); x.restore(); };
    if (cold && was){ const crack = [[-300, 470], [250, 430], [360, 372], [420, 466], [520, 392], [590, 474], [690, 380], [760, 440], [1400, 350]], half = (edge, dx, dy, turn) => { x.save(); x.translate(W / 2 + dx, 420 + dy); x.rotate(turn); x.translate(-W / 2, -420); x.beginPath(); crack.forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](a, b)); x.lineTo(1400, edge); x.lineTo(-300, edge); x.closePath(); x.clip(); digits(); x.restore(); }; half(1500, 26, 34, .05); half(-500, -30, -30, -.09); } else digits();
    const b = x.createLinearGradient(0, 560, 0, W); [[0, 0], [.1, .08], [.22, .32], [.36, .7], [.5, .88], [1, .97]].forEach(([k, v]) => b.addColorStop(k, "rgba(5,9,42," + v + ")")); x.fillStyle = b; x.fillRect(0, 560, W, W - 560);
    x.textAlign = "left"; x.fillStyle = "#fff"; const say1 = (cold && was ? "Was " + was + ". Now 0." : n + " in a row.").toUpperCase(), say2 = (cold && was ? "We don't talk about it." : brag(n)).toUpperCase(), fit = (s, z, w) => { for (; z > 40; z -= 4){ x.font = "italic 900 " + z + "px Saira"; if (x.measureText(s).width <= w) break; } };
    fit(say1, 118, 960); x.fillText(say1, 56, 868); x.fillStyle = cold ? "#FF8D7E" : "#FFD25E"; fit(say2, 92, 960); x.fillText(say2, 56, 958); x.fillStyle = "#C9D5FF"; x.font = "600 34px Sora"; x.fillText("joinexile.com/streak", 58, 1032); x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "italic 900 58px Saira"; x.fillText("EXILE.", W - 54, 1036);
    return new Promise((ok, no) => c.toBlob(q => q ? ok(new File([q], "exile-streak.png", {type:"image/png"})) : no(new Error("no picture")), "image/png"));
  }
  /* Like AR.shareBtn, with our own picture. It is drawn ahead of time, so the phone's share sheet opens on the tap itself */
  function shareRun(label, cls, n, was){
    let file = null; const make = () => poster(n, was).then(f => { file = f; }).catch(() => {}); if (window.requestIdleCallback) requestIdleCallback(make, {timeout:2500}); else setTimeout(make, 600);
    const text = n > 0 ? n + " in a row. " + brag(n) : was ? "I was on " + was + ". I am on 0. Do not ask." : "0 in a row. Beat that.", url = n > 0 ? AR.dareUrl(n) : location.origin + "/streak";
    return AR.btnIco("send", label, cls, async () => { try { if (file && navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], text:text + "\n" + url}); return; } } catch (e) { if (e && e.name === "AbortError") return; } EX.share({text, url}); });
  }

  /* ---------- asking, and asking again ---------- */
  function draw(flip){ if (playing) return; paintRun(d.run || 0); build(); play(flip); rest(); }
  /* what has to change before the live card is drawn again. Nothing jumps when nothing happened */
  const mark = () => JSON.stringify([d.run, d.best, d.live && [d.live.id, d.live.now, d.live.starts <= new Date(AR.now()).toISOString()], (d.last || []).length && d.last[0].id, oops]);
  async function load(loud){
    if (asking) return; asking = true; asked = Date.now();
    try {
      const [s, b] = await Promise.all([AR.arcade("streak"), EX.call("knockout", {action:"lines"}, true)]); if (b.now) AR.skew = Math.abs(Date.parse(b.now) - Date.now()) > 90e3 ? Date.parse(b.now) - Date.now() : 0; if (busy || playing) return; const first = !d; d = s; boards = b.boards || []; oops = "";
      const top = (d.last || [])[0], seen = S.get("streak_seen"), news = top && seen !== null && String(seen) !== String(top.id); if (seen === null) S.set("streak_seen", top ? top.id : "0");      /* the first visit: what is old stays old, what comes next is news */
      if (news){ if (!swap || !d.live) swap = false; build(); rest(); sig = mark(); moment(top); return; }
      if (d.live === null || (d.live && Date.parse(d.live.starts) <= AR.now())) swap = false; const k = mark(); if (first || loud || k !== sig){ sig = k; if (Date.now() - fresh < 1800) return; draw(); } else if (!d.live || swap){ const x = deck[at]; if (x && AR.shut_(x.l) || !x){ build(); play(); } }
      if (first) $("s-more").replaceChildren(AR.next("streak"));
    } catch (e) { if (!d || loud){ oops = e.message; if (d) paintRun(d.run || 0); else { d = {run:0, best:0, live:null, last:[], ranks:[], blind:true}; paintRun(0); $("s-num").replaceChildren(number("?")); $("s-say").textContent = "Your run is safe. We just can't see it right now."; sides(); } play(); } }
    finally { asking = false; }
  }
  const every = () => { const p = d && d.live; return p && (p.now ? p.now.state !== "post" : Date.parse(p.starts) <= AR.now()) ? 15e3 : p ? 60e3 : 120e3; };
  setInterval(() => { document.querySelectorAll("[data-at]").forEach(n => n.tick && n.tick()); if (!document.hidden && d && !busy && !playing && !AR.open() && Date.now() - asked >= every()) load(); }, 3000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && d && Date.now() - asked > 15e3 && !busy && !playing) load(); });
  document.addEventListener("keydown", e => { if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || AR.open() || !document.querySelector(".sk-deck") || !(e.target === document.body || $("s-play").contains(e.target)) || e.target.closest(".seg")) return; if (e.key === "ArrowRight"){ e.preventDefault(); skip(1); } else if (e.key === "ArrowLeft"){ e.preventDefault(); back(); } });
  $("s-vs").addEventListener("click", () => { const x = duel(); AR.sheet("Meet Penny", h("div", "kart sk-meet", AR.botFace("penny")), el("p", "sub", "Penny is a coin. She knows nothing about sports. She flips herself for every line you pick, and we count who gets more right."), h("ul", "facts", h("li", null, el("b", null, String(x.you)), "You"), h("li", null, el("b", null, String(x.her)), "Penny"), h("li", null, el("b", null, x.done.length ? AR.pct(x.you / x.done.length) : "·"), "your hits")), el("p", "sub", "That is your last " + (x.done.length || 20) + (x.done.length === 1 ? " pick" : " picks") + ". If you lose to a coin, everybody will hear about it."), btn("Got it", "btn btn--wide is-go", () => AR.shut())); });
  const how = AR.btnIco("info", "", "sk-info", () => AR.how("One pick at a time", [[STK.game("higher"), "More than the number? Tap over. Less? Under. Or swipe to the next one."], [STK.flame(7), "It hits? Your run grows. Pick again."], [STK.guy("dead", "x"), "It misses? Back to zero. Everybody sees it."], [AR.botFace("penny"), "Penny is a coin. She flips for every line you pick. Beat her."]], "Until his game starts you can swap your pick. He doesn't play? Your run stays.")); how.setAttribute("aria-label", "How it works"); $("s-run").append(how);
  load();
})();
