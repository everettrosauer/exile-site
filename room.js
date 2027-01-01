/* Live links: one short link for the whole chat. Everybody opens it on their own phone, everybody sees the same game, and it updates by itself. Nobody signs up.

   How it stays private: the link is  /vote#r=<code><key>.  A browser never sends the part behind the # to anybody, and the key in it locks the game on the phone
   (AES GCM, 128 bit) before it leaves. The server keeps {code, a number that counts the changes, the locked text}, see the migration "rooms" in exile-server.
   So "The names stay in your link. We never see them." is still true.

   The old long links (the whole game in the address) work the way they always did. They are also what goes out when the server is not there: every page gives long().

     ROOM.on                          can this phone do it at all? (rooms: true in config.js, and a browser that can lock things)
     ROOM.at(address)                 is there a live link in this address? {code, key}, {cut:true} when its end is missing, or null
     await ROOM.open(at, "vote")      read it once. {text}, or {no:"cut" | "gone" | "net" | "many" | "off"}. ROOM.why(no) has the words for people
     const Y = ROOM.sync({            the phone's own game and the shared one become one, and stay one
       kind:"vote", id:"ab12.x",      which game this is. The live link of (kind, id) is remembered on this phone
       path:"/vote",                  where the link leads
       room:at, got:answer,           only when somebody just came in through a live link: the address, and what ROOM.open said (the page has merged it already)
       read:() => text,               what this phone knows, packed. Nothing in it that is only about this phone. The same game always gives the same text
       merge:text => {},              take in what the others know. When both know something else about the same thing, THEIRS counts (or a rule every phone applies the same way)
       news:() => {},                 something changed that did not come from here: draw again. Never called while nothing changed
       long:() => address,            the old kind of link, for when there is no server
       change:state => {} })          the light changed (ROOM.chip does that by itself)
       await Y.make()                 there is no room yet: make one. Before the share button is drawn, not when it is tapped (Safari only shares on the tap itself)
       Y.url()                        the live link, or the long one
       Y.push()                       something changed here: send it
       Y.looked                       when this phone last knew everything the link knows (Date.now(), 0: not yet)
       Y.look()  Y.stop()             ask right now, and stop asking (another screen, another game)
       Y.most = 8000                  a TV, or a game that is on: never ask less often than this
       Y.live  Y.state                is there a room? {word:"live" | "saving" | "lost" | "gone" | "off" | "full", at}
     ROOM.has("vote", id)             does this phone know a live link for that game?
     ROOM.chip(Y)                     the small light: "Live". Says it when there is no connection
     ROOM.show(Y, {title, line, text})   the pop up with a code to scan, for a room full of people

   How often it asks: every 2.5 s while something is going on, every 10 s for five minutes, then every 30 s, after an hour once a minute. Never while the page is out of sight.
   Two phones can never play ping pong: more than eight changes a minute that nobody made by hand, and it only reads. And the same words a second time wait longer and longer (may). */
