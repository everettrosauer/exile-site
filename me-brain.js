/* What this phone did here, all games together: on which days it played, how its nights at a table ended, what it still owes, since when it is here, and which head is its own.
   Every game keeps its own book on the phone. This file reads them, and keeps one small book for what the others forget ("me_book": {d:[days], n:{"<table> <night>": 1 sat there, 2 first, 3 last}, s: since}).
   No page in here and no net, so a test runs it with node (tests/me/brain.mjs). /me and the front page ask the same file, so both say the same number of days.

     MEB.read(get, day, now) -> {days:[...], run:{days, best, today, last}, since, nights:{n, won, last, owe:[{id, d, w, n, at}]}, penny:{w, l, t}, wins, face, any}
          get(key)   what AR.store.get gives.   day(ms) the day of the site, it turns at 4 am in New York (AR.day)
          days       a pick that was locked, a daily game that was finished, a slip, a pack, three cards at a table, a vote: somebody was here and played
          run        in a row until today. Nothing yet today: until yesterday, and today is false
          nights     n: evenings with real games whose end this phone has seen: a result is never given away here. won, last: as often as on the wall of the table, quick rounds too. owe: the newest debt first, n in it: how many times it counts by now
          wins       nights at a table I won, and duels I won against Penny
          any        false: this phone has done nothing at all
     MEB.note(store, day, now)   the same, and writes it down. The days go into the pocket (pocket.js, flame), when that one has counted fewer: it only knows its own games
     MEB.more(flame, run)        the flame of an account and the one of this phone: the longer one */
