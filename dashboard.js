/* The dashboard: what a signed in trader sees first.
   It shows the same record a visitor sees on the public profile, plus the things only the owner needs:
   which accounts are linked, when they were last synced, and what is left to do before sharing the link.
   The database decides what a signed in person may read: their own profile row and their own links. */
(function(){
  "use strict";
  const cfg = window.EXILE && window.EXILE.supabase, R = window.ExileRecord, $ = id => document.getElementById(id);
  const VIEWS = ["d-wait", "d-oops", "d-out", "d-new", "d-in"];
  const show = id => VIEWS.forEach(v => { $(v).hidden = v !== id; });
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; return n; };
  $("d-reload").addEventListener("click", () => location.reload());
  if (!window.supabase || !cfg || !R){ $("d-oops-d").textContent = "A file this page needs did not load. Reload the page, or write to hello@joinexile.com."; show("d-oops"); return; }

  const F = R.fmt;
  const sb = window.supabase.createClient(cfg.url, cfg.key);
  const SOURCES = [["snaptrade", "Brokerage or crypto exchange"], ["kalshi", "Prediction markets"]];
  const iso = ms => new Date(ms).toISOString();
  let me = null, profile = null, conns = [], books = [], list = null, busy = false, tallyWatch = null, tabsWatch = null;

  document.querySelectorAll("[data-signout]").forEach(b => b.addEventListener("click", async () => { b.disabled = true; try { await sb.auth.signOut(); } finally { b.disabled = false; } }));

  async function call(fn, body){
    const got = await sb.auth.getSession();
    const token = got && got.data && got.data.session && got.data.session.access_token;
    if (!token) throw new Error("Your sign in ran out. Sign in again, then retry.");
    let res;
    try { res = await fetch(cfg.url + "/functions/v1/" + fn, {method:"POST", headers:{"Content-Type":"application/json", "apikey":cfg.key, "Authorization":"Bearer " + token}, body: JSON.stringify(body)}); }
    catch (_) { throw new Error("Could not reach the server. Check your connection and try again."); }
    let out = null;
    try { out = await res.json(); } catch (_) {}
    if (!res.ok) throw new Error((out && out.error) || "That did not work. Try again.");
    return out || {};
  }

  /* ---------- the account menu in the top bar ---------- */
  const am = $("am"), amBtn = $("am-btn"), amPop = $("am-pop");
  function menu(open, refocus){ amPop.hidden = !open; amBtn.setAttribute("aria-expanded", String(open)); if (!open && refocus) amBtn.focus(); }
  amBtn.addEventListener("click", () => menu(amPop.hidden));
  document.addEventListener("click", e => { if (!am.contains(e.target)) menu(false); });
  am.addEventListener("keydown", e => { if (e.key === "Escape" && !amPop.hidden){ e.stopPropagation(); menu(false, true); } });
  am.addEventListener("focusout", e => { if (e.relatedTarget && !am.contains(e.relatedTarget)) menu(false); });
  function paintMenu(){
    menu(false);
    am.hidden = !me;
    if (!me) return;
    const name = profile ? String(profile.display_name || "Account") : "Account";
    $("am-name").textContent = name; $("am-who").textContent = profile ? name : "Signed in"; $("am-email").textContent = me.email || "";
    const av = $("d-avatar"); av.textContent = "";
    if (profile && profile.avatar_path && /^[0-9a-f-]{36}\/[0-9]{10,14}\.jpg$/.test(profile.avatar_path)){ const img = new Image(); img.alt = ""; img.src = cfg.url + "/storage/v1/object/public/avatars/" + profile.avatar_path; av.appendChild(img); }
    else av.textContent = (profile ? name : String(me.email || "?")).trim().split(/\s+/).slice(0, 2).map(w => w[0] || "").join("") || "?";
    amPop.querySelectorAll("[data-has-profile]").forEach(a => { a.hidden = !profile; });
    amPop.querySelectorAll("[data-no-profile]").forEach(a => { a.hidden = !!profile; });
  }

  /* ---------- the top of the page ---------- */
  function lamp(kind){ return el("span", "lamp lamp--" + kind); }
  function setCell(id, kind, text){ const dd = $(id); dd.textContent = ""; const l = lamp(kind); l.setAttribute("aria-hidden", "true"); dd.append(l, text); }

  function paintTop(){
    const path = "/t/" + profile.handle;
    $("d-view").href = path;
    const url = $("d-url"); url.href = path; url.textContent = "joinexile.com" + path;
    setCell("d-s-profile", "ok", profile.listed ? "Public, and on the home page" : "Public by link, not on the home page");
    $("d-listed-note").textContent = profile.listed
      ? "Your profile is also shown in the Traders section of the home page."
      : "Your profile is not on the home page. Only people with the link can find it. To ask for a place there, write to hello@joinexile.com.";
  }

  /* Copy link: there is one in the header and one beside the address. Both say what happened on the button itself. */
  document.querySelectorAll("[data-copy]").forEach(btn => btn.addEventListener("click", async () => {
    if (!profile) return;
    const full = "https://www.joinexile.com/t/" + profile.handle, s = $("d-copy-s");
    let ok = false;
    try { await navigator.clipboard.writeText(full); ok = true; }
    catch (_) {
      const ta = el("textarea"); ta.value = full; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand("copy"); } catch (e) {}
      ta.remove();
    }
    s.textContent = ok ? "Link copied." : "Copy did not work here. The link is " + full;
    btn.textContent = ok ? "Link copied" : "Could not copy";
    clearTimeout(btn._t); btn._t = setTimeout(() => { btn.textContent = "Copy link"; }, 2200);
  }));

  /* ---------- linked accounts ---------- */
  function paintLinks(failed){
    const ul = $("d-links"); ul.textContent = "";
    const by = {}; conns.forEach(c => { by[c.venue] = c; });
    SOURCES.forEach(src => {
      const c = by[src[0]], li = el("li");
      const bad = c && (c.status === "error" || c.last_error), live = c && c.status !== "pending";
      const l = lamp(!c || !live ? "off" : bad ? "bad" : "ok"); l.setAttribute("aria-hidden", "true");
      li.append(l, el("b", "", src[1]));
      let line;
      if (!c) line = "Not linked.";
      else if (!live) line = "Started, not finished.";
      else line = "Linked " + F.dshort(c.linked_at) + "." + (c.last_synced_at ? " Last sync " + F.dfull(c.last_synced_at) + "." : "");
      li.appendChild(el("span", "srcs__line", line));
      if (bad) li.appendChild(el("span", "srcs__line is-error", String(c.last_error || "The last sync failed.")));
      if (live){
        const b = el("button", "btn btn--ghost btn--small", "Refresh"); b.type = "button";
        b.setAttribute("aria-label", "Refresh " + src[1].toLowerCase());
        b.addEventListener("click", () => refresh(src[0], src[1], b));
        li.appendChild(b);
      } else {
        const a = el("a", "btn btn--ghost btn--small", c ? "Finish" : "Link"); a.href = "/account#links";
        a.setAttribute("aria-label", (c ? "Finish linking " : "Link ") + src[1].toLowerCase());
        li.appendChild(a);
      }
      ul.appendChild(li);
    });
    const live = conns.filter(c => c.status !== "pending"), anyBad = live.some(c => c.status === "error" || c.last_error);
    setCell("d-s-linked", !live.length ? "off" : anyBad ? "bad" : "ok", live.length ? live.length + (anyBad ? ", one needs a look" : "") : "None yet");
    const reads = live.map(c => Date.parse(c.last_synced_at)).filter(t => !isNaN(t));
    setCell("d-s-read", reads.length ? "ok" : "off", reads.length ? F.dfull(iso(Math.max.apply(null, reads))) : "Never");
    if (failed) $("d-links-s").textContent = "Your links could not be loaded. Reload the page.";
  }
  async function loadLinks(){
    const res = await sb.from("connections").select("venue,status,label,linked_at,last_synced_at,last_error").eq("user_id", me.id);
    conns = res.error ? [] : (res.data || []);
    paintLinks(!!res.error);
  }
  async function refresh(fn, name, btn){
    if (busy) return;
    busy = true; btn.disabled = true;
    const s = $("d-links-s"); s.classList.remove("is-error"); s.textContent = "Reading " + name.toLowerCase() + ". This can take a minute.";
    try {
      const r = await call(fn, {action:"sync"});
      await loadLinks(); await loadRecord();
      $("d-links-s").textContent = "Synced. " + F.plural(r.closed_trades || 0, "closed trade") + ", " + (r.open_positions || 0) + " open.";
    } catch (e) { s.classList.add("is-error"); s.textContent = e.message; btn.disabled = false; }
    finally { busy = false; }
  }

  /* ---------- the chart: one tab for each linked source, so each chart gets the full width ---------- */
  function paintBooks(){
    const tabs = $("d-tabs"), host = $("d-book");
    tabs.textContent = ""; host.textContent = "";
    const many = books.length > 1;
    tabs.hidden = !many;
    if (many) host.setAttribute("role", "tabpanel"); else { host.removeAttribute("role"); host.removeAttribute("aria-labelledby"); }

    function draw(b){
      host.textContent = "";
      if (!many) host.appendChild(el("h3", "book__name", b.name));
      const key = el("p", "book__key");
      key.append(el("b", F.tone(b.ret), F.pct(b.ret)), " return on money risked across " + F.plural(b.total, "closed trade") + ". Won " + b.wins + " of " + b.total + ".");
      const meta = el("p", "book__meta", "Linked " + (b.linked ? F.dshort(iso(b.linked)) : "n/a") + ". Last sync " + (b.read ? F.dfull(iso(b.read)) : "n/a") + ".");
      const ch = el("div", "book__chart");
      host.append(key, meta, ch, R.facts(b));
      const n = R.notes(b);
      if (n) host.appendChild(el("p", "book__meta", n));
      R.chart(ch, b, {tall:true, ticks:true, endLabel:true, onOpen: t => { if (list) list.open(t); }});
    }
    if (!many){ draw(books[0]); return; }

    const btns = books.map((b, i) => {
      const t = el("button", "tab", b.name); t.type = "button"; t.id = "d-tab-" + i;
      t.setAttribute("role", "tab"); t.setAttribute("aria-controls", "d-book");
      t.addEventListener("click", () => pick(i, false));
      t.addEventListener("keydown", e => {
        const last = books.length - 1, j = {ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last}[e.key];
        if (j !== undefined){ e.preventDefault(); pick(j, true); }
      });
      tabs.appendChild(t);
      return t;
    });
    function pick(i, focus){
      btns.forEach((t, j) => { t.setAttribute("aria-selected", String(j === i)); t.tabIndex = j === i ? 0 : -1; });
      host.setAttribute("aria-labelledby", btns[i].id);
      draw(books[i]);
      if (focus) btns[i].focus();
      /* keep the chosen tab in view when the row of tabs scrolls sideways on a phone */
      const r = btns[i].getBoundingClientRect(), box = tabs.getBoundingClientRect();
      if (r.left < box.left) tabs.scrollLeft -= box.left - r.left + 8; else if (r.right > box.right) tabs.scrollLeft += r.right - box.right + 8;
    }
    pick(0, false);
    const more = () => tabs.classList.toggle("is-more", tabs.scrollWidth - tabs.clientWidth - tabs.scrollLeft > 4);
    tabs.onscroll = more; more();
    if (window.ResizeObserver){ if (tabsWatch) tabsWatch.disconnect(); tabsWatch = new ResizeObserver(more); tabsWatch.observe(tabs); }
  }

  /* ---------- the month so far: one square for each trade closed that day ---------- */
  function paintMonth(){
    const now = new Date(), y = now.getFullYear(), m = now.getMonth(), days = new Date(y, m + 1, 0).getDate(), today = now.getDate();
    const name = now.toLocaleDateString("en-US", {month:"long"});
    $("d-month-h").textContent = name + " so far";
    const win = new Array(days + 1).fill(0), loss = new Array(days + 1).fill(0);
    let n = 0, w = 0;
    books.forEach(b => b.rows.forEach(t => {
      const d = new Date(Date.parse(t.closed_at));
      if (d.getFullYear() !== y || d.getMonth() !== m) return;
      n++; if (t.r > 0.005){ w++; win[d.getDate()]++; } else loss[d.getDate()]++;
    }));
    const host = $("d-tally"), plot = el("div"); host.textContent = "";
    host.append(plot, el("p", "tally__note", n ? "One square for each trade closed that day. Above the line is a win, below is a loss. The dashed line is today." : "No trades have closed this month. The dashed line is today."));
    const NS = "http://www.w3.org/2000/svg", sv = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); return e; };
    const draw = () => {
      const W = Math.round(plot.clientWidth); if (!W) return;
      plot.textContent = "";
      const col = W / days, sq = Math.max(4, Math.min(12, Math.floor(col) - 3)), gap = 2, CAP = 4;
      const side = CAP * (sq + gap) + 12, H = side * 2 + 20, mid = side;
      const svg = sv("svg", {width:W, height:H, viewBox:"0 0 " + W + " " + H, role:"img", "aria-label": name + " so far: " + F.plural(n, "trade") + " closed" + (n ? ", " + w + " won and " + (n - w) + " lost." : ".")});
      svg.appendChild(sv("line", {class:"tally__base", x1:0, x2:W, y1:mid + 0.5, y2:mid + 0.5}));
      for (let d = 1; d <= days; d++){
        const x = Math.round(col * (d - 0.5) - sq / 2);
        const stack = (count, cls, dir) => {
          for (let i = 0; i < Math.min(count, CAP); i++) svg.appendChild(sv("rect", {class:cls, x, y: dir < 0 ? mid - (i + 1) * (sq + gap) : mid + gap + 1 + i * (sq + gap), width:sq, height:sq, rx:1.5}));
          if (count > CAP){ const t = sv("text", {class:"tally__more", x: x + sq / 2, y: dir < 0 ? mid - CAP * (sq + gap) - 3 : mid + CAP * (sq + gap) + 12, "text-anchor":"middle"}); t.textContent = "+" + (count - CAP); svg.appendChild(t); }
        };
        stack(win[d], "tally__win", -1); stack(loss[d], "tally__loss", 1);
        if (d % 7 === 1){ const t = sv("text", {class:"tally__lab", x: x + sq / 2, y: H - 2, "text-anchor":"middle"}); t.textContent = String(d); svg.appendChild(t); }
      }
      const tx = Math.min(W - 1, Math.round(col * today)) + 0.5;
      svg.appendChild(sv("line", {class:"tally__today", x1:tx, x2:tx, y1:4, y2:H - 18}));
      plot.appendChild(svg);
    };
    draw();
    if (tallyWatch) tallyWatch.disconnect();
    if (window.ResizeObserver){ let last = Math.round(plot.clientWidth); tallyWatch = new ResizeObserver(() => { const w = Math.round(plot.clientWidth); if (w !== last){ last = w; draw(); } }); tallyWatch.observe(plot); }

    const table = $("d-month-table"); table.textContent = "";
    const cap = el("caption", "sr", name + " so far, by linked source"); table.appendChild(cap);
    const thead = el("thead"), hr = el("tr");
    ["Market", "Closed", "Won", "Return on money risked"].forEach(h => { const th = el("th", "", h); th.scope = "col"; hr.appendChild(th); });
    thead.appendChild(hr); table.appendChild(thead);
    const body = el("tbody");
    books.forEach(b => {
      const tr = el("tr"), th = el("th", "", b.name); th.scope = "row"; tr.appendChild(th);
      tr.appendChild(el("td", "", String(b.month.n)));
      tr.appendChild(el("td", "", b.month.n ? b.month.wins + " of " + b.month.n : "n/a"));
      tr.appendChild(el("td", b.month.ret === null ? "" : F.tone(b.month.ret), F.pct(b.month.ret)));
      body.appendChild(tr);
    });
    table.appendChild(body);
    $("d-month").hidden = false;
  }

  /* ---------- what is left to do ---------- */
  function paintTodo(){
    const closed = books.reduce((a, b) => a + b.total, 0), linked = conns.some(c => c.status !== "pending");
    const items = [
      ["Add a photo", !!profile.avatar_path, "/account", "Add"],
      ["Write a short bio", !!profile.headline, "/account", "Write"],
      ["Write your about me", !!profile.about, "/account", "Write"],
      ["Add your LinkedIn", !!profile.linkedin_url, "/account", "Add"],
      ["Link an account", linked, "/account#links", "Link"],
      ["Have 10 closed trades on record", closed >= 10, null, closed + " so far"]
    ];
    const ul = $("d-todo"); ul.textContent = "";
    let done = 0;
    items.forEach(it => {
      const li = el("li", it[1] ? "is-done" : ""); if (it[1]) done++;
      const i = el("i"); i.setAttribute("aria-hidden", "true");
      li.append(i, el("span", "", it[0] + (it[1] ? ", done" : "")));
      if (!it[1]){ if (it[2]){ const a = el("a", "", it[3]); a.href = it[2]; a.setAttribute("aria-label", it[0]); li.appendChild(a); } else li.appendChild(el("span", "todo__n", it[3])); }
      ul.appendChild(li);
    });
    $("d-todo-n").textContent = done === items.length ? "All " + items.length + " done. Your profile is ready to share." : done + " of " + items.length + " done.";
  }

  /* ---------- the record ---------- */
  function hideRecord(){ ["d-score", "d-rec-none", "d-rec-zero", "d-rec-oops", "d-rec-wait", "d-books-wrap", "d-trades-brick", "d-month", "d-main-none"].forEach(id => { $(id).hidden = true; }); $("d-rec-tag").hidden = true; }
  /* The heading says "verified" only when there is a record that was read from an account. */
  function headline(verified, note){
    $("d-rec-h").textContent = verified ? "Your verified record" : "Your record";
    $("d-rec-tag").hidden = !verified;
    const p = $("d-rec-note"); p.textContent = "";
    if (typeof note === "string") p.textContent = note; else if (note) p.append.apply(p, note);
  }
  async function loadRecord(){
    hideRecord(); $("d-rec-wait").hidden = false; headline(false, "");
    let data;
    try { data = await R.load(me.id); }
    catch (_) { hideRecord(); $("d-rec-oops").hidden = false; $("d-main-none").hidden = false; books = []; paintTodo(); return; }
    books = R.build(data.sums, data.trades);
    hideRecord();
    const closed = books.reduce((a, b) => a + b.total, 0);
    if (!books.length){ $("d-rec-none").hidden = false; $("d-main-none").hidden = false; headline(false, "Nothing is linked yet."); paintTodo(); return; }
    if (!closed){ $("d-rec-zero").hidden = false; $("d-main-none").hidden = false; headline(false, "Linked. Waiting for the first closed trade."); paintTodo(); return; }

    /* how you did, and over what period, in one sentence above the table */
    const firsts = books.map(b => b.first).filter(Boolean), lasts = books.map(b => b.last).filter(Boolean);
    const period = firsts.length && lasts.length ? F.dmonth(iso(Math.min.apply(null, firsts))) + " to " + F.dmonth(iso(Math.max.apply(null, lasts))) : "";
    headline(true, [el("b", "", F.plural(closed, "closed trade")), " from " + F.plural(books.length, "linked source") + (period ? ", " : "."), period ? el("b", "", period) : "", period ? ". " : " ", "Closed trades only, in percent, exactly as your public profile shows them."]);
    R.score($("d-score"), books);
    $("d-score").hidden = false;
    $("d-books-wrap").hidden = false;
    paintBooks();
    list = R.ledger($("d-ledger"), books, {});
    $("d-trades-brick").hidden = false;
    paintMonth(); paintTodo();
  }
  $("d-rec-retry").addEventListener("click", loadRecord);

  /* ---------- which view ---------- */
  async function enter(session){
    if (!session){ me = null; profile = null; if (window.EXILE.setSignedIn) window.EXILE.setSignedIn(false); hideRecord(); paintMenu(); show("d-out"); return; }
    if (me && me.id === session.user.id) return;
    me = session.user;
    if (window.EXILE.setSignedIn) window.EXILE.setSignedIn(true);
    const res = await sb.from("profiles").select("id,handle,display_name,headline,about,linkedin_url,markets,avatar_path,listed").eq("id", me.id).maybeSingle();
    if (res.error){ me = null; paintMenu(); show("d-oops"); return; }
    profile = res.data;
    paintMenu();
    if (!profile){ $("d-new-who").textContent = "Signed in as " + me.email + ". Two steps left."; show("d-new"); return; }
    paintTop();
    await loadLinks();
    show("d-in");
    loadRecord();
  }
  sb.auth.onAuthStateChange((event, session) => { setTimeout(() => enter(session), 0); });
  sb.auth.getSession().then(({data}) => enter(data.session)).catch(() => show("d-oops"));
})();
