/* Chat: the league chat everyone in the league reads, and a private thread between two league mates.
   Words, a photo from the camera roll, or both. The server decides who may read what: this file only shows it.
   EX.chat(box, {league, withId, withName}) fills a box with one thread and keeps it fresh. It returns {stop, reload}.
   EX.chatHeads(league) answers how many unread messages there are: {league: n, direct: [{user, n}]}. */
(function(){
  "use strict";
  const EX = window.EX; if (!EX) return;
  const el = EX.el;
  const MAX_TEXT = 500, MAX_B64 = 2000000, EVERY = 10000;
  const tTime = new Intl.DateTimeFormat(undefined, {hour: "numeric", minute: "2-digit"});
  const tDay = new Intl.DateTimeFormat(undefined, {weekday: "short", month: "short", day: "numeric"});
  const when = iso => { const d = new Date(iso), n = new Date(); return (d.toDateString() === n.toDateString() ? "" : tDay.format(d) + ", ") + tTime.format(d); };

  /* A photo from the phone, made small enough to send: a JPG, longest side 1600 at most. Smaller again if it is still heavy. */
  async function shrink(file){
    if (!file || !/^image\//.test(file.type || "image/")) throw new Error("Choose a photo.");
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("That photo could not be opened. Try another one.")); i.src = url; });
      let side = 1600, q = 0.82;
      for (let i = 0; i < 4; i++){
        const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight, 1)), c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        const data = c.toDataURL("image/jpeg", q), b64 = data.slice(data.indexOf(",") + 1);
        if (data.indexOf("data:image/jpeg") === 0 && b64.length <= MAX_B64) return {b64, preview: data};
        side = Math.round(side * 0.72); q -= 0.08;
      }
      throw new Error("That photo is too large. Try another one.");
    } finally { URL.revokeObjectURL(url); }
  }

  /* one photo, full size, over the page. A tap anywhere closes it. */
  function viewPhoto(src){
    let d = document.getElementById("chat-photo");
    if (!d){
      d = el("dialog", "chatphoto"); d.id = "chat-photo"; d.setAttribute("aria-label", "Photo");
      const x = el("button", "chatphoto__x", "Close"); x.type = "button";
      d.append(el("img"), x); document.body.append(d);
      d.addEventListener("click", () => d.close());
    }
    const img = d.querySelector("img"); img.alt = "Photo from the chat"; img.src = src;
    if (!d.open) d.showModal();
  }

  EX.chatHeads = league => EX.call("chat", {action: "heads", league});

  EX.chat = function(box, opt){
    const direct = !!opt.withId, base = () => Object.assign({league: opt.league}, direct ? {with: opt.withId} : {});
    let lastId = 0, firstId = 0, canMod = false, busy = false, pic = null, dead = false, timer = null, ticks = 0, loaded = false;
    const people = new Map(), shown = new Map();

    box.classList.add("chat"); box.replaceChildren();
    const note = el("p", "chat__note", direct ? "Private. Only you and " + (opt.withName || "this player") + " can read this." : "Everyone in the league can read this.");
    const older = el("button", "chat__older", "Earlier messages"); older.type = "button"; older.hidden = true;
    const log = el("ol", "chat__log"); log.setAttribute("aria-live", "polite"); log.setAttribute("aria-label", direct ? "Messages with " + (opt.withName || "this player") : "League chat messages");
    const none = el("p", "chat__none", "Loading.");
    const form = el("form", "chat__form"), row = el("div", "chat__row");
    const file = el("input"); file.type = "file"; file.accept = "image/*"; file.hidden = true; file.setAttribute("aria-hidden", "true"); file.tabIndex = -1;
    const add = el("button", "chat__pic"); add.type = "button"; add.setAttribute("aria-label", "Add a photo"); add.title = "Add a photo";
    add.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3.5" y="5.5" width="17" height="13" rx="3"/><circle cx="9" cy="10.5" r="1.6"/><path d="M5 17l4.5-4 3 2.5 3.5-3.5 3.5 4"/></svg>';
    const input = el("input", "chat__in"); input.type = "text"; input.maxLength = MAX_TEXT; input.autocomplete = "off"; input.enterKeyHint = "send";
    input.placeholder = "Write a message"; input.setAttribute("aria-label", direct ? "Message " + (opt.withName || "them") : "Message the league");
    const go = el("button", "btn chat__go", "Send"); go.type = "submit";
    const prev = el("div", "chat__prev"); prev.hidden = true;
    row.append(add, input, go); form.append(prev, row, file);
    box.append(note, older, log, none, form);

    const nameOf = id => { const p = people.get(id); return p ? p.name : "A player"; };
    const nearEnd = () => log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    const toEnd = () => { log.scrollTop = log.scrollHeight; };

    function item(m){
      const li = el("li", "msg" + (m.mine ? " is-mine" : "")), body = el("div", "msg__b");
      li.dataset.id = String(m.id);
      if (!m.mine && !direct){ const who = el("div", "msg__who"); who.append(EX.avatar(people.get(m.user) || {name: nameOf(m.user)}, "avatar--xs"), el("b", null, nameOf(m.user))); li.append(who); }
      if (m.image){
        const b = el("button", "msg__img"); b.type = "button"; b.setAttribute("aria-label", "Open the photo");
        const img = el("img"); img.alt = "Photo from " + (m.mine ? "you" : nameOf(m.user)); img.loading = "lazy"; img.decoding = "async"; img.src = m.image;
        img.addEventListener("error", () => { if (!li.dataset.retry){ li.dataset.retry = "1"; load(true); } });      /* a photo link lasts an hour: ask for fresh ones */
        img.addEventListener("load", () => { if (li === log.lastElementChild) toEnd(); });
        b.append(img); b.addEventListener("click", () => viewPhoto(img.src)); body.append(b);
      }
      if (m.text) body.append(el("p", "msg__t", m.text));
      const meta = el("div", "msg__m"); meta.append(el("time", null, when(m.at)));
      if (m.mine || canMod){
        const rm = el("button", "msg__rm", "Take down"); rm.type = "button";
        rm.addEventListener("click", async () => {
          if (rm.dataset.sure !== "1"){ rm.dataset.sure = "1"; rm.textContent = "Tap again to take it down"; setTimeout(() => { delete rm.dataset.sure; rm.textContent = "Take down"; }, 4000); return; }
          rm.disabled = true;
          try { await EX.call("chat", Object.assign(base(), {action: "remove", id: m.id})); li.remove(); shown.delete(m.id); empty(); }
          catch (e) { EX.toast(e.message, true); rm.disabled = false; }
        });
        meta.append(rm);
      }
      li.append(body, meta);
      return li;
    }
    function empty(){
      none.hidden = shown.size > 0;
      none.textContent = direct ? "No messages yet. Say something to " + (opt.withName || "them") + "." : "No messages yet. Start the league chat.";
    }
    function take(out){ (out.people || []).forEach(p => people.set(p.id, p)); canMod = !!out.can_mod; }
    function put(list, where){
      const fresh = list.filter(m => !shown.has(m.id)), nodes = fresh.map(m => { const n = item(m); shown.set(m.id, n); return n; });
      if (where === "top") log.prepend(...nodes); else log.append(...nodes);
      if (fresh.length){ const ids = [...shown.keys()]; lastId = Math.max(...ids); firstId = Math.min(...ids); }
      return fresh.length;
    }

    async function load(quiet){
      try {
        const out = await EX.call("chat", Object.assign(base(), {action: "list"}));
        if (dead) return;
        take(out); log.replaceChildren(); shown.clear(); lastId = 0; firstId = 0;
        put(out.messages || []); older.hidden = !out.more; loaded = true; empty(); toEnd();
        if (opt.onRead) opt.onRead();
      } catch (e) { if (!quiet && !loaded){ none.hidden = false; none.textContent = e.status === 401 ? "Log in to see the chat." : "The chat did not load. " + e.message; } }
    }
    async function tick(){
      if (dead || busy || !loaded || document.hidden || !box.isConnected) return;
      ticks++;
      if (ticks % 12 === 0) return load(true);                  /* now and then the whole thread: a message taken down goes, photo links stay fresh */
      try {
        const out = await EX.call("chat", Object.assign(base(), {action: "list", after: lastId}));
        if (dead) return;
        const stick = nearEnd(); take(out);
        if (put(out.messages || [])){ empty(); if (stick) toEnd(); if (opt.onRead) opt.onRead(); }
      } catch (_) {}
    }
    older.addEventListener("click", async () => {
      if (busy || !firstId) return;
      busy = true; older.disabled = true;
      try {
        const out = await EX.call("chat", Object.assign(base(), {action: "list", before: firstId})), h = log.scrollHeight;
        take(out); put(out.messages || [], "top"); older.hidden = !out.more || !(out.messages || []).length;
        log.scrollTop += log.scrollHeight - h;
      } catch (e) { EX.toast(e.message, true); }
      busy = false; older.disabled = false;
    });

    /* the photo */
    function setPic(p){
      pic = p; prev.hidden = !p; prev.replaceChildren();
      if (!p) return;
      const img = el("img"); img.alt = "The photo you are about to send"; img.src = p.preview;
      const x = el("button", "chat__prevx", "Remove"); x.type = "button"; x.addEventListener("click", () => setPic(null));
      prev.append(img, x);
    }
    add.addEventListener("click", () => { if (!busy) file.click(); });
    file.addEventListener("change", async () => {
      const f = file.files && file.files[0]; file.value = "";
      if (!f) return;
      add.disabled = true;
      try { setPic(await shrink(f)); input.focus({preventScroll: true}); }
      catch (e) { EX.toast(e.message, true); }
      add.disabled = false;
    });

    form.addEventListener("submit", async e => {
      e.preventDefault();
      const text = input.value.trim();
      if (busy || (!text && !pic)) return;
      busy = true; go.disabled = true; go.textContent = "Sending";
      try {
        const out = await EX.call("chat", Object.assign(base(), {action: "send", text}, pic ? {image: pic.b64} : {}));
        input.value = ""; setPic(null);
        if (out && out.message){ if (!people.has(out.message.user)) people.set(out.message.user, {id: out.message.user, name: "You"}); put([out.message]); empty(); toEnd(); }
      } catch (e2) { EX.toast(e2.message, true); }
      busy = false; go.disabled = false; go.textContent = "Send";
    });

    const onShow = () => { if (!document.hidden && loaded && !dead) tick(); };
    document.addEventListener("visibilitychange", onShow);
    timer = setInterval(tick, EVERY);
    load(false);
    return {
      stop(){ dead = true; clearInterval(timer); document.removeEventListener("visibilitychange", onShow); },
      reload(){ return load(true); },
    };
  };
})();
