/* The stakes on a page: stakes-brain.js thinks, this file draws and carries. What whoever goes home has to do.
     STAKES.show(box, d, o)     /group. d: the answer of the server for one league. o: {hush, low:[rows below the line right now], chat:() => the chat of the page (eve in group.js), or null}
                                before kickoff: three cards to vote on, "Add yours", the clock. While they play: a sign with light bulbs, and who stands under it. Counted: who has to do what, and who saw it.
                                Under it, one line each, what somebody still owes from the rounds before
     STAKES.row(box, d, o)      /knockout: one row that leads there. "The stakes: 2 of 5 have voted"
     STAKES.must(g, board)      /knockout, exile night and the film: {t, name, pic, by} of a round, as far as this phone knows it. STAKES.ready(g, board) looks into the room first, it never fails. A vote it could not read stays unknown (null), nobody gets a guess for a vote
     STAKES.fate(g, board, cls) the same as a line that fills itself: "Marcus has to sing the anthem."
   The room is made by whoever votes first, its code goes into the chat once. No room, no chat, no connection: the first card counts, and nobody is asked to vote.
   It asks as little as it can: a room is read when the section comes near the screen, the line stays open only while people vote, and after a tap for a moment. */
(function(){
  "use strict";
  const S = window.STAKES, AR = window.AR, EX = window.EX; if (!S || S.show || !AR || !EX || !window.PUN || !window.PUNART) return;
  const {h, btn, btnIco, ico} = AR, el = EX.el, KEY = "stakes", T = Date.parse, first = n => AR.first(n), cap = t => t.charAt(0).toUpperCase() + t.slice(1), C = window.EXILE || {}, SB = C.supabase || {}, MIN = 6e4;
  const RS = new Map(); let O = null, BOX = null, was = "", near = false, eye = null;
  const rooms = () => !!(C.rooms && SB.url && window.crypto && crypto.subtle), nba = b => S.nba(b.id), start = b => nba(b) ? "tip off" : "kickoff";

  /* ---------- the rounds this phone knows ---------- */
  const mem = () => { const m = AR.store.get(KEY); return m && typeof m === "object" && !Array.isArray(m) ? m : {}; };
  function round(g, b){
    const k = g.id + "|" + b.id; let r = RS.get(k); if (!r){ const m = mem()[k] || {}, x = m.x && S.unpack(m.x), id = S.id(g.id, b.id); r = {k, D:S.deal(g.id, b.id), S:x && x.id === id ? x : S.fresh(g.id, b.id), code:m.c || "", at:m.at || 0, asked:m.q || 0, none:false, tried:new Set(), read:0, no:false, sync:null, making:false}; RS.set(k, r); }
    r.g = g; r.b = b; r.lock = b.first_at ? T(b.first_at) : Infinity; return r;
  }
  const keep = r => { const m = mem(); r.at = Date.now(); m[r.k] = {c:r.code, x:S.pack(r.S), at:r.at, q:r.asked}; Object.keys(m).sort((a, b) => (m[b].at || 0) - (m[a].at || 0)).slice(12).forEach(k => delete m[k]); AR.store.set(KEY, m); };
  const late = r => AR.now() >= r.lock, settle = r => { if (late(r) && r.read > r.lock) r.S = S.fix(r.S, r.D, r.lock, AR.now()); };      /* only a phone that has read the room after kickoff writes down what counts */

  /* ---------- the room ---------- */
  const script = src => new Promise((ok, no) => { const s = el("script"); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error("No connection.")); }; document.head.append(s); }); let tool = null; const tools = () => window.ROOM ? Promise.resolve() : (tool = tool || script("/room.js").catch(e => { tool = null; throw e; }));
  const make = async (key, text) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(SB.url + "/rest/v1/rpc/rm_new", {method:"POST", headers:{apikey:SB.key, "Content-Type":"application/json"}, body:JSON.stringify({p_kind:KEY, p_body:await ROOM.lock(key, KEY, text)}), signal:c.signal, keepalive:true}), d = r.ok ? await r.json() : null; return d && d.code ? {code:d.code, v:d.v || 1} : null; } catch (_) { return null; } finally { clearTimeout(t); } };
  /* two people went first in the same second: two rooms. Everybody reads both and goes on in the older one */
  async function open(r, codes){
    if (!r.g.code || !rooms()) return false; await tools(); if (!ROOM.on) return false; const key = await S.key(r.g.id, r.g.code, r.b.id); let ok = false, net = false;
    for (const c of codes){ if (ok && r.tried.has(c)) continue; const got = await ROOM.open({code:c, key}, KEY), x = got.text && S.unpack(got.text); if (got.no === "net") net = true; else r.tried.add(c); if (!x || x.id !== r.S.id) continue; r.S = S.merge(r.S, x); if (ok) continue; ok = true; if (r.sync && r.code !== c){ r.sync.stop(); r.sync = null; } r.code = c; r.key = key; r.got = got; }
    r.no = !ok && net; if (ok){ r.read = AR.now(); settle(r); keep(r); if (S.pack(r.S) !== r.got.text) wire(r, 6e3).push(); } return ok;
  }
  /* the line. ms: only for a moment */
  function wire(r, ms){
    clearTimeout(r.off); if (!r.sync) r.sync = ROOM.sync({kind:KEY, id:r.S.id, path:"/group", room:{code:r.code, key:r.key}, got:r.got, read:() => S.pack(r.S), merge:t => { const x = S.unpack(t); if (x) r.S = S.merge(r.S, x); }, news:() => { settle(r); keep(r); draw(); }, long:() => location.origin + "/group"});
    if (ms) r.off = setTimeout(() => hang(r), ms); return r.sync;
  }
  const hang = r => { clearTimeout(r.off); if (r.sync){ r.sync.stop(); r.sync = null; r.got = null; } };
  const chat = () => { const c = O && O.chat && O.chat(); return c || null; }, codes = r => { const c = chat(), l = c ? S.codes([...c.M.values()], r.b.id) : []; return l.length ? l : r.code ? [r.code] : []; };

  /* one tap. It shows at once, and it is taken back when nobody could be told */
  async function tap(r, change){
    const before = r.S; r.S = change(r.S); r.S = Object.assign({}, r.S, {w:Object.assign(older(r), r.S.w)}); draw(); AR.buzz(12); if (r.code && r.key){ keep(r); wire(r, late(r) ? 7e3 : 0).push(); return true; } if (r.making) return true; r.making = true; r.back = r.back || before; if (late(r) && !codes(r).length) r.S = S.fix(r.S, r.D, r.lock, AR.now());
    try {
      for (let i = 0; i < 40 && !(chat() && chat().ready); i++) await new Promise(ok => setTimeout(ok, 200)); const c = chat(); if (!c || !c.ready) throw 0; const l = codes(r), there = l.length > 0 && await open(r, l); if (l.length && !there && r.no) throw 0;      /* a room that is gone, or a link somebody made up: a new one is made */
      if (there){ keep(r); wire(r, late(r) ? 7e3 : 0).push(); }
      else { await tools(); if (!ROOM.on || !r.g.code) throw 0; const key = await S.key(r.g.id, r.g.code, r.b.id), text = S.pack(r.S), x = await make(key, text); if (!x) throw 0; r.code = x.code; r.key = key; r.got = {text, v:x.v}; r.read = AR.now(); r.tried.add(x.code); keep(r); chat().say(late(r) ? S.after(r.b, x.code) : S.line(r.b, x.code)); if (S.pack(r.S) !== text) wire(r, late(r) ? 7e3 : 0).push(); }
      r.no = false; r.back = null; return true;
    } catch (_) { r.S = r.back || before; r.back = null; AR.toast("No connection. That one did not count.", true); return false; } finally { r.making = false; live(r); draw(); }
  }
  /* where the rounds before this one are, for whoever comes into the chat later */
  const older = r => { const o = {}, c = chat(); (c ? S.codes([...c.M.values()]) : []).concat(Object.entries(mem()).filter(([k, x]) => k.startsWith(r.g.id + "|") && x.c).map(([k, x]) => [k.split("|")[1], x.c])).forEach(([b, x]) => { if (b !== r.b.id && !o[b]) o[b] = x; }); return Object.fromEntries(Object.entries(o).slice(-5)); };

  /* the line is open while people vote and the section is on the screen. Else a room is read once */
  function live(r){ if (!r || !r.code || !r.key) return; if (!late(r) && near && !document.hidden) wire(r); else if (r.sync && !r.off) hang(r); }
  async function look(r){
    if (!r || r.looking || !near || r.making) return; const l = codes(r); if (!l.length || (l.every(c => r.tried.has(c)) && (!r.read || (l.includes(r.code) && (!late(r) || r.read > r.lock || r.S.f)))) || (r.no && Date.now() - (r.last || 0) < 12e3 * (r.slow || 1))) return live(r); r.looking = true; r.last = Date.now();
    try { await open(r, l); } catch (_) { r.no = true; } r.slow = r.no ? Math.min(16, (r.slow || 1) * 2) : 1; r.looking = false; live(r); draw();      /* nobody there: ask again later and later */
  }

  /* ---------- people ---------- */
  const all = g => (g.rows || []).concat(g.exile || []), faceOf = (g, x, m, mood) => AR.guy(all(g).find(p => S.man(p.id) === x) || {id:x, name:m && m.n}, mood || "happy"), nameOf = (g, x, m) => { const p = all(g).find(q => S.man(q.id) === x); return p ? p.me ? "You" : first(p.name) : m && m.n || "Somebody"; };
  const faces = (r, men, max) => { const l = men.slice(0, men.length > max ? max - 1 : max), n = h("span", "skf", ...l.map(x => h("span", "skf__g", faceOf(r.g, x, r.S.m[x]))), men.length > l.length ? el("i", "skf__m", "+" + (men.length - l.length)) : null); n.setAttribute("aria-hidden", "true"); return n; };
  const title = x => x.name ? x.name : "";

  /* ---------- before kickoff ---------- */
  function clock(r){ const b = el("b", "n"); AR.count(b, new Date(r.lock).toISOString(), () => draw()); const n = h("span", "sk__c", el("span", null, "Locks in"), b); return n; }
  function card(r, x, me, all_, can){
    const mine = me && x.men.includes(me), w = r.S.m[x.by], who = x.by ? nameOf(r.g, x.by, w) : "", share = all_ ? Math.round(100 * x.men.length / all_) : 0;
    const b = h(can ? "button" : "div", "skc" + (mine ? " is-mine" : "") + (x.by ? " is-own" : ""), h("span", "skc__p", x.by ? h("span", "skc__w", faceOf(r.g, x.by, w, "smug")) : PUNART.scene(x.pic, r.g.id + x.k)), h("span", "skc__t", el("b", null, x.by ? (who === "You" ? "Your idea" : who + "'s idea") : title(x)), el("span", null, cap(x.t))), can ? h("span", "skc__v", h("span", "skc__b", el("i")), x.men.length ? faces(r, x.men, 5) : el("span", "skc__z", mine ? "" : "No votes yet"), h("span", "skc__k", mine ? ico("check") : null)) : null);
    if (can){ b.type = "button"; b.setAttribute("aria-pressed", String(!!mine)); if (x.men.length) b.append(el("span", "sr", AR.plural(x.men.length, "vote") + ": " + AR.names(x.men.map(m => nameOf(r.g, m, r.S.m[m])), 6))); b.querySelector(".skc__b i").style.width = share + "%"; b.addEventListener("click", () => pick(r, x)); }
    return b;
  }
  const self = r => { const p = all(r.g).find(q => q.me); return p ? {x:S.man(p.id), name:first(p.name)} : null; };
  function pick(r, x){ const me = self(r); if (!me || late(r)) return draw(); const m = r.S.m[me.x]; if (m && m.v === x.k) return; AR.speak("Your vote: " + x.t + "."); try { AR.snd("pop"); } catch (_) {} tap(r, N => S.vote(N, me.x, me.name, x.k, AR.now())); }
  function add(r){
    const me = self(r); if (!me) return; const m = r.S.m[me.x], f = AR.field("Whoever goes home has to", {type:"text", maxlength:"60", autocomplete:"off", autocapitalize:"off", enterkeyhint:"done", placeholder:"wear a cape to work", value:(m && m.o) || ""}), st = AR.status(), go = btn("Put it up", "btn btn--wide is-go", () => {
      const t = PUN.deed(f.i.value); if (t === null) return st.say("Not that one. Somebody's grandma is in this chat.", true); if (!t || t.length < 4) return st.say("Write what the loser has to do.", true); if (late(r)) return AR.shut(); AR.shut(); const k = S.mine(me.x, t); AR.speak("Your idea is up."); tap(r, N => S.vote(S.own(N, me.x, me.name, t, AR.now()), me.x, me.name, k, AR.now())); });
    f.i.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); go.click(); } });
    AR.sheet(m && m.o ? "Change yours" : "Add yours", el("p", "sub", "One idea each. Cheap, harmless and nothing you wouldn't do yourself. Only your group sees it."), f.f, m && m.o ? el("p", "sub sk__s", "A new idea starts without votes.") : null, st, go, m && m.o ? btn("Take it down", "linky", () => { AR.shut(); tap(r, N => S.own(N, me.x, me.name, "", AR.now())); }) : null);
    if (matchMedia("(hover:hover)").matches) f.i.focus();
  }
  function vote(r, can){
    const me = can && self(r), L = S.list(r.S, r.D, r.lock), n = L.reduce((a, x) => a + x.men.length, 0), done = me && L.some(x => x.men.includes(me.x)), P = all(r.g).length, own = me && r.S.m[me.x] && r.S.m[me.x].o;
    const l = h("div", "sk__l", ...L.map(x => card(r, x, me && me.x, n, can))); l.setAttribute("role", "group"); l.setAttribute("aria-label", "What whoever goes home has to do");
    if (!can){ const one = card(r, L[0], null, 1, false); return ["vote", [awning(), h("header", "sk__h", h("div", "sk__ht", el("h2", null, "The stakes"), el("p", null, "Whoever goes home " + span(r.b) + " has to do this.")), clock(r)), h("div", "sk__l is-one", one)]]; }
    return ["vote" + (done ? " is-in" : ""), [awning(), h("header", "sk__h", h("div", "sk__ht", el("h2", null, "The stakes"), el("p", null, r.b.final ? "What does last place have to do?" : "What does the loser have to do?")), clock(r)), l, h("div", "sk__a", btn(own ? "Change yours" : "Add yours", "btn", () => add(r)), el("p", null, r.no ? "No connection right now." : !n ? "Nobody has voted yet. Go first. Your chat gets one line about it." : done ? n + " of " + P + " voted. You can still change your mind." : n + " of " + P + " voted. Your turn."))]];
  }
  const span = b => b.final ? "last" : nba(b) ? "tonight" : "this week", awning = () => { const a = el("div", "sk__aw"); a.setAttribute("aria-hidden", "true"); return a; };

  /* ---------- the sign ---------- */
  const X = r => S.what(r.S, r.D, r.lock), byWho = (r, x) => x.by ? el("span", "sks__by", (x.by === (self(r) || {}).x || x.by === (self(r) || {}).name ? "Your" : (S.man && r.S.m[x.by] ? r.S.m[x.by].n : x.by) + "'s") + " idea") : null;
  const bulbs = () => { const n = el("i", "sks__l"); n.innerHTML = '<svg aria-hidden="true"><rect width="100%" height="100%" rx="17" pathLength="72"/></svg>'; return n; };
  const sign = (r, top, x, mood) => h("div", "sks", bulbs(), h("div", "sks__in", el("p", "sks__t", top), h("div", "sks__m", x.pic ? PUNART.scene(x.pic, r.g.id + x.k, mood ? {mood} : null) : null, h("p", "sks__w", el("b", x.t.length > 42 ? "is-long" : "", cap(x.t) + "."), byWho(r, x)))));
  const drop = c => { const n = el("i", "skd" + (c || "")); return n; }, sweaty = (r, p) => h("li", "sku" + (p.me ? " is-me" : ""), h("span", "sku__g", AR.guy(p, "panic"), drop(), drop(" is-2")), el("span", null, p.me ? "You" : first(p.name)));
  const blind = r => rooms() && !!r.g.code && !!(O && O.chat) && !(chat() || {}).ready, lost = r => rooms() && !r.read && !r.S.f && !r.at && (codes(r).some(c => !r.tried.has(c)) || blind(r));      /* there was a vote and this phone has never seen it, or it can not know yet */
  function on(r, low){
    if (lost(r)) return ["sign", [h("header", "sk__h", h("div", "sk__ht", el("h2", null, "The stakes"), el("p", null, r.no ? "They are locked. No connection, so we can't read them out right now." : "They are locked. One second.")))]];
    const x = X(r), who = low.map(p => p.me ? "you" : first(p.name)), me = low.some(p => p.me);
    return ["sign", [sign(r, r.b.final ? "Last place has to" : "Whoever goes home " + span(r.b) + " has to", x), h("div", "sk__u", low.length ? h("ul", "sku__l", ...low.slice(0, 6).map(p => sweaty(r, p))) : null, el("p", null, low.length ? cap(AR.names(who.sort((a, b) => a === "you" ? -1 : b === "you" ? 1 : 0), 4)) + (low.length > 1 || me ? " are" : " is") + " standing right under it." : "Nobody stands under it yet."))]];
  }
  /* ---------- it is counted ---------- */
  function owes(r, p, x, o){
    const id = S.debt(p), need = S.need(all(r.g).length), see = S.seen(r.S, id, need), me = self(r), mine = me && r.S.s[id] && r.S.s[id][me.x], n = see.yes.length, name = first(p.name), text = (p.me ? "You have to " : name + " has to ") + x.t + ".";
    const say = yes => { if (mine && !!mine[0] === yes) return; const done = yes && n + (mine && mine[0] ? 0 : 1) >= need; if (done){ try { AR.confetti(); } catch (_) {} AR.speak(name + " did it. Paid."); } tap(r, N => S.saw(N, id, me.x, yes, AR.now())); };
    const two = me && !p.me && rooms() && O && O.chat ? h("div", "ske__b", Object.assign(btn(name + " did it", "btn is-go", () => say(true)), {}), btn("Still waiting", "btn", () => say(false))) : null; if (two){ two.firstChild.setAttribute("aria-pressed", String(!!(mine && mine[0]))); two.lastChild.setAttribute("aria-pressed", String(!!(mine && !mine[0]))); }
    /* whoever has to do it takes a photo, proof.js puts it into a frame, the chat gets it, and there two friends say that they saw it */
    const show = p.me && !see.done ? h("div", "ske__b is-one", btnIco("cam", "Prove it", "btn is-go", () => (window.PROOF ? Promise.resolve() : script("/proof.js")).then(() => PROOF.open({name, sign:x.name || "Pays up", guy:p.r || {id:p.id || p.name, name:p.name}, url:location.origin + "/proof", text:name + " did it: " + (x.name || x.t) + ". Here is the proof."}), () => AR.toast("No internet right now. Try again in a moment.", true)))) : null;
    const foot = see.done ? "Two friends saw it. Paid." : p.me ? (need > 1 ? "Two friends have to say they saw it." + (n ? " One did." : "") : "Your friend says when it's done.") : mine && mine[0] ? "One more friend has to say it." : n ? "One friend saw it. One more and it's paid." : mine ? "Give it time. Not too much." : "Did you see it happen?", small = o && o.small;
    return h("div", "ske" + (see.done ? " is-done" : "") + (small ? " is-small" : ""), h("span", "ske__g", AR.guy(p.r || {id:p.id || p.name, name:p.name}, see.done ? "smug" : "sad")), small ? h("p", "ske__t", text + " Since " + since(r.b) + ".") : h("p", "ske__t", el("b", null, p.me ? "You" : name), el("span", null, see.done && need < 2 ? "Paid." : foot)), see.done ? stamp() : show || two);
  }
  const stamp = () => { const s = el("span", "ske__s", "Paid"); return s; }, since = b => /^week|^super/i.test(b.name) || nba(b) ? b.name : "the " + b.name;
  function over(r, low, hush){
    if (hush){ const a = h("a", "btn btn--wide is-go", "Watch exile night"); a.href = "/knockout" + (nba(r.b) ? "?league=nba" : "?league=nfl"); return ["sign", [lost(r) ? h("header", "sk__h", h("div", "sk__ht", el("h2", null, "The stakes"))) : sign(r, r.b.final ? "Last place has to" : "Whoever went home has to", X(r)), h("div", "sk__u", el("p", null, "Somebody has a job to do now."), a)]]; }
    const x = X(r), W = S.who(r.g); if (!W.length) return null; if (lost(r)) return ["sign", [h("header", "sk__h", h("div", "sk__ht", el("h2", null, "The stakes"), el("p", null, AR.names(W.map(p => p.me ? "You" : first(p.name)).sort((a, b) => a === "You" ? -1 : b === "You" ? 1 : 0), 4) + (W.length > 1 || W[0].me ? " have" : " has") + " a job to do. " + (r.no ? "No connection, so we can't say which one." : "One second."))))]]; const paid = W.every(p => S.seen(r.S, S.debt(p), S.need(all(r.g).length)).done);
    return ["sign is-over" + (paid ? " is-paid" : ""), [sign(r, paid ? "Paid in full" : AR.names(W.map(p => p.me ? "You" : first(p.name)).sort((a, b) => a === "You" ? -1 : b === "You" ? 1 : 0), 4) + (W.length > 1 || W[0].me ? " have to" : " has to"), x, paid ? "cheer" : null), h("div", "ske__l", ...W.map(p => owes(r, p, x)))]];
  }

  /* ---------- what is still open from before ---------- */
  function debts(d){
    const g = d.group, now = d.board && g.counted ? d.board.id : "", c = chat(), known = new Map((c ? S.codes([...c.M.values()]) : []).reverse()); Object.entries(mem()).forEach(([k, x]) => { if (k.startsWith(g.id + "|") && x.c && !known.has(k.split("|")[1])) known.set(k.split("|")[1], x.c); }); if (d.board){ const r = RS.get(g.id + "|" + d.board.id); if (r) Object.entries(r.S.w).forEach(([b, x]) => { if (!known.has(b)) known.set(b, x); }); }
    return (g.past || []).slice(-3).reverse().filter(p => p.board !== now && !(d.board && p.board === d.board.id) && known.has(p.board)).map(p => { const r = round(g, {id:p.board, name:p.name}); if (!r.code) r.code = known.get(p.board); return {r, P:S.past(p, all(g))}; });
  }
  async function dig(d){      /* each old room is read once a visit, and never again once everything in it is paid */
    if (!near) return; for (const {r, P} of debts(d)){ if (r.read || r.looking || r.dug) continue; const n = S.need(all(r.g).length); if (r.at && P.every(p => S.seen(r.S, S.debt(p), n).done)) continue; r.dug = r.looking = true; try { await open(r, [r.code]); } catch (_) {} r.looking = false; draw(); }
  }

  /* ---------- the section ---------- */
  let D = null;
  function draw(){
    if (!BOX || !D) return; const g = D.group, b = D.board, low = (O.low || []), c = chat(); if (!g || !g.id || all(g).length < 2 && !(g.past || []).length){ BOX.hidden = true; return; }
    let r = null, now = null, ph = ""; if (b && all(g).length > 1){ r = round(g, b); settle(r); const can = !!(rooms() && O.chat && g.code); ph = g.counted && g.result ? "over" : late(r) ? "on" : "vote"; now = ph === "over" ? over(r, low, O.hush) : ph === "on" ? on(r, low) : vote(r, can); }
    const old = O.hush ? [] : debts(D).filter(({r:o}) => o.read || o.at).map(({r:o, P}) => ({r:o, P:P.filter(p => !S.seen(o.S, S.debt(p), S.need(all(g).length)).done)})).filter(x => x.P.length).slice(0, 2);
    const sig = JSON.stringify([g.id, b && b.id, ph, O.hush, r && [S.pack(r.S), r.no, r.read > 0, r.making], low.map(p => p.id), all(g).map(p => [p.id, p.name]), old.map(x => [x.r.k, S.pack(x.r.S), x.P.length]), !!(c && c.ready), codes(r || {b:{id:""}}).length]); if (sig === was && !BOX.hidden) return; was = sig;
    const kids = []; if (now) kids.push(Object.assign(h("div", "sk", ...now[1].filter(Boolean)), {className:"sk is-" + now[0]}));
    if (old.length) kids.push(h("div", "sk sk--old" + (now ? "" : " is-alone"), now ? el("h3", null, "Still open") : el("h2", null, "Still open"), ...old.flatMap(({r:o, P}) => P.map(p => owes(o, p, X(o), {small:true}))))); BOX.hidden = !kids.length; if (!kids.length) return;
    const f = document.activeElement, spot = f && BOX.contains(f) ? [...BOX.querySelectorAll("button")].indexOf(f) : -1; BOX.replaceChildren(...kids); if (spot >= 0){ const n = BOX.querySelectorAll("button")[spot]; if (n) n.focus({preventScroll:true}); }
  }
  let go = false; const aim = () => { if (go || location.hash !== "#g-stakes" || !BOX || BOX.hidden) return; go = true; setTimeout(() => BOX.scrollIntoView({block:"start", behavior:AR.CALM.matches ? "auto" : "smooth"}), 350); };
  S.show = (box, d, o) => {
    if (!box || !d || !d.group) return; BOX = box; O = o || {}; if (D && D.group && D.group.id !== d.group.id) was = ""; D = d; if (!eye){ eye = new IntersectionObserver(l => { near = l[l.length - 1].isIntersecting; work(); }, {rootMargin:"500px 0px"}); eye.observe(box); setInterval(work, 2500); document.addEventListener("visibilitychange", work); } draw(); work(); aim();
  };
  function work(){ if (!D || !BOX || document.hidden) return; const g = D.group, b = D.board; if (b && g && g.id && all(g).length > 1){ const r = round(g, b); r.born = r.born || Date.now(); if (blind(r) && !r.no && Date.now() - r.born > 9e3){ r.no = true; draw(); } look(r); } S.heard(); if (chat() && chat().ready || !O.chat) dig(D); }

  /* the chat has loaded, or somebody wrote: the vote may stand in there, or it is sure now that nobody opened one (group.js calls it) */
  let said = ""; S.heard = () => { if (!D || !BOX) return; const c = chat(), k = (c && c.ready ? 1 : 0) + "|" + (c ? c.M.size : 0); if (k === said) return; said = k; draw(); work(); };

  /* ---------- /knockout ---------- */
  /* the code of a round stands in the chat. This page has no chat, so it is asked for once an hour at most, and never once it is known */
  async function find(r){
    if (r.code) return true; if (!rooms() || !r.g.code || !AR.arcadeUp || !AR.arcadeUp() || (r.asked && AR.now() - r.asked < 60 * MIN && !(late(r) && r.asked < r.lock))) return r.none = !!r.asked, false;
    try { const c = await AR.arcade("chat", {group:r.g.id}), l = S.codes(c.messages || [], r.b.id); r.asked = AR.now(); if (!l.length){ r.none = true; keep(r); return false; } r.code = l[0]; r.all = l; keep(r); return true; } catch (_) { return false; }
  }
  const getting = new Map();
  S.ready = (g, b) => { if (!g || !b || !g.id) return Promise.resolve(null); const r = round(g, b); if (getting.has(r.k)) return getting.get(r.k); const p = (async () => { try { if (!(r.read > r.lock) && !r.S.f && await find(r)) await open(r, r.all || [r.code]); } catch (_) {} if (r.read || r.none || r.at || r.S.f) settle(r); return S.must(g, b); })(); getting.set(r.k, p); p.finally(() => { if (AR.now() < r.lock) getting.delete(r.k); }); return p; };
  S.must = (g, b) => { if (!g || !b || !g.id || all(g).length < 2) return null; const r = round(g, b), x = S.what(r.S, r.D, r.lock); return !r.read && !r.S.f && !r.at && (r.code || (rooms() && r.g.code && AR.arcadeUp && AR.arcadeUp() && !r.none)) ? null : {t:x.t, name:x.name, pic:x.pic, by:x.by}; };
  /* the same for the last picture of the film (exile-clip.js): "Has to sing the anthem". "" when nobody knows, and for a champion */
  S.said = (g, b) => { const x = g && g.result && !g.result.champion ? S.must(g, b) : null, n = x ? S.who(g).length : 0; return n ? (n > 1 ? "Have to " : "Has to ") + x.t : ""; };
  /* "Marcus has to sing the anthem." for whoever went home. Empty as long as nobody knows */
  S.fate = (g, b, cls, who) => { const n = el("div", cls); n.hidden = true; const W = who || S.who(g), fill = () => { const x = S.must(g, b); if (!x || !W.length) return; const l = W.map(p => p.me ? "You" : first(p.name)).sort((a, c) => a === "You" ? -1 : c === "You" ? 1 : 0); n.hidden = false; n.replaceChildren(h("span", "skn__p", x.pic ? PUNART.pic(x.pic) : PUNART.pic("board")), h("span", "skn__t", el("small", null, AR.names(l, 3) + (l.length > 1 || l[0] === "You" ? " have to" : " has to")), el("b", null, cap(x.t) + "."))); }; S.ready(g, b).then(fill); if (round(g, b).read) fill(); return n; };
  let rowed = "";
  S.row = (box, d) => {
    const g = d && d.group, b = d && d.board; if (!box) return; if (!g || !g.id || !b || all(g).length < 2 || !all(g).some(r => r.me) || (g.counted && g.result) || !(g.code)){ box.hidden = true; rowed = ""; return; }
    const r = round(g, b), paint = () => { const x = S.list(r.S, r.D, r.lock), n = x.reduce((a, y) => a + y.men.length, 0), lock = late(r), w = lock ? S.must(g, b) : null, me = S.man((all(g).find(y => y.me) || {}).id), mine = x.some(y => y.men.includes(me)), can = rooms() && AR.arcadeUp && AR.arcadeUp(); if (lock && !w){ box.hidden = true; return; } const sig = JSON.stringify([r.k, n, lock, w, mine]); if (sig === rowed && !box.hidden) return; rowed = sig;
      const a = h("a", "skr", h("span", "skr__p", PUNART.pic(lock ? w.pic || "board" : r.D[0].pic)), h("span", "skr__t", el("b", null, "The stakes"), el("small", null, lock ? "Whoever goes home has to " + w.t + "." : !can ? "Whoever goes home has to " + r.D[0].t + "." : n ? n + " of " + all(g).length + " have voted." + (mine ? "" : " Your turn.") : "What does the loser have to do? Vote first.")), ico("next")); a.href = "/group?g=" + g.id + (nba(b) ? "&league=nba" : "") + "#g-stakes"; box.replaceChildren(a); box.hidden = false; };
    paint(); if (!r.seen_){ r.seen_ = true; find(r).then(ok => ok && open(r, r.all || [r.code])).then(paint, () => {}); }
  };
})();
