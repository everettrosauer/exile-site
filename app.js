/* Shared by the app pages (matchup, lineup, league, manager, join): talking to the server, and the small
   helpers every page needs. Nothing here decides a score. The server does that. */
(function(){
  "use strict";
  const cfg = window.EXILE && window.EXILE.supabase;
  const EX = window.EX = {cfg};
  EX.sb = window.supabase && cfg ? window.supabase.createClient(cfg.url, cfg.key) : null;
  EX.$ = id => document.getElementById(id);
  EX.q = new URLSearchParams(location.search);
  EX.el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; return n; };
  EX.token = async () => { if (!EX.sb) return null; const s = await EX.sb.auth.getSession(); return (s && s.data && s.data.session && s.data.session.access_token) || null; };
  EX.me = async () => { if (!EX.sb) return null; const s = await EX.sb.auth.getSession(); return (s && s.data && s.data.session && s.data.session.user) || null; };

  /* One call to an Exile function. `open` lets it go without a login (an invite link, for one). */
  EX.call = async (fn, body, open) => {
    if (!cfg) throw new Error("A file this page needs did not load. Reload the page.");
    const token = await EX.token();
    if (!token && !open){ const e = new Error("Log in first."); e.status = 401; throw e; }
    const headers = {"Content-Type":"application/json", "apikey":cfg.key};
    if (token) headers.Authorization = "Bearer " + token;
    let res;
    try { res = await fetch(cfg.url + "/functions/v1/" + fn, {method:"POST", headers, body: JSON.stringify(body)}); }
    catch (_) { throw new Error("Could not reach the server. Check your connection and try again."); }
    let out = null;
    try { out = await res.json(); } catch (_) {}
    if (!res.ok){ const e = new Error((out && out.error) || "That did not work. Try again."); e.status = res.status; throw e; }
    return out || {};
  };

  /* words and numbers */
  const NY = "America/New_York";
  const dNY = new Intl.DateTimeFormat("en-US", {timeZone:NY, weekday:"short", month:"short", day:"numeric"});
  const tNY = new Intl.DateTimeFormat("en-US", {timeZone:NY, hour:"numeric", minute:"2-digit"});
  EX.dayNY = iso => dNY.format(new Date(iso));
  EX.whenNY = iso => { const d = new Date(iso); return dNY.format(d) + ", " + tNY.format(d).toLowerCase() + " ET"; };
  EX.weekName = id => new Date(id + "T12:00:00Z").toLocaleDateString("en-US", {timeZone:"UTC", month:"short", day:"numeric"});
  EX.pts = n => (n > 0 ? "+" : n < 0 ? "−" : "") + (Math.round(Math.abs(n) * 10) / 10).toFixed(1);
  /* A week starts at 100, and picks add to it or take from it. Stored points stay as they are. */
  EX.BASE = 100;
  EX.week = n => EX.score(EX.BASE + (Number(n) || 0));
  EX.season = (pf, played) => EX.score(EX.BASE * (Number(played) || 0) + (Number(pf) || 0));
  EX.score = n => (n < 0 ? "−" : "") + (Math.round(Math.abs(n) * 10) / 10).toFixed(1);
  EX.pct = p => (Math.round(p * 1000) / 10).toFixed(1).replace(/\.0$/, "") + "%";
  EX.move = v => { const n = Number(v); return (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(1).replace(/\.0$/, "") + "%"; };
  /* a game clock in words: "8:23 - 1st" reads "8:23 left in the 1st". The short form for small tiles is "8:23 1st". */
  EX.clock = c => { const m = /^(\d+(?::\d+)?(?:\.\d+)?)\s+-\s+(.+)$/.exec(String(c || "")); return m ? m[1] + (/OT$/.test(m[2]) ? " left in " : " left in the ") + m[2] : String(c || ""); };
  EX.clockShort = c => String(c || "").replace(/\s+-\s+/, " ");
  EX.an = s => (/^(8|11[.%]|18[.%])/.test(String(s)) ? "an " : "a ") + s;
  EX.rec = r => r ? r.w + "–" + r.l + (r.t ? "–" + r.t : "") : "0–0";
  EX.ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
  EX.KIND = {stock:"Stock", etf:"Fund", crypto:"Crypto", bet:"Bet", parlay:"Parlay", contract:"Contract", option:"Option"};
  EX.STAT = {touchdowns:"touchdowns", passing_yards:"passing yards", passing_tds:"touchdown passes", completions:"completions", pass_attempts:"pass attempts", interceptions:"interceptions",
    rushing_yards:"rushing yards", rush_attempts:"rush attempts", receiving_yards:"receiving yards", receptions:"catches", rush_rec_yards:"rush and catch yards", pass_rush_yards:"pass and rush yards",
    kicking_points:"kicking points", field_goals:"field goals", tackles:"tackles", sacks:"sacks", points:"points", rebounds:"rebounds", assists:"assists", threes:"threes", steals:"steals",
    blocks:"blocks", turnovers:"turnovers", pts_reb_ast:"points, rebounds and assists", pts_reb:"points and rebounds", pts_ast:"points and assists", reb_ast:"rebounds and assists",
    stl_blk:"steals and blocks", goals:"goals", shots_on_goal:"shots on goal", saves:"saves"};
  EX.PERIOD = {first_half:"first half", second_half:"second half", q1:"1st quarter", q2:"2nd quarter", q3:"3rd quarter", q4:"4th quarter", p1:"1st period", p2:"2nd period", p3:"3rd period"};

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
    try { await navigator.clipboard.writeText([data.text, data.url].filter(Boolean).join("\n")); EX.toast("Copied."); return "copied"; }
    catch (_) { EX.toast("Could not copy. Select the text and copy it by hand.", true); return "no"; }
  };
  /* Weekly honors, worked out from finished weeks. Status only: no points move.
     Crown: the week's top score. On the Block: the week's lowest score. Escaped: on the Block, then won the next week.
     A week counts once every game in it is final. It needs 3 players who scored that week (an empty lineup is exactly 0 and sits out).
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
  EX.login = () => { location.href = "/account?in=1&next=" + encodeURIComponent(location.pathname + location.search); };
  EX.show = (views, id) => views.forEach(v => { const n = EX.$(v); if (n) n.hidden = v !== id; });
})();
