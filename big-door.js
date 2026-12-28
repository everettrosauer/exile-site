/* The doors to The Big One (/big), for / and /knockout. Nothing at all while EXILE.big is not true.
     BIG.door(node, where, o) fills the node, or hides it. Gives back true when something stands there.
       "home"      one strip. Strangers: play against everybody. Members: their own state in one line, out of what this phone saw on /big the last time, so it costs no request
       "alone"     a group of one or of nobody, and nothing to pick right now: "Nobody to play with? Play everybody."
       "knockout"  the same as a slim row on /knockout. o.league says which floor it leads to
     Once the last one stands (from the final on, for a week), one small ask to the near door brings their name. No answer: the strip says it without a name.
     Only one of them at a time is on a page: "alone" sends "home" away. */
(() => {
  "use strict"; if (window.BIG && BIG.door) return;
  const E = window.EXILE || {}, el = EX.el, h = AR.h, num = AR.num, on = () => (window.EXILE || {}).big === true, book = () => { const b = AR.store.get("big"); return b && typeof b === "object" ? b : {}; };
  /* the playoffs of this season. big.js has the same dates for the time before the server knows better */
  const OPENS = Date.parse("2027-01-13T23:00:00Z"), FIRST = Date.parse("2027-01-16T21:30:00Z"), ROUNDS = [["2027-01-16T21:30:00Z", "2027-01-19T04:30:00Z"], ["2027-01-23T21:30:00Z", "2027-01-25T04:30:00Z"], ["2027-01-31T20:00:00Z", "2027-02-01T04:30:00Z"], ["2027-02-14T23:30:00Z", "2027-02-15T04:00:00Z"]].map(r => r.map(Date.parse)), END = ROUNDS[3][1], GONE = END + 7 * 864e5;
  const CSS = `.bigd{position:relative;isolation:isolate;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 14px;align-items:center;min-height:92px;margin:14px 0;padding:12px 14px 12px 12px;overflow:hidden;border-radius:24px;color:#fff;text-decoration:none;background:radial-gradient(120% 130% at 12% -30%,#6F8BFF 0,rgba(63,92,246,0) 60%),linear-gradient(180deg,#2337CF,#0C1560);box-shadow:inset 0 0 0 2px rgba(142,164,255,.45),inset 0 2px 0 rgba(255,255,255,.45),0 6px 0 #070D42,0 16px 30px rgba(2,5,30,.45)}
.bigd:active{transform:translateY(3px)} .bigd:focus-visible{outline:3px solid #fff;outline-offset:3px} .bigd::before{content:"";position:absolute;z-index:-1;left:-6%;bottom:0;width:62%;height:120%;background:linear-gradient(100deg,rgba(255,255,255,.2),rgba(255,255,255,0) 70%);clip-path:polygon(22% 0,34% 0,92% 100%,2% 100%)}
.bigd__c{position:relative;display:flex;align-items:flex-end;width:104px;height:66px;padding-bottom:9px;border-bottom:4px solid #fff;filter:drop-shadow(0 3px 0 rgba(6,12,60,.8))} .bigd__c>svg{flex:none;width:38px;height:38px;margin-right:-22px} .bigd__c>svg:nth-child(even){margin-bottom:14px;z-index:-1} .bigd__c>svg:nth-child(3){width:50px;height:50px;margin-right:-27px;margin-bottom:0}
.bigd__t{min-width:0;display:grid;gap:3px} .bigd__t b{font:italic 900 1.32rem/1 var(--disp);text-transform:uppercase;letter-spacing:-.005em;text-wrap:balance} .bigd__t span{color:#DCE5FF;font:600 .92rem/1.3 var(--ui);text-wrap:pretty} .bigd__t em{color:#FFD55E;font-style:normal;font-weight:800} .bigd > .ic{width:22px;height:22px;opacity:.9}
.bigd.is-row{min-height:76px;margin:12px 0;border-radius:20px} .bigd.is-row .bigd__c{width:72px;height:52px} .bigd.is-row .bigd__c>svg{width:30px;height:30px;margin-right:-17px} .bigd.is-row .bigd__c>svg:nth-child(3){width:39px;height:39px;margin-right:-22px} .bigd.is-row .bigd__t b{font-size:1.16rem}
@media (min-width:900px){.bigd{min-height:104px;padding:14px 22px 14px 18px;gap:4px 22px} .bigd__t b{font-size:1.7rem} .bigd__t span{font-size:1rem} .bigd.is-row .bigd__t b{font-size:1.3rem}}
@media (max-width:340px){.bigd{gap:4px 12px} .bigd__c{width:90px} .bigd__c>svg:nth-child(5){display:none} .bigd__t b{font-size:1.2rem}} html.big-text .bigd{grid-template-columns:minmax(0,1fr) auto} html.big-text .bigd__c{display:none}`;
  const css = () => { if (document.getElementById("bigd-css")) return; const s = el("style"); s.id = "bigd-css"; s.textContent = CSS; document.head.append(s); };
  const day = t => new Date(t).toLocaleDateString("en-US", {month:"long", day:"numeric", timeZone:"America/New_York"}), date = t => Date.parse(new Date(t).toLocaleDateString("en-CA", {timeZone:"America/New_York"})), left_ = t => { const d = Math.round((date(t) - date(AR.now())) / 864e5); return d > 1 ? num(d) + " days" : d === 1 ? "tomorrow" : "today"; };

  /* the name of the last one. Asked once a visit, from the final on */
  let last = null; const winner = () => last || (last = (async () => { if (!E.near) return null; const c = new AbortController(), t = setTimeout(() => c.abort(), 2500); try { const r = await fetch(E.near + "?a=big&league=nfl", {signal:c.signal}), d = r.ok ? await r.json() : null; return d && d.winner && d.winner.name ? d.winner : null; } catch (_) { return null; } finally { clearTimeout(t); } })());

  /* what it says: [the loud line, the quiet one, faces] */
  function words(where, lg){
    const now = AR.now(), b = book()[lg], fresh = b && (lg === "nba" ? now - Date.parse(b.at) < 7 * 864e5 && new Date(b.at).getUTCDay() <= new Date(now).getUTCDay() + 7 : now < GONE && now - Date.parse(b.at) < 60 * 864e5) ? b : null, r = ROUNDS.filter(x => x[1] <= now), counted = r.length ? r[r.length - 1][1] : 0, playing = ROUNDS.find(x => x[0] <= now && now < x[1]);
    if (lg === "nfl" && now >= END) return fresh && fresh.state === "won" ? ["You won The Big One.", "Everybody else fell. Go and stand up there.", "champ"] : ["One is left.", "The Big One is over. See who still stands.", "happy", "ask"];
    if (fresh && lg === "nfl"){
      if (counted && Date.parse(fresh.at) < counted) return ["The floor dropped.", "Are you still up there? Go and look.", "panic"];
      if (fresh.state === "in") return playing ? ["You're on the floor.", "The games are on. See where the line is.", "hope"] : fresh.picked ? ["Your 3 are in.", "The Big One drops when the games are over.", "smug"] : r.length && fresh.next !== "open" ? ["Still in The Big One.", num(fresh.left) + (fresh.left === 1 ? " is left. It's you." : " are left. You're one of them."), "smug"] : !r.length && now < OPENS ? ["You're in The Big One.", "Number " + num(fresh.seat) + ". First drop on " + day(FIRST) + ".", "happy"] : ["You're in The Big One.", "The picks are open. No picks, no floor.", "hope"];
      if (fresh.state === "out") return ["You're on the island.", r.length > 2 ? "The last ten play it out. Go and watch." : "Three good picks can bring you back up.", "sad"];
      if (fresh.state === "won") return ["You won The Big One.", "Everybody else fell.", "champ"];
    }
    if (where !== "home") return ["Nobody to play with?", "Play everybody. Half fall every round, one is left.", "happy"];
    const d = now < FIRST && lg === "nfl" ? left_(FIRST) : ""; return ["Play against everybody.", d ? "One is left. First drop " + (/\d/.test(d) ? "in " : "") : "One is left.", "happy", d];
  }
  function door(node, where, o){
    if (!node) return false; const lg = o && o.league === "nba" ? "nba" : "nfl", gone = () => { node.replaceChildren(); node.hidden = true; delete node.dataset.big; return false; }; if (!on()) return gone();
    if (lg === "nfl" && AR.now() > GONE) return gone();
    const all = [...document.querySelectorAll("[data-big]")].filter(n => n !== node && n.isConnected); if (where === "home" && all.some(n => n.dataset.big !== "home")) return gone(); if (where !== "home") all.forEach(n => { n.replaceChildren(); n.hidden = true; delete n.dataset.big; });
    css(); const [t, s, mood, more] = words(where, lg), line = el("span", null, s); if (more && more !== "ask") line.append(el("em", null, more), "."); const b = el("b", null, t), who = ["seat 3", "seat 31", (AR.store.get("big_id") || "seat 66"), "seat 94", "seat 143"].slice(0, where === "home" ? 5 : 4);
    const a = h("a", "bigd" + (where === "home" ? "" : " is-row"), h("span", "bigd__c", ...who.map((id, i) => window.STK ? STK.guy(i === 2 ? mood : ["happy", "smug", "", "hope", "happy"][i], id, i === 2 ? undefined : {c:["sky", "vio", "", "teal", "ice"][i]}) : null)), h("span", "bigd__t", b, line), AR.ico("next")); a.href = "/big" + (lg === "nba" ? "?league=nba" : ""); a.querySelector(".bigd__c").setAttribute("aria-hidden", "true"); node.hidden = false; node.dataset.big = where; node.replaceChildren(a);
    if (more === "ask") winner().then(w => { if (!w || !a.isConnected) return; b.textContent = w.name + " won The Big One."; line.textContent = "Everybody else fell" + (w.of > 2 ? ", all " + num(w.of - 1) + " of them." : "."); if (window.STK) a.querySelector(".bigd__c").children[2].replaceWith(STK.guy("champ", w.look || w.name, w.wears || undefined)); });
    return true;
  }
  window.BIG = {door, words, on};
})();
