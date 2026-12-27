/* The brain of Called it (/calledit): what people can call, when it is decided, the sealed paper, the names under it, the link. No page in here, so a test can run it with node.
     CALLED.clubs(lg, day) men(lg, pos, day) margins(lg)   what somebody can say about them: [{k, t: the words, due}]. day: "2026-12-27". A call whose day is over is not offered
     CALLED.dueAt(due)      when it is decided, in ms. due: "2027-02-14" (11 pm in New York, the games are over by then), "2027-06" (its last day) or a whole time "2026-12-28T04:30Z"
     CALLED.dueSay(due)     "February 14, 2027", "June 2027"
     A paper                what is sealed: {id, kind, lg, t, num, nm, txt, s: how sure 0 to 2, due, hide: closed until then, by, g: the game, m: by how much, at: the clock of the phone}
     CALLED.seal(paper) paper(text)       the text that goes into the sealed room, and back. null when it is not one
     A call                 {p: paper, ref: code + key of the sealed room or "", rows:[{k: the phone, s: 1 with you | 2 no shot, by, n: how often changed, a: when}], res: {r: 1 right | 2 wrong | 0 not decided, at, by} or null}
     CALLED.pack(call) open(text)         what goes around: the live room, always the same text for the same call
     CALLED.join(a, b) later(a, b)        two phones know something different: the same name twice, the one changed more often counts. The result, the later one counts. Every phone comes to the same end
     CALLED.wire(call) unwire(text)       the long link, for when there is no server. Three letters check the rest, so a link that lost its end is noticed
     CALLED.serial(id)      the number on the paper, the same on every phone
   What is in the live room never changes what the paper says: the page reads the sealed one and only believes that (calledit.js, prove). */
