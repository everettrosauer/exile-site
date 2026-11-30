/* Linked accounts on the profile page.
   The browser never talks to a broker or to Kalshi. It asks Exile's own link functions, which hold the secrets.
   A Kalshi key typed here goes straight to the link function over HTTPS and is never kept in the browser.
   Everything shown back is placed with textContent, never as HTML. */
(function(){
  "use strict";
  const cfg = window.EXILE && window.EXILE.supabase, $ = id => document.getElementById(id);
  const root = $("links");
  if (!root || !cfg) return;

  let sb = null, me = null, profile = null, returned = null;
  const say = (el, text, bad) => { el.textContent = text; el.classList.toggle("is-error", !!bad); };
  const day = iso => { try { return new Date(iso).toLocaleDateString(undefined, {month:"short", day:"numeric", year:"numeric"}); } catch (_) { return ""; } };
  const when = iso => { try { return new Date(iso).toLocaleString(undefined, {month:"short", day:"numeric", hour:"numeric", minute:"2-digit"}); } catch (_) { return ""; } };

  /* SnapTrade sends people back here with ?status=SUCCESS, ERROR or ABANDONED. Read it once, then clean the address bar. */
  (function(){
    const q = new URLSearchParams(location.search), s = (q.get("status") || "").toUpperCase();
    if (s === "SUCCESS" || s === "ERROR" || s === "ABANDONED"){
      returned = s;
      try { history.replaceState(null, "", location.pathname); } catch (_) {}
    }
  })();

  async function call(fn, body){
    const got = await sb.auth.getSession();
    const token = got && got.data && got.data.session && got.data.session.access_token;
    if (!token) throw new Error("Your sign in ran out. Sign in again, then retry.");
    let res;
    try {
      res = await fetch(cfg.url + "/functions/v1/" + fn, {method:"POST", headers:{"Content-Type":"application/json", "apikey":cfg.key, "Authorization":"Bearer " + token}, body: JSON.stringify(body)});
    } catch (_) { throw new Error("Could not reach the server. Check your connection and try again."); }
    let out = null;
    try { out = await res.json(); } catch (_) {}
    if (!res.ok) throw new Error((out && out.error) || "That did not work. Try again.");
    return out || {};
  }

  /* A button that asks twice before it does something that cannot be undone. No pop ups. */
  function twice(btn, label, warn, statusEl, run){
    let armed = false, timer = null;
    const reset = () => { armed = false; btn.textContent = label; clearTimeout(timer); };
    btn.addEventListener("click", async () => {
      if (!armed){ armed = true; btn.textContent = "Yes, unlink"; say(statusEl, warn); timer = setTimeout(() => { reset(); say(statusEl, ""); }, 8000); return; }
      reset(); btn.disabled = true; say(statusEl, "Unlinking.");
      try { await run(); } catch (e) { say(statusEl, e.message, true); } finally { btn.disabled = false; }
    });
  }

  /* ---------- brokerage ---------- */
  const bState = $("lk-broker-state"), bGo = $("lk-broker-go"), bSync = $("lk-broker-sync"), bOff = $("lk-broker-off"), bStatus = $("lk-broker-status");
  function paintBroker(c){
    bGo.disabled = !profile;
    if (!c){ bState.textContent = "Not linked."; bGo.textContent = "Link a brokerage"; bSync.hidden = true; bOff.hidden = true; return; }
    if (c.status === "pending"){
      bState.textContent = "Started, not finished. No account is connected yet.";
      bGo.textContent = "Finish linking"; bSync.hidden = true; bOff.hidden = false; return;
    }
    bState.textContent = "Linked " + day(c.linked_at) + ". " + (c.label ? c.label + ". " : "") + (c.last_synced_at ? "Last read " + when(c.last_synced_at) + "." : "");
    bGo.textContent = "Link another"; bSync.hidden = false; bOff.hidden = false;
    if (c.last_error) say(bStatus, c.last_error, true);
  }
  const brokerDone = r => {
    if (!r.accounts) return "No account is connected yet. Press Finish linking to try again.";
    const base = r.accounts + (r.accounts === 1 ? " account" : " accounts") + " read. " + r.closed_trades + " closed trades, " + r.open_positions + " open.";
    return r.pending_history ? base + " Your trade history has not arrived yet. That can take up to a day, and Exile checks again every night." : base;
  };
  bGo.addEventListener("click", async () => {
    bGo.disabled = true; say(bStatus, "Opening the secure brokerage window.");
    try { const r = await call("snaptrade", {action:"start"}); location.href = r.url; }
    catch (e) { say(bStatus, e.message, true); bGo.disabled = !profile; }
  });
  bSync.addEventListener("click", async () => {
    bSync.disabled = true; say(bStatus, "Reading your account. This can take a minute.");
    try { const r = await call("snaptrade", {action:"sync"}); await load(); say(bStatus, brokerDone(r)); }
    catch (e) { say(bStatus, e.message, true); } finally { bSync.disabled = false; }
  });
  twice(bOff, "Unlink", "This removes every brokerage link and your brokerage record. Press again to confirm.", bStatus, async () => {
    await call("snaptrade", {action:"unlink"}); await load(); say(bStatus, "Unlinked. Your brokerage record is deleted.");
  });

  /* People often copy only the middle of a key and leave off the BEGIN and END lines.
     Work out which kind of key it is from its first bytes and put those lines back.
     Returns null when the text is not a private key at all. */
  function fixKey(text){
    const t = String(text || "").trim();
    if (t.indexOf("-----BEGIN") >= 0) return t.indexOf("PRIVATE KEY-----") >= 0 ? t : null;
    const body = t.replace(/[^A-Za-z0-9+/=]/g, "");
    if (body.length < 40) return null;
    let bin;
    try { bin = atob(body); } catch (_) { return null; }
    if (bin.charCodeAt(0) !== 0x30) return null;                       /* every key file starts with a sequence */
    const len = bin.charCodeAt(1);
    const i = 2 + ((len & 0x80) ? (len & 0x7f) : 0);                   /* skip the length bytes */
    if (bin.charCodeAt(i) !== 0x02 || bin.charCodeAt(i + 1) !== 0x01) return null;   /* then a version number */
    const next = bin.charCodeAt(i + 3);
    const label = next === 0x30 ? "PRIVATE KEY" : next === 0x02 ? "RSA PRIVATE KEY" : null;
    if (!label) return null;
    return "-----BEGIN " + label + "-----\n" + body.match(/.{1,64}/g).join("\n") + "\n-----END " + label + "-----";
  }

  /* ---------- Kalshi (private beta) ---------- */
  const kState = $("lk-kalshi-state"), kNew = $("lk-kalshi-new"), kOn = $("lk-kalshi-on"), kForm = $("lk-kalshi-f"), kId = $("lk-kid"), kPem = $("lk-pem"), kFile = $("lk-pem-file"), kOk = $("lk-ok"), kGo = $("lk-kalshi-go"), kSync = $("lk-kalshi-sync"), kOff = $("lk-kalshi-off"), kStatus = $("lk-kalshi-status");
  function paintKalshi(c){
    kGo.disabled = !profile;
    if (!c){ kState.textContent = "Not linked."; kNew.hidden = false; kOn.hidden = true; return; }
    kState.textContent = "Linked " + day(c.linked_at) + ". " + (c.label ? c.label + ". " : "") + (c.last_synced_at ? "Last read " + when(c.last_synced_at) + "." : "");
    kNew.hidden = true; kOn.hidden = false;
    if (c.last_error) say(kStatus, c.last_error, true);
  }
  kFile.addEventListener("change", () => {
    const f = kFile.files && kFile.files[0]; kFile.value = "";
    if (!f) return;
    if (f.size > 20000){ say(kStatus, "That file is too big to be a key.", true); return; }
    const rd = new FileReader();
    rd.onload = () => { kPem.value = String(rd.result || ""); say(kStatus, "Key file loaded. Add the Key ID, tick the box and press Link Kalshi."); };
    rd.onerror = () => say(kStatus, "That file could not be read. Paste the key instead.", true);
    rd.readAsText(f);
  });
  kForm.addEventListener("submit", async e => {
    e.preventDefault();
    const key_id = kId.value.trim(), private_key = fixKey(kPem.value);
    if (!profile){ say(kStatus, "Create your profile first.", true); return; }
    if (!/^[0-9a-fA-F-]{16,64}$/.test(key_id)){ say(kStatus, "Paste the Key ID from the API Keys list in your Kalshi settings.", true); kId.focus(); return; }
    if (!private_key){ say(kStatus, "That does not look like a Kalshi private key. Paste the whole private key, or choose the key file.", true); kPem.focus(); return; }
    if (!kOk.checked){ say(kStatus, "Tick the box to confirm you read the notice.", true); kOk.focus(); return; }
    kGo.disabled = true; say(kStatus, "Checking the key with Kalshi and reading your trades. This can take a minute.");
    try {
      const r = await call("kalshi", {action:"link", key_id, private_key, understood:true});
      kPem.value = ""; kId.value = ""; kOk.checked = false;
      await load();
      say(kStatus, "Linked. " + r.closed_trades + " closed trades read, " + r.open_positions + " open. Your record is on your profile.");
    } catch (err) { say(kStatus, err.message, true); }
    finally { kGo.disabled = !profile; }
  });
  kSync.addEventListener("click", async () => {
    kSync.disabled = true; say(kStatus, "Reading your trades.");
    try { const r = await call("kalshi", {action:"sync"}); await load(); say(kStatus, r.closed_trades + " closed trades, " + r.open_positions + " open."); }
    catch (e) { say(kStatus, e.message, true); } finally { kSync.disabled = false; }
  });
  twice(kOff, "Unlink", "This deletes your key and your Kalshi record from Exile. Press again to confirm.", kStatus, async () => {
    await call("kalshi", {action:"unlink"}); await load(); say(kStatus, "Unlinked. Your key and record are deleted here. Delete the key in Kalshi too.");
  });

  /* ---------- load ---------- */
  async function load(){
    say(bStatus, ""); say(kStatus, "");
    const res = await sb.from("connections").select("venue,status,label,linked_at,last_synced_at,last_error").eq("user_id", me.id);
    const by = {};
    (res.error ? [] : res.data || []).forEach(r => { by[r.venue] = r; });
    $("lk-need").hidden = !!profile;
    paintBroker(by.snaptrade); paintKalshi(by.kalshi);
    document.dispatchEvent(new CustomEvent("exile:links", {detail:{active: Object.keys(by).filter(k => by[k].status !== "pending").length}}));
    if (res.error) say(bStatus, "Your links could not be loaded. Reload the page.", true);
    return by;
  }

  async function afterReturn(){
    const s = returned; returned = null;
    if (!s) return;
    root.scrollIntoView({block:"start"});
    if (s === "ABANDONED"){ say(bStatus, "Linking was cancelled. Nothing was connected."); return; }
    if (s === "ERROR"){ say(bStatus, "The brokerage link did not finish. Press the button to try again.", true); return; }
    say(bStatus, "Connected. Reading your account. This can take a minute.");
    try { const r = await call("snaptrade", {action:"sync", force:true}); await load(); say(bStatus, brokerDone(r)); }
    catch (e) { say(bStatus, e.message, true); }
  }

  document.addEventListener("exile:account", async ev => {
    const d = ev.detail || {};
    sb = window.EXILE.sb;
    const first = !me || !d.user || me.id !== d.user.id;
    me = d.user || null; profile = d.profile || null;
    if (!me || !sb){ root.hidden = true; return; }
    root.hidden = false;
    if (first){ await load(); await afterReturn(); }
    else { $("lk-need").hidden = !!profile; bGo.disabled = !profile; kGo.disabled = !profile; }
  });
})();
