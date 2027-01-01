/* Shared by the app pages (matchup, lineup, league, manager, join): talking to the server, and the small
   helpers every page needs. Nothing here decides a score. The server does that. */
(function(){
  "use strict";
  const cfg = window.EXILE && window.EXILE.supabase;
  const EX = window.EX = {cfg};
  EX.sb = window.supabase && cfg ? window.supabase.createClient(cfg.url, cfg.key, window.EXILE.auth) : null;
  EX.$ = id => document.getElementById(id);
  EX.q = new URLSearchParams(location.search);
  EX.el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; return n; };
  EX.token = async () => { if (!EX.sb) return null; const s = await EX.sb.auth.getSession(); return (s && s.data && s.data.session && s.data.session.access_token) || null; };
  EX.me = async () => { if (!EX.sb) return null; const s = await EX.sb.auth.getSession(); return (s && s.data && s.data.session && s.data.session.user) || null; };

  /* Where the functions run: beside the database (config.js says where that is, and why). It rides in the address and
     not in a header, because a header would have to be allowed by every function first. A config.js cached from before
     this has no region, and the calls then go out as they always did. */
  const region = cfg && cfg.region ? "?forceFunctionRegion=" + encodeURIComponent(cfg.region) : "";

  /* ---------- a full house ----------
     402 (the plan of the month is used up), 429 from the gate in front of the functions, 5xx, or no answer at all while the phone is online: nobody did anything wrong, there are just too many of us. What a page asks by
     itself (ASKS) then waits, twice as long every time, from 15 seconds up to 10 minutes, with some chance in it, so that ten thousand phones do not come back in the same second. What somebody does by hand (save,
     send) and a "Try again" pressed by a person go out at once. The first good answer ends it. A function's own 429 ("one message a second") brings its own words and is no full house.
     house.left(fn): how many ms a question to this function still waits. An error that comes from here has full:true, status 503, and says something friendly. was: what the gate said, then it is certain that nothing was done */
  const ASKS = /^(load|lines|me|slips|streak|ranks|chat|home)$/, HALL = {}, HALL_K = "exile_hall", nowMs = () => Date.now(); try { const h = JSON.parse(sessionStorage.getItem(HALL_K) || "{}"); Object.keys(h).forEach(f => { if (nowMs() - h[f].at < 36e5) HALL[f] = {n:h[f].n, at:h[f].at, was:h[f].was, until:Math.min(h[f].until, h[f].at + 2e4)}; }); } catch (_) {}      /* a new page may ask again after 20 seconds, however long the last one had to wait */
  const hall = () => { try { sessionStorage.setItem(HALL_K, JSON.stringify(HALL)); } catch (_) {} };
  const house = EX.house = {
    left:fn => { const list = fn ? [HALL[fn]] : Object.values(HALL); return Math.max(0, ...list.map(h => h ? h.until - nowMs() : 0)); },
    good:fn => { if (HALL[fn]){ delete HALL[fn]; hall(); } }, sick:() => Object.values(HALL).some(h => h.n > 1),
    bad:(fn, was) => { const h = HALL[fn] || {n:0, at:0}; if (nowMs() - h.at < 3e3) return; const n = Math.max(h.n + 1, was === 402 ? 3 : 1); HALL[fn] = {n, at:nowMs(), until:n < 2 ? 0 : nowMs() + Math.min(6e5, 15e3 * 2 ** (n - 2)) * (.6 + .4 * Math.random()), was:was || 0}; hall(); },      /* once is no house yet: that one is simply asked again. Three questions that fail in the same moment are one failure */
    eager:() => { Object.values(HALL).forEach(h => { if (nowMs() - h.at > 5e3) h.until = 0; }); },
    error:(was, hand, fn) => {      /* 1: it is still waiting. Then the reason is the one of the last failure. An error of our own is not dressed up as a crowd */
      const w = was === 1 ? (fn && HALL[fn] || Object.values(HALL).find(h => h.was) || {}).was || 1 : was || 0, crowd = [1, 402, 429, 503, 504, 546].includes(w);
      return Object.assign(new Error((crowd ? "Everybody is here at once. " : w ? "Something broke on our side. " : hand ? "No answer from the server. " : "We can not get through right now. ") + (hand ? "Nothing is lost. Give it another tap in a minute." : fn === "sports" ? "We keep trying." : "Your picks are safe on this phone, we keep trying.")), {status:503, full:true, crowd, was:w, hand:!!hand});
    }
  };
  document.addEventListener("click", e => { if (e.isTrusted && e.target.closest && e.target.closest("button") && /^Try again$/.test(e.target.closest("button").textContent.trim())) house.eager(); }, true);

  /* One call to an Exile function. `open` lets it go without a login (an invite link, for one). */
  EX.call = async (fn, body, open) => {
    if (!cfg) throw new Error("A file this page needs did not load. Reload the page.");
    const asks = !!body && ASKS.test(body.action); if (asks && house.left(fn)) throw house.error((HALL[fn] || {}).was);
    const token = await EX.token();
    if (!token && !open){ const e = new Error("Log in first."); e.status = 401; throw e; }
    const headers = {"Content-Type":"application/json", "apikey":cfg.key};
    if (token) headers.Authorization = "Bearer " + token;
    let res; const cut = asks && window.AbortController ? new AbortController() : null, late = cut && setTimeout(() => cut.abort(), 11e3);      /* a question that hangs is given up after 11 seconds, one second before the page does */
    try { res = await fetch(cfg.url + "/functions/v1/" + fn + region, {method:"POST", headers, body: JSON.stringify(body), signal:cut ? cut.signal : undefined}); }
    catch (_) { if (navigator.onLine === false) throw new Error("Could not reach the server. Check your connection and try again."); house.bad(fn); if (asks) throw house.error(); throw new Error("Could not reach the server. Check your connection and try again."); } finally { clearTimeout(late); }
    let out = null;
    try { out = await res.json(); } catch (_) {}
    const words = out && out.error; if (res.status === 402 || ((res.status === 429 || res.status >= 500) && !words) || (asks && res.status >= 500)){ house.bad(fn, res.status); HALL[fn].was = res.status; throw house.error(res.status, !asks); }      /* a function that says itself what went wrong ("Press it once more") is heard, unless a page only asked something */
    if (!res.ok){ const e = new Error((out && out.error) || "That did not work. Try again."); e.status = res.status; throw e; }
    house.good(fn); if (window.CNT) CNT.heard(fn, body, out); return out || {};
  };

  /* words and numbers */
  const NY = "America/New_York";
  const dNY = new Intl.DateTimeFormat("en-US", {timeZone:NY, weekday:"short", month:"short", day:"numeric"});
  const tNY = new Intl.DateTimeFormat("en-US", {timeZone:NY, hour:"numeric", minute:"2-digit"});
  EX.dayNY = iso => dNY.format(new Date(iso));
  EX.whenNY = iso => { const d = new Date(iso); return dNY.format(d) + ", " + tNY.format(d).toLowerCase() + " ET"; };
  /* a deadline in plain words: "Sunday at 1:00 pm New York time" */
  const wdNY = new Intl.DateTimeFormat("en-US", {timeZone:NY, weekday:"long"});
  EX.deadline = iso => { const d = new Date(iso); return isNaN(d) ? "" : wdNY.format(d) + " at " + tNY.format(d).toLowerCase().replace(/\s+/g, " ") + " New York time"; };
  EX.weekday = ms => wdNY.format(new Date(ms));
  EX.weekName = id => new Date(id + "T12:00:00Z").toLocaleDateString("en-US", {timeZone:"UTC", month:"short", day:"numeric"});
  /* ---------- the one place the page scale lives ----------
     Every pick scores 0 to 100 and a week is the plain sum, so the page shows points as stored: base 0, mult 1.
     The server still says so (`display: {base, mult}` on its answers) and the page follows what it says.
     Every number of points on every page goes through EX.week, EX.season, EX.pts or EX.gap. Sentences the server wrote
     are already in page points and are printed as they come. */
  EX.DISPLAY = {base: 0, mult: 1};
  EX.display = d => { if (d && Number.isFinite(Number(d.base)) && Number(d.mult) > 0) EX.DISPLAY = {base: Number(d.base), mult: Number(d.mult)}; return EX.DISPLAY; };
  const r1 = n => (Math.round(Math.abs(n) * 10) / 10).toFixed(1);
  const shownPts = n => Math.round((Number(n) || 0) * EX.DISPLAY.mult * 10) / 10;      /* stored points of a pick, as the page number */
  EX.shown = shownPts;
  EX.pts = n => { const v = shownPts(n); return (v < 0 ? "−" : "") + r1(v); };                     /* a pick: 83.0 */
  EX.gap = n => r1(shownPts(Math.abs(Number(n) || 0)));                                            /* a gap between two scores: 4.6 */
  EX.week = n => EX.score(EX.DISPLAY.base + EX.DISPLAY.mult * (Number(n) || 0));                 /* a week score: 104.6 */
  EX.season = (pf, played) => EX.score(EX.DISPLAY.base * (Number(played) || 0) + EX.DISPLAY.mult * (Number(pf) || 0));
  EX.score = n => (n < 0 ? "−" : "") + r1(n);
  EX.capPts = () => r1(100 * EX.DISPLAY.mult).replace(/\.0$/, "");                                /* the most one pick can score, as printed: 100 */
  EX.pct = p => (Math.round(p * 1000) / 10).toFixed(1).replace(/\.0$/, "") + "%";
  /* a game clock in words: "8:23 - 1st" reads "8:23 left in the 1st". The short form for small tiles is "8:23 1st". */
  EX.clock = c => { const m = /^(\d+(?::\d+)?(?:\.\d+)?)\s+-\s+(.+)$/.exec(String(c || "")); return m ? m[1] + (/OT$/.test(m[2]) ? " left in " : " left in the ") + m[2] : String(c || ""); };
  EX.clockShort = c => String(c || "").replace(/\s+-\s+/, " ");
  EX.an = s => (/^(8|11[.%]|18[.%])/.test(String(s)) ? "an " : "a ") + s;
  EX.rec = r => r ? r.w + "-" + r.l + (r.t ? "-" + r.t : "") : "0-0";      /* a record: 2-1, with a plain hyphen */
  EX.ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
  EX.KIND = {bet:"Bet", parlay:"Parlay"};
  EX.STAT = {touchdowns:"touchdowns", passing_yards:"passing yards", passing_tds:"touchdown passes", completions:"completions", pass_attempts:"pass attempts", interceptions:"interceptions",
    rushing_yards:"rushing yards", rush_attempts:"rush attempts", receiving_yards:"receiving yards", receptions:"catches", rush_rec_yards:"rush and catch yards", pass_rush_yards:"pass and rush yards",
    kicking_points:"kicking points", field_goals:"field goals", tackles:"tackles", sacks:"sacks", points:"points", rebounds:"rebounds", assists:"assists", threes:"threes", steals:"steals",
    blocks:"blocks", turnovers:"turnovers", pts_reb_ast:"points, rebounds and assists", pts_reb:"points and rebounds", pts_ast:"points and assists", reb_ast:"rebounds and assists",
    stl_blk:"steals and blocks", goals:"goals", shots_on_goal:"shots on goal", saves:"saves"};
  EX.PERIOD = {first_half:"first half", second_half:"second half", q1:"1st quarter", q2:"2nd quarter", q3:"3rd quarter", q4:"4th quarter", p1:"1st period", p2:"2nd period", p3:"3rd period"};

  /* ---------- one pick and one leg, in the same words on every page ----------
     Works with what the server sends today and with the fields it is adding (chance_now, chance_lock, chance_basis on a pick;
     now, need, dir, unit on a leg). Every new field is optional.
     Stored labels can be cut off mid word (a leg label is cut at 60 letters, a pick label at 80). A cut word is never shown as
     if it were whole: the text is built from the leg's own parts when they exist, and a cut label loses its broken last word. */
  const isNum = v => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
  const trimNum = n => String(Math.round(Number(n) * 10) / 10);
  /* Was this label cut? Yes when it fills its limit, or when its last word is the front of a word these picks use ("receiving yar"). */
  const FULL = new Set(("yard yards touchdown touchdowns point points rebound rebounds assist assists three threes steal steals block blocks turnover turnovers goal goals shot shots save saves sack sacks tackle tackles "
    + "catch catches reception receptions completion completions interception interceptions attempt attempts pass passes passing rush rushing receiving kicking field win wins over under score scores scorer anytime first half quarter period game total moneyline spread parlay combo and or more the to of in on at a").split(" "));
  EX.isCut = (label, cap) => {
    const t = String(label || "").trim(); if (!t) return false;
    if (cap && t.length >= cap) return true;
    const w = ((/([A-Za-z]+)$/.exec(t) || [])[1] || "").toLowerCase(); if (w.length < 2 || FULL.has(w)) return false;
    for (const x of FULL) if (x.length > w.length && x.startsWith(w)) return true;
    return false;
  };
  /* a label that may have been cut: drop the broken last word and end with three dots */
  EX.whole = (label, cap) => { const t = String(label || "").trim(); if (!EX.isCut(t, cap)) return t; const cut = t.replace(/\s+\S*$/, ""); return (cut && cut !== t ? cut : t).replace(/[\s,:;.]+$/, "") + "..."; };
  const prefixOf = label => { const t = String(label || "").replace(/^no:\s+/i, ""), i = t.indexOf(": "); return i > 2 ? {game: t.slice(0, i), rest: t.slice(i + 2)} : {game: "", rest: t}; };
  /* the number a player pick needs: "80" for a line of 79.5 (80 or more), the line itself for an under or a whole number line */
  const needOf = l => { const n = Number(l.line); return l.ou === "under" || !Number.isInteger(n + 0.5) ? n : n + 0.5; };
  /* One leg in words, without its game: "CeeDee Lamb 80+ receiving yards", "Seahawks to win", "Over 47.5". */
  EX.legText = l => {
    if (!l) return "";
    if (l.market === "special") return EX.whole(l.label, 60);      /* a house line reads whole: "First Sink: Everett", never just "Everett" */
    const no = /^no:\s/i.test(String(l.label || "")) ? "No: " : "", stat = EX.STAT[l.stat], line = isNum(l.line) ? Number(l.line) : null, pick = String(l.pick || "").trim();
    const part = l.period && EX.PERIOD[l.period] ? ", " + EX.PERIOD[l.period] : "";
    if (l.market === "player_prop" && l.player && stat && line !== null) return no + l.player + " " + (l.ou === "under" ? "under " + trimNum(line) : Number.isInteger(line + 0.5) ? trimNum(line + 0.5) + "+" : "over " + trimNum(line)) + " " + stat + part;
    if (l.market === "moneyline" && pick && pick.length < 58) return no + pick + (/\b(to win|wins?|moneyline)\b/i.test(pick) ? "" : " to win") + part;
    if (l.market === "spread" && pick && pick.length < 58) return no + (/\d/.test(pick) || line === null ? pick : pick + " " + (line > 0 ? "+" : "−") + trimNum(Math.abs(line))) + part;
    if (l.market === "total" && line !== null) return no + (/under/i.test(pick + " " + (l.dir || "")) ? "Under " : "Over ") + trimNum(line) + part;
    const p = prefixOf(l.label), cut = EX.isCut(l.label, 60), rest = cut ? EX.whole(p.rest, 1) : p.rest;      /* no parts to build from: a cut label loses its broken last word */
    return no + (rest || EX.whole(l.label, 60));
  };
  /* The game a leg is on: the feed's own name for it, or the front of the label ("DAL Cowboys vs SEA Seahawks"). */
  EX.legGame = l => (l && (l.game || prefixOf(l.label).game)) || "";
  /* Numbers for a leg that counts something: how much it has now, how much it needs, which way, and of what. null for a team pick. */
  EX.legNums = l => {
    if (!l) return null;
    const v = l.live || null; let now = isNum(l.now) ? Number(l.now) : v && isNum(v.v) ? Number(v.v) : null, need = isNum(l.need) ? Number(l.need) : null, dir = l.dir || "", unit = l.unit || "";
    if (l.market === "player_prop"){ if (need === null && isNum(l.line)) need = needOf(l); dir = dir || l.ou || "over"; unit = unit || EX.STAT[l.stat] || ""; }
    else if (l.market === "total"){ if (need === null && isNum(l.line)) need = Number(l.line); dir = dir || (/under/i.test(String(l.pick)) ? "under" : "over"); unit = unit || "total"; }
    if (need === null) return null;
    return {now, need, dir: dir === "under" ? "under" : "over", unit, fill: now === null || !(need > 0) ? 0 : Math.max(0, Math.min(100, now / need * 100))};
  };
  /* A pick's short name. A parlay is never one long sentence of its legs: it is "4 leg parlay" and the legs speak for themselves. */
  EX.playName = s => {
    if (!s) return "";
    const legs = Array.isArray(s.legs) ? s.legs.filter(l => l && l.label) : [], label = String(s.label || "");
    if (legs.length > 1) return legs.length + " leg parlay";
    if (/^(parlay|bet)$/.test(s.kind || "") || !s.kind){        /* a combo whose legs are not here: keep its own short front, not the list after it */
      const m = /^([^:]{3,48}\b(?:parlay|combo|legs?|picks?)\b[^:]{0,20}):\s+[^,]+,/i.exec(label); if (m) return m[1].trim();
    }
    if (legs.length === 1 && EX.isCut(label, 80)) return EX.legText(legs[0]);      /* a single pick whose own label was cut: say it from its parts */
    return EX.whole(label, 80);
  };
  /* A pick's own chance to hit, from the newest field there is: {p, basis} with basis "live", "lock" or "final". null when the server sent none. */
  EX.chanceOf = s => {
    if (!s) return null;
    const ok = v => isNum(v) && Number(v) >= 0 && Number(v) <= 1;
    if (ok(s.chance_now)) return {p: Number(s.chance_now), basis: ["live", "lock", "final"].includes(s.chance_basis) ? s.chance_basis : "live"};
    if (ok(s.chance_lock)) return {p: Number(s.chance_lock), basis: "lock"};
    if (ok(s.chance)) return {p: Number(s.chance), basis: "lock"};
    if (ok(s.chance_fair)) return {p: Number(s.chance_fair), basis: "lock"};
    return null;
  };
  EX.pct0 = p => { const n = Math.round(Number(p) * 100); return (Number(p) > 0 && n < 1 ? "under 1" : Number(p) < 1 && n > 99 ? "over 99" : n) + "%"; };

  /* A person's photo, or their initial on a blue disc. */
  EX.avatar = (p, cls) => {
    const a = EX.el("span", "avatar" + (cls ? " " + cls : ""));
    if (p && p.avatar && cfg && /^[0-9a-f-]{36}\/\d{6,20}\.jpg$/.test(p.avatar)) a.style.backgroundImage = "url(\"" + cfg.url + "/storage/v1/object/public/avatars/" + p.avatar + "\")";
    else a.textContent = ((p && p.name) || "?").trim().charAt(0).toUpperCase();
    a.setAttribute("aria-hidden", "true");
    return a;
  };

  /* A short note at the bottom of the screen. */
  let toastT = null;
  EX.toast = (text, bad) => {
    let t = EX.$("toast");
    if (!t){ t = EX.el("div", "toast"); t.id = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
    t.textContent = text; t.classList.toggle("is-bad", !!bad); t.classList.add("is-on");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("is-on"), 3200);
  };

  /* Share with the phone's own sheet, or copy when there is none. */
  EX.share = async (data) => {
    try { if (navigator.share){ await navigator.share(data); return "shared"; } } catch (e) { if (e && e.name === "AbortError") return "no"; }
    try { await navigator.clipboard.writeText([data.text, data.url].filter(Boolean).join("\n")); EX.toast("Copied. Paste it in the chat."); return "copied"; }
    catch (_) { EX.toast("Could not copy. Select the text and copy it by hand.", true); return "no"; }
  };
  /* Weekly honors, worked out from finished weeks. Status only: no points move.
     Crown: the week's top score. On the Block: the week's lowest score. Escaped: on the Block, then won the next week.
     A week counts once every game in it is final. It needs 3 players who scored that week (a lineup with no pick is exactly 0 and sits out).
     A tie for a spot means nobody gets it. */
  EX.honors = weeks => {
    const done = (weeks || []).filter(w => w.games.length && w.games.every(g => g.status === "final")).sort((x, y) => String(x.week).localeCompare(String(y.week)));
    const out = [], tally = new Map(), bump = (id, k) => { const t = tally.get(id) || {crown:0, block:0, escaped:0}; t[k]++; tally.set(id, t); };
    let prevBlock = null;
    done.forEach(w => {
      const rows = [];
      w.games.forEach(g => { if (!g.b) return; rows.push({id: g.a, pts: Number(g.a_points) || 0, won: g.winner === g.a}, {id: g.b, pts: Number(g.b_points) || 0, won: g.winner === g.b}); });
      const escaped = prevBlock && rows.some(r => r.id === prevBlock && r.won) ? prevBlock : null;
      if (escaped) bump(escaped, "escaped");
      const inPlay = rows.filter(r => r.pts !== 0).sort((x, y) => y.pts - x.pts), n = inPlay.length;
      let crown = null, block = null;
      if (n >= 3){ if (inPlay[0].pts > inPlay[1].pts) crown = inPlay[0].id; if (inPlay[n - 1].pts < inPlay[n - 2].pts) block = inPlay[n - 1].id; }
      if (crown) bump(crown, "crown");
      if (block) bump(block, "block");
      out.push({week: w.week, round: w.round, crown, block, escaped}); prevBlock = block;
    });
    return {weeks: out, tally, last: out[out.length - 1] || null};
  };
  /* ---------- streaks and badges ----------
     Worked out from finished games in the league view. Nothing is stored and no points move.
     A game counts once it is final and has two players. A week off never counts for or against anyone. */
  const byWeek = weeks => [...(weeks || [])].sort((x, y) => String(x.week).localeCompare(String(y.week)));
  const finals = w => (w.games || []).filter(g => g.b && g.status === "final");
  const wonBy = g => { const ap = Number(g.a_points) || 0, bp = Number(g.b_points) || 0; return g.winner === g.a || g.winner === g.b ? g.winner : ap > bp ? g.a : bp > ap ? g.b : null; };
  /* the number a player sees for a week, as a number: badge rules about margins go by what is printed, in page points */
  const shown = n => Number(EX.week(n).replace("−", "-"));

  /* Win streak: matchup wins in a row in one league. A win adds one. A loss ends it. A tie or a week off holds it.
     Gives a Map of player id to wins in a row right now. Losing runs are never counted. */
  EX.streaks = weeks => {
    const run = new Map();
    byWeek(weeks).forEach(w => finals(w).forEach(g => { const win = wonBy(g); if (!win) return; run.set(win, (run.get(win) || 0) + 1); run.set(win === g.a ? g.b : g.a, 0); }));
    return run;
  };

  /* The badges, in shelf order. `rule` is exact and shows on a badge not yet earned. `line` shows once it is earned.
     `season` badges are earned once a season. `mark` is drawn in a 24 by 24 box: `p` are lines, `f` are filled shapes. */
  const CROWN = "M4.5 8.6l3.6 3.3L12 5.5l3.9 6.4 3.6-3.3-1.4 8.4H5.9z", FLAME = "M12 2.6c.7 3.5 5.4 5.5 5.4 10.9a5.4 5.4 0 0 1-10.8 0c0-2.2 1-3.6 2.1-4.7.2 1.7.8 2.7 1.8 3.2C10.3 8.9 10.8 5.4 12 2.6z";
  EX.BADGES = [
    {key:"crown", name:"Crown", rule:"Post the top score of a finished week. Needs 3 players who scored. A tie for the top means no Crown.", line:"Top score in the league. Heavy is the head.",
      mark:{p:[CROWN, "M6.4 19.6h11.2"]}},
    {key:"escaped", name:"Escaped", rule:"Win your matchup the week after you were On the Block.", line:"Off the Block and out the door.",
      mark:{p:["M6.2 11h11.6a1.2 1.2 0 0 1 1.2 1.2v6.6a1.2 1.2 0 0 1-1.2 1.2H6.2A1.2 1.2 0 0 1 5 18.8v-6.6A1.2 1.2 0 0 1 6.2 11z", "M8.4 11V7.4a3.6 3.6 0 0 1 6.9-1.4"], f:["M12 14.1a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z"]}},
    {key:"heater", name:"Heater", rule:"Win 3 matchups in a row.", line:"Three straight. Somebody get a hose.",
      mark:{p:[FLAME], f:["M12 17.4a2 2 0 0 0 2-2c0-1.3-1.2-1.9-2-3.2-.8 1.3-2 1.9-2 3.2a2 2 0 0 0 2 2z"]}},
    {key:"breaker", name:"Streak Breaker", rule:"Beat a player who had won 3 or more in a row.", line:"The streak stops here.",
      mark:{p:[FLAME, "M4.6 19.4L19.4 4.6"]}},
    {key:"slayer", name:"Giant Slayer", rule:"Beat the first place player while you sit in the bottom half of the table. Needs 3 or more players.", line:"The table said no chance. The table was wrong.",
      mark:{p:["M12 2.8l1.9 2.8v8.6h-3.8V5.6z", "M7.8 14.2h8.4", "M12 14.2v4.6"], f:["M12 18.6a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z"]}},
    {key:"photo", name:"Photo Finish", rule:"Win a week by less than 2.0 points.", line:"Won by a hair. Counts the same.",
      mark:{p:["M6 3.4v17.2", "M6 4.6h12.4v8.2H6"], f:["M6 4.6h4.1v4.1H6z", "M14.3 4.6h4.1v4.1h-4.1z", "M10.1 8.7h4.2v4.1h-4.2z"]}},
    {key:"revenge", name:"Revenge", rule:"Beat the player who beat you the last time you two played.", line:"Same matchup. Different ending.",
      mark:{p:["M9 14.6L4.4 10 9 5.4", "M4.6 10H14a5 5 0 0 1 0 10h-3.4"]}},
    {key:"triple", name:"Triple Crown", season:true, rule:"Take 3 Crowns in one season.", line:"Three Crowns in one season. Leave some for the rest.",
      mark:{p:["M4.5 10.4l3.6 3.1L12 7.6l3.9 5.9 3.6-3.1-1.4 7.4H5.9z", "M6.4 20.6h11.2"], f:["M4.5 6.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z", "M12 3.2a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z", "M19.5 6.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"]}},
    {key:"houdini", name:"Houdini", season:true, rule:"Escape twice in one season.", line:"Off the Block twice. No lock holds.",
      mark:{p:["M4 18.4h16", "M8.2 18.4L7.4 7h9.2l-.8 11.4", "M7.9 14.2h8.2"], f:["M19.4 1.6l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8z"]}},
    {key:"sweep", name:"Clean Sweep", season:true, rule:"Beat every other player in your league at least once in one season. Needs 4 or more players.", line:"Every player in the league, beaten at least once.",
      mark:{p:["M20.2 3.8l-7.6 7.6", "M10.6 9.4l4 4-4.2 7.2-7-7z", "M10.4 13.6l-3.2 3.2"]}},
  ];
  EX.FLAME = FLAME;
  EX.badgeOf = key => EX.BADGES.find(b => b.key === key) || null;

  /* Every badge earned in one league season: a list of {key, id, week, round, vs}, oldest first.
     `table` is the league table (who is in the league now). Without it, everyone on the schedule counts.
       Crown           top score of a finished week (EX.honors)
       Escaped         On the Block, then won the next week (EX.honors)
       Heater          the week a win streak reaches 3
       Streak Breaker  beat a player who came in with 3 or more wins in a row
       Giant Slayer    beat the clear first place player while in the bottom half of the table going into that week (3 or more players)
       Photo Finish    won, and the printed scores are less than 2.0 apart
       Revenge         beat the player who won the last meeting of the two (a tied meeting clears it)
       Triple Crown    the third Crown of the season
       Houdini         the second escape of the season
       Clean Sweep     the week a player has beaten every other player now in the league (4 or more players) */
  EX.badges = (weeks, table) => {
    const hz = EX.honors(weeks), list = [], give = (key, id, w, vs) => list.push({key, id, week: w.week, round: w.round, vs: vs || null});
    const all = byWeek(weeks), run = new Map(), rec = new Map(), lastWin = new Map(), beat = new Map(), crowns = new Map(), outs = new Map(), swept = new Set();
    const seen = new Set(); all.forEach(w => (w.games || []).forEach(g => { seen.add(g.a); if (g.b) seen.add(g.b); }));
    const here = table && table.length ? table.map(r => r.id) : [...seen];
    const row = id => { if (!rec.has(id)) rec.set(id, {w:0, t:0, played:0, pf:0}); return rec.get(id); };
    const rate = r => (r.played ? (r.w + r.t / 2) / r.played : 0), perGame = r => (r.played ? r.pf / r.played : 0), pair = (x, y) => (x < y ? x + "|" + y : y + "|" + x);
    all.forEach(w => {
      const hw = hz.weeks.find(x => x.week === w.week), games = finals(w);
      if (hw && hw.crown){ give("crown", hw.crown, w); const n = (crowns.get(hw.crown) || 0) + 1; crowns.set(hw.crown, n); if (n === 3) give("triple", hw.crown, w); }
      if (hw && hw.escaped){ give("escaped", hw.escaped, w); const n = (outs.get(hw.escaped) || 0) + 1; outs.set(hw.escaped, n); if (n === 2) give("houdini", hw.escaped, w); }
      /* the table going into this week, in the same order the league page uses: share of games won, then points a game */
      const order = here.map(id => ({id, r: row(id)})).sort((x, y) => rate(y.r) - rate(x.r) || perGame(y.r) - perGame(x.r) || String(x.id).localeCompare(String(y.id)));
      const clear = order.length >= 3 && order[0].r.played > 0 && (rate(order[0].r) > rate(order[1].r) || perGame(order[0].r) > perGame(order[1].r));
      const top = clear ? order[0].id : null, low = new Set(order.slice(Math.ceil(order.length / 2)).map(x => x.id));
      const res = games.map(g => { const win = wonBy(g); return {g, win, lose: win ? (win === g.a ? g.b : g.a) : null}; });
      res.forEach(({g, win, lose}) => {
        if (!win) return;
        const wp = win === g.a ? g.a_points : g.b_points, lp = win === g.a ? g.b_points : g.a_points;
        if (Math.round((shown(wp) - shown(lp)) * 10) < 20) give("photo", win, w, lose);      /* both scores as printed. The line is 2.0 printed points */
        if (lastWin.get(pair(win, lose)) === lose) give("revenge", win, w, lose);
        if ((run.get(lose) || 0) >= 3) give("breaker", win, w, lose);
        if (top === lose && low.has(win)) give("slayer", win, w, lose);
      });
      res.forEach(({g, win, lose}) => {
        const a = row(g.a), b = row(g.b); a.played++; b.played++; a.pf += Number(g.a_points) || 0; b.pf += Number(g.b_points) || 0;
        lastWin.set(pair(g.a, g.b), win);
        if (!win){ a.t++; b.t++; return; }
        row(win).w++; run.set(lose, 0);
        const n = (run.get(win) || 0) + 1; run.set(win, n); if (n === 3) give("heater", win, w);
        if (!beat.has(win)) beat.set(win, new Set()); beat.get(win).add(lose);
        if (here.length >= 4 && here.includes(win) && !swept.has(win) && here.every(id => id === win || beat.get(win).has(id))){ swept.add(win); give("sweep", win, w); }
      });
    });
    return list;
  };
  /* One player's shelf from a list of earned badges: every badge in order, with how many times and the times it was earned. */
  EX.shelf = (list, id) => EX.BADGES.map(b => { const got = (list || []).filter(x => x.id === id && x.key === b.key); return {badge: b, n: got.length, got}; });
  /* The newest badge a player holds. In the same week the rarer badge wins. */
  const RARE = ["crown", "escaped", "photo", "revenge", "heater", "breaker", "slayer", "houdini", "triple", "sweep"];      /* common first */
  EX.newest = (list, id) => { let best = null, rank = k => RARE.indexOf(k);
    (list || []).forEach(x => { if (x.id !== id) return; if (!best || String(x.week) > String(best.week) || (String(x.week) === String(best.week) && rank(x.key) > rank(best.key))) best = x; });
    return best; };
  /* Drawing. Marks are built node by node from the path data above: no innerHTML, no image files. */
  const NS = "http://www.w3.org/2000/svg";
  const svg = (box, cls) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", box); s.setAttribute("class", cls); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); return s; };
  const path = (d, cls) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); if (cls) p.setAttribute("class", cls); return p; };
  const draw = (into, mark) => { (mark.p || []).forEach(d => into.append(path(d, "mk__l"))); (mark.f || []).forEach(d => into.append(path(d, "mk__f"))); return into; };
  /* A bare mark, for small places like a standings row. */
  EX.mark = (key, cls) => { const b = EX.badgeOf(key); return b ? draw(svg("0 0 24 24", "mk" + (cls ? " " + cls : "")), b.mark) : null; };
  /* The full badge: a six sided medal with the mark inside. `on` false draws the faint outline of a badge not yet earned. */
  EX.badge = (key, on) => {
    const b = EX.badgeOf(key); if (!b) return null;
    const s = svg("0 0 48 48", "bdg" + (b.season ? " bdg--s" : "") + (on === false ? " bdg--no" : "")), g = document.createElementNS(NS, "g");
    g.setAttribute("transform", "translate(12 12)");
    s.append(path("M24 5l16.5 9.5v19L24 43 7.5 33.5v-19z", "bdg__bg"), path("M24 5l16.5 9.5V24h-33v-9.5z", "bdg__top"), path("M24 8.4l13.5 7.8v15.6L24 39.6l-13.5-7.8V16.2z", "bdg__in"), draw(g, b.mark));
    return s;
  };
  /* The win streak chip: a flame and the number of wins in a row. Only ever made for 2 or more. */
  EX.flame = n => {
    const c = EX.el("span", "flame"), s = svg("0 0 24 24", "fl");
    s.append(path(FLAME, "fl__o"), path("M12 18.4a2.6 2.6 0 0 0 2.6-2.6c0-1.7-1.5-2.5-2.6-4.2-1.1 1.7-2.6 2.5-2.6 4.2a2.6 2.6 0 0 0 2.6 2.6z", "fl__i"));
    c.append(s, EX.el("b", null, String(n))); c.title = "Won " + n + " in a row"; c.setAttribute("aria-label", "Win streak, " + n + " in a row");
    return c;
  };
  /* Remember small things on this device (a card already shown, a pick already celebrated). Storage can be off or full, so every use is wrapped.
     `visit` keeps it for this visit only. If storage fails it is remembered until the page is closed. */
  const mem = new Map();
  const box = visit => { try { return visit ? window.sessionStorage : window.localStorage; } catch (_) { return null; } };
  EX.seen = (name, id, visit) => { const k = "exile_" + name, v = String(id); if ((mem.get(k) || []).includes(v)) return true; try { return JSON.parse(box(visit).getItem(k) || "[]").map(String).includes(v); } catch (_) { return false; } };
  EX.remember = (name, id, visit) => {
    const k = "exile_" + name, v = String(id); mem.set(k, (mem.get(k) || []).concat(v));
    try { const b = box(visit), list = JSON.parse(b.getItem(k) || "[]").map(String).filter(x => x !== v); list.push(v); b.setItem(k, JSON.stringify(list.slice(-200))); } catch (_) {}
  };
  /* ---------- small popups made on the spot ----------
     One shared dialog for short explanations, so pages can keep long sentences one tap away instead of on screen.
     `lines` are strings (each a paragraph, set as text) or nodes. `acts` are buttons for the bottom row. */
  EX.popup = (title, lines, acts) => {
    let d = EX.$("p-info");
    if (!d){
      d = EX.el("dialog", "pop pop--info"); d.id = "p-info"; d.setAttribute("aria-labelledby", "p-info-t");
      const inn = EX.el("div", "pop__in"), x = EX.el("button", "pop__x", "\u00d7"), h = EX.el("h2"), b = EX.el("div", "pop__body");
      x.type = "button"; x.setAttribute("aria-label", "Close"); x.addEventListener("click", () => d.close());
      h.id = "p-info-t"; b.id = "p-info-b"; inn.append(x, h, b); d.append(inn); document.body.append(d);
      d.addEventListener("click", e => { if (e.target !== d) return; const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); });
    }
    EX.$("p-info-t").textContent = title;
    const b = EX.$("p-info-b"); b.replaceChildren();
    (lines || []).forEach(t => { if (t) b.append(typeof t === "string" ? EX.el("p", null, t) : t); });
    if (acts && acts.length){ const row = EX.el("div", "actions"); acts.forEach(a => row.append(a)); b.append(row); }
    if (typeof d.showModal === "function"){ if (!d.open) d.showModal(); } else d.setAttribute("open", "");
    return d;
  };
  /* A small button that keeps an explanation one tap away. */
  EX.hint = (label, title, lines, cls) => { const b = EX.el("button", "hint" + (cls ? " " + cls : ""), label); b.type = "button"; b.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); EX.popup(title, typeof lines === "function" ? lines() : lines); }); return b; };

  /* ---------- lock in my lineup ----------
     Final, so it asks first and says what it does. `deadline` is the week's deadline (ISO) or null. `done` runs after the server says yes.
     `skip`: in a week where a skipped slot scores par, {par, picks}: what one scores, and how many picks this player has in. A lineup
     with no pick in would score 0 for the week, and the dialog says so before it is final. */
  EX.lockIn = (deadline, done, skip) => {
    const go = EX.el("button", "btn", "Lock it in"), no = EX.el("button", "btn btn--ghost", "Not yet"), st = EX.el("p", "form__status is-error");
    go.type = no.type = "button"; go.id = "lock-go"; no.id = "lock-no"; st.id = "lock-status"; st.setAttribute("role", "status");
    const list = EX.el("ul", "ticks"), par = skip && typeof skip.par === "number" ? skip.par : null;
    const first = par === null ? "Your empty slots close for this week." : skip.picks > 0 ? "Your empty slots close for this week. Each one scores " + par + ", the same as the average pick." : "Your empty slots close for this week. You have no pick in, so your week would score 0.";
    [first, "Nothing can be added or taken off after that.", "You see their lineup right away."].forEach(t => list.append(EX.el("li", null, t)));
    const d = EX.popup("Lock in my lineup?", [list, "This is final. It cannot be undone." + (deadline ? " If you do nothing, lineups lock " + EX.deadline(deadline) + "." : ""), st], [go, no]);
    no.addEventListener("click", () => d.close());
    go.addEventListener("click", async () => {
      go.disabled = true; st.textContent = "";
      try { const out = await EX.call("league", {action:"lockin"}); d.close(); EX.toast("Locked in."); if (done) done(out); }
      catch (e) { st.textContent = e.message; go.disabled = false; }
    });
    return d;
  };
  EX.calm = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) { return false; } };
  EX.login = () => { location.href = "/account?in=1&next=" + encodeURIComponent(location.pathname + location.search); };
  EX.show = (views, id) => views.forEach(v => { const n = EX.$(v); if (n) n.hidden = v !== id; });
  /* what somebody reads when a page stops: the sentence of the server, and never the words of a script that broke */
  EX.why = e => e && e.message && !(e instanceof TypeError || e instanceof ReferenceError || e instanceof RangeError || e instanceof SyntaxError) ? e.message : "Something broke on our side. Try again in a minute.";
})();
