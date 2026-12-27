/* The brain of The flame (/flame): a fire that belongs to two friends. Both play one daily game a day, or it dies. No page in here, so a test can run it with node.
   A flame   {id, b, men:[{k, n, r, h, j, d}]}     the first one lit it, the second one is the friend. More than two never
             b    the day its lists begin, counted from January 1, 2026
             k    who somebody is: three letters. r how often the name or the hat was changed, the later one counts. h the hat, 0 for his own. j the minute he sat down
             d    the days he played, one letter a day from b on: "-" not played, else what time it was (1 to 62, about 23 minutes each, 63: nobody knows)
     FL.at(ms)                      {d:"2026-12-27", t:1 to 62}    the day of the daily games at that moment (it turns at 4 am in New York, by the clock on the wall) and what time of it
     FL.clean(name)                 16 letters at most, or ""
     FL.make(name, hat, ms)         a new one, I sit there        FL.sit(F, name, hat, ms)   {F, k}, or null when both seats are taken      FL.call(F, k, name, hat)    a new name or hat
     FL.put(F, k, day, t)           he played on that day. Only ever more, never less: the earlier time counts
     FL.pack(F) -> text, FL.open(text) -> F or null      everything it knows, for the live link and for the long one. The same flame always gives the same text
     FL.join(a, b)                  two of the same flame. Comes to the same end in whatever order. Two friends on one free seat: whoever sat down first
     FL.see(F, day)                 what is burning on that day: {
                                      on, n        does it burn, and the days in a row (days on which both played)
                                      did:[a, b]   who has played on that day        both
                                      best         the longest one these two ever had
                                      saved:[a, b] who was the last one to play on a day, and saved it with that
                                      days:[a, b]  how many days each of them played
                                      coal:{left, last}   is there coal for this week, and the last day it was needed
                                      dead         {n, d} the fire that went out last and on which day, when no new one is burning. since   the day the fire was lit
                                    }
     FL.step(n)  FL.STEPS           which of the seven looks it has with n days (0 to 6), and from which day on
     FL.week(F, day)                Monday to Sunday: [{d, did:[a, b], both, coal, now, later}]
   The rules. It is lit on the first day on which both play. After that every day counts on which both played. One day a week may be missed: coal keeps it warm, by itself, new coal comes on Monday and
   with every new fire. A day like that does not count, and it does not hurt. The second one is the end. Today is never judged before it is over.
   Both phones count the same two lists, so both always say the same number. Days that come late (a phone without a connection) are counted like all the others: then it burns again.
   Days that have not come yet (a phone with a wrong clock) are kept and not counted. Nothing in a link is believed. */
