/* Remind me. Friends forget to pick, and the calendar everybody already has can tell them for free. One button (on /knockout once the picks are in, in the
   settings of /me, small on /group), one pop out, three ways: the calendar of an iPhone or a Mac (it subscribes and keeps itself up to date), Google Calendar
   (the same file, by its address), or only the next last call as a small file that is made right here.
   The moments themselves are in /exile.ics. Nothing in here knows a date but END.
   What was tapped stays on this phone as "ar-remind": {how, at, till}. Nobody can look into a calendar from a page, so "on" means: tapped here.
     REMIND.button()  the big button      REMIND.chip()  the small one      Both turn into "Reminders are on" with "Change" by themselves.
     REMIND.open()    the pop out         REMIND.on()    is it on?          REMIND.left(sport)  is there anything to remind of? (the calendar only knows football)
     REMIND.word()    "Ping me", "Pings on", "Remind me" or "Reminders on", REMIND.icon() the picture that goes with it, for a small tile
   Pings come first. Once config.js has a key for them (EXILE.push) this file loads push.js, and where the phone can be pinged every button in here offers that.
   The calendar is then the second way, inside that pop out: REMIND.calendar() opens it, REMIND.marked() and REMIND.dates() are on() and left() for the calendar alone.
   Without a key none of this happens and the calendar is all there is.
   Pages that want to know hear "ar-remind" on document. */