(root => {
  "use strict";
  const MOST = 120, WORDS = 90, KINDS = ["club", "man", "game", "own"], SURE = ["A feeling", "Pretty sure", "Lock of my life"];
  const hash = s => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.codePointAt(0), 16777619); a ^= a >>> 13; a = Math.imul(a, 1540483477); return (a ^ a >>> 15) >>> 0; };
  const cut = (s, n) => [...String(s === null || s === undefined ? "" : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, " ").replace(/\s+/g, " ").trim()].slice(0, n).join("").trim(), clean = s => cut(s, 14), words = s => cut(s, WORDS);
  const newId = () => { const L = "abcdefghijkmnpqrstuvwxyz23456789", b = root.crypto.getRandomValues(new Uint8Array(8)); return [...b].map(x => L[x & 31]).join(""); }, serial = id => String(10000 + hash("no " + id) % 90000).replace(/(\d\d)(\d{3})/, "$1 $2");

  /* ---------- the year. The Super Bowl is the second Sunday of February, everything else hangs on it ---------- */
  const plus = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10), dow = d => new Date(d + "T12:00:00Z").getUTCDay(), bowlOf = y => { const f = y + "-02-01"; return plus(f, (7 - dow(f)) % 7 + 7); };
  const year = day => { const y = Number(day.slice(0, 4)), b = bowlOf(y), bowl = day <= b ? b : bowlOf(y + 1), n = day <= y + "-06-30" ? y : y + 1; return {bowl, reg:plus(bowl, -35), first:plus(bowl, -21), semi:plus(bowl, -14), trade:(day <= y + "-09-30" ? y : y + 1) + "-09", april:n + "-04", may:n + "-05", june:n + "-06", feb:(day <= y + "-02-20" ? y : y + 1) + "-02"}; };
  const endOf = m => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0, 12)).toISOString().slice(0, 10), nyHour = t => Number(new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", hour:"2-digit", hourCycle:"h23"}).format(t));
  const eleven = d => { const t = Date.parse(d + "T23:00:00-05:00"); return nyHour(t) === 23 ? t : t - 36e5; }, isDay = s => /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s), isMonth = s => /^20\d\d-(0[1-9]|1[0-2])$/.test(s), isTime = s => /^20\d\d-\d\d-\d\dT\d\d:\d\dZ$/.test(s) && !isNaN(Date.parse(s));
  const okDue = s => typeof s === "string" && (isDay(s) || isMonth(s) || isTime(s)), dueAt = due => isTime(due) ? Date.parse(due) : eleven(isMonth(due) ? endOf(due) : due);
  const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const dueSay = (due, short) => isMonth(due) ? MON[Number(due.slice(5)) - 1] + (short ? "" : " " + due.slice(0, 4)) : (d => MON[Number(d.slice(5, 7)) - 1] + "\u00a0" + Number(d.slice(8)) + (short ? "" : ", " + d.slice(0, 4)))(isTime(due) ? nyDay(Date.parse(due)) : due);
  const nyDay = t => new Date(t - 5 * 36e5).toISOString().slice(0, 10), tonight = day => new Date(eleven(day) + 18e5).toISOString().slice(0, 16) + "Z", monday = day => plus(day, (8 - dow(day)) % 7);

  /* ---------- what people can say. Never mean about a real man ---------- */
  const live = (L, day) => L.filter(x => dueAt(x.due) > eleven(plus(day, -1)));
  const clubs = (lg, day) => { const Y = year(day); return live(lg === "nba" ? [{k:"title", t:"win it all", due:Y.june}, {k:"miss", t:"miss the playoffs", due:Y.april}, {k:"final", t:"make the Finals", due:Y.june}, {k:"in", t:"make the playoffs", due:Y.april}, {k:"one", t:"lose in the first round", due:Y.may}, {k:"sixty", t:"win 55 games", due:Y.april}]
    : [{k:"title", t:"win the Super Bowl", due:Y.bowl}, {k:"miss", t:"miss the playoffs", due:Y.reg}, {k:"one", t:"lose their first playoff game", due:Y.first}, {k:"final", t:"make the Super Bowl", due:Y.semi}, {k:"in", t:"make the playoffs", due:Y.reg}, {k:"div", t:"win the division", due:Y.reg}], day); };
  const men = (lg, pos, day) => { const Y = year(day), w = lg === "nba" ? plus(day, 7) : monday(day), on = lg === "nba" ? day <= Y.april + "-12" || day >= year(day).april.slice(0, 4) - 1 + "-10-20" : day <= Y.reg && day >= plus(Y.reg, -125); return live(lg === "nba" ? [on && {k:"forty", t:"gets 40 this week", due:w}, {k:"mvp", t:"is the MVP", due:Y.may}, on && {k:"fifty", t:"gets 50 this week", due:w}, on && {k:"triple", t:"gets a triple double this week", due:w}, {k:"ring", t:"wins a ring", due:Y.june}, {k:"moved", t:"gets traded", due:Y.feb}].filter(Boolean)
    : (pos === "QB" ? [{k:"mvp", t:"is the MVP", due:Y.bowl}, on && {k:"four", t:"throws 4 touchdowns this week", due:w}, {k:"ring", t:"wins the Super Bowl", due:Y.bowl}, on && {k:"yards", t:"throws for 300 this week", due:w}, {k:"sbmvp", t:"is the Super Bowl MVP", due:Y.bowl}, {k:"moved", t:"gets traded", due:Y.trade}]
    : [on && {k:"two", t:"scores twice this week", due:w}, {k:"sbmvp", t:"is the Super Bowl MVP", due:Y.bowl}, on && {k:"hundred", t:"gets 100 yards this week", due:w}, {k:"ring", t:"wins the Super Bowl", due:Y.bowl}, {k:"moved", t:"gets traded", due:Y.trade}]).filter(Boolean), day); };
  const margins = lg => (lg === "nba" ? [0, 5, 10, 20, 30] : [0, 4, 8, 14, 21]).map(m => ({m, t:m ? "by " + m + " or more" : "that is all"})), when = day => { const Y = year(day); return [{t:"Tonight", due:tonight(day)}, {t:"This week", due:plus(day, 7)}, {t:"End of the season", due:Y.bowl}, {t:"New Year's", due:(day.slice(5) > "12-20" ? Number(day.slice(0, 4)) + 1 : Number(day.slice(0, 4)) + 1) + "-01-01"}]; };

  /* ---------- the paper ---------- */
  const str = x => typeof x === "string" ? x : "", int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b ? x : a;
  const row1 = p => [1, p.id, p.kind, p.lg, p.t, p.num, p.nm, p.txt, p.s, p.due, p.hide ? 1 : 0, p.by, p.g, p.m, p.at];
  const paper1 = a => { if (!Array.isArray(a) || a[0] !== 1 || !/^[a-z0-9]{8}$/.test(a[1]) || !KINDS.includes(a[2]) || !okDue(a[9])) return null; const txt = words(a[7]); if (!txt) return null;
    return {id:a[1], kind:a[2], lg:a[3] === "nba" || a[3] === "nfl" ? a[3] : "", t:/^[A-Z]{2,4}$/.test(str(a[4])) ? a[4] : "", num:/^\d{1,2}$/.test(str(a[5])) ? a[5] : "", nm:cut(str(a[6]), 30), txt, s:int(a[8], 0, 2), due:a[9], hide:a[10] === 1, by:clean(str(a[11])) || "Somebody", g:/^\d{1,14}$/.test(str(a[12])) ? a[12] : "", m:int(a[13], 0, 99), at:Number.isFinite(a[14]) ? a[14] : 0}; };
  const json = t => { try { return JSON.parse(t); } catch (_) { return null; } }, seal = p => JSON.stringify(row1(p)), paper = t => paper1(json(t)), same = (a, b) => !!a && !!b && seal(a) === seal(b);

  /* ---------- the names under it, and how it ended ---------- */
  const best = (a, b) => a.n !== b.n ? (a.n > b.n ? a : b) : JSON.stringify([a.s, a.by, a.a]) >= JSON.stringify([b.s, b.by, b.a]) ? a : b;
  const join = (...L) => { const M = new Map(); L.flat().forEach(r => { if (!r || !/^[a-z0-9]{4}$/.test(r.k || "") || (r.s !== 1 && r.s !== 2) || !r.by) return; const q = {k:r.k, s:r.s, by:r.by, n:int(r.n, 1, 99), a:int(r.a, 0, 4e9)}, had = M.get(q.k); if (had) q.a = had.a = Math.min(q.a, had.a); M.set(q.k, had ? best(had, q) : q); }); return [...M.values()].sort((a, b) => a.a - b.a || (a.k < b.k ? -1 : 1)).slice(0, MOST); };
  const okRes = r => r && [0, 1, 2].includes(r.r) && Number.isFinite(r.at) ? {r:r.r, at:r.at, by:clean(r.by)} : null, later = (a, b) => { a = okRes(a); b = okRes(b); if (!a || !b) return a || b; return a.at !== b.at ? (a.at > b.at ? a : b) : JSON.stringify([a.r, a.by]) >= JSON.stringify([b.r, b.by]) ? a : b; };
  const okRef = s => /^[0-9A-Za-z]{10}[0-9A-Za-z_-]{22}$/.test(s || "") ? s : "";
  const pack = c => JSON.stringify([1, row1(c.p), okRef(c.ref), join(c.rows || []).sort((a, b) => a.k < b.k ? -1 : 1).map(r => [r.k, r.s, r.by, r.n, r.a]), okRes(c.res) ? [c.res.r, c.res.at, clean(c.res.by)] : 0]);
  const open = t => { const a = json(t), p = Array.isArray(a) && a[0] === 1 ? paper1(a[1]) : null; return p ? {p, ref:okRef(a[2]), rows:join((Array.isArray(a[3]) ? a[3] : []).filter(Array.isArray).map(r => ({k:str(r[0]), s:r[1], by:clean(str(r[2])), n:r[3], a:r[4]}))), res:Array.isArray(a[4]) ? okRes({r:a[4][0], at:a[4][1], by:str(a[4][2])}) : null} : null; };

  /* ---------- the long link ---------- */
  const AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", to64 = t => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), from64 = s => { try { return new TextDecoder("utf-8", {fatal:true}).decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))); } catch (_) { return null; } }, sum = s => { const n = hash("c " + s); return AB[n & 63] + AB[n >> 6 & 63] + AB[n >> 12 & 63]; };
  const wire = c => { const s = to64(pack(c)); return "c" + sum(s) + s; }, unwire = t => { const m = /^c([\w-]{3})([\w-]{20,})/.exec(String(t || "")); return m && sum(m[2]) === m[1] ? open(from64(m[2])) : null; };

  /* ---------- where it stands, and the shelf ---------- */
  const state = (c, now) => c.res && c.res.r ? c.res.r === 1 ? "right" : "wrong" : dueAt(c.p.due) <= now ? "due" : c.p.hide ? "shut" : "wait", split = c => ({yes:(c.rows || []).filter(r => r.s === 1), no:(c.rows || []).filter(r => r.s === 2)}), record = L => ({right:L.filter(c => c.res && c.res.r === 1).length, all:L.filter(c => c.res && c.res.r).length});

  root.CALLED = {SURE, WORDS, clubs, men, margins, when, year, dueAt, dueSay, okDue, seal, paper, same, pack, open, join, later, wire, unwire, state, split, record, serial, newId, clean, words, hash, plus};
})(typeof window === "undefined" ? globalThis : window);
