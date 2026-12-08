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
  const HINT = {"Lock":"A heavy favorite, like −200.", "Toss up":"Close to even, like −120 or +130.", "Long shot":"An underdog or a parlay, like +250.", "Flex":"Any bet, stock, crypto or option."};
  const STAT = (window.EX && EX.STAT) || {}, PERIOD = (window.EX && EX.PERIOD) || {};
  const LEG = {won:"Hit", lost:"Miss", push:"Push"};
  const move = v => { const n = Math.round(Number(v) * 10) / 10 || 0; return (n > 0 ? "+" : n < 0 ? "\u2212" : "") + Math.abs(n).toFixed(1).replace(/\.0$/, "") + "%"; };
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
  const pts = n => EX.pts(n);                 /* stored points in, page points out: the scale lives in app.js */
  const pct = p => (Math.round(p * 1000) / 10).toFixed(1).replace(/\.0$/, "") + "%";
  const take = b => { EX.display(b.display); board = b; skew = Date.parse(b.now) - Date.now(); };
  /* why this week's lineup can no longer change: "deadline", "locked_in", or null while it is open */
  const shutOf = w => (w && w.shut) || (w && w.locked_in ? "locked_in" : null);
  const say = (text, bad) => { const s = $("b-status"); s.textContent = text || ""; s.classList.toggle("is-error", !!bad); };

  /* ---------- the board ---------- */
  function tagsFor(p){
    const t = [], c = p.checks || {};
    if (p.captain) t.push(["Captain, counts double", "pill--ink"]);
    if (c.odds === "feed") t.push(["Exile's line", ""]);
    else if (c.odds === "mixed") t.push(["Exile's line and slip", ""]);
    else if (c.odds === "slip" || c.odds === "standard cut") t.push(["Slip odds", ""]);
    if (c.edited && c.edited.length) t.push(["Edited by hand", ""]);
    if (c.old_slip) t.push(["Old slip", ""]);
    if (c.boost) t.push(["Boosted", ""]);
    if (c.same_slip_elsewhere) t.push(["Same slip on another lineup", ""]);
    if (c.cashed_out) t.push(["Stopped early", ""]);
    if (c.settled_by === "receipt") t.push(["Settled by screenshot", ""]);
    if (c.rolled) t.push(["Rolled over", ""]);
    if (c.price === "off") t.push(["Slip price did not fit the market", ""]);
    if (c.corrected) t.push(["Corrected after a stat change", ""]);
    if (c.settled_by === "commissioner") t.push(["Ruled by the commissioner", ""]);
    if (c.no_result) t.push(["Never settled. Scores nothing", ""]);
    if (c.no_slip) t.push(["No slip in 72 hours", ""]);
    if (c.late_slip) t.push(["Settled by a late slip", ""]);
    if (c.not_playable) t.push(["Not playable", ""]);
    if (c.halted) t.push(["Scored at its last traded price", ""]);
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
  const feedGrades = legs => Array.isArray(legs) && legs.length > 0 && legs.every(l => l && l.auto === true);
  /* one pick's state in a word, the same way the matchup page says it */
  const n1 = v => String(Math.round(Number(v) * 10) / 10);
  const legWord = l => {
    if (LEG[l.out]) return [LEG[l.out], "is-" + l.out];
    const v = l.live;
    if (v && v.state !== "pre"){
      if (v.sure && v.now === "won") return ["Hit", "is-won"];
      if (v.sure && v.now === "lost") return ["Miss", "is-lost"];
      return ["Live", "is-live"];
    }
    return [l.auto === false ? "Needs the slip" : "", ""];
  };
  const twoTap = (btn, label, go) => btn.addEventListener("click", () => {
    if (btn.dataset.sure) return go();
    btn.dataset.sure = "1"; btn.textContent = "Tap again to confirm";
    setTimeout(() => { delete btn.dataset.sure; btn.textContent = label; }, 4000);
  });

  const openLegs = new Set();           /* parlays whose picks are opened up: they stay open through a refresh */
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

  /* One slot as a ticket stub: what the pick is on the left, one big number on the stub. A tap on the ticket opens the longer facts
     (when it counts, what it waits on). A parlay's picks open with one tap underneath, beside the buttons that change the slot. */
  function slotCard(n, p){
    const li = el("li", "slot"), spot = board.lineup[n - 1];
    let row = el("div", "tk"), main = el("div", "tk__m"), stub = el("div", "tk__s");
    if (!p){
      li.classList.add("is-empty"); row.classList.add("tk--empty");
      if (shutOf(board.weeks[tab])){ li.classList.add("is-shut"); row.classList.add("is-shut"); main.append(el("small", "tk__k", spot), el("b", "tk__name", "Closed")); row.append(main, stub); li.append(row); return li; }      /* the lineup is locked: nothing can go here now */
      main.append(EX.hint(spot, spot + " slot", [HINT[spot] || "", "Exile reads your screenshot and puts it in the right slot. If that slot is taken, it goes in a Flex."], "hint--pill slot__what"));
      const b = el("button", "mini", "Add"); b.type = "button"; b.addEventListener("click", openSheet);
      stub.append(b); row.append(main, stub); li.append(row);
      return li;
    }
    if (p.captain) li.classList.add("is-cpt");
    /* a filled slot is one big button: a tap opens its details (when it counts, what it waits on) */
    row = el("button", "tk slot__how"); row.type = "button"; main = el("span", "tk__m"); stub = el("span", "tk__s");
    const foot = el("div", "slot__foot");
    const x = p.captain ? 2 : 1, now = nowMs(), started = now >= Date.parse(p.starts_at), c0 = p.checks || {}, graded = p.status !== "locked", hold = HOLD.includes(p.kind);
    const legs = Array.isArray(p.legs) ? p.legs.filter(l => l && l.label) : [];
    /* the small line on top: the slot and where the pick stands, in a word or two */
    const word = p.open ? "open " + (until(p.locks_at) ? "for " + until(p.locks_at).replace(/^in /, "") : "") : graded ? ({won:"hit", lost:"missed", push:"push", void:"void"})[p.status] || "final" : started ? "live" : "locked";
    const kick = el("small", "tk__k" + (p.status === "won" ? " is-pos" : p.status === "lost" ? " is-neg" : graded ? " is-flat" : ""), spot + ", " + word.trim());
    if (p.captain){ const cb = el("span", "tk__c", "C"); cb.title = "Captain, counts double"; cb.setAttribute("role", "img"); cb.setAttribute("aria-label", "Captain, counts double"); kick.append(" ", cb); }
    main.append(kick, el("span", "tk__name", EX.playName(p)));       /* a parlay is "4 leg parlay": its picks are the chain below, each in its own words one tap away */
    const notes = [[KIND[p.kind] || "Play", p.platform].filter(Boolean).join(", ") + "."];      /* the longer sentences: one tap away, behind Details */
    if (hold){
      if (!c0.scale_pending && EX.rate(p)) main.append(el("small", "tk__sub slot__rate", EX.rate(p)));
      notes.push("Counts from " + whenNY(p.starts_at) + (p.ends_at ? " to " + whenNY(p.ends_at) : "") + ".", "It rides to the end of the week. It cannot be ended early.");
    }
    else if (p.kind === "option") notes.push("Hits if " + p.ticker + " closes " + (p.side === "put" ? "below " : "above ") + trim(Number(p.strike)) + " on " + dayNY(p.ends_at || p.starts_at) + ".", "The chance is set at " + whenNY(p.starts_at) + ".");
    else if (p.starts_at) notes.push((started ? "Started " : "Starts ") + whenNY(p.starts_at) + ".");
    if (c0.rolled && p.open) notes.push("Carried over from last week. Take it off before it locks if you sold.");
    const nums = l => { const n = EX.legNums(l); return n && n.now !== null && !/lead$/.test(n.unit) ? n1(n.now) + " / " + (n.dir === "under" ? "under " : "") + n1(n.need) : ""; };
    const key = l => { const [w] = legWord(l); return w === "Hit" ? "hit" : w === "Miss" ? "miss" : w === "Live" ? "live" : "wait"; };
    if (legs.length > 1){
      const c = {hit:0, live:0, miss:0, wait:0}; legs.forEach(l => c[key(l)]++);
      const dots = el("span", "chain" + (legs.length > 7 ? " chain--many" : "")); dots.setAttribute("role", "img");
      dots.setAttribute("aria-label", [[c.hit, "hit"], [c.live, "live"], [c.miss, "missed"], [c.wait, "waiting"]].filter(z => z[0]).map(z => z[0] + " " + z[1]).join(", "));
      legs.forEach(l => dots.append(el("i", "is-" + key(l)))); main.append(dots);
      /* every pick in it, one tap away */
      const games = legs.map(l => EX.legGame(l)), same = !!games[0] && games.every(g => g === games[0]);
      const box = el("details", "slot__picks"), sm = el("summary", "mini", legs.length + " picks");
      box.open = openLegs.has(p.id); box.addEventListener("toggle", () => { if (box.open) openLegs.add(p.id); else openLegs.delete(p.id); });
      box.append(sm);
      if (same) box.append(el("p", "slot__game", games[0]));            /* every leg on one game: the game is named once */
      const ul = el("ul", "slot__legs");
      legs.forEach(l => { const [word, cls] = legWord(l), i = el("li", cls), t = el("b", null, EX.legText(l)), nn = nums(l);
        i.append(t); if (nn && !LEG[l.out]) i.append(el("em", "num", nn));
        i.append(el("span", null, word || (["won", "lost", "push", "void"].includes(p.status) ? "Not needed" : started ? "Waiting" : "Not started"))); ul.append(i); });
      box.append(ul); foot.append(box);
    } else if (legs.length === 1 && legs[0].live && legs[0].live.state !== "pre" && p.status === "locked"){
      const v = legs[0].live, nn = nums(legs[0]);
      main.append(el("small", "tk__sub is-live slot__live", [nn, v.text, v.clock ? EX.clock(v.clock) : ""].filter(Boolean).join(", ") + "."));
    }
    const waits = legs.filter(l => l.wait && !l.out).map(l => (legs.length > 1 ? EX.legText(l) + ": " : "") + l.wait);
    if (waits.length && p.status === "locked") notes.push(...waits);

    /* the stub: points once graded, a holding's points so far, or the chance to hit while it is open */
    const put = (text, cls, label) => { stub.append(el("b", ("slot__pts tk__n d " + (cls || "")).trim(), text)); if (label) stub.append(el("small", "tk__l", label)); };
    const tone = v => { v = EX.shown(v); return v > 0 ? "pos" : v < 0 ? "neg" : ""; };
    if (graded && p.points !== null && p.points !== undefined){
      const v = Number(p.points);
      put(pts(v), tone(v), p.status === "final" ? "final" + (p.move_pct !== null && p.move_pct !== undefined ? ", " + move(p.move_pct) : "") : p.status === "push" ? "push" : p.status === "void" ? "void" : "points");
    } else if (hold && p.points !== null && p.points !== undefined){
      const v = Number(p.points); put(pts(v), tone(v), "so far, " + move(p.move_pct));
    } else if (p.hit !== null && p.hit !== undefined){
      const ch = EX.chanceOf(p);
      if (ch) put(EX.pct0(ch.p).replace("under 1%", "<1%").replace("over 99%", "99%+"), started ? "is-blue" : "", "to hit"); else put(pts(p.hit * x), "", "if it hits");
      main.append(el("small", "tk__sub slot__if", pts(p.hit * x) + " or " + pts(p.miss * x)));
    } else {
      put(started ? "Live" : "Set", "tk__n--word" + (started ? " is-blue" : ""), "");
      notes.push(p.kind === "option" ? "The chance is set at the bell." : "Points land when it ends.");
    }
    if (YESNO.includes(p.kind) && !graded && !p.open) notes.push(started ? (feedGrades(p.legs) ? "Exile is following this." : "Part of this needs the settled slip.") : feedGrades(p.legs) ? "Locked. Exile grades it." : "Locked.");
    row.append(main, stub); li.append(row);

    const tags = tagsFor(p);
    if (tags.length){ const w = el("div", "slot__tags"); tags.forEach(t => w.append(el("span", ("pill " + t[1]).trim(), t[0]))); foot.append(w); }
    const acts = el("div", "slot__acts");
    const capOpen = p.captain_open === undefined ? !!p.open : !!p.captain_open;      /* newer servers say when the Captain can move */
    if (p.open || capOpen){
      if (capOpen){
        const c = el("button", "mini", p.captain ? "Remove Captain" : "Make Captain"); c.type = "button";
        c.addEventListener("click", () => act({action:"captain", id:p.id, on:!p.captain}, p.captain ? "Captain removed." : "Captain set."));
        acts.append(c);
      }
      if (p.open){
        const r = el("button", "mini mini--no", "Remove"); r.type = "button";
        twoTap(r, "Remove", () => act({action:"remove", id:p.id}, "Removed."));
        acts.append(r);
      }
    } else if ((p.status === "locked" && YESNO.includes(p.kind) && started && !feedGrades(p.legs)) || (p.status === "lost" && c0.no_slip)){      /* a miss for want of a slip can still be put right by the real one */
      const c = el("button", "mini", "Settle with a screenshot"); c.type = "button";
      c.addEventListener("click", () => settle(p));
      acts.append(c);
    }
    row.setAttribute("aria-haspopup", "dialog");
    row.addEventListener("click", () => EX.popup(EX.playName(p), notes));
    if (acts.children.length) foot.append(acts);
    if (foot.children.length) li.append(foot);
    return li;
  }

  function paint(){
    if (!board) return;
    const w = board.weeks[tab], plays = board.plays[tab] || [];
    $("tab-live").setAttribute("aria-selected", String(tab === "live"));
    $("tab-next").setAttribute("aria-selected", String(tab === "next"));
    const wk = $("b-week"); wk.replaceChildren();
    const lastDay = EX.weekday(Date.parse(w.end) - 60000), shut = shutOf(w), before = w.deadline && Date.parse(w.deadline) > nowMs();
    wk.append(el("b", null, tab === "live" ? "This week" : "Next week"), el("span", null, tab === "live" ? "Runs through " + lastDay + " night." : "Starts " + EX.weekday(Date.parse(w.start)) + "."));
    if (shut) wk.append(el("span", "wk__lock", shut === "locked_in" ? "You locked in your lineup." : "Lineups are locked."));
    else if (before) wk.append(el("span", "wk__lock", "Lineups lock " + EX.deadline(w.deadline) + "."));
    /* lock in early: only this week, only while it is open, only in a week that has a deadline */
    if (tab === "live" && w.deadline && !shut && before){
      const b = el("button", "btn btn--small", "Lock in my lineup"); b.type = "button"; b.id = "b-lockin";
      b.addEventListener("click", () => EX.lockIn(w.deadline, () => { call({action:"board"}).then(x => { take(x); paint(); say("Locked in."); }).catch(() => {}); }));
      wk.append(b);
    }
    $("b-stocks").textContent = "Stocks stop counting " + whenNY(board.weeks.live.last_close) + ".";
    const list = $("b-slots"); list.replaceChildren();
    for (let n = 1; n <= board.lineup.length; n++) list.append(slotCard(n, plays.find(p => p.slot === n) || null));
    const scored = plays.filter(p => p.points !== null && p.points !== undefined), sum = scored.reduce((a, p) => a + Number(p.points), 0);
    /* two big numbers on top: how many slots are filled, and the week score (100 is level, the same number the matchup shows). The one line of help shows only while the lineup is empty */
    $("b-fill").textContent = String(plays.length); $("b-of").textContent = " of " + board.lineup.length;
    const sofar = $("b-pts"), shown = EX.shown(sum); sofar.textContent = EX.week(scored.length ? sum : 0); sofar.className = "d" + (scored.length && shown > 0 ? " up" : scored.length && shown < 0 ? " dn" : "");
    $("b-pts-box").hidden = !scored.length;
    $("b-sub").textContent = "Week of " + weekName(w.id) + "." + (!plays.length && !shutOf(w) ? " Screenshot a bet or trade from any app. Exile reads it and picks the slot." : "");
    $("b-foot").textContent = "";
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
      li.append(el("span", null, EX.legText(l)), el("em", null, l.fair !== null && l.fair !== undefined ? pct(l.fair) : ""));
      const bits = [];
      if (l.market === "player_prop" && l.player) bits.push(l.player + ", " + (STAT[l.stat] || "a stat Exile does not read") + (l.line !== null && l.line !== undefined && l.ou ? ", " + (l.ou === "under" ? "under " + l.line : Number.isInteger(l.line + 0.5) ? (l.line + 0.5) + " or more" : "over " + l.line) : "") + ".");
      if (l.period && PERIOD[l.period]) bits.push("The " + PERIOD[l.period] + " only.");
      bits.push(l.game ? l.game + ". " + whenNY(l.starts) + (l.src === "feed" ? ". Priced by Exile." : ". Slip odds.") : "Game not found. Scored from the slip.");
      li.append(el("small", null, bits.join(" ")));
      if (!l.auto){ li.append(el("small", "is-manual", l.wait || "Your final slip settles this one.")); li.classList.add("is-off"); }
      ul.append(li);
    });
    /* say once what Exile will do, not on every pick */
    const all = (line && line.legs) || [], auto = all.filter(l => l.auto).length;
    if (ul.id === "got-legs" && all.length && auto){
      const li = el("li", "legs__sum");
      li.append(el("small", "is-auto", auto === all.length ? (auto === 1 ? "Exile follows this live and grades it." : "Exile follows all " + auto + " live and grades them.") : "Exile follows " + auto + " of " + all.length + " live. The rest need your final slip."));
      ul.append(li);
    }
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
    $("got-label").textContent = (yn && line && line.legs && line.legs.length > 1 ? line.legs.length + " leg parlay" : EX.whole(r.label, 80)) || r.ticker || "Your play";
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
      where = "Each name starts counting at the next opening or closing bell. You can remove it until then. After that it rides to the end of the week.";
    } else if (HOLD.includes(k)){
      sub = out.hold && out.hold.rate_text ? out.hold.rate_text + "." : r.ticker + " is scored against its own normal week.";
      if (w) where = flexLine + "Counts from " + whenNY(w.starts_at) + " to " + whenNY(w.ends_at) + ". You can remove it until it starts. After that it rides to the end of the week.";
    } else if (k === "option"){
      const o = r.opt;
      sub = "Hits if " + r.ticker + " closes " + (o.type === "put" ? "below " : "above ") + trim(o.strike) + " on " + (w ? dayNY(w.ends_at) : o.expiry) + ".";
      src = "The chance is set at the next closing bell, from that day's close. Then it scores like a bet.";
      if (w) where = flexLine + "Locks " + whenNY(w.locks_at) + ".";
    } else if (yn){
      sub = r.side || "";
      if (line && line.price === "off") src = "The price on this slip does not fit the market right now, so it is scored at Exile's own line.";
      else if (line && line.source === "feed") src = "Priced by Exile from live sportsbook odds, with the house cut taken out.";
      else if (line && line.source === "mixed") src = "Game picks are priced by Exile. Picks the feed cannot price use the slip.";
      else if (r.odds_from === "payout") src = "Odds worked out from the slip, " + (r.odds_american > 0 ? "+" : "\u2212") + Math.abs(r.odds_american) + ".";
      else if (r.odds_american !== null || r.price_cents !== null) src = "Scored from the slip" + (PREDICTION_APP.test(r.platform) || k === "contract" ? "." : ", with the house cut taken out.");
      if (w){
        const spot = land.own ? "Lands in your " + land.name + " slot" : land.name ? (land.tier ? "Your " + land.tier + " slot is taken, so this goes in a Flex" : "Goes in a Flex slot") : "No room: your " + land.tier + " slot and both Flex slots are taken";
        where = spot + ", week of " + weekName(w.week) + ". You can take it back until " + whenNY(w.locks_at) + ".";
      }
    }
    /* exactly what needs a look before this counts */
    const attn = [], LL = (yn && line && line.legs) || [];
    if (r.confidence && r.confidence !== "high") attn.push("This screenshot was hard to read. Check every line below against your slip.");
    if (yn && k !== "contract" && r.odds_american === null) attn.push("The odds did not show. Type them in below.");
    if (k === "contract" && r.price_cents === null) attn.push("The price you paid did not show. Type it in below.");
    if (yn && k !== "contract" && !(line && line.starts_at)) attn.push("Exile could not find the start time. Type it in below.");
    const lost = LL.filter(l => !l.game).length, manual = LL.filter(l => l.game && !l.auto).length;
    if (lost) attn.push(lost === 1 ? "1 pick could not be matched to a game. It is scored from the slip." : lost + " picks could not be matched to a game. They are scored from the slip.");
    if (manual) attn.push(manual === 1 ? "1 pick is one Exile cannot grade itself. Your final slip settles it." : manual + " picks are ones Exile cannot grade itself. Your final slip settles them.");
    if (yn && line && line.price === "off") attn.push("The price on the slip does not fit the market right now.");
    if (yn && !r.has_id && (lost || manual)) attn.push("No bet ID shows on this screenshot. If you settle it with a slip later, your league sees it had no ID.");
    const al = $("got-attn-list"); al.replaceChildren(); attn.forEach(t => al.append(el("li", null, t)));
    if (yn && LL.length) al.append(el("li", "attn__fix", "Something read wrong? Do not lock it. Use Different screenshot and try a sharper one."));
    $("got-attn").hidden = !al.children.length;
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
    /* "Add a play" on another page lands here with the sheet already open */
    if (new URLSearchParams(location.search).get("add") === "1"){ history.replaceState(null, "", "/play"); openSheet(); }
    /* Keep "in 2 hours" and the lock state honest while the page sits open, and reload when it comes back into view. */
    if (tick) clearInterval(tick);
    /* while games are on, the picks move: look again every minute */
    tick = setInterval(() => { if (document.hidden || dlg.open || busy) return; call({action:"board"}).then(b => { take(b); paint(); }).catch(() => paint()); }, 60000);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && me && !busy && !dlg.open) call({action:"board"}).then(b => { take(b); paint(); }).catch(() => {}); });
  sb.auth.onAuthStateChange((event, session) => { setTimeout(() => enter(session), 0); });
  sb.auth.getSession().then(({data}) => enter(data.session)).catch(() => show("b-oops"));
})();