(root => {
  "use strict";
  const AB = "-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz", AT = new Map([...AB].map((c, i) => [c, i])), KEEP = 2000, LATE = 63, STEPS = [1, 3, 7, 14, 30, 50, 100];
  const T0 = Date.parse("2026-01-01T12:00:00Z"), num = d => /^\d{4}-\d\d-\d\d$/.test(d) ? Math.round((Date.parse(d + "T12:00:00Z") - T0) / 864e5) : NaN, dayOf = n => new Date(T0 + n * 864e5).toISOString().slice(0, 10), plus = (d, n) => dayOf(num(d) + n), okNum = n => Number.isInteger(n) && n >= 0 && n < 4096;
  const code = (v, n) => { let s = ""; for (let i = 0; i < n; i++){ s = AB[v % 64] + s; v = Math.floor(v / 64); } return s; }, value = s => { let v = 0; for (const c of s) v = v * 64 + AT.get(c); return v; }, isK = (k, n) => typeof k === "string" && k.length === n && [...k].every(c => AT.has(c));
  const rnd = n => { let v = 0; try { v = crypto.getRandomValues(new Uint32Array(1))[0]; } catch (_) { v = Math.floor(Math.random() * 4294967296); } return code(v % 64 ** n, n); }, hash = s => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.codePointAt(0), 16777619); a ^= a >>> 13; a = Math.imul(a, 1540483477); return (a ^ a >>> 15) >>> 0; };
  const clean = n => { const c = [...String(n === null || n === undefined ? "" : n).normalize("NFC").replace(/[\u2018\u2019]/g, "'").replace(/[^\p{L}\p{M}\p{N} .']/gu, "").replace(/\s+/g, " ").trim()].slice(0, 16).join("").trim(); return /[\p{L}\p{N}]/u.test(c) ? c : ""; };

  /* ---------- the clock ---------- */
  let ny = null; const wall = ms => { ny = ny || new Intl.DateTimeFormat("en-CA", {timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", hourCycle:"h23"}); const p = {}; ny.formatToParts(new Date(ms)).forEach(x => { p[x.type] = x.value; }); return {d:p.year + "-" + p.month + "-" + p.day, m:Number(p.hour) * 60 + Number(p.minute)}; };
  const at = ms => { const w = wall(ms), early = w.m < 240; return {d:early ? plus(w.d, -1) : w.d, t:1 + Math.min(61, Math.floor((w.m - 240 + (early ? 1440 : 0)) * 62 / 1440))}; }, minute = ms => Math.min(64 ** 4 - 1, Math.max(0, Math.floor((ms - T0) / 6e4)));

  /* ---------- the flame ---------- */
  const trim = s => s.replace(/-+$/, ""), hatOf = h => Number.isInteger(h) && h >= 0 && h < 64 ? h : 0, first = (a, b) => a.j - b.j || (a.k < b.k ? -1 : 1);      /* who sat down first. The same minute: the one further up in the alphabet */
  /* one way to write it down: whoever lit it, then the first friend who sat down. The lists start at the first day somebody played or sat, and never get longer than KEEP */
  const canon = F => { const [a, ...more] = F.men, two = more.filter(m => m.k !== a.k).sort(first).slice(0, 1); return {id:F.id, b:F.b, men:[a, ...two].map(m => Object.assign({}, m, {d:trim(m.d.slice(0, KEEP))}))}; };
  const make = (name, hat, ms) => { const d = num(at(ms).d); return {id:code(Math.max(0, d), 2) + rnd(3), b:okNum(d) ? d : 0, men:[{k:rnd(3), n:clean(name) || "Me", r:0, h:hatOf(hat), j:minute(ms), d:""}]}; };
  const sit = (F, name, hat, ms) => { const n = clean(name); if (!n || F.men.length > 1) return null; let k; do k = rnd(3); while (k === F.men[0].k); return {F:canon(Object.assign({}, F, {men:F.men.concat({k, n, r:0, h:hatOf(hat), j:minute(ms), d:""})})), k}; };
  const call = (F, k, name, hat) => { const n = clean(name); return canon(Object.assign({}, F, {men:F.men.map(m => m.k !== k || (n || m.n) === m.n && (hat === undefined || hatOf(hat) === m.h) ? m : Object.assign({}, m, {n:n || m.n, h:hat === undefined ? m.h : hatOf(hat), r:Math.min(63, m.r + 1)}))})); };
  const early = (F, b) => b >= F.b ? F : Object.assign({}, F, {b, men:F.men.map(m => Object.assign({}, m, {d:m.d ? "-".repeat(F.b - b) + m.d : ""}))});      /* the lists start earlier: a phone whose clock was ahead lit it */
  const least = (a, b) => { let o = ""; for (let i = 0; i < Math.max(a.length, b.length); i++){ const x = AT.get(a[i] || "-"), y = AT.get(b[i] || "-"); o += AB[x && y ? Math.min(x, y) : x || y]; } return o; };
  const put = (F, k, day, t) => { const d = num(day); if (!okNum(d) || !F.men.some(m => m.k === k)) return F; const G = early(F, Math.min(F.b, d)), i = d - G.b; if (i >= KEEP) return F; return canon(Object.assign({}, G, {men:G.men.map(m => m.k === k ? Object.assign({}, m, {d:least(m.d, "-".repeat(i) + AB[Math.max(1, Math.min(LATE, t | 0 || LATE))])}) : m)})); };
  const newer = (a, b) => b.r > a.r || (b.r === a.r && (b.n > a.n || (b.n === a.n && b.h > a.h))) ? b : a;
  const join = (a, b) => { if (!a || !b || a.id !== b.id || a.men[0].k !== b.men[0].k) return a || b; const lo = Math.min(a.b, b.b), A = early(a, lo), B = early(b, lo), all = new Map(); A.men.concat(B.men).forEach(m => { const x = all.get(m.k); if (!x) all.set(m.k, m); else { const y = newer(x, m); all.set(m.k, {k:m.k, n:y.n, r:y.r, h:y.h, j:Math.min(x.j, m.j), d:least(x.d, m.d)}); } }); return canon({id:a.id, b:lo, men:[...all.values()]}); };

  /* ---------- the link: "1", the id, the first day, then the two, then two letters that check the rest. A link that lost its end in some app is noticed ---------- */
  const enc = new TextEncoder(), dec = new TextDecoder("utf-8", {fatal:true}), check = s => code(hash("flame " + s) % 4096, 2);
  const word = t => { const b = enc.encode(t); let o = ""; for (let i = 0; i < b.length; i += 3){ const v = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0); o += code(v, 4).slice(0, Math.min(4, b.length - i + 1)); } return code(o.length, 2) + o; };
  const words = s => { const b = []; for (let i = 0; i < s.length; i += 4){ const q = s.slice(i, i + 4), v = value(q.padEnd(4, "-")); [v >> 16 & 255, v >> 8 & 255, v & 255].slice(0, q.length - 1).forEach(x => b.push(x)); } return dec.decode(new Uint8Array(b)); };
  const pack = F => { const s = "1" + F.id + code(F.b, 2) + F.men.map(m => m.k + code(m.j, 4) + AB[m.r] + AB[m.h] + word(m.n) + code(m.d.length, 2) + m.d).join(""); return s + check(s); };
  const open = text => { try {
    const s = String(text || ""); if (s.length < 24 || s.length > 9000 || s[0] !== "1" || !isK(s, s.length) || check(s.slice(0, -2)) !== s.slice(-2)) return null; let i = 1; const get = n => { if (i + n > s.length - 2) throw new Error("short"); return s.slice(i, i += n); };
    const id = get(5), b = value(get(2)), men = []; if (!okNum(b)) return null; while (i < s.length - 2){ const k = get(3), j = value(get(4)), r = value(get(1)), h = value(get(1)), n = words(get(value(get(2)))), d = get(value(get(2))); if (clean(n) !== n || !n || d.length > KEEP || men.length > 1 || men.some(m => m.k === k)) return null; men.push({k, n, r, h, j, d:trim(d)}); }
    return men.length ? canon({id, b, men}) : null; } catch (_) { return null; } };
  const okId = id => isK(id, 5);

  /* ---------- what is burning ---------- */
  const mon = n => n - (n + 3) % 7;      /* January 1, 2026 was a Thursday */
  function see(F, today){
    const T = num(today), P = F.men.map(m => i => AT.get(m.d[i] || "-")), out = {on:false, n:0, did:[false, false], both:false, best:0, saved:[0, 0], days:[0, 0], coal:{left:1, last:null, week:[]}, dead:null, since:null}; if (!okNum(T)) return out; let wk = null, burnt = [];
    for (let i = Math.max(0, 0); F.b + i <= T; i++){
      const d = F.b + i, a = P[0](i), c = P[1] ? P[1](i) : 0, both = !!(a && c); if (a) out.days[0]++; if (c) out.days[1]++;
      if (both){ if (!out.on){ out.on = true; out.n = 0; out.since = dayOf(d); out.dead = null; wk = null; burnt = []; out.coal.last = null; } out.n++; out.best = Math.max(out.best, out.n); out.saved[a > c || (a === c && d % 2) ? 0 : 1]++; }
      else if (out.on && d < T){ if (wk === mon(d)){ out.on = false; out.dead = {n:out.n, d:dayOf(d)}; out.n = 0; } else { wk = mon(d); out.coal.last = dayOf(d); burnt.push(d); } }
      if (d === T){ out.did = [!!a, !!c]; out.both = both; }
    }
    out.coal.left = out.on && wk === mon(T) ? 0 : 1; out.coal.all = burnt.map(dayOf); return out;
  }
  const week = (F, today) => { const T = num(today), m = mon(T), C = new Set(); let l = []; for (let q = 0; q < 7 && F.b <= m + q; q++){ if (m + q > T) break; see(F, dayOf(m + q)).coal.all.forEach(d => C.add(d)); } for (let q = 0; q < 7; q++){ const d = m + q, i = d - F.b, did = [0, 1].map(x => !!(F.men[x] && i >= 0 && d <= T && AT.get(F.men[x].d[i] || "-"))); l.push({d:dayOf(d), did, both:did[0] && did[1], coal:C.has(dayOf(d)), now:d === T, later:d > T, before:i < 0}); } return l; };
  const step = n => { let i = 0; while (i + 1 < STEPS.length && n >= STEPS[i + 1]) i++; return i; };

  root.FL = {STEPS, LATE, at, clean, make, sit, call, put, pack, open, join, see, week, step, num, dayOf, plus, okId, since:m => at(T0 + m.j * 6e4).d};
})(typeof window === "undefined" ? globalThis : window);
