/* A seat without a phone number. Whoever is new picks three, says a name, and is in. The number comes later, when there is something to lose.
   Loaded late (AR.seat() in arena.js), only for somebody who is about to need a login or who sits here with only a name. /account loads it too, without the kit: the first half needs nothing but config.js.
     SEAT.ok()          may somebody sit down with only a name? Asks the database settings once (config.js, guest), remembers yes for a day and no for ten minutes. No answer is a no
     SEAT.guest()       this phone sits here with only a name, right now
     SEAT.login(o)      AR.login comes by here first. true: the short sheet is up. false: the way with a number
     SEAT.sit(o)        the short sheet: a name, a tick, a button. o: {title, line, go: the words of the button, no: the number on the shirt, lg, men: who is in already, done(name, say),
                        back(why): the way with a number, old(): log in, more: small links}
     SEAT.keep(o)       a number on the seat. Same login, nothing moves. o.done(): after it. o.line: why right now
     SEAT.card(n, o)    asks for it in the node n: quiet, or loud once a day when there is something to lose (o.why). "Later" is over for the day
     SEAT.lost(n)       the browser threw the login away: says so, and what still works
     SEAT.mark(sb)      a fresh pass of whoever sits here, taken right before they log in to an account they already have. SEAT.adopt(sb) hands it in at the function "seat", and the picks and
                        the group come along. It answers with a sentence for people
   Kept on this phone: "seat_ok" (what the settings said), "seat" (the name and the group: so the page can say so when the login is gone), "seat_day" (asked today), "seat_from" (a pass that is not
   handed in yet, good for an hour), "seat_hi" (the sentence for the next page) */
