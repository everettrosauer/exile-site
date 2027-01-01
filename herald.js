/* Exile lives in your chat: the card on /group. The friends sit in GroupMe, Discord or Slack and not on our page, so Exile goes there: a new board, who is still asleep, and that it is counted (never who).
     HRD.show(box, s, o)      the card. s: the answer of the knockout for this group. o: {men:[rows of everybody], zz:[first names without picks], fresh: the group is brand new, done(): something changed}
     HRD.second(s, o)         the pop out after the second poke: "Tired of nudging?"
     HRD.on()                 is there anything to show at all? config.js has the switch `herald`, and a server that does not know the function (404, 503) hides it for half a day
     HRD.word(id, owner)      the one line on the folded row
   The server decides what is said and when (functions/herald in exile-server), and it writes the lines. This page never sees the address of a chat again once it was sent: only its last four letters.
   What was begun stays: whoever leaves for GroupMe to fetch the Bot ID finds the same step again when they come back, even when the phone has thrown the page away in between.
   group.js loads this file when the card comes near the screen, and herald.css with it. */
(function(){
  "use strict";
  const AR = window.AR, EX = window.EX, STK = window.STK, C = window.EXILE || {}; if (!AR || !EX || !STK || window.HRD) return;
  const {h, btn, btnIco, ico, names, first} = AR, el = EX.el, MIN = 6e4, H = 36e5, KEY = "herald", T = Date.parse;
  const css = new Promise(ok => { const l = el("link"); l.rel = "stylesheet"; l.href = "/herald.css"; l.onload = l.onerror = ok; document.head.append(l); });
  const APP = {groupme:"GroupMe", discord:"Discord", slack:"Slack"}, WHAT = {groupme:"Bot ID", discord:"webhook URL", slack:"webhook URL"};
  const mem = id => (AR.store.get(KEY) || {})[id] || {}, note = (id, x) => { const m = AR.store.get(KEY) || {}; m[id] = Object.assign({}, m[id], x, {at:Date.now()}); Object.keys(m).sort((a, b) => (m[b].at || 0) - (m[a].at || 0)).slice(8).forEach(k => delete m[k]); AR.store.set(KEY, m); };
  const on = () => C.herald === true && !(Date.now() - (AR.store.get("herald_no") || 0) < 12 * H);
  const ask = (action, body) => EX.call("herald", Object.assign({action, group:G.id}, body), true);

  /* ---------- drawings, all our own. Never with words from outside ---------- */
  const svg = (cls, vb, inner) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", vb); s.setAttribute("class", cls); s.setAttribute("aria-hidden", "true"); s.innerHTML = inner; return s; };
  /* three bubbles: a crowd, a headset, a mug from work. The colors say which one it is */
  const TONE = {groupme:["#8fa5ab", "#41545f"], discord:["#84a696", "#416a58"], slack:["#a98592", "#4a343e"], text:["#8bdbb1", "#3c7a5b"]}, IN = {
    groupme:'<g fill="#fbf6eb"><circle cx="36" cy="44" r="9"/><circle cx="84" cy="44" r="9"/><path d="M20 72c1-11 7-17 16-17 5 0 9 2 12 5-5 4-7 8-8 14H21zM100 72c-1-11-7-17-16-17-5 0-9 2-12 5 5 4 7 8 8 14h19z"/><circle cx="60" cy="40" r="12"/><path d="M39 78c1-14 9-22 21-22s20 8 21 22q0 3-3 3H42q-3 0-3-3z"/></g>',
    discord:'<path d="M32 62v-6a28 28 0 0 1 56 0v6" fill="none" stroke="#fbf6eb" stroke-width="9" stroke-linecap="round"/><rect x="22" y="54" width="19" height="29" rx="9" fill="#fbf6eb"/><rect x="79" y="54" width="19" height="29" rx="9" fill="#fbf6eb"/><path d="M89 80c0 9-8 12-20 12" fill="none" stroke="#fbf6eb" stroke-width="6" stroke-linecap="round"/><circle cx="66" cy="92" r="6" fill="#f0c988"/>',
    slack:'<path d="M46 32q-6-7 0-14M61 32q-6-7 0-14M76 32q-6-7 0-14" fill="none" stroke="#fbf6eb" stroke-width="5" stroke-linecap="round" opacity=".8"/><path d="M85 50h6a13 13 0 0 1 0 26h-8" fill="none" stroke="#fbf6eb" stroke-width="8"/><path d="M34 41h53v33a13 13 0 0 1-13 13H47a13 13 0 0 1-13-13z" fill="#fbf6eb"/><path d="M45 55h30" stroke="#b5676f" stroke-width="6" stroke-linecap="round"/>',
    text:'<g fill="#fbf6eb"><circle cx="38" cy="54" r="8.500"/><circle cx="60" cy="54" r="8.500"/><circle cx="82" cy="54" r="8.500"/></g>'};
  let uid = 0; const bubble = k => { const i = "hrd" + ++uid, [a, b] = TONE[k]; return svg("hrd-b", "0 0 120 120", '<defs><linearGradient id="' + i + '" x1="0" y1="0" x2="0" y2="1"><stop stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient></defs><path d="M29 6h62a23 23 0 0 1 23 23v48a23 23 0 0 1-23 23H55L33 117q-4 3-4-2v-15a23 23 0 0 1-23-23V29A23 23 0 0 1 29 6z" fill="url(#' + i + ')" stroke="#0b1d15" stroke-width="5" stroke-linejoin="round"/><path d="M17 38V30a13 13 0 0 1 13-13h54" fill="none" stroke="#fbf6eb" stroke-width="5" stroke-linecap="round" opacity=".45"/>' + IN[k]); };
  /* one little window a step: gray bars are what is there, the yellow thing is what to press, the hand presses it */
  const HAND = (x, y) => '<g class="hrd-hand"><path transform="translate(' + x + ' ' + y + ')" d="M8 22V5a4 4 0 0 1 8 0v10l12 2q6 1 5 8l-2 10q-1 6-7 6h-8q-4 0-6-3L2 28q-3-5 1-7 3-1 5 1z" fill="#fbf6eb" stroke="#0b1d15" stroke-width="3" stroke-linejoin="round"/></g>', bar = (x, y, w, c, hh) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (hh || 7) + '" rx="' + (hh || 7) / 2 + '" fill="' + (c || "#4E7A67") + '"/>', key = (x, y, w, hh) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" rx="' + Math.min(9, hh / 2) + '" fill="#f0c988" stroke="#0b1d15" stroke-width="3"/>';
  const E = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s / 64 + ')"><rect width="64" height="64" rx="16" fill="#386753" stroke="#fbf6eb" stroke-width="4"/><path d="M20 16h27l-2 9H30l-1 5h13l-2 8H27l-1 6h16l-2 9H12z" fill="#fbf6eb"/><circle cx="50" cy="48" r="5" fill="#cd5f4e"/></g>';
  const PIC = {
    login:bar(16, 30, 40) + key(16, 46, 66, 20) + bar(16, 76, 30) + bar(52, 76, 44) + HAND(66, 54),
    form:E(14, 28, 26) + bar(48, 30, 58, "#eee8da") + bar(48, 43, 38) + bar(14, 64, 92, "#395648", 12) + key(62, 82, 46, 15) + HAND(88, 78),
    id:E(12, 32, 22) + bar(41, 34, 30, "#eee8da") + bar(41, 46, 48) + key(12, 64, 96, 20) + '<path d="M22 74h8M36 74h8M50 74h8M64 74h8M78 74h8M92 74h6" stroke="#0b1d15" stroke-width="5" stroke-linecap="round"/>' + HAND(80, 70),
    gear:'<text x="14" y="47" font-family="ExileHead,sans-serif" font-size="24" font-weight="800" fill="#eee8da">#</text>' + bar(32, 35, 40, "#eee8da") + bar(18, 60, 50) + bar(18, 76, 36) + '<circle cx="92" cy="39" r="13" fill="#f0c988" stroke="#0b1d15" stroke-width="3"/><circle cx="92" cy="39" r="4.500" fill="#0b1d15"/><path d="M92 29v5M92 44v5M82 39h5M97 39h5" stroke="#0b1d15" stroke-width="3.400" stroke-linecap="round"/>' + HAND(90, 50),
    hook:bar(14, 32, 34) + bar(14, 48, 28) + bar(14, 64, 32, "#eee8da") + bar(14, 80, 26) + '<path d="M58 26v66" stroke="#395648" stroke-width="3"/>' + E(66, 30, 20) + bar(91, 36, 18, "#eee8da") + key(66, 60, 44, 18) + HAND(92, 66),
    copy:E(14, 28, 24) + bar(45, 31, 46, "#eee8da") + bar(45, 43, 30) + key(14, 62, 92, 22) + '<rect x="24" y="68" width="8" height="10" rx="2" fill="none" stroke="#0b1d15" stroke-width="2.600"/>' + bar(40, 70, 50, "#0b1d15", 6) + HAND(84, 72),
    app:E(14, 28, 30) + bar(52, 31, 50, "#eee8da") + bar(52, 45, 34) + key(14, 70, 58, 18) + HAND(56, 76),
    toggle:bar(14, 34, 52, "#eee8da") + bar(14, 47, 36) + '<rect x="70" y="29" width="38" height="22" rx="11" fill="#8bdbb1" stroke="#0b1d15" stroke-width="3"/><circle cx="97" cy="40" r="7" fill="#fbf6eb"/>' + bar(14, 68, 70) + bar(14, 80, 48) + HAND(90, 46),
    paste:bar(14, 32, 60, "#eee8da") + '<rect x="14" y="48" width="92" height="22" rx="8" fill="#0b1d15" stroke="#90aea0" stroke-width="3"/>' + bar(24, 56, 52, "#f0c988", 6) + '<path d="M82 53v12" stroke="#fbf6eb" stroke-width="3"/>' + key(14, 77, 92, 16) + HAND(70, 80)
  }, win = k => svg("hrd-win", "0 0 120 104", '<rect x="3" y="3" width="114" height="98" rx="16" fill="#244537" stroke="#93b1a2" stroke-width="3"/><path d="M3 21h114" stroke="#93b1a2" stroke-width="2" opacity=".5"/><g fill="#93b1a2"><circle cx="15" cy="12.500" r="3"/><circle cx="25" cy="12.500" r="3"/><circle cx="35" cy="12.500" r="3"/></g>' + PIC[k]);

  /* ---------- the way in, for each of the three ---------- */
  const STEPS = {
    groupme:[["login", "Open the bot page of GroupMe", "Log in with your own GroupMe. It asks for that once.", ["Open the bot page", "https://dev.groupme.com/bots/new"]], ["form", "Pick your chat, call it Exile", "Leave the rest empty and press Submit. Want our face on it? Copy this into Avatar URL.", ["Copy the picture", null, "https://www.joinexile.com/app/icon-512.png"]], ["id", "Copy the Bot ID", "Exile stands in the list now. Its Bot ID is the long word next to it.", ["Open the list", "https://dev.groupme.com/bots"]]],
    discord:[["gear", "Open the settings of your channel", "The gear next to its name. On a phone: press and hold the channel, then Edit Channel. You have to be allowed to manage the server."], ["hook", "Integrations, Webhooks, New Webhook", "Discord makes one right away. The name does not matter, Exile brings its own."], ["copy", "Press Copy Webhook URL", "That long address is the key to your channel. Keep it out of the chat."]],
    slack:[["app", "Make an app called Exile", "Create New App, From scratch, then pick your workspace.", ["Open the page", "https://api.slack.com/apps"]], ["toggle", "Turn on Incoming Webhooks", "It's in the list on the left. Then Add New Webhook at the bottom, and pick the channel."], ["copy", "Press Copy next to the URL", "It starts with hooks.slack.com. Keep it out of the chat."]]
  };
  /* the same look at what was pasted as on the server (readDoor in functions/herald/logic.ts), so that a mistake is told before it travels */
  function door(raw, k){
    const s = String(raw || "").trim(); if (!s) return "Paste it into the box first."; if (/https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/(?:v\d{1,2}\/)?webhooks\/\d{15,22}\/[A-Za-z0-9_-]{50,100}/.test(s) || /https:\/\/hooks\.slack\.com\/services\/T[A-Z0-9]{6,14}\/B[A-Z0-9]{6,14}\/[A-Za-z0-9]{16,40}/.test(s)) return "";
    if (/discord\.gg|discord(?:app)?\.com\/invite/i.test(s)) return "That is an invite to the server. Exile needs the webhook URL."; if (/hooks\.slack\.com\/(?:workflows|triggers)/i.test(s)) return "That is a workflow. Exile needs an incoming webhook, it has /services/ in it."; if (/groupme\.com\/join/i.test(s)) return "That is the link to join the chat. Exile needs the Bot ID.";
    if (/discord|slack/i.test(s)) return "A piece of it is missing. Copy the whole address again."; if (/:\/\/|www\.|\//.test(s)) return "That address is from somewhere else. Copy the " + WHAT[k] + " again."; if (k === "groupme" && /(?:^|[^A-Za-z0-9])(?=[A-Za-z]*\d)[0-9A-Za-z]{20,40}(?![A-Za-z0-9])/.test(s)) return "";
    return k === "groupme" ? "That is not a Bot ID. It is one long word of letters and numbers." : "That is not the address. It starts with https://" + (k === "slack" ? "hooks.slack.com." : "discord.com/api/webhooks.");
  }

  /* ---------- a chat, drawn: somebody talks, Exile comes in, everybody has feelings ---------- */
  const time = iso => { const m = (AR.now() - T(iso)) / MIN; return m < 2 ? "Just now" : m < 60 ? Math.round(m) + " minutes ago" : AR.short(iso); };
  /* the line in the picture before anything is set up: last call, with the friends of this group. Real numbers when a board is up, a small example with real names when there is none */
  function sample(s, o){
    const b = s && s.board, men = o.men || [], n = men.length, up = b && b.status === "open" && AR.now() < T(b.first_at) && men.some(r => r.picked), zz = up ? o.zz || [] : [], list = L => names(L.length > 3 ? L.slice(0, 2).concat(L.length - 2 + " more") : L, 4);
    if (up && zz.length) return {when:"Right now", t:n - zz.length + " of " + n + (n - zz.length === 1 ? " is" : " are") + " in. Still asleep: " + list(zz) + ". Locks at " + AR.time(b.first_at) + (AR.ZONE ? " " + AR.ZONE : "") + "."}; if (up) return {when:"Right now", t:"All " + n + " are in. Nobody can hide now."};
    const o2 = men.filter(r => !r.me).map(r => first(r.name)), two = o2.length > 1 ? o2.slice(-2) : ["Jake", "Theo"], all = o2.length > 1 ? n : 6; return {when:"Two hours before kickoff", t:all - two.length + " of " + all + (all - two.length === 1 ? " is" : " are") + " in. Still asleep: " + names(two) + ". Locks at 8:15 pm ET."};
  }
  const glue = t => String(t).replace(/(\d) (am|pm)\b(?: ([ECMP]T)\b)?/g, (_, a, b, c) => a + "\u00a0" + b + (c ? "\u00a0" + c : ""));      /* 8:15 pm ET stays in one piece */
  const face = () => { const i = el("img", "hrd-e"); i.src = "/favicon.svg"; i.alt = ""; i.width = i.height = 40; return i; };
  const line = (t, cls) => h("div", "hrd-l " + (cls || ""), face(), h("div", "hrd-l__b", el("b", null, "Exile"), el("p", null, glue(t)), h("span", "hrd-link", window.CREST ? CREST.svg(G.id) : STK.trophy(), h("span", null, el("b", null, G.name), el("small", null, "joinexile.com")))));
  function chat(s, o, x, live){
    const men = (o.men || []).filter(r => !r.me), who = i => AR.guy(men[i] || {id:"hrd" + i}, i ? "sleep" : "happy"), n = men.length > 1 ? o.men.length : 6, w = h("div", "hrd-chat" + (live ? " is-live" : ""), h("div", "hrd-chat__h", window.CREST ? CREST.svg(G.id) : null, h("span", null, el("b", null, "Your group chat"), el("small", null, n + " people, very loud"))), el("small", "hrd-when", x.when));
    const talk = h("div", "hrd-m", who(0), h("span", "hrd-m__b", el("i"), el("i"))), dots = h("div", "hrd-dots", face(), h("span", null, el("i"), el("i"), el("i"))), feel = h("div", "hrd-feel", ...["💀", "😂", "👀"].map(e => h("span", null, STK.react(e)))); talk.setAttribute("aria-hidden", "true"); dots.setAttribute("aria-hidden", "true"); feel.setAttribute("aria-hidden", "true"); w.append(talk, dots, line(x.t, "is-pop"), feel); return w;
  }

  /* ---------- the card ---------- */
  let G = {id:"", name:""}, BOX = null, S = null, O = {}, ST = null, busy = false, asking = false, turn = 0, pasted = "";
  const say = (t, bad) => AR.toast(t, bad), fill = (...k) => { BOX.hidden = false; BOX.replaceChildren(...k.flat(9).filter(Boolean)); };
  const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (_) { return "America/New_York"; } };
  const gone = e => e && (e.status === 404 && !/group/i.test(e.message) || e.status === 503), hide = () => { BOX.hidden = true; BOX.replaceChildren(); if (O.done) O.done(); };
  const took = st => { ST = st; note(G.id, {on:!!st.on, k:st.hook ? st.hook.kind : null, step:st.on ? null : mem(G.id).step, host:st.host, off:st.hook && st.hook.off || null}); if (O.done) O.done(); };
  async function show(box, s, o){
    const new_ = s.group.id !== G.id; BOX = box; S = s; O = o || {}; G = {id:s.group.id, name:s.group.name, owner:!!s.group.owner}; if (!on()) return hide(); if (!new_ && (ST || asking)) return;      /* the page draws itself again every 20 seconds while games are on: this card stays as it is, somebody may be typing in it */
    const t = ++turn; asking = true; if (new_){ ST = null; pasted = ""; } await css;
    try { const st = await ask("show"); if (t !== turn) return; if (st.ok !== true) throw {status:503, message:""}; took(st); paint(); } catch (e) { if (t !== turn) return; if (gone(e)) AR.store.set("herald_no", Date.now()); G.id = ""; hide(); } finally { if (t === turn) asking = false; }
  }
  function paint(){ const m = mem(G.id); if (!ST.host) return fill(guest()); if (ST.on) return fill(home()); if (ST.hook) return fill(trouble()); fill(m.step && Date.now() - m.at < 2 * H ? m.step === "text" ? textOnly() : steps(m.step) : pitch()); }
  const head = (t, sub) => h("div", "hrd-h", AR.big("hrd-h__t", t), sub ? el("p", null, sub) : null);

  /* nothing yet: what it looks like, and three doors */
  function pitch(){
    const x = sample(S, O), n = h("div", "hrd", head(O.fresh ? "Where does your group talk?" : "Exile lives in your chat", O.fresh ? "Exile can sit in there and wake up the sleepers." : "It wakes up the sleepers for you."), chat(S, O, x, true),
      h("div", "hrd-apps", ...Object.keys(APP).map(k => { const b = btn("", "hrd-app is-" + k, () => go(k)); b.append(bubble(k), el("b", null, APP[k])); b.setAttribute("aria-label", "Put Exile in " + APP[k]); return b; })), (() => { const b = btn("", "hrd-sms", () => go("text")); b.append(bubble("text"), h("span", null, el("b", null, "We text"), el("small", null, "iMessage, WhatsApp, Snapchat")), ico("next")); return b; })(),
      el("p", "hrd-fine", "A new board, last call, and that it's counted. Three lines at most, never at night, and never who got exiled. The show tells that."), O.up && !O.fresh ? btn("Not now", "hrd-later", () => { note(G.id, {no:Date.now()}); if (O.later) O.later(); }) : null); return n;
  }
  const go = k => { AR.buzz(8); note(G.id, {step:k}); fill(k === "text" ? textOnly() : steps(k)); top(); }, back = () => { note(G.id, {step:null}); fill(pitch()); top(); };
  const top = () => { const r = BOX.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * .5) BOX.scrollIntoView({block:"start", behavior:AR.CALM.matches ? "instant" : "smooth"}); const f = BOX.querySelector(".hrd-back"); if (f) f.focus({preventScroll:true}); };
  const backBtn = () => { const b = btn("", "hrd-back", back); b.append(ico("back"), "All chats"); return b; };

  function steps(k){
    const L = STEPS[k], i = el("input"), err = el("p", "hrd-err"), f = el("form", "hrd-form"), go_ = btnIco("send", "Say hello", "btn btn--wide btn--loud is-go"), clip = navigator.clipboard && navigator.clipboard.readText ? btnIco("copy", "Paste", "btn btn--small btn--ghost hrd-paste", async () => { try { const t = await navigator.clipboard.readText(); if (t){ i.value = t.trim().slice(0, 400); pasted = i.value; look(); go_.focus(); } } catch (_) { i.focus(); } }) : null;
    i.type = "text"; i.id = "hrd-in"; i.autocomplete = "off"; i.spellcheck = false; i.autocapitalize = "off"; i.maxLength = 600; i.value = pasted; i.placeholder = k === "groupme" ? "Bot ID" : k === "discord" ? "https://discord.com/api/webhooks/" : "https://hooks.slack.com/services/"; i.setAttribute("aria-describedby", "hrd-err"); err.id = "hrd-err"; err.setAttribute("role", "alert"); err.hidden = true; go_.type = "submit";
    const tell = t => { err.textContent = t; err.hidden = !t; i.setAttribute("aria-invalid", String(!!t)); f.classList.remove("is-shake"); if (t){ void f.offsetWidth; f.classList.add("is-shake"); } }, look = () => { f.classList.toggle("is-ok", !!i.value.trim() && !door(i.value, k)); if (!err.hidden && !door(i.value, k)) tell(""); }; i.addEventListener("input", () => { pasted = i.value; look(); });
    f.noValidate = true; f.addEventListener("submit", async e => {
      e.preventDefault(); if (busy) return; const bad = door(i.value, k); if (bad){ tell(bad); i.focus(); return; } busy = true; go_.disabled = true; go_.lastChild.textContent = "Knocking"; tell("");
      try { const st = await ask("set", {address:i.value.trim(), kind:k, tz:zone()}); pasted = ""; note(G.id, {step:null}); took(st); hello(st); } catch (x) { tell(x.crowd || !x.message ? "Exile could not get out just now. Press it again in a minute." : x.message); } finally { busy = false; go_.disabled = false; go_.lastChild.textContent = "Say hello"; }
    });
    const lab = el("label", "hrd-lab", "Paste the " + WHAT[k] + " here"); lab.htmlFor = i.id; f.append(lab, h("div", "hrd-in", i, clip), err, go_); setTimeout(look);
    return h("div", "hrd is-steps is-" + k, backBtn(), h("div", "hrd-way", bubble(k), h("div", null, AR.big("hrd-h__t", "Exile in " + APP[k]), el("p", null, "Three steps, two minutes, once."))),
      h("ol", "hrd-steps", ...L.map(([p, t, sub, a], n) => { const li = h("li", null, win(p), h("div", null, h("b", null, el("i", "n", String(n + 1)), t), el("p", null, sub))); if (a){ let x; if (a[1]){ x = h("a", "btn btn--small", a[0], ico("next")); x.href = a[1]; x.target = "_blank"; x.rel = "noopener noreferrer"; } else x = btnIco("copy", a[0], "btn btn--small btn--ghost", async () => { try { await navigator.clipboard.writeText(a[2]); say("Copied."); } catch (_) { say("Copy it by hand: " + a[2], true); } }); li.lastChild.append(x); } return li; }), h("li", "is-last", win("paste"), f)), el("p", "hrd-fine", "Only you can take it out again. The " + WHAT[k] + " stays with us, locked away. Nobody in the group sees it."));
  }
  /* the moment it is in */
  function hello(st){ fill(home(true)); top(); if (AR.confetti) AR.confetti(90); AR.boom({title:"It said hello", text:"Look in your " + APP[st.hook.kind] + " chat.", art:[bubble(st.hook.kind)], confetti:true, ms:2800}); }

  /* it lives there */
  const SW = [["board", "The board", "When it opens, and last call with who is asleep."], ["done", "The count", "That it's decided. Never who went home."], ["join", "New faces", "Who took a seat."], ["play", "Game scores", "The best one of the day, at 8 pm."]];
  function home(new_){
    const x = ST.hook, now = btnIco("chat", "Say something now", "btn btn--wide btn--loud is-go", async () => { if (busy) return; busy = true; now.disabled = true; try { const st = await ask("test"); took(st); if (st.gone) return paint(); const l = BOX.querySelector(".hrd-said"); if (l) l.replaceChildren(...said(true)); say("Said it. Look in your chat."); AR.buzz(12); } catch (e) { say(e.message, true); } finally { busy = false; now.disabled = false; } });
    const sw = SW.map(([k, t, sub]) => { const b = btn("", "hrd-sw", async () => { const to = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", String(to)); AR.buzz(6); try { const st = await ask("want", {want:{[k]:to}}); took(st); } catch (e) { b.setAttribute("aria-checked", String(!to)); say(e.message, true); } }); b.setAttribute("role", "switch"); b.setAttribute("aria-checked", String(!!x.want[k])); b.append(h("span", null, el("b", null, t), el("small", null, sub)), el("i")); return b; });
    return h("div", "hrd is-home is-" + x.kind, h("div", "hrd-way", bubble(x.kind), h("div", null, AR.big("hrd-h__t", "Exile posts in " + APP[x.kind]), el("p", null, (x.by === "You" ? "You put it in" : x.by ? x.by + " put it in" : "It moved in") + " " + ago(x.since) + "." + (x.tail ? " Ends in " + x.tail + "." : "")))), h("div", "hrd-said" + (new_ ? " is-new" : ""), ...said(new_)), now, h("div", "hrd-sws", ...sw), el("p", "hrd-fine", "Quiet from 11 pm to 9 am on your clock."), btnIco("door", "Take it out", "btn btn--ghost btn--wide hrd-out", out));
  }
  const ago = iso => { const d = (AR.now() - T(iso)) / 864e5; return d < .04 ? "just now" : d < 1 ? "today" : d < 2 ? "yesterday" : "on " + AR.date(iso); }, cut = t => String(t || "").replace(/\s*https:\/\/www\.joinexile\.com\S*\s*$/, "");
  const said = pop => { const x = ST.hook; return x.said ? [el("small", "hrd-when", x.said_at ? time(x.said_at) : ""), line(cut(x.said), pop ? "is-pop is-in" : "")] : [el("p", "sub", "It has not said a word yet.")]; };
  const out = () => AR.sheet("Take Exile out?", h("div", "kart hrd-bye", bubble(ST.hook.kind)), el("p", "sub", "It stops posting right away. From then on you wake them up yourself."), h("div", "actions gsure", btn("Take it out", "btn btn--danger", async () => { try { const st = await ask("off"); AR.shut(); note(G.id, {step:null}); took(st); paint(); top(); say("Exile is out."); } catch (e) { say(e.message, true); } }), btn("Never mind", "btn btn--ghost", AR.shut)));
  /* it was thrown out over there, or the app did not answer three times */
  function trouble(){
    const x = ST.hook, k = x.kind, tired = x.off === "tired", b = tired ? btnIco("chat", "Wake it up", "btn btn--wide btn--loud is-go", async () => { b.disabled = true; try { const st = await ask("test"); took(st); paint(); if (st.on) say("It's back. Look in your chat."); } catch (e) { say(e.message, true); } finally { b.disabled = false; } }) : btnIco("door", "Put it back in", "btn btn--wide btn--loud is-go", () => go(k));
    return h("div", "hrd is-out is-" + k, h("div", "hrd-way", h("span", "hrd-zz", bubble(k), STK.guy(tired ? "sleep" : "dead", "hrd")), h("div", null, AR.big("hrd-h__t", tired ? "Exile fell asleep" : "Somebody threw Exile out"), el("p", null, tired ? APP[k] + " did not answer three times in a row." : "It is not in your " + APP[k] + " chat any more."))), b, btn("Use another chat", "btn btn--ghost btn--wide", back));
  }
  /* no door at all: then a person says it, with one tap */
  function textOnly(){
    const send = AR.shareBtn("Send it to the chat", "btn btn--wide btn--loud is-go", {text:ST.line, url:ST.url || location.origin + "/group"}); send.addEventListener("click", () => note(G.id, {sent:Date.now()}));
    return h("div", "hrd is-steps is-text", backBtn(), h("div", "hrd-way", bubble("text"), h("div", null, AR.big("hrd-h__t", "You be Exile"), el("p", null, "iMessage, WhatsApp and Snapchat let nobody in. So you say it, and we write it."))), h("div", "hrd-said", el("small", "hrd-when", "Exile would say this right now"), line(ST.line, "is-pop is-in")), send, el("p", "hrd-fine", "There is a new line for every moment. Come back when a board opens or before it locks."));
  }
  /* everybody else sees one line */
  function guest(){
    const x = ST.on && ST.hook, boss = ST.boss || "whoever runs this group"; if (x) return h("div", "hrd-one", bubble(x.kind), h("span", null, el("b", null, "Exile posts in " + APP[x.kind]), el("small", null, (x.by ? (x.by === "You" ? "You" : x.by) + " put it in. " : "") + (x.said ? "Last line: " + cut(x.said) : "It says who is asleep."))));
    const b = AR.shareBtn("Ask " + (ST.boss || "them"), "btn btn--small", {text:"Let Exile into our group chat. Three steps, two minutes. It wakes up the sleepers for us.", url:location.origin + "/group?g=" + G.id + "#herald"}); return h("div", "hrd-one", bubble("groupme"), h("span", null, el("b", null, "Exile in your chat?"), el("small", null, "Only " + boss + " can let it in.")), b);
  }

  /* the second poke in one group: that is somebody who does our job by hand */
  async function second(s, o){
    if (!on() || !s.group) return; const g = G; let st; G = {id:s.group.id, name:s.group.name, owner:!!s.group.owner}; try { [st] = await Promise.all([ST && g.id === s.group.id ? ST : ask("show"), css]); if (st.ok !== true) throw {status:503, message:""}; } catch (e) { if (gone(e)) AR.store.set("herald_no", Date.now()); G = g; return; } note(s.group.id, {on:!!st.on, k:st.hook ? st.hook.kind : null}); if (st.on || AR.open()) return void (G = g); const x = sample(s, o || {}), own = st.host, boss = st.boss || "";
    AR.sheet("Tired of nudging?", h("div", "hrd-pop", el("p", "sub", own ? "Let Exile do it. It sits in your group chat and calls the sleepers by name, two hours before every lock." : "Exile can do it for you, right in your group chat." + (boss ? " " + boss + " has to let it in." : "")), chat(s, o || {}, x, true), own ? btnIco("chat", "Put Exile in the chat", "btn btn--wide btn--loud is-go", () => { AR.shut(); o.open(); }) : AR.shareBtn("Ask " + (boss || "them"), "btn btn--wide btn--loud is-go", {text:"Let Exile into our group chat. Three steps, two minutes. It wakes up the sleepers for us.", url:location.origin + "/group?g=" + s.group.id + "#herald"}), btn("I like nudging", "btn btn--ghost btn--wide", AR.shut))); if (BOX && g.id) G = g;
  }
  const word = (id, owner) => { const m = mem(id); return m.on && APP[m.k] ? "Exile posts in " + APP[m.k] + "." : m.off ? "It fell out of your chat. Put it back in." : owner ? "GroupMe, Discord or Slack. It wakes up the sleepers." : "It can wake up the sleepers for you."; };
  window.HRD = {show, second, on, word, bubble, door, css};
})();
