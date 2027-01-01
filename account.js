/* Log in and edit your own profile.
   The database decides what a signed in person may touch: their own profile row and their own photo folder.
   Everything a person types is shown back with textContent, never as HTML. */
(function(){
  "use strict";
  const cfg = window.EXILE.supabase;
  const $ = id => document.getElementById(id);
  const vLoad = $("view-load"), vOut = $("view-out"), vIn = $("view-in");
  const vReset = document.getElementById("view-reset");
  const show = v => { vLoad.hidden = true; vOut.hidden = v !== "out"; vIn.hidden = v !== "in"; vReset.hidden = v !== "reset"; };

  if (!window.supabase || !cfg){ vLoad.textContent = "Your account could not load. Reload the page, or write to hello@joinexile.com."; return; }
  const sb = window.supabase.createClient(cfg.url, cfg.key, window.EXILE.auth);
  const photoURL = path => cfg.url + "/storage/v1/object/public/avatars/" + path;
  const HANDLE = /^[a-z0-9_]{3,20}$/;

  let me = null, profile = null, newPhoto = null, dropPhoto = false, previewURL = null;
  let fresh = null;        /* "up" or "in" right after this page signed someone in, so they can be sent on */
  const signedIn = on => { if (window.EXILE.setSignedIn) window.EXILE.setSignedIn(on); };

  /* ---------- somebody who sits here with only a name (seat.js) ----------
     They see the forms like everybody who is logged out. A number or an email goes on the login they have, so nothing moves. Whoever logs in to an account they already have brings the seat along:
     a fresh pass of the guest first, then the login, then the function "seat" moves the picks and the groups. moving: nobody is sent on to the next page before that is over */
  let guest = null, had = false, moving = null, kept = false, off = false;      /* off: on the way to the next page. Nothing that still comes in turns them around */
  const seat = () => window.SEAT ? Promise.resolve(window.SEAT) : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/seat.js"; s.onload = () => ok(window.SEAT); s.onerror = no; document.head.append(s); });
  const exists = e => !!e && (/^(phone|email)_exists$/.test(e.code || "") || /already.*registered/i.test(String(e.message || "")));
  const during = p => { moving = p; const free = () => { if (moving === p) moving = null; }; p.then(free, free); return p; };
  const bring = go => guest ? during((async () => { const S = await seat().catch(() => null); if (S) await S.mark(sb); const r = await go(); if (S && !r.error && r.data && r.data.session) await S.adopt(sb).catch(() => {}); return r; })()) : go();
  const onSeat = go => during((async () => { const r = await go(); if (!r.error){ kept = true; await sb.auth.refreshSession().catch(() => {}); } return r; })());
  const forgetSeat = () => { try { ["exile_seat", "exile_seat_day", "exile_seat_from"].forEach(k => localStorage.removeItem(k)); } catch (_) {} };

  /* ---------- sign up or log in ---------- */
  const auth = $("auth"), auEmail = $("au-email"), auPass = $("au-pass"), auAdult = $("au-adult"), auStatus = $("au-status"), auSubmit = $("au-submit");
  let mode = "up";
  const say = (el, text, bad) => { el.textContent = text; el.classList.toggle("is-error", !!bad); };
  function setMode(m){
    mode = m;
    $("mode-up").setAttribute("aria-pressed", m === "up");
    $("mode-in").setAttribute("aria-pressed", m === "in");
    $("au-adult-row").hidden = m !== "up";
    auPass.autocomplete = m === "up" ? "new-password" : "current-password";
    auSubmit.textContent = m === "up" ? "Sign up" : "Log in";
    const forLeague = (new URLSearchParams(location.search).get("for") || "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, 40);
    $("au-title").textContent = forLeague ? (m === "up" ? "Join " + forLeague : "Log in to join " + forLeague) : m === "up" ? "Create your account" : "Log in";
    $("au-next").hidden = m !== "up" || /[?&]next=%2Fjoin/i.test(location.search);
    $("au-forgot").hidden = m === "up";
    const invited = /[?&]next=%2Fjoin/i.test(location.search);       /* came from an invite link */
    if (PHONE_ON && m === "up" && !guest) byEmail = false;            /* new accounts are made with a phone number only. A seat takes an email too, for people from abroad */
    const byPhone = PHONE_ON && !byEmail;
    $("au-lead").textContent = byPhone
      ? (invited ? (m === "up" ? "Free. Your phone number and a text code, then you are in." : "Log in and you are back at your invite.")
        : m === "up" ? "Free. Your phone number and a text code. No password to remember." : "Welcome back. We text you a code and you are in.")
      : invited ? (m === "up" ? "Free. An email and a password, then you are in." : "Log in and you are back at your invite.")
      : m === "up" ? "Free. An email and a password is all it takes to start." : "Welcome back. Log in to open your matchup.";
    if (guest){
      $("mode-up").textContent = "Keep my seat"; $("au-next").hidden = true; $("au-adult-row").hidden = true; $("au-title").textContent = m === "up" ? "Keep my seat" : "Log in"; if (m === "up") auSubmit.textContent = "Keep my seat";
      $("au-lead").textContent = m === "up" ? "Right now your seat lives on this phone only. Put your " + (byPhone ? "number" : "email") + " on it, and your picks and your groups are yours on every phone." : "Been here before? Log in, and the seat from this phone comes along.";
    }
    say(auStatus, "");
    if (PHONE_ON) paintPhone();
  }
  $("mode-up").addEventListener("click", () => setMode("up"));
  $("mode-in").addEventListener("click", () => setMode("in"));

  const authError = msg => {
    const m = String(msg || "").toLowerCase();
    if (m.includes("already registered") || m.includes("already been registered")) return "That email already has an account. Choose Log in.";
    if (m.includes("invalid login")) return "Wrong email or password.";
    if (m.includes("not confirmed")) return "Confirm your email first. Check your inbox for the link, then log in.";
    if (m.includes("rate limit") || m.includes("too many")) return "Too many tries. Wait a minute and try again.";
    if (m.includes("password")) return "That password was not accepted. Use at least 8 characters.";
    if (m.includes("signups not allowed") || m.includes("disabled")) return "New accounts are closed right now. Write to hello@joinexile.com.";
    if (m.includes("not authorized") || m.includes("sending confirmation") || m.includes("error sending")) return "New accounts are not switched on yet. Try again soon.";
    return "That did not work. Try again, or write to hello@joinexile.com.";
  };

  auth.addEventListener("submit", async e => {
    e.preventDefault();
    const email = auEmail.value.trim().toLowerCase(), password = auPass.value;
    if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ say(auStatus, "Enter a full email address, like you@email.com.", true); auEmail.focus(); return; }
    if (password.length < 8){ say(auStatus, "Use a password with at least 8 characters.", true); auPass.focus(); return; }
    if (mode === "up" && !guest && !auAdult.checked){ say(auStatus, "Tick the box to confirm you are 18 or older and agree to the terms.", true); auAdult.focus(); return; }
    auSubmit.disabled = true; say(auStatus, guest && mode === "up" ? "Keeping your seat." : mode === "up" ? "Creating your account." : "Logging in.");
    try {
      if (guest && mode === "up"){
        const r = await onSeat(() => sb.auth.updateUser({email, password}, {emailRedirectTo: location.origin + "/account"}));
        if (r.error){ kept = false; say(auStatus, exists(r.error) ? "That email already has an account. Choose Log in, and your seat comes along." : authError(r.error.message), true); return; }
        const {data} = await sb.auth.getSession(); if (!data.session || data.session.user.is_anonymous){ kept = false; say(auStatus, "Almost there. Open the link in the email we just sent, then your seat is safe."); return; }
        auPass.value = ""; enter(data.session); return;
      }
      const res = mode === "up" ? await sb.auth.signUp({email, password, options:{emailRedirectTo: location.origin + "/account"}}) : await bring(() => sb.auth.signInWithPassword({email, password}));
      if (res.error){ say(auStatus, authError(res.error.message), true); return; }
      if (!res.data.session){ setMode("in"); say(auStatus, "Almost there. Check your email for a confirmation link, then come back and log in."); return; }
      fresh = mode;
      auPass.value = "";
    } catch (err) {
      say(auStatus, "Could not reach the server. Check your connection and try again.", true);
    } finally { auSubmit.disabled = false; }
  });

  /* ---------- password reset ---------- */
  const rsPass = $("rs-pass"), rsSave = $("rs-save"), rsStatus = $("rs-status"), auReset = $("au-reset");
  const recovering = () => { try { return sessionStorage.getItem("exile_recovery") === "1"; } catch (_) { return false; } };
  const doneRecovering = () => { try { sessionStorage.removeItem("exile_recovery"); } catch (_) {} };
  auReset.addEventListener("click", async () => {
    const email = auEmail.value.trim().toLowerCase();
    if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ say(auStatus, "Type your email above first, then tap Forgot your password again.", true); auEmail.focus(); return; }
    auReset.disabled = true; say(auStatus, "Sending a reset link.");
    try {
      const res = await sb.auth.resetPasswordForEmail(email, {redirectTo: location.origin + "/account"});
      if (res.error){
        const m = String(res.error.message || "").toLowerCase();
        say(auStatus, m.includes("rate limit") || m.includes("too many") || m.includes("security purposes") ? "A link was just sent. Wait a minute before asking again." : "The reset email could not be sent. Write to hello@joinexile.com and we will sort it out.", true); return;
      }
      say(auStatus, "If that email has an account, a reset link is on its way. It can take a minute. Check spam too.");
    } catch (err) { say(auStatus, "Could not reach the server. Check your connection and try again.", true); }
    finally { auReset.disabled = false; }
  });
  $("reset").addEventListener("submit", async e => {
    e.preventDefault();
    const password = rsPass.value;
    if (password.length < 8){ say(rsStatus, "Use a password with at least 8 characters.", true); rsPass.focus(); return; }
    rsSave.disabled = true; say(rsStatus, "Saving your new password.");
    try {
      const res = await sb.auth.updateUser({password});
      if (res.error){ const m = String(res.error.message || "").toLowerCase(); say(rsStatus, m.includes("different") ? "Pick a password you have not used here before." : authError(res.error.message), true); return; }
      doneRecovering(); rsPass.value = ""; fresh = "in";
      const {data} = await sb.auth.getSession(); enter(data.session);
    } catch (err) { say(rsStatus, "Could not reach the server. Check your connection and try again.", true); }
    finally { rsSave.disabled = false; }
  });
  $("rs-skip").addEventListener("click", async () => { doneRecovering(); const {data} = await sb.auth.getSession(); enter(data.session); });

  /* ---------- phone sign in: a text code, no password ----------
     Off until window.EXILE.phoneAuth is true. Opening the page with ?phone=1 previews it.
     The code box is ONE input with autocomplete="one-time-code": that is what lets an iPhone offer the code
     straight from Messages. Six separate boxes would break that. */
  const PHONE_ON = !!window.EXILE.phoneAuth || /[?&]phone=1/.test(location.search);
  let byEmail = !PHONE_ON, outCode = false;
  const usPhone = v => { let d = String(v || "").replace(/\D/g, ""); if (d.length === 11 && d[0] === "1") d = d.slice(1); return /^[2-9]\d{2}[2-9]\d{6}$/.test(d) ? "+1" + d : null; };
  const showPhone = p => "(" + p.slice(2, 5) + ") " + p.slice(5, 8) + " " + p.slice(8);
  const whoami = () => me.email ? "Logged in as " + me.email : me.phone ? "Logged in with the number ending in " + String(me.phone).slice(-4) : "Logged in";
  const otpError = msg => {
    const m = String(msg || "").toLowerCase();
    if (m.includes("expired") || (m.includes("invalid") && (m.includes("token") || m.includes("otp") || m.includes("code")))) return "That code is wrong or has expired. Check it, or send a new one.";
    if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) return "Too many tries. Wait a minute and try again.";
    if (m.includes("signups not allowed")) return "No account uses that number yet. Choose Sign up.";
    if (m.includes("already") && m.includes("registered")) return "That number already belongs to another account.";
    if (m.includes("provider") || m.includes("disabled") || m.includes("error sending") || m.includes("sms")) return "We could not text that number right now. Try again in a bit, or write to hello@joinexile.com.";
    if (m.includes("phone")) return "That number was not accepted. Use a 10 digit US mobile number.";
    return "That did not work. Try again, or write to hello@joinexile.com.";
  };

  /* One flow, used twice: logging in with a number, and adding a number to an account made with an email. */
  function phoneFlow(o){
    let phone = null, timer = null;
    const cool = () => {
      let left = 60; clearInterval(timer); o.again.disabled = true;
      const tick = () => { o.again.textContent = left > 0 ? "Send a new code in " + left + "s" : "Send a new code"; if (left-- <= 0){ clearInterval(timer); o.again.disabled = false; } };
      tick(); timer = setInterval(tick, 1000);
    };
    async function send(first){
      const status = first ? o.status : o.codeStatus, btn = first ? o.sendBtn : o.again;
      let sent = false;
      btn.disabled = true; say(status, "Texting you a code.");
      try {
        const res = await o.send(phone);
        if (res.error){ say(status, otpError(res.error.message), true); return; }
        sent = true;
        o.sent.textContent = "Sent to " + showPhone(phone) + ".";
        say(o.status, ""); say(o.codeStatus, ""); o.otp.value = ""; o.stage(true); cool(); o.otp.focus();
      } catch (err) { say(status, "Could not reach the server. Check your connection and try again.", true); }
      finally { if (first || !sent) btn.disabled = false; }
    }
    o.form.addEventListener("submit", e => {
      e.preventDefault();
      phone = usPhone(o.num.value);
      if (!phone){ say(o.status, "Enter a 10 digit US mobile number, like 555 555 0123.", true); o.num.focus(); return; }
      if (o.check && !o.check()) return;
      send(true);
    });
    o.again.addEventListener("click", () => { if (phone) send(false); });
    o.back.addEventListener("click", () => { clearInterval(timer); say(o.status, ""); say(o.codeStatus, ""); o.stage(false); o.num.focus(); });
    o.otp.addEventListener("input", () => {
      const v = o.otp.value.replace(/\D/g, "").slice(0, 6);
      if (v !== o.otp.value) o.otp.value = v;
      if (v.length === 6 && !o.verifyBtn.disabled){ if (o.codeForm.requestSubmit) o.codeForm.requestSubmit(); else o.verifyBtn.click(); }
    });
    o.codeForm.addEventListener("submit", async e => {
      e.preventDefault();
      const token = o.otp.value.replace(/\D/g, "");
      if (!phone || token.length !== 6){ say(o.codeStatus, "Enter the 6 digit code from the text.", true); o.otp.focus(); return; }
      if (o.verifyBtn.disabled) return;
      o.verifyBtn.disabled = true; say(o.codeStatus, "Checking the code.");
      try {
        const res = await o.verify(phone, token);
        if (res.error){ say(o.codeStatus, otpError(res.error.message), true); o.otp.select(); return; }
        clearInterval(timer); o.otp.value = ""; o.num.value = ""; say(o.codeStatus, "");
        await o.done(res, phone);
      } catch (err) { say(o.codeStatus, "Could not reach the server. Check your connection and try again.", true); }
      finally { o.verifyBtn.disabled = false; }
    });
  }

  /* Logged out: which of the three forms is on show. */
  function paintPhone(){
    const byPhone = PHONE_ON && !byEmail;
    auth.hidden = byPhone;
    $("ph").hidden = !byPhone || outCode;
    $("ph-code").hidden = !byPhone || !outCode;
    $("au-seg").hidden = byPhone && outCode;
    $("ph-adult-row").hidden = mode !== "up" || !!guest;
    $("ph-alt").hidden = mode === "up" && !guest; $("ph-email").textContent = guest && mode === "up" ? "Number from abroad? Use email" : "Log in with email instead"; $("au-phone").textContent = guest && mode === "up" ? "Use my phone number instead" : "Log in with a text code instead";
    $("au-back-phone").hidden = !(PHONE_ON && byEmail);
    if (byPhone && outCode){ $("au-title").textContent = "Check your texts"; $("au-lead").textContent = had ? "That number has an account already. Type the code, and your seat moves in there." : "Enter the 6 digit code. On an iPhone it shows up above the keyboard."; }
    $("au-step1").textContent = PHONE_ON ? "Your phone number and a text code. Nothing to pay and nothing to install." : "An email and a password. Nothing to pay and nothing to install.";
  }
  const side = () => guest && mode === "up" ? "up" : "in";
  $("ph-email").addEventListener("click", () => { byEmail = true; setMode(side()); auEmail.focus(); });
  $("au-phone").addEventListener("click", () => { byEmail = false; setMode(side()); $("ph-num").focus(); });
  phoneFlow({
    form: $("ph"), codeForm: $("ph-code"), num: $("ph-num"), otp: $("ph-otp"), sendBtn: $("ph-send"), verifyBtn: $("ph-verify"),
    again: $("ph-again"), back: $("ph-back"), sent: $("ph-sent"), status: $("ph-status"), codeStatus: $("ph-code-status"),
    stage: code => { outCode = code; setMode(mode); },
    check: () => {
      if (mode === "up" && !guest && !$("ph-adult").checked){ say($("ph-status"), "Tick the box to confirm you are 18 or older and agree to the terms.", true); $("ph-adult").focus(); return false; }
      return true;
    },
    /* Log in never makes a new account, so a typo in the number cannot create an empty one. */
    send: async phone => { had = false; if (guest && mode === "up"){ const r = await sb.auth.updateUser({phone}); if (!exists(r.error)) return r; had = true; } return sb.auth.signInWithOtp({phone, options: {shouldCreateUser: mode === "up" && !guest}}); },
    /* "fresh" is set before the call: the signed in event can fire before the call returns. */
    verify: async (phone, token) => { fresh = "in"; const res = await (guest && mode === "up" && !had ? onSeat(() => sb.auth.verifyOtp({phone, token, type: "phone_change"})) : bring(() => sb.auth.verifyOtp({phone, token, type: "sms"}))); if (res.error || !res.data || !res.data.session) fresh = null; return res; },
    done: async res => {
      if (!res.data || !res.data.session){ say($("ph-code-status"), "That did not work. Send a new code and try again.", true); return; }
      outCode = false; setMode(mode);
    }
  });

  /* Logged in with an email and no number yet: offer to add one. */
  function paintAdd(){ if (!$("pa-done").hidden) return; $("ph-add").hidden = !(PHONE_ON && me && !me.phone); }
  phoneFlow({
    form: $("pa"), codeForm: $("pa-code"), num: $("pa-num"), otp: $("pa-otp"), sendBtn: $("pa-send"), verifyBtn: $("pa-verify"),
    again: $("pa-again"), back: $("pa-back"), sent: $("pa-sent"), status: $("pa-status"), codeStatus: $("pa-code-status"),
    stage: code => { $("pa").hidden = code; $("pa-code").hidden = !code; },
    send: phone => sb.auth.updateUser({phone}),
    verify: (phone, token) => sb.auth.verifyOtp({phone, token, type: "phone_change"}),
    done: async (res, phone) => {
      if (res.data && res.data.user) me = res.data.user;
      $("pa").hidden = true; $("pa-code").hidden = true; $("pa-why").hidden = true;
      const d = $("pa-done"); d.hidden = false; d.textContent = "Done. Next time, log in with a text code to " + showPhone(phone) + ".";
    }
  });

  /* ---------- the editor ---------- */
  const ed = $("editor"), edName = $("ed-name"), edHandle = $("ed-handle");
  const edStatus = $("ed-status"), edSave = $("ed-save"), edAvatar = $("ed-avatar"), edFile = $("ed-file"), edNoPhoto = $("ed-nophoto");
  const initials = name => (name || "").trim().split(/\s+/).slice(0, 2).map(w => w[0] || "").join("") || "?";

  /* no photo: his head as his league sees it, with the hat of this phone. The drawings come only when somebody is in here */
  function paintHead(){
    if (window.STK && STK.guy){ let l = {}; try { l = JSON.parse(localStorage.getItem("exile_guy_look") || "null") || {}; } catch (_) {} edAvatar.append(STK.guy(l.mood || "happy", me ? me.id : "you", l.hat || undefined)); edAvatar.classList.add("is-guy"); }
    else if (paintHead.on === 2) edAvatar.textContent = initials(edName.value);
    else if (!paintHead.on){ paintHead.on = 1; const s = document.createElement("script"); s.src = "/stickers.js"; s.onload = paintAvatar; s.onerror = () => { paintHead.on = 2; paintAvatar(); }; document.head.append(s); }
  }
  function paintAvatar(){
    edAvatar.textContent = ""; edAvatar.classList.remove("is-guy");
    const src = previewURL || (!dropPhoto && profile && profile.avatar_path ? photoURL(profile.avatar_path) : null);
    if (src){ const img = new Image(); img.alt = ""; img.src = src; edAvatar.appendChild(img); }
    else paintHead();
    edNoPhoto.hidden = !src;
  }
  edName.addEventListener("input", () => { if (!previewURL && !(profile && profile.avatar_path && !dropPhoto)) paintAvatar(); });
  edHandle.addEventListener("input", () => { const v = edHandle.value.toLowerCase().replace(/[^a-z0-9_]/g, ""); if (v !== edHandle.value) edHandle.value = v; });

  function fill(){
    const p = profile || {};
    edName.value = p.display_name || "";
    edHandle.value = p.handle || "";
    newPhoto = null; dropPhoto = false;
    if (previewURL){ URL.revokeObjectURL(previewURL); previewURL = null; }
    paintAvatar();
    $("who-line").textContent = whoami() + (profile ? ". This is what your league sees." : ". Fill this in and save to make your profile.");
    paintAdd();
    steps();
    $("danger").hidden = !profile;
    edSave.textContent = profile ? "Save changes" : "Create profile";
  }

  /* The three steps of signing up. Shown until the last one is done. */
  function steps(){
    const two = $("ac-step-2"), three = $("ac-step-3"), hasProfile = !!profile;
    two.className = hasProfile ? "is-done" : "is-now";
    $("ac-step-2-s").textContent = hasProfile ? "Done." : "Fill in the form below and save.";
    three.className = hasProfile ? "is-now" : "";
    $("ac-steps").hidden = !me || hasProfile;
  }

  /* Crop to a square and shrink to 512 px. Drawing to a canvas also drops the location data a phone adds to photos. */
  async function squareJPEG(file){
    if (!/^image\//.test(file.type) || file.size > 20 * 1024 * 1024) throw new Error("type");
    let src;
    if (window.createImageBitmap){ try { src = await createImageBitmap(file, {imageOrientation:"from-image"}); } catch (_) { src = null; } }
    if (!src){
      src = await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error("decode")); }; i.src = u; });
    }
    const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight, side = Math.min(w, h);
    if (!side) throw new Error("decode");
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const g = c.getContext("2d"); g.imageSmoothingQuality = "high";
    g.drawImage(src, (w - side) / 2, (h - side) / 2, side, side, 0, 0, 512, 512);
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("encode")), "image/jpeg", .86));
  }
  edFile.addEventListener("change", async () => {
    const f = edFile.files && edFile.files[0]; edFile.value = "";
    if (!f) return;
    try {
      newPhoto = await squareJPEG(f); dropPhoto = false;
      if (previewURL) URL.revokeObjectURL(previewURL);
      previewURL = URL.createObjectURL(newPhoto);
      paintAvatar(); say(edStatus, "Photo ready. Save to keep it.");
    } catch (err) { say(edStatus, "That file could not be read as a picture. Try a JPG or PNG.", true); }
  });
  edNoPhoto.addEventListener("click", () => { newPhoto = null; dropPhoto = true; if (previewURL){ URL.revokeObjectURL(previewURL); previewURL = null; } paintAvatar(); say(edStatus, "Photo removed. Save to keep the change."); });

  ed.addEventListener("submit", async e => {
    e.preventDefault();
    const display_name = edName.value.trim(), handle = edHandle.value.trim().toLowerCase();
    if (!display_name){ say(edStatus, "Add your name.", true); edName.focus(); return; }
    if (!HANDLE.test(handle)){ say(edStatus, "Pick a handle of 3 to 20 small letters, numbers or underscores.", true); edHandle.focus(); return; }
    const row = {display_name, handle};
    edSave.disabled = true; say(edStatus, "Saving.");
    const old = profile && profile.avatar_path;
    let uploaded = null;
    try {
      if (newPhoto){
        const path = me.id + "/" + Date.now() + ".jpg";
        const up = await sb.storage.from("avatars").upload(path, newPhoto, {contentType:"image/jpeg", cacheControl:"31536000", upsert:false});
        if (up.error) throw {where:"photo", error:up.error};
        uploaded = path; row.avatar_path = path;
      } else if (dropPhoto) row.avatar_path = null;

      const q = profile
        ? sb.from("profiles").update(row).eq("id", me.id)
        : sb.from("profiles").insert(Object.assign({id: me.id}, row));
      const res = await q.select("id,handle,display_name,avatar_path").single();
      if (res.error) throw {where:"row", error:res.error};
      const first = !profile;
      profile = res.data;
      if (old && (uploaded || dropPhoto)) sb.storage.from("avatars").remove([old]);   /* tidy up the old photo; fine if it fails */
      fill();
      say(edStatus, first ? "Saved. Next: start or join a league, then add your picks." : "Saved.");
    } catch (x) {
      if (uploaded) sb.storage.from("avatars").remove([uploaded]);
      const code = x && x.error && x.error.code, msg = String((x && x.error && x.error.message) || "");
      if (x && x.where === "photo") say(edStatus, "The photo did not upload, so nothing was saved. Try a different picture.", true);
      else if (code === "23505") { say(edStatus, "That handle is taken. Try another.", true); edHandle.focus(); }
      else if (code === "23514" && msg.includes("handle")) { say(edStatus, "That handle is not allowed. Try another.", true); edHandle.focus(); }
      else if (code === "23514") say(edStatus, "Something in the form is too long or not in the right shape. Check the fields and try again.", true);
      else say(edStatus, "That did not save. Check your connection and try again.", true);
    } finally { edSave.disabled = false; }
  });

  /* ---------- delete, in two steps, with no pop up ---------- */
  const delAsk = $("del-ask"), delYes = $("del-yes"), delNo = $("del-no"), delStatus = $("del-status");
  const delStep = armed => { delAsk.hidden = armed; delYes.hidden = !armed; delNo.hidden = !armed; if (armed) delNo.focus(); };
  delAsk.addEventListener("click", () => { say(delStatus, "This cannot be undone."); delStep(true); });
  delNo.addEventListener("click", () => { say(delStatus, ""); delStep(false); });
  delYes.addEventListener("click", async () => {
    delYes.disabled = true; say(delStatus, "Deleting.");
    const old = profile && profile.avatar_path;
    const res = await sb.from("profiles").delete().eq("id", me.id);
    delYes.disabled = false;
    if (res.error){ say(delStatus, "That did not work. Try again.", true); return; }
    if (old) sb.storage.from("avatars").remove([old]);
    profile = null; delStep(false); fill();
    say(edStatus, "Your profile and photo are deleted.");
  });

  /* Whoever logs in here next must not get this one's pings: the phone gives its address back first */
  const quiet = async () => { try { const g = navigator.serviceWorker && await navigator.serviceWorker.getRegistration("/"), s = g && g.pushManager && await g.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (_) {} };
  $("signout").addEventListener("click", async () => { await Promise.race([quiet(), new Promise(r => setTimeout(r, 2000))]); forgetSeat(); try { localStorage.removeItem("exile_phone"); } catch (_) {} await sb.auth.signOut(); });

  /* ---------- where to go after logging in ---------- */
  const okPath = p => typeof p === "string" && /^\/[a-z]/.test(p) && !p.startsWith("//") && p.length < 200;
  const nextParam = new URLSearchParams(location.search).get("next"), cameWithNext = okPath(nextParam);
  /* Arriving from the confirmation email counts as just having signed in, so an invite is not lost on the way. */
  const fromEmail = /(^|[#&?])(access_token|code|token_hash)=/.test(location.hash + "&" + location.search);
  try { if (cameWithNext) localStorage.setItem("exile_next", JSON.stringify({path: nextParam, at: Date.now()})); } catch (_) {}
  function takeNext(){
    try {
      const n = JSON.parse(localStorage.getItem("exile_next") || "null");
      if (!n || !okPath(n.path) || Date.now() - n.at > 3600e3) { localStorage.removeItem("exile_next"); return null; }
      if (fresh || cameWithNext || fromEmail) localStorage.removeItem("exile_next");
      return n.path;
    } catch (_) { return null; }
  }

  /* ---------- which view ---------- */
  async function enter(session){
    if (off) return;
    if (recovering()){                                   /* a reset link was opened: the only thing to do here is choose a new password */
      if (session){ me = session.user; signedIn(true); show("reset"); rsPass.focus(); return; }
      doneRecovering(); me = null; profile = null; signedIn(false); setMode("in"); show("out");
      say(auStatus, "That reset link did not work or has expired. Ask for a new one below.", true); return;
    }
    if (!session){ me = null; profile = null; signedIn(false); show("out"); return; }
    if (session.user.is_anonymous){ if (moving) return; const first = !guest; guest = session; me = null; profile = null; signedIn(true); if (first) setMode(/[?&]in=1/.test(location.search) ? "in" : "up"); show("out"); return; }
    if (moving) await moving.catch(() => {}); if (off) return; if (guest){ off = true; guest = null; me = session.user; signedIn(true); try { localStorage.removeItem("exile_seat"); if (kept) localStorage.setItem("exile_seat_hi", JSON.stringify({t:"Seat saved. It opens on any phone now.", at:Date.now()})); } catch (_) {} fresh = fresh || "in"; location.replace(takeNext() || "/me"); return; }
    if (me && me.id === session.user.id && !vIn.hidden) return;
    me = session.user; signedIn(true);
    const res = await sb.from("profiles").select("id,handle,display_name,avatar_path").eq("id", me.id).maybeSingle();
    profile = res.error ? null : res.data;
    /* Someone who came from an invite link, or any page that asked them to log in, goes straight back there.
       Otherwise, signing in with a profile already made lands on the matchup. */
    const back = takeNext();
    if (back && (fresh || cameWithNext || fromEmail)){ location.replace(back); return; }
    if (fresh === "in" && profile && !res.error){ location.replace("/matchup"); return; }
    fresh = null;
    fill(); show("in");
    if (res.error) say(edStatus, "Your profile could not be loaded. Reload the page before you edit.", true);
  }
  sb.auth.onAuthStateChange((event, session) => { if (event === "PASSWORD_RECOVERY"){ try { sessionStorage.setItem("exile_recovery", "1"); } catch (_) {} } setTimeout(() => enter(session), 0); });
  sb.auth.getSession().then(({data}) => enter(data.session)).catch(() => show("out"));
  /* "Log in" and "Sign up" in the top bar say which form to open (?in=1, ?new=1).
     With neither, someone who has an account sees Log in first and a new visitor sees Sign up. */
  let known = false;
  try { known = !!localStorage.getItem("exile_has_account"); } catch (_) {}
  setMode(/[?&]in=1/.test(location.search) ? "in" : /[?&]new=1/.test(location.search) ? "up" : known ? "in" : "up");
})();