(root => {
  "use strict"; if (root.MEB) return;
  const BOOK = "me_book", FROM = "2026-09-01", DAYS = 120, NIGHTS = 400;
  const obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, arr = v => Array.isArray(v) ? v : [], isDay = d => typeof d === "string" && /^20\d\d-\d\d-\d\d$/.test(d), json = t => { try { return JSON.parse(t); } catch (_) { return null; } }, int = v => Number.isInteger(v) && v > 0 ? v : 0;
  const plus = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10), gap = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5), safe = f => { try { f(); } catch (_) {} };
  const reader = get => k => { try { return get(k); } catch (_) { return null; } };
  /* the tables of /tonight on this phone: {id, T, me, saw} */
  const tables = g => { const s = obj(g("tonight")), as = obj(s.as); return Object.keys(obj(s.t)).map(id => { const e = obj(s.t[id]), T = json(e.t); return T && typeof T === "object" ? {id, T, me:as[id] || s.me, saw:arr(e.saw), at:Number(e.at) || 0} : null; }).filter(x => x && x.me); };

  function days(get, day, now){
    const g = reader(get), today = day(now), out = new Set(), on = d => { if (isDay(d) && d <= today && d >= FROM) out.add(d); }, at = t => { const n = typeof t === "string" ? Date.parse(t) : Number(t); if (n > 1.7e12 && n < now + 6e5) on(day(n)); };
    arr(obj(g(BOOK)).d).forEach(on);
    /* the games every phone keeps in its pocket: the seven of a day, perfect season, blind rank, slips, the streak */
    safe(() => { const P = obj(g("pocket")); Object.keys(obj(P.days)).forEach(d => { if (Object.values(obj(P.days[d])).some(x => Object.keys(obj(x)).length)) on(d); }); arr(P.slips).concat(arr(P.turns)).forEach(x => at(obj(x).at)); });
    /* three locked picks: in a knockout, or against Penny. What /knockout keeps of them (ko_mine) gets a new time whenever somebody looks at it, and a look is no day: an NBA board says its own day, a football week counts once */
    safe(() => { const x = obj(g("ko_mine_nba")), m = /^nba-(20\d\d-\d\d-\d\d)$/.exec(String(x.b)); if (m && arr(x.picks).length > 2) on(m[1]); }); safe(() => { const x = obj(g("ko_mine")); if (arr(x.picks).length > 2 && obj(g(BOOK)).w !== String(x.b)) at(x.at); });
    ["ko_guest", "ko_guest_nba"].forEach(k => safe(() => { const x = obj(g(k)); if (arr(x.picks).length > 2) at(x.at); })); arr(obj(g("ko_penny")).ids).forEach(i => { const m = /^nba-(20\d\d-\d\d-\d\d)$/.exec(String(i)); if (m) on(m[1]); });
    tables(g).forEach(({T, me}) => safe(() => { Object.values(obj(T.n)).forEach(N => { const p = obj(obj(N).p)[me]; if (Array.isArray(p)) at(p[1] * 6e4); }); Object.keys(obj(T.h)).forEach(q => { if (isDay(q) && arr(T.h[q]).slice(0, 2).includes(me)) on(q); }); }));
    /* the games between friends */
    safe(() => { const s = obj(g("legs")), as = obj(s.as); Object.keys(obj(s.list)).forEach(id => safe(() => { const T = json(s.list[id].t), me = as[id] || s.me, mine = T && obj(T.s)[me], m = T && obj(T.m)[me]; if (mine && arr(mine.l).length) at(mine.t); Object.values(obj(obj(m).a)).forEach(a => at(arr(a)[1])); })); });
    safe(() => Object.values(obj(obj(g("seven")).T)).forEach(x => safe(() => { const D = obj(obj(x.t).days); Object.keys(D).forEach(d => { if (arr(obj(D[d])[x.me]).some(v => typeof v === "number")) on(d); }); })));
    safe(() => Object.values(obj(obj(g("vote")).fires)).forEach(f => at(obj(f).at))); safe(() => Object.values(obj(obj(g("imposter")).live)).concat(obj(obj(g("imposter")).g)).forEach(x => at(obj(x).at))); safe(() => Object.values(obj(obj(g("bookie")).books)).forEach(b => at(obj(b).at))); safe(() => Object.values(obj(obj(g("night")).list)).forEach(e => { const m = obj(obj(obj(e).N).m)[obj(e).who]; if (m && Object.keys(obj(m.a)).length) at(m.at); }));
    /* one try a day, each with a book of its own */
    arr(obj(g("trapdoor")).days).forEach(on); safe(() => { const b = obj(g("scramble_day")); if (b.m) on(b.d); if (isDay(b.last)) on(b.last); }); safe(() => { const k = obj(g("scramble")); if (k.today > 0) on(k.day); }); safe(() => { const k = obj(g("kick")); if (k.dayBest > 0) on(k.day); });
    safe(() => { const P = obj(g("perfect")); Object.values(obj(P.today)).forEach(t => { const d = obj(obj(P.done)[obj(t).key]); if (Number.isFinite(d.w)) on(t.day); }); }); Object.keys(obj(g("call_days"))).forEach(on); arr(obj(g("iq")).hist).forEach(x => at(obj(x).at)); safe(() => Object.values(obj(obj(g("pickem")).s)).forEach(x => at(obj(x).at)));
    on(obj(g("locker")).day);
    return [...out].sort();
  }

  function run(list, today){
    const D = new Set(list), on = D.has(today); let last = on ? today : plus(today, -1), n = 0, best = 0, row = 0, was = ""; for (let d = last; D.has(d); d = plus(d, -1)) n++; if (!n) last = ""; list.forEach(d => { row = was && plus(was, 1) === d ? row + 1 : 1; was = d; best = Math.max(best, row); }); return {days:n, best, today:on, last};
  }

  function nights(get, day){
    const g = reader(get), N = {}, owe = [], book = obj(obj(g(BOOK)).n); Object.keys(book).forEach(k => { if (/^[a-z0-9]{4,12} (20\d\d-\d\d-\d\d|q\d{9})$/.test(k) && [1, 2, 3].includes(book[k])) N[k] = book[k]; });
    tables(g).forEach(({id, T, me, saw}) => safe(() => {
      const H = obj(T.h), hid = q => { const n = obj(T.n)[q]; return !!n && !n.o && !saw.includes(q); };      /* its cards still lie there and nobody has shown me the end: not a word about it */
      /* a night I sat at: I was last or first, or my cards still lie there, or this phone has shown me its end (the cards of an older one are gone, T.n keeps three). A quick round counts when it stands on the wall against me or for me, so both say the same number of times */
      Object.keys(H).forEach(q => { const [z, a] = arr(H[q]), n = obj(T.n)[q]; if (!(isDay(q) || /^q\d{9}$/.test(q) && +q.slice(1) * 1e4 < 1798783200000 /* counts in tonight-brain.js: a quick round of this year moves the debt and stands on no wall */) || hid(q) || !(z === me || a === me || isDay(q) && (n ? !n.o && obj(n.p)[me] : saw.includes(q)))) return; N[id + " " + q] = z === me ? 3 : a === me ? 2 : 1; });
      Object.keys(obj(T.b)).forEach(q => { const x = arr(T.b[q]), at = isDay(q) ? Date.parse(q + "T17:00:00Z") + 432e5 : /^q\d{9}$/.test(q) ? +q.slice(1) * 1e4 : 0; if (!at || x[1] || !H[q] || (x[4] || arr(H[q])[0]) !== me || hid(q) || !String(x[0] || "") || x[0] === "gets exiled") return; owe.push({id, d:isDay(q) ? q : day(at), w:String(x[0]).slice(0, 40), n:int(x[3]) || 1, at}); });
    }));
    const v = Object.values(N); return {n:Object.keys(N).filter(k => isDay(k.slice(-10))).length, won:v.filter(x => x === 2).length, last:v.filter(x => x === 3).length, owe:owe.sort((a, b) => b.at - a.at || (a.id < b.id ? -1 : 1)), book:N};
  }

  /* the first day: whatever lies on this phone and has a date. "app" counts the days it was opened (shell.js) */
  function since(get, day, now, list){
    const g = reader(get), today = day(now), L = (list || days(get, day, now)).concat(obj(g(BOOK)).s, g("since"), obj(g("me_seen")).d, obj(g("locker")).day), a = obj(g("app")), ms = v => { const n = Number(v) || 0; if (n > 1.7e12 && n < now + 6e5) L.push(day(n)); }; if (isDay(a.last) && int(a.days)) L.push(plus(a.last, 1 - a.days));
    Object.values(obj(g("rooms"))).forEach(r => ms(arr(r)[1])); Object.values(obj(obj(g("vote")).fires)).forEach(f => ms(obj(f).at)); ms(obj(g("seat_ok")).at); tables(g).forEach(x => ms(x.at)); return L.filter(d => isDay(d) && d >= FROM && d <= today).sort()[0] || today;
  }

  /* one head for one person: the one the others see at the table */
  function face(get){
    const g = reader(get), ok = x => typeof x === "string" && /^[a-z0-9]{1,8}$/.test(x), f = g("call_face"); if (ok(f)) return f;
    const t = tables(g).sort((a, b) => b.at - a.at).map(x => obj(obj(x.T.m)[x.me]).x).find(ok); if (t) return t; const w = g("guy"); return typeof w === "string" && w ? w : "";
  }

  function read(get, day, now){
    const g = reader(get), D = days(get, day, now), N = nights(get, day), p = obj(g("ko_penny")), penny = {w:int(p.w), l:int(p.l), t:int(p.t)}; return {days:D, run:run(D, day(now)), since:since(get, day, now, D), nights:N, penny, wins:N.won + penny.w, face:face(get), any:D.length > 0 || N.n > 0};
  }

  const more = (f, r) => { f = obj(f); r = obj(r); const a = int(f.days), b = int(r.days); return {days:Math.max(a, b), best:Math.max(int(f.best), int(r.best), a, b), today:!!(f.today || r.today)}; };

  function note(store, day, now){
    const get = k => store.get(k), R = read(get, day, now), today = day(now), keys = Object.keys(R.nights.book).sort((a, b) => a.slice(-10) < b.slice(-10) ? -1 : 1).slice(-NIGHTS), book = {d:R.days.slice(-DAYS), n:Object.fromEntries(keys.map(k => [k, R.nights.book[k]])), s:R.since}, week = obj(get("ko_mine")); if (arr(week.picks).length > 2) book.w = String(week.b);
    if (R.any && JSON.stringify(book) !== JSON.stringify(store.get(BOOK))) safe(() => store.set(BOOK, book));
    safe(() => {
      const P = store.get("pocket"), f = Object.assign({days:0, best:0, last:""}, obj(obj(P).flame)), r = R.run; if (!r.last || f.last > today) return;
      /* a row the pocket began goes on where the other games took it over */
      const n = f.last && f.last <= r.last && gap(f.last, r.last) <= r.days ? Math.max(r.days, int(f.days) + gap(f.last, r.last)) : f.last === r.last ? Math.max(r.days, int(f.days)) : r.days, best = Math.max(int(f.best), r.best, n);
      if (f.last < r.last || f.last === r.last && (f.days < n || f.best < best)) store.set("pocket", Object.assign({v:1}, obj(P), {flame:{days:n, best, last:r.last}})); R.run = Object.assign({}, r, {days:Math.max(n, f.last === r.last ? int(f.days) : 0), best});
    });
    return R;
  }

  const MEB = {BOOK, days, run, nights, since, face, read, more, note}; root.MEB = MEB; if (typeof module !== "undefined" && module.exports) module.exports = MEB;
})(typeof window === "undefined" ? globalThis : window);