(function(){
  "use strict"; if (window.SEAT) return;
  const X = window.EXILE || {}, cfg = X.supabase || {}, MIN = 6e4, DAY = 864e5, KEY = "sb-" + String(cfg.url || "").replace(/^https?:\/\//, "").split(".")[0] + "-auth-token";
  const read = k => { try { return JSON.parse(localStorage.getItem("exile_" + k) || "null"); } catch (_) { return null; } }, write = (k, v) => { try { if (v === null) localStorage.removeItem("exile_" + k); else localStorage.setItem("exile_" + k, JSON.stringify(v)); } catch (_) {} };
  const user = () => { try { return JSON.parse(localStorage.getItem(KEY)).user || null; } catch (_) { return null; } }, guest = () => !!(user() || {}).is_anonymous, first = n => String(n || "").trim().split(/\s+/)[0];

  /* ---------- is it on? ---------- */
  let asking = null;
  const ok = () => {
    if (X.guest !== true || !cfg.url) return Promise.resolve(false); const m = read("seat_ok"), age = m ? Date.now() - m.at : -1; if (age >= 0 && age < (m.yes ? DAY : 10 * MIN)) return Promise.resolve(!!m.yes);
    return asking || (asking = (async () => { const cut = window.AbortController ? new AbortController() : null, t = setTimeout(() => cut && cut.abort(), 2500);
      try { const r = await fetch(cfg.url + "/auth/v1/settings", {headers:{apikey:cfg.key}, signal:cut ? cut.signal : undefined}); if (!r.ok) return false; const d = await r.json(), yes = !!(d && d.external && d.external.anonymous_users === true); write("seat_ok", {yes, at:Date.now()}); return yes; }
      catch (_) { return false; } finally { clearTimeout(t); asking = null; } })());
  };

  /* ---------- somebody logs in to an account they already have, and brings the seat along ---------- */
  const mark = async sb => {
    if (!guest()) return null;
    try { const r = await sb.auth.refreshSession().catch(() => null), s = (r && r.data && r.data.session) || ((await sb.auth.getSession()).data || {}).session; if (!s || !s.user || !s.user.is_anonymous) return null; const f = {t:s.access_token, id:s.user.id, at:Date.now()}; write("seat_from", f); return f; } catch (_) { return null; }
  };
  const list = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1];
  const words = d => { const g = (d.groups || []).map(x => x.name || x), seat = g.length ? (g.length > 1 ? "your seats in " : "your seat in ") + list(g.slice(0, 3)) : "", what = d.picks ? "Your three" + (seat ? " and " + seat : "") : seat && seat[0].toUpperCase() + seat.slice(1); return "Welcome back. " + (what ? what + " came along." : d.had ? "You had picks on this board already. Those stay." : "Good to see you."); };
  const adopt = async sb => {
    const f = read("seat_from"); if (!f) return ""; const age = Date.now() - f.at; if (!(age >= 0 && age < 55 * MIN)){ write("seat_from", null); return ""; }
    const s = ((await sb.auth.getSession().catch(() => ({}))).data || {}).session; if (!s || s.user.is_anonymous || s.user.id === f.id) return "";
    let r = null, d = null; try { r = await fetch(cfg.url + "/functions/v1/seat" + (cfg.region ? "?forceFunctionRegion=" + encodeURIComponent(cfg.region) : ""), {method:"POST", headers:{"Content-Type":"application/json", apikey:cfg.key, Authorization:"Bearer " + s.access_token}, body:JSON.stringify({action:"adopt", from:f.t})}); d = await r.json(); } catch (_) {}
    if (r && r.ok && d){ write("seat_from", null); write("seat", null); const t = words(d); write("seat_hi", {t, at:Date.now()}); return t; }
    if (r && [400, 401, 403].includes(r.status)){ write("seat_from", null); return ""; }      /* that pass is worth nothing any more. Everything else: the next page hands it in again, for an hour */
    const t = "Welcome back. Your seat is still on its way, give it a minute."; write("seat_hi", {t, at:Date.now()}); return t;
  };
  const SEAT = window.SEAT = {ok, guest, mark, adopt, user, words}; if (!window.AR) return;

  /* ---------- from here on with the kit ---------- */
  const {h, btn, btnIco, ico} = AR, el = EX.el, ua = navigator.userAgent || "", IOS = /iphone|ipad|ipod/i.test(ua), REAL = IOS ? "Safari" : /android/i.test(ua) ? "Chrome" : "your browser";
  const HOST = ([[/instagram/i, "Instagram"], [/tiktok|musical_ly|bytedance/i, "TikTok"], [/fban|fbav|fb_iab/i, "Facebook"], [/snapchat/i, "Snapchat"]].find(x => x[0].test(ua)) || [])[1] || "";
  /* a white shirt: on this blue it is the brightest thing in the room */
  const SHIRT = {k:"SEAT", league:"nfl", city:"", nick:"", chest:"", c1:"#F3F6FF", c2:"#2C46EC", c3:"#FF5A41", n:"#1B2FB8", o:"#FFFFFF", g:"#A9BAFF", cut:"band", h:"#F3F6FF", m:"#2C46EC", s1:"#2C46EC", s2:"#FF5A41"};
  const shirt = (name, no, nba) => ART.jersey(SHIRT, String(no), nba ? "nba" : "nfl", (first(name) || "You").toUpperCase().slice(0, 12)), num = g => Math.max(1, Math.min(99, g || 1));

  async function take(){      /* the login itself. x.seat says how it failed: full (too many new ones from one Wi-Fi), off (it was switched off again), net */
    await AR.lib(); const r = await AR.patient(() => EX.sb.auth.signInAnonymously(), {once:true, ms:2e4}); if (!r.error && r.data && r.data.session) return r.data.user;
    const e = r.error || {}, s = Number(e.status) || 0, how = s === 429 || /rate_limit/.test(e.code || "") ? "full" : s >= 400 && s < 500 ? "off" : "net"; if (how === "off") write("seat_ok", {yes:false, at:Date.now()}); throw Object.assign(new Error(e.message || ""), {seat:how});
  }

  function sit(o){
    css(); const form = el("form", "seat"), name = el("input", "seat__i"), on = el("span", "seat__j"), tick = el("input"), st = AR.status(), go = btn(o.go || "I'm in", "btn btn--wide btn--loud is-go"), men = (o.men || []).slice(0, 4), out = (x, u) => { const a = el("a", null, x); a.href = u; a.target = "_blank"; return a; }, t = el("span");
    form.noValidate = true; go.type = "submit"; go.id = "k-sit"; tick.type = "checkbox"; tick.id = "k-adult"; Object.entries({type:"text", id:"k-name", maxlength:"24", autocomplete:"given-name", autocapitalize:"words", spellcheck:"false", enterkeyhint:"go", placeholder:"Your name", "aria-label":"Your name, as friends will see it"}).forEach(([k, v]) => name.setAttribute(k, v)); name.value = AR.store.get("ko_name") || "";
    const said = () => name.value.replace(/\s+/g, " ").trim(), wear = () => { on.classList.toggle("is-bare", !said()); on.replaceChildren(shirt(said(), num(o.no), o.lg === "nba")); }; name.addEventListener("input", () => { wear(); on.classList.remove("is-new"); void on.offsetWidth; on.classList.add("is-new"); if (st.classList.contains("is-error")) st.say(""); }); wear();
    t.append("I am 18 or older, and I agree to the ", out("terms", "/terms"), " and the ", out("privacy page", "/privacy"), "."); tick.addEventListener("change", () => { AR.buzz(8); if (tick.checked && st.classList.contains("is-error")) st.say(""); });
    const art = h("div", "kart seat__a", el("i", "seat__l"), h("span", "seat__m", ...men.map((p, i) => AR.guy(p, i % 2 ? "happy" : "smug"))), on); art.setAttribute("aria-hidden", "true"); art.classList.toggle("has-men", men.length > 0);
    form.append(...[o.line ? el("p", "sub seat__s", o.line) : null, name, h("label", "check seat__t", tick, t), st, go, h("p", "seat__x", btn("Been here before? Log in", "linkbtn", o.old), ...(o.more || []))].filter(Boolean));
    form.addEventListener("submit", async e => {
      e.preventDefault(); if (go.disabled) return; const n = said(); if (n.length < 2){ st.say("Two letters or more, so your friends know it's you.", true); name.focus(); return; } if (!tick.checked){ st.say("Tick the box first. Exile is for people 18 and over.", true); tick.focus(); return; }
      AR.store.set("ko_name", n); go.disabled = AR.busy = true; st.say(o.wait || "One second.");
      try {
        const go_ = async once => { let nu = false; if (!await EX.me().catch(() => null)){ await take(); nu = true; write("seat", {n, at:Date.now()}); if (X.setSignedIn) X.setSignedIn(true); AR.face(); if (window.CNT) CNT.seat("guest"); }
          try { await o.done(n, x => st.say(x), nu); } catch (x) { if (x.status !== 401 || !once) throw x; await EX.sb.auth.signOut({scope:"local"}).catch(() => {}); await go_(false); } };      /* a login the server does not know any more is thrown away, and there is a new one */
        await go_(true);
      } catch (x) {
        if (x.seat === "full" || x.seat === "off") return o.back(x.seat === "full" ? "Lots of new people on your Wi-Fi right now. Your number still works." : "");
        if (st.isConnected) st.say(x.seat === "net" || navigator.onLine === false ? "No connection. Nothing is lost, give it another tap." : x.message, true); else AR.toast(x.message, true); if (/name/i.test(x.message) && name.isConnected) name.select();
      } finally { go.disabled = AR.busy = false; }
    });
    const D = AR.sheet(o.title || "What do they call you?", art, form); if (!said()) name.focus({preventScroll:true}); return D;      /* ready to type */
  }

  /* what AR.login was asked for, with a name instead of a number. The pages wrote their words for a text code, so those are left out */
  async function login(o){
    if (guest()){ if (!o.fresh) return false; keep(o); return true; } if (!o.fresh || o.phone || !await ok()) return false; const num_ = Object.assign({}, o, {phone:true}), t = o.seat || {};
    sit({title:t.title, line:t.line || "Only a name. No number, no code.", go:t.go || "I'm in", no:t.no, lg:t.lg, men:t.men, old:() => AR.login(Object.assign({}, num_, {fresh:false, title:"Log in", text:"Your number, one text code, and you are back."})), back:why => { AR.login(why ? Object.assign({}, num_, {text:why}) : num_); },
      done:async (n, say) => { if (o.name) await o.name(n, say); else await (AR.arcadeUp && AR.arcadeUp() ? AR.arcade("name", {name:n}) : EX.call("knockout", {action:"save", name:n})); AR.shut(); if (o.done) await o.done(); else location.reload(); }}); return true;
  }

  /* ---------- a number on the seat ---------- */
  function keep(o){
    o = o || {}; css(); const n = AR.store.get("ko_name") || (read("seat") || {}).n || "", was = (user() || {}).id, form = el("form"), st = AR.status(), ph = AR.phoneBits(false, null, true), go = btn("Text me a code", "btn btn--wide btn--loud is-go"), art = h("div", "kart seat__a seat__a--k", el("i", "seat__l"), h("span", "seat__j", shirt(n, num(o.no), o.lg === "nba")), h("span", "seat__k", STK.lock())); art.setAttribute("aria-hidden", "true"); go.type = "submit"; form.noValidate = true;
    form.append(el("p", "sub", (o.line ? o.line + " " : HOST ? "You are in " + HOST + "'s own browser, and " + REAL + " will not know you. " : "Right now your seat lives on this phone only. ") + "Put your number on it, and it is yours on every phone."), ...ph.kids, st, go, btn("Later", "linkbtn seat__later", () => AR.shut()), ph.fine);
    form.addEventListener("submit", e => { e.preventDefault(); if (go.disabled) return; ph.send(st, go, async () => { AR.shut(); const u = user() || {}; if (u.id !== was) return location.reload(); saved(n, o); }); });
    AR.sheet("Keep my seat", art, form); const i = form.querySelector("#k-phone"); if (i && !i.value) i.focus({preventScroll:true});
  }
  function saved(n, o){ write("seat", null); write("seat_day", null); if (window.CNT) CNT.seat("saved"); AR.boom({title:"Seat saved", text:"Your number opens it on any phone.", art:[h("span", "seat__b", shirt(n, num(o.no), o.lg === "nba"), h("i", null, STK.lock()))], ms:3600, confetti:0}).then(() => { if (o.done) o.done(); }); setTimeout(() => { AR.snd("stamp"); AR.confetti(130); AR.buzz(45); }, AR.CALM.matches ? 0 : 500); }

  /* ---------- asking for it. Never before the first three are in. o: {why: "lead" | "alive" | "soon" | "", group: its name, url: its link, name, no, lg, done} ---------- */
  const SAY = {lead:o => "You lead " + (o.group || "your group") + ".", alive:() => "You made it through.", soon:() => "It starts tomorrow."}; let shout = null;
  function card(n, o){
    const d = AR.day(), m = read("seat_day") || {}, off = !guest() || m.no === d; if (off){ n.hidden = true; n.replaceChildren(); n.dataset.sig = ""; return; }
    const S = read("seat") || {n:o.name, at:Date.now()}; if (o.group && S.g !== o.group) write("seat", Object.assign(S, {g:o.group, u:o.url, n:o.name || S.n})); if (shout === null){ shout = !!SAY[o.why] && m.loud !== d; if (shout) write("seat_day", Object.assign(m, {loud:d})); }
    const loud = shout && !!SAY[o.why], sig = [loud, loud && o.why, o.group, o.name, o.no].join("|"); n.hidden = false; if (n.dataset.sig === sig) return; n.dataset.sig = sig; css();
    const later = btn("Later", "linkbtn", () => { write("seat_day", Object.assign(read("seat_day") || {}, {no:d})); n.hidden = true; n.replaceChildren(); n.dataset.sig = ""; AR.toast("Okay. Your seat stays on this phone."); }), go = btnIco("lock", "Keep my seat", "btn " + (loud ? "is-go" : "btn--small"), () => keep(o));
    const copy = HOST && o.url ? btn("Copy the link", "linkbtn", async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(o.url); b.textContent = "Copied. Paste it in " + REAL; } catch (_) { EX.share({url:o.url}); } }) : null;
    n.replaceChildren(h("div", "pan skeep" + (loud ? " is-loud" : ""), h("span", "skeep__j", shirt(o.name || S.n, num(o.no), o.lg === "nba")), h("div", "skeep__t", AR.loud(el("h3"), loud ? SAY[o.why](o) : HOST ? "You are inside " + HOST + "." : "Your seat lives on this phone."), el("p", null, HOST ? "This is " + HOST + "'s own browser. " + REAL + " will not know you." : loud ? "Lose this phone and the seat is gone. Your number keeps it." : "Put your number on it and it is yours everywhere.")), h("div", "skeep__b", go, copy, later)));
  }
  /* the login is gone, but this phone remembers that somebody sat here. Said once, plainly */
  function lost(n){
    const S = read("seat"), gone = !!S && !user(); n.hidden = !gone; if (!gone){ n.replaceChildren(); return; } if (n.firstChild) return; css(); const bye = () => { write("seat", null); n.hidden = true; n.replaceChildren(); }, go = S.u ? btn("Sit down again", "btn btn--small is-go", () => { const u = S.u; bye(); location.href = u; }) : null;
    n.replaceChildren(h("div", "pan skeep", h("span", "skeep__j is-off", shirt(S.n, 1)), h("div", "skeep__t", el("h3", null, "Your browser forgot you."), el("p", null, "The three you locked are gone from this phone. " + (S.g ? "The link of " + S.g + " still works, so take a new seat." : "Tap three and take a new seat."))), h("div", "skeep__b", go, btn("Got it", "linkbtn", bye))));
  }

  /* ---------- the look. It lies in here, so it is one file less to ask for ---------- */
  let dressed = false; const css = () => { if (dressed) return; dressed = true; const s = el("style"); s.id = "seat-css"; s.textContent = CSS; document.head.append(s); };
  const CSS = `
.seat__a{height:236px;background:radial-gradient(58% 72% at 50% 0,rgba(226,234,255,.85),rgba(150,172,255,.28) 56%,transparent 78%),linear-gradient(180deg,#4F6BFF,#2036C4 58%,#142380)}
.seat__l{position:absolute;inset:0;background:conic-gradient(from 150deg at 50% -12%,transparent,rgba(255,255,255,.34) 9deg,transparent 20deg 40deg,rgba(255,255,255,.34) 51deg,transparent 60deg)}
.seat__j{position:absolute;left:50%;top:14px;width:308px;margin-left:-154px;transform-origin:50% 10%} .seat__j .art{display:block;width:100%;height:auto;filter:drop-shadow(0 14px 18px rgba(4,10,60,.55))} .seat__j.is-bare .art__city{opacity:.3}
.seat__j.is-new{animation:seatj .22s ease-out} @keyframes seatj{40%{transform:scale(1.035) rotate(-.6deg)}}
.seat__a{-webkit-mask-image:linear-gradient(180deg,#000 82%,transparent);mask-image:linear-gradient(180deg,#000 82%,transparent)}
.seat__m{position:absolute;z-index:2;left:0;right:0;bottom:0;height:0} .seat__m .guy{position:absolute;bottom:10px;width:84px} .seat__m .guy:nth-child(1){left:6px} .seat__m .guy:nth-child(2){right:6px} .seat__m .guy:nth-child(3){left:66px;bottom:-4px;width:72px} .seat__m .guy:nth-child(4){right:66px;bottom:-4px;width:72px}
.ar .seat__s{margin:0 0 12px} .ar .seat__s+.seat__i{margin-top:0}
.ar .seat .seat__i{display:block;width:100%;min-height:72px;margin:4px 0 0;padding:4px 14px 0;border:0;border-radius:16px;background:linear-gradient(180deg,#FFFFFF,#DDE5FF);box-shadow:inset 0 0 0 3px #1B2FB8,inset 0 0 0 5px #F3F6FF,inset 0 0 0 7px rgba(27,47,184,.55),0 5px 0 #0A1147,0 14px 24px -10px rgba(2,6,40,.8);color:#1B2FB8;font:800 clamp(1.9rem,10vw,2.6rem)/1 var(--num);letter-spacing:.05em;text-align:center;text-transform:uppercase;outline-offset:4px;caret-color:#FF4A33}
.ar .seat .seat__i::placeholder{color:#5D6DB8;opacity:1} .seat__i:focus-visible{outline:3px solid #fff}
.ar .seat label.check.seat__t{margin:14px 0 0;min-height:44px;align-items:center} .ar .seat .form__status:empty{display:none} .ar .seat .form__status{margin:10px 0 0} .ar .seat .btn--loud{margin-top:14px}
.seat__x{display:flex;flex-wrap:wrap;justify-content:center;gap:0 22px;margin:8px 0 0} .ar .seat__x .linkbtn,.ar .seat__later{min-height:44px;padding:0 4px;color:#D3DCFF} .seat__later{display:block;margin:4px auto 0}
.seat__a--k{height:176px} .seat__a--k .seat__j{top:-2px;width:270px;margin-left:-135px} .seat__k{position:absolute;z-index:2;left:50%;bottom:-2px;width:92px;margin-left:44px;filter:drop-shadow(0 6px 10px rgba(4,8,50,.6))} .seat__k svg{display:block;width:100%;height:auto}
.seat__b{position:relative;display:block;width:min(270px,68vw)} .seat__b .art{width:100%;height:auto} .seat__b i{position:absolute;right:-18px;bottom:-14px;width:46%} .seat__b i svg{display:block;width:100%;height:auto}
.skeep{display:grid;grid-template-columns:86px minmax(0,1fr);align-items:center;gap:2px 12px;margin:16px 0;padding:12px 14px 12px 8px} .skeep__j{grid-row:1/3} .skeep__j .art{display:block;width:94px;height:auto;margin-left:-4px} .skeep__j.is-off{opacity:.55;filter:grayscale(1)}
.ar .skeep h3{margin:0;font:italic 900 1.24rem/1 var(--disp);text-transform:uppercase;text-wrap:balance} .ar .skeep p{margin:5px 0 0;font-size:.88rem;line-height:1.35;color:#D3DCFF} .skeep__b{grid-column:2;display:flex;flex-wrap:wrap;align-items:center;gap:0 18px;margin-top:8px} .ar .skeep .linkbtn{min-height:44px;padding:0 2px} .ar .skeep .btn{margin:0}
.skeep.is-loud{grid-template-columns:128px minmax(0,1fr);padding:16px 16px 14px 10px;background:radial-gradient(80% 120% at 14% 10%,rgba(255,255,255,.38),transparent 62%),linear-gradient(120deg,#F2482F,#8A1450 62%,#3A1586)} .skeep.is-loud .skeep__j .art{width:142px} .ar .skeep.is-loud h3{font-size:1.6rem} .ar .skeep.is-loud p{color:#FFF0EC} .ar .skeep.is-loud .linkbtn{color:#fff}
@media (max-width:359px){.skeep,.skeep.is-loud{grid-template-columns:70px minmax(0,1fr)} .skeep__j .art,.skeep.is-loud .skeep__j .art{width:78px} .ar .skeep.is-loud h3{font-size:1.36rem}}
@media (max-width:599px) and (max-height:719px){.seat__a{height:168px} .seat__j{top:4px;width:280px;margin-left:-140px} .seat__m .guy{width:68px} .seat__m .guy:nth-child(3),.seat__m .guy:nth-child(4){width:58px} .seat__a--k{height:128px}}
@media (max-width:599px) and (max-height:599px){.seat__a{height:100px} .seat__j{top:-20px;width:238px;margin-left:-119px} .seat__m .guy{width:54px} .seat__m .guy:nth-child(n+3){display:none} .ar .seat .seat__i{min-height:60px} .seat__a--k{height:92px} .seat__k{width:64px}}
@media (max-height:420px){.seat__a{display:none}}
.big-text .seat__a{height:126px} .big-text .seat__j{top:-12px;width:240px;margin-left:-120px} .big-text .seat__m .guy{width:60px} .big-text .seat__m .guy:nth-child(n+3){display:none} .big-text .seat__a--k{height:110px} .big-text .seat__k{width:64px}
.big-text .skeep,.big-text .skeep.is-loud{grid-template-columns:minmax(0,1fr)} .big-text .skeep__j{display:none} .big-text .skeep__b{grid-column:1}
@media (prefers-reduced-motion:reduce){.seat__j.is-new{animation:none}} .calm .seat__j.is-new{animation:none}`;
  Object.assign(SEAT, {login, sit, keep, card, lost, HOST});
})();
