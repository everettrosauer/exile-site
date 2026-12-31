/* The matchup: you against one league mate for the week. One dark scoreboard (the score, the win chance, what could
   swing it), a thin line with the league's other matchups, then both lineups as ticket stubs behind two tabs, and each
   pick opened up as a ticket. Three equal picks a side, and up to two more when the league runs a special event.
   Every pick scores 0 to 100: the server works all of the numbers out. This page shows them, and checks again while games are on. */
(function(){
  "use strict";
  const {$, el, call, whenNY, dayNY, rec, ord, avatar, KIND, clock, clockShort} = EX;
  /* Points as printed: one decimal, and a whole number stays whole. A pick is 0 to 100 and a week is the sum, so there is never a plus sign. */
  const P = v => { const n = Math.round((Number(v) || 0) * 10) / 10; return (n < 0 ? "\u2212" : "") + Math.abs(n).toFixed(1).replace(/\.0$/, ""); };
  const VIEWS = ["m-wait", "m-oops", "m-out", "m-none", "m-in"], show = id => EX.show(VIEWS, id);
  const demo = EX.q.get("demo") === "1";
  let M = null, timer = null, last = null, openPick = null, lastWin = null;
  const sigs = new Map();                /* what each pick looked like on the last paint, so a pick that just changed can pulse once */
  let talk = null, talkKey = "", headsT = null;             /* the private chat with this week's opponent, and the unread count for the league chat */
  let V = null, viewFor = null;          /* the league view, for the win streaks. It loads after the first paint and may never arrive. */

  const WORD = {won:"Hit", lost:"Miss", push:"Push", void:"Void", final:"Final"};
  const sideOf = k => (k === "a" ? M.a : M.b);
  /* A lineup the viewer may not see yet: the server sends the name, the record and a count of picks, and nothing else. */
  const veiled = s => !!(s && s.hidden);
  const ranked = r => !!(r && r.rank && (Number(r.w) || 0) + (Number(r.l) || 0) + (Number(r.t) || 0) > 0);      /* no place in the standings before anyone has finished a week */
  const open2 = k => { const s = sideOf(k); return s && !veiled(s) ? s : null; };          /* a lineup that is there and can be read */
  const num = v => (v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v));
  /* Par: in a week where the server says so (M.par), a slot a player skips scores the same as the average pick once their
     lineup locks, as long as they have a pick in. The server marks each such slot with `par`. No M.par: nothing here changes. */
  const parOn = () => !!M && typeof M.par === "number";
  const SKIP_SAYS = "Scores the same as the average pick";
  const hiddenLine = () => (M.week && M.week.deadline ? "Hidden until you lock in, or " + EX.deadline(M.week.deadline) : "Hidden until you lock in, or the lineup deadline");
  /* Sentences the server wrote are already in page points. A gap too small to print is level. */
  const look = t => (num(M.gap) !== null && Math.abs(M.gap) < 0.05 ? String(t || "").replace(/^(?:Ahead|Behind) by 0\.0\.(?: Nothing locked in can close it\.)?/, "Level.") : String(t || ""));
  /* You are always on the left. Watching someone else's matchup, the first player is. */
  const L = () => (M.me === "b" ? "b" : "a"), R = () => (M.me === "b" ? "a" : "b");
  const who = k => (M.me === k ? "You" : sideOf(k) ? sideOf(k).user.name.split(" ")[0] : "");

  /* ---------- one pick, in words ---------- */
  /* One leg's state, in one word. `key` is the mark it gets on a tile: hit, miss, live or wait. */
  function legState(l, p){
    if (l.out) return {word: WORD[l.out], cls: l.out === "won" ? "is-won" : l.out === "lost" ? "is-lost" : "is-flat", key: l.out === "won" ? "hit" : l.out === "lost" ? "miss" : "wait"};
    if (p && p.status !== "locked") return {word:"Not needed", cls:"is-wait", key:"wait"};
    const v = l.live;
    if (v && v.state !== "pre"){
      if (v.sure && v.now === "won") return {word:"Hit", cls:"is-won", key:"hit"};
      if (v.sure && v.now === "lost") return {word:"Miss", cls:"is-lost", key:"miss"};
      return {word:"Live", cls:"is-live", key:"live"};
    }
    if (p && p.special) return {word: M.special && M.special.locked ? "Waiting on the house" : "Not started", cls:"is-wait", key:"wait"};
    if (!l.auto) return {word:"Needs the slip", cls:"is-wait", key:"wait"};
    return {word: l.wait ? "Waiting" : "Not started", cls:"is-wait", key:"wait"};
  }
  const n1 = v => String(Math.round(Number(v) * 10) / 10);
  /* A team pick, when the server says which score is the picked team's: its own score, the other one, and the lead. */
  const teamNums = l => {
    const v = l.live; if (!v || v.state === "pre" || (l.on !== "home" && l.on !== "away") || num(v.hs) === null || num(v.as) === null) return null;
    const own = l.on === "home" ? Number(v.hs) : Number(v.as), opp = l.on === "home" ? Number(v.as) : Number(v.hs);
    return {own, opp, lead: own - opp, need: num(l.need)};
  };
  const signed = v => (v > 0 ? "+" : v < 0 ? "−" : "") + n1(Math.abs(v));
  /* One leg as a link in the chain: a node for its state, its name, a state line, a bar, and one big number with what it needs.
     A team pick shows its own score against the other. `withGame` is false when every leg is on the same game and the game is
     named once above. `next` is the state of the leg below it: the line between two nodes takes the colour of where it leads. */
  function legRow(l, p, withGame, next){
    const st = legState(l, p), skip = st.word === "Not needed", v = l.live && l.live.state !== "pre" ? l.live : null;
    const li = el("li", "lg " + (skip ? "is-skip" : st.cls) + (next && next.key !== "wait" ? " to-" + next.key : ""));
    const node = el("span", "nd"), body = el("div", "lg__b"), line = el("p", "lg__st"), q = el("div", "lg__q"); node.setAttribute("aria-hidden", "true");
    line.append(el("em", "lg__state", st.word));
    body.append(el("b", "lg__name", EX.legText(l)), line);
    const nums = p && p.special ? null : EX.legNums(l), idle = st.word === "Not started" || st.word === "Waiting", live = st.cls === "is-live", team = teamNums(l);
    const more = t => { if (t) line.append(el("span", "lg__more", ", " + t)); };
    const bar = (fill, label, under) => { const b = el("span", "lg__bar" + (under ? " is-under" : "")), f = el("i"); f.style.width = fill + "%"; b.setAttribute("role", "img"); b.setAttribute("aria-label", label); b.append(f); body.append(b); };
    if (team){                                           /* the picked team's score, big, against the other one */
      q.append(el("b", "lg__now d", n1(team.own)), el("span", "lg__need", "to " + n1(team.opp)));
      if (live) more((team.lead > 0 ? "leading by " + n1(team.lead) : team.lead < 0 ? "trailing by " + n1(-team.lead) : "tied")
        + (team.need === null || team.need === 1 ? "" : team.need > 1 ? ", needs to win by " + n1(team.need) : team.need < 0 ? ", can lose by " + n1(-team.need) : ", a tie is enough"));
      bar(team.own + team.opp > 0 ? Math.max(4, team.own / (team.own + team.opp) * 100) : 50, n1(team.own) + " to " + n1(team.opp));
    } else if (nums && /lead$/.test(nums.unit) && nums.now !== null){      /* a team pick with no scores sent: the lead it has */
      q.append(el("b", "lg__now d", signed(nums.now)), el("span", "lg__need", nums.need === 1 ? nums.unit : "needs " + signed(nums.need)));
    } else if (nums && !/lead$/.test(nums.unit) && (nums.now !== null || idle)){
      const now = nums.now === null ? 0 : nums.now, under = nums.dir === "under", gap = Math.round((nums.need - now) * 10) / 10;
      q.append(el("b", "lg__now d", n1(now)), el("span", "lg__need", (under ? "under " : "needs ") + n1(nums.need)));
      if (live && nums.now !== null) more(under ? (gap >= 0 ? n1(gap) + " to spare" : "over the line") : gap > 0 ? "needs " + n1(gap) + " more" : "");
      bar(nums.now === null ? 0 : Math.max(nums.now > 0 ? 4 : 0, nums.fill), n1(now) + " of " + (under ? "under " : "") + n1(nums.need) + " " + nums.unit, under);
    }
    const sub = [];
    if (withGame){                                       /* legs on different games: each says its own game, score and clock */
      if (EX.legGame(l)) sub.push(EX.legGame(l));
      if (v && v.text) sub.push(String(v.text).replace(/^.* in that part\. /, ""));
      if (v && v.clock) sub.push(clock(v.clock));
      else if (!l.out && l.starts && !(p && p.status !== "locked")) sub.push((Date.parse(l.starts) <= nowMs() ? "Started " : "Starts ") + shortNY(l.starts));
    }
    if (l.wait && !l.out) sub.push(l.wait);
    if (sub.length){ const sm = el("small", "lg__sub"); sub.forEach(t => sm.append(el("span", null, t))); body.append(sm); }
    li.append(node, body, q);
    return li;
  }
  /* The server's sentences carry stored labels. A parlay's long label becomes its short name, and a leg's label its own words. */
  function short(t){
    let out = String(t || ""); const pairs = [];
    ["a", "b"].forEach(k => { const sd = open2(k); if (sd) sd.slots.forEach(x => { if (x.empty) return;
      const nm = EX.playName(x); if (x.label && nm !== x.label) pairs.push([x.label, nm]);
      (x.legs || []).forEach(l => { const lt = EX.legText(l); if (l.label && lt && lt !== l.label) pairs.push([l.label, lt]); }); }); });
    pairs.sort((x, y) => y[0].length - x[0].length).forEach(([from, to]) => { out = out.split(from).join(to); });
    return out;
  }
  /* A parlay with a missed leg is not final yet: its other legs still count toward its score. */
  const dead = p => !!p && !p.empty && p.status === "locked" && (p.legs || []).some(l => l.out === "lost" || (l.live && l.live.sure && l.live.now === "lost"));
  /* How a graded pick reads: a hit is green, a miss that still scored 40 or more is a close one, the rest is a miss. */
  const toneOf = p => (p.status === "won" ? "pos" : p.status === "lost" || dead(p) ? (Number(p.points) >= 40 ? "mid" : "neg") : "");
  function chip(p){
    if (p.status !== "locked") return {word: WORD[p.status] || "Final", cls: p.status === "won" ? "pill--pos" : p.status === "lost" ? "pill--neg" : ""};
    if (dead(p)) return {word:"Missed, legs still on", cls:"pill--neg"};
    if (needsSlip(p)) return {word:"Needs the slip", cls:""};
    if (p.special) return {word: M.special && M.special.locked ? "Waiting on the house" : "Can change", cls:""};
    if (p.state === "live") return {word:"Live", cls:"is-livepill"};
    if (p.state === "open") return {word:"Can change", cls:""};
    return {word:"Set", cls:""};
  }
  /* every pick still undecided is one Exile cannot grade itself, and its game has started */
  const needsSlip = p => { const left = (p.legs || []).filter(l => !l.out); return !p.special && p.status === "locked" && p.state === "live" && left.every(l => !l.auto) && (left.length > 0 || !(p.legs || []).length); };
  /* ---------- why a pick scored what it did, in one line ---------- */
  const legsIn = p => { const k = (p.legs || []).filter(l => l.out === "won" || l.out === "lost"); return {won: k.filter(l => l.out === "won").length, of: k.length}; };
  /* How far one straight pick landed from its line, when the page has the numbers. null when it cannot tell. */
  function missBy(l){
    if (!l || (l.period && l.period !== "game")) return null;
    const v = l.live || {}, hs = num(v.hs), as = num(v.as), line = num(l.line);
    if (l.market === "player_prop"){ const now = num(l.now) !== null ? num(l.now) : num(v.v); return now === null || line === null ? null : {d: Math.abs(now - line), unit: (EX.legNums(l) || {}).unit || ""}; }
    if (hs === null || as === null) return null;
    if (l.market === "total") return line === null ? null : {d: Math.abs(hs + as - line), unit: ""};
    if (l.on !== "home" && l.on !== "away") return null;
    const lead = l.on === "home" ? hs - as : as - hs;
    if (l.market === "spread") return line === null ? null : {d: Math.abs(lead + line), unit: ""};
    if (l.market === "moneyline") return {d: Math.abs(lead), unit: "", ml: true};
    return null;
  }
  function why(p){
    if (!p || p.empty || p.points === null || p.points === undefined) return "";
    const pt = P(p.points), ch = num(p.chance_lock) !== null ? num(p.chance_lock) : num(p.chance), n = (p.legs || []).length;
    if (p.status === "won"){
      if (ch === null) return "Hit: " + pt + ".";
      const at = " at " + EX.pct0(ch);
      return (n > 1 ? n + " leg parlay" : ch < 0.2 ? "Long shot" : ch < 0.42 ? "Underdog" : ch < 0.58 ? "Coin flip" : ch < 0.75 ? "Favorite" : "Heavy favorite") + at + ": " + pt + ".";
    }
    if (p.status === "lost" || dead(p)){
      const li = legsIn(p), still = dead(p);
      if (n > 1 && still) return li.won + " of " + n + " legs in, " + (n - li.of) + " still on: " + pt + " so far.";
      if (n > 1 && li.of >= 2) return li.won + " of " + li.of + " legs hit: " + pt + ".";
      if (n > 1) return "A leg missed. " + (still ? "At least " + pt + ". Every other leg that hits adds more." : "Partial credit: " + pt + ".");
      const m = n === 1 ? missBy(p.legs[0]) : null, top = ch === null ? null : 100 * (1 - ch);
      const word = top !== null && p.points >= top * 0.8 ? "Close call" : p.points >= 1 ? "Partial credit" : "No credit";
      if (m && m.d > 0) return (m.ml ? "Lost by " : "Missed by ") + n1(m.d) + (m.unit ? " " + m.unit : "") + ". " + word + ": " + pt + ".";
      return "Missed. " + word + ": " + pt + ".";
    }
    if (p.status === "push") return "Push: " + pt + ". The average, nothing won and nothing lost.";
    if (p.status === "void") return "Void: " + pt + "." + (Number(p.points) > 0 ? " The average, nothing won and nothing lost." : "");
    return "";
  }
  const other = k => (k === "a" ? "b" : "a");
  const first = k => (sideOf(k) ? sideOf(k).user.name.split(" ")[0] : "");
  const specialUrl = () => "/special?league=" + encodeURIComponent(M.league.id) + (M.special && M.special.week ? "&week=" + encodeURIComponent(M.special.week) : "");
  /* A link to this matchup that still works after a late join rebuilds the schedule: the id, and the league and week to fall back on. */
  const muUrl = () => location.origin + (demo ? "/matchup?demo=1" : "/matchup?id=" + M.id + "&league=" + encodeURIComponent(M.league.id) + "&week=" + encodeURIComponent(M.week.id));
  const outOf = () => ((M.lineup || []).length || 3) * 100;
  const nowMs = () => Date.parse((M && M.now) || new Date().toISOString());
  const dayT = new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", weekday:"short"}), hourT = new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", hour:"numeric", minute:"2-digit"});
  const shortNY = iso => { const d = new Date(iso); return dayT.format(d) + " " + hourT.format(d).toLowerCase() + " ET"; };
  const ago = iso => { const m = Math.round((nowMs() - Date.parse(iso)) / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " hr ago" : dayNY(iso); };
  const tidy = t => String(t || "").replace(/\s?\d+ open slots? left\./, "").trim();      /* the open slot count already sits under each name */
  const markWords = p => { const c = {hit:0, live:0, miss:0, wait:0}; p.legs.forEach(l => c[legState(l, p).key]++); return [[c.hit, "hit"], [c.live, "live"], [c.miss, "missed"], [c.wait, "waiting"]].filter(x => x[0]).map(x => x[0] + " " + x[1]).join(", "); };

  /* ---------- the scoreboard ---------- */
  const NS = "http://www.w3.org/2000/svg";
  const icon = (d, box) => { const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("viewBox", box || "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); p.setAttribute("d", d); s.append(p); return s; };
  const CUP = "M7 4h10v5a5 5 0 0 1-10 0zM12 14v4M8 20h8M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3", CHECK = "M3.2 8.4l3 3 6.6-7", LOCK = "M4.5 7.5h7a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zM5.6 7.5V5.4a2.4 2.4 0 0 1 4.8 0v2.1";
  /* a percent in the tall face: the digits big, the sign and any word small */
  const big = (node, word) => { node.replaceChildren(); const m = /^(under |over )?(\d+)(%\+?)$/.exec(word); if (!m){ node.textContent = word; return; } if (m[1]) node.append(el("small", null, m[1])); node.append(m[2], el("small", null, m[3])); };
  /* Is the week decided, and for whom? `key` is "a", "b" or null for a tie. */
  function result(){
    const w = M.win && M.win.show ? M.win : null, r = sideOf("b");
    const done = !!r && !M.hidden && (M.status === "final" || !!(w && w.final));
    if (!done) return {done: false, key: null, line: ""};
    let key = null;
    if (M.winner) key = M.winner === M.a.user.id ? "a" : "b";
    else if (M.status !== "final" && w && w.a && w.b){ const ac = num(w.a.chance) || 0, bc = num(w.b.chance) || 0; key = ac > bc ? "a" : bc > ac ? "b" : null; }
    const said = w && w.final && w.lines && w.lines.win;      /* the server's own sentence when it sends one */
    return {done: true, key, line: said || (!key ? "A tie. Nobody takes the week" : (M.me === key ? "You" : first(key)) + " won the week")};
  }
  function paintScore(){
    const l = sideOf(L()), r = sideOf(R()), wk = M.week || {}, res = result();
    const whoBox = (node, s, k) => {
      node.replaceChildren();
      if (!s){ node.className = "sb__who--off"; node.removeAttribute("href"); node.removeAttribute("title"); node.textContent = "Week off"; return; }
      node.className = "sb__who" + (k === R() ? " sb__who--r" : "");
      node.href = demo ? "#" : "/manager?user=" + s.user.id + "&back=" + encodeURIComponent(location.pathname + location.search);
      node.title = s.user.name;
      const t = el("span", "sb__name"), sub = el("span", "sb__sub"), n = num(s.picks);
      sub.append(el("small", "sb__rec", rec(s.record) + (ranked(s.record) ? ", " + ord(s.record.rank) : "")));
      /* short, and only what the rows below do not already show: a hidden lineup's count, or that a lineup is locked */
      const shut = x => !!(x && (x.closed || x.locked_in)), oneShut = shut(l) !== shut(r);      /* once both are locked the word says nothing new */
      const state = veiled(s) ? (n ? n + " pick" + (n > 1 ? "s" : "") + " in" : "No picks yet") : wk.state !== "over" && M.status !== "final" && shut(s) && oneShut ? "Locked" : "";
      if (state) sub.append(el("small", "sb__open", state));
      const run = el("small", "sb__run"); run.dataset.side = k; run.hidden = true;      /* the win streak flame lands here once the league view is in */
      sub.append(run);
      const nm = el("span", "sb__nm"); nm.append(el("b", null, M.me === k ? "You" : s.user.name.split(" ")[0]));
      if (res.done && res.key === k){ const won = el("small", "sb__won"); won.append(icon(CHECK, "0 0 16 16"), "Won"); nm.append(won); }      /* the winner, said in a word as well as shown */
      t.append(nm, sub);
      /* a friend without a photo is a drawn guy (league-night.js), and the score decides how he feels about it */
      const o = sideOf(k === L() ? R() : L()), mine = num(s.points), his = o ? num(o.points) : null, on = o && mine !== null && his !== null && mine !== his;
      node.append(avatar(s.user, "", on ? (mine > his ? (res.done ? "smug" : "happy") : res.done ? "sad" : "panic") : "hope"), t);
    };
    $("sb-says").replaceChildren();                          /* messages are private now: nothing is posted on the scoreboard */
    whoBox($("sb-l-who"), l, L()); whoBox($("sb-r-who"), r, R());
    const lp = l ? num(l.points) : 0, rp = r ? num(r.points) : 0, both = lp !== null && rp !== null;      /* null: that lineup is hidden */
    const set = (id, v, key) => {
      const n = $(id), was = last && last[key]; n.classList.toggle("is-veil", v === null);
      tick(n);                                               /* a fresh score ends any count that is still running */
      n.textContent = v === null ? "Hidden" : P(v);
      if (v !== null && was !== undefined && was !== null && was !== v){
        if (EX.calm() || document.hidden){ n.classList.remove("bump"); void n.offsetWidth; n.classList.add("bump"); }
        else countUp(n, was, v, 700);                        /* the score rolls to its new number, then settles */
      }
    };
    set("sb-l-pts", lp, "lp"); set("sb-r-pts", rp, "rp");
    $("sb-row").classList.toggle("is-solo", !r);
    /* final: the winner is the bright one, and one line says who took the week */
    const sb = $("m-sb"); sb.classList.toggle("is-over", res.done); sb.classList.toggle("is-tied", res.done && !res.key);
    $("sb-l-pts").classList.toggle("is-win", res.done && res.key === L()); $("sb-r-pts").classList.toggle("is-win", res.done && res.key === R());
    const fin = $("sb-final"); fin.hidden = !res.done; fin.replaceChildren();
    if (res.done){ fin.className = "sb__final" + (res.key && (!M.me || res.key === M.me) ? "" : " is-flat"); fin.append(icon(CUP), el("span", null, res.line)); }
    const winOn = paintWin(res.done), swingOn = paintSwing(winOn);
    $("sb-bar").parentElement.hidden = !r || !both || winOn || res.done;      /* one bar at a time: the win chance rope replaces the plain score bar */
    if (both){ const span = Math.max(6, Math.abs(lp) + Math.abs(rp)), share = Math.max(8, Math.min(92, 50 + (lp - rp) / span * 42)); $("sb-bar").style.width = share + "%"; }
    const mine = M.me ? M.outlook[M.me] : M.outlook.a;
    const hid = !!M.hidden || veiled(l) || veiled(r);         /* while a lineup is hidden its line sits on the hidden card, once */
    const mineT = hid ? "" : short(look(tidy(mine)));
    $("sb-look").textContent = mineT ? (M.me ? "" : who("a") + ": ") + mineT : "";
    $("sb-look").hidden = !mineT || swingOn;                  /* the swing line says what could change it: the plain line then waits in How it adds up */
    const w = M.win || {}, proj = winOn && w[L()] && w[L()].proj_text ? w[L()].proj_text : "";
    $("wc-proj").textContent = proj || "Out of " + outOf(); $("wc-proj").hidden = false;
    paintNext();
    const leader = !both ? "" : lp > rp ? "l" : rp > lp ? "r" : "";
    if (last && last.leader && leader && last.leader !== leader) EX.toast("Lead change. " + (leader === "l" ? who(L()) : who(R())) + (leader === "l" && M.me ? " are" : " is") + " in front.");
    last = {lp, rp, leader};
    paintLock();
  }

  /* ---------- head to head win chance ----------
     Everything here comes from the server's `win` block. The page works nothing out: it draws the split and prints the numbers.
     Shown only when the server says so, and never once the week is decided. The notes sit behind the small button in the middle. */
  const pctWord = (c, final) => { const p = Math.round(c * 100); return final ? p + "%" : c > 0.99 ? "99%+" : c < 0.01 ? "under 1%" : Math.max(1, Math.min(99, p)) + "%"; };
  function paintWin(done){
    const box = $("m-win"), w = M.win;
    const ok = !done && !!(w && w.show && w.a && w.b && num(w.a.chance) !== null && num(w.b.chance) !== null && sideOf("b"));
    box.hidden = !ok; if (!ok){ lastWin = null; return false; }
    const lk = L(), rk = R(), lc = num(w[lk].chance), rc = num(w[rk].chance), tie = num(w.tie) || 0, lines = w.lines || {}, sum = lc + rc + tie || 1;
    const said = lines.win && !/win chance/i.test(lines.win) ? lines.win : "";      /* a sentence of its own from the server, like a clinched week */
    box.classList.toggle("is-said", !!said); box.classList.toggle("is-behind", rc > lc);
    $("wc-line").textContent = said || "Win chance";
    const was = lastWin; lastWin = {l: lc, r: rc};
    const roll = (node, from, to) => {
      const end = pctWord(to, w.final), a = Math.round(from * 100), b = Math.round(to * 100), mine = tick(node);
      if (EX.calm() || document.hidden || a === b || !/^\d+%$/.test(end)){ big(node, end); return; }
      const t0 = performance.now(), step = now => { if (mine !== node._c) return; const t = Math.min(1, (now - t0) / 600); if (t >= 1){ big(node, end); return; } big(node, Math.max(1, Math.min(99, Math.round(a + (b - a) * (1 - Math.pow(1 - t, 3))))) + "%"); requestAnimationFrame(step); };
      requestAnimationFrame(step); setTimeout(() => { if (mine === node._c) big(node, end); }, 1000);
    };
    if (was){ roll($("wc-l"), was.l, lc); roll($("wc-r"), was.r, rc); } else { big($("wc-l"), pctWord(lc, w.final)); big($("wc-r"), pctWord(rc, w.final)); }
    /* the rope is true to the numbers; the knob only stays clear of the two ends */
    const split = Math.max(3, Math.min(97, lc / sum * 100)), tw = tie >= 0.005 ? Math.min(100 - split, tie / sum * 100) : 0;
    $("wc-fill").style.width = split + "%"; $("wc-knob").style.left = split + "%";
    const band = $("wc-tb"); band.hidden = !tw; band.style.left = split + "%"; band.style.width = tw + "%";
    const tl = $("wc-t"); tl.hidden = !tw; tl.textContent = tw ? lines.tie || "Tie " + pctWord(tie, false) : "";
    const spoken = (lines.win ? lines.win + ". " : "") + who(lk) + " " + pctWord(lc, w.final) + ", " + who(rk) + " " + pctWord(rc, w.final) + (lines.tie ? ", " + lines.tie : "");
    $("wc-bar").setAttribute("aria-label", spoken);
    $("wc-how").setAttribute("aria-label", (said || "Win chance") + ". How this is worked out");
    return true;
  }
  function winNotes(){
    const w = M.win || {}, lines = w.lines || {}, out = [];
    out.push("Each side's chance to win this week, worked out from the picks that are locked and how their games are going right now.");
    const proj = [w[L()] && w[L()].proj_text, w[R()] && w[R()].proj_text, lines.tie].filter(Boolean);
    if (proj.length){ const ul = el("ul", "rows"); proj.forEach(t => { const li = el("li"); li.append(el("span", null, t)); ul.append(li); }); out.push(ul); }
    if ((lines.notes || []).length){ const ul = el("ul", "ticks"); lines.notes.forEach(t => ul.append(el("li", null, t))); out.push(ul); }
    if (w.as_of) out.push("Worked out " + ago(w.as_of) + ".");
    return out;
  }
  /* ---------- the live swing line ----------
     What one open pick would do to the win chance, in the server's words (`win.swings`). The first one for the viewer's own side,
     with its percent made bold. Nothing when the server sends none. */
  function paintSwing(winOn){
    const box = $("m-swing"), list = M.win && Array.isArray(M.win.swings) ? M.win.swings : [];
    const it = winOn && M.me ? list.find(x => x && x.side === M.me && typeof x.text === "string" && x.text.trim()) : null;
    box.hidden = !it; if (!it) return false;
    const t = $("sw-text"); t.replaceChildren();
    short(it.text.trim()).split(/(\d+(?:\.\d+)?%)/).forEach((part, i) => { if (part) t.append(i % 2 ? el("b", null, part) : part); });
    return true;
  }

  /* ---------- lock in my lineup, and the deadline in plain words ---------- */
  function paintLock(){
    const row = $("m-lock"), btn = $("m-lockin"), d = $("m-deadline"), wk = M.week || {};
    const can = !!M.can_lock_in && !!M.me && !demo, before = wk.deadline && Date.parse(wk.deadline) > nowMs();
    btn.hidden = !can;
    d.textContent = M.locked_in && wk.state !== "over" ? "You locked in your lineup." : before && wk.state !== "over" ? "Lineups lock " + EX.deadline(wk.deadline) + "." : "";
    row.hidden = !can && !d.textContent;
  }

  /* What to come back for: the game that is on, or the next game either lineup has a pick on. One dark strip. */
  function paintNext(){
    const n = $("sb-next"), now = nowMs(), games = new Map(), on = new Map();
    ["a", "b"].forEach(k => { const sd = open2(k); if (sd) sd.slots.forEach(x => { if (x.empty || x.status !== "locked") return; x.legs.forEach(l => {
      if (l.out) return;
      const key = (l.game || l.label) + "|" + l.starts;
      if (l.live && l.live.state === "in"){ const g = on.get(key) || {name: l.game || l.label, text: l.live.text || "", clock: l.live.clock || "", a:0, b:0}; g[k]++; on.set(key, g); return; }
      const t = l.starts ? Date.parse(l.starts) : NaN; if (!(t > now)) return;
      const g = games.get(key) || {name: l.game || l.label, at: l.starts, t, a:0, b:0}; g[k]++; games.set(key, g);
    }); }); });
    const me = M.me, live = [...on.values()].sort((x, y) => (me ? (y[me] > 0) - (x[me] > 0) : 0));   /* a game you have a pick on comes first */
    n.replaceChildren(); n.classList.toggle("is-live", live.length > 0);
    if (live.length){                                    /* a game is on: its score in the tall face, and the clock */
      const g = live[0], score = g.text ? String(g.text).replace(/^.* in that part\. /, "") : "";
      n.append(el("span", "tick__k", live.length > 1 ? live.length + " live" : "Live now"), el("b", score ? "tick__v d" : "tick__v tick__v--name", score || g.name));
      if (g.clock) n.append(el("span", "tick__c", clockShort(g.clock)));
      n.hidden = false; return;
    }
    const next = [...games.values()].sort((x, y) => x.t - y.t)[0];
    if (!next){ n.hidden = true; return; }
    n.append(el("span", "tick__k", "Next"), el("b", "tick__v tick__v--name", next.name), el("span", "tick__c", shortNY(next.at)));
    n.hidden = false;
  }

  /* ---------- the picks: two tabs, and each pick as a ticket stub ---------- */
  const pctShort = p => EX.pct0(p).replace("under 1%", "<1%").replace("over 99%", "99%+");
  /* A pick's state in a word or two, for the small line on top of its ticket: "Long shot, live". */
  function stateWord(s){
    const c = chip(s);
    if (s.status !== "locked") return {t: ({Hit:"hit", Miss:"missed", Push:"push", Void:"void"})[c.word] || "final", cls: c.cls === "pill--pos" ? "is-pos" : c.cls === "pill--neg" ? "is-neg" : "is-flat"};
    if (dead(s)) return {t: "missed, legs still on", cls: "is-neg"};
    if (c.word === "Needs the slip") return {t: "needs the slip", cls: ""};
    if (c.word === "Waiting on the house") return {t: "waiting on the house", cls: ""};
    if (c.word === "Live") return {t: "live", cls: ""};
    if (c.word === "Can change") return {t: "can change", cls: ""};
    return {t: s.starts_at && Date.parse(s.starts_at) > nowMs() ? (s.special ? "locks " : "starts ") + shortNY(s.starts_at) : "set", cls: ""};
  }
  /* The big number on the stub: points once it is graded, or the chance to hit while it is open. */
  function stub(s){
    const box = el("span", "tk__s"), graded = s.status !== "locked", ch = EX.chanceOf(s);
    const put = (text, cls, label) => { box.append(el("b", ("tile__pts tk__n d " + (cls || "")).trim(), text)); if (label) box.append(el("small", "tk__l", label)); };
    if (graded && s.points !== null) put(P(s.points), toneOf(s), s.status === "push" ? "push" : s.status === "void" ? "void" : "points");
    else if (graded) put(WORD[s.status] || "Final", "tk__n--word", "");
    else if (dead(s) && s.points !== null) put(P(s.points), toneOf(s), "at least");
    else if (dead(s)) put("Missed", "tk__n--word neg", "");
    else if (ch) put(pctShort(ch.p), s.state === "live" && !s.special ? "is-blue" : "", ch.basis === "lock" && s.state === "live" && !s.special ? "at lock" : "to hit");
    else if (s.hit !== null && s.hit !== undefined) put(P(s.hit), "", "if it hits");
    else put("Set", "tk__n--word", "");
    return box;
  }
  /* What a pick looks like right now, as one short string. When it differs from the last paint, the pick pulses once. */
  const sigOf = s => [s.status, s.points, s.chance_now === undefined || s.chance_now === null ? "" : Math.round(s.chance_now * 100), (s.legs || []).map(l => (l.out || "") + ":" + (l.live ? (l.live.now || "") + (l.live.text || "") : "") + ":" + (l.now === undefined || l.now === null ? "" : l.now)).join("|")].join("~");
  const ADD = $("m-add"), ADDBOX = ADD.parentElement, SEND = $("m-send");      /* kept by name: the box leaves the page on a game you are not in */
  function tile(s, k, spot){
    const key = (M.keys || []).find(x => !s.empty && x.side === k && x.id === s.id);
    if (s.empty){
      const shut = !!(sideOf(k) && sideOf(k).closed), isOpen = !!s.open && !shut;      /* a closed lineup: nothing can go in this slot any more */
      if (s.special){                                      /* the special event slot: it has its own page, its own lock time and no slip */
        const canPick = !!s.open && !demo, mineS = M.me === k, link = !demo && (mineS || s.veiled || !s.open);
        const t = el(link ? "a" : "div", "tile tile--empty tk tk--empty tk--sp" + (mineS && canPick ? " is-open" : !s.open ? " is-shut" : "")), m = el("span", "tk__m");
        const second = Number(s.slot) === 5;                 /* a special event takes two bets: the second sits in slot 5 */
        if (link) t.href = specialUrl() + (second ? "&bet=2" : "");
        const skipS = !s.veiled && !s.open && typeof s.par === "number";      /* a bet this player skipped: it scores par, the average pick */
        m.append(el("small", "tk__k", s.spot || "Special event"), el("b", "tk__name", s.veiled ? "Pick is in" : mineS && canPick ? (second ? "Add a second bet" : "Make your pick") : s.open ? "No pick yet" : skipS ? "Skipped" : "No pick"));
        if (s.veiled) m.append(el("small", "tk__sub", "Hidden until it locks"));
        else if (skipS) m.append(el("small", "tk__sub", SKIP_SAYS));
        else if (M.special && M.special.title) m.append(el("small", "tk__sub", M.special.title));
        t.append(m, el("span", "tk__s"));
        if (mineS && canPick) t.lastChild.append(el("small", "tk__l", M.special && M.special.locks_at ? "Locks " + shortNY(M.special.locks_at) : "Tap to pick"));
        else if (skipS) t.lastChild.append(el("b", "tile__pts tk__n d", P(s.par)), el("small", "tk__l", "points"));
        return t;
      }
      const mine = M.me === k && isOpen && !demo;
      const skip = !isOpen && typeof s.par === "number";     /* a slot this player skipped: it scores par, the average pick */
      const t = el(mine ? "a" : "div", "tile tile--empty tk tk--empty" + (isOpen ? " is-open" : shut ? " is-shut" : "") + (skip ? " is-skip" : "")), m = el("span", "tk__m");
      if (mine) t.href = "/play?add=1";
      m.append(el("small", "tk__k", s.spot || spot), el("b", "tk__name", isOpen ? "Open" : skip ? "Skipped" : shut ? "Closed" : "Empty"));
      t.append(m, el("span", "tk__s"));
      /* an open slot never has to be filled: once a pick is in, say what skipping this one scores */
      if (mine){ m.append(el("small", "tk__sub", parOn() && num(sideOf(k).picks) > 0 ? "Any bet or parlay. Or skip it and it scores " + P(M.par) + "." : "Any bet or parlay from any app on any sport")); t.lastChild.append(el("small", "tk__l", "Tap to fill")); }
      else if (skip){ m.append(el("small", "tk__sub", SKIP_SAYS)); t.lastChild.append(el("b", "tile__pts tk__n d", P(s.par)), el("small", "tk__l", "points")); }
      return t;
    }
    const sig = sigOf(s), prev = sigs.get(k + s.id); sigs.set(k + s.id, sig);
    const t = el("button", "tile tk" + (s.special ? " tk--sp" : "") + (s.counts === false ? " is-off" : "") + (key ? " is-key" : "") + (prev !== undefined && prev !== sig ? " is-new" : "")), m = el("span", "tk__m"), sw = stateWord(s);
    t.type = "button"; t.dataset.pick = s.id; t.dataset.side = k;
    if (M.me === k && hitIds.has(s.id)) t.classList.add("is-hit");
    const kick = el("small", "tk__k " + sw.cls, (s.spot || spot) + ", " + sw.t);
    const multi = s.legs.length > 1;
    m.append(kick, el("span", "tile__label tk__name", EX.playName(s)));       /* a parlay is "4 leg parlay": its legs are the chain below */
    if (multi){
      /* one small mark for each leg, joined up: hit, miss, live or waiting */
      const dots = el("span", "tile__legs chain" + (s.legs.length > 7 ? " chain--many" : "")); dots.setAttribute("role", "img"); dots.setAttribute("aria-label", markWords(s));
      s.legs.forEach(l => dots.append(el("i", "is-" + legState(l, s).key)));
      m.append(dots);
    }
    const one = s.legs.length === 1 ? s.legs[0] : null, lv = one && !one.out && one.live && one.live.state !== "pre" ? one.live : null;
    const onNow = !lv && multi && s.status === "locked" ? s.legs.filter(l => !l.out && l.live && l.live.state === "in") : [];
    const sub = [];
    if (lv){                                             /* one pick, game on: the number, the score, the clock */
      const nums = EX.legNums(one), tm = teamNums(one);
      if (nums && !tm && !/lead$/.test(nums.unit) && nums.now !== null) sub.push(n1(nums.now) + " / " + (nums.dir === "under" ? "under " : "") + n1(nums.need));
      if (lv.text) sub.push(lv.text); if (lv.clock) sub.push(clockShort(lv.clock));
    } else if (onNow.length){                            /* several picks, one of them on right now: its score comes first */
      const g = onNow[0].live, more = new Set(onNow.map(l => EX.legGame(l) || l.label)).size - 1;
      if (g.text) sub.push(g.text); if (g.clock) sub.push(clockShort(g.clock));
      if (more > 0) sub.push(more + " more live");
    }
    if (sub.length){
      const subEl = el("small", "tile__sub tk__sub" + (lv || onNow.length ? " is-live" : ""));
      sub.forEach((x, i) => { subEl.append(el("span", x.length < 16 ? "nw" : null, x + (i < sub.length - 1 ? "," : ""))); if (i < sub.length - 1) subEl.append(" "); });
      m.append(subEl);
    }
    if (key){ const lead = key.kind === "hit" ? k : other(k); m.append(el("small", "tile__key tk__note", (key.kind === "hit" ? "Hits, " : "Misses, ") + (M.me === lead ? "you lead" : first(lead) + " leads"))); }
    const said = !key && (s.status !== "locked" || dead(s)) ? why(s) : "";      /* a graded pick says why it scored what it did */
    if (said) m.append(el("small", "tk__why " + toneOf(s), said));
    if (s.counts === false) m.append(el("small", "tile__key tk__note", "Does not count in this league"));
    t.append(m, stub(s));
    if (EX.deco) EX.deco(t, s);                            /* the helmet or the ball of the team. A picture, nothing else */
    t.addEventListener("click", () => pick(s, k));
    return t;
  }
  /* A hidden lineup: who it is, their record, how many picks are in, and when it opens. Never a blank board. */
  function veilCard(s, k){
    const c = el("div", "veil"), t = el("div", "veil__t"), n = num(s.picks) || 0;
    c.dataset.side = k;
    t.append(el("b", "veil__name", s.user.name), el("small", "veil__rec", rec(s.record) + (ranked(s.record) ? ", " + ord(s.record.rank) : "")));
    const facts = el("div", "veil__facts");
    if (n){ const f = el("span", "veil__n veil__picks"); f.append(el("b", "d", String(n)), " pick" + (n > 1 ? "s" : "") + " locked"); facts.append(f); }
    else facts.append(el("span", "pill veil__picks", "No picks yet"));
    if (s.locked_in) facts.append(el("span", "pill pill--ink", "Locked in"));
    const line = el("p", "veil__line"); line.append(icon(LOCK, "0 0 16 16"), el("span", null, hiddenLine() + "."));
    c.append(avatar(s.user), t, facts, line);
    return c;
  }
  let tabSide = "l";
  function setTab(side, focus){
    tabSide = side === "r" && sideOf(R()) ? "r" : "l";
    [["l", "tab-l", "pan-l"], ["r", "tab-r", "pan-r"]].forEach(([s, t, p]) => { const on = s === tabSide; $(t).setAttribute("aria-selected", String(on)); $(t).tabIndex = on ? 0 : -1; $(p).classList.toggle("is-off", !on); });
    if (focus) $(tabSide === "l" ? "tab-l" : "tab-r").focus();
  }
  function paintSlots(){
    const l = sideOf(L()), r = sideOf(R());
    const lt = M.me ? "Your picks" : first(L()) + "'s picks", rt = r ? first(R()) + "'s picks" : "";
    const panel = (node, s, k, title) => {
      node.replaceChildren(); node.dataset.side = k;
      if (!s) return;
      node.append(el("h3", "pk-h", title));
      if (veiled(s)){ node.append(veilCard(s, k)); return; }
      const ol = el("ol", "tks");
      M.lineup.forEach((spot, i) => { const li = el("li"); li.append(tile((s.slots && s.slots[i]) || {slot: i + 1, spot, empty: true, open: false}, k, spot)); ol.append(li); });
      node.append(ol);
      if (M.me === k) node.append(ADDBOX);                  /* Add a screenshot sits under your own picks */
    };
    ADDBOX.remove();
    const meSide = M.me ? sideOf(M.me) : null;
    ADD.hidden = !(meSide && meSide.open > 0 && !meSide.closed) || demo;      /* the box stays: Send to the group chat lives in it */
    panel($("pan-l"), l, L(), lt); panel($("pan-r"), r, R(), rt);
    $("tab-l").textContent = lt; $("tab-r").textContent = rt;
    $("pan-r").hidden = !r;
    /* nothing to switch between in a week off, or when both lineups are hidden: then there are no tabs */
    document.querySelector(".pk").classList.toggle("is-both", !r || (veiled(l) && veiled(r)));
    setTab(tabSide);
  }

  /* ---------- one pick, opened up: a ticket in pieces ---------- */
  function pick(s, k){
    const b = $("p-pick-body"), keepOpen = !!(openPick && openPick.id === s.id && openPick.k === k && b.querySelector(".pk__more[open]"));      /* a refresh redraws an open popup: what was opened stays open */
    const keepY = openPick && openPick.id === s.id && openPick.k === k ? b.parentElement.scrollTop : 0;
    openPick = {id: s.id, k};
    b.replaceChildren();
    const owner = who(k), c = chip(s), legs = s.legs || [], multi = legs.length > 1, pr = s.proof || {}, graded = s.status !== "locked";
    const head = el("div", "tix"), body = el("div", "tix"), name = EX.playName(s);
    const h = el("h2", "pk__t" + (name.length > 44 ? " pk__t--xl" : name.length > 28 ? " pk__t--l" : name.length > 16 ? " pk__t--m" : ""), name); h.id = "p-pick-t";
    const kick = el("p", "pk__kick", owner + (owner === "You" ? "r " : "'s ") + s.spot), meta = el("div", "pk__head");
    meta.append(el("span", c.cls === "is-livepill" ? "pill live" : ("pill " + c.cls).trim(), c.word), el("span", "cap", s.special ? "Lines set by the house" : [KIND[s.kind] || "Pick", s.platform].filter(Boolean).join(", ")));
    head.append(kick, h, meta);

    /* every leg on one game (a single pick too): the game, its score and its clock, once */
    const games = legs.map(l => EX.legGame(l)), same = legs.length > 0 && !!games[0] && games.every(g => g === games[0]);
    if (same){
      const g = el("div", "pk__game"), on = legs.map(l => l.live).find(v => v && v.state !== "pre" && (v.text || v.clock)), t0 = legs[0].starts;
      const score = on ? String(on.text || "").replace(/^.* in that part\. /, "") : "";
      const when = on && on.clock ? clockShort(on.clock) : !on && t0 && !graded ? (Date.parse(t0) <= nowMs() ? "Started " : "Starts ") + shortNY(t0) : "";
      g.append(el("small", null, games[0]));
      if (score) g.append(el("b", "d", score));
      if (when) g.append(el("span", null, when));
      head.append(g);
    }

    /* the block: the chance to hit and what it scores either way. Once graded the result stands where the chance was,
       with one line on why it scored what it did. */
    const box = el("div", "pk__score"), row = el("div", "hit__r"), ch = EX.chanceOf(s);
    const bigN = (text, cls) => el("b", ("pk__big d " + (cls || "")).trim(), text);
    const cell = (cls, label, node, note) => { const d = el("div", "pk__cell " + cls); d.append(el("small", "pk__lab", label), node); if (note) d.append(el("small", "pk__note", note)); row.append(d); return d; };
    const ptsCell = (v, label) => { const d = el("div", "pk__cell pk__cell--pts"), w = el("div", "pk__if"); w.append(bigN(P(v)), el("small", null, label)); d.append(w); row.append(d); };
    const isDead = dead(s);
    if (graded || isDead){
      box.classList.add("is-word", s.status === "won" ? "is-won" : s.status === "lost" || isDead ? (Number(s.points) >= 40 ? "is-near" : "is-lost") : "is-flat");
      cell("pk__cell--res", "Result", bigN(isDead ? "Miss" : WORD[s.status] || "Final"));
      if (s.points !== null) ptsCell(s.points, isDead ? "at least" : "points");
    } else {
      if (ch){
        const t = EX.pct0(ch.p), mm = /^(under |over )?(\d+)%$/.exec(t), n = bigN("");
        if (mm){ if (mm[1]) n.append(el("small", null, mm[1])); n.append(mm[2], el("sup", null, "%")); } else n.textContent = t;
        cell("pk__cell--chance", "Chance to hit", n, ch.basis === "live" ? "Live" : "Set at lock");
      }
      if (s.hit !== null && s.hit !== undefined){
        const d = el("div", "pk__cell pk__cell--pts");
        [["hit", s.hit, "if it hits", "up"], ["miss", s.miss, "average miss", ""]].forEach(([key, v, label, cls]) => { const w = el("div", "pk__if pk__if--" + key); w.append(el("b", ("d " + cls).trim(), P(v)), el("small", null, label)); d.append(w); });
        row.append(d);
      } else if (!ch) cell("pk__cell--pts", "Points", bigN("Not scored yet", "pk__big--word"));
    }
    box.append(row);
    if (!graded && !isDead && ch){ const m = el("div", "meter"), f = el("i"); f.style.width = Math.max(2, Math.min(100, ch.p * 100)) + "%"; m.setAttribute("role", "img"); m.setAttribute("aria-label", EX.pct0(ch.p) + " chance to hit"); m.append(f); box.append(m); }
    head.append(box);
    const said = why(s), lockCh = num(s.chance_lock) !== null ? num(s.chance_lock) : num(s.chance);
    if (said) head.append(el("p", "pk__why " + toneOf(s), said));
    else if (!graded && lockCh !== null) head.append(el("p", "pk__why", multi ? "A miss still scores. Every leg that hits adds credit, up to " + P(100 * (1 - lockCh)) + "." : s.special ? "A miss still scores a little. Points only. No money here." : "A miss still scores 0 to " + P(100 * (1 - lockCh)) + ", by how close it comes."));

    if (legs.length){
      body.append(el("h3", "pk__sub", multi ? "Every pick in it" : "The pick"));
      const ul = el("ul", "pk__legs");
      legs.forEach((l, i) => ul.append(legRow(l, s, !same, i < legs.length - 1 ? legState(legs[i + 1], s) : null)));
      body.append(ul);
    }
    if ((s.tags || []).length){ const w = el("div", "pk__tags"); s.tags.forEach(t => w.append(el("span", "pill", t))); body.append(w); }

    /* what Exile checked: one tap away */
    const more = el("details", "pk__more"), sm = el("summary", "hint", "What Exile checked"); more.append(sm);
    const proof = el("ul", "pk__proof");
    const step = (ok, t, d) => { const li = el("li", ok === true ? "is-ok" : ok === false ? "is-no" : "is-wait"); li.append(el("b", null, t), el("span", null, d)); proof.append(li); };
    if (s.special){
      step(true, "Lines", "Set by the house, a league mate. No sportsbook and no slip.");
      step(pr.result === "house" ? true : null, "Result", pr.result === "house" ? "Entered by the house." : "The house enters the result after the game.");
    } else {
      step(true, "Read", "Read from the screenshot" + (s.received_at ? ", received " + whenNY(s.received_at) : "") + ". The bet size is never read.");
      if (pr.price === "match") step(true, "Price", pr.part ? "The picks Exile could price fit the market when the slip reached Exile. The rest use the slip." : "The slip's price fit the market when it reached Exile.");
      else if (pr.price === "off") step(false, "Price", "The slip's price did not fit the market. It is scored at Exile's own line.");
      else step(null, "Price", "No market price to compare with. Scored from the slip, with the house cut taken out.");
      if (pr.result === "feed") step(true, "Result", "Confirmed from public scores and stats.");
      else if (pr.result === "receipt") step(null, "Result", "From the player's settled slip.");
      else if (pr.result === "commissioner") step(null, "Result", "Ruled by the commissioner.");
      else if (pr.result === "no_slip") step(false, "Result", "No final slip came in within 72 hours of the game, so it counts as a miss. A late slip can still settle it for a few days.");
      else step(null, "Result", legs.some(l => !l.auto) || !legs.length ? "Exile cannot grade all of this. It needs the player's settled slip, or a ruling." : "Exile grades this itself when it ends.");
    }
    more.append(proof, el("p", "cap", s.special ? "Points only. No money changes hands here." : "A matching price shows the terms were real at that moment. Money never counts: a small slip scores the same as a big one."));
    more.open = keepOpen;
    body.append(more);

    if (!demo){
      if (M.boss && s.can_rule && !s.special){
        body.append(el("h3", null, "Commissioner"), el("p", null, (pr.result === "no_slip" ? "No final slip came in, so this counts as a miss for now." : "No public feed can grade this pick.") + " Check the player's settled slip, then rule on it. The ruling shows for the whole league."));
        const acts = el("div", "actions");
        [["won", "Rule it a hit"], ["lost", "Rule it a miss"], ["push", "Rule it a push"], ["void", "Void it"]].forEach(([res, label]) => {
          const bt = el("button", "btn btn--ghost btn--small", label); bt.type = "button";
          bt.addEventListener("click", async () => { try { await call("league", {action:"settle", league:M.league.id, play:s.id, result:res}); EX.toast("Ruled."); await load(); } catch (err) { EX.toast(err.message, true); } });
          acts.append(bt);
        });
        body.append(acts);
      }
      if (M.me === k && s.status === "lost" && pr.result === "no_slip"){ const a = el("a", "btn btn--small", "Settle it with your final slip"); a.href = "/play"; body.append(el("div", "actions")); body.lastChild.append(a); }
      if (s.special){ const a = el("a", "btn btn--ghost btn--small", M.house && M.special && M.special.locked && M.special.status !== "final" ? "Enter the results" : "Open the special event"); a.href = specialUrl(); body.append(el("div", "actions")); body.lastChild.append(a); }
      else if (M.me === k && s.status === "locked"){ const ns = needsSlip(s), a = el("a", ns ? "btn btn--small" : "btn btn--ghost btn--small", ns ? "Settle it with your final slip" : "Open in your lineup"); a.href = "/play"; body.append(el("div", "actions")); body.lastChild.append(a); }
    }
    body.classList.add("is-last");
    b.append(head, body);
    const d = $("p-pick"); if (!d.open) d.showModal();
    b.parentElement.scrollTop = keepY;
  }

  function paintSum(){
    const b = $("p-sum-body"); b.replaceChildren();
    const hid = !!M.hidden || veiled(M.a) || veiled(M.b);
    [L(), R()].forEach(k => {
      const s = sideOf(k); if (!s) return;
      if (veiled(s)){ b.append(el("h3", null, who(k) + ": hidden"), el("p", null, hiddenLine() + ".")); return; }
      const h = el("h3"); h.append(el("span", null, who(k) + ": "), el("b", "d", P(s.points))); b.append(h);
      const says = hid ? "" : short(look(tidy(M.outlook && M.outlook[k])));      /* where this side stands, in the server's words */
      if (says) b.append(el("p", "sum__look", says));
      const ul = el("ul", "rows");
      s.slots.forEach(x => {
        const li = el("li");
        if (x.empty){ const skip = !x.veiled && !x.open && typeof x.par === "number"; li.append(el("span", null, (x.spot || "Pick") + ": " + (x.veiled ? "hidden until it locks" : skip ? "skipped" : "empty")), el("span", "d", x.veiled ? "" : skip ? P(x.par) : "0")); }
        else if (x.counts === false) return;
        else li.append(el("span", null, EX.playName(x)), el("span", x.points === null ? null : "d", x.points === null ? "Not scored yet" : P(x.points)));
        ul.append(li);
      });
      b.append(ul);
    });
    $("p-sum-d").textContent = "Every pick scores 0 to 100, so a week is out of " + outOf() + ". A hit is 50 to 100: the harder the pick, the more it scores. A miss is 0 to about 50, by how close it came. A parlay gets credit for every leg that hits." + (parOn() ? " A slot you skip scores " + P(M.par) + ", the same as the average pick, once your lineup locks. So betting more is no edge. A week with no picks scores 0." : "") + " Money never counts. A small bet scores the same as a big one.";
  }

  function paintStory(){
    const list = $("m-story"); list.replaceChildren();
    const singles = new Set(); ["a", "b"].forEach(k => { const sd = open2(k); if (sd) sd.slots.forEach(x => { if (!x.empty && x.legs.length === 1) singles.add(k + "|" + x.label); }); });
    const pa = Number(M.a && M.a.points) || 0, pb = Number(M.b && M.b.points) || 0, nowLead = M.hidden ? null : pa > pb ? "a" : pb > pa ? "b" : null;
    let flips = 0;                                            /* the list is newest first: only the newest lead change is still true */
    (M.story || []).forEach(e => {
      if (e.kind === "leg"){ const at = e.text.lastIndexOf("Part of "); if (at > -1 && singles.has(e.side + "|" + e.text.slice(at + 8))) return; }
      const li = el("li", (e.flip ? "is-flip " : "") + (e.out === "won" ? "is-won" : e.out === "lost" ? "is-lost" : ""));
      const tm = el("small", null, ago(e.at)); tm.title = whenNY(e.at);
      const t = el("div"); t.append(el("b", null, who(e.side)), tm, el("span", null, short(e.text)));
      li.append(t);
      const r = el("div", "mu__story-r");
      if (e.pts !== null) r.append(el("b", "d " + (e.out === "won" ? "pos" : e.out === "lost" ? (e.pts >= 40 ? "mid" : "neg") : ""), P(e.pts)));
      if (e.flip && !M.hidden){ const lead = e.lead || (e.pts === null ? null : e.pts >= 0 ? e.side : other(e.side)); const was = flips++ > 0 || (!!lead && lead !== nowLead); r.append(el("span", "pill", !lead ? "Lead change" : M.me === lead ? (was ? "You led" : "You lead") : first(lead) + (was ? " led" : " leads"))); }
      li.append(r); list.append(li);
    });
    $("m-story-none").hidden = !!(M.story || []).length;
  }

  /* ---------- the moment: the newest thing that happened, ready to send to the group chat ----------
     Only things that already happened to locked picks. Points only. Never a hint to add a pick. */
  let moment = null, loadedAt = 0, logged = false;
  function paintMoment(){
    const box = $("m-moment"), l = sideOf(L()), r = sideOf(R());
    moment = null;
    if (!l || !r || veiled(l) || veiled(r) || M.hidden){ box.hidden = true; return; }        /* no word on who leads while a lineup is hidden */
    const lp = Number(l.points) || 0, rp = Number(r.points) || 0, lead = lp > rp ? L() : rp > lp ? R() : null;
    const board = first(L()) + " " + P(lp) + ", " + first(R()) + " " + P(rp) + ".";
    let kick, line, sub = board;
    if (M.status === "final"){
      const w = M.winner ? (M.winner === M.a.user.id ? "a" : "b") : null;
      kick = "Final";
      line = !w ? "A tie at " + P(lp) + "."
        : (M.me === w ? "You beat " + first(other(w)) : M.me ? first(w) + " beat you" : first(w) + " beat " + first(other(w))) + ", " + P(sideOf(w).points) + " to " + P(sideOf(other(w)).points) + ".";
      sub = M.league.name + ", week " + M.round + ".";
    } else {
      const singles = new Set(); ["a", "b"].forEach(k => { const sd = sideOf(k); if (sd) sd.slots.forEach(x => { if (!x.empty && x.legs.length === 1) singles.add(k + "|" + x.label); }); });
      const e = (M.story || []).find(x => { if (x.kind === "locked" || !x.out) return false; if (x.kind === "leg"){ const at = x.text.lastIndexOf("Part of "); if (at > -1 && singles.has(x.side + "|" + x.text.slice(at + 8))) return false; } return true; });
      if (!e){ box.hidden = true; return; }
      const label = short(e.text.replace(/:\s*(Hit|Miss|Missed|Won|Lost)\b.*$/i, ""));
      const mineE = M.me === e.side, did = e.out === "won" ? " hit" : " missed";
      const whose = e.kind === "leg" ? "A leg of " + (mineE ? "your" : first(e.side) + "'s") + " parlay" + did : (mineE ? "Your pick" : first(e.side) + "'s pick") + did;
      const madeLead = e.flip ? (e.lead || (e.pts === null ? null : e.pts >= 0 ? e.side : other(e.side))) : null;
      if (madeLead && madeLead === lead){
        kick = "Lead change";
        line = (M.me === lead ? "You lead " + first(other(lead)) : first(lead) + " leads " + (M.me ? "you" : first(other(lead)))) + " by " + P(Math.abs(lp - rp)) + ".";
        sub = whose + ": " + label + (e.pts !== null ? ", " + P(e.pts) + " points" : "") + ". " + board;
      } else {
        kick = whose;
        line = label + (e.pts !== null ? ", " + P(e.pts) + " points" : "") + ".";
      }
    }
    $("mo-kick").textContent = kick; $("mo-line").textContent = line; $("mo-sub").textContent = sub;
    moment = {text: kick + ". " + line + "\n" + sub};
    box.hidden = false;
  }
  const paintStamp = () => {
    const n = $("m-stamp");
    if (!M || demo || M.status === "final" || M.week.state !== "live"){ n.hidden = true; n.textContent = ""; return; }
    const m = Math.floor((Date.now() - loadedAt) / 60000);
    n.textContent = "Checked " + (m < 1 ? "just now" : m + " min ago"); n.hidden = false;      /* what the refresh does sits behind this button */
  };
  /* One quiet row per visit, so we can count how many days a week people come back. No device details. */
  const logOpen = () => {
    if (logged || demo || !M || !M.me || !EX.sb) return; logged = true;
    try { EX.sb.from("page_opens").insert({page: "matchup"}).then(() => {}, () => {}); } catch (_) {}
  };

  /* ---------- streaks: weeks in a row with a pick on the board. From the league view, so they wait for it. ----------
     Showing up, never winning, and never a word about losing one. */
  const runOfId = id => (V && V.streaks && id ? Number(V.streaks[id]) || 0 : 0);
  const runOf = k => { const s = sideOf(k); return s ? runOfId(s.user.id) : 0; };
  const flame = n => { const c = EX.flame(n); c.title = n + " weeks in a row with a pick"; c.setAttribute("aria-label", "On the board " + n + " weeks in a row"); return c; };
  function paintStreak(){
    document.querySelectorAll(".sb__run").forEach(n => { const c = runOf(n.dataset.side); n.replaceChildren(); n.hidden = c < 2; if (c >= 2) n.append(flame(c)); });
    $("sb-streak").hidden = true;
  }

  /* ---------- hit pop: the first look at one of your own picks that hit ----------
     Once per pick, remembered on this device. Only for the viewer's own picks, only for a hit, only on this page.
     The tile flips to green, the week score counts up from where it was, and one small burst plays for a second.
     With reduced motion there is no flip, count or burst: the tile is green and the score is right. */
  const hitIds = new Set(); let popping = false;
  const tick = n => (n._c = (n._c || 0) + 1);            /* each number has its own count: a new one ends the one before it */
  const popKey = s => (demo ? "sample" : s.id);
  function hitsDue(){
    if (!M.me || !(Date.parse(M.week.end) + 7 * 864e5 > nowMs())) return [];          /* not for weeks long gone */
    const list = (sideOf(M.me).slots || []).filter(s => !s.empty && s.status === "won" && s.counts !== false && s.points > 0 && !EX.seen("pop", popKey(s), demo));
    return demo ? list.slice(0, 1) : list;
  }
  function countUp(node, from, to, ms){
    const mine = tick(node), t0 = performance.now();
    const step = now => {
      if (mine !== node._c) return;
      const t = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - t, 3);
      node.textContent = P(t < 1 ? from + (to - from) * e : to);
      if (t < 1) requestAnimationFrame(step); else { node.classList.remove("bump"); void node.offsetWidth; node.classList.add("bump"); }
    };
    node.textContent = P(from); requestAnimationFrame(step);
    setTimeout(() => { if (mine === node._c) node.textContent = P(to); }, ms + 400);      /* a hidden tab pauses frames: the score still ends right */
  }
  function burst(from){
    const r = from.getBoundingClientRect(), x0 = r.left + r.width / 2, y0 = r.top + r.height / 2, w = window.innerWidth, h = window.innerHeight;
    const c = document.createElement("canvas"), dpr = Math.min(2, window.devicePixelRatio || 1), g = c.getContext && c.getContext("2d"); if (!g) return;
    c.className = "burst"; c.width = w * dpr; c.height = h * dpr; c.setAttribute("aria-hidden", "true"); document.body.append(c); g.scale(dpr, dpr);
    const css = getComputedStyle(document.documentElement), col = ["--blue", "--pos", "--blue-2", "--ink"].map(v => css.getPropertyValue(v).trim() || "#2e5a47").concat("#fbf6eb");
    const bits = Array.from({length: 28}, (_, i) => { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = 140 + Math.random() * 240; return {vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: 5 + Math.random() * 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, c: col[i % col.length], dot: i % 3 === 0}; });
    const t0 = performance.now(), LIFE = 1000;
    const step = now => {
      const t = Math.min(1, (now - t0) / LIFE), dt = t * LIFE / 1000; g.clearRect(0, 0, w, h);
      if (t >= 1){ c.remove(); return; }
      bits.forEach(b => { g.save(); g.globalAlpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4; g.translate(x0 + b.vx * dt, y0 + b.vy * dt + 430 * dt * dt); g.rotate(b.r + b.vr * dt); g.fillStyle = b.c;
        if (b.dot){ g.beginPath(); g.arc(0, 0, b.s / 2, 0, 6.3); g.fill(); } else g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.66); g.restore(); });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step); setTimeout(() => c.remove(), LIFE + 120);
  }
  function hitPop(){
    if (popping || !M || document.querySelector("dialog[open]")) return;       /* a popup is in the way: this runs again when it closes */
    const list = hitsDue(); if (!list.length) return;
    popping = true;
    list.forEach(s => { EX.remember("pop", popKey(s), demo); hitIds.add(s.id); });
    const tiles = list.map(s => document.querySelector('#m-slots .tile[data-side="' + M.me + '"][data-pick="' + s.id + '"]')).filter(Boolean);
    tiles.forEach(t => t.classList.add("is-hit"));
    const gain = list.reduce((n, s) => n + s.points, 0);
    EX.toast(list.length === 1 ? "Hit. " + EX.playName(list[0]) + ", " + P(gain) + " points." : list.length + " picks hit. " + P(gain) + " points.");
    if (EX.calm()){ popping = false; return; }
    const inView = t => { const r = t.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; };
    const flip = t => { t.classList.add("is-pop"); setTimeout(() => t.classList.remove("is-pop"), 900); };
    const seenTile = tiles.find(inView), total = Number(sideOf(M.me).points) || 0;
    tiles.forEach(t => {                                   /* a tile below the fold flips when it is scrolled to, so the flip is seen */
      if (inView(t) || !window.IntersectionObserver) return flip(t);
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)){ io.disconnect(); flip(t); } }, {threshold: 0.6}); io.observe(t);
    });
    countUp($("sb-l-pts"), total - gain, total, 900);
    burst(seenTile || $("sb-l-pts"));                       /* from the tile if it is on screen, from the score if not */
    try { if (navigator.vibrate) navigator.vibrate(20); } catch (_) {}
    setTimeout(() => { popping = false; }, 1200);
  }

  /* ---------- the league ticker ----------
     One thin line under the scoreboard: the other matchups in this league this week, one at a time, changing every 6 seconds
     with a soft fade. A tap opens that matchup. It comes from the league view, so it waits for it and never holds up the page.
     Still (the first one only) for people who ask for less motion. Gone when there is no other matchup or the scores are hidden.
     It may show a win streak of 2 or more. It never shows a losing streak. */
  const tk = {items: [], i: 0, sig: "", hold: false};
  function tickerItems(){
    if (!V || !Array.isArray(V.weeks) || M.hidden || M.week.state === "next") return [];
    const wk = V.weeks.find(w => w.week === M.week.id); if (!wk) return [];
    const names = new Map(); (V.members || []).concat(V.table || []).forEach(p => { if (p && p.id && p.name && !names.has(p.id)) names.set(p.id, String(p.name).split(" ")[0]); });
    const us = new Set([M.a && M.a.user.id, M.b && M.b.user.id]);      /* never this matchup itself */
    return (wk.games || []).filter(g => g && g.b && g.id !== M.id && !(us.has(g.a) && us.has(g.b)) && !g.hidden && num(g.a_points) !== null && num(g.b_points) !== null && names.has(g.a) && names.has(g.b))
      .map(g => ({id: g.id, final: g.status === "final", sides: [[g.a, Number(g.a_points)], [g.b, Number(g.b_points)]].sort((x, y) => y[1] - x[1]).map(([id, p]) => ({name: names.get(id), pts: P(p), run: runOfId(id)}))}));
  }
  function drawTicker(){
    const box = $("m-ticker"), t = $("tk-text"), it = tk.items[tk.i]; if (!it) return;
    t.replaceChildren();
    it.sides.forEach((sd, j) => { if (j) t.append(", "); t.append(sd.name + " "); if (sd.run >= 2) t.append(flame(sd.run), " "); t.append(el("b", null, sd.pts)); });
    if (it.final) t.append(" ", el("span", "tkr__st", "Final"));
    /* what a screen reader says is what the line shows, plus where a tap goes: voice control can name it by its words */
    box.removeAttribute("aria-label"); t.append(el("span", "sr", demo ? ". Another matchup in the sample league" : ". Open that matchup"));
    if (demo) box.removeAttribute("href");
    else box.href = "/matchup?id=" + encodeURIComponent(it.id) + "&league=" + encodeURIComponent(M.league.id) + "&week=" + encodeURIComponent(M.week.id);
  }
  function paintTicker(){
    const box = $("m-ticker"), items = tickerItems(), sig = JSON.stringify(items);
    $("tk-kick").textContent = demo ? "Sample league" : "Around the league"; $("tk-kick").classList.toggle("is-sample", demo);      /* on the sample page the label always shows */
    if (sig !== tk.sig){ tk.sig = sig; tk.items = items; if (tk.i >= items.length) tk.i = 0; drawTicker(); }
    /* The line lands a moment after the page. Hold its place so nothing jumps when it does, unless this league had none last time. */
    const key = "exile_tk_" + M.league.id; let held = false;
    if (!demo){ try { const can = !M.hidden && M.week.state !== "next"; if (V){ if (can) localStorage.setItem(key, items.length ? "1" : "0"); } else held = can && localStorage.getItem(key) !== "0"; } catch (_) {} }
    if (held && !items.length){ $("tk-text").replaceChildren(); box.removeAttribute("href"); box.removeAttribute("aria-label"); }
    box.hidden = !items.length && !held;
  }
  function turnTicker(){
    if (tk.items.length < 2 || tk.hold || document.hidden || EX.calm() || $("m-ticker").hidden) return;
    const t = $("tk-text"); t.classList.add("is-out");
    setTimeout(() => { tk.i = (tk.i + 1) % tk.items.length; drawTicker(); t.classList.remove("is-out"); }, 380);
  }

  /* Everything that needs the league view. Called on every paint, and once more when the view lands. */
  function paintFun(){ if (!M) return; paintStreak(); paintTicker(); paintGames(); }

  /* ---------- every matchup in the league this week ----------
     Chips above the scoreboard, yours first. A tap on one, or a swipe on the page, shows that game here: both lineups,
     each pick's chance, the win chance. `pin` is the game on screen once the viewer has moved, so a refresh stays on it. */
  let pin = null, moving = false;
  function gamesNow(){
    if (demo || !M || !V || !Array.isArray(V.weeks)) return [];
    const wk = V.weeks.find(w => w.week === M.week.id); if (!wk) return [];
    const me = V.me && V.me.id, names = new Map();
    (V.members || []).concat(V.table || []).forEach(p => { if (p && p.id && p.name && !names.has(p.id)) names.set(p.id, String(p.name).split(" ")[0]); });
    const list = (wk.games || []).filter(g => g && g.id && names.has(g.a) && (!g.b || names.has(g.b))).map(g => {
      const mine = !!me && (g.a === me || g.b === me), other = mine ? (g.a === me ? g.b : g.a) : null;
      const label = mine ? (other ? "You vs " + names.get(other) : "Your week off") : g.b ? names.get(g.a) + " vs " + names.get(g.b) : names.get(g.a) + ", week off";
      return {id: g.id, mine, label, off: !g.b};
    });
    return list.filter(g => g.mine).concat(list.filter(g => !g.mine && !g.off), list.filter(g => !g.mine && g.off));      /* yours first, then the league's games in its order, a week off last */
  }
  function paintGames(){
    const box = $("m-games"); if (!box) return;             /* an older copy of the page without the row: nothing to paint */
    const list = gamesNow();
    box.hidden = list.length < 2; if (box.hidden) return;
    const sig = JSON.stringify([M.id, list.map(g => [g.id, g.label])]);
    if (box.dataset.sig === sig) return; box.dataset.sig = sig;
    const row = $("mg-list"); row.replaceChildren();
    list.forEach((g, i) => {
      const on = g.id === M.id, b = el("button", "mgames__chip" + (on ? " is-on" : ""), g.label); b.type = "button";
      if (on) b.setAttribute("aria-current", "true");
      b.addEventListener("click", () => go(i));
      row.append(b);
    });
    const on = row.querySelector(".is-on"); if (on) row.scrollLeft = Math.max(0, on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2);
    let seen = true; try { seen = localStorage.getItem("exile_swiped") === "1"; } catch (_) {}
    $("mg-hint").hidden = seen || !("ontouchstart" in window);
  }
  async function go(i){
    const list = gamesNow(), cur = list.findIndex(g => g.id === M.id), g = list[i];
    if (!g || i === cur || moving || demo || !$("m-games")) return;
    moving = true; $("m-games").classList.add("is-busy");
    try {
      const lg = M.league.id, wk = M.week.id;
      const m = await call("league", g.mine ? {action:"matchup", league:lg, week:wk} : {action:"matchup", id:g.id, league:lg, week:wk});
      pin = g.mine ? {own:true, league:lg, week:wk} : {id:g.id, league:lg, week:wk};
      try { history.replaceState(null, "", g.mine ? "/matchup?league=" + encodeURIComponent(lg) : "/matchup?id=" + encodeURIComponent(g.id) + "&league=" + encodeURIComponent(lg) + "&week=" + encodeURIComponent(wk)); } catch (_) {}
      if ($("p-pick").open) $("p-pick").close();
      paint(m);
      if (!EX.calm() && $("m-grid")){ const n = $("m-grid"), c = "is-in-" + (cur < 0 || i > cur ? "l" : "r"); n.classList.remove("is-in-l", "is-in-r"); void n.offsetWidth; n.classList.add(c); setTimeout(() => n.classList.remove(c), 340); }
    } catch (e) { EX.toast(e.message, true); }
    moving = false; $("m-games").classList.remove("is-busy");
  }
  /* the swipe: one finger, mostly sideways, not from the screen's edge (that is the phone's own back gesture), and not inside the chat or the chip row */
  { let sx = 0, sy = 0, st = 0, ok = false; const n = $("m-in");
    n.addEventListener("touchstart", e => {
      const t = e.touches[0];
      ok = e.touches.length === 1 && !!$("m-games") && !$("m-games").hidden && t.clientX > 24 && t.clientX < window.innerWidth - 24 && !(e.target.closest && e.target.closest(".mgames, .chat, input, textarea, select, dialog"));
      sx = t.clientX; sy = t.clientY; st = Date.now();
    }, {passive:true});
    n.addEventListener("touchend", e => {
      if (!ok) return; ok = false;
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 2 || Date.now() - st > 800) return;
      const list = gamesNow(), cur = list.findIndex(g => g.id === M.id);
      try { localStorage.setItem("exile_swiped", "1"); } catch (_) {} if ($("mg-hint")) $("mg-hint").hidden = true;
      go(dx < 0 ? cur + 1 : cur - 1);
    }, {passive:true});
    n.addEventListener("touchcancel", () => { ok = false; }, {passive:true}); }
  let viewAt = 0;
  function loadView(){
    const key = M.league.id + "|" + M.week.id + "|" + M.status;      /* by week, not by game: moving between this week's games does not ask again */
    /* once for a matchup, and again every two minutes while the week is live, so the ticker's scores keep up */
    if (viewFor === key && (demo || M.week.state !== "live" || Date.now() - viewAt < 120000)) return; viewFor = key; viewAt = Date.now();
    if (demo){ V = M.view || null; paintFun(); return; }
    call("league", {action:"league", id: M.league.id}).then(v => { if (v && v.weeks){ V = v; paintFun(); } }).catch(() => {});      /* not in this league, or offline: the page is fine without it */
  }

  function paint(m){
    if (M && (M.id !== m.id || M.me !== m.me)){ sigs.clear(); last = null; lastWin = null; }      /* another matchup: nothing carries over */
    M = m; loadedAt = Date.now();
    $("m-demo").hidden = !demo;
    const lg = $("m-league"); lg.textContent = M.league.name; lg.href = demo ? "#" : "/league?id=" + M.league.id;
    $("m-week").replaceChildren("Week " + M.round, el("span", "sb__of", M.of ? " of " + M.of : ""));
    const st = $("m-state");
    st.className = "sb__state" + (M.status !== "final" && M.week.state === "live" ? " is-live" : "");
    st.textContent = M.status === "final" ? "Final" : M.week.state === "live" ? "Live" : M.week.state === "next" ? "Starts " + dayNY(M.week.start) : M.waiting ? "Waiting on " + M.waiting + " pick" + (M.waiting > 1 ? "s" : "") : "Wrapping up";
    paintScore(); paintSlots(); paintStory(); paintSum(); paintMoment(); paintSpecial(); paintStamp(); logOpen();
    if (demo && !V) V = M.view || null;                       /* the sample league is already here: its line paints with the page */
    paintFun(); setTimeout(loadView, 0); setTimeout(hitPop, 450);
    const rv = M.rivalry || {a:0, b:0}, mine = M.me ? rv[M.me] : 0, theirs = M.me ? rv[M.me === "a" ? "b" : "a"] : 0;
    $("m-foot").textContent = M.me && M.b && (mine || theirs) ? "You are " + mine + "-" + theirs + " against " + who(R()) + " all time." : "";
    $("m-demo-go").hidden = !demo;
    paintTalk();
    $("m-share").hidden = !!M.hidden;                         /* nothing to share while a score is hidden */
    SEND.hidden = !!M.hidden;
    show("m-in"); seats();
    plan();
    if (openPick && $("p-pick").open){ const s = sideOf(openPick.k); const again = s && s.slots.find(x => !x.empty && x.id === openPick.id); if (again) pick(again, openPick.k); }
  }

  /* Whoever runs the league saved me a seat in the Knockout: one strip on top, one tap (chairs.js). Asked once a visit, and not for half an hour when there is none */
  let seated = false; async function seats(){
    if (seated || demo || !M.me) return; seated = true; const user = (sideOf(M.me) || {}).user;
    try { if (Date.now() - Number(localStorage.getItem("exile_chairs_no") || 0) < 18e5) return; const s = (await call("knockout", {action:"load"})).saved || []; if (!s.length) return localStorage.setItem("exile_chairs_no", String(Date.now()));
      if (!window.CHAIRS) await new Promise((ok, no) => { const x = document.createElement("script"); x.src = "/chairs.js"; x.onload = ok; x.onerror = no; document.head.append(x); }); await CHAIRS.ready; CHAIRS.door($("m-chairs"), s, {me:user, strip:true}); } catch (_) {}
  }

  /* The league's special event this week: one line under the scoreboard that opens its own page. */
  function paintSpecial(){
    const box = $("m-special"), sp = M.special; box.hidden = !sp || demo; if (box.hidden) return;
    box.href = specialUrl();
    $("sp-kick").textContent = "Special event";
    const t = $("sp-text"); t.replaceChildren(el("b", null, sp.title || "Special event"));
    t.append(" ", el("span", "tkr__st", sp.status === "final" ? "Final" : sp.locked ? "Locked" : sp.locks_at ? "Locks " + shortNY(sp.locks_at) : ""));
    box.removeAttribute("aria-label"); t.append(el("span", "sr", ". Open the event"));
  }

  /* ---------- when to look again ----------
     Every 25 seconds while a game with a pick on it is on, every 2 minutes for the rest of a live week, and not at all once the
     week is final, on the sample page, or while the tab is hidden. Coming back to the tab always checks at once. */
  const liveNow = () => !!M && M.status !== "final" && ["a", "b"].some(k => { const sd = open2(k); return !!sd && sd.slots.some(x => !x.empty && !x.special && x.status === "locked" && (x.state === "live" || (x.legs || []).some(l => l.live && l.live.state === "in"))); });
  function plan(){
    clearTimeout(timer); timer = null;
    if (demo || !M || document.hidden || M.status === "final") return;
    const ms = liveNow() ? 25000 : M.week.state === "live" ? 120000 : 0;
    if (ms) timer = setTimeout(() => load(), ms);
  }

  function none(h){
    const list = $("m-none-leagues"); list.replaceChildren();
    if (h.leagues.length){
      const waitingToStart = h.leagues.some(l => l.status === "open");
      $("m-none-d").textContent = waitingToStart ? "Your league has not started yet. Your lineup is open now. What is in it counts if the season starts this week." : "No matchup this week. If your season starts next week, your lineup is already open.";
      $("m-none-new").hidden = true; $("m-none-fill").className = "btn";
      h.leagues.forEach(l => { const li = el("li"), a = el("a", "glass", null); a.href = "/league?id=" + l.id; a.append(el("b", null, l.name), el("small", null, l.players + " player" + (l.players === 1 ? "" : "s") + (l.status === "open" ? ", waiting to start" : l.status === "done" ? ", season over" : ""))); li.append(a); list.append(li); });
    }
    show("m-none");
  }

  async function load(first){
    try {
      if (demo){                                             /* the made up matchup is its own small file, fetched only for the sample page */
        if (!window.EXILE_DEMO) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/demo.js"; s.onload = ok; s.onerror = () => no(new Error("The sample did not load. Check your connection and try again.")); document.head.append(s); });
        return paint(window.EXILE_DEMO());
      }
      if (!(await EX.token())) return show("m-out");
      let m; const was = pin;
      /* A late join rebuilds the schedule and matchups get new ids. A link carries the league and the week too, to fall back on. */
      const byWeek = () => call("league", {action:"matchup", league:EX.q.get("league"), week:EX.q.get("week") || undefined});
      if (pin) m = await call("league", pin.own ? {action:"matchup", league:pin.league, week:pin.week} : {action:"matchup", id:pin.id, league:pin.league, week:pin.week});      /* the game the viewer moved to */
      else if (M && !EX.q.get("id") && !EX.q.get("league")) m = await call("league", {action:"matchup", league:M.league.id, week:M.week.id});      /* a refresh asks for this matchup only */
      else if (EX.q.get("id")){ try { m = await call("league", {action:"matchup", id:Number(EX.q.get("id"))}); } catch (e) { if (e.status === 404 && EX.q.get("league")) m = await byWeek(); else throw e; } }
      else if (EX.q.get("league")){
        try { m = await byWeek(); }
        catch (e) {                                           /* no game this week in that league (the season starts next week): open the next one it has */
          if (e.status !== 404 || EX.q.get("week")) throw e;
          const v = await call("league", {action:"league", id:EX.q.get("league")});
          if (!v.my_matchup) return none({leagues:[{id:v.league.id, name:v.league.name, status:v.league.status, players:v.members.length}], me:v.me});
          m = await call("league", {action:"matchup", id:v.my_matchup});
        }
      }
      else { const h = await call("league", {action:"home"}); if (!h.matchup) return none(h); m = h.matchup; }
      if (pin !== was) return;                               /* the viewer moved to another game while this was on its way: that game is on screen, and it plans its own refresh */
      paint(m);
    } catch (e) {
      if (e.status === 401) return show("m-out");
      if (!first && M){ plan(); return; }             /* a failed refresh keeps the last good view, and tries again later */
      $("m-oops-d").textContent = EX.why(e); show("m-oops");
    }
  }

  $("m-login").href = "/account?in=1&next=" + encodeURIComponent(location.pathname + location.search);
  $("m-reload").addEventListener("click", () => { show("m-wait"); load(true); });
  $("sb-score").addEventListener("click", () => $("p-sum").showModal());
  $("p-pick").addEventListener("close", () => { openPick = null; });
  ["p-pick", "p-sum"].forEach(id => $(id).addEventListener("close", () => setTimeout(hitPop, 250)));
  /* The private chat with this week's opponent: only the two of them can read it (the server checks). It is built once for
     each opponent and then left alone, so what is being typed stays. Under it, the way to the league chat with its unread count. */
  function paintTalk(){
    const o = M.me && M.b ? sideOf(M.me === "a" ? "b" : "a") : null, them = o && o.user, on = !!them && !demo && !!EX.chat;
    $("m-talk").hidden = !on;
    if (!on){ if (talk){ talk.stop(); talk = null; talkKey = ""; } return; }
    const key = M.league.id + ":" + them.id, first = String(them.name || "your opponent").split(" ")[0];
    $("m-talk-t").textContent = "You and " + first;
    $("m-lchat").href = "/league?id=" + encodeURIComponent(M.league.id) + "#chat";
    if (talkKey !== key){
      if (talk) talk.stop();
      talkKey = key; talk = EX.chat($("m-chat"), {league: M.league.id, withId: them.id, withName: first});
      clearInterval(headsT); heads(); headsT = setInterval(heads, 60000);
    }
  }
  async function heads(){
    if (document.hidden || !M || demo) return;
    try {
      const h = await EX.chatHeads(M.league.id), a = $("m-lchat"), n = Number(h && h.league) || 0;
      a.replaceChildren(document.createTextNode("League chat"));
      if (n > 0){ const b = el("span", "chatwho__n", String(n)); b.setAttribute("aria-label", n + " new"); a.append(b); }
    } catch (_) {}
  }
  /* the two tabs: a tap, or the arrow keys */
  [["tab-l", "l"], ["tab-r", "r"]].forEach(([id, side]) => {
    $(id).addEventListener("click", () => setTab(side));
    $(id).addEventListener("keydown", e => { const to = e.key === "ArrowRight" || e.key === "End" ? "r" : e.key === "ArrowLeft" || e.key === "Home" ? "l" : ""; if (to){ e.preventDefault(); setTab(to, true); } });
  });
  { const box = $("m-ticker"), hold = on => () => { tk.hold = on; };
    box.addEventListener("mouseenter", hold(true)); box.addEventListener("mouseleave", hold(false)); box.addEventListener("focus", hold(true)); box.addEventListener("blur", hold(false)); }
  setInterval(turnTicker, 6000);
  /* ---------- send to the group chat ----------
     The week as a few squares, the way a word game is shared: green for a hit, yellow for a close miss (40 points or more),
     red for a miss, white for a pick that is still open. Points only. Never a pick's name, a price or a stake. */
  const SQ = {hit:"\u{1F7E9}", near:"\u{1F7E8}", miss:"\u{1F7E5}", open:"\u2B1C"};
  function shareText(){
    const k = M.me || "a", s = sideOf(k), o = sideOf(other(k));
    if (!s || veiled(s)) return "";
    const lines = ["Exile, " + M.league.name + " week " + M.round];
    s.slots.forEach(x => {
      if (x.empty){ lines.push(SQ.open + " " + (x.veiled ? "locked in" : x.open ? "open" : typeof x.par === "number" ? "skipped, " + P(x.par) : "no pick")); return; }
      if (x.counts === false) return;
      const gone = x.status === "lost" || dead(x);
      const sq = x.status === "won" ? SQ.hit : gone || x.status === "push" ? (Number(x.points) >= 40 ? SQ.near : SQ.miss) : SQ.open;
      lines.push(sq + " " + (x.status === "locked" && !gone ? (x.state === "live" ? "live" : "set") : P(x.points)));
    });
    lines.push((M.me ? "Me" : first(k)) + " " + P(s.points) + " of " + outOf() + (o && !veiled(o) ? ", " + first(other(k)) + " " + P(o.points) : ""));
    if (o && M.status === "final") lines.push(M.winner ? "Final. " + (M.winner === M.a.user.id ? first("a") : first("b")) + " takes the week." : "Final. A tie.");
    return lines.join("\n");
  }
  const sendWeek = () => { const text = M && !M.hidden ? shareText() : ""; if (text) EX.share({title:"Exile", text, url: muUrl()}); };
  $("m-share").addEventListener("click", sendWeek);
  $("m-send").addEventListener("click", sendWeek);
  $("m-lockin").addEventListener("click", () => EX.lockIn(M && M.week && M.week.deadline, () => load(), parOn() && M.me && sideOf(M.me) ? {par: M.par, picks: num(sideOf(M.me).picks) || 0} : null));
  $("wc-how").addEventListener("click", () => EX.popup("How this is worked out", winNotes()));
  $("m-stamp").addEventListener("click", () => EX.popup("Live scores", ["Exile reads the games every 2 minutes while they are on.", "This page checks again about every 25 seconds while one of these picks is live, and every time you come back to it."]));
  $("mo-send").addEventListener("click", () => { if (moment) EX.share({title:"Exile", text: moment.text, url: muUrl()}); });
  setInterval(paintStamp, 20000);
  document.addEventListener("visibilitychange", () => { if (document.hidden){ clearTimeout(timer); timer = null; } else if (M && !demo) load(); });
  load(true);
})();