(function(){
  "use strict";
  const AR = window.AR, {el} = EX, h = AR.h, ico = AR.ico, KEY = "ar-remind", FEED = "webcal://www.joinexile.com/exile.ics";
  const END = Date.parse("2027-02-14T22:00:00Z");      /* the last "last call" in exile.ics: after it there is nothing to remind anybody of until the next season */
  const PHONE = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);      /* an iPad says it is a Mac, which is fine here */

  /* ---------- what was tapped ---------- */
  let mem = null; const get = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); return v && v.how ? v : mem; } catch (_) { return mem; } };
  const set = v => { mem = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {} document.dispatchEvent(new Event(KEY)); };
  const marked = () => { const v = get(); return !!v && (v.how !== "week" || AR.now() < Number(v.till)); }, dates = () => AR.now() < END;
  const can = () => AR.push ? AR.push.can() : "off", ping = () => !["no", "off"].includes(can()), first = () => ping() && can() !== "blocked";      /* first: offer pings on a page. Who said no to them is not asked again out there, only /me shows the way back */
  const on = () => (ping() && AR.push.is()) || marked(), left = sport => first() || (sport !== "nba" && dates());
  if (typeof (window.EXILE || {}).push === "string" && EXILE.push.trim() && !window.exileApp){      /* inside the iPhone app a page can not be pinged this way: there it stays the calendar */ const s = el("script"); s.src = "/push.js"; document.head.append(s); }

  /* ---------- drawn with the kit (STK.kit): a leaf of a calendar, a bell, a phone ---------- */
  const draw = (w, ht, cls, inner) => { const d = el("div"); d.innerHTML = `<svg viewBox="0 0 ${w} ${ht}" class="${cls}" aria-hidden="true" focusable="false">${inner}</svg>`; return d.firstChild; };
  const leaf = (top, inner) => { const K = STK.kit; return K.lit(K.box(8, 12, 48, 46, 6), "cream", 1.2) + K.P("M8 27L8 18C8 14 10 12 14 12L50 12C54 12 56 14 56 18L56 27Z", top) + K.lit(K.box(18, 6, 5, 11, 2.5) + K.box(41, 6, 5, 11, 2.5), "brass", .9) + inner; };
  const BELL = () => { const K = STK.kit; return K.P(K.ell(32, 50.6, 3.6, 2.8), "#7a582b") + K.lit("M32 31.5C26.5 31.5 23.5 35 23.5 40C23.5 44.5 22 46 20.5 49L43.5 49C42 46 40.5 44.5 40.5 40C40.5 35 37.5 31.5 32 31.5Z", "brass", 1); };
  const DOTS = [0, 1, 2, 3, 4, 5, 6, 7].map(i => '<rect x="' + (15.5 + i % 4 * 8.8) + '" y="' + (34.5 + (i > 3 ? 9.5 : 0)) + '" width="6.400" height="6.400" rx="2" fill="' + (i === 5 ? "#bf5a45" : "#b9ae92") + '"/>').join("");
  const ART = {
    leaf:cls => draw(64, 64, cls || "rmd__s", leaf("#2f6049", BELL())),
    apple:() => { const K = STK.kit; return draw(64, 64, "rmd__s", K.lit(K.box(15, 4, 34, 56, 7), "slate", 1.2) + K.P(K.box(18.5, 9, 27, 46, 3), "#1b3e30") + '<g transform="translate(17.600 17) scale(.45)">' + leaf("#8c4336", BELL()) + "</g>"); },
    google:() => draw(64, 64, "rmd__s", leaf("#7b9ca5", DOTS)),
    week:() => draw(64, 64, "rmd__s", leaf("#2f6049", '<path d="M27.500 38.500 33.500 34v18" fill="none" stroke="#234c3b" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/>')),
  };
  const CSS = `.rmd{--up:0px;display:grid;grid-template-columns:54px minmax(0,1fr) auto;align-items:center;gap:12px;width:100%;min-height:72px;padding:8px 16px 8px 11px;border:0;border-radius:14px;background:#27523f;box-shadow:var(--ring);color:#fdf6e6;font:inherit;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
.rmd:active{transform:translateY(1px)} .rmd b{display:block;font:700 1.5rem/1 var(--disp);letter-spacing:.012em;text-transform:none} .rmd small{display:block;margin-top:4px;font:500 .82rem/1.25 var(--ui);color:#ded6c0} .rmd .ico{width:22px;height:22px;stroke-width:2.6} .rmd__s{display:block;width:54px;height:54px}
.rmd-on{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:0 9px;min-height:44px;margin:0;font:600 .92rem/1.2 var(--ui);color:#d5cdbf} .rmd-on>.ico{width:24px;height:24px;padding:4px;border-radius:50%;background:var(--pos);color:#17221d;stroke-width:3.4} .ar .rmd-on .linkbtn{min-height:44px;padding:0 6px;font:inherit;color:#fdf6e6}
.rmd-k{height:138px;background:#1f4d3a} .rmd-k__z{position:absolute;inset:0;width:100%;height:100%} .rmd-k__y{position:absolute;left:50%;top:23px;width:36px;height:46px;margin-left:-154px} .rmd-k .guy{position:absolute;left:50%;bottom:-16px;width:112px;height:112px;margin-left:-112px} .rmd-k .guy svg{width:100%;height:auto} .rmd-k .rmd__c{position:absolute;left:50%;bottom:12px;width:98px;height:98px;margin-left:12px;filter:drop-shadow(0 12px 12px rgba(1,4,2,0.3));transform-origin:50% 12%;animation:rmdring 2.8s ease-in-out 3}
@keyframes rmdring{0%,56%,100%{transform:rotate(4deg)}62%,74%,86%{transform:rotate(-7deg)}68%,80%,92%{transform:rotate(12deg)}} @media (prefers-reduced-motion:reduce){.rmd-k .rmd__c{animation:none}} .calm .rmd-k .rmd__c{animation:none}
.ar .rmd-w .rw{grid-template-columns:50px minmax(0,1fr) auto;gap:13px;min-height:72px;padding:9px 14px 9px 11px} .rmd-w .rmd__s{width:50px;height:50px} .ar .rmd-w small{font-size:.8rem;line-height:1.3;color:#c9c1b4;text-wrap:balance} .rmd-w .rw>.ico{width:20px;height:20px;color:var(--blue-2)} .rmd-w .rw.is-on>.ico{width:26px;height:26px;padding:5px;border-radius:50%;background:var(--pos);color:#17221d;stroke-width:3.4} .rmd-w .rw[aria-disabled="true"]{opacity:.6;cursor:default} .ar .rmd-w+.form__fine{margin:16px 0 0;text-align:center;text-wrap:balance}`;
  document.head.append(el("style", null, CSS));

  /* ---------- the next last call, out of the calendar file itself ---------- */
  const read = async () => {
    const r = await fetch("/exile.ics"); if (!r.ok) throw new Error("no file"); const stamp = /DTSTART:(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z/;
    const all = (await r.text()).split("BEGIN:VEVENT\r\n").slice(1).map(v => v.split("END:VEVENT")[0]).filter(v => /^UID:[^\r]*-last@/.test(v)).map(v => { const m = stamp.exec(v); return {v, at:Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6])}; });
    return all.sort((a, b) => a.at - b.at).find(x => x.at > AR.now()) || null;
  };
  const file = x => new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Exile//Remind me//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT", x.v.replace(/^UID:/, "UID:one-") + "END:VEVENT", "END:VCALENDAR", ""].join("\r\n")], {type:"text/calendar;charset=utf-8"});

  /* ---------- the pop out ---------- */
  let made = "";
  function calendar(){
    const cur = marked() ? get().how : "", row = (how, art, name, sub, href) => { const a = h("a", "rw" + (cur === how ? " is-on" : ""), art, h("span", null, el("b", null, name), el("small", null, sub)), ico(cur === how ? "check" : "next")); a.href = href; a.dataset.how = how; if (cur === how) a.append(el("span", "sr", "On")); return a; };
    const done = (how, say, till) => { set({how, at:AR.now(), till:till || null}); AR.buzz(12); setTimeout(() => { AR.shut(); AR.toast(say); }, 350); };      /* the link goes first, then the pop out leaves */
    const apple = row("apple", ART.apple(), "iPhone and Mac", "Keeps itself up to date.", FEED), google = row("google", ART.google(), "Google Calendar", "Add it, then turn alerts on.", "https://calendar.google.com/calendar/render?cid=" + encodeURIComponent(FEED)), week = row("week", ART.week(), "Just this week", "Finding the next one.", "/exile.ics");
    google.target = "_blank"; google.rel = "noopener"; week.setAttribute("aria-disabled", "true"); week.removeAttribute("href");
    apple.addEventListener("click", () => done("apple", "Tap Subscribe and you are set.")); google.addEventListener("click", () => done("google", "Tap Add. Then turn on its alerts in there."));
    read().then(x => {
      if (!x){ week.remove(); return; } if (made) URL.revokeObjectURL(made); made = URL.createObjectURL(file(x)); week.href = made; week.download = "exile-last-call.ics"; week.removeAttribute("aria-disabled");
      week.querySelector("small").textContent = "One last call: " + new Date(x.at).toLocaleString("en-US", {weekday:"short", month:"short", day:"numeric"}) + ", " + AR.time(new Date(x.at).toISOString()) + "."; week.addEventListener("click", () => done("week", "One reminder, coming up.", x.at));
    }).catch(() => week.remove());
    const kart = h("div", "kart rmd-k", draw(390, 138, "rmd-k__z", '<g fill="#fbf6eb"><circle cx="42" cy="34" r="1.800"/><circle cx="88" cy="18" r="1.300"/><circle cx="318" cy="24" r="1.500"/><circle cx="352" cy="62" r="1.900"/><circle cx="26" cy="82" r="1.300"/><circle cx="296" cy="66" r="1.200"/></g>'), draw(36, 46, "rmd-k__y", '<g fill="none" stroke="#d5cfc1" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M20 27h13L20 42h13"/><path d="M3 3h9L3 13.500h9" opacity=".7"/></g>'), AR.guy({id:"wes"}, "sleep"), ART.leaf("rmd__c"));
    AR.sheet("Remind me", kart, h("div", "rowz rmd-w", ...(PHONE ? [apple, google, week] : [google, apple, week])), el("p", "form__fine", "Three small reminders a week. Turn them off in your calendar any time."));
  }

  /* ---------- the button, on whatever page. It looks after itself ---------- */
  const open = () => first() ? AR.push.open() : calendar();
  const live = make => { const n = el("div", "rmd-box"); n.dataset.remind = ""; const paint = () => { const had = n.contains(document.activeElement), rung = ping() && AR.push.is(); if (on()){ const c = AR.btn("Change", "linkbtn", open); c.setAttribute("aria-label", rung ? "Change the pings" : "Change the reminders"); n.replaceChildren(h("p", "rmd-on", ico("check"), el("span", null, rung ? "Pings are on" : "Reminders are on"), c)); } else n.replaceChildren(make()); const b = n.querySelector("button"); b.id = "rmd-go"; if (had && !AR.open()) b.focus({preventScroll:true}); }; paint();      /* one name for both buttons: that is how the pop out finds the way back when it closes */
    document.addEventListener(KEY, function f(){ if (!n.isConnected && n.dataset.seen) return document.removeEventListener(KEY, f); n.dataset.seen = "1"; paint(); }); return n; };
  window.REMIND = {
    on, left, open, calendar, marked, dates, ping, word:() => first() ? (AR.push.is() ? "Pings on" : marked() ? "Reminders on" : "Ping me") : marked() ? "Reminders on" : "Remind me", icon:() => first() ? "bell" : "cal",
    button:() => live(() => { const p = first(), b = AR.btn("", "rmd", open); b.append(p ? AR.push.bell() : ART.leaf(), h("span", null, el("b", null, p ? "Ping me" : "Remind me"), el("small", null, p ? "Before the next picks lock, and when somebody is out." : "Before the next picks lock.")), ico("next")); return b; }),
    chip:() => live(() => AR.btnIco(first() ? "bell" : "cal", first() ? "Ping me" : "Remind me", "btn btn--ghost btn--small", open)),
  };
})();
