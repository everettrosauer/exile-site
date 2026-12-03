/* The board: your five slots for the week, and adding a play from a screenshot.
   The server decides everything that matters: what the screenshot says, which game it is, the odds it scores at,
   which week it belongs to and when it locks. This file shows that and collects your confirmation.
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
  const KIND = {stock:"Stock", etf:"Fund", crypto:"Crypto", bet:"Bet", parlay:"Parlay", contract:"Contract", option:"Option", holdings:"Positions"};
  const DONE = {won:"Hit", lost:"Miss", push:"Push", void:"Void", final:"Final"};
  const HOLD = ["stock", "etf", "crypto"], YESNO = ["bet", "parlay", "contract"];
  const PREDICTION_APP = /kalshi|polymarket|predict|event contract|forecast/i;
  const dlg = $("add"), STEPS = ["add-pick", "add-wait", "add-no", "add-form"];
  const HINT = {"Lock":"A favorite: 60% chance or better.", "Toss up":"A bet between 35% and 60%.", "Long shot":"Under 35%. Most parlays land here.", "Flex":"Any bet, stock, crypto or option."};
  const FEED_GRADES = ["moneyline", "spread", "total"];
  const LEG = {won:"Hit", lost:"Miss", push:"Push"};
  const move = v => { const n = Number(v); return (n > 0 ? "+" : n < 0 ? "\u2212" : "") + Math.abs(n).toFixed(1).replace(/\.0$/, "") + "%"; };
  let me = null, board = null, skew = 0, tab = "live", got = null, busy = false, tick = null;

  async function call(body){
    const s = await sb.auth.getSession();
    const token = s && s.data && s.data.session && s.data.session.access_token;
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
  const dayNY = iso => dNY.format(new Date(iso));
  const whenNY = iso => { const d = new Date(iso); return dNY.format(d) + ", " + tNY.format(d).toLowerCase() + " ET"; };
  const weekName = id => new Date(id + "T12:00:00Z").toLocaleDateString("en-US", {timeZone:"UTC", month:"short", day:"numeric"});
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
  const pts = n => (n > 0 ? "+" : n < 0 ? "−" : "") + (Math.round(Math.abs(n) * 10) / 10).toFixed(1);
  const pct = p => (Math.round(p * 1000) / 10).toFixed(1).replace(/\.0$/, "") + "%";
  const take = b => { board = b; skew = Date.parse(b.now) - Date.now(); };
  const say = (text, bad) => { const s = $("b-status"); s.textContent = text || ""; s.classList.toggle("is-error", !!bad); };

  /* ---------- the board ---------- */
  function tagsFor(p){
    const t = [], c = p.checks || {};
    if (p.captain) t.push(["Captain, counts double", "pill--blue"]);
    if (c.odds === "feed") t.push(["Exile's line", ""]);
    else if (c.odds === "mixed") t.push(["Exile's line and slip", ""]);
    else if (c.odds === "slip" || c.odds === "standard cut") t.push(["Slip odds", ""]);
    if (c.edited && c.edited.length) t.push(["Edited by you", ""]);
    if (c.old_slip) t.push(["Old slip", ""]);
    if (c.boost) t.push(["Boosted", ""]);
    if (c.same_slip_elsewhere) t.push(["Same slip on another board", ""]);
    if (c.cashed_out) t.push(["Cashed out", ""]);
    if (c.settled_by === "receipt") t.push(["Settled by screenshot", ""]);
    if (c.rolled) t.push(["Rolled over", ""]);
    if (c.auto_miss) t.push(["Never settled, counts as a miss", ""]);
    if (c.no_result) t.push(["No final score", ""]);
    if (c.no_price) t.push(["No public price", ""]);
    if (c.push_dropped) t.push(["A pick pushed", ""]);
    if (c.unreadable) t.push(["Could not be graded", ""]);
    return t;
  }

  async function act(body, done){
    if (busy) return;
    busy = true; say("");
    try { const out = await call(body); take(out.board); paint(); say(done); }
    catch (e) { say(e.message, true); }
    finally { busy = false; }
  }

  /* Where a play would land: the slot for its risk if that is free, else a Flex. Mirrors the server. */
  function landing(chance, weekId){
    const key = weekId === board.weeks.live.id ? "live" : weekId === board.weeks.next.id ? "next" : null;
    const taken = new Set(((key && board.plays[key]) || []).map(p => p.slot)), L = board.lineup;
    const tier = chance === null || chance === undefined ? null : chance >= 0.6 ? "Lock" : chance >= 0.35 ? "Toss up" : "Long shot";
    if (tier){ const s = L.indexOf(tier) + 1; if (s && !taken.has(s)) return {name: tier, tier, own: true}; }
    let flex = 0;
    for (let s = 1; s <= L.length; s++) if (L[s - 1] === "Flex" && !taken.has(s)) flex++;
    return {name: flex ? "Flex" : null, tier, own: false, flex};
  }
  const feedGrades = legs => Array.isArray(legs) && legs.length > 0 && legs.every(l => l && l.event_id && FEED_GRADES.includes(l.market));
  const twoTap = (btn, label, go) => btn.addEventListener("click", () => {
    if (btn.dataset.sure) return go();
    btn.dataset.sure = "1"; btn.textContent = "Tap again to confirm";
    setTimeout(() => { delete btn.dataset.sure; btn.textContent = label; }, 4000);
  });

  function settle(p){
    const pick = el("input"); pick.type = "file"; pick.accept = "image/png,image/jpeg,image/webp";
    pick.addEventListener("change", async () => {
      const file = pick.files && pick.files[0];
      if (!file || busy) return;
      busy = true; say("Reading the settled slip.");
      try { const img = await shrink(file); const out = await call({action:"settle", id:p.id, image:img.data, media_type:img.type}); take(out.board); paint(); say("Settled."); }
      catch (e) { say(e.message, true); }
      finally { busy = false; }
    });
    pick.click();
  }

  function slotCard(n, p){
    const li = el("li", "slot"), spot = board.lineup[n - 1], main = el("div");
    main.append(el("span", "slot__spot", spot));
    if (!p){
      li.classList.add("is-empty");
      main.append(el("p", null, HINT[spot] || ""));
      const b = el("button", "mini", "Add"); b.type = "button"; b.addEventListener("click", openSheet);
      li.append(main, b);
      return li;
    }
    if (p.captain) li.classList.add("is-cpt");
    const side = el("div", "slot__side"), x = p.captain ? 2 : 1, now = nowMs(), started = now >= Date.parse(p.starts_at), c0 = p.checks || {};
    main.append(el("h3", null, p.label));
    main.append(el("p", "slot__meta", [KIND[p.kind] || "Play", p.platform].filter(Boolean).join(", ")));
    let more = "";
    if (HOLD.includes(p.kind)) more = "1 point for every " + trim(Number(p.scale)) + "% it moves. Counts from " + whenNY(p.starts_at) + (p.ends_at ? " to " + whenNY(p.ends_at) : "") + ".";
    else if (p.kind === "option") more = "Hits if " + p.ticker + " closes " + (p.side === "put" ? "below " : "above ") + trim(Number(p.strike)) + " on " + dayNY(p.ends_at || p.starts_at) + ". The chance is set at " + whenNY(p.starts_at) + ".";
    else if (p.starts_at) more = (started ? "Started " : "Starts ") + whenNY(p.starts_at) + ".";
    if (more) main.append(el("p", "slot__more", more));
    if (c0.rolled && p.open) main.append(el("p", "slot__more", "Carried over from last week. Take it off before it locks if you sold."));
    const legs = Array.isArray(p.legs) ? p.legs.filter(l => l && l.label) : [];
    if (legs.length > 1){
      const ul = el("ul", "slot__legs");
      legs.forEach(l => { const i = el("li", LEG[l.out] ? "is-" + l.out : "", l.label); i.append(el("span", null, LEG[l.out] || (started ? "Waiting" : ""))); ul.append(i); });
      main.append(ul);
    }
    const tags = tagsFor(p);
    if (tags.length){ const w = el("div", "slot__tags"); tags.forEach(t => w.append(el("span", ("pill " + t[1]).trim(), t[0]))); main.append(w); }

    const box = el("div", "slot__pts num");
    if (p.status !== "locked" && p.points !== null && p.points !== undefined){
      const v = Number(p.points);
      box.textContent = pts(v); box.classList.add(v >= 0 ? "pos" : "neg");
      box.append(el("small", null, (DONE[p.status] || "Final") + (p.status === "final" && p.move_pct !== null ? ", " + move(p.move_pct) : "")));
    } else if (HOLD.includes(p.kind) && p.points !== null && p.points !== undefined){
      const v = Number(p.points);
      box.textContent = pts(v); box.classList.add(v >= 0 ? "pos" : "neg"); box.append(el("small", null, "So far, " + move(p.move_pct)));
    } else if (p.hit !== null && p.hit !== undefined){
      box.textContent = pts(p.hit * x);
      box.append(el("small", null, "or " + pts(p.miss * x) + ", " + pct(Number(p.chance_fair)) + " chance"));
    } else {
      box.textContent = started ? "Live" : "Set";
      box.append(el("small", null, p.kind === "option" ? "Chance set at the bell" : "Points land when it ends"));
    }
    side.append(box);
    const acts = el("div", "slot__acts");
    if (p.open){
      const c = el("button", "mini", p.captain ? "Remove Captain" : "Make Captain"); c.type = "button";
      c.addEventListener("click", () => act({action:"captain", id:p.id, on:!p.captain}, p.captain ? "Captain removed." : "Captain set."));
      const r = el("button", "mini mini--no", "Remove"); r.type = "button";
      twoTap(r, "Remove", () => act({action:"remove", id:p.id}, "Removed."));
      acts.append(c, r);
    } else if (p.status === "locked" && HOLD.includes(p.kind) && p.ends_at && now < Date.parse(p.ends_at) && !(p.checks && p.checks.cashed_out)){
      const c = el("button", "mini", "Cash out"); c.type = "button";
      twoTap(c, "Cash out", () => act({action:"cashout", id:p.id}, "Cashed out. It stops counting at the next bell."));
      acts.append(c);
    } else if (p.status === "locked" && YESNO.includes(p.kind) && started && !feedGrades(p.legs)){
      const c = el("button", "mini", "Settle with a screenshot"); c.type = "button";
      c.addEventListener("click", () => settle(p));
      acts.append(c);
    }
    if (acts.children.length) side.append(acts);
    let state = "Locked";
    if (p.open) state = "Open " + (until(p.locks_at) ? "for " + until(p.locks_at).replace(/^in /, "") : "");
    else if (p.status !== "locked") state = "Final";
    else if (YESNO.includes(p.kind) && started) state = feedGrades(p.legs) ? "Exile grades this from the final score" : "Needs the settled slip";
    side.append(el("span", "cap", state));
    li.append(main, side);
    return li;
  }

  function paint(){
    if (!board) return;
    const w = board.weeks[tab], plays = board.plays[tab] || [];
    $("tab-live").setAttribute("aria-selected", String(tab === "live"));
    $("tab-next").setAttribute("aria-selected", String(tab === "next"));
    const wk = $("b-week"); wk.replaceChildren();
    if (tab === "live") wk.append(el("b", null, "This week"), el("span", null, "Runs through Sunday night."), el("span", null, "Stocks stop counting " + whenNY(w.last_close) + "."));
    else wk.append(el("b", null, "Next week"), el("span", null, "Starts Monday."), el("span", null, "Bets on next week's games can go on now."));
    const list = $("b-slots"); list.replaceChildren();
    for (let n = 1; n <= board.lineup.length; n++) list.append(slotCard(n, plays.find(p => p.slot === n) || null));
    const scored = plays.filter(p => p.points !== null && p.points !== undefined), sum = scored.reduce((a, p) => a + Number(p.points), 0);
    $("b-sub").textContent = "Week of " + weekName(w.id) + ". " + plays.length + " of " + board.lineup.length + " slots filled." + (scored.length ? " " + pts(sum) + " points so far." : "");
    $("b-foot").textContent = "Every play locks when it starts. Points land when it ends.";
  }
  $("tab-live").addEventListener("click", () => { tab = "live"; paint(); });
  $("tab-next").addEventListener("click", () => { tab = "next"; paint(); });

  async function load(){ take(await call({action:"board"})); paint(); }

  /* ---------- adding a play ---------- */
  const step = id => STEPS.forEach(s => { $(s).hidden = s !== id; });
  function openSheet(){
    got = null; $("add-file").value = ""; $("add-pick-status").textContent = ""; $("add-status").textContent = "";
    $("add-left").textContent = board ? board.reads_left + " reads left today." : "";
    step("add-pick");
    if (typeof dlg.showModal === "function"){ if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
  }
  function closeSheet(){ if (dlg.open && typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open"); }
  $("b-add").addEventListener("click", openSheet);
  $("add-again").addEventListener("click", openSheet);
  $("add-other").addEventListener("click", openSheet);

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

  function legsList(ul, line){
    ul.replaceChildren();
    ((line && line.legs) || []).forEach(l => {
      const li = el("li", l.game ? null : "is-off");
      li.append(el("span", null, l.label), el("em", null, l.fair !== null && l.fair !== undefined ? pct(l.fair) : ""));
      li.append(el("small", null, l.game ? l.game + ". " + whenNY(l.starts) + (l.src === "feed" ? ". Priced by Exile." : ". Slip odds.") : "Game not found. Scored from the slip."));
      ul.append(li);
    });
    ul.hidden = !ul.children.length;
  }

  function lineBox(chance, x){
    const box = $("got-line");
    if (chance === null || chance === undefined){ box.hidden = true; return; }
    box.hidden = false;
    $("got-chance").textContent = pct(chance);
    $("got-hit").textContent = pts(10 * (1 - chance) * x);
    $("got-miss").textContent = pts(-10 * chance * x);
  }
  const shownChance = () => {
    if (got && got.math) return got.math.chance;
    const r = got && got.read; if (!r) return null;
    if (!$("f-price").hidden){ const c = Number($("in-price").value); return c >= 1 && c <= 99 ? c / 100 : null; }
    if (!$("f-odds").hidden){
      const o = parseOdds($("in-odds").value); if (o === null) return null;
      const book = o < 0 ? -o / (-o + 100) : 100 / (o + 100);
      const cuts = PREDICTION_APP.test(r.platform) ? 0 : r.kind === "parlay" ? Math.max(2, r.legs.length || 2) : 1;
      return Math.min(0.99, Math.max(0.01, book / Math.pow(1.0476, cuts)));
    }
    return null;
  };
  function parseOdds(v){
    const m = String(v || "").trim().replace(/−/g, "-").match(/^([+-]?)(\d{3,6})$/);
    if (!m) return null;
    const n = Number(m[2]) * (m[1] === "-" ? -1 : 1);
    return Math.abs(n) >= 100 ? n : null;
  }
  const repaintLine = () => lineBox(shownChance(), $("in-captain").checked ? 2 : 1);
  ["in-odds", "in-price"].forEach(id => $(id).addEventListener("input", repaintLine));
  $("in-captain").addEventListener("change", repaintLine);

  function fill(out){
    const r = out.read, line = out.line, k = r.kind, yn = YESNO.includes(k);
    const names = $("got-names"); names.replaceChildren(); names.hidden = true;
    $("got-kind").textContent = [KIND[k] || "Play", r.platform].filter(Boolean).join(", ");
    $("got-label").textContent = r.label || r.ticker || "Your play";
    let sub = "", src = "", where = "";
    const w = out.where, land = landing(out.math ? out.math.chance : null, w ? w.week : board.weeks.live.id);
    const flexLine = land.name ? "Goes in a Flex slot. " : "No room: both Flex slots are taken that week. ";
    if (k === "holdings"){
      const free = Math.min(2, land.flex || 0);
      sub = "Pick one or two names. Stocks and crypto go in your Flex slots. " + (free ? free + " " + (free === 1 ? "is" : "are") + " free." : "Both are taken this week.");
      r.holdings.forEach((h, i) => {
        const lab = el("label", "chip"), box = el("input"); box.type = "checkbox"; box.value = h.ticker; box.checked = i < free;
        lab.append(box, el("span", null, h.ticker)); names.append(lab);
      });
      names.hidden = false;
      where = "Each name starts counting at the next opening or closing bell. You can remove it until then.";
    } else if (HOLD.includes(k)){
      sub = r.ticker + " scores 1 point for every " + (k === "crypto" ? "3" : "1") + "% it moves.";
      if (w) where = flexLine + "Counts from " + whenNY(w.starts_at) + " to " + whenNY(w.ends_at) + ". You can remove it until it starts.";
    } else if (k === "option"){
      const o = r.opt;
      sub = "Hits if " + r.ticker + " closes " + (o.type === "put" ? "below " : "above ") + trim(o.strike) + " on " + (w ? dayNY(w.ends_at) : o.expiry) + ".";
      src = "The chance is set at the next closing bell, from that day's close. Then it scores like a bet.";
      if (w) where = flexLine + "Locks " + whenNY(w.locks_at) + ".";
    } else if (yn){
      sub = r.side || "";
      if (line && line.source === "feed") src = "Priced by Exile from live sportsbook odds, with the house cut taken out.";
      else if (line && line.source === "mixed") src = "Game picks are priced by Exile. Picks the feed cannot price use the slip.";
      else if (r.odds_from === "payout") src = "Odds worked out from the slip, " + (r.odds_american > 0 ? "+" : "\u2212") + Math.abs(r.odds_american) + ".";
      else if (r.odds_american !== null || r.price_cents !== null) src = "Scored from the slip" + (PREDICTION_APP.test(r.platform) || k === "contract" ? "." : ", with the house cut taken out.");
      if (w){
        const spot = land.own ? "Lands in your " + land.name + " slot" : land.name ? (land.tier ? "Your " + land.tier + " slot is taken, so this goes in a Flex" : "Goes in a Flex slot") : "No room: your " + land.tier + " slot and both Flex slots are taken";
        where = spot + ", week of " + weekName(w.week) + ". You can take it back until " + whenNY(w.locks_at) + ".";
      }
    }
    $("got-sub").textContent = sub; $("got-src").textContent = src;
    $("got-where").textContent = where; $("got-where").hidden = !where;
    legsList($("got-legs"), yn ? line : null);
    $("f-odds").hidden = !(yn && k !== "contract" && r.odds_american === null);
    $("f-price").hidden = !(k === "contract" && r.price_cents === null);
    $("f-start").hidden = !(yn && k !== "contract" && !(line && line.starts_at));
    $("in-odds").value = ""; $("in-price").value = ""; $("in-start").value = "";
    $("f-captain").hidden = k === "holdings"; $("in-captain").checked = false;
    $("f-adult").hidden = !((k === "bet" || k === "parlay") && !PREDICTION_APP.test(r.platform) && !board.adult21); $("in-adult").checked = false;
    $("add-status").textContent = "";
    repaintLine();
    step("add-form");
  }

  $("add-file").addEventListener("change", async ev => {
    const file = ev.target.files && ev.target.files[0];
    if (!file || busy) return;
    busy = true; step("add-wait");
    try {
      const img = await shrink(file);
      const out = await call({action:"read", image: img.data, media_type: img.type, tz: Intl.DateTimeFormat().resolvedOptions().timeZone});
      got = out;
      if (board && typeof out.reads_left === "number") board.reads_left = out.reads_left;
      if (!out.ok){ $("add-no-why").textContent = out.blocked || "That screenshot could not be used."; legsList($("add-no-legs"), out.line); step("add-no"); }
      else fill(out);
    } catch (e) { step("add-pick"); $("add-pick-status").textContent = e.message; }
    finally { busy = false; }
  });

  $("add-form").addEventListener("submit", async ev => {
    ev.preventDefault();
    if (busy || !got || !got.note) return;
    const r = got.read, status = $("add-status"), body = {action:"lock", note: got.note, play: {label: r.label}, captain: $("in-captain").checked};
    status.textContent = "";
    if (!$("f-odds").hidden){ const o = parseOdds($("in-odds").value); if (o === null){ status.textContent = "Type the odds like -110 or +150."; return; } body.play.odds_american = o; }
    if (!$("f-price").hidden){ const c = Number($("in-price").value); if (!(c >= 1 && c <= 99)){ status.textContent = "The price is between 1 and 99 cents."; return; } body.play.price_cents = c; }
    if (!$("f-start").hidden){ const t = new Date($("in-start").value); if (isNaN(t)){ status.textContent = "Add when the game starts."; return; } body.play.starts_at = t.toISOString(); }
    if (r.kind === "holdings"){
      body.tickers = Array.from($("got-names").querySelectorAll("input:checked")).map(i => i.value);
      if (!body.tickers.length){ status.textContent = "Pick at least one name."; return; }
    }
    if (!$("f-adult").hidden){ if (!$("in-adult").checked){ status.textContent = "Confirm you are 21 or older to add a sportsbook slip."; return; } body.adult21 = true; }
    busy = true; $("add-lock").disabled = true;
    try {
      const out = await call(body);
      take(out.board); tab = out.week === board.weeks.live.id ? "live" : "next";
      paint(); closeSheet(); say("Locked in.");
    } catch (e) {
      if (e.status === 428) $("f-adult").hidden = false;
      status.textContent = e.message;
    } finally { busy = false; $("add-lock").disabled = false; }
  });

  /* ---------- who is here ---------- */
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
