/* What this phone knows about The daily seven: the tables it sits at, and the points of whoever holds it. The page /seven works with it (seven.js), and under the result of each of the seven
   games it is one strip: "You are 2nd of 5 in Sunday Crew. 3 games to go." pocket.js loads it there (AR.prize), only when this phone sits at a table. Needs arena.js, gets the rest by itself.
     S7P.S                         the store "seven": {v, name, cur, T:{id:{t, me, seen, saw, week, sent, hide, at}}}. t: the table as S7 has it (seven-brain.js). me: who I am there. seen: the last night that
                                   was shown, saw: who went in it. week: the last week that was celebrated. sent: my points when I sent them. hide: who was taken out here, only here.
                                   shown: {d, v} the points of that day when /seven was looked at the last time
                                   now: {d, t, y} for the front page and the hall, they know no rule. t: where I stood on day d, in words. y: the day whose night is the next one to see here
     S7P.fresh()  S7P.change(fn)   read it again, change it and keep it. Always through these two: another tab may have been here
     await S7P.read()              my points of today, from this phone and from the login
     S7P.mine                      {day, played:{mystery:{nfl:80}}}
     S7P.putIn()                   my points into every table I sit at. Says which tables are different now
     S7P.view(id)                  a table without those who were taken out here
     S7P.strip(node)               the strip. With live links on, the points go to the table in the background */
