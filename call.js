/* Call it: the game you play on your phone while the game is on TV. NFL: every time a team gets the ball you say how the drive ends. NBA: who wins the next three minutes.
   No live game? Then a close one that is over plays its last minutes again, and you call every play before it comes.
   The feed is a few seconds to half a minute behind the TV, may skip plays and takes things back. So the first half of this file only reads it: pure functions, no page, all in window.CALL,
   and a call the feed can not decide is void. The second half is the page. Calls live on this device, one night at a time. */
(function(){
  "use strict";
  const R = {};

  /* ---------- reading the feed ---------- */
  const num = v => typeof v === "number" && isFinite(v) ? v : 0, STICK = R.STICK = 30e3;
  /* "8:23 3rd" is the third quarter with 503 seconds left. brk: nobody is playing (halftime, end of a quarter, final) */
  R.at = c => {
    const w = String(c || ""), o = /(\d)?OT/.exec(w), q = o ? 4 + Number(o[1] || 1) : /1st/.test(w) ? 1 : /2nd/.test(w) ? 2 : /3rd/.test(w) ? 3 : /4th/.test(w) ? 4 : 0;
    if (/half/i.test(w)) return {q:2, s:0, brk:true}; if (/^(end|final)/i.test(w)) return {q:q || 4, s:0, brk:true};
    const m = /^(?:(\d+):)?(\d+(?:\.\d+)?)\s/.exec(w); return m && q ? {q, s:Number(m[1] || 0) * 60 + Number(m[2])} : null;
  };
  /* The plays, oldest first, without the empty ones */
  R.tidy = plays => (plays || []).slice().reverse().map(p => { const w = p && R.at(p.clock); return w && p.text ? {q:w.q, s:w.s, t:p.t || "", text:String(p.text), a:num(p.a), h:num(p.h), score:!!p.score} : null; }).filter(Boolean);
  const loose = p => p.q + "|" + p.s + "|" + p.t, full = p => loose(p) + "|" + p.text, where = (log, f, p) => { const k = f(p); for (let i = log.length - 1; i >= 0; i--) if (!log[i].gap && f(log[i]) === k) return i; return -1; };
  const later = (p, q) => p.q !== q.q ? p.q > q.q : p.s < q.s;
  /* Only the last 15 plays come each time. Lay them over what we already have: the newest word wins (the feed corrects itself), and a hole between the two is marked as a hole. */
  R.join = (log, win) => {
    if (!win.length) return log; if (!log.length) return win.slice();
    for (const f of [full, loose]) for (let j = 0; j < win.length; j++){ const i = where(log, f, win[j]); if (i >= 0) return log.slice(0, Math.max(0, i - j)).concat(win).slice(-160); }
    return later(win[win.length - 1], log.filter(p => !p.gap).pop() || {q:0, s:0}) ? log.concat([{gap:true}], win).slice(-160) : log;
  };
  /* An answer that is older than the last one we saw: all of it is known, and we know more */
  R.behind = (log, win) => { if (!win.length || !log.length) return false; const i = where(log, full, win[win.length - 1]); return i >= 0 && i < log.length - 1; };

  /* What kind of play it is. dead: a flag took it back, so it never happened. */
  R.kind = p => { const t = p.text; return /No play\.|does not count/i.test(t) || /^(timeout|end of|two.minute|official)/i.test(t) ? "dead" : / kicks (onside )?-?\d+ yards?| kicks onside/i.test(t) ? "kick" : /\bpunts?\b/i.test(t) ? "punt" : /field goal/i.test(t) ? "fg" : /^(the )?(extra point|two point)/i.test(t) ? "try" : /^Flag on/.test(t) && !/touchdown|safety/i.test(t) ? "flag" : "play"; };
  /* Did this play end the drive, how, and who has the ball next? g: {a, h}, the two teams. was: the play before, for the score. */
  R.end = (p, was, g) => {
    const k = R.kind(p), me = p.t, op = me === g.a ? g.h : g.a, t = p.text.split(/ Flag on /)[0]; if (/dead|flag|try/.test(k)) return null;
    const up = was ? (me === g.a ? p.a - was.a : p.h - was.h) : 0, down = was ? (me === g.a ? p.h - was.h : p.a - was.a) : 0, all = [...t.matchAll(/recovered by [^()]*\(([A-Z]{2,4})\)/gi)].map(m => m[1]), got = all[all.length - 1] || "", td = /touchdown!/i.test(t), pick = /intercepted/i.test(t), E = (out, why, next) => ({out, why, next:next || op});
    if (k === "kick"){ if (down >= 6 || (td && got !== me && up < 6)) return E("td", "return", me); if (up >= 6) return E("to", "kick", op); return got === me ? E(/onside/i.test(t) ? "none" : "to", "kick", me) : null; }      /* here op is who gets the kick, and the drive is theirs */
    if (up >= 6) return E("td", "");
    if (k === "fg") return up === 3 || /field goal is good/i.test(t) ? E("fg", "") : E("to", /blocked/i.test(t) ? "block" : "miss", down >= 6 ? me : op);
    if (k === "punt") return /blocked/i.test(t) ? E("to", "blockp", down >= 6 ? me : op) : E("punt", down >= 6 ? "house" : got === me ? "muff" : "", down >= 6 || got === me ? me : op);
    if (down >= 6) return E("to", pick ? "pick6" : "fum6", me); if (down === 2 || /\bsafety\b/i.test(t)) return E("to", "safety"); if (up === 3) return E("fg", "");
    if (td) return pick || got === op ? E("to", pick ? "pick6" : "fum6", me) : E("td", "");
    if (pick) return E("to", "pick", got === me ? me : op); if (got === op) return E("to", "fum"); return got === me && all.includes(op) ? E("to", "fum", me) : null;
  };
  R.id = p => [p.q, Math.round(p.s), p.t, R.kind(p)[0]].join(".");
  const half = q => q < 3 ? 1 : q < 5 ? 2 : 3;
  /* Every drive we can see, oldest first. The last one is the drive that is on, or the one about to start (n: 0). Its key is the play that ended the drive before it, so it keeps its name when texts are corrected.
     out: td, fg, punt, to, clock (the half ran out), none (they never got the ball), gap (we missed something), null (still going). sure: a play came after it. cut: we did not see its start. */
  R.drives = (log, g, o) => {
    const D = []; let c = null, was = null, last = null, shutd = null; o = o || {};
    const fresh = (t, key, p, cut) => { c = {t, key, n:0, q:p.q, s:p.s, half:half(p.q), plays:[], out:null, why:"", sure:false, cut:!!cut}; D.push(c); }, shut = (out, why) => { c.out = out; c.why = why || ""; shutd = c; };
    log.forEach((p, i) => {
      if (p.gap){ if (c && !c.out){ shut("gap"); c.sure = true; } c = was = last = null; return; }
      const k = R.kind(p); if (c && !c.out && c.half !== half(p.q)){ shut("clock"); c.sure = true; c = null; }
      if (k === "dead" || !p.t) return; if (shutd) shutd.sure = true;
      const op = p.t === g.a ? g.h : g.a, first = !last;
      if (k === "kick"){
        if (c && c.n){ const e = guess(c.t, was, p, g); shut(e || "gap"); c.sure = true; c = null; }
        if (!c) fresh(op, "k" + R.id(p), p); else c.t = op;
        const e = R.end(p, was, g); was = last = p; if (e){ shut(e.out, e.why); fresh(e.next, "a" + R.id(p), p); } return;
      }
      if (c && c.t !== p.t){ if (!c.n) shut("none"); else { const e = guess(c.t, was, p, g); shut(e || "to", e ? "" : "downs"); } c.sure = true; fresh(p.t, "a" + R.id(last), p); }
      if (!c) fresh(p.t, (first ? "s" : "a") + R.id(last || p), p, first);
      if (k !== "flag" && k !== "try"){ c.n++; c.plays.push(p); }
      const e = R.end(p, was, g); was = p; if (k !== "flag") last = p; if (e){ shut(e.out, e.why); fresh(e.next, "a" + R.id(p), p); }
    });
    if (c && !c.out && (o.over || c.half < (o.half || 0))) shut("clock");      /* not sure: the header may be a play ahead */
    return D;
  };
  /* The ball changed hands and no play said why. The score may still tell. */
  function guess(t, a, b, g){ if (!a || b.score) return null; const A = b.a - a.a, H = b.h - a.h, up = t === g.a ? A : H, down = t === g.a ? H : A; return up >= 6 ? "td" : up === 3 ? "fg" : down > 0 ? "to" : null; }
  /* Where the ball is: 0 is the away goal line, 100 the home one */
  R.yard = (t, n, g) => Number(n) === 50 || !t ? 50 : t === g.h ? 100 - Number(n) : Number(n);
  R.spot = (spot, poss, g) => { const m = /(\d(?:st|nd|rd|th)) and (\w+) at (?:(?:the )?(50)|([A-Z]{2,4}) (\d{1,2}))/i.exec(spot || ""); if (!m || !poss) return null; const x = m[3] ? 50 : R.yard(m[4], m[5], g), dir = poss === g.h ? -1 : 1, goal = /goal/i.test(m[2]); return {t:poss, x, dir, down:m[1], to:goal ? (dir > 0 ? 100 : 0) : Math.max(0, Math.min(100, x + dir * Number(m[2])))}; };
  /* One play as a line on the field, or null when it did not move */
  R.step = (p, g) => {
    const dir = p.t === g.h ? -1 : 1, t = p.text.split(/ Flag on /)[0]; if (R.kind(p) !== "play" || /incomplete/.test(t)) return null;
    const cut = t.split(/, intercepted|\. Fumbles|\. Two point/)[0], all = [...cut.matchAll(/(?:to|at) (?:(?:the )?(50)|([A-Z]{2,4}) (\d{1,2}))\b/g)], m = all[all.length - 1], y = /for (\d+) yards?/.exec(cut), lost = /loss of (\d+)|(\d+) yards? lost/.exec(cut), gain = lost ? -Number(lost[1] || lost[2]) : y ? Number(y[1]) : 0, td = /touchdown!/i.test(cut) && !/intercepted/.test(t), x2 = td ? (dir > 0 ? 100 : 0) : m ? (m[1] ? 50 : R.yard(m[2], m[3], g)) : null;
    return x2 === null ? null : {x1:Math.max(0, Math.min(100, x2 - dir * gain)), x2, air:/throws/.test(t), td, gain};
  };
  /* Can you still call this drive? Three plays or midfield and it is shut. A short field stays open until the first snap. */
  R.state = (D, d) => {
    const g = d.game, G = {a:g.away.t, h:g.home.t}, c = D[D.length - 1], w = R.at(g.clock); if (g.state === "post") return {k:"over"}; if (g.state !== "in" || !c || c.out || (w && w.brk && (w.q === 2 || w.q > 3))) return {k:"wait", half:!!(w && w.brk && w.q === 2)};
    const m = c.n && d.drive && d.drive.t === c.t ? /^(\d+) play/.exec(d.drive.text || "") : null, n = Math.max(c.n, m ? Number(m[1]) : 0), b = R.spot(g.spot, g.poss, G), st = c.plays.map(p => R.step(p, G)).filter(Boolean).pop(), dir = c.t === G.h ? -1 : 1, x = b && b.t === c.t ? b.x : st ? st.x2 : null, past = n > 0 && x !== null && (dir > 0 ? x > 50 : x < 50);
    return {k:c.cut || n >= 3 || past ? "shut" : "open", t:c.t, key:c.key, n, past, drive:c};
  };
  /* How a call came out, or null: not yet */
  R.settle = (call, D) => {
    const V = (why, sure) => ({out:"void", why, sure:sure !== false}); let d = D.find(x => x.key === call.key && x.t === call.t) || D.find(x => x.key === call.key) || D.find(x => x.t === call.t && x.q === call.q && Math.abs(x.s - call.s) <= 20 && !x.cut);
    if (!d) return D.length && (D[0].q > call.q || (D[0].q === call.q && D[0].s < call.s)) ? V("gap") : D.some(x => x.cut || x.out === "gap") ? V("gap") : null;
    if (d.t !== call.t) return V("none"); if (!d.out) return null; if (/gap|clock|none/.test(d.out)) return V(d.out, d.out !== "clock" || d.sure);
    const end = d.plays[d.plays.length - 1], xp = end && /extra point is|two point try/i.test(end.text); return {out:d.out, why:d.why, sure:d.sure || d.out === "punt" || d.out === "fg" || /miss|block/.test(d.why) || (d.out === "td" && !!xp)};      /* a touchdown or a turnover can be taken back on review: wait for the next play or a second look */
  };

  /* ---------- the NBA: blocks of three minutes, 16 of them, then overtime ---------- */
  R.e = p => p.q < 5 ? (p.q - 1) * 720 + 720 - p.s : 2880 + (p.q - 5) * 300 + 300 - p.s;
  R.block = i => i < 16 ? {i, from:i * 180, to:i * 180 + 180, q:Math.floor(i / 4) + 1} : {i, from:2880 + (i - 16) * 300, to:3180 + (i - 16) * 300, q:i - 11};
  R.blockAt = e => e < 2880 ? Math.floor(e / 180) : 16 + Math.floor((e - 2880) / 300);
  /* The score at a moment of the game. "wait": not there yet. "lost": the feed skipped it. */
  R.scoreAt = (log, E, d) => {
    if (E <= 0) return {a:0, h:0}; const per = d.periods || [], q = E < 2881 ? E / 720 : 4 + (E - 2880) / 300, w = R.at(d.game.clock);
    if (q === Math.floor(q) && (per.length > q || (per.length === q && (d.game.state === "post" || (w && w.brk && w.q === q))))) return per.slice(0, q).reduce((s, p) => ({a:s.a + num(p.a), h:s.h + num(p.h)}), {a:0, h:0});
    const L = log.filter(p => p.gap || p.text); let i = -1; L.forEach((p, k) => { if (!p.gap && R.e(p) <= E) i = k; }); const nx = L.slice(i + 1).find(p => !p.gap); if (!nx) return i < 0 && !L.length ? "wait" : d.game.state === "post" ? "lost" : "wait";
    if (i >= 0 && !L[i + 1].gap) return {a:L[i].a, h:L[i].h}; if (i >= 0 && !nx.score && nx.a === L[i].a && nx.h === L[i].h) return {a:nx.a, h:nx.h}; return "lost";
  };
  R.stretch = (log, i, d) => { const b = R.block(i), x = R.scoreAt(log, b.from, d), y = R.scoreAt(log, b.to, d); if (x === "lost" || y === "lost") return {lost:true}; if (x === "wait") return null; const now = y === "wait", L = log.filter(p => !p.gap).pop() || {a:0, h:0}, z = now ? {a:Math.max(num(d.game.away.score), L.a), h:Math.max(num(d.game.home.score), L.h)} : y, a = z.a - x.a, h = z.h - x.h; return {a, h, sum:a + h, live:now, win:a > h ? "a" : h > a ? "h" : "even"}; };
  /* How far the game is, from the header or the plays, whichever is further */
  R.clock = (log, d) => { const w = R.at(d.game.clock), p = log.filter(x => !x.gap).pop(); return Math.max(w ? R.e(w) : 0, p ? R.e(p) : 0); };
  R.open = (log, d) => { const e = R.clock(log, d), i = R.blockAt(e), b = R.block(i), w = R.at(d.game.clock); if (d.game.state !== "in") return null; if (e - b.from < 45 || (w && w.brk && e === b.from)) return {i, late:e > b.from ? 1 : 0}; const n = i + 1; return n === 16 || n > 16 ? null : {i:n, late:0}; };
  R.line = total => total ? Math.round(total / 16) : 14;
  R.settleNba = (call, log, d) => { const r = R.stretch(log, call.i, d); if (!r || r.live) return null; if (r.lost) return {out:"void", why:"gap", sure:true}; return {out:call.kind === "win" ? r.win : r.sum >= call.line ? "more" : "less", why:"", a:r.a, h:r.h, sure:true}; };

  /* One look at the feed. mem: what we knew. Gives back what we know now and which calls are done. A call that is not 30 seconds old when the drive ends does not count: the TV was faster than us. */
  R.look = (mem, d, now, calls, lg) => {
    const g = {a:d.game.away.t, h:d.game.home.t}, win = R.tidy(d.plays), w = R.at(d.game.clock), old = (mem && mem.log) || [], stale = R.behind(old, win) && !(mem && mem.stale), log = stale ? old : R.join(old, win), out = {log, stale, maybe:{}, D:null, done:[]};
    if (lg === "nfl") out.D = R.drives(log, g, {over:d.game.state === "post", half:w ? half(w.q) + (w.brk && w.q !== 1 && w.q !== 3 ? .5 : 0) : 0});
    calls.forEach(c => {
      const r = lg === "nfl" ? R.settle(c, out.D) : R.settleNba(c, log, d); if (!r) return; const sig = r.out + r.why;
      if (!r.sure && !(mem && mem.maybe && mem.maybe[c.id] === sig)){ out.maybe[c.id] = sig; return; }
      if (c.out){ if (r.out !== "void" && r.out !== c.out && (c.out !== "void" || c.why === "clock")) out.done.push(Object.assign({id:c.id, fix:true}, r)); return; }
      out.done.push(Object.assign({id:c.id}, lg === "nfl" && r.out !== "void" && now - c.at < STICK ? {out:"void", why:"fast"} : r));
    }); return out;
  };

  /* ---------- the points ---------- */
  R.PTS = {punt:2, td:3, to:4, fg:5, a:2, h:2, even:6, more:1, less:1};      /* fixed, the rare ones pay more */
  R.worth = (pick, late) => Math.max(1, R.PTS[pick] - (late || 0));          /* every play you wait costs a point */
  R.fold = calls => { let run = 0, best = 0, pts = 0, right = 0, wrong = 0; const list = calls.filter(c => c.out).sort((a, b) => a.done - b.done).map(c => { if (c.out === "void") return Object.assign({}, c, {got:0, run}); const ok = c.out === c.pick; run = ok ? run + 1 : 0; const x = run >= 5 ? 3 : run >= 3 ? 2 : 1, got = ok ? R.worth(c.pick, c.late) * x : 0; pts += got; ok ? right++ : wrong++; best = Math.max(best, run); return Object.assign({}, c, {ok, got, x, run}); }); return {list, run, best, pts, right, wrong, of:right + wrong}; };

  /* ---------- a finish, play by play: what each play counts as. null: nothing to call, it is only shown ---------- */
  R.word = (p, was, g, lg) => {
    const t = p.text;
    if (lg === "nfl"){ const k = R.kind(p); if (/dead|flag|try|kick|punt/.test(k) || /kneels|spikes/.test(t)) return null; const e = R.end(p, was, g); return e ? (e.out === "to" ? "turn" : "score") : /throws|sacked|scrambles/.test(t) ? (/scrambles/.test(t) ? "run" : "pass") : /runs|goes to/.test(t) ? "run" : null; }
    if (/free throw/.test(t)) return /makes/.test(t) ? "make" : "miss"; if (/turnover|steals|bad pass|traveling/i.test(t)) return "turn"; if (/ foul\b|charge/i.test(t)) return "foul"; return / makes /.test(t) ? "make" : / misses | blocks /.test(t) ? "miss" : null;
  };
  if (typeof window === "undefined"){ globalThis.CALL = R; return; } window.CALL = R;
  if (!document.getElementById("ct")) return;

  /* ---------- the things you tap, drawn here ---------- */
  const {h, btn, ico} = AR, {$, el} = EX, root = $("ct"), NS = "http://www.w3.org/2000/svg", K0 = "#0A1440", clamp = (v, a, b) => Math.max(a, Math.min(b, v)), still = () => AR.CALM.matches;
  const svg = (box, cls, html) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", box); s.setAttribute("class", cls || ""); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.innerHTML = html; return s; };      /* only ever our own drawings */
  const line = (d, w, c, x) => `<path d="${d}" fill="none" stroke="${c || K0}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x ? " " + x : ""}/>`, shape = (d, f, w) => `<path d="${d}" fill="${f}" stroke="${K0}" stroke-width="${w || 5}" stroke-linejoin="round"/>`;
  const egg = (x, y, r, s) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${shape("M-32 0C-20 -25 20 -25 32 0 20 25 -20 25 -32 0Z", "#B9652F", 6)}<path d="M-25 -5C-14 -19 10 -20 20 -11 8 -14 -12 -12 -25 -5Z" fill="#F0A56B"/><path d="M-20 -13.500C-17 -5 -17 5 -20 13.500M20 -13.500C17 -5 17 5 20 13.500" fill="none" stroke="#fff" stroke-width="5"/>${line("M-9 -2H9M-6 -6.500V2.500M0 -6.500V2.500M6 -6.500V2.500", 3.2, "#fff")}</g>`;
  const orb = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="24" fill="#F5822E" stroke="${K0}" stroke-width="6"/><path d="M-16 -8C-12 -18 0 -21 8 -18 0 -16 -10 -13 -16 -8Z" fill="#FFC591"/>${line("M-23 2C-8 -3 8 -3 23 2M2 -23C-3 -8 -3 8 2 23M-17 -16C-6 -8 -6 9 -15 18M18 -15C8 -6 8 8 17 17", 3)}</g>`;
  const turn = mid => { const a = line("M22 62C20 38 40 20 64 22", 21) + shape("M62 4L92 24 60 44Z", "#EAF0FF", 6) + line("M22 62C20 38 40 20 64 22", 10, "#EAF0FF") + line("M60 22H68", 10, "#EAF0FF"); return a + `<g transform="rotate(180 60 60)">${a}</g>` + mid; }, sleeve = "M42 78L25 62V24M78 78L95 62V24";
  const DRAW = {
    td:() => line(sleeve, 24) + line(sleeve, 14, "#fff") + `<path d="${sleeve}" fill="none" stroke="${K0}" stroke-width="14" stroke-dasharray="5 7"/>` + `<circle cx="25" cy="17" r="10" fill="#8EA4FF" stroke="${K0}" stroke-width="5"/><circle cx="95" cy="17" r="10" fill="#8EA4FF" stroke="${K0}" stroke-width="5"/>` + shape("M36 118V84Q36 70 50 70H70Q84 70 84 84V118Z", "#fff") + line("M48 73V116M60 71V116M72 73V116", 6) + `<circle cx="60" cy="48" r="19" fill="#8EA4FF" stroke="${K0}" stroke-width="5"/>` + shape("M40 45C40 22 80 22 80 45Z", "#fff") + line("M58 45H90", 7) + `<circle cx="54" cy="53" r="3" fill="${K0}"/><circle cx="68" cy="53" r="3" fill="${K0}"/>` + line("M54 60Q61 66 68 60", 3),
    fg:() => line("M22 14V60Q22 70 32 70H88Q98 70 98 60V14M60 70V114", 18) + line("M22 14V60Q22 70 32 70H88Q98 70 98 60V14M60 70V114", 9, "#FFD25E") + line("M20.500 16V58M96.500 16V58", 2.600, "#FFF3BF") + line("M52 62L56 54M66 62L64 53", 4, "#fff") + egg(60, 32, -24, .82),
    punt:() => shape("M12 24L42 15L54 58L28 68Z", "#3C57F3") + line("M18 38L46 29M21 48L49 39", 6, "#fff") + shape("M27 66L53 56C60 66 74 67 86 63 99 60 107 71 101 81L44 102C32 105 24 96 25 82Z", "#fff") + line("M44 102L101 81", 8) + line("M52 104l3 7M68 98l3 7M84 92l3 7", 7) + line("M62 66l5 8M71 67l4 8", 4, "#3C57F3") + egg(93, 25, -42, .72) + line("M74 44l-7 6M88 50l-3 6", 4.500, "#fff"),
    to:() => turn(egg(60, 60, -35, .74)), turn:lg => turn(lg === "nba" ? orb(60, 60, .8) : egg(60, 60, -35, .74)),
    run:() => line("M10 44H40M4 62H34M14 80H42", 15) + line("M10 44H40M4 62H34M14 80H42", 7, "#EAF0FF") + egg(76, 62, -10, 1.14),
    pass:() => line("M10 100C16 58 38 34 66 30", 14) + line("M10 100C16 58 38 34 66 30", 6, "#EAF0FF", 'stroke-dasharray="1 13"') + egg(82, 40, -16, 1.02),
    score:() => DRAW.td(),
    make:() => orb(60, 30, 1) + shape("M30 68L40 106 60 112 80 106 90 68Z", "rgba(255,255,255,.28)", 5) + line("M42 70L52 108M60 72V110M78 70L68 108M34 86L86 86M38 98H82", 3.500, "#fff") + `<ellipse cx="60" cy="66" rx="36" ry="10" fill="none" stroke="${K0}" stroke-width="16"/><ellipse cx="60" cy="66" rx="36" ry="10" fill="none" stroke="#FF7A2E" stroke-width="7"/>` + `<path d="M36 40A24 24 0 0 0 84 40V54H36Z" fill="none"/>`,
    miss:() => shape("M12 78L20 108 40 112 60 108 68 78Z", "rgba(255,255,255,.28)", 5) + line("M24 80L32 110M40 82V112M56 80L48 110M16 94H64", 3.500, "#fff") + `<ellipse cx="40" cy="76" rx="32" ry="9" fill="none" stroke="${K0}" stroke-width="16"/><ellipse cx="40" cy="76" rx="32" ry="9" fill="none" stroke="#FF7A2E" stroke-width="7"/>` + line("M56 66C58 48 66 40 72 38", 4.500, "#fff", 'stroke-dasharray="1 9"') + orb(88, 32, .96),
    even:() => [36, 68].map(y => `<rect x="20" y="${y}" width="80" height="21" rx="8" fill="#EAF0FF" stroke="${K0}" stroke-width="6"/>`).join(""), more:() => shape("M60 8L106 58H82V110H38V58H14Z", "#EAF0FF", 6) + line("M60 20L30 53", 4, "#fff"), less:() => `<g transform="rotate(180 60 60)">${shape("M60 8L106 58H82V110H38V58H14Z", "#EAF0FF", 6)}</g>`,
  };
  const pic = (k, lg, t) => k === "foul" ? ART.whistle() : (k === "a" || k === "h") && t ? ART.mark(t, lg, k === "h") : svg("0 0 120 120", "th th--" + k, (DRAW[k] || DRAW.to)(lg));
  const HUE = {td:["#9467FF", "#4A21BE"], fg:["#F79A35", "#9C4305"], punt:["#2FA9F7", "#0D50AE"], to:["#E64DA6", "#86145C"], run:["#2FA9F7", "#0D50AE"], pass:["#9467FF", "#4A21BE"], score:["#F79A35", "#9C4305"], turn:["#E64DA6", "#86145C"], make:["#F79A35", "#9C4305"], miss:["#2FA9F7", "#0D50AE"], foul:["#9467FF", "#4A21BE"], even:["#2FA9F7", "#0D50AE"], more:["#9467FF", "#4A21BE"], less:["#E64DA6", "#86145C"]};
  const NAME = {td:"Touchdown", fg:"Field goal", punt:"Punt", to:"Turnover", run:"Run", pass:"Pass", score:"Score", turn:"Turnover", make:"Makes it", miss:"Misses", foul:"Foul", even:"Even", more:"More", less:"Less"};
  const T = (t, lg) => ART.team(t, lg);

  /* one fat button. o: {k, label, pts, lg, t, small} */
  function tile(o, fn){
    const b = btn("", "cb cb--" + o.k, () => fn(o.k, b)), c = o.t ? [T(o.t, o.lg).c1, "color-mix(in srgb," + T(o.t, o.lg).c1 + " 45%,#0A1440)"] : HUE[o.k]; b.style.setProperty("--t1", c[0]); b.style.setProperty("--t2", c[1]); b.dataset.k = o.k;
    b.append(h("span", "cb__p", pic(o.k, o.lg, o.t)), h("span", "cb__t", el("b", null, o.label), o.small ? el("small", null, o.small) : null), o.pts ? el("span", "cb__n n", "+" + o.pts) : "", h("span", "cb__ok", ico("check"))); b.setAttribute("aria-label", o.label + (o.small ? " " + o.small : "") + (o.pts ? ", " + AR.plural(o.pts, "point") : "")); b.setAttribute("aria-pressed", "false"); return b;
  }
  function mark(box, k, shut){ box.classList.toggle("is-on", !!k); box.classList.toggle("is-shut", !!shut); box.querySelectorAll(".cb").forEach(b => { b.setAttribute("aria-pressed", String(b.dataset.k === k)); b.disabled = !!shut; }); }

  /* ---------- the stage: the stands, the score, and the field from the sideline seat (or the court) ---------- */
  const X = (y, v) => 600 + (y - 60) * 10 * (.78 + .22 * v), Y = v => 156 + 370 * v, MID = .444, at = (y, v) => X(y, v).toFixed(1) + " " + Y(v).toFixed(1), quad = (a, b) => "M" + at(a, 0) + "L" + at(b, 0) + "L" + at(b, 1) + "L" + at(a, 1) + "Z";
  function turf(A, B){
    let o = '<defs><linearGradient id="ct-turf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2440D8"/><stop offset="1" stop-color="#1A30BC"/></linearGradient></defs><path d="' + quad(-1.500, 121.500) + '" fill="#DCE6FF" opacity=".85"/><path d="' + quad(0, 120) + '" fill="url(#ct-turf)"/>';
    for (let y = 10; y < 110; y += 20) o += '<path d="' + quad(y, y + 10) + '" fill="#fff" opacity=".06"/>'; o += '<path d="' + quad(0, 10) + '" style="fill:var(--a)"/><path d="' + quad(110, 120) + '" style="fill:var(--h)"/>';
    for (let y = 10; y <= 110; y += 5) o += '<path d="M' + at(y, 0) + "L" + at(y, 1) + '" stroke="#DCE6FF" stroke-width="' + (y % 10 ? 2 : y === 60 ? 5.500 : 3.800) + '" opacity="' + (y % 10 ? .3 : .72) + '"/>';
    for (let y = 11; y < 110; y++) if (y % 5) o += '<path d="M' + at(y, .36) + "L" + at(y, .39) + "M" + at(y, .5) + "L" + at(y, .53) + '" stroke="#DCE6FF" stroke-width="2.600" opacity=".5"/>';
    for (let y = 20; y < 110; y += 10){ const n = y > 60 ? 110 - y : y - 10, k = (y - 60) * 2.2 / 370; [[.85, 1, 58], [.17, .66, 50]].forEach(([v, s, z]) => { o += '<text class="tf-n" font-size="' + z + '" text-anchor="middle" transform="matrix(1 0 ' + (k * s).toFixed(3) + " " + s + " " + X(y, v).toFixed(1) + " " + (Y(v) + z * .34 * s).toFixed(1) + ')">' + n + "</text>"; }); }
    [[5, A, 1], [115, B, -1]].forEach(([y, t, d]) => { const dx = X(y, 0) - X(y, 1), dy = Y(0) - Y(1), L = Math.hypot(dx, dy), s = Math.min(1, 270 / (t.length * 34)); o += '<text class="tf-e" text-anchor="middle" dominant-baseline="central" font-size="60" transform="matrix(' + [d * dx / L * s, d * dy / L * s, d * .92, 0, X(y, .47), Y(.47)].map(v => v.toFixed(3)).join(" ") + ')">' + t + "</text>"; });
    return o;
  }
  function Stage(lg, a, b){
    const n = h("section", "sg sg--" + lg), P = {}, A = T(a, lg), B = T(b, lg); n.style.setProperty("--a", A.c1); n.style.setProperty("--h", B.c1); n.style.setProperty("--ag", A.g); n.style.setProperty("--hg", B.g);
    const side = (k, t, c) => { P[k] = el("b", "sg__n n", ""); P[k + "b"] = el("i", "sg__poss"); return h("div", "sg__t sg__t--" + k, h("span", "sg__m", ART.mark(t, lg, k === "h")), h("span", "sg__s", P[k], h("small", null, P[k + "b"], t))); };
    P.ck = el("b", "sg__ck n"); P.q = el("span", "sg__q"); P.tag = el("span", "sg__tag"); n.append(h("div", "sg__bg", lg === "nba" ? ART.court() : ART.stadium(), el("i", "sg__wash")), h("div", "sg__top", side("a", a, A), h("div", "sg__mid", P.tag, P.ck, P.q), side("h", b, B)));
    if (lg === "nfl"){ P.dyn = document.createElementNS(NS, "g"); const s = svg("0 34 1200 500", "tf", turf(A.nick.toUpperCase(), B.nick.toUpperCase())); s.append(P.dyn); P.ball = h("span", "sg__ball", ART.ball("nfl")); P.field = h("div", "sg__f", s, P.ball); n.append(P.field); }
    else { P.mid = el("div", "sg__c"); P.ball = h("span", "sg__shot", ART.ball("nba")); n.append(P.ball, P.mid); }
    P.big = el("b", "sg__big"); P.sub = el("span", "sg__sub"); P.more = el("span", "sg__more"); P.say = h("div", "sg__say", P.big, P.sub, P.more); n.append(P.say);
    const was = {}, mmss = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"), QN = ["", "1st", "2nd", "3rd", "4th", "OT"];
    const me = {n, P,
      score(x, y){ [["a", x], ["h", y]].forEach(([k, v]) => { if (v === null || v === undefined || was[k] === v) return; if (was[k] !== undefined && v > was[k]){ AR.roll(P[k], was[k], v); n.classList.remove("is-pop-" + k); void n.offsetWidth; n.classList.add("is-pop-" + k); } else P[k].textContent = String(v); was[k] = v; }); n.classList.toggle("is-wide", Math.max(x || 0, y || 0) > 99); },
      clock(c){ if (typeof c === "string"){ const m = /^(\S*\d)\s+(\S+)$/.exec(c); P.ck.textContent = m ? m[1] : c || "Live"; P.ck.classList.toggle("is-word", !m); P.q.textContent = m ? m[2] : ""; was.s = null; } else { P.ck.classList.remove("is-word"); P.q.textContent = QN[Math.min(5, c.q)]; if (was.s !== null && was.s !== undefined && was.q === c.q && was.s > c.s) AR.roll(P.ck, was.s, c.s, mmss); else P.ck.textContent = mmss(c.s); was.s = c.s; was.q = c.q; } },
      poss(t){ P.ab.classList.toggle("is-on", t === a); P.hb.classList.toggle("is-on", t === b); },
      say(big, sub, more){ P.big.textContent = big || ""; P.sub.textContent = sub || ""; P.more.textContent = more || ""; P.say.hidden = !(big || sub || more); },
      /* the ball at x (0 to 100), the first down line at to, the drive as arcs */
      field(o){
        if (lg !== "nfl") return; const dir = o.dir || 1; let d = ""; if (o.x === null || o.x === undefined){ P.ball.hidden = true; P.dyn.innerHTML = ""; return; } P.ball.hidden = false; const run = o.run || [], from = run.length ? run[0].x1 : o.x;
        if (Math.abs(from - o.x) > .5) d += '<path d="' + quad(Math.min(from, o.x) + 10, Math.max(from, o.x) + 10) + '" fill="#fff" opacity=".13"/>'; if (o.to !== undefined && o.to !== null) d += '<path d="M' + at(o.x + 10, 0) + "L" + at(o.x + 10, 1) + '" stroke="#8FD0FF" stroke-width="7"/><path d="M' + at(o.to + 10, 0) + "L" + at(o.to + 10, 1) + '" stroke="#FFE14D" stroke-width="10"/>';
        let l = "", dots = "", y0 = Y(MID); run.forEach((p, i) => { const x1 = X(p.x1 + 10, MID), x2 = X(p.x2 + 10, MID), up = p.air ? Math.min(150, 40 + Math.abs(p.x2 - p.x1) * 4.400) : 13; if (Math.abs(x2 - x1) < 2) return; const q = "M" + x1.toFixed(0) + " " + y0 + "Q" + ((x1 + x2) / 2).toFixed(0) + " " + (y0 - up * 1.700).toFixed(0) + " " + x2.toFixed(0) + " " + y0; if (i === run.length - 1) d += ""; l += '<path d="' + q + '" class="tf-l tf-l--b"/><path d="' + q + '" class="tf-l' + (i === run.length - 1 && o.fresh ? " is-new" : "") + '" pathLength="1"/>'; dots += '<circle cx="' + x2.toFixed(0) + '" cy="' + y0 + '" r="8"/>'; });
        P.dyn.innerHTML = d + l + (dots ? '<g class="tf-d"><circle cx="' + X(from + 10, MID).toFixed(0) + '" cy="' + y0 + '" r="12"/>' + dots + "</g>" : ""); P.ball.style.left = X(clamp(o.x, -6, 106) + 10, MID) / 12 + "%"; P.ball.style.top = (Y(MID) - 34) / 5 + "%"; P.ball.classList.toggle("is-back", dir < 0); P.field.setAttribute("role", "img"); P.field.setAttribute("aria-label", o.label || "The ball on the field");
      },
      shot(k){ if (lg !== "nba" || still()) return; P.ball.classList.remove("is-make", "is-miss"); void P.ball.offsetWidth; P.ball.classList.add(k === "make" ? "is-make" : "is-miss"); },
    }; return me;
  }

  /* ---------- your night ---------- */
  const S = {all:{}, live:[], mem:AR.store.get("call_mem") || {}, d:{}, at:{}, scAt:0, view:"", id:"", lg:AR.league(), q:[], first:{}, pos:{}, turn:{}, op:{}, asked:{}, fins:0, dare:AR.dare(), dareFin:!!EX.q.get("replay")};
  const night = () => { const day = AR.day(); if (!S.night || S.night.day !== day){ const had = AR.store.get("call_night"); S.night = had && had.day === day && Array.isArray(had.calls) ? had : {day, calls:[]}; } return S.night; }, fold = () => R.fold(night().calls);
  const best = () => Object.entries(AR.store.get("call_days") || {}).filter(([d]) => d !== night().day).reduce((m, [, v]) => Math.max(m, v), 0);      /* the most points on any other night */
  const keep = () => { AR.store.set("call_night", S.night); const days = AR.store.get("call_days") || {}, f0 = R.fold(S.night.calls); if (f0.of){ days[S.night.day] = f0.pts; const ks = Object.keys(days).sort(); while (ks.length > 60) delete days[ks.shift()]; AR.store.set("call_days", days); } const open = new Set(S.night.calls.filter(c => !c.out).map(c => c.game)), m = {}; open.forEach(id => { if (S.mem[id]) m[id] = {log:S.mem[id].log.slice(-40)}; }); AR.store.set("call_mem", m); };
  const game = (id, lg) => (S.all[lg] ? S.all[lg].games : []).find(g => g.id === id), vs = (g, lg) => T(g.away.t, lg).nick + " at " + T(g.home.t, lg).nick;
  const chips = () => { const f = fold(); AR.fill("ct-chips", f.run > 1 ? AR.tag([ico("bolt"), el("b", null, String(f.run)), "in a row"], f.run > 2 ? "gold" : "") : null, f.of ? AR.tag([el("b", null, String(f.pts)), "points"], "ice") : null, Object.assign(btn("", "ct-i", how), {id:"ct-how"})); const i = $("ct-how"); i.append(ico("info")); i.setAttribute("aria-label", "How it works"); };
  function nightBox(box, lg){
    const f = fold(), open = night().calls.filter(c => !c.out), sig = JSON.stringify([f.list.map(c => c.id + c.out), open.map(c => c.id + c.pick), S.id]); if (box.dataset.sig === sig) return; box.dataset.sig = sig;
    const cell = (c, cls) => { const n = h("span", "nc " + cls, pic(c.pick, c.lg, c.pick === "a" ? c.teams[0] : c.pick === "h" ? c.teams[1] : ""), cls === "is-yes" ? h("i", null, ico("check")) : cls === "is-no" ? h("i", null, ico("x")) : null); n.title = say(c.pick, c); return n; };
    const last = f.list.slice(-14), strip = h("div", "ns", ...last.map(c => cell(c, c.out === "void" ? "is-void" : c.ok ? "is-yes" : "is-no")), ...open.slice(0, 4).map(c => cell(c, "is-open")), ...Array.from({length:Math.max(0, 7 - last.length - open.length)}, () => el("span", "nc is-empty"))); strip.setAttribute("role", "img"); strip.setAttribute("aria-label", f.right + " right, " + f.wrong + " wrong, " + open.length + " open");
    const kids = [h("div", "nt__h", el("h2", null, "Your night"), f.of ? el("span", "nt__p n", String(f.pts)) : null, f.of ? el("small", null, "points") : null), strip];
    if (f.of){ const names = [...new Set(f.list.filter(c => c.out !== "void").map(c => T(c.teams[0], c.lg).nick + " at " + T(c.teams[1], c.lg).nick))], what = f.list.every(c => c.lg === "nfl") ? AR.plural(f.of, "drive") : AR.plural(f.of, "call"), text = "I called " + f.right + " of " + what + ". " + (names.length < 3 ? names.join(", ") : names.length + " games") + ".", more = S.id ? {id:S.id, league:S.lg} : {}, D = S.dare && !S.dareFin ? S.dare : null;
      kids.push(h("ul", "facts", h("li", null, el("b", null, f.right + " of " + f.of), "called right"), h("li", null, el("b", null, String(f.best)), "best run"), h("li", null, el("b", null, f.run >= 4 ? "3x" : f.run >= 2 ? "2x" : "1x"), "next one counts")), best() ? h("p", "nt__o", f.pts > best() ? "Your best night ever." : "Your best night: " + AR.plural(best(), "point") + ".") : null, D ? h("p", "nt__d", f.pts > D.score ? "You beat " + D.name + ". " + f.pts + " to " + D.score + "." : D.name + " has " + D.score + ". " + AR.plural(D.score - f.pts + 1, "point") + " to go.") : null, h("div", "nt__b", AR.shareBtn("Share", "btn is-go", {text:text + " Your turn.", url:AR.dareUrl(f.pts, more), poster:{over:"Call it", title:"I called " + f.right + " of " + what, sub:names.length < 3 ? names[0] : names.length + " games, one couch", cells:[f.list.filter(c => c.out !== "void").slice(-12).map(c => c.ok ? "g" : "r")], sticker:AR.sticker("call"), stickerH:270, tone:f.right * 2 >= f.of ? "green" : "blue"}}), AR.btnIco("swap", "Dare a friend", "btn btn--ghost", () => EX.share({text:"I have " + AR.plural(f.pts, "point") + " tonight, calling the game live. Beat me.", url:AR.dareUrl(f.pts, more)}))));
    } else kids.push(el("p", "sub", open.length ? "Your call is in. Now watch." : "Every call you make lines up here. Green for right."));
    box.replaceChildren(...kids.filter(Boolean));
  }
  const say = (k, c) => k === "a" ? T(c.teams[0], c.lg).nick : k === "h" ? T(c.teams[1], c.lg).nick : k === "more" ? c.line + " or more" : k === "less" ? (c.line - 1) + " or less" : NAME[k];

  /* ---------- the big moment, over the whole screen ---------- */
  const WHY = {pick:"Picked off", pick6:"Pick six", fum:"Fumble", fum6:"Fumble. Six points", downs:"Stopped", miss:"No good", block:"Blocked", blockp:"Blocked", safety:"Safety", kick:"Dropped it", return:"All the way back"}, NO = {td:"Nobody saw that coming.", fg:"Three for them. None for you.", punt:"Boring wins again.", to:"And just like that, it's gone."}, OFF = {gap:"The feed blinked. No harm done.", clock:"The clock ran out on this one. No harm done.", none:"They never got the ball. No harm done.", fast:"That call came too close to the whistle. No harm done."};
  function tell(list){
    const f = fold(), c = f.list.find(x => x.id === list[0].id); if (!c) return next(); const others = list.slice(1).map(x => f.list.find(y => y.id === x.id)).filter(Boolean), nba = c.lg === "nba", vo = c.out === "void", yes = !vo && [c, ...others].some(x => x.ok), got = c.got + others.reduce((s, x) => s + x.got, 0);
    const word = vo ? "Call's off" : nba ? (c.kind === "win" ? (c.out === "even" ? "Dead even" : T(c.out === "a" ? c.teams[0] : c.teams[1], "nba").nick) : c.out === "more" ? "Buckets" : "Bricks") : WHY[c.why] || NAME[c.out], art = vo ? STK.guy("sleep", c.id) : nba && (c.out === "a" || c.out === "h") ? ART.mark(c.out === "a" ? c.teams[0] : c.teams[1], "nba") : pic(c.out, c.lg);
    const n = h("div", "fin fin--" + (vo ? "off" : yes ? "yes" : "no") + " fin--" + c.out), num = got ? el("b", "fin__n n", "+" + got) : null, run = [c, ...others].reduce((a, x) => Math.max(a, x.run), 0), x = Math.max(c.x || 1, ...others.map(o => o.x || 1));
    const score = nba && !vo ? el("p", "fin__sc n", (c.res ? c.teams[0] + " " + c.res[0] + "   " + c.teams[1] + " " + c.res[1] : "")) : null, sub = vo ? OFF[c.why] || OFF.gap : yes ? "You called it." : nba ? "You said " + say(c.pick, c) + "." : NO[c.out], go = btn(nba ? "Next stretch" : "Next drive", "btn is-go btn--loud", () => bye());
    n.append(h("div", "fin__in", h("span", "fin__a", art), h("span", "fin__w", AR.big("", word + (vo ? "." : ".")) ), score, el("p", "fin__s", sub), !vo && !yes && !nba ? el("p", "fin__u", "You said " + say(c.pick, c).toLowerCase() + ".") : null, num, x > 1 && got ? AR.tag([ico("bolt"), run + " in a row. Counts " + (x === 3 ? "triple" : "double")], "gold") : null, h("div", "fin__r", ...f.list.slice(-9).map(y => el("i", y.out === "void" ? "" : y.ok ? "is-yes" : "is-no"))), go));
    n.setAttribute("role", "status"); AR.over(n); if (yes) AR.confetti(110); AR.buzz(yes ? [18, 40, 30] : 30); try { AR.snd(yes ? "crowd" : vo ? "flip" : "lose"); } catch (_) {} let gone = false; const bye = () => { if (gone) return; gone = true; n.classList.add("is-off"); setTimeout(() => { n.remove(); next(); }, still() ? 0 : 260); }; n.addEventListener("click", e => { if (e.target.closest(".btn")) return; bye(); }); n.addEventListener("keydown", e => { if (e.key === "Escape") bye(); }); setTimeout(() => { if (!gone && !document.hidden) bye(); else document.addEventListener("visibilitychange", () => setTimeout(bye, 3500), {once:true}); }, vo ? 4200 : 6500); setTimeout(() => go.focus({preventScroll:true}), 350);
  }
  const next = () => { S.busy = false; const l = S.q.shift(); if (l){ S.busy = true; tell(l); } }, queue = l => { S.q.push(l); if (!S.busy) next(); };

  /* ---------- asking the feed ---------- */
  /* Your picks, small, next to the headline (ride.js). This page asks for no picks: it takes what the phone knew last from /scores, and the numbers of the games it looks at anyway. After 12 minutes the others only say that they are on */
  const ride = () => { const R = window.RIDE; if (!R || !$("rd")) return; if (!S.mine) S.mine = {at:Date.now(), p:R.kept(12 * 6e4)}; if (!S.mine.p.length) return; let p = S.mine.p; if (Date.now() - S.mine.at > 12 * 6e4) p = p.map(x => SC.open(x) ? Object.assign({}, x, {now:null}) : x); Object.keys(S.d).forEach(k => { if (Date.now() - S.at[k] < 9e4) p = R.box(p, S.d[k]); }); R.look({bar:$("rd"), mini:true, picks:p, games:["nfl", "nba"].flatMap(lg => S.all[lg] ? S.all[lg].games.map(g => ({g, lg})) : [])}); };
  /* How often a league is asked. The game on the screen has its own look every 15 seconds, this is for all the others: 20 seconds while they are on, 30 while you have a drive to call here, and hardly ever when nothing of that league is on or close */
  const pause = lg => { const x = S.all[lg], n = S.live.filter(y => y.lg === lg).length, next = x ? x.games.filter(g => g.state === "pre" && !g.tbd).map(g => Date.parse(g.starts) - AR.now()) : [0]; if (next.some(ms => Math.abs(ms) < 12e4)) return 15e3; if (!n) return next.some(ms => Math.abs(ms) < 6e5) ? 60e3 : 24e4; return S.live.length < 2 ? 60e3 : S.view === "live" && !S.free && !S.over ? 30e3 : 20e3; };
  async function scores(only){
    const L = only || ["nfl", "nba"]; S.scAt = Date.now(); L.forEach(lg => { S.asked[lg] = S.scAt; }); const r = await Promise.all(L.map(lg => AR.api("scores", {league:lg}).then(x => { S.all[lg] = x; return true; }).catch(e => { S.err = e.message; return false; }))); if (r.some(Boolean)) S.err = "";
    S.live = ["nfl", "nba"].flatMap(lg => (S.all[lg] ? S.all[lg].games : []).filter(g => g.state === "in" && !/postpone|cancel|suspend/i.test(g.clock || "")).map(g => ({g, lg}))); const at = S.seat = S.seat || {}; S.live.forEach(x => { const g = x.g, w = S.pos[g.id]; if (w && g.poss && w !== g.poss) S.turn[g.id] = Date.now(); if (g.poss) S.pos[g.id] = g.poss; x.d = SC.drama(g, x.lg, [], S.favs.has(x.lg + ":" + g.away.t) || S.favs.has(x.lg + ":" + g.home.t)); if (/half|delay/i.test(g.clock)) x.d.n -= 30; }); S.live.sort((a, b) => b.d.n - a.d.n).forEach(x => { if (at[x.g.id] === undefined) at[x.g.id] = Object.keys(at).length; }); ride(); return r.some(Boolean);
  }
  async function look(id, lg){
    S.at[id] = Date.now(); const d = await AR.api("game", {league:lg, id}, 13e3); if (!d || !d.game) return; S.d[id] = d; ride(); const lv = S.live.find(x => x.g.id === id); if (lv && d.game.state === "in") ["away", "home", "clock", "poss"].forEach(k => { lv.g[k] = d.game[k]; }); const calls = night().calls.filter(c => c.game === id && (!c.out || (c.done && Date.now() - c.done < 20 * 60e3))), m = R.look(S.mem[id], d, Date.now(), calls, lg), groups = {}; S.mem[id] = m; if (lg === "nfl"){ const o = R.state(m.D, d); S.op[id] = {k:o.k, t:o.t, n:o.n, at:Date.now(), spot:o.n ? d.game.spot : ""}; }
    m.done.forEach(r => { const c = calls.find(x => x.id === r.id), late = c.out === "void"; c.out = r.out; c.why = r.why || ""; if (r.a !== undefined) c.res = [r.a, r.h]; if (r.fix){ AR.toast((late ? "The feed caught up" : "The refs changed their mind") + ". It was a " + NAME[r.out].toLowerCase() + "."); return; } c.done = Date.now(); (groups[c.key] = groups[c.key] || []).push(c); });
    if (m.done.length) keep(); else if (calls.length) keep(); Object.values(groups).forEach(queue);
    if (lg === "nfl"){ const e = m.D.filter(x => x.out && (x.sure || S.first[id] === undefined || x.out === "punt") && !/gap|clock|none/.test(x.out)).pop(), k = e && e.key + e.t; if (k && S.first[id] !== undefined && S.first[id] !== k && !night().calls.some(c => c.game === id && c.key === e.key) && S.id === id && S.view === "live" && !m.done.length && !S.busy) AR.toast((WHY[e.why] || NAME[e.out]) + ". You sat that one out."); if (e || S.first[id] === undefined) S.first[id] = k || ""; }
    if (S.view === "live" && S.id === id) hold(() => paint(d));
  }
  /* Once a second: move the little clocks. Every 15: ask about the game on screen. Games with an open call are asked too, one at a time. */
  function beat(){
    if (document.hidden) return; const t = Date.now(); const ask = ["nfl", "nba"].filter(lg => !S.scAt || t - (S.asked[lg] || 0) > pause(lg)); if (ask.length) scores(ask).then(() => { games(); jump(); if (S.view === "idle") idle(); const n = over().length; if (S.fins && S.fins !== n && V.fins && V.fins.isConnected && /^(live|idle)$/.test(S.view)) hold(() => S.view === "live" ? finishes(V.fins, "While you wait: replay a finish", 4) : finishes(V.fins, "Replay the finish", 6)); }).catch(() => {});
    if (S.view === "live"){ const me = game(S.id, S.lg); if (t - (S.at[S.id] || 0) >= (me && /half|delay/i.test(me.clock || "") ? 45e3 : 15e3)) look(S.id, S.lg).catch(() => {}); if (S.tick) S.tick(); scan(t); } const o = night().calls.find(c => !c.out && !(S.view === "live" && c.game === S.id) && t - (S.at[c.game] || 0) >= 30e3); if (o) look(o.game, o.lg).catch(() => {});
  }

  /* ---------- your drive is out of your hands? Then there is another one. On a Sunday with eight games somebody always just got the ball ---------- */
  const fresh = id => { const o = S.op[id], t = Date.now(); return o && t - o.at < 75e3 ? (o.k === "open" ? o : null) : S.turn[id] && t - S.turn[id] < 60e3 ? {k:"open", t:S.pos[id], n:0} : null; };
  /* Is there a drive to call in another game? Only while there is nothing to tap here, one look every ten seconds at most, and only where a look can say something new: the ball changed hands, or a drive we show as open is getting old */
  const news = (id, t) => { const o = S.op[id], at = S.at[id] || 0; return !at || (S.turn[id] || 0) > at || (o && o.k === "open" && t - at > 45e3); };
  function scan(t){ if (!S.free || t - (S.scanAt || 0) < 10e3) return; const c = S.live.filter(x => x.lg === "nfl" && x.g.id !== S.id && x.d.n > 3 && !/half|delay|^end/i.test(x.g.clock) && news(x.g.id, t)).sort((a, b) => (S.turn[b.g.id] || 0) - (S.turn[a.g.id] || 0) || b.d.n - a.d.n)[0]; if (c){ S.scanAt = t; look(c.g.id, "nfl").then(jump, () => {}); } }
  function jump(){
    if (S.view !== "live" || !V.jump) return; const l = S.free ? S.live.filter(x => x.g.id !== S.id).map(x => Object.assign({o:x.lg === "nfl" ? fresh(x.g.id) : null}, x)).sort((a, b) => !!b.o - !!a.o || b.d.n - a.d.n).slice(0, 3) : [], sig = JSON.stringify([S.over, l.map(x => [x.g.id, x.o && [x.o.t, x.o.n], x.d.why])]); if (V.jsig === sig) return; V.jsig = sig;
    AR.fill(V.jump, S.over ? btn("Play this finish back", "btn is-go btn--wide", () => finish(S.id, S.lg, true)) : null, l.length ? el("h3", "jp__h", l.some(x => x.o) ? "Open right now" : "Also on") : null, ...l.map(({g, lg, o, d}) => { const b = btn("", "jp" + (o ? " is-open" : ""), () => live(g.id, lg, true)), t = o && o.t ? o.t : ""; b.append(h("span", "jp__m", ...(t ? [ART.mark(t, lg)] : [ART.mark(g.away.t, lg), ART.mark(g.home.t, lg, true)])), h("span", "jp__t", el("b", null, t ? T(t, lg).nick + " ball" : d.why), el("small", null, (t ? d.why + ". " : "") + g.away.t + " " + g.away.score + ", " + g.home.t + " " + g.home.score)), el("span", "jp__g", o ? "Call it" : "Go")); return b; }));
  }
  /* ---------- the live games, to switch between ---------- */
  function games(){
    const box = $("ct-games"), list = S.live; if (!list.length || (list.length === 1 && S.view === "live" && S.id === list[0].g.id)){ box.hidden = true; return; } const calls = night().calls;
    const old = box.querySelector(".rail"), was = old ? old.scrollLeft : -1; AR.fill(box, h("div", "rail gr", ...list.slice().sort((a, b) => S.seat[a.g.id] - S.seat[b.g.id]).map(({g, lg}) => { const on = S.view === "live" && S.id === g.id, b = btn("", "gc" + (on ? " is-on" : ""), () => { if (!on) live(g.id, lg, true); }), n = calls.filter(c => c.game === g.id && !c.out).length, row = (x, f) => h("span", "gc__r", h("span", "gc__m", ART.mark(x.t, lg, f)), el("span", "sr", T(x.t, lg).nick), el("b", "n", String(x.score === null ? 0 : x.score))); b.append(row(g.away), row(g.home, true), h("span", "gc__c", el("i", "livedot"), g.clock || "Live"), n ? el("span", "gc__o", n === 1 ? "Your call is in" : "Your calls are in") : !on && lg === "nfl" && fresh(g.id) ? el("span", "gc__o gc__o--new", "New drive") : ""); b.setAttribute("aria-pressed", String(on)); return b; }))); const on = box.querySelector(".is-on"); if (was >= 0 && S.railId === S.id) box.firstChild.scrollLeft = was; else if (on && on.offsetLeft > 200) box.firstChild.scrollLeft = on.offsetLeft - 20; S.railId = S.id;
  }

  /* ---------- the live page ---------- */
  function link(id, lg){ try { const u = new URL(location.href); ["beat", "from", "replay"].forEach(k => u.searchParams.delete(k)); if (id){ u.searchParams.set("id", id); u.searchParams.set("league", lg); } else { u.searchParams.delete("id"); u.searchParams.delete("league"); } history.replaceState(null, "", u.pathname + u.search); } catch (_) {} }
  const V = {};
  async function live(id, lg, tap){
    stopFin(); S.view = "live"; face(); S.id = id; S.lg = lg; if (tap){ link(id, lg); AR.buzz(8); scrollTo({top:0, behavior:"auto"}); } games(); const g = game(id, lg) || (S.d[id] && S.d[id].game); if (!g) return oops("That game did not load.");
    V.st = Stage(lg, g.away.t, g.home.t); V.ask = el("div", "ask"); V.tiles = h("div", "cbs" + (lg === "nba" ? " cbs--3" : ""), ...bones(lg === "nba" ? 3 : 4)); V.sum = h("div", "cbs cbs--2", ...bones(2)); V.lad = el("div", "lad"); V.jump = el("div", "jps"); V.jump.hidden = true; V.jsig = ""; S.free = S.over = false; V.last = el("p", "lp"); V.night = el("section", "pan nt"); V.fins = el("section", "fs"); V.sig = V.lsig = ""; V.lad.hidden = lg !== "nba"; V.sum.hidden = lg !== "nba";
    root.className = "lv lv--" + lg; root.replaceChildren(h("div", "lv__a", V.st.n, V.lad, V.last), h("div", "lv__b", h("div", "lv__q", V.ask, V.tiles, V.sum, V.jump), V.night), V.fins); V.st.score(g.away.score, g.home.score); V.st.clock(String(g.clock || "")); V.st.say(lg === "nfl" ? "\u00a0" : "", ""); V.st.field({x:null}); V.st.P.tag.replaceChildren(...(g.state === "post" ? ["Final"] : [el("i", "livedot"), "Live"])); nightBox(V.night, lg); chips(); finishes(V.fins, "While you wait: replay a finish", 4);
    if (S.d[id]) paint(S.d[id]); else V.ask.append(el("h2", null, "Finding the ball."), el("p", "ask__s", "One second."));
    try { await look(id, lg); } catch (e) { if (!S.d[id] && S.id === id) V.ask.replaceChildren(el("h2", null, "No signal"), el("p", "ask__s", e.message), btn("Try again", "btn is-go", () => live(id, lg))); }
  }
  const SPOT = s => String(s || "").replace(/ at .*/, "");
  /* until the game itself is here the four buttons stand there gray, as high as they will be, so nothing below them jumps */
  const bones = n => Array.from({length:n}, () => { const b = el("i", "cb cb--sk skel"); b.setAttribute("aria-hidden", "true"); return b; });
  function paint(d){
    const g = d.game, lg = S.lg, m = S.mem[S.id], st = V.st, G = {a:g.away.t, h:g.home.t}; st.score(g.away.score, g.home.score); if (V.ck !== S.id + g.clock){ st.clock(String(g.clock || "")); V.ck = S.id + g.clock; }
    st.P.tag.replaceChildren(...(g.state === "post" ? ["Final"] : [el("i", "livedot"), "Live"])); const lp = ((d.plays || []).find(p => / /.test(p.text || "")) || {}).text || (/ /.test(g.last || "") ? g.last : ""); V.last.replaceChildren(...(lp ? [el("b", null, "Last play"), " " + lp] : [])); V.last.hidden = !V.last.childNodes.length;
    if (lg === "nfl") paintNfl(d, m, G); else paintNba(d, m); nightBox(V.night, lg); chips(); games();
  }
  const pips = (n, of) => { const p = h("span", "pips", ...Array.from({length:of}, (_, i) => el("i", i < n ? "is-on" : ""))); p.setAttribute("aria-hidden", "true"); return p; };
  const mine = (key, kind) => night().calls.find(c => c.game === S.id && c.key === key && c.kind === kind), put = (more, k) => { let c = mine(more.key, more.kind); const t = Date.now(); if (c && (c.out || c.pick === k)) return null; if (c) Object.assign(c, {pick:k, at:t, late:more.late}); else { c = Object.assign({id:S.id + "." + more.key + "." + more.kind, game:S.id, lg:S.lg, teams:S.teams, pick:k, at:t, out:null, why:""}, more); night().calls.push(c); } keep(); AR.buzz(12); return c; };
  /* How your call is doing, from where the ball is: every look at the feed says something new. [words, the face] */
  function feel(k, b){
    if (!b) return null; const far = Math.round(b.dir > 0 ? 100 - b.x : b.x), dn = Number(b.down[0]), need = Math.abs(b.to - b.x), Y = n => AR.plural(n, "yard");
    if (k === "td") return far <= 10 ? [Y(far) + " away. Stand up.", "happy"] : far <= 40 ? [Y(far) + " to go. It's on.", "hope"] : dn > 2 && need > 6 ? ["Big down coming. " + Y(far) + " to go.", "panic"] : [Y(far) + " to go. Long way.", "hope"];
    if (k === "fg") return far <= 35 ? (dn > 2 ? ["In range. Now stop right there.", "happy"] : ["In range. Just don't score.", "smug"]) : dn > 2 && need > 6 ? ["Not in range yet. Big down.", "panic"] : [AR.plural(far - 35, "more yard", "more yards") + " and the kicker can reach.", "hope"];
    if (k === "punt") return far <= 38 ? ["Too close to punt. Not good.", "panic"] : dn > 2 ? (need > 5 ? ["Get the punter ready.", "happy"] : ["One stop and you have it.", "hope"]) : ["Three stops and you have it.", "hope"];
    return dn === 4 ? ["Fourth down. Stop them.", "happy"] : far <= 12 ? ["They are close. Pick it off.", "panic"] : ["One bad throw is all it takes.", "hope"];
  }
  function paintNfl(d, m, G){
    const g = d.game, s = S.s = R.state(m.D, d), st = V.st, dr = s.drive, b = R.spot(g.spot, g.poss, G), run = dr ? dr.plays.map(p => R.step(p, G)).filter(Boolean) : [], dir = s.t === G.h ? -1 : 1, lastEnd = m.D.filter(x => x.out).pop(), old = !dr || !dr.n ? lastEnd && lastEnd.plays.map(p => R.step(p, G)).filter(Boolean) : null, x = b ? b.x : run.length ? run[run.length - 1].x2 : old && old.length ? old[old.length - 1].x2 : null; S.teams = [G.a, G.h];
    st.poss(s.half || s.k === "over" ? null : s.t || g.poss); st.field({x, dir:b ? b.dir : run.length ? dir : lastEnd && lastEnd.t === G.h ? -1 : 1, to:b ? b.to : null, run:run.length || (dr && dr.n) ? run : b ? [] : old || [], fresh:V.fx !== S.id + x, label:(g.poss ? T(g.poss, "nfl").nick + " ball. " : "") + (g.spot || "")}); V.fx = S.id + x;
    if (b) st.say(SPOT(g.spot), "at " + String(g.spot).replace(/^.* at /, "").replace(/^50$/, "the 50"), dr && dr.n && d.drive && d.drive.t === s.t ? String(d.drive.text || "").replace(/^1 plays/, "1 play").replace(/\b1 yards/, "1 yard") : "");
    else st.say(s.k === "over" ? "Final" : s.half ? "Halftime" : s.t && !dr.n && lastEnd ? WHY[lastEnd.why] || NAME[lastEnd.out] || "Kickoff" : s.t ? T(s.t, "nfl").nick + " ball" : "Kickoff", s.t && !(dr && dr.n) ? T(s.t, "nfl").nick + " ball next" : "", "");
    if (V.sig !== "t"){ V.sig = "t"; V.tiles.replaceChildren(...["td", "fg", "punt", "to"].map(k => tile({k, label:NAME[k], lg:"nfl", pts:R.PTS[k]}, kk => { const q = S.s; if (!q || q.k !== "open") return; if (put({kind:"drive", key:q.key, t:q.t, q:q.drive.q, s:q.drive.s, late:q.n}, kk)) paint(S.d[S.id]); }))); }
    const c = s.key ? mine(s.key, "drive") : null; V.tiles.querySelectorAll(".cb").forEach(t => { const k = t.dataset.k; const w = R.worth(k, c && c.pick === k ? c.late : Math.min(2, s.n || 0)); t.querySelector(".cb__n").textContent = "+" + w; t.setAttribute("aria-label", NAME[k] + ", " + AR.plural(w, "point")); }); mark(V.tiles, c && c.pick, s.k !== "open"); V.tiles.classList.toggle("is-wait", s.k !== "open" && !c); S.over = s.k === "over"; S.free = s.k !== "open" || !!c; V.tiles.hidden = S.over || (s.k !== "open" && !c && S.live.length > 1); V.tiles.classList.toggle("is-one", s.k !== "open" && !!c); const fe = c && !c.out ? feel(c.pick, b) : null; jump();
    S.tick = () => {
      const n = s.t ? T(s.t, "nfl").nick : "", left = c ? Math.ceil((R.STICK - (Date.now() - c.at)) / 1000) : 0; let a, z, p = null;
      if (s.k === "over"){ a = "That's the game."; z = S.live.length > 1 ? "Play the end again, or jump to the next one." : "Now play the end again. Can you call it?"; } else if (s.k === "wait"){ a = s.half ? "Halftime." : "Kickoff is coming."; z = s.half ? "Snacks. The next call comes with the kickoff." : "Your next call opens when somebody has the ball."; }
      else if (c && c.out){ a = "Next one soon."; z = "This drive is done."; }
      else if (s.k === "open"){ p = pips(s.n, 3); a = c ? "You say " + NAME[c.pick].toLowerCase() + "." : n + " ball. How does it end?"; z = c ? (left > 0 ? "Sets in " + left + " seconds. Tap to switch." : fe ? fe[0] : "It's in. Switch until the third play.") : s.n ? "Open for " + AR.plural(3 - s.n, "more play", "more plays") + ". Waiting costs points." : "Call it now for full points."; }
      else { p = pips(3, 3); a = c ? NAME[c.pick] + ". Locked in." : "Too late for this drive."; z = c ? (left > 0 ? "Sets in " + left + " seconds." : fe ? fe[0] : "Now watch the " + n + " prove it.") : "The next one is all yours."; }
      const sig = a + z + s.n; if (V.lsig === sig) return; V.lsig = sig; V.ask.replaceChildren(h("div", "ask__h", el("h2", null, a), p), fe && left <= 0 ? h("p", "ask__s ask__s--f", STK.guy(fe[1], "me"), el("span", null, z)) : el("p", "ask__s", z)); V.ask.className = "ask" + (c && !c.out ? " is-in" : ""); if (p && s.k !== "open") p.append(ico("lock"));
    }; S.tick();
  }
  function paintNba(d, m){
    const g = d.game, st = V.st, log = m.log, e = R.clock(log, d), cur = R.blockAt(Math.min(e, 2879)), i0 = e >= 2880 ? R.blockAt(e) : cur, o = S.o = R.open(log, d), now = R.stretch(log, i0, d), blk = R.block(i0), left = Math.max(0, blk.to - e), ck = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"), lineN = R.line(g.total); S.teams = [g.away.t, g.home.t];
    const nm = i => { if (i >= 16) return i === 16 ? "Overtime" : "Overtime " + (i - 15); const b = R.block(i), q = ["", "1st", "2nd", "3rd", "4th"][b.q], a = 12 - (i % 4) * 3; return q + ", " + a + ":00 to " + (a - 3) + ":00"; };
    if (V.pa !== undefined && V.pid === S.id && (g.away.score > V.pa || g.home.score > V.ph)) st.shot("make"); V.pa = g.away.score; V.ph = g.home.score; V.pid = S.id;
    const inn = now && !now.lost; st.P.mid.replaceChildren(h("div", "ng", h("span", "ng__s" + (inn && now.a > now.h ? " is-up" : ""), el("b", "n", inn ? String(now.a) : "?"), el("small", null, g.away.t)), h("span", "ng__m", h("b", "ng__ck n", g.state === "post" ? "Final" : ck(left)), el("small", null, g.state === "post" ? "" : "left in this stretch"), bar(1 - left / (blk.to - blk.from))), h("span", "ng__s" + (inn && now.h > now.a ? " is-up" : ""), el("b", "n", inn ? String(now.h) : "?"), el("small", null, g.home.t)))); st.say("", "");
    const cells = []; for (let i = 0; i < 16; i++){ const r = i < i0 || g.state === "post" ? R.stretch(log, i, d) : null, k = V.won = V.won || {}, id = S.id + "." + i; if (r && !r.lost && !r.live) k[id] = r; const w = k[id], n = el("i", (i === i0 && g.state !== "post" ? "is-now" : i < i0 ? "is-gone" : "") + (o && o.i === i ? " is-next" : "")); if (w){ n.style.background = w.win === "even" ? "#5D78F2" : T(w.win === "a" ? g.away.t : g.home.t, "nba").c1; n.classList.add("is-won"); n.textContent = w.win === "even" ? "=" : w.win === "a" ? g.away.t : g.home.t; } cells.push(n); if (i % 4 === 3) cells.push(null); } const rows = [0, 1, 2, 3].map(q => h("span", "lad__q", h("span", "lad__c", ...cells.slice(q * 5, q * 5 + 4)), el("small", null, ["1st", "2nd", "3rd", "4th"][q]))); V.lad.replaceChildren(...rows); V.lad.setAttribute("aria-hidden", "true");
    const running = night().calls.filter(c => c.game === S.id && !c.out && c.i === i0 && (!o || o.i !== i0)), ts = o ? "n" + o.i : "x"; if (V.sig !== ts){ V.sig = ts; const f = kind => k => { const q = S.o; if (!q) return; const L = R.line(S.d[S.id].game.total); if (put({kind, key:"b" + q.i, i:q.i, line:kind === "sum" ? L : 0, late:q.late}, k)) paint(S.d[S.id]); }; V.tiles.className = "cbs cbs--3"; V.tiles.replaceChildren(...[["a", T(g.away.t, "nba").nick, g.away.t], ...(o && o.i >= 16 ? [] : [["even", "Even"]]), ["h", T(g.home.t, "nba").nick, g.home.t]].map(([k, label, t]) => tile({k, label, t, lg:"nba", pts:R.PTS[k]}, f("win")))); V.sum.replaceChildren(...(o && o.i >= 16 ? [] : [tile({k:"more", label:lineN + " or more", lg:"nba", pts:1}, f("sum")), tile({k:"less", label:(lineN - 1) + " or less", lg:"nba", pts:1}, f("sum"))])); }
    const cw = o && mine("b" + o.i, "win"), cs = o && mine("b" + o.i, "sum"), shut = !o; [[V.tiles, cw], [V.sum, cs]].forEach(([box, c]) => { mark(box, c && c.pick, shut); box.classList.toggle("is-wait", shut); box.querySelectorAll(".cb").forEach(t => { t.querySelector(".cb__n").textContent = "+" + R.worth(t.dataset.k, c && c.pick === t.dataset.k ? c.late : o ? o.late : 0); }); }); V.tiles.hidden = V.sum.hidden = shut; S.over = g.state === "post"; S.free = shut || !!(cw && cs); jump();
    S.tick = () => {
      let a, z; if (g.state === "post"){ a = "That's the game."; z = "Pick another one, or replay a finish."; } else if (!o){ a = "Last stretch. Hang on."; z = "Overtime would open a new one."; } else { a = cw && cs ? "Both calls are in." : cw ? "And how many points?" : o.i >= 16 ? "Who wins overtime?" : "Who wins the next 3 minutes?"; z = nm(o.i) + (cw && cs ? (o.late ? ". It's on." : ". Switch until it starts.") : o.late ? ". It just started, so one point less." : ". Closes when it starts."); }
      const sig = a + z + JSON.stringify(running.map(c => c.id)); if (V.lsig === sig) return; V.lsig = sig; V.ask.replaceChildren(running.length ? h("p", "ask__r", ico("lock"), "On now: " + running.map(c => say(c.pick, c)).join(", ")) : "", el("h2", null, a), el("p", "ask__s", z)); V.ask.className = "ask" + (cw && cs ? " is-in" : "");
    }; S.tick();
  }
  const bar = v => { const n = h("span", "ng__b", el("i")); n.firstChild.style.width = clamp(v, 0, 1) * 100 + "%"; return n; };

  /* ---------- replay the finish: a close one that is over plays its last plays again ---------- */
  const FUSE = 6000, C = S.C = {}, wait = (ms, k) => new Promise(ok => { C.t = setTimeout(() => { if (C.k === k) ok(); }, ms); });
  const face = () => $("main").classList.toggle("ct--fin", S.view === "fin"), stopFin = () => { C.k = 0; clearTimeout(C.t); clearInterval(C.i); };
  const over = () => ["nfl", "nba"].flatMap(lg => (S.all[lg] ? S.all[lg].games : []).concat(S.old && S.old[lg] || []).filter(g => g.state === "post" && g.away.score !== null && (g.away.score || g.home.score) && !/postpone|cancel/i.test(g.clock || "")).map(g => ({g, lg, by:Math.abs(g.away.score - g.home.score)}))).sort((a, b) => a.by / (a.lg === "nba" ? 1.6 : 1) - b.by / (b.lg === "nba" ? 1.6 : 1) || (a.g.starts < b.g.starts ? 1 : -1));
  async function older(){ if (S.old) return; S.old = {}; await Promise.all(["nfl", "nba"].map(async lg => { const x = S.all[lg]; if (!x || !x.prev || x.games.filter(g => g.state === "post").length > 3) return; try { S.old[lg] = (await AR.api("scores", Object.assign({league:lg}, lg === "nfl" ? {week:x.prev} : {day:x.prev}), 6e5)).games; } catch (_) {} })); }
  /* something on top of the page opens or closes while you read further down: what you read stays where it is */
  const hold = fn => { const n = scrollY > 120 ? [V.jump, V.night, V.fins].find(x => { const r = x && x.isConnected && !x.hidden && x.getBoundingClientRect(); return r && r.height && r.bottom > 90; }) : null, y = n ? n.getBoundingClientRect().top : 0; fn(); if (!n || !n.isConnected || n.hidden) return; const by = n.getBoundingClientRect().top - y; if (Math.abs(by) > .5) scrollBy({top:by, behavior:"instant"}); };
  async function finishes(box, title, max){
    S.fins = over().length;
    await older(); const done = AR.store.get("call_fins") || {}, all = over(), pickd = [], seen = new Set(); ["nfl", "nba", "nfl", "nba", "nfl", "nba", "nfl", "nba"].forEach(lg => { const x = all.find(y => y.lg === lg && !seen.has(y.g.id) && y.by <= (lg === "nba" ? 14 : 10)); if (x && pickd.length < max){ seen.add(x.g.id); pickd.push(x); } }); if (!pickd.length){ box.hidden = true; return; } box.hidden = false;
    box.replaceChildren(h("div", "hd", el("h2", null, title)), h("div", "fgs", ...pickd.map(({g, lg, by}) => { const b = btn("", "fg", () => finish(g.id, lg, true)), r = done[g.id], A = T(g.away.t, lg), B = T(g.home.t, lg); b.style.setProperty("--a", A.c1); b.style.setProperty("--h", B.c1); b.append(h("span", "fg__m", ART.mark(g.away.t, lg), ART.mark(g.home.t, lg, true)), h("span", "fg__t", el("b", null, by ? "Won by " + by : "It ended even"), el("small", null, A.nick + " at " + B.nick), r ? h("span", "fg__d", ico("check"), "You called " + r.right + " of " + r.of) : el("span", "fg__d", "Who won? Not telling.")), h("span", "fg__go", ico("next"))); return b; })));
  }
  async function finish(id, lg, tap){
    stopFin(); S.view = "fin"; face(); S.id = id; S.lg = lg; S.tick = null; if (tap){ link(id, lg); AR.buzz(8); scrollTo({top:0, behavior:"auto"}); } $("ct-games").hidden = true; root.className = "lv lv--fin"; root.replaceChildren(h("div", "ct-sk skel"), h("div", "ct-sk ct-sk--b", el("i", "skel"), el("i", "skel"), el("i", "skel"), el("i", "skel")));
    let d; try { d = await AR.api("game", {league:lg, id}, 6e5); } catch (e) { return oops(e.message, () => finish(id, lg)); } if (S.view !== "fin" || S.id !== id) return;
    const g = d.game, G = {a:g.away.t, h:g.home.t}, log = R.tidy(d.plays); if (log.length < 6) return oops("That finish is not here any more.");
    const beats = log.map((p, i) => ({p, was:log[i - 1] || null, w:i ? R.word(p, log[i - 1], G, lg) : null, ft:/free throw/.test(p.text)})), of = beats.filter(b => b.w).length, k = C.k = Date.now(), st = Stage(lg, G.a, G.h), ask = el("div", "ask"), box = h("div", "cbs"), fuse = h("div", "fuse", el("i")), dots = h("div", "dots", ...beats.filter(b => b.w).map(() => el("i"))), rev = el("p", "lp lp--big"), res = []; dots.setAttribute("aria-hidden", "true"); rev.setAttribute("role", "status");
    const keys = lg === "nfl" ? ["run", "pass", "score", "turn"] : ["make", "miss", "turn", "foul"]; let ans = null, open = false; box.append(...keys.map(x => tile({k:x, label:NAME[x], lg}, kk => { if (!open || ans) return; ans = kk; AR.buzz(12); mark(box, kk, false); if (C.go) C.go(); })));
    const back = AR.btnIco("back", S.live.length ? "Back to the live game" : "All finishes", "btn btn--ghost btn--small", () => { stopFin(); link(); S.dare = null; home(); }); root.replaceChildren(h("div", "lv__a", st.n, rev), h("div", "lv__b", h("div", "lv__q", dots, ask, fuse, box), back));
    const X0 = i => { let x = null; for (let j = i; j >= 0 && x === null; j--){ const s = R.step(beats[j].p, G); if (s && j < i) x = s.x2; else if (s) x = s.x1; if (R.kind(beats[j].p) === "kick" || (j < i && beats[j].p.t !== beats[i].p.t)) break; } for (let j = i; j < beats.length && x === null && beats[j].p.t === beats[i].p.t; j++){ const s = R.step(beats[j].p, G); if (s) x = s.x1; } return x; };      /* where the ball is before play i, from what the plays say */
    const spotSay = (x, t) => { const own = t === G.h ? x > 50 : x < 50, y = Math.round(x > 50 ? 100 - x : x); return y === 50 ? "at the 50" : "at " + (own ? t : t === G.a ? G.h : G.a) + " " + y; };
    const ballAt = (i, run, fresh) => { if (lg !== "nfl") return; const p = beats[i].p, x = run && run.length && fresh ? run[run.length - 1].x2 : X0(i); st.poss(p.t); st.field({x, dir:p.t === G.h ? -1 : 1, run, fresh, label:T(p.t, lg).nick + " ball"}); const e = fresh && beats[i].w; if (e === "score" || e === "turn") st.say(e === "turn" ? "Turnover" : /touchdown!/i.test(p.text) ? "Touchdown" : "It's good", T(p.t, lg).nick, ""); else st.say(T(p.t, lg).nick + " ball", x === null ? "" : spotSay(x, p.t), ""); };
    const runOf = i => { const l = []; for (let j = i; j >= 0 && beats[j].p.t === beats[i].p.t && !/kick|punt/.test(R.kind(beats[j].p)); j--){ if (R.kind(beats[j].p) === "dead") continue; const s = R.step(beats[j].p, G); if (s) l.unshift(s); } return l; };
    const show = (i, first) => { const p = beats[i].p; st.score(p.a, p.h); st.clock({q:p.q, s:p.s}); rev.replaceChildren(p.text); if (lg === "nfl" && !/kick|punt|dead/.test(R.kind(p))) ballAt(i, runOf(i), true); if (lg === "nba" && !first && (beats[i].w === "make" || beats[i].w === "miss")) st.shot(beats[i].w); };
    st.P.tag.replaceChildren("Replay"); const p0 = beats[0].p; show(0, true); if (lg === "nfl") ballAt(0, runOf(0), true); st.say(p0.a === p0.h ? "All tied up" : T(p0.a > p0.h ? G.a : G.h, lg).nick + " by " + Math.abs(p0.a - p0.h), "", "");
    const D0 = S.dare && EX.q.get("replay") ? S.dare : null; ask.replaceChildren(el("h2", null, "Same finish. Your calls."), el("p", "ask__s", D0 ? D0.name + " got " + D0.score + " right here. Beat it." : "Say what happens before it does. " + of + " plays, " + FUSE / 1000 + " seconds each.")); fuse.hidden = true; box.hidden = true; const go = btn("Roll it", "btn is-go btn--loud btn--wide", () => { go.remove(); try { AR.snd("whistle"); } catch (_) {} roll().catch(() => {}); }); ask.after(go);
    async function roll(){
      let n = 0; box.hidden = fuse.hidden = false;
      for (let i = 1; i < beats.length; i++){
        const b = beats[i], tm = T(b.p.t || G.a, lg).nick, prev = beats[i - 1].p; if (C.k !== k) return; mark(box, null, true);
        if (!b.w){ ask.replaceChildren(el("h2", null, lg === "nfl" ? (R.kind(b.p) === "punt" ? "They punt." : R.kind(b.p) === "kick" ? "Kickoff." : /kneels/.test(b.p.text) ? "They kneel. It's over." : "Flag.") : /rebound/.test(b.p.text) ? "Rebound." : "Hold on.")); fuse.classList.remove("is-on"); show(i); await wait(/rebound/.test(b.p.text) ? 900 : 1500, k); continue; }
        if (lg === "nfl") ballAt(i, prev.t === b.p.t ? runOf(i - 1) : [], false); ans = null; open = true; mark(box, null, false); box.querySelectorAll(".cb").forEach(t => { t.hidden = b.ft && !/make|miss/.test(t.dataset.k); }); box.classList.toggle("is-two", b.ft);
        ask.replaceChildren(el("h2", null, b.ft ? "Free throw. In or out?" : lg === "nfl" ? "What's the call?" : tm === T(G.a, lg).nick || b.p.t ? "What happens next?" : "What's next?"), el("p", "ask__s", b.ft ? tm + " at the line." : (n + 1) + " of " + of)); fuse.classList.remove("is-on"); void fuse.offsetWidth; fuse.classList.add("is-on"); fuse.style.setProperty("--t", FUSE + "ms");
        await new Promise(ok => { let left = FUSE; C.go = ok; clearInterval(C.i); C.i = setInterval(() => { if (C.k !== k){ clearInterval(C.i); return; } fuse.classList.toggle("is-off", document.hidden); if (document.hidden) return; left -= 100; if (left <= 0) ok(); }, 100); }); clearInterval(C.i); if (C.k !== k) return; open = false; fuse.classList.remove("is-on");
        if (ans) await wait(420, k); const right = ans === b.w; res.push({pick:ans || "none", out:ans ? b.w : "void", ok:right, done:res.length, late:0}); dots.children[n].className = !ans ? "is-void" : right ? "is-yes" : "is-no"; n++; show(i); const run = R.fold(res.map(r => Object.assign({}, r, {pick:r.out === r.pick ? "less" : "h", out:r.out === "void" ? "void" : "less"}))).run;
        const wd = lg === "nfl" ? (b.w === "score" ? (/touchdown!/i.test(b.p.text) ? "Touchdown" : "It's good") : b.w === "turn" ? (/intercepted/.test(b.p.text) ? "Picked off" : "Turnover") : b.w === "run" ? "Run" : /sacked/.test(b.p.text) ? "Sacked" : /incomplete/.test(b.p.text) ? "Incomplete" : "Pass") : {make:/three point/.test(b.p.text) ? "Three. Good" : /dunk/.test(b.p.text) ? "Dunked it" : "Good", miss:/ blocks /.test(b.p.text) ? "Blocked" : "Missed", turn:"Turnover", foul:"Foul"}[b.w];
        ask.replaceChildren(h("div", "ask__v " + (right ? "is-yes" : ans ? "is-no" : ""), el("h2", null, wd + "."), el("p", "ask__s", right ? (run > 2 ? run + " in a row." : "Called it.") : ans ? "You said " + NAME[ans].toLowerCase() + "." : "No call. Too slow."))); box.querySelectorAll(".cb").forEach(t => t.classList.toggle("is-hit", t.dataset.k === b.w)); AR.buzz(right ? [14, 30, 20] : 20); if (b.w === "score" && right) AR.confetti(60);
        await wait(b.w === "score" || b.w === "turn" ? 2600 : 1900, k); box.querySelectorAll(".is-hit").forEach(t => t.classList.remove("is-hit"));
      }
      if (C.k === k) end();
    }
    function end(){
      const right = res.filter(r => r.ok).length, saved = AR.store.get("call_fins") || {}, had = saved[id]; if (!had || had.right < right){ saved[id] = {right, of}; const ids = Object.keys(saved); while (ids.length > 40) delete saved[ids.shift()]; AR.store.set("call_fins", saved); }
      const last = beats[beats.length - 1].p, x = g.away.score > g.home.score ? G.a : g.home.score > g.away.score ? G.h : "", q = right / of, D1 = D0, wd = D1 ? (right > D1.score ? "You beat " + D1.name : right === D1.score ? "Dead even" : D1.name + " wins") : q >= .75 ? "You saw it coming" : q >= .5 ? "Not bad at all" : q >= .3 ? "Lucky it's free" : "Did you watch?"; st.score(g.away.score, g.home.score); st.clock("Final"); st.say(x ? T(x, lg).nick + " win" : "It ends even", "", ""); if (lg === "nfl") st.field({x:null}); rev.replaceChildren(el("b", null, "Last play"), " " + last.text);
      const nx = over().find(y => y.g.id !== id && !(AR.store.get("call_fins") || {})[y.g.id]), url = AR.dareUrl(right, {id, league:lg, replay:1}), text = "I called " + right + " of " + of + " at the end of " + vs(g, lg) + ". Your turn.";
      root.querySelector(".lv__b").replaceChildren(h("div", "pan fe", el("p", "fe__o", "You called"), h("p", "fe__n n", String(right), el("small", null, " of " + of)), el("h2", null, wd + "."), dots, h("div", "nt__b", AR.shareBtn("Share", "btn is-go", {text, url, poster:{over:"The last minutes, called live", title:"I called " + right + " of " + of, sub:vs(g, lg), cells:[res.map(r => r.out === "void" ? "x" : r.ok ? "g" : "r")], sticker:AR.sticker("call"), stickerH:290, tone:q >= .5 ? "green" : "blue"}}), AR.btnIco("swap", "Play it again", "btn btn--ghost", () => finish(id, lg))), nx ? btn("Next finish: " + T(nx.g.away.t, nx.lg).nick + " at " + T(nx.g.home.t, nx.lg).nick, "btn btn--wide", () => finish(nx.g.id, nx.lg, true)) : null, S.live.length ? btn("A game is on. Call it live", "btn btn--wide", () => live(S.live[0].g.id, S.live[0].lg, true)) : null), back);
      if (q >= .5) AR.confetti(130); $("ct-say").textContent = "You called " + right + " of " + of + "."; if (innerWidth < 900) root.querySelector(".fe").scrollIntoView({block:"center", behavior:still() ? "auto" : "smooth"});
    }
  }

  /* ---------- nothing on right now: when the next one starts, and finishes to replay ---------- */
  function remind(g, lg){
    const z = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ""), t0 = Date.parse(g.starts), title = "Call it: " + vs(g, lg), url = location.origin + "/call?id=" + encodeURIComponent(g.id) + "&league=" + lg, G = h("a", "btn is-go btn--wide", ico("cal"), "Google Calendar"), I = h("a", "btn btn--wide", ico("out"), "Calendar file");
    G.href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({action:"TEMPLATE", text:title, dates:z(t0) + "/" + z(t0 + 3 * 3600e3), details:"Call every drive while it is on. " + url}); G.target = "_blank"; G.rel = "noopener";
    I.href = URL.createObjectURL(new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Exile//Call it//EN", "BEGIN:VEVENT", "UID:call-" + lg + "-" + g.id + "@joinexile.com", "DTSTAMP:" + z(AR.now()), "DTSTART:" + z(t0), "DTEND:" + z(t0 + 3 * 3600e3), "SUMMARY:" + title, "DESCRIPTION:Call it live.", "URL:" + url, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + title, "TRIGGER:-PT5M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n")], {type:"text/calendar"})); I.download = "call-it.ics";
    AR.sheet("Don't miss it", el("p", "sub", vs(g, lg) + ", " + AR.whenZ(g.starts) + "."), h("div", "rm", G, I));
  }
  function idle(){
    const soon = ["nfl", "nba"].flatMap(lg => (S.all[lg] ? S.all[lg].games : []).concat(S.soon && S.soon[lg] || []).filter(g => g.state === "pre" && !g.tbd && Date.parse(g.starts) > AR.now()).map(g => ({g, lg}))).sort((a, b) => a.g.starts < b.g.starts ? -1 : 1), want = soon.find(x => x.g.id === S.want), one = want || soon[0], box = V.next; if (!box) return; if (S.live.length && !want){ const x = S.live.find(y => y.g.id === S.want) || first(); return void live(x.g.id, x.lg); }
    const sig = one ? one.g.id : "none"; if (box.dataset.sig === sig) return; box.dataset.sig = sig; if (!one){ AR.fill(box, h("div", "pan nx", h("div", "nx__in", el("h2", null, "No games on the board"), el("p", "sub", (AR.rest() ? AR.rest() + " " : "") + "Replay a finish while you wait.")))); return; }
    const {g, lg} = one, A = T(g.away.t, lg), B = T(g.home.t, lg), same = soon.filter(x => x.g.starts === g.starts).length - 1, n = h("div", "nx", h("div", "nx__bg", lg === "nba" ? ART.court() : ART.stadium(), el("i")), h("div", "nx__m", ART.mark(g.away.t, lg), ART.mark(g.home.t, lg, true)), h("div", "nx__in", el("p", "nx__k", want ? "Starts in" : "Next live game in"), AR.count(el("b", "nx__c n"), g.starts, () => { S.scAt = 0; }), el("h2", null, A.nick + " at " + B.nick), el("p", "nx__w", AR.whenZ(g.starts) + (same > 0 ? ". " + AR.plural(same, "more game starts", "more games start") + " then too." : ".")), h("div", "nx__b", AR.btnIco("cal", "Remind me", "btn is-go", () => remind(g, lg)), btn("How it works", "btn btn--ghost", how)))); n.style.setProperty("--a", A.c1); n.style.setProperty("--h", B.c1); AR.fill(box, n);
  }
  async function home(){
    stopFin(); S.view = "idle"; face(); S.id = ""; S.tick = null; V.next = el("div", "nxw"); V.fins = el("section", "fs"); V.night = el("section", "pan nt"); root.className = "idl"; root.replaceChildren(h("div", "idl__a", V.next, V.fins), h("div", "idl__b", V.how = h("div", "pan hw", el("h2", null, "Four calls. One drive."), h("div", "hw__p", ...["td", "fg", "punt", "to"].map(k => h("span", "hw__i", pic(k, "nfl"), el("b", null, NAME[k]), el("small", "n", "+" + R.PTS[k])))), el("p", "sub", "Your team gets the ball. You say how it ends, before it does. Three right in a row count double.")), V.night)); nightBox(V.night, S.lg); chips(); games(); finishes(V.fins, "Replay the finish", 6);
    const dry = ["nfl", "nba"].filter(lg => S.all[lg] && S.all[lg].next && !S.all[lg].games.some(g => g.state === "pre")); if (dry.length){ S.soon = {}; await Promise.all(dry.map(async lg => { const x = S.all[lg]; try { S.soon[lg] = (await AR.api("scores", Object.assign({league:lg}, lg === "nfl" ? {week:x.next} : {day:x.next}), 6e5)).games; } catch (_) {} })); } if (S.view === "idle") idle();
  }
  function how(){
    const nba = S.view !== "idle" && S.lg === "nba"; AR.how("How it works", nba ? [[pic("even"), "The game is cut into stretches of 3 minutes. Say who wins the next one. Even pays the most."], [pic("more"), "Then say how many points both teams score in it."], ["clock", "A stretch closes when it starts. In its first 45 seconds you can still call it, for a point less."], ["bolt", "Three right in a row count double. Five count triple."], ["tv", "The feed runs a little behind your TV. If it skips something, that call is off. No harm done."]]
      : [[pic("td"), "A team gets the ball. Say how the drive ends."], ["clock", "It closes after three plays, or when the ball crosses midfield. Every play you wait costs a point."], [pic("to"), "Turnover also means stopped on fourth down, a missed or blocked kick, or a safety."], ["bolt", "Three right in a row count double. Five count triple. Drives you skip never hurt."], ["tv", "Your TV is faster than us, so a call needs 30 seconds to set. If the half runs out or the feed skips, the call is off. No harm done."]], "Just for fun. Points stay on this phone and start over every day.");
  }
  function oops(text, again){ stopFin(); S.view = "oops"; face(); root.className = "idl"; root.replaceChildren(h("div", "none pan", STK.empty("oops"), el("h2", null, "No signal"), el("p", null, text), h("div", "actions", btn("Try again", "btn is-go", () => again ? again() : start()), btn("Replay a finish", "btn btn--ghost", home)))); }

  const first = () => { const open = new Set(night().calls.filter(c => !c.out).map(c => c.game)); return S.live.find(y => open.has(y.g.id)) || S.live.find(y => y.lg === S.lg) || S.live[0]; };      /* where your call is, else the best one on */
  async function start(){
    S.favs = SC.favs(); chips(); S.want = EX.q.get("id") || ""; const lgq = EX.q.get("league") === "nba" ? "nba" : EX.q.get("league") === "nfl" ? "nfl" : "", ok = await scores(); if (!ok && !S.want) return oops(S.err || "That did not load. Try again.");
    if (S.dare && !EX.q.get("replay")) AR.fill("ct-dare", h("p", "tag2 tag2--gold", ico("bolt"), S.dare.name + " has " + AR.plural(S.dare.score, "point") + ". Beat that."));
    if (S.want){ const lg = ["nfl", "nba"].find(l => (!lgq || l === lgq) && game(S.want, l)) || lgq || "nfl"; let g = game(S.want, lg); if (!g) try { const d = await AR.api("game", {league:lg, id:S.want}); g = d.game; } catch (_) { S.want = ""; } if (g){ if (g.state === "in" && !EX.q.get("replay")) return live(S.want, lg); if (g.state === "post") return finish(S.want, lg); S.lg = lg; S.soon = S.soon || {}; if (!game(S.want, lg)) S.soon[lg] = [g]; return home(); } }
    if (S.live.length){ const x = first(); return live(x.g.id, x.lg); } home();
  }
  start().catch(() => oops("That did not load. Try again.")); setInterval(beat, 1000); document.addEventListener("visibilitychange", () => { if (!document.hidden) beat(); });
})();
