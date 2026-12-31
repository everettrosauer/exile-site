/* Wrong Guy: five cards a day for each league, the same five for everybody. A card names a star and shows two seasons without names,
   like two suspects in a police lineup. One is him. The other one is a real player of the same position with a season that looks a lot
   like his: the wrong guy. Tap one and the lights go on. 20 points a card.
   The cards are made here from the day's pool (AR.api("pool")), thrown with the same dice for everybody: deal(). What was tapped is kept
   on this device after every tap, so a reload goes on where it stopped, and the result is saved once with AR.arcade("score"). */
(function(){
  "use strict";
  const {h, btn, ico} = AR, {$, el} = EX, GAME = "wrongguy", calm = () => AR.CALM.matches, wait = ms => new Promise(ok => setTimeout(ok, ms));

  /* ---------- the rules of a card ---------- */
  const YDS = "Rec yards", ROWS = {
    QB:[["passYds", "Pass yards"], ["passTD", "Pass TDs"], ["int", "Picks thrown"], ["rushYds", "Rush yards"], ["rushTD", "Rush TDs"]],
    RB:[["rushYds", "Rush yards"], ["rushTD", "Rush TDs"], ["rec", "Catches"], ["recYds", YDS], ["gp", "Games"]],
    WR:[["rec", "Catches"], ["recYds", YDS], ["recTD", "Touchdowns"], ["ypc", "Yards a catch"], ["gp", "Games"]],
    D:[["tkl", "Tackles"], ["sacks", "Sacks"], ["int", "Interceptions"], ["gp", "Games"]],
    G:[["pts", "Points"], ["reb", "Rebounds"], ["ast", "Assists"], ["tpm", "Threes"], ["fg", "Shooting"]],
    C:[["pts", "Points"], ["reb", "Rebounds"], ["ast", "Assists"], ["blk", "Blocks"], ["fg", "Shooting"]],
  };
  ROWS.TE = ROWS.WR; ROWS.F = ROWS.G;
  const KIND = {nfl:{QB:"QB", RB:"RB", WR:"WR", TE:"TE", LB:"D", DE:"D", DT:"D"}, nba:{G:"G", F:"F", C:"C"}}, STARS = {QB:26, RB:24, WR:32, TE:13, D:16, G:36, F:28, C:15};
  const WORTH = {QB:s => s.passYds * .04 + s.passTD * 4 - s.int + s.rushYds * .1 + s.rushTD * 6, RB:s => s.rushYds * .1 + s.rushTD * 6 + s.rec * .5 + s.recYds * .1 + (s.recTD || 0) * 6, WR:s => s.rec * .5 + s.recYds * .1 + s.recTD * 6, D:s => s.tkl + s.sacks * 5 + s.int * 6, G:s => s.pts + s.reb * 1.2 + s.ast * 1.5 + (s.stl + s.blk) * 2};
  WORTH.TE = WORTH.WR; WORTH.F = WORTH.C = WORTH.G;
  /* how far apart the two seasons are, card by card: [least, most] of the whole line, the least the biggest clue must be, and how much better one of them may be over all */
  const HARD = [[.85, 1.5, 1.5, .3], [.68, 1.1, 1.1, .24], [.5, .86, .85, .2], [.36, .66, .6, .16], [.16, .46, .32, .14]];
  /* From December 28 on the week has a shape too: Mondays are kind, Sundays are mean. The last card is close but never a coin flip, games played is no clue, and every star has his own day of the week
     (thrown from his id, so a new pool does not move it): nobody is asked for twice in a week */
  const SHAPE = "2026-12-28", EASE = [.9, 1.3, 1.2, 1.1, 1, .96, .93], KINDER = [[.85, 1.5, 1.5, .3], [.7, 1.15, 1.2, .24], [.56, .95, .98, .2], [.46, .8, .84, .18], [.38, .68, .72, .16]];
  const val = (s, k) => k === "ypc" ? (s.rec ? Math.round(s.recYds / s.rec * 10) / 10 : 0) : s[k] || 0;
  const often = pool => { const top = Math.max(...pool.map(r => r.s && r.s.gp || 0)); return r => r.s && r.s.gp >= top * .3; };      /* two games are no season: nobody knows a line like that */
  function deal(pool, league, day){
    const dice = AR.rng("wrongguy " + league + " " + day), used = new Set(), G = {}, noon = new Date(day + "T12:00:00Z"), shape = day >= SHAPE, ease = EASE[noon.getUTCDay()], today = Math.round(noon / 864e5);
    const off = m => [0, 3, 2, 1, 1, 2, 3][(Math.floor(AR.rng("suspect 804 " + m.r.id)() * 7) + today) % 7], count = k => shape && k === "D" ? 9 : STARS[k];      /* 0: this is his day. The other numbers: how badly we want him when nobody else is free */
    (shape ? pool.filter(often(pool)) : pool).forEach(r => { const k = KIND[league][r.pos]; if (k) (G[k] = G[k] || []).push({r, k, p:WORTH[k](r.s) || 0, v:ROWS[k].map(([x]) => val(r.s, x))}); });
    Object.keys(G).forEach(k => { const top = Math.max(...G[k].map(m => m.p)), l = G[k].filter(m => m.p > top * .24).sort((a, b) => b.r.fame - a.r.fame || (a.r.id < b.r.id ? -1 : 1)); l.sd = ROWS[k].map((_, i) => { const a = l.reduce((s, m) => s + m.v[i], 0) / l.length; return Math.sqrt(l.reduce((s, m) => s + (m.v[i] - a) ** 2, 0) / l.length) || 1; }); G[k] = l; });
    const plan = league === "nba" ? AR.shuffle(["G", "G", "F", "F", "C"], dice) : AR.shuffle(["QB", "RB", "WR", dice() < (shape ? .78 : .55) ? "TE" : "D", ["QB", "RB", "WR"][Math.floor(dice() * 3)]], dice);
    if (shape && /TE|^D$/.test(plan[0])) plan.push(plan.shift());      /* the warm up is somebody everybody knows */
    const jokes = AR.shuffle(Array.from({length:12}, (_, i) => i), dice);
    return plan.map((k, i) => {
      const all = G[k], stars = AR.shuffle(all.slice(0, i ? count(k) : Math.ceil(STARS[k] / 2)), dice), [lo, hi, clue, far] = shape ? KINDER[i].map((x, j) => j < 3 ? x * ease : x) : HARD[i], gp = shape ? ROWS[k].findIndex(([x]) => x === "gp") : -1;
      for (let slack = 0; slack < 12; slack++) for (const him of stars){
        if (used.has(him.r.id) || (shape && off(him) * 2 > slack)) continue;
        const fits = all.slice(0, Math.round(STARS[k] * (shape ? 1.6 : 2))).map(m => { const z = m.v.map((x, j) => Math.abs(x - him.v[j]) / all.sd[j] * (j === gp ? .35 : 1)); return {m, z, d:Math.sqrt(z.reduce((s, x) => s + x * x, 0) / z.length), top:Math.max(...z)}; })
          .filter(x => x.m !== him && !used.has(x.m.r.id) && x.m.r.last !== him.r.last && x.d >= lo * (1 - slack * .08) && x.d <= hi * (1 + slack * .12) && x.top >= clue * (1 - slack * .08) && Math.abs(x.m.p - him.p) / Math.max(x.m.p, him.p, 1) <= far * (1 + slack * .15));
        if (!fits.length) continue;
        const x = fits[Math.floor(dice() * Math.min(fits.length, 6))]; used.add(him.r.id); used.add(x.m.r.id);
        const tell = x.z.map((q, j) => q >= x.top * .8 && q > .2 ? j : -1).filter(j => j >= 0).sort((a, b) => x.z[b] - x.z[a]).slice(0, 2);
        return {k, him:him.r, not:x.m.r, side:dice() < .5 ? "a" : "b", tell, say:jokes[i]};
      }
      return null;
    }).filter(Boolean);
  }

  /* ---------- words ---------- */
  const YES = ["Got him. {W} is free to go.", "That is {him}. You watch too much {ball}.", "Case closed. {W} was just standing there.", "{H} never had a chance.", "You knew {H} from {clue}. Go outside.", "Got him. {clue} gave him away.", "{H} leaves that line everywhere.", "There he is. {W} wants an apology.", "Easy. {H} did not even wear a hat.", "{H} wants to know who told you.", "You looked him right in the {stat}.", "That is {him}. His coach needed longer."];
  const NO = ["That was {wrong}. It is always {wrong}.", "You picked {wrong}. He had plans tonight.", "{H} walked right past you.", "{W} has never been so flattered.", "{H} is already at practice.", "{W} gets that a lot.", "That is {wrong}. His coach is on the phone.", "{H} says thanks.", "Look again. {H} had {clue}.", "{W} wants a word with you.", "Nice try. {wrong} has an alibi and {wclue}.", "{H} is buying {W} dinner."];
  const last = r => String(r.last || r.name).replace(/ (Jr\.?|Sr\.?|I{2,3}|IV|V)$/, "");
  const show = (k, v) => k === "fg" ? Number(v).toFixed(1) + "%" : ["pts", "reb", "ast", "tpm", "blk", "ypc"].includes(k) ? Number(v).toFixed(1) : AR.num(v);
  const CLUE = {passYds:"pass yards", passTD:"pass TDs", int:"picks", rushYds:"rush yards", rushTD:"rush TDs", rec:"catches", recYds:"receiving yards", recTD:"touchdowns", ypc:"yards a catch", gp:"games", tkl:"tackles", sacks:"sacks", pts:"points", reb:"rebounds", ast:"assists", tpm:"threes", blk:"blocks", fg:"shooting"};
  const one = (n, w) => n === 1 ? {"pass TDs":"pass TD", picks:"pick", "rush TDs":"rush TD", catches:"catch", touchdowns:"touchdown", games:"game", tackles:"tackle", sacks:"sack", "rush yards":"rush yard"}[w] || w : w;
  const joke = (c, ok) => { const list = ok ? YES : NO, k = ROWS[c.k][c.tell[0] || 0][0], say = r => { const v = val(r.s, k); return show(k, v) + " " + one(v, CLUE[k]); }, t = list[c.say % list.length]; const put = {him:c.him.name, H:last(c.him), wrong:c.not.name, W:last(c.not), clue:say(c.him), wclue:say(c.not), stat:CLUE[k], ball:S.league === "nba" ? "basketball" : "football"}; return t.replace(/\{(\w+)\}/g, (_, x) => put[x]); };
  const GRADE = [["You are the wrong guy", "Zero for five. The suspects thank you."], ["Mall cop", "One right. The mall is safe, for now."], ["Night guard", "Two right. You heard something."], ["Rookie cop", "Three right. Two got away."], ["Detective", "One fooled you."], ["Chief", "Nobody fools you."]];
  AR.wrongguy = {deal, ROWS, show, val, last}; if (!$("wg-stage")) return;      /* /studio lines them up the same way */

  /* ---------- what is kept on this device ---------- */
  const S = {league:AR.league(), day:AR.day(), cards:[], at:0, picks:[], open:false, turn:0}, stage = $("wg-stage"), files = $("wg-files");
  let cold = null;      /* cold cases are on: {n, run, best, was}, and the five of today wait in here */
  const kept = () => { const s = AR.store.get(GAME); return s && s.day === S.day ? s : {day:S.day}; };
  const keep = () => { if (cold) return; const s = kept(); s[S.league] = {picks:S.picks, prize:S.prize || null}; AR.store.set(GAME, s); };
  const right = () => S.picks.filter(p => p.ok).length, run = () => { let n = 0; for (let i = S.picks.length - 1; i >= 0 && S.picks[i].ok; i--) n++; return n; };

  /* ---------- the little folders: where you are, and what became of every card ---------- */
  function drawFiles(big){
    if (cold){ const go = S.picks.filter(p => p.ok).length, li = h("li", "wg-cold", h("span", "wg-cold__f", go ? STK.flame(go) : STK.guy("sleep", "cold")), h("span", "wg-cold__t", el("b", null, go ? go + " in a row" : "Cold cases"), el("small", null, "One miss and it is over")), cold.was ? h("span", "wg-cold__b", el("b", "n", String(Math.max(cold.was, go))), el("small", null, "best")) : null); files.classList.remove("is-big"); files.replaceChildren(li); return; }
    files.classList.toggle("is-big", !!big); document.querySelector(".wg-top").classList.toggle("is-over", !!big); files.replaceChildren(...Array.from({length:5}, (_, i) => {
      const c = S.cards[i], p = S.picks[i], now = !p && i === S.at, li = h("li", "file" + (p ? p.ok ? " is-hit" : " is-miss" : now ? " is-now" : "") + (p && S.tapped && i === S.picks.length - 1 && !big ? " is-new" : "")); if (!c) return li;
      const inside = [h("span", "file__pic", p ? ART.jersey(c.him.t, c.him.num, S.league) : el("i", null, "?")), h("span", "file__t", AR.big("", p ? last(c.him) : "Case " + (i + 1)), el("small", null, p ? p.ok ? "Solved" : "Fooled by " + last(c.not) : now ? "On it" : "Sealed")), h("span", "file__ok", p ? ico(p.ok ? "check" : "x") : el("b", "n", String(i + 1)))];
      if (p){ const b = btn("", "file__in", () => look(i)); inside.forEach(n => n.setAttribute("aria-hidden", "true")); b.append(...inside); b.setAttribute("aria-label", "Case " + (i + 1) + ", " + c.him.name.replace(/\.$/, "") + ". " + (p.ok ? "Solved" : "You said " + c.not.name) + ". Open the file"); AR.dye(b, c.him.t, S.league); li.append(b); } else { const n = h("span", "file__in", ...inside); if (now) li.setAttribute("aria-current", "step"); li.append(n); }
      li.style.setProperty("--i", i); return li;
    }));
  }
  /* a closed case, opened again: both men with their real shirts and numbers */
  function look(i){
    const c = S.cards[i], p = S.picks[i], rows = ROWS[c.k], a = c.side === "a" ? c.him : c.not, b = c.side === "a" ? c.not : c.him, man = r => { const n = h("a", "vs__m" + (r === c.him ? " is-him" : ""), ART.jersey(r.t, r.num, S.league, last(r)), el("b", null, r.name), el("small", null, r === c.him ? "Him" : "Wrong guy")); n.href = "/player?id=" + encodeURIComponent(r.id) + "&league=" + S.league; return AR.dye(n, r.t, S.league); };
    AR.sheet("Case " + (i + 1), h("div", "vs", man(a), man(b)), h("dl", "vs__l", ...rows.map(([k, t], j) => h("div", c.tell.includes(j) ? "is-tell" : "", el("dd", "n", show(k, val(a.s, k))), el("dt", null, t), el("dd", "n", show(k, val(b.s, k)))))), el("p", "sub", p.ok ? "You got him." : "You said " + c.not.name.replace(/\.$/, "") + "."));
  }

  /* ---------- the lineup ---------- */
  const NIGHT = {k:"", city:"", nick:"", chest:"", c1:"#142920", c2:"#1f3a2e", c3:"#0a1c14", n:"#90ae9f", o:"#0a1c14", g:"#90ae9f", cut:"", bend:"flat", neck:"vee"};
  const dark = () => h("span", "sus__dark", ART.jersey(Object.assign({league:S.league}, NIGHT), "", S.league), el("i", null, "?"));
  const stamp = ok => { const n = STK.stamp(ok ? "Him" : "Wrong guy"); if (ok) n.querySelectorAll("[stroke],[fill]").forEach(x => ["stroke", "fill"].forEach(a => { if (x.getAttribute(a) === "#cd5f4e") x.setAttribute(a, "#2f7350"); })); return h("span", "stamp", n); };
  function ask(i, moved){
    const c = S.cards[i], turn = ++S.turn, rows = ROWS[c.k], who = {a:c.side === "a" ? c.him : c.not, b:c.side === "a" ? c.not : c.him}, t = ART.team(c.him.t, S.league); S.at = i; S.open = true; S.tapped = false; S.skip = null;
    const strip = AR.dye(h("div", "ask", h("span", "ask__j", ART.jersey(c.him.t, c.him.num, S.league, last(c.him))), h("div", "ask__t", el("small", null, (cold || (i && i < S.cards.length - 1) ? "" : i ? right() === i ? "Nobody got you yet. " : "The mean one. " : "Warm up. ") + "Which one is"), AR.big("", c.him.name + "?"), el("span", null, t.nick + " " + c.him.pos + " · this season"))), c.him.t, S.league);
    const sus = s => { const b = btn("", "sus", () => tap(s)); b.dataset.s = s;
      b.append(h("span", "sus__pic", el("i", "sus__lamp"), dark(), h("span", "plate", el("small", null, "Suspect"), el("b", null, s.toUpperCase()))), h("span", "sus__l", ...rows.map(([k, w], j) => { const n = el("span", "n sus__v", show(k, val(who[s].s, k))); n.dataset.j = j; n.append(el("span", "sr", " " + w.toLowerCase() + ", ")); return n; })), h("span", "sus__go", "That's him")); b.querySelectorAll("i").forEach(n => n.setAttribute("aria-hidden", "true")); return b; };
    const A = sus("a"), B = sus("b"), keys = h("span", "keys", ...rows.map(([, w], j) => { const n = el("span", "keys__k", w); n.dataset.j = j; return n; })); keys.setAttribute("aria-hidden", "true");
    const wall = h("div", "wall", A, B, keys), go = btn(i < S.cards.length - 1 ? "Next case" : "Close the case", "btn btn--wide btn--loud is-go lineup__go", () => next()), box = h("section", "lineup" + (moved && !calm() ? " is-in" : ""), strip, wall, go); box.style.setProperty("--rows", rows.length); go.hidden = true; if (!cold && i && i === S.cards.length - 1) box.classList.add("is-last"); box.setAttribute("aria-label", cold ? "Cold case " + (i + 1) : "Case " + (i + 1) + " of 5"); wall.setAttribute("role", "group"); wall.setAttribute("aria-label", "Which one is " + c.him.name + "?");
    stage.replaceChildren(box); drawFiles(); if (moved) sight();

    /* the tap: saved first, then the show. A second tap during the show jumps to its end, so nobody ever waits */
    const tap = async s => {
      if (turn !== S.turn) return; if (S.tapped){ if (S.skip) S.skip(); return; }
      S.tapped = true; const ok = s === c.side, me = s === "a" ? A : B, you = s === "a" ? B : A; S.picks[i] = {h:c.him.id, w:c.not.id, s, ok:ok ? 1 : 0}; keep(); AR.buzz(12);
      let hurry = calm(); const pause = ms => hurry ? null : Promise.race([wait(ms), new Promise(r => { S.skip = () => { hurry = true; r(); }; })]);
      me.classList.add("is-tap"); box.classList.add("is-shut"); await pause(170); if (turn !== S.turn) return;
      if (box.classList.contains("is-last")) for (let k = 0; k < 3 && !hurry; k++){ box.classList.add("is-drum"); AR.snd("tick", {pitch:.7 + k * .25}); AR.buzz(10 + k * 8); await pause(270); if (turn !== S.turn) return; }
      box.classList.add("is-lit"); [A, B].forEach(b => { const r = who[b.dataset.s], him = r === c.him; b.classList.add(him ? "is-him" : "is-not"); const pic = b.querySelector(".sus__pic"); pic.querySelector(".sus__dark").replaceWith(h("span", "sus__man", ART.jersey(r.t, r.num, S.league, last(r)))); AR.dye(b, r.t, S.league); pic.querySelector(".plate").replaceWith(h("span", "plate plate--name", el("small", null, r.first), AR.big("", last(r)))); b.setAttribute("aria-label", r.name.replace(/\.$/, "") + ". " + (him ? "Him" : "Wrong guy")); });
      AR.buzz(ok ? [14, 40, 22] : [60, 30, 60]); await pause(230); if (turn !== S.turn) return;
      const hot = run(); if (AR.snd) AR.snd(ok ? "coin" : "stamp", ok ? {pitch:.94 + Math.min(hot, 8) * .1} : undefined); me.querySelector(".sus__pic").append(stamp(ok)); box.classList.add(ok ? "is-yes" : "is-no"); await pause(170); if (turn !== S.turn) return;
      you.querySelector(".sus__pic").append(stamp(!ok)); await pause(150); if (turn !== S.turn) return;
      const line = joke(c, ok), head = el("b", "ask__v", ok ? hot > 1 && !cold ? hot === i + 1 ? hot + " for " + hot : hot + " in a row" : "Got him" : "Wrong guy"), txt = strip.querySelector(".ask__t"); if (strip.querySelector(".ask__l")) strip.querySelector(".ask__l").remove(); txt.replaceChildren(head, el("p", null, line.replace(/^(Got him|Wrong guy)\. /, ""))); strip.classList.add(ok ? "is-yes" : "is-no"); box.classList.add("is-told"); if (ok && hot > 1){ const f = h("span", "ask__f", STK.flame(hot * 2)); f.setAttribute("aria-hidden", "true"); strip.append(f); strip.classList.add("is-hot"); if (hot > 2) AR.confetti(26 + hot * 14); }
      box.querySelectorAll("[data-j]").forEach(n => n.classList.toggle("is-tell", c.tell.includes(Number(n.dataset.j)))); $("wg-say").textContent = (ok ? "Right. " : "Wrong. That was " + c.not.name.replace(/\.$/, "") + ". ") + line; S.open = false; S.skip = null; drawFiles(); if (cold) go.textContent = ok ? "Next case" : "See how far you got"; go.hidden = false; go.focus({preventScroll:true}); sight(); roll(ok ? 1500 : 2700, turn, go, wall);
      if (ok) AR.fly(me.querySelector(".sus__man"), files.children[cold ? 0 : i]);
    };
    S.tap = tap;
  }
  /* Nobody has to ask for the next one: the button fills up and goes by itself. A finger on the two men stops it, somebody wants to look. Without motion everything waits */
  function roll(ms, turn, go, wall){
    if (calm()) return; go.style.setProperty("--roll", ms + "ms"); go.classList.add("is-auto");
    const off = () => { clearTimeout(t); go.classList.remove("is-auto"); wall.removeEventListener("pointerdown", off); }, t = setTimeout(() => { if (turn !== S.turn || S.open || S.leaving) return; if (AR.open() || document.hidden) return off(); next(); }, ms); wall.addEventListener("pointerdown", off);
  }
  /* on a short phone the page moves up a little, so the card is whole */
  const sight = () => { const b = stage.getBoundingClientRect().bottom, tabs = document.querySelector(".tab"), low = innerHeight - (tabs && tabs.offsetHeight || 0) - 24, top = stage.getBoundingClientRect().top - 76; if (b > low && top > 0) window.scrollBy({top:Math.min(top, b - low), behavior:calm() ? "auto" : "smooth"}); };
  async function next(){
    if (S.open || S.leaving || !S.tapped) return; S.leaving = true; const box = stage.firstElementChild, turn = S.turn;
    if (!calm() && box && box.animate) await Promise.race([box.animate([{transform:"none", opacity:1}, {transform:"translateX(-46%) rotate(-5deg)", opacity:0}], {duration:170, easing:"cubic-bezier(.5,0,.9,.5)", fill:"forwards"}).finished, wait(260)]).catch(() => {});
    S.leaving = false; if (turn !== S.turn) return; const i = S.picks.length; if (cold){ if (!S.picks[i - 1].ok) return coldEnd(); S.cards.push(coldCard(i)); } if (i < S.cards.length){ ask(i, true); const f = stage.querySelector(".sus"); if (f && document.activeElement === document.body) f.focus({preventScroll:true}); } else finish(true);
  }

  /* ---------- cold cases: old lineups for whoever wants one more, as long as nobody fools you. Nothing of it touches today's five ---------- */
  const BOOK = "wrongguy_cold", later = n => new Date(Date.parse(S.day + "T12:00:00Z") + (3000 + n) * 864e5).toISOString().slice(0, 10);      /* thrown with the dice of a day nobody will ever play, so no coming card is given away */
  const coldCard = n => { const [d, i] = n < 5 ? [0, n] : [1 + Math.floor((n - 5) / 3), 2 + (n - 5) % 3]; for (let k = 0; k < 6; k++){ const l = deal(S.pool, S.league, later(cold.run * 40 + d + k * 13)); if (l[i]) return Object.assign(l[i], {say:(n * 5 + cold.run) % 12}); } return S.cards[0]; };
  function coldGo(){
    if (S.leaving) return; const b = AR.store.get(BOOK) || {}, l = b[S.league] || {}, run = l.day === S.day ? (l.run || 0) + 1 : 1; b[S.league] = {best:l.best || 0, day:S.day, run}; AR.store.set(BOOK, b);
    cold = {run, was:l.best || 0, five:cold ? cold.five : {cards:S.cards, picks:S.picks}}; S.picks = []; S.cards = []; S.cards.push(coldCard(0)); S.over = false; if (AR.snd) AR.snd("whistle"); ask(0, true); window.scrollTo({top:0, behavior:"auto"});
  }
  const coldOut = () => { const f = cold.five; cold = null; S.cards = f.cards; S.picks = f.picks; finish(false); };
  function coldEnd(){
    const n = right(), was = cold.was, b = AR.store.get(BOOK) || {}, best = n > was, short = was - n; S.open = false; S.over = true; S.turn++; if (best){ (b[S.league] = b[S.league] || {day:S.day, run:cold.run}).best = n; AR.store.set(BOOK, b); }
    const line = !n ? "The first one fooled you. That file stays cold." : best ? (was ? "New best. The old one was " + was + "." : "Your first run is in the books.") : !short ? "Same as your best. One more." : short < 3 ? "So close. " + short + " short of your best." : "Your best is " + was + ".";
    const share = AR.shareBtn("Dare a friend", "btn btn--loud", {url:location.origin + "/wrongguy?league=" + S.league, text:"Wrong Guy, cold cases. " + (n ? n + " in a row before one fooled me." : "The first one fooled me.") + " Your turn.", poster:{over:"Wrong Guy, cold cases", sticker:cardsArt(), stickerH:270, big:String(n), title:n ? n + " in a row" : "Fooled right away", foot:"joinexile.com/wrongguy", tone:n >= 4 ? "green" : n ? "blue" : "red"}});
    drawFiles(); stage.replaceChildren(h("div", "wg-end", h("section", "grade pan" + (calm() ? "" : " is-in") + (best && n ? " is-hit" : n ? "" : " is-miss"), h("div", "grade__in", h("span", "grade__s", STK.guy(best && n ? "smug" : n > 2 ? "panic" : n ? "sad" : "dead", "detective", "west")), h("div", "grade__t", h("p", "grade__n", el("b", "n", String(n)), el("span", null, "in a row")), el("h2", null, best && n > 2 ? "Case closed" : n ? "Fooled again" : "Ice cold"), el("p", "sub", line))),
      h("div", "grade__a", btn("Go again", "btn btn--loud is-go", coldGo), share), n ? h("ul", "wg-caught", ...S.picks.map((p, i) => h("li", p.ok ? "" : "is-miss", ART.jersey(S.cards[i].him.t, S.cards[i].him.num, S.league), el("b", null, last(S.cards[i].him)))).slice(-12)) : null, btn("Back to today's five", "linkbtn grade__b", coldOut)))); window.scrollTo({top:0, behavior:"auto"}); $("wg-say").textContent = n + " in a row. " + line; if (best && n > 2) AR.confetti(110);
  }

  /* ---------- the end: the grade, the five files, what it was worth, what to play next ---------- */
  async function finish(fresh){
    const n = right(), league = S.league, five = S.cards.length; S.open = false; S.over = true; drawFiles(true); S.turn++;
    const [name, line] = GRADE[five === 5 ? n : Math.round(n / five * 5)], miss = five - n, one = miss === 1 && S.cards[S.picks.findIndex(p => !p.ok)], text = one ? "So close. Only " + last(one.not).replace(/\.$/, "") + " fooled you." : line, mood = n >= 4 ? "smug" : n === 3 ? "happy" : n ? "sad" : "dead", dare = AR.dare(), other = league === "nfl" ? "nba" : "nfl", prize = el("div", "wg-prize"), again = kept()[other], open = !(again && again.picks && again.picks.length >= 5) && !(S.done && S.done[other]);
    const face = n === five ? STK.trophy() : STK.guy(mood, "detective", "west"), when = AR.date(S.day + "T12:00:00Z");
    const say = "Wrong Guy, " + when + ". I got " + n + " of 5" + (n === five ? ". Nobody fools me." : ". Can you spot him?"), pic = {over:"Wrong Guy, " + league.toUpperCase() + ", " + when, sticker:cardsArt(), stickerH:270, big:n + " of 5", title:n === five ? "Nobody fools me" : n ? miss === 1 ? "One fooled me" : miss + " fooled me" : "They all fooled me", foot:"joinexile.com/wrongguy", tone:n >= 4 ? "green" : n ? "blue" : "red"}, share = AR.shareBtn("Dare a friend", "btn btn--loud", {url:AR.dareUrl(n, {league}), text:say, poster:pic});
    const clock = el("b", "n"); AR.count(clock, AR.nextDay(), () => location.reload());
    const grade = h("section", "grade pan" + (fresh && !calm() ? " is-in" : "") + (n >= 4 ? " is-hit" : n ? "" : " is-miss"), h("div", "grade__in", h("span", "grade__s", face), h("div", "grade__t", h("p", "grade__n", el("b", "n", String(n)), el("span", null, "of " + five)), el("h2", null, name), el("p", "sub", text))),
      dare ? h("p", "grade__d", ico("star"), n > dare.score ? "You beat " + dare.name + ", " + n + " to " + Math.min(5, dare.score) + "." : n === dare.score ? "Tied with " + dare.name + " at " + n + "." : dare.name + " got " + Math.min(5, dare.score) + ". " + dare.name + " wins this one.") : null,
      five === 5 ? AR.dare({k:GAME, lg:league, n:n + " of 5", top:5}) : null, AR.fun({k:GAME, lg:league, n, said:n + " of 5", text:say, url:() => AR.dareUrl(n, {league}), poster:pic, same:"The same five for everybody.", again:["One more case", coldGo]}, [h("div", "grade__a", btn("Cold cases", "btn btn--loud is-go", coldGo), share), h("p", "grade__o", "Old lineups, one miss and it is over." + ((x => x && x.best ? " Best " + x.best + "." : "")((AR.store.get(BOOK) || {})[league])))]), open ? btn("Play the " + other.toUpperCase() + " five", "btn btn--wide grade__p", () => league_(other, true)) : null, h("p", "grade__c", ico("clock"), "New suspects in ", clock));
    stage.replaceChildren(h("div", "wg-end", grade, prize, AR.next(GAME))); window.scrollTo({top:0, behavior:calm() ? "auto" : "smooth"}); $("wg-say").textContent = n + " of " + five + ". " + name + ". " + text;
    if (fresh && n === five){ AR.boom({title:"5 for 5", text:"Nobody fools you.", art:[STK.badge("lie", true)], confetti:170}); } else if (fresh){ AR.snd(n > 2 ? "win" : "lose"); if (n > 3) AR.confetti(90); }
    if (S.prize && !fresh){ const box = AR.prize(S.prize); if (S.prize.old) box.classList.add("is-old"); prize.append(box); return; }
    try { const r = await AR.arcade("score", {game:GAME, league, day:S.day, points:n * 20, detail:{right:n, picks:S.picks}}); S.prize = {xp:r.xp, gained:r.gained, level:r.level, flame:r.flame, badges:r.badges || []}; keep(); if (S.league === league && S.over) prize.append(AR.prize(S.prize), r.rank && r.of > 1 ? h("p", "wg-rank", "You are ", el("b", "n", "#" + r.rank), " of " + AR.num(r.of) + " today. ", Object.assign(el("a", null, "See the ranks"), {href:"/ranks?game=" + GAME + "&league=" + league})) : ""); }
    catch (x) { if (S.league === league && S.over) prize.append(h("div", "pan wg-oops", el("p", null, "Your result is only here so far. Save it and it counts."), btn("Save it", "btn btn--small", () => finish(false)))); }
  }
  /* five cards, face down, each with its tick: the picture for the group chat says how it went and never who it was */
  function cardsArt(){
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 760 270");
    s.innerHTML = '<defs><linearGradient id="wgc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#598470"/><stop offset="1" stop-color="#1c3e30"/></linearGradient></defs>' + S.picks.map((p, i) => { const x = 84 + i * 148, a = (i - 2) * 5, y = 128 + Math.abs(i - 2) * 9; return `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-66" y="-92" width="132" height="184" rx="20" fill="#fbf6eb"/><rect x="-57" y="-83" width="114" height="166" rx="13" fill="url(#wgc)"/><path d="M-57 -30H57M-57 0H57M-57 30H57" stroke="#fbf6eb" stroke-opacity=".16" stroke-width="3"/><text x="0" y="34" text-anchor="middle" font-family="ExileHead" font-weight="800" font-size="104" fill="#fbf6eb">?</text><circle cx="0" cy="92" r="31" fill="#fbf6eb"/><circle cx="0" cy="92" r="25" fill="${p.ok ? "#59aa7f" : "#cd5f4e"}"/><path d="${p.ok ? "M-11 92L-3 100 12 84" : "M-9 83L9 101M9 83L-9 101"}" fill="none" stroke="#fbf6eb" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`; }).join("");
    return s;
  }

  /* ---------- start ---------- */
  const oops = x => { files.replaceChildren(); stage.replaceChildren(h("div", "pan none", STK.empty("oops"), el("h2", null, "The suspects are late"), el("p", null, x.message), h("div", "actions", btn("Try again", "btn is-go", () => start())))); };
  async function start(){
    const league = S.league; S.turn++; S.over = false; S.prize = null; S.tap = null; cold = null; S.day = AR.day();
    try {
      const [pool, me] = await Promise.all([AR.api("pool", {league}, 6e5), Promise.race([AR.arcade("me").catch(() => null), wait(3000)])]); if (league !== S.league) return; S.day = AR.day(); S.pool = pool.rows || [];
      S.cards = deal(pool.rows || [], league, S.day); if (S.cards.length < 3) throw new Error("No cards today. Come back tomorrow.");
      const mine = kept()[league], up = me && me.today && me.today[GAME] || {}; S.done = up; S.picks = (mine && mine.picks || []).slice(0, 5); S.prize = mine && mine.prize || null;
      if (up[league] && up[league].picks){ S.picks = up[league].picks.slice(0, 5); if (!S.prize) S.prize = {xp:me.xp, level:me.level, flame:me.flame, badges:[], old:true}; }      /* played on another phone today */
      const by = new Map(pool.rows.map(r => [r.id, r])); S.picks.forEach((p, i) => { const c = S.cards[i]; if (c && p.h && (c.him.id !== p.h || c.not.id !== p.w) && by.has(p.h) && by.has(p.w)) S.cards[i] = Object.assign({}, c, {k:KIND[league][by.get(p.h).pos] || c.k, him:by.get(p.h), not:by.get(p.w), side:p.ok ? p.s : p.s === "a" ? "b" : "a"}); });
      if (S.picks.length >= S.cards.length) finish(false); else ask(S.picks.length);
    } catch (x) { if (league === S.league) oops(x); }
  }
  const league_ = (k, turn) => { S.league = k; if (turn === true) $("wg-league").replaceChildren(AR.leagues(k, league_)); AR.league(k); stage.replaceChildren(h("div", "lineup lineup--wait", el("div", "skel wg-skel--ask"), el("div", "skel wg-skel--wall"))); files.classList.remove("is-big"); files.replaceChildren(...Array.from({length:5}, () => el("li", "skel"))); start(); };
  document.addEventListener("keydown", e => {
    if (AR.open() || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const k = e.key.toLowerCase(), onBtn = e.target.closest && e.target.closest("button,a");
    if (S.open && S.tap && (k === "arrowleft" || k === "a")){ e.preventDefault(); S.tap("a"); } else if (S.open && S.tap && (k === "arrowright" || k === "b")){ e.preventDefault(); S.tap("b"); }
    else if (!S.open && !S.over && S.picks.length && (k === "arrowright" || ((k === "enter" || k === " ") && !onBtn))){ e.preventDefault(); next(); }
  });
  $("wg-sticker").append(AR.sticker(GAME)); $("wg-league").replaceChildren(AR.leagues(S.league, league_));
  const d = AR.dare(); if (d) document.querySelector(".wg-top .sub").replaceChildren(el("b", null, d.name + " got " + Math.min(5, d.score) + " of 5."), " Beat that.");
  start();
})();
