/* The record on a profile, on the dashboard and in the sample on the home page:
   the box score, the record chart and the trade ledger.

   Everything drawn here comes from two public tables, record_summary and record_trades.
   They hold percents, prices and dates. No dollar size, no balance, no unit count.
   Text that came from an account or a person is always placed with textContent, never as HTML.

   ExileRecord.load(userId)            -> Promise of {sums, trades}, or it rejects when the read fails
   ExileRecord.build(sums, trades)     -> books, one per linked source, with every number worked out
   ExileRecord.score(el, books)        -> the box score table
   ExileRecord.chart(el, book, opt)    -> one record chart. opt.onOpen(trade) is called on Enter or click
   ExileRecord.panels(el, books, opt)  -> one panel per source: its chart and its facts
   ExileRecord.facts(book), .notes(book) -> the facts list under a chart, and what was left out
   Chart options: tall (more height), compact (less), ranges: false (no time range buttons), now (a sample record's own today)
   ExileRecord.ledger(el, books, opt)  -> the trade list. Returns {open(trade)} */
(function(){
  "use strict";
  const MINUS = "−", NBSP = " ";
  const SVG = "http://www.w3.org/2000/svg";
  const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; return n; };
  const sv = (tag, attrs) => { const n = document.createElementNS(SVG, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const num = v => (v === null || v === undefined || v === "" || !isFinite(Number(v))) ? null : Number(v);
  const time = iso => { const t = Date.parse(iso); return isNaN(t) ? null : t; };

  /* ---------- how numbers and dates are written, the same everywhere ---------- */
  const fixed = (v, d) => Math.abs(v).toLocaleString("en-US", {minimumFractionDigits:d, maximumFractionDigits:d});
  const sign = v => v > 0 ? "+" : v < 0 ? MINUS : "";
  const pct = v => { v = num(v); if (v === null) return "n/a"; const d = Math.abs(v) >= 100 ? 0 : 1; const s = fixed(v, d); return (Number(s.replace(/,/g, "")) === 0 ? "" : sign(v)) + s + "%"; };
  const share = v => { v = num(v); if (v === null) return "n/a"; return (v > 0 && v < 0.1 ? "under 0.1" : fixed(v, v >= 99.95 ? 0 : 1)) + "%"; };
  const pts = v => { v = num(v); if (v === null) return "n/a"; const s = fixed(v, 1); return (Number(s) === 0 ? "" : sign(v)) + s + NBSP + "pts"; };
  const tone = v => { v = num(v); return v === null || Math.abs(v) < 0.05 ? "flat" : v > 0 ? "pos" : "neg"; };
  const dshort = iso => { const t = time(iso); return t === null ? "" : new Date(t).toLocaleDateString("en-US", {month:"short", day:"numeric", year:"numeric"}); };
  const dmonth = iso => { const t = time(iso); return t === null ? "" : new Date(t).toLocaleDateString("en-US", {month:"short", year:"numeric"}); };
  const dfull = iso => { const t = time(iso); return t === null ? "" : new Date(t).toLocaleString("en-US", {month:"short", day:"numeric", year:"numeric", hour:"numeric", minute:"2-digit"}); };
  const plural = (n, one, many) => n + " " + (n === 1 ? one : (many || one + "s"));
  function span(a, b){                       /* "2 years, 8 months" */
    const ms = b - a; if (!(ms >= 0)) return "";
    const days = Math.round(ms / 864e5);
    if (days < 1) return "under a day";
    if (days < 45) return plural(days, "day");
    const months = Math.floor(days / 30.44);
    if (months < 12) return plural(months, "month");
    const y = Math.floor(months / 12), m = months % 12;
    return plural(y, "year") + (m ? ", " + plural(m, "month") : "");
  }
  function held(ms){
    if (!(ms >= 0)) return "n/a";
    const min = ms / 6e4;
    if (min < 1) return "under a minute";
    if (min < 60) return plural(Math.round(min), "minute");
    const h = min / 60;
    if (h < 36) return plural(Math.round(h), "hour");
    const d = h / 24;
    if (d < 60) return plural(Math.round(d), "day");
    return plural(Math.round(d / 30.44), "month");
  }
  function price(t, v){
    v = num(v); if (v === null) return "";
    if (t.asset === "prediction"){ const c = v * 100; return (c > 0 && c < 0.5 ? "under 1" : String(Math.round(c))) + "¢"; }
    return "$" + v.toLocaleString("en-US", {minimumFractionDigits:2, maximumFractionDigits: v < 1 ? 4 : 2});
  }

  const KIND = {prediction:"Prediction market", stock:"Stock", option:"Option", crypto:"Crypto", other:"Other"};
  const KINDS = {prediction:"Prediction markets", stock:"Stocks", option:"Options", crypto:"Crypto", other:"Other"};
  const ORDER = ["prediction", "stock", "option", "crypto", "other"];
  const SIDE = {yes:"Yes", no:"No", long:"Long", short:"Short"};
  const OUT = {sold:"Sold", settled:"Held to settlement", expired:"Expired"};
  const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];

  /* Clean a name for the list. The full name as it was read is kept and shown when a trade is opened.
     An option arrives as "NVDA 2027-01-15 170 CALL": show "NVDA 170 call" and say when it expires.
     A parlay arrives as "Parlay: A + B: 2+ + C": show its legs with commas and say how many there are. */
  function naming(t){
    const raw = String(t.title || t.ref || "");
    if (t.asset === "option"){
      const m = raw.match(/^(\S+) (\d{4}-\d{2}-\d{2}) ([\d.]+) (CALL|PUT)$/i);
      if (m) return {title: m[1] + " " + m[3] + " " + m[4].toLowerCase(), extra: "expires " + dshort(m[2] + "T12:00:00Z"), raw};
    }
    if (t.asset === "prediction" && /^Parlay: /.test(raw)){
      const legs = raw.slice(8).split(" + ").map(x => x.trim().replace(/: (?=\d)/, " ")).filter(Boolean);
      if (legs.length > 1) return {title: "Parlay: " + legs.join(", "), extra: legs.length + " legs", raw};
    }
    return {title: raw, extra: "", raw};
  }
  const sideWord = t => t.asset === "prediction" ? "bought " + (SIDE[t.side] || "") : (SIDE[t.side] || "").toLowerCase();

  /* ---------- reading ---------- */
  function load(userId){
    const cfg = window.EXILE && window.EXILE.supabase;
    if (!cfg || !/^[0-9a-f-]{36}$/.test(userId || "")) return Promise.reject(new Error("no id"));
    const get = path => fetch(cfg.url + "/rest/v1/" + path, {headers:{apikey: cfg.key}}).then(r => { if (!r.ok) throw new Error("read " + r.status); return r.json(); });
    return Promise.all([
      get("record_summary?select=venue,closed_trades,wins,return_on_risk_pct,best_pct,worst_pct,open_positions,skipped,first_trade_at,last_trade_at,linked_at,updated_at&user_id=eq." + userId + "&order=venue"),
      get("record_trades?select=id,venue,asset,ref,title,side,entry_price,exit_price,outcome,return_pct,weight_pct,opened_at,closed_at&user_id=eq." + userId + "&order=closed_at.desc&limit=500")
    ]).then(r => ({sums: Array.isArray(r[0]) ? r[0] : [], trades: Array.isArray(r[1]) ? r[1] : []}));
  }

  /* ---------- working the numbers out ---------- */
  function build(sums, trades){
    return (sums || []).map(s => {
      const linked = time(s.linked_at);
      const rows = (trades || []).filter(t => t.venue === s.venue && num(t.return_pct) !== null && time(t.closed_at) !== null)
        .map(t => Object.assign({}, t)).sort((a, b) => time(a.closed_at) - time(b.closed_at) || (a.id || 0) - (b.id || 0));
      const total = num(s.closed_trades) || 0;
      const complete = rows.length >= total;                       /* false when only the latest 500 came back */
      const weighted = rows.length > 0 && complete && rows.every(t => num(t.weight_pct) !== null);
      let run = 0;
      const kinds = {};
      rows.forEach((t, i) => {
        t.n = i + 1; t.r = num(t.return_pct); t.w = weighted ? num(t.weight_pct) : null;
        t.move = weighted ? t.w * t.r / 100 : null;                /* what this trade did to the running result, in points */
        if (weighted){ run += t.move; t.run = run; }
        const o = time(t.opened_at), c = time(t.closed_at);
        t.heldMs = o !== null ? c - o : null;
        t.history = linked !== null && o !== null && o < linked;   /* opened before the account was linked */
        t.name = naming(t);
        t.book = s.venue;
        kinds[t.asset] = (kinds[t.asset] || 0) + 1;
      });
      const present = ORDER.filter(k => kinds[k]);
      const name = s.venue === "kalshi" ? "Prediction markets"
        : present.length ? list(present.map((k, i) => i ? KINDS[k].toLowerCase() : KINDS[k]))
        : "Brokerage account";
      const ws = weighted ? rows.map(t => t.w).sort((a, b) => b - a) : [];
      const holds = rows.map(t => t.heldMs).filter(v => v !== null && v >= 0).sort((a, b) => a - b);
      const opened = rows.map(t => time(t.opened_at)).filter(v => v !== null);
      const first = complete && opened.length ? Math.min.apply(null, opened) : time(s.first_trade_at);
      const last = rows.length ? time(rows[rows.length - 1].closed_at) : time(s.last_trade_at);
      const now = new Date(), m0 = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      const month = rows.filter(t => time(t.closed_at) >= m0);
      const mw = weighted ? month.reduce((a, t) => a + t.w, 0) : 0;
      return {
        venue: s.venue, name, rows, total, complete, weighted,
        kinds, present,
        ret: num(s.return_on_risk_pct), wins: num(s.wins) || 0,
        best: num(s.best_pct), worst: num(s.worst_pct),
        open: num(s.open_positions) || 0, skipped: num(s.skipped) || 0,
        biggest: ws.length ? ws[0] : null,
        top3: ws.length >= 3 ? ws[0] + ws[1] + ws[2] : null,
        hold: holds.length ? holds[Math.floor((holds.length - 1) / 2)] : null,
        first, last, linked, read: time(s.updated_at),
        history: rows.filter(t => t.history).length,
        month: {n: month.length, wins: month.filter(t => t.r > 0.005).length, ret: mw > 0 ? month.reduce((a, t) => a + t.w * t.r, 0) / mw : null}
      };
    });
  }

  /* ---------- box score ---------- */
  function score(host, books, opt){
    opt = opt || {};
    host.textContent = "";
    host.classList.add("scorebox");
    const table = el("table", "score");
    table.appendChild(el("caption", "sr", (opt.sample ? "Sample record" : "Record") + ", one line for each linked source. Closed trades only, in percent."));
    const head = el("tr");
    [["Market", "l"], ["Period", "l"], ["Closed trades", ""], ["Won", ""], ["Return on money risked", "nw"]].forEach(h => { const th = el("th", h[1], h[0]); th.scope = "col"; head.appendChild(th); });
    const thead = el("thead"); thead.appendChild(head); table.appendChild(thead);
    const body = el("tbody");
    books.forEach(b => {
      const tr = el("tr");
      const th = el("th", "", b.name); th.scope = "row";
      const mix = b.present.length > 1 ? b.present.map(k => b.kinds[k] + " " + (b.kinds[k] === 1 && k !== "crypto" ? KIND[k] : KINDS[k]).toLowerCase()).join(", ") : "";
      if (mix) th.appendChild(el("small", "", mix));
      tr.appendChild(th);
      const cell = (k, text, cls, sub) => { const td = el("td", cls || "", text); td.dataset.k = k; if (sub) td.appendChild(el("small", "", sub)); tr.appendChild(td); return td; };
      cell("Period", b.first && b.last ? dmonth(new Date(b.first).toISOString()) + " to " + dmonth(new Date(b.last).toISOString()) : "n/a", "l", b.first && b.last ? span(b.first, b.last) : "");
      cell("Closed trades", String(b.total));
      cell("Won", b.total ? b.wins + " of " + b.total : "n/a");
      cell("Return on money risked", null, "score__main").appendChild(el("span", "score__ret " + tone(b.ret), pct(b.ret)));
      body.appendChild(tr);
    });
    table.appendChild(body);
    host.appendChild(table);
  }

  /* ---------- record chart ----------
     The number on top, the chart, then the time range.
     Picking a range keeps only the trades closed in that stretch and works the same number out for them:
     the profit on those trades over the money put into them. "All" is the whole record. */
  const RANGES = [["1D", 1, "past day"], ["1W", 7, "past week"], ["1M", 30, "past month"], ["3M", 91, "past 3 months"], ["1Y", 365, "past year"], ["All", 0, "all time"]];

  function chart(host, book, opt){
    opt = opt || {};
    const all = book.rows;
    host.textContent = "";
    host.classList.add("rchart");
    if (!all.length){ host.appendChild(el("p", "rchart__empty", "No closed trades yet. The chart starts with the first one.")); return {select(){}}; }
    const now = opt.now || Date.now();                 /* a sample record passes its own "today" */
    const canRange = book.weighted && opt.ranges !== false;

    const top = el("div", "rchart__top"), val = el("b", "rchart__val"), sum = el("p", "rchart__sum");
    top.setAttribute("role", "status");
    top.append(val, sum);
    const plot = el("div", "rchart__plot");
    plot.tabIndex = 0;
    plot.setAttribute("role", "slider");
    plot.setAttribute("aria-valuemin", "1");
    const svg = sv("svg", {class:"rchart__svg", "aria-hidden":"true", focusable:"false"});
    plot.appendChild(svg);
    const none = el("p", "rchart__none"); none.hidden = true;
    const axis = el("div", "rchart__axis"), axA = el("span"), axB = el("span");
    axis.setAttribute("aria-hidden", "true"); axis.append(axA, axB);
    const picks = el("div", "rchart__ranges");
    picks.setAttribute("role", "group"); picks.setAttribute("aria-label", "Time range");
    const read = el("div", "rchart__read");
    host.append(top, plot, none, axis);
    if (canRange) host.appendChild(picks);
    host.appendChild(read);

    let range = RANGES[RANGES.length - 1], rows = [], n = 0, lo = 0, hi = 0, cur = null, W = 0, H = 0, at = null, geo = null;
    const GUT = 72;                                    /* room on the right for the scale and the end label */
    axis.style.paddingRight = GUT + "px";

    /* the trades in the chosen range, with the running result worked out inside that range */
    function view(){
      const cut = range[1] ? now - range[1] * 864e5 : -Infinity;
      const src = all.filter(t => time(t.closed_at) >= cut);
      const money = book.weighted ? src.reduce((a, t) => a + t.w, 0) : 0;
      let run = 0; lo = 0; hi = 0;
      rows = src.map((t, i) => {
        const v = Object.assign({}, t); v.n = i + 1; v.run = null;
        if (money > 0){ run += t.w * t.r / money; v.run = run; lo = Math.min(lo, run); hi = Math.max(hi, run); }
        return v;
      });
      n = rows.length; at = null;
      const wins = rows.filter(t => t.r > 0.005).length;
      const ret = !range[1] && book.ret !== null ? book.ret : n && rows[n - 1].run !== null ? rows[n - 1].run : null;
      cur = ret;
      val.textContent = n ? pct(ret) : "No trades";
      val.className = "rchart__val " + (n ? tone(ret) : "flat");
      sum.textContent = n ? "Return on money risked, " + range[2] + ". " + plural(n, "closed trade") + ", " + wins + " won." : "Nothing closed in the " + range[2] + ".";
      plot.hidden = axis.hidden = !n; none.hidden = !!n;
      none.textContent = "No trades closed in the " + range[2] + ". Pick a longer range.";
      if (H) none.style.minHeight = H + "px";
      plot.setAttribute("aria-valuemax", String(Math.max(1, n)));
      plot.setAttribute("aria-label", book.name + (opt.sample ? " sample" : "") + " record chart, " + range[2] + ", " + plural(n, "closed trade") + " in order. Use the left and right arrow keys to read each trade" + (opt.onOpen ? ", and Enter to open it in the list." : "."));
      if (n){ axA.textContent = dshort(rows[0].closed_at); axB.textContent = n > 1 ? dshort(rows[n - 1].closed_at) : ""; }
      picks.querySelectorAll(".rng").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.r === range[0])));
    }

    if (canRange) RANGES.forEach(r => {
      const b = el("button", "rng", r[0]); b.type = "button"; b.dataset.r = r[0];
      b.setAttribute("aria-label", r[2].charAt(0).toUpperCase() + r[2].slice(1));
      b.addEventListener("click", () => { range = r; view(); draw(); mark(); });
      picks.appendChild(b);
    });

    function draw(){
      const w = Math.round(plot.clientWidth);
      if (!w || !n) return;
      W = w;
      const big = W >= 480, lined = rows[0].run !== null;
      const HL = lined ? (opt.compact ? 112 : opt.tall ? (big ? 236 : 168) : big ? 176 : 140) : 0;      /* the running result */
      const GAP = lined ? 20 : 0;
      const HB = opt.compact ? 44 : opt.tall ? (big ? 72 : 56) : big ? 60 : 50;                          /* one bar per trade */
      const T = 12;
      H = T + HL + GAP + HB + 2;
      const x0 = 0, x1 = W - GUT, slot = (x1 - x0) / n;
      const bw = Math.max(1, Math.min(opt.tall ? 18 : 14, Math.floor(slot * 0.72)));
      const cx = i => x0 + slot * (i + 0.5);
      svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      plot.style.height = H + "px";
      while (svg.firstChild) svg.removeChild(svg.firstChild);

      const sel = sv("rect", {class:"rchart__sel", y:0, height:H, width:Math.max(3, slot), x:0});
      svg.appendChild(sel);

      let yRun = null;
      if (lined){
        const padv = Math.max((hi - lo) * 0.06, 0.2), a = lo - padv, z = hi + padv;
        yRun = v => T + HL * (1 - (v - a) / (z - a));
        const yEnd = yRun(rows[n - 1].run);
        /* evenly spaced round numbers, never more than five lines */
        const step = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find(v => (hi - lo) / v <= 4.5) || 2000;
        const marks = [];
        for (let v = Math.ceil((lo - 1e-9) / step) * step; v <= hi + 1e-9; v += step){
          const r = Math.round(v / step) * step;
          marks.push([r, r === 0 ? "0%" : sign(r) + fixed(r, step < 1 ? 1 : 0) + "%", r === 0]);
        }
        if (!marks.some(m => m[2])) marks.push([0, "0%", true]);
        marks.forEach(m => {
          const y = Math.round(yRun(m[0])) + 0.5;
          svg.appendChild(sv("line", {class: m[2] ? "rchart__zero" : "rchart__grid", x1:x0, x2:x1, y1:y, y2:y}));
          if (Math.abs(y - yEnd) < 17) return;                                  /* the end label sits here */
          const t = sv("text", {class:"rchart__lab", x:x1 + 8, y:y + 4}); t.textContent = m[1]; svg.appendChild(t);
        });
        let d = "M" + x0 + " " + yRun(0).toFixed(1);
        rows.forEach((t, i) => { d += "H" + cx(i).toFixed(1) + "V" + yRun(t.run).toFixed(1); });
        d += "H" + x1;
        svg.appendChild(sv("path", {class:"rchart__line", d}));
        /* where the range ends, written at the end of the line */
        const txt = pct(cur), pw = Math.round(txt.length * 7.4 + 14);
        svg.appendChild(sv("rect", {class:"rchart__pill", x:x1 + 8, y:(yEnd - 11).toFixed(1), width:pw, height:22, rx:5}));
        const pt = sv("text", {class:"rchart__pilltext", x:x1 + 8 + pw / 2, y:(yEnd + 4.5).toFixed(1), "text-anchor":"middle"}); pt.textContent = txt; svg.appendChild(pt);
        svg.appendChild(sv("circle", {class:"rchart__end", cx:x1, cy:yEnd.toFixed(1), r:5.5}));
      }

      const mid = T + HL + GAP + HB / 2, half = HB / 2 - 3;
      svg.appendChild(sv("line", {class:"rchart__grid", x1:x0, x2:x1, y1:Math.round(mid) + 0.5, y2:Math.round(mid) + 0.5}));
      [["+100%", mid - half + 4], [MINUS + "100%", mid + half + 3]].forEach(l => { const t = sv("text", {class:"rchart__lab", x:x1 + 8, y:l[1]}); t.textContent = l[0]; svg.appendChild(t); });
      rows.forEach((t, i) => {
        const k = tone(t.r), h = k === "flat" ? 1 : Math.max(2, Math.min(100, Math.abs(t.r)) / 100 * half);
        const x = Math.round(cx(i) - bw / 2), y = t.r >= 0 ? mid - h : mid;
        svg.appendChild(sv("rect", {class:"rchart__bar " + k, x, y:y.toFixed(1), width:bw, height:h.toFixed(1)}));
        if (t.r > 100) svg.appendChild(sv("rect", {class:"rchart__cap pos", x, y:(mid - half - 4).toFixed(1), width:bw, height:2}));   /* off the scale: more than +100% */
      });

      /* where the account was linked: trades to the left are history, to the right were made after linking */
      const k = rows.findIndex(t => !t.history);
      if (rows.some(t => t.history) && !opt.sample && book.linked){
        const xi = k < 0 ? x1 : x0 + slot * k, xl = Math.round(xi) + 0.5;
        svg.appendChild(sv("line", {class:"rchart__link", x1:xl, x2:xl, y1:0, y2:H}));
        const lab = sv("text", {class:"rchart__linklab", x: xi > W * 0.6 ? xl - 6 : xl + 6, y:9, "text-anchor": xi > W * 0.6 ? "end" : "start"});
        lab.textContent = "Linked " + dshort(new Date(book.linked).toISOString()); svg.appendChild(lab);
      }
      const dot = sv("circle", {class:"rchart__dot", r:4.5, cx:0, cy:0});
      svg.appendChild(dot);
      geo = {x0, x1, slot, cx, yRun, sel, dot};
    }

    function mark(){
      host.classList.toggle("is-read", at !== null && n > 0);
      read.textContent = "";
      if (!n){ read.appendChild(el("span", "rchart__hint", "Each bar is one closed trade. There are none in this range.")); return; }
      if (!geo) return;
      const lined = rows[0].run !== null;
      if (at === null){
        plot.setAttribute("aria-valuenow", String(n));
        plot.setAttribute("aria-valuetext", plural(n, "closed trade") + "." + (lined ? " Running result " + pct(rows[n - 1].run) + "." : "") + " No trade picked. Press the left arrow for the latest one.");
        read.appendChild(el("span", "rchart__hint", "Each bar is one closed trade, oldest first: up for a gain, down for a loss." + (lined ? " The line is the running result." : "") + " Move across the chart to read a trade."));
        return;
      }
      const t = rows[at];
      geo.sel.setAttribute("x", (geo.x0 + geo.slot * at + Math.min(0, (geo.slot - 3) / 2)).toFixed(1));
      if (geo.yRun){ geo.dot.setAttribute("cx", geo.cx(at).toFixed(1)); geo.dot.setAttribute("cy", geo.yRun(t.run).toFixed(1)); } else geo.dot.setAttribute("r", 0);
      const when = el("span", "rchart__when", "Trade " + t.n + " of " + n + ", closed " + dshort(t.closed_at) + (t.w !== null ? ", " + share(t.w) + " of the money. " : ". "));
      if (opt.onOpen){ const go = el("button", "rchart__open", "Open in the list"); go.type = "button"; go.addEventListener("click", () => opt.onOpen(t)); when.appendChild(go); }
      read.append(el("span", "rchart__what", t.name.title), when);
      const nums = el("span", "rchart__nums");
      nums.appendChild(el("b", tone(t.r), pct(t.r)));
      if (lined) nums.appendChild(el("span", "", "running " + pct(t.run)));
      read.appendChild(nums);
      plot.setAttribute("aria-valuenow", String(t.n));
      plot.setAttribute("aria-valuetext", "Trade " + t.n + " of " + n + ". " + t.name.title + ". Return " + pct(t.r) + "." + (lined ? " Running result " + pct(t.run) + "." : "") + " Closed " + dshort(t.closed_at) + ".");
    }
    const set = i => { at = i === null || !n ? null : Math.max(0, Math.min(n - 1, i)); mark(); };
    const indexAt = clientX => { const r = plot.getBoundingClientRect(); return Math.floor((clientX - r.left - geo.x0) / geo.slot); };

    plot.addEventListener("pointermove", e => { if (geo && (e.pointerType === "mouse" || plot.hasPointerCapture(e.pointerId))) set(indexAt(e.clientX)); });
    let mouse = false;
    plot.addEventListener("pointerdown", e => { if (!geo) return; mouse = e.pointerType === "mouse"; if (!mouse){ try { plot.setPointerCapture(e.pointerId); } catch (_) {} } set(indexAt(e.clientX)); });
    plot.addEventListener("click", e => { if (geo && opt.onOpen && mouse && e.detail && at !== null) opt.onOpen(rows[at]); });   /* a finger picks a trade, the button under the chart opens it */
    plot.addEventListener("keydown", e => {
      const j = at === null ? n : at, big = Math.max(1, Math.round(n / 10));
      const move = {ArrowLeft:-1, ArrowRight:1, PageDown:-big, PageUp:big}[e.key];
      if (move !== undefined){ e.preventDefault(); set(at === null && move > 0 ? 0 : j + move); }
      else if (e.key === "Home"){ e.preventDefault(); set(0); }
      else if (e.key === "End"){ e.preventDefault(); set(n - 1); }
      else if ((e.key === "Enter" || e.key === " ") && at !== null && opt.onOpen){ e.preventDefault(); opt.onOpen(rows[at]); }
      else if (e.key === "Escape" && at !== null){ e.preventDefault(); e.stopPropagation(); set(null); }
    });

    view(); draw(); mark();
    if (window.ResizeObserver) new ResizeObserver(() => { if (n && Math.round(plot.clientWidth) !== W){ draw(); mark(); } }).observe(plot);
    return {select(t){ const i = rows.findIndex(r => r.id === t.id); set(i < 0 ? null : i); }};
  }

  /* ---------- the six facts under a chart, and the notes about what was left out ---------- */
  function facts(b){
    const dl = el("dl", "facts2");
    const fact = (k, v, cls, sub) => { const d = el("div"), dd = el("dd", cls || "", v); if (sub) dd.append(" ", el("small", "", sub)); d.append(el("dt", "", k), dd); dl.appendChild(d); };
    fact("Best trade", pct(b.best), tone(b.best));
    fact("Worst trade", pct(b.worst), tone(b.worst));
    fact("Typical hold", b.hold === null ? "n/a" : held(b.hold));
    fact("Biggest trade", b.biggest === null ? "n/a" : share(b.biggest), "", b.biggest === null ? "" : "of the money");
    fact("Three biggest", b.top3 === null ? "n/a" : share(b.top3), "", b.top3 === null ? "" : "of the money");
    fact("Open now", String(b.open), "", b.open === 1 ? "position" : "positions");
    return dl;
  }
  function notes(b){
    const out = [];
    if (b.skipped) out.push(b.venue === "kalshi" ? plural(b.skipped, "fill") + " could not be read and " + (b.skipped === 1 ? "is" : "are") + " left out." : plural(b.skipped, "symbol") + " left out, because the history did not add up to what the account holds.");
    if (!b.complete) out.push("Only the latest " + b.rows.length + " of " + b.total + " trades are listed, so the running result is not drawn.");
    return out.join(" ");
  }

  /* ---------- one panel per linked source: the chart and the facts ---------- */
  function panels(host, books, opt){
    opt = opt || {};
    host.textContent = "";
    host.classList.add("books");
    host.classList.toggle("books--pair", books.length === 2 && !opt.stack);
    const charts = [];
    books.forEach(b => {
      const a = el("article", "book");
      const head = el("header", "book__head"), ht = el("div");
      ht.append(el("h3", "h", b.name), el("p", "fine", "Linked " + (b.linked ? dshort(new Date(b.linked).toISOString()) : "n/a") + ". Last read " + (b.read ? dfull(new Date(b.read).toISOString()) : "n/a") + "."));
      head.append(ht, el("span", "tag tag--ok", "Verified"));
      const ch = el("div");
      a.append(head, ch, facts(b));
      const n = notes(b);
      if (n) a.appendChild(el("p", "fine", n));
      host.appendChild(a);
      charts.push(chart(ch, b, {onOpen: opt.onOpen, tall: books.length !== 2 || !!opt.stack}));
    });
    return charts;
  }

  /* ---------- trade ledger ---------- */
  function ledger(host, books, opt){
    opt = opt || {};
    const all = [];
    books.forEach(b => b.rows.forEach(t => all.push(t)));
    const bookOf = {}; books.forEach(b => { bookOf[b.venue] = b; });
    host.textContent = "";
    host.classList.add("lg");
    if (!all.length){ host.appendChild(el("p", "lg__none", opt.empty || "No closed trades yet. A trade shows here once it is closed.")); return {open(){}}; }

    const STEP = opt.step || 25;
    const state = {kind:"all", result:"any", sort:"new", limit:STEP, open:new Set()};
    const uid = "lg" + Math.random().toString(36).slice(2, 7);
    const kinds = ORDER.filter(k => all.some(t => t.asset === k));
    const won = all.filter(t => t.r > 0.005).length;

    const bar = el("div", "lg__bar");
    const group = (label, items, key) => {
      const g = el("div", "picks"); g.setAttribute("role", "group"); g.setAttribute("aria-label", label);
      items.forEach(it => {
        const b = el("button", "pick", it[1]); b.type = "button"; b.setAttribute("aria-pressed", String(state[key] === it[0]));
        if (it[2] !== undefined) b.appendChild(el("span", "", String(it[2])));
        b.addEventListener("click", () => { state[key] = it[0]; state.limit = STEP; g.querySelectorAll(".pick").forEach(x => x.setAttribute("aria-pressed", String(x === b))); render(); });
        b.dataset.v = it[0];
        g.appendChild(b);
      });
      return g;
    };
    const gKind = kinds.length > 1 ? group("Show which market", [["all", "All", all.length]].concat(kinds.map(k => [k, KINDS[k], all.filter(t => t.asset === k).length])), "kind") : null;
    const gRes = group("Show which results", [["any", "Any result"], ["won", "Won", won], ["lost", "Lost", all.length - won]], "result");
    const sortWrap = el("label", "lg__sort", "Sort");
    const sort = el("select");
    [["new", "Newest first"], ["old", "Oldest first"], ["best", "Best return"], ["worst", "Worst return"]].concat(all.some(t => t.w !== null) ? [["big", "Biggest share of money"]] : []).forEach(o => { const op = el("option", "", o[1]); op.value = o[0]; sort.appendChild(op); });
    sort.addEventListener("change", () => { state.sort = sort.value; state.limit = STEP; render(); });
    sortWrap.appendChild(sort);
    if (gKind) bar.appendChild(gKind);
    bar.append(gRes, sortWrap);
    host.appendChild(bar);

    /* History: trades opened before the account was linked. Said once, not on every row. */
    const hist = all.filter(t => t.history).length;
    if (hist && !opt.sample){
      const days = Array.from(new Set(books.filter(b => b.history && b.linked).map(b => dshort(new Date(b.linked).toISOString()))));
      const note = el("p", "lg__note", hist === all.length
        ? "Every trade here was opened before the account was linked on " + list(days) + ". Exile read them from the account's history. The trader chose to link knowing these results."
        : plural(hist, "trade") + " here " + (hist === 1 ? "was" : "were") + " opened before the account was linked on " + list(days) + " and came from the account's history. Open a trade to see which.");
      host.appendChild(note);
    }

    const wrap = el("div", "lg__wrap");
    const table = el("table", "lg__table");
    table.appendChild(el("caption", "sr", (opt.sample ? "Sample closed trades" : "Closed trades") + ". Each row has a button that opens the full trade."));
    const cg = el("colgroup");
    [["", ""], ["c-when", "hide-s"], ["c-num", "hide-s"], ["c-num", "hide-s"], ["c-ret", ""], ["c-share", "hide-s"]].forEach(c => cg.appendChild(el("col", (c[0] + " " + c[1]).trim())));
    table.appendChild(cg);
    const hr = el("tr");
    [["Trade", ""], ["Closed", "hide-s"], ["In", "hide-s"], ["Out", "hide-s"], ["Return", ""], ["Share of money", "hide-s"]].forEach(h => { const th = el("th", h[1], h[0]); th.scope = "col"; hr.appendChild(th); });
    const thead = el("thead"); thead.appendChild(hr); table.appendChild(thead);
    const body = el("tbody"); table.appendChild(body);
    wrap.appendChild(table);
    const none = el("p", "lg__none", "No trades match these filters. Choose All and Any result to see every trade."); none.hidden = true;
    const foot = el("div", "lg__foot");
    const count = el("span"); count.setAttribute("role", "status");
    const more = el("button", "btn btn--ghost btn--small"); more.type = "button";
    more.addEventListener("click", () => { const from = state.limit; state.limit += STEP; render(); const b = body.querySelectorAll(".lg__tog")[from]; if (b) b.focus(); });
    foot.append(count, more);
    host.append(wrap, none, foot);

    const sorters = {
      new: (a, b) => time(b.closed_at) - time(a.closed_at), old: (a, b) => time(a.closed_at) - time(b.closed_at),
      best: (a, b) => b.r - a.r, worst: (a, b) => a.r - b.r, big: (a, b) => (b.w || 0) - (a.w || 0)
    };
    const key = t => t.book + ":" + t.id;

    function detail(t){
      const b = bookOf[t.book], box = el("div"), dl = el("dl", "lg__dl");
      const item = (k, v, cls, wide) => { const d = el("div", wide ? "wide" : ""); d.append(el("dt", "", k), el("dd", cls || "", v)); dl.appendChild(d); };
      item("Opened", dfull(t.opened_at));
      item("Closed", dfull(t.closed_at));
      item("Held for", held(t.heldMs));
      item("How it closed", OUT[t.outcome] || "Closed");
      item("Side", SIDE[t.side] || "");
      item("Price in", price(t, t.entry_price));
      item("Price out", price(t, t.exit_price));
      item("Return", pct(t.r), tone(t.r));
      if (t.w !== null){
        item("Share of the money risked", share(t.w));
        item("Moved the running result", pts(t.move), tone(t.move));
      }
      item("Market", KIND[t.asset] || "Other");
      if (!opt.sample) item("Read from", t.history ? "Account history, before linking" : "The linked account, after linking");
      const ref = t.asset === "option" && t.ref ? String(t.ref).replace(/\s+/g, " ") : "";
      if (t.name.raw !== t.name.title || t.name.raw.length > 60 || ref) item("Full name", t.name.raw + (ref && ref !== t.name.raw ? " (" + ref + ")" : ""), "", true);
      box.appendChild(dl);
      if (t.w !== null && b) box.appendChild(el("p", "fine lg__fine", "Share and running result are measured inside " + b.name.toLowerCase() + ", against all the money put into its " + plural(b.total, "closed trade") + "."));
      return box;
    }

    function render(){
      const rows = all.filter(t => (state.kind === "all" || t.asset === state.kind) && (state.result === "any" || (state.result === "won") === (t.r > 0.005))).sort(sorters[state.sort]);
      const shown = rows.slice(0, state.limit);
      body.textContent = "";
      let split = false;
      shown.forEach((t, i) => {
        /* in date order, draw one line where history begins */
        if (!opt.sample && (state.sort === "new") && !split && t.history && i > 0 && !shown[i - 1].history){
          split = true;
          const sr = el("tr", "lg__split"), sd = el("td", "", "Before linking. The trades below were read from the account's history."); sd.colSpan = 6; sr.appendChild(sd); body.appendChild(sr);
        }
        const id = uid + "-" + t.book + "-" + t.id, isOpen = state.open.has(key(t));
        const tr = el("tr", "lg__row" + (isOpen ? " is-open" : ""));
        const th = el("th"); th.scope = "row";
        const btn = el("button", "lg__tog"); btn.type = "button"; btn.setAttribute("aria-expanded", String(isOpen)); btn.setAttribute("aria-controls", id); btn.dataset.key = key(t);
        const sub = el("span", "lg__sub", [KIND[t.asset] || "Other", sideWord(t), t.name.extra].filter(Boolean).join(", "));
        sub.appendChild(el("span", "lg__date", ", closed " + dshort(t.closed_at)));          /* on a phone the date column is folded into this line */
        btn.append(el("span", "lg__title", t.name.title), sub);
        th.appendChild(btn); tr.appendChild(th);
        tr.appendChild(el("td", "hide-s", dshort(t.closed_at)));
        tr.appendChild(el("td", "hide-s", price(t, t.entry_price)));
        tr.appendChild(el("td", "hide-s", price(t, t.exit_price)));
        tr.appendChild(el("td", "lg__ret " + tone(t.r), pct(t.r)));
        tr.appendChild(el("td", "hide-s", t.w === null ? "" : share(t.w)));
        const mr = el("tr", "lg__more"); mr.id = id; mr.hidden = !isOpen;
        const md = el("td"); md.colSpan = 6; if (isOpen) md.appendChild(detail(t)); mr.appendChild(md);
        const toggle = () => {
          const on = btn.getAttribute("aria-expanded") !== "true";
          btn.setAttribute("aria-expanded", String(on)); tr.classList.toggle("is-open", on); mr.hidden = !on;
          if (on){ state.open.add(key(t)); if (!md.firstChild) md.appendChild(detail(t)); if (opt.onPick) opt.onPick(t); } else state.open.delete(key(t));
        };
        btn.addEventListener("click", e => { e.stopPropagation(); toggle(); });
        tr.addEventListener("click", e => { if (!window.getSelection || !String(window.getSelection())) toggle(); });
        body.append(tr, mr);
      });
      wrap.hidden = !rows.length; none.hidden = !!rows.length;
      count.textContent = rows.length ? "Showing " + shown.length + " of " + plural(rows.length, "trade") + "." + (rows.length < all.length ? " " + all.length + " in the full record." : "") : "";
      more.hidden = shown.length >= rows.length;
      more.textContent = "Show " + Math.min(STEP, rows.length - shown.length) + " more";
    }
    render();

    return {
      /* Open one trade, wherever it is: clear the filters, make sure it is on screen, then move focus to it. */
      open(t){
        state.kind = "all"; state.result = "any";
        host.querySelectorAll(".picks").forEach(g => g.querySelectorAll(".pick").forEach((b, i) => b.setAttribute("aria-pressed", String(i === 0))));
        const rows = all.slice().sort(sorters[state.sort]), at = rows.findIndex(r => key(r) === key(t));
        if (at < 0) return;
        state.limit = Math.max(state.limit, Math.ceil((at + 1) / STEP) * STEP);
        state.open.add(key(t));
        render();
        const btn = Array.prototype.find.call(body.querySelectorAll(".lg__tog"), b => b.dataset.key === key(t));
        if (!btn) return;
        btn.closest("tr").scrollIntoView({block:"center", behavior: still ? "auto" : "smooth"});
        btn.focus({preventScroll:true});
      }
    };
  }

  window.ExileRecord = {load, build, score, chart, facts, notes, panels, ledger, fmt:{pct, share, pts, tone, dshort, dmonth, dfull, span, held, plural, list, price}, KIND, KINDS};
})();
