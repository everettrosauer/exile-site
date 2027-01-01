/* Who this phone plays with: the same people in every game. Nobody signs up here: every game between friends keeps its table on the phone anyway, and this file reads them.
   The table of /tonight is the home of a group (names, faces, debts, an evening of its own). The other games hang on it. No net, nothing is written down here.
   Loaded late, only when one of these is in the store: a stranger never pays for it (crews_ in vote.js shows how): tonight legs vote imposter bookie party capsules draft_crew squares wheel

     US.crews()       newest first, five at most: [{id, k, men:[{n, x, l, me}], at, url, night, more:[{k, id, at, url}]}]
          k     which game it is from: "tonight" "legs" "vote" "imposter" "bookie" "party" "capsule" "draft" "squares" "wheel"
          men   n the name, x the head and l what it wears (null: this game has names only), me: that is this phone. Me first, then the others the way they sat down
          at    when this phone last had it in the hand, in ms (0: not known)
          url   the way there, "/tonight#r=<32 letters>" when there is a live link
          night 0..6 (Sunday is 0) when the table has an evening of its own (/tonight, "Make Wednesday our night"), else null
          more  the other games of the same people, newest first
     US.mates(crew)   the names without mine.   US.words(crew, 4)  "Riley, Kim, Ana and Theo".   US.key(name)  two names are the same person when this is the same
     US.face(man)     what AR.guy draws
     US.row(men => {}, {min, not, title, k, only})   null, or one row with up to five faces: "Same people", "Riley, Kim, Ana and Theo". A tap hands over the men and the row goes away. min: that many at least, me too. not: names that are in already. only: "tonight", a game that wants their table
     US.chips(man => {})   null, or up to five of them as small buttons with a face, for a page that wants one name (/exile)
     US.open(crew)    goes there
     US.pass("vote", crew)  US.got("vote")     another game opens with everybody in it: the first one puts it down here, the second one picks it up when that page opens (once, for ten minutes)
   The table is the home of the other games (x in tonight-brain.js). All of these may be called as often as a page likes, they do something once:
     US.lit("vote", room, names)     a game has its live link {code, key}. Did it come from a table, or are these all the people of one (whole), its link goes on that table, and everybody who opens the table sees it. Was somebody of them taken off a vote, a book or the Imposter: not by itself. Gives back a promise, kept when it lies there. A fourth word, true: it comes up again with me as the one who did something (/legs, a new slip)
     US.over(room)                   it is over, and nobody has to have seen how it went for that (the last vote is in)
     US.end(room)                    it is over, and this phone saw how it went: on the other phones of the table it says so once ("See who won.")
     US.me(room)                     my name at the table this game hangs on, or "".   US.men(room)  everybody of it, me first, or []
     US.back(room)                   null, or the small link "Our table" for a game that is on one
     US.foot("legs", room, made, names)     for the end of a page: that link, or a row that puts the game on my table. Hidden when there is neither. names: only a table with most of these people
     US.more(o)                      "More with these five" for the page of the table: {T, me, name}
   The same people: two lists are one group when two thirds of the smaller one have the same names, and two people at least. tests/people/brain.mjs */
