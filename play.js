/* The board: your five slots for the week, and adding a play from a screenshot.
   The server decides everything that matters: what the screenshot says, which week a play belongs to,
   when it locks and what it is worth. This file shows that and collects your confirmation.
   The image is shrunk on your device, sent once to be read, and never stored. */
(function(){
  "use strict";
  const cfg = window.EXILE && window.EXILE.supabase, $ = id => document.getElementById(id);
  const VIEWS = ["b-wait", "b-oops", "b-out", "b-in"];
  const show = id => VIEWS.forEach(v => { $(v).hidden = v !== id; });
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; return n; };
  $("b-reload").addEventListener("click", () => location.reload());
  if (!window.supabase || !cfg){ $("b-oops-d").textContent = "A file this page needs did not load. Reload the page, or write to hello@joinexile.com."; show("b-oops"); return; }

  const sb = window.supabase.createClient(cfg.url, cfg.key);
  const KIND = {stock:"Stock", etf:"Fund", crypto:"Crypto", bet:"Bet", parlay:"Parlay", contract:"Contract", holdings:"Holdings"};
  const HOLD = ["stock", "etf", "crypto"];
  const PREDICTION_APP = /kalshi|polymarket|predict|event contract|forecast/i;
  let me = null, board = null, skew = 0, tab = "next", read = null, note = null, busy = false, tick = null;

  async function call(body){
    const got = await sb.auth.getSession();
    const token = got && got.data && got.data.session && got.data.session.access_token;
    if (!token) throw new Error("Your login ran out. Log in again, then retry.");
    let res;
    try { res = await fetch(cfg.url + "/functions/v1/receipts", {method:"POST", headers:{"Content-Type":"application/json", "apikey":cfg.key, "Authorization":"Bearer " + token}, body: JSON.stringify(body)}); }
    catch (_) { throw new Error("Could not reach the server. Check your connection and try again."); }
    let out = null;
    try { out = await res.json(); } catch (_) {}
    if (!res.ok){ const e = new Error((out && out.error) || "That did not work. Try again."); e.status = res.status; throw e; }
    return out || {};
  }

  /* ---------- words and numbers ---------- */
  const NY = "America/New_York";
  const dNY = new Intl.DateTimeFormat("en-US", {timeZone:NY, weekday:"short", month:"short", day:"numeric"});
  const tNY = new Intl.DateTimeFormat("en-US", {timeZone:NY, hour:"numeric", minute:"2-digit"});
  const whenNY = iso => { const d = new Date(iso); return dNY.format(d) + ", " + tNY.format(d).toLowerCase() + " ET"; };
  const whenLocal = iso => new Date(iso).toLocaleString("en-US", {weekday:"short", month:"short", day:"numeric", hour:"numeric", minute:"2-digit"}).replace(/\s?([AP])M$/, (m, a) => " " + a.toLowerCase() + "m");
  const nowMs = () => Date.now() + skew;
  function until(iso){
    let mins = Math.round((Date.parse(iso) - nowMs()) / 60000);
    if (!(mins > 0)) return "";
    const d = Math.floor(mins / 1440); mins -= d * 1440;
    const h = Math.floor(mins / 60), m = mins - h * 60, s = (n, w) => n + " " + w + (n === 1 ? "" : "s");
    if (d) return "in " + s(d, "day") + (h ? " " + s(h, "hour") : "");
    if (h) return "in " + s(h, "hour") + (m ? " " + s(m, "minute") : "");
    return "in " + s(m, "minute");
  }
  const trim = n => (Math.round(n * 100) / 100).toFixed(2).replace(/\.?0+$/, "");
  const pts = n => (n > 0 ? "+" : n < 0 ? "−" : "") + trim(Math.abs(n));
  const oddsText = o => (o > 0 ? "+" : "−") + Math.abs(o);
  const pct = p => (Math.round(p * 1000) / 10).toFixed(1).replace(/\.0$/, "") + "%";

  /* The same sums the server does, so the sheet can show what a play is worth while you check it.
     The server's numbers are the ones that count. */
  function chanceFromOdds(o){ return !Number.isInteger(o) || Math.abs(o) < 100 || Math.abs(o) > 100000 ? null : (o < 0 ? -o / (-o + 100) : 100 / (o + 100)); }
  function mathFor(kind, odds, price, legs){
    let fair = null;
    if (kind === "contract" && price !== null && price >= 1 && price <= 99) fair = price / 100;
    else {
      const b = odds === null ? null : chanceFromOdds(odds);
      if (b !== null) fair = Math.min(0.99, Math.max(0.01, b / Math.pow(1.0476, kind === "parlay" ? Math.max(2, legs || 2) : kind === "contract" ? 0 : 1)));
    }
    return fair === null ? null : {fair, hit: 10 * (1 - fair), miss: -10 * fair};
  }
  function parseOdds(s){
    const m = String(s || "").trim().replace(/−/g, "-").match(/^([+-]?)(\d{3,6})$/);
    if (!m) return null;
    const n = parseInt(m[2], 10);
    return m[1] === "-" ? -n : n;
  }
  function mathRow(host, hit, miss, double){
    host.textContent = "";
    const k = double ? 2 : 1;
    const a = el("span", "pos"); a.append("Hits ", el("b", "", pts(hit * k)));
    const b = el("span", "neg"); b.append("Misses ", el("b", "", pts(miss * k)));
    host.append(a, b);
  }

  /* ---------- the board ---------- */
  function say(text, kind){ const s = $("b-status"); s.textContent = text || ""; s.classList.toggle("is-error", kind === "error"); s.classList.toggle("is-good", kind === "good"); }

  function slotCard(n, p){
    const li = el("li", "slot" + (p ? "" : " slot--empty") + (p && p.captain ? " is-captain" : ""));
    const num = el("span", "slot__n", String(n)); num.setAttribute("aria-hidden", "true");
    li.append(num, el("span", "sr", "Slot " + n + ". "));
    if (!p){
      const body = el("div");
      body.append(el("h3", "slot__title", "Empty slot"), el("p", "slot__sub", "Left empty, it scores as the S&P 500's week."));
      li.appendChild(body);
      return li;
    }
    const open = nowMs() < Date.parse(p.locks_at), holding = HOLD.includes(p.kind), body = el("div");

    const top = el("div", "slot__top");
    top.append(el("span", "pill", KIND[p.kind] || "Play"), el("span", "tag tag--plain", "Receipt"));
    if (p.captain) top.appendChild(el("span", "pill pill--cap", "Captain, counts double"));
    const ch = p.checks || {};
    if (Array.isArray(ch.edited) && ch.edited.length) top.appendChild(el("span", "pill pill--flag", "Edited by you"));
    if (ch.boost) top.appendChild(el("span", "pill pill--flag", "Boost not counted"));
    body.appendChild(top);
    body.appendChild(el("h3", "slot__title", p.label));

    let sub;
    if (holding) sub = "1 point for every " + trim(Number(p.scale)) + "% it moves this week" + (p.platform ? ". From " + p.platform : "") + ".";
    else {
      const price = p.odds_american !== null ? oddsText(p.odds_american) : trim(Number(p.price_cents)) + "¢";
      sub = price + ", fair chance " + pct(Number(p.chance_fair)) + (p.starts_at ? ". Starts " + whenLocal(p.starts_at) : "") + ".";
    }
    body.appendChild(el("p", "slot__sub", sub));
    if (Array.isArray(p.legs) && p.legs.length){ const ul = el("ul", "slot__legs"); p.legs.forEach(l => ul.appendChild(el("li", "", l.label))); body.appendChild(ul); }

    if (p.points !== null && p.points !== undefined){
      const m = el("div", "math"), sp = el("span", Number(p.points) >= 0 ? "pos" : "neg"); sp.append("Scored ", el("b", "", pts(Number(p.points)))); m.appendChild(sp); body.appendChild(m);
    } else if (!holding && p.hit !== null){ const m = el("div", "math"); mathRow(m, p.hit, p.miss, p.captain); body.appendChild(m); }

    const foot = el("div", "slot__foot");
    foot.appendChild(el("p", "slot__lock" + (open ? " is-open" : ""), open ? "You can change this until " + (holding ? whenNY(p.locks_at) : whenLocal(p.locks_at)) + "." : "Locked in."));
    if (open){
      const acts = el("div", "slot__acts");
      const cap = el("button", "btn btn--ghost btn--small", p.captain ? "Remove captain" : "Make captain"); cap.type = "button";
      cap.setAttribute("aria-label", (p.captain ? "Remove captain from " : "Make captain: ") + p.label);
      cap.addEventListener("click", () => act({action:"captain", id:p.id, on:!p.captain}, cap, p.captain ? "Captain removed." : p.label + " is your captain. Its points count double."));
      const rm = el("button", "btn btn--danger btn--small", "Remove"); rm.type = "button";
      rm.setAttribute("aria-label", "Remove " + p.label);
      rm.addEventListener("click", () => act({action:"remove", id:p.id}, rm, p.label + " was taken off your board."));
      acts.append(cap, rm); foot.appendChild(acts);
    }
    body.appendChild(foot);
    li.appendChild(body);
    return li;
  }

  async function act(body, btn, done){
    if (busy) return;
    busy = true; btn.disabled = true; say("");
    try { const out = await call(body); take(out.board); paint(); say(done, "good"); }
    catch (e) { say(e.message, "error"); btn.disabled = false; }
    finally { busy = false; }
  }

  function take(b){ board = b; skew = Date.parse(b.now) - Date.now(); }

  function paint(){
    if (!board) return;
    const w = board.weeks[tab], plays = board.plays[tab] || [];
    $("b-tab-live").setAttribute("aria-pressed", String(tab === "live"));
    $("b-tab-next").setAttribute("aria-pressed", String(tab === "next"));
    const line = $("b-line"); line.textContent = "";
    if (tab === "next"){
      const left = until(w.lock);
      line.append("Locks ", el("b", "", whenNY(w.lock)), left ? ", " + left + "." : ".", " Stocks and crypto have to be on it by then. Bets for that weekend can be added until the market opens after it.");
    } else {
      line.append("Running until ", el("b", "", whenNY(w.end)), ". ", board.bets_open ? "Bets can still be added until " + whenNY(w.bets_close) + "." : "Bets for this week are closed. Stocks and crypto for it locked at the bell.");
    }
    $("b-s-lock").textContent = whenNY(w.lock);
    $("b-s-bets").textContent = whenNY(w.bets_close);
    $("b-s-slots").textContent = plays.length + " of " + board.slots;
    const ol = $("b-slots"); ol.textContent = "";
    for (let n = 1; n <= board.slots; n++) ol.appendChild(slotCard(n, plays.find(p => p.slot === n) || null));
    const add = $("b-add");
    add.disabled = board.reads_left <= 0;
    add.title = board.reads_left <= 0 ? "That is a lot of screenshots for one day. Try again tomorrow." : "";
  }

  $("b-tab-live").addEventListener("click", () => { tab = "live"; say(""); paint(); });
  $("b-tab-next").addEventListener("click", () => { tab = "next"; say(""); paint(); });

  async function load(){
    const b = await call({action:"board"});
    take(b);
    /* Open on the week where something can still be done: the live one if it has plays or still takes bets. */
    tab = (b.plays.live.length || b.bets_open) && !b.plays.next.length ? "live" : "next";
    paint();
  }

  /* ---------- adding a play ---------- */
  const dlg = $("add"), STEPS = ["add-pick", "add-wait", "add-no", "add-yn", "add-hold"];
  const step = id => STEPS.forEach(x => { $(x).hidden = x !== id; });
  function openSheet(){
    read = null; note = null; $("add-file").value = ""; $("add-pick-s").textContent = ""; $("add-pick-s").classList.remove("is-error");
    step("add-pick");
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }
  function closeSheet(){ if (dlg.open && typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open"); }
  function again(){ read = null; note = null; $("add-file").value = ""; $("add-pick-s").textContent = ""; step("add-pick"); }
  $("b-add").addEventListener("click", openSheet);
  $("add-x").addEventListener("click", closeSheet);
  $("add-again").addEventListener("click", again);
  dlg.querySelectorAll("[data-again]").forEach(b => b.addEventListener("click", again));
  dlg.addEventListener("click", e => { if (e.target === dlg) closeSheet(); });   // a tap on the dimmed backdrop

  /* Shrink the image on the device and turn it into a JPG. That keeps the upload small
     and drops the hidden data a phone adds to a picture, such as where it was taken. */
  function shrink(file){
    return new Promise((resolve, reject) => {
      if (file.size > 25e6) return reject(new Error("That image is too large. Try a normal screenshot."));
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        try {
          const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
          const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
          const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          const data = c.toDataURL("image/jpeg", 0.9);
          resolve({data: data.slice(data.indexOf(",") + 1), type: "image/jpeg"});
        } catch (_) { reject(new Error("That image could not be opened. Try a screenshot.")); }
        finally { URL.revokeObjectURL(url); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("This browser could not open that file. Use a screenshot.")); };
      img.src = url;
    });
  }

  $("add-file").addEventListener("change", async e => {
    const file = e.target.files && e.target.files[0];
    if (!file || busy) return;
    busy = true; step("add-wait");
    try {
      const img = await shrink(file);
      let tz = "America/New_York"; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz; } catch (_) {}
      const out = await call({action:"read", image: img.data, media_type: img.type, tz});
      if (typeof out.reads_left === "number") board.reads_left = out.reads_left;
      if (!out.ok){ $("add-no-why").textContent = out.blocked || "That does not look like a bet, a trade or a position."; step("add-no"); $("add-again").focus(); return; }
      read = out.read; note = out.note;
      if (read.kind === "holdings" || HOLD.includes(read.kind)) fillHold(); else fillYN();
    } catch (err) {
      step("add-pick"); $("add-file").value = "";
      const s = $("add-pick-s"); s.classList.add("is-error"); s.textContent = err.message;
    } finally { busy = false; }
  });

  /* a bet, a parlay or a contract */
  function ynValues(){
    const usePrice = !$("yn-price-wrap").hidden;
    const odds = usePrice ? null : parseOdds($("yn-odds").value);
    const p = usePrice ? parseFloat($("yn-price").value) : NaN;
    return {usePrice, odds, price: isFinite(p) ? p : null};
  }
  function ynMath(){
    const v = ynValues(), m = mathFor(read.kind, v.odds, v.price, read.legs.length), host = $("yn-math");
    if (!m){ host.textContent = ""; return; }
    mathRow(host, m.hit, m.miss, $("yn-cap").checked);
    const c = el("span"); c.append("Fair chance ", el("b", "", pct(m.fair))); host.appendChild(c);
  }
  function fillYN(){
    $("yn-kind").textContent = KIND[read.kind] || "Play";
    $("yn-from").textContent = read.platform ? "from " + read.platform : "";
    $("yn-label").value = read.label || "";
    const legs = $("yn-legs"); legs.textContent = ""; legs.hidden = !read.legs.length;
    read.legs.forEach(l => legs.appendChild(el("li", "", l.label + (l.odds_american ? " (" + oddsText(l.odds_american) + ")" : ""))));
    const usePrice = read.kind === "contract" && (read.price_cents !== null || read.odds_american === null);
    $("yn-price-wrap").hidden = !usePrice; $("yn-odds-wrap").hidden = usePrice;
    $("yn-price").value = read.price_cents !== null ? String(read.price_cents) : "";
    $("yn-odds").value = read.odds_american !== null ? (read.odds_american > 0 ? "+" : "-") + Math.abs(read.odds_american) : "";
    $("yn-start").value = read.event_start_local || "";
    $("yn-start-note").textContent = read.kind === "contract" ? "optional" : (read.event_start_local ? "check it" : "not on the slip, add it");
    $("yn-cap").checked = false;
    $("yn-21").checked = false;
    $("yn-21-row").hidden = !(read.kind !== "contract" && !board.adult21 && !PREDICTION_APP.test(read.platform || ""));
    const s = $("yn-status"); s.classList.remove("is-error");
    s.textContent = read.has_boost ? "This slip shows a boost. Boosts are not counted. The play scores at the normal odds."
      : read.confidence === "low" ? "Parts of this were hard to read. Check every field against your slip." : "";
    ynMath();
    step("add-yn"); $("yn-label").focus();
  }
  ["yn-odds", "yn-price"].forEach(id => $(id).addEventListener("input", ynMath));
  $("yn-cap").addEventListener("change", ynMath);

  $("add-yn").addEventListener("submit", async e => {
    e.preventDefault();
    if (busy || !read) return;
    const s = $("yn-status"), fail = (t, focus) => { s.classList.add("is-error"); s.textContent = t; if (focus) $(focus).focus(); };
    const label = $("yn-label").value.trim(), v = ynValues(), startRaw = $("yn-start").value;
    if (!label) return fail("Give the play a short name.", "yn-label");
    if (v.usePrice ? !(v.price >= 1 && v.price <= 99) : v.odds === null) return fail(v.usePrice ? "Add the price you paid, from 1 to 99 cents." : "Add the odds from the slip, like +150 or -110.", v.usePrice ? "yn-price" : "yn-odds");
    let starts = null;
    if (startRaw){ const d = new Date(startRaw); if (isNaN(d.getTime())) return fail("That start time could not be read.", "yn-start"); starts = d.toISOString(); }
    else if (read.kind !== "contract") return fail("Add when it starts. A play has to be locked in before then.", "yn-start");
    const needs21 = !$("yn-21-row").hidden;
    if (needs21 && !$("yn-21").checked) return fail("Tick the box to confirm you are 21 or older.", "yn-21");
    busy = true; $("yn-go").disabled = true; s.classList.remove("is-error"); s.textContent = "Locking it in.";
    try {
      const out = await call({action:"lock", note, play:{kind:read.kind, label, odds_american:v.odds, price_cents:v.price, starts_at:starts}, captain:$("yn-cap").checked, adult21: needs21 ? true : undefined});
      take(out.board); tab = out.week === board.weeks.live.id ? "live" : "next";
      closeSheet(); paint(); say("Locked in. You have 10 minutes to take it back.", "good");
    } catch (err) {
      if (err.status === 428) $("yn-21-row").hidden = false;
      fail(err.message);
    } finally { busy = false; $("yn-go").disabled = false; }
  });

  /* one holding, or several from a portfolio screenshot */
  function fillHold(){
    const list = read.kind === "holdings" ? read.holdings : [{ticker: read.ticker, name: "", kind: read.kind}];
    const onBoard = new Set((board.plays.next || []).map(p => p.ticker).filter(Boolean));
    const free = board.slots - (board.plays.next || []).length;
    $("hold-from").textContent = read.platform ? "from " + read.platform : "";
    const host = $("hold-list"); host.textContent = "";
    let picked = 0;
    list.forEach(h => {
      const lab = el("label", "chip"), box = el("input"); box.type = "checkbox"; box.name = "ticker"; box.value = h.ticker;
      const have = onBoard.has(h.ticker);
      box.disabled = have;
      if (!have && picked < free){ box.checked = true; picked++; }
      lab.append(box, el("span", "", h.ticker + (have ? ", already on it" : "")));
      if (h.name) lab.title = h.name;
      host.appendChild(lab);
    });
    $("hold-legend").textContent = list.length > 1 ? "Pick up to " + Math.max(free, 0) + " for next week's board" : "This goes on next week's board";
    $("hold-note").textContent = "Locks " + whenNY(board.weeks.next.lock) + ". You can swap it out until then. A holding scores on how the price moves over the week, not on what you paid.";
    const s = $("hold-status"); s.classList.remove("is-error"); s.textContent = "";
    $("hold-go").disabled = free <= 0;
    if (free <= 0){ s.classList.add("is-error"); s.textContent = "Next week's board is full. Take a play off first."; }
    host.onchange = ev => {
      const on = host.querySelectorAll("input:checked");
      if (on.length > free){ ev.target.checked = false; s.classList.add("is-error"); s.textContent = "That board has room for " + free + ". Untick one to pick another."; }
      else { s.classList.remove("is-error"); s.textContent = ""; }
    };
    step("add-hold");
    const first = host.querySelector("input:not(:disabled)"); if (first) first.focus();
  }

  $("add-hold").addEventListener("submit", async e => {
    e.preventDefault();
    if (busy || !read) return;
    const s = $("hold-status"), tickers = Array.from($("hold-list").querySelectorAll("input:checked")).map(b => b.value);
    if (!tickers.length){ s.classList.add("is-error"); s.textContent = "Pick at least one."; return; }
    busy = true; $("hold-go").disabled = true; s.classList.remove("is-error"); s.textContent = "Adding.";
    try {
      const out = await call({action:"lock", note, tickers});
      take(out.board); tab = "next";
      closeSheet(); paint(); say(tickers.join(", ") + (tickers.length > 1 ? " are" : " is") + " on next week's board. You can swap until it locks.", "good");
    } catch (err) { s.classList.add("is-error"); s.textContent = err.message; }
    finally { busy = false; $("hold-go").disabled = false; }
  });

  /* ---------- which view ---------- */
  async function enter(session){
    if (!session){ me = null; board = null; if (window.EXILE.setSignedIn) window.EXILE.setSignedIn(false); if (tick) clearInterval(tick); closeSheet(); show("b-out"); return; }
    if (me && me.id === session.user.id) return;
    me = session.user;
    if (window.EXILE.setSignedIn) window.EXILE.setSignedIn(true);
    try { await load(); }
    catch (e) { me = null; $("b-oops-d").textContent = e.message; show("b-oops"); return; }
    show("b-in");
    /* Keep "in 2 hours" and the lock state honest while the page sits open, and reload when it comes back into view. */
    if (tick) clearInterval(tick);
    tick = setInterval(() => { if (!document.hidden && !dlg.open) paint(); }, 60000);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && me && !busy && !dlg.open) call({action:"board"}).then(b => { take(b); paint(); }).catch(() => {}); });
  sb.auth.onAuthStateChange((event, session) => { setTimeout(() => enter(session), 0); });
  sb.auth.getSession().then(({data}) => enter(data.session)).catch(() => show("b-oops"));
})();