(function(){
  "use strict";
  const C = window.EXILE || {}, A = window.AR; if (!A) return; const {h, btn, ico, store} = A, el = window.EX.el, SB = C.supabase || {}, sub = window.crypto && crypto.subtle, on = !!(C.rooms && SB.url && sub && window.TextDecoder), KEY = "rooms", MOST = 80;
  const AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", AT = new Map([...AB].map((c, i) => [c, i]));
  const to64 = b => { let o = ""; for (let i = 0; i < b.length; i += 3){ const v = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0); o += AB[v >> 18] + AB[v >> 12 & 63] + (i + 1 < b.length ? AB[v >> 6 & 63] : "") + (i + 2 < b.length ? AB[v & 63] : ""); } return o; };
  const from64 = s => { const n = Math.floor(s.length * 6 / 8), b = new Uint8Array(n); let v = 0, have = 0, j = 0; for (const c of s){ const x = AT.get(c); if (x === undefined) return null; v = (v << 6 | x) & 0xffffff; have += 6; if (have >= 8){ have -= 8; b[j++] = v >> have & 255; } } return b; };

  /* ---------- the address ---------- */
  const at = a => { const m = /[#&]r=([^&]*)/.exec(String(a === undefined ? location.hash : a)); if (!m) return null; const s = m[1].replace(/[^0-9A-Za-z_-].*$/s, ""), k = s.slice(10); return s.length === 32 && /^[0-9A-Za-z]{10}/.test(s) && !(AT.get(k[21]) & 15) ? {code:s.slice(0, 10), key:k} : {cut:true}; };      /* a key is 22 letters and the last one can only be one of four: a link that lost its end is noticed */
  const newKey = () => to64(crypto.getRandomValues(new Uint8Array(16)));

  /* ---------- the lock ---------- */
  const keys = new Map(), keyOf = k => { if (!keys.has(k)) keys.set(k, sub.importKey("raw", from64(k), "AES-GCM", false, ["encrypt", "decrypt"])); return keys.get(k); }, bytes = t => new TextEncoder().encode(t), how = (iv, kind) => ({name:"AES-GCM", iv, additionalData:bytes("exile " + kind)});
  const lock = async (k, kind, text) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await sub.encrypt(how(iv, kind), await keyOf(k), bytes(text))), all = new Uint8Array(12 + c.length); all.set(iv); all.set(c, 12); return to64(all); };
  const unlock = async (k, kind, s) => { try { const b = from64(s); return b && b.length > 28 ? new TextDecoder("utf-8", {fatal:true}).decode(await sub.decrypt(how(b.slice(0, 12), kind), await keyOf(k), b.slice(12))) : null; } catch (_) { return null; } };

  /* ---------- the three questions. An error means: no connection, or a server in trouble. The key (everybody has it) stands in the address when we only ask: a header would make the browser ask permission first, twice the way every few seconds ---------- */
  async function ask(fn, body, get){
    const c = new AbortController(), t = setTimeout(() => c.abort(), 9000), u = SB.url + "/rest/v1/rpc/" + fn;
    try { const r = await fetch(get ? u + "?" + new URLSearchParams({...body, apikey:SB.key}) : u, get ? {signal:c.signal, cache:"no-store"} : {method:"POST", headers:{apikey:SB.key, "Content-Type":"application/json"}, body:JSON.stringify(body), signal:c.signal, keepalive:true}); if (!r.ok) throw new Error("room " + r.status); const d = await r.json(); if (!d || typeof d !== "object") throw new Error("room"); return d; } finally { clearTimeout(t); }
  }
  const get = (code, v) => ask("rm_get", {p_code:code, p_v:v || 0}, true), put = (code, v, body) => ask("rm_put", {p_code:code, p_v:v, p_body:body}), make = (kind, body, seal) => ask("rm_new", seal ? {p_kind:kind, p_body:body, p_seal:true} : {p_kind:kind, p_body:body});

  /* ---------- the live links this phone knows: {"vote ab12.x": [code + key, when]} ---------- */
  const book = () => { const b = store.get(KEY); return b && typeof b === "object" && !Array.isArray(b) ? b : {}; }, name = (kind, id) => kind + " " + id;
  const has = (kind, id) => { const x = book()[name(kind, id)]; return Array.isArray(x) ? at("#r=" + x[0]) : null; };
  const keep = (kind, id, r) => { const b = book(), k = name(kind, id); if (r) b[k] = [r.code + r.key, Date.now()]; else delete b[k]; Object.keys(b).sort((x, y) => (b[y][1] || 0) - (b[x][1] || 0)).slice(MOST).forEach(x => delete b[x]); store.set(KEY, b); };

  const WHY = {cut:["Half of that link is missing", "It got cut off on the way. Ask for it again and tap the whole thing."], gone:["That link is over", "Nobody touched it for 45 days, so it washed away. Start a new one."], net:["No connection", "We can not get to it right now. Check your internet."], many:["Too busy right now", "Give it a minute."], off:["This phone can not open it", "Open the link in Safari or Chrome."]};
  async function open(r, kind, seal){
    if (!r || r.cut) return {no:"cut"}; if (!on) return {no:"off"};
    for (let i = 0; ; i++) try { const d = await get(r.code, 0); if (d.no) return {no:d.no}; const text = await unlock(r.key, kind, d.body || ""); return text === null ? {no:"cut"} : {text, v:d.v, at:d.at, made:d.made}; } catch (_) { if (i) return {no:"net"}; await new Promise(ok => setTimeout(ok, 900)); }
  }

  function sync(o){
    let room = o.room && !o.room.cut ? o.room : has(o.kind, o.id), v = 0, had = null, busy = false, again = false, dead = false, fails = 0, t = 0, soon = 0, hot = Date.now(), born = Date.now(), own = false, auto = [], making = null, turn = null, word = "off";
    if (!on) room = null; if (room) keep(o.kind, o.id, room); if (room && o.got && typeof o.got.text === "string"){ had = o.got.text; v = o.got.v; }
    const seen = new Set(), say = w => { if (w === word) return; word = w; Y.state = {word:w, at:Date.now()}; if (o.change) try { o.change(Y.state); } catch (e) { console.warn(e); } seen.forEach(f => f(Y.state)); };
    const wait = () => { const q = Date.now() - hot, base = Math.min(q < 6e4 ? 2500 : q < 3e5 ? 10000 : q < 36e5 ? 30000 : 60000, Y.most || 6e4); return fails ? Math.min(q < 6e5 || Y.most ? 15000 : 60000, 3000 * 2 ** Math.min(5, fails - 1)) : base; };
    const plan = ms => { clearTimeout(t); if (dead || !room || document.hidden || word === "gone") return; t = setTimeout(round, ms === undefined ? wait() * (.9 + Math.random() * .2) : ms); };
    /* what the others know comes in. The page draws again when that was news */
    const take = async (body, n) => { const text = await unlock(room.key, o.kind, body); if (text === null) throw new Error("locked"); if (dead) return; const was = o.read(); v = n; had = text; if (was === text) return; o.merge(text); if (o.read() !== was){ hot = Date.now(); if (o.news) o.news(); } };
    /* the same words once more: a page from before a release took out what it does not know. Three times right away, then after one, two, four minutes, fifteen at most: a link has 6,000 changes in its life, such phones used 900 an hour. What is new goes out at once */
    let last = "", same = 0, rest = 0; const may = knew => { if (own) return true; const n = Date.now(); if (knew === last && n < rest) return false; auto = auto.filter(x => n - x < 6e4); if (auto.length >= 8) return false; auto.push(n); if (knew === last && ++same > 3) rest = n + Math.min(9e5, 6e4 * 2 ** (same - 4)); return true; };
    /* one round at a time. Whoever asks while one is on its way waits for that one */
    const round = () => { if (busy){ again = true; return turn; } return turn = lap(); };
    async function lap(){
      if (dead || !room) return; busy = true; again = false; clearTimeout(t);
      try {
        let turns = 0, knew = o.read(); if (had === null || knew === had || !own){ const d = await get(room.code, v); if (dead) return; if (d.no){ if (d.no === "gone"){ say("gone"); keep(o.kind, o.id, null); return; } throw new Error(d.no); } if (d.body) await take(d.body, d.v); }
        while (!dead && (knew = o.read()) !== had && turns++ < 6 && may(knew)){
          say("saving"); const mine = own; own = false; let d; try { d = await put(room.code, v, await lock(room.key, o.kind, knew)); } catch (e) { own = own || mine; throw e; } if (dead) return;
          if (d.ok){ v = d.v; had = knew; if (knew !== last){ last = knew; same = rest = 0; } if (mine) hot = Date.now(); continue; } if (d.body){ own = own || mine; await take(d.body, d.v); await new Promise(ok => setTimeout(ok, Math.random() * 120 * turns)); continue; }
          if (d.no === "gone"){ say("gone"); keep(o.kind, o.id, null); return; } if (d.no === "bad"){ say("full"); fails = 0; return; } own = own || mine; throw new Error(d.no || "room");
        }
        fails = 0; Y.looked = Date.now(); say("live");
      } catch (e) { fails++; if (fails > 1 || navigator.onLine === false) say("lost"); }
      finally { busy = false; if (again) plan(60); else plan(); }
    }
    const Y = {
      state:{word, at:0}, looked:o.got ? Date.now() : 0, kind:o.kind, id:o.id, get live(){ return !!room && word !== "gone"; }, get room(){ return room; }, url:() => room && word !== "gone" ? location.origin + (o.path || location.pathname) + "#r=" + room.code + room.key : o.long ? o.long() : location.href, long:() => o.long ? o.long() : location.href,
      watch(f){ seen.add(f); f(Y.state); return () => seen.delete(f); },
      make(){ if (room && word !== "gone") return Promise.resolve(true); if (!on || dead) return Promise.resolve(false); return making = making || (async () => { try { const key = newKey(), text = o.read(), d = await make(o.kind, await lock(key, o.kind, text)); if (dead || d.no || !d.code) return false; room = {code:d.code, key}; v = d.v; had = text; fails = 0; keep(o.kind, o.id, room); word = "off"; say("live"); plan(); return true; } catch (_) { return false; } finally { making = null; } })(); },
      push(){ own = true; hot = Date.now(); clearTimeout(soon); if (room) soon = setTimeout(round, 150); }, look(){ hot = Date.now(); return round(); },
      stop(){ dead = true; clearTimeout(t); clearTimeout(soon); document.removeEventListener("visibilitychange", vis); removeEventListener("online", back); seen.clear(); }
    };
    const vis = () => { if (document.hidden) clearTimeout(t); else plan(40); }, back = () => { fails = 0; plan(40); }; document.addEventListener("visibilitychange", vis); addEventListener("online", back); addEventListener("offline", () => { if (!dead && room) say("lost"); });
    if (room){ say(o.got ? "live" : "saving"); plan(o.got ? 800 : 0); } return Y;
  }

  /* ---------- what people see of it ---------- */
  const CSS = ".rm{display:inline-flex;align-items:center;gap:7px;min-height:30px;padding:4px 11px 4px 10px;border-radius:99px;background:rgba(139,219,177,0.12);color:#d5efe0;font:700 .8125rem/1.1 var(--font,ExileText),sans-serif;letter-spacing:.01em}.rm[hidden]{display:none}.rm i{width:8px;height:8px;border-radius:50%;background:#8bdbb1;flex:none;animation:rm-on 1.8s ease-out 4}.rm.is-lost{background:rgba(216,183,121,0.14);color:#ead9b8}.rm.is-lost i{background:#d8b779;animation:none}@keyframes rm-on{0%{box-shadow:0 0 0 0 rgba(139,219,177,0.5)}70%,100%{box-shadow:0 0 0 7px rgba(139,219,177,0)}}html.calm .rm i{animation:none}@media (prefers-reduced-motion:reduce){.rm i{animation:none}}"
    + ".rm-show{display:grid;justify-items:center;gap:12px;text-align:center}.rm-show__q{width:min(100%,260px);padding:12px;border-radius:18px;background:#faf3e2;box-shadow:none}.rm-show__q svg{display:block;width:100%;height:auto}.rm-show .sub{margin:0}.rm-show .btn{width:100%}";
  let styled = false; const style = () => { if (styled) return; styled = true; const s = el("style"); s.textContent = CSS; document.head.append(s); };
  const WORD = {live:"Live", saving:"Live", lost:"No connection. Safe on this phone", gone:"This link is over", full:"This one is full", off:""};
  function chip(Y, words){ style(); const t = el("span"), n = h("span", "rm", el("i"), t), W = Object.assign({}, WORD, words); n.setAttribute("role", "status"); Y.watch(s => { const w = W[s.word] || ""; n.hidden = !w; if (t.textContent !== w) t.textContent = w; n.classList.toggle("is-lost", s.word !== "live" && s.word !== "saving"); }); return n; }
  const script = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error("no " + src)); }; document.head.append(s); });
  async function show(Y, o){
    o = o || {}; style(); const u = Y.url(), box = h("div", "rm-show__q"), copy = async () => { try { await navigator.clipboard.writeText(u); A.toast("Copied. Paste it in the chat."); } catch (_) { window.EX.share({text:o.text || "", url:u}); } };
    A.sheet(o.title || "Everybody in this room", h("div", "rm-show", box, el("p", "sub", o.line || "Point a phone at it. Everybody plays on their own screen."), A.btnIco("copy", "Copy the link", "btn is-go btn--loud", copy)));
    try { if (!window.QR) await script("/qr.js"); box.append(window.QR.svg(u, {quiet:3, dark:"#0b1d15", light:"#fbf6eb", label:"Scan to join"})); } catch (_) { box.remove(); }      /* too long for a code (the old kind of link), or the file did not load: the button is enough */
  }
  window.ROOM = {on, at, open, sync, has:(kind, id) => on ? has(kind, id) : null, forget:(kind, id) => keep(kind, id, null), why:no => WHY[no] || WHY.net, chip, show, make:async (kind, text, seal) => { const key = newKey(), d = await make(kind, await lock(key, kind, text), seal); return d.code ? {code:d.code, key, made:d.made} : {no:d.no || "net"}; }, link:(path, r) => location.origin + path + "#r=" + r.code + r.key, lock, unlock, newKey};
})();
