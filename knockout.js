/* The knockout: one board for everybody, three taps, and the worst scores go home.
   The server decides every score and every exile. This page shows it, and keeps picks on this device until there is an
   account to put them in. The board comes first and the phone number last, on purpose. */
(function(){
  "use strict";
  const {$, el, call} = EX;
  const PATH = "/knockout", NEED = 3, ROW = 52, GAP = 34, MIN = 60e3;
  const box = {      /* small things kept on this device. Storage can be off, so every use is wrapped. */
    get(k){ try { return JSON.parse(localStorage.getItem("exile_ko_" + k) || "null"); } catch (_) { return null; } },
    set(k, v){ try { if (v === null) localStorage.removeItem("exile_ko_" + k); else localStorage.setItem("exile_ko_" + k, JSON.stringify(v)); } catch (_) {} },
  };
  let code = String(EX.q.get("code") || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);      /* the invite in the address, until this player is in that group */
  let S = null, skew = 0, at = 0;            /* the server's last answer, its clock against this one, and when it came */
  let mine = [], edit = false, busy = false; /* what is tapped right now, and whether picks are being changed */
  let guess = null;

  /* ---------- words ---------- */
  const NY = "America/New_York", dayF = new Intl.DateTimeFormat("en-US", {timeZone:NY, weekday:"long"}), timeF = new Intl.DateTimeFormat("en-US", {timeZone:NY, hour:"numeric", minute:"2-digit"}), dateF = new Intl.DateTimeFormat("en-US", {timeZone:NY, month:"long", day:"numeric"});
  const now = () => Date.now() + skew;
  const time = iso => timeF.format(new Date(iso)).toLowerCase().replace(/\s/g, " ");
  const when = iso => { const d = new Date(iso), far = d - now() > 6 * 864e5; return dayF.format(d) + (far ? ", " + dateF.format(d) + "," : "") + " " + time(iso); };
  const names = (list, max) => { const a = max && list.length > max ? list.slice(0, max - 1).concat((list.length - max + 1) + " more") : list; return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; };
  const pct = p => p > 0 && p < .01 ? "<1%" : p < 1 && p > .99 ? ">99%" : Math.round(p * 100) + "%";
  const first = n => String(n || "").split(" ")[0];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const plural = (n, one, many) => n + " " + (n === 1 ? one : many);
  const h = (tag, cls, ...kids) => { const n = el(tag, cls); n.append(...kids.filter(k => k !== null && k !== undefined && k !== false && k !== "")); return n; };
  const btn = (text, cls, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; };
  const fill = (id, ...kids) => { const n = $(id), k = kids.filter(Boolean); n.replaceChildren(...k); n.hidden = !k.length; return n; };

  /* ---------- lines and picks ---------- */
  const line = id => S.board.lines.find(l => l.id === id);
  const started = l => now() >= Date.parse(l.starts);
  const free = l => !started(l) && !l.off && !l.result;
  const has = () => !!(S.me && S.me.picks.length);
  const sideOf = id => { const p = mine.find(x => x.l === id); return p ? p.s : null; };
  const say = (l, s) => l.kind === "spread" ? l.who + (s === "a" ? " " : " don't ") + l.what : l.who + (s === "a" ? " over " : " under ") + l.line + " " + l.what;
  const hitOf = (l, s) => !l.result ? null : l.result === "void" ? .5 : l.result === s ? 1 : 0;
  const canPick = () => { const b = S.board; if (!b || b.status !== "open") return false; const n = b.lines.filter(free).length; return has() ? n > 0 && S.me.picks.some(p => !started(line(p.l))) : n >= NEED; };
  const tapping = () => canPick() && (edit || !has());
  const keep = () => box.set("picks", S.board ? {b:S.board.id, picks:mine, guess} : null);

  /* ---------- talking to the server ---------- */
  const where = () => code ? {code} : box.get("group") ? {group:box.get("group")} : {};
  async function load(quiet){
    try {
      const w = where(); let out = await call("knockout", Object.assign({action:"load"}, w), true);
      if (w.group && !out.group && out.me){ box.set("group", null); out = await call("knockout", {action:"load"}, true); }      /* not in that group any more */
      take(out); seen();
    } catch (e) { if (!quiet || !S){ $("k-wait").hidden = true; $("k-page").hidden = !S; $("k-oops").hidden = !!S; $("k-oops-d").textContent = e.message; } }
    pace();
  }
  function take(out, fresh){
    const old = S && S.board && S.board.id, had = tapping0();
    S = out; at = Date.now(); skew = Date.parse(out.now) - at;
    if (S.group){ box.set("group", S.group.id); if (code){ code = ""; history.replaceState(null, "", PATH); } }
    if (S.me && window.EXILE.setSignedIn) window.EXILE.setSignedIn(true);
    if (S.board && (fresh || !had || old !== S.board.id)){
      const kept = box.get("picks"), ok = kept && kept.b === S.board.id ? kept : null;
      mine = has() ? S.me.picks.slice() : ok ? ok.picks.filter(p => line(p.l) && free(line(p.l))).slice(0, NEED) : [];
      guess = S.me && S.me.guess !== null ? S.me.guess : ok && ok.guess !== null ? ok.guess : 38 + Math.floor(Math.random() * 17);      /* everybody starts from a different number */
    } else if (S.board) mine = mine.filter(p => { const l = line(p.l); return l && (free(l) || (S.me && S.me.picks.some(x => x.l === p.l && x.s === p.s))); });      /* tapped, not saved, and closed since */
    if (!canPick()) edit = false;
    paint();
  }
  const tapping0 = () => !!(S && S.board && tapping() && mine.length);
  async function send(body){ const out = await call("knockout", Object.assign({action:"save"}, S && S.group && !code ? {group:S.group.id} : {}, code ? {code} : {}, body)); edit = false; take(out, true); return out; }
  const ping = kind => { if (S.me) call("knockout", Object.assign({action:"ping", kind}, S.group ? {group:S.group.id} : {})).catch(() => {}); };
  let seenAt = 0; const seen = () => { if (S.me && !document.hidden && Date.now() - seenAt > 30 * MIN){ seenAt = Date.now(); ping("open"); } };      /* counted once a visit: does anyone come back? */

  /* Every 45 seconds while games are on (scores move once a minute), now and then otherwise, and at once when the page comes back into view. */
  let timer = null;
  const live = () => !!(S && S.board && S.board.status === "open" && now() >= Date.parse(S.board.first_at));
  function pace(){ clearTimeout(timer); if (document.hidden) return; timer = setTimeout(() => (busy || $("k-sheet").open ? pace() : load(true)), live() ? 45e3 : 3 * MIN); }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - at > 15e3 && !busy && !$("k-sheet").open) load(true); else pace(); });

  /* ---------- the page ---------- */
  function paint(){
    $("k-wait").hidden = true; $("k-oops").hidden = true; $("k-page").hidden = false;
    const tap = !!S.board && tapping();
    group(); head(tap); card(); list(tap); picks(tap); remind(tap); start(tap); board(tap); past(tap); bar(tap);
    document.body.classList.toggle("has-bar", !$("k-bar").hidden);
  }

  /* who asked you here, or the group you are looking at */
  function group(){
    const g = S.group, v = S.invite, at = $("k-group"); at.replaceChildren();
    if (g){
      const name = btn("", "kg__name", menu); name.append(el("span", null, g.name)); name.setAttribute("aria-label", g.name + ". Open the group menu");
      at.append(h("div", "kg", name, btn("Invite", "btn btn--ghost btn--small", () => invite("share"))));
    } else if (v){
      const f = el("span", "kf"); v.names.slice(0, 4).forEach(n => f.append(EX.avatar({name:n})));
      const p = el("p"); p.append(el("b", null, v.by || "A friend"), " put you in ", el("b", null, v.name), ". " + (v.players > 1 ? v.players + " in so far." : "You would be the second one in."));
      at.append(h("div", "kin", f, p));
    }
  }

  function head(tap){
    const b = S.board, g = S.group, me = S.me, final = b && b.final, nx = S.next;
    const H = (title, ...sub) => fill("k-head", el("h1", null, title), sub.length && h("p", "ko__sub", ...sub));
    const soon = nx ? nx.name + " opens " + when(nx.opens) + " ET." : "";
    if (S.lost) EX.toast(S.lost, true), S.lost = null;
    if (!b) return H("The next board is on its way.", "Ten close calls, three taps. Check back soon.");
    if (tap){
      if (edit) return H("Swap your picks.", "Tap one to drop it, then tap another. Each pick locks when its game starts.");
      if (g && g.state === "out") return H("You're in exile. Pick your way back.", b.name + ". Tap 3. The best score in exile gets back in.");
      const n = g ? g.rows.length : 0, wait = g ? g.waiting : [];
      return H(final ? "Pick 3. One wins it all." : "Pick 3. Don't get exiled.",
        n > 1 ? b.name + ". " + n + " in, " + (final ? "one wins" : plural(g.cut, "goes home", "go home")) + "." + (wait.length ? " Also waiting on " + names(wait.map(first), 4) + "." : " Everyone is waiting on you.")
          : "Tap three. Every week the worst scores in your group go home. Last one left wins. Free.");
    }
    if (b.status === "final"){
      const r = g && g.counted ? g.rows.concat(g.exile).find(x => x.me) : null, again = nx ? soon : "";
      if (!r){ const n = has() ? S.me.picks.reduce((x, p) => x + hitOf(line(p.l), p.s), 0) : null; return H(n === null ? b.name + " is over." : "You hit " + n + " of " + S.me.picks.length + ".", again); }
      const t = {stay:"You're still in.", win:"You won it all.", cut:"You got exiled.", ghost:"No picks. You got exiled.", lost:"So close.", back:"You're back in.", exile:"Still in exile."}[r.how];
      const out = H(t, (g.result && g.result.champion ? "A new run starts next, with everybody back in. " : r.now === "in" ? "" : "Best score in exile gets back in. ") + again);
      if (r.now === "out" && r.how !== "exile") out.firstChild.className = "neg";
      return out;
    }
    if (live()){
      if (g && has() && g.chance !== null){
        const good = final || g.state === "out", p = good ? 1 - g.chance + (g.state === "out" ? 2 * g.chance - 1 : 0) : g.chance, R = g.root, turn = x => pct(good ? 1 - x : x);
        const big = el("span", "kbig__n" + (good ? (p >= .5 ? " is-good" : "") : p >= .5 ? " is-bad" : p < .15 ? " is-good" : ""), pct(p)), sub = el("p");
        const open = S.me.picks.filter(x => !line(x.l).result).length;
        if (R && line(R.l)) sub.append("Root for ", el("b", null, say(line(R.l), R.s)), ". If that hits, " + turn(R.hit) + ". If not, " + turn(R.miss) + ".");
        else sub.append(open ? "Your picks are still playing." : p > 0 && p < 1 ? "Your picks are done. Now it's up to everybody else" + (me.guess !== null ? ", and your " + me.guess + " on the tiebreaker." : ".") : "Your picks are done.");
        return fill("k-head", h("div", "kbig", big, h("div", null, el("h1", null, g.state === "out" ? "chance you get back in" : final ? "chance you win it all" : "chance you get exiled"), sub)));
      }
      if (has()){ const n = S.me.picks.filter(p => hitOf(line(p.l), p.s) === 1).length, d = S.me.picks.filter(p => line(p.l).result).length; return H(d ? n + " for " + d + " so far." : "Your 3 are in.", "Games are on. This page keeps up by itself."); }
      if (S.invite) return H("This week's board has closed.", "Get in now and you start in exile. The best score in exile gets back in. " + soon);
      if (g) return H(g.state === "out" ? "You're in exile." : "You didn't pick.", (g.state === "out" ? "This week's board has closed. The best score in exile gets back in. " : "No picks means exile. You can play your way back. ") + soon);
      return H("This week's board has closed.", soon);
    }
    if (has()){
      const n = g ? g.rows.length : 0, w = g ? g.waiting : [], sub = el("span");
      sub.append(n > 1 ? n + " in, " + (final ? "one wins" : plural(g.cut, "goes home", "go home")) + ". " : "", "First game ", el("b", null, when(b.first_at) + " ET"), ".");
      return H(g && g.state === "out" ? "Your 3 are in. Now get back in." : "Your 3 are in.", sub, w.length ? " Still waiting on " + names(w.map(first), 5) + "." : n > 1 ? " Everybody has picked." : "");
    }
    return H("This week's board has closed.", soon);
  }

  /* the card for the group chat: who got exiled, or who won */
  function card(){
    const g = S.group, r = g && S.board && S.board.status === "final" ? g.result : null;
    if (!r || (!r.champion && !r.cut.length && !r.ghosts.length)) return fill("k-card");
    const out = r.cut.concat(r.ghosts), win = !!r.champion, title = win ? r.champion + " wins " + g.name + "." : names(out, 6) + " got exiled.";
    const more = win ? "Last one standing. A new run is next, and everybody is back in." : (r.back.length ? names(r.back) + (r.back.length > 1 ? " are" : " is") + " back in. " : "") + r.left + " left.";
    const c = h("div", "kcard" + (win ? " is-win" : ""), el("strong", null, title), el("p", null, more)), go = btn("Send it to the chat", "btn");
    let file = null; picture(title, more, g.name + ", " + S.board.name, win).then(f => { file = f; }).catch(() => {});      /* drawn now, so the share sheet opens on the tap itself */
    go.addEventListener("click", async () => {
      ping("card"); const text = title + " " + more;
      try { if (file && navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], text}); return; } } catch (e) { if (e && e.name === "AbortError") return; }
      EX.share({text, url:location.origin + PATH + "?code=" + g.code});
    });
    c.append(go); fill("k-card", c);
  }
  async function picture(title, more, foot, win){
    const W = 1080, c = el("canvas"); c.width = W; c.height = W; const x = c.getContext("2d");
    await Promise.all(["700 100px Sora", "500 40px Sora"].map(f => document.fonts.load(f)));
    x.fillStyle = win ? "#2437C9" : "#C22D1D"; x.fillRect(0, 0, W, W);
    x.fillStyle = win ? "#1B2A9E" : "#A92415"; x.fillRect(0, W - 150, W, 150);
    x.fillStyle = "#fff"; x.textBaseline = "alphabetic";
    const wrap = (t, font, width) => { x.font = font; const out = [""]; t.split(" ").forEach(w => { const l = out[out.length - 1], n = l ? l + " " + w : w; if (x.measureText(n).width > width && l) out.push(w); else out[out.length - 1] = n; }); return out; };
    if ("letterSpacing" in x) x.letterSpacing = "-4px";
    let size = 132, L = []; for (; size > 56; size -= 6){ L = wrap(title, "700 " + size + "px Sora", W - 144); if (L.length * size * 1.06 < 640 && L.every(t => x.measureText(t).width <= W - 144)) break; }
    let y = 120 + size * .8; L.forEach(t => { x.fillText(t, 72, y); y += size * 1.06; });
    if ("letterSpacing" in x) x.letterSpacing = "-1px";
    wrap(more, "500 42px Sora", W - 144).slice(0, 3).forEach((t, i) => x.fillText(t, 72, y + 14 + i * 56));
    x.font = "600 40px Sora"; x.fillText(foot.length > 34 ? foot.slice(0, 33) + "…" : foot, 72, W - 62); x.textAlign = "right"; x.font = "700 46px Sora"; x.fillText("exile.", W - 72, W - 62);
    return new Promise((ok, no) => c.toBlob(b => b ? ok(new File([b], "exiled.png", {type:"image/png"})) : no(new Error("no picture")), "image/png"));
  }

  /* ---------- the list ---------- */
  const rows = new Map();
  let stage = null;
  function pips(ps){
    const n = el("span", "kp"); n.setAttribute("aria-hidden", "true");
    for (let i = 0; i < NEED; i++){ const p = ps[i], v = p && !p.hidden ? p.hit : null, l = p && !p.hidden ? line(p.l) : null;
      n.append(el("i", !p ? "" : v === 1 ? "is-hit" : v === 0 ? "is-miss" : v === .5 ? "is-half" : l && started(l) ? "is-live" : "is-on", v === 1 ? "✓" : v === 0 ? "✕" : v === .5 ? "½" : "")); }
    return n;
  }
  function list(tap){
    if (tap){ stage = null; rows.clear(); return fill("k-list"); }      /* while you tap, the board comes first */
    const g = S.group, b = S.board, R = g && b && g.rows ? g.rows : [], X = g && b && g.exile ? g.exile : [];
    if (R.length + X.length < 2){ stage = null; rows.clear(); return fill("k-list"); }
    const on = live(), over = b.status === "final", final = b.final, ready = R.filter(r => r.picked).length;
    const safe = over ? (g.counted && g.safe !== null ? g.safe : R.length) : on ? (g.safe !== null ? g.safe : ready) : ready;
    if (!stage){
      rows.clear();
      stage = {box:el("div", "klist"), cap:el("p", "kcap"), zone:h("div", "kzone", el("b")), exile:h("div", "kexile", el("b"))};
      stage.box.append(stage.zone, stage.exile);
      fill("k-list", stage.cap, stage.box);
    }
    stage.cap.replaceChildren(el("span", null, over ? "Final" : on ? "Live. Tap a name for their picks." : "Picks stay hidden until each game starts."), el("span", null, on && !over ? (final ? "to win" : "to get exiled") : ""));
    const low = R.length - safe, z = safe * ROW, zh = low ? GAP + low * ROW : 0, xh = X.length ? GAP + X.length * ROW : 0;
    stage.zone.style.top = z + "px"; stage.zone.style.height = zh + "px"; stage.zone.firstChild.textContent = !low ? "" : over ? "Exiled" : !on ? "No picks yet. No picks means exile." : final ? "One seat. Everybody else goes home." : "The line. Below it, you're exiled.";
    const back = g.back > 1 ? "Best " + g.back + " scores get back in." : "Best score gets back in.";
    stage.exile.style.top = z + zh + "px"; stage.exile.style.height = xh + "px"; stage.exile.firstChild.textContent = !X.length ? "" : "In exile. " + (over ? "" : final ? "Playing for pride." : back);
    stage.box.style.height = z + zh + xh + "px";
    const seen = new Set();
    const put = (r, i, y, zone) => {
      let n = rows.get(r.id); seen.add(r.id);
      if (!n){ n = btn("", "krow", () => person(r.id)); rows.set(r.id, n); n.style.transform = "translateY(" + y + "px)"; stage.box.append(n); }
      n.className = "krow" + (zone === "low" ? " is-low" : zone === "out" ? " is-out" : "") + (r.me ? " is-me" : "");
      const word = over && r.how ? {stay:"Safe", win:"Wins", cut:"Exiled", ghost:"No picks", lost:"Out", back:"Back in", exile:"Exile"}[r.how] : !on ? (r.picked ? "Ready" : "No picks") : r.ghost || !r.picked ? "No picks" : null;
      const p = word || (r.chance === null ? "" : pct(final && zone !== "out" ? 1 - r.chance : r.chance)), name = el("span", "krow__n", r.me ? "You" : r.name);
      if (g.slips.includes(r.id)) name.append(el("small", null, "Real slip"));
      const place = el("span", "krow__k", zone === "out" ? "" : String(i + 1)), tell = el("span", "sr", (word ? "" : zone === "out" ? "to get back in" : final ? "to win" : "to get exiled") + ". Open picks"); place.setAttribute("aria-hidden", "true");
      n.replaceChildren(place, EX.avatar(r), name, pips(r.picks), el("span", "krow__p" + (word ? " is-word" : ""), p), tell);
      n.style.transform = "translateY(" + y + "px)";
    };
    R.forEach((r, i) => put(r, i, i < safe ? i * ROW : i * ROW + GAP, i < safe ? "" : "low"));
    X.forEach((r, i) => put(r, i, z + zh + GAP + i * ROW, "out"));
    for (const [id, n] of rows) if (!seen.has(id)){ n.remove(); rows.delete(id); }
    let nudge = $("k-nudge"); if (nudge) nudge.remove();
    if (!on && !over && g.waiting.length && has()){ nudge = btn(g.waiting.length === 1 ? "Nudge " + first(g.waiting[0]) : "Nudge " + g.waiting.length + " people", "btn btn--ghost", () => invite("nudge")); nudge.id = "k-nudge"; nudge.style.marginTop = "14px"; $("k-list").append(nudge); }
  }
  function person(id){
    const r = S.group.rows.concat(S.group.exile).find(x => x.id === id); if (!r) return;
    const ul = el("ul", "kchips");
    r.picks.forEach(p => { if (p.hidden) return; const l = line(p.l), v = p.hit; ul.append(el("li", null, say(l, p.s) + (v === 1 ? " ✓" : v === 0 ? " ✕" : v === .5 ? " (void, counts half)" : l.now && l.now.v !== null && l.now.v !== undefined ? ". " + l.now.v + " so far" : ""))); });
    const hid = r.picks.filter(p => p.hidden).length;
    sheet(r.me ? "Your picks" : r.name, !r.picks.length ? el("p", null, "No picks this week.") : ul, hid ? el("p", "form__fine", plural(hid, "pick is", "picks are") + " hidden until kickoff.") : null, r.guess !== null && r.guess !== undefined ? el("p", "form__fine", "Tiebreaker: " + r.guess + " total points in " + S.board.tie.game + ".") : null);
  }

  /* ---------- your three ---------- */
  function picks(tap){
    if (tap || !has()) return fill("k-mine");
    const ul = el("ul", "km"), b = S.board;
    S.me.picks.map(p => ({p, l:line(p.l)})).sort((x, y) => Date.parse(x.l.starts) - Date.parse(y.l.starts)).forEach(({p, l}) => {
      const v = hitOf(l, p.s), n = l.now, num = n && n.v !== null && n.v !== undefined ? n.v : null, unit = l.kind === "total" ? " points" : "";
      const text = l.result === "void" ? (l.why || "No result") + ". Counts as half a hit." : v !== null && (!n || n.state === "post") ? (num === null ? (n ? n.text : "") : "Finished with " + num + unit) + "."
        : started(l) && l.why ? l.why + ". Half a hit if it is not played by the last game." : started(l) ? (n ? (num === null ? n.text : num + unit + " so far") + ". " + (EX.clock(n.clock) || "") : "Just started.") : l.off === "out" ? "He may not play. Swap him while you can." : l.off ? "This line moved. You can keep it or swap it." : when(l.starts) + " ET. Swap until then.";
      const c = n && n.p !== null && n.p !== undefined ? (p.s === "a" ? n.p : 1 - n.p) : null, right = el("span", "km__p" + (v === 1 ? " is-hit" : v === 0 ? " is-miss" : ""), v === 1 ? "✓" : v === 0 ? "✕" : v === .5 ? "½" : c !== null ? pct(c) : "");
      if (v === null && c !== null) right.append(el("small", null, "to hit"));
      const li = h("li", null, el("span", "km__w", say(l, p.s)), h("span", "km__s", real(p) && el("small", null, "Real slip"), text), right);
      if (num !== null && l.line > 0){ const past = v === null && num > l.line, f = el("i", v === 1 || (past && p.s === "a") ? "is-hit" : v === 0 || past ? "is-miss" : ""); f.style.width = Math.min(100, num / l.line * 100) + "%"; li.append(h("span", "kfill", f)); }
      ul.append(li);
    });
    if (S.me.guess !== null){ const t = b.tie, n = t.result !== null ? t.result : t.now; ul.append(h("li", null, el("span", "km__w", "Tiebreaker: " + S.me.guess), el("span", "km__s", "Total points in " + t.game + ". " + (t.result !== null ? "It finished with " + t.result + "." : n !== null ? n + " so far." : when(t.starts) + " ET.")))); }
    const swap = canPick() ? btn("Swap picks", "btn btn--ghost", () => { edit = true; mine = S.me.picks.slice(); paint(); scrollTo(0, 0); }) : null;
    fill("k-mine", el("h2", null, "Your 3"), ul, swap && h("div", "actions", swap), slipLine());
  }

  /* A real bet earns a badge, never a better score. The screenshot is made smaller here, read once on the server and not kept. */
  const real = p => !!(S.me && S.me.slip && S.me.slip.includes(p.l + p.s));
  const slipLine = () => S.board.status !== "open" || S.me.picks.every(real) ? null
    : h("p", "form__fine kslip", S.me.picks.some(real) ? "Bet another one? " : "Really bet one of these? ", btn("Add your slip", "linkbtn", slip), " for a badge.");
  function slip(){
    const st = status(), tick = el("input"), i = el("input"), pick = h("label", "btn btn--wide filebtn", "Choose a screenshot", i); tick.type = "checkbox"; tick.id = "k-21"; i.type = "file"; i.accept = "image/png,image/jpeg,image/webp"; i.id = "k-slip";
    i.addEventListener("click", e => { if (tick.checked) return; e.preventDefault(); st.say("Tick the box to confirm you are 21 or older.", true); tick.focus(); });
    i.addEventListener("change", async () => {
      const f = i.files && i.files[0]; if (!f) return;
      busy = i.disabled = true; pick.classList.add("is-off"); st.say("Reading it. This takes about 10 seconds.");
      try {
        await call("knockout", {action:"slip", image:await shrink(f), media_type:"image/jpeg", tz:Intl.DateTimeFormat().resolvedOptions().timeZone, adult21:true});
        await load(true); shut(); EX.toast("Badge added. Your friends can see it.");
      } catch (x) { if (i.isConnected && $("k-sheet").open) st.say(x.message, true); else EX.toast(x.message, true); }
      finally { busy = i.disabled = false; i.value = ""; pick.classList.remove("is-off"); }
    });
    sheet("Add a real slip", el("p", "ko__sub", "Show that you really bet one of your three. It has to be placed and still open. Your score stays the same."),
      h("label", "check", tick, el("span", null, "I am 21 or older. Slips are for people 21 and over.")), pick, st, el("p", "form__fine", "The screenshot is read once and never saved. Friends see the badge, not the slip."));
  }
  const shrink = file => new Promise((ok, no) => {
    const u = URL.createObjectURL(file), img = new Image(), bad = () => no(new Error("That image could not be opened. Try a screenshot."));
    img.onload = () => {
      try {
        const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight)), c = el("canvas"); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); const d = c.toDataURL("image/jpeg", .9); ok(d.slice(d.indexOf(",") + 1));
      } catch (_) { bad(); } finally { URL.revokeObjectURL(u); }
    };
    img.onerror = () => { URL.revokeObjectURL(u); bad(); }; img.src = u;
  });

  /* The one reminder there is, and they put it in their own calendar: Saturdays at 11 am Eastern while there are boards. /knockout.ics holds
     the dates. An Android phone does not open that file in its calendar, so it gets Google's own link, which cannot skip the week off before the last game. */
  function remind(tap){
    if (tap || !S.me || box.get("cal") || now() > Date.parse("2027-02-13T16:00:00Z")) return fill("k-cal");
    const a = el("a", "linkbtn", "Put a Saturday reminder in your calendar"); a.href = "/knockout.ics";
    if (/Android/.test(navigator.userAgent)){ a.target = "_blank"; a.rel = "noopener"; a.href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({action:"TEMPLATE", text:"Exile: tap your 3 picks", dates:"20270102T160000Z/20270102T161500Z", recur:"RRULE:FREQ=WEEKLY;UNTIL=20270130T160000Z", details:"The board is up. No picks means exile. https://www.joinexile.com" + PATH}); }
    a.addEventListener("click", () => box.set("cal", 1));
    fill("k-cal", h("p", "form__fine kslip", a));
  }

  /* ---------- the board: to tap, or to follow ---------- */
  function board(tap){
    const b = S.board; if (!b) return fill("k-board");
    const kids = []; let last = "";
    if (tap){
      b.lines.forEach(l => {
        const w = when(l.starts); if (w !== last){ kids.push(el("h2", "kw", w + " ET")); last = w; }
        const s = sideOf(l.id), lock = started(l) || (!!l.off && !s) || !!l.result;
        const t = h("div", "kl__t", el("b", null, l.who), el("span", null, l.what), l.kind === "total" ? null : el("span", null, l.game)), row = h("div", "kl" + (lock && !s ? " is-shut" : ""), t);
        if (lock && !s) row.append(el("span", "kl__shut", l.off === "out" ? "Closed. He may not play." : l.off ? "Closed. The line moved." : "Started"));
        else ["a", "b"].forEach(x => {
          const yn = l.kind === "spread", k = btn("", "kb", () => tapped(l, x)); k.dataset.l = l.id; k.dataset.s = x;
          if (!yn) k.append(el("small", null, x === "a" ? "Over" : "Under"), " "); k.append(el("b", null, yn ? (x === "a" ? "Yes" : "No") : String(l.line)));
          k.setAttribute("aria-pressed", String(s === x)); k.setAttribute("aria-label", l.label + ". " + l[x]); k.disabled = lock; row.append(k);
        });
        kids.push(row);
      });
      return fill("k-board", ...kids);
    }
    const g = S.group, on = b.lines.filter(started), next = b.lines.filter(l => !started(l));
    if (!on.length) return fill("k-board");                                  /* nothing to follow yet: "Swap picks" shows the board */
    const who = (l, s) => !g ? [] : g.rows.concat(g.exile).filter(r => r.picks.some(p => !p.hidden && p.l === l.id && p.s === s)).map(r => r.me ? "You" : first(r.name)).sort((x, y) => (y === "You") - (x === "You"));
    if (on.length){
      kids.push(el("h2", null, "The board"));
      on.slice().sort((x, y) => (x.result ? 1 : 0) - (y.result ? 1 : 0)).forEach(l => {
        const n = l.now, num = n && n.v !== null && n.v !== undefined ? n.v : null, side = s => { const w = who(l, s); return h("div", (l.result === s ? "is-won" : l.result && l.result !== "void" ? "is-lost" : "") + (S.me && S.me.picks.some(p => p.l === l.id && p.s === s) ? " is-mine" : ""), el("b", null, l[s] + (l.result === s ? " ✓" : "")), g ? el("span", null, w.length ? names(w, 6) : "Nobody") : null); };
        kids.push(h("div", "ks", h("div", "ks__t", el("b", null, l.who + " " + l.what), el("span", null, l.result === "void" ? "Void. " + (l.why || "") : l.why ? l.why : (num === null ? (n ? n.text : "") : String(num)) + (n && n.state !== "post" ? (num === null && !n.text ? "" : ". ") + EX.clockShort(n.clock) : ""))), h("div", "ks__v", side("a"), side("b"))));
      });
    }
    if (next.length && b.status === "open"){
      kids.push(el("h2", "kw", "Still to come"));
      next.forEach(l => kids.push(h("div", "ks", h("div", "ks__t", el("b", null, l.who + " " + l.what + (l.kind === "spread" ? "" : ", " + l.line)), el("span", null, when(l.starts) + " ET")))));
    }
    fill("k-board", ...kids);
  }
  function tapped(l, s){
    const i = mine.findIndex(p => p.l === l.id);
    if (i >= 0){ if (mine[i].s === s) mine.splice(i, 1); else mine[i] = {l:l.id, s}; }
    else if (mine.length >= NEED){ EX.toast("That's 3 already. Tap one to drop it."); return; }
    else mine.push({l:l.id, s});
    keep(); document.querySelectorAll(".kb").forEach(k => k.setAttribute("aria-pressed", String(sideOf(k.dataset.l) === k.dataset.s))); bar(true);
  }
  function bar(tap){
    const n = $("k-bar"); n.hidden = !tap; if (!tap) return n.replaceChildren();
    const c = mine.length, need = need0(), p = el("span", "kp"); p.setAttribute("aria-hidden", "true"); for (let i = 0; i < NEED; i++) p.append(el("i", i < c ? "is-on" : ""));
    const same = edit && JSON.stringify(sorted(mine)) === JSON.stringify(sorted(S.me.picks));
    const t = el("span", "kbar__n", c >= need ? "" : c ? need - c + " to go" : "Tap " + need); t.setAttribute("role", "status");
    const go = btn(same ? "Keep these" : "Lock it in", "btn", () => { if (same){ edit = false; paint(); } else lock(); }); go.id = "k-lock"; go.disabled = c < need;
    n.replaceChildren(h("div", "kbar__in", p, t, go));
  }
  const sorted = ps => ps.map(p => p.l + p.s).sort();
  /* three, unless fewer than three can still be had (someone changing picks late in the weekend) */
  const need0 = () => { if (!has()) return NEED; const kept = S.me.picks.filter(p => started(line(p.l))).length, open = S.board.lines.filter(l => free(l) || (S.me.picks.some(p => p.l === l.id) && !started(l))).length; return Math.min(NEED, kept + open); };

  /* ---------- the sheet ---------- */
  function sheet(title, ...kids){
    const d = $("k-sheet"); $("k-sheet-t").textContent = title; $("k-sheet-b").replaceChildren(...kids.filter(Boolean));
    if (!d.open){ if (d.showModal) d.showModal(); else d.setAttribute("open", ""); }
    return d;
  }
  const shut = () => { const d = $("k-sheet"); if (d.open) d.close(); };
  $("k-sheet-x").addEventListener("click", shut);
  $("k-sheet").addEventListener("click", e => { if (e.target !== $("k-sheet")) return; const r = $("k-sheet").getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) shut(); });
  const field = (label, attrs, cls) => { const i = el("input", cls); Object.keys(attrs).forEach(k => i.setAttribute(k, attrs[k])); const f = h("label", "field", label, i); return {f, i}; };
  const status = () => { const s = el("p", "form__status"); s.setAttribute("role", "status"); s.say = (t, bad) => { s.textContent = t || ""; s.classList.toggle("is-error", !!bad); }; return s; };

  /* Lock it in: the tiebreaker for everybody, and a name and a phone number the first time. */
  function lock(){
    const b = S.board, tie = now() < Date.parse(b.tie.starts), out = !S.me, form = el("form"), st = status(), kids = []; form.noValidate = true;
    if (tie){
      const i = el("input"); i.type = "text"; i.inputMode = "numeric"; i.maxLength = 3; i.value = guess; i.id = "k-guess"; i.setAttribute("aria-label", "Total points in " + b.tie.game);
      const set = v => { guess = Math.max(0, Math.min(150, Math.round(v) || 0)); i.value = guess; keep(); };
      i.addEventListener("input", () => { const v = i.value.replace(/\D/g, ""); if (v !== i.value) i.value = v; if (v !== "") { guess = Math.min(150, Number(v)); keep(); } }); i.addEventListener("blur", () => set(guess));
      const step = d => { const k = btn(d < 0 ? "−" : "+", null, () => set(guess + d)); k.setAttribute("aria-label", d < 0 ? "One less" : "One more"); return k; };
      kids.push(h("p", "ko__sub", "Tiebreaker. How many total points in ", el("b", null, b.tie.game), ", " + when(b.tie.starts) + " ET? Closest guess stays."), h("div", "ktie", step(-1), i, step(1)));
    }
    const name = !S.me || !S.me.name ? field("Your name, as friends will see it", {type:"text", maxlength:"40", autocomplete:"name", placeholder:"First name works", id:"k-name"}) : null;
    if (name){ name.i.value = box.get("name") || ""; kids.push(name.f); }
    const ph = out ? phoneBits(true) : null; if (ph) kids.push(...ph.kids);
    const go = btn(out ? "Text me a code" : "Lock it in", "btn btn--wide"); go.type = "submit"; go.id = "k-go";
    kids.push(go, st); if (ph) kids.push(ph.fine);
    form.append(...kids);
    form.addEventListener("submit", async e => {
      e.preventDefault(); if (go.disabled) return;
      const who = name ? name.i.value.trim() : ""; if (name && who.length < 2){ st.say("Add your name so friends know who you are.", true); name.i.focus(); return; }
      if (name) box.set("name", who);
      const after = async say => {
        const body = {name:who || undefined}, back = await call("knockout", Object.assign({action:"load"}, where()));
        if (out && back.me && back.me.picks.length) EX.toast("You already have picks on this board. Kept those.");      /* same person, another phone */
        else Object.assign(body, {picks:mine, guess});
        say("Locking it in."); await send(body); box.set("picks", null); shut(); scrollTo(0, 0);
        if (!body.picks) return; EX.toast(S.board.lines.some(l => mine.some(p => p.l === l.id) && !started(l)) ? "Locked in. Swap until each game starts." : "Locked in."); if (navigator.vibrate) navigator.vibrate(30);
      };
      if (ph) return ph.send(st, go, after);
      try { go.disabled = busy = true; st.say("Locking it in."); await after(t => st.say(t)); } catch (x) { trouble(x, st); } finally { go.disabled = busy = false; }
    });
    sheet(out ? "Almost in" : "Lock it in", form);
  }
  /* A pick closed while they were deciding: get the board again so the page shows it, and keep the message up. */
  function trouble(x, st){
    if (x.status === 401){ S.me = null; if (window.EXILE.setSignedIn) window.EXILE.setSignedIn(false); lock(); EX.toast("You were logged out. Log in and your picks are saved.", true); return; }
    st.say(x.message, true); if (x.status === 400) load(true);
  }

  /* ---------- phone sign in, the same text code the account page uses ---------- */
  const usPhone = v => { let d = String(v || "").replace(/\D/g, ""); if (d.length === 11 && d[0] === "1") d = d.slice(1); return /^[2-9]\d{2}[2-9]\d{6}$/.test(d) ? "+1" + d : null; };
  const showPhone = p => "(" + p.slice(2, 5) + ") " + p.slice(5, 8) + " " + p.slice(8);
  const otpError = msg => {
    const m = String(msg || "").toLowerCase();
    if (m.includes("expired") || (m.includes("invalid") && (m.includes("token") || m.includes("otp") || m.includes("code")))) return "That code is wrong or has expired. Check it, or send a new one.";
    if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) return "Too many tries. Wait a minute and try again.";
    if (m.includes("signups not allowed")) return "No account uses that number yet. Tap 3 picks first, then lock them in.";
    if (m.includes("provider") || m.includes("disabled") || m.includes("error sending") || m.includes("sms")) return "We could not text that number right now. Try again in a bit, or write to hello@joinexile.com.";
    if (m.includes("phone")) return "That number was not accepted. Use a 10 digit US mobile number.";
    return "That did not work. Try again, or write to hello@joinexile.com.";
  };
  function phoneBits(fresh){
    const num = field("Mobile number", {type:"tel", inputmode:"tel", autocomplete:"tel-national", placeholder:"555 555 0123", maxlength:"20", id:"k-phone"}), kids = [num.f];
    const tick = el("input"); tick.type = "checkbox"; tick.id = "k-adult";
    if (fresh){ const t = el("span"), a = (x, u) => { const n = el("a", null, x); n.href = u; n.target = "_blank"; return n; }; t.append("I am 18 or older, and I agree to the ", a("terms", "/terms"), " and the ", a("privacy page", "/privacy"), "."); kids.push(h("label", "check", tick, t)); }
    const mail = el("a", null, "Log in with email instead"); mail.href = "/account?in=1&next=" + encodeURIComponent(PATH + (code ? "?code=" + code : ""));
    const fine = h("p", "form__fine", "Only used to log you in. No promo texts. US numbers for now. Carrier message rates may apply. ", mail, ".");
    return {kids, fine, async send(st, go, done){
      const phone = usPhone(num.i.value);
      if (!phone){ st.say("Enter a 10 digit US mobile number, like 555 555 0123.", true); num.i.focus(); return; }
      if (fresh && !tick.checked){ st.say("Tick the box to confirm you are 18 or older and agree to the terms.", true); tick.focus(); return; }
      if (await text(phone, fresh, st, go)) codeStep(phone, fresh, done);
    }};
  }
  async function text(phone, fresh, st, go){
    try { go.disabled = true; st.say("Texting you a code."); const r = await EX.sb.auth.signInWithOtp({phone, options:{shouldCreateUser:!!fresh}}); if (r.error){ st.say(otpError(r.error.message), true); return false; } st.say(""); return true; }
    catch (_) { st.say("Could not reach the server. Check your connection and try again.", true); return false; } finally { go.disabled = false; }
  }
  function codeStep(phone, fresh, done){
    const form = el("form"), st = status(), otp = field("6 digit code", {type:"text", inputmode:"numeric", autocomplete:"one-time-code", pattern:"[0-9]*", maxlength:"6", placeholder:"000000", id:"k-otp"}, "otp"), go = btn("Continue", "btn btn--wide"), again = btn("Send a new code", "linkbtn"); go.type = "submit"; form.noValidate = true;
    let wait = 60; const cool = () => { again.disabled = wait > 0; again.textContent = wait > 0 ? "Send a new code in " + wait + "s" : "Send a new code"; if (wait-- > 0 && again.isConnected) setTimeout(cool, 1000); };
    again.addEventListener("click", async () => { if (await text(phone, fresh, st, go)){ wait = 60; cool(); st.say("Sent again."); } });
    otp.i.addEventListener("input", () => { const v = otp.i.value.replace(/\D/g, "").slice(0, 6); if (v !== otp.i.value) otp.i.value = v; if (v.length === 6 && !go.disabled) form.requestSubmit ? form.requestSubmit() : go.click(); });
    form.addEventListener("submit", async e => {
      e.preventDefault(); if (go.disabled) return; const token = otp.i.value.replace(/\D/g, "");
      if (token.length !== 6){ st.say("Enter the 6 digit code from the text.", true); otp.i.focus(); return; }
      let inn = false;
      try {
        go.disabled = busy = true; st.say("Checking the code.");
        const r = await EX.sb.auth.verifyOtp({phone, token, type:"sms"});
        if (r.error || !r.data || !r.data.session){ st.say(otpError(r.error ? r.error.message : ""), true); otp.i.select(); return; }
        inn = true; if (window.EXILE.setSignedIn) window.EXILE.setSignedIn(true);
        await done(t => st.say(t));
      } catch (x) { if (inn){ await load(true); if (S.me && tapping()) lock(); else shut(); EX.toast(x.message, true); } else st.say(x.message, true); }      /* they are logged in now, so the next try skips the code */
      finally { go.disabled = busy = false; }
    });
    form.append(otp.f, go, st, h("p", "form__fine", "Sent to " + showPhone(phone) + ". ", again));
    sheet("Check your texts", form); cool(); otp.i.focus();
  }
  function login(){
    const form = el("form"), st = status(), ph = phoneBits(false), go = btn("Text me a code", "btn btn--wide"); go.type = "submit"; form.noValidate = true;
    form.append(...ph.kids, go, st, ph.fine);
    form.addEventListener("submit", e => { e.preventDefault(); ph.send(st, go, async () => { await load(true); shut(); EX.toast("You're logged in."); }); });
    sheet("Log in", form);
  }
  $("k-login").addEventListener("click", login);

  /* ---------- groups ---------- */
  const linkOf = g => location.origin + PATH + "?code=" + g.code;
  async function invite(kind){
    const g = S.group, b = S.board, w = g.waiting.map(first), by = b && b.status === "open" && now() < Date.parse(b.shut_at) ? when(b.first_at) + " ET" : "";
    const text = kind === "nudge" ? names(w) + ": 3 picks" + (by ? " before " + by : "") + " or you're exiled." : g.name + ". Pick 3. Worst scores get exiled every week. Last one left wins.";
    if (await EX.share({text, url:linkOf(g)}) !== "no") ping(kind);
  }
  /* Picks are in and there is nobody to play yet: name the group, send the link. */
  function start(tap){
    const g = S.group, v = S.invite;
    if (!S.me && v && !tap) return fill("k-start", h("div", "actions", btn("Join " + v.name, "btn", () => joinOnly())));
    if (S.me && v && (has() || !tap)) return fill("k-start", h("div", "actions", btn("Join " + v.name, "btn", async e => { const b = e.currentTarget; b.disabled = true; try { await send({}); EX.toast("You're in " + v.name + "."); } catch (x) { EX.toast(x.message, true); b.disabled = false; } })), v.out ? el("p", "form__fine", "The person who runs this group took you out of it.") : null);
    if (tap || !S.me || v) return fill("k-start");
    if (g) return g.players > 1 ? fill("k-start") : fill("k-start", h("div", "card", el("h2", null, "Nobody to beat yet."), el("p", "ko__sub", "Send the link to the group chat. They tap 3 and they're in. Five or more is best."), h("div", "actions", btn("Send the link", "btn", () => invite("share")))));
    fill("k-start", h("div", "card", el("h2", null, "Now get your friends in."), el("p", "ko__sub", "Name the group, send one link. Everybody gets the same board. The worst scores go home."), maker()));
  }
  function maker(){
    const i = el("input"), go = btn("Make it", "btn"), f = h("form", "knew", i, go); i.type = "text"; i.maxLength = 30; i.placeholder = "Sunday Crew"; i.setAttribute("aria-label", "Group name"); i.id = "k-newname"; go.type = "submit";
    f.addEventListener("submit", async e => {
      e.preventDefault(); if (i.value.trim().length < 2){ EX.toast("Give your group a name first.", true); i.focus(); return; }
      go.disabled = true; try { const c = code; code = ""; try { await send({create:i.value, group:undefined}); } catch (x) { code = c; throw x; } shut(); scrollTo(0, 0); EX.toast(S.group.name + " is up. Send the link."); } catch (x) { EX.toast(x.message, true); go.disabled = false; }
    });
    return f;
  }
  /* The board has closed for this week, but the link still gets them in. */
  function joinOnly(){
    const form = el("form"), st = status(), name = field("Your name, as friends will see it", {type:"text", maxlength:"40", autocomplete:"name", placeholder:"First name works", id:"k-name"}), ph = phoneBits(true), go = btn("Text me a code", "btn btn--wide"); go.type = "submit"; form.noValidate = true; name.i.value = box.get("name") || "";
    form.append(name.f, ...ph.kids, go, st, ph.fine);
    form.addEventListener("submit", e => { e.preventDefault(); const who = name.i.value.trim(); if (who.length < 2){ st.say("Add your name so friends know who you are.", true); name.i.focus(); return; } box.set("name", who); ph.send(st, go, async () => { await send({name:who}); shut(); scrollTo(0, 0); }); });
    sheet("Join " + S.invite.name, form);
  }
  function menu(){
    const g = S.group, m = el("div", "kmenu"), item = (t, fn, cls, side) => { const b = btn(t, cls, fn); if (side) b.append(el("small", null, side)); m.append(b); return b; };
    const act = async (body, note) => { try { take(await call("knockout", Object.assign({group:g.id}, body)), false); shut(); if (note) EX.toast(note); } catch (x) { EX.toast(x.message, true); } };
    if (S.groups.length > 1) S.groups.forEach(x => item(x.name, async () => { box.set("group", x.id); shut(); stage = null; await load(); scrollTo(0, 0); }, x.id === g.id ? "is-on" : "", plural(x.players, "player", "players")));
    item("Invite friends", () => invite("share"));
    item("Start another group", () => sheet("Start a group", el("p", "ko__sub", "Your same 3 picks count in every group."), maker()));
    if (g.owner){
      item("Rename the group", () => { const i = el("input"), go = btn("Save", "btn"), f = h("form", "knew", i, go); i.type = "text"; i.maxLength = 30; i.value = g.name; i.setAttribute("aria-label", "Group name"); go.type = "submit"; f.addEventListener("submit", e => { e.preventDefault(); act({action:"rename", name:i.value}); }); sheet("Rename the group", f); });
      item("Take someone out", () => { const l = el("div", "kmenu"); g.rows.concat(g.exile).filter(r => !r.me).forEach(r => l.append(btn(r.name, "is-bad", () => sure("Take " + r.name + " out?", "They will not be able to come back in with the link.", "Take them out", () => act({action:"kick", user:r.id}, r.name + " is out."))))); sheet("Take someone out", l.children.length ? l : el("p", null, "It is just you in here.")); });
      item("Make a new invite link", () => sure("Make a new link?", "The old link stops working right away.", "Make a new link", () => act({action:"new_code"}, "New link is ready.")));
    }
    item("Leave this group", () => sure("Leave " + g.name + "?", g.owner && g.players > 1 ? "Whoever has been in the longest takes over." : "You can come back with the invite link.", "Leave", async () => { box.set("group", null); stage = null; await act({action:"leave"}, "You left " + g.name + "."); }), "is-bad");
    sheet(g.name, m);
  }
  const sure = (title, text, yes, fn) => sheet(title, el("p", "ko__sub", text), h("div", "actions", btn(yes, "btn btn--danger", fn), btn("Never mind", "btn btn--ghost", shut)));
  function past(tap){
    const g = S.group; if (tap || !g || !g.past || !g.past.length) return fill("k-past");
    const ul = el("ul", "kpast");
    g.past.slice().reverse().forEach(r => { const out = r.cut.concat(r.ghosts), li = el("li"); li.append(el("b", null, r.name + ". "), r.champion ? r.champion + " won it all." : names(out) + " got exiled." + (r.back.length ? " " + names(r.back) + " got back in." : "") + " " + r.left + " left."); ul.append(li); });
    fill("k-past", el("h2", null, "So far"), ul);
  }

  /* ---------- how it works ---------- */
  function how(){
    const ol = el("ol", "krules");
    [["Tap 3.", "Ten close calls a week, the same board for everybody."], ["Swap until kickoff.", "Each pick locks when its game starts. Nobody sees it before then."], ["Fewest hits, you're exiled.", "About 3 in 10 go home each week. No picks means you go too."],
      ["Tied?", "The closest guess on total points in the last game stays."], ["Exile isn't the end.", "Keep picking. The best score in exile gets back in."], ["Last one left wins.", "Then a new run starts with everybody back in."]]
      .forEach(([b, t], i) => ol.append(h("li", null, el("i", null, String(i + 1)), h("span", null, el("b", null, b + " "), t))));
    sheet("How it works", ol);
  }
  $("k-how").addEventListener("click", how);
  $("k-again").addEventListener("click", () => { $("k-oops").hidden = true; $("k-wait").hidden = false; load(); });

  load();
})();