(root => {
  "use strict"; if (root.US) return;
  const AR = root.AR, EX = root.EX, KEYS = ["tonight", "legs", "vote", "imposter", "bookie", "party", "capsules", "draft_crew", "squares", "wheel"], MOST = 5, PASS = "us_pass", WAIT = 6e5, FROM = "us_from";
  const obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, arr = v => Array.isArray(v) ? v : [], key = n => String(n || "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""), ms = v => { const n = Number(v) || 0; return n > 0 && n < 1e11 ? n * 1000 : n; }, json = t => { try { return JSON.parse(t); } catch (_) { return null; } };
  const name = n => String(n === null || n === undefined ? "" : n).replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 18), head = x => typeof x === "string" && /^[a-z0-9]{1,8}$/.test(x) ? x : null, looks = l => { const o = obj(l), out = {}; Object.keys(o).forEach(k => { if (/^[a-z]$/.test(k) && typeof o[k] === "string" && /^[a-z0-9_]{1,16}$/.test(o[k])) out[k] = o[k]; }); return Object.keys(out).length ? out : null; };

  /* every game in its own way: what it keeps -> [{k, id, men, at}]. Whatever is broken in there is only left out */
  function read(get){
    const g = k => { try { return get(k); } catch (_) { return null; } }, rooms = obj(g("rooms")), mine = key(String(g("ko_name") || "").split(" ")[0]), out = [], add = (k, id, men, at, o) => { const L = []; men.forEach(m => { if (m && m.n && !L.some(x => key(x.n) === key(m.n))) L.push(m); }); if (L.length > 1 && L.length < 25) out.push(Object.assign({id:String(id), k, men:L.filter(m => m.me).concat(L.filter(m => !m.me)), at:ms(at), night:null}, o)); };
    const live = (k, id) => { const r = arr(rooms[k + " " + id]); return typeof r[0] === "string" && /^[0-9A-Za-z_-]{32}$/.test(r[0]) ? {url:"/" + k + "#r=" + r[0], at:ms(r[1])} : null; }, named = (L, me) => arr(L).map(n => ({n:name(n), x:null, l:null, me:!!key(n) && (key(n) === mine || !!me && key(n) === key(me))})), safe = f => { try { f(); } catch (_) {} };
    /* a game where people have keys: the table says who I am there */
    const keyed = (k, id, m, me, at, o) => add(k, id, Object.keys(obj(m)).filter(w => obj(m[w]).n && !m[w].g).map(w => ({n:name(m[w].n), x:head(m[w].x), l:looks(m[w].l), me:w === me})), at, Object.assign({url:(live(k, id) || {url:"/" + k}).url}, o));
    { const s = obj(g("tonight")), as = obj(s.as); Object.keys(obj(s.t)).forEach(id => safe(() => { const T = json(s.t[id].t), me = as[id] || s.me; if (!T || !obj(T.m)[me] || T.m[me].g) return; const o = arr(T.o)[0]; keyed("tonight", id, T.m, me, s.t[id].at, Object.assign({night:Number.isInteger(o) && o >= 0 && o < 7 ? o : null}, live("tonight", id) ? null : {old:true})); })); }
    { const s = obj(g("legs")), as = obj(s.as); Object.keys(obj(s.list)).forEach(id => safe(() => { const T = json(s.list[id].t), me = as[id] || s.me; if (T && obj(T.m)[me]) keyed("legs", id, T.m, me, s.list[id].at); })); }
    const lists = (k, list, me, at, id) => { const r = id && live(k, id); add(k, id || arr(list).map(key).sort().join("-"), named(list, me), at || (r ? r.at : 0), {url:r ? r.url : "/" + k}); };
    { const s = obj(g("vote")), F = obj(s.fires); Object.keys(F).forEach(id => safe(() => lists("vote", F[id].names, F[id].me || s.me, F[id].at, id))); arr(s.crews).forEach(l => lists("vote", l, s.me, 0)); }
    { const s = obj(g("imposter")), L = obj(s.live); Object.keys(L).forEach(id => safe(() => { const T = json(L[id].t); lists("imposter", arr(T[5]).filter(x => !x[4]).map(x => x[1]), s.me, L[id].at, id); })); arr(s.crews).forEach((l, i) => lists("imposter", l, s.me, i ? 0 : obj(s.g).at)); }
    { const s = obj(g("bookie")), K = obj(s.books); Object.keys(K).forEach(id => safe(() => lists("bookie", String(K[id].t).split("\n")[1].split(";")[4].split(","), s.mine, K[id].at, id))); lists("bookie", s.crew, s.mine, 0); }
    { const s = obj(g("party")), P = obj(s.pools); Object.keys(P).forEach(id => safe(() => { const p = P[id], r = live("party", id); lists("party", arr(p.list).map(m => m.n), p.me, r ? r.at : obj(p.mine).at, id); })); }
    { const s = obj(g("capsules")), L = obj(s.list); Object.keys(L).forEach(id => safe(() => lists("capsule", json(L[id].c)[6], s.me, L[id].at, id))); }
    { const d = obj(g("draft_crew")), q = obj(g("squares")); lists("draft", d.names || d.crew, "", 0); lists("squares", q.crew || q.names, "", 0); lists("wheel", obj(g("wheel")).names, "", 0); }
    return out;
  }
  const same = (a, b) => { const B = new Set(b.men.map(m => key(m.n))), n = a.men.filter(m => B.has(key(m.n))).length; return n > 1 && n * 3 >= 2 * Math.min(a.men.length, b.men.length); };
  /* stricter, for a game that goes on a table without being asked: nobody of the table is missing in it (all), and nobody from outside is in it either (whole). Whoever was left out would read there that the others started something, and a vote without somebody is nobody else's business */
  const fits = (k, w) => k === w || k.length > 8 && w.startsWith(k);      /* the Imposter cuts a long name after twelve letters */
  const all = (c, names) => { const K = arr(names).map(key).filter(Boolean); return c.men.length > 1 && c.men.every(m => K.some(k => fits(k, key(m.n)))); }, whole = (c, names) => all(c, names) && arr(names).every(n => !key(n) || c.men.some(m => fits(key(n), key(m.n))));
  const RANK = {tonight:2, legs:1}, rank = c => RANK[c.k] || 0;
  function crews(get){
    const all = read(get || (k => AR.store.get(k))).sort((a, b) => rank(b) - rank(a) || b.at - a.at || (a.id < b.id ? -1 : 1)), out = [];
    all.forEach(c => { const home = out.find(x => same(x, c)); if (home){ home.at = Math.max(home.at, c.at); const it = {k:c.k, id:c.id, at:c.at, url:c.url}, linked = x => x.url.includes("#"), i = home.more.findIndex(x => x.k === c.k && !linked(x)); if (linked(c) ? c.url !== home.url && !home.more.some(x => x.url === c.url) : c.k !== home.k && !home.more.some(x => x.k === c.k)){ if (i >= 0) home.more[i] = it; else home.more.push(it); } } else out.push(Object.assign({more:[]}, c)); });
    /* a game with names only: the head somebody has at a table is his head here, too */
    const heads = new Map(); all.forEach(c => c.men.forEach(m => { if (m.x && !heads.has(key(m.n))) heads.set(key(m.n), m); })); out.forEach(c => { c.men.forEach(m => { const h = !m.x && heads.get(key(m.n)); if (h){ m.x = h.x; m.l = h.l; } }); c.more.sort((a, b) => b.at - a.at); });
    return out.sort((a, b) => b.at - a.at || rank(b) - rank(a) || (a.id < b.id ? -1 : 1)).slice(0, MOST);
  }

  const mates = c => (c.men || c).filter(m => !m.me).map(m => m.n), words = (c, n) => { const l = mates(c), L = l.length > (n || 4) ? l.slice(0, (n || 4) - 1).concat((l.length - (n || 4) + 1) + " more") : l; return L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1]; };
  const US = {KEYS, MOST, key, read, crews, same, all, whole, mates, words}; root.US = US; if (typeof document === "undefined" || !AR) return;

  /* ---------- on a page ---------- */
  const {h, ico, store} = AR, el = EX.el, heads = (c, P) => AR.cast(c.men.map(m => m.n), () => P.map(m => AR.guy(face(m)))) /* two with the same head are told apart among these people, whoever else is on the page */, face = m => m.me ? {id:m.x || store.get("call_face") || "us" + key(m.n), name:m.n, look:m.l || (AR.look && Object.keys(AR.look()).length ? AR.look() : undefined)} : {id:m.x || "us" + key(m.n), name:m.n, look:m.l || undefined};
  /* the looks come along at once, so they are there when somebody gets to a place that asks for names. css().then: now they are */
  let dressed = null; const css = () => dressed || (dressed = new Promise(ok => { const l = el("link"); l.rel = "stylesheet"; l.href = "/people.css"; l.onload = l.onerror = () => ok(); document.head.append(l); })); css();
  function row(fn, o){
    o = o || {}; const not = new Set(arr(o.not).map(key)), min = o.min || 2, c = crews().find(c => (!o.only || c.k === o.only) && (!o.like || same({men:arr(o.like).map(n => ({n}))}, c)) && c.men.length >= min && c.men.some(m => !m.me && !not.has(key(m.n)))); if (!c) return null;
    const b = el("button", "us-row"), P = c.men.filter(m => !m.me).concat(c.men.filter(m => m.me)).slice(0, 5); b.type = "button"; b.append(h("span", "us-row__f", ...heads(c, P)), h("span", "us-row__t", el("b", null, o.title || "Same people"), el("small", null, words(c, 4))), ico("plus"));
    b.addEventListener("click", () => { try { AR.snd("pop"); } catch (_) {} b.remove(); if (o.k) tie(o.k, c); fn(c.men.map(m => Object.assign({}, m)), c); }); return b;
  }
  /* one of them only (/exile): up to five faces with a name, never me. A tap hands over that one */
  function chips(fn, o){
    o = o || {}; const c = crews().find(c => c.men.some(m => !m.me)); if (!c) return null; const n = el("div", "us-men"); n.setAttribute("role", "group"); n.setAttribute("aria-label", o.title || "Your people");
    c.men.filter(m => !m.me).slice(0, 5).forEach(m => { const b = el("button", "us-man"); b.type = "button"; b.append(...heads(c, [m]), el("span", null, m.n)); b.addEventListener("click", () => fn(Object.assign({}, m), b)); n.append(b); }); return n;
  }
  const tie = (k, c) => { if (c && c.k === "tonight"){ const f = obj(store.get(FROM)); f[k] = [c.id, Date.now()]; store.set(FROM, f); } };
  /* to another game with everybody in it. It waits on this phone, not in the address, and only for a moment */
  const pass = (to, c, o) => { store.set(PASS, Object.assign({to, at:Date.now(), men:c.men, from:c.k === "tonight" ? c.id : ""}, o)); }, got = to => { const p = obj(store.get(PASS)); if (p.to !== to) return null; store.set(PASS, null); if (!(Math.abs(Date.now() - p.at) < WAIT)) return null; if (/^[a-z0-9]{6}$/.test(p.from || "")) tie(to, {k:"tonight", id:p.from}); const men = arr(p.men).map(m => ({n:name(obj(m).n), x:head(obj(m).x), l:looks(obj(m).l), me:!!obj(m).me})).filter(m => m.n); return men.length > 1 ? men : null; };
  const open = c => { if (c.k === "tonight" && c.old){ const s = obj(store.get("tonight")); if (obj(s.t)[c.id]) store.set("tonight", Object.assign(s, {last:c.id})); } location.href = c.url; };

  /* ---------- the table is the home ---------- */
  const code = r => r && /^[0-9A-Za-z_-]{32}$/.test(String(r.code) + r.key) ? r.code + r.key : "", home = r => { const c = code(r), t = obj(obj(store.get("tonight")).t); return c && Object.keys(t).find(id => obj(obj(json(obj(t[id]).t)).x)[c]) || ""; };
  let brain = null; const need = () => brain || (brain = new Promise((ok, no) => { if (root.TNB) return ok(); const s = el("script"); s.src = "/tonight-brain.js"; s.onload = () => ok(); s.onerror = () => { s.remove(); brain = null; no(new Error("late")); }; document.head.append(s); }));
  /* one change at a table this phone sits at. It is written down here first, so it is not lost without a net, then the phone joins the table for a moment, the way the page of the table does it, and the others hear it */
  async function edit(id, fn){
    await need(); const B = root.TNB, R = root.ROOM, look = () => { const s = obj(store.get("tonight")), t = obj(s.t)[id], T = t && B.open(t.t); return T ? {s, t, T, me:obj(s.as)[id] || s.me} : null; }, keep = (x, T) => { x.t.t = B.pack(T); store.set("tonight", x.s); };
    const a = look(); if (!a || !fn(B, a.T, a.me)) return false; keep(a, a.T); if (!R || !R.on || !R.has("tonight", id)) return true; let last = B.pack(a.T);
    const Y = R.sync({kind:"tonight", id, path:"/tonight", read:() => { const x = look(); return x ? last = B.pack(x.T) : last; }, merge:t => { const x = look(), T = B.open(t); if (x && T && T.id === id) keep(x, B.join(x.T, T)); }}), from = Date.now(); Y.push(); const k = setInterval(() => { if (Y.looked >= from || Date.now() - from > 2e4){ clearInterval(k); Y.stop(); } }, 300); return true;
  }
  const busy = new Map(), once = (key, f) => { if (busy.has(key)) return busy.get(key); const p = f().catch(() => {}).then(() => { busy.delete(key); }); busy.set(key, p); return p; }, no_ = Promise.resolve();
  /* games that are made for certain people: somebody was taken off, so it does not go there by itself, only by the row of the foot */
  const INV = /^(vote|imposter|bookie)$/, full = (id, names) => { const t = obj(obj(store.get("tonight")).t)[id], m = obj(obj(t && json(t.t)).m); return all({men:Object.keys(m).filter(k => !m[k].g).map(k => ({n:m[k].n}))}, names); };
  const lit = (k, r, names, again) => { const c = code(r), at = home(r); if (!c || at && !again) return no_; const f = obj(store.get(FROM)), p = arr(f[k]), id = at ? at : p[0] && Math.abs(Date.now() - p[1]) < 432e5 ? !names || !INV.test(k) || full(p[0], names) ? p[0] : "" : (crews().find(x => x.k === "tonight" && whole(x, names)) || {}).id; if (!id) return no_; return once("lit" + c, async () => { await edit(id, (B, T, me) => B.game(T, k, c, me, AR.now(), again)); const g = obj(store.get(FROM)); if (g[k]){ delete g[k]; store.set(FROM, Object.keys(g).length ? g : null); } }); };
  /* I saw how it went: on the table of my friends that is no news for this phone any more (turns in tonight-brain.js) */
  const saw = c => { const L = arr(store.get("us_seen")); if (c && L[L.length - 1] !== c) store.set("us_seen", L.filter(x => x !== c).concat(c).slice(-12)); };
  const over = r => { const c = code(r), id = home(r); if (!id || json(obj(store.get("tonight")).t[id].t).x[c][2]) return no_; return once("end" + c, () => edit(id, (B, T) => B.done(T, c))); }, end = r => { saw(code(r)); return over(r); };
  /* who I am at the table this game hangs on: nobody has to say it twice */
  const me_ = r => { const id = home(r), s = obj(store.get("tonight")), T = id && json(obj(s.t[id]).t), k = id && (obj(s.as)[id] || s.me); return T && obj(T.m)[k] && !T.m[k].g ? name(T.m[k].n) : ""; };
  /* everybody of the table this game hangs on, me first: [{n, x, l, me}], or [] (for a game that wants to show who else is meant, /legs) */
  const men = r => { const id = home(r), s = obj(store.get("tonight")), T = id && json(obj(s.t[id]).t), me = id && (obj(s.as)[id] || s.me); return T ? Object.keys(obj(T.m)).filter(k => T.m[k] && T.m[k].n && !T.m[k].g).map(k => ({n:name(T.m[k].n), x:head(T.m[k].x), l:looks(T.m[k].l), me:k === me})).sort((a, b) => b.me - a.me) : []; };
  const back = r => { const id = home(r); if (!id) return null; const l = arr(obj(store.get("rooms"))["tonight " + id])[0], a = h("a", "us-back", ico("back"), el("span", null, "Our table")); a.href = l ? "/tonight#r=" + l : "/tonight"; return a; };

  /* the foot of a game: the way back to the table it lies on. It lies on none and I made it: one row with the faces of my table, a tap puts it there. names: for a game that is made for certain people, then only a table with most of them */
  function foot(k, r, made, names){
    const n = el("div", "us-foot"), draw = () => { const a = back(r), b = a || !made ? null : row(() => lit(k, r).then(() => { draw(); if (home(r)) AR.toast("It lies on your table."); }), {title:"Show it to them, too", k, only:"tonight", like:names}); n.replaceChildren(...[a || b].filter(Boolean)); n.hidden = !n.firstChild; }; draw(); return n;
  }

  /* ---------- "More with these five", on the page of the table ---------- */
  const NUM = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  function more(o){
    const T = o.T, K = Object.keys(T.m).filter(k => !T.m[k].g), c = {k:"tonight", id:T.id, men:K.map(k => ({n:T.m[k].n, x:T.m[k].x, l:T.m[k].l, me:k === o.me}))}; if (K.length < 2) return null;
    const go = (k, t, path) => { const b = el("button", "us-tile"); b.type = "button"; b.append(h("span", "us-tile__s", AR.sticker(k)), el("b", null, t)); b.addEventListener("click", () => { pass(k, c); location.href = path || "/" + k; }); return b; };
    return h("section", "us-more", el("h2", null, "More with these " + (NUM[K.length] || "people")), h("div", "us-more__t", go("vote", "A vote"), go("imposter", "The Imposter"), go("bookie", "You're the bookie"), AR.nos && AR.nos() || T.k && T.k[0] ? go("wheel", "Spin the wheel", "/wheel?m=names") : go("legs", "Last Leg")));
  }
  Object.assign(US, {css, face, row, chips, pass, got, open, lit, over, end, back, home, men, me:me_, foot, more, tie});
})(typeof window === "undefined" ? globalThis : window);