(function(){
  "use strict";
  if (!window.AR || window.S7P) return;
  const {h, el, ico, store} = {h:AR.h, el:EX.el, ico:AR.ico, store:AR.store}, KEY = "seven", obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, strs = l => (Array.isArray(l) ? l : []).filter(x => typeof x === "string"), some = v => v.some(x => x !== null);
  const P = window.S7P = {S:null, mine:{day:"", played:{}}, some};

  /* ---------- the tables. What is broken in there is left out, never believed ---------- */
  const look = x => { const o = obj(x), v = {}; Object.keys(obj(o.v)).forEach(k => { const a = o.v[k]; if (Array.isArray(a) && a.length === 7) v[k] = a.map(n => Number.isInteger(n) && n >= 0 && n <= 100 ? n : null); }); return {d:String(o.d || ""), v}; };
  P.fresh = () => { const s = obj(store.get(KEY)), A = obj(s.T), T = {}; Object.keys(A).forEach(id => { const x = obj(A[id]); if (S7.okTable(x.t) && x.t.id === id) T[id] = {t:x.t, me:x.t.men.some(m => m.k === x.me) ? x.me : null, seen:String(x.seen || ""), saw:String(x.saw || ""), week:String(x.week || ""), sent:String(x.sent || ""), hide:strs(x.hide), at:Number(x.at) || 0, shown:look(x.shown)}; });
    return P.S = {v:1, name:S7.clean(s.name || AR.first(store.get("ko_name") || "") || obj(store.get("vote")).me), cur:T[s.cur] ? s.cur : null, bell:[12, 18, 21].includes(s.bell) ? s.bell : 0, T}; };
  const stand = id => { const X = S7.day(P.view(id), AR.day(), true), me = X.list.find(p => p.k === P.S.T[id].me), eve = S7.plus(AR.day(), -1); return {d:AR.day(), y:P.S.T[id].seen !== eve && S7.day(P.view(id), eve).list.length > 1 ? eve : X.list.length > 1 ? AR.day() : "", t:!me || X.list.length < 2 || X.level ? "" : X.out.includes(me.k) ? "One foot on the raft" : X.king.includes(me.k) ? "You have the crown" : nth(me.place) + " of " + X.list.length + " today"}; };
  P.change = f => { const S = P.fresh(); f(S); Object.keys(S.T).sort((a, b) => S.T[b].at - S.T[a].at).slice(12).forEach(id => { delete S.T[id]; }); Object.keys(S.T).forEach(id => { if (S.T[id].me) S.T[id].now = stand(id); }); store.set(KEY, S); return S; };
  P.view = id => { const x = P.S.T[id]; return x.hide.length ? Object.assign({}, x.t, {men:x.t.men.filter(m => m.k === x.me || !x.hide.includes(m.k))}) : x.t; };

  /* ---------- my points. NFL and NBA both count, the better one stays ---------- */
  P.nums = p => S7.GAMES.map(g => { const l = Object.values(obj(obj(p)[g])).map(x => S7.worth(g, x)).filter(x => x !== null); return l.length ? Math.max(...l) : null; });
  const pocket = d => { const D = obj(obj(obj(store.get("pocket")).days)[d]), out = {}; S7.GAMES.forEach(g => Object.keys(obj(D[g])).forEach(l => { const r = obj(D[g][l]); if (Number.isFinite(r.points)) (out[g] = out[g] || {})[l] = r.points; })); return out; };
  P.read = async () => {
    const day = AR.day(), p = pocket(day); P.mine = {day, played:p}; let m = null; try { m = await AR.arcade("me"); } catch (_) {}      /* no connection: then what is on this phone */
    if (m && m.day === day) S7.GAMES.forEach(g => Object.keys(obj(obj(m.played)[g])).forEach(l => { const v = Number(m.played[g][l]); if (Number.isFinite(v)) (p[g] = p[g] || {})[l] = Math.max(v, p[g][l] === undefined ? 0 : p[g][l]); })); if (AR.day() === day) P.mine = {day, played:p};
  };
  /* also the days before today that nobody has put in yet, back to the day I sat down */
  P.putIn = () => {
    const now = P.nums(P.mine.played), out = []; P.change(s => Object.keys(s.T).forEach(id => { const x = s.T[id]; if (!x.me) return; const was = S7.pack(x.t); if (P.mine.day === AR.day() && some(now)) x.t = S7.put(x.t, x.me, P.mine.day, now);
      for (let i = 1; i < 8; i++){ const d = S7.plus(AR.day(), -i); if (S7.num(d) < S7.since(x.me)) break; const v = P.nums(pocket(d)); if (some(v)) x.t = S7.put(x.t, x.me, d, v); } if (S7.pack(x.t) !== was) out.push(id); })); return out;
  };

  /* ---------- the strip under a result ---------- */
  const CSS = ".s7p{display:grid;grid-template-columns:50px minmax(0,1fr) 24px;align-items:center;gap:10px;min-height:66px;padding:6px 12px 7px 8px;border-radius:18px;background:linear-gradient(180deg,#fff,#D9E3FF);box-shadow:0 4px 0 #7F95F0;color:#14208C;text-align:left;text-decoration:none;-webkit-tap-highlight-color:transparent}.s7p:active{transform:translateY(4px);box-shadow:none}.s7p:focus-visible{outline:3px solid #fff;outline-offset:3px}.s7p>span:first-child svg{display:block;width:50px;height:50px;overflow:visible}.s7p b{display:block;font:700 1rem/1.2 var(--ui,Sora),sans-serif;overflow-wrap:anywhere}.s7p small{display:block;margin-top:2px;color:#3646A8;font:600 .86rem/1.25 var(--ui,Sora),sans-serif}.s7p>.ico{width:24px;height:24px;stroke-width:3}.s7p.is-king{background:linear-gradient(180deg,#FFEDB8,#F9C04A);box-shadow:0 4px 0 #A85F04;color:#4A2A00}.s7p.is-king small{color:#6A3F05}.s7p.is-out{background:linear-gradient(180deg,#FFE9E4,#FFC2B5);box-shadow:0 4px 0 #B4412E;color:#6E1306}.s7p.is-out small{color:#8A2412}";
  const need = (k, src) => window[k] ? Promise.resolve() : new Promise((ok, no) => { const s = el("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }), nth = n => n + (["", "st", "nd", "rd"][n] || "th");
  function say(id, T0){
    const T = P.view(id), X = S7.day(T, AR.day(), true), me = X.list.find(p => p.k === P.S.T[id].me); if (!me) return null; const old = S7.day(T0, AR.day(), true).list, o = old.findIndex(p => p.k === me.k), i = X.list.indexOf(me), by = X.list.slice(i + 1).filter(p => { const j = old.findIndex(q => q.k === p.k); return j >= 0 && (o < 0 || j < o); }).map(p => p.n), left = 7 - me.did, up = X.list.slice(0, i).reverse().find(p => p.pts > me.pts), out = X.out.includes(me.k), king = X.king.includes(me.k), dn = X.list.slice(i + 1).find(p => p.pts < me.pts), eve = S7.plus(AR.day(), -1), dark = (P.S.T[id].now || {}).y === eve && P.S.T[id].seen !== eve;
    const t = X.list.length < 2 ? T.men.length < 2 ? "Nobody else sits at " + T.name + " yet." : "First one today in " + T.name + "." : X.level ? "Dead heat in " + T.name + "." : out ? "One foot on the raft in " + T.name + "." : king ? "You have the crown in " + T.name + "." : "You are " + nth(me.place) + " of " + X.list.length + " in " + T.name + ".";
    return {cls:out ? " is-out" : king && X.list.length > 1 ? " is-king" : "", n:who(T, me.k), mood:out ? "panic" : king ? "happy" : "smug", hat:king ? "crown" : "", t, s:dark ? "Who got exiled last night? Tap to see." : (left ? AR.plural(left, "game") + " to go." : "All seven played.") + (by.length ? " You just passed " + AR.names(by, 2) + "." : up ? " " + AR.plural(up.pts - me.pts, "point") + " behind " + up.n + "." : dn ? " " + AR.plural(me.pts - dn.pts, "point") + " ahead of " + dn.n + "." : "")};
  }
  const who = (T, k) => (T.men.find(m => m.k === k) || {}).n || "";
  P.strip = async box => {
    try { await need("S7", "/seven-brain.js"); } catch (_) { return box.remove(); } P.fresh(); const T0 = Object.fromEntries(Object.keys(P.S.T).map(x => [x, P.view(x)])); await P.read(); P.putIn(); const S = P.S, id = S.cur && S.T[S.cur] && S.T[S.cur].me ? S.cur : Object.keys(S.T).filter(x => S.T[x].me).sort((a, b) => S.T[b].at - S.T[a].at)[0]; if (!id) return box.remove();
    if (!document.getElementById("s7p-css")){ const s = el("style"); s.id = "s7p-css"; s.textContent = CSS; document.head.append(s); } let was = "";
    const paint = () => { const w = say(id, T0[id]); if (!w) return was ? null : box.remove(); const mark = JSON.stringify(w); if (mark === was) return; const first = !was; was = mark; let a = box.querySelector("a"); if (!a){ a = el("a"); a.href = "/seven"; box.replaceChildren(a); } a.className = "s7p" + w.cls; a.replaceChildren(h("span", "", window.STK ? STK.guy(w.mood, "vt" + w.n.trim().toLowerCase(), w.hat || undefined) : ico("trophy")), h("span", "", el("b", null, w.t), el("small", null, w.s)), ico("next")); if (first && a.animate && !AR.CALM.matches) a.animate([{transform:"translateY(16px) scale(.96)", opacity:0}, {transform:"none", opacity:1}], {duration:360, easing:"cubic-bezier(.3,1.4,.5,1)"}); };
    paint(); if (!(window.EXILE || {}).rooms) return; try { await need("ROOM", "/room.js"); } catch (_) { return; } if (!window.ROOM || !ROOM.on) return;
    /* the live tables get the points now, one after the other. The one in the strip stays in touch for a moment: maybe somebody else plays as well */
    const mine = Object.keys(P.S.T).filter(x => P.S.T[x].me && ROOM.has("seven", x)).sort((a, b) => (b === id) - (a === id)); for (const x of mine){ const Y = ROOM.sync({kind:"seven", id:x, path:"/seven", read:() => S7.pack(P.S.T[x].t), merge:t => { const T = S7.open(t, AR.day()); if (T && T.id === x) P.change(s => { if (s.T[x]) s.T[x].t = S7.join(s.T[x].t, T); }); }, news:() => { if (x === id) paint(); }, long:() => location.origin + "/seven#t=" + S7.pack(P.S.T[x].t, S7.SEND)}); try { await Y.look(); Y.push(); } catch (_) {} setTimeout(() => Y.stop(), x === id ? 60000 : 5000); }
  };
})();
