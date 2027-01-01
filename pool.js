/* /pool: the door of the playoff pool. The pool is Four Sundays on /tonight (four-brain.js, four.js): this page makes the table (a name, a seat, Four Sundays is on) and goes there, or back to the one this phone has. What the door says on which day stands in pool.html, before anything is painted.
   A live link of a pool (/pool#r=…, so that the chat shows the four hooks) never gets here: the first lines of pool.html send it on. */
(function(){
  "use strict";
  const A = window.AR, EX = window.EX; if (!A || !EX) return; const {h, btn, store} = A, el = EX.el, $ = id => document.getElementById(id), obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, now = () => A.now(), KEY = "tonight";
  addEventListener("hashchange", () => { if (/^#[rg]=/.test(location.hash)) location.replace("/tonight?four=1" + location.hash); }); addEventListener("pageshow", e => { if (e.persisted) location.reload(); });      /* back with the arrow: the page from before still says "Start the pool", a second one came of it */

  /* ---------- the dates on the clock of this phone ---------- */
  const rows = [...document.querySelectorAll(".pl-t tbody tr")].map(r => ({r, t:[...r.querySelectorAll("time")]})); let next = false;
  rows.forEach(({r, t}, i) => { t.forEach(n => { const d = new Date(n.dateTime), s = el("small", "", A.time(d.toISOString())); n.replaceChildren(d.toLocaleDateString("en-US", {weekday:"short", month:"short", day:"numeric"}), s); }); const end = Date.parse(t[1].dateTime) + [75, 50, 28, 4][i] * 36e5; if (now() > end) r.classList.add("is-over"); else if (!next){ next = true; r.classList.add("is-next"); } });

  /* ---------- the door: what it says stands in pool.html already. data-now: go, mine, late, over; data-id: the pool this phone has, or the table with friends ---------- */
  const mem = () => { const m = obj(store.get(KEY)); m.t = obj(m.t); return m; }, code = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => "abcdefghijklmnopqrstuvwxyz0123456789"[x % 36]).join("");
  const go = $("pl-go"), new_ = $("pl-new"), with_ = $("pl-with"), D = document.querySelector(".pl").dataset;
  /* /tonight shows the table that was asked for last, for ten minutes */
  const front = id => { const m = mem(); m.last = id; m.go = [id, Date.now()]; store.set(KEY, m); }, over = () => location.assign("/tonight?four=1");

  /* ---------- making one ---------- */
  let libs = null; const lib = src => new Promise((ok, no) => { const s = el("script"); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.append(s); }), brains = () => libs || (libs = (window.TNB ? Promise.resolve() : lib("/tonight-brain.js")).then(() => window.FOURB || lib("/four-brain.js")).catch(e => { libs = null; throw e; }));
  const ask = then => { const B = window.TNB, f = el("form", "pl-form"), n = A.field("First name", {type:"text", maxlength:"14", autocomplete:"given-name", id:"pl-name", enterkeyhint:"go"}), no = el("p", "sub"), ok = btn("Take the first seat", "btn btn--wide btn--loud is-go"); no.setAttribute("role", "alert"); ok.type = "submit"; f.noValidate = true; f.append(n.f, no, ok, el("p", "form__fine", "Next you send one link to your chat. No number, no mail, no app.")); f.addEventListener("submit", e => { e.preventDefault(); const v = B.clean(n.i.value); if (!v){ no.textContent = "Your friends want to know who you are."; n.i.focus(); return; } store.set("ko_name", v); A.shut(); then(); }); A.sheet("Who are you?", f); n.i.focus({preventScroll:true}); };
  let busy = false; async function start(id){
    if (busy) return; busy = true; try { await brains(); } catch (_) { busy = false; return A.toast("No internet right now. Try again in a moment.", true); } busy = false; const B = window.TNB, F = window.FOURB, m = mem(), long = String(store.get("ko_name") || "").trim(), name = B.clean(long.length > 14 ? A.first(long) : long); if (!name) return ask(() => start(id));
    if (!/^[a-z0-9]{5}$/.test(m.me || "")) m.me = code(5); let face = store.get("call_face"); if (!face || !/^[a-z0-9]{1,8}$/.test(face)){ face = "f" + Math.floor(Math.random() * 46655).toString(36); store.set("call_face", face); } const look = A.look(), t = now();
    let T = id && m.t[id] ? B.open(m.t[id].t) : null; const me = T && obj(m.as)[id] || m.me; if (!T){ T = B.table(code(6), me, "", [], t); B.sign(T, typeof m.sign === "string" && m.sign ? m.sign : B.SIGNS[0], me, t); B.sit(T, me, {n:name, x:face, l:Object.keys(look || {}).length ? look : null}); }
    F.start(T, me, t); m.t[T.id] = Object.assign({saw:[]}, m.t[T.id], {t:B.pack(T), at:Date.now()}); store.set(KEY, m); front(T.id); busy = true; setTimeout(() => { busy = false; }, 5000); /* a second tap while the next page is on its way made a second pool */ over();
  }
  const first = () => { brains().catch(() => {}); }; [go, new_, with_].forEach(b => b.addEventListener("pointerdown", first, {once:true}));
  if (D.now === "mine"){ go.addEventListener("click", () => front(D.id)); new_.addEventListener("click", e => { e.preventDefault(); start(); }); }
  if (D.now === "go"){ go.addEventListener("click", e => { e.preventDefault(); start(); }); with_.addEventListener("click", () => start(with_.dataset.id)); }      /* a table with friends is here already: the pool can be played there, one link for everything */
})();
